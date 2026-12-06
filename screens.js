// Core screens: home, ratings (+ head to head), activity feed, courts, club booking, my bookings.
import { CLUBS, ACHIEVEMENTS, ME_ID, isoDay, COMMUNITIES } from './data.js';
import {
  store, act, player, club, city, ratingOf, myUpcoming, myCalls, winRate, leaderboard, myRank, monthDelta, h2h, winOdds,
  allTournaments, freeNow, freeCourts, slotTaken, rangeFree, stats, myDone, myTeamIdx, iWon, minToHM, hmToMin,
} from './store.js';
import { t, L, pick, dayLabel, dayParts, timeAgo, money, tn } from './i18n.js';
import { esc, icon, avatar, avatarStack, levelBadge, delta, courtArt, sparkline, cityMap, tierOf, fmtR } from './ui.js';
import {
  chip, seg, toggle, sportIc, sportItems, secHead, empty, countPill, nameOf, shortName, matchCard, bookingCard, americanoCard,
  callCard, stepper, scoreText, curOf, SPI,
} from './parts.js';

// ---------------------------------------------------------------------------
// HOME
// ---------------------------------------------------------------------------
function heroCard(ctx) {
  const { s, desk } = ctx;
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const tier = tierOf(r);
  const progress = Math.max(4, Math.min(100, ((r - tier.min) / (tier.next - tier.min)) * 100));
  return `<section class="hero" aria-label="${t('your_rating')}">
    <div class="hero-glow" aria-hidden="true"></div>
    <div class="hero-top">
      <span class="eyebrow">${sportIc(sp, 14)} ${t('your_rating_sp', { sp: t(`sp_${sp}`) })}</span>
      <button type="button" class="hero-tier" data-a="sheet" data-v="quiz">${icon('sparkles', 14)}${s.me.testLevel[sp] ? t('test_level_val', { v: s.me.testLevel[sp].toFixed(1) }) : t('take_level_test')}</button>
    </div>
    <div class="hero-main">
      <div class="hero-num">
        <span class="big">${fmtR(r)}</span>
        <span class="hero-badges"><span class="tier-pill tier-${tier.idx}">${t(tier.key)}</span>${delta(monthDelta(sp))}<small>${t('this_month')}</small></span>
      </div>
      <a class="hero-spark" href="#/stats" aria-label="${L('Statistics', 'Статистика')}">${sparkline(s.history[sp].map((h) => h.r).slice(-8), desk ? 168 : 112, desk ? 56 : 44)}</a>
    </div>
    <div class="hero-stats">
      <a class="hs" href="#/ratings"><small>${t('rank_in', { c: pick(city(s.city).name) })}</small><b>#${myRank(sp)}</b></a>
      <div class="hs"><small>${t('peak')}</small><b>${fmtR(s.me.peak[sp])}</b></div>
      <a class="hs" href="#/stats"><small>${t('win_rate')}</small><b>${Math.round(winRate(sp) * 100)}%</b></a>
    </div>
    <div class="hero-progress">
      <div class="bar"><i style="width:${progress.toFixed(0)}%"></i></div>
      <small>${tier.nextKey ? t('next_level', { lvl: t(tier.nextKey), v: tier.next.toFixed(3) }) : t('top_level')}</small>
    </div>
  </section>`;
}

function applicantsBlock(ctx) {
  const calls = myCalls().filter((c) => c.applicants.length);
  if (!calls.length) return '';
  return `<section class="block">
    ${secHead(L('Requests to your matches', 'Заявки на ваши матчи'), countPill(calls.reduce((n, c) => n + c.applicants.length, 0)), L('Accept players to fill the open spots', 'Примите игроков на свободные места'))}
    <div class="apps">${calls.map((c) => c.applicants.map((a) => applicantRow(c, a)).join('')).join('')}</div>
  </section>`;
}
export function applicantRow(c, a) {
  const p = player(a.id);
  const k = club(c.club);
  return `<div class="app-row">
    <a href="#/player/${p.id}" class="app-who">${avatar(p, 44)}<span><b>${esc(p.name)}</b><small>${levelBadge(ratingOf(p, c.sport), 'xs')} ${t(`sp_${c.sport}`)} · ${dayLabel(c.day)} ${c.time} · ${esc(k.name)}</small></span></a>
    <span class="app-act">
      <button type="button" class="btn sm ghost icon-only" data-a="decline-app" data-id="${c.id}" data-v="${p.id}" aria-label="${L('Decline', 'Отклонить')}">${icon('x', 18)}</button>
      <button type="button" class="btn sm primary" data-a="accept-app" data-id="${c.id}" data-v="${p.id}">${icon('check', 16)}<span>${L('Accept', 'Принять')}</span></button>
    </span>
  </div>`;
}

export function filteredCalls(ctx) {
  const { s, ui } = ctx;
  const f = ui.f;
  const sp = f.sport === 'all' ? null : f.sport || s.sport;
  const r = sp ? s.me.ratings[sp] : s.me.ratings[s.sport];
  const today = isoDay(0), tomorrow = isoDay(1), weekEnd = isoDay(7);
  let calls = s.calls.filter((c) => c.city === s.city && c.status === 'open' && (!sp || c.sport === sp));
  if (f.day === 'today') calls = calls.filter((c) => c.day === today);
  if (f.day === 'tomorrow') calls = calls.filter((c) => c.day === tomorrow);
  if (f.day === 'week') calls = calls.filter((c) => c.day <= weekEnd);
  if (f.time !== 'any') calls = calls.filter((c) => { const h = Number(c.time.slice(0, 2)); return f.time === 'morn' ? h < 12 : f.time === 'day' ? h >= 12 && h < 17 : h >= 17; });
  if (f.format !== 'any') calls = calls.filter((c) => c.format === f.format);
  if (f.near) calls = calls.filter((c) => { const rr = s.me.ratings[c.sport]; return rr >= c.levelMin - 0.25 && rr <= c.levelMax + 0.25; });
  if (f.dist !== 'any') calls = calls.filter((c) => c.dist <= Number(f.dist));
  calls.sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  return { calls, r };
}
export const activeFilterCount = (f) => (f.time !== 'any') + (f.format !== 'any') + !!f.near + (f.dist !== 'any');

