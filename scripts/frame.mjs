// Shared gold corner frame, used by cards.mjs and stats.mjs
export const DEFS = `<g id="nv" fill="none" stroke="#B99B6A" stroke-width="1.2" stroke-linecap="round">
<path d="M0 46C0 20 20 0 46 0" stroke-opacity=".6"/><path d="M10 34C12 18 22 10 36 9C26 14 22 22 24 30C26 36 33 35 33 29C33 25 29 24 27 26"/>
<circle cx="8" cy="8" r="1.8" fill="#B99B6A" stroke="none"/></g>
<radialGradient id="h" cx="680" cy="100" r="330" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3A3678" stop-opacity=".8"/><stop offset="1" stop-color="#3A3678" stop-opacity="0"/></radialGradient>`;
export const frame = (W, H) => `<rect width="${W}" height="${H}" fill="#0A0D18"/><rect width="${W}" height="${H}" fill="url(#h)"/>
<rect x="8.5" y="8.5" width="${W - 17}" height="${H - 17}" fill="none" stroke="#B99B6A" stroke-opacity=".3"/>
<use href="#nv" transform="translate(14 14)"/><use href="#nv" transform="translate(${W - 14} 14) scale(-1 1)"/>
<use href="#nv" transform="translate(14 ${H - 14}) scale(1 -1)"/><use href="#nv" transform="translate(${W - 14} ${H - 14}) scale(-1 -1)"/>`;
