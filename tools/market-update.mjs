#!/usr/bin/env node
// Monthly Tri-Valley market update posts: /blog/tri-valley-market-update-<month>-<year>
//
//   node tools/market-update.mjs fetch [--force]  download Zillow + Freddie Mac public data and save
//                                                 data/market/<YYYY-MM>.json for the newest Zillow month
//   node tools/market-update.mjs build            write one blog post per snapshot, and add each to the
//                                                 blog index and sitemap (then run generate-pages.mjs so
//                                                 llms.txt, city pages and the cities index pick it up)
//
// Every number in a post comes from its committed snapshot, so a post can be rebuilt
// byte-for-byte and the tests can check it offline. Wording such as "rose" or "fell" is
// computed from the numbers; nothing is forecast.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BLOG_NAV, BLOG_TAIL } from "./blog-shell.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://homeswithmanish.com";
const DATA_DIR = join(ROOT, "data", "market");

const SOURCES = {
  zhviCity: "https://files.zillowstatic.com/research/public_csvs/zhvi/City_zhvi_uc_sfr_tier_0.33_0.67_sm_sa_month.csv",
  zhviZip: "https://files.zillowstatic.com/research/public_csvs/zhvi/Zip_zhvi_uc_sfr_tier_0.33_0.67_sm_sa_month.csv",
  zoriCity: "https://files.zillowstatic.com/research/public_csvs/zori/City_zori_uc_sfrcondomfr_sm_month.csv",
  zoriZip: "https://files.zillowstatic.com/research/public_csvs/zori/Zip_zori_uc_sfrcondomfr_sm_month.csv",
  pmms: "https://www.freddiemac.com/pmms/docs/PMMS_history.csv",
};

