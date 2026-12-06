// Shared UI building blocks: icons, avatars, badges, court art, map, charts.
import { rng } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- icons (24px grid, 1.75 stroke, round) ----------
const P = {
  home: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9"/>',
  crown: '<path d="M3.5 8 8 12l4-7 4 7 4.5-4-1.8 10.5H5.3L3.5 8z"/><path d="M6 21h12"/>',
  bolt: '<path d="M13 2.5 4.5 14H11l-1 7.5L18.5 10H12l1-7.5z"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M16 5.5h3v1.5a3 3 0 0 1-3 3M8 5.5H5v1.5a3 3 0 0 0 3 3"/><path d="M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>',
  chat: '<path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.5A8.5 8.5 0 1 1 20.5 12z"/>',
  msg: '<path d="M4 5h16v11H9.5L5 19.5V16H4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.4a6.5 6.5 0 0 1 3.5 5.6"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 21h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
  list: '<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.4C1.6 7 4 4 7.2 4c2 0 3.4 1.1 4.8 2.8C13.4 5.1 14.8 4 16.8 4 20 4 22.4 7 21.2 10.6 19.5 15.4 12 20 12 20z"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  send: '<path d="M20.5 3.5 10 14"/><path d="M20.5 3.5 14.5 20.5 10 14 3.5 9.5l17-6z"/>',
  trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
  flame: '<path d="M12 21c-4 0-7-2.8-7-6.6 0-3.4 2.5-5.4 4-7.9.4 2 1.4 3 2.5 3.5C11.3 7 13 4.5 15 3c-.4 3 3.9 5.6 3.9 11.4C19 18.2 16 21 12 21z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 13.8-1.5 7.2 5-3 5 3-1.5-7.2"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 5 3h4l3 6M15.5 10.5 19 3h-4l-1.6 3.4"/><path d="M12 13v4"/>',
  paddle: '<path d="M12 2.5a6.2 6.2 0 0 1 6.2 6.2c0 3.2-2 5.3-4.2 6.3l-.8.8v5.7h-2.4v-5.7l-.8-.8c-2.2-1-4.2-3.1-4.2-6.3A6.2 6.2 0 0 1 12 2.5z"/><path d="M10 7.5h.01M14 7.5h.01M12 10.5h.01M10 13h.01M14 13h.01" stroke-width="2.2"/>',
  racket: '<ellipse cx="9.5" cy="9.5" rx="5.8" ry="6.6" transform="rotate(-45 9.5 9.5)"/><path d="m13.8 13.8 6.7 6.7"/><path d="M7 5.6 13.4 12M5 8.6l5.4 5.4M10.2 4.4l3.6 3.6"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c3.2 3.4 3.2 9.4 0 12.8M18.4 5.6c-3.2 3.4-3.2 9.4 0 12.8"/>',
  versus: '<path d="M7.5 4 3.5 8l4 4M3.5 8h13M16.5 12l4 4-4 4M20.5 16h-13"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L3.5 9M3.5 4v5h5M4 13a8 8 0 0 0 14.6 4.5l1.9-2.5M20.5 20v-5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  sparkles: '<path d="M11 3.5l1.7 4.3 4.3 1.7-4.3 1.7L11 15.5l-1.7-4.3L5 9.5l4.3-1.7L11 3.5zM18.5 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3 14.5a1.6 1.6 0 0 1 2.4-2l2.6 2.5"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  sunrise: '<path d="M12 3v5M5 10l1.5 1.5M19 10l-1.5 1.5M3 18h18M7 18a5 5 0 0 1 10 0M9 6l3-3 3 3"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>',
  both: '<rect x="2" y="4.5" width="13" height="10" rx="1.5"/><path d="M5.5 19h6"/><rect x="16.5" y="8" width="5.5" height="12" rx="1.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
  nav: '<path d="M3 11 21 3l-8 18-2-8-8-2z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  watch: '<rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.5-3h5l.5 3M9 18l.5 3h5l.5-3M12 10v2.5l1.5 1"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12 3v2.5"/>',
  parking: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M10 17V7h3a3 3 0 0 1 0 6h-3"/>',
  snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4.5 12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  bag: '<path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2"/>',
  waves: '<path d="M2 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 19.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 12V5.5a2 2 0 0 1 4 0M16 12V5.5"/>',
  whistle: '<circle cx="9" cy="14" r="5"/><path d="M12.5 10.5 21 8v4l-7 1M5 6l1.5 2"/>',
  roof: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  dots: '<circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M16 15h1.5"/><path d="M6 6V5a1 1 0 0 1 1-1h10"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  play: '<path d="M7 4.5v15l12-7.5-12-7.5z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3z"/><path d="m9 12 2 2 4-4"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  split: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M19 5 5 19"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  ticket: '<path d="M3.5 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4V18h17v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6h-17v2z" transform="translate(0 -1)"/><path d="M14 5v14" stroke-dasharray="2 2.5"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  logout: '<path d="M15 4h3.5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H15M10 16l4-4-4-4M14 12H4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  apple: '<path d="M16.2 12.6c0-2.3 1.9-3.4 2-3.5a4.3 4.3 0 0 0-3.4-1.8c-1.4-.1-2.8.9-3.5.9s-1.9-.9-3.1-.8a4.6 4.6 0 0 0-3.9 2.4c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.7 2.4 3 2.4 1.2-.1 1.6-.8 3.1-.8s1.8.8 3.1.8 2.1-1.2 2.9-2.3a10 10 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.7-4.2zM13.9 5.6A4.1 4.1 0 0 0 14.9 2.5a4.3 4.3 0 0 0-2.8 1.4 4 4 0 0 0-1 2.9 3.5 3.5 0 0 0 2.8-1.2z" fill="currentColor" stroke="none"/>',
  google: '<path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.7-1.6 2.7-4 2.7-7z" fill="#4285F4" stroke="none"/><path d="M12 21.5c2.6 0 4.7-.9 6.3-2.3l-3.1-2.4c-.9.6-1.9.9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9.5 9.5 0 0 0 12 21.5z" fill="#34A853" stroke="none"/><path d="M6.7 13.8a5.7 5.7 0 0 1 0-3.6V7.7H3.5a9.5 9.5 0 0 0 0 8.6l3.2-2.5z" fill="#FBBC05" stroke="none"/><path d="M12 6.3c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9.5 9.5 0 0 0 3.5 7.7l3.2 2.5C7.4 8 9.5 6.3 12 6.3z" fill="#EA4335" stroke="none"/>',
  telegram: '<path d="M21 4.5 2.8 11.4c-.9.4-.9 1.2 0 1.5l4.6 1.4 1.8 5.4c.2.6.9.8 1.4.3l2.6-2.3 4.7 3.5c.7.5 1.5.2 1.7-.7L22.5 6c.3-1.2-.4-1.9-1.5-1.5zM9.6 14.2l8.2-7.4-6.7 8.4"/>',
  whatsapp: '<path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.4-4.2a8.5 8.5 0 1 1 15.6-4.5z"/><path d="M9 8.5c.3-.6.6-.6.9-.6h.6c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.8 1.4 1.8 2.3 2.2.2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .3 0 1-.5 1.5-.4.4-1.3.7-2.2.5-1-.3-2.4-.9-3.5-2.1-1.2-1.2-1.9-2.5-2.1-3.4-.2-.9.1-1.7.5-2z" fill="currentColor" stroke="none"/>',
  viber: '<path d="M12 2.8c4.6 0 8 1.6 8.3 6.5.2 2.9 0 4.9-.8 6.4-1.2 2.4-4.1 3.2-7.6 3.1l-3.3 2.9v-3.2c-2.4-.7-4.1-2-4.6-4.6-.4-2-.4-3.5-.1-5.3C4.6 4.6 7.6 2.8 12 2.8z"/><path d="M9.2 7.3c.3-.4.8-.5 1.1-.2l1 1.1c.3.3.2.7-.1 1l-.5.4c.5 1.2 1.4 2.2 2.7 2.8l.4-.5c.3-.3.7-.4 1-.1l1.1 1c.3.3.3.8-.1 1.1-.6.6-1.4.8-2.2.5a8.3 8.3 0 0 1-4.7-4.7c-.3-.8 0-1.7.3-2.4z" fill="currentColor" stroke="none"/>',
  logo: '',
};

