// Renders the exhibit cards and the stack box into assets/cards/. Run: node scripts/cards.mjs
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const C = { bg: '#0A0D18', line: '#232842', si: '#C5CDDF', ev: '#7772D9', az: '#759DDC', au: '#B99B6A' };
const SERIF = `font-family="Georgia,'Times New Roman',Times,serif"`;
const SANS = `font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"`;

// Art Nouveau (Guimard-style) whiplash tendril for each corner
const tendril = `<g id="nv" fill="none" stroke="${C.au}" stroke-width="1.1" stroke-linecap="round">
<path d="M0 46C0 20 20 0 46 0" stroke-opacity=".55"/>
<path d="M10 34C12 18 22 10 36 9C26 14 22 22 24 30C26 36 33 35 33 29C33 25 29 24 27 26" stroke-opacity=".9"/>
<circle cx="8" cy="8" r="1.8" fill="${C.au}" stroke="none"/></g>`;
const frame = (W, H) => `<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="${C.line}"/>
<rect x="8.5" y="8.5" width="${W - 17}" height="${H - 17}" fill="none" stroke="${C.au}" stroke-opacity=".22"/>
<use href="#nv" transform="translate(14 14)"/><use href="#nv" transform="translate(${W - 14} 14) scale(-1 1)"/>
<use href="#nv" transform="translate(14 ${H - 14}) scale(1 -1)"/><use href="#nv" transform="translate(${W - 14} ${H - 14}) scale(-1 -1)"/>`;
const fleur = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">
<path d="M0 -22C-6 -14 -7 -6 -3 2H3C7 -6 6 -14 0 -22Z"/>
<path d="M-3 2C-8 -6 -16 -8 -20 -2C-22 3 -18 8 -13 6C-16 2 -13 -1 -9 1C-7 2 -5 4 -4 6Z"/>
<path d="M3 2C8 -6 16 -8 20 -2C22 3 18 8 13 6C16 2 13 -1 9 1C7 2 5 4 4 6Z"/>
<rect x="-9" y="6" width="18" height="3.2" rx="1"/>
<path d="M-3 9.2H3L4 18C2 15 -2 15 -4 18Z"/></g>`;

// ---------- exhibit cards ----------
// To add a project: add a line here, run the script, then add the card to README.md.
// [letter, name (file is assets/cards/<name lowercased>.svg), short English description for screen readers]
const cards = [
  ['A', 'DeadDrop', 'Local file search · Windows'],
  ['B', 'PixelLift', 'In-browser image studio'],
  ['C', 'PromptHub', 'Prompt builder'],
];
mkdirSync(`${ROOT}/assets/cards`, { recursive: true });
for (const [L, name, en] of cards) {
  const W = 900, H = 160;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Exhibit ${L}: ${name}. ${en}.">
<title>Exhibit ${L} — ${name}</title>
<defs>${tendril}<radialGradient id="h" cx="760" cy="80" r="260" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#292548" stop-opacity=".75"/><stop offset="1" stop-color="#292548" stop-opacity="0"/></radialGradient></defs>
${frame(W, H)}
<rect width="${W}" height="${H}" fill="url(#h)"/>
<!-- medallion -->
<circle cx="96" cy="80" r="40" fill="none" stroke="${C.au}" stroke-opacity=".75"/>
<circle cx="96" cy="80" r="34" fill="#11152A" stroke="${C.au}" stroke-opacity=".3"/>
<text x="96" y="94" text-anchor="middle" ${SERIF} font-size="40" fill="${C.si}">${L}</text>
${fleur(96, 31, .42, C.au)}
<!-- text -->
<text x="162" y="93" ${SERIF} font-size="38" fill="${C.si}">${name}</text>
</svg>
`;
  writeFileSync(`${ROOT}/assets/cards/${name.toLowerCase()}.svg`, svg);
}

// ---------- L'Arsenal ----------
const tools = [['python', 'Python'], ['openjdk', 'Java'], ['c', 'C'], ['typescript', 'TypeScript'], ['javascript', 'JavaScript'], ['react', 'React'], ['nextdotjs', 'Next.js'],
  ['tailwindcss', 'Tailwind'], ['nodedotjs', 'Node.js'], ['tauri', 'Tauri'], ['supabase', 'Supabase'], ['sqlite', 'SQLite'], ['ffmpeg', 'FFmpeg'], ['git', 'Git']];
const groups = [['LANGUAGES', 0, 5], ['INTERFACES', 5, 8], ['BACKEND &amp; DATA', 8, 12], ['TOOLS', 12, 14]];
const W = 900, H = 250;
let body = '', x = 0;
const colW = (W - 120) / tools.length * 1; // even spacing across the box
groups.forEach(([label, a, b], gi) => {
  const gx = 60 + a * colW, gw = (b - a) * colW;
  body += `<text x="${gx + 8}" y="72" ${SANS} font-size="10.5" letter-spacing="3" fill="${C.au}">${label}</text><path d="M${gx + 8} 82.5H${gx + gw - 10}" stroke="${C.au}" stroke-opacity=".35"/>`;
  for (let i = a; i < b; i++) {
    const [slug, name] = tools[i];
    const d = [...readFileSync(`${ROOT}/assets/icons/${slug}.svg`, 'utf8').matchAll(/<path d="([^"]+)"/g)].map(m => m[1]).join(' ');
    const cx = 60 + i * colW + colW / 2;
    body += `<g transform="translate(${(cx - 15).toFixed(1)} 108) scale(1.25)"><path d="${d}" fill="${C.ev}"/></g>
<text x="${cx.toFixed(1)}" y="166" text-anchor="middle" ${SANS} font-size="11" fill="${C.si}" fill-opacity=".75">${name}</text>`;
  }
});
writeFileSync(`${ROOT}/assets/cards/arsenal.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Stack: ${tools.map(t => t[1]).join(', ')}">
<title>Stack — ${tools.map(t => t[1]).join(', ')}</title>
<defs>${tendril}</defs>
${frame(W, H)}
${fleur(450, 206, .5, C.au)}
<path d="M300 205.5H420M480 205.5H600" stroke="${C.au}" stroke-opacity=".35"/>
${body}
</svg>
`);
console.log('ok');
