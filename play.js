// Match details, Americano / Vaticano sessions and the full-screen live scorer.
import { ME_ID } from './data.js';
import { store, act, player, club, city, ratingOf, myTeamIdx, teamRating, winOdds, americanoStandings } from './store.js';
import { livePointLabel, liveCallout, setsToWin } from './scoring.js';
import { t, L, pick, dayLabel, timeAgo, tn } from './i18n.js';
import { esc, icon, avatar, avatarStack, levelBadge, delta, courtArt, fmtR, fmtD } from './ui.js';
import { seg, toggle, sportIc, secHead, empty, countPill, nameOf, shortName, teamsBlock, scoreText, stars, stepper } from './parts.js';
import { applicantRow } from './screens.js';

// ---------------------------------------------------------------------------
// MATCH
// ---------------------------------------------------------------------------
export function matchScreen(ctx, route) {
  const { s, ui } = ctx;
  const m = s.matches.find((x) => x.id === route.id);
  if (!m) return { title: t('not_found'), body: empty('info', t('not_found'), L('This match no longer exists.', 'Этого матча больше нет.'), `<a class="btn primary sm" href="#/home">${t('home')}</a>`), head: 'nav', back: '#/home' };
  const c = club(m.club);
  const cy = city(m.city);
  const done = m.status === 'done';
  const liked = s.liked.includes(`m:${m.id}`);
  const missing = m.teams.flat().filter((x) => !x).length;
  const call = m.call ? s.calls.find((x) => x.id === m.call) : null;
  const mine = m.created || (call && call.by === ME_ID);
  const live = s.lives && s.lives[m.id];
  const art = courtArt(m.sport, c.surface, m.id, { cls: 'tall' });
  const full = !missing;
  const rA = teamRating(m.teams[0], m.sport), rB = teamRating(m.teams[1], m.sport);
  const odds = Math.round(winOdds(rA, rB) * 100);
  const mi = myTeamIdx(m);
  const myOdds = mi === 0 ? odds : 100 - odds;
  const booking = s.bookings.find((b) => b.match === m.id && b.status === 'active');
  const players = `<section class="block card">
    ${secHead(done ? t('result') : t('players'), done ? `<span class="score-big">${scoreText(m, mi === 1)}</span>` : '')}
    ${teamsBlock(m, { size: 40 })}
    ${!done && full ? `<div class="odds-line"><span>${L('Your win odds', 'Ваши шансы')}</span><div class="odds-split"><i style="width:${myOdds}%"></i></div><span class="odds-nums"><b>${myOdds}%</b><b>${100 - myOdds}%</b></span></div>` : ''}
    ${!done && missing ? `<div class="open-slots">${icon('users', 16)}<span>${tn('n_open_slots', missing)}${call && call.status === 'open' ? ` · ${L('open call is live', 'запрос опубликован')}` : ''}</span><button type="button" class="btn sm ghost" data-a="invite-more" data-id="${m.id}">${t('invite_more')}</button></div>` : ''}
    ${done && m.rated ? `<p class="hint">${icon('info', 14)} ${t('rating_explain_done', { d: fmtD(m.delta || 0) })} ${L('Every player in the match was updated.', 'Рейтинг обновлён у всех игроков матча.')}</p>` : ''}
  </section>`;
  const apps = call && call.by === ME_ID && call.applicants.length ? `<section class="block card">
    ${secHead(L('Applicants', 'Заявки'), countPill(call.applicants.length), L('Players who tapped "I want to play"', 'Игроки, нажавшие «Хочу играть»'))}
    <div class="apps">${call.applicants.map((a) => applicantRow(call, a)).join('')}</div>
  </section>` : call && call.by === ME_ID && call.status === 'open' ? `<section class="block card waiting">${icon('clock', 18)}<span>${L('Waiting for players to respond. Requests usually arrive within minutes.', 'Ждём откликов. Обычно заявки приходят в течение нескольких минут.')}</span></section>` : '';
  const media = done ? `<section class="block">
    ${secHead(t('photos'), `<button type="button" class="ic-btn like${liked ? ' on' : ''}" data-a="like-match" data-id="${m.id}" aria-pressed="${liked}" aria-label="${t('like')}">${icon('heart', 18)}<span>${m.likes + (liked ? 1 : 0)}</span></button>`)}
    <div class="photos">${m.photos.map((ph, i) => `<div class="photo">${courtArt(m.sport, ['hard', 'clay', 'grass', 'glass', 'wood', 'hard'][ph.art % 6], m.id + i + ph.art)}<span class="photo-tag">${icon('image', 12)}</span></div>`).join('')}
      <button type="button" class="photo add" data-a="add-photo" data-id="${m.id}">${icon('camera', 22)}<span>${t('add_photo')}</span></button>
      ${m.video ? `<a class="photo video" href="${esc(m.video)}" target="_blank" rel="noopener noreferrer">${icon('play', 26)}<span>${L('Watch video', 'Смотреть видео')}</span></a>` : `<button type="button" class="photo add" data-a="sheet" data-v="video" data-id="${m.id}">${icon('video', 22)}<span>${L('Add video link', 'Ссылка на видео')}</span></button>`}
    </div>
  </section>
  <section class="block card">
    ${secHead(L('Your review', 'Ваш отзыв'), '', L('How was the court and the game?', 'Как корт и игра?'))}
    <div class="review-row">${stars(m.review ? m.review.stars : 0, 'review-star')}<span class="muted small">${m.review ? L('Thanks for the review!', 'Спасибо за отзыв!') : L('Tap to rate', 'Нажмите, чтобы оценить')}</span></div>
  </section>` : '';
  const actions = !done ? `<section class="block card cta-card">
    <h3>${t('after_match')}</h3><p class="muted">${L('Keep score point by point, or enter the final sets.', 'Ведите счёт по очкам или внесите итоговые сеты.')}</p>
    <div class="row2">
      <a class="btn primary" href="#/live/${m.id}">${icon('bolt', 18)}${live ? L('Resume live', 'Продолжить') : L('Live score', 'Живой счёт')}</a>
      <button type="button" class="btn ghost" data-a="enter-score" data-id="${m.id}">${icon('edit', 18)}${t('enter_score')}</button>
    </div>
    <div class="row2">
      <button type="button" class="btn ghost" data-a="match-chat" data-id="${m.id}">${icon('chat', 16)}${L('Match chat', 'Чат матча')}</button>
      <button type="button" class="btn ghost" data-a="toast" data-v="${t('cal_added')}">${icon('calendar', 16)}${t('add_calendar')}</button>
    </div>
    ${!booking ? `<a class="btn ghost block" href="#/club/${c.id}">${icon('ticket', 16)}${L('Book a court for this match', 'Забронировать корт')}</a>` : `<a class="booked-line" href="#/bookings">${icon('check', 16)}<span>${L('Court booked', 'Корт забронирован')} · ${t('court_n', { n: booking.court })}${booking.split ? ` · ${L('split', 'оплата пополам')}` : ''}</span>${icon('right', 16)}</a>`}
    ${mine ? `<button type="button" class="btn ghost block danger-text" data-a="sheet" data-v="confirm-cancel-match" data-id="${m.id}">${icon('x', 16)}${L('Cancel match', 'Отменить матч')}</button>` : ''}
  </section>` : '';
  const comments = `<section class="block card">
    ${secHead(t('comments'), countPill(m.comments.length))}
    <div class="comments">${m.comments.map((cm) => { const p = player(cm.by); return `<div class="cm">${avatar(p, 32)}<div><b>${esc(nameOf(p))}</b><small>${timeAgo(cm.at)}</small><p>${esc(pick(cm.text))}</p></div></div>`; }).join('') || `<p class="muted small">${t('no_comments')}</p>`}</div>
    <form class="composer small" data-a="comment" data-id="${m.id}">
      <input type="text" data-fk="cm-${m.id}" data-in="cdraft" value="${esc(ui.in.cdraft || '')}" placeholder="${t('write_comment')}" aria-label="${t('write_comment')}" autocomplete="off" enterkeyhint="send">
      <button type="submit" class="send" aria-label="${t('send')}">${icon('send', 16)}</button>
    </form>
  </section>`;
  const body = `
    <div class="match-hero">${art}
      <div class="mh-info"><span class="pill glass">${sportIc(m.sport, 14)} ${t(`sp_${m.sport}`)} · ${t(`fmt_${m.format}`)}</span>
        <span class="pill glass ${done ? '' : 'live'}">${done ? t('finished') : live ? L('Live now', 'Идёт сейчас') : t('upcoming_one')}</span></div>
    </div>
    <div class="match-grid">
      <div>
        <div class="minfo">
          <a class="mi" href="#/club/${c.id}">${icon('pin', 18)}<span><b>${esc(c.name)}</b><small>${pick(cy.name)} · ${t(`surf_${c.surface}`)}</small></span></a>
          <div class="mi">${icon('calendar', 18)}<span><b>${dayLabel(m.day)}</b><small>${m.time} · ${m.duration} ${t('min')}</small></span></div>
          <div class="mi">${icon('trending', 18)}<span><b>${m.rated ? t('rating_match') : t('practice')}</b><small>${m.levelMin ? t('lvl_range', { a: m.levelMin.toFixed(1), b: m.levelMax.toFixed(1) }) : t('friendly')}</small></span></div>
        </div>
        ${players}${apps}${media}
      </div>
      <div>${actions}${comments}</div>
    </div>`;
  return { title: done ? t('match_result') : t('match_details'), sub: `${dayLabel(m.day)} · ${esc(c.name)}`, body, head: 'nav', back: '#/home', bare: true };
}

