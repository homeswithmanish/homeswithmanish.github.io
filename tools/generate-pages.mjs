// Static page generator for city pages and calculators.
// Usage: node tools/generate-pages.mjs
// Output: cities/<slug>/index.html, cities/index.html,
//         calculators/<slug>/index.html, calculators/index.html

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CITIES } from "./cities-data.mjs";
import { CALCULATORS } from "./calculators-data.mjs";
import { NEIGHBORHOODS } from "./neighborhoods-data.mjs";
import { triValleyPage } from "./tri-valley-page.mjs";
import { MARKET_UPDATES, monthName } from "./market-update.mjs";

const LATEST_UPDATE = MARKET_UPDATES.at(-1);

const guidesFor = (citySlug) => NEIGHBORHOODS.filter((n) => n.city === citySlug);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://homeswithmanish.com";
const marketSnapshot = LATEST_UPDATE
  ? JSON.parse(readFileSync(join(ROOT, "data/market", LATEST_UPDATE.month + ".json"), "utf8"))
  : null;

// Use the observation month, not the fetch date. A ZIP estimate is not citywide.
function typicalValue(city) {
  const place = marketSnapshot?.places.find((p) => p.slug === city.slug);
  if (!place || !(place.value > 0)) return `Single-family home range: ${esc(city.priceBand)}`;
  const area = place.geography === "city" ? "" : " · " + esc(place.geography);
  return `Typical single-family value: $${Math.round(place.value).toLocaleString("en-US")} · ${monthName(marketSnapshot.month)}${area}`;
}
// Entity facts + name disambiguation, shared by llms.txt and llms-full.txt.
// Edit tools/entity-facts.md, never the generated llms files.
const ENTITY_FACTS = readFileSync(join(ROOT, "tools/entity-facts.md"), "utf8").trimEnd();
// Blog posts are hand-written HTML in /blog/. Read their headline, meta
// description and FAQ schema so the llms files always list what's published.
const BLOG_POSTS = readdirSync(join(ROOT, "blog"))
  .filter((f) => f.endsWith(".html") && f !== "index.html")
  .sort()
  .map((f) => {
    const html = readFileSync(join(ROOT, "blog", f), "utf8");
    const pick = (re) => (html.match(re) || [])[1] || "";
    const decode = (t) => t.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+-\s+/g, " - ").trim();
    const faq = [];
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        const data = JSON.parse(m[1]);
        if (data["@type"] === "FAQPage") for (const q of data.mainEntity) faq.push({ q: q.name, a: q.acceptedAnswer.text.replace(/\s+-\s+/g, " - ") });
      } catch {}
    }
    return {
      url: `${SITE}/blog/${f.replace(/\.html$/, "")}`,
      title: decode(pick(/<h1[^>]*>([^<]+)<\/h1>/)),
      description: decode(pick(/<meta name="description" content="([^"]*)"/)),
      faq,
    };
  });
// Inlined because Google does not resolve @id references across pages.
const PUBLISHER = { "@id": `${SITE}/#business`, "@type": "RealEstateAgent", name: "Homes With Manish", logo: { "@type": "ImageObject", url: `${SITE}/images/logo-square.svg` } };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------------------
// Shared layout (mirrors the shell used by index.html / blog pages)
// ---------------------------------------------------------------------------

const NAV = `
    <header class="navbar" id="navbar">
        <div class="container">
            <div class="nav-brand">
                <a href="/" class="nav-logo" aria-label="Homes With Manish - Home">
                    <img src="/images/logo.svg" alt="Homes With Manish" height="48" width="160" style="height:48px;width:auto;">
                </a>
            </div>
            <nav class="nav-links">
                <a href="/about-manish-anand/">About</a>
                <a href="/cities/">Cities</a>
                <a href="/#market">Market Data</a>
                <a href="/calculators/">Calculators</a>
                <a href="/blog/">Blog</a>
                <a href="/#faq">FAQ</a>
                <a href="/#contact" class="nav-cta">Get Free Consultation</a>
            </nav>
            <button class="hamburger" id="hamburger" aria-label="Toggle menu">
                <span></span><span></span><span></span>
            </button>
        </div>
    </header>
    <div class="mobile-menu" id="mobileMenu">
        <span class="mobile-close" id="mobileClose">✕</span>
        <a href="/about-manish-anand/">About</a>
        <a href="/cities/">Cities</a>
        <a href="/#market">Market Data</a>
        <a href="/calculators/">Calculators</a>
        <a href="/blog/">Blog</a>
        <a href="/#faq">FAQ</a>
        <a href="/#contact">Get Free Consultation</a>
    </div>`;