function callsBlock(ctx) {
  const { s, ui } = ctx;
  const f = ui.f;
  const { calls } = filteredCalls(ctx);
  const nf = activeFilterCount(f);
  const spCur = f.sport || s.sport;
  return `<section class="block" id="calls">
    ${secHead(L('Who, where and when is playing', 'Кто, где и когда играет'), countPill(calls.length), t('open_calls_sub'))}
    <div class="filters" data-sk="callf">
      ${chip(t('all'), spCur === 'all', 'f-sport', 'data-v="all"')}
      ${sportItems().map((it) => chip(it.label, spCur === it.v, 'f-sport', `data-v="${it.v}"`, icon(it.icon, 14))).join('')}
      <span class="filters-sep"></span>
      ${chip(`${L('Filters', 'Фильтры')}${nf ? ` · ${nf}` : ''}`, nf > 0, 'sheet', 'data-v="filters"', icon('sliders', 14))}
    </div>
    ${seg('fday', [{ v: 'today', label: t('today') }, { v: 'tomorrow', label: t('tomorrow') }, { v: 'week', label: t('this_week') }, { v: 'all', label: t('all') }], f.day, 'f-day', 'sm full')}
    ${calls.length ? `<div class="calls">${calls.map((c) => callCard(c, s)).join('')}</div>`
      : empty('hand', t('no_calls'), t('no_calls_sub'), `<span class="row-btns"><button type="button" class="btn ghost sm" data-a="f-clear">${t('clear_filters')}</button><button type="button" class="btn primary sm" data-a="sheet" data-v="create" data-k="open">${t('post_call')}</button></span>`)}
  </section>`;
}

function upcomingBlock(ctx) {
  const { s } = ctx;
  const items = [
    ...myUpcoming().map((m) => ({ k: m.day + m.time, h: matchCard(m) })),
    ...s.bookings.filter((b) => b.status === 'active' && b.day >= isoDay(0) && !b.match).map((b) => ({ k: b.day + minToHM(b.start), h: bookingCard(b) })),
    ...s.americanos.filter((a) => a.status === 'live').map((a) => ({ k: a.day + a.time, h: americanoCard(a) })),
  ].sort((a, b) => a.k.localeCompare(b.k)).map((x) => x.h);
  return `<section class="block">
    ${secHead(t('upcoming'), countPill(items.length))}
    ${items.length ? `<div class="up-list" data-sk="up">${items.join('')}</div>` : empty('calendar', t('no_upcoming'), t('no_upcoming_sub'), `<button type="button" class="btn primary sm" data-a="sheet" data-v="create">${t('create_match')}</button>`)}
  </section>`;
}

export function home(ctx) {
  const { s, desk } = ctx;
  const sp = s.sport;
  const quick = `<section class="quick">
    <button type="button" class="quick-main" data-a="sheet" data-v="create">
      <span class="qm-ic">${icon('plus', 24)}</span>
      <span><b>${L('New match or request', 'Новый матч или запрос')}</b><small>${L('Open call, invite players or Americano', 'Открытый запрос, приглашение или Американо')}</small></span>
      ${icon('right', 20)}
    </button>
    <a class="quick-tile" href="#/courts">${icon('calendar', 20)}<span>${t('book_court')}</span></a>
    <button type="button" class="quick-tile" data-a="live-quick">${icon('bolt', 20)}<span>${L('Live score', 'Живой счёт')}</span></button>
    <button type="button" class="quick-tile" data-a="sheet" data-v="create" data-k="americano">${icon('refresh', 20)}<span>${t('fmt_americano')}</span></button>
    <a class="quick-tile" href="#/stats">${icon('chart', 20)}<span>${L('Statistics', 'Статистика')}</span></a>
  </section>`;
  const lg = allTournaments()[0];
  const promo = `<a class="promo" href="#/tournament/league">
    <span class="promo-art" aria-hidden="true">${icon('trophy', 28)}</span>
    <span><small class="live-dot">${t('playoffs_live')}</small><b>${pick(lg.name)}: ${pick(lg.seasons[0].name)}</b><span class="muted">${t('divisions_n', { n: lg.seasons[0].divisions.length })} · ${pick(city(s.city).name)}</span></span>
    ${icon('right', 18)}
  </a>`;
  const free = CLUBS.filter((c) => c.city === s.city && c.sports.includes(sp) && freeNow(c)).slice(0, 3);
  const freeBlock = `<section class="block">
    ${secHead(t('free_now'), `<a class="link" href="#/courts">${t('see_all')}</a>`)}
    <div class="mini-list">${free.length ? free.map((c) => `<a class="mini" href="#/club/${c.id}">
      <span class="mini-art">${courtArt(sp, c.surface, c.id)}</span>
      <span class="mini-main"><b>${esc(c.name)}</b><small>${c.dist} km · ${t('from_price', { p: money(c.price, curOf(c.city)) })}</small></span>
      <span class="pill ok">${t('free')}</span></a>`).join('') : `<p class="muted pad">${t('no_free')}</p>`}</div>
  </section>`;
  const comms = COMMUNITIES.filter((c) => c.city === s.city).slice(0, 3);
  const commBlock = `<section class="block">
    ${secHead(L('Communities', 'Сообщества'), `<a class="link" href="#/communities">${t('see_all')}</a>`)}
    <div class="mini-list">${comms.map((c) => `<a class="mini" href="#/community/${c.id}"><span class="comm-ic" style="--h:${c.hue}">${icon(c.kind === 'club' ? 'roof' : 'users', 20)}</span>
      <span class="mini-main"><b>${esc(pick(c.name))}</b><small>${tn('n_members', c.count + (s.comms.includes(c.id) ? 1 : 0))} · ${t(`sp_${c.sport}`)}</small></span>${s.comms.includes(c.id) ? `<span class="pill ok">${icon('check', 12)}</span>` : ''}</a>`).join('')}</div>
  </section>`;
  const body = desk
    ? `<div class="home-grid"><div class="col-main">${heroCard(ctx)}${quick}${applicantsBlock(ctx)}${callsBlock(ctx)}</div><aside class="col-side">${upcomingBlock(ctx)}${promo}${freeBlock}${commBlock}</aside></div>`
    : `${heroCard(ctx)}${quick}${applicantsBlock(ctx)}${upcomingBlock(ctx)}${callsBlock(ctx)}${promo}${commBlock}`;
  return { title: t('home'), body, head: 'home', tab: 'home', fab: true };
}

