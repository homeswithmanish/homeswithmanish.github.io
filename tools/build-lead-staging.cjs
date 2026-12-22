/**
 * Build an ISOLATED Apps Script web app for manual QA. Never paste output into
 * the existing production project. No admin, market-data, email, or trigger
 * functions are included. The test app creates and uses its own spreadsheet.
 *
 * Usage: node tools/build-lead-staging.cjs > /tmp/HWM-QA.gs
 */
const fs = require('node:fs');
const path = require('node:path');
function extract(source, start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error('Source layout changed: ' + start);
  return source.slice(a, b).trim();
}
function buildSource(source) {
  const core = extract(source, 'function leadResponse(', '/**\n * Handles GET requests')
    .replace('function doPost(e)', 'function receiveQaLead(e)')
    .replace("if (requestData.action === 'marketdom') return handleMarketDomPost(requestData);", "if (requestData.action) return leadResponse(false, '', 'Invalid request');");
  if (!core.includes('function receiveQaLead(e)') || core.includes('handleMarketDomPost')) throw new Error('Unexpected production handler layout');
  const helpers = extract(source, 'function sanitizeInput(', '/**\n * Appends a new lead to the sheet');
  const config = extract(source, 'const RATE_LIMIT_WINDOW =', '// ============================================================================');
  const guides = extract(source, 'const GUIDE_MAP =', 'const WEBSITE_URL =');
  const newsletter = extract(source, 'const NEWSLETTER_SHEET_NAME =', '/**\n * Returns all active newsletter subscribers');
  const wrapper = `// STAGING ONLY: private spreadsheet, synthetic records, no email.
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
        typeof d.email !== 'string' || !/^qa[a-z0-9-]*@example\\.test$/i.test(d.email) ||
        (d.firstName && !/^QA(?: [a-z]+)?$/i.test(d.firstName)) ||
        (d.fullName && !/^QA(?: [a-z]+)?$/i.test(d.fullName)) ||
        (d.lastName && !/^Test$/i.test(d.lastName)) || d.phone ||
        !verifyQaSpreadsheet()) return leadResponse(false, '', 'Rejected QA fixture');
    delete d.qaToken;
    return receiveQaLead({postData:{contents:JSON.stringify(d)}});
  } catch (_) { return leadResponse(false, '', 'QA fixture rejected'); }
}
// Intentionally disabled: no real notifications or guide emails.
function sendNotificationEmail() {}
function sendGuideEmail() {}
`;
  return [wrapper, config, core, helpers, guides, newsletter].join('\n\n') + '\n';
}
module.exports = { buildSource };
if (require.main === module) process.stdout.write(buildSource(fs.readFileSync(path.resolve(__dirname,'../Google_Sheets_Backend.js'),'utf8')));