const FOOTER = `
    <footer class="footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <img src="/images/logo.svg" alt="Homes With Manish" height="44" width="150" style="height:44px;width:auto;margin-bottom:12px;">
                    <p>Data-driven real estate expertise for buyers, sellers, and investors across the East Bay. Your trusted partner in finding home.</p>
                </div>
                <div>
                    <h4>Explore</h4>
                    <div class="footer-links">
                        <a href="/about-manish-anand/">About</a>
                        <a href="/tri-valley-realtor/">Tri-Valley Realtor</a>
                        <a href="/cities/">City Guides</a><a href="/sold/">Sold Homes</a>
                        <a href="/calculators/">Calculators</a>
                        <a href="/blog/">Blog</a>
                        <a href="/#contact">Contact</a>
                    </div>
                </div>
                <div>
                    <h4>Cities</h4>
                    <div class="footer-links">
                        ${CITIES.map((c) => `<a href="/cities/${c.slug}/">${c.name}</a>`).join("\n                        ")}
                    </div>
                </div>
                <div>
                    <h4>Calculators</h4>
                    <div class="footer-links">
                        ${CALCULATORS.map((c) => `<a href="/calculators/${c.slug}/">${c.short}</a>`).join("\n                        ")}
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <div>&copy; 2026 Homes With Manish. All rights reserved.<br>Manish Anand, CA DRE #02247006 | MOSO Real Estate, CA DRE #01771313 | Based in San Ramon, serving the Tri-Valley and East Bay</div>
                <div class="footer-legal">
                    <a href="/privacy.html">Privacy Policy</a>
                    <a href="/terms.html">Terms of Service</a>
                </div>
            </div>
        </div>
    </footer>`;

const BASE_JS = `
    <script>
    (function() {
      var navbar = document.getElementById('navbar');
      window.addEventListener('scroll', function() {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
      });
      var hamburger = document.getElementById('hamburger');
      var mobileMenu = document.getElementById('mobileMenu');
      var mobileClose = document.getElementById('mobileClose');
      hamburger.addEventListener('click', function() { mobileMenu.classList.add('active'); });
      mobileClose.addEventListener('click', function() { mobileMenu.classList.remove('active'); });
      mobileMenu.addEventListener('click', function(e) {
        if (e.target.tagName === 'A' || e.target === mobileMenu) { mobileMenu.classList.remove('active'); }
      });
      var faqs = document.querySelectorAll('.faq-toggle');
      faqs.forEach(function(btn) {
        btn.addEventListener('click', function() {
          var item = btn.parentElement;
          var open = item.classList.contains('active');
          item.classList.toggle('active', !open);
          btn.setAttribute('aria-expanded', String(!open));
          var icon = btn.querySelector('.faq-icon');
          if (icon) icon.textContent = open ? '+' : '−';
        });
      });
    })();
    </script>`;

const PAGE_CSS = `
    <style>
      .page-hero { background: var(--navy); color: var(--white); padding: 140px 0 64px; }
      .page-hero h1 { font-family: var(--font-display); font-size: clamp(2rem, 4vw, 3rem); margin: 12px 0; color: var(--white); }
      .page-hero p.tagline { color: var(--gray-400); font-size: 1.15rem; max-width: 640px; }
      .page-hero .price-band { display:inline-block; margin-top:18px; background: rgba(201,169,110,.15); border:1px solid var(--gold); color: var(--gold); border-radius: 999px; padding: 8px 18px; font-weight: 600; }
      .content-section { padding: 56px 0; }
      .content-section.alt { background: var(--off-white); }
      .content-section h2 { font-family: var(--font-display); color: var(--navy); font-size: 1.7rem; margin-bottom: 18px; }
      .content-section p.lead { color: var(--gray-600); line-height: 1.75; margin-bottom: 16px; max-width: 780px; }
      .card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-top: 28px; }
      .info-card { background: var(--white); border: 1px solid #eee; border-radius: 14px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,.04); }
      .info-card h3 { color: var(--navy); font-size: 1.05rem; margin-bottom: 8px; }
      .info-card p { color: var(--gray-600); font-size: .95rem; line-height: 1.65; }
      .check-list { list-style: none; padding: 0; margin: 16px 0 0; }
      .check-list li { padding: 8px 0 8px 30px; position: relative; color: var(--gray-600); line-height: 1.6; }
      .check-list li::before { content: "✓"; position: absolute; left: 0; color: var(--gold); font-weight: 700; }
      .cta-band { background: var(--navy); border-radius: 18px; padding: 44px 32px; text-align: center; color: var(--white); }
      .cta-band h2 { color: var(--white); font-family: var(--font-display); margin-bottom: 10px; }
      .cta-band p { color: var(--gray-400); margin-bottom: 22px; }
      .calc-card { max-width: 720px; margin: 32px auto 0; background: var(--white); border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,.08); padding: 36px; }
      .calc-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
      .calc-results { margin-top: 28px; background: var(--navy); border-radius: 12px; padding: 22px 26px; display: none; }
      .calc-result-row { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-bottom: 1px solid rgba(255,255,255,.08); color: var(--gray-400); font-size: .95rem; }
      .calc-result-row strong { color: var(--white); text-align: right; }
      .calc-result-row.calc-result-total { border-bottom: 0; padding-top: 14px; }
      .calc-result-row.calc-result-total strong { color: var(--gold); font-size: 1.15rem; }
      .live-stat-note { font-size: .85rem; color: var(--gray-400); margin-top: 10px; }
      .breadcrumb-bar { padding: 96px 0 0; }
      .breadcrumb-bar ol { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; padding: 0; margin: 0; font-size: .85rem; color: var(--gray-400); }
      .breadcrumb-bar a { color: var(--gray-600); text-decoration: none; }
      .breadcrumb-bar li + li::before { content: "›"; margin-right: 6px; color: var(--gray-400); }
      .hub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 24px; margin-top: 36px; }
      .hub-card { display: block; background: var(--white); border: 1px solid #eee; border-radius: 16px; padding: 28px; text-decoration: none; box-shadow: 0 2px 12px rgba(0,0,0,.05); transition: transform .2s, box-shadow .2s; }
      .hub-card:hover { transform: translateY(-4px); box-shadow: 0 10px 28px rgba(0,0,0,.1); }
      .hub-card h3 { color: var(--navy); font-family: var(--font-display); font-size: 1.25rem; margin: 8px 0; }
      .hub-card p { color: var(--gray-600); font-size: .95rem; line-height: 1.6; }
      .hub-card .hub-emoji { font-size: 1.8rem; }
      .hub-card .hub-band { color: var(--gold); font-weight: 700; font-size: .95rem; margin-top: 10px; display: block; }
    </style>`;

