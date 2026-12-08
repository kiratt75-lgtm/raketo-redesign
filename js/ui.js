// Raketo UI kit: icons, avatars, controls, court artwork, map and charts.
import { CITIES, ME_ID } from '../core/data.js';
import { t, L, pick, dayLabel } from '../core/i18n.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- icons: 24px grid, 1.5px stroke ----------
const P = {
  home: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9v10.5h13V9"/><path d="M10 19.5v-5h4v5"/>',
  play: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.4c2.6 2.9 2.6 8.3 0 11.2M17.7 6.4c-2.6 2.9-2.6 8.3 0 11.2"/>',
  tennis: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.4c2.6 2.9 2.6 8.3 0 11.2M17.7 6.4c-2.6 2.9-2.6 8.3 0 11.2"/>',
  padel: '<path d="M9.2 3.8a5.5 5.5 0 0 1 7.8 7.8l-3.3 3.3-7.8-7.8 3.3-3.3Z"/><path d="m8.6 13.8-4.1 4.1 1.6 1.6 4.1-4.1"/>',
  paddle: '<path d="M9.2 3.8a5.5 5.5 0 0 1 7.8 7.8l-3.3 3.3-7.8-7.8 3.3-3.3Z"/><path d="m8.6 13.8-4.1 4.1 1.6 1.6 4.1-4.1"/>',
  squash: '<ellipse cx="14.5" cy="8.5" rx="4" ry="5.5" transform="rotate(40 14.5 8.5)"/><path d="m11.3 12.7-6.3 6.8"/><circle cx="6.5" cy="7" r="1.75"/>',
  court: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M12 5.5v13M7 8.5v7M17 8.5v7M7 12h10"/>',
  rating: '<path d="M4 19.5h16"/><path d="m5 15 4.5-4.5 3.5 3 6-6.5"/><path d="M15 7h4v4"/>',
  trending: '<path d="m4.5 16 5-5 3.5 3 6.5-7"/><path d="M15 7h4.5v4.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.75"/><path d="M4.75 20c.9-3.6 3.8-5.5 7.25-5.5s6.35 1.9 7.25 5.5"/>',
  users: '<circle cx="9" cy="9" r="3.25"/><path d="M3 19.5c.7-3 3-4.75 6-4.75s5.3 1.75 6 4.75"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.9c1.8.6 3 2.1 3.5 4.6"/>',
  chat: '<path d="M20 12a7.5 7.5 0 0 1-11.2 6.5L4.5 19.5l1-4A7.5 7.5 0 1 1 20 12Z"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5l1.5-2Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.25"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0v-5Z"/><path d="M8 6.5H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3.4M12 13.5V20M8.5 20h7"/>',
  star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6L12 4Z"/>',
  gear: '<circle cx="12" cy="12" r="2.75"/><path d="M12 4.5l1.3 1.9 2.2-.6.4 2.2 2.2.6-.6 2.2 1.9 1.2-1.9 1.3.6 2.2-2.2.6-.4 2.2-2.2-.6L12 19.5l-1.3-1.9-2.2.6-.4-2.2-2.2-.6.6-2.2L4.5 12l1.9-1.3-.6-2.2 2.2-.6.4-2.2 2.2.6L12 4.5Z"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  map: '<path d="m9 5-5 2v12l5-2 6 2 5-2V5l-5 2-6-2Z"/><path d="M9 5v12M15 7v12"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
  undo: '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
  share: '<path d="M12 15V4M8 7.5 12 4l4 3.5"/><path d="M5.5 12v6.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="13" r="3.25"/>',
  video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2"/><path d="m15.5 10.5 5-3v9l-5-3"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-9.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.3c0 5.2-7.5 9.6-7.5 9.6Z"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.2 3.2 5 3.2 8s-1 5.8-3.2 8c-2.2-2.2-3.2-5-3.2-8s1-5.8 3.2-8Z"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
  sun: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
  sunrise: '<path d="M4 18h16M7.5 18a4.5 4.5 0 0 1 9 0M12 6v3M5.6 10.6l1.8 1.3M18.4 10.6l-1.8 1.3"/>',
  wallet: '<path d="M4.5 7.5A1.5 1.5 0 0 1 6 6h11.5v3"/><rect x="4.5" y="9" width="15" height="10" rx="1.5"/><path d="M15.5 14h1"/>',
  ticket: '<path d="M4 8a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 8v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16v-2a2 2 0 0 0 0-4V8Z"/><path d="M14 7v10" stroke-dasharray="1.5 2"/>',
  send: '<path d="M20 4 10.5 13.5M20 4l-6 16-3.5-6.5L4 10l16-6Z"/>',
  edit: '<path d="M5 19h3.5L19 8.5 15.5 5 5 15.5V19Z"/><path d="m13.5 7 3.5 3.5"/>',
  flame: '<path d="M12 20.5c-3.6 0-6-2.4-6-5.6 0-3.4 2.7-5 3.6-8.4 2 1.3 2.6 3 2.6 4.6 1-.7 1.6-1.8 1.8-3 1.9 1.5 4 3.9 4 6.8 0 3.2-2.4 5.6-6 5.6Z"/>',
  award: '<circle cx="12" cy="9" r="5"/><path d="m9 13.3-1.5 6.7 4.5-2.5 4.5 2.5-1.5-6.7"/>',
  medal: '<circle cx="12" cy="14" r="5"/><path d="M8.5 10.5 6 4h4l2 4.5M15.5 10.5 18 4h-4l-1.2 2.7"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 0 1-13.1 5M4.5 12A7.5 7.5 0 0 1 17.6 7"/><path d="M17.8 3.8v3.4h-3.4M6.2 20.2v-3.4h3.4"/>',
  layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  timer: '<circle cx="12" cy="13" r="7"/><path d="M12 13V9.5M10 3.5h4"/>',
  flag: '<path d="M6 20.5V4.5M6 5h11l-2 3.5 2 3.5H6"/>',
  versus: '<path d="M4 6l3.5 12L11 6M20 7.5c-.5-1-1.6-1.5-2.8-1.5-1.6 0-2.7.9-2.7 2.2 0 3 5.8 1.9 5.8 5.4 0 1.4-1.3 2.4-3 2.4-1.4 0-2.6-.6-3.1-1.7"/>',
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14c0 3.6-2.4 6.5-6 6.5-2.6 0-4.1-1.3-5.4-3.3L4 14.5a1.4 1.4 0 0 1 2.3-1.6L8 15"/>',
  cup: '<path d="M5 8.5h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-5Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2M11 3.5v2"/>',
  shield: '<path d="M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6l7-2.5Z"/><path d="m9 12 2 2 4-4"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  nav: '<path d="m4.5 11 15-6.5L13 19.5l-2-6.5-6.5-2Z"/>',
  bolt: '<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12l1-7Z"/>',
  playbtn: '<path d="M8 5.5v13l10.5-6.5L8 5.5Z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  crown: '<path d="m4 8 4 4 4-6 4 6 4-4-1.5 10h-13L4 8Z"/>',
  split: '<path d="M12 4v6M12 10l-6 6v4M12 10l6 6v4"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5"/>',
  ruler: '<path d="M4 15.5 15.5 4l4.5 4.5L8.5 20 4 15.5Z"/><path d="m8 11.5 1.5 1.5M11 8.5l1.5 1.5M14 5.5 15.5 7"/>',
  photo: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5L20 18"/><circle cx="15.5" cy="9.5" r="1.5"/>',
};
export function icon(name, size = 20, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.info}</svg>`;
}
export const SP_IC = { tennis: 'tennis', padel: 'padel', squash: 'squash' };
export const sportIc = (sp, size = 18) => icon(SP_IC[sp] || 'tennis', size);

// ---------- names, numbers ----------
const initials = (name) => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
export const isPremium = (p) => !!(p && (p.id === ME_ID ? p.premium : p.premium));
export function avatar(p, size = 40, extra = '') {
  if (!p) return `<span class="av av-open" style="--sz:${size}px" aria-hidden="true">${icon('plus', Math.round(size * 0.42))}</span>`;
  return `<span class="av${isPremium(p) ? ' av-prem' : ''} ${extra}" style="--sz:${size}px;--h:${p.hue ?? 40}" aria-hidden="true">${esc(initials(p.name))}</span>`;
}
export const avatarStack = (list, size = 32) => `<span class="av-stack">${list.map((p) => avatar(p, size)).join('')}</span>`;
export const nameOf = (p) => (!p ? t('open_slot') : p.id === ME_ID ? t('you') : p.name);
export const shortName = (p) => {
  if (!p) return L('Open spot', 'Свободно');
  if (p.id === ME_ID) return t('you');
  const [a, b] = p.name.split(' ');
  return b ? `${a} ${b[0]}.` : a;
};
export const fmtR = (r) => (r == null ? '·' : Number(r).toFixed(2));
export const fmtR3 = (r) => (r == null ? '·' : Number(r).toFixed(3));
export const fmtD = (d) => `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(3)}`;
export const delta = (d) => (d == null ? '' : `<span class="delta ${d >= 0 ? 'up' : 'down'} num">${fmtD(d)}</span>`);
const TIERS = [
  { min: 0, key: 'lvl_beginner' }, { min: 2.5, key: 'lvl_improver' }, { min: 3, key: 'lvl_intermediate' },
  { min: 3.5, key: 'lvl_advanced' }, { min: 4.5, key: 'lvl_expert' }, { min: 5.5, key: 'lvl_pro' },
];
export function tierOf(r) {
  let idx = 0;
  TIERS.forEach((x, i) => { if ((r ?? 0) >= x.min) idx = i; });
  const next = TIERS[idx + 1];
  return { idx, key: TIERS[idx].key, min: TIERS[idx].min, next: next ? next.min : 7, nextKey: next ? next.key : null };
}
export const tierName = (r) => t(tierOf(r).key);
export const curOf = (cityId) => (CITIES.find((c) => c.id === cityId) || CITIES[0]).currency;
export const sportName = (sp) => t(`sp_${sp}`);
export const fmtName = (f) => t(`fmt_${f}`);
export const when = (day, time) => `${dayLabel(day)}, ${time}`;

// ---------- controls ----------
export function seg(items, value, action, attrs = '', cls = '') {
  return `<div class="seg ${cls}" role="group">${items.map((it) => `<button type="button" class="seg-b${String(it.v) === String(value) ? ' on' : ''}" data-a="${action}" data-v="${esc(it.v)}" ${attrs} aria-pressed="${String(it.v) === String(value)}">${it.icon ? icon(it.icon, 18) : ''}<span>${esc(it.label)}</span></button>`).join('')}</div>`;
}
export const chip = (label, on, action, attrs = '', ic = '') => `<button type="button" class="chip${on ? ' on' : ''}" data-a="${action}" ${attrs} aria-pressed="${!!on}">${ic}${esc(label)}</button>`;
export const toggle = (on, action, attrs = '', label = '') => `<button type="button" class="switch${on ? ' on' : ''}" role="switch" aria-checked="${!!on}" data-a="${action}" ${attrs} aria-label="${esc(label)}"><i></i></button>`;
export function stepper(action, value, attrs, o = {}) {
  const v = Number(value) || 0;
  return `<span class="stepper${o.cls ? ` ${o.cls}` : ''}">
    <button type="button" data-a="${action}" data-d="-1" ${attrs} ${o.min != null && v <= o.min ? 'disabled' : ''} aria-label="${esc(L('Decrease', 'Меньше'))} ${esc(o.label || '')}">${icon('minus', 18)}</button>
    <output class="num" aria-live="polite">${esc(o.display ?? v)}</output>
    <button type="button" data-a="${action}" data-d="1" ${attrs} ${o.max != null && v >= o.max ? 'disabled' : ''} aria-label="${esc(L('Increase', 'Больше'))} ${esc(o.label || '')}">${icon('plus', 18)}</button>
  </span>`;
}
export const secHead = (title, href, linkText) => `<div class="sec-head"><h2>${title}</h2>${href ? `<a class="see-all" href="${href}">${linkText || t('see_all')}${icon('right', 16)}</a>` : ''}</div>`;
export const empty = (ic, title, sub = '', extra = '') => `<div class="empty"><span class="empty-ic">${icon(ic, 26)}</span><b>${title}</b>${sub ? `<p>${sub}</p>` : ''}${extra}</div>`;
export const pill = (text, cls = '') => `<span class="pill ${cls}">${text}</span>`;
export const badge = (n) => (n ? `<span class="badge num">${n > 99 ? '99+' : n}</span>` : '');
export const stars = (n, action, size = 24) => `<span class="stars" role="radiogroup">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star${i <= n ? ' on' : ''}" data-a="${action}" data-v="${i}" aria-label="${i}">${icon('star', size)}</button>`).join('')}</span>`;
// A list row. Pass href for links or a = action name with extra attrs.
export function row(o) {
  const inner = `${o.lead ? `<span class="row-lead">${o.lead}</span>` : ''}<span class="row-main"><b>${o.title}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</span>${o.trail != null ? `<span class="row-trail">${o.trail}</span>` : ''}${o.chev !== false && (o.href || o.a) ? icon('right', 18, 'chev') : ''}`;
  if (o.href) return `<a class="row ${o.cls || ''}" href="${o.href}">${inner}</a>`;
  if (o.a) return `<button type="button" class="row ${o.cls || ''}" data-a="${o.a}" ${o.attrs || ''}>${inner}</button>`;
  return `<div class="row ${o.cls || ''}">${inner}</div>`;
}

