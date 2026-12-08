// Pure match logic, no DOM and no store: set validation, live point-by-point scoring,
// Americano / Vaticano scheduling and Elo-like rating updates.

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------------------
// Set validation
// A set is { a, b, ta?, tb? } where ta/tb are tiebreak points for a 7-6 set.
// Tennis and padel: best of 3, optional super tiebreak (to 10) instead of a third set.
// Squash: games to 11, win by 2, best of 5 (or best of 3).
// ---------------------------------------------------------------------------
export function setsToWin(sport, bestOf) {
  if (sport === 'squash') return bestOf === 3 ? 2 : 3;
  return 2;
}

export function checkSet(sport, set, isSuper) {
  const a = Number(set.a) || 0, b = Number(set.b) || 0;
  const hi = Math.max(a, b), lo = Math.min(a, b);
  if (a === 0 && b === 0) return 'empty';
  if (sport === 'squash') {
    if (hi < 11) return 'unfinished';
    if (hi === 11 && lo <= 9) return null;
    if (hi > 11 && hi - lo === 2) return null;
    return hi - lo < 2 ? 'unfinished' : 'invalid_game';
  }
  if (isSuper) {
    if (hi < 10 || hi - lo < 2) return 'unfinished_stb';
    if (hi > 10 && hi - lo !== 2) return 'invalid_stb';
    return null;
  }
  if (hi === 6 && lo <= 4) return null;
  if (hi === 7 && lo === 5) return null;
  if (hi === 7 && lo === 6) {
    if (set.ta == null && set.tb == null) return null; // tiebreak points are optional
    const tw = a > b ? set.ta : set.tb, tl = a > b ? set.tb : set.ta;
    if (tw == null || tl == null) return 'tb_missing';
    if (tw < 7 || tw - tl < 2 || (tw > 7 && tw - tl !== 2)) return 'tb_invalid';
    return null;
  }
  if (hi > 7 || (hi === 7 && lo < 5)) return 'invalid_set';
  return 'unfinished';
}

// returns { ok, winner, errors:[{i, code}], wa, wb }
export function checkMatch(sport, sets, opts = {}) {
  const need = setsToWin(sport, opts.bestOf);
  const errors = [];
  let wa = 0, wb = 0, winner = null;
  sets.forEach((s, i) => {
    if (winner != null) { errors.push({ i, code: 'after_end' }); return; }
    const isSuper = sport !== 'squash' && !!opts.superTb && i === 2;
    const e = checkSet(sport, s, isSuper);
    if (e) { errors.push({ i, code: e }); return; }
    if (s.a > s.b) wa++; else wb++;
    if (wa === need) winner = 0; else if (wb === need) winner = 1;
  });
  if (!errors.length && winner == null) errors.push({ i: sets.length, code: 'need_more' });
  return { ok: !errors.length && winner != null, winner: errors.length ? null : winner, errors, wa, wb };
}

// "6-4 7-6(5) [10-8]" from team 0 perspective (or flipped)
export function formatScore(sets, tbs = [], stb = false, flip = false) {
  return sets.map((s, i) => {
    const [x, y] = flip ? [s[1], s[0]] : [s[0], s[1]];
    const isStb = stb && i === sets.length - 1;
    if (isStb) return `[${x}-${y}]`;
    const tb = tbs && tbs[i];
    if (tb && Math.max(x, y) === 7 && Math.min(x, y) === 6) return `${x}-${y}(${Math.min(tb[0], tb[1])})`;
    return `${x}-${y}`;
  }).join(' ');
}

