// Draws the East Bay relief map from real town coordinates and approximate terrain.
// Usage: node tools/build-map.mjs   Output: images/east-bay-map.svg, images/contours.svg
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { project, W, H } from "./map-points.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// lat, lon, height, spread north-south, spread east-west, rotation. Illustrative, not survey data.
const HILLS = [
  [37.8816, -121.9142, 1.0, .034, .042, 0], [37.862, -121.865, .5, .03, .05, .4], [37.80, -121.84, .32, .035, .05, .5],
  [37.815, -122.055, .52, .05, .022, .5], [37.75, -122.02, .36, .045, .022, .45], [37.66, -121.95, .45, .05, .018, .35],
  [37.57, -121.885, .5, .03, .035, .3], [37.515, -121.88, .72, .03, .035, .4], [37.55, -121.77, .62, .04, .06, .3],
  [37.50, -121.66, .7, .045, .07, .2], [37.60, -121.60, .5, .045, .05, .3], [37.71, -121.64, .42, .05, .03, .2],
  [37.80, -121.70, .3, .04, .045, .3], [37.86, -122.18, .4, .05, .025, .5], [37.93, -122.12, .22, .03, .04, 0],
];
const height = (lat, lon) => HILLS.reduce((sum, [a, o, h, sy, sx, r]) => {
  const x = (lon - o) * .79, y = lat - a, u = x * Math.cos(r) + y * Math.sin(r), v = -x * Math.sin(r) + y * Math.cos(r);
  return sum + h * Math.exp(-(u * u / (2 * sx * sx * .62) + v * v / (2 * sy * sy)));
}, 0) + .025 * Math.sin(lat * 190 + lon * 60) + .02 * Math.sin(lon * 230 - lat * 70);
const N = 150, M = 101, dx = W / (N - 1), dy = H / (M - 1);
const lonAt = (x) => -122.30 + (x / W) * .94, latAt = (y) => 37.95 - (y / H) * .5;
const grid = Array.from({ length: M }, (_, j) => Array.from({ length: N }, (_, i) => (i === 0 || j === 0 || i === N - 1 || j === M - 1) ? -1 : height(latAt(j * dy), lonAt(i * dx))));
// Marching squares, joined into closed rings. The border is forced low so every ring closes.
function rings(level) {
  // Points are keyed by grid edge, not by rounded position, so nearby points never collide.
  const next = new Map(), at = new Map(), pt = (i, j, k, l) => { const key = `${i},${j},${k},${l}`; if (at.has(key)) return key; const a = grid[j][i], b = grid[l][k], t = (level - a) / (b - a); at.set(key, ((i + (k - i) * t) * dx).toFixed(0) + " " + ((j + (l - j) * t) * dy).toFixed(0)); return key; };
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < N - 1; i++) {
    const c = (grid[j][i] > level) << 3 | (grid[j][i + 1] > level) << 2 | (grid[j + 1][i + 1] > level) << 1 | (grid[j + 1][i] > level);
    if (c === 0 || c === 15) continue;
    const T = () => pt(i, j, i + 1, j), R = () => pt(i + 1, j, i + 1, j + 1), B = () => pt(i, j + 1, i + 1, j + 1), L = () => pt(i, j, i, j + 1);
    const s = { 1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[T, R]], 5: [[T, L], [B, R]], 6: [[T, B]], 7: [[T, L]], 8: [[L, T]], 9: [[B, T]], 10: [[L, B], [R, T]], 11: [[R, T]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] }[c];
    for (const [a, b] of s) next.set(a(), b());
  }
  let d = "";
  while (next.size) { const start = next.keys().next().value; let p = start, n = 0, path = "M"; while (next.has(p)) { const q = next.get(p); next.delete(p); path += (n++ ? "L" : "") + at.get(p); p = q; } if (n > 9) d += path + "Z"; }
  return d;
}
const line = (pts) => pts.map(([la, lo], i) => { const [x, y] = project(la, lo); return (i ? "L" : "M") + x.toFixed(0) + " " + y.toFixed(0); }).join("");
const ROADS = {
  680: [[37.95, -122.05], [37.90, -122.06], [37.85, -122.03], [37.82, -121.995], [37.78, -121.975], [37.74, -121.945], [37.701, -121.925], [37.66, -121.905], [37.595, -121.885], [37.555, -121.92], [37.51, -121.925], [37.45, -121.90]],
  580: [[37.77, -122.21], [37.72, -122.14], [37.692, -122.08], [37.695, -122.0], [37.701, -121.925], [37.702, -121.85], [37.70, -121.77], [37.715, -121.70], [37.742, -121.61], [37.742, -121.56], [37.70, -121.49], [37.64, -121.40], [37.61, -121.36]],
  205: [[37.742, -121.56], [37.755, -121.50], [37.765, -121.43], [37.765, -121.36]],
  880: [[37.77, -122.24], [37.70, -122.17], [37.63, -122.09], [37.56, -122.02], [37.50, -121.965], [37.45, -121.92]],
};
const SHORE = [[37.95, -122.30], [37.86, -122.30], [37.80, -122.27], [37.74, -122.235], [37.68, -122.175], [37.62, -122.14], [37.56, -122.12], [37.51, -122.08], [37.475, -122.02], [37.45, -121.985]];
const water = line(SHORE) + `L0 ${H}L0 0Z`;
const roads = Object.values(ROADS).map(line).join("");
const LAND = ["#112030", "#142637", "#172C3F", "#1B3348", "#203B52"], LEVELS = [.12, .24, .38, .54, .74];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${H}" fill="#0E1A26"/>${LEVELS.map((l, i) => `<path fill="${LAND[i]}" d="${rings(l)}"/>`).join("")}<path fill="none" stroke="#9CCBDD" stroke-opacity=".42" stroke-width=".7" vector-effect="non-scaling-stroke" d="${[.12, .18, .24, .31, .38, .46, .54, .64, .74, .86].map(rings).join("")}"/><path fill="#08111A" d="${water}"/><path fill="none" vector-effect="non-scaling-stroke" stroke="#0E1A26" stroke-width="5" stroke-linejoin="round" d="${roads}"/><path fill="none" vector-effect="non-scaling-stroke" stroke="#5F8299" stroke-width="1.6" stroke-linejoin="round" d="${roads}"/></svg>`;
writeFileSync(join(ROOT, "images/east-bay-map.svg"), svg);
writeFileSync(join(ROOT, "images/contours.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice"><path fill="none" stroke="#8FB0CC" stroke-opacity=".3" stroke-width="1.2" d="${[.12, .24, .36, .48, .62, .78].map(rings).join("")}"/></svg>`);
console.log("map", (svg.length / 1024).toFixed(0) + "KB");