export function icon(name, size = 20, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

let logoN = 0;
export function logoMark(size = 28) {
  const id = `lmg${logoN++}`;
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD43B"/><stop offset="1" stop-color="#FF8A00"/></linearGradient></defs>
    <rect width="40" height="40" rx="12" fill="url(#${id})"/>
    <path d="M13 30V11h8.2a6 6 0 0 1 0 12H13" fill="none" stroke="#0F1B3D" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="m21.5 23 6 7" fill="none" stroke="#0F1B3D" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="30" cy="11" r="3.2" fill="#0F1B3D"/>
  </svg>`;
}

// ---------- avatars & badges ----------
export function initials(name) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export function avatar(p, size = 40, extra = '') {
  if (!p) return `<span class="av av-empty" style="--sz:${size}px" aria-hidden="true">${icon('plus', Math.round(size * 0.42))}</span>`;
  const me = p.id === 'me' ? ' av-me' : '';
  return `<span class="av${me} ${extra}" style="--sz:${size}px;--h:${p.hue}" aria-hidden="true"><span>${esc(initials(p.name))}</span></span>`;
}

export function avatarStack(list, size = 28) {
  return `<span class="av-stack">${list.map((p) => avatar(p, size)).join('')}</span>`;
}

const TIERS = [
  { min: 0, key: 'lvl_beginner' },
  { min: 2.5, key: 'lvl_improver' },
  { min: 3, key: 'lvl_intermediate' },
  { min: 3.5, key: 'lvl_advanced' },
  { min: 4.5, key: 'lvl_expert' },
  { min: 5.5, key: 'lvl_pro' },
];
export function tierOf(r) {
  let idx = 0;
  TIERS.forEach((t, i) => { if (r >= t.min) idx = i; });
  const next = TIERS[idx + 1];
  return { idx, key: TIERS[idx].key, min: TIERS[idx].min, next: next ? next.min : 7, nextKey: next ? next.key : null };
}

export const fmtR = (r) => (r == null ? '·' : Number(r).toFixed(3));
export const fmtD = (d) => `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(3)}`;

export function levelBadge(r, size = 'md') {
  if (r == null) return `<span class="lvl lvl-na lvl-${size}">·</span>`;
  const t = tierOf(r);
  return `<span class="lvl lvl-${size} tier-${t.idx}"><i></i>${fmtR(r)}</span>`;
}

export function delta(d, cls = '') {
  if (d == null) return '';
  return `<span class="delta ${d >= 0 ? 'up' : 'down'} ${cls}">${fmtD(d)}</span>`;
}

// ---------- court illustration (SVG, perspective) ----------
const SURF = {
  hard: { court: '#2F6FD6', out: '#1F4EA6', line: '#F3F6FF' },
  clay: { court: '#D2673E', out: '#B3532F', line: '#FFF4EA' },
  grass: { court: '#3E9E5A', out: '#2E8048', line: '#F4FFF6' },
  glass: { court: '#2A7BD0', out: '#173E82', line: '#F3F8FF' },
  wood: { court: '#D9A86B', out: '#B9884F', line: '#C73A2E' },
};
let artN = 0;
export function courtArt(sport, surface, seed = 'x', opts = {}) {
  const c = SURF[surface] || SURF.hard;
  const r = rng(seed);
  const id = `ca${artN++}`;
  const W = 400, H = 220;
  const yFar = 62, yNear = 236, wFar = 150, wNear = 520;
  const proj = (u, v) => {
    const vv = Math.sign(v) * Math.pow(Math.abs(v), 1.35);
    const y = yFar + (yNear - yFar) * vv;
    const w = wFar + (wNear - wFar) * vv;
    return [W / 2 + (u - 0.5) * w, y];
  };
  const line = (u1, v1, u2, v2, sw = 2) => {
    const [x1, y1] = proj(u1, v1); const [x2, y2] = proj(u2, v2);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c.line}" stroke-width="${sw}" stroke-linecap="round" opacity=".92"/>`;
  };
  const quad = (u1, v1, u2, v2, fill, extra = '') => {
    const pts = [proj(u1, v1), proj(u2, v1), proj(u2, v2), proj(u1, v2)].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="${fill}" ${extra}/>`;
  };
  let lines = '';
  if (sport === 'tennis') {
    lines += line(0.06, 0.04, 0.94, 0.04) + line(0.06, 1, 0.94, 1) + line(0.06, 0.04, 0.06, 1) + line(0.94, 0.04, 0.94, 1);
    lines += line(0.17, 0.04, 0.17, 1) + line(0.83, 0.04, 0.83, 1);
    lines += line(0.17, 0.3, 0.83, 0.3) + line(0.17, 0.74, 0.83, 0.74) + line(0.5, 0.3, 0.5, 0.74);
  } else if (sport === 'padel') {
    lines += line(0.08, 0.04, 0.92, 0.04) + line(0.08, 1, 0.92, 1) + line(0.08, 0.04, 0.08, 1) + line(0.92, 0.04, 0.92, 1);
    lines += line(0.08, 0.2, 0.92, 0.2) + line(0.08, 0.84, 0.92, 0.84) + line(0.5, 0.2, 0.5, 0.84);
  } else {
    lines += line(0.08, 0.04, 0.92, 0.04, 3) + line(0.08, 0.04, 0.08, 1) + line(0.92, 0.04, 0.92, 1);
    lines += line(0.08, 0.5, 0.92, 0.5, 2.5) + line(0.5, 0.5, 0.5, 1, 2.5);
    lines += line(0.08, 0.68, 0.3, 0.68) + line(0.3, 0.5, 0.3, 0.68) + line(0.7, 0.68, 0.92, 0.68) + line(0.7, 0.5, 0.7, 0.68);
  }
  // net
  let net = '';
  if (sport !== 'squash') {
    const nv = sport === 'tennis' ? 0.52 : 0.52;
    const [x1, y1] = proj(0.0, nv); const [x2, y2] = proj(1.0, nv);
    net = `<rect x="${x1.toFixed(1)}" y="${(y1 - 14).toFixed(1)}" width="${(x2 - x1).toFixed(1)}" height="14" fill="url(#${id}n)" opacity=".85"/><line x1="${x1}" y1="${y1 - 14}" x2="${x2}" y2="${y2 - 14}" stroke="#fff" stroke-width="2.4"/>`;
  }
  // glass walls for padel / squash
  let walls = '';
  if (sport === 'padel' || sport === 'squash') {
    const [a1x, a1y] = proj(0, 0); const [a2x] = proj(1, 0);
    const [bx, by] = proj(0, 1); const [b2x] = proj(1, 1);
    const hgt = sport === 'squash' ? 54 : 40;
    walls = `<polygon points="${a1x},${a1y} ${a2x},${a1y} ${a2x},${a1y - hgt} ${a1x},${a1y - hgt}" fill="${sport === 'squash' ? '#F2EEE6' : 'rgba(200,230,255,.25)'}" stroke="rgba(255,255,255,.5)"/>
      <polygon points="${a1x},${a1y} ${bx},${by} ${bx},${by - hgt * 2.2} ${a1x},${a1y - hgt}" fill="rgba(200,230,255,${sport === 'squash' ? '.18' : '.14'})" stroke="rgba(255,255,255,.35)"/>
      <polygon points="${a2x},${a1y} ${b2x},${by} ${b2x},${by - hgt * 2.2} ${a2x},${a1y - hgt}" fill="rgba(200,230,255,${sport === 'squash' ? '.18' : '.14'})" stroke="rgba(255,255,255,.35)"/>`;
    if (sport === 'squash') walls += `<line x1="${a1x}" y1="${a1y - 18}" x2="${a2x}" y2="${a1y - 18}" stroke="#C73A2E" stroke-width="2"/><line x1="${a1x}" y1="${a1y - 46}" x2="${a2x}" y2="${a1y - 46}" stroke="#C73A2E" stroke-width="2"/>`;
  }
  const [bxp, byp] = proj(0.25 + r() * 0.5, 0.62 + r() * 0.25);
  const glow = 0.25 + r() * 0.5;
  return `<svg class="court-art ${opts.cls || ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1433"/><stop offset="1" stop-color="${c.out}"/></linearGradient>
      <radialGradient id="${id}g" cx="${glow}" cy="0" r="0.9"><stop offset="0" stop-color="#FFD480" stop-opacity=".55"/><stop offset="1" stop-color="#FFD480" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1433" stop-opacity=".25"/><stop offset="1" stop-color="#0B1433" stop-opacity=".6"/></linearGradient>
      <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${id}s)"/>
    ${quad(-0.25, -0.12, 1.25, 1.1, c.out)}
    ${quad(0.06, 0.04, 0.94, 1, c.court)}
    ${lines}${walls}${net}
    <circle cx="${bxp.toFixed(1)}" cy="${byp.toFixed(1)}" r="5" fill="#D8F33A" stroke="#9DB51A" stroke-width="1"/>
    <rect width="${W}" height="${H}" fill="url(#${id}g)"/>
    <rect width="${W}" height="${H}" fill="url(#${id}v)"/>
  </svg>`;
}

// ---------- sparkline ----------
export function sparkline(values, w = 120, h = 36) {
  if (!values.length) return '';
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 6) + 3, h - 4 - ((v - min) / span) * (h - 8)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const last = pts[pts.length - 1];
  const id = `sp${artN++}`;
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${last[0]},${h}L3,${h}Z" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="currentColor" stroke="var(--spark-ring, #0F1B3D)" stroke-width="2"/>
  </svg>`;
}

