// Rebuilds sitemap.xml from the pages. Usage: node tools/build-sitemap.mjs
// Each page's canonical link gives the address and its structured-data dateModified gives lastmod.
// Pages without a dateModified keep the lastmod already in the sitemap. Page order is kept.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { join } from "node:path";

const SKIP = new Set(["docs", "tests", "tools", "data", "node_modules", "404.html", "terms.html", "DEPLOYMENT_GUIDE.html"]);
const walk = (dir) => readdirSync(dir).filter((n) => !SKIP.has(n) && !n.startsWith(".")).flatMap((n) => { const f = join(dir, n); return statSync(f).isDirectory() ? walk(f) : f.endsWith(".html") ? [f] : []; });
const old = new Map([...readFileSync("sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const found = new Map();
for (const file of walk(".")) {
  const html = readFileSync(file, "utf8");
  if (/name="robots" content="[^"]*noindex/.test(html)) continue;
  const url = html.match(/rel="canonical" href="(.*?)"/)?.[1];
  assert(url && !found.has(url), `${file} needs its own canonical link`);
  // On list pages, dates inside list entries belong to other pages.
  const own = [...html.matchAll(/"dateModified":\s*"(\d{4}-\d\d-\d\d)/g)].map((m) => m[1]);
  const date = own.sort().at(-1) ?? old.get(url);
  assert(date, `${file} needs a dateModified or an existing lastmod`);
  found.set(url, date);
}
const urls = [...[...old.keys()].filter((u) => found.has(u)), ...[...found.keys()].filter((u) => !old.has(u))];
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${found.get(u)}</lastmod>\n  </url>`).join("\n")}\n</urlset>\n`);
console.log(`Sitemap: ${urls.length} pages`);
