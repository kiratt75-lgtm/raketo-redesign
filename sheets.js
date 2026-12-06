// Sheets: bottom sheets on mobile, dialogs or side panels on larger screens.
import { CITIES, CLUBS, QUIZ, ME_ID, isoDay, cityPlayers } from './data.js';
import {
  store, act, player, club, city, ratingOf, myTeamIdx, pairings, suggestions, rangeFree, hmToMin, minToHM, ratingPreview,
  achievementState, winOdds, teamRating,
} from './store.js';
import { checkMatch } from './scoring.js';
import { t, L, pick, dayLabel, dayParts, money, tn, locale } from './i18n.js';
import { esc, icon, avatar, levelBadge, delta, courtArt, tierOf, fmtR, fmtD, logoMark } from './ui.js';
import { chip, seg, toggle, sportIc, sportItems, shortName, nameOf, stepper, stars, curOf, empty, SPI } from './parts.js';
import { notificationsList, availGrid, goalText, PLANS, COFFEE } from './pages.js';

const SHEET_TYPES = {};
const NEED = { singles: 1, doubles: 3 };
const FMT_IC = { singles: 'user', doubles: 'users', americano: 'refresh', vaticano: 'layers' };
const isAm = (f) => f === 'americano' || f === 'vaticano';
const lvlRange = (r) => [Math.max(1, Math.floor((r - 0.5) * 2) / 2), Math.min(7, Math.ceil((r + 0.5) * 2) / 2)];

// ---------------------------------------------------------------------------
// CREATE MATCH / REQUEST / AMERICANO
// ---------------------------------------------------------------------------
export function newCreateDraft(s, preset = {}) {
  const sport = preset.sport || s.sport;
  const [lo, hi] = lvlRange(s.me.ratings[sport] ?? 3);
  const d = {
    step: 0, mode: 'open', sport, format: sport === 'padel' ? 'doubles' : 'singles', rated: true, day: isoDay(1), time: '18:00', duration: 90,
    club: null, levelMin: lo, levelMax: hi, invites: [], pairIdx: 0, book: false, court: null, split: true, points: 24,
    amPlayers: [ME_ID], created: null, ...preset,
  };
  if (preset.invites && preset.invites.length) d.mode = 'invite';
  if (isAm(d.format)) { d.sport = 'padel'; d.rated = false; d.duration = 120; }
  return d;
}
const STEPS = () => [L('Game', 'Игра'), L('When', 'Когда'), L('Where', 'Где'), L('Players', 'Игроки'), L('Review', 'Итог')];