// ---------------------------------------------------------------------------
// Live scoring engine: one immutable state per point, so undo is a stack pop.
// ---------------------------------------------------------------------------
export function liveNew(sport, opts = {}) {
  return {
    sport, superTb: !!opts.superTb && sport !== 'squash', golden: !!opts.golden && sport !== 'squash',
    bestOf: sport === 'squash' ? (opts.bestOf || 5) : 3,
    sets: [], tbs: [], games: [0, 0], pts: [0, 0], tb: false, stb: false, stbUsed: false,
    server: opts.server || 0, tbFirst: 0, done: false, winner: null, n: 0,
  };
}
const won = (st, side) => st.sets.filter((s) => s[side] > s[1 - side]).length;
function endCheck(st) {
  const need = setsToWin(st.sport, st.bestOf);
  if (won(st, 0) >= need) { st.done = true; st.winner = 0; }
  else if (won(st, 1) >= need) { st.done = true; st.winner = 1; }
}
function startSetCheck(st) {
  if (!st.done && st.superTb && st.sets.length === 2 && won(st, 0) === 1 && won(st, 1) === 1) {
    st.tb = true; st.stb = true; st.tbFirst = st.server; st.pts = [0, 0];
  }
}
export function livePoint(prev, side) {
  const st = clone(prev);
  if (st.done) return st;
  st.n++;
  const o = 1 - side;
  if (st.sport === 'squash') {
    st.pts[side]++;
    st.server = side; // rally scoring: the rally winner serves
    const p = st.pts[side], q = st.pts[o];
    if (p >= 11 && p - q >= 2) {
      st.sets.push(side === 0 ? [p, q] : [q, p]); st.tbs.push(null); st.pts = [0, 0];
      endCheck(st);
    }
    return st;
  }
  if (st.tb) {
    st.pts[side]++;
    const target = st.stb ? 10 : 7;
    const p = st.pts[side], q = st.pts[o];
    const k = st.pts[0] + st.pts[1];
    st.server = Math.floor((k + 1) / 2) % 2 === 0 ? st.tbFirst : 1 - st.tbFirst;
    if (p >= target && p - q >= 2) {
      if (st.stb) { st.sets.push(side === 0 ? [p, q] : [q, p]); st.tbs.push(null); st.stbUsed = true; }
      else { st.sets.push(side === 0 ? [7, 6] : [6, 7]); st.tbs.push(side === 0 ? [p, q] : [q, p]); }
      st.games = [0, 0]; st.pts = [0, 0]; st.tb = false; st.stb = false;
      st.server = 1 - st.tbFirst;
      endCheck(st); startSetCheck(st);
    }
    return st;
  }
  const before = st.pts.slice();
  st.pts[side]++;
  const p = st.pts[side], q = st.pts[o];
  const gameWon = (p >= 4 && p - q >= 2) || (st.golden && before[0] === 3 && before[1] === 3);
  if (!gameWon) return st;
  st.pts = [0, 0];
  st.games[side]++;
  st.server = 1 - st.server;
  const g = st.games[side], h = st.games[o];
  if ((g >= 6 && g - h >= 2) || g === 7) {
    st.sets.push(side === 0 ? [st.games[0], st.games[1]] : [st.games[0], st.games[1]]);
    st.tbs.push(null);
    st.games = [0, 0];
    endCheck(st); startSetCheck(st);
  } else if (g === 6 && h === 6) {
    st.tb = true; st.tbFirst = st.server;
  }
  return st;
}
// what to show on the big buttons
export function livePointLabel(st, side) {
  if (st.sport === 'squash' || st.tb) return String(st.pts[side]);
  const [a, b] = [st.pts[side], st.pts[1 - side]];
  if (a >= 3 && b >= 3) {
    if (a === b) return '40';
    return a > b ? 'AD' : '40';
  }
  return ['0', '15', '30', '40'][Math.min(a, 3)];
}
export function liveCallout(st) {
  if (st.done) return 'match';
  if (st.sport === 'squash') {
    const [a, b] = st.pts;
    if ((a >= 10 || b >= 10) && Math.abs(a - b) >= 1 && Math.max(a, b) >= 10) return 'game_point';
    return null;
  }
  if (st.stb) return 'super_tb';
  if (st.tb) return 'tiebreak';
  const [a, b] = st.pts;
  if (a >= 3 && b >= 3) return a === b ? (st.golden ? 'golden' : 'deuce') : 'advantage';
  return null;
}
// convert a finished live state into a stored result
export function liveResult(st) {
  return { sets: st.sets.map((s) => s.slice()), tbs: st.tbs.slice(), stb: st.stbUsed };
}

