// Renders the project cards and the stack box into assets/cards/. Run: node scripts/cards.mjs
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFS, frame } from './frame.mjs';
const ROOT = fileURLToPath(new URL('..', import.meta.url));

// To add a project: add a line here, run the script, then add the card to README.md.
// [letter, name (file is assets/cards/<name lowercased>.svg), description for screen readers, scene from SCENES below]
const cards = [
  ['A', 'Solvane', '100-floor portfolio', 'castle'],
  ['B', 'Chroia', 'Colour studio', 'palette'],
  ['C', 'DeadDrop', 'Local file search', 'search'],
];
// Stack box, in order. The first `MAIN` entries are drawn brighter.
const MAIN = 3;
const tools = [['python', 'Python'], ['openjdk', 'Java'], ['c', 'C'], ['typescript', 'TypeScript'], ['javascript', 'JavaScript'], ['react', 'React'], ['nextdotjs', 'Next.js'],
  ['tailwindcss', 'Tailwind'], ['nodedotjs', 'Node.js'], ['tauri', 'Tauri'], ['supabase', 'Supabase'], ['sqlite', 'SQLite'], ['ffmpeg', 'FFmpeg'], ['git', 'Git']];

const C = { si: '#E3E7F4', ev: '#8F8AF0', az: '#759DDC', au: '#B99B6A' };
const SERIF = `font-family="Georgia,'Times New Roman',Times,serif"`;
const SANS = `font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"`;
const f = n => +n.toFixed(1);

const fleur = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${C.au}"><path d="M0 -22C-6 -14 -7 -6 -3 2H3C7 -6 6 -14 0 -22Z"/>
<path d="M-3 2C-8 -6 -16 -8 -20 -2C-22 3 -18 8 -13 6C-16 2 -13 -1 -9 1C-7 2 -5 4 -4 6Z"/><path d="M3 2C8 -6 16 -8 20 -2C22 3 18 8 13 6C16 2 13 -1 9 1C7 2 5 4 4 6Z"/>
<rect x="-9" y="6" width="18" height="3.2" rx="1"/><path d="M-3 9.2H3L4 18C2 15 -2 15 -4 18Z"/></g>`;

// Each scene is drawn in a 340x140 area and returns [css, svg]. Without animation it must show its finished state.
const SCENES = {
  // a beam sweeps a wall of documents and the matching one lights up
  search() {
    let sheets = '';
    for (let i = 0; i < 14; i++) {
      const x = (i % 7) * 48 + 4, y = i < 7 ? 2 : 74;
      if (i === 10) continue;
      const lines = [0, 1, 2, 3, 4].map(k => `M${x + 7} ${y + 14 + k * 9}h${[24, 18, 24, 21, 12][(k + i) % 5]}`).join('');
      sheets += `<rect x="${x}" y="${y}" width="38" height="62" rx="2" fill="#1B2148" stroke="#4A5299"/><path d="${lines}" stroke="#5D67B4" stroke-width="2.5"/>`;
    }
    return [`.beam{animation:beam 5s cubic-bezier(.6,0,.3,1) infinite}@keyframes beam{0%{transform:translateX(-200px);opacity:0}6%{opacity:1}42%{transform:translateX(0);opacity:1}88%{transform:translateX(0);opacity:1}100%{transform:translateX(0);opacity:0}}
.hit{transform-box:fill-box;transform-origin:center;animation:hit 5s cubic-bezier(.2,.8,.2,1) infinite}@keyframes hit{0%,38%{transform:translateY(12px) scale(.76);opacity:.35}48%,90%{transform:none;opacity:1}100%{transform:translateY(12px) scale(.76);opacity:.35}}`,
    `${sheets}<g class="hit"><rect x="142" y="50" width="54" height="86" rx="3" fill="#EEF0FB" stroke="#B9B6FF" stroke-width="2"/><path d="M151 66h34M151 78h26M151 108h34M151 120h20" stroke="#8A92BD" stroke-width="3"/><rect x="149" y="87" width="40" height="12" rx="2" fill="#F0CF8C"/><path d="M152 93h32" stroke="#5B4320" stroke-width="3"/></g>