// ---------------------------------------------------------------------------
// RATINGS + HEAD TO HEAD
// ---------------------------------------------------------------------------
export function ratings(ctx) {
  const { s, ui } = ctx;
  const sp = s.sport;
  const tabs = seg('rbtab', [{ v: 'board', label: L('Leaderboard', 'Таблица'), icon: 'crown' }, { v: 'h2h', label: t('head2head'), icon: 'versus' }], ui.rbTab, 'rb-tab', 'full');
  if (ui.rbTab === 'h2h') return { title: t('ratings'), sub: `${pick(city(s.city).name)} · ${t(`sp_${sp}`)}`, body: tabs + h2hView(ctx), head: 'large', ctxChip: true, tab: 'ratings' };
  const scope = ui.rbScope === 'all' ? 'all' : s.city;
  let rows = leaderboard(scope, sp, ui.rbPeriod);
  const q = (ui.in.rbq || '').trim().toLowerCase();
  if (ui.rbTier != null) rows = rows.filter((row) => tierOf(row.r).idx === ui.rbTier || row.p.id === ME_ID);
  const listRows = q ? rows.filter((row) => row.p.name.toLowerCase().includes(q)) : rows;
  const top = rows.slice(0, 3);
  const meRow = rows.find((r) => r.p.id === ME_ID);
  const podium = !q && top.length === 3 ? `<div class="podium">${[top[1], top[0], top[2]].map((row) => `
    <a class="pod pod-${row.rank}${row.p.id === ME_ID ? ' me' : ''}" href="#/player/${row.p.id === ME_ID ? 'me' : row.p.id}">
      ${avatar(row.p, row.rank === 1 ? 72 : 56)}<span class="pod-rank">${row.rank}</span>
      <b>${esc(shortName(row.p))}</b>${levelBadge(row.r, 'sm')}<span class="pod-step" aria-hidden="true"></span>
    </a>`).join('')}</div>` : '';
  const tiers = [...new Set(leaderboard(scope, sp, 'all').map((row) => tierOf(row.r).idx))].sort();
  const list = listRows.map((row) => `
    <a class="lrow${row.p.id === ME_ID ? ' me' : ''}" href="#/player/${row.p.id === ME_ID ? 'me' : row.p.id}" ${row.p.id === ME_ID ? 'data-me-row="1"' : ''}>
      <span class="lr-rank">${row.rank}</span>${avatar(row.p, 36)}
      <span class="lr-name"><b>${esc(nameOf(row.p))}${row.p.premium ? ` <span class="prem-dot" title="${t('premium')}">${icon('star', 11)}</span>` : ''}</b><small>${scope === 'all' ? `${pick(city(row.p.city).name)} · ` : ''}${tn('n_matches', row.p.matches || myDone().length)}</small></span>
      ${delta(row.d, 'sm')}${levelBadge(row.r, 'sm')}
    </a>`).join('');
  const body = `${tabs}
    <div class="filters wrap">
      ${seg('rbScope', [{ v: 'city', label: pick(city(s.city).name), icon: 'pin' }, { v: 'all', label: t('worldwide'), icon: 'globe' }], ui.rbScope, 'rb-scope', 'sm')}
      ${seg('rbPeriod', [{ v: 'all', label: t('all_time') }, { v: 'season', label: t('season') }, { v: 'month', label: t('month') }], ui.rbPeriod, 'rb-period', 'sm')}
    </div>
    <div class="filters" data-sk="tierf">${chip(L('All levels', 'Все уровни'), ui.rbTier == null, 'rb-tier', 'data-v=""')}${tiers.map((i) => chip(t(['lvl_beginner', 'lvl_improver', 'lvl_intermediate', 'lvl_advanced', 'lvl_expert', 'lvl_pro'][i]), ui.rbTier === i, 'rb-tier', `data-v="${i}"`, `<i class="lvl-dot tier-${i}"></i>`)).join('')}</div>
    <label class="search">${icon('search', 18)}<input type="search" data-in="rbq" data-live="1" data-fk="rbq" value="${esc(ui.in.rbq || '')}" placeholder="${L('Find a player', 'Найти игрока')}" aria-label="${L('Find a player', 'Найти игрока')}"></label>
    ${podium}
    <div class="lb">${list || empty('search', t('not_found'), '')}</div>
    ${meRow ? `<button type="button" class="me-bar" data-a="scroll-me">${avatar(player(ME_ID), 32)}<span><small>${t('your_position')}</small><b>#${meRow.rank} · ${t(`sp_${sp}`)}</b></span>${levelBadge(meRow.r, 'sm')}${icon('down', 18)}</button>` : ''}`;
  return { title: t('ratings'), sub: `${pick(scope === 'all' ? { en: 'All cities', ru: 'Все города' } : city(s.city).name)} · ${t(`sp_${sp}`)}`, body, head: 'large', ctxChip: true, tab: 'ratings' };
}

