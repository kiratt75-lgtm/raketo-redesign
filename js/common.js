// Shared domain helpers (read-only over the core store).
import { ME_ID, CLUBS, isoDay } from '../core/data.js';
import { store, player, club, ratingOf, freeCourts, myTeamIdx, teamRating, winOdds, unreadMessages, unreadNotifs } from '../core/store.js';
import { t, L, dayLabel, dayDiff, dayParts, money } from '../core/i18n.js';
import { icon, avatar, avatarStack, esc, shortName, sportName, fmtName, curOf, fmtR, art, clubKind, artPos, oddsBar } from './ui.js';

export const hourOf = (time) => Number(String(time).split(':')[0]);
export function nextSlot() {
  const d = new Date();
  return d.getHours() * 60 + (d.getMinutes() < 30 ? 30 : 60);
}
export const minHM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const LV = (a, b) => `${Number(a).toFixed(1)}–${Number(b).toFixed(1)}`;

// search, messages and notifications. mode: undefined (phone header), 'glass' (over artwork), 'wide' (rail or sidebar already has Messages)
function dotIcon(href, ic, label, n, cls) {
  return `<a class="icon-btn ${cls}" href="${href}" aria-label="${label}${n ? `, ${n}` : ''}">${icon(ic, 22)}${n ? '<i class="dot" aria-hidden="true"></i>' : ''}</a>`;
}
export function topIcons(mode) {
  const cls = mode === 'glass' || mode === 'glass-wide' ? 'glass' : 'soft';
  const wide = mode === 'wide' || mode === 'glass-wide';
  return `${dotIcon('#/search', 'search', L('Search', 'Поиск'), 0, cls)}${wide ? '' : dotIcon('#/messages', 'chat', t('messages'), unreadMessages(), cls)}${dotIcon('#/notifications', 'bell', t('notifications'), unreadNotifs(), cls)}`;
}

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

// the time block that leads every game row: small day, big Jost time
export function shortDay(day) {
  const dd = dayDiff(day);
  const p = dayParts(day);
  return dd === 0 ? t('today') : dd === 1 ? t('tomorrow') : `${p.wd} ${p.d}`;
}
export function whenBlock(day, time) {
  return `<span class="when-block"><small>${esc(shortDay(day))}</small><b class="num">${esc(time)}</b></span>`;
}

// the quiet "Join" pill of a game row
function joinPill(s, c) {
  const joined = s.joined.includes(c.id);
  if (c.myMatch) return `<a class="btn btn-quiet btn-sm" href="#/match/${c.myMatch}">${icon('check', 18)}${t('youre_in')}</a>`;
  return `<button type="button" class="btn btn-quiet btn-sm${joined ? ' sent' : ''}" data-a="join" data-id="${c.id}" aria-pressed="${joined}" aria-label="${esc(t('want_to_play'))}">${joined ? `${icon('check', 18)}${L('Sent', 'Заявка')}` : L('Join', 'Играть')}</button>`;
}
const lvShort = (v) => String(Number(v));
const callMeta = (c, o = {}) => `${o.showSport ? `${sportName(c.sport)} · ` : ''}${fmtName(c.format)} · ${lvShort(c.levelMin)}–${lvShort(c.levelMax)}<span class="g-dist"> · ${c.dist} ${L('km', 'км')}</span>`;
const callNames = (c) => (c.partner ? `${esc(shortName(player(c.by)))} + ${esc(shortName(player(c.partner)))}` : esc(player(c.by).name));

// one open game as a row: time block, names, one meta line, Join
export function callCard(s, c, o = {}) {
  const host = player(c.by);
  return `<article class="game">
    <button type="button" class="game-main" data-a="call" data-id="${c.id}" aria-label="${esc(host.name)}, ${esc(dayLabel(c.day))} ${c.time}">
      ${whenBlock(c.day, c.time)}
      <span class="game-info"><b>${callNames(c)}</b><small>${callMeta(c, o)}</small></span>
    </button>
    ${joinPill(s, c)}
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
// a free court as a card: artwork on top, name, "4 free from 12:30", price
export function freeClubCard(s, { c, n, start }) {
  const k = clubKind(c);
  return `<a class="fc" href="#/club/${c.id}">
    <span class="fc-art art art-${k}">${art(k, artPos(c.id))}<span class="glass-chip">${c.dist} ${L('km', 'км')}</span></span>
    <span class="fc-body"><b>${esc(c.name)}</b>
      <small>${L(`${n} free from ${minHM(start)}`, `Свободно ${n} с ${minHM(start)}`)}</small>
      <span class="fc-price"><b class="num">${money(c.price, curOf(c.city))}</b><small>/${t('hour_short')}</small></span></span>
  </a>`;
}

export function teamNames(m, ti) { return m.teams[ti].map((id) => shortName(player(id))).join(' + '); }
export function myOdds(m) {
  const mi = myTeamIdx(m);
  return winOdds(teamRating(m.teams[mi], m.sport), teamRating(m.teams[1 - mi], m.sport));
}
export const ratingsLine = (m, ti) => m.teams[ti].filter(Boolean).map((id) => fmtR(ratingOf(player(id), m.sport))).join(' · ') || L('Waiting for a player', 'Ждём игрока');
// both sides of a match: you on the left (green), the other side on the right (clay)
export function versus(m) {
  const mi = myTeamIdx(m);
  const side = (ti, cls) => `<div class="vs-side ${cls}">${avatarStack(m.teams[ti].map(player), 52)}<b>${esc(teamNames(m, ti))}</b><small class="num">${ratingsLine(m, ti)}</small></div>`;
  return `<div class="vs">${side(mi, 'me')}<span class="vs-mid" aria-hidden="true">${t('vs')}</span>${side(1 - mi, 'opp')}</div>`;
}
export function matchOdds(m) {
  const mi = myTeamIdx(m);
  return oddsBar(myOdds(m), m.teams[mi].length > 1 ? t('you_team') : t('you'), esc(teamNames(m, 1 - mi)));
}
export function matchChatId(m) {
  const s = store.s;
  if (m.chat && s.chats.some((c) => c.id === m.chat)) return m.chat;
  return null;
}
export { avatar };