<g class="beam"><circle cx="190" cy="92" r="33" fill="#B9B6FF" fill-opacity=".14" stroke="#E9E6FF" stroke-width="4"/><path d="M214 116l20 20" stroke="${C.au}" stroke-width="8" stroke-linecap="round"/></g>`];
  },
  // a tiered castle against the moon; its windows light from the ground floor up
  castle() {
    const tiers = [[62, 116, 24], [50, 92, 24], [39, 70, 22], [29, 49, 21], [20, 30, 19], [12, 14, 16]]; // [half width, y, height]
    const spire = (x, y, w, h) => `M${x - w} ${y}L${x} ${y - h}L${x + w} ${y}Z`;
    let stone = '', lit = '';
    tiers.forEach(([w, y, h], i) => {
      stone += `<path d="M${165 - w} ${y}h${2 * w}l-3 ${h}h-${2 * w - 6}z" fill="url(#st)"/><path d="M${165 - w - 3} ${y}h${2 * w + 6}" stroke="#59639F" stroke-width="2.5"/>`;
      if (i < 5) stone += `<path d="${spire(165 - w + 3, y, 5, 25 - i * 2)}${spire(165 + w - 3, y, 5, 25 - i * 2)}" fill="#20264F"/>`;
      let d = '';
      for (let x = 165 - w + 9; x <= 165 + w - 9; x += 11) d += `M${f(x - 1.6)} ${y + h - 6}v-6q1.6 -4 3.2 0v6z`;
      lit += `<path class="win" style="animation-delay:${f(i * .32)}s" d="${d}" fill="#FFC978"/>`;
    });
    return [`.win{animation:win 8s ease-out infinite}@keyframes win{0%,8%{opacity:.08}13%,88%{opacity:1}100%{opacity:.08}}.cl{animation:cl 16s ease-in-out infinite alternate}.c2{animation-direction:alternate-reverse}@keyframes cl{from{transform:translateX(-14px)}to{transform:translateX(14px)}}`,
    `<defs><linearGradient id="st" x1="0" x2="1"><stop stop-color="#1A1F45"/><stop offset=".55" stop-color="#39417E"/><stop offset="1" stop-color="#161A3A"/></linearGradient><radialGradient id="mn" cx=".6" cy=".4"><stop stop-color="#F6F4FF"/><stop offset=".7" stop-color="#C5C3E6"/><stop offset="1" stop-color="#8E8CC8"/></radialGradient><clipPath id="sc"><rect x="-60" y="-21" width="440" height="182"/></clipPath></defs>
<g clip-path="url(#sc)"><circle cx="138" cy="66" r="82" fill="#8F8AF0" fill-opacity=".18"/><circle cx="138" cy="66" r="74" fill="url(#mn)"/><g fill="#8F8DBE" fill-opacity=".4"><circle cx="96" cy="44" r="10"/><circle cx="112" cy="84" r="6"/><circle cx="88" cy="76" r="4"/><circle cx="124" cy="22" r="7"/><circle cx="196" cy="52" r="5"/></g>
<path d="${spire(165, 14, 13, 30)}" fill="#20264F"/><g fill="#20264F"><path d="${spire(88, 92, 4, 26)}M84 92h8l-4 30z${spire(243, 98, 4, 26)}M239 98h8l-4 30z${spire(262, 104, 3, 18)}M259 104h6l-3 22z"/></g>${stone}${lit}
<g class="cl" fill="#5C5AA0" fill-opacity=".85"><ellipse cx="78" cy="146" rx="70" ry="13"/><ellipse cx="238" cy="147" rx="72" ry="14"/></g><g class="cl c2" fill="#A3A0DC" fill-opacity=".8"><ellipse cx="62" cy="153" rx="56" ry="9"/><ellipse cx="162" cy="153" rx="76" ry="10"/><ellipse cx="258" cy="154" rx="52" ry="8"/></g></g>`];
  },
  // a picture gives up its colours, which settle into a five-stripe palette
  palette() {
    const cols = [['#5F86B8', 30, 26], ['#CDBFA0', 96, 34], ['#6FA08F', 38, 74], ['#D6A13F', 112, 110], ['#7F8238', 28, 118]]; // [colour, x, y it is picked from]
    const pick = cols.map(([c, x, y], i) => `<rect class="chip" style="--x:${x - 192 - i * 30}px;--y:${y - 70}px;animation-delay:${f(i * .16)}s" x="${184 + i * 30}" y="62" width="16" height="16" fill="${c}"/>`).join('');
    const bars = cols.map(([c], i) => `<rect class="bar" style="animation-delay:${f(i * .16)}s" x="${178 + i * 30}" y="0" width="30.4" height="140" fill="${c}"/>`).join('');
    return [`.chip{animation:chip 6s cubic-bezier(.5,0,.2,1) infinite}@keyframes chip{0%,6%{transform:translate(var(--x),var(--y)) scale(0);opacity:1}12%{transform:translate(var(--x),var(--y)) scale(1)}34%,100%{transform:none}}.chip{transform-box:fill-box;transform-origin:center}
