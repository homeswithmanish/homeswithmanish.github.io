// Puts the shared header and footer on every page. Usage: node tools/apply-shell.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { applyShell } from "./site-shell.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let changed = 0;
for (const f of readdirSync(ROOT, { recursive: true })) {
  const rel = f.split(sep).join("/");
  if (!rel.endsWith(".html") || rel === "404.html" || /(^|\/)(node_modules|docs|tests|tools)\//.test(rel)) continue;
  const before = readFileSync(join(ROOT, f), "utf8");
  const after = applyShell(before, "/" + rel.replace(/index\.html$/, ""));
  if (after !== before) { writeFileSync(join(ROOT, f), after); changed++; }
}
console.log(`Shell applied: ${changed} pages changed.`);