// ---------- court artwork ----------
// Finished SVG artwork lives in img/. It is always an <img> (rasterised once), cropped with object-fit: cover.
export const artKind = (sport, surface) => (sport === 'squash' || surface === 'wood' ? 'squash' : sport === 'padel' || surface === 'glass' ? 'padel' : 'tennis');
export const clubKind = (c) => artKind(c.sports[0], c.surface);
const POS = ['50% 50%', '16% 30%', '84% 66%', '30% 82%', '70% 18%', '50% 8%', '8% 70%', '92% 34%'];
export const artPos = (key = '') => POS[[...String(key)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7) % POS.length];
export function art(kind, pos = '50% 50%') {
  return `<img class="art-img" src="img/${kind === 'clay' ? 'clay' : `court-${kind}`}.svg" alt="" decoding="async" draggable="false" style="object-position:${pos}">`;
}
// small square thumbnail of a club's court, for list rows
export function clubThumb(c, size = 48) {
  const k = clubKind(c);
  return `<span class="thumb art art-${k}" style="--sz:${size}px" aria-hidden="true">${art(k, artPos(c.id))}</span>`;
}

// ---------- charts ----------
let gid = 0;
// lime area chart for the green cards: SVG stretches, the end dot is HTML so it stays round
export function areaChart(vals, o = {}) {
  if (!vals || vals.length < 2) return '';
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 0.02) { lo -= 0.01; hi += 0.01; }
  const span = hi - lo;
  const n = vals.length;
  const x = (i) => (i / (n - 1)) * 100;
  const y = (v) => 8 + (1 - (v - lo) / span) * 78;
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(' ');
  const id = `ag${++gid}`;
  return `<span class="area${o.cls ? ` ${o.cls}` : ''}" aria-hidden="true">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L100 100 L0 100 Z" fill="url(#${id})" stroke="none"/><path d="${d}" class="area-line" fill="none"/></svg>
    <i class="area-dot" style="left:${x(n - 1)}%;top:${y(vals[n - 1]).toFixed(2)}%"></i></span>`;
}
// rating history: area chart with a value axis and month labels (HTML labels, so text never scales)
export function lineChart(pts, o = {}) {
  if (!pts.length) return '';
  const vals = pts.map((p) => p.v);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 0.04) { lo -= 0.02; hi += 0.02; }
  const pad = (hi - lo) * 0.18; lo -= pad; hi += pad;
  const n = pts.length;
  const x = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v) => (1 - (v - lo) / (hi - lo)) * 100;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(p.v).toFixed(2)}`).join(' ');
  const ticks = [lo + (hi - lo) * 0.2, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.8];
  const last = pts[n - 1];
  const id = `lg${++gid}`;
  return `<div class="chart" style="--ch:${o.h || 200}px" role="img" aria-label="${esc(o.label || '')}">
    <div class="chart-plot">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        ${ticks.map((v) => `<line x1="0" x2="100" y1="${y(v).toFixed(2)}" y2="${y(v).toFixed(2)}" class="grid"/>`).join('')}
        <path d="${d} L100 100 L0 100 Z" fill="url(#${id})" stroke="none"/>
        <path d="${d}" class="line"/>
      </svg>
      ${ticks.map((v) => `<span class="chart-y num" style="top:${y(v).toFixed(2)}%">${v.toFixed(2)}</span>`).join('')}
      <span class="chart-dot" style="left:${x(n - 1)}%;top:${y(last.v).toFixed(2)}%"></span>
    </div>
    <div class="chart-x">${pts.map((p, i) => (p.label ? `<span style="left:${x(i)}%">${esc(p.label)}</span>` : '')).join('')}</div>
  </div>`;
}
// you (green) versus the other side (clay)
export function oddsBar(p, left, right) {
  const a = Math.round(p * 100);
  return `<div class="odds"><div class="odds-top"><span class="odds-a"><b class="num">${a}%</b><small>${left}</small></span><span class="odds-b"><small>${right}</small><b class="num">${100 - a}%</b></span></div><span class="odds-bar" aria-hidden="true"><i style="flex-grow:${Math.max(6, a)}"></i><i style="flex-grow:${Math.max(6, 100 - a)}"></i></span></div>`;
}

// ---------- stylised city map ----------
// the base stretches to any box; the pins are HTML buttons placed over it by the courts screen
export function mapArt(cityObj) {
  const water = {
    west: '<path d="M0 0h70c-14 30-6 60-22 100s-10 80 6 100H0Z"/>',
    river: '<path d="M210 0c-20 40 10 70-10 110s-40 60-30 90h22c-6-30 18-50 34-90s-6-70 8-110Z"/>',
    diag: '<path d="M0 150c60-10 90-40 150-60s110-10 250-70v22c-130 56-180 54-240 74S70 164 0 172Z"/>',
  }[cityObj.water] || '';
  return `<svg class="map-art" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
    <rect width="400" height="200" class="map-land"/>
    <g class="map-water">${water}</g>
    <g class="map-parks"><rect x="104" y="72" width="62" height="54" rx="10"/><rect x="266" y="18" width="80" height="30" rx="10"/><rect x="300" y="150" width="70" height="36" rx="10"/></g>
    <g class="map-roads"><path d="M0 60h400M0 140h400M90 0v200M250 0v200M30 200 380 0"/></g>
  </svg>`;
}
export const sportItems = () => ['tennis', 'padel', 'squash'].map((v) => ({ v, label: t(`sp_${v}`) }));
export const cityName = (id) => pick((CITIES.find((c) => c.id === id) || CITIES[0]).name);