// ---------- line chart with hover layer ----------
export function lineChart(points, labels, opts = {}) {
  const W = 640, H = opts.h || 220, padL = 44, padR = 16, padT = 16, padB = 28;
  const vals = points.map((p) => p.r);
  let min = Math.min(...vals), max = Math.max(...vals);
  const pad = (max - min) * 0.2 || 0.05;
  min -= pad; max += pad;
  const x = (i) => padL + (i / (points.length - 1)) * (W - padL - padR);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.r).toFixed(1)}`).join('');
  const ticks = [0, 1, 2, 3].map((k) => min + ((max - min) * k) / 3);
  const id = `lc${artN++}`;
  const data = esc(JSON.stringify(points.map((p, i) => ({ x: x(i) / W, y: y(p.r) / H, r: p.r, l: labels[i] }))));
  const lastI = points.length - 1;
  return `<div class="chart" data-chart="${data}">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="chart-svg" role="img" aria-label="${esc(opts.label || '')}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="grid"/>`).join('')}
      <path d="${d}L${x(lastI)},${H - padB}L${padL},${H - padB}Z" fill="url(#${id})"/>
      <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="chart-ylab">${ticks.map((t) => `<span style="top:${((y(t) / H) * 100).toFixed(2)}%">${t.toFixed(2)}</span>`).join('')}</div>
    <div class="chart-xlab">${labels.map((l, i) => (i % 2 === lastI % 2 ? `<span style="left:${((x(i) / W) * 100).toFixed(2)}%">${esc(l)}</span>` : '')).join('')}</div>
    <span class="chart-dot last" style="left:${((x(lastI) / W) * 100).toFixed(2)}%;top:${((y(points[lastI].r) / H) * 100).toFixed(2)}%"></span>
    <span class="chart-cross" hidden></span><span class="chart-dot hov" hidden></span>
    <div class="chart-tip" hidden></div>
  </div>`;
}

// ---------- small charts (SVG / HTML, no libraries) ----------
// donut: share of wins. Two marks, 2px surface gap, centre label.
export function donut(frac, label, sub, size = 132) {
  const r = 52, c = 2 * Math.PI * r;
  const w = Math.max(0, Math.min(1, frac));
  const gap = w > 0 && w < 1 ? 2.5 : 0;
  return `<div class="donut" style="--sz:${size}px" role="img" aria-label="${esc(label)} ${esc(sub || '')}">
    <svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="60" cy="60" r="${r}" class="d-bg" stroke-dasharray="${(c * (1 - w) - gap).toFixed(1)} ${c}" stroke-dashoffset="${(-c * w - gap / 2).toFixed(1)}" transform="rotate(-90 60 60)"/>
      <circle cx="60" cy="60" r="${r}" class="d-fg" stroke-dasharray="${Math.max(0, c * w - gap).toFixed(1)} ${c}" stroke-dashoffset="${(-gap / 2).toFixed(1)}" transform="rotate(-90 60 60)"/>
    </svg>
    <span class="d-label"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
  </div>`;
}
// horizontal win/loss bars, one row per item
export function wlBars(rows) {
  const max = Math.max(1, ...rows.map((r) => r.w + r.l));
  return `<div class="wl-bars">${rows.map((r) => `<div class="wl-row" title="${esc(r.label)}: ${r.w}-${r.l}">
    <span class="wl-label">${r.lead || ''}<span>${esc(r.label)}</span></span>
    <span class="wl-track"><i class="w" style="width:${((r.w / max) * 100).toFixed(1)}%"></i><i class="l" style="width:${((r.l / max) * 100).toFixed(1)}%"></i></span>
    <span class="wl-num"><b>${r.w}</b>-${r.l}</span>
  </div>`).join('')}</div>`;
}
// last N results as squares, oldest first
export function formStrip(list, wl = ['W', 'L']) {
  return `<div class="form-strip">${list.map((w) => `<span class="${w ? 'w' : 'l'}">${w ? wl[0] : wl[1]}</span>`).join('')}</div>`;
}
// ratio bar (won vs lost)
export function ratioBar(a, b, la, lb) {
  const tot = a + b || 1;
  return `<div class="ratio"><div class="ratio-top"><span><b>${a}</b> ${esc(la)}</span><span>${esc(lb)} <b>${b}</b></span></div>
    <div class="ratio-bar"><i style="width:${((a / tot) * 100).toFixed(1)}%"></i><i style="width:${((b / tot) * 100).toFixed(1)}%"></i></div></div>`;
}

// ---------- stylised city map ----------
export function cityMap(city, clubs, sel, waterKind) {
  const r = rng(`map-${city}`);
  const W = 400, H = 300;
  let water = '';
  if (waterKind === 'west') {
    water = `<path d="M0,0 L${70 + r() * 20},0 C${90},60 ${60},110 ${86},160 C${110},210 ${70},250 ${92},${H} L0,${H} Z" class="m-water"/>
      <path d="M${78},40 C96,80 70,120 92,160" class="m-shore"/>`;
  } else if (waterKind === 'river') {
    water = `<path d="M230,0 C210,60 260,110 236,160 C214,210 270,250 252,${H} L282,${H} C298,250 246,210 266,160 C290,110 240,60 262,0 Z" class="m-water"/>`;
  } else {
    water = `<path d="M0,70 C80,90 140,120 200,150 C260,180 320,200 ${W},250 L${W},272 C320,226 256,206 196,176 C136,146 76,114 0,96 Z" class="m-water"/>
      <ellipse cx="74" cy="56" rx="34" ry="20" class="m-water"/>`;
  }
  const parks = [0, 1, 2].map(() => {
    const cx = 120 + r() * 260, cy = 30 + r() * 240;
    return `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${(24 + r() * 30).toFixed(0)}" ry="${(16 + r() * 22).toFixed(0)}" class="m-park"/>`;
  }).join('');
  const roads = [
    `M0,${(60 + r() * 40).toFixed(0)} C120,${(80 + r() * 40).toFixed(0)} 260,${(40 + r() * 40).toFixed(0)} ${W},${(70 + r() * 40).toFixed(0)}`,
    `M0,${(190 + r() * 40).toFixed(0)} C140,${(170 + r() * 40).toFixed(0)} 280,${(220 + r() * 30).toFixed(0)} ${W},${(200 + r() * 40).toFixed(0)}`,
    `M${(140 + r() * 40).toFixed(0)},0 C${(170 + r() * 30).toFixed(0)},100 ${(120 + r() * 40).toFixed(0)},200 ${(160 + r() * 40).toFixed(0)},${H}`,
    `M${(310 + r() * 40).toFixed(0)},0 C${(290 + r() * 30).toFixed(0)},120 ${(340 + r() * 30).toFixed(0)},200 ${(300 + r() * 40).toFixed(0)},${H}`,
  ];
  const minor = Array.from({ length: 7 }, () => {
    const y1 = r() * H, x1 = r() * W;
    return `M${x1.toFixed(0)},${y1.toFixed(0)} l${(40 + r() * 80).toFixed(0)},${(-30 + r() * 60).toFixed(0)}`;
  });
  const pins = clubs.map((c) => {
    const px = (c.x / 100) * W, py = (c.y / 100) * H;
    const on = c.id === sel;
    return `<g class="m-pin${on ? ' on' : ''}" transform="translate(${px.toFixed(0)},${py.toFixed(0)})" data-a="map-pin" data-id="${c.id}" tabindex="0" role="button" aria-label="${esc(c.name)}">
      <circle r="18" class="m-hit"/>
      <path d="M0,0 C-10,-12 -12,-16 -12,-21 a12,12 0 1 1 24,0 c0,5 -2,9 -12,21z" class="m-pin-body"/>
      <circle cy="-21" r="4.5" class="m-pin-dot"/>
    </g>`;
  }).join('');
  return `<svg class="city-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
    <rect width="${W}" height="${H}" class="m-land"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M0,${i * 36} H${W}" class="m-grid"/><path d="M${i * 50},0 V${H}" class="m-grid"/>`).join('')}
    ${parks}${water}
    ${minor.map((d) => `<path d="${d}" class="m-road minor"/>`).join('')}
    ${roads.map((d) => `<path d="${d}" class="m-road"/>`).join('')}
    <g transform="translate(${W * 0.5},${H * 0.42})"><circle r="22" class="m-me-pulse"/><circle r="7" class="m-me"/></g>
    ${pins}
  </svg>`;
}
