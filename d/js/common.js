// Shared domain helpers for Concept D (read-only over the core store).
import { ME_ID, CLUBS, isoDay } from '../../core/data.js';
import { store, player, club, ratingOf, freeCourts, myTeamIdx, teamRating, winOdds } from '../../core/store.js';
import { t, L, dayLabel, dayDiff, money } from '../../core/i18n.js';
import { icon, avatar, esc, shortName, sportName, fmtName, curOf, fmtR, clubArt } from './ui.js';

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

export function whenBlock(day, time) {
  return `<span class="when-block"><small>${esc(dayLabel(day))}</small><b class="num">${esc(time)}</b></span>`;
}

// one open game as a calm card row
export function callCard(s, c, o = {}) {
  const host = player(c.by);
  const k = club(c.club);
  const joined = s.joined.includes(c.id);
  const lvl = `${c.levelMin.toFixed(1)}–${c.levelMax.toFixed(1)}`;
  const btn = c.myMatch
    ? `<a class="btn btn-quiet btn-sm" href="#/match/${c.myMatch}">${icon('check', 18)}${t('youre_in')}</a>`
    : `<button type="button" class="btn ${joined ? 'btn-quiet' : 'btn-secondary'} btn-sm" data-a="join" data-id="${c.id}" aria-pressed="${joined}">${joined ? `${icon('check', 18)}${L('Requested', 'Заявка отправлена')}` : t('want_to_play')}</button>`;
  return `<article class="game">
    <button type="button" class="game-main" data-a="call" data-id="${c.id}" aria-label="${esc(host.name)}, ${esc(dayLabel(c.day))} ${c.time}">
      ${whenBlock(c.day, c.time)}
      <span class="game-info">
        <b>${esc(host.name)}${c.partner ? ` <span class="muted-in">+ ${esc(shortName(player(c.partner)))}</span>` : ''}</b>
        <small>${o.showSport ? `${sportName(c.sport)} · ` : ''}${fmtName(c.format)} · ${L('Level', 'Уровень')} ${lvl}${c.rated ? ` · ${t('rated_short')}` : ''}</small>
        <small>${esc(k.name)} · ${c.dist} ${L('km', 'км')}</small>
      </span>
    </button>
    <div class="game-foot"><span class="game-need">${c.format === 'doubles' ? L(`${c.needed} spots open`, `Свободно мест: ${c.needed}`) : L('1 spot open', '1 свободное место')}</span>${btn}</div>
  </article>`;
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
    <span class="row-lead"><span class="thumb">${clubArt(c)}</span></span>
    <span class="row-main"><b>${esc(c.name)}</b><small>${L(`${n} free from ${minHM(start)}`, `Свободно: ${n}, с ${minHM(start)}`)} · ${money(c.price, curOf(c.city))}/${t('hour_short')}</small></span>
    ${icon('right', 18, 'chev')}
  </a>`;
}

export function teamNames(m, ti) { return m.teams[ti].map((id) => shortName(player(id))).join(' + '); }
export function myOdds(m) {
  const mi = myTeamIdx(m);
  return winOdds(teamRating(m.teams[mi], m.sport), teamRating(m.teams[1 - mi], m.sport));
}
export function playersLine(m) {
  const mi = myTeamIdx(m);
  const side = (ti) => `<span class="pl-side">${m.teams[ti].map((id) => avatar(player(id), 40)).join('')}<span class="pl-names"><b>${esc(teamNames(m, ti))}</b><small class="num">${m.teams[ti].filter(Boolean).map((id) => fmtR(ratingOf(player(id), m.sport))).join(' · ') || L('Waiting for a player', 'Ждём игрока')}</small></span></span>`;
  return `<div class="pl-line">${side(mi)}<span class="pl-vs">${t('vs')}</span>${side(1 - mi)}</div>`;
}
export function matchChatId(m) {
  const s = store.s;
  if (m.chat && s.chats.some((c) => c.id === m.chat)) return m.chat;
  return null;
}
export const LV = (a, b) => `${Number(a).toFixed(1)}–${Number(b).toFixed(1)}`;
