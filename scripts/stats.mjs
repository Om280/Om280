// Renders assets/generated/activity.svg: an animated contribution graph plus headline stats and
// a language bar, all from public GitHub data. No dependencies.
// Run: node scripts/stats.mjs            (GITHUB_TOKEN optional, raises the REST rate limit)
//      node scripts/stats.mjs --data f   (render from a saved data.json instead of fetching)
import { DEFS, frame } from './frame.mjs';
import { SWORD, SWORD_DEFS } from './sword.mjs';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const USER = process.env.GH_USER || process.env.GITHUB_REPOSITORY_OWNER || 'Om280';
const OUT = new URL('../assets/generated/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const headers = { 'User-Agent': 'profile-stats', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };

async function get(url, json = true) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return json ? r.json() : r.text();
}

async function fetchData() {
  const user = await get(`https://api.github.com/users/${USER}`);
  const repos = (await get(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`)).filter(r => !r.fork);
  const bytes = {};
  for (const r of repos) for (const [lang, b] of Object.entries(await get(r.languages_url))) bytes[lang] = (bytes[lang] || 0) + b;
  // Public contribution calendar: the same data as the profile page.
  const html = await get(`https://github.com/users/${USER}/contributions`, false);
  const counts = Object.fromEntries([...html.matchAll(/for="(contribution-day-component-\d+-\d+)"[^>]*>(No|\d+) contributions?/g)]
    .map(([, id, n]) => [id, n === 'No' ? 0 : +n]));
  const days = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})" id="(contribution-day-component-\d+-\d+)" data-level="(\d)"/g)]
    .map(([, date, id, level]) => ({ date, level: +level, count: counts[id] ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { repos: user.public_repos, stars: repos.reduce((n, r) => n + r.stargazers_count, 0), bytes, days };
}

const i = process.argv.indexOf('--data');
const data = i > 0 ? JSON.parse(readFileSync(process.argv[i + 1], 'utf8')) : await fetchData();
const { days, bytes } = data;
assert.ok(days.length >= 350 && days.length <= 371, `calendar parse: ${days.length} days`);
assert.ok(days.every(d => d.level >= 0 && d.level <= 4));

const total = days.reduce((n, d) => n + d.count, 0);
let longest = 0, run = 0;
for (const d of days) { run = d.count ? run + 1 : 0; longest = Math.max(longest, run); }

// ---------- layout ----------
const W = 900, H = 416, PADX = 52;
const C = { bg: '#0A0D18', line: '#232842', si: '#C5CDDF', ev: '#7772D9', az: '#759DDC' };
const SERIF = `font-family="Georgia,'Times New Roman',Times,serif"`;
const SANS = `font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"`;
const fmt = n => n.toLocaleString('en-US');
const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
const cols = Math.ceil((days.length + first) / 7);
const P = (W - 2 * PADX) / cols, S = +(P - 3).toFixed(2), GY = 176;
const cell = (col, row) => [PADX + col * P, GY + row * P];

// ---------- animation: one loop is T seconds ----------
// 1. the sword flies across and lights each week as its tip passes  2. a cut splits the graph, which snaps back
// 3. lightning strikes the busiest days  4. the lit graph holds, crackling, then powers down
const T = 11, FLY = 0.4, PASS = 1.25, CUT = 2.15, SNAP = 2.75, STRIKE = 3.15, GAP = 0.2, OFF = 9.4;
const n1 = n => +n.toFixed(1);
const kf = (name, stops) => `@keyframes ${name}{${stops.map(([t, body]) => `${+((t / T) * 100).toFixed(2)}%{${body}}`).join('')}}`;
const loop = (cls, name, ease = 'linear') => `.${cls}{animation:${name} ${T}s ${ease} infinite both}`;
const tipAt = x => FLY + (PASS * x) / W; // when the blade tip reaches x
let seed = total * 7919 + cols;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;

const ramp = [null, '#3B3785', '#625DC6', '#8F8AF0', '#D6D3FF'];
let css = '.b{fill:#171D38}';
for (let l = 1; l <= 4; l++) css += `.l${l}{fill:${ramp[l]}}` + loop(`l${l}`, `i${l}`) +
  kf(`i${l}`, [[0, 'fill:#1F2450'], [0.03, 'fill:#fff'], [0.16, 'fill:#fff'], [0.7, `fill:${ramp[l]}`], [OFF - 1.4, `fill:${ramp[l]}`], [OFF - 1.32, 'fill:#fff'], [OFF - 1.2, `fill:${ramp[l]}`], [OFF - 0.9, 'fill:#1F2450'], [T, 'fill:#1F2450']]);
// each week hops as the blade goes by
css += loop('w', 'hop') + kf('hop', [[0, 'transform:none'], [0.07, 'transform:translateY(-9px)'], [0.2, 'transform:translateY(4px)'], [0.32, 'transform:translateY(-1.5px)'], [0.45, 'transform:none'], [T, 'transform:none']]);

// ---------- cells, split into the halves above and below the cut ----------
const gx0 = PADX, gx1 = W - PADX, gy = GY + 3.5 * P;
const cutY = x => gy + 34 - (68 * (x - gx0)) / (gx1 - gx0); // the cut climbs from left to right
const half = [[], []];
const lit = [];
days.forEach((d, idx) => {
  const k = idx + first, col = Math.floor(k / 7), row = k % 7, [x, y] = cell(col, row), cx = x + S / 2, cy = y + S / 2;
  const side = half[cy < cutY(cx) ? 0 : 1];
  (side[col] ||= []).push(`<rect class="${d.level ? `l${d.level}` : 'b'}" x="${n1(x)}" y="${n1(y)}" width="${S}" height="${S}" rx="2.5"/>`);
  if (d.level) lit.push({ x: cx, y: cy, col, count: d.count });
});
for (let c = 0; c < cols; c++) css += `.c${c},.c${c} *{animation-delay:${tipAt(PADX + c * P).toFixed(2)}s}`;
const rects = half.map((side, i) => `<g class="h${i}">${side.map((r, c) => (r ? `<g class="w c${c}">${r.join('')}</g>` : '')).join('')}</g>`).join('\n');
[['h0', -13, -9], ['h1', 13, 9]].forEach(([c, dx, dy]) => {
  css += loop(c, c) + kf(c, [[0, 'transform:none'], [CUT + 0.06, 'transform:none;animation-timing-function:cubic-bezier(.1,.9,.2,1)'], [CUT + 0.22, `transform:translate(${dx}px,${dy}px)`], [SNAP - 0.12, `transform:translate(${dx * 1.15}px,${dy * 1.15}px);animation-timing-function:cubic-bezier(.7,0,1,.6)`], [SNAP, `transform:translate(${-dx * 0.25}px,${-dy * 0.25}px)`], [SNAP + 0.1, `transform:translate(${dx * 0.1}px,${dy * 0.1}px)`], [SNAP + 0.2, 'transform:none'], [T, 'transform:none']]);
});

// ---------- the sword and its wake ----------
const LEN = 336; // how far the sword art reaches behind its tip
css += loop('fly', 'fly') + kf('fly', [[0, 'transform:translateX(0);opacity:1'], [FLY, 'transform:translateX(0)'], [FLY + PASS * (1 + (LEN + 320) / W), `transform:translateX(${W + LEN + 320}px);opacity:1`], [FLY + PASS * (1 + (LEN + 320) / W) + 0.01, `transform:translateX(${W + LEN + 320}px);opacity:0`], [T, `transform:translateX(${W + LEN + 320}px);opacity:0`]]);
const sword = `<g class="fly fx"><path d="M-680 ${n1(gy)}L-170 ${n1(gy - 20)}L-20 ${n1(gy)}L-170 ${n1(gy + 20)}Z" fill="url(#wake)"/><path d="M-700 ${n1(gy - 17)}H-120M-560 ${n1(gy + 21)}H-150M-640 ${n1(gy + 8)}H-300" stroke="url(#wake)" stroke-width="2"/>
<g transform="translate(0 ${n1(gy)}) scale(.162) rotate(-123.8) translate(243.6 -1800.9)">${SWORD}</g><circle cy="${n1(gy)}" r="26" fill="url(#spark)"/></g>`;

// ---------- the cut ----------
const cl = Math.hypot(gx1 - gx0, 68), ca = (Math.atan2(-68, gx1 - gx0) * 180) / Math.PI;
css += `.cut{transform-origin:-500px 0}.thin{transform-origin:0 0}` + loop('cut', 'cut') + kf('cut', [[0, 'transform:scaleX(0);opacity:0'], [CUT - 0.1, 'transform:scaleX(0);opacity:1;animation-timing-function:cubic-bezier(.2,.8,.2,1)'], [CUT + 0.08, 'transform:none;opacity:1'], [CUT + 0.16, 'transform:none;opacity:1'], [CUT + 0.55, 'transform:scaleY(.05);opacity:0'], [T, 'transform:scaleY(.05);opacity:0']])
  + loop('flash', 'flash') + kf('flash', [[0, 'opacity:0'], [CUT, 'opacity:0'], [CUT + 0.05, 'opacity:.26'], [CUT + 0.3, 'opacity:0'], [SNAP - 0.02, 'opacity:0'], [SNAP + 0.02, 'opacity:.1'], [SNAP + 0.25, 'opacity:0'], [T, 'opacity:0']]);
let shards = '';
for (let i = 0; i < 26; i++) {
  const x = -cl / 2 + (cl * (i + 0.5)) / 26 + rand() * 20, up = i % 2 ? 1 : -1, r = 2.5 + (rand() + 0.5) * 4;
  shards += `<path class="shard" style="--x:${n1(60 + rand() * 60)}px;--y:${n1(up * (34 + (rand() + 0.5) * 60))}px;--r:${Math.round(rand() * 500)}deg" d="M${n1(x)} ${n1(-r)}l${n1(r * 0.7)} ${n1(r)}l${n1(-r * 0.7)} ${n1(r)}l${n1(-r * 0.7)} ${n1(-r)}z"/>`;
}
css += '.shard{transform-box:fill-box;transform-origin:center}' + loop('shard', 'shard') + kf('shard', [[0, 'transform:none;opacity:0'], [CUT + 0.02, 'transform:none;opacity:0'], [CUT + 0.05, 'transform:none;opacity:1;animation-timing-function:cubic-bezier(.1,.7,.3,1)'], [CUT + 1.1, 'transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(0);opacity:1'], [T, 'transform:translate(var(--x),var(--y)) scale(0);opacity:0']]);
const cut = `<g class="fx" transform="translate(${W / 2} ${n1(gy)}) rotate(${ca.toFixed(2)})"><path class="cut" d="M-500 0Q0 -17 500 0Q0 17 -500 0Z" fill="#fff" filter="url(#glow)"/><g fill="#D6D3FF">${shards}</g></g>`;

// ---------- lightning on the busiest days, saving the busiest for last ----------
const jag = (x0, y0, x1, y1, step, amp) => {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  let d = `M${n1(x0)} ${n1(y0)}`;
  const mid = [];
  for (let t = 1; t < n; t++) { const p = [x0 + ((x1 - x0) * t) / n + rand() * amp, y0 + ((y1 - y0) * t) / n + rand() * amp * 0.5]; mid.push(p); d += `L${n1(p[0])} ${n1(p[1])}`; }
  return [`${d}L${n1(x1)} ${n1(y1)}`, mid];
};
const hits = [...lit].sort((a, b) => b.count - a.count).slice(0, 6).reverse();
css += loop('bolt', 'bolt') + kf('bolt', [[0, 'opacity:0'], [0.01, 'opacity:1'], [0.06, 'opacity:1'], [0.09, 'opacity:.15'], [0.13, 'opacity:1'], [0.2, 'opacity:.7'], [0.42, 'opacity:0'], [T, 'opacity:0']])
  + '.boom,.pop{transform-box:fill-box;transform-origin:center}' + loop('boom', 'boom') + kf('boom', [[0, 'transform:scale(.1);opacity:0'], [0.02, 'transform:scale(.2);opacity:1;animation-timing-function:cubic-bezier(.1,.7,.3,1)'], [0.75, 'transform:scale(1);opacity:0'], [T, 'transform:scale(1);opacity:0']])
  + loop('pop', 'pop') + kf('pop', [[0, 'transform:scale(1);opacity:0'], [0.02, 'transform:scale(2.3);opacity:1;animation-timing-function:cubic-bezier(.2,.8,.2,1)'], [0.5, 'transform:scale(1.15);opacity:1'], [1.1, 'transform:scale(1);opacity:0'], [T, 'transform:scale(1);opacity:0']]);
const strikes = hits.map((h, i) => {
  const big = i === hits.length - 1, at = STRIKE + i * GAP + (big ? 0.25 : 0), top = [h.x + rand() * 130, 10];
  const [main, mid] = jag(...top, h.x, h.y, 15, 30);
  const forks = [0.35, 0.6, 0.8].slice(0, big ? 3 : 2).map((f, j) => { const p = mid[Math.floor(mid.length * f)]; return jag(...p, p[0] + (j % 2 ? -1 : 1) * (28 + (rand() + 0.5) * 30), p[1] + 26 + (rand() + 0.5) * 24, 9, 12)[0]; }).join('');
  const d = `style="animation-delay:${at.toFixed(2)}s"`, R = big ? 84 : 44;
  return `<g class="bolt" ${d} fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${main}" stroke="#8F8AF0" stroke-opacity=".45" stroke-width="${big ? 13 : 8}"/><path d="${forks}" stroke="#B9B6FF" stroke-width="1.4"/><path d="${main}" stroke="#fff" stroke-width="${big ? 4 : 2.6}"/></g>
<circle class="boom" ${d} cx="${n1(h.x)}" cy="${n1(h.y)}" r="${R}" fill="url(#spark)" fill-opacity=".8" stroke="#D6D3FF" stroke-width="2"/><rect class="pop" ${d} x="${n1(h.x - S / 2)}" y="${n1(h.y - S / 2)}" width="${S}" height="${S}" rx="2.5" fill="${big ? '#F0CF8C' : '#fff'}"/>`;
}).join('\n');

// ---------- while the graph holds, current jumps between neighbouring active days ----------
css += loop('arc', 'arc') + kf('arc', [[0, 'opacity:0'], [0.01, 'opacity:1'], [0.07, 'opacity:.2'], [0.11, 'opacity:1'], [0.4, 'opacity:0'], [T, 'opacity:0']]);
let arcs = '';
for (let i = 0; i < 16; i++) {
  const a = lit[Math.floor((rand() + 0.5) * lit.length)], near = lit.filter(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) > 24 && Math.hypot(a.x - b.x, a.y - b.y) < 110);
  if (!near.length) continue;
  const b = near[Math.floor((rand() + 0.5) * near.length)];
  arcs += `<path class="arc" style="animation-delay:${(STRIKE + 1.7 + i * 0.2).toFixed(2)}s" d="${jag(a.x, a.y, b.x, b.y, 11, 13)[0]}"/>`;
}
css += '@media (prefers-reduced-motion:reduce){*{animation:none!important}.fx{display:none}}';

// ---------- language bar ----------
const sum = Object.values(bytes).reduce((a, b) => a + b, 0);
const ranked = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
const top = ranked.slice(0, 4), rest = ranked.slice(4).reduce((n, [, b]) => n + b, 0);
if (rest) top.push(['Other', rest]);
const lc = [C.ev, C.az, C.si, '#4E4A9E', '#2E3550'];
const LY = H - 92;
let bx = PADX, bar = '', legend = '', lx = PADX;
top.forEach(([lang, b], j) => {
  const w = (b / sum) * (W - 2 * PADX);
  bar += `<rect x="${bx.toFixed(1)}" y="${LY}" width="${Math.max(w - 2, 1).toFixed(1)}" height="5" fill="${lc[j]}"/>`;
  bx += w;
  const text = `${lang} ${((b / sum) * 100).toFixed(1)}%`;
  legend += `<circle cx="${lx + 3}" cy="${LY + 24}" r="4.5" fill="${lc[j]}"/><text x="${lx + 14}" y="${LY + 29}" ${SANS} font-size="15" fill="${C.si}" fill-opacity=".7">${text}</text>`;
  lx += 12 + text.length * 8.2 + 22;
});

// ---------- month labels ----------
let months = '', lastMonth = -1, lastCol = -9;
days.forEach((d, idx) => {
  const k = idx + first, col = Math.floor(k / 7), row = k % 7, m = +d.date.slice(5, 7) - 1;
  if ((row === 0 || idx === 0) && m !== lastMonth) {
    lastMonth = m;
    if (col - lastCol >= 3) { lastCol = col; months += `<text x="${cell(col, 0)[0].toFixed(1)}" y="${GY - 10}" ${SANS} font-size="14" fill="${C.si}" fill-opacity=".7">${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m]}</text>`; }
  }
});

// ---------- headline stats ----------
const stats = [[fmt(total), 'contributions this year'], [fmt(longest), 'days, longest streak'], [fmt(data.repos), 'public repositories'], [fmt(data.stars), 'stars']];
let sx = PADX, head = '';
for (const [v, k] of stats) {
  head += `<text x="${sx}" y="90" ${SERIF} font-size="50" fill="${C.si}">${v}</text><text x="${sx}" y="118" ${SANS} font-size="16" fill="${C.si}" fill-opacity=".75">${k}</text>`;
  sx += k.length * 8 + 44;
}

const label = `${USER}: ${fmt(total)} contributions in the past year, longest streak ${longest} days, ${data.repos} public repositories, ${data.stars} stars. Languages: ${top.map(([l, b]) => `${l} ${((b / sum) * 100).toFixed(1)}%`).join(', ')}.`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}"><title>${label}</title>
<defs>${DEFS}<filter id="glow" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
${SWORD_DEFS}<linearGradient id="wake"><stop stop-color="#8F8AF0" stop-opacity="0"/><stop offset="1" stop-color="#B9B6FF" stop-opacity=".38"/></linearGradient>
<radialGradient id="spark"><stop stop-color="#fff"/><stop offset=".35" stop-color="#B9B6FF" stop-opacity=".7"/><stop offset="1" stop-color="#8F8AF0" stop-opacity="0"/></radialGradient>
<clipPath id="panel"><rect x="9" y="9" width="${W - 18}" height="${H - 18}"/></clipPath></defs>
<style>${css}</style>
${frame(W, H)}
${head}
${months}
${rects}
<g clip-path="url(#panel)">${sword}
${cut}
<g class="fx">${strikes}<g fill="none" stroke="#F1F0FF" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${arcs}</g></g>
<rect class="flash fx" width="${W}" height="${H}" fill="#D6D3FF"/></g>
${bar}
${legend}
</svg>
`;
writeFileSync(new URL('activity.svg', OUT), svg);
console.log({ USER, total, longest, repos: data.repos, stars: data.stars, langs: top.map(t => t[0]), kb: (svg.length / 1024).toFixed(1) });
