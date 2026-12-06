// Renders assets/generated/activity.svg: an animated contribution graph plus headline stats and
// a language bar, all from public GitHub data. No dependencies.
// Run: node scripts/stats.mjs            (GITHUB_TOKEN optional, raises the REST rate limit)
//      node scripts/stats.mjs --data f   (render from a saved data.json instead of fetching)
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
const W = 900, H = 330, PADX = 40;
const C = { bg: '#0A0D18', line: '#232842', si: '#C5CDDF', ev: '#7772D9', az: '#759DDC' };
const SERIF = `font-family="Georgia,'Times New Roman',Times,serif"`;
const SANS = `font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"`;
const fmt = n => n.toLocaleString('en-US');
const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
const cols = Math.ceil((days.length + first) / 7);
const P = (W - 2 * PADX) / cols, S = +(P - 3).toFixed(2), GY = 126;
const cell = (col, row) => [PADX + col * P, GY + row * P];

// ---------- animation timeline (one loop = T seconds) ----------
const T = 9, SWEEP = 2.2; // the bolt crosses the grid in SWEEP seconds

// Each active cell flashes white as the bolt passes its column, settles to its level colour,
// then dims near the end of the loop so the next pass reads clearly.
const ramp = [null, '#2E2A5C', '#4E4A9E', '#7772D9', '#A9B8EC'];
let css = `.b{fill:#141A2E}`;
// Lit from 0% (bolt arrives) to 62%, dim from 70% until the next pass. The dim window is longer than SWEEP,
// so with a negative delay every cell is already dim when the image loads and waits for the bolt.
const charge = l => l < 3 ? '' : `30%{fill:${ramp[l]}}31%{fill:#E4E2FF}32.5%{fill:${ramp[l]}}36%{fill:${ramp[l]}}37%{fill:#C9C6FF}38.5%{fill:${ramp[l]}}`;
for (let l = 1; l <= 4; l++) css += `.l${l}{fill:${ramp[l]};animation:i${l} ${T}s linear infinite}@keyframes i${l}{0%{fill:#EEF0FF;opacity:1}5%{fill:${ramp[l]};opacity:1}${charge(l)}62%{opacity:1}70%{opacity:.16}100%{opacity:.16}}`;

// ---------- cells ----------
let rects = '';
const peak = []; // busiest cell per week, for the bolt
const lit = [];
days.forEach((d, idx) => {
  const k = idx + first, col = Math.floor(k / 7), row = k % 7, [x, y] = cell(col, row);
  rects += `<rect class="${d.level ? `l${d.level} k${col}` : 'b'}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${S}" height="${S}" rx="2"/>`;
  if (d.level) lit.push({ x: x + S / 2, y: y + S / 2, col });
  if (d.count && (!peak[col] || d.count > peak[col].count)) peak[col] = { count: d.count, x: x + S / 2, y: y + S / 2 };
});

