// Rating: the green hero with the big lime number and chart, stat tiles, next level, leaderboard, head to head.
import { CITIES, PLAYERS, ME_ID, cityPlayers } from '../core/data.js';
import { player, club, ratingOf, leaderboard, myRank, monthDelta, h2h, winOdds, myTeamIdx, iWon, stats } from '../core/store.js';
import { formatScore } from '../core/scoring.js';
import { t, L, pick, dayLabel, locale } from '../core/i18n.js';
import { icon, avatar, esc, seg, chip, row, empty, secHead, lineChart, fmtR3, fmtD, delta, tierName, tierOf, sportName, shortName, nameOf, cityName, sportItems, oddsBar } from './ui.js';

const sportSeg = (s, action = 'set-sport') => seg(sportItems(), s.sport, action, '', 'full');

function lbRow(x) {
  const me = x.p.id === ME_ID;
  return `<a class="row lb-row${me ? ' me' : ''}${x.rank <= 3 ? ' top' : ''}" href="#/player/${me ? 'me' : x.p.id}"><span class="rank num">${x.rank}</span>${avatar(x.p, 40)}<span class="row-main"><b>${esc(nameOf(x.p))}</b><small>${tierName(x.r)}${x.d != null ? ` · ${delta(x.d)}` : ''}</small></span><b class="num lb-r">${fmtR3(x.r)}</b></a>`;
}

export function ratingScreen(ctx) {
  const { s, ui } = ctx;
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  const tier = tierOf(r);
  const period = ui.rp || 12;
  const hist = s.history[sp].slice(-period);
  const pts = hist.map((h, i) => {
    const dt = new Date(); dt.setMonth(dt.getMonth() + h.m);
    const every = period <= 6 ? 1 : 2;
    return { v: h.r, label: (hist.length - 1 - i) % every === 0 ? dt.toLocaleDateString(locale(), { month: 'short' }).replace('.', '') : '' };
  });
  const lb = leaderboard(s.city, sp, 'all');
  const top = lb.slice(0, 5);
  const mine = lb.find((x) => x.p.id === ME_ID);
  const toNext = tier.nextKey ? Math.max(0, tier.next - r) : 0;
  const st = stats(sp);
  const hero = `<section class="gcard rating-hero">
      <div class="rate-top"><span class="label">${L(`${sportName(sp)} rating`, `Рейтинг · ${sportName(sp)}`)}</span><span class="stat-chip ${d >= 0 ? 'up' : 'down'}"><span class="num">${fmtD(d)}</span> ${t('this_month')}</span></div>
      <p class="rh-num num">${fmtR3(r)}</p>
      <p class="rh-sub">${tierName(r)} · ${rank ? L(`No. ${rank} in ${cityName(s.city)}`, `${rank}-е место, ${cityName(s.city)}`) : cityName(s.city)} · ${t('peak')} <span class="num">${fmtR3(s.me.peak[sp])}</span></p>
      <div class="rh-range">${seg([{ v: 3, label: L('3M', '3М') }, { v: 6, label: L('6M', '6М') }, { v: 12, label: L('1Y', '1Г') }], period, 'rp', '', 'on-green')}</div>
      ${lineChart(pts, { label: t('rating_history'), h: 180 })}
    </section>`;
  const tile = (ic, val, label, sub = '') => `<div class="tile"><span class="tile-ic">${icon(ic, 18)}</span><b class="num">${val}</b><small>${label}</small>${sub ? `<span class="tile-sub">${sub}</span>` : ''}</div>`;
  const tiles = `<div class="tiles">
      ${tile('play', st.played, t('matches'))}
      ${tile('trophy', st.wins, L('Wins', 'Победы'))}
      ${tile('target', `${Math.round(st.winRate * 100)}%`, L('Win rate', 'Процент побед'))}
      ${tile('flame', st.cur, L('Streak', 'Серия'), st.curW == null ? '' : st.curW ? L('wins', 'побед') : L('losses', 'поражений'))}
    </div>`;
  const span = tier.next - tier.min;
  const level = tier.nextKey ? `<section class="card pad level">
      <div class="level-top"><b>${L(`Next level: ${t(tier.nextKey)}`, `Следующий уровень: ${t(tier.nextKey)}`)}</b><span class="muted num">${L(`${toNext.toFixed(2)} to go`, `ещё ${toNext.toFixed(2)}`)}</span></div>
      <span class="prog big" aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, Math.round(((r - tier.min) / span) * 100)))}%"></i></span>
      <div class="level-ends"><span>${tierName(r)} <span class="num">${tier.min.toFixed(1)}</span></span><span>${t(tier.nextKey)} <span class="num">${tier.next.toFixed(1)}</span></span></div>
    </section>` : '';
  const board = `<section class="sec">${secHead(L(`Leaderboard, ${cityName(s.city)}`, `Рейтинг игроков, ${cityName(s.city)}`), '#/leaderboard')}
      <div class="card list">${top.map((x) => lbRow(x)).join('')}${mine && mine.rank > 5 ? `<div class="lb-gap" aria-hidden="true"><i></i><i></i><i></i></div>${lbRow(mine)}` : ''}</div></section>`;
  const rival = st.opps[0] && player(st.opps[0].id);
  const h2hCard = rival ? `<section class="sec">${secHead(t('head2head'), '#/h2h')}
      <a class="card pad h2h-mini" href="#/h2h">
        <div class="h2h-mini-top"><span class="h2h-who">${avatar(player(ME_ID), 40)}<b>${t('you')}</b></span><b class="h2h-rec num">${st.opps[0].w}:${st.opps[0].l}</b><span class="h2h-who r"><b>${esc(shortName(rival))}</b>${avatar(rival, 40)}</span></div>
        ${oddsBar(winOdds(r, ratingOf(rival, sp)), L('your odds', 'ваш шанс'), L('their odds', 'шанс соперника'))}
      </a></section>` : '';
  const links = `<section class="sec"><div class="card list">
      ${rival ? '' : row({ href: '#/h2h', lead: `<span class="round-ic">${icon('versus', 20)}</span>`, title: t('head2head'), sub: L('Your record against any player', 'Личные встречи с любым игроком') })}
      ${row({ a: 'level-test', lead: `<span class="round-ic">${icon('target', 20)}</span>`, title: t('level_test'), sub: s.me.testLevel[sp] ? t('test_level_val', { v: s.me.testLevel[sp].toFixed(1) }) : L('Five short questions', 'Пять коротких вопросов') })}
      ${row({ href: '#/stats', lead: `<span class="round-ic">${icon('rating', 20)}</span>`, title: L('Statistics', 'Статистика'), sub: L('Win rate, form and streaks', 'Победы, форма и серии') })}
    </div></section>`;
  const base = { tab: 'rating', title: L('Rating', 'Рейтинг'), cls: 'rating' };
  if (ctx.desk || ctx.tablet) return { ...base, even: ctx.tablet, body: `${sportSeg(s)}${hero}${tiles}${level}`, right: `${board}${h2hCard}${links}` };
  return { ...base, body: `${sportSeg(s)}${hero}${tiles}${level}${board}${h2hCard}${links}` };
}

