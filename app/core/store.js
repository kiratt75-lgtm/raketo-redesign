// Local-only store (localStorage). Selectors, domain logic and actions.
import {
  makeSeed, PLAYERS, CLUBS, CITIES, COMMUNITIES, ACHIEVEMENTS, ME_ID, isoDay, hash, rng,
  tournamentsFor, knockout, groupStage, cityPlayers,
} from './data.js';
import { teamDelta, americanoRounds, vaticanoRound, americanoStandings, liveNew, livePoint, liveResult } from './scoring.js';

const KEY = 'raketo-app-v5';
const subs = new Set();
const notifySubs = new Set();

// The landing page and the app share one language choice.
const LANG_KEY = 'raketo-lang';
function prefLang() {
  try { const l = localStorage.getItem(LANG_KEY); if (l === 'ru' || l === 'en') return l; } catch (e) { /* ignore */ }
  return null;
}
function load() {
  const pref = prefLang();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.v === 4) { if (pref) s.lang = pref; return s; } }
  } catch (e) { /* ignore */ }
  const seed = makeSeed();
  const nav = typeof navigator !== 'undefined' ? String(navigator.language || '').toLowerCase() : '';
  seed.lang = pref || (nav.startsWith('ru') ? 'ru' : 'en');
  return seed;
}
let state = load();
let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }, 60);
}
export const store = {
  get s() { return state; },
  key: KEY,
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  onNotify(fn) { notifySubs.add(fn); },
  update(fn) { fn(state); save(); subs.forEach((f) => f()); },
  reset() {
    const keep = { theme: state.theme, lang: state.lang };
    timers.forEach(clearTimeout); timers.length = 0;
    state = makeSeed();
    Object.assign(state, keep);
    save();
    subs.forEach((f) => f());
  },
};
const timers = [];
function later(ms, fn) { timers.push(setTimeout(() => store.update(fn), ms)); }
const r3 = (n) => Math.round(n * 1000) / 1000;
let uid = Date.now() % 1000000;
const nid = (p) => `${p}${(uid++).toString(36)}`;

function notify(s, type, icon, text, link) {
  const n = { id: nid('n'), type, icon, text, at: Date.now(), read: false, link };
  s.notifications.unshift(n);
  if (s.settings[type] !== false) setTimeout(() => notifySubs.forEach((f) => f(n)), 0);
  return n;
}

// ---------- selectors ----------
export function player(id) {
  if (!id) return null;
  if (id === ME_ID) return { ...state.me, id: ME_ID, isMe: true };
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) return null;
  const o = state.pr[id];
  return o ? { ...p, ratings: { ...p.ratings, ...o } } : p;
}
export const club = (id) => CLUBS.find((c) => c.id === id);
export const city = (id) => CITIES.find((c) => c.id === id);
export const community = (id) => COMMUNITIES.find((c) => c.id === id);
export function ratingOf(p, sport) {
  if (!p) return null;
  if (p.id === ME_ID) return state.me.ratings[sport];
  const o = state.pr[p.id];
  return o && o[sport] != null ? o[sport] : p.ratings[sport];
}
export const ratingById = (id, sport) => ratingOf(player(id), sport);

export function myUpcoming() {
  return state.matches.filter((m) => m.status === 'upcoming').sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}
export function myDone(sport) {
  return state.matches.filter((m) => m.status === 'done' && (!sport || m.sport === sport)).sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
}
export const myTeamIdx = (m) => (m.teams[0].includes(ME_ID) ? 0 : 1);
export function winnerIdx(sets) {
  if (!sets || !sets.length) return null;
  let a = 0, b = 0;
  sets.forEach(([x, y]) => { if (x > y) a++; else if (y > x) b++; });
  if (a === b) return null;
  return a > b ? 0 : 1;
}
export const iWon = (m) => winnerIdx(m.sets) === myTeamIdx(m);
export function winRate(sport) { const d = myDone(sport); return d.length ? d.filter(iWon).length / d.length : 0; }

export function stats(sport) {
  const done = myDone(sport);
  const chron = done.slice().reverse();
  const wins = done.filter(iWon).length;
  let cur = 0; const curW = done.length ? iWon(done[0]) : null;
  for (const m of done) { if (iWon(m) === curW) cur++; else break; }
  let best = 0, run = 0;
  chron.forEach((m) => { run = iWon(m) ? run + 1 : 0; best = Math.max(best, run); });
  const bySurface = {};
  const partners = {}, opps = {};
  let sw = 0, sl = 0, gw = 0, gl = 0;
  done.forEach((m) => {
    const mi = myTeamIdx(m), w = iWon(m);
    const sf = club(m.club).surface;
    bySurface[sf] = bySurface[sf] || { w: 0, l: 0 };
    bySurface[sf][w ? 'w' : 'l']++;
    m.teams[mi].filter((x) => x && x !== ME_ID).forEach((id) => { partners[id] = partners[id] || { id, w: 0, l: 0 }; partners[id][w ? 'w' : 'l']++; });
    m.teams[1 - mi].filter(Boolean).forEach((id) => { opps[id] = opps[id] || { id, w: 0, l: 0 }; opps[id][w ? 'w' : 'l']++; });
    m.sets.forEach(([a, b], i) => {
      const [x, y] = mi === 0 ? [a, b] : [b, a];
      if (x > y) sw++; else sl++;
      const isStb = m.stb && i === m.sets.length - 1;
      if (!isStb) { gw += x; gl += y; }
    });
  });
  const sortRec = (o) => Object.values(o).sort((a, b) => (b.w + b.l) - (a.w + a.l) || b.w - a.w);
  return {
    played: done.length, wins, losses: done.length - wins, winRate: done.length ? wins / done.length : 0,
    cur, curW, best, form: done.slice(0, 10).reverse().map(iWon),
    bySurface, partners: sortRec(partners), opps: sortRec(opps), sets: { w: sw, l: sl }, games: { w: gw, l: gl },
  };
}