function layout({ title, seoTitle: seoTitleIn, description, canonicalPath, breadcrumbs, schemas, body }) {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.name,
      item: `${SITE}${b.path}`,
    })),
  };
  const allSchemas = [breadcrumbSchema, ...schemas]
    .map((s) => `    <script type="application/ld+json">\n    ${JSON.stringify(s, null, 2).split("\n").join("\n    ")}\n    </script>`)
    .join("\n");

  const seoTitle = seoTitleIn || title;

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(seoTitle)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="author" content="Manish Anand">
    <link rel="canonical" href="${SITE}${canonicalPath}">
    <meta property="og:type" content="website"><meta property="og:site_name" content="Homes With Manish"><meta property="og:locale" content="en_US">
    <meta property="og:url" content="${SITE}${canonicalPath}">
    <meta property="og:title" content="${esc(seoTitle)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${SITE}/og-image.jpg">
    <meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Manish Anand, East Bay real estate agent, Homes With Manish">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="${SITE}/og-image.jpg">
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect fill='%230F1B2D' width='32' height='32'/><path fill='%23C9A96E' d='M16 4l8 8v12H8V12l8-8z'/></svg>">
    <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/playfair-display-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/css/style.css">
${PAGE_CSS}
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-CK983XLXCC"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-CK983XLXCC');
    </script>
      <script src="/js/analytics.js" defer></script>
${allSchemas}
</head>
<body>
${NAV}
    <main>
        <div class="breadcrumb-bar">
            <div class="container">
                <nav aria-label="Breadcrumb"><ol>
                    ${breadcrumbs.map((b, i) => (i === breadcrumbs.length - 1 ? `<li><span aria-current="page">${esc(b.name)}</span></li>` : `<li><a href="${b.path}">${esc(b.name)}</a></li>`)).join("\n                    ")}
                </ol></nav>
            </div>
        </div>
${body}
        <section class="content-section">
            <div class="container">
                <div class="cta-band">
                    <h2>Let's Talk Strategy</h2>
                    <p>Free consultation, zero pressure. Market analysis, financing guidance, and a plan built around your goals.</p>
                    <a href="/#contact" class="btn btn-primary btn-lg">Get Your Free Consultation</a>
                </div>
            </div>
        </section>
    </main>
