// Writes a static snapshot of closed deals into sold/index.html so crawlers
// that don't run JS see real content. The in-page script still replaces it
// with the live feed. Rerun after adding a transaction to the Sheet.
// Usage: node tools/sold-snapshot.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = join(ROOT, "sold/index.html");
const html = readFileSync(PAGE, "utf8");
const scriptUrl = html.match(/var SCRIPT_URL='([^']+)'/)[1];

const res = await fetch(`${scriptUrl}?action=transactions`);
if (!res.ok) throw new Error(`Feed returned HTTP ${res.status}`);
const data = await res.json();
if (!data.success) throw new Error("Feed returned success=false");

const isClosed = (t) => ["", "closed", "sold"].includes(String(t.status || "").trim().toLowerCase());
const list = data.transactions.filter(isClosed);
if (!list.length) throw new Error("No closed transactions in feed; refusing to write an empty snapshot");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (v) => Number(String(v).replace(/[^0-9.]/g, ""));
const money = (v, short) => {
  const n = num(v);
  if (!n) return "";
  if (short && n >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (short && n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${n.toLocaleString("en-US")}`;
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const closeLabel = (iso) => {
  const [y, m] = String(iso).split("-");
  return m ? `Sold ${MONTHS[Number(m) - 1]} ${y}` : iso;
};
const siteLabel = (url) => {
  const u = url.toLowerCase();
  if (u.includes("redfin.")) return "Redfin";
  if (u.includes("zillow.")) return "Zillow";
  if (u.includes("realtor.")) return "Realtor.com";
  if (u.includes("compass.")) return "Compass";
  return "Listing";
};

const card = (t) => {
  const facts = [];
  if (t.beds) facts.push(`<b>${esc(t.beds)}</b> bd`);
  if (t.baths) facts.push(`<b>${esc(t.baths)}</b> ba`);
  if (t.sqft) facts.push(`<b>${esc(num(t.sqft))}</b> sqft`);
  const photo = (t.photoUrls || "").split(",").map((s) => s.trim()).filter(Boolean)[0];
  const cover = photo
    ? `<img src="${esc(photo)}" alt="${esc(t.address)}" loading="lazy">`
    : `<div class="noimg" style="display:flex">${esc(t.address || "Sold")}</div>`;
  const price = money(t.soldPrice);
  const listP = t.listPrice ? money(t.listPrice) : "";
  return `<article class="sold-card"><div class="sold-cover"><span class="sold-tag">Sold</span>`
    + (t.representedSide ? `<span class="sold-side">${esc(t.representedSide)}</span>` : "")
    + `${cover}</div><div class="sold-body">`
    + (price ? `<div class="sold-price">${price}</div>` : "")
    + (listP && listP !== price ? `<div class="sold-listprice">Listed ${listP}</div>` : "")
    + `<div class="sold-address">${esc(t.address)}</div>`
    + (t.cityState ? `<div class="sold-city">${esc(t.cityState)}</div>` : "")
    + (facts.length ? `<div class="sold-facts">${facts.join(" &nbsp;•&nbsp; ")}</div>` : "")
    + (t.closeDate ? `<div class="sold-close">${esc(closeLabel(t.closeDate))}</div>` : "")
    + (t.testimonial ? `<p class="sold-quote">“${esc(t.testimonial)}”</p>` : "")
    + (t.listingUrl ? `<div class="sold-linkrow"><a class="sold-link" href="${esc(t.listingUrl)}" target="_blank" rel="noopener nofollow">View on ${siteLabel(t.listingUrl)} →</a></div>` : "")
    + `</div></article>`;
};

const volume = list.reduce((s, t) => s + (num(t.soldPrice) || 0), 0);
const cities = new Set(list.map((t) => String(t.cityState || "").split(",")[0].trim()).filter(Boolean));
const fine = html.match(/var FINE='([\s\S]*?)';\n/)[1].replace(/'\s*\n\s*\+'/g, "");

const replaceBetween = (src, name, body) => {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(src)) throw new Error(`Marker ${name} missing in sold/index.html`);
  return src.replace(re, (_, start, end) => `${start}${body}${end}`);
};

let out = html;
out = replaceBetween(out, "sold-stats", `<div class="sold-stats" id="soldStats">`
  + `<div class="sold-stat"><div class="num" id="statCount">${list.length}</div><div class="lbl">Transactions</div></div>`
  + `<div class="sold-stat"><div class="num" id="statVolume">${money(volume, true)}</div><div class="lbl">Total Volume</div></div>`
  + `<div class="sold-stat"><div class="num" id="statCities">${cities.size}</div><div class="lbl">Communities</div></div></div>`);
out = replaceBetween(out, "sold-grid", list.map(card).join(""));
out = replaceBetween(out, "sold-fine", esc(fine));
writeFileSync(PAGE, out);
console.log(`sold snapshot: ${list.length} closed deals, ${money(volume, true)}, ${cities.size} communities`);
