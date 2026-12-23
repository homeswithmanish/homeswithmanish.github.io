// STAGING ONLY: private spreadsheet, synthetic records, no email.
const QA_NAME = 'HWM QA - synthetic leads only';
const SHEET_NAME = 'Leads';
const QA_PROPS = PropertiesService.getScriptProperties();
const SHEET_ID = QA_PROPS.getProperty('QA_SHEET_ID');
function initializeQa() {
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('QA_SHEET_ID') || p.getProperty('QA_TOKEN')) throw new Error('Already initialized. Use a new project.');
  const ss = SpreadsheetApp.create(QA_NAME);
  ss.getSheets()[0].setName('__HWM_QA_ONLY');
  const marker = Utilities.getUuid();
  ss.getSheets()[0].getRange('A1').setValue(marker);
  p.setProperties({ QA_SHEET_ID: ss.getId(), QA_MARKER: marker, QA_TOKEN: Utilities.getUuid() + Utilities.getUuid() });
  Logger.log('Created private QA spreadsheet. Read QA_TOKEN only in the project settings. Never post it publicly.');
}
function verifyQaSpreadsheet() {
  if (!SHEET_ID) return false;
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const marker = ss.getSheetByName('__HWM_QA_ONLY');
  if (ss.getName() !== QA_NAME || !marker || !QA_PROPS.getProperty('QA_MARKER') ||
      marker.getRange('A1').getValue() !== QA_PROPS.getProperty('QA_MARKER')) return false;
  const sheet = ss.getSheetByName(SHEET_NAME);
  return !sheet || sheet.getLastRow() < 51;
}
function doGet() { return leadResponse(false, '', 'Synthetic QA: POST only'); }
function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents;
    if (typeof body !== 'string' || body.length > 4000) return leadResponse(false, '', 'Rejected QA fixture');
    const d = JSON.parse(body);
    const token = QA_PROPS.getProperty('QA_TOKEN');
    if (!d || !token || d.qaToken !== token || d.protocol !== 'hwm-lead-v2' || d.action ||
        typeof d.email !== 'string' || !/^qa[a-z0-9-]*@example\.test$/i.test(d.email) ||
        (d.firstName && !/^QA(?: [a-z]+)?$/i.test(d.firstName)) ||
        (d.fullName && !/^QA(?: [a-z]+)?$/i.test(d.fullName)) ||
        (d.lastName && !/^Test$/i.test(d.lastName)) || d.phone ||
        !verifyQaSpreadsheet()) return leadResponse(false, '', 'Rejected QA fixture');
    delete d.qaToken;
    return receiveQaLead({postData:{contents:JSON.stringify(d)}});
  } catch (_) { return leadResponse(false, '', 'QA fixture rejected'); }
}
// Run only from this new QA project's editor. Reports counts; no token or client data.
function runQaSmokeTest() {
  if (!verifyQaSpreadsheet()) throw new Error('QA spreadsheet is not initialized or reached the fixture limit.');
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const prior = ss.getSheetByName(SHEET_NAME);
  const baseline = prior ? prior.getLastRow() - 1 : 0;
  const token = QA_PROPS.getProperty('QA_TOKEN');
  const id = Utilities.getUuid();
  const email = 'qa-' + id + '@example.test';
  const base = {qaToken:token, protocol:'hwm-lead-v2', requestId:id, email:email,
    firstName:'QA', lastName:'Test', source:'hero', interest:'Buying',
    utm_source:'instagram', utm_medium:'social', utm_campaign:'true_monthly_cost'};
  function send(data) {
    return JSON.parse(doPost({postData:{contents:JSON.stringify(data)}}).getContent());
  }
  function must(condition, label) {
    if (!condition) throw new Error('QA failed: ' + label);
  }
  must(send(Object.assign({},base,{qaToken:'invalid'})).success === false,'reject bad token');
  must(send(Object.assign({},base,{email:'not-a-test@example.com'})).success === false,'reject non-test email');
  let accepted=send(base);
  must(accepted.success === true && accepted.requestId === id,'matching acknowledgement');
  must(send(base).success === true,'repeat acknowledgement');
  let leads=ss.getSheetByName(SHEET_NAME);
  must(leads.getLastRow() === baseline + 2,'exactly one stored lead');
  let row=leads.getRange(leads.getLastRow(),1,1,17).getValues()[0];
  must(row[3] === email && row[11] === id && row[12] === 'instagram' && row[13] === 'social' && row[14] === 'true_monthly_cost','stored attribution and ID');
  must(send(Object.assign({},base,{source:'newsletter',requestId:Utilities.getUuid()})).success === false,'reject newsletter without consent');
  const subId=Utilities.getUuid();
  const subEmail='qa-' + subId + '@example.test';
  let newsletter=Object.assign({},base,{email:subEmail,requestId:subId,source:'newsletter',newsletterConsent:'newsletter-v1'});
  must(send(newsletter).success === true,'newsletter consent');
  must(send(newsletter).success === true,'newsletter retry');
  let subscribers=ss.getSheetByName('Newsletter');
  let subMatches=subscribers.getRange(2,1,subscribers.getLastRow()-1,5).getValues().filter(r=>r[0]===subEmail);
  must(subMatches.length === 1 && subMatches[0][4] === 'Active','exactly one subscribed row');
  must(leads.getLastRow() === baseline + 3,'exactly two accepted synthetic leads');
  Logger.log('QA PASS: real Apps Script + Sheets; receipt, duplicate prevention, attribution, reject bad token and real email, opt-in. Two synthetic lead rows. Mail disabled. HTTP/CORS not tested.');
}
// Intentionally disabled: no real notifications or guide emails.
function sendNotificationEmail() {}
function sendGuideEmail() {}


