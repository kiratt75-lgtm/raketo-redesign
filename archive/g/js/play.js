// Play: open games, my games, match page, live scoring, Americano board, player page.
import { ME_ID } from '../../core/data.js';
import {
  store, act, player, club, ratingOf, myUpcoming, myTeamIdx, winnerIdx, teamRating, winOdds, h2h, americanoStandings,
} from '../../core/store.js';
import { livePointLabel, liveCallout, setsToWin } from '../../core/scoring.js';
import { t, L, pick, dayLabel, timeAgo, tn } from '../../core/i18n.js';
import {
  icon, avatar, avatarStack, esc, secHead, empty, row, seg, chip, toggle, stepper, stars, pill, fmtR, fmtR3, fmtD, delta,
  tierName, sportName, fmtName, shortName, nameOf, courtArt, cityName, sportIc, isPremium, monogram,
} from './ui.js';
import { openCalls, callCard, whenBlock, teamNames, playersLine, myOdds, matchChatId, LV } from './common.js';
import { requestRows } from './home.js';

const DAY_F = () => [['all', L('Any day', 'Любой день')], ['today', t('today')], ['tomorrow', t('tomorrow')], ['weekend', L('Weekend', 'Выходные')], ['week', t('this_week')]];
const TIME_F = () => [['any', L('Any time', 'Любое время')], ['morn', L('Morning', 'Утро')], ['day', L('Daytime', 'День')], ['eve', L('Evening', 'Вечер')]];
const FMT_F = () => [['any', L('Any format', 'Любой формат')], ['singles', t('fmt_singles')], ['doubles', t('fmt_doubles')]];
const DIST_F = () => [['any', L('Any distance', 'Любое расстояние')], ['3', L('Within 3 km', 'До 3 км')], ['5', L('Within 5 km', 'До 5 км')], ['10', L('Within 10 km', 'До 10 км')]];
const LVL_F = () => [['any', L('Any level', 'Любой уровень')], ['near', L('Near my level', 'Мой уровень')]];

function filterSummary(s, f) {
  const parts = [f.sport === 'all' ? L('All sports', 'Все виды') : sportName(f.sport || s.sport)];
  const lab = (list, v) => (list.find((x) => x[0] === String(v)) || list[0])[1];
  if (f.day !== 'all') parts.push(lab(DAY_F(), f.day));
  if (f.time !== 'any') parts.push(lab(TIME_F(), f.time));
  if (f.level !== 'any') parts.push(lab(LVL_F(), f.level));
  if (f.format !== 'any') parts.push(lab(FMT_F(), f.format));
  if (f.dist !== 'any') parts.push(lab(DIST_F(), f.dist));
  return parts.join(' · ');
}
const activeFilters = (f) => ['day', 'time', 'level', 'format', 'dist'].filter((k) => !['all', 'any'].includes(String(f[k]))).length + (f.sport === 'all' ? 1 : 0);

// ---------------------------------------------------------------------------
export function playScreen(ctx) {
  const { s, ui, desk } = ctx;
  const tab = ui.playTab || 'open';
  const f = ui.f;
  const openPart = () => {
    const list = openCalls(s, f);
    const n = activeFilters(f);
    const days = DAY_F().slice(0, 4);
    return `<div class="chips scroll" data-sk="pf">
        <button type="button" class="chip${n ? ' on' : ''}" data-a="sheet" data-v="filters">${icon('sliders', 18)}${L('Filters', 'Фильтры')}${n ? ` <span class="num">${n}</span>` : ''}</button>
        ${days.map(([v, l]) => chip(l, f.day === v, 'pf-day', `data-v="${v}"`)).join('')}
      </div>
      ${list.length ? `<p class="list-note">${esc(filterSummary(s, f))} · ${L(`${list.length} open games`, `открытых игр: ${list.length}`)}</p>
        <div class="games">${list.slice(0, ui.playMore ? 60 : 8).map((c) => callCard(s, c, { showSport: f.sport === 'all' })).join('')}</div>
        ${list.length > 8 && !ui.playMore ? `<button type="button" class="btn btn-quiet block mt" data-a="play-more">${L('Show more', 'Показать ещё')}</button>` : ''}`
        : empty('play', t('no_calls'), t('no_calls_sub'), `<button type="button" class="btn btn-quiet" data-a="ff-reset">${t('clear_filters')}</button>`)}`;
  };
  const minePart = (first) => {
    const up = myUpcoming();
    const ams = s.americanos.filter((a) => a.status === 'live');
    return `${requestRows(s)}
      <section class="sec${first ? ' first' : ''}">${secHead(L('Upcoming matches', 'Ближайшие матчи'))}
        ${up.length ? `<div class="card list">${up.map((m) => upcomingRow(m)).join('')}</div>` : empty('calendar', t('no_upcoming'), t('no_upcoming_sub'))}</section>
      ${ams.length ? `<section class="sec">${secHead(L('Americano and Vaticano', 'Американо и Ватикано'))}<div class="card list">${ams.map((a) => row({ href: `#/americano/${a.id}`, lead: `<span class="round-ic">${icon('refresh', 20)}</span>`, title: `${fmtName(a.kind)} · ${esc(club(a.club).name)}`, sub: `${esc(dayLabel(a.day))}, ${a.time} · ${tn('n_players', a.players.length)}`, trail: pill(L('Live', 'Идёт'), 'pill-green') })).join('')}</div></section>` : ''}
      <section class="sec"><div class="card list">${row({ href: '#/archive', lead: `<span class="round-ic">${icon('list', 20)}</span>`, title: t('match_archive'), sub: L('Every finished match with scores', 'Все сыгранные матчи со счётом') })}</div></section>`;
  };
  const createBtn = `<button type="button" class="btn ${desk ? 'btn-primary' : 'btn-quiet'} btn-sm" data-a="create">${icon('plus', 18)}${L('Create', 'Создать')}</button>`;
  const base = { tab: 'play', title: L('Play', 'Игра'), back: ctx.mode === 'mobile' ? '#/home' : null, tools: createBtn };
  if (desk) return { ...base, sub: L(`Who, where and when is playing in ${cityName(s.city)}`, `Кто, где и когда играет: ${cityName(s.city)}`), body: `<section class="sec first">${secHead(L('Open games', 'Открытые игры'))}${openPart()}</section>`, right: minePart(true) };
  return {
    ...base,
    body: `${seg([{ v: 'open', label: L('Open games', 'Открытые игры') }, { v: 'mine', label: L('My games', 'Мои игры') }], tab, 'play-tab', '', 'full')}
      <div class="play-body">${tab === 'open' ? openPart() : minePart(true)}</div>`,
  };
}
function upcomingRow(m) {
  const c = club(m.club);
  const opp = m.teams[1 - myTeamIdx(m)];
  const missing = m.teams.flat().filter((x) => !x).length;
  return row({
    href: `#/match/${m.id}`, lead: whenBlock(m.day, m.time),
    title: missing ? `${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}` : `${t('vs')} ${esc(opp.map((id) => shortName(player(id))).join(' + '))}`,
    sub: `${esc(c.name)}${missing ? ` · ${L(`${missing} open spot${missing > 1 ? 's' : ''}`, `свободно мест: ${missing}`)}` : ` · ${sportName(m.sport)}`}`,
  });
}