export function h2hView(ctx) {
  const { s, ui } = ctx;
  const sp = s.sport;
  const a = player(ui.h2hA || ME_ID);
  const firstOpp = myDone(sp).map((m) => m.teams[1 - myTeamIdx(m)][0]).find(Boolean) || leaderboard(s.city, sp)[0].p.id;
  const b = player(ui.h2hB || firstOpp);
  ui.h2hA = a.id; ui.h2hB = b.id;
  const ra = ratingOf(a, sp) ?? 3, rb = ratingOf(b, sp) ?? 3;
  const rec = h2h(a.id, b.id, sp);
  const odds = Math.round(winOdds(ra, rb) * 100);
  const tot = rec.w + rec.l || 1;
  const wrA = a.id === ME_ID ? winRate(sp) : a.winRate;
  const wrB = b.id === ME_ID ? winRate(sp) : b.winRate;
  const mA = a.id === ME_ID ? myDone().length : a.matches, mB = b.id === ME_ID ? myDone().length : b.matches;
  const row = (label, va, vb, fmt = (x) => x, better = 'high') => {
    const aw = better === 'high' ? va > vb : va < vb;
    const bw = better === 'high' ? vb > va : vb < va;
    return `<div class="cmp-row"><b class="${aw ? 'lead' : ''}">${fmt(va)}</b><span>${label}</span><b class="${bw ? 'lead' : ''}">${fmt(vb)}</b></div>`;
  };
  const side = (p, k) => `<button type="button" class="h2h-pick" data-a="sheet" data-v="pick-player" data-k="${k}">${avatar(p, 64)}<b>${esc(p.id === ME_ID ? t('you') : p.name)}</b>${levelBadge(ratingOf(p, sp), 'sm')}<small class="link">${L('Change', 'Сменить')}</small></button>`;
  return `<section class="card h2h-card">
    <div class="h2h">
      ${side(a, 'a')}
      <div class="h2h-mid">
        <div class="h2h-score"><b class="${rec.w >= rec.l ? 'lead' : ''}">${rec.w}</b><span>:</span><b class="${rec.l > rec.w ? 'lead' : ''}">${rec.l}</b></div>
        <div class="h2h-bar"><i style="width:${(rec.w / tot) * 100}%"></i></div>
        <button type="button" class="ic-btn" data-a="h2h-swap" aria-label="${L('Swap players', 'Поменять местами')}">${icon('versus', 18)}</button>
      </div>
      ${side(b, 'b')}
    </div>
    <div class="odds-line"><span>${L('Win odds next match', 'Шансы в следующем матче')}</span><div class="odds-split"><i style="width:${odds}%"></i></div><span class="odds-nums"><b>${odds}%</b><b>${100 - odds}%</b></span></div>
    <div class="cmp">
      ${row(t('rating_word'), ra, rb, fmtR)}
      ${row(t('win_rate'), Math.round(wrA * 100), Math.round(wrB * 100), (x) => `${x}%`)}
      ${row(t('matches'), mA, mB)}
      ${row(L('Level', 'Уровень'), tierOf(ra).idx, tierOf(rb).idx, (x) => t(['lvl_beginner', 'lvl_improver', 'lvl_intermediate', 'lvl_advanced', 'lvl_expert', 'lvl_pro'][x]))}
    </div>
    ${rec.recent.length ? `<h3 class="q">${L('Recent meetings', 'Последние встречи')}</h3><div class="archive">${rec.recent.slice(0, 4).map(archiveRow).join('')}</div>` : `<p class="hint">${icon('info', 14)} ${L('Older meetings come from the club history. Play a match to add a new one.', 'Старые встречи взяты из истории клуба. Сыграйте матч, чтобы добавить новую.')}</p>`}
    ${a.id === ME_ID && b.id !== ME_ID ? `<div class="row-btns"><button type="button" class="btn primary" data-a="invite-player" data-id="${b.id}">${icon('plus', 18)}${t('invite_to_play')}</button><button type="button" class="btn ghost" data-a="sheet" data-v="battle" data-id="${b.id}">${icon('versus', 18)}${L('Challenge', 'Вызов')}</button></div>` : ''}
  </section>`;
}

export function archiveRow(m) {
  const mi = myTeamIdx(m);
  const won = iWon(m);
  const opp = m.teams[1 - mi].map(player);
  const { wd, d } = dayParts(m.day);
  return `<a class="arow" href="#/match/${m.id}">
    <span class="ar-res ${won ? 'w' : 'l'}">${won ? t('w_short') : t('l_short')}</span>
    <span class="ar-main"><b>${t('vs')} ${opp.map((p) => esc(shortName(p))).join(' & ')}</b><small>${sportIc(m.sport, 12)} ${wd} ${d} · ${esc(club(m.club).name)}${m.photos.length ? ` · ${icon('image', 12)}` : ''}</small></span>
    <span class="ar-score">${scoreText(m, mi === 1)}</span>
    ${m.rated ? delta(m.delta, 'sm') : `<span class="pill">${t('practice')}</span>`}
  </a>`;
}

// ---------------------------------------------------------------------------
// ACTIVITY FEED
// ---------------------------------------------------------------------------
export function activity(ctx) {
  const { s, ui } = ctx;
  let items = s.feed.filter((f) => f.city === s.city);
  if (ui.feedType !== 'all') items = items.filter((f) => f.type === ui.feedType);
  if (ui.feedSport) items = items.filter((f) => f.sport === s.sport);
  const body = `
    <div class="filters" data-sk="feedf">
      ${chip(t('all'), ui.feedType === 'all', 'feed-type', 'data-v="all"')}
      ${chip(t('results'), ui.feedType === 'result', 'feed-type', 'data-v="result"', icon('trophy', 14))}
      ${chip(t('fmt_americano'), ui.feedType === 'americano', 'feed-type', 'data-v="americano"', icon('refresh', 14))}
      ${chip(t('new_players'), ui.feedType === 'newplayer', 'feed-type', 'data-v="newplayer"', icon('user', 14))}
      ${chip(t('achievements'), ui.feedType === 'achievement', 'feed-type', 'data-v="achievement"', icon('award', 14))}
      <span class="filters-sep"></span>
      ${chip(t('only_sp', { sp: t(`sp_${s.sport}`) }), ui.feedSport, 'feed-sport', '', sportIc(s.sport, 14))}
    </div>
    <div class="feed">${items.map((f) => feedCard(f, s)).join('') || empty('bolt', t('feed_empty'), t('feed_empty_sub'))}</div>`;
  return { title: t('activity'), sub: t('activity_sub', { c: pick(city(s.city).name) }), body, head: 'large', ctxChip: true, tab: 'feed' };
}

