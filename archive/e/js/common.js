// Shared domain helpers for Concept E (read-only over the core store).
import { ME_ID, CLUBS, isoDay } from '../../core/data.js';
import { store, player, club, ratingOf, freeCourts, myTeamIdx, teamRating, winOdds } from '../../core/store.js';
import { t, L, dayLabel, dayDiff, money } from '../../core/i18n.js';
import { icon, avatar, esc, shortName, sportName, fmtName, curOf, fmtR, dayShort } from './ui.js';

export const hourOf = (time) => Number(String(time).split(':')[0]);
export function nextSlot() {
  const d = new Date();
  return d.getHours() * 60 + (d.getMinutes() < 30 ? 30 : 60);
}
export const minHM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const LV = (a, b) => `${Number(a).toFixed(1)}–${Number(b).toFixed(1)}`;
// first word of a club name, enough to recognise it in a meta line
const GENERIC = /^(courts?|tennis|club|racquet|padel|squash|arena|hub|lab|house|centre|sports|park|hall)$/i;
export const clubShort = (k) => { const w = k.name.split(' '); while (w.length > 1 && GENERIC.test(w[w.length - 1])) w.pop(); return w.join(' '); };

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

// the time column of a row: small day, strong time
export function whenBlock(day, time) {
  return `<span class="when"><small>${esc(dayShort(day))}</small><b class="num">${esc(time)}</b></span>`;
}

// one open game as a single row: time, who and where, a small Join pill
export function callCard(s, c, o = {}) {
  const host = player(c.by);
  const k = club(c.club);
  const joined = s.joined.includes(c.id);
  const btn = c.myMatch
    ? `<a class="btn btn-quiet btn-sm" href="#/match/${c.myMatch}">${t('youre_in')}</a>`
    : `<button type="button" class="btn btn-quiet btn-sm" data-a="join" data-id="${c.id}" aria-pressed="${joined}" aria-label="${joined ? L('Withdraw request', 'Отозвать заявку') : t('want_to_play')}">${joined ? `${icon('check', 16)}${L('Sent', 'Заявка')}` : L('Join', 'Играть')}</button>`;
  return `<div class="row game">
    <button type="button" class="game-main" data-a="call" data-id="${c.id}" aria-label="${esc(host.name)}, ${esc(dayLabel(c.day))} ${c.time}">
      ${whenBlock(c.day, c.time)}
      <span class="row-main">
        <b>${esc(host.name)}${c.partner ? ` <span class="muted-in">+ ${esc(shortName(player(c.partner)))}</span>` : ''}</b>
        <small>${o.showSport ? `${sportName(c.sport)} · ` : ''}${fmtName(c.format)} · ${LV(c.levelMin, c.levelMax)} · ${c.dist} ${L('km', 'км')}<span class="meta-extra">, ${esc(clubShort(k))}</span></small>
      </span>
    </button>
    ${btn}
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
export function freeClubRow(s, { c, n, start }) {
  return `<a class="row" href="#/club/${c.id}">
    <span class="row-main"><b>${esc(c.name)}</b><small>${L(`${n} free from ${minHM(start)}`, `Свободно: ${n}, с ${minHM(start)}`)} · ${c.dist} ${L('km', 'км')}</small></span>
    <span class="row-trail"><span class="num">${money(c.price, curOf(c.city))}/${t('hour_short')}</span></span>
    ${icon('right', 16, 'chev')}
  </a>`;
}

export function teamNames(m, ti) { return m.teams[ti].map((id) => shortName(player(id))).join(' + '); }
export function myOdds(m) {
  const mi = myTeamIdx(m);
  return winOdds(teamRating(m.teams[mi], m.sport), teamRating(m.teams[1 - mi], m.sport));
}
// you on the left, the other side on the right, no ornament in between
export function playersLine(m) {
  const mi = myTeamIdx(m);
  const side = (ti) => `<span class="vs-side"><span class="av-stack">${m.teams[ti].map((id) => avatar(player(id), 44)).join('')}</span><span class="vs-names"><b>${esc(teamNames(m, ti))}</b><small class="num">${m.teams[ti].map((id) => (id && player(id) ? fmtR(ratingOf(player(id), m.sport)) : '')).filter((x) => x && x !== '·').join(' · ') || L('Waiting for a player', 'Ждём игрока')}</small></span></span>`;
  return `<div class="versus">${side(mi)}<span class="vs-mid">${t('vs')}</span>${side(1 - mi)}</div>`;
}
export function matchChatId(m) {
  const s = store.s;
  if (m.chat && s.chats.some((c) => c.id === m.chat)) return m.chat;
  return null;
}