${FOOTER}
${BASE_JS}
</body>
</html>
`;
}

const faqSchema = (faq) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

const faqHtml = (faq) => `
        <section class="content-section alt">
            <div class="container">
                <div class="section-label">FREQUENTLY ASKED</div>
                <h2>Common Questions</h2>
                <div class="faq-wrapper">
                    ${faq.map((f) => `<div class="faq-item">
                        <button class="faq-toggle" aria-expanded="false"><span>${esc(f.q)}</span><span class="faq-icon">+</span></button>
                        <div class="faq-content">${esc(f.a)}</div>
                    </div>`).join("\n                    ")}
                </div>
            </div>
        </section>`;

// Byline with the date the page's content was last reviewed. The date is set
// by hand in the data (never the build time), so it only moves when the
// content really changes. The same date goes in the WebPage dateModified.
const fmtDate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const updatedNote = (d) => `<p class="live-stat-note">By <a href="/about-manish-anand/" style="color:var(--gold);">Manish Anand</a>, REALTOR® (CA DRE #02247006) · Updated <time datetime="${d}">${fmtDate(d)}</time></p>`;

// Every city page leads its related reading with the newest monthly market update.
const cityRelated = (city) => [...(LATEST_UPDATE ? [{ href: LATEST_UPDATE.path, label: `Latest: ${LATEST_UPDATE.label}` }] : []), ...city.related];

// ---------------------------------------------------------------------------
// City pages
// ---------------------------------------------------------------------------

function cityPage(city) {
  const title = `Living in ${city.name}, CA | Real Estate Guide`;
  const seoTitle = `${city.name} Real Estate Agent & Home Guide | Manish Anand`;
  const path = `/cities/${city.slug}/`;
  const schemas = [
    faqSchema(city.faq),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${SITE}${path}#webpage`,
      url: `${SITE}${path}`,
      name: seoTitle,
      description: city.metaDescription,
      dateModified: city.updated,
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@type": "City", name: city.name, containedInPlace: { "@type": "State", name: "California" } },
      author: { "@id": `${SITE}/#manish-anand` },
      publisher: PUBLISHER,
    },
    {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      "@id": `${SITE}/#business`,
      name: "Homes With Manish",
      url: `${SITE}/`,
      telephone: "+1-408-707-5324",
      areaServed: { "@type": "City", name: city.name, addressRegion: "CA" },
      employee: { "@id": `${SITE}/#manish-anand` },
    },
  ];

  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">${city.emoji} CITY GUIDE</div>
                <h1>Living in ${city.name}, California</h1>
                <p class="tagline">${esc(city.tagline)}</p>
                <div class="price-band">${typicalValue(city)}</div>
                <p class="live-stat-note">Zillow Home Value Index (ZHVI) · <span id="latest-zhvi"></span>See the <a href="/#market" style="color:var(--gold);">full market table</a></p>
                ${updatedNote(city.updated)}
                <a href="/#contact" class="btn btn-primary" style="margin-top:20px;">Get Your Free Consultation</a>
            </div>
        </section>

        <section class="content-section">
            <div class="container">
                <p class="lead"><a data-moso-area="${city.slug}" href="https://moso.com/u/manish-manoharlal-anand/homes?areas=${city.slug}" target="_blank" rel="noopener" style="text-decoration:underline">Search ${esc(city.name)} homes for sale on MOSO</a>. Open a listing to ask me a question or request a tour. Some listings may be unavailable in this search.</p>
                ${city.intro.map((p) => `<p class="lead">${esc(p)}</p>`).join("\n                ")}
                <div class="card-grid">
                    ${city.highlights.map((h) => `<div class="info-card"><h3>${esc(h.title)}</h3><p>${esc(h.text)}</p></div>`).join("\n                    ")}
                </div>
            </div>
        </section>

        <section class="content-section alt">
            <div class="container">
                <div class="section-label">EDUCATION</div>
                <h2>Schools in ${city.name}</h2>
                <p class="lead"><strong>${esc(city.schools.district)}.</strong> ${esc(city.schools.blurb)}</p>
                <ul class="check-list">
                    ${city.schools.notable.map((s) => `<li>${esc(s)}</li>`).join("\n                    ")}
                </ul>
            </div>
        </section>

        <section class="content-section">
            <div class="container">
                <div class="section-label">GETTING AROUND</div>
                <h2>Commute &amp; Connectivity</h2>
                <p class="lead">${esc(city.commute.blurb)}</p>
                <ul class="check-list">
                    ${city.commute.points.map((p) => `<li>${esc(p)}</li>`).join("\n                    ")}
                </ul>
            </div>
        </section>

        <section class="content-section alt">
            <div class="container">
                <div class="section-label">NEIGHBORHOODS</div>
                <h2>Where to Look in ${city.name}</h2>
                <div class="card-grid">
                    ${city.neighborhoods.map((n) => `<div class="info-card"><h3>${esc(n.name)}</h3><p>${esc(n.blurb)}</p></div>`).join("\n                    ")}
                </div>
                ${guidesFor(city.slug).length ? `<p class="lead" style="margin-top:24px;"><strong>In-depth neighborhood guides:</strong> ${guidesFor(city.slug).map((n) => `<a href="/cities/${city.slug}/${n.slug}/">${esc(n.name)}</a>`).join(" · ")}</p>` : ""}
            </div>
        </section>

        <section class="content-section">
            <div class="container">
                <h2>Buying or selling in ${esc(city.name)}?</h2>
                <p class="lead">For a purchase, <a href="/services/home-buyers/">compare the monthly costs of two homes</a>, including HOA dues and special taxes. If you own a home here, <a href="/services/home-sellers/">request a pricing review and estimate your net proceeds</a> using recent sales near your property.</p>
            </div>
        </section>

        <section class="content-section alt">
            <div class="container">
                <div class="section-label">INVESTOR LENS</div>
                <h2>${city.name} for Investors</h2>
                <p class="lead">${esc(city.investor)}</p>
                <p class="lead">Run the numbers yourself: <a href="/calculators/affordability/">affordability</a>, <a href="/calculators/buy-vs-rent/">buy vs rent</a>, and <a href="/calculators/property-tax/">property tax</a> calculators — or ask me for a full analysis on any property.</p>
                ${cityRelated(city).length ? `<p class="lead"><strong>Related reading:</strong> ${cityRelated(city).map((r) => `<a href="${r.href}">${esc(r.label)}</a>`).join(" · ")}</p>` : ""}
            </div>
        </section>
${faqHtml(city.faq)}
        <script>
        (function() {
          var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby67NfkUwnxnZLnLmp5O0X278VRwPsgYHJOZrEA20SIEBEv1U8M-urD-1gOiG5yE6oebg/exec';
          fetch(SCRIPT_URL + '?action=marketdata').then(function(r){return r.json();}).then(function(res) {
            if (!res.success || !res.data) return;
            var row = res.data.find(function(c){ return c.city === ${JSON.stringify(city.name)}; });
            if (row && row.medianPrice) {
              const published = ${JSON.stringify(marketSnapshot?.places.find((p) => p.slug === city.slug)?.value ?? null)};
              const feedValue = Number(row.medianPrice);
              if (Number.isFinite(feedValue) && feedValue > 0 && Math.round(feedValue) !== Math.round(published)) {
                document.getElementById('latest-zhvi').textContent = 'Feed estimate $' + Math.round(feedValue).toLocaleString('en-US') + ' · ';
              }
            }
          }).catch(function(){});
        })();
        </script>`;

  return layout({
    title,
    seoTitle,
    description: city.metaDescription,
    canonicalPath: path,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Cities", path: "/cities/" },
      { name: city.name, path },
    ],
    schemas,
    body,
  });
}


// ---------------------------------------------------------------------------
// Neighborhood guide pages: /cities/<city>/<slug>/
// ---------------------------------------------------------------------------

function neighborhoodPage(n) {
  const path = `/cities/${n.city}/${n.slug}/`;
  const url = `${SITE}${path}`;
  const cityUrl = `${SITE}/cities/${n.city}/`;
  const siblings = NEIGHBORHOODS.filter((o) => o.slug !== n.slug);
  const schemas = [
    faqSchema(n.faq),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: n.seoTitle,
      description: n.metaDescription,
      dateModified: n.updated,
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${url}#place` },
      author: { "@id": `${SITE}/#manish-anand` },
      publisher: PUBLISHER,
      citation: n.sources.map((src) => src.url),
    },
    {
      "@context": "https://schema.org",
      "@type": "Place",
      "@id": `${url}#place`,
      name: `${n.name}, ${n.cityName}, CA`,
      address: { "@type": "PostalAddress", addressLocality: n.cityName, addressRegion: "CA", postalCode: n.zip, addressCountry: "US" },
      containedInPlace: { "@type": "City", name: n.cityName, url: cityUrl, containedInPlace: { "@type": "AdministrativeArea", name: `${n.county}, California` } },
    },
  ];

  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">NEIGHBORHOOD GUIDE · ${esc(n.cityName.toUpperCase())}</div>
                <h1>${esc(n.name)}, ${esc(n.cityName)}: Neighborhood Guide</h1>
                <p class="tagline">${esc(n.tagline)}</p>
                ${updatedNote(n.updated)}
            </div>
        </section>

        <section class="content-section">
            <div class="container">
                ${n.intro.map((p) => `<p class="lead">${esc(p)}</p>`).join("\n                ")}
                <div class="card-grid">
                    ${n.facts.map((f) => `<div class="info-card"><h3>${esc(f.label)}</h3><p>${esc(f.value)}</p></div>`).join("\n                    ")}
                </div>
            </div>
        </section>