function freeCourtList(c, d) {
  const start = hmToMin(d.time);
  const out = [];
  for (let k = 1; k <= c.courts; k++) if (rangeFree(c.id, d.day, start, d.duration, k)) out.push(k);
  return out;
}
function createSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const cy = city(s.city);
  const cur = cy.currency;
  if (d.created) {
    const am = isAm(d.format);
    const m = am ? null : s.matches.find((x) => x.id === d.created);
    const a = am ? s.americanos.find((x) => x.id === d.created) : null;
    const missing = m ? m.teams.flat().filter((x) => !x).length : 0;
    return {
      title: am ? L('Session created', 'Сессия создана') : t('match_created'), cls: 'success', size: 'sm',
      body: `<div class="success-view"><span class="ok-burst">${icon('check', 40)}</span>
        <h2>${am ? L(`${t(`fmt_${d.format}`)} is ready`, `${t(`fmt_${d.format}`)} готов`) : missing ? L('Your request is live', 'Запрос опубликован') : t('match_created')}</h2>
        <p class="muted">${am ? L('Rounds are drawn. Enter points as you play, the table updates live.', 'Раунды составлены. Вносите очки по ходу игры, таблица обновляется сразу.') : missing ? L('Players near your level will see it. You will get a notification for every "I want to play".', 'Игроки вашего уровня увидят запрос. Каждый отклик «Хочу играть» придёт уведомлением.') : L('Invites are on their way. Replies show up in the match chat.', 'Приглашения отправлены. Ответы появятся в чате матча.')}</p>
        ${m ? `<div class="sum-card"><b>${dayLabel(m.day)}, ${m.time}</b><span>${esc(club(m.club).name)}</span><span>${t(`sp_${m.sport}`)} · ${t(`fmt_${m.format}`)}${missing ? ` · ${tn('n_open_slots', missing)}` : ''}</span></div>` : ''}
        ${a ? `<div class="sum-card"><b>${dayLabel(a.day)}, ${a.time}</b><span>${esc(club(a.club).name)}</span><span>${tn('n_players', a.players.length)} · ${L(`${a.rounds.length} rounds`, `раундов: ${a.rounds.length}`)}</span></div>` : ''}
      </div>`,
      foot: `<button type="button" class="btn ghost" data-a="close-sheet">${t('done')}</button><a class="btn primary" href="#/${am ? 'americano' : 'match'}/${d.created}">${am ? L('Open board', 'Открыть доску') : t('open_match')}${icon('right', 18)}</a>`,
    };
  }
  const steps = STEPS();
  const prog = `<ol class="steps" style="--p:${d.step / (steps.length - 1)}">${steps.map((l, i) => `<li class="${i < d.step ? 'done' : i === d.step ? 'on' : ''}"><button type="button" data-a="cm-step" data-v="${i}" ${i > d.step ? 'disabled' : ''}><span>${i < d.step ? icon('check', 12) : i + 1}</span><small>${l}</small></button></li>`).join('')}</ol>`;
  let body = '';
  if (d.step === 0) {
    const fmts = d.sport === 'padel' ? ['singles', 'doubles', 'americano', 'vaticano'] : ['singles', 'doubles'];
    body = `
      <h3 class="q">${t('which_sport')}</h3>
      <div class="opt-grid three">${sportItems().map((it) => `<button type="button" class="opt${d.sport === it.v ? ' on' : ''}" data-a="cm-set" data-k="sport" data-v="${it.v}" aria-pressed="${d.sport === it.v}">${icon(it.icon, 26)}<b>${it.label}</b><small>${levelBadge(s.me.ratings[it.v], 'xs')}</small></button>`).join('')}</div>
      <h3 class="q">${t('format')}</h3>
      <div class="opt-grid ${fmts.length === 4 ? 'four' : 'two'}">${fmts.map((f) => `<button type="button" class="opt${d.format === f ? ' on' : ''}" data-a="cm-set" data-k="format" data-v="${f}" aria-pressed="${d.format === f}">${icon(FMT_IC[f], 24)}<b>${t(`fmt_${f}`)}</b><small>${t(`fmt_${f}_sub`)}</small></button>`).join('')}</div>
      ${isAm(d.format) ? `<p class="hint">${icon('info', 14)} ${d.format === 'americano' ? L('4 to 12 players, partners rotate every round, points add up to a personal table.', 'От 4 до 12 игроков, партнёры меняются каждый раунд, очки идут в личную таблицу.') : L('Like Americano, but each next round pairs players by the live table: 1+4 against 2+3.', 'Как Американо, но каждый следующий раунд строится по таблице: 1+4 против 2+3.')}</p>` : `
      <h3 class="q">${L('How to find players', 'Как найти игроков')}</h3>
      <div class="opt-grid two">
        <button type="button" class="opt row${d.mode === 'open' ? ' on' : ''}" data-a="cm-set" data-k="mode" data-v="open" aria-pressed="${d.mode === 'open'}">${icon('hand', 22)}<span><b>${L('Open call', 'Открытый запрос')}</b><small>${L('Anyone near your level can say "I want to play"', 'Любой игрок вашего уровня может откликнуться')}</small></span></button>
        <button type="button" class="opt row${d.mode === 'invite' ? ' on' : ''}" data-a="cm-set" data-k="mode" data-v="invite" aria-pressed="${d.mode === 'invite'}">${icon('send', 22)}<span><b>${L('Invite players', 'Пригласить игроков')}</b><small>${L('Pick exactly who you want to play with', 'Выберите, с кем хотите сыграть')}</small></span></button>
      </div>
      <div class="set-row">${icon('trending', 20)}<span><b>${t('rating_match')}</b><small>${t('rating_match_sub')}</small></span>${toggle(d.rated, 'cm-toggle', 'data-k="rated"', t('rating_match'))}</div>`}`;
  } else if (d.step === 1) {
    const days = Array.from({ length: 14 }, (_, i) => isoDay(i));
    const times = [];
    for (let h = 7; h <= 22; h++) { times.push(`${String(h).padStart(2, '0')}:00`); if (h < 22) times.push(`${String(h).padStart(2, '0')}:30`); }
    body = `
      <h3 class="q">${t('pick_day')}</h3>
      <div class="days scroll" data-sk="cm-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${d.day === x ? ' on' : ''}" data-a="cm-set" data-k="day" data-v="${x}" aria-pressed="${d.day === x}"><small>${p.wd}</small><b>${p.d}</b></button>`; }).join('')}</div>
      <h3 class="q">${t('start_time')}</h3>
      <div class="times">${times.map((x) => `<button type="button" class="time${d.time === x ? ' on' : ''}" data-a="cm-set" data-k="time" data-v="${x}" aria-pressed="${d.time === x}">${x}</button>`).join('')}</div>
      <h3 class="q">${t('duration')}</h3>
      ${seg('cm-dur', [60, 90, 120].map((v) => ({ v: String(v), label: `${v} ${t('min')}` })), String(d.duration), 'cm-dur', 'full')}`;
  } else if (d.step === 2) {
    const clubs = CLUBS.filter((c) => c.city === s.city && c.sports.includes(d.sport));
    const sel = d.club ? club(d.club) : null;
    const courts = sel ? freeCourtList(sel, d) : [];
    const total = sel ? Math.round((sel.price * d.duration) / 60) : 0;
    const people = isAm(d.format) ? Math.max(4, d.amPlayers.length) : d.format === 'singles' ? 2 : 4;
    body = `
      <h3 class="q">${t('pick_court', { d: dayLabel(d.day), t: d.time })}</h3>
      <div class="pick-list">${clubs.map((c) => {
        const free = freeCourtList(c, d).length;
        return `<button type="button" class="pick${d.club === c.id ? ' on' : ''}" data-a="cm-set" data-k="club" data-v="${c.id}" aria-pressed="${d.club === c.id}">
          <span class="mini-art">${courtArt(d.sport, c.surface, c.id)}</span>
          <span class="mini-main"><b>${esc(c.name)}</b><small>${esc(c.area)} · ${c.dist} km · ${t(`surf_${c.surface}`)}${c.indoor ? ` · ${L('indoor', 'крытый')}` : ''}</small>
          <small class="${free ? 'ok' : 'bad'}">${free ? tn('n_free_courts', free) : t('fully_booked')} · ${money(c.price, cur)}/${t('hour_short')}</small></span>
          <span class="radio">${d.club === c.id ? icon('check', 14) : ''}</span>
        </button>`;
      }).join('')}</div>
      ${sel ? `<div class="card book-box">
        <div class="set-row">${icon('ticket', 20)}<span><b>${L('Book a court now', 'Забронировать корт сейчас')}</b><small>${courts.length ? L(`${courts.length} free at ${d.time} for ${d.duration} min`, `${courts.length} свободно в ${d.time} на ${d.duration} мин`) : L('No free courts at this time. Try another time.', 'В это время нет свободных кортов. Выберите другое время.')}</small></span>${courts.length ? toggle(d.book, 'cm-toggle', 'data-k="book"', 'book') : ''}</div>
        ${d.book && courts.length ? `<div class="filters wrap">${courts.map((k) => chip(t('court_n', { n: k }), d.court === k, 'cm-court', `data-v="${k}"`)).join('')}</div>
          <div class="set-row">${icon('split', 20)}<span><b>${L('Split the cost', 'Разделить оплату')}</b><small>${L(`${money(total, cur)} total, ${money(Math.round(total / people), cur)} each for ${people} players`, `${money(total, cur)} всего, по ${money(Math.round(total / people), cur)} на ${people} игроков`)}</small></span>${toggle(d.split, 'cm-toggle', 'data-k="split"', 'split')}</div>` : ''}
      </div>` : ''}`;
  } else if (d.step === 3) {
    const myR = s.me.ratings[d.sport];
    const pool = suggestions(d.sport, s.city, myR);
    const pct = (v) => ((v - 1) / 6) * 100;
    if (isAm(d.format)) {
      const n = d.amPlayers.length;
      body = `<div class="am-pick-head"><b>${tn('n_players', n)}</b><span class="muted small">${n < 4 ? L(`Pick at least ${4 - n} more`, `Выберите ещё минимум ${4 - n}`) : L(`${Math.floor(n / 4)} court(s), ${n % 4 ? `${n % 4} rest each round` : 'nobody rests'}`, `кортов: ${Math.floor(n / 4)}, ${n % 4 ? `отдыхают по ${n % 4}` : 'без отдыха'}`)}</span></div>
        <div class="set-row">${icon('target', 20)}<span><b>${L('Points per game', 'Очков в игре')}</b><small>${L('Each game is played to a fixed number of rallies', 'Каждая игра идёт до фиксированного числа розыгрышей')}</small></span>${seg('cm-pts', [16, 21, 24, 32].map((v) => ({ v: String(v), label: String(v) })), String(d.points), 'cm-points', 'sm')}</div>
        <div class="pick-list players">${[player(ME_ID), ...pool].map((p) => {
          const on = d.amPlayers.includes(p.id);
          const me = p.id === ME_ID;
          return `<button type="button" class="pick${on ? ' on' : ''}" data-a="cm-am" data-id="${p.id}" aria-pressed="${on}" ${me || (!on && n >= 12) ? 'disabled' : ''}>
            ${avatar(p, 40)}<span class="mini-main"><b>${esc(nameOf(p))}</b><small>${t(tierOf(ratingOf(p, d.sport) ?? 2).key)}</small></span>
            ${levelBadge(ratingOf(p, d.sport), 'sm')}<span class="check">${on ? icon('check', 14) : ''}</span></button>`;
        }).join('')}</div>`;
    } else {
      const need = NEED[d.format];
      const sugg = pool.slice(0, 10);
      let pairs = '';
      if (d.format === 'doubles') {
        if (d.invites.length === 3) {
          const ps = pairings([ME_ID, ...d.invites], d.sport);
          pairs = `<h3 class="q">${t('balanced_pairs')}</h3><p class="muted small">${t('balanced_sub')}</p>
            <div class="pairs">${ps.map((pp, i) => `<button type="button" class="pair${d.pairIdx === i ? ' on' : ''}" data-a="cm-pair" data-v="${i}" aria-pressed="${d.pairIdx === i}">
              ${i === 0 ? `<span class="pill ok tagline">${icon('sparkles', 12)} ${t('most_balanced')}</span>` : ''}
              <span class="pair-team">${pp.mine.map((id) => avatar(player(id), 30)).join('')}<span><b>${pp.mine.map((id) => esc(shortName(player(id)))).join(' + ')}</b><small>${t('avg')} ${pp.rA.toFixed(2)}</small></span></span>
              <span class="odds"><b>${Math.round(pp.odds * 100)}%</b><span class="odds-bar"><i style="width:${(pp.odds * 100).toFixed(0)}%"></i></span><small>${t('win_odds')}</small></span>
              <span class="pair-team r"><span><b>${pp.other.map((id) => esc(shortName(player(id)))).join(' + ')}</b><small>${t('avg')} ${pp.rB.toFixed(2)}</small></span>${pp.other.map((id) => avatar(player(id), 30)).join('')}</span>
            </button>`).join('')}</div>`;
        } else pairs = `<p class="hint">${icon('sparkles', 14)} ${t('pick3_hint')}</p>`;
      }
      body = `
        ${d.mode === 'open' ? `<h3 class="q">${t('level_range')}</h3>
        <div class="range">
          <div class="range-track"><i style="left:${pct(d.levelMin)}%;right:${100 - pct(d.levelMax)}%"></i><span class="me-mark" style="left:${pct(myR)}%" title="${t('you')}">${fmtR(myR)}</span></div>
          <div class="range-ctl">${stepper('cm-lvl', d.levelMin, 'data-k="levelMin"', { min: 1, max: d.levelMax, label: L('Lowest level', 'Минимальный уровень'), display: d.levelMin.toFixed(1) })}<span class="muted small">${t('to')}</span>${stepper('cm-lvl', d.levelMax, 'data-k="levelMax"', { min: d.levelMin, max: 7, label: L('Highest level', 'Максимальный уровень'), display: d.levelMax.toFixed(1) })}</div>
        </div>` : ''}
        <h3 class="q">${d.mode === 'open' ? L('Already have someone? (optional)', 'Уже есть с кем? (необязательно)') : t('invite_players')} <span class="muted small">${d.invites.length}/${need}</span></h3>
        <div class="pick-list players">${sugg.map((p) => {
          const on = d.invites.includes(p.id);
          const pr = ratingOf(p, d.sport);
          return `<button type="button" class="pick${on ? ' on' : ''}" data-a="cm-invite" data-id="${p.id}" aria-pressed="${on}" ${!on && d.invites.length >= need ? 'disabled' : ''}>
            ${avatar(p, 40)}<span class="mini-main"><b>${esc(p.name)}</b><small>${t(tierOf(pr).key)} · ${t('odds_vs', { n: Math.round(winOdds(myR, pr) * 100) })}</small></span>
            ${levelBadge(pr, 'sm')}<span class="check">${on ? icon('check', 14) : ''}</span></button>`;
        }).join('')}</div>
        ${pairs}`;
    }
  } else {
    const c = club(d.club);
    const row = (step, ic, label, val) => `<div class="rv-row">${icon(ic, 18)}<span><small>${label}</small><b>${val}</b></span><button type="button" class="link" data-a="cm-step" data-v="${step}">${t('edit')}</button></div>`;
    const total = Math.round((c.price * d.duration) / 60);
    let extra = '';
    if (isAm(d.format)) {
      extra = row(3, 'users', t('players'), `${tn('n_players', d.amPlayers.length)} · ${d.points} ${L('points', 'очков')}`);
    } else {
      const need = NEED[d.format];
      const inv = d.invites.map(player);
      const pp = d.format === 'doubles' && d.invites.length === 3 ? pairings([ME_ID, ...d.invites], d.sport)[d.pairIdx] : null;
      extra = `${row(3, 'users', t('players'), inv.length ? inv.map((p) => esc(shortName(p))).join(', ') : t('nobody_yet'))}
        ${d.mode === 'open' ? row(3, 'sliders', t('level_range'), `${d.levelMin.toFixed(1)} to ${d.levelMax.toFixed(1)}`) : ''}
        ${pp ? `<div class="rv-row">${icon('sparkles', 18)}<span><small>${t('your_pair')}</small><b>${pp.mine.map((id) => esc(shortName(player(id)))).join(' + ')} · ${t('win_odds')} ${Math.round(pp.odds * 100)}%</b></span></div>` : ''}
        ${inv.length < need ? `<p class="hint">${icon('hand', 14)} ${t('will_post', { n: need - inv.length })}</p>` : ''}`;
    }
    const people = isAm(d.format) ? d.amPlayers.length : d.format === 'singles' ? 2 : 4;
    body = `<div class="review">
      <div class="review-art">${courtArt(d.sport, c.surface, c.id + 'rv')}<span class="pill glass">${sportIc(d.sport, 14)} ${t(`sp_${d.sport}`)} · ${t(`fmt_${d.format}`)}</span></div>
      ${isAm(d.format) ? '' : row(0, 'trending', t('type'), `${d.rated ? t('rating_match') : t('practice')} · ${d.mode === 'open' ? L('open call', 'открытый запрос') : L('invites', 'приглашения')}`)}
      ${row(1, 'calendar', t('when'), `${dayLabel(d.day)}, ${d.time} · ${d.duration} ${t('min')}`)}
      ${row(2, 'pin', t('where'), esc(c.name))}
      ${d.book && d.court ? row(2, 'ticket', L('Court booking', 'Бронь корта'), `${t('court_n', { n: d.court })} · ${money(total, curOf(s.city))}${d.split ? ` · ${L(`${money(Math.round(total / people), curOf(s.city))} each`, `по ${money(Math.round(total / people), curOf(s.city))}`)}` : ''}`) : ''}
      ${extra}
    </div>`;
  }
  const amOk = !isAm(d.format) || d.amPlayers.length >= 4;
  const canNext = (d.step !== 2 || d.club) && (d.step !== 3 || amOk) && (d.step !== 3 || d.mode !== 'invite' || isAm(d.format) || d.invites.length > 0);
  const foot = `${d.step > 0 ? `<button type="button" class="btn ghost" data-a="cm-back">${icon('left', 18)}${t('back')}</button>` : `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button>`}
    ${d.step < 4 ? `<button type="button" class="btn primary" data-a="cm-next" ${canNext ? '' : 'disabled'}>${d.step === 2 && !d.club ? t('pick_court_btn') : t('next')}${icon('right', 18)}</button>`
      : `<button type="button" class="btn primary" data-a="cm-create">${icon('check', 18)}${isAm(d.format) ? L('Start session', 'Начать сессию') : d.mode === 'open' ? L('Post request', 'Опубликовать') : t('create_match')}</button>`}`;
  return { title: isAm(d.format) ? `${L('New', 'Новый')} ${t(`fmt_${d.format}`)}` : t('new_match'), head: prog, body: `<div class="step-anim" data-step="${d.step}">${body}</div>`, foot, size: 'lg' };
}

// ---------------------------------------------------------------------------
// SCORE ENTRY with validation and a rating preview for all players
// ---------------------------------------------------------------------------
export function newScoreDraft(m) {
  const n = m.sport === 'squash' ? 3 : 2;
  return { matchId: m.id, sets: Array.from({ length: n }, () => ({ a: 0, b: 0, ta: null, tb: null })), superTb: m.sport === 'padel', bestOf: 5, comment: '', photo: false, video: '', stars: 0, saved: null };
}
const ERR = {
  empty: { en: 'Enter the score', ru: 'Введите счёт' }, unfinished: { en: 'This set is not finished yet', ru: 'Сет ещё не закончен' },
  invalid_game: { en: 'Games go to 11, win by 2', ru: 'Гейм до 11, разница 2' }, unfinished_stb: { en: 'Super tiebreak goes to 10, win by 2', ru: 'Супер тай-брейк до 10, разница 2' },
  invalid_stb: { en: 'Past 10 the gap must be exactly 2', ru: 'После 10 разница должна быть ровно 2' }, tb_missing: { en: 'Enter both tiebreak scores', ru: 'Введите оба счёта тай-брейка' },
  tb_invalid: { en: 'Tiebreak goes to 7, win by 2', ru: 'Тай-брейк до 7, разница 2' }, invalid_set: { en: 'Not a valid set score', ru: 'Некорректный счёт сета' },
  after_end: { en: 'The match was already decided', ru: 'Матч уже был решён' }, need_more: { en: 'No winner yet', ru: 'Победитель пока не определён' },
};
function scoreSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const m = s.matches.find((x) => x.id === d.matchId);
  if (!m) return { title: '', body: empty('info', t('not_found'), ''), foot: '' };
  const mi = myTeamIdx(m);
  const names = m.teams.map((team) => team.map((id) => shortName(player(id))).join(' + '));
  if (d.saved) {
    const won = d.saved.won;
    const rows = d.saved.rows || [];
    return {
      title: t('score_saved'), cls: 'success', size: 'md',
      body: `<div class="success-view"><span class="ok-burst ${won ? '' : 'neutral'}">${icon(won ? 'trophy' : 'check', 40)}</span>
        <h2>${won ? t('you_won') : t('good_game')}</h2>
        <p class="score-big">${esc(formatSets(m, mi))}</p>
        ${m.rated ? `<div class="big-delta ${d.saved.delta >= 0 ? 'up' : 'down'}">${fmtD(d.saved.delta)}</div><p class="muted">${t('new_rating_is', { r: fmtR(s.me.ratings[m.sport]) })}</p>` : `<p class="muted">${t('practice_saved')}</p>`}
      </div>
      ${m.rated && rows.length ? `<h3 class="q">${L('Ratings updated for every player', 'Рейтинг обновлён у всех игроков')}</h3>${rpTable(rows, m)}` : ''}`,
      foot: `<button type="button" class="btn ghost" data-a="share" data-v="#/match/${m.id}">${icon('share', 18)}${t('share_result')}</button><button type="button" class="btn primary" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  const sq = m.sport === 'squash';
  const maxSets = sq ? d.bestOf : 3;
  const chk = checkMatch(m.sport, d.sets, { superTb: d.superTb, bestOf: d.bestOf });
  const errAt = (i) => chk.errors.find((e) => e.i === i);
  const presets = sq ? [[11, 5], [11, 8], [11, 9], [12, 10]] : [[6, 1], [6, 3], [6, 4], [7, 5], [7, 6]];
  const stbPresets = [[10, 6], [10, 8], [11, 9]];
  const rows = d.sets.map((set, i) => {
    const isStb = !sq && d.superTb && i === 2;
    const e = errAt(i);
    const max = isStb ? 30 : sq ? 30 : 7;
    const pr = isStb ? stbPresets : presets;
    const showTb = !sq && !isStb && Math.max(set.a, set.b) === 7 && Math.min(set.a, set.b) === 6;
    const touched = set.a || set.b;
    return `<div class="set-entry${e && touched ? ' err' : ''}${!e && touched ? ' ok' : ''}">
      <div class="se-head"><b>${isStb ? L('Super tiebreak', 'Супер тай-брейк') : sq ? L(`Game ${i + 1}`, `Гейм ${i + 1}`) : t('set_n', { n: i + 1 })}</b>
        <span class="presets">${pr.map((p) => `<button type="button" class="mini-chip" data-a="sc-preset" data-i="${i}" data-v="${p.join('-')}">${p[0]}-${p[1]}</button>`).join('')}
        <button type="button" class="mini-chip" data-a="sc-swap" data-i="${i}" aria-label="${t('swap')}">${icon('versus', 14)}</button></span>
      </div>
      ${[0, 1].map((side) => { const v = side === 0 ? set.a : set.b; const o = side === 0 ? set.b : set.a; return `<div class="se-row${v > o ? ' lead' : ''}">
        <span class="se-name">${m.teams[side].map((id) => avatar(player(id), 26)).join('')}<span>${esc(names[side])}</span></span>
        ${stepper('sc-step', v, `data-i="${i}" data-s="${side}"`, { min: 0, max, label: names[side], cls: 'lg' })}
      </div>`; }).join('')}
      ${showTb ? (set.ta == null ? `<button type="button" class="link small" data-a="sc-tb-add" data-i="${i}">${icon('plus', 14)} ${L('Add tiebreak points (optional)', 'Добавить очки тай-брейка (необязательно)')}</button>`
        : `<div class="tb-row"><small>${L('Tiebreak', 'Тай-брейк')}</small>${stepper('sc-tb', set.ta, `data-i="${i}" data-s="0"`, { min: 0, max: 30, label: 'tb' })}<span class="muted">:</span>${stepper('sc-tb', set.tb, `data-i="${i}" data-s="1"`, { min: 0, max: 30, label: 'tb' })}</div>`) : ''}
      ${e && e.code !== 'need_more' && (touched || e.code !== 'empty') ? `<p class="se-err">${icon('info', 14)} ${pick(ERR[e.code])}</p>` : ''}
    </div>`;
  }).join('');
  let preview = '';
  const needMore = chk.errors.find((e) => e.code === 'need_more');
  if (chk.ok) {
    const w = chk.winner;
    const won = w === mi;
    const pv = ratingPreview(m, d.sets.map((x) => [x.a, x.b]), w);
    const myE = mi === 0 ? pv.E : 1 - pv.E;
    preview = `<div class="winner-banner ${won ? 'win' : 'loss'}">${icon('trophy', 18)}<span>${t('wins_by', { n: esc(won ? t('you_team') : names[w]), s: `${w === 0 ? chk.wa : chk.wb}-${w === 0 ? chk.wb : chk.wa}` })}</span></div>
      ${m.rated ? `<div class="rating-preview">
        <div class="rp-head"><b>${L('Rating change preview', 'Предпросмотр изменения рейтинга')}</b><small class="muted">${L(`Expected win chance ${Math.round(myE * 100)}% · margin ×${pv.m.toFixed(2)}`, `Ожидаемый шанс ${Math.round(myE * 100)}% · разница ×${pv.m.toFixed(2)}`)}</small></div>
        ${rpTable(pv.rows, m)}
        <p class="hint">${icon('info', 14)} ${myE > 0.5 ? (won ? t('why_fav_win') : t('why_fav_loss')) : (won ? t('why_dog_win') : t('why_dog_loss'))}</p>
      </div>` : `<p class="hint">${icon('info', 14)} ${t('practice_no_rating')}</p>`}`;
  } else if (needMore) {
    preview = `<div class="winner-banner pending">${icon('info', 18)}<span>${pick(ERR.need_more)}${d.sets.length < maxSets ? `. ${L('Add the next set', 'Добавьте следующий сет')}` : ''}</span>${d.sets.length < maxSets ? `<button type="button" class="btn sm primary" data-a="sc-add">${icon('plus', 14)}${t('add_set')}</button>` : ''}</div>`;
  } else {
    preview = `<div class="winner-banner pending">${icon('edit', 18)}<span>${L('Fix the highlighted sets to see the rating change', 'Исправьте отмеченные сеты, чтобы увидеть изменение рейтинга')}</span></div>`;
  }
  const opts = sq ? `<div class="set-row">${icon('layers', 20)}<span><b>${L('Match length', 'Длина матча')}</b></span>${seg('sc-best', [{ v: '3', label: L('Best of 3', 'До 2 побед') }, { v: '5', label: L('Best of 5', 'До 3 побед') }], String(d.bestOf), 'sc-best', 'sm')}</div>`
    : `<div class="set-row">${icon('timer', 20)}<span><b>${L('Third set is a super tiebreak', 'Третий сет: супер тай-брейк')}</b><small>${L('First to 10, win by 2', 'До 10 очков, разница 2')}</small></span>${toggle(d.superTb, 'sc-stb', '', 'super tiebreak')}</div>`;
  const body = `
    <div class="score-meta">${sportIc(m.sport, 14)} ${t(`sp_${m.sport}`)} · ${esc(club(m.club).name)} · ${dayLabel(m.day)}${m.rated ? ` · ${t('rated_short')}` : ''}</div>
    ${opts}
    ${rows}
    <div class="set-actions">
      <button type="button" class="btn ghost sm" data-a="sc-add" ${d.sets.length >= maxSets ? 'disabled' : ''}>${icon('plus', 16)}${t('add_set')}</button>
      <button type="button" class="btn ghost sm" data-a="sc-remove" ${d.sets.length <= 1 ? 'disabled' : ''}>${icon('minus', 16)}${t('remove_set')}</button>
    </div>
    ${preview}
    <h3 class="q">${L('Media and review', 'Медиа и отзыв')}</h3>
    <div class="score-extra">
      <button type="button" class="photo add${d.photo ? ' added' : ''}" data-a="sc-photo" aria-pressed="${d.photo}">${d.photo ? courtArt(m.sport, 'clay', `${m.id}ph`) : ''}${icon(d.photo ? 'check' : 'camera', 22)}<span>${d.photo ? t('photo_added') : t('add_photo')}</span></button>
      <div class="extra-fields">
        <label class="field"><small>${L('Video link', 'Ссылка на видео')}</small><input type="url" inputmode="url" data-fk="sc-video" data-in="d:video" value="${esc(d.video)}" placeholder="https://"></label>
        <div class="field"><small>${L('Court and game', 'Корт и игра')}</small>${stars(d.stars, 'sc-star', 24)}</div>
      </div>
    </div>
    <label class="field"><small>${t('comment')}</small><textarea data-fk="sc-cm" data-in="d:comment" rows="2" placeholder="${t('comment_ph')}">${esc(d.comment)}</textarea></label>`;
  const foot = `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button>
    <button type="button" class="btn primary" data-a="sc-save" ${chk.ok ? '' : 'disabled'}>${icon('check', 18)}${t('save_result')}</button>`;
  return { title: t('enter_score'), body, foot, size: 'md' };
}
function formatSets(m, mi) {
  return m.sets.map((x, i) => {
    const [a, b] = mi === 0 ? x : [x[1], x[0]];
    if (m.stb && i === m.sets.length - 1) return `[${a}-${b}]`;
    const tb = m.tbs && m.tbs[i];
    return `${a}-${b}${tb ? `(${Math.min(tb[0], tb[1])})` : ''}`;
  }).join('  ');
}
function rpTable(rows, m) {
  return `<div class="rp-table">${rows.map((r) => {
    const p = player(r.id);
    return `<div class="rp-row${r.id === ME_ID ? ' me' : ''}${r.team === 1 ? ' t1' : ''}">${avatar(p, 30)}<span class="rp-name"><b>${esc(nameOf(p))}</b><small>${L('Team', 'Команда')} ${r.team + 1}</small></span>
      <span class="rp-vals"><span class="muted">${fmtR(r.before)}</span>${icon('right', 12)}<b>${fmtR(r.after)}</b></span>${delta(r.d, 'sm')}</div>`;
  }).join('')}</div>`;
}