export function achievementState() {
  const done = myDone();
  const st = stats();
  const people = new Set(done.flatMap((m) => m.teams.flat()).filter((x) => x && x !== ME_ID));
  const metric = {
    played: done.length,
    bestStreak: st.best,
    early: done.some((m) => m.time < '08:00') ? 1 : 0,
    cities: new Set(done.map((m) => m.city)).size,
    people: people.size,
    threeSetWins: done.filter((m) => iWon(m) && m.sets.length >= (m.sport === 'squash' ? 5 : 3)).length,
    bagels: done.filter((m) => m.sets.some(([a, b]) => (myTeamIdx(m) === 0 ? a === 6 && b === 0 : b === 6 && a === 0))).length,
    tournaments: state.registered.length + state.tours.length,
    padel: done.filter((m) => m.sport === 'padel').length,
    americano: state.americanos.filter((a) => a.status === 'done').length,
    night: done.some((m) => m.time >= '21:00') ? 1 : 0,
  };
  return ACHIEVEMENTS.map((a) => {
    const v = metric[a.metric] || 0;
    return { ...a, value: v, progress: Math.min(1, v / a.goal), unlocked: v >= a.goal };
  });
}

export function leaderboard(cityId, sport, period = 'all') {
  const pool = PLAYERS.filter((p) => (cityId === 'all' || p.city === cityId) && p.ratings[sport] != null).map((p) => player(p.id));
  const rows = pool.map((p) => ({ p, r: ratingOf(p, sport), d: period === 'all' ? null : periodDelta(p.id, sport, period) }));
  if (cityId === 'all' || cityId === state.me.city || cityId === state.city) {
    rows.push({ p: player(ME_ID), r: state.me.ratings[sport], d: period === 'all' ? null : myPeriodDelta(sport, period) });
  }
  const filtered = period === 'all' ? rows : rows.filter((row) => row.p.id === ME_ID || hash(row.p.id + period) % 5 !== 0);
  filtered.sort((a, b) => b.r - a.r);
  return filtered.map((row, i) => ({ ...row, rank: i + 1 }));
}
function periodDelta(id, sport, period) {
  const h = hash(`${id}-${sport}-${period}`);
  const mag = period === 'month' ? 0.04 : 0.12;
  return Math.round((((h % 1000) / 1000) * 2 - 0.8) * mag * 1000) / 1000;
}
function myPeriodDelta(sport, period) {
  const hist = state.history[sport];
  const last = hist[hist.length - 1].r;
  const back = period === 'month' ? 1 : 3;
  return r3(last - hist[Math.max(0, hist.length - 1 - back)].r);
}
export function myRank(sport, cityId = state.city) {
  const row = leaderboard(cityId, sport, 'all').find((r) => r.p.id === ME_ID);
  return row ? row.rank : null;
}
export const monthDelta = (sport) => myPeriodDelta(sport, 'month');

// ---------- rating maths for every player in a match ----------
export function teamRating(ids, sport) {
  const rs = ids.filter(Boolean).map((id) => ratingById(id, sport)).filter((r) => r != null);
  return rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 3;
}
export function ratingPreview(m, sets, winner) {
  const rA = teamRating(m.teams[0], m.sport), rB = teamRating(m.teams[1], m.sport);
  const A = teamDelta(rA, rB, winner === 0 ? 1 : 0, sets);
  const dTeam = [A.d, r3(-A.d)];
  const rows = [];
  m.teams.forEach((team, ti) => team.filter(Boolean).forEach((id) => {
    const before = ratingById(id, m.sport) ?? 3;
    const d = m.rated ? dTeam[ti] : 0;
    rows.push({ id, team: ti, before, d, after: r3(before + d) });
  }));
  return { rows, E: A.E, m: A.m, rA, rB, dTeam };
}
export function pairings(ids, sport) {
  const [a, b, c, d] = ids;
  return [[[a, b], [c, d]], [[a, c], [b, d]], [[a, d], [b, c]]]
    .map(([t1, t2]) => {
      const mine = t1.includes(ME_ID) ? t1 : t2;
      const other = mine === t1 ? t2 : t1;
      const rA = teamRating(mine, sport), rB = teamRating(other, sport);
      return { mine, other, rA, rB, odds: 1 / (1 + Math.pow(10, rB - rA)), gap: Math.abs(rA - rB) };
    })
    .sort((x, y) => x.gap - y.gap);
}
export const winOdds = (rA, rB) => 1 / (1 + Math.pow(10, rB - rA));

export function unreadMessages() { return state.chats.reduce((n, c) => n + (c.unread || 0), 0); }
export function unreadNotifs() { return state.notifications.filter((n) => !n.read).length; }
export function myCalls() { return state.calls.filter((c) => c.by === ME_ID && c.status === 'open'); }
export function pendingApplicants() { return myCalls().reduce((n, c) => n + c.applicants.length, 0); }
export function actionBadge() { return pendingApplicants() + state.battles.filter((b) => b.status === 'incoming').length; }

export function suggestions(sport, cityId, around, exclude = []) {
  return PLAYERS.filter((p) => p.city === cityId && p.ratings[sport] != null && !exclude.includes(p.id))
    .map((p) => player(p.id))
    .map((p) => ({ p, gap: Math.abs(ratingOf(p, sport) - around) }))
    .sort((a, b) => a.gap - b.gap).map((x) => x.p);
}