const RATE_LIMIT_WINDOW = 21600; // CacheService supports a maximum of six hours
const RATE_LIMIT_MAX_SUBMISSIONS = 5; // Maximum submissions per email in six-hour cache window

// Cache key prefix for rate limiting
const CACHE_PREFIX = 'lead_submission_';

function leadResponse(success, id, message) {
  return ContentService.createTextOutput(JSON.stringify({
    success: success, requestId: id || '', message: message
  })).setMimeType(ContentService.MimeType.JSON);
}

const LEAD_CAMPAIGNS = {
  utm_source: ['google','google_business','instagram','facebook','youtube','linkedin','email','direct','openhouse','qr'],
  utm_medium: ['organic','social','email','referral','video','qr'],
  utm_campaign: ['true_monthly_cost','seller_checklist','buyer_checklist','investment_review','market_report','relocation_guide','open_house']
};
const LEAD_METADATA_HEADERS = ['Request ID','Campaign Source','Campaign Medium','Campaign','Timeline','Consent Version'];
function allowedLeadTag(data, key) {
  const val = sanitizeInput(data[key]).toLowerCase();
  return LEAD_CAMPAIGNS[key].indexOf(val) === -1 ? '' : val;
}
function sheetText(value) {
  const text = String(value == null ? '' : value);
  return /^[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
}
// Append-only schema extension. Never overwrite existing columns or data.
function ensureLeadMetadata(sheet) {
  const start = 12;
  const finalColumn = start + LEAD_METADATA_HEADERS.length - 1;
  if (sheet.getMaxColumns() < finalColumn) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), finalColumn - sheet.getMaxColumns());
  }
  const actual = sheet.getRange(1, start, 1, LEAD_METADATA_HEADERS.length).getValues()[0];
  for (let k = 0; k < actual.length; k++) {
    if (actual[k] === LEAD_METADATA_HEADERS[k]) continue;
    if (actual[k] !== '') throw new Error('Lead metadata header conflict');
    if (sheet.getLastRow() > 1 &&
        sheet.getRange(2, start + k, sheet.getLastRow() - 1, 1).getValues().some(row => row[0] !== '')) {
      throw new Error('Lead metadata column occupied');
    }
  }
  sheet.getRange(1, start, 1, LEAD_METADATA_HEADERS.length).setValues([LEAD_METADATA_HEADERS]);
}
function receiveQaLead(e) {
  let requestData;
  try {
    requestData = JSON.parse(e.postData.contents);
    if (!requestData || typeof requestData !== 'object' || Array.isArray(requestData)) throw new Error('Invalid payload');
  } catch (error) {
    return leadResponse(false, '', 'Invalid request');
  }
  if (requestData.action) return leadResponse(false, '', 'Invalid request');
  const modern = requestData.protocol === 'hwm-lead-v2';
  const id = modern ? sanitizeInput(requestData.requestId) : '';
  const source = sanitizeInput(requestData.source);
  const email = sanitizeInput(requestData.email).toLowerCase();
  let firstName = sanitizeInput(requestData.firstName);
  let lastName = sanitizeInput(requestData.lastName);
  if (!firstName && requestData.fullName) {
    const parts = sanitizeInput(requestData.fullName).split(/\s+/);
    firstName = parts.shift() || '';
    lastName = parts.join(' ');
  }
  const phone = sanitizeInput(requestData.phone);
  const city = sanitizeInput(requestData.city);
  const interest = sanitizeInput(requestData.interest || requestData.subject);
  const message = sanitizeInput(requestData.message);
  const requestedGuide = sanitizeInput(requestData.guideRequested);
  const guideRequested = Object.prototype.hasOwnProperty.call(GUIDE_MAP, requestedGuide) ? requestedGuide : '';
  const requestedTimeline = sanitizeInput(requestData.timeline);
  const timeline = ['0-30 days','1-3 months','3-6 months','6+ months'].indexOf(requestedTimeline) >= 0 ? requestedTimeline : '';
  const newsletter = source === 'newsletter';
  if (modern && (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
      ['hero','contact','newsletter','openhouse'].indexOf(source) === -1 || sanitizeInput(requestData.companyWebsite))) {
    return leadResponse(false, id, 'Invalid request');
  }
  if (!email || !validateEmail(email) || (!newsletter && !firstName)) return leadResponse(false, id, 'Name or email missing or invalid');
  if (newsletter && requestData.newsletterConsent !== 'newsletter-v1') return leadResponse(false, id, 'Newsletter consent is required');
  const tags = ['utm_source','utm_medium','utm_campaign'].map(key => allowedLeadTag(requestData, key));
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return leadResponse(false, id, 'Please try again shortly');
  try {
    const sheet = getSheet();
    if (modern) {
      ensureLeadMetadata(sheet);
      if (sheet.getLastRow() > 1) {
        const found = sheet.getRange(2, 12, sheet.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
        if (found) {
          const originalEmail = String(sheet.getRange(found.getRow(), 4).getValue()).toLowerCase();
          return leadResponse(originalEmail === email, id, originalEmail === email ? 'Already received' : 'Invalid request');
        }
      }
    }
    if (rateLimitCheck(email).limited) return leadResponse(false, id, 'Please contact Manish directly');
    if (newsletter && !addNewsletterSubscriber(email, firstName, lastName)) {
      return leadResponse(false, id, 'Subscription could not be confirmed');
    }
    const row = [
      new Date().toISOString(), firstName, lastName, email, phone, city, interest, source, message, 'New', ''
    ];
    if (modern) row.push(id, tags[0], tags[1], tags[2], timeline, newsletter ? 'newsletter-v1' : 'request-only-v1');
    sheet.appendRow(row.map(sheetText));
    SpreadsheetApp.flush();
  } catch (error) {
    Logger.log('Lead capture failed: ' + error.toString());
    return leadResponse(false, id, 'Could not confirm receipt');
  } finally {
    lock.releaseLock();
  }
  // Storage is authoritative; notification delivery is best effort. No automatic nurture.
  const context = [source, timeline, tags.filter(Boolean).join(' / ')].filter(Boolean).join(' | ');
  sendNotificationEmail(firstName || 'Newsletter subscriber', lastName, email, phone, city, interest, [message, context].filter(Boolean).join('\n'), guideRequested);
  if (guideRequested && !newsletter) sendGuideEmail(firstName, email, guideRequested);
  return leadResponse(true, id, 'Received');
}

function sanitizeInput(input) {
  if (!input) return '';

  // Convert to string
  let str = String(input);

  // Remove HTML tags
  str = str.replace(/<[^>]*>/g, '');

  // Decode HTML entities
  str = str.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  // Trim whitespace
  str = str.trim();

  // Limit length to prevent abuse
  if (str.length > 1000) {
    str = str.substring(0, 1000);
  }

  return str;
}

/**
 * Validates email format using regex pattern
 *
 * @param {string} email - The email to validate
 * @returns {boolean} True if email format is valid
 */
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// ============================================================================
// HELPER FUNCTIONS - RATE LIMITING
// ============================================================================

/**
 * Checks if an email has exceeded the rate limit for lead submissions
 * Uses Google Apps Script CacheService to track submissions
 *
 * @param {string} email - The email to check
 * @returns {Object} Object with limited (boolean) and count (number) properties
 */
function rateLimitCheck(email) {
  const cache = CacheService.getScriptCache();
  const cacheKey = CACHE_PREFIX + email;

  // Get current submission count
  let count = cache.get(cacheKey);
  count = count ? parseInt(count) + 1 : 1;

  // Check if limit exceeded
  const limited = count > RATE_LIMIT_MAX_SUBMISSIONS;

  // Update cache with new count (expires after up to six hours)
  cache.put(cacheKey, String(count), RATE_LIMIT_WINDOW);

  return {
    limited: limited,
    count: count,
    remaining: Math.max(0, RATE_LIMIT_MAX_SUBMISSIONS - count + 1)
  };
}

// ============================================================================
// HELPER FUNCTIONS - SHEET OPERATIONS
// ============================================================================

/**
 * Gets the Leads sheet, creating it if necessary
 *
 * @returns {Sheet} The Leads sheet object
 */
function getSheet() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    createSheetHeaders(sheet);
  }

  return sheet;
}

