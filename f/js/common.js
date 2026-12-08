// Shared domain helpers for Concept F (read-only over the core store).
import { ME_ID, CLUBS, isoDay } from '../../core/data.js';
import { store, player, club, ratingOf, freeCourts, myTeamIdx, teamRating, winOdds, h2h, iWon } from '../../core/store.js';
import { t, L, dayLabel, dayDiff, money, locale } from '../../core/i18n.js';
import { icon, avatar, esc, shortName, sportName, fmtName, curOf, fmtR } from './ui.js';

export const hourOf = (time) => Number(String(time).split(':')[0]);
export function nextSlot() {
  const d = new Date();
  return d.getHours() * 60 + (d.getMinutes() < 30 ? 30 : 60);
}
export const minHM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// open calls by other players in my city, with filters
export function openCalls(s, f = {}) {
  const sport = f.sport === 'all' ? null : (f.sport || s.sport);
  const myR = (sp) => s.me.ratings[sp] ?? 3;
  return s.calls.filter((c) => {
    if (c.city !== s.city || c.status !== 'open' || c.by === ME_ID) return false;
    if (sport && c.sport !== sport) return false;
    const dd = dayDiff(c.day);
    if (dd < 0) return false;
    if (f.day === 'today' && dd !== 0) return false;
    if (f.day === 'tomorrow' && dd !== 1) return false;
    if (f.day === 'weekend') { const wd = new Date(`${c.day}T12:00:00`).getDay(); if (!(wd === 0 || wd === 6) || dd > 7) return false; }
    if (f.day === 'week' && dd > 6) return false;
    const h = hourOf(c.time);
    if (f.time === 'morn' && h >= 12) return false;
    if (f.time === 'day' && (h < 12 || h >= 17)) return false;
    if (f.time === 'eve' && h < 17) return false;
    if (f.format && f.format !== 'any' && c.format !== f.format) return false;
    if (f.dist && f.dist !== 'any' && c.dist > Number(f.dist)) return false;
    if (f.level === 'near') { const r = myR(c.sport); if (r < c.levelMin - 0.25 || r > c.levelMax + 0.25) return false; }
    return true;
  }).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}

// short day for the time column: Today, Tomorrow, then "Thu 10"
export function dayTiny(iso) {
  const dd = dayDiff(iso);
  if (dd === 0 || dd === 1) return dayLabel(iso);
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric' }).replace(/[.,]/g, '');
}
export function whenBlock(day, time) {
  return `<span class="when-block"><small>${esc(dayTiny(day))}</small><b class="num">${esc(time)}</b></span>`;
}
export const LV = (a, b) => `${Number(a).toFixed(1)}–${Number(b).toFixed(1)}`;

// one open game: time column, name, one meta line, a small Join pill
export function callCard(s, c, o = {}) {
  const host = player(c.by);
  const k = club(c.club);
  const joined = s.joined.includes(c.id);
  const btn = c.myMatch
    ? `<a class="join on" href="#/match/${c.myMatch}">${icon('check', 16)}${t('youre_in')}</a>`
    : `<button type="button" class="join${joined ? ' on' : ''}" data-a="join" data-id="${c.id}" aria-pressed="${joined}" aria-label="${joined ? L('Request sent, tap to withdraw', 'Заявка отправлена, нажмите, чтобы отозвать') : t('want_to_play')}">${joined ? `${icon('check', 16)}${L('Sent', 'Заявка')}` : L('Join', 'Играть')}</button>`;
  return `<div class="game">
    <button type="button" class="game-main" data-a="call" data-id="${c.id}" aria-label="${esc(host.name)}, ${esc(dayLabel(c.day))} ${c.time}">
      ${whenBlock(c.day, c.time)}
      <span class="row-main"><b>${c.partner ? `${esc(shortName(host))} <span class="muted-in">+ ${esc(shortName(player(c.partner)))}</span>` : esc(host.name)}</b>
        <small>${o.showSport ? `${sportName(c.sport)} · ` : ''}${fmtName(c.format)} · <span class="num">${LV(c.levelMin, c.levelMax)}</span> · ${esc(k.name)}, ${c.dist} ${L('km', 'км')}</small></span>
    </button>${btn}
  </div>`;
}

