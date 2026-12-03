// Grows the mycelial network the Mycelium layout's top band draws, and the
// spots on it where agents sit. Run it from the repo root:
//
//   node tools/grow-network.mjs
//
// It writes mycelium/mods/mycelium/hyphae.svg and anchors.js. The seed is
// fixed, so it grows the same network every time.

import { writeFileSync } from "node:fs";

const W = 2400, H = 240;
let seed = 1288;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const hyphae = [];
const forks = [];

function grow(x, y, angle, life, depth) {
  const pts = [[x, y]];
  for (let i = 0; i < life; i++) {
    angle += (rand() - 0.5) * 0.24;
    // Keep growing along the band rather than out of it.
    if (y < 30) angle += 0.12;
    if (y > H - 30) angle -= 0.12;
    x += Math.cos(angle) * 7;
    y += Math.sin(angle) * 7;
    if (x < -20 || x > W + 20 || y < -10 || y > H + 10) break;
    pts.push([x, y]);
    if (depth < 3 && i > 4 && forks.length < 150 && rand() < 0.03) {
      forks.push([x, y, depth]);
      grow(x, y, angle + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.6), Math.floor(life * 0.6), depth + 1);
    }
  }
  if (pts.length > 2) hyphae.push({ pts, depth });
}

// Spores along the left edge and scattered across the band, growing rightward.
for (let i = 0; i < 6; i++) grow(-10, 30 + rand() * (H - 60), (rand() - 0.5) * 0.5, 260 + rand() * 120, 0);
for (let i = 0; i < 8; i++) grow(rand() * W, 40 + rand() * (H - 80), (rand() - 0.5) * 0.6, 60 + rand() * 80, 1);

const smooth = (pts) => {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    d += ` Q${ax.toFixed(1)} ${ay.toFixed(1)} ${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(1)}`;
  }
  return d;
};

const CYAN = "#5dd4e0", VIOLET = "#b99af0";
const paths = hyphae
  .map((h, i) => {
    const color = i % 5 === 0 ? VIOLET : CYAN;
    const width = [1.6, 1.2, 0.9, 0.7, 0.6][h.depth] ?? 0.6;
    const alpha = [0.34, 0.24, 0.16, 0.12][h.depth] ?? 0.12;
    return `<path d="${smooth(h.pts)}" stroke="${color}" stroke-opacity="${alpha}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
  })
  .join("\n");
const dots = forks
  .map(([x, y, d]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${d < 2 ? 2 : 1.3}" fill="${CYAN}" fill-opacity="${d < 2 ? 0.5 : 0.3}"/>`)
  .join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1118"/><stop offset="1" stop-color="#0b0d12"/></linearGradient>
<radialGradient id="glow" cx="0.18" cy="0.2" r="0.5"><stop offset="0" stop-color="${CYAN}" stop-opacity="0.10"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
<radialGradient id="glow2" cx="0.7" cy="0.9" r="0.45"><stop offset="0" stop-color="${VIOLET}" stop-opacity="0.08"/><stop offset="1" stop-color="${VIOLET}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#night)"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<rect width="${W}" height="${H}" fill="url(#glow2)"/>
${paths}
${dots}
</svg>
`;

// Agents sit on forks of the thicker hyphae, spread out: at most one per
// 110px column, kept clear of the band's title on the left and of its edges.
const spots = [];
for (const [x, y, d] of forks.filter(([, , d]) => d <= 2).sort((a, b) => a[0] - b[0])) {
  if (x < 330 || y < 70 || y > H - 50) continue;
  if (spots.some(([sx, sy]) => Math.abs(sx - x) < 110 && Math.abs(sy - y) < 60)) continue;
  if (spots.length && x - spots[spots.length - 1][0] < 55) continue;
  spots.push([Math.round(x), Math.round(y)]);
}

writeFileSync("mycelium/mods/mycelium/hyphae.svg", svg);
writeFileSync(
  "mycelium/mods/mycelium/anchors.js",
  `// Written by tools/grow-network.mjs: where agents sit on hyphae.svg, in px, left to right.\nexport const ANCHORS = ${JSON.stringify(spots)};\n`,
);
console.log(`${hyphae.length} hyphae, ${forks.length} forks, ${spots.length} spots`);