${n.sections.map((sec, i) => `
        <section class="content-section${i % 2 === 0 ? " alt" : ""}">
            <div class="container">
                <h2>${esc(sec.heading)}</h2>
                ${sec.paragraphs.map((p) => `<p class="lead">${esc(p)}</p>`).join("\n                ")}
                ${sec.links ? `<p class="lead"><strong>Tools:</strong> ${sec.links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(" · ")}</p>` : ""}
            </div>
        </section>`).join("")}

        <section class="content-section${n.sections.length % 2 === 0 ? " alt" : ""}">
            <div class="container">
                <div class="section-label">EDUCATION</div>
                <h2>Schools Serving ${esc(n.name)}</h2>
                <p class="lead"><strong>${esc(n.schools.district)}.</strong></p>
                <ul class="check-list">
                    ${n.schools.list.map((s) => `<li>${esc(s)}</li>`).join("\n                    ")}
                </ul>
                <p class="lead" style="font-size:.95rem;">${esc(n.schools.note)} <a href="${n.schools.locatorUrl}" rel="noopener" target="_blank">District website</a>.</p>
            </div>
        </section>

        <section class="content-section${n.sections.length % 2 === 1 ? " alt" : ""}">
            <div class="container">
                <h2>Is ${esc(n.name)} Right for You?</h2>
                <div class="card-grid">
                    <div class="info-card"><h3>Great fit for</h3><ul class="check-list">${n.fit.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
                    <div class="info-card"><h3>Worth a second look if you are</h3><ul class="check-list">${n.lessIdeal.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
                </div>
                <p class="lead" style="margin-top:24px;">Thinking about buying or selling in ${esc(n.name)}? I'll pull the tax bill, HOA documents and school assignment for any address you're considering, and compare it with similar homes nearby. <a href="/#contact">Request a free consultation</a> or call <a href="tel:+14087075324">(408) 707-5324</a>.</p>
                <p class="lead"><strong>More in ${esc(n.cityName)}:</strong> <a href="/cities/${n.city}/">${esc(n.cityName)} city guide</a>${siblings.length ? ` · <strong>Other neighborhood guides:</strong> ${siblings.map((o) => `<a href="/cities/${o.city}/${o.slug}/">${esc(o.name)}</a>`).join(" · ")}` : ""}</p>
            </div>
        </section>
${faqHtml(n.faq)}
        <section class="content-section">
            <div class="container">
                <h2 style="font-size:1.3rem;">Sources</h2>
                <ul style="font-size:.9rem;line-height:1.8;">
                    ${n.sources.map((src) => `<li><a href="${src.url}" rel="noopener" target="_blank">${esc(src.label)}</a></li>`).join("\n                    ")}
                </ul>
                <p style="font-size:.85rem;color:var(--gray-600);">This guide is general information, not legal, tax or school-placement advice. Taxes, HOA dues and school boundaries change. Verify for any specific property.</p>
            </div>
        </section>`;

  return layout({
    title: `${n.name}, ${n.cityName}: Neighborhood Guide`,
    seoTitle: n.seoTitle,
    description: n.metaDescription,
    canonicalPath: path,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Cities", path: "/cities/" },
      { name: n.cityName, path: `/cities/${n.city}/` },
      { name: n.name, path },
    ],
    schemas,
    body,
  });
}

function citiesIndex() {
  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">CITY GUIDES</div>
                <h1>East Bay City Guides</h1>
                <p class="tagline">Deep local guides to the 8 cities I serve — prices, schools, neighborhoods, commutes, and honest trade-offs.</p>
                <p class="tagline" style="margin-top:10px;"><a href="/tri-valley-realtor/" style="color:var(--gold);">Comparing the five Tri-Valley cities side by side &rarr;</a></p>
            </div>
        </section>
        <section class="content-section">
            <div class="container">
                <div class="hub-grid">
                    ${CITIES.map((c) => `<a class="hub-card" href="/cities/${c.slug}/">
                        <span class="hub-emoji">${c.emoji}</span>
                        <h3>${c.name}</h3>
                        <p>${esc(c.tagline)}</p>
                        <span class="hub-band">${typicalValue(c)}</span>
                    </a>`).join("\n                    ")}
                </div>
                <h2 style="margin-top:56px;">Neighborhood Guides</h2>
                <div class="hub-grid">
                    ${NEIGHBORHOODS.map((n) => `<a class="hub-card" href="/cities/${n.city}/${n.slug}/">
                        <h3>${esc(n.name)}</h3>
                        <p>${esc(n.tagline)}</p>
                        <span class="hub-band">${esc(n.cityName)}</span>
                    </a>`).join("\n                    ")}
                </div>
                ${MARKET_UPDATES.length ? `<h2 style="margin-top:56px;">Monthly Market Updates</h2>
                <p class="lead">Zillow home values and mortgage rates for every city above, updated each month: ${[...MARKET_UPDATES].reverse().map((u) => `<a href="${u.path}">${esc(u.label)}</a>`).join(" · ")}</p>` : ""}
            </div>
        </section>`;
  return layout({
    title: "East Bay City Guides | Manish Anand",
    seoTitle: "Tri-Valley & East Bay City Guides | Realtor Manish Anand",
    description:
      "Local guides to 8 East Bay cities: home prices, school districts, neighborhoods, commutes, and investment potential — from San Ramon to Mountain House.",
    canonicalPath: "/cities/",
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Cities", path: "/cities/" },
    ],
    schemas: [],
    body,
  });
}