// ---------------------------------------------------------------------------
// Americano: fixed partners rotation. Greedy with many seeded shuffles per round,
// minimising repeated partners first, repeated opponents second, and spreading byes.
// ---------------------------------------------------------------------------
const pk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function americanoRounds(ids, rounds, seed = 'x', prev = []) {
  const n = ids.length;
  const courts = Math.floor(n / 4);
  const r = mulberry(hashStr(`${seed}-${prev.length}`));
  const partner = {}, opp = {}, byes = {};
  ids.forEach((id) => { byes[id] = 0; });
  const count = (rd) => {
    rd.bye.forEach((id) => { byes[id] = (byes[id] || 0) + 1; });
    rd.matches.forEach((m) => {
      partner[pk(m.a[0], m.a[1])] = (partner[pk(m.a[0], m.a[1])] || 0) + 1;
      partner[pk(m.b[0], m.b[1])] = (partner[pk(m.b[0], m.b[1])] || 0) + 1;
      m.a.forEach((x) => m.b.forEach((y) => { opp[pk(x, y)] = (opp[pk(x, y)] || 0) + 1; }));
    });
  };
  prev.forEach(count);
  const out = [];
  for (let ri = 0; ri < rounds; ri++) {
    const sitN = n - courts * 4;
    const lastBye = new Set((out[out.length - 1] || prev[prev.length - 1] || { bye: [] }).bye);
    const order = ids.slice().map((id) => ({ id, k: byes[id] * 10 + (lastBye.has(id) ? 5 : 0) + r() })).sort((x, y) => x.k - y.k).map((x) => x.id);
    const bye = order.slice(0, sitN);
    const playing = ids.filter((id) => !bye.includes(id));
    let best = null, bestScore = Infinity;
    for (let tries = 0; tries < 400; tries++) {
      const sh = playing.slice();
      for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
      let score = 0;
      const matches = [];
      for (let c = 0; c < courts; c++) {
        const [p1, p2, p3, p4] = sh.slice(c * 4, c * 4 + 4);
        const splits = [[[p1, p2], [p3, p4]], [[p1, p3], [p2, p4]], [[p1, p4], [p2, p3]]];
        let bs = null, bsc = Infinity;
        splits.forEach(([a, b]) => {
          const s = (partner[pk(a[0], a[1])] || 0) * 10 + (partner[pk(b[0], b[1])] || 0) * 10 +
            a.reduce((acc, x) => acc + b.reduce((acc2, y) => acc2 + (opp[pk(x, y)] || 0), 0), 0);
          if (s < bsc) { bsc = s; bs = { a, b }; }
        });
        score += bsc;
        matches.push({ court: c + 1, a: bs.a, b: bs.b, sa: null, sb: null });
      }
      if (score < bestScore) { bestScore = score; best = matches; if (score === 0) break; }
    }
    const rd = { matches: best, bye };
    count(rd);
    out.push(rd);
  }
  return out;
}

export function americanoStandings(session) {
  const rows = {};
  session.players.forEach((id) => { rows[id] = { id, pts: 0, played: 0, won: 0, diff: 0 }; });
  session.rounds.forEach((rd) => rd.matches.forEach((m) => {
    if (m.sa == null || m.sb == null) return;
    const add = (team, mine, theirs) => team.forEach((id) => {
      const row = rows[id]; if (!row) return;
      row.pts += mine; row.played++; row.diff += mine - theirs; if (mine > theirs) row.won++;
    });
    add(m.a, m.sa, m.sb); add(m.b, m.sb, m.sa);
  }));
  return Object.values(rows).sort((x, y) => y.pts - x.pts || y.diff - x.diff || y.won - x.won || x.id.localeCompare(y.id))
    .map((row, i) => ({ ...row, rank: i + 1 }));
}

// Vaticano (Americano variant used in this concept): every new round is drawn from the live
// leaderboard. Players of similar rank share a court and split as 1+4 vs 2+3.
export function vaticanoRound(session) {
  const st = americanoStandings(session);
  const n = st.length;
  const courts = Math.floor(n / 4);
  const byes = {};
  session.players.forEach((id) => { byes[id] = 0; });
  session.rounds.forEach((rd) => rd.bye.forEach((id) => { byes[id]++; }));
  const sitN = n - courts * 4;
  const bye = st.slice().sort((x, y) => byes[x.id] - byes[y.id] || y.rank - x.rank).slice(0, sitN).map((x) => x.id);
  const ranked = st.filter((x) => !bye.includes(x.id)).map((x) => x.id);
  const matches = [];
  for (let c = 0; c < courts; c++) {
    const [p1, p2, p3, p4] = ranked.slice(c * 4, c * 4 + 4);
    matches.push({ court: c + 1, a: [p1, p4], b: [p2, p3], sa: null, sb: null });
  }
  return { matches, bye };
}

// ---------------------------------------------------------------------------
// Ratings: Elo-like on a 1 to 7 scale. Team rating = average of its players.
// ---------------------------------------------------------------------------
export const K = 0.08;
export function expected(rA, rB) { return 1 / (1 + Math.pow(10, (rB - rA) / 1.0)); }
export function marginFactor(sets) {
  let gA = 0, gB = 0;
  (sets || []).forEach(([a, b]) => { gA += a; gB += b; });
  const total = gA + gB || 1;
  return { m: 1 + Math.min(0.3, Math.abs(gA - gB) / total), gA, gB };
}
// delta for team A given result (1 win, 0 loss)
export function teamDelta(rA, rB, scoreA, sets) {
  const E = expected(rA, rB);
  const { m } = marginFactor(sets);
  return { E, m, d: Math.round(K * (scoreA - E) * m * 1000) / 1000 };
}