// ---------- Electro chain through each active week's busiest day ----------
const active = peak.map((p, col) => p && { ...p, col }).filter(Boolean);
const pts = active.map(p => [p.x, p.y]);
let seed = total * 7919 + cols;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
let path = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`, len = 0;
for (let j = 1; j < pts.length; j++) {
  const [x0, y0] = pts[j - 1], [x1, y1] = pts[j];
  const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
  let px = x0, py = y0;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps, jit = s === steps ? 0 : 9;
    const nx = x0 + (x1 - x0) * t + rand() * jit * 0.4, ny = y0 + (y1 - y0) * t + rand() * jit;
    len += Math.hypot(nx - px, ny - py); px = nx; py = ny;
    path += `L${nx.toFixed(1)} ${ny.toFixed(1)}`;
  }
  active[j].at = len;
}
active[0].at = 0;
len = Math.ceil(len);
const boltEnd = +((SWEEP / T) * 100).toFixed(1), HEAD = 90;
for (const a of active) css += `.k${a.col}{animation-delay:${((SWEEP * a.at) / len - T).toFixed(3)}s}`;
// a bright spark head travels the chain; a faint trail is left behind it and fades out
css += `.head{stroke-dasharray:${HEAD} ${len + HEAD};stroke-dashoffset:${HEAD};animation:run ${T}s linear infinite}
@keyframes run{0%{stroke-dashoffset:${HEAD};opacity:1}${boltEnd}%{stroke-dashoffset:${-len};opacity:1}${(boltEnd + 0.1).toFixed(1)}%,100%{opacity:0}}
.trail{stroke-dasharray:${len};stroke-dashoffset:${len};animation:trail ${T}s linear infinite}
@keyframes trail{0%{stroke-dashoffset:${len};opacity:.35}${boltEnd}%{stroke-dashoffset:0;opacity:.35}${(boltEnd + 8).toFixed(1)}%,100%{stroke-dashoffset:0;opacity:0}}`;

// ---------- the finishing strike: two tapered crescent cuts crossing over the most active stretch ----------
const last = active.slice(-Math.ceil(active.length / 2));
const cx = last.reduce((n, p) => n + p.x, 0) / last.length, cy = GY + 3.5 * P;
const crescent = `M-170 0Q0 -46 170 0Q0 -18 -170 0Z`;
const s0 = boltEnd + 1, s1 = s0 + 2, s2 = s0 + 9;
css += `.cut{opacity:0;transform-box:fill-box;transform-origin:center;animation:cut ${T}s cubic-bezier(.2,.8,.2,1) infinite}
.cut2{animation-delay:.1s}
@keyframes cut{0%,${s0}%{opacity:0;transform:scaleX(.15)}${s1}%{opacity:1;transform:scaleX(1)}${s2}%,100%{opacity:0;transform:scaleX(1.06)}}
`;

// ---------- Electro finale: a shockwave from the strike, scattering sparks, then arcs crackling between lit cells ----------
const f0 = s0 + 1;
css += `.ring{opacity:0;transform-box:fill-box;transform-origin:center;animation:ring ${T}s ease-out infinite}
@keyframes ring{0%,${f0}%{opacity:0;transform:scale(.2)}${(f0 + 0.3).toFixed(1)}%{opacity:.9}${(f0 + 9).toFixed(1)}%,100%{opacity:0;transform:scale(9)}}
.arc{opacity:0;animation:arc ${T}s linear infinite}
@keyframes arc{0%,${f0 + 3}%{opacity:0}${(f0 + 3.3).toFixed(1)}%{opacity:1}${(f0 + 4.3).toFixed(1)}%{opacity:.1}${(f0 + 5).toFixed(1)}%{opacity:1}${(f0 + 6).toFixed(1)}%{opacity:.3}${(f0 + 6.6).toFixed(1)}%{opacity:.9}${(f0 + 8).toFixed(1)}%,100%{opacity:0}}
.ring2{animation-delay:.25s}`;
const recent = lit.filter(c => c.col >= cols - Math.max(12, Math.ceil(active.length * 0.8)));
const jag = (a, b) => {
  let d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}`;
  for (let t = 1; t < 4; t++) d += `L${(a.x + (b.x - a.x) * t / 4 + rand() * 8).toFixed(1)} ${(a.y + (b.y - a.y) * t / 4 + rand() * 8).toFixed(1)}`;
  return d + `L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};
let arcs = '';
for (let k = 0, tries = 0; k < 20 && tries < 600; tries++) {
  const a = recent[Math.floor((rand() + 0.5) * recent.length)], b = recent[Math.floor((rand() + 0.5) * recent.length)];
  const dist = a && b && Math.hypot(a.x - b.x, a.y - b.y);
  if (!dist || dist < P * 1.5 || dist > P * 6) continue;
  arcs += `<path class="arc" style="animation-delay:${(k * 0.12).toFixed(2)}s" d="${jag(a, b)}"/>`;
  k++;
}
let sparks = '';
for (let k = 0; k < 10; k++) {
  const ang = (k / 10) * Math.PI * 2 + rand(), r = 70 + rand() * 60;
  css += `.p${k}{animation:p${k} ${T}s cubic-bezier(.1,.7,.3,1) infinite}@keyframes p${k}{0%,${f0}%{opacity:0;transform:translate(0,0)}${(f0 + 0.3).toFixed(1)}%{opacity:1}${(f0 + 8).toFixed(1)}%,100%{opacity:0;transform:translate(${(Math.cos(ang) * r).toFixed(1)}px,${(Math.sin(ang) * r * 0.55).toFixed(1)}px)}}`;
  sparks += `<circle class="p${k}" r="1.9" fill="${k % 2 ? '#DCDAFF' : C.az}" opacity="0"/>`;
}
css += `@media (prefers-reduced-motion:reduce){.l1,.l2,.l3,.l4,.head,.trail,.cut,.ring,.arc,[class^=p]{animation:none}.head,.trail,.cut,.ring,.arc{opacity:0}}`;

// ---------- language bar ----------
const sum = Object.values(bytes).reduce((a, b) => a + b, 0);
const ranked = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
const top = ranked.slice(0, 4), rest = ranked.slice(4).reduce((n, [, b]) => n + b, 0);
if (rest) top.push(['Other', rest]);
const lc = [C.ev, C.az, C.si, '#4E4A9E', '#2E3550'];
const LY = H - 46;
let bx = PADX, bar = '', legend = '', lx = PADX;
top.forEach(([lang, b], j) => {
  const w = (b / sum) * (W - 2 * PADX);
  bar += `<rect x="${bx.toFixed(1)}" y="${LY}" width="${Math.max(w - 2, 1).toFixed(1)}" height="3" fill="${lc[j]}"/>`;
  bx += w;
  const text = `${lang} ${((b / sum) * 100).toFixed(1)}%`;
  legend += `<circle cx="${lx + 3}" cy="${LY + 21}" r="3" fill="${lc[j]}"/><text x="${lx + 12}" y="${LY + 25}" ${SANS} font-size="11.5" fill="${C.si}" fill-opacity=".7">${text}</text>`;
  lx += 12 + text.length * 6.6 + 22;
});

// ---------- month labels ----------
let months = '', lastMonth = -1, lastCol = -9;
days.forEach((d, idx) => {
  const k = idx + first, col = Math.floor(k / 7), row = k % 7, m = +d.date.slice(5, 7) - 1;
  if ((row === 0 || idx === 0) && m !== lastMonth) {
    lastMonth = m;
    if (col - lastCol >= 3) { lastCol = col; months += `<text x="${cell(col, 0)[0].toFixed(1)}" y="${GY - 10}" ${SANS} font-size="10.5" fill="${C.si}" fill-opacity=".45">${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m]}</text>`; }
  }
});

// ---------- headline stats ----------
const stats = [[fmt(total), 'contributions this year'], [fmt(longest), 'day longest streak'], [fmt(data.repos), 'public repositories'], [fmt(data.stars), 'stars']];
let sx = PADX, head = '';
for (const [v, k] of stats) {
  head += `<text x="${sx}" y="72" ${SERIF} font-size="30" fill="${C.si}">${v}</text><text x="${sx}" y="92" ${SANS} font-size="11.5" fill="${C.si}" fill-opacity=".5">${k}</text>`;
  sx += Math.max(v.length * 17 + 24, k.length * 6.4 + 34);
}

const label = `${USER}: ${fmt(total)} contributions in the past year, longest streak ${longest} days, ${data.repos} public repositories, ${data.stars} stars. Languages: ${top.map(([l, b]) => `${l} ${((b / sum) * 100).toFixed(1)}%`).join(', ')}.`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}"><title>${label}</title>
<defs><filter id="glow" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="cutA" x1="0" x2="1"><stop offset="0" stop-color="${C.ev}" stop-opacity="0"/><stop offset=".55" stop-color="#F2F1FF"/><stop offset="1" stop-color="${C.ev}" stop-opacity="0"/></linearGradient>
<linearGradient id="cutB" x1="1" x2="0"><stop offset="0" stop-color="${C.az}" stop-opacity="0"/><stop offset=".55" stop-color="#E6EEFF"/><stop offset="1" stop-color="${C.az}" stop-opacity="0"/></linearGradient></defs>
<style>${css}</style>
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="${C.line}"/>
${head}
${months}
${rects}
<path class="trail" d="${path}" fill="none" stroke="${C.ev}" stroke-width="1" stroke-linejoin="round"/>
<path class="head" d="${path}" fill="none" stroke="#DCDAFF" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)"/>
<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><g transform="rotate(-16)"><path class="cut" d="${crescent}" fill="url(#cutA)" filter="url(#glow)"/></g><g transform="rotate(14)"><path class="cut cut2" d="${crescent}" fill="url(#cutB)" filter="url(#glow)"/></g>
<circle class="ring" r="12" fill="none" stroke="${C.ev}" stroke-width="1.6" vector-effect="non-scaling-stroke"/><circle class="ring ring2" r="12" fill="none" stroke="${C.az}" stroke-width="1" vector-effect="non-scaling-stroke"/>
<g>${sparks}</g></g>
<g fill="none" stroke="#E2E0FF" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)">${arcs}</g>
${bar}
${legend}
</svg>
`;
writeFileSync(new URL('activity.svg', OUT), svg);
console.log({ USER, total, longest, repos: data.repos, stars: data.stars, langs: top.map(t => t[0]), kb: (svg.length / 1024).toFixed(1) });