// Tri-Valley first, then the other places the site covers. Mountain House has no city row
// in Zillow's home-value file, so ZIP 95391 is used for both value and rent (as in the
// home-prices-by-city post).
export const PLACES = [
  { slug: "san-ramon", name: "San Ramon", county: "Contra Costa", triValley: true },
  { slug: "danville", name: "Danville", county: "Contra Costa", triValley: true },
  { slug: "dublin", name: "Dublin", county: "Alameda", triValley: true },
  { slug: "pleasanton", name: "Pleasanton", county: "Alameda", triValley: true },
  { slug: "livermore", name: "Livermore", county: "Alameda", triValley: true },
  { slug: "fremont", name: "Fremont", county: "Alameda", triValley: false },
  { slug: "tracy", name: "Tracy", county: "San Joaquin", triValley: false },
  { slug: "mountain-house", name: "Mountain House", county: "San Joaquin", triValley: false, zip: "95391" },
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
const shortMonth = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1].slice(0, 3)} ${ym.slice(0, 4)}`;
const addMonths = (ym, n) => {
  const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
export const marketUpdateSlug = (ym) => `tri-valley-market-update-${MONTHS[Number(ym.slice(5, 7)) - 1].toLowerCase()}-${ym.slice(0, 4)}`;
const longDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

// ---------------------------------------------------------------------------
// Snapshots
// ---------------------------------------------------------------------------

export function loadSnapshots() {
  if (!existsSync(DATA_DIR)) return [];
  return readdirSync(DATA_DIR)
    .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(DATA_DIR, f), "utf8")));
}

// Posts, oldest first: { month, slug, path, title, published }
export const MARKET_UPDATES = loadSnapshots().map((s) => ({
  month: s.month,
  slug: marketUpdateSlug(s.month),
  path: `/blog/${marketUpdateSlug(s.month)}`,
  title: `Tri-Valley Home Prices: ${monthName(s.month)} Market Update`,
  label: `${monthName(s.month)} market update`,
  published: s.published,
}));

// ---------------------------------------------------------------------------
// fetch
// ---------------------------------------------------------------------------

function splitCsv(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

async function download(url) {
  const res = await fetch(url, { headers: { "User-Agent": "homeswithmanish-market-update/1.0" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

// Return { months: [YYYY-MM...], rows: Map(key -> {county, values: Map(YYYY-MM -> number)}) }
// for the rows that `want(record)` keeps. Lines are pre-filtered by a cheap substring test.
function parseZillow(text, hint, want) {
  const lines = text.split("\n");
  const header = splitCsv(lines[0].trim());
  const col = (name) => header.indexOf(name);
  const dateCols = header.map((h, i) => [h, i]).filter(([h]) => /^\d{4}-\d{2}-\d{2}$/.test(h));
  const rows = new Map();
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!hint(line)) continue;
    const f = splitCsv(line.trim());
    const rec = { name: f[col("RegionName")], type: f[col("RegionType")], state: f[col("State")], county: f[col("CountyName")] };
    const key = want(rec);
    if (!key) continue;
    if (rows.has(key)) throw new Error(`duplicate Zillow row for ${key}`);
    const values = new Map();
    for (const [h, j] of dateCols) if (f[j] !== "" && f[j] !== undefined) values.set(h.slice(0, 7), Math.round(Number(f[j])));
    rows.set(key, { county: rec.county, values });
  }
  return { months: dateCols.map(([h]) => h.slice(0, 7)), rows };
}

const cityRows = (text) =>
  parseZillow(
    text,
    (l) => l.includes(",city,") && l.includes(",CA,"),
    (r) => {
      if (r.type !== "city" || r.state !== "CA") return null;
      const p = PLACES.find((x) => !x.zip && x.name === r.name);
      if (!p) return null;
      if (r.county !== `${p.county} County`) throw new Error(`${p.name}: expected ${p.county} County, got ${r.county}`);
      return p.slug;
    }
  );

const zipRows = (text) =>
  parseZillow(
    text,
    (l) => PLACES.some((p) => p.zip && (l.includes(`,${p.zip},`) || l.includes(`,"${p.zip}",`))),
    (r) => {
      const p = PLACES.find((x) => x.zip && x.zip === r.name);
      return p && r.type === "zip" ? p.slug : null;
    }
  );

function parsePmms(text) {
  const lines = text.trim().split("\n");
  const header = lines[0].split(",");
  const i30 = header.indexOf("pmms30");
  const i15 = header.indexOf("pmms15");
  return lines
    .slice(1)
    .map((l) => l.split(","))
    .map((f) => {
      const [m, d, y] = f[0].split("/").map(Number);
      return { week: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, rate30: Number(f[i30]), rate15: f[i15] ? Number(f[i15]) : null };
    })
    .filter((r) => r.rate30 > 0);
}

async function fetchSnapshot(force) {
  console.log("Downloading Zillow and Freddie Mac data...");
  const [zc, zz, rc, rz, pm] = await Promise.all([SOURCES.zhviCity, SOURCES.zhviZip, SOURCES.zoriCity, SOURCES.zoriZip, SOURCES.pmms].map(download));
  const zhvi = [cityRows(zc), zipRows(zz)];
  const zori = [cityRows(rc), zipRows(rz)];
  const pick = (sets, slug) => sets.map((s) => s.rows.get(slug)).find(Boolean);

  const month = zhvi[0].months.at(-1);
  if (zhvi[1].months.at(-1) !== month) throw new Error(`Zillow city and ZIP files end on different months (${month} vs ${zhvi[1].months.at(-1)})`);
  const file = join(DATA_DIR, `${month}.json`);
  if (existsSync(file) && !force) {
    console.log(`Snapshot for ${month} already exists (${file}); nothing new to publish. Use --force to refetch.`);
    return null;
  }
  const prev = addMonths(month, -1);
  const yearAgo = addMonths(month, -12);

  const places = PLACES.map((p) => {
    const v = pick(zhvi, p.slug);
    const r = pick(zori, p.slug);
    if (!v) throw new Error(`No Zillow home value row for ${p.name}`);
    const need = (m) => {
      const x = v.values.get(m);
      if (!x) throw new Error(`${p.name}: no home value for ${m}`);
      return x;
    };
    // Rent can lag the value index by a month; use the newest rent at or before the value month.
    const rentMonth = r ? [...r.values.keys()].filter((m) => m <= month).at(-1) : null;
    return {
      slug: p.slug,
      name: p.name,
      county: p.county,
      triValley: p.triValley,
      geography: p.zip ? `ZIP ${p.zip}` : "city",
      value: need(month),
      valuePrevMonth: need(prev),
      valueYearAgo: need(yearAgo),
      rentMonth,
      rent: rentMonth ? r.values.get(rentMonth) : null,
      rentYearAgo: rentMonth ? r.values.get(addMonths(rentMonth, -12)) ?? null : null,
    };
  });

  const weeks = parsePmms(pm);
  const latest = weeks.at(-1);
  const target = new Date(latest.week + "T00:00:00Z").getTime() - 364 * 86400e3;
  const ago = weeks.reduce((a, b) => (Math.abs(new Date(b.week + "T00:00:00Z") - target) < Math.abs(new Date(a.week + "T00:00:00Z") - target) ? b : a));

  const today = new Date().toISOString().slice(0, 10);
  const snapshot = {
    month,
    published: today,
    fetched: today,
    sources: SOURCES,
    places,
    rates: { week: latest.week, rate30: latest.rate30, rate15: latest.rate15, yearAgoWeek: ago.week, yearAgoRate30: ago.rate30 },
  };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(snapshot, null, 2) + "\n");
  console.log(`Wrote ${file}`);
  return snapshot;
}

// ---------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const usd = (n) => "$" + n.toLocaleString("en-US");
const pct = (a, b) => (a / b - 1) * 100;
const fmtPct = (x) => `${x > 0.05 ? "+" : ""}${Math.abs(x) < 0.05 ? "0.0" : x.toFixed(1)}%`;
const moved = (x, up = "up", down = "down") => (Math.abs(x) < 0.05 ? "flat" : x > 0 ? `${up} ${x.toFixed(1)}%` : `${down} ${Math.abs(x).toFixed(1)}%`);
const listJoin = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);

export function renderPost(s, { prev, next } = {}) {
  const slug = marketUpdateSlug(s.month);
  const url = `${SITE}/blog/${slug}`;
  const M = monthName(s.month);
  const Mprev = monthName(addMonths(s.month, -1));
  const Mago = monthName(addMonths(s.month, -12));
  const title = `Tri-Valley Home Prices: ${M} Market Update`;
  const rows = s.places.map((p) => ({ ...p, mom: pct(p.value, p.valuePrevMonth), yoy: pct(p.value, p.valueYearAgo), rentYoy: p.rent && p.rentYearAgo ? pct(p.rent, p.rentYearAgo) : null }));
  const sorted = [...rows].sort((a, b) => a.value - b.value);
  const tv = rows.filter((r) => r.triValley);
  const tvLow = tv.reduce((a, b) => (b.value < a.value ? b : a));
  const top = rows.reduce((a, b) => (b.value > a.value ? b : a));
  const low = sorted[0];
  const byMom = [...rows].sort((a, b) => b.mom - a.mom);
  const upMonth = rows.filter((r) => r.mom >= 0.05).length;
  const downMonth = rows.filter((r) => r.mom <= -0.05).length;
  const upYear = rows.filter((r) => r.yoy >= 0.05).length;
  const downYear = rows.filter((r) => r.yoy <= -0.05).length;
  const tvNames = tv.map((r) => r.name);
  const r = s.rates;
  const rateDelta = r.rate30 - r.yearAgoRate30;
  const mh = rows.find((x) => x.geography !== "city");
  const geoNote = mh ? `${mh.name} has no city row in Zillow's home-value file, so its figures use ${mh.geography}.` : "";
  const rentMonths = [...new Set(rows.map((x) => x.rentMonth).filter(Boolean))];
  const rentLabel = rentMonths.length === 1 ? shortMonth(rentMonths[0]) : "latest";

  const n = rows.length;
  const direction = (up, down) => (up === n ? `rose in all ${n}` : down === n ? `fell in all ${n}` : listJoin([up && `rose in ${up}`, down && `fell in ${down}`, n - up - down && `held flat in ${n - up - down}`].filter(Boolean)));
  const summary = `Typical single-family home values in ${M} ran from ${usd(low.value)} in ${low.name} to ${usd(top.value)} in ${top.name}. Of the ${n} places tracked, values ${direction(upMonth, downMonth)} compared with ${Mprev}, and ${direction(upYear, downYear)} compared with ${Mago}.`;
  const short = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);
  const description = `${M} Zillow home values: ${tv.slice().sort((a, b) => b.value - a.value).map((x) => `${x.name} ${short(x.value)}`).join(", ")}, with monthly and yearly change.`;

  const faq = [
    {
      q: `Are Tri-Valley home prices going up or down in ${M}?`,
      a: `Zillow's typical single-family home value changed from ${Mprev} to ${M} by ${listJoin(tv.map((x) => `${fmtPct(x.mom)} in ${x.name}`))}. Over the year since ${Mago} the change was ${listJoin(tv.map((x) => `${fmtPct(x.yoy)} in ${x.name}`))}. Past changes do not predict future prices.`,
    },
    {
      q: `What is the cheapest city in the Tri-Valley?`,
      a: `Of the five Tri-Valley cities (${listJoin(tvNames)}), ${tvLow.name} has the lowest typical single-family home value, about ${usd(tvLow.value)} in ${M} (Zillow). Tracy (${usd(rows.find((x) => x.slug === "tracy").value)}) and Mountain House (${usd(rows.find((x) => x.slug === "mountain-house").value)}) are lower but are in San Joaquin County, outside the Tri-Valley.`,
    },
    {
      q: `What is the most expensive city in the Tri-Valley?`,
      a: `${top.name}, at a typical single-family home value of about ${usd(top.value)} in ${M}, ${moved(top.yoy)} from ${Mago}.`,
    },
    ...["san-ramon", "pleasanton", "dublin"].map((sl) => {
      const x = rows.find((y) => y.slug === sl);
      return { q: `How much is a house in ${x.name}, CA right now?`, a: `Zillow's typical single-family home value for ${x.name} was about ${usd(x.value)} in ${M}, ${moved(x.mom)} from ${Mprev} and ${moved(x.yoy)} from ${Mago}. It is an index of typical values, not a median sale price or a quote for any specific home.` };
    }),
    {
      q: `What are mortgage rates right now?`,
      a: `Freddie Mac's weekly survey put the average 30-year fixed rate at ${r.rate30.toFixed(2)}% for the week of ${longDate(r.week)}${r.rate15 ? ` and the 15-year at ${r.rate15.toFixed(2)}%` : ""}, compared with ${r.yearAgoRate30.toFixed(2)}% a year earlier. Individual quotes depend on credit, down payment and loan type.`,
    },
  ];

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: title,
      description,
      image: `${SITE}/og-image.jpg`,
      datePublished: s.published,
      dateModified: s.published,
      author: { "@type": "Person", "@id": `${SITE}/#manish-anand`, name: "Manish Anand", url: `${SITE}/about-manish-anand/` },
      publisher: { "@id": `${SITE}/#business` },
      mainEntityOfPage: url,
      temporalCoverage: `${s.month}`,
      about: rows.map((x) => ({ "@type": "Place", name: `${x.name}, CA` })),
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog/` },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    },
  ];
  // Publisher must serialize on one line to match the site-wide convention the tests check.
  const ld = (o) => `    <script type="application/ld+json">\n${JSON.stringify(o, null, 4).replace(/"publisher": \{\n\s+"@id": "([^"]+)"\n\s+\}/, '"publisher": {"@id": "$1"}')}\n    </script>`;

  const cityLines = sorted
    .map((x) => {
      const where = x.triValley ? `a Tri-Valley city in ${x.county} County` : x.slug === "fremont" ? "in Alameda County, southwest of the Tri-Valley" : "in San Joaquin County, east of the Altamont Pass";
      const rent = x.rent ? ` Typical rent (all home types) was ${usd(x.rent)} a month${x.rentYoy !== null ? `, ${moved(x.rentYoy)} over the year` : ""}.` : "";
      return `                <h3><a href="/cities/${x.slug}/">${esc(x.name)}</a>: ${usd(x.value)}</h3>

                <p>${esc(x.name)}, ${where}, had a typical single-family home value of ${usd(x.value)} in ${M}: ${moved(x.mom)} from ${usd(x.valuePrevMonth)} in ${Mprev}, and ${moved(x.yoy)} from ${usd(x.valueYearAgo)} in ${Mago}.${rent}${x.geography !== "city" ? ` Figures use ${x.geography}.` : ""}</p>`;
    })
    .join("\n\n");

  const nav = [prev && `<a href="${prev.path}">&larr; ${esc(prev.label)}</a>`, next && `<a href="${next.path}">${esc(next.label)} &rarr;</a>`].filter(Boolean).join(" · ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="author" content="Manish Anand">

    <!-- Open Graph Tags -->
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:type" content="article"><meta property="og:locale" content="en_US">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${SITE}/og-image.jpg">
    <meta property="og:site_name" content="Homes with Manish">

    <!-- Twitter Card Tags -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${SITE}/og-image.jpg">

    <!-- Canonical URL -->
    <link rel="canonical" href="${url}">

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

    <!-- Stylesheets -->
    <link rel="stylesheet" href="../css/style.css">
    <link rel="stylesheet" href="../css/blog.css">
    <style>
        .table-wrap { overflow-x: auto; margin: 24px 0; }
        .table-wrap table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
        .table-wrap th, .table-wrap td { padding: 10px 12px; border: 1px solid #d9dde3; text-align: left; vertical-align: top; }
        .table-wrap th { background: #0F1B2D; color: #fff; font-weight: 600; }
        .table-wrap caption { caption-side: bottom; text-align: left; font-size: 0.85rem; padding-top: 8px; color: #555; }
        .post-sources li { margin-bottom: 8px; }
    </style>

    <!-- Google Analytics 4 -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-CK983XLXCC"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-CK983XLXCC');
    </script>
        <script src="/js/analytics.js" defer></script>

    <!-- Generated by tools/market-update.mjs from data/market/${s.month}.json. Do not edit by hand. -->
${schemas.map(ld).join("\n\n")}

</head>

<body>
${BLOG_NAV}
    <!-- Main Content -->
    <main>
        <div class="breadcrumb-section">
            <div class="container">
                <nav class="breadcrumb" aria-label="Breadcrumb">
                    <ol>
                        <li><a href="/index.html">Home</a></li>
                        <li><a href="/blog/">Blog</a></li>
                        <li><span aria-current="page">${esc(M)} Market Update</span></li>
                    </ol>
                </nav>
            </div>
        </div>

        <section class="post-header">
            <div class="container">
                <div class="post-category">MARKET DATA · MONTHLY UPDATE</div>
                <h1 class="post-title">${esc(title)}</h1>

                <div class="post-meta">
                    <div class="post-author">
                        <img src="../images/Manish.png" alt="Manish Anand" class="author-avatar">
                        <div class="author-info">
                            <div class="author-name"><a href="/about-manish-anand/" rel="author">Manish Anand</a>, REALTOR® · CA DRE #02247006</div>
                            <div class="author-details">
                                <span class="publish-date">Published <time datetime="${s.published}">${longDate(s.published)}</time></span>
                                <span class="read-time">4 min read</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <article class="post-content">
            <div class="container">
                <p><strong>Short answer:</strong> ${esc(summary)}</p>

                <p>This monthly update tracks the five Tri-Valley cities (${esc(listJoin(tvNames))}) plus Fremont, Tracy and Mountain House, using Zillow's public data for ${esc(M)}, the newest month Zillow had published on ${esc(longDate(s.fetched))}. It is general information, not financial advice.</p>

                <div class="post-tip">
                    <strong>Quick take:</strong> Most expensive: ${esc(top.name)} (${usd(top.value)}). Lowest-priced Tri-Valley city: ${esc(tvLow.name)} (${usd(tvLow.value)}). Strongest month: ${esc(byMom[0].name)} (${fmtPct(byMom[0].mom)})${byMom.at(-1).mom < byMom[0].mom ? `; weakest: ${esc(byMom.at(-1).name)} (${fmtPct(byMom.at(-1).mom)})` : ""}. 30-year mortgage rate: ${r.rate30.toFixed(2)}% (Freddie Mac, week of ${esc(longDate(r.week))}).
                </div>

                <h2>Tri-Valley and East Bay home values, ${esc(M)}</h2>

                <div class="table-wrap">
                    <table>
                        <thead><tr><th>City</th><th>County</th><th>Typical single-family home value, ${shortMonth(s.month)}</th><th>Change vs ${shortMonth(addMonths(s.month, -1))}</th><th>Change vs ${shortMonth(addMonths(s.month, -12))}</th><th>Typical rent (ZORI), ${rentLabel}</th><th>Rent change, 1 yr</th></tr></thead>
                        <tbody>
${sorted.map((x) => `                            <tr><td><a href="/cities/${x.slug}/">${esc(x.name)}</a>${x.geography !== "city" ? "*" : ""}</td><td>${x.county}</td><td>${usd(x.value)}</td><td>${fmtPct(x.mom)}</td><td>${fmtPct(x.yoy)}</td><td>${x.rent ? usd(x.rent) : "n/a"}</td><td>${x.rentYoy !== null ? fmtPct(x.rentYoy) : "n/a"}</td></tr>`).join("\n")}
                        </tbody>
                        <caption>Source: Zillow Research public data. Home value is the Zillow Home Value Index for single-family homes, middle price tier, smoothed and seasonally adjusted. Rent is the Zillow Observed Rent Index, which blends houses, condos and apartments. ${geoNote ? `*${esc(geoNote)}` : ""}</caption>
                    </table>
                </div>

                <p>These are index values for a typical home, not median sale prices, and they trail what is happening on a given street this week. For the longer view, with ten-year growth, price-to-rent ratios and yields, read <a href="/blog/tri-valley-east-bay-home-prices-by-city-2026">Tri-Valley &amp; East Bay Home Prices by City</a>.</p>

                <h2>What happened in each city?</h2>

${cityLines}

                <h2>Where are mortgage rates?</h2>

                <p>Freddie Mac's Primary Mortgage Market Survey put the average 30-year fixed rate at ${r.rate30.toFixed(2)}% for the week of ${esc(longDate(r.week))}${r.rate15 ? `, and the 15-year fixed at ${r.rate15.toFixed(2)}%` : ""}. A year earlier (week of ${esc(longDate(r.yearAgoWeek))}) the 30-year average was ${r.yearAgoRate30.toFixed(2)}%, so it is ${Math.abs(rateDelta) < 0.005 ? "unchanged" : `${Math.abs(rateDelta).toFixed(2)} points ${rateDelta > 0 ? "higher" : "lower"}`}. These are national averages; your own rate depends on credit, down payment and loan type. To see what a payment looks like on a specific price, use the <a href="/calculators/affordability/">affordability calculator</a>.</p>

                <h2>How to read these numbers</h2>

                <ul>
                    <li><strong>Monthly change:</strong> (${esc(M)} value / ${esc(Mprev)} value) - 1. Zillow smooths and seasonally adjusts its index, so month-to-month moves are small and a single month is not a trend.</li>
                    <li><strong>Yearly change:</strong> (${esc(M)} value / ${esc(Mago)} value) - 1.</li>
                    <li><strong>One number per city hides a wide range.</strong> Neighborhood, home age, lot size and special taxes such as Mello-Roos all move the real price of a specific home.</li>
                    <li><strong>Trends are not forecasts.</strong> Nothing here predicts where prices go next.</li>
                </ul>

                <h2>Frequently Asked Questions</h2>

                <div class="post-faq">
${faq.map((f) => `                    <div class="post-faq-item">
                        <h3>${esc(f.q)}</h3>
                        <p>${esc(f.a)}</p>
                    </div>`).join("\n\n")}
                </div>

                <h2>Sources</h2>

                <ul class="post-sources">
                    <li>Zillow Research, <a href="https://www.zillow.com/research/data/" target="_blank" rel="noopener noreferrer">Zillow Home Value Index (ZHVI), city and ZIP, single-family homes, middle tier, smoothed and seasonally adjusted</a>, ${esc(M)}, ${esc(Mprev)} and ${esc(Mago)}</li>
                    <li>Zillow Research, <a href="https://www.zillow.com/research/data/" target="_blank" rel="noopener noreferrer">Zillow Observed Rent Index (ZORI), city and ZIP, all home types, smoothed</a></li>
                    <li>Freddie Mac, <a href="https://www.freddiemac.com/pmms" target="_blank" rel="noopener noreferrer">Primary Mortgage Market Survey</a>, weeks of ${esc(longDate(r.week))} and ${esc(longDate(r.yearAgoWeek))}</li>
                </ul>

                ${nav ? `<p><strong>Other monthly updates:</strong> ${nav}</p>\n\n                ` : ""}<p>Related: <a href="/tri-valley-realtor/">Tri-Valley realtor guide</a> · <a href="/blog/tri-valley-east-bay-home-prices-by-city-2026">Home Prices by City</a> · <a href="/cities/">City guides</a></p>

                <div class="post-cta">
                    <h2>Watching a Specific Neighborhood?</h2>
                    <p>City-wide numbers are a starting point. If you are buying or selling in the Tri-Valley, I can pull recent sales for the streets you care about and walk through what they mean for your price.</p>

                    <div class="cta-actions">
                        <a href="/index.html#contact" class="btn-gold">Get in Touch</a>
                        <p class="cta-contact-info">
                            <strong>Manish Anand</strong> | Tri-Valley, East Bay &amp; Tracy Area Real Estate<br>
                            <a href="https://homeswithmanish.com">homeswithmanish.com</a>
                        </p>
                    </div>
                </div>

            </div>
        </article>
    </main>

${BLOG_TAIL}`;
}

// Blog index: one card per monthly update, newest first, kept between markers, and the
// matching BlogPosting entries at the top of the page's ItemList schema.
function updateBlogIndex(updates, snapshots) {
  const file = join(ROOT, "blog/index.html");
  let html = readFileSync(file, "utf8");
  const START = "<!-- market-updates:start (generated by tools/market-update.mjs) -->";
  const END = "<!-- market-updates:end -->";
  const desc = (s) => `Zillow home values for the five Tri-Valley cities plus Fremont, Tracy and Mountain House: change from ${monthName(addMonths(s.month, -1))} and from a year earlier, rents and mortgage rates.`;
  const cards = [...updates].reverse().map((u) => {
    const s = snapshots.find((x) => x.month === u.month);
    return `                <!-- Blog Card: ${u.title} -->
                <article class="blog-card">
                    <div class="blog-card-image" style="background: linear-gradient(135deg, #0F1B2D 0%, #243B5C 100%);">
                        <svg class="blog-card-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.5"><path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/></svg>
                    </div>
                    <div class="blog-card-body">
                        <div class="blog-card-category" style="background-color: #0F1B2D;">Monthly Market Update</div>
                        <h3 class="blog-card-title">
                            <a href="${u.path}">${esc(u.title)}</a>
                        </h3>
                        <p class="blog-card-excerpt">${esc(desc(s))}</p>
                        <div class="blog-card-meta">
                            <span class="blog-date">${monthName(s.published.slice(0, 7))}</span>
                            <span class="blog-read-time">4 min read</span>
                        </div>
                    </div>
                </article>`;
  });
  const block = `${START}\n${cards.join("\n\n")}\n                ${END}`;
  if (html.includes(START)) {
    html = html.replace(new RegExp(`${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END}`), () => block);
  } else {
    const first = html.indexOf("                <!-- Blog Card:");
    if (first < 0) throw new Error("blog/index.html: no blog card to insert before");
    html = html.slice(0, first) + block + "\n\n" + html.slice(first);
  }

  // ItemList schema: drop old monthly entries, put current ones first (newest first), renumber.
  const m = html.match(/(<script type="application\/ld\+json">\s*)(\{[\s\S]*?"ItemList"[\s\S]*?\})(\s*<\/script>)/);
  if (!m) throw new Error("blog/index.html: ItemList schema not found");
  const data = JSON.parse(m[2]);
  const list = data.mainEntity.itemListElement.filter((e) => !/\/blog\/tri-valley-market-update-/.test(e.url));
  const mine = [...updates].reverse().map((u) => {
    const s = snapshots.find((x) => x.month === u.month);
    return {
      "@type": "BlogPosting",
      headline: u.title,
      description: desc(s),
      url: `${SITE}${u.path}`,
      datePublished: s.published,
      dateModified: s.published,
      author: { "@type": "Person", "@id": `${SITE}/#manish-anand`, name: "Manish Anand", url: `${SITE}/about-manish-anand/` },
      image: `${SITE}/og-image.jpg`,
    };
  });
  data.mainEntity.itemListElement = [...mine, ...list].map((e, i) => {
    const { "@type": t, position, ...rest } = e;
    return { "@type": t, position: i + 1, ...rest };
  });
  // The page keeps this block as plain 2-space JSON after the indented opening brace.
  html = html.replace(m[0], () => m[1] + JSON.stringify(data, null, 2) + m[3]);
  writeFileSync(file, html);
}

function updateSitemap(updates, snapshots) {
  const file = join(ROOT, "sitemap.xml");
  let xml = readFileSync(file, "utf8");
  for (const u of updates) {
    const loc = `${SITE}${u.path}`;
    const lastmod = snapshots.find((s) => s.month === u.month).published;
    const entry = `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
    if (xml.includes(`<loc>${loc}</loc>`)) continue;
    xml = xml.replace("</urlset>", entry + "</urlset>");
  }
  writeFileSync(file, xml);
}

function build() {
  const snapshots = loadSnapshots();
  if (!snapshots.length) {
    console.log("No snapshots in data/market/; run `node tools/market-update.mjs fetch` first.");
    return;
  }
  snapshots.forEach((s, i) => {
    const html = renderPost(s, { prev: MARKET_UPDATES[i - 1], next: MARKET_UPDATES[i + 1] });
    writeFileSync(join(ROOT, "blog", `${marketUpdateSlug(s.month)}.html`), html);
    console.log(`Wrote blog/${marketUpdateSlug(s.month)}.html`);
  });
  updateBlogIndex(MARKET_UPDATES, snapshots);
  updateSitemap(MARKET_UPDATES, snapshots);
  console.log("Updated blog/index.html and sitemap.xml. Now run: node tools/generate-pages.mjs && npm test");
}

// Used by the test suite: every post matches its snapshot exactly, the numbers are sane, and
// every post is in the blog index and sitemap. Prints JSON and exits 1 on any problem.
function check() {
  const snapshots = loadSnapshots();
  const problems = [];
  const idx = readFileSync(join(ROOT, "blog/index.html"), "utf8");
  const sitemap = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
  snapshots.forEach((s, i) => {
    const u = MARKET_UPDATES[i];
    const f = join(ROOT, "blog", `${u.slug}.html`);
    if (!existsSync(f)) problems.push(`blog/${u.slug}.html is missing; run build`);
    else if (readFileSync(f, "utf8") !== renderPost(s, { prev: MARKET_UPDATES[i - 1], next: MARKET_UPDATES[i + 1] })) problems.push(`blog/${u.slug}.html does not match data/market/${s.month}.json; edit the generator, not the post, then run build`);
    if (s.places.length !== PLACES.length) problems.push(`${s.month}: ${s.places.length} places, expected ${PLACES.length}`);
    for (const p of s.places) {
      if (!(p.value > 0 && p.valuePrevMonth > 0 && p.valueYearAgo > 0)) problems.push(`${s.month} ${p.name}: missing home value`);
      else if (Math.abs(pct(p.value, p.valuePrevMonth)) > 5) problems.push(`${s.month} ${p.name}: implausible monthly change`);
      else if (Math.abs(pct(p.value, p.valueYearAgo)) > 40) problems.push(`${s.month} ${p.name}: implausible yearly change`);
    }
    if (!(s.rates.rate30 > 1 && s.rates.rate30 < 15)) problems.push(`${s.month}: implausible 30-year rate`);
    if (!idx.includes(`href="${u.path}"`) || !idx.includes(`"url": "${SITE}${u.path}"`)) problems.push(`${u.path} missing from blog/index.html card or schema`);
    if (!sitemap.includes(`<loc>${SITE}${u.path}</loc>`)) problems.push(`${u.path} missing from sitemap.xml`);
  });
  for (const f of readdirSync(join(ROOT, "blog"))) {
    if (/^tri-valley-market-update-/.test(f) && !MARKET_UPDATES.some((u) => `${u.slug}.html` === f)) problems.push(`blog/${f} has no snapshot`);
  }
  console.log(JSON.stringify({ updates: MARKET_UPDATES.map((u) => u.path), problems }));
  process.exit(problems.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "fetch") await fetchSnapshot(rest.includes("--force"));
  else if (cmd === "build") build();
  else if (cmd === "check") check();
  else {
    console.log("Usage: node tools/market-update.mjs fetch [--force] | build | check");
    process.exit(1);
  }
}