// ---------------------------------------------------------------------------
// MATCH
// ---------------------------------------------------------------------------
function scoreTable(m) {
  const mi = myTeamIdx(m);
  const w = winnerIdx(m.sets);
  const head = m.sets.map((_, i) => `<span>${m.stb && i === m.sets.length - 1 ? L('TB', 'ТБ') : i + 1}</span>`).join('');
  const r = (ti) => `<div class="st-row${w === ti ? ' win' : ''}"><span class="st-name">${avatarStack(m.teams[ti].map(player), 32)}<b>${esc(teamNames(m, ti))}</b>${w === ti ? icon('check', 18, 'st-check') : ''}</span>${m.sets.map((x, i) => `<span class="num${x[ti] > x[1 - ti] ? ' w' : ''}">${x[ti]}${m.tbs && m.tbs[i] && x[ti] < x[1 - ti] ? `<sup>${m.tbs[i][ti]}</sup>` : ''}</span>`).join('')}</div>`;
  return `<div class="score-table" style="--n:${m.sets.length}"><div class="st-row head"><span>${L('Sets', 'Сеты')}</span>${head}</div>${r(mi)}${r(1 - mi)}</div>`;
}
function ratingChanges(m) {
  const ids = m.teams.flat().filter(Boolean);
  const rows = m.deltas ? ids.map((id) => ({ id, d: m.deltas[id] })) : [{ id: ME_ID, d: m.delta }];
  if (!m.rated) return `<p class="note">${icon('info', 18)}<span>${t('practice_no_rating')}</span></p>`;
  return `<div class="card list">${rows.map((x) => { const p = player(x.id); return `<div class="row">${avatar(p, 36)}<span class="row-main"><b>${esc(nameOf(p))}</b><small class="num">${fmtR3(ratingOf(p, m.sport))}</small></span><span class="row-trail">${delta(x.d || 0)}</span></div>`; }).join('')}</div>`;
}
export function matchScreen(ctx, route) {
  const { s, ui, desk } = ctx;
  const m = s.matches.find((x) => x.id === route.id);
  if (!m) return { title: t('match_details'), back: '#/play', tab: 'play', body: empty('calendar', L('This match is no longer here', 'Этого матча больше нет'), L('It may have been cancelled.', 'Возможно, его отменили.')) };
  const c = club(m.club);
  const done = m.status === 'done';
  const mi = myTeamIdx(m);
  const won = done && winnerIdx(m.sets) === mi;
  const call = m.call ? s.calls.find((x) => x.id === m.call) : null;
  const missing = m.teams.flat().filter((x) => !x).length;
  const liked = s.liked.includes(`m:${m.id}`);
  const act1 = (attrs, ic, label, tag = 'button') => `<${tag} class="act" ${attrs}><span class="act-ic">${icon(ic, 22)}</span><span>${label}</span></${tag}>`;
  const hero = `<section class="m-hero">
      <div class="m-art">${courtArt(m.sport)}</div>
      <div class="m-hero-text">
        <p class="label">${sportName(m.sport)} · ${fmtName(m.format)} · ${m.rated ? t('rating_match') : t('friendly')}</p>
        <h2 class="m-when">${done ? (won ? L('You won', 'Вы победили') : L('You lost', 'Вы проиграли')) : `${esc(dayLabel(m.day))}, <span class="num">${m.time}</span>`}${done && m.rated ? ` ${delta(m.delta || 0)}` : ''}</h2>
        <p class="muted">${done ? `${esc(dayLabel(m.day))}, <span class="num">${m.time}</span> · ` : ''}${esc(c.name)} · ${m.duration} ${t('min')}</p>
      </div>
    </section>`;
  const details = `<section class="sec">${secHead(L('Details', 'Детали'))}<div class="card list">
        ${row({ lead: monogram(c.name), title: esc(c.name), sub: `${esc(c.area)} · ${c.dist} ${L('km', 'км')} · ${t(`surf_${c.surface}`)}`, href: `#/club/${c.id}` })}
        ${row({ lead: `<span class="round-ic">${icon('target', 20)}</span>`, title: m.levelMin != null ? t('lvl_range', { a: Number(m.levelMin).toFixed(1), b: Number(m.levelMax).toFixed(1) }) : L('Any level', 'Любой уровень'), sub: m.rated ? t('rating_match_sub') : t('practice_no_rating') })}
      </div></section>`;
  let main = '';
  let right = '';
  if (done) {
    const extras = `<section class="sec">${secHead(t('photos'))}
        <div class="photos">${m.photos.map((ph, i) => `<span class="photo" role="img" aria-label="${t('photos')} ${i + 1}">${icon('photo', 26)}</span>`).join('')}
          <button type="button" class="photo add" data-a="add-photo" data-id="${m.id}">${icon('camera', 24)}<span>${t('add_photo')}</span></button></div>
        <div class="card list mt">
          ${row({ lead: `<span class="round-ic">${icon('video', 20)}</span>`, title: m.video ? L('Match video', 'Видео матча') : L('Add a video link', 'Добавить ссылку на видео'), sub: m.video ? esc(m.video) : L('YouTube, Vimeo or Google Drive', 'YouTube, Vimeo или Google Drive'), a: 'sheet', attrs: `data-v="video" data-id="${m.id}"` })}
          <div class="row"><span class="row-main"><b>${L('Your review', 'Ваш отзыв')}</b></span>${stars((m.review && m.review.stars) || 0, 'review-star', 22)}</div>
        </div>
      </section>`;
    const comments = `<section class="sec">${secHead(t('comments'))}
        ${m.comments.length ? `<div class="comments">${m.comments.map((cm) => { const p = player(cm.by); return `<div class="cm">${avatar(p, 36)}<div><b>${esc(nameOf(p))}</b><p>${esc(pick(cm.text))}</p><small>${timeAgo(cm.at, true)}</small></div></div>`; }).join('')}</div>` : `<p class="muted">${t('no_comments')}</p>`}
        <form class="composer" data-a="comment" data-id="${m.id}"><input class="input" type="text" data-fk="cm-${m.id}" data-in="cdraft" value="${esc(ui.in.cdraft || '')}" placeholder="${t('write_comment')}" aria-label="${t('write_comment')}" autocomplete="off" enterkeyhint="send"><button type="submit" class="icon-btn filled" aria-label="${t('send')}">${icon('send', 20)}</button></form>
      </section>`;
    const changes = `<section class="sec">${secHead(t('rating_change'))}${ratingChanges(m)}</section>`;
    main = `<section class="sec first"><div class="card">${scoreTable(m)}</div>
        <div class="acts">
          <button type="button" class="act${liked ? ' on' : ''}" data-a="like-match" data-id="${m.id}" aria-pressed="${liked}"><span class="act-ic">${icon('heart', 22)}</span><span class="num">${m.likes + (liked ? 1 : 0)}</span></button>
          ${act1(`type="button" data-a="share" data-v="#/match/${m.id}"`, 'share', t('share'))}
          ${act1(`type="button" data-a="rematch" data-id="${m.id}"`, 'refresh', L('Rematch', 'Реванш'))}
        </div>
      </section>${desk ? '' : changes}${extras}${comments}`;
    if (desk) right = `${changes.replace('class="sec"', 'class="sec first"')}${details}`;
    else main += details;
  } else {
    const odds = myOdds(m);
    const cancel = `<button type="button" class="btn btn-text danger block mt" data-a="sheet" data-v="confirm" data-k="cancel-match" data-id="${m.id}">${L('Cancel match', 'Отменить матч')}</button>`;
    main = `<section class="sec first"><div class="card vs-card">
        ${playersLine(m)}
        ${missing ? `<p class="vs-note">${L(`${missing} open spot${missing > 1 ? 's' : ''}. Players near your level can ask to join.`, `Свободно мест: ${missing}. Игроки вашего уровня могут попроситься в игру.`)}</p>`
          : `<div class="odds"><span>${L('Your win chance', 'Ваш шанс на победу')}</span><span class="odds-bar" aria-hidden="true"><i style="width:${Math.round(odds * 100)}%"></i></span><b class="num">${Math.round(odds * 100)}%</b></div>`}
      </div>
      <button type="button" class="btn btn-primary block mt" data-a="enter-score" data-id="${m.id}">${t('enter_score')}</button>
      <div class="acts">
        ${act1(`href="#/live/${m.id}"`, 'bolt', L('Live score', 'Живой счёт'), 'a')}
        ${act1(`type="button" data-a="match-chat" data-id="${m.id}"`, 'chat', L('Chat', 'Чат'))}
        ${act1(`type="button" data-a="directions" data-v="${esc(c.name)}"`, 'nav', L('Directions', 'Маршрут'))}
        ${missing ? act1(`type="button" data-a="invite-more" data-id="${m.id}"`, 'send', L('Invite', 'Позвать')) : act1(`type="button" data-a="share" data-v="#/match/${m.id}"`, 'share', t('share'))}
      </div></section>
      ${call && call.applicants.length ? requestRows(s) : ''}`;
    if (desk) right = `${details.replace('class="sec"', 'class="sec first"')}${cancel}`;
    else main += `${details}${cancel}`;
  }
  return { title: done ? t('match_result') : t('match_details'), back: done ? '#/archive' : '#/play', tab: 'play', cls: 'match', ownTitle: true, body: hero + main, right: right || undefined };
}

// ---------------------------------------------------------------------------
// LIVE SCORE (full screen)
// ---------------------------------------------------------------------------
const CALL = {
  deuce: { en: 'Deuce', ru: 'Ровно' }, advantage: { en: 'Advantage', ru: 'Больше' }, golden: { en: 'Golden point', ru: 'Золотое очко' },
  tiebreak: { en: 'Tiebreak', ru: 'Тай-брейк' }, super_tb: { en: 'Super tiebreak to 10', ru: 'Супер тай-брейк до 10' }, game_point: { en: 'Game point', ru: 'Гейм-бол' },
  match: { en: 'Match over', ru: 'Матч окончен' },
};
export function liveScreen(ctx, route) {
  const { s, ui } = ctx;
  const m = s.matches.find((x) => x.id === route.id);
  if (!m) return { full: true, body: `<div class="live live-setup">${empty('bolt', t('not_found'), '', '<a class="btn btn-secondary" href="#/home">OK</a>')}</div>` };
  const LV0 = s.lives && s.lives[m.id];
  const name = (ti) => teamNames(m, ti);
  const top = `<header class="live-top">
    <a class="icon-btn" href="#/match/${m.id}" aria-label="${t('close')}">${icon('x', 24)}</a>
    <span class="live-title"><b>${L('Live score', 'Живой счёт')}</b><small>${sportName(m.sport)} · ${esc(club(m.club).name)}</small></span>
    ${LV0 ? `<button type="button" class="icon-btn" data-a="live-undo" data-id="${m.id}" aria-label="${L('Undo last point', 'Отменить очко')}" ${LV0.states.length > 1 ? '' : 'disabled'}>${icon('undo', 24)}</button>` : '<span class="icon-btn" aria-hidden="true"></span>'}
  </header>`;
  if (!LV0) {
    const o = ui.liveOpts && ui.liveOpts.id === m.id ? ui.liveOpts : (ui.liveOpts = { id: m.id, server: 0, superTb: m.sport === 'padel', golden: m.sport === 'padel', bestOf: 5 });
    return { full: true, body: `<div class="live live-setup">${top}
      <div class="live-setup-in">
        <h2>${L('Ready to keep score?', 'Готовы вести счёт?')}</h2>
        <p class="muted">${L('Tap the side that won the point. Games, sets, tiebreaks and serve change on their own.', 'Нажимайте на сторону, выигравшую очко. Геймы, сеты, тай-брейки и подача считаются сами.')}</p>
        <div class="field"><span class="label">${L('First serve', 'Первая подача')}</span>${seg([{ v: 0, label: name(0) }, { v: 1, label: name(1) }], o.server, 'live-opt', 'data-k="server"', 'full')}</div>
        ${m.sport !== 'squash' ? `<div class="card list">
          <div class="row"><span class="row-main"><b>${L('Super tiebreak for the 3rd set', 'Супер тай-брейк вместо 3-го сета')}</b><small>${L('First to 10, win by 2', 'До 10 очков, разница 2')}</small></span>${toggle(o.superTb, 'live-opt', 'data-k="superTb"', 'super tiebreak')}</div>
          <div class="row"><span class="row-main"><b>${L('Golden point', 'Золотое очко')}</b><small>${L('At 40-40 the next point wins the game', 'При 40:40 следующее очко решает гейм')}</small></span>${toggle(o.golden, 'live-opt', 'data-k="golden"', 'golden point')}</div></div>`
        : `<div class="field"><span class="label">${L('Match length', 'Длина матча')}</span>${seg([{ v: 3, label: L('Best of 3', 'До 2 побед') }, { v: 5, label: L('Best of 5', 'До 3 побед') }], o.bestOf, 'live-opt', 'data-k="bestOf"', 'full')}</div>`}
        <button type="button" class="btn btn-primary block" data-a="live-start" data-id="${m.id}">${L('Start match', 'Начать матч')}</button>
      </div></div>` };
  }
  const st = LV0.states[LV0.states.length - 1];
  const sets = (ti) => st.sets.map((x, i) => `<span class="ls-set num${x[ti] > x[1 - ti] ? ' w' : ''}">${x[ti]}${st.tbs[i] && x[ti] < x[1 - ti] ? `<sup>${st.tbs[i][ti]}</sup>` : ''}</span>`).join('');
  const winLine = (ti) => { const mine = ti === myTeamIdx(m); const n = name(ti); return mine && m.teams[ti].length === 1 ? L('You win', 'Вы победили') : L(`${esc(n)} ${m.teams[ti].length > 1 ? 'win' : 'wins'}`, `Победа: ${esc(n)}`); };
  const callout = liveCallout(st);
  const need = setsToWin(m.sport, st.bestOf);
  const pad = (ti) => `<button type="button" class="pad${st.server === ti && !st.done ? ' serving' : ''}" data-a="live-point" data-id="${m.id}" data-v="${ti}" ${st.done ? 'disabled' : ''} aria-label="${L('Point to', 'Очко:')} ${esc(name(ti))}">
      <span class="pad-head"><span class="pad-name">${st.server === ti && !st.done ? `<i class="serve-dot" aria-hidden="true"></i>` : ''}${esc(name(ti))}</span>${st.server === ti && !st.done ? `<span class="serve">${L('Serving', 'Подаёт')}</span>` : ''}</span>
      <span class="pad-pts num">${st.done ? (st.winner === ti ? icon('trophy', 64) : '') : livePointLabel(st, ti)}</span>
      <span class="pad-foot"><span class="ls-sets">${sets(ti)}${!st.done && m.sport !== 'squash' && !st.stb ? `<span class="ls-set cur num">${st.games[ti]}</span>` : ''}</span><span class="pad-label">${m.sport === 'squash' ? L('Games won', 'Выиграно геймов') : (st.sets.length ? L('Sets · games', 'Сеты · геймы') : L('Games', 'Геймы'))}</span></span>
    </button>`;
  const doneBox = st.done ? `<div class="live-done">
      <span class="done-mark${st.winner === myTeamIdx(m) ? ' gold' : ' muted'}">${icon('trophy', 30)}</span>
      <p class="label">${L('Match over', 'Матч окончен')}</p>
      <h2>${winLine(st.winner)}</h2>
      <p class="score-big num">${st.sets.map((x, i) => (st.stbUsed && i === st.sets.length - 1 ? `[${x[0]}-${x[1]}]` : `${x[0]}-${x[1]}`)).join('  ')}</p>
      <div class="btn-col"><button type="button" class="btn btn-primary block" data-a="live-save" data-id="${m.id}">${t('save_result')}</button><button type="button" class="btn btn-text block" data-a="live-undo" data-id="${m.id}">${icon('undo', 20)}${L('Undo last point', 'Отменить последнее очко')}</button></div>
    </div>` : '';
  return { full: true, body: `<div class="live">${top}
    <div class="pads">${pad(0)}<p class="live-call${callout ? ' on' : ''}" aria-live="polite"><span>${callout ? pick(CALL[callout]) : (m.sport === 'squash' ? L(`First to ${need} games`, `До ${need} побед в геймах`) : L(`First to ${need} sets`, `До ${need} побед в сетах`))}</span></p>${pad(1)}</div>
    <div class="live-foot"><button type="button" class="btn btn-text" data-a="sheet" data-v="confirm" data-k="live-discard" data-id="${m.id}">${L('Discard', 'Сбросить')}</button><span class="muted num">${L(`Point ${st.n}`, `Очко ${st.n}`)}</span></div>
    ${doneBox}
  </div>` };
}

// ---------------------------------------------------------------------------
// AMERICANO / VATICANO
// ---------------------------------------------------------------------------
export function americanoScreen(ctx, route) {
  const { s, ui } = ctx;
  const a = s.americanos.find((x) => x.id === route.id);
  if (!a) return { title: t('not_found'), back: '#/play', tab: 'play', body: empty('refresh', t('not_found')) };
  const c = club(a.club);
  const st = americanoStandings(a);
  const tab = ui.amTab || 'rounds';
  const cur = a.rounds.findIndex((r) => r.matches.some((m) => m.sa == null));
  const allScored = cur === -1;
  const names = (ids) => ids.map((id) => `<span class="am-p${id === ME_ID ? ' me' : ''}">${avatar(player(id), 32)}<span>${esc(shortName(player(id)))}</span></span>`).join('');
  const show = ui.amAll ? a.rounds.map((r, i) => i) : a.rounds.map((r, i) => i).filter((i) => i === cur || (cur === -1 && i === a.rounds.length - 1) || (cur > 0 && i === cur - 1));
  const roundsHtml = show.map((ri) => {
    const rd = a.rounds[ri];
    const isDone = rd.matches.every((m) => m.sa != null);
    return `<section class="am-round${ri === cur ? ' cur' : ''}">
      <header class="am-rh"><b>${L(`Round ${ri + 1}`, `Раунд ${ri + 1}`)}</b>${ri === cur ? pill(L('Now', 'Сейчас'), 'pill-green') : isDone ? pill(`${icon('check', 14)} ${L('Played', 'Сыгран')}`) : ''}</header>
      ${rd.bye.length ? `<p class="muted small">${L('Resting', 'Отдыхают')}: ${rd.bye.map((id) => esc(shortName(player(id)))).join(', ')}</p>` : ''}
      ${rd.matches.map((m, mi) => `<div class="am-match">
        <span class="am-court">${t('court_n', { n: m.court })}</span>
        <div class="am-side${m.sa != null && m.sa > m.sb ? ' w' : ''}">${names(m.a)}</div>
        <div class="am-score">${m.sa == null
          ? (a.status === 'live' ? `<button type="button" class="btn btn-secondary btn-sm" data-a="am-start" data-id="${a.id}" data-r="${ri}" data-m="${mi}">${L('Enter points', 'Внести очки')}</button>` : '<span class="muted">·</span>')
          : a.status === 'live' ? `${stepper('am-score', m.sa, `data-id="${a.id}" data-r="${ri}" data-m="${mi}"`, { min: 0, max: a.points, label: L('Points, first pair', 'Очки первой пары') })}<span class="am-vs num">${m.sb}</span>` : `<b class="num">${m.sa} : ${m.sb}</b>`}</div>
        <div class="am-side${m.sb != null && m.sb > m.sa ? ' w' : ''}">${names(m.b)}</div>
      </div>`).join('')}
    </section>`;
  }).join('');
  const table = `<div class="card list am-table">${st.map((r) => `<a class="row${r.id === ME_ID ? ' me' : ''}" href="#/player/${r.id === ME_ID ? 'me' : r.id}"><span class="rank num">${r.rank}</span>${avatar(player(r.id), 36)}<span class="row-main"><b>${esc(nameOf(player(r.id)))}</b><small class="num">${L(`${r.played} played · ${r.won} won · ${r.diff > 0 ? '+' : ''}${r.diff}`, `Игр ${r.played} · побед ${r.won} · ${r.diff > 0 ? '+' : ''}${r.diff}`)}</small></span><b class="num pts">${r.pts}</b></a>`).join('')}</div>`;
  const canAdd = a.status === 'live' && (a.kind === 'americano' || allScored);
  const winner = a.status === 'done' ? `<div class="card winner-card">${icon('trophy', 28)}<span><small class="label">${t('winner')}</small><b>${esc(nameOf(player(st[0].id)))}</b></span><b class="num">${st[0].pts} ${L('pts', 'очк.')}</b></div>` : '';
  const body = `<section class="m-hero">
      <div class="m-art">${courtArt('padel')}</div>
      <div class="m-hero-text"><p class="label">${a.status === 'live' ? L('In progress', 'Идёт') : L('Finished', 'Завершён')} · ${a.points} ${L('points per game', 'очков в игре')}</p>
        <h2 class="m-when">${fmtName(a.kind)}</h2>
        <p class="muted">${esc(c ? c.name : '')} · ${esc(dayLabel(a.day))}, ${a.time} · ${tn('n_players', a.players.length)}</p></div>
    </section>
    <p class="hint">${a.kind === 'vaticano' ? L('Each new round is drawn from the live table: places 1 and 4 play 2 and 3.', 'Каждый раунд строится по таблице: 1-е и 4-е места против 2-го и 3-го.') : L('Partners change every round. Each player keeps the points their pair scored.', 'Партнёры меняются каждый раунд. Каждый получает очки своей пары.')}</p>
    ${winner}
    ${seg([{ v: 'rounds', label: L('Rounds', 'Раунды') }, { v: 'table', label: L('Table', 'Таблица') }], tab, 'am-tab', '', 'full')}
    <div class="sec first">${tab === 'rounds' ? `<div class="stack">${roundsHtml}</div>
      ${a.rounds.length > show.length ? `<button type="button" class="btn btn-text block" data-a="am-all">${L(`Show all ${a.rounds.length} rounds`, `Показать все раунды (${a.rounds.length})`)}</button>` : ''}
      ${a.status === 'live' ? `<div class="btn-row mt"><button type="button" class="btn btn-secondary" data-a="am-round" data-id="${a.id}" ${canAdd ? '' : 'disabled'}>${a.kind === 'vaticano' ? L('Draw next round', 'Следующий раунд') : L('Add round', 'Добавить раунд')}</button>
        <button type="button" class="btn btn-primary" data-a="sheet" data-v="confirm" data-k="am-finish" data-id="${a.id}">${L('Finish', 'Завершить')}</button></div>` : ''}` : table}</div>`;
  return { title: fmtName(a.kind), back: '#/play', tab: 'play', ownTitle: true, body };
}

// ---------------------------------------------------------------------------
// PLAYER
// ---------------------------------------------------------------------------
export function playerScreen(ctx, route) {
  const { s } = ctx;
  const p = player(route.id);
  if (!p) return { title: t('not_found'), back: '#/rating', body: empty('user', t('not_found')) };
  const sp = p.ratings[s.sport] != null ? s.sport : 'tennis';
  const hh = h2h(ME_ID, p.id, sp);
  const odds = winOdds(s.me.ratings[sp], ratingOf(p, sp));
  const body = `<section class="profile-head">
      ${avatar(p, 88)}
      <h2>${esc(p.name)}</h2>
      <p class="muted">${cityName(p.city)} · ${t('since', { y: p.since })} · ${p.hand === 'left' ? t('lefty') : t('righty')}</p>
      ${isPremium(p) ? `<span class="prem-badge">${icon('crown', 16)}${t('premium')}</span>` : ''}
    </section>
    <div class="btn-row">
      <button type="button" class="btn btn-secondary" data-a="dm" data-id="${p.id}">${t('message')}</button>
      <button type="button" class="btn btn-primary" data-a="invite-player" data-id="${p.id}">${t('invite_to_play')}</button>
    </div>
    <section class="sec">${secHead(L('Ratings', 'Рейтинги'))}<div class="card list">${['tennis', 'padel', 'squash'].filter((x) => p.ratings[x] != null).map((x) => row({ lead: `<span class="round-ic">${sportIc(x, 20)}</span>`, title: sportName(x), sub: tierName(ratingOf(p, x)), trail: `<b class="num big-num">${fmtR3(ratingOf(p, x))}</b>` })).join('')}</div></section>
    <section class="sec">${secHead(t('head2head'), '#/h2h')}<div class="card h2h-mini">
      <div class="h2h-score"><span><b class="num">${Math.max(0, hh.w)}</b><small>${t('you')}</small></span><span class="h2h-dash" aria-hidden="true">:</span><span><b class="num">${Math.max(0, hh.l)}</b><small>${esc(shortName(p))}</small></span></div>
      <p class="muted center">${t('next_odds', { n: Math.round(odds * 100) })}</p></div></section>`;
  return { title: esc(p.name), back: '#/rating', tab: 'rating', ownTitle: true, body };
}

// ---------------------------------------------------------------------------
// SHEETS
// ---------------------------------------------------------------------------
function callSheet(ctx, sh) {
  const { s } = ctx;
  const c = s.calls.find((x) => x.id === sh.id);
  if (!c) return { title: '', body: empty('info', t('not_found')) };
  const host = player(c.by);
  const k = club(c.club);
  const joined = s.joined.includes(c.id);
  const myR = s.me.ratings[c.sport] ?? 3;
  const odds = winOdds(myR, teamRating([c.by, c.partner].filter(Boolean), c.sport));
  return {
    title: L('Open game', 'Открытая игра'), size: 'md',
    body: `<div class="sheet-art">${courtArt(c.sport)}</div>
      <p class="label">${sportName(c.sport)} · ${fmtName(c.format)} · ${c.rated ? t('rating_match') : t('friendly')}</p>
      <h3 class="sheet-display">${esc(dayLabel(c.day))}, <span class="num">${c.time}</span></h3>
      <div class="card list mt">
        ${row({ lead: avatar(host, 44), title: esc(host.name), sub: `<span class="num">${fmtR3(ratingOf(host, c.sport))}</span> · ${tierName(ratingOf(host, c.sport))}`, href: `#/player/${host.id}` })}
        ${c.partner ? row({ lead: avatar(player(c.partner), 44), title: esc(player(c.partner).name), sub: L('Partner', 'Партнёр'), href: `#/player/${c.partner}` }) : ''}
        ${row({ lead: monogram(k.name), title: esc(k.name), sub: `${esc(k.area)} · ${c.dist} ${L('km', 'км')}${c.booked ? ` · ${L('court booked', 'корт забронирован')}` : ''}` })}
        ${row({ lead: `<span class="round-ic">${icon('clock', 20)}</span>`, title: `${c.dur || 90} ${t('min')}`, sub: L(`Level ${LV(c.levelMin, c.levelMax)}`, `Уровень ${LV(c.levelMin, c.levelMax)}`) })}
      </div>
      <div class="odds mt"><span>${L('Your win chance', 'Ваш шанс на победу')}</span><span class="odds-bar" aria-hidden="true"><i style="width:${Math.round(odds * 100)}%"></i></span><b class="num">${Math.round(odds * 100)}%</b></div>`,
    foot: c.myMatch ? `<a class="btn btn-primary block" href="#/match/${c.myMatch}">${t('open_match')}</a>`
      : `<button type="button" class="btn ${joined ? 'btn-secondary' : 'btn-primary'} block" data-a="join" data-id="${c.id}">${joined ? L('Withdraw request', 'Отозвать заявку') : t('want_to_play')}</button>`,
  };
}
function filtersSheet(ctx, sh) {
  const { s, ui } = ctx;
  const d = sh.draft || (sh.draft = { ...ui.f, sport: ui.f.sport || s.sport });
  const grp =(label, key, items) => `<div class="field"><span class="label">${label}</span><div class="chips">${items.map(([v, l]) => chip(l, String(d[key]) === String(v), 'ff', `data-k="${key}" data-v="${v}"`)).join('')}</div></div>`;
  const n = openCalls(s, d).length;
  return {
    title: L('Filters', 'Фильтры'), size: 'md',
    body: `${grp(t('sport'), 'sport', [['all', L('All sports', 'Все виды')], ...['tennis', 'padel', 'squash'].map((x) => [x, sportName(x)])])}
      ${grp(L('Day', 'День'), 'day', DAY_F())}
      ${grp(L('Time', 'Время'), 'time', TIME_F())}
      ${grp(L('Level', 'Уровень'), 'level', LVL_F())}
      ${grp(t('format'), 'format', FMT_F())}
      ${grp(L('Distance', 'Расстояние'), 'dist', DIST_F())}`,
    foot: `<button type="button" class="btn btn-text" data-a="ff-clear">${t('reset')}</button><button type="button" class="btn btn-primary grow" data-a="ff-apply">${L(`Show ${n} games`, `Показать игры: ${n}`)}</button>`,
  };
}
function videoSheet(ctx, sh) {
  const mv = ctx.s.matches.find((x) => x.id === sh.id);
  const d = sh.draft || (sh.draft = { url: (mv && mv.video) || '' });
  const ok = /^https?:\/\/\S+\.\S+/.test(d.url.trim());
  return {
    title: L('Video link', 'Ссылка на видео'), size: 'sm',
    body: `<p class="muted">${L('Paste a link to your match video. Players in the match will see it.', 'Вставьте ссылку на видео матча. Её увидят игроки матча.')}</p>
      <label class="field"><span class="label">URL</span><input class="input" type="url" inputmode="url" data-fk="vid" data-in="d:url" data-live="1" value="${esc(d.url)}" placeholder="https://"></label>
      ${d.url && !ok ? `<p class="err">${icon('info', 18)}${L('Enter a full link starting with https://', 'Введите полную ссылку, начиная с https://')}</p>` : ''}`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="video-save" ${ok ? '' : 'disabled'}>${t('save')}</button>`,
  };
}
const CONFIRMS = {
  'cancel-match': { title: { en: 'Cancel this match?', ru: 'Отменить матч?' }, text: { en: 'Players are notified, the open call closes and any court booking for it is cancelled.', ru: 'Игроки получат уведомление, запрос закроется, бронь корта для матча отменится.' }, yes: { en: 'Cancel match', ru: 'Отменить матч' }, danger: true },
  'live-discard': { title: { en: 'Discard the live score?', ru: 'Сбросить живой счёт?' }, text: { en: 'All points recorded so far will be lost.', ru: 'Все записанные очки будут потеряны.' }, yes: { en: 'Discard', ru: 'Сбросить' }, danger: true },
  'am-finish': { title: { en: 'Finish the session?', ru: 'Завершить сессию?' }, text: { en: 'The table is frozen and the winner is announced.', ru: 'Таблица фиксируется, объявляется победитель.' }, yes: { en: 'Finish', ru: 'Завершить' } },
  'cancel-booking': { title: { en: 'Cancel this booking?', ru: 'Отменить бронь?' }, text: { en: 'Free cancellation up to 12 hours before the start. The refund goes back the same way you paid.', ru: 'Бесплатная отмена за 12 часов до начала. Деньги вернутся тем же способом.' }, yes: { en: 'Cancel booking', ru: 'Отменить бронь' }, danger: true },
  reset: { title: { en: 'Reset the demo?', ru: 'Сбросить демо?' }, text: { en: 'All changes on this device are erased and the welcome screens show again.', ru: 'Все изменения на этом устройстве будут удалены, приветствие покажется снова.' }, yes: { en: 'Reset demo', ru: 'Сбросить' }, danger: true },
  'prem-cancel': { title: { en: 'End your membership?', ru: 'Отключить членство?' }, text: { en: 'This is a demo. Nothing is charged or refunded.', ru: 'Это демо. Ничего не списывается и не возвращается.' }, yes: { en: 'End membership', ru: 'Отключить' }, danger: true },
  'tour-delete': { title: { en: 'Delete this tournament?', ru: 'Удалить турнир?' }, text: { en: 'Registered players are notified.', ru: 'Записавшиеся игроки получат уведомление.' }, yes: { en: 'Delete', ru: 'Удалить' }, danger: true },
};
function confirmSheet(ctx, sh) {
  const c = CONFIRMS[sh.k] || CONFIRMS.reset;
  return {
    title: pick(c.title), size: 'sm',
    body: `<p class="muted">${pick(c.text)}</p>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${L('Keep', 'Оставить')}</button><button type="button" class="btn ${c.danger ? 'btn-danger' : 'btn-primary'} grow" data-a="confirm-yes" data-k="${sh.k}" data-id="${esc(sh.id || '')}">${pick(c.yes)}</button>`,
  };
}
export const sheets = { call: callSheet, filters: filtersSheet, video: videoSheet, confirm: confirmSheet };

// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  const D = () => ui.sheet && ui.sheet.draft;
  return {
    'play-tab'(el) { ui.playTab = el.dataset.v; app.render(); },
    'play-more'() { ui.playMore = true; app.render(); },
    'pf-day'(el) { ui.f = { ...ui.f, day: ui.f.day === el.dataset.v ? 'all' : el.dataset.v }; ui.playMore = false; app.render(); },
    call(el) { app.openSheet('call', { id: el.dataset.id }); },
    join(el) {
      const joined = act.toggleJoin(el.dataset.id);
      app.toast(joined ? t('join_sent') : t('join_removed'));
    },
    filters() { app.openSheet('filters', { draft: { ...ui.f, sport: ui.f.sport || store.s.sport } }); },
    ff(el) { D()[el.dataset.k] = el.dataset.v; app.render(); },
    'ff-clear'() { ui.sheet.draft = { sport: store.s.sport, day: 'all', time: 'any', level: 'any', format: 'any', dist: 'any' }; app.render(); },
    'ff-reset'() { ui.f = { sport: store.s.sport, day: 'all', time: 'any', level: 'any', format: 'any', dist: 'any' }; app.render(); },
    'ff-apply'() { ui.f = { ...D() }; if (ui.f.sport !== 'all') act.setSport(ui.f.sport); app.closeSheet(); },
    'like-match'(el) { act.likeMatch(el.dataset.id); },
    'add-photo'(el) { act.addPhoto(el.dataset.id); app.toast(t('photo_added')); },
    'review-star'(el) { act.setReview(app.route.id, { stars: Number(el.dataset.v) }); app.toast(L('Review saved', 'Отзыв сохранён')); },
    comment(f) {
      const text = (ui.in.cdraft || '').trim();
      if (!text) return;
      act.addComment(f.dataset.id, text);
      ui.in.cdraft = '';
      ui.focusSel = `[data-fk="cm-${f.dataset.id}"]`;
    },
    'invite-more'(el) {
      const m = store.s.matches.find((x) => x.id === el.dataset.id);
      if (m && m.call) act.simulateApplicants(m.call, 1);
      app.toast(t('invite_sent'));
    },
    'video-save'() { act.setVideo(ui.sheet.id, D().url.trim()); app.closeSheet(); app.toast(L('Video link added', 'Ссылка на видео добавлена')); },
    'confirm-yes'(el) {
      const k = el.dataset.k, id = el.dataset.id;
      if (k === 'cancel-match') { act.cancelMatch(id); app.go('#/play', true); app.toast(L('Match cancelled', 'Матч отменён')); }
      else if (k === 'live-discard') { act.liveDiscard(id); app.go(`#/match/${id}`, true); }
      else if (k === 'am-finish') { act.amFinish(id); app.closeSheet(); app.toast(L('Session finished', 'Сессия завершена')); ui.amTab = 'table'; }
      else if (k === 'cancel-booking') { act.cancelBooking(id); app.closeSheet(); app.toast(L('Booking cancelled', 'Бронь отменена')); }
      else if (k === 'reset') { app.resetDemo(); }
      else if (k === 'prem-cancel') { act.cancelPremium(); app.closeSheet(); app.toast(L('Membership ended', 'Членство отключено')); }
      else if (k === 'tour-delete') { act.deleteTournament(id); app.go('#/tournaments', true); app.toast(L('Tournament deleted', 'Турнир удалён')); }
    },
    // live
    'live-opt'(el) {
      const o = ui.liveOpts; const k = el.dataset.k;
      if (k === 'server') o.server = Number(el.dataset.v);
      else if (k === 'bestOf') o.bestOf = Number(el.dataset.v);
      else o[k] = !o[k];
      app.render();
    },
    'live-start'(el) { const o = ui.liveOpts || {}; act.liveStart(el.dataset.id, { server: o.server || 0, superTb: o.superTb, golden: o.golden, bestOf: o.bestOf }); },
    'live-point'(el) { act.livePoint(el.dataset.id, Number(el.dataset.v)); },
    'live-undo'(el) { act.liveUndo(el.dataset.id); },
    'live-save'(el) {
      const id = el.dataset.id;
      const res = act.liveSave(id);
      app.go(`#/match/${id}`, true);
      if (res) setTimeout(() => app.openSheet('score', { draft: { matchId: id, saved: res } }), 60);
    },
    // americano
    'am-tab'(el) { ui.amTab = el.dataset.v; app.render(); },
    'am-all'() { ui.amAll = true; app.render(); },
    'am-start'(el) { const a = store.s.americanos.find((x) => x.id === el.dataset.id); act.amScore(a.id, Number(el.dataset.r), Number(el.dataset.m), Math.floor(a.points / 2)); },
    'am-score'(el) {
      const a = store.s.americanos.find((x) => x.id === el.dataset.id);
      const m = a.rounds[Number(el.dataset.r)].matches[Number(el.dataset.m)];
      act.amScore(a.id, Number(el.dataset.r), Number(el.dataset.m), (m.sa || 0) + Number(el.dataset.d));
    },
    'am-round'(el) { act.amAddRound(el.dataset.id); ui.amAll = false; app.toast(L('Round added', 'Раунд добавлен')); },
    // player
    dm(el) { const id = act.directChat(el.dataset.id); app.go(`#/chat/${id}`); },
  };
};