.bar{transform-box:fill-box;transform-origin:center;animation:bar 6s cubic-bezier(.2,.8,.2,1) infinite}@keyframes bar{0%,32%{transform:scaleY(0)}46%,90%{transform:none}100%{transform:scaleY(0)}}`,
    `<defs><clipPath id="pic"><rect width="150" height="140" rx="3"/></clipPath></defs>
<g clip-path="url(#pic)"><rect width="150" height="140" fill="#5F86B8"/><path d="M-10 18C20 4 40 30 74 16S130 6 160 20" fill="none" stroke="#86A6CC" stroke-width="7"/><path d="M58 40C66 22 86 20 96 28C110 18 128 28 126 42Z" fill="#CDBFA0"/><path d="M0 80C22 54 44 60 66 74C90 52 124 54 150 72V100H0Z" fill="#6FA08F"/><path d="M0 92C40 82 100 86 150 90V140H0Z" fill="#D6A13F"/><path d="M8 140L22 98M40 140L48 96M76 140L78 94M112 140L106 96M144 140L132 98" stroke="#B9822E" stroke-width="3"/><path d="M0 104C16 96 34 100 44 114C52 124 50 134 48 140H0Z" fill="#7F8238"/><path d="M34 98C26 78 34 56 40 38C46 58 52 78 44 100Z" fill="#3F5A3C"/></g>
<rect width="150" height="140" rx="3" fill="none" stroke="#AEB6E0"/>${pick}${bars}<rect x="178" width="150.4" height="140" fill="none" stroke="#AEB6E0" stroke-opacity=".6"/>`];
  },
};

mkdirSync(`${ROOT}/assets/cards`, { recursive: true });
for (const [L, name, desc, scene] of cards) {
  const [css, art] = SCENES[scene]();
  writeFileSync(`${ROOT}/assets/cards/${name.toLowerCase()}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 200" width="900" height="200" role="img" aria-label="${name}: ${desc}">
<title>${name}: ${desc}</title><defs>${DEFS}</defs><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${frame(900, 200)}
<circle cx="104" cy="104" r="44" fill="none" stroke="${C.au}"/><circle cx="104" cy="104" r="37" fill="#171D3C" stroke="${C.au}" stroke-opacity=".4"/>
<text x="104" y="119" text-anchor="middle" ${SERIF} font-size="44" fill="${C.si}">${L}</text>${fleur(104, 49, .48)}
<text x="176" y="120" ${SERIF} font-size="54" letter-spacing="-.5" fill="${C.si}">${name}</text>
<g transform="translate(500 30)">${art}</g></svg>
`);
}

const cols = 7, H = 280;
const body = tools.map(([slug, name], i) => {
  const d = [...readFileSync(`${ROOT}/assets/icons/${slug}.svg`, 'utf8').matchAll(/<path d="([^"]+)"/g)].map(m => m[1]).join(' ');
  const cx = 60 + (i % cols + .5) * (780 / cols), y = i < cols ? 48 : 158;
  return `<path transform="translate(${f(cx - 21)} ${y}) scale(1.75)" d="${d}" fill="${i < MAIN ? '#F0D9A8' : C.ev}"/><text x="${f(cx)}" y="${y + 68}" text-anchor="middle" ${SANS} font-size="17" fill="#C5CDDF">${name}</text>`;
}).join('\n');
const names = tools.map(t => t[1]).join(', ');
writeFileSync(`${ROOT}/assets/cards/arsenal.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${H}" width="900" height="${H}" role="img" aria-label="Stack: ${names}">
<title>Stack: ${names}</title><defs>${DEFS}</defs>
${frame(900, H)}
${body}
</svg>
`);
console.log('ok');