function feedCard(f, s) {
  const a = player(f.a);
  const liked = s.liked.includes(f.id);
  const likes = f.likes + (liked ? 1 : 0);
  const extra = (s.fcomments && s.fcomments[f.id]) ? s.fcomments[f.id].length : 0;
  const when = f.at ? timeAgo(f.at) : timeAgo(Date.now() - f.ago * 60e3);
  let main = '', head = '';
  const pl = (p) => `<a href="#/player/${p.id === ME_ID ? 'me' : p.id}"><b>${esc(nameOf(p))}</b></a>`;
  if (f.type === 'result') {
    const b = player(f.b);
    const k = club(f.club);
    head = t('feed_beat', { a: pl(a), b: pl(b) });
    main = `<${f.match ? `a href="#/match/${f.match}"` : 'div'} class="feed-score">
      <div class="fs-row w">${avatar(a, 28)}<span>${esc(nameOf(a))}</span>${icon('trophy', 15)}<span class="sets">${f.sets.map((x) => `<span class="set${x[0] > x[1] ? ' w' : ''}">${x[0]}</span>`).join('')}</span></div>
      <div class="fs-row">${avatar(b, 28)}<span>${esc(nameOf(b))}</span><span></span><span class="sets">${f.sets.map((x) => `<span class="set${x[1] > x[0] ? ' w' : ''}">${x[1]}</span>`).join('')}</span></div>
      <div class="fs-foot"><span class="fs-club">${icon('pin', 13)}<span>${esc(k.name)}</span></span><span class="fs-sport">${sportIc(f.sport, 13)}${t(`sp_${f.sport}`)}</span><span class="sp"></span>${t('rating_word')} ${delta(f.delta, 'sm')}</div>
    </${f.match ? 'a' : 'div'}>`;
  } else if (f.type === 'americano') {
    head = L(`${pl(a)} won an Americano`, `${pl(a)} выиграл(а) Американо`);
    main = `<a class="feed-ach" href="#/americano/${f.am}"><span class="ach-ic unlocked">${icon('refresh', 24)}</span><div><b>${f.pts} ${L('points', 'очков')}</b><span class="muted">${esc(club(f.club).name)} · ${t(`sp_${f.sport}`)}</span></div></a>`;
  } else if (f.type === 'newplayer') {
    head = t('feed_joined', { a: pl(a) });
    main = `<div class="feed-new">${avatar(a, 56)}<div><b>${esc(a.name)}</b><span class="muted">${t('plays_sports', { list: ['tennis', 'padel', 'squash'].filter((x) => a.ratings[x] != null).map((x) => t(`sp_${x}`)).join(', ') })}</span>${levelBadge(a.ratings.tennis, 'sm')}</div>
      <button type="button" class="btn sm primary" data-a="invite-player" data-id="${a.id}">${icon('plus', 16)}${t('invite_to_play')}</button></div>`;
  } else {
    const ach = ACHIEVEMENTS.find((x) => x.id === f.ach);
    head = t('feed_unlocked', { a: pl(a) });
    main = `<div class="feed-ach"><span class="ach-ic unlocked">${icon(ach.icon, 24)}</span><div><b>${pick(ach.name)}</b><span class="muted">${pick(ach.desc)}</span></div></div>`;
  }
  return `<article class="fcard">
    <header><a class="fc-av" href="#/player/${a.id === ME_ID ? 'me' : a.id}">${avatar(a, 36)}</a><p><span>${head}</span><small>${when}</small></p></header>
    ${main}
    <footer>
      <button type="button" class="ic-btn like${liked ? ' on' : ''}" data-a="like" data-id="${f.id}" aria-pressed="${liked}" aria-label="${t('like')}">${icon('heart', 18)}<span>${likes}</span></button>
      <button type="button" class="ic-btn" data-a="sheet" data-v="fcomments" data-id="${f.id}" aria-label="${t('comments')}">${icon('msg', 18)}<span>${f.comments + extra}</span></button>
      <button type="button" class="ic-btn" data-a="share" data-v="${f.match ? `#/match/${f.match}` : '#/feed'}" aria-label="${t('share')}">${icon('share', 18)}</button>
    </footer>
  </article>`;
}

// ---------------------------------------------------------------------------
// COURTS (list + map), CLUB, BOOKINGS
// ---------------------------------------------------------------------------
export function citySeg(ctx, cur) {
  return seg('cityseg', [{ v: 'courts', label: t('courts'), icon: 'pin' }, { v: 'tournaments', label: t('tournaments'), icon: 'trophy' }, { v: 'communities', label: L('Groups', 'Группы'), icon: 'users' }], cur, 'go-tab', 'full city-seg');
}

export function courts(ctx) {
  const { s, ui, desk } = ctx;
  const sp = s.sport;
  const cy = city(s.city);
  const all = CLUBS.filter((c) => c.city === s.city && c.sports.includes(sp));
  let list = all.slice();
  const q = (ui.in.q || '').trim().toLowerCase();
  if (q) list = list.filter((c) => `${c.name} ${c.area}`.toLowerCase().includes(q));
  if (ui.fFree) list = list.filter(freeNow);
  if (ui.fIO === 'indoor') list = list.filter((c) => c.indoor);
  if (ui.fIO === 'outdoor') list = list.filter((c) => !c.indoor);
  if (ui.fSurface) list = list.filter((c) => c.surface === ui.fSurface);
  list.sort((a, b) => (ui.cSort === 'price' ? a.price - b.price : ui.cSort === 'rating' ? b.rating - a.rating : a.dist - b.dist));
  const surfaces = [...new Set(all.map((c) => c.surface))];
  const sel = list.find((c) => c.id === ui.mapSel) || list[0];
  const nBook = s.bookings.filter((b) => b.status === 'active' && b.day >= isoDay(0)).length;
  const cards = list.map((c) => {
    const fn = freeNow(c);
    return `<a class="club${sel && sel.id === c.id && (desk || ui.cityView === 'map') ? ' sel' : ''}" href="#/club/${c.id}">
      <span class="club-art">${courtArt(sp, c.surface, c.id)}<span class="pill glass">${icon('star', 12)} ${c.rating}</span></span>
      <span class="club-main">
        <b>${esc(c.name)}</b>
        <small>${esc(c.area)} · ${c.dist} km</small>
        <span class="tags"><span class="tag">${t(`surf_${c.surface}`)}</span><span class="tag">${c.indoor ? t('indoor') : t('outdoor')}</span><span class="tag">${tn('n_courts', c.courts)}</span></span>
        <span class="club-foot"><span>${t('from_price', { p: `<b>${money(c.price, cy.currency)}</b>` })}<small>/${t('hour_short')}</small></span>${fn ? `<span class="pill ok">${t('free_now_pill')}</span>` : `<span class="pill">${t('busy_now')}</span>`}</span>
      </span>
    </a>`;
  }).join('');
  const map = `<div class="map-wrap">${cityMap(s.city, list, sel?.id, cy.water)}
    ${sel ? `<a class="map-card" href="#/club/${sel.id}"><span class="mini-art">${courtArt(sp, sel.surface, sel.id)}</span><span class="mini-main"><b>${esc(sel.name)}</b><small>${sel.dist} km · ${t(`surf_${sel.surface}`)} · ${t('from_price', { p: money(sel.price, cy.currency) })}</small></span>${icon('right', 18)}</a>` : ''}
    <span class="map-legend">${icon('nav', 12)} ${pick(cy.name)}</span></div>`;
  const filters = `
    <div class="search-row">
      <label class="search">${icon('search', 18)}<input type="search" data-fk="q" data-in="q" data-live="1" value="${esc(ui.in.q || '')}" placeholder="${t('search_courts')}" aria-label="${t('search_courts')}"></label>
      <a class="btn ghost bookings-btn" href="#/bookings">${icon('ticket', 18)}<span>${L('My bookings', 'Мои брони')}</span>${nBook ? `<span class="badge">${nBook}</span>` : ''}</a>
    </div>
    <div class="filters" data-sk="cityf">
      ${chip(t('free_now'), ui.fFree, 'f-free', '', '<i class="dot ok"></i>')}
      ${chip(t('indoor'), ui.fIO === 'indoor', 'f-io', 'data-v="indoor"', icon('roof', 14))}
      ${chip(t('outdoor'), ui.fIO === 'outdoor', 'f-io', 'data-v="outdoor"', icon('sun', 14))}
      <span class="filters-sep"></span>
      ${surfaces.map((sf) => chip(t(`surf_${sf}`), ui.fSurface === sf, 'f-surface', `data-v="${sf}"`, `<i class="sw surf-${sf}"></i>`)).join('')}
      <span class="filters-sep"></span>
      ${chip(L('Nearest', 'Ближе'), ui.cSort === 'dist', 'c-sort', 'data-v="dist"')}${chip(L('Cheapest', 'Дешевле'), ui.cSort === 'price', 'c-sort', 'data-v="price"')}${chip(L('Top rated', 'Лучшие'), ui.cSort === 'rating', 'c-sort', 'data-v="rating"')}
    </div>`;
  const listHtml = list.length ? `<div class="clubs">${cards}</div>` : empty('search', t('no_courts'), t('no_courts_sub'), `<button type="button" class="btn ghost sm" data-a="clear-filters">${t('clear_filters')}</button>`);
  const body = desk
    ? `${filters}<div class="courts-split"><div class="courts-list">${listHtml}</div><div class="courts-map">${map}</div></div>`
    : `${citySeg(ctx, 'courts')}${filters}${seg('cityView', [{ v: 'list', label: t('list'), icon: 'list' }, { v: 'map', label: t('map'), icon: 'map' }], ui.cityView, 'city-view', 'sm full')}
       <div class="after-seg">${ui.cityView === 'map' ? map : listHtml}</div>`;
  return { title: t('courts'), sub: `${pick(cy.name)} · ${tn('n_clubs', list.length)}`, body, head: 'large', ctxChip: true, tab: 'courts' };
}

const DURS = [60, 90, 120];
export function clubScreen(ctx, route) {
  const { s, ui } = ctx;
  const c = club(route.id);
  if (!c) return { title: t('not_found'), body: empty('info', t('not_found'), ''), head: 'nav', back: '#/courts' };
  const cy = city(c.city);
  const sp = c.sports.includes(s.sport) ? s.sport : c.sports[0];
  if (!ui.bk || ui.bk.club !== c.id) ui.bk = { club: c.id, day: isoDay(0), court: 1, start: null, dur: 90, split: false, n: c.sports.includes('padel') && sp === 'padel' ? 4 : 2 };
  const bk = ui.bk;
  const days = Array.from({ length: 10 }, (_, i) => isoDay(i));
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const starts = [];
  for (let m = 7 * 60; m + bk.dur <= 23 * 60; m += 30) starts.push(m);
  const slots = starts.map((m) => {
    const past = bk.day === isoDay(0) && m <= nowMin;
    const free = !past && rangeFree(c.id, bk.day, m, bk.dur, bk.court);
    const on = bk.start === m;
    return `<button type="button" class="slot${free ? '' : ' taken'}${on ? ' sel' : ''}" data-a="slot" data-v="${m}" ${free ? '' : 'disabled'} aria-pressed="${on}">${minToHM(m)}<small>${past ? t('past') : free ? `${L('to', 'до')} ${minToHM(m + bk.dur)}` : t('taken')}</small></button>`;
  }).join('');
  const total = Math.round((c.price * bk.dur) / 60);
  const per = Math.round(total / bk.n);
  const amen = c.amen.map((a) => `<span class="amen">${icon({ lights: 'bulb', shower: 'drop', cafe: 'cup', parking: 'parking', ac: 'snow', shop: 'bag', coach: 'whistle', pool: 'waves' }[a], 18)}<small>${t(`am_${a}`)}</small></span>`).join('');
  const courtCards = Array.from({ length: c.courts }, (_, i) => {
    const k = i + 1;
    const freeToday = freeCourts({ ...c, courts: 1, id: c.id }, bk.day, 18 * 60, 60);
    return `<button type="button" class="court-card${bk.court === k ? ' on' : ''}" data-a="bk-court" data-v="${k}" aria-pressed="${bk.court === k}">
      <span class="cc-art">${courtArt(sp, c.surface, `${c.id}-${k}`)}</span><b>${t('court_n', { n: k })}</b><small>${k <= Math.ceil(c.courts / 3) && c.courts > 3 ? L('Show court', 'Центральный') : c.indoor ? t('indoor') : t('outdoor')}</small>${freeToday != null ? '' : ''}</button>`;
  }).join('');
  const comm = COMMUNITIES.find((x) => x.club === c.id);
  const body = `
    <div class="club-hero">${courtArt(sp, c.surface, `${c.id}h`, { cls: 'tall' })}
      <div class="club-hero-info"><span class="pill glass">${icon('star', 12)} ${c.rating}</span><h1>${esc(c.name)}</h1><p>${icon('pin', 14)} ${esc(c.area)}, ${pick(cy.name)} · ${c.dist} km</p></div>
    </div>
    <div class="club-grid">
      <div>
        <div class="tags lg"><span class="tag">${t(`surf_${c.surface}`)}</span><span class="tag">${c.indoor ? t('indoor') : t('outdoor')}</span><span class="tag">${tn('n_courts', c.courts)}</span>${c.sports.map((x) => `<span class="tag">${sportIc(x, 13)} ${t(`sp_${x}`)}</span>`).join('')}</div>
        <div class="amens">${amen}</div>
        ${comm ? `<a class="comm-link" href="#/community/${comm.id}"><span class="comm-ic" style="--h:${comm.hue}">${icon('users', 18)}</span><span><b>${esc(pick(comm.name))}</b><small>${tn('n_members', comm.count)} · ${L('Club community', 'Сообщество клуба')}</small></span>${icon('right', 18)}</a>` : ''}
        <section class="block booking-box">
          ${secHead(t('book_a_court'), '', L('Pick a day, duration, court and start time', 'Выберите день, длительность, корт и время'))}
          <div class="days" data-sk="days">${days.map((d) => { const p = dayParts(d); return `<button type="button" class="day${bk.day === d ? ' on' : ''}" data-a="bk-day" data-v="${d}" aria-pressed="${bk.day === d}"><small>${p.wd}</small><b>${p.d}</b></button>`; }).join('')}</div>
          <h3 class="q">${t('duration')}</h3>
          ${seg('bkdur', DURS.map((v) => ({ v: String(v), label: v === 60 ? L('1 h', '1 ч') : v === 90 ? L('1.5 h', '1,5 ч') : L('2 h', '2 ч') })), String(bk.dur), 'bk-dur', 'full')}
          <h3 class="q">${L('Court', 'Корт')}</h3>
          <div class="court-cards" data-sk="ccards">${courtCards}</div>
          <h3 class="q">${L('Start time', 'Время начала')}</h3>
          <div class="slots">${slots}</div>
        </section>
      </div>
      <aside class="book-summary${bk.start != null ? ' ready' : ''}">
        <h3>${t('summary')}</h3>
        <dl>
          <div><dt>${t('date')}</dt><dd>${dayLabel(bk.day)}</dd></div>
          <div><dt>${t('court')}</dt><dd>${t('court_n', { n: bk.court })}</dd></div>
          <div><dt>${t('time')}</dt><dd>${bk.start != null ? `${minToHM(bk.start)}–${minToHM(bk.start + bk.dur)}` : '·'}</dd></div>
          <div><dt>${t('duration')}</dt><dd>${bk.dur} ${t('min')}</dd></div>
        </dl>
        <div class="split-box">
          <div class="set-row compact">${icon('split', 20)}<span><b>${L('Split the price', 'Разделить оплату')}</b><small>${L('Each player pays their share in the app', 'Каждый игрок платит свою долю в приложении')}</small></span>${toggle(bk.split, 'bk-split', '', L('Split the price', 'Разделить оплату'))}</div>
          ${bk.split ? `<div class="split-n"><span>${L('Players', 'Игроков')}</span>${stepper('bk-split-n', bk.n, '', { min: 2, max: 4, label: L('Players', 'Игроков') })}<span class="per"><b>${money(per, cy.currency)}</b><small>${L('per player', 'с игрока')}</small></span></div>` : ''}
        </div>
        <div class="total"><span>${t('total')}</span><b>${money(total, cy.currency)}</b></div>
        <button type="button" class="btn primary block" data-a="bk-confirm" ${bk.start != null ? '' : 'disabled'}>${icon('check', 18)}${bk.start != null ? (bk.split ? L(`Pay my share ${money(per, cy.currency)}`, `Оплатить долю ${money(per, cy.currency)}`) : t('confirm_booking')) : t('pick_slot')}</button>
        <button type="button" class="btn ghost block" data-a="create-at" data-id="${c.id}">${icon('plus', 18)}${t('create_match_here')}</button>
        <p class="hint">${icon('info', 14)} ${L('Demo booking: no payment is taken. ', 'Демо-бронь: оплата не списывается. ')}${t('free_cancel')}</p>
      </aside>
    </div>`;
  return { title: c.name, sub: `${pick(cy.name)} · ${t(`surf_${c.surface}`)}`, body, head: 'nav', back: '#/courts', bare: true, tab: 'courts' };
}

export function bookingsScreen(ctx) {
  const { s, ui } = ctx;
  const today = isoDay(0);
  const up = s.bookings.filter((b) => b.status === 'active' && b.day >= today).sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
  const past = s.bookings.filter((b) => b.status !== 'active' || b.day < today).sort((a, b) => (b.day + b.start).localeCompare(a.day + a.start));
  const tab = ui.bkTab || 'up';
  const list = tab === 'up' ? up : past;
  const card = (b) => {
    const c = club(b.club);
    const cur = curOf(c.city);
    const m = b.match ? s.matches.find((x) => x.id === b.match) : null;
    return `<article class="bcard${b.status === 'cancelled' ? ' cancelled' : ''}">
      <div class="bcard-art">${courtArt(c.sports[0], c.surface, `${c.id}bk`)}<span class="pill glass">${b.status === 'cancelled' ? L('Cancelled', 'Отменена') : b.day < today ? L('Played', 'Сыграно') : L('Confirmed', 'Подтверждена')}</span></div>
      <div class="bcard-main">
        <a href="#/club/${c.id}"><b>${esc(c.name)}</b></a>
        <span class="muted">${dayLabel(b.day)}, ${minToHM(b.start)}–${minToHM(b.start + b.dur)} · ${t('court_n', { n: b.court })}</span>
        <div class="bcard-total"><span>${t('total')}</span><b>${money(b.price, cur)}</b></div>
        ${b.split ? `<div class="split-list">${b.split.map((x) => { const p = player(x.id); return `<span class="split-p${x.paid ? ' paid' : ''}" title="${esc(p.name)}">${avatar(p, 28)}<small>${x.paid ? icon('check', 12) : icon('clock', 12)}${money(x.amount, cur)}</small></span>`; }).join('')}</div>` : ''}
        ${m ? `<a class="link" href="#/match/${m.id}">${icon('calendar', 14)} ${L('Linked match', 'Связанный матч')}</a>` : ''}
        ${b.status === 'active' && b.day >= today ? `<div class="row-btns">
          ${b.split && b.split.some((x) => !x.paid) ? `<button type="button" class="btn sm ghost" data-a="bk-remind" data-id="${b.id}">${icon('bell', 16)}${L('Remind to pay', 'Напомнить')}</button>` : ''}
          ${!m ? `<button type="button" class="btn sm ghost" data-a="bk-find" data-id="${b.id}">${icon('users', 16)}${t('find_players')}</button>` : ''}
          <button type="button" class="btn sm ghost danger-text" data-a="sheet" data-v="confirm-cancel" data-id="${b.id}">${icon('x', 16)}${t('cancel')}</button>
        </div>` : ''}
      </div>
    </article>`;
  };
  const body = `${seg('bktab', [{ v: 'up', label: `${L('Upcoming', 'Предстоящие')} · ${up.length}` }, { v: 'past', label: `${L('History', 'История')} · ${past.length}` }], tab, 'bk-tab', 'full')}
    <div class="after-seg">${list.length ? `<div class="bookings">${list.map(card).join('')}</div>` : empty('ticket', L('No bookings yet', 'Броней пока нет'), L('Book a court at any club in the city.', 'Забронируйте корт в любом клубе города.'), `<a class="btn primary sm" href="#/courts">${t('book_court')}</a>`)}</div>`;
  return { title: L('My bookings', 'Мои брони'), body, head: 'nav', back: '#/courts', tab: 'courts' };
}

// ---------------------------------------------------------------------------
// handlers
// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  return {
    'f-sport'(el) { ui.f.sport = el.dataset.v; if (el.dataset.v !== 'all') act.setSport(el.dataset.v); else app.render(); },
    'f-day'(el) { ui.f.day = el.dataset.v; app.render(); },
    'f-clear'() { ui.f = { ...ui.f, day: 'all', time: 'any', format: 'any', near: false, dist: 'any', sport: 'all' }; app.render(); },
    'toggle-join'(el) { const j = act.toggleJoin(el.dataset.id); app.toast(j ? t('join_sent') : t('join_removed')); },
    'accept-app'(el) { act.acceptApplicant(el.dataset.id, el.dataset.v); app.toast(L('Player added to your match', 'Игрок добавлен в матч')); },
    'decline-app'(el) { act.declineApplicant(el.dataset.id, el.dataset.v); app.toast(L('Request declined', 'Заявка отклонена')); },
    'live-quick'() {
      const m = myUpcoming().find((x) => x.teams.flat().every(Boolean)) || myUpcoming()[0];
      if (!m) { app.toast(L('Create a match first', 'Сначала создайте матч')); return; }
      app.go(`#/live/${m.id}`);
    },
    'rb-tab'(el) { ui.rbTab = el.dataset.v; app.render(); },
    'rb-scope'(el) { ui.rbScope = el.dataset.v; app.render(); },
    'rb-period'(el) { ui.rbPeriod = el.dataset.v; app.render(); },
    'rb-tier'(el) { ui.rbTier = el.dataset.v === '' ? null : Number(el.dataset.v); app.render(); },
    'scroll-me'() { const row = app.root.querySelector('[data-me-row]'); if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1200); } },
    'h2h-swap'() { [ui.h2hA, ui.h2hB] = [ui.h2hB, ui.h2hA]; app.render(); },
    'feed-type'(el) { ui.feedType = el.dataset.v; app.render(); },
    'feed-sport'() { ui.feedSport = !ui.feedSport; app.render(); },
    like(el) { act.toggleLike(el.dataset.id); },
    'go-tab'(el) { app.go(`#/${el.dataset.v}`); },
    'f-free'() { ui.fFree = !ui.fFree; app.render(); },
    'f-io'(el) { ui.fIO = ui.fIO === el.dataset.v ? 'all' : el.dataset.v; app.render(); },
    'f-surface'(el) { ui.fSurface = ui.fSurface === el.dataset.v ? null : el.dataset.v; app.render(); },
    'c-sort'(el) { ui.cSort = el.dataset.v; app.render(); },
    'clear-filters'() { ui.fFree = false; ui.fIO = 'all'; ui.fSurface = null; ui.in.q = ''; app.render(); },
    'city-view'(el) { ui.cityView = el.dataset.v; app.render(); },
    'map-pin'(el) { ui.mapSel = el.dataset.id; app.render(); },
    'bk-day'(el) { ui.bk.day = el.dataset.v; ui.bk.start = null; app.render(); },
    'bk-dur'(el) { ui.bk.dur = Number(el.dataset.v); ui.bk.start = null; app.render(); },
    'bk-court'(el) { ui.bk.court = Number(el.dataset.v); ui.bk.start = null; app.render(); },
    slot(el) { const m = Number(el.dataset.v); ui.bk.start = ui.bk.start === m ? null : m; app.render(); },
    'bk-split'() { ui.bk.split = !ui.bk.split; app.render(); },
    'bk-split-n'(el) { ui.bk.n = Math.max(2, Math.min(4, ui.bk.n + Number(el.dataset.v))); app.render(); },
    'bk-confirm'() {
      const b = ui.bk;
      if (!b || b.start == null) return;
      const c = club(b.club);
      const total = Math.round((c.price * b.dur) / 60);
      let split = null;
      if (b.split) {
        const per = Math.round(total / b.n);
        const friends = ['phuket-1', 'phuket-0', 'phuket-5'].map(player).filter(Boolean);
        const others = (store.s.city === 'phuket' ? friends : PLAYERS_IN(store.s.city)).slice(0, b.n - 1);
        split = [{ id: ME_ID, amount: per, paid: true }, ...others.map((p) => ({ id: p.id, amount: per, paid: false }))];
      }
      const booking = { club: b.club, day: b.day, start: b.start, dur: b.dur, court: b.court, price: total, split };
      const id = act.book(booking);
      ui.bk = { ...b, start: null };
      app.openSheet('booked', { booking: { ...booking, id } });
    },
    'create-at'(el) { app.openCreate({ club: el.dataset.id }); },
    'bk-tab'(el) { ui.bkTab = el.dataset.v; app.render(); },
    'bk-remind'(el) { act.remindSplit(el.dataset.id); app.toast(L('Reminder sent', 'Напоминание отправлено')); },
    'bk-find'(el) {
      const b = store.s.bookings.find((x) => x.id === el.dataset.id);
      if (!b) return;
      app.openCreate({ club: b.club, day: b.day, time: minToHM(b.start), duration: Math.min(120, b.dur), step: 3, mode: 'open' });
    },
  };
};
import { cityPlayers } from './data.js';
const PLAYERS_IN = (cityId) => cityPlayers(cityId).map((p) => player(p.id));
export { hmToMin };