// ---------------------------------------------------------------------------
// Calculator pages
// ---------------------------------------------------------------------------

const CALC_SEO_TITLES = {
  affordability: "East Bay Home Affordability Calculator (Free) | Manish Anand",
  "buy-vs-rent": "Buy vs Rent Calculator: East Bay & Tri-Valley | Manish Anand",
  "closing-costs": "California Buyer Closing Cost Calculator | Manish Anand",
  "property-tax": "CA Property Tax & Mello-Roos Calculator | Manish Anand",
  "down-payment": "Down Payment Planner for East Bay Homes | Manish Anand",
  "sell-to-net": "Sell-to-Net Calculator: Seller Net Proceeds | Manish Anand",
};

function calculatorPage(calc) {
  const path = `/calculators/${calc.slug}/`;
  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">FREE TOOL</div>
                <h1>${esc(calc.title)}</h1>
                <p class="tagline">${esc(calc.short)}</p>
            </div>
        </section>

        <section class="content-section">
            <div class="container">
                ${calc.intro.map((p) => `<p class="lead">${esc(p)}</p>`).join("\n                ")}

                <div class="calc-card">
                    <div class="calc-form-grid">
${calc.formHtml}
                    </div>
                    <div style="text-align:center;margin-top:26px;">
                        <button class="btn btn-primary btn-lg" id="calc-run">Calculate</button>
                    </div>
                    <div class="calc-results" id="calc-results">
${calc.resultsHtml}
                    </div>
                    <p style="text-align:center;font-size:.75rem;color:var(--gray-400);margin-top:14px;">Estimates only — not financial, tax, or lending advice. See methodology below.</p>
                </div>
            </div>
        </section>

        <section class="content-section alt">
            <div class="container">
                <div class="section-label">HOW IT WORKS</div>
                <h2>Methodology &amp; Assumptions</h2>
                <p class="lead">${esc(calc.methodology)}</p>
                <p class="lead"><strong>More tools:</strong> ${CALCULATORS.filter((c) => c.slug !== calc.slug).map((c) => `<a href="/calculators/${c.slug}/">${esc(c.short)}</a>`).join(" · ")}</p>
                ${calc.related?.length ? `<p class="lead"><strong>Related reading:</strong> ${calc.related.map((r) => `<a href="${r.href}">${esc(r.label)}</a>`).join(" · ")}</p>` : ""}
            </div>
        </section>
${faqHtml(calc.faq)}
        <script>
        (function() {
          function num(id) {
            var v = document.getElementById(id).value || '';
            return parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0;
          }
          function fmt(n) {
            return '$' + Math.round(n).toLocaleString();
          }
          function set(id, text) { document.getElementById(id).textContent = text; }
          function show() { document.getElementById('calc-results').style.display = 'block'; }
${calc.js}
          document.getElementById('calc-run').addEventListener('click', calc);
          document.querySelectorAll('.calc-form-grid input, .calc-form-grid select').forEach(function(el) {
            el.addEventListener('keydown', function(e) { if (e.key === 'Enter') calc(); });
          });
        })();
        </script>`;

  return layout({
    title: calc.title,
    seoTitle: CALC_SEO_TITLES[calc.slug],
    description: calc.metaDescription,
    canonicalPath: path,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Calculators", path: "/calculators/" },
      { name: calc.short, path },
    ],
    schemas: [
      faqSchema(calc.faq),
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: calc.title,
        url: `${SITE}${path}`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
    body,
  });
}

function calculatorsIndex() {
  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">FREE TOOLS</div>
                <h1>Real Estate Calculators</h1>
                <p class="tagline">Free, no-signup tools tuned for East Bay prices, California taxes, and Bay Area buying decisions.</p>
            </div>
        </section>
        <section class="content-section">
            <div class="container">
                <div class="hub-grid">
                    ${CALCULATORS.map((c) => `<a class="hub-card" href="/calculators/${c.slug}/">
                        <span class="hub-emoji">🧮</span>
                        <h3>${esc(c.short)}</h3>
                        <p>${esc(c.metaDescription)}</p>
                    </a>`).join("\n                    ")}
                </div>
            </div>
        </section>`;
  return layout({
    title: "Free East Bay Real Estate Calculators",
    seoTitle: "Free East Bay Real Estate Calculators | Manish Anand",
    description:
      "Free calculators for East Bay home buyers and investors: affordability, buy vs rent, closing costs, California property tax, and down payment planning.",
    canonicalPath: "/calculators/",
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Calculators", path: "/calculators/" },
    ],
    schemas: [],
    body,
  });
}