export function freeClubRows(s, max = 3) {
  const start = nextSlot();
  if (start >= 23 * 60) return [];
  return CLUBS.filter((c) => c.city === s.city && c.sports.includes(s.sport))
    .map((c) => ({ c, n: freeCourts(c, isoDay(0), start, 60) }))
    .filter((x) => x.n > 0).sort((a, b) => a.c.dist - b.c.dist).slice(0, max)
    .map(({ c, n }) => ({ c, n, start }));
}
export const priceTrail = (c) => `<span class="price"><b class="num">${money(c.price, curOf(c.city))}</b><small>${L('per hour', 'за час')}</small></span>`;
export function freeClubRow(s, { c, n, start }) {
  return `<a class="row" href="#/club/${c.id}">
    <span class="row-main"><b>${esc(c.name)}</b><small>${L(`${n} free from ${minHM(start)}`, `Свободно: ${n}, с ${minHM(start)}`)} · ${c.dist} ${L('km', 'км')}</small></span>
    <span class="row-trail">${priceTrail(c)}</span>
  </a>`;
}

export function teamNames(m, ti) { return m.teams[ti].map((id) => shortName(player(id))).join(' + '); }
export function myOdds(m) {
  const mi = myTeamIdx(m);
  return winOdds(teamRating(m.teams[mi], m.sport), teamRating(m.teams[1 - mi], m.sport));
}
export const pairAv = (ids, size = 40) => `<span class="pair-av">${ids.map((id) => avatar(player(id), size)).join('')}</span>`;
// two sides of a match, used on the match page
export function playersLine(m) {
  const mi = myTeamIdx(m);
  const side = (ti) => `<span class="vs-side">${pairAv(m.teams[ti], 48)}<span class="pl-names"><b>${esc(teamNames(m, ti))}</b><small class="num">${m.teams[ti].filter(Boolean).map((id) => fmtR(ratingOf(player(id), m.sport))).join(' · ') || L('Waiting for a player', 'Ждём игрока')}</small></span></span>`;
  return `<div class="versus">${side(mi)}<span class="pl-vs">${t('vs')}</span>${side(1 - mi)}</div>`;
}
// time left until a match: a label and a 0..1 fill for the thin countdown line
export function countdown(day, time) {
  const ms = new Date(`${day}T${time}:00`).getTime() - Date.now();
  const min = Math.round(ms / 60e3);
  let label;
  if (min <= 0) label = L('Starting now', 'Начинается');
  else if (min < 60) label = L(`Starts in ${min} min`, `Начало через ${min} мин`);
  else if (min < 48 * 60) label = L(`Starts in ${Math.round(min / 60)} h`, `Начало через ${Math.round(min / 60)} ч`);
  else label = L(`Starts in ${Math.round(min / 1440)} days`, `Начало через ${Math.round(min / 1440)} дн.`);
  const fill = Math.max(0.04, Math.min(1, 1 - ms / (72 * 3600e3)));
  return { label, fill };
}
// head to head with the seeded history kept non-negative (the shared seed can come out below zero)
export function h2hSafe(aId, bId, sport) {
  const r = h2h(aId, bId, sport);
  const realW = aId === ME_ID ? r.recent.filter(iWon).length : 0;
  const realL = r.recent.length - realW;
  return { ...r, w: realW + Math.abs(r.w - realW), l: realL + Math.abs(r.l - realL) };
}
export function matchChatId(m) {
  const s = store.s;
  if (m.chat && s.chats.some((c) => c.id === m.chat)) return m.chat;
  return null;
}