// ---------------------------------------------------------------------------
// LEVEL TEST
// ---------------------------------------------------------------------------
function quizSheet(ctx, sh) {
  const d = sh.draft;
  const sp = d.sport;
  if (d.i >= QUIZ.length) {
    const avg = d.answers.reduce((a, b) => a + b, 0) / d.answers.length;
    const lvl = Math.round(avg * 2) / 2;
    const tier = tierOf(lvl);
    const applied = ctx.s.me.testLevel[sp] === lvl;
    return {
      title: t('level_test'), cls: 'success', size: 'md',
      body: `<div class="success-view">
        <span class="eyebrow">${sportIc(sp, 14)} ${t(`sp_${sp}`)}</span>
        <div class="quiz-result"><small>${t('your_est_level')}</small><b>${lvl.toFixed(1)}</b><span class="tier-pill tier-${tier.idx}">${t(tier.key)}</span></div>
        <p class="muted">${t('quiz_result_sub')}</p>
        <div class="lvl-scale">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="${Math.floor(lvl) === n ? 'on' : ''}">${n}</span>`).join('')}<i style="left:${((lvl - 1) / 6) * 100}%"></i></div>
      </div>`,
      foot: `<button type="button" class="btn ghost" data-a="quiz-restart">${icon('refresh', 18)}${t('retake')}</button>
        <button type="button" class="btn ${applied ? 'success' : 'primary'}" data-a="quiz-apply" data-v="${lvl}">${icon('check', 18)}${applied ? t('applied') : t('apply_level')}</button>`,
    };
  }
  const q = QUIZ[d.i];
  const cur = d.answers[d.i];
  return {
    title: t('level_test'), size: 'md',
    head: `<div class="quiz-prog">${QUIZ.map((_, i) => `<i class="${i < d.i ? 'done' : i === d.i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="quiz-sp">${seg('quiz-sp', sportItems(), sp, 'quiz-sport', 'sm full')}</div>`,
    body: `<div class="step-anim" data-step="${d.i}"><small class="muted">${t('question_n', { a: d.i + 1, b: QUIZ.length })}</small><h2 class="quiz-q">${pick(q.q)}</h2>
      <div class="answers">${q.a.map((a) => `<button type="button" class="answer${cur === a.v ? ' on' : ''}" data-a="quiz-answer" data-v="${a.v}" aria-pressed="${cur === a.v}"><span class="radio">${cur === a.v ? icon('check', 14) : ''}</span>${pick(a)}</button>`).join('')}</div></div>`,
    foot: `${d.i > 0 ? `<button type="button" class="btn ghost" data-a="quiz-back">${icon('left', 18)}${t('back')}</button>` : `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button>`}
      <button type="button" class="btn primary" data-a="quiz-next" ${cur == null ? 'disabled' : ''}>${d.i === QUIZ.length - 1 ? t('see_result') : t('next')}${icon('right', 18)}</button>`,
  };
}

// ---------------------------------------------------------------------------
// FILTERS for the "Who, where and when" feed
// ---------------------------------------------------------------------------
function filtersSheet(ctx, sh) {
  const f = sh.draft;
  return {
    title: L('Filters', 'Фильтры'), size: 'sm',
    body: `<h3 class="q">${t('sport')}</h3>${seg('ff-sp', [{ v: 'all', label: t('all') }, ...sportItems()], f.sport === 'all' ? 'all' : f.sport || ctx.s.sport, 'ff', 'full', 'data-k="sport"')}
      <h3 class="q">${L('Day', 'День')}</h3>${seg('ff-day', [{ v: 'today', label: t('today') }, { v: 'tomorrow', label: t('tomorrow') }, { v: 'week', label: t('this_week') }, { v: 'all', label: t('all') }], f.day, 'ff', 'full', 'data-k="day"')}
      <h3 class="q">${L('Time of day', 'Время')}</h3>${seg('ff-time', [{ v: 'any', label: t('all') }, { v: 'morn', label: L('Morning', 'Утро') }, { v: 'day', label: L('Day', 'День') }, { v: 'eve', label: L('Evening', 'Вечер') }], f.time, 'ff', 'full', 'data-k="time"')}
      <h3 class="q">${t('format')}</h3>${seg('ff-fmt', [{ v: 'any', label: t('all') }, { v: 'singles', label: t('fmt_singles'), icon: 'user' }, { v: 'doubles', label: t('fmt_doubles'), icon: 'users' }], f.format, 'ff', 'full', 'data-k="format"')}
      <h3 class="q">${L('Distance', 'Расстояние')}</h3>${seg('ff-dist', [{ v: 'any', label: t('all') }, { v: '3', label: '3 km' }, { v: '5', label: '5 km' }, { v: '10', label: '10 km' }], String(f.dist), 'ff', 'full', 'data-k="dist"')}
      <div class="set-row">${icon('sliders', 20)}<span><b>${L('Near my level', 'Рядом с моим уровнем')}</b><small>${L('Hide calls outside my rating range', 'Скрыть запросы вне моего уровня')}</small></span>${toggle(!!f.near, 'ff-near', '', 'near')}</div>`,
    foot: `<button type="button" class="btn ghost" data-a="ff-clear">${t('clear_filters')}</button><button type="button" class="btn primary" data-a="ff-apply">${icon('check', 18)}${L('Show results', 'Показать')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// PICK PLAYER (head to head)
// ---------------------------------------------------------------------------
function cityPool(s, sport) { return [player(ME_ID), ...cityPlayers(s.city).filter((p) => p.ratings[sport] != null).map((p) => player(p.id))]; }
function pickPlayerSheet(ctx, sh) {
  const { s, ui } = ctx;
  const q = (sh.q || '').toLowerCase();
  const list = cityPool(s, s.sport).filter((p) => !q || p.name.toLowerCase().includes(q));
  const cur = sh.k === 'a' ? ui.h2hA : ui.h2hB;
  return {
    title: L('Choose a player', 'Выберите игрока'), size: 'sm',
    body: `<label class="search">${icon('search', 18)}<input type="search" data-fk="pp-q" data-in="sh:q" data-live="1" value="${esc(sh.q || '')}" placeholder="${L('Find a player', 'Найти игрока')}" aria-label="${L('Find a player', 'Найти игрока')}"></label>
      <div class="pick-list players">${list.map((p) => `<button type="button" class="pick${cur === p.id ? ' on' : ''}" data-a="pp-pick" data-id="${p.id}">${avatar(p, 40)}<span class="mini-main"><b>${esc(nameOf(p))}</b><small>${t(tierOf(ratingOf(p, s.sport) ?? 2).key)}</small></span>${levelBadge(ratingOf(p, s.sport), 'sm')}</button>`).join('') || empty('search', t('not_found'), '')}</div>`,
  };
}

// ---------------------------------------------------------------------------
// ACHIEVEMENT BATTLE
// ---------------------------------------------------------------------------
const GOAL_DEF = { matches: { target: 5, step: 1 }, wins: { target: 3, step: 1 }, sets: { target: 6, step: 1 }, rating: { target: 0.05, step: 0.01 } };
function battleSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  if (d.done) {
    return {
      title: L('Battle sent', 'Батл отправлен'), cls: 'success', size: 'sm',
      body: `<div class="success-view"><span class="ok-burst">${icon('versus', 36)}</span><h2>${L('Challenge sent', 'Вызов отправлен')}</h2><p class="muted">${L(`${player(d.opp).name} will get a notification. Progress counts from today.`, `${player(d.opp).name} получит уведомление. Прогресс считается с сегодняшнего дня.`)}</p></div>`,
      foot: `<a class="btn ghost" href="#/achievements" data-a="battles-tab">${L('See battles', 'К батлам')}</a><button type="button" class="btn primary" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  const active = s.battles.filter((b) => b.status === 'active' || b.status === 'pending').length;
  const locked = !s.me.premium && active >= 2;
  const friends = cityPool(s, s.sport).filter((p) => p.id !== ME_ID).slice(0, 10);
  const g = GOAL_DEF[d.goal];
  const body = locked ? `<div class="lock-body big">${icon('lock', 28)}<b>${L('Free plan: 2 active battles', 'Бесплатно: 2 активных батла')}</b><p class="muted">${L('Finish a battle or go Premium for unlimited battles.', 'Завершите батл или подключите Премиум для безлимитных батлов.')}</p><a class="btn primary" href="#/premium">${icon('star', 16)}${t('premium')}</a></div>`
    : `<h3 class="q">${L('Who do you challenge?', 'Кого вызываете?')}</h3>
      <div class="opp-row" data-sk="bt-opp">${friends.map((p) => `<button type="button" class="opp${d.opp === p.id ? ' on' : ''}" data-a="bt-set" data-k="opp" data-v="${p.id}" aria-pressed="${d.opp === p.id}">${avatar(p, 48)}<small>${esc(shortName(p))}</small></button>`).join('')}</div>
      <h3 class="q">${L('Goal', 'Цель')}</h3>
      ${seg('bt-goal', [{ v: 'matches', label: L('Matches', 'Матчи') }, { v: 'wins', label: L('Wins', 'Победы') }, { v: 'sets', label: L('Sets', 'Сеты') }, { v: 'rating', label: L('Rating', 'Рейтинг') }], d.goal, 'bt-set', 'full', 'data-k="goal"')}
      <div class="set-row">${icon('target', 20)}<span><b>${L('Target', 'Цель')}</b><small>${goalText(d)}</small></span>${stepper('bt-target', d.target, '', { min: g.step, max: d.goal === 'rating' ? 0.5 : 50, label: L('Target', 'Цель'), display: d.goal === 'rating' ? `+${d.target.toFixed(2)}` : d.target })}</div>
      <h3 class="q">${L('Time limit', 'Срок')}</h3>
      ${seg('bt-days', [7, 14, 30].map((v) => ({ v: String(v), label: L(`${v} days`, `${v} дн.`) })), String(d.days), 'bt-set', 'full', 'data-k="days"')}
      <h3 class="q">${t('sport')}</h3>
      ${seg('bt-sp', [{ v: 'any', label: L('Any', 'Любой') }, ...sportItems()], d.sport || 'any', 'bt-set', 'full', 'data-k="sport"')}`;
  return {
    title: L('New battle', 'Новый батл'), size: 'md', body,
    foot: locked ? '' : `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn primary" data-a="bt-create" ${d.opp ? '' : 'disabled'}>${icon('versus', 18)}${L('Send challenge', 'Бросить вызов')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// FEED COMMENTS, VIDEO LINK, BOOKED, ACHIEVEMENT
// ---------------------------------------------------------------------------
function fcommentsSheet(ctx, sh) {
  const { s, ui } = ctx;
  const f = s.feed.find((x) => x.id === sh.id);
  const list = (s.fcomments && s.fcomments[sh.id]) || [];
  const seeded = f && f.comments ? Array.from({ length: Math.min(3, f.comments) }, (_, i) => {
    const pool = cityPlayers(s.city);
    const p = pool[(i * 5 + (f.id.length || 1)) % pool.length];
    const txt = [{ en: 'Great match, well played!', ru: 'Отличный матч!' }, { en: 'That second set was intense 🔥', ru: 'Второй сет был жаркий 🔥' }, { en: 'Rematch next week?', ru: 'Реванш на следующей неделе?' }][i];
    return { by: p.id, text: txt, at: (f.at || Date.now()) + (i + 1) * 6e5 };
  }) : [];
  const all = [...seeded, ...list];
  return {
    title: t('comments'), size: 'sm',
    body: `<div class="comments">${all.map((cm) => { const p = player(cm.by); return `<div class="cm">${avatar(p, 32)}<div><b>${esc(nameOf(p))}</b><p>${esc(pick(cm.text))}</p></div></div>`; }).join('') || `<p class="muted small">${t('no_comments')}</p>`}</div>`,
    foot: `<form class="composer" data-a="fcomment" data-id="${sh.id}"><input type="text" data-fk="fc" data-in="fcdraft" value="${esc(ui.in.fcdraft || '')}" placeholder="${t('write_comment')}" aria-label="${t('write_comment')}" autocomplete="off" enterkeyhint="send"><button type="submit" class="send" aria-label="${t('send')}">${icon('send', 16)}</button></form>`,
  };
}
function videoSheet(ctx, sh) {
  const d = sh.draft;
  const ok = /^https?:\/\/\S+\.\S+/.test(d.url.trim());
  return {
    title: L('Video link', 'Ссылка на видео'), size: 'sm',
    body: `<p class="muted">${L('Paste a link to your match video (YouTube, Vimeo, Google Drive). Players in the match will see it.', 'Вставьте ссылку на видео матча (YouTube, Vimeo, Google Drive). Игроки матча её увидят.')}</p>
      <label class="field"><small>URL</small><input type="url" inputmode="url" data-fk="vid" data-in="d:url" data-live="1" value="${esc(d.url)}" placeholder="https://"></label>
      ${d.url && !ok ? `<p class="se-err">${icon('info', 14)} ${L('Enter a full link starting with https://', 'Введите полную ссылку, начиная с https://')}</p>` : ''}`,
    foot: `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn primary" data-a="video-save" ${ok ? '' : 'disabled'}>${icon('check', 18)}${t('save')}</button>`,
  };
}
function bookedSheet(ctx, sh) {
  const b = sh.booking;
  const c = club(b.club);
  const cur = city(c.city).currency;
  return {
    title: t('booking_confirmed'), cls: 'success', size: 'sm',
    body: `<div class="success-view"><span class="ok-burst">${icon('check', 40)}</span><h2>${t('booking_confirmed')}</h2><p class="muted">${t('booking_sub')}</p></div>
      <div class="ticket"><div class="ticket-art">${courtArt(c.sports[0], c.surface, `${c.id}tk`)}</div>
        <dl><div><dt>${t('club')}</dt><dd>${esc(c.name)}</dd></div><div><dt>${t('court')}</dt><dd>${t('court_n', { n: b.court })}</dd></div>
        <div><dt>${t('date')}</dt><dd>${dayLabel(b.day)}</dd></div><div><dt>${t('time')}</dt><dd>${minToHM(b.start)} to ${minToHM(b.start + b.dur)}</dd></div>
        <div><dt>${t('total')}</dt><dd>${money(b.price, cur)}</dd></div></dl>
        ${b.split ? `<div class="split-box">${b.split.map((x) => `<div class="split-row">${avatar(player(x.id), 26)}<span>${esc(nameOf(player(x.id)))}</span><b>${money(x.amount, cur)}</b>${x.paid ? `<span class="pill ok">${icon('check', 12)}${L('Paid', 'Оплачено')}</span>` : `<span class="pill">${L('Request sent', 'Запрос отправлен')}</span>`}</div>`).join('')}</div>` : ''}
      </div>`,
    foot: `<button type="button" class="btn ghost" data-a="bk-find" data-id="${b.id}">${icon('users', 18)}${t('find_players')}</button><button type="button" class="btn primary" data-a="close-sheet">${t('done')}</button>`,
  };
}
function achSheet(ctx, sh) {
  const a = achievementState().find((x) => x.id === sh.id);
  if (!a) return { title: '', body: '' };
  return {
    title: t('achievement'), size: 'sm',
    body: `<div class="success-view"><span class="ach-ic big${a.unlocked ? ' unlocked' : ''}">${icon(a.unlocked ? a.icon : 'lock', 40)}</span><h2>${pick(a.name)}</h2><p class="muted">${pick(a.desc)}</p>
      <div class="ach-prog big"><i style="width:${(a.progress * 100).toFixed(0)}%"></i></div><small class="muted">${Math.min(a.value, a.goal)} / ${a.goal}</small>
      <span class="pill ${a.unlocked ? 'ok' : ''}">${a.unlocked ? t('unlocked') : t('locked')}</span></div>`,
    foot: `${a.unlocked ? '' : `<button type="button" class="btn ghost" data-a="sheet" data-v="battle">${icon('versus', 16)}${L('Race a friend', 'Гонка с другом')}</button>`}<button type="button" class="btn primary" data-a="close-sheet">${t('done')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// CONFIRMATIONS
// ---------------------------------------------------------------------------
const CONFIRMS = {
  'confirm-cancel': { title: { en: 'Cancel booking?', ru: 'Отменить бронь?' }, text: { en: 'Free cancellation up to 24 hours before the start. The refund goes back to your payment method.', ru: 'Бесплатная отмена за 24 часа до начала. Деньги вернутся тем же способом.' }, yes: { en: 'Cancel booking', ru: 'Отменить бронь' }, danger: true },
  'confirm-cancel-match': { title: { en: 'Cancel this match?', ru: 'Отменить матч?' }, text: { en: 'Players will be notified, the open call closes and any court booking for it is cancelled.', ru: 'Игроки получат уведомление, запрос закроется, бронь корта для матча отменится.' }, yes: { en: 'Cancel match', ru: 'Отменить матч' }, danger: true },
  'confirm-am-finish': { title: { en: 'Finish the session?', ru: 'Завершить сессию?' }, text: { en: 'The table is frozen and the winner is announced in the feed.', ru: 'Таблица фиксируется, победитель появится в ленте.' }, yes: { en: 'Finish', ru: 'Завершить' } },
  'confirm-live-discard': { title: { en: 'Discard live score?', ru: 'Сбросить живой счёт?' }, text: { en: 'All points recorded so far will be lost.', ru: 'Все записанные очки будут потеряны.' }, yes: { en: 'Discard', ru: 'Сбросить' }, danger: true },
  'confirm-reset': { title: { en: 'Reset the demo?', ru: 'Сбросить демо?' }, text: { en: 'All your changes on this device are erased and the welcome screens show again.', ru: 'Все изменения на этом устройстве будут удалены, приветствие покажется снова.' }, yes: { en: 'Reset demo', ru: 'Сбросить' }, danger: true },
  'confirm-prem-cancel': { title: { en: 'Cancel Premium?', ru: 'Отключить Премиум?' }, text: { en: 'Deep stats and unlimited battles switch off. This is a demo, nothing is refunded or charged.', ru: 'Подробная статистика и безлимитные батлы отключатся. Это демо, ничего не списывается и не возвращается.' }, yes: { en: 'Cancel Premium', ru: 'Отключить' }, danger: true },
  'confirm-tour-delete': { title: { en: 'Delete tournament?', ru: 'Удалить турнир?' }, text: { en: 'Registered players will be notified.', ru: 'Зарегистрированные игроки получат уведомление.' }, yes: { en: 'Delete', ru: 'Удалить' }, danger: true },
};
function confirmSheet(ctx, sh) {
  const c = CONFIRMS[sh.type];
  return {
    title: pick(c.title), size: 'sm', cls: 'confirm',
    body: `<p class="muted">${pick(c.text)}</p>`,
    foot: `<button type="button" class="btn ghost" data-a="close-sheet">${L('Keep', 'Оставить')}</button><button type="button" class="btn ${c.danger ? 'danger' : 'primary'}" data-a="confirm-yes" data-v="${sh.type}" data-id="${esc(sh.id || '')}">${pick(c.yes)}</button>`,
  };
}

// ---------------------------------------------------------------------------
// EDIT PROFILE
// ---------------------------------------------------------------------------
export const HUES = [40, 12, 340, 280, 230, 200, 160, 110];
function editProfileSheet(ctx, sh) {
  const d = sh.draft;
  const preview = { ...ctx.s.me, id: ME_ID, name: d.name || '?', hue: d.hue };
  const segRow = (label, key, items) => `<div class="field"><small>${label}</small>${seg(`ep-${key}`, items, d[key], 'ep-set', 'full', `data-k="${key}"`)}</div>`;
  return {
    title: L('Edit profile', 'Редактировать профиль'), size: 'md',
    body: `<div class="ep-top">${avatar(preview, 72)}<div class="ep-name">
        <label class="field"><small>${L('Name', 'Имя')}</small><input type="text" data-fk="ep-name" data-in="d:name" data-live="1" value="${esc(d.name)}" maxlength="40" autocomplete="name"></label>
        <div class="swatches" role="radiogroup" aria-label="${L('Avatar colour', 'Цвет аватара')}">${HUES.map((h) => `<button type="button" class="sw${d.hue === h ? ' on' : ''}" style="--h:${h}" data-a="ep-hue" data-v="${h}" role="radio" aria-checked="${d.hue === h}" aria-label="${h}"></button>`).join('')}</div>
      </div></div>
      ${d.name.trim().length < 2 ? `<p class="se-err">${icon('info', 14)} ${L('Name is too short', 'Слишком короткое имя')}</p>` : ''}
      <h3 class="q">${L('Sports', 'Виды спорта')}</h3>
      <div class="filters wrap">${sportItems().map((it) => chip(`${it.label} · ${fmtR(ctx.s.me.ratings[it.v])}`, d.sports.includes(it.v), 'ep-sport', `data-v="${it.v}"`, icon(it.icon, 14))).join('')}</div>
      ${segRow(L('Dominant hand', 'Ведущая рука'), 'hand', [{ v: 'right', label: L('Right', 'Правая') }, { v: 'left', label: L('Left', 'Левая') }])}
      ${segRow(L('Backhand', 'Бэкхенд'), 'backhand', [{ v: 'one', label: L('One-handed', 'Одноручный') }, { v: 'two', label: L('Two-handed', 'Двуручный') }])}
      ${segRow(L('Padel side', 'Сторона в паделе'), 'side', [{ v: 'left', label: L('Left', 'Левая') }, { v: 'right', label: L('Right', 'Правая') }, { v: 'both', label: L('Both', 'Обе') }])}
      <h3 class="q">${L('Availability', 'Когда удобно играть')}</h3>
      ${availGrid(d.avail, 'ep-avail')}`,
    foot: `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn primary" data-a="ep-save" ${d.name.trim().length < 2 ? 'disabled' : ''}>${icon('check', 18)}${t('save')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// CREATE TOURNAMENT
// ---------------------------------------------------------------------------
const T_KINDS = [
  ['playoff', 'medal', { en: 'Playoff', ru: 'Плей-офф' }, { en: 'Single elimination', ru: 'На выбывание' }],
  ['groups', 'grid', { en: 'Groups + playoff', ru: 'Группы + плей-офф' }, { en: 'Round robin groups, then knockout', ru: 'Группы, затем плей-офф' }],
  ['league', 'trophy', { en: 'League', ru: 'Лига' }, { en: 'Everyone plays everyone over weeks', ru: 'Каждый с каждым несколько недель' }],
  ['americano', 'refresh', { en: 'Americano', ru: 'Американо' }, { en: 'Rotating partners, one evening', ru: 'Смена партнёров, один вечер' }],
];
const FEE_STEP = { THB: 100, PLN: 10, GEL: 5 };
function tourCreateSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const cur = curOf(s.city);
  const days = Array.from({ length: 21 }, (_, i) => isoDay(i + 1));
  const caps = d.kind === 'americano' ? [8, 12, 16] : d.kind === 'league' ? [6, 8, 12] : [8, 16, 32];
  const lens = d.kind === 'league' ? [14, 30, 60] : d.kind === 'americano' ? [1] : [1, 2, 7];
  const ok = d.name.trim().length >= 3;
  return {
    title: L('Create a tournament', 'Создать турнир'), size: 'lg',
    body: `<label class="field"><small>${L('Name', 'Название')}</small><input type="text" data-fk="tc-name" data-in="d:name" data-live="1" value="${esc(d.name)}" maxlength="48"></label>
      ${ok ? '' : `<p class="se-err">${icon('info', 14)} ${L('At least 3 characters', 'Минимум 3 символа')}</p>`}
      <h3 class="q">${t('format')}</h3>
      <div class="opt-grid two">${T_KINDS.filter(([k]) => k !== 'americano' || d.sport === 'padel').map(([k, ic, n, sub]) => `<button type="button" class="opt row${d.kind === k ? ' on' : ''}" data-a="tc-set" data-k="kind" data-v="${k}" aria-pressed="${d.kind === k}">${icon(ic, 22)}<span><b>${pick(n)}</b><small>${pick(sub)}</small></span></button>`).join('')}</div>
      <h3 class="q">${t('sport')}</h3>${seg('tc-sp', sportItems(), d.sport, 'tc-set', 'full', 'data-k="sport"')}
      <h3 class="q">${L('Divisions', 'Дивизионы')}</h3>
      <div class="filters wrap">${['A', 'B', 'C', 'D'].map((x) => chip(`${t('division')} ${x}`, d.divisions.includes(x), 'tc-div', `data-v="${x}"`)).join('')}</div>
      <h3 class="q">${L('Start date', 'Дата начала')}</h3>
      <div class="days scroll" data-sk="tc-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${d.day === x ? ' on' : ''}" data-a="tc-set" data-k="day" data-v="${x}" aria-pressed="${d.day === x}"><small>${p.wd}</small><b>${p.d}</b></button>`; }).join('')}</div>
      ${lens.length > 1 ? `<h3 class="q">${L('Length', 'Длительность')}</h3>${seg('tc-len', lens.map((v) => ({ v: String(v), label: v === 1 ? L('1 day', '1 день') : v === 2 ? L('Weekend', 'Выходные') : v === 7 ? L('1 week', '1 неделя') : L(`${v} days`, `${v} дней`) })), String(d.len), 'tc-set', 'full', 'data-k="len"')}` : ''}
      <div class="two-col">
        <div class="field"><small>${L('Max players', 'Максимум игроков')}</small>${seg('tc-cap', caps.map((v) => ({ v: String(v), label: String(v) })), String(d.cap), 'tc-set', 'full', 'data-k="cap"')}</div>
        <div class="field"><small>${L('Entry fee per player', 'Взнос с игрока')}</small>${stepper('tc-fee', d.fee, '', { min: 0, max: FEE_STEP[cur] * 50, label: L('Entry fee', 'Взнос'), display: d.fee ? money(d.fee, cur) : L('Free', 'Бесплатно') })}</div>
      </div>
      <p class="hint">${icon('info', 14)} ${L('Registration opens right away. Close it from the tournament page to draw the bracket or groups.', 'Регистрация откроется сразу. Закройте её на странице турнира, чтобы провести жеребьёвку.')}</p>`,
    foot: `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn primary" data-a="tc-create" ${ok ? '' : 'disabled'}>${icon('trophy', 18)}${L('Create', 'Создать')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// PREMIUM (simulated, demo, no payment)
// ---------------------------------------------------------------------------
function buySheet(ctx, sh) {
  const { s } = ctx;
  const cur = curOf(s.city);
  const coffee = sh.type === 'coffee';
  const price = coffee ? COFFEE[sh.k].price[cur] : PLANS[sh.k].price[cur];
  const name = coffee ? [L('Espresso', 'Эспрессо'), L('Cappuccino', 'Капучино'), L('Coffee for the team', 'Кофе команде')][['s', 'm', 'l'].indexOf(sh.k)] : sh.k === 'year' ? L('Premium, 1 year', 'Премиум, 1 год') : L('Premium, 1 month', 'Премиум, 1 месяц');
  if (sh.done) {
    return {
      title: coffee ? L('Thank you!', 'Спасибо!') : L('Premium unlocked', 'Премиум подключён'), cls: 'success', size: 'sm',
      body: `<div class="success-view"><span class="ok-burst gold">${icon(coffee ? 'cup' : 'star', 38)}</span><h2>${coffee ? L('Thanks for the coffee!', 'Спасибо за кофе!') : L('Welcome to Premium', 'Добро пожаловать в Премиум')}</h2>
        <p class="muted">${coffee ? L('Your support badge is on your profile.', 'Значок поддержки появился в профиле.') : L('Your premium badge is live and deep stats are unlocked.', 'Значок Премиум активен, подробная статистика открыта.')}</p>
        <span class="pill demo">${icon('shield', 12)} ${L('Demo, no payment was taken', 'Демо, оплата не списана')}</span></div>`,
      foot: `${coffee ? '' : `<a class="btn ghost" href="#/stats">${icon('chart', 16)}${L('Open stats', 'Статистика')}</a>`}<button type="button" class="btn primary" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  return {
    title: L('Confirm purchase', 'Подтверждение покупки'), size: 'sm',
    body: `<div class="buy-card">${logoMark(44)}<span><b>${name}</b><small>${coffee ? L('One-off support', 'Разовая поддержка') : sh.k === 'year' ? L('Renews yearly, cancel any time', 'Продление раз в год, отмена в любой момент') : L('Renews monthly, cancel any time', 'Продление раз в месяц, отмена в любой момент')}</small></span><b class="price">${money(price, cur)}</b></div>
      <div class="demo-note">${icon('shield', 22)}<span><b>${L('Demo, no payment', 'Демо, без оплаты')}</b><small>${L('This is a concept app. No card details are collected and nothing is charged. Confirming only unlocks the feature on this device.', 'Это концепт. Данные карты не запрашиваются, деньги не списываются. Подтверждение только включает функцию на этом устройстве.')}</small></span></div>`,
    foot: `<button type="button" class="btn ghost" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn primary" data-a="buy-confirm">${icon('check', 18)}${L('Confirm (demo, no payment)', 'Подтвердить (демо, без оплаты)')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS PANEL, CONTEXT PICKER
// ---------------------------------------------------------------------------
function notifSheet(ctx) {
  return {
    title: t('notifications'), size: 'md', side: true,
    actions: `<button type="button" class="link" data-a="read-all">${t('mark_all_read')}</button>`,
    body: notificationsList(ctx),
    foot: `<a class="btn ghost block" href="#/settings">${icon('gear', 16)}${L('Notification settings', 'Настройки уведомлений')}</a>`,
  };
}
function contextSheet(ctx) {
  const { s } = ctx;
  return {
    title: t('city_sport'), size: 'sm',
    body: `<h3 class="q">${t('sport')}</h3>${seg('ctx-sport', sportItems(), s.sport, 'set-sport', 'full')}
      <h3 class="q">${t('city')}</h3>
      <div class="pick-list">${CITIES.map((c) => `<button type="button" class="pick${s.city === c.id ? ' on' : ''}" data-a="set-city" data-v="${c.id}" aria-pressed="${s.city === c.id}">
        <span class="city-ic">${icon('pin', 20)}</span><span class="mini-main"><b>${pick(c.name)}</b><small>${pick(c.country)} · ${tn('n_clubs', CLUBS.filter((k) => k.city === c.id).length)}</small></span><span class="radio">${s.city === c.id ? icon('check', 14) : ''}</span></button>`).join('')}</div>`,
    foot: `<button type="button" class="btn primary block" data-a="close-sheet">${t('done')}</button>`,
  };
}

Object.assign(SHEET_TYPES, {
  create: createSheet, score: scoreSheet, quiz: quizSheet, filters: filtersSheet, 'pick-player': pickPlayerSheet, battle: battleSheet,
  fcomments: fcommentsSheet, video: videoSheet, booked: bookedSheet, ach: achSheet, 'edit-profile': editProfileSheet, 'tour-create': tourCreateSheet,
  buy: buySheet, coffee: buySheet, notifications: notifSheet, context: contextSheet,
});
Object.keys(CONFIRMS).forEach((k) => { SHEET_TYPES[k] = confirmSheet; });

export function sheetPrep(type, el, s, ui) {
  const ds = el ? el.dataset : {};
  switch (type) {
    case 'quiz': return { draft: { i: 0, answers: [], sport: s.sport } };
    case 'filters': return { draft: { ...ui.f } };
    case 'pick-player': return { k: ds.k, q: '' };
    case 'battle': return { draft: { opp: ds.id || null, goal: 'wins', target: 3, days: 14, sport: null } };
    case 'fcomments': case 'ach': return { id: ds.id };
    case 'video': { const m = s.matches.find((x) => x.id === ds.id); return { id: ds.id, draft: { url: (m && m.video) || '' } }; }
    case 'edit-profile': { const me = s.me; return { draft: { name: me.name, hue: me.hue, hand: me.hand, backhand: me.backhand, side: me.side, avail: JSON.parse(JSON.stringify(me.avail)), sports: me.sports.slice() } }; }
    case 'tour-create': return { draft: { name: `${pick(city(s.city).name)} ${t(`sp_${s.sport}`)} ${L('Cup', 'Кубок')}`, kind: 'playoff', sport: s.sport, divisions: ['A'], day: isoDay(7), len: 2, cap: 16, fee: FEE_STEP[curOf(s.city)] * 5 } };
    case 'buy': case 'coffee': return { k: ds.k, done: false };
    default: return { id: ds.id };
  }
}

export function renderSheet(ctx) {
  const sh = ctx.ui.sheet;
  if (!sh) return '';
  const fn = SHEET_TYPES[sh.type];
  if (!fn) return '';
  const r = fn(ctx, sh);
  const side = r.side && ctx.mode !== 'mobile';
  return `<div class="sheet-wrap${sh.fresh ? ' enter' : ''}${sh.closing ? ' leave' : ''}${side ? ' side' : ''}" data-sheet="${sh.type}">
    <div class="scrim" data-a="close-sheet"></div>
    <div class="sheet size-${r.size || 'md'} ${r.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(r.title)}">
      <div class="sheet-drag" data-drag="1"><span class="grabber" aria-hidden="true"></span>
      <header class="sheet-head"><h2>${r.title}</h2>${r.actions || ''}<button type="button" class="ic-btn" data-a="close-sheet" aria-label="${t('close')}">${icon('x', 20)}</button></header></div>
      ${r.head ? `<div class="sheet-sub">${r.head}</div>` : ''}
      <div class="sheet-body" data-sk="sheet-${sh.type}">${r.body}</div>
      ${r.foot ? `<footer class="sheet-foot">${r.foot}</footer>` : ''}
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// handlers
// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  const D = () => ui.sheet && ui.sheet.draft;
  const r = () => app.render();
  return {
    // create
    'cm-step'(el) { D().step = Number(el.dataset.v); r(); },
    'cm-next'() { const d = D(); if (d.step === 2 && !d.club) return; d.step = Math.min(4, d.step + 1); r(); },
    'cm-back'() { const d = D(); d.step = Math.max(0, d.step - 1); r(); },
    'cm-set'(el) {
      const d = D(); const k = el.dataset.k; const v = el.dataset.v;
      d[k] = v;
      if (k === 'sport') {
        d.club = null; d.invites = []; d.amPlayers = [ME_ID]; d.court = null;
        [d.levelMin, d.levelMax] = lvlRange(store.s.me.ratings[v] ?? 3);
        if (v !== 'padel' && isAm(d.format)) d.format = 'singles';
      }
      if (k === 'format') { d.invites = d.invites.slice(0, NEED[v] || 0); d.pairIdx = 0; if (isAm(v)) { d.rated = false; d.duration = 120; } }
      if (k === 'club' || k === 'day' || k === 'time') { d.court = null; }
      r();
    },
    'cm-dur'(el) { const d = D(); d.duration = Number(el.dataset.v); d.court = null; r(); },
    'cm-toggle'(el) {
      const d = D(); const k = el.dataset.k; d[k] = !d[k];
      if (k === 'book' && d.book && !d.court) { const c = club(d.club); const free = c ? freeCourtList(c, d) : []; d.court = free[0] || null; }
      r();
    },
    'cm-court'(el) { D().court = Number(el.dataset.v); r(); },
    'cm-lvl'(el) {
      const d = D(); const k = el.dataset.k; const v = Number(el.dataset.v) * 0.5;
      d[k] = Math.max(1, Math.min(7, d[k] + v));
      if (d.levelMin > d.levelMax) { if (k === 'levelMin') d.levelMax = d.levelMin; else d.levelMin = d.levelMax; }
      r();
    },
    'cm-invite'(el) { const d = D(); const id = el.dataset.id; const i = d.invites.indexOf(id); if (i >= 0) d.invites.splice(i, 1); else d.invites.push(id); d.pairIdx = 0; r(); },
    'cm-am'(el) { const d = D(); const id = el.dataset.id; const i = d.amPlayers.indexOf(id); if (i >= 0) d.amPlayers.splice(i, 1); else if (d.amPlayers.length < 12) d.amPlayers.push(id); r(); },
    'cm-points'(el) { D().points = Number(el.dataset.v); r(); },
    'cm-pair'(el) { D().pairIdx = Number(el.dataset.v); r(); },
    'cm-create'() {
      const d = D();
      if (!d.club) { d.step = 2; r(); return; }
      if (store.s.sport !== d.sport) act.setSport(d.sport);
      if (isAm(d.format)) {
        if (d.amPlayers.length < 4) { d.step = 3; r(); return; }
        if (d.book && d.court) act.book({ club: d.club, day: d.day, start: hmToMin(d.time), dur: d.duration, court: d.court, price: Math.round((club(d.club).price * d.duration) / 60), split: null });
        d.created = act.createAmericano({ kind: d.format, sport: d.sport, club: d.club, day: d.day, time: d.time, points: d.points, players: d.amPlayers });
      } else {
        const pairing = d.format === 'doubles' && d.invites.length === 3 ? pairings([ME_ID, ...d.invites], d.sport)[d.pairIdx] : null;
        d.created = act.createMatch({ ...d, pairing });
      }
      r();
    },
    // score
    'sc-step'(el) { const d = D(); const set = d.sets[Number(el.dataset.i)]; const k = el.dataset.s === '0' ? 'a' : 'b'; set[k] = Math.max(0, set[k] + Number(el.dataset.v)); r(); },
    'sc-tb'(el) { const d = D(); const set = d.sets[Number(el.dataset.i)]; const k = el.dataset.s === '0' ? 'ta' : 'tb'; set[k] = Math.max(0, (set[k] || 0) + Number(el.dataset.v)); r(); },
    'sc-tb-add'(el) { const set = D().sets[Number(el.dataset.i)]; if (set.a > set.b) { set.ta = 7; set.tb = 5; } else { set.ta = 5; set.tb = 7; } r(); },
    'sc-preset'(el) {
      const d = D(); const m = store.s.matches.find((x) => x.id === d.matchId);
      const [a, b] = el.dataset.v.split('-').map(Number);
      const mi = myTeamIdx(m);
      const set = d.sets[Number(el.dataset.i)];
      [set.a, set.b] = mi === 0 ? [a, b] : [b, a];
      set.ta = null; set.tb = null;
      r();
    },
    'sc-swap'(el) { const set = D().sets[Number(el.dataset.i)]; [set.a, set.b, set.ta, set.tb] = [set.b, set.a, set.tb, set.ta]; r(); },
    'sc-add'() { const d = D(); const m = store.s.matches.find((x) => x.id === d.matchId); const max = m.sport === 'squash' ? d.bestOf : 3; if (d.sets.length < max) d.sets.push({ a: 0, b: 0, ta: null, tb: null }); r(); },
    'sc-remove'() { const d = D(); if (d.sets.length > 1) d.sets.pop(); r(); },
    'sc-stb'() { const d = D(); d.superTb = !d.superTb; r(); },
    'sc-best'(el) { const d = D(); d.bestOf = Number(el.dataset.v); while (d.sets.length > d.bestOf) d.sets.pop(); r(); },
    'sc-photo'() { const d = D(); d.photo = !d.photo; r(); },
    'sc-star'(el) { D().stars = Number(el.dataset.v); r(); },
    'sc-save'() {
      const d = D();
      const m = store.s.matches.find((x) => x.id === d.matchId);
      const chk = checkMatch(m.sport, d.sets, { superTb: d.superTb, bestOf: d.bestOf });
      if (!chk.ok) return;
      const stb = m.sport !== 'squash' && d.superTb && d.sets.length === 3;
      const video = d.video.trim();
      const res = act.saveScore(d.matchId, {
        sets: d.sets.map((x) => [x.a, x.b]), tbs: d.sets.map((x) => (x.ta != null && x.tb != null ? [x.ta, x.tb] : null)), stb,
        video: /^https?:\/\//.test(video) ? video : null, review: d.stars ? { stars: d.stars } : null, comment: d.comment.trim(), photo: d.photo,
      });
      if (ui.sheet && ui.sheet.draft === d) { d.saved = res; r(); }
    },
    // quiz
    'quiz-sport'(el) { D().sport = el.dataset.v; r(); },
    'quiz-answer'(el) {
      const d = D(); d.answers[d.i] = Number(el.dataset.v); r();
      const i = d.i;
      setTimeout(() => { if (ui.sheet && ui.sheet.draft === d && d.i === i) { d.i++; r(); } }, 320);
    },
    'quiz-next'() { const d = D(); if (d.answers[d.i] != null) { d.i++; r(); } },
    'quiz-back'() { const d = D(); d.i = Math.max(0, d.i - 1); r(); },
    'quiz-restart'() { ui.sheet.draft = { i: 0, answers: [], sport: D().sport }; r(); },
    'quiz-apply'(el) { act.setTestLevel(D().sport, Number(el.dataset.v)); app.toast(t('level_applied')); },
    // filters
    ff(el) { D()[el.dataset.k] = el.dataset.v; r(); },
    'ff-near'() { const d = D(); d.near = !d.near; r(); },
    'ff-clear'() { ui.sheet.draft = { ...D(), day: 'all', time: 'any', format: 'any', near: false, dist: 'any', sport: 'all' }; r(); },
    'ff-apply'() { ui.f = { ...D() }; if (ui.f.sport !== 'all' && ui.f.sport) act.setSport(ui.f.sport); app.closeSheet(); },
    // pick player
    'pp-pick'(el) {
      const k = ui.sheet.k; const id = el.dataset.id;
      if (k === 'a') { if (ui.h2hB === id) ui.h2hB = ui.h2hA; ui.h2hA = id; } else { if (ui.h2hA === id) ui.h2hA = ui.h2hB; ui.h2hB = id; }
      app.closeSheet();
    },
    // battle
    'bt-set'(el) {
      const d = D(); const k = el.dataset.k; let v = el.dataset.v;
      if (k === 'days') v = Number(v);
      if (k === 'sport' && v === 'any') v = null;
      d[k] = v;
      if (k === 'goal') d.target = GOAL_DEF[v].target;
      r();
    },
    'bt-target'(el) { const d = D(); const g = GOAL_DEF[d.goal]; d.target = Math.round(Math.max(g.step, d.target + Number(el.dataset.v) * g.step) * 100) / 100; r(); },
    'bt-create'() { const d = D(); if (!d.opp) return; act.createBattle(d); d.done = true; ui.achTab = 'battles'; r(); },
    'battles-tab'() { ui.achTab = 'battles'; return 'nav'; },
    // video
    'video-save'() { const d = D(); act.setVideo(ui.sheet.id, d.url.trim()); app.closeSheet(); app.toast(L('Video link added', 'Ссылка на видео добавлена')); },
    // confirmations
    'confirm-yes'(el) {
      const type = el.dataset.v; const id = el.dataset.id;
      const s = store.s;
      if (type === 'confirm-cancel') { act.cancelBooking(id); app.closeSheet(); app.toast(L('Booking cancelled', 'Бронь отменена')); }
      else if (type === 'confirm-cancel-match') { act.cancelMatch(id); app.go('#/home', true); app.toast(L('Match cancelled', 'Матч отменён')); }
      else if (type === 'confirm-am-finish') { act.amFinish(id); app.closeSheet(); app.toast(L('Session finished', 'Сессия завершена')); }
      else if (type === 'confirm-live-discard') { act.liveDiscard(id); app.go(`#/match/${id}`, true); }
      else if (type === 'confirm-reset') { app.resetDemo(); }
      else if (type === 'confirm-prem-cancel') { act.cancelPremium(); app.closeSheet(); app.toast(L('Premium cancelled', 'Премиум отключён')); }
      else if (type === 'confirm-tour-delete') { act.deleteTournament(id); app.go('#/tournaments', true); app.toast(L('Tournament deleted', 'Турнир удалён')); }
      void s;
    },
    // edit profile
    'ep-hue'(el) { D().hue = Number(el.dataset.v); r(); },
    'ep-set'(el) { D()[el.dataset.k] = el.dataset.v; r(); },
    'ep-sport'(el) { const d = D(); const v = el.dataset.v; const i = d.sports.indexOf(v); if (i >= 0) { if (d.sports.length > 1) d.sports.splice(i, 1); } else d.sports.push(v); r(); },
    'ep-avail'(el) { const d = D(); const day = el.dataset.d; const v = el.dataset.v; const list = d.avail[day] || (d.avail[day] = []); const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); r(); },
    'ep-save'() {
      const d = D();
      if (d.name.trim().length < 2) return;
      act.updateMe({ name: d.name.trim().slice(0, 40), hue: d.hue, hand: d.hand, backhand: d.backhand, side: d.side, avail: d.avail, sports: d.sports });
      if (!d.sports.includes(store.s.sport)) act.setSport(d.sports[0]);
      app.closeSheet(); app.toast(L('Profile saved', 'Профиль сохранён'));
    },
    // tournament create
    'tc-set'(el) {
      const d = D(); const k = el.dataset.k; let v = el.dataset.v;
      if (k === 'len' || k === 'cap') v = Number(v);
      d[k] = v;
      if (k === 'sport' && v !== 'padel' && d.kind === 'americano') d.kind = 'playoff';
      if (k === 'kind') { d.cap = v === 'americano' ? 8 : v === 'league' ? 8 : 16; d.len = v === 'league' ? 30 : v === 'americano' ? 1 : 2; }
      r();
    },
    'tc-div'(el) { const d = D(); const v = el.dataset.v; const i = d.divisions.indexOf(v); if (i >= 0) { if (d.divisions.length > 1) d.divisions.splice(i, 1); } else d.divisions.push(v); d.divisions.sort(); r(); },
    'tc-fee'(el) { const d = D(); d.fee = Math.max(0, d.fee + Number(el.dataset.v) * FEE_STEP[curOf(store.s.city)]); r(); },
    'tc-create'() {
      const d = D();
      if (d.name.trim().length < 3) return;
      const start = Math.round((new Date(d.day) - new Date(isoDay(0))) / 864e5);
      const id = act.createTournament({ kind: d.kind, sport: d.sport, name: d.name.trim(), cap: d.cap, day: d.day, endDay: isoDay(start + Math.max(1, d.len) - 1), fee: d.fee, divisions: d.divisions });
      if (store.s.sport !== d.sport) act.setSport(d.sport);
      app.go(`#/tournament/${id}`, true);
    },
    // premium
    'buy-confirm'() {
      const sh = ui.sheet;
      if (sh.type === 'coffee') act.coffee(sh.k); else act.buyPremium(sh.k);
      sh.done = true; r();
    },
  };
};
export { SHEET_TYPES, locale };
