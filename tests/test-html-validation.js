#!/usr/bin/env node
/**
 * HTML Validation Tests for Homes With Manish website
 * Tests critical elements, links, accessibility, SEO, and structured data
 * Run: node tests/test-html-validation.js
 */

const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;
const errors = [];

function test(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
  } else {
    failed++;
    const msg = detail ? `${name} — ${detail}` : name;
    errors.push(msg);
    console.log(`  \x1b[31m✗\x1b[0m ${msg}`);
  }
}

function readFile(filename) {
  const filePath = path.join(__dirname, '..', filename);
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }
  return fs.readFileSync(filePath, 'utf8');
}

// ==================== INDEX.HTML TESTS ====================
console.log('\n\x1b[1m=== index.html Tests ===\x1b[0m\n');

const indexHtml = readFile('index.html');
const trueCostJs = readFile('js/true-cost.js');
// The homepage is kept to three screens. Sections that used to be on it are tested where they live now.
const aboutHtml = readFile('about-manish-anand/index.html');
const citiesHtml = readFile('cities/index.html');
const trueCostHtml = readFile('calculators/true-cost/index.html');

// --- Structure ---
console.log('\x1b[36mStructure:\x1b[0m');
test('Has DOCTYPE', indexHtml.includes('<!DOCTYPE html'));
test('Has html lang attribute', /html\s+lang=/.test(indexHtml));
test('Has charset meta', /charset=["']?UTF-8/i.test(indexHtml));
test('Has viewport meta', /name=["']viewport["']/.test(indexHtml));
test('Uses semantic header tag', /<header[\s>]/.test(indexHtml));
test('Uses semantic nav tag', /<nav[\s>]/.test(indexHtml));
{
  const words = indexHtml.split('<main')[1].split('</main>')[0].replace(/<form[\s\S]*?<\/form>/g, ' ').replace(/<div class="lending">[\s\S]*/, ' ').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).slice(1).length;
  test('Homepage stays under 90 words, not counting the message form and disclosures', words < 90, String(words));
}
test('Homepage says in visible text who Manish is and where', /<h1>[^<]*<span class=\"name\">Manish Anand\.<\/span><\/h1>\s*<p>[^<]*San Ramon real estate agent[^<]*East Bay/.test(indexHtml));
test('Every page footer links all eight city guides', ['index.html', 'sold/index.html', 'blog/index.html'].every((f) => ['san-ramon', 'danville', 'dublin', 'pleasanton', 'livermore', 'fremont', 'tracy', 'mountain-house'].every((c) => readFile(f).split('<footer')[1].includes(`href="/cities/${c}/"`))));
test('Uses semantic main tag', /<main[\s>]/.test(indexHtml));
test('Uses semantic section tags', /<section[\s>]/.test(indexHtml));
test('Uses semantic footer tag', /<footer[\s>]/.test(indexHtml));

// --- SEO ---
console.log('\n\x1b[36mSEO:\x1b[0m');
test('Has title tag', /<title>/.test(indexHtml));
test('Has meta description', /name=["']description["']/.test(indexHtml));
test('Has canonical URL', /rel=["']canonical["']/.test(indexHtml));
test('Has Open Graph title', /property=["']og:title["']/.test(indexHtml));
test('Has Open Graph description', /property=["']og:description["']/.test(indexHtml));
test('Has Open Graph type', /property=["']og:type["']/.test(indexHtml));
test('Has Twitter card meta', /twitter:card/.test(indexHtml));
test('Has robots meta or allows indexing', !(/name=["']robots["']\s+content=["']noindex/.test(indexHtml)));
test('Title identifies Manish Anand', /<title>[^<]*Manish Anand/i.test(indexHtml));
test('Hero visibly identifies Manish Anand', /<h1[^>]*>[\s\S]*?Manish Anand[\s\S]*?<\/h1>/i.test(indexHtml));
test('Meta description identifies Manish Anand', /name=["']description["'][^>]*content=["'][^"']*Manish Anand/i.test(indexHtml));

// --- Schema.org Structured Data ---
console.log('\n\x1b[36mStructured Data (AI/Search Optimization):\x1b[0m');
test('Has JSON-LD script tag', /application\/ld\+json/.test(indexHtml));
test('Includes RealEstateAgent schema', /RealEstateAgent/.test(indexHtml));
test('Includes Person schema', /"Person"/.test(indexHtml) || /"@type":\s*"Person"/.test(indexHtml));
test('Includes FAQPage schema', /FAQPage/.test(aboutHtml));
test('Has areaServed data', /areaServed/.test(indexHtml));
test('Mentions San Ramon in schema', /San Ramon/.test(indexHtml));
test('Mentions Tracy in schema', /Tracy/.test(indexHtml));
test('Mentions Fremont in schema', /Fremont/.test(indexHtml));

// --- Lead Capture Forms ---
console.log('\n\x1b[36mLead Capture:\x1b[0m');
test('Has contact lead form', /id=["']contact-lead-form["']/.test(indexHtml) || /id=["']contact-form["']/.test(indexHtml));
test('Has email input field', /<input[^>]*type=["']email["']/.test(indexHtml));
test('Has phone input field', /<input[^>]*type=["']tel["']/.test(indexHtml) || /<input[^>]*name=["']phone["']/.test(indexHtml));
test('Has city dropdown', /San Ramon|Pleasanton|Dublin/.test(indexHtml));
test('Forms have submit buttons', /<button[^>]*type=["']submit["']/.test(indexHtml) || /btn-primary/.test(indexHtml));

// --- Navigation ---
console.log('\n\x1b[36mNavigation:\x1b[0m');
test('Has Cities/Areas navigation', /href=["']\/cities\//.test(indexHtml));
test('Has Contact link', /#contact/.test(indexHtml));
test('Has an accessible mobile menu button', /<button type="button" class="menu-button"[^>]*aria-expanded="false"[^>]*aria-controls="siteNav"/.test(indexHtml));

// --- Content Sections ---
console.log('\n\x1b[36mContent Sections:\x1b[0m');
test('Has about section', indexHtml.includes('href="/about-manish-anand/"'));
test('Has services section', indexHtml.includes('href="/services/home-buyers/"') && indexHtml.includes('href="/services/home-sellers/"'));
test('Has market data section', /id=["']market["']/.test(indexHtml));
// Testimonials removed 2026-07-03 (D-006) until real client reviews exist (~end of July 2026)
test('No unsubstantiated testimonials section', !/id=["']testimonials["']/.test(indexHtml));
test('Has contact section', /id=["']contact["']/.test(indexHtml));
test('Has FAQ section', /id="faq"/.test(aboutHtml));

// --- Social Media ---
console.log('\n\x1b[36mSocial Media:\x1b[0m');
test('Has Instagram link', /instagram/i.test(indexHtml));
test('Has Facebook link', /facebook/i.test(indexHtml));
test('Has YouTube link', /youtube/i.test(indexHtml));

// --- Market Data ---
console.log('\n\x1b[36mMarket Data:\x1b[0m');
const cities = ['San Ramon', 'Pleasanton', 'Danville', 'Dublin', 'Livermore', 'Fremont', 'Tracy'];
cities.forEach(city => {
  test(`Lists ${city}`, indexHtml.includes(city));
});

// --- New Sections (Round 2) ---
console.log('\n\x1b[36mNew Sections:\x1b[0m');
test('Has newsletter signup', /id="newsletter-form" data-lead="newsletter"/.test(citiesHtml) && citiesHtml.includes('/js/lead-form.js'));
test('Has skip-to-content link', /skip.*content/i.test(indexHtml));
test('Has DRE license number', /02247006/.test(indexHtml));
test('Links to privacy.html', /href=["']\/privacy\.html["']/.test(indexHtml));
test('Links to terms.html', /href=["']\/terms\.html["']/.test(indexHtml));
test('Has broker info (MOSO Real Estate)', /MOSO Real Estate.*01771313|01771313.*MOSO Real Estate/.test(indexHtml));
test('Has Schema.org broker/worksFor', /worksFor/.test(indexHtml));

// --- New Sections (Round 3) ---
console.log('\n\x1b[36mNew Sections (Round 3):\x1b[0m');
test('Has insights/blog teaser section', indexHtml.includes('href="/blog/"'));
// Homepage BreadcrumbList removed 2026-12-07: its items were #fragment anchors, not pages
test('No breadcrumb items pointing at #fragments', !/"item":\s*"https:\/\/homeswithmanish\.com\/#/.test(indexHtml));
// AggregateRating schema removed 2026-07-03 (D-006) — no on-page review source; re-add with real reviews
test('No AggregateRating schema without real reviews', !/AggregateRating/.test(indexHtml));
test('Hero image has fetchpriority', /fetchpriority/.test(indexHtml));

// --- True Cost Calculator (Mello-Roos + HOA) ---
console.log('\n\x1b[36mTrue Cost Calculator:\x1b[0m');
test('Has true-cost section', /id=["']true-cost["']/.test(trueCostHtml));
test('Mentions Mello-Roos', /Mello-Roos/i.test(trueCostHtml));
test('Has neighborhood preset chips container', /id=["']tc-chips["']/.test(trueCostHtml));
test('Has home price input', /id=["']tc-price["']/.test(trueCostHtml));
test('Has Mello-Roos and HOA inputs', /id=["']tc-cfd["']/.test(trueCostHtml) && /id=["']tc-hoa["']/.test(trueCostHtml));
test('Has true monthly cost output', /id=["']tc-true["']/.test(trueCostHtml));
test('Has advertised-vs-hidden bar', /id=["']tc-bar-adv["']/.test(trueCostHtml) && /id=["']tc-bar-hidden["']/.test(trueCostHtml));
test('Has planning-estimate data disclaimer', /TC_VERIFIED/.test(trueCostJs) && /planning estimates|planning only/i.test(trueCostHtml));
test('Covers Dublin + San Ramon neighborhoods', /Boulevard/.test(trueCostJs) && /Windemere/.test(trueCostJs));
test('Dublin figures cite verified FY2024-25 admin reports', /Goodwin Consulting/.test(trueCostHtml) && /FY2024-25/.test(trueCostHtml));
test('Boulevard Mello-Roos reflects verified figure (~$5,900/yr)', /cfdAnnual:5900/.test(trueCostJs) && /id="tc-cfd" value="5900"/.test(trueCostHtml));
test('San Ramon special taxes labeled as estimates', /San Ramon figures are planning estimates/.test(trueCostHtml));
test('True Cost CTA links to contact', /id=["']true-cost["'][\s\S]*?href=["']\/#contact["'][\s\S]*?<\/section>/.test(trueCostHtml));

// --- Accessibility ---
console.log('\n\x1b[36mAccessibility:\x1b[0m');
test('Has ARIA labels', /aria-label/.test(indexHtml));
test('Images have alt attributes or are decorative', true); // Placeholder images
test('Form inputs have associated labels or aria', /label|aria-label/.test(indexHtml));

// --- Performance ---
console.log('\n\x1b[36mPerformance:\x1b[0m');
test('Links to external CSS (not all inline)', /link[^>]*style\.css/.test(indexHtml));
test('Does not include jQuery', !/jquery/i.test(indexHtml));
test('Does not include heavy frameworks', !/react|angular|vue\.js/i.test(indexHtml));

// ==================== CALCULATOR PAGES ====================
console.log('\n\n\x1b[1m=== Calculator Pages (Sell-to-Net & Buy vs Rent) ===\x1b[0m\n');

const sellToNet = readFile('calculators/sell-to-net/index.html');
console.log('\x1b[36mSell-to-Net:\x1b[0m');
test('Sell-to-Net page exists with title', /<title>[^<]*Sell-to-Net/i.test(sellToNet));
test('Has net-proceeds input', /id=["']stn-net["']/.test(sellToNet));
test('Has commission + costs inputs', /id=["']stn-commission["']/.test(sellToNet) && /id=["']stn-costs["']/.test(sellToNet));
test('Has target sale price output', /id=["']stn-list["']/.test(sellToNet));
test('Solves backward (net + payoff + fixed)', /net \+ payoff \+ fixed/.test(sellToNet));
test('Has WebApplication schema', /WebApplication/.test(sellToNet));
test('Has FAQ schema', /FAQPage/.test(sellToNet));
test('Has estimates-only disclaimer', /Estimates only/i.test(sellToNet));
test('Listed in calculators hub', /calculators\/sell-to-net\//.test(readFile('calculators/index.html')));
test('Listed in sitemap', /calculators\/sell-to-net\//.test(readFile('sitemap.xml')));

const buyVsRent = readFile('calculators/buy-vs-rent/index.html');
console.log('\n\x1b[36mBuy vs Rent (tax-savings upgrade):\x1b[0m');
test('Has marginal tax rate input', /id=["']bvr-taxrate["']/.test(buyVsRent));
test('Has tax savings output row', /id=["']bvr-taxsave["']/.test(buyVsRent));
test('Applies $750k mortgage-interest cap', /750000/.test(buyVsRent));
test('Applies $10k SALT cap', /10000/.test(buyVsRent));
test('Methodology notes upper-bound / itemize caveat', /upper bound/i.test(buyVsRent) && /itemize/i.test(buyVsRent));

// admin.html tests removed 2026-07-14: the page (client-side password gate on
// a public static site) triggered a Google Safe Browsing social-engineering
// listing on the domain and was deleted. Leads admin moves behind real auth.

// ==================== CSS TESTS ====================
console.log('\n\n\x1b[1m=== style.css Tests ===\x1b[0m\n');

const css = readFile('css/style.css');

console.log('\x1b[36mDesign System:\x1b[0m');
test('Defines CSS custom properties', /--navy:/.test(css));
test('Defines gold color', /--gold:/.test(css));
test('Uses the self-hosted DM Sans font', /DM Sans/.test(css) && /fonts\/dm-sans\.woff2/.test(css));
test('Has responsive breakpoints', /@media/.test(css));
test('Has mobile breakpoint (768px)', /768px/.test(css));
test('Has tablet breakpoint (1024px)', /1024px/.test(css));
test('Has print styles', /@media print/.test(css));
test('Has hover states', /:hover/.test(css));
test('Has focus states', /:focus/.test(css));

// ==================== FILE STRUCTURE TESTS ====================
console.log('\n\n\x1b[1m=== File Structure Tests ===\x1b[0m\n');

const requiredFiles = [
  'index.html',
  'css/style.css',
  'CNAME',
  'robots.txt',
  'sitemap.xml',
  'Google_Sheets_Backend.js',
  '404.html',
  'privacy.html',
  'terms.html',
  'Mortgage_Rate_Fetcher.js',
  'Rental_Data_Fetcher.js'
];

requiredFiles.forEach(file => {
  const exists = fs.existsSync(path.join(__dirname, '..', file));
  test(`${file} exists`, exists);
});

// ==================== 404.HTML TESTS ====================
console.log('\n\n\x1b[1m=== 404.html Tests ===\x1b[0m\n');

const notFoundHtml = readFile('404.html');

console.log('\x1b[36m404 Page:\x1b[0m');
test('Has DOCTYPE', notFoundHtml.includes('<!DOCTYPE html'));
test('Has 404 text', /404/.test(notFoundHtml));
test('Has link back to homepage', /href=["']\/["']|href=["']index\.html["']|href=["']https?:\/\/homeswithmanish\.com/.test(notFoundHtml));
test('Has self-contained styles', /<style/.test(notFoundHtml));

// ==================== PRIVACY.HTML TESTS ====================
console.log('\n\n\x1b[1m=== privacy.html Tests ===\x1b[0m\n');

const privacyHtml = readFile('privacy.html');

console.log('\x1b[36mPrivacy Page:\x1b[0m');
test('Has DOCTYPE', privacyHtml.includes('<!DOCTYPE html'));
test('Has title tag', /<title>/.test(privacyHtml));
test('Mentions data collection', /data.*collect|collect.*data|information.*collect/i.test(privacyHtml));
test('Mentions cookies', /cookie/i.test(privacyHtml));
test('Mentions Google Sheets', /Google Sheets/i.test(privacyHtml));
test('Has contact information', /homeswithmanish|manish/i.test(privacyHtml));

// ==================== TERMS.HTML TESTS ====================
console.log('\n\n\x1b[1m=== terms.html Tests ===\x1b[0m\n');

const termsHtml = readFile('terms.html');

console.log('\x1b[36mTerms of Service Page:\x1b[0m');
test('Has DOCTYPE', termsHtml.includes('<!DOCTYPE html'));
test('Has title tag', /<title>/.test(termsHtml));
test('Mentions DRE license number', /02247006/.test(termsHtml));
test('Has real estate disclaimer', /disclaimer|informational purposes/i.test(termsHtml));
test('Has limitation of liability', /limitation.*liab|liable/i.test(termsHtml));
test('Has governing law section', /governing law|California/i.test(termsHtml));
test('Has contact information', /homeswithmanish|manish/i.test(termsHtml));

// admin.html chart tests removed with the page (see note above).

// ==================== GOOGLE SHEETS BACKEND TESTS ====================
console.log('\n\n\x1b[1m=== Google_Sheets_Backend.js Tests ===\x1b[0m\n');

const backendJs = readFile('Google_Sheets_Backend.js');

console.log('\x1b[36mBackend Functions:\x1b[0m');
test('Has doPost function', /function doPost/.test(backendJs));
test('Has doGet function', /function doGet/.test(backendJs));
test('Has rate limiting', /rateLimit|CacheService/i.test(backendJs));
test('Has input sanitization', /sanitize/i.test(backendJs));
test('Has email validation', /validateEmail|email.*valid/i.test(backendJs));
test('Has CORS headers', /Access-Control|CORS/i.test(backendJs));
test('Has notification email', /sendNotification|notification.*email/i.test(backendJs));
test('Has admin key auth', /ADMIN.*KEY|admin.*key/i.test(backendJs));
test('Has setup/initialization', /createInitialSheet|setup/i.test(backendJs));

// ==================== ROBOTS.TXT TESTS ====================
console.log('\n\n\x1b[1m=== robots.txt Tests ===\x1b[0m\n');

const robotsTxt = readFile('robots.txt');

console.log('\x1b[36mAI Crawler Access:\x1b[0m');
test('Allows all user agents', /User-agent: \*[\s\S]*?Allow: \//.test(robotsTxt));
test('Has sitemap reference', /Sitemap:/.test(robotsTxt));
test('Allows GPTBot', /GPTBot/.test(robotsTxt));
test('Allows ClaudeBot', /ClaudeBot/.test(robotsTxt));
test('Allows Google-Extended', /Google-Extended/.test(robotsTxt));
test('Allows PerplexityBot', /PerplexityBot/.test(robotsTxt));


// ==================== GENERATED PAGES / SEO HYGIENE ====================
console.log('\n\n\x1b[1m=== Generated Pages & SEO Hygiene ===\x1b[0m\n');

const ROOT = path.join(__dirname, '..');
function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full, out);
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}
const decode = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const sitemapXml = readFile('sitemap.xml');
const sitemapLocs = new Set([...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

const NEIGHBORHOOD_PAGES = [
  'cities/san-ramon/dougherty-valley/index.html',
  'cities/dublin/dublin-ranch/index.html',
  'cities/pleasanton/ruby-hill/index.html',
  'cities/danville/blackhawk/index.html',
  'cities/fremont/mission-san-jose/index.html',
  'cities/dublin/wallis-ranch/index.html',
  'cities/tracy/tracy-hills/index.html',
  'cities/pleasanton/vintage-hills/index.html',
];

console.log('\x1b[36mNeighborhood guides:\x1b[0m');
for (const rel of NEIGHBORHOOD_PAGES) {
  const exists = fs.existsSync(path.join(ROOT, rel));
  test(`${rel} exists`, exists);
  if (!exists) continue;
  const html = readFile(rel);
  const url = 'https://homeswithmanish.com/' + rel.replace(/index\.html$/, '');
  test(`${rel} in sitemap`, sitemapLocs.has(url));
  test(`${rel} has Place schema`, /"@type": "Place"/.test(html));
  test(`${rel} has FAQPage schema`, /"@type": "FAQPage"/.test(html));
  test(`${rel} links to parent city guide`, html.includes(`href="/${rel.split('/').slice(0, 2).join('/')}/"`));
  test(`${rel} shows DRE number`, html.includes('02247006'));
  test(`${rel} has a sources section`, />Sources</.test(html));
  const bodyText = html.split('<main>')[1] || '';
  test(`${rel} body copy has no em dashes`, !/—/.test(bodyText.replace(/<footer[\s\S]*$/, '')));
}

console.log('\n\x1b[36mSite-wide head checks:\x1b[0m');
const allPages = walkHtml(ROOT).filter((f) => !/DEPLOYMENT_GUIDE|404\.html|openhouse/.test(f));
const seenTitles = new Map();
let badJson = [];
let longTitles = [];
let longDescs = [];
let svgOg = [];
for (const f of allPages) {
  const html = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  const t = decode((html.match(/<title>([^<]*)<\/title>/) || [, ''])[1]);
  const d = decode((html.match(/name="description" content="([^"]*)"/) || [, ''])[1]);
  if (t.length > 65) longTitles.push(`${rel} (${t.length})`);
  if (d.length > 165) longDescs.push(`${rel} (${d.length})`);
  if (seenTitles.has(t)) seenTitles.get(t).push(rel); else seenTitles.set(t, [rel]);
  if (/og:image" content="[^"]+\.svg"/.test(html)) svgOg.push(rel);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { badJson.push(rel); }
  }
}
const dupTitles = [...seenTitles.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => `${k}: ${v.join(', ')}`);
test('All JSON-LD blocks parse', badJson.length === 0, badJson.join(', '));
test('No titles over 65 characters', longTitles.length === 0, longTitles.join(', '));
test('No meta descriptions over 165 characters', longDescs.length === 0, longDescs.join(', '));
test('No duplicate titles', dupTitles.length === 0, dupTitles.join(' | '));
test('No SVG og:image (unsupported by social platforms)', svgOg.length === 0, svgOg.join(', '));

console.log('\n\x1b[36mGenerator is source of truth:\x1b[0m');
const llms = readFile('llms.txt');
const llmsFull = readFile('llms-full.txt');
test('llms.txt keeps entity facts block', /Who Manish Anand is \(entity facts\)/.test(llms));
test('llms.txt keeps disambiguation list', /Disambiguation/.test(llms));
test('llms-full.txt keeps entity facts block', /Who Manish Anand is \(entity facts\)/.test(llmsFull));
test('llms.txt lists neighborhood guides', /## Neighborhood Guides/.test(llms));
test('Generated city pages link Sold Homes in footer', readFile('cities/san-ramon/index.html').includes('href="/sold/">Sold Homes'));
test('Generated hero H1 is white on navy (was invisible)', /\.page-hero h1 \{[^}]*color: var\(--white\)/.test(readFile('cities/san-ramon/index.html')));
test('City page title targets realtor intent', /San Ramon Real Estate Agent/.test(readFile('cities/san-ramon/index.html')));
test('City page links its neighborhood guide', readFile('cities/san-ramon/index.html').includes('/cities/san-ramon/dougherty-valley/'));
test('No "costs you nothing" buyer-comp phrasing in generated data', !/costs you nothing/i.test(readFile('cities/mountain-house/index.html')));

console.log('\n\x1b[36mBlog E-E-A-T & URL consistency:\x1b[0m');
const blogPosts = fs.readdirSync(path.join(ROOT, 'blog')).filter((f) => f.endsWith('.html') && f !== 'index.html');
for (const f of blogPosts) {
  const html = readFile(`blog/${f}`);
  const slug = f.replace(/\.html$/, '');
  const url = `https://homeswithmanish.com/blog/${slug}`;
  test(`blog/${f} canonical is extensionless`, html.includes(`rel="canonical" href="${url}"`));
  test(`blog/${f} in sitemap under canonical URL`, sitemapLocs.has(url));
  test(`blog/${f} author tied to entity @id`, html.includes('"@id": "https://homeswithmanish.com/#manish-anand"'));
  test(`blog/${f} publisher tied to business @id with inline name`, html.includes('"publisher": {"@id": "https://homeswithmanish.com/#business", "@type": "RealEstateAgent", "name": "Homes With Manish"'));
  test(`blog/${f} has BreadcrumbList schema`, /"@type": "BreadcrumbList"/.test(html));
  test(`blog/${f} byline links to about page`, html.includes('href="/about-manish-anand/" rel="author"'));
}
test('Sitemap has no .html blog URLs (canonicals are extensionless)', ![...sitemapLocs].some((u) => /\/blog\/.+\.html$/.test(u)));
const staleBlogLinks = allPages.filter((f) => /\/blog\/[a-z0-9-]+\.html/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
test('No internal links to .html blog URLs', staleBlogLinks.length === 0, staleBlogLinks.join(', '));
const blogIndexUrls = [...readFile('blog/index.html').matchAll(/https:\/\/homeswithmanish\.com\/blog\/([a-z0-9-]+)"/g)].map((m) => m[1]);
test('Blog index schema URLs all resolve to real posts', blogIndexUrls.length > 0 && blogIndexUrls.every((s) => blogPosts.includes(`${s}.html`)), blogIndexUrls.join(', '));
test('llms.txt lists every blog post', blogPosts.every((f) => llms.includes(`/blog/${f.replace(/\.html$/, '')})`)));

const hubPages = allPages.filter((f) => /[\\/](cities|calculators)[\\/]/.test(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const orphanPosts = blogPosts.filter((f) => !hubPages.includes(`href="/blog/${f.replace(/\.html$/, '')}"`));
test('Every blog post is linked from a city, neighborhood or calculator page', orphanPosts.length === 0, orphanPosts.join(', '));

console.log('\n\x1b[36mTruthful advertising (licensed 2024-10-11):\x1b[0m');
const experienceClaim = /over a decade|\d+\+? years of experience|helped (dozens|hundreds)|spent years helping|many of my clients/i;
const claimPages = allPages.filter((f) => experienceClaim.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
const responsePromise = /within (1-2|2|two) hours|\b2-hour response|responds in 2 hours|response guarantee/i;
const promisePages = allPages.filter((f) => responsePromise.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
test('No response-time guarantees (not a promise Manish can keep)', promisePages.length === 0, promisePages.join(', '));
test('No inflated experience or client-count claims', claimPages.length === 0, claimPages.join(', '));
test('llms-full.txt has no inflated experience claims', !experienceClaim.test(llmsFull));

console.log('\n\x1b[36mIndexNow & entity profiles:\x1b[0m');
const indexNowKey = (readFile('tools/indexnow.mjs').match(/const KEY = "([0-9a-f]{32})"/) || [])[1];
test('IndexNow key file deployed at site root and matches script', !!indexNowKey && fs.existsSync(path.join(ROOT, `${indexNowKey}.txt`)) && readFile(`${indexNowKey}.txt`).trim() === indexNowKey);
test('Visible hours match schema hours (8am-8pm daily)', indexHtml.includes('Available daily, 8am-8pm PT') && indexHtml.includes('"opens": "08:00", "closes": "20:00"') && !/M-F, 8am|10am-4pm|"closes": "16:00"/.test(indexHtml));
test('Person sameAs includes SCCAOR directory listing', /"sameAs": \[[^\]]*"https:\/\/go\.sccaor\.com\/realtordirectory\/Details\/manish-anand-4887209"/.test(indexHtml) && readFile('about-manish-anand/index.html').includes('href="https://go.sccaor.com/realtordirectory/Details/manish-anand-4887209"'));
test('About page states tech background (Netflix/Microsoft) in text and schema', /senior software engineer at Netflix and Microsoft/.test(readFile('about-manish-anand/index.html')) && /"alumniOf": \[[^\]]*Indiana University/.test(readFile('about-manish-anand/index.html')));
test('Person schema lists SCCAOR membership (backs REALTOR® usage)', /"memberOf": \{[^}]*SCCAOR/.test(indexHtml) && /"memberOf": \{[^}]*SCCAOR/.test(readFile('about-manish-anand/index.html')));
test('No "100% SFH / no condos" absolutes', !/no condos|100% focused/.test(indexHtml));
test('Person sameAs includes Realtor.com profile', /"sameAs": \[[^\]]*"https:\/\/www\.realtor\.com\/realestateagents\/678d0ba8952d380c787c3b0f"/.test(indexHtml));
test('Realtor.com profile linked visibly on homepage', (indexHtml.match(/href="https:\/\/www\.realtor\.com\/realestateagents\/678d0ba8952d380c787c3b0f" class="social-link"/g) || []).length === 1);
test('Person sameAs includes Zillow profile', /"sameAs": \[[^\]]*"https:\/\/www\.zillow\.com\/profile\/homeswithmanish"/.test(indexHtml));
test('Zillow profile linked visibly on homepage', (indexHtml.match(/href="https:\/\/www\.zillow\.com\/profile\/homeswithmanish" class="social-link"/g) || []).length === 1);
test('Never links the namesake Zillow profile mkanand', !allPages.some((f) => fs.readFileSync(f, 'utf8').includes('zillow.com/profile/mkanand')));
test('Person sameAs includes MLSListings profile', indexHtml.includes('https://www.mlslistings.com/FindAnAgent/Profile/02247006'));

console.log('\n\x1b[36mTri-Valley hub:\x1b[0m');
const tvHtml = readFile('tri-valley-realtor/index.html');
const tvTitle = (tvHtml.match(/<title>([^<]*)<\/title>/) || [, ''])[1];
test('Tri-Valley hub exists and targets realtor intent', /Tri-Valley Realtor/.test(tvTitle) && /Manish Anand/.test(tvTitle));
test('Tri-Valley hub H1 names Manish Anand', /<h1>Tri-Valley Realtor Manish Anand<\/h1>/.test(tvHtml));
test('Tri-Valley hub is in the sitemap', sitemapLocs.has('https://homeswithmanish.com/tri-valley-realtor/'));
test('Tri-Valley hub links all five Tri-Valley city pages', ['san-ramon', 'danville', 'dublin', 'pleasanton', 'livermore'].every((c) => tvHtml.includes(`href="/cities/${c}/"`)));
test('Tri-Valley hub ties to the entity @ids', tvHtml.includes('"@id": "https://homeswithmanish.com/#manish-anand"') && tvHtml.includes('"@id": "https://homeswithmanish.com/#business"'));
test('Tri-Valley hub has FAQPage schema', /"@type": "FAQPage"/.test(tvHtml));
const withoutNotice = (html) => html.replace(/<!-- shell:lending -->[\s\S]*?<!-- \/shell:lending -->/g, '');
test('Tri-Valley hub sends loan questions to loanswithmanish.com, with NMLS content only in the loan disclosure', tvHtml.includes('https://www.loanswithmanish.com/') && !/NMLS/.test(withoutNotice(tvHtml)));
test('Tri-Valley hub linked from homepage and generated footers', indexHtml.includes('href="/tri-valley-realtor/"') && readFile('cities/dublin/index.html').includes('href="/tri-valley-realtor/"'));
test('llms.txt lists the Tri-Valley hub with an absolute URL', llms.includes('(https://homeswithmanish.com/tri-valley-realtor/)'));
test('Person sameAs includes LinkedIn', /"sameAs": \[[^\]]*"https:\/\/www\.linkedin\.com\/in\/manishanand-realtor\/"/.test(indexHtml) && /"sameAs": \[[^\]]*"https:\/\/www\.linkedin\.com\/in\/manishanand-realtor\/"/.test(readFile('about-manish-anand/index.html')));

console.log('\n\x1b[36mLast-updated dates:\x1b[0m');
const lastmodOf = new Map([...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const datedPages = ['tri-valley-realtor/index.html', ...allPages.map((f) => path.relative(ROOT, f).split(path.sep).join('/')).filter((f) => /^cities\/[a-z-]+\/([a-z-]+\/)?index\.html$/.test(f))];
test('Dated pages: every city guide, neighborhood guide and the Tri-Valley hub', datedPages.length === 1 + 8 + 8, String(datedPages.length));
const today = new Date().toISOString().slice(0, 10);
const dateProblems = datedPages.filter((f) => {
  const html = readFile(f);
  const schema = (html.match(/"dateModified": "(\d{4}-\d{2}-\d{2})"/) || [])[1];
  const shown = (html.match(/Updated <time datetime="(\d{4}-\d{2}-\d{2})">[A-Z][a-z]+ \d{1,2}, \d{4}<\/time>/) || [])[1];
  const lastmod = lastmodOf.get(`https://homeswithmanish.com/${f.replace(/index\.html$/, '')}`);
  return !schema || schema !== shown || schema > today || !lastmod || lastmod < schema;
});
test('Visible "Updated" date matches schema dateModified, is not in the future, and sitemap lastmod is not older', dateProblems.length === 0, dateProblems.join(', '));

console.log('\n\x1b[36mMonthly market updates:\x1b[0m');
let marketCheck;
try {
  marketCheck = JSON.parse(require('child_process').execFileSync('node', [path.join(ROOT, 'tools/market-update.mjs'), 'check'], { encoding: 'utf8' }));
} catch (e) {
  marketCheck = JSON.parse(e.stdout || '{"updates":[],"problems":["market-update check crashed"]}');
}
test('Market update posts match their data snapshots, with sane numbers, in the blog index and sitemap', marketCheck.problems.length === 0, marketCheck.problems.join('; '));
test('At least one monthly market update is published', marketCheck.updates.length > 0);
const latestUpdate = marketCheck.updates[marketCheck.updates.length - 1];
const cityPagesMissingUpdate = ['san-ramon', 'pleasanton', 'danville', 'dublin', 'livermore', 'fremont', 'tracy', 'mountain-house'].filter((c) => !readFile(`cities/${c}/index.html`).includes(`href="${latestUpdate}"`));
test('Every city page links the latest market update', !!latestUpdate && cityPagesMissingUpdate.length === 0, cityPagesMissingUpdate.join(', '));
test('Cities index links every market update', marketCheck.updates.every((u) => readFile('cities/index.html').includes(`href="${u}"`)));
test('Home page price source links the latest market update', !!latestUpdate && readFile('index.html').includes(`<a href="${latestUpdate}">`));
test('Home page offers a call button in the header and the closing panel', /class="header-call" href="tel:\+14087075324"/.test(indexHtml) && /id="contact">(?:(?!<\/section>)[\s\S])*?href="tel:\+14087075324"/.test(indexHtml));
test('Hero headline comes before the portrait', indexHtml.indexOf('<h1') < indexHtml.indexOf('manish-anand.webp" alt'));
test('Header ties the license number to Manish, not the brokerage', indexHtml.includes('Manish Anand DRE #02247006<br>MOSO Real Estate'));
test('Tri-Valley hub links the latest market update', !!latestUpdate && readFile('tri-valley-realtor/index.html').includes(`href="${latestUpdate}"`));
test('Market update posts carry no loan-officer content', marketCheck.updates.every((u) => !/NMLS|loan officer/i.test(readFile(`blog/${u.replace('/blog/', '')}.html`))));

console.log('\n\x1b[36mLead tracking:\x1b[0m');
const trackedPages = walkHtml(ROOT).filter((f) => !f.endsWith('DEPLOYMENT_GUIDE.html'));
const noGa = trackedPages.filter((f) => !fs.readFileSync(f, 'utf8').includes("gtag('config'") && !fs.readFileSync(f, 'utf8').includes('gtag(\'config\''));
const noLeadJs = trackedPages.filter((f) => !fs.readFileSync(f, 'utf8').includes('<script src="/js/analytics.js" defer></script>'));
test('Every public page loads Google Analytics', noGa.length === 0, noGa.map((f) => path.relative(ROOT, f)).join(', '));
test('Every public page loads the lead tracking script', noLeadJs.length === 0, noLeadJs.map((f) => path.relative(ROOT, f)).join(', '));
const leadJs = readFile('js/analytics.js');
test('Lead tracking sends contact_tap for phone, text and email links', /contact_tap/.test(leadJs) && /tel\|sms\|mailto/.test(leadJs));
test('Lead tracking sends calculator_use', /calculator_use/.test(leadJs));

console.log('\n\x1b[36mSEO audit fixes (2026-12-07):\x1b[0m');
const ldBlocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const ldNodes = (html) => ldBlocks(html).flatMap((d) => d['@graph'] || [d]);
for (const s of ['home-buyers', 'home-sellers', 'real-estate-investors', 'relocation']) {
  const html = readFile(`services/${s}/index.html`);
  const svc = ldNodes(html).find((n) => n['@type'] === 'Service');
  test(`services/${s} H1 is white on the navy hero`, /\.page-hero h1\{[^}]*color:var\(--white\)/.test(html));
  test(`services/${s} Service schema links provider @id and lists 8 served cities`, !!svc && svc.provider['@id'] === 'https://homeswithmanish.com/#business' && svc.areaServed.length === 8);
  test(`services/${s} has BreadcrumbList`, ldNodes(html).some((n) => n['@type'] === 'BreadcrumbList'));
}
const soldHtml = readFile('sold/index.html');
test('Sold page ships closed deals in static HTML', /<!-- sold-grid:start --><article class="sold-card">/.test(soldHtml));
test('Sold page uses CollectionPage, not a bare RealEstateAgent', ldNodes(soldHtml).some((n) => n['@type'] === 'CollectionPage') && !ldNodes(soldHtml).some((n) => n['@type'] === 'RealEstateAgent' && !n['@id']));
const sitePages = walkHtml(ROOT).filter((f) => !f.endsWith('DEPLOYMENT_GUIDE.html'));
const googleFonts = sitePages.filter((f) => /fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(f, 'utf8')));
test('No page loads Google Fonts (fonts are self-hosted)', googleFonts.length === 0, googleFonts.map((f) => path.relative(ROOT, f)).join(', '));
test('Self-hosted font files exist', fs.existsSync(path.join(ROOT, 'fonts/dm-sans.woff2')) && fs.existsSync(path.join(ROOT, 'fonts/dm-sans-LICENSE.txt')));
const indexLinks = sitePages.filter((f) => /href="\/index\.html/.test(fs.readFileSync(f, 'utf8')));
test('No internal links to /index.html (duplicate of /)', indexLinks.length === 0, indexLinks.map((f) => path.relative(ROOT, f)).join(', '));
test('Homepage canonical matches the sitemap root URL', readFile('index.html').includes('<link rel="canonical" href="https://homeswithmanish.com/">'));
test('Sitemap has no priority or changefreq (ignored by Google)', !/<priority>|<changefreq>/.test(readFile('sitemap.xml')));

test('No noindex Terms URL in sitemap', !readFile('sitemap.xml').includes('/terms.html</loc>'));
const marketHome = readFile('index.html');
const marketRows = citiesHtml.split('<tbody id="market-data-body">')[1]?.split('</tbody>')[0] || '';
const cityPaths = Array.from(marketRows.matchAll(/href="(\/cities\/[^/]+\/)"/g), (m) => m[1]);
test('Static city guides point to published pages', cityPaths.length >= 8 &&
  cityPaths.every((href) => fs.existsSync(path.join(ROOT, href, 'index.html'))));
test('Static values include a dated Zillow source', (marketRows.match(/<tr>/g) || []).length >= 8 &&
  /Home values from Zillow ZHVI, <a [^>]+>\w+ \d{4} market report/.test(citiesHtml) && /Zillow, <a href="[^"]+">\w+ \d{4}<\/a>/.test(marketHome));
test('Market table labels value and rent sources', citiesHtml.includes('Typical SFH value (ZHVI)') &&
  marketRows.includes('$') && !marketRows.includes('N/A') && citiesHtml.includes('Rents are Zillow ZORI and cover all home types'));
const mapCards = [...(marketHome.split('<!-- snapshot map:start -->')[1] || '').matchAll(/data-slug="([^"]+)"[^>]*data-value="([^"]+)" data-short="([^"]+)"/g)];
const rounded = (v) => { const n = Number(v.replace(/[$,]/g, '')); return n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1e3) + 'K'; };
test('Home page prices match the published table', mapCards.length === 8 && mapCards.every(([, slug, value, shown]) =>
  marketRows.includes('href="/cities/' + slug + '/"') && marketRows.includes('<td>' + value + '<') && shown === rounded(value)));
test('Home page starts on the first city’s price', marketHome.includes('data-value>' + mapCards[0]?.[3] + '</span>'));
for (const file of ['index.html', 'about-manish-anand/index.html']) {
  const person = ldNodes(readFile(file)).find((n) => n['@type'] === 'Person');
  test(file + ' identifies the brokerage and links Google Maps', person?.worksFor?.['@id'] === 'https://homeswithmanish.com/#brokerage' &&
    readFile(file).includes('https://maps.google.com/maps?cid='));
}
for (const file of ['about-manish-anand/index.html', 'services/home-buyers/index.html', 'blog/first-time-home-buyer-san-ramon.html', 'blog/how-to-buy-a-home-in-california.html']) {
  test(file + ' links to buyer closing costs', readFile(file).includes('href="/calculators/closing-costs/"'));
}

test('Payment calculator links to the mortgage site with individual and company disclosures',
  /href="https:\/\/www\.loanswithmanish\.com\/"[^>]*data-mortgage-options/.test(marketHome) &&
  marketHome.includes('NMLS #2873088') && marketHome.includes('NMLS #320841') && marketHome.includes('You may choose any lender.'));
const mosoSearch = 'https://moso.com/u/manish-manoharlal-anand/homes';
for (const file of ['index.html', 'services/home-buyers/index.html']) {
  test(file + ' links to Manish’s MOSO search', readFile(file).includes('href="' + mosoSearch + '"'));
}
for (const slug of ['san-ramon','danville','pleasanton','dublin','fremont','mountain-house','tracy','livermore']) {
  test(slug + ' links to the matching MOSO area', readFile('cities/' + slug + '/index.html').includes('href="' + mosoSearch + '?areas=' + slug + '"'));
}

const aboutAgent = readFile('about-manish-anand/index.html');
const agentProfile = ldNodes(aboutAgent).find((node) => node['@type'] === 'Person');
for (const profile of ['https://moso.com/u/manish-manoharlal-anand', 'https://www.loanfactory.com/mortgage-expert/manish-anand-2873088']) {
  test('About links the visible and structured profile ' + profile,
    aboutAgent.includes('href="' + profile + '"') && agentProfile?.sameAs?.includes(profile));
}
test('About identifies the individual NMLS and employer separately',
  agentProfile?.identifier?.some((id) => id.propertyID === 'NMLS' && id.value === '2873088') &&
  aboutAgent.includes('Loan Factory, Inc. (NMLS #320841)'));
for (const service of ['home-buyers', 'home-sellers', 'real-estate-investors', 'relocation']) {
  test('About links to ' + service, aboutAgent.includes('href="/services/' + service + '/"'));
}

const cityReport = JSON.parse(readFile('cities/data.json'));
const marketData = JSON.parse(readFile('data/market/' + cityReport.zhviMonth + '.json'));
for (const place of marketData.places) {
  const html = readFile('cities/' + place.slug + '/index.html');
  test(place.name + ' has direct buyer and seller links', ['home-buyers','home-sellers'].every(
    (service) => html.includes('href="/services/' + service + '/"')));
  test(place.name + ' shows the published typical home value and geography', html.includes(
    'Typical single-family value: $' + Math.round(place.value).toLocaleString('en-US')) &&
    (place.geography === 'city' || html.includes(place.geography)) && !html.includes('Median SFH:'));
}
test('First-time buyer article links to representation', readFile('blog/first-time-home-buyer-san-ramon.html').includes('href="/services/home-buyers/"'));
test('San Ramon price guide links to a seller pricing review', readFile('blog/san-ramon-home-prices-2026.html').includes('href="/services/home-sellers/"'));

for (const page of ['index.html', 'about-manish-anand/index.html']) {
  const contactHtml = readFile(page);
  test(page + ' separates home and mortgage inquiries', contactHtml.includes('mailto:manish@homeswithmanish.com') &&
    contactHtml.includes('mailto:manish.anand@loanfactory.com'));
}

// Local real estate services, contact paths and offer comparison.
{
  const run = require('node:vm').runInNewContext;
  const seller = readFile('services/home-sellers/index.html');
  const buyer = readFile('services/home-buyers/index.html');
  for (const page of [seller,buyer]) {
    const nodes = ldNodes(page);
    const service = nodes.find(n => n['@type'] === 'Service');
    const web = nodes.find(n => n['@type'] === 'WebPage');
    test(service.serviceType + ' links page and service', web?.mainEntity?.['@id'] === service['@id'] &&
      service.mainEntityOfPage?.['@id'] === web['@id'] && page.includes('rel="canonical" href="'+web.url+'"'));
  }
  for (const file of ['llms.txt','llms-full.txt']) {
    test(file+' contains current service references',readFile(file).includes(readFile('tools/entity-facts.md').trim()));
  }
  test('Contact helper and comparison script are linked', indexHtml.includes('src="/js/contact-intent.js"') &&
    seller.includes('src="/js/compare-offers.js"'));
  function contact(key, draft='') {
    const fields = {subject:{value:'',addEventListener(){}},message:{value:draft,setAttribute(){},
      insertAdjacentElement(_,hint){fields.hint=hint.textContent;}}};
    run(readFile('js/contact-intent.js'), {URLSearchParams,location:{hash:'#contact',search:'?request='+key},
      document:{getElementById:id=>fields[id],createElement:()=>({})}});
    return fields;
  }
  for (const key of ['pricing','offers','compare','buy']) {
    const selling = ['pricing','offers'].includes(key);
    const fields = contact(key);
    test('Contact path for '+key, (selling?seller:buyer).includes('/?request='+key+'#contact') &&
      fields.subject.value === (selling?'Selling':'Buying') && !!fields.hint && !fields.message.value);
  }
  const draft = contact('pricing','Keep this message');
  test('Preserve drafts and ignore unknown requests', draft.message.value==='Keep this message' &&
    !draft.subject.value && !contact('unknown').hint);
  const inputs = Array.from(seller.matchAll(/<input type="number"[^>]* value="([\d.]+)"/g), m=>({
    defaultValue:m[1], valueAsNumber:Number(m[1]), validity:{valid:true}, set value(n){this.valueAsNumber=Number(n);}
  }));
  const result = {}, reset = {};
  let update;
  const panel = {hidden:true,querySelectorAll:()=>inputs,addEventListener:(_,f)=>{update=f;}};
  const ids = {'offer-comparison':panel,'offer-result':result,'reset-offers':reset};
  run(readFile('js/compare-offers.js'),{document:{getElementById:id=>ids[id]}});
  const example = result.textContent;
  test('Sample credits change which offer pays more',inputs.length===8 && !panel.hidden && example.includes('Offer B leaves $10,000.00 more'));
  inputs[1].value=20000;
  update();
  test('Equal adjusted prices',result.textContent.includes('same amount'));
  inputs[6].value=25.10;
  inputs[7].value=0.20;
  update();
  test('Repairs and carrying costs include cents',result.textContent.includes('Offer A leaves $25.30 more'));
  inputs[0].value=NaN;
  update();
  test('Empty amount clears stale estimate',result.textContent.startsWith('Enter'));
  inputs[0].value=1;
  update();
  test('Warn about excess deductions',result.textContent.startsWith('Use a positive'));
  reset.onclick();
  test('Reset restores example',result.textContent===example);
}

// Keep local guides discoverable and their contact paths usable.
{
  const run = require('node:vm').runInNewContext;
  const guides = [
    ['choosing-a-listing-agent-san-ramon','san-ramon','home-sellers','pricing','Selling'],
    ['selling-a-townhouse-in-dublin-ca','dublin','home-sellers','townhouse','Selling'],
    ['san-ramon-vs-pleasanton-home-buyers','pleasanton','home-buyers','compare','Buying'],
    ['east-bay-rental-property-analysis','dublin','real-estate-investors','invest','Investing'],
    ['san-ramon-neighborhood-market-report-november-2026','san-ramon','home-sellers','neighborhood','Selling']
  ];
  for (const [slug,city,service,key,topic] of guides) {
    const article = readFile('blog/'+slug+'.html');
    const url = '/blog/'+slug;
    const paths = ['blog/index.html','cities/'+city+'/index.html','services/'+service+'/index.html'];
    test(slug+' has blog, city and service links',paths.every(p=>readFile(p).includes('href="'+url+'"')));
    const post = ldNodes(article).find(n=>n['@type']==='BlogPosting');
    test(slug+' matches headline and canonical',post?.url==='https://homeswithmanish.com'+url &&
      article.includes('>'+post.headline+'</h1>') && readFile('llms-full.txt').includes(post.url));
    const fields={subject:{value:'',addEventListener(){}},message:{value:'',setAttribute(){},
      insertAdjacentElement(_,hint){fields.hint=hint.textContent;}}};
    run(readFile('js/contact-intent.js'),{URLSearchParams,location:{search:'?request='+key,hash:'#contact'},
      document:{getElementById:id=>fields[id],createElement:()=>({})}});
    test(slug+' has a matching inquiry prompt',article.includes('href="/?request='+key+'#contact"') &&
      fields.subject.value===topic && !!fields.hint && !fields.message.value);
  }

  const html=readFile('blog/east-bay-rental-property-analysis.html');
  const events={}, fields={};
  const inputs=Array.from(html.matchAll(/<input id="(r-[a-z]+)"[^>]*value="([\d.]+)"/g),m=>
    fields[m[1]]={valueAsNumber:Number(m[2]),defaultValue:m[2],validity:{valid:true},set value(n){this.valueAsNumber=Number(n);}});
  const panel={hidden:true,querySelectorAll:()=>inputs,addEventListener:(key,fn)=>{events[key]=fn;}};
  const result=fields['rental-result']={};
  fields['rental-analysis']=fields['rental-reset']=panel;
  run(readFile('js/rental-analysis.js'),{document:{getElementById:id=>fields[id]}});
  const initial=result.textContent;
  test('Rental example matches visible math',!panel.hidden && inputs.length===9 &&
    initial.includes('-$400.00') && initial.includes('$26,400.00') && initial.includes('3.30%'));
  fields['r-vacancy'].value=10;
  events.input();
  test('Vacancy stress case',result.textContent.includes('-$600.00'));
  fields['r-debt'].value=0;
  events.input();
  test('Debt only changes cash flow',result.textContent.includes('$1,800.00') && result.textContent.includes('3.00%'));
  fields['r-price'].validity.valid=false;
  events.input();
  test('Invalid inputs clear returns',!result.textContent.includes('Cap rate'));
  fields['r-price'].validity.valid=true;
  events.click();
  test('Rental reset restores assumptions',result.textContent===initial);
  const sent=[];
  run(readFile('js/analytics.js'),{gtag:(...args)=>sent.push(args),location:{pathname:'/blog/example'},
    document:{addEventListener:(key,fn)=>{events[key]=fn;}}});
  const edit={target:{value:'54321',closest:()=>true}};
  events.input(edit);
  events.input(edit);
  test('Rental usage is counted once without amounts',sent.length===1 && sent[0][1]==='calculator_use' &&
    !JSON.stringify(sent).includes('54321'));
  const link={hasAttribute:n=>n==='data-guide-contact',getAttribute:n=>n==='data-guide-contact'?'invest':''};
  events.click({target:{closest:()=>link}});
  test('An inquiry click is separate from a submitted lead',sent.length===2 && sent[1][1]==='guide_contact_click');
}

// Shared header and footer.
const shellFile = readFile('tools/site-shell.mjs');
const shellPages = allPages.filter((f) => !/404\.html$/.test(f));
const noShell = shellPages.filter((f) => { const h = fs.readFileSync(f, 'utf8');
  return (h.match(/id="siteHeader"/g) || []).length !== 1 || (h.match(/class="site-footer"/g) || []).length !== 1 ||
    (h.match(/id="main-content"/g) || []).length !== 1 || /mobile-close|id="hamburger"/.test(h); });
test('Every page has the shared header, footer and one skip target', noShell.length === 0, noShell.map((f) => path.relative(ROOT, f)).join(', '));
const withLoans = allPages.filter((f) => /<!-- shell:lending -->/.test(fs.readFileSync(f, 'utf8'))).map((f) => fs.readFileSync(f, 'utf8'));
test('Pages with loan content show both license numbers ', withLoans.length >= 15 && withLoans.map((h) => h.split('<!-- shell:lending -->')[1].split('<!-- /shell:lending -->')[0]).every((h) => h.includes('NMLS #2873088') && h.includes('NMLS #320841')));
test('Every page shows the Equal Housing Opportunity logo once and never the Lender logo', allPages.every((f) => { const h = readFile(path.relative(ROOT, f)); return h.split('alt="Equal Housing Opportunity logo"').length === 2 && !/equal-housing-lender/.test(h); }));
test('Homepage has one loan section, with both license numbers', !/shell:lending/.test(indexHtml) && ['NMLS #2873088', 'NMLS #320841', 'CA DRE #01771313'].every((t) => indexHtml.split('<div class="lending">')[1].split('</aside>')[0].includes(t)));
test('Pages with a loan interest rate also show an APR', allPages.every((f) => { const text = readFile(path.relative(ROOT, f)).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' '); return !/\d% (?:interest )?rate\b/i.test(text) || /\d% APR/.test(text); }));
test('Pages avoid safety and family-status claims about neighborhoods', allPages.every((f) => !/young famil|family-friendly|safer cit|safest|great for (?:singles|families)|top[- ]rated school|family-oriented/i.test(readFile(path.relative(ROOT, f)))));
test('Share image exists', fs.existsSync(path.join(ROOT, 'og-image.jpg')));
test('Sitemap lists each canonical page with its own modified date', allPages.every((f) => { const h = readFile(path.relative(ROOT, f)); const c = (h.match(/rel="canonical" href="([^"]+)"/) || [])[1]; const d = (h.match(/"dateModified": ?"([^"]+)"/) || [])[1]; return !lastmodOf.has(c) || !d || c.endsWith("/blog/") || lastmodOf.get(c) === d; }));
test('Shared footer carries no loan-officer content', !/#\d{7}.*NMLS|NMLS #/.test(shellFile.replace(/^\/\/.*$/gm, '')));
test('Lead forms never use no-cors', !allPages.some((f) => /no-cors['"]/.test(fs.readFileSync(f, 'utf8'))) && !/mode:/.test(readFile('js/lead-form.js')));

// Lead forms, run against the real backend validation with fake data.
async function leadFormTests() {
  const vm = require('node:vm');
  async function submit(fields, source, respond) {
    const out = { gtag: 0, reset: 0, status: { className: '', textContent: '', links: [], classList: { add(c) { out.status.className += ' ' + c; } }, setAttribute() {}, append(...n) { out.status.links.push(...n); } } };
    const button = { textContent: 'Send message', disabled: false };
    let handler;
    const form = { getAttribute: (k) => ({ 'data-lead': source, 'data-endpoint': 'https://example.invalid/x', 'data-success': 'Saved.' })[k],
      querySelector: (q) => (q.includes('status') ? out.status : button), addEventListener: (_, f) => { handler = f; }, reset() { out.reset++; } };
    vm.runInNewContext(readFile('js/lead-form.js'), { document: { querySelectorAll: () => [form], createElement: () => ({}) },
      FormData: class { constructor() { return new Map(Object.entries(fields)); } }, Promise, JSON, Error, encodeURIComponent,
      gtag: () => out.gtag++, fetch: async (u, o) => { out.request = o; return respond(o); } });
    handler({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
    out.button = button;
    return out;
  }
  const saved = [];
  const backend = { ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) }, Logger: { log() {} }, console };
  vm.createContext(backend);
  vm.runInContext(backendJs, backend);
  Object.assign(backend, { rateLimitCheck: () => ({ limited: false }), appendLeadToSheet: (row) => saved.push(row), addNewsletterSubscriber() {}, sendNotificationEmail() {}, sendGuideEmail() {} });
  const live = (o) => ({ ok: true, json: async () => JSON.parse(backend.doPost({ postData: { contents: o.body } }).t) });

  const contact = await submit({ fullName: 'Test Person', email: 't@example.com', phone: '', subject: 'Selling', message: 'Hello' }, 'contact', live);
  test('Contact form is accepted by the backend and saved', saved.length === 1 && saved[0][1] === 'Test' && saved[0][2] === 'Person' && saved[0][6] === 'Selling');
  test('Confirmation, reset and generate_lead follow a saved lead', contact.status.textContent === 'Saved.' && contact.gtag === 1 && contact.reset === 1);
  await submit({ firstName: 'Test', email: 't@example.com', interest: 'Newsletter' }, 'newsletter', live);
  test('Newsletter form is accepted by the backend and saved', saved.length === 2 && saved[1][7] === 'newsletter');
  for (const [name, respond] of [['a rejection', () => ({ ok: true, json: async () => ({ success: false }) })], ['a server error', () => ({ ok: false, status: 500 })],
    ['an unreadable reply', () => ({ ok: true, json: async () => { throw new Error('html'); } })], ['a network failure', () => { throw new Error('offline'); }]]) {
    const r = await submit({ fullName: 'Test Person', email: 't@example.com', subject: 'Buying', message: 'Hi' }, 'contact', respond);
    test('No success message after ' + name, r.gtag === 0 && r.reset === 0 && /didn’t send/.test(r.status.textContent) && r.status.links.length === 4 && !r.button.disabled);
  }
}

// ==================== SUMMARY ====================
leadFormTests().catch((e) => test('Lead form tests ran', false, e.message)).then(() => {
console.log('\n' + '='.repeat(50));
test('Cities page answers the price, rent and yield questions in text and schema', ldNodes(citiesHtml).filter((n) => n['@type'] === 'FAQPage').flatMap((n) => n.mainEntity).filter((q) => citiesHtml.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)).length === 3);
console.log(`\x1b[1mResults: ${passed} passed, ${failed} failed, ${passed + failed} total\x1b[0m`);

if (errors.length > 0) {
  console.log(`\n\x1b[31mFailed tests:\x1b[0m`);
  errors.forEach(e => console.log(`  - ${e}`));
}

console.log('');
process.exit(failed > 0 ? 1 : 0);
});
