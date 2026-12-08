// Rating: my rating with a calm chart, leaderboard, head to head.
import { CITIES, PLAYERS, ME_ID, cityPlayers } from '../../core/data.js';
import { store, act, player, club, ratingOf, leaderboard, myRank, monthDelta, h2h, winOdds, myTeamIdx, iWon } from '../../core/store.js';
import { formatScore } from '../../core/scoring.js';
import { t, L, pick, dayLabel, locale } from '../../core/i18n.js';
import { icon, avatar, esc, seg, chip, row, empty, secHead, lineChart, fmtR3, fmtD, delta, tierName, tierOf, sportName, shortName, nameOf, cityName, sportItems } from './ui.js';
import { h2hSafe } from './common.js';

const sportSeg = (s, action = 'set-sport') => seg(sportItems(), s.sport, action, '', 'full');

function lbRow(x, sp) {
  const me = x.p.id === ME_ID;
  return `<a class="row lb-row${me ? ' me' : ''}" href="#/player/${me ? 'me' : x.p.id}"><span class="rank num">${x.rank}</span>${avatar(x.p, 40)}<span class="row-main"><b>${esc(nameOf(x.p))}</b><small>${tierName(x.r)}${x.d != null ? ` · ${delta(x.d)}` : ''}</small></span><b class="num lb-r">${fmtR3(x.r)}</b></a>`;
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
  const hero = `${sportSeg(s)}
    <section class="hero rating-hero">
      <p class="eyebrow">${L(`Your ${sportName(sp).toLowerCase()} rating`, `Ваш рейтинг · ${sportName(sp).toLowerCase()}`)}</p>
      <p class="rh-num num">${fmtR3(r)}</p>
      <p class="rh-tier"><span class="tier">${tierName(r)}</span>${tier.nextKey ? `<span class="muted">· ${L(`${toNext.toFixed(2)} to ${t(tier.nextKey)}`, `${toNext.toFixed(2)} до уровня «${t(tier.nextKey)}»`)}</span>` : ''}</p>
      <div class="facts">
        <span><small>${t('this_month')}</small><b>${delta(d)}</b></span>
        <span><small>${cityName(s.city)}</small><b class="num">${rank ? L(`No. ${rank}`, `№ ${rank}`) : '·'}</b></span>
        <span><small>${t('peak')}</small><b class="num">${fmtR3(s.me.peak[sp])}</b></span>
      </div>
    </section>
    <section class="sec">
      <div class="sec-head"><h2>${t('rating_history')}</h2>${seg([{ v: 3, label: L('3M', '3М') }, { v: 6, label: L('6M', '6М') }, { v: 12, label: L('1Y', '1Г') }], period, 'rp', '', 'compact')}</div>
      <div class="card chart-card">${lineChart(pts, { label: t('rating_history'), h: ctx.desk ? 240 : 180 })}</div>
    </section>`;
  const board = `<section class="sec">${secHead(L(`Leaderboard, ${cityName(s.city)}`, `Лидеры, ${cityName(s.city)}`), '#/leaderboard')}
      <div class="card list">${top.map((x) => lbRow(x, sp)).join('')}${mine && mine.rank > 5 ? `<div class="lb-gap" aria-hidden="true"></div>${lbRow(mine, sp)}` : ''}</div></section>`;
  const links = `<section class="sec"><div class="card list">
      ${row({ href: '#/h2h', lead: `<span class="round-ic">${icon('versus', 22)}</span>`, title: t('head2head'), sub: L('Compare your record with any player', 'Сравните личные встречи с любым игроком') })}
      ${row({ a: 'level-test', lead: `<span class="round-ic">${icon('target', 22)}</span>`, title: t('level_test'), sub: s.me.testLevel[sp] ? t('test_level_val', { v: s.me.testLevel[sp].toFixed(1) }) : L('Five short questions to place your level', 'Пять вопросов, чтобы определить уровень') })}
      ${row({ href: '#/stats', lead: `<span class="round-ic">${icon('rating', 22)}</span>`, title: L('Statistics', 'Статистика'), sub: L('Win rate, form and streaks', 'Победы, форма и серии') })}
    </div></section>`;
  const base = { tab: 'rating', title: L('Rating', 'Рейтинг') };
  if (ctx.desk) return { ...base, body: `${hero}${links}`, right: board };
  return { ...base, body: `${hero}${board}${links}` };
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
    ${mine ? `<div class="hero you-card"><span class="eyebrow">${t('your_position')}</span><span class="you-row"><b class="display num">${L(`No. ${mine.rank}`, `№ ${mine.rank}`)}</b><span class="muted num">${L(`of ${lb.length}`, `из ${lb.length}`)} · ${fmtR3(mine.r)}</span></span></div>` : ''}
    <div class="card list mt">${lb.slice(0, ui.lbMore ? 200 : 25).map((x) => lbRow(x, s.sport)).join('') || empty('rating', t('not_found'))}</div>
    ${lb.length > 25 && !ui.lbMore ? `<button type="button" class="btn btn-secondary block mt" data-a="lb-more">${L('Show more', 'Показать ещё')}</button>` : ''}`;
  return { title: L('Leaderboard', 'Таблица рейтинга'), back: '#/rating', tab: 'rating', body };
}

export function h2hScreen(ctx) {
  const { s, ui } = ctx;
  const sp = s.sport;
  const aId = ui.h2hA || ME_ID;
  const bId = ui.h2hB || (cityPlayers(s.city).find((p) => p.ratings[sp] != null && p.id !== aId) || PLAYERS[0]).id;
  const A = player(aId), B = player(bId);
  const res = h2hSafe(aId, bId, sp);
  const rA = ratingOf(A, sp), rB = ratingOf(B, sp);
  const odds = winOdds(rA ?? 3, rB ?? 3);
  const side = (p, k) => `<button type="button" class="h2h-side" data-a="sheet" data-v="pick-player" data-k="${k}">${avatar(p, 64)}<b>${esc(nameOf(p))}</b><small class="num">${fmtR3(ratingOf(p, sp))}</small><span class="link-text">${L('Change', 'Сменить')}</span></button>`;
  const recent = res.recent.slice(0, 5);
  const body = `${sportSeg(s)}
    <section class="hero h2h-card">
      <div class="h2h-top">${side(A, 'a')}<div class="h2h-score"><b class="num">${res.w}</b><span aria-hidden="true">:</span><b class="num">${res.l}</b></div>${side(B, 'b')}</div>
      <div class="odds"><span>${L(`${shortName(A)} next win chance`, `Шанс: ${shortName(A)}`)}</span><span class="odds-bar" aria-hidden="true"><i style="width:${Math.round(odds * 100)}%"></i></span><b class="num">${Math.round(odds * 100)}%</b></div>
    </section>
    <section class="sec">${secHead(L('Recent meetings', 'Последние встречи'))}
      ${recent.length ? `<div class="card list">${recent.map((m) => { const w = iWon(m); return row({ href: `#/match/${m.id}`, lead: `<span class="wl ${w ? 'w' : 'l'}">${w ? t('w_short') : t('l_short')}</span>`, title: `<span class="num">${formatScore(m.sets, m.tbs, m.stb, myTeamIdx(m) === 1)}</span>`, sub: `${esc(dayLabel(m.day))} · ${esc(club(m.club).name)}` }); }).join('')}</div>`
        : `<div class="card">${empty('versus', L('No recent meetings in the app', 'Недавних встреч в приложении нет'), L('Older results are included in the total above.', 'Старые результаты учтены в общем счёте выше.'))}</div>`}
    </section>`;
  return { title: t('head2head'), sub: L('Your record against every opponent.', 'Ваш счёт с каждым соперником.'), back: '#/rating', tab: 'rating', body };
}

function pickPlayerSheet(ctx, sh) {
  const { s, ui } = ctx;
  const q = (sh.q || '').toLowerCase();
  const list = [player(ME_ID), ...cityPlayers(s.city).filter((p) => p.ratings[s.sport] != null).map((p) => player(p.id))].filter((p) => !q || p.name.toLowerCase().includes(q) || (p.id === ME_ID && t('you').toLowerCase().includes(q)));
  const cur = sh.k === 'a' ? ui.h2hA || ME_ID : ui.h2hB;
  return {
    title: L('Choose a player', 'Выберите игрока'), size: 'sm',
    head: `<label class="search">${icon('search', 20)}<input class="input bare" type="search" data-fk="pp-q" data-in="sh:q" data-live="1" value="${esc(sh.q || '')}" placeholder="${L('Find a player', 'Найти игрока')}" aria-label="${L('Find a player', 'Найти игрока')}"></label>`,
    body: `<div class="opts">${list.map((p) => `<button type="button" class="opt person${cur === p.id ? ' on' : ''}" data-a="pp-pick" data-id="${p.id}">${avatar(p, 40)}<span class="opt-text"><b>${esc(nameOf(p))}</b><small><span class="num">${fmtR3(ratingOf(p, s.sport))}</span> · ${tierName(ratingOf(p, s.sport))}</small></span></button>`).join('') || empty('search', t('not_found'))}</div>`,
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
export { act, store };