export function h2h(aId, bId, sport) {
  // real shared matches when one side is me, plus a deterministic older history
  const ms = myDone(sport).filter((m) => {
    const ids = m.teams.flat();
    if (aId === ME_ID) return m.teams[1 - myTeamIdx(m)].includes(bId);
    return ids.includes(aId) && ids.includes(bId);
  });
  const w = aId === ME_ID ? ms.filter(iWon).length : 0;
  const h = Math.abs(hash(`h2h-${[aId, bId].sort().join('|')}-${sport}`));
  const flip = [aId, bId].sort()[0] !== aId;
  let oldW = h % 5, oldL = (h >>> 4) % 5;
  if (flip) [oldW, oldL] = [oldL, oldW];
  return { w: w + oldW, l: ms.length - w + oldL, recent: ms };
}

// ---------- tournaments ----------
export function allTournaments(cityId = state.city, sport = state.sport) {
  return [...tournamentsFor(cityId, sport), ...state.tours.filter((t) => t.city === cityId && t.sport === sport)];
}
export function tournament(id) {
  return allTournaments().find((t) => t.id === id) || state.tours.find((t) => t.id === id) || null;
}
export function tournamentDraw(t) {
  const d = state.draws[t.id];
  if (!d) return null;
  const ps = d.ids.map((id) => player(id)).filter(Boolean);
  const seed = `draw-${t.id}`;
  if (t.kind === 'playoff') return { kind: 'playoff', bracket: knockout(ps.slice(0, 8), t.sport, seed, d.played ? Infinity : 0) };
  if (t.kind === 'groups') {
    const groups = groupStage(ps.slice(0, 8), t.sport, seed, d.played);
    const top = d.played ? [groups[0].table[0].p, groups[1].table[1].p, groups[1].table[0].p, groups[0].table[1].p] : [];
    return { kind: 'groups', groups, bracket: d.played ? knockout([top[0], top[2], top[3], top[1]], t.sport, `${seed}-po`) : knockout([null, null, null, null], t.sport, seed, 0) };
  }
  if (t.kind === 'league') return { kind: 'league', groups: groupStage(ps.slice(0, 6), t.sport, seed, d.played).slice(0, 1) };
  return { kind: 'americano', americano: d.americano };
}

// ---------- courts & slots (30 minute grid) ----------
export const minToHM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function slotTaken(clubId, day, min, court) {
  const idx = Math.floor(min / 30);
  const base = hash(`${clubId}|${day}|${Math.floor(idx / 2)}|${court}`) % 100 < 34;
  return base || state.bookings.some((b) => b.status !== 'cancelled' && b.club === clubId && b.day === day && b.court === court && min >= b.start && min < b.start + b.dur);
}
export function rangeFree(clubId, day, start, dur, court) {
  for (let m = start; m < start + dur; m += 30) if (slotTaken(clubId, day, m, court)) return false;
  return true;
}
export function freeCourts(c, day, start, dur = 60) {
  let n = 0;
  for (let k = 1; k <= c.courts; k++) if (rangeFree(c.id, day, start, dur, k)) n++;
  return n;
}
export function freeNow(c) {
  const d = new Date();
  const m = d.getHours() * 60 + (d.getMinutes() < 30 ? 30 : 60);
  return m < 23 * 60 && freeCourts(c, isoDay(0), m, 60) > 0;
}

// ---------- communities ----------
export function commMembers(cm) {
  const r = rng(`members-${cm.id}`);
  const ps = cityPlayers(cm.city).filter((p) => p.ratings[cm.sport] != null && r() < 0.7).map((p) => player(p.id));
  return state.comms.includes(cm.id) ? [player(ME_ID), ...ps] : ps;
}

// ---------- battles ----------
export function battleProgress(b) {
  const since = myDone(b.sport || null).filter((m) => m.day >= b.start);
  let me = 0;
  if (b.goal === 'matches') me = since.length;
  else if (b.goal === 'wins') me = since.filter(iWon).length;
  else if (b.goal === 'sets') me = since.reduce((n, m) => n + m.sets.filter(([a, c]) => (myTeamIdx(m) === 0 ? a > c : c > a)).length, 0);
  else if (b.goal === 'rating') me = r3(since.filter((m) => m.rated).reduce((n, m) => n + (m.delta || 0), 0));
  return { me, opp: b.oppProgress };
}

// ---------- search ----------
export function search(q) {
  const s = q.trim().toLowerCase();
  if (!s) return null;
  const has = (x) => x.toLowerCase().includes(s);
  const players = PLAYERS.filter((p) => has(p.name)).map((p) => player(p.id)).slice(0, 12);
  const clubs = CLUBS.filter((c) => has(c.name) || has(c.area)).slice(0, 10);
  const tours = ['tennis', 'padel', 'squash'].flatMap((sp) => allTournaments(state.city, sp)).filter((t) => has(t.name.en) || has(t.name.ru));
  const comms = COMMUNITIES.filter((c) => has(c.name.en) || has(c.name.ru));
  return { players, clubs, tours, comms };
}

// ---------- chat helpers ----------
function ensureChat(s, match) {
  let ch = s.chats.find(match.find);
  if (!ch) { ch = { id: nid('ch'), unread: 0, msgs: [], ...match.make }; s.chats.push(ch); }
  return ch;
}