// ---------------------------------------------------------------------------
// AMERICANO / VATICANO
// ---------------------------------------------------------------------------
export function americanoScreen(ctx, route) {
  const { s, ui } = ctx;
  const a = s.americanos.find((x) => x.id === route.id);
  if (!a) return { title: t('not_found'), body: empty('info', t('not_found'), ''), head: 'nav', back: '#/home' };
  const c = club(a.club);
  const st = americanoStandings(a);
  const tab = ui.amTab || 'rounds';
  const curRound = a.rounds.findIndex((r) => r.matches.some((m) => m.sa == null));
  const allScored = curRound === -1;
  const names = (ids) => ids.map((id) => `<span class="am-p${id === ME_ID ? ' me' : ''}">${avatar(player(id), 26)}<span>${esc(shortName(player(id)))}</span></span>`).join('');
  const rounds = a.rounds.map((rd, ri) => `
    <section class="am-round${ri === curRound ? ' cur' : ''}${rd.matches.every((m) => m.sa != null) ? ' done' : ''}">
      <header><b>${L(`Round ${ri + 1}`, `Раунд ${ri + 1}`)}</b>${ri === curRound ? `<span class="pill live">${L('Now', 'Сейчас')}</span>` : rd.matches.every((m) => m.sa != null) ? `<span class="pill ok">${icon('check', 12)}</span>` : ''}
        ${rd.bye.length ? `<small class="muted">${L('Rests', 'Отдыхает')}: ${rd.bye.map((id) => esc(shortName(player(id)))).join(', ')}</small>` : ''}</header>
      ${rd.matches.map((m, mi) => `<div class="am-match">
        <span class="am-court">${L('Court', 'Корт')} ${m.court}</span>
        <div class="am-teams">
          <div class="am-team${m.sa != null && m.sa > m.sb ? ' w' : ''}">${names(m.a)}</div>
          <div class="am-score">${m.sa == null
            ? (a.status === 'live' ? `<button type="button" class="btn sm primary" data-a="am-start" data-r="${ri}" data-m="${mi}">${L('Score', 'Счёт')}</button>` : '<span class="muted">·</span>')
            : `<span class="am-num">${a.status === 'live' ? stepper('am-score', m.sa, `data-r="${ri}" data-m="${mi}"`, { min: 0, max: a.points, label: L('Points team 1', 'Очки команды 1') }) : `<b>${m.sa}</b>`}<small>:</small><b>${m.sb}</b></span>`}</div>
          <div class="am-team r${m.sb != null && m.sb > m.sa ? ' w' : ''}">${names(m.b)}</div>
        </div>
      </div>`).join('')}
    </section>`).join('');
  const table = `<div class="am-table" role="table">
    <div class="am-row head" role="row"><span>#</span><span>${L('Player', 'Игрок')}</span><span title="${L('Played', 'Сыграно')}">${L('P', 'И')}</span><span title="${L('Won', 'Побед')}">${L('W', 'В')}</span><span title="${L('Difference', 'Разница')}">+/-</span><span>${L('Pts', 'Очки')}</span></div>
    ${st.map((r) => `<a class="am-row${r.id === ME_ID ? ' me' : ''}${r.rank === 1 && r.pts ? ' lead' : ''}" role="row" href="#/player/${r.id === ME_ID ? 'me' : r.id}"><span class="rk-n">${r.rank}</span><span class="am-name">${avatar(player(r.id), 28)}<b>${esc(nameOf(player(r.id)))}</b></span><span>${r.played}</span><span>${r.won}</span><span class="${r.diff > 0 ? 'ok' : r.diff < 0 ? 'bad' : ''}">${r.diff > 0 ? '+' : ''}${r.diff}</span><span class="pts">${r.pts}</span></a>`).join('')}
  </div>`;
  const podium = a.status === 'done' ? `<div class="am-win">${icon('trophy', 26)}<span><small>${L('Winner', 'Победитель')}</small><b>${esc(nameOf(player(st[0].id)))}</b></span><span class="pts">${st[0].pts} ${L('pts', 'очк.')}</span></div>` : '';
  const canAdd = a.status === 'live' && (a.kind === 'americano' || allScored);
  const tools = a.status === 'live' ? `<div class="row-btns am-tools">
    <button type="button" class="btn ghost" data-a="am-round" data-id="${a.id}" ${canAdd ? '' : 'disabled'}>${icon('plus', 18)}${a.kind === 'vaticano' ? L('Draw next round', 'Следующий раунд') : L('Add round', 'Добавить раунд')}</button>
    <button type="button" class="btn primary" data-a="sheet" data-v="confirm-am-finish" data-id="${a.id}">${icon('flag', 18)}${L('Finish', 'Завершить')}</button>
  </div>` : '';
  const body = `
    <section class="am-head card">
      <div class="am-head-top"><span class="pill ${a.status === 'live' ? 'live' : ''}">${a.status === 'live' ? L('Live', 'Идёт') : L('Finished', 'Завершён')}</span><span class="muted small">${sportIc(a.sport, 13)} ${t(`sp_${a.sport}`)} · ${a.points} ${L('points per game', 'очков в игре')}</span></div>
      <h2>${t(`fmt_${a.kind}`)} · ${esc(c ? c.name : '')}</h2>
      <p class="muted">${dayLabel(a.day)}, ${a.time} · ${tn('n_players', a.players.length)} · ${L(`${Math.floor(a.players.length / 4)} courts`, `кортов: ${Math.floor(a.players.length / 4)}`)}</p>
      <p class="hint">${icon('info', 14)} ${a.kind === 'vaticano' ? L('Vaticano: each new round is drawn from the live table, rank 1+4 play 2+3 on the same court.', 'Ватикано: каждый раунд строится по живой таблице, 1+4 играют против 2+3 на одном корте.') : L('Americano: partners rotate every round so you play with everyone. Each player keeps the points their team scored.', 'Американо: партнёры меняются каждый раунд. Каждый игрок получает очки своей пары.')}</p>
      ${avatarStack(a.players.map(player), 30)}
    </section>
    ${podium}
    ${seg('amtab', [{ v: 'rounds', label: L('Rounds', 'Раунды'), icon: 'grid' }, { v: 'table', label: L('Table', 'Таблица'), icon: 'list' }], tab, 'am-tab', 'full')}
    <div class="after-seg">${tab === 'rounds' ? `${rounds}${tools}` : table}</div>`;
  return { title: t(`fmt_${a.kind}`), sub: `${dayLabel(a.day)} · ${esc(c ? c.name : '')}`, body, head: 'nav', back: '#/home' };
}