export function leaderboardScreen(ctx) {
  const { s, ui } = ctx;
  const cityId = ui.lbCity || s.city;
  const period = ui.lbPeriod || 'all';
  const lb = leaderboard(cityId, s.sport, period);
  const mine = lb.find((x) => x.p.id === ME_ID);
  const body = `${sportSeg(s)}
    <div class="chips scroll mt" data-sk="lbc">${[...CITIES.map((c) => [c.id, pick(c.name)]), ['all', t('worldwide')]].map(([v, l]) => chip(l, cityId === v, 'lb-city', `data-v="${v}"`)).join('')}</div>
    ${seg([{ v: 'all', label: t('all_time') }, { v: 'season', label: t('season') }, { v: 'month', label: t('month') }], period, 'lb-period', '', 'full')}
    ${mine ? `<div class="gcard you-card"><span class="you-text"><span class="label">${t('your_position')}</span><span class="you-of">${L(`of ${lb.length} players`, `из ${lb.length} игроков`)}</span></span><b class="you-rank num">${mine.rank}</b><span class="you-r"><b class="num">${fmtR3(mine.r)}</b><small>${tierName(mine.r)}</small></span></div>` : ''}
    <div class="card list mt">${lb.slice(0, ui.lbMore ? 200 : 25).map((x) => lbRow(x)).join('') || empty('rating', t('not_found'))}</div>
    ${lb.length > 25 && !ui.lbMore ? `<button type="button" class="btn btn-quiet block mt" data-a="lb-more">${L('Show more', 'Показать ещё')}</button>` : ''}`;
  return { title: L('Leaderboard', 'Таблица рейтинга'), back: '#/rating', tab: 'rating', body };
}