// ---------- actions ----------
export const act = {
  setCity(id) { store.update((s) => { s.city = id; }); },
  setSport(sp) { store.update((s) => { s.sport = sp; }); },
  setTheme(th) { store.update((s) => { s.theme = th; }); },
  setLang(l) { store.update((s) => { s.lang = l; }); try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* ignore */ } },
  toggleSetting(k) { store.update((s) => { s.settings[k] = !s.settings[k]; }); },
  updateMe(patch) { store.update((s) => { Object.assign(s.me, patch); }); },
  setPrivacy(k, v) { store.update((s) => { s.me.privacy[k] = v; }); },
  toggleLink(k) { store.update((s) => { s.me.links[k] = !s.me.links[k]; }); },
  setTestLevel(sport, lvl) { store.update((s) => { s.me.testLevel[sport] = lvl; }); },
  addRecent(q) { store.update((s) => { s.recent = [q, ...s.recent.filter((x) => x !== q)].slice(0, 6); }); },
  clearRecent() { store.update((s) => { s.recent = []; }); },

  completeOnboarding(o) {
    store.update((s) => {
      s.onboarded = true;
      if (o.name && o.name.trim()) s.me.name = o.name.trim().slice(0, 40);
      if (o.sports && o.sports.length) { s.me.sports = o.sports; s.sport = o.sports[0]; }
      if (o.city) { s.city = o.city; s.me.city = o.city; }
      if (o.level) s.me.testLevel[s.sport] = o.level;
      if (o.provider && s.me.links[o.provider] !== undefined) s.me.links[o.provider] = true;
      s.me.provider = o.provider || null;
    });
  },
  skipOnboarding() { store.update((s) => { s.onboarded = true; }); },

  // ----- requests & matches -----
  toggleJoin(callId) {
    let joined = false;
    store.update((s) => {
      const i = s.joined.indexOf(callId);
      if (i >= 0) s.joined.splice(i, 1); else { s.joined.push(callId); joined = true; }
    });
    if (joined) {
      later(3200, (s) => {
        const c = s.calls.find((x) => x.id === callId);
        if (!c || !s.joined.includes(callId) || c.myMatch) return;
        const mid = nid('m');
        const host = [c.by, c.partner].filter(Boolean);
        const teams = c.format === 'doubles' ? [host.length === 2 ? host : [c.by, null], host.length === 2 ? [ME_ID, null] : [ME_ID, null]] : [[c.by], [ME_ID]];
        s.matches.push({ id: mid, sport: c.sport, city: c.city, format: c.format, club: c.club, day: c.day, time: c.time, duration: c.dur || 90, rated: c.rated, teams, status: 'upcoming', sets: [], tbs: [], photos: [], comments: [], likes: 0, levelMin: c.levelMin, levelMax: c.levelMax });
        c.myMatch = mid;
        const host0 = player(c.by);
        notify(s, 'applicants', 'check', { en: `${host0.name} accepted you. The match is in your calendar.`, ru: `${host0.name} принял(а) вашу заявку. Матч добавлен в календарь.` }, `#/match/${mid}`);
      });
    }
    return joined;
  },
  createMatch(d) {
    const id = nid('m');
    let callId = null;
    store.update((s) => {
      const size = d.format === 'singles' ? 1 : 2;
      let teams;
      if (d.pairing) teams = [d.pairing.mine.slice(), d.pairing.other.slice()];
      else {
        const inv = d.invites.slice();
        teams = [[ME_ID], []];
        if (size === 2) teams[0].push(inv.shift() || null);
        while (teams[1].length < size) teams[1].push(inv.shift() || null);
      }
      const missing = teams.flat().filter((x) => !x).length;
      const chat = { id: nid('ch'), kind: 'match', match: id, unread: 0, msgs: [{ by: 'system', text: { en: 'Match chat created. Say hi to your players!', ru: 'Чат матча создан. Поздоровайтесь с игроками!' }, at: Date.now() }] };
      s.chats.push(chat);
      const m = {
        id, sport: d.sport, city: s.city, format: d.format, club: d.club, day: d.day, time: d.time, duration: d.duration,
        rated: d.rated, teams, status: 'upcoming', sets: [], tbs: [], photos: [], comments: [], likes: 0, video: null, review: null,
        levelMin: d.levelMin, levelMax: d.levelMax, open: missing > 0, created: true, chat: chat.id,
      };
      s.matches.push(m);
      if (missing > 0) {
        callId = nid('c');
        m.call = callId;
        const c = club(d.club);
        s.calls.unshift({
          id: callId, city: s.city, sport: d.sport, by: ME_ID, partner: size === 2 ? teams[0][1] : null, format: d.format, rated: d.rated, needed: missing,
          club: d.club, dist: c.dist, booked: !!d.book, day: d.day, time: d.time, dur: d.duration, levelMin: d.levelMin, levelMax: d.levelMax,
          interested: [], applicants: [], comments: 0, status: 'open', match: id,
        });
      }
      if (d.book && d.court) {
        const c = club(d.club);
        const hours = d.duration / 60;
        const ids = teams.flat().filter(Boolean);
        const total = Math.round(c.price * hours);
        const per = Math.round(total / Math.max(1, size * 2));
        bookInto(s, { club: d.club, day: d.day, start: hmToMin(d.time), dur: d.duration, court: d.court, price: total, match: id,
          split: d.split ? [ME_ID, ...ids.filter((x) => x !== ME_ID)].map((pid, i) => ({ id: pid, amount: per, paid: i === 0 })) : null });
      }
      notify(s, 'matches', 'calendar', { en: missing ? 'Match created. Your open call is live.' : 'Match created. Invites sent to your players.', ru: missing ? 'Матч создан. Открытый запрос опубликован.' : 'Матч создан. Приглашения отправлены.' }, `#/match/${id}`);
      d.invites.forEach((pid, i) => {
        later(2600 + i * 1700, (s2) => {
          const p = player(pid);
          notify(s2, 'matches', 'check', { en: `${p.name} accepted your invite`, ru: `${p.name} принял(а) приглашение` }, `#/match/${id}`);
          const ch = s2.chats.find((x) => x.id === chat.id);
          if (ch) { ch.msgs.push({ by: pid, text: { en: 'In! See you on court 💪', ru: 'Я в деле! До встречи на корте 💪' }, at: Date.now() }); ch.unread = (ch.unread || 0) + 1; }
        });
      });
    });
    if (callId) act.simulateApplicants(callId, 2);
    return id;
  },
  simulateApplicants(callId, n = 2) {
    for (let k = 0; k < n; k++) {
      later(3000 + k * 4200, (s) => {
        const c = s.calls.find((x) => x.id === callId);
        if (!c || c.status !== 'open') return;
        const m = s.matches.find((x) => x.id === c.match);
        const taken = new Set([...(m ? m.teams.flat() : []), ...c.applicants.map((a) => a.id), ...(c.declined || [])]);
        const mid = (c.levelMin + c.levelMax) / 2;
        const cand = suggestions(c.sport, c.city, mid, [...taken].filter(Boolean)).find((p) => !taken.has(p.id));
        if (!cand) return;
        c.applicants.push({ id: cand.id, at: Date.now() });
        notify(s, 'applicants', 'hand', { en: `${cand.name} wants to join your ${c.sport} match`, ru: `${cand.name} хочет присоединиться к вашему матчу` }, `#/match/${c.match}`);
      });
    }
  },
  acceptApplicant(callId, pid) {
    store.update((s) => {
      const c = s.calls.find((x) => x.id === callId);
      if (!c) return;
      c.applicants = c.applicants.filter((a) => a.id !== pid);
      const m = s.matches.find((x) => x.id === c.match);
      if (m) {
        const order = [1, 0];
        let placed = false;
        order.forEach((ti) => { if (placed) return; const k = m.teams[ti].indexOf(null); if (k >= 0) { m.teams[ti][k] = pid; placed = true; } });
        const left = m.teams.flat().filter((x) => !x).length;
        c.needed = left;
        if (!left) { c.status = 'full'; m.open = false; c.applicants = []; }
        const ch = m.chat ? s.chats.find((x) => x.id === m.chat) : null;
        if (ch) { ch.msgs.push({ by: pid, text: { en: 'Thanks for having me! See you there', ru: 'Спасибо, что взяли! До встречи' }, at: Date.now() }); ch.unread = (ch.unread || 0) + 1; }
      }
    });
  },
  declineApplicant(callId, pid) {
    store.update((s) => {
      const c = s.calls.find((x) => x.id === callId);
      if (!c) return;
      c.applicants = c.applicants.filter((a) => a.id !== pid);
      c.declined = [...(c.declined || []), pid];
    });
    act.simulateApplicants(callId, 1);
  },
  cancelMatch(id) {
    store.update((s) => {
      const m = s.matches.find((x) => x.id === id);
      if (!m) return;
      s.matches = s.matches.filter((x) => x.id !== id);
      s.calls.forEach((c) => { if (c.match === id) c.status = 'closed'; });
      s.bookings.forEach((b) => { if (b.match === id) b.status = 'cancelled'; });
    });
  },

  saveScore(matchId, res) {
    let out = null;
    const before = new Set(achievementState().filter((a) => a.unlocked).map((a) => a.id));
    store.update((s) => {
      const m = s.matches.find((x) => x.id === matchId);
      if (!m) return;
      m.sets = res.sets.map((x) => x.slice());
      m.tbs = res.tbs || m.sets.map(() => null);
      m.stb = !!res.stb;
      if (res.video) m.video = res.video;
      if (res.review) m.review = res.review;
      if (m.day > isoDay(0)) m.day = isoDay(0);
      m.status = 'done';
      const w = winnerIdx(m.sets);
      const pv = ratingPreview(m, m.sets, w);
      const mi = myTeamIdx(m);
      m.deltas = {};
      pv.rows.forEach((row) => { m.deltas[row.id] = row.d; });
      m.delta = m.rated ? pv.dTeam[mi] : 0;
      if (res.comment) m.comments.push({ by: ME_ID, text: res.comment, at: Date.now() });
      if (res.photo) m.photos.push({ art: 1 + Math.floor(Math.random() * 4) });
      if (m.rated) {
        pv.rows.forEach((row) => {
          if (row.id === ME_ID) {
            s.me.ratings[m.sport] = row.after;
            s.me.peak[m.sport] = Math.max(s.me.peak[m.sport], row.after);
            const h = s.history[m.sport];
            h[h.length - 1] = { ...h[h.length - 1], r: row.after };
          } else {
            s.pr[row.id] = { ...(s.pr[row.id] || {}), [m.sport]: row.after };
          }
        });
      }
      const won = w === mi;
      const opp = m.teams[1 - mi].find(Boolean);
      const flipSets = (arr) => arr.map(([a, b]) => [b, a]);
      const mySets = mi === 0 ? m.sets : flipSets(m.sets);
      s.feed.unshift({ id: nid('f'), city: s.city, type: 'result', sport: m.sport, a: won ? ME_ID : opp || ME_ID, b: won ? opp || ME_ID : ME_ID, sets: won ? mySets : flipSets(mySets), club: m.club, delta: Math.abs(m.delta || 0.01), at: Date.now(), likes: 0, comments: 0, match: m.id });
      if (m.rated) notify(s, 'rating', 'trending', { en: `Rating updated: ${m.delta >= 0 ? '+' : ''}${m.delta.toFixed(3)} in ${m.sport}`, ru: `Рейтинг обновлён: ${m.delta >= 0 ? '+' : ''}${m.delta.toFixed(3)}` }, '#/stats');
      out = { won, delta: m.delta, rows: pv.rows };
    });
    const after = achievementState().filter((a) => a.unlocked && !before.has(a.id));
    if (after.length) store.update((s) => { after.forEach((a) => notify(s, 'rating', 'award', { en: `Achievement unlocked: ${a.name.en}`, ru: `Новое достижение: ${a.name.ru}` }, '#/achievements')); });
    return out;
  },
  addComment(matchId, text) { store.update((s) => { const m = s.matches.find((x) => x.id === matchId); if (m) m.comments.push({ by: ME_ID, text, at: Date.now() }); }); },
  addFeedComment(fid, text) { store.update((s) => { s.fcomments = s.fcomments || {}; (s.fcomments[fid] = s.fcomments[fid] || []).push({ by: ME_ID, text, at: Date.now() }); }); },
  addPhoto(matchId) { store.update((s) => { const m = s.matches.find((x) => x.id === matchId); if (m) m.photos.push({ art: 1 + Math.floor(Math.random() * 6) }); }); },
  setVideo(matchId, url) { store.update((s) => { const m = s.matches.find((x) => x.id === matchId); if (m) m.video = url; }); },
  setReview(matchId, review) { store.update((s) => { const m = s.matches.find((x) => x.id === matchId); if (m) m.review = review; }); },
  likeMatch(matchId) { store.update((s) => { const k = `m:${matchId}`; const i = s.liked.indexOf(k); if (i >= 0) s.liked.splice(i, 1); else s.liked.push(k); }); },
  toggleLike(id) { store.update((s) => { const i = s.liked.indexOf(id); if (i >= 0) s.liked.splice(i, 1); else s.liked.push(id); }); },

  // ----- live scoring -----
  liveStart(matchId, opts) {
    store.update((s) => {
      const m = s.matches.find((x) => x.id === matchId);
      s.lives = s.lives || {};
      s.lives[matchId] = { states: [liveNew(m.sport, opts)], opts };
    });
  },
  livePoint(matchId, side) {
    store.update((s) => { const L = s.lives[matchId]; if (!L) return; const cur = L.states[L.states.length - 1]; if (cur.done) return; L.states.push(livePoint(cur, side)); if (L.states.length > 600) L.states.splice(1, 1); });
  },
  liveUndo(matchId) { store.update((s) => { const L = s.lives[matchId]; if (L && L.states.length > 1) L.states.pop(); }); },
  liveDiscard(matchId) { store.update((s) => { if (s.lives) delete s.lives[matchId]; }); },
  liveSave(matchId) {
    const L = state.lives && state.lives[matchId];
    if (!L) return null;
    const st = L.states[L.states.length - 1];
    const res = act.saveScore(matchId, liveResult(st));
    store.update((s) => { delete s.lives[matchId]; });
    return res;
  },

  // ----- Americano / Vaticano -----
  createAmericano(d) {
    const id = nid('am');
    store.update((s) => {
      const players = d.players.slice();
      const rounds = d.kind === 'vaticano' ? americanoRounds(players, 1, id) : americanoRounds(players, players.length % 4 === 0 ? players.length - 1 : players.length, id);
      s.americanos.unshift({ id, kind: d.kind, sport: d.sport, city: s.city, club: d.club, day: d.day, time: d.time, points: d.points, players, rounds, status: 'live', created: Date.now() });
      notify(s, 'matches', 'refresh', { en: `${d.kind === 'vaticano' ? 'Vaticano' : 'Americano'} created: ${players.length} players`, ru: `${d.kind === 'vaticano' ? 'Ватикано' : 'Американо'} создан: игроков ${players.length}` }, `#/americano/${id}`);
    });
    return id;
  },
  amScore(id, ri, mi, sa) {
    store.update((s) => {
      const a = s.americanos.find((x) => x.id === id);
      const m = a && a.rounds[ri] && a.rounds[ri].matches[mi];
      if (!m) return;
      if (sa == null) { m.sa = null; m.sb = null; return; }
      m.sa = Math.max(0, Math.min(a.points, sa)); m.sb = a.points - m.sa;
    });
  },
  amAddRound(id) {
    store.update((s) => {
      const a = s.americanos.find((x) => x.id === id);
      if (!a) return;
      if (a.kind === 'vaticano') a.rounds.push(vaticanoRound(a));
      else a.rounds.push(...americanoRounds(a.players, 1, a.id, a.rounds));
    });
  },
  amFinish(id) {
    store.update((s) => {
      const a = s.americanos.find((x) => x.id === id);
      if (!a) return;
      a.status = 'done';
      const st = americanoStandings(a);
      const win = player(st[0].id);
      notify(s, 'matches', 'trophy', { en: `${a.kind === 'vaticano' ? 'Vaticano' : 'Americano'} finished. Winner: ${win.id === ME_ID ? 'you!' : win.name}`, ru: `${a.kind === 'vaticano' ? 'Ватикано' : 'Американо'} завершён. Победитель: ${win.id === ME_ID ? 'вы!' : win.name}` }, `#/americano/${id}`);
      s.feed.unshift({ id: nid('f'), city: s.city, type: 'americano', sport: a.sport, a: st[0].id, am: a.id, club: a.club, at: Date.now(), likes: 0, comments: 0, pts: st[0].pts });
    });
  },
  amDelete(id) { store.update((s) => { s.americanos = s.americanos.filter((x) => x.id !== id); }); },

  // ----- bookings -----
  book(b) { let id; store.update((s) => { id = bookInto(s, b); }); return id; },
  cancelBooking(id) {
    store.update((s) => {
      const b = s.bookings.find((x) => x.id === id);
      if (!b) return;
      b.status = 'cancelled';
      notify(s, 'bookings', 'x', { en: `Booking cancelled at ${club(b.club).name}. Refund on its way.`, ru: `Бронь в ${club(b.club).name} отменена. Возврат в пути.` }, '#/bookings');
    });
  },
  remindSplit(id) {
    const b = state.bookings.find((x) => x.id === id);
    if (!b || !b.split) return;
    b.split.filter((x) => !x.paid).forEach((x, i) => later(1500 + i * 1500, (s) => {
      const bb = s.bookings.find((y) => y.id === id);
      const row = bb && bb.split.find((y) => y.id === x.id);
      if (!row || row.paid) return;
      row.paid = true;
      notify(s, 'bookings', 'wallet', { en: `${player(x.id).name} paid their share`, ru: `${player(x.id).name} оплатил(а) свою долю` }, '#/bookings');
    }));
  },

  // ----- messages -----
  sendMessage(chatId, text) {
    store.update((s) => { const c = s.chats.find((x) => x.id === chatId); if (!c) return; c.msgs.push({ by: ME_ID, text, at: Date.now() }); s.typing = chatId; });
  },
  receiveReply(chatId) {
    store.update((s) => {
      const c = s.chats.find((x) => x.id === chatId);
      s.typing = null;
      if (!c) return;
      const pool = [
        { en: 'Sounds good! 👍', ru: 'Звучит отлично! 👍' },
        { en: 'Deal. See you on court', ru: 'Договорились. Увидимся на корте' },
        { en: 'Haha, you are on 🎾', ru: 'Ха, принято 🎾' },
        { en: 'Let me check my schedule and get back to you', ru: 'Проверю расписание и отпишусь' },
        { en: 'Perfect, I will be there 10 minutes early', ru: 'Отлично, буду минут за 10' },
      ];
      let by = c.with;
      if (c.kind === 'club') by = 'club';
      if (c.kind === 'community' || c.kind === 'match') {
        const ids = c.kind === 'match' ? (s.matches.find((m) => m.id === c.match)?.teams.flat() || []) : commMembers(community(c.comm)).map((p) => p.id);
        const others = ids.filter((x) => x && x !== ME_ID);
        by = others[c.msgs.length % Math.max(1, others.length)] || cityPlayers(s.city)[0].id;
      }
      c.msgs.push({ by, text: pool[c.msgs.length % pool.length], at: Date.now() });
    });
  },
  readChat(chatId) { const c = state.chats.find((x) => x.id === chatId); if (c && c.unread) store.update(() => { c.unread = 0; }); },
  directChat(pid) { let id; store.update((s) => { id = ensureChat(s, { find: (x) => x.kind === 'direct' && x.with === pid, make: { kind: 'direct', with: pid } }).id; }); return id; },
  matchChat(mid) {
    let id;
    store.update((s) => {
      const m = s.matches.find((x) => x.id === mid);
      const ch = ensureChat(s, { find: (x) => x.kind === 'match' && x.match === mid, make: { kind: 'match', match: mid, msgs: [{ by: 'system', text: { en: 'Match chat created', ru: 'Чат матча создан' }, at: Date.now() }] } });
      if (m) m.chat = ch.id;
      id = ch.id;
    });
    return id;
  },
  commChat(cid) {
    let id;
    store.update((s) => {
      const cm = community(cid);
      id = ensureChat(s, { find: (x) => x.kind === 'community' && x.comm === cid, make: { kind: 'community', comm: cid, msgs: [
        { by: commMembers(cm)[1]?.id || 'system', text: { en: 'Welcome to the community! Post here if you need a partner.', ru: 'Добро пожаловать! Пишите сюда, если ищете партнёра.' }, at: Date.now() - 50 * 60e3 },
      ] } }).id;
    });
    return id;
  },
  readNotif(id) { store.update((s) => { const n = s.notifications.find((x) => x.id === id); if (n) n.read = true; }); },
  readAllNotifs() { store.update((s) => { s.notifications.forEach((n) => { n.read = true; }); }); },
  clearNotifs() { store.update((s) => { s.notifications = []; }); },

  // ----- communities -----
  toggleComm(id) {
    let joined = false;
    store.update((s) => { const i = s.comms.indexOf(id); if (i >= 0) s.comms.splice(i, 1); else { s.comms.push(id); joined = true; } });
    return joined;
  },

  // ----- tournaments -----
  toggleRegister(tid) {
    let reg = false;
    store.update((s) => { const i = s.registered.indexOf(tid); if (i >= 0) s.registered.splice(i, 1); else { s.registered.push(tid); reg = true; } });
    return reg;
  },
  createTournament(d) {
    const id = nid('t');
    store.update((s) => {
      s.tours.unshift({ id, kind: d.kind, status: 'registration', city: s.city, sport: d.sport, name: { en: d.name, ru: d.name }, players: 1, cap: d.cap, day: d.day, endDay: d.endDay, time: '10:00', fee: d.fee, feeAbs: true, divisions: d.divisions, mine: true });
      s.registered.push(id);
      notify(s, 'tournaments', 'trophy', { en: `Tournament "${d.name}" created. Registration is open.`, ru: `Турнир «${d.name}» создан. Регистрация открыта.` }, `#/tournament/${id}`);
    });
    // simulated sign ups
    [2500, 5000, 8000].forEach((ms, i) => later(ms, (s) => { const t = s.tours.find((x) => x.id === id); if (t && t.status === 'registration') t.players = Math.min(t.cap, t.players + 2 + i); }));
    return id;
  },
  drawTournament(id) {
    store.update((s) => {
      const t = s.tours.find((x) => x.id === id);
      if (!t) return;
      const ps = cityPlayers(t.city).filter((p) => p.ratings[t.sport] != null).sort((a, b) => b.ratings[t.sport] - a.ratings[t.sport]);
      const need = t.kind === 'league' ? 6 : 8;
      const ids = [ME_ID, ...ps.slice(0, need - 1).map((p) => p.id)].sort((a, b) => ratingById(b, t.sport) - ratingById(a, t.sport));
      t.status = 'live';
      t.players = Math.max(t.players, ids.length);
      let americano = null;
      if (t.kind === 'americano') americano = act.createAmericanoInline(s, { kind: 'americano', sport: t.sport, club: CLUBS.find((c) => c.city === t.city && c.sports.includes(t.sport))?.id, day: t.day, time: '19:00', points: 24, players: ids });
      s.draws[id] = { ids, played: false, americano };
    });
  },
  createAmericanoInline(s, d) {
    const id = nid('am');
    const rounds = americanoRounds(d.players, d.players.length - 1, id);
    s.americanos.unshift({ id, kind: d.kind, sport: d.sport, city: s.city, club: d.club, day: d.day, time: d.time, points: d.points, players: d.players, rounds, status: 'live', created: Date.now() });
    return id;
  },
  playTournament(id) { store.update((s) => { if (s.draws[id]) s.draws[id].played = true; const t = s.tours.find((x) => x.id === id); if (t) t.status = 'done'; }); },
  deleteTournament(id) { store.update((s) => { s.tours = s.tours.filter((x) => x.id !== id); delete s.draws[id]; s.registered = s.registered.filter((x) => x !== id); }); },

  // ----- battles -----
  createBattle(d) {
    const id = nid('bt');
    store.update((s) => { s.battles.unshift({ id, opp: d.opp, goal: d.goal, target: d.target, sport: d.sport, start: isoDay(0), end: isoDay(d.days), oppProgress: 0, status: 'pending' }); });
    later(2800, (s) => {
      const b = s.battles.find((x) => x.id === id);
      if (!b || b.status !== 'pending') return;
      b.status = 'active';
      notify(s, 'battles', 'versus', { en: `${player(b.opp).name} accepted your battle`, ru: `${player(b.opp).name} принял(а) ваш батл` }, '#/achievements');
    });
    later(9000, (s) => { const b = s.battles.find((x) => x.id === id); if (b && b.status === 'active') b.oppProgress += 1; });
    return id;
  },
  answerBattle(id, accept) {
    store.update((s) => {
      const b = s.battles.find((x) => x.id === id);
      if (!b) return;
      if (accept) b.status = 'active'; else s.battles = s.battles.filter((x) => x.id !== id);
    });
  },

  // ----- premium (simulated, no payment) -----
  buyPremium(plan) {
    store.update((s) => {
      const days = plan === 'year' ? 365 : 30;
      s.me.premium = { plan, since: Date.now(), until: Date.now() + days * 864e5 };
      notify(s, 'rating', 'star', { en: 'Premium is active. Thank you for the support!', ru: 'Премиум активен. Спасибо за поддержку!' }, '#/premium');
    });
  },
  cancelPremium() { store.update((s) => { s.me.premium = null; }); },
  coffee(tier) { store.update((s) => { s.supported.push({ tier, at: Date.now() }); }); },
};

function hmToMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
export { hmToMin };

function bookInto(s, b) {
  const id = nid('b');
  s.bookings.push({ id, status: 'active', created: Date.now(), ...b });
  const c = club(b.club);
  const chat = ensureChat(s, { find: (x) => x.kind === 'club' && x.club === b.club, make: { kind: 'club', club: b.club } });
  const t1 = minToHM(b.start), t2 = minToHM(b.start + b.dur);
  const dd = new Date(`${b.day}T12:00:00`);
  const dEn = dd.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const dRu = dd.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
  chat.msgs.push({ by: 'club', text: { en: `Booking confirmed: Court ${b.court}, ${dEn}, ${t1} to ${t2}. See you on court!`, ru: `Бронь подтверждена: корт ${b.court}, ${dRu}, ${t1}–${t2}. До встречи на корте!` }, at: Date.now() });
  chat.unread = (chat.unread || 0) + 1;
  notify(s, 'bookings', 'check', { en: `Court booked at ${c.name}`, ru: `Корт забронирован: ${c.name}` }, '#/bookings');
  if (b.split) {
    b.split.filter((x) => !x.paid).forEach((x, i) => {
      later(4000 + i * 3500, (s2) => {
        const bb = s2.bookings.find((y) => y.id === id);
        const row = bb && bb.split && bb.split.find((y) => y.id === x.id);
        if (!row || row.paid || bb.status === 'cancelled') return;
        if (i === 1) return; // one player stays unpaid so "Remind" has something to do
        row.paid = true;
        notify(s2, 'bookings', 'wallet', { en: `${player(x.id).name} paid their share`, ru: `${player(x.id).name} оплатил(а) свою долю` }, '#/bookings');
      });
    });
  }
  return id;
}

// resume simulations for open calls after a reload
export function resumeSimulations() {
  state.calls.filter((c) => c.by === ME_ID && c.status === 'open' && c.applicants.length < 1).forEach((c) => act.simulateApplicants(c.id, 1));
}
export { americanoStandings };