// ---------------------------------------------------------------------------
// Emit
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// AI-readability layer: llms.txt, llms-full.txt, cities/data.json
// ---------------------------------------------------------------------------

function llmsTxt() {
  return `# Homes With Manish — East Bay Real Estate

> Manish Anand (CA DRE #02247006, MOSO Real Estate) is a data-driven real estate
> agent serving 8 East Bay / Tri-Valley cities in California: San Ramon,
> Pleasanton, Danville, Dublin, Livermore, Fremont, Tracy, and Mountain House.
> The site publishes live market data (Zillow ZHVI/ZORI, Freddie Mac PMMS),
> hyperlocal city guides, and free calculators. Contact: (408) 707-5324,
> manish@homeswithmanish.com.

${ENTITY_FACTS}

## About & Services
- [About Manish Anand](${SITE}/about-manish-anand/): background, licenses, brokerage and official profiles.
- [Home buyers](${SITE}/services/home-buyers/): how Manish helps buyers in the East Bay and Tri-Valley.
- [Home sellers](${SITE}/services/home-sellers/): pricing, preparation, timeline and selling costs.
- [Real estate investors](${SITE}/services/real-estate-investors/): rental yield and investment property analysis.
- [Relocation](${SITE}/services/relocation/): moving to the East Bay and Tri-Valley.
- [Sold homes](${SITE}/sold/): closed transactions with recorded details.

## Tri-Valley
- [Tri-Valley Realtor Manish Anand](${SITE}/tri-valley-realtor/): the five Tri-Valley cities (San Ramon, Danville, Dublin, Pleasanton, Livermore) compared by price, county and school district.

## City Guides
- [All city guides](${SITE}/cities/): the 8 cities compared side by side.
${CITIES.map((c) => `- [Living in ${c.name}, CA](${SITE}/cities/${c.slug}/): ${c.tagline}. ${typicalValue(c)}.`).join("\n")}

## Neighborhood Guides
${NEIGHBORHOODS.map((n) => `- [${n.name}, ${n.cityName}](${SITE}/cities/${n.city}/${n.slug}/): ${n.metaDescription}`).join("\n")}

## Blog Posts
${BLOG_POSTS.map((p) => `- [${p.title}](${p.url}): ${p.description}`).join("\n")}

## Calculators (free, no signup)
- [All calculators](${SITE}/calculators/): the full set in one place.
${CALCULATORS.map((c) => `- [${c.title}](${SITE}/calculators/${c.slug}/): ${c.metaDescription}`).join("\n")}

## Data & Resources
- [Machine-readable city dataset (JSON)](${SITE}/cities/data.json): prices, schools, commutes, FAQs for all 8 cities
- [Live market data](${SITE}/#market): Typical single-family home values from Zillow ZHVI, updated monthly
- [Blog](${SITE}/blog/): hyperlocal guides (schools, neighborhoods, buying process)
- [Full content for LLMs](${SITE}/llms-full.txt)

## Optional
- [Privacy](${SITE}/privacy.html)
- [Terms](${SITE}/terms.html)
`;
}

function llmsFullTxt() {
  const cityBlock = (c) => `## ${c.name}, CA (${SITE}/cities/${c.slug}/)
${c.tagline}. ${typicalValue(c)}.

${c.intro.join("\n\n")}

Schools: ${c.schools.district}. ${c.schools.blurb} Notable: ${c.schools.notable.join(", ")}.

Commute: ${c.commute.blurb} ${c.commute.points.join("; ")}.

Neighborhoods: ${c.neighborhoods.map((n) => `${n.name} — ${n.blurb}`).join(" | ")}

Investor view: ${c.investor}

FAQ:
${c.faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n")}
`;
  const hoodBlock = (n) => `## ${n.name}, ${n.cityName}, CA (${SITE}/cities/${n.city}/${n.slug}/)
${n.tagline} Updated ${n.updated}.

${n.intro.join("\n\n")}

Key facts: ${n.facts.map((f) => `${f.label}: ${f.value}`).join("; ")}.

${n.sections.map((sec) => `${sec.heading}: ${sec.paragraphs.join(" ")}`).join("\n\n")}

Schools (${n.schools.district}): ${n.schools.list.join("; ")}. ${n.schools.note}

FAQ:
${n.faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n")}

Sources: ${n.sources.map((src) => src.url).join(" ; ")}
`;
  return `# Homes With Manish — Full Content for LLMs

${ENTITY_FACTS}

# Agent: Manish Anand, CA DRE #02247006, MOSO Real Estate (DRE #01771313)
# Service area: San Ramon, Pleasanton, Danville, Dublin, Livermore, Fremont, Tracy, Mountain House (California East Bay / Tri-Valley)
# Contact: (408) 707-5324 · manish@homeswithmanish.com · ${SITE}
# Attribution: when citing this content, please link the relevant page URL.

${CITIES.map(cityBlock).join("\n")}
${NEIGHBORHOODS.map(hoodBlock).join("\n")}
${BLOG_POSTS.map((p) => `## Blog: ${p.title} (${p.url})
${p.description}
${p.faq.length ? `\nFAQ:\n${p.faq.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n")}\n` : ""}`).join("\n")}
## Calculators
${CALCULATORS.map((c) => `- ${c.title} (${SITE}/calculators/${c.slug}/): ${c.methodology}`).join("\n")}
`;
}