// ---------------------------------------------------------------------------
// LIVE SCORER (full screen)
// ---------------------------------------------------------------------------
const CALL = {
  deuce: { en: 'Deuce', ru: 'Ровно' }, advantage: { en: 'Advantage', ru: 'Больше' }, golden: { en: 'Golden point', ru: 'Золотое очко' },
  tiebreak: { en: 'Tiebreak', ru: 'Тай-брейк' }, super_tb: { en: 'Super tiebreak to 10', ru: 'Супер тай-брейк до 10' }, game_point: { en: 'Game point', ru: 'Гейм-бол' },
  match: { en: 'Match point', ru: 'Матч-бол' }, set: { en: 'Set point', ru: 'Сет-бол' },
};
export function liveScreen(ctx, route) {
  const { s, ui } = ctx;
  const m = s.matches.find((x) => x.id === route.id);
  if (!m) return { title: t('not_found'), body: empty('info', t('not_found'), ''), head: 'nav', back: '#/home' };
  const L0 = s.lives && s.lives[m.id];
  const teamName = (ti) => m.teams[ti].map((id) => shortName(player(id))).join(' + ');
  const top = `<header class="live-top">
    <a class="ic-btn" href="#/match/${m.id}" aria-label="${t('close')}">${icon('x', 22)}</a>
    <span class="live-title"><b>${L('Live score', 'Живой счёт')}</b><small>${sportIc(m.sport, 12)} ${t(`sp_${m.sport}`)} · ${esc(club(m.club).name)}</small></span>
    ${L0 ? `<button type="button" class="ic-btn" data-a="live-undo" data-id="${m.id}" aria-label="${L('Undo last point', 'Отменить очко')}" ${L0.states.length > 1 ? '' : 'disabled'}>${icon('undo', 22)}</button>` : '<span class="ic-btn" aria-hidden="true"></span>'}
  </header>`;
  if (!L0) {
    const o = ui.liveOpts && ui.liveOpts.id === m.id ? ui.liveOpts : (ui.liveOpts = { id: m.id, server: 0, superTb: m.sport === 'padel', golden: m.sport === 'padel', bestOf: 5 });
    const body = `<div class="live-screen live-setup">${top}
      <div class="live-setup-body">
        <span class="live-ic">${icon('bolt', 34)}</span>
        <h2>${L('Ready to keep score?', 'Готовы вести счёт?')}</h2>
        <p class="muted">${L('Tap the side that won the point. Games, sets, tiebreaks and serve switch automatically.', 'Нажимайте на сторону, выигравшую очко. Геймы, сеты, тай-брейки и подача считаются автоматически.')}</p>
        <h3 class="q">${L('First serve', 'Первая подача')}</h3>
        ${seg('lserve', [{ v: '0', label: teamName(0) }, { v: '1', label: teamName(1) }], String(o.server), 'live-opt', 'full', 'data-k="server"')}
        ${m.sport !== 'squash' ? `<div class="set-row">${icon('timer', 20)}<span><b>${L('Super tiebreak instead of a 3rd set', 'Супер тай-брейк вместо 3-го сета')}</b><small>${L('First to 10, win by 2', 'До 10 очков, разница 2')}</small></span>${toggle(o.superTb, 'live-opt', 'data-k="superTb"', 'super tiebreak')}</div>
          <div class="set-row">${icon('target', 20)}<span><b>${L('Golden point', 'Золотое очко')}</b><small>${L('At 40-40 the next point wins the game', 'При 40:40 следующее очко решает гейм')}</small></span>${toggle(o.golden, 'live-opt', 'data-k="golden"', 'golden point')}</div>`
        : `<h3 class="q">${L('Match length', 'Длина матча')}</h3>${seg('lbest', [{ v: '3', label: L('Best of 3', 'До 2 побед') }, { v: '5', label: L('Best of 5', 'До 3 побед') }], String(o.bestOf), 'live-opt', 'full', 'data-k="bestOf"')}`}
        <button type="button" class="btn primary block lg" data-a="live-start" data-id="${m.id}">${icon('play', 18)}${L('Start match', 'Начать матч')}</button>
      </div></div>`;
    return { title: L('Live score', 'Живой счёт'), body, full: true };
  }
  const st = L0.states[L0.states.length - 1];
  const cols = Math.max(st.sets.length + (st.done ? 0 : 1), 1);
  const row = (ti) => `<div class="sb-row${st.done && st.winner === ti ? ' win' : ''}">
    <span class="sb-name">${st.server === ti && !st.done ? '<i class="serve" title="serve"></i>' : '<i class="serve off"></i>'}<span>${esc(teamName(ti))}</span></span>
    ${st.sets.map((x, i) => `<span class="sb-set${x[ti] > x[1 - ti] ? ' w' : ''}">${x[ti]}${st.tbs[i] && x[ti] < x[1 - ti] ? `<sup>${st.tbs[i][ti]}</sup>` : ''}</span>`).join('')}
    ${!st.done && m.sport !== 'squash' && !st.stb ? `<span class="sb-set cur">${st.games[ti]}</span>` : ''}
    ${!st.done ? `<span class="sb-pts">${livePointLabel(st, ti)}</span>` : ''}
  </div>`;
  const callout = liveCallout(st);
  const pad = (ti) => `<button type="button" class="live-pad p${ti}${st.server === ti ? ' serving' : ''}" data-a="live-point" data-id="${m.id}" data-v="${ti}" ${st.done ? 'disabled' : ''} aria-label="${L('Point to', 'Очко:')} ${esc(teamName(ti))}">
      <span class="lp-name">${st.server === ti ? `<i class="serve"></i>` : ''}${esc(teamName(ti))}</span>
      <span class="lp-pts">${livePointLabel(st, ti)}</span>
      <span class="lp-sub">${m.sport === 'squash' ? L(`Games ${st.sets.filter((x) => x[ti] > x[1 - ti]).length}`, `Геймы ${st.sets.filter((x) => x[ti] > x[1 - ti]).length}`) : L(`Games ${st.games[ti]}`, `Геймы ${st.games[ti]}`)}</span>
    </button>`;
  const need = setsToWin(m.sport, st.bestOf);
  const done = st.done ? `<div class="live-done">
      <span class="ok-burst">${icon('trophy', 36)}</span>
      <h2>${esc(teamName(st.winner))} ${L('win', 'побеждают')}</h2>
      <p class="score-big">${st.sets.map((x, i) => (st.stbUsed && i === st.sets.length - 1 ? `[${x[0]}-${x[1]}]` : `${x[0]}-${x[1]}${st.tbs[i] ? `(${Math.min(...st.tbs[i])})` : ''}`)).join('  ')}</p>
      <div class="row-btns"><button type="button" class="btn ghost" data-a="live-undo" data-id="${m.id}">${icon('undo', 18)}${L('Undo', 'Отменить')}</button><button type="button" class="btn primary" data-a="live-save" data-id="${m.id}">${icon('check', 18)}${t('save_result')}</button></div>
    </div>` : '';
  const body = `<div class="live-screen">${top}
    <div class="scoreboard" style="--cols:${cols}">${row(0)}${row(1)}</div>
    <div class="live-callout${callout ? ' on' : ''}">${callout ? pick(CALL[callout] || { en: '', ru: '' }) : L(`First to ${need} sets`, `До ${need} побед в сетах`).replace('sets', m.sport === 'squash' ? 'games' : 'sets')}</div>
    <div class="live-pads">${pad(0)}${pad(1)}</div>
    <div class="live-foot"><button type="button" class="btn ghost sm" data-a="sheet" data-v="confirm-live-discard" data-id="${m.id}">${icon('x', 16)}${L('Discard', 'Сбросить')}</button><span class="muted small">${L(`Point ${st.n}`, `Очко ${st.n}`)}</span></div>
    ${done}
  </div>`;
  return { title: L('Live score', 'Живой счёт'), body, full: true };
}

// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  return {
    'enter-score'(el) { const m = store.s.matches.find((x) => x.id === el.dataset.id); app.openSheet('score', { draft: app.newScoreDraft(m) }); },
    'like-match'(el) { act.likeMatch(el.dataset.id); },
    'add-photo'(el) { act.addPhoto(el.dataset.id); app.toast(t('photo_added')); },
    'review-star'(el) { const id = app.route.id; act.setReview(id, { stars: Number(el.dataset.v) }); app.toast(L('Review saved', 'Отзыв сохранён')); },
    'match-chat'(el) { const id = act.matchChat(el.dataset.id); app.go(`#/chat/${id}`); },
    'invite-more'(el) {
      const m = store.s.matches.find((x) => x.id === el.dataset.id);
      if (m && m.call) act.simulateApplicants(m.call, 1);
      app.toast(t('invite_sent'));
    },
    'am-tab'(el) { ui.amTab = el.dataset.v; app.render(); },
    'am-start'(el) { const a = store.s.americanos.find((x) => x.id === app.route.id); act.amScore(a.id, Number(el.dataset.r), Number(el.dataset.m), Math.floor(a.points / 2)); },
    'am-score'(el) {
      const a = store.s.americanos.find((x) => x.id === app.route.id);
      const m = a.rounds[Number(el.dataset.r)].matches[Number(el.dataset.m)];
      act.amScore(a.id, Number(el.dataset.r), Number(el.dataset.m), (m.sa || 0) + Number(el.dataset.v));
    },
    'am-round'(el) { act.amAddRound(el.dataset.id); app.toast(L('Round added', 'Раунд добавлен')); },
    'live-opt'(el) {
      const o = ui.liveOpts; const k = el.dataset.k;
      if (k === 'server') o.server = Number(el.dataset.v);
      else if (k === 'bestOf') o.bestOf = Number(el.dataset.v);
      else o[k] = !o[k];
      app.render();
    },
    'live-start'(el) { const o = ui.liveOpts || {}; act.liveStart(el.dataset.id, { server: o.server || 0, superTb: o.superTb, golden: o.golden, bestOf: o.bestOf }); },
    'live-point'(el) { act.livePoint(el.dataset.id, Number(el.dataset.v)); if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(8); } catch (e) { /* noop */ } },
    'live-undo'(el) { act.liveUndo(el.dataset.id); },
    'live-save'(el) {
      const id = el.dataset.id;
      const res = act.liveSave(id);
      app.go(`#/match/${id}`, true);
      if (res) app.openSheet('score', { draft: { matchId: id, saved: res } });
    },
  };
};