export function h2hScreen(ctx) {
  const { s, ui } = ctx;
  const sp = s.sport;
  const aId = ui.h2hA || ME_ID;
  const bId = ui.h2hB || (cityPlayers(s.city).find((p) => p.ratings[sp] != null && p.id !== aId) || PLAYERS[0]).id;
  const A = player(aId), B = player(bId);
  const res = h2h(aId, bId, sp);
  const rA = ratingOf(A, sp), rB = ratingOf(B, sp);
  const odds = winOdds(rA ?? 3, rB ?? 3);
  const side = (p, k, cls) => `<button type="button" class="h2h-side ${cls}" data-a="sheet" data-v="pick-player" data-k="${k}">${avatar(p, 64)}<b>${esc(nameOf(p))}</b><small class="num">${fmtR3(ratingOf(p, sp))}</small><span class="link-text">${L('Change', 'Сменить')}</span></button>`;
  const recent = res.recent.slice(0, 5);
  const body = `${sportSeg(s)}
    <section class="card h2h-card">
      <div class="h2h-top">${side(A, 'a', 'me')}<div class="h2h-score"><b class="num a">${Math.max(0, res.w)}</b><span aria-hidden="true">:</span><b class="num b">${Math.max(0, res.l)}</b></div>${side(B, 'b', 'opp')}</div>
      ${oddsBar(odds, esc(shortName(A)), esc(shortName(B)))}
      <p class="hint center">${L('Win chance in the next match, by rating', 'Шанс на победу в следующем матче, по рейтингу')}</p>
    </section>
    <section class="sec">${secHead(L('Recent meetings', 'Последние встречи'))}
      ${recent.length ? `<div class="card list">${recent.map((m) => { const w = iWon(m); return row({ href: `#/match/${m.id}`, lead: `<span class="wl ${w ? 'w' : 'l'}">${w ? t('w_short') : t('l_short')}</span>`, title: `<span class="num score-line">${formatScore(m.sets, m.tbs, m.stb, myTeamIdx(m) === 1)}</span>`, sub: `${esc(dayLabel(m.day))} · ${esc(club(m.club).name)}` }); }).join('')}</div>`
        : empty('versus', L('No recent meetings in the app', 'Недавних встреч в приложении нет'), L('Older results are included in the total above.', 'Старые результаты учтены в общем счёте выше.'))}
    </section>`;
  return { title: t('head2head'), back: '#/rating', tab: 'rating', body };
}

function pickPlayerSheet(ctx, sh) {
  const { s, ui } = ctx;
  const q = (sh.q || '').toLowerCase();
  const list = [player(ME_ID), ...cityPlayers(s.city).filter((p) => p.ratings[s.sport] != null).map((p) => player(p.id))].filter((p) => !q || p.name.toLowerCase().includes(q) || (p.id === ME_ID && t('you').toLowerCase().includes(q)));
  const cur = sh.k === 'a' ? ui.h2hA || ME_ID : ui.h2hB;
  return {
    title: L('Choose a player', 'Выберите игрока'), size: 'sm',
    head: `<label class="search">${icon('search', 20)}<input class="input bare" type="search" data-fk="pp-q" data-in="sh:q" data-live="1" value="${esc(sh.q || '')}" placeholder="${L('Find a player', 'Найти игрока')}" aria-label="${L('Find a player', 'Найти игрока')}"></label>`,
    body: `<div class="opts">${list.map((p) => `<button type="button" class="opt person${cur === p.id ? ' on' : ''}" data-a="pp-pick" data-id="${p.id}">${avatar(p, 44)}<span class="opt-text"><b>${esc(nameOf(p))}</b><small><span class="num">${fmtR3(ratingOf(p, s.sport))}</span> · ${tierName(ratingOf(p, s.sport))}</small></span><span class="check" aria-hidden="true">${cur === p.id ? icon('check', 16) : ''}</span></button>`).join('') || empty('search', t('not_found'))}</div>`,
  };
}
export const sheets = { 'pick-player': pickPlayerSheet };

export const handlers = (app) => {
  const { ui } = app;
  return {
    rp(el) { ui.rp = Number(el.dataset.v); app.render(); },
    'lb-city'(el) { ui.lbCity = el.dataset.v; ui.lbMore = false; app.render(); },
    'lb-period'(el) { ui.lbPeriod = el.dataset.v; app.render(); },
    'lb-more'() { ui.lbMore = true; app.render(); },
    'pp-pick'(el) {
      const k = ui.sheet.k; const id = el.dataset.id;
      const a = ui.h2hA || ME_ID, b = ui.h2hB;
      if (k === 'a') { if (b === id) ui.h2hB = a; ui.h2hA = id; } else { if (a === id) ui.h2hA = b || ME_ID; ui.h2hB = id; }
      app.closeSheet();
    },
  };
};