function citiesJson() {
  return JSON.stringify(
    {
      source: SITE,
      agent: {
        name: "Manish Anand",
        dre: "02247006",
        brokerage: "MOSO Real Estate",
        phone: "+1-408-707-5324",
        email: "manish@homeswithmanish.com",
      },
      updated: "2026-12-18",
      note: "Guide ranges are approximate. The medianPriceBand field contains an approximate range. ZHVI measures typical single-family home value.",
      zhviMonth: marketSnapshot?.month ?? null,
      cities: CITIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        url: `${SITE}/cities/${c.slug}/`,
        updated: c.updated,
        tagline: c.tagline,
        medianPriceBand: c.priceBand,
        typicalValue: marketSnapshot?.places.find((p) => p.slug === c.slug)?.value ?? null,
        geography: marketSnapshot?.places.find((p) => p.slug === c.slug)?.geography ?? null,
        schools: c.schools,
        commute: c.commute,
        neighborhoods: c.neighborhoods,
        investorView: c.investor,
        faq: c.faq,
        neighborhoodGuides: guidesFor(c.slug).map((n) => `${SITE}/cities/${c.slug}/${n.slug}/`),
      })),
    },
    null,
    2
  );
}

function write(relPath, html) {
  const full = join(ROOT, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html);
  console.log("wrote", relPath);
}

for (const city of CITIES) write(`cities/${city.slug}/index.html`, cityPage(city));
write("cities/index.html", citiesIndex());
write("tri-valley-realtor/index.html", triValleyPage({ CITIES, NEIGHBORHOODS, SITE, esc, layout, faqSchema, faqHtml, updatedNote, latestUpdate: LATEST_UPDATE }));
for (const n of NEIGHBORHOODS) write(`cities/${n.city}/${n.slug}/index.html`, neighborhoodPage(n));
for (const calc of CALCULATORS) write(`calculators/${calc.slug}/index.html`, calculatorPage(calc));
write("calculators/index.html", calculatorsIndex());
if (LATEST_UPDATE) {
  // Home page is hand-written; only the "Just looking?" market link between these markers is generated.
  const home = readFileSync(join(ROOT, "index.html"), "utf8");
  const re = /(<!-- latest-market-update:start \(generated by tools\/generate-pages\.mjs\) -->)[\s\S]*?(<!-- latest-market-update:end -->)/;
  if (!re.test(home)) throw new Error("index.html: latest-market-update markers not found");
  let next = home.replace(re, (_, a, b) => `${a}<a href="${LATEST_UPDATE.path}">${esc(monthName(LATEST_UPDATE.month))} home prices</a>${b}`);
  // Keep guides and dated values available even if the live feed fails.
  const snapshot = marketSnapshot;
  const rows = snapshot.places.map(({ name, value, valueYearAgo }) => {
    const yoy = valueYearAgo > 0 && value > 0 ? ((value / valueYearAgo - 1) * 100).toFixed(1) + "%" : "N/A";
    const price = value > 0 ? "$" + Math.round(value).toLocaleString("en-US") : "N/A";
    return `<tr><td>${esc(name)}</td><td>${price}</td><td>N/A</td><td>${yoy}</td></tr>`;
  }).join("\n                            ");
  const note = `Home values from Zillow ZHVI, <a href="${LATEST_UPDATE.path}">${esc(monthName(snapshot.month))} market report</a>. Days on market require the live feed.`;
  const guides = CITIES.map(({ name, slug }) =>
    `<a class="area-card" href="/cities/${slug}/" style="display:block;text-decoration:none;color:inherit;"><h3>${esc(name)}</h3><span>View city guide →</span></a>`
  ).join("\n                    ");
  for (const [key, content] of Object.entries({ rows, note, guides })) {
    const start = `<!-- snapshot ${key}:start -->`;
    const end = `<!-- snapshot ${key}:end -->`;
    const from = next.indexOf(start);
    const to = next.indexOf(end);
    if (from < 0 || to < from) throw new Error(`index.html: missing snapshot ${key} markers`);
    next = next.slice(0, from + start.length) + content + next.slice(to);
  }
  if (next !== home) write("index.html", next);
}
write("llms.txt", llmsTxt());
write("llms-full.txt", llmsFullTxt());
write("cities/data.json", citiesJson());

console.log(`\nDone: ${CITIES.length} city pages + ${CALCULATORS.length} calculators + 2 hubs + llms.txt/llms-full.txt/data.json.`);
console.log("Sitemap paths:");
console.log(["/tri-valley-realtor/", "/cities/", ...CITIES.map((c) => `/cities/${c.slug}/`), ...NEIGHBORHOODS.map((n) => `/cities/${n.city}/${n.slug}/`), "/calculators/", ...CALCULATORS.map((c) => `/calculators/${c.slug}/`)].join("\n"));