/**
 * Creates headers for the Leads sheet
 *
 * @param {Sheet} sheet - The sheet to add headers to
 */
function createSheetHeaders(sheet) {
  const headers = [
    'Timestamp',
    'First Name',
    'Last Name',
    'Email',
    'Phone',
    'City',
    'Interest',
    'Source',
    'Message',
    'Status',
    'Notes'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  // Format header row
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4285F4');
  headerRange.setFontColor('#FFFFFF');

  // Set column widths
  sheet.setColumnWidth(1, 180); // Timestamp
  sheet.setColumnWidth(2, 120); // First Name
  sheet.setColumnWidth(3, 120); // Last Name
  sheet.setColumnWidth(4, 200); // Email
  sheet.setColumnWidth(5, 130); // Phone
  sheet.setColumnWidth(6, 120); // City
  sheet.setColumnWidth(7, 150); // Interest
  sheet.setColumnWidth(8, 100); // Source
  sheet.setColumnWidth(9, 250); // Message
  sheet.setColumnWidth(10, 100); // Status
  sheet.setColumnWidth(11, 200); // Notes

  // Freeze header row
  sheet.setFrozenRows(1);
}

const GUIDE_MAP = {
  'First-Time Buyer Checklist': {
    filename: 'First-Time-Buyer-Checklist.pdf',
    title: 'First-Time Buyer Checklist',
    description: 'Your complete step-by-step guide from pre-approval to closing day.'
  },
  'East Bay Investment Guide': {
    filename: 'East-Bay-Investment-Guide.pdf',
    title: 'East Bay Investment Guide',
    description: 'Rental yields, cap rates, and cash flow projections across all East Bay cities.'
  },
  'Relocating to East Bay': {
    filename: 'Relocating-to-East-Bay.pdf',
    title: 'Relocating to East Bay Guide',
    description: 'School districts, commute times, lifestyle, and housing costs compared.'
  }
};

const NEWSLETTER_SHEET_NAME = 'Newsletter';

/**
 * Adds a subscriber to the Newsletter sheet (deduplicates by email).
 * Creates the sheet with headers if it doesn't exist.
 *
 * @param {string} email - Subscriber's email
 * @param {string} firstName - Subscriber's first name (may be empty)
 * @param {string} lastName - Subscriber's last name (may be empty)
 */
function addNewsletterSubscriber(email, firstName, lastName) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sheet = ss.getSheetByName(NEWSLETTER_SHEET_NAME);

    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(NEWSLETTER_SHEET_NAME);
      sheet.getRange(1, 1, 1, 5).setValues([['Email', 'First Name', 'Last Name', 'Subscribed Date', 'Status']]);
      const headerRange = sheet.getRange(1, 1, 1, 5);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#0F1B2D');
      headerRange.setFontColor('#FFFFFF');
      sheet.setColumnWidth(1, 250);
      sheet.setColumnWidth(2, 140);
      sheet.setColumnWidth(3, 140);
      sheet.setColumnWidth(4, 180);
      sheet.setColumnWidth(5, 100);
      sheet.setFrozenRows(1);
    }

    // Check for duplicate email
    if (sheet.getLastRow() > 1) {
      const subscribers = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
      const existing = subscribers.find(row => String(row[0]).toLowerCase() === email.toLowerCase());
      if (existing) return existing[4] === 'Active';
    }

    // Add new subscriber
    sheet.appendRow([sheetText(email), sheetText(firstName), sheetText(lastName), new Date().toISOString(), 'Active']);
    return true;

  } catch (error) {
    Logger.log('Error adding newsletter subscriber: ' + error.toString());
    return false;
  }
}
