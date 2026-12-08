// Create a game (What, When, Where, Who, then a summary), score entry and the level test. Concept F · Noir.
import { CLUBS, QUIZ, ME_ID, isoDay } from '../../core/data.js';
import {
  store, act, player, club, ratingOf, myTeamIdx, pairings, suggestions, rangeFree, hmToMin, ratingPreview, winOdds,
} from '../../core/store.js';
import { checkMatch } from '../../core/scoring.js';
import { t, L, pick, dayLabel, dayParts, money, tn, locale } from '../../core/i18n.js';
import {
  icon, avatar, esc, seg, chip, toggle, stepper, stars, row, empty, fmtR, fmtR3, delta, tierName, sportName, fmtName,
  shortName, nameOf, curOf, courtArt, sportIc, sportItems,
} from './ui.js';
import { minHM, LV } from './common.js';

const NEED = { singles: 1, doubles: 3 };
const isAm = (f) => f === 'americano' || f === 'vaticano';
const lvlRange = (r) => [Math.max(1, Math.floor((r - 0.5) * 2) / 2), Math.min(7, Math.ceil((r + 0.5) * 2) / 2)];
const nextSat = () => { const d = new Date(); const add = (6 - d.getDay() + 7) % 7 || 0; return isoDay(add === 0 && d.getHours() > 20 ? 7 : add); };

export function newCreateDraft(s, preset = {}) {
  const sport = preset.sport || s.sport;
  const [lo, hi] = lvlRange(s.me.ratings[sport] ?? 3);
  const d = {
    step: 0, mode: 'open', sport, format: sport === 'padel' ? 'doubles' : 'singles', rated: true, dayMode: 'tomorrow', day: isoDay(1), time: '18:00', duration: 90,
    club: null, levelMin: lo, levelMax: hi, invites: [], pairIdx: 0, book: false, court: null, split: true, points: 24, amPlayers: [ME_ID], created: null, ...preset,
  };
  if (preset.invites && preset.invites.length) d.mode = 'invite';
  if (isAm(d.format)) { d.sport = 'padel'; d.rated = false; d.duration = 120; }
  return d;
}
const dayShort = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\.(?=\s|$)/g, '');
const STEP_NAMES = () => [L('What', 'Что'), L('When', 'Когда'), L('Where', 'Где'), L('Who', 'С кем')];
function freeCourtList(c, d) {
  const start = hmToMin(d.time);
  const out = [];
  for (let k = 1; k <= c.courts; k++) if (rangeFree(c.id, d.day, start, d.duration, k)) out.push(k);
  return out;
}
const peopleOf = (d) => (isAm(d.format) ? Math.max(4, d.amPlayers.length) : d.format === 'singles' ? 2 : 4);
const totalOf = (d) => Math.round((club(d.club).price * d.duration) / 60);

function optCard(on, action, attrs, title, sub, ic) {
  return `<button type="button" class="opt${on ? ' on' : ''}" data-a="${action}" ${attrs} aria-pressed="${on}">${ic ? `<span class="opt-ic">${ic}</span>` : ''}<span class="opt-text"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="radio" aria-hidden="true">${on ? icon('check', 16) : ''}</span></button>`;
}

function createSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const cur = curOf(s.city);
  if (d.created) {
    const am = isAm(d.format);
    const m = am ? null : s.matches.find((x) => x.id === d.created);
    const a = am ? s.americanos.find((x) => x.id === d.created) : null;
    const missing = m ? m.teams.flat().filter((x) => !x).length : 0;
    return {
      title: '', size: 'sm', cls: 'done-sheet',
      body: `<div class="done-view"><span class="done-mark">${icon('check', 32)}</span>
        <h3 class="display">${am ? L(`${fmtName(d.format)} is ready`, `${fmtName(d.format)} готов`) : missing ? L('Your game is posted', 'Игра опубликована') : t('match_created')}</h3>
        <p class="muted">${am ? L('Rounds are drawn. Enter points as you play and the table updates.', 'Раунды составлены. Вносите очки по ходу игры, таблица обновится.') : missing ? L('Players near your level will see it. Replies arrive as notifications and you accept them on Home.', 'Игроки вашего уровня увидят игру. Отклики придут уведомлениями, принять их можно на главной.') : L('Invites are on their way. Replies show up in the match chat.', 'Приглашения отправлены. Ответы появятся в чате матча.')}</p>
        ${m ? `<div class="card list mt">${row({ lead: `<span class="round-ic">${icon('calendar', 22)}</span>`, title: `${esc(dayLabel(m.day))}, ${m.time}`, sub: `${esc(club(m.club).name)} · ${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}` })}</div>` : ''}
        ${a ? `<div class="card list mt">${row({ lead: `<span class="round-ic">${icon('refresh', 22)}</span>`, title: `${esc(dayLabel(a.day))}, ${a.time}`, sub: `${esc(club(a.club).name)} · ${tn('n_players', a.players.length)}` })}</div>` : ''}
      </div>`,
      foot: `<button type="button" class="btn btn-secondary grow" data-a="close-sheet">${t('done')}</button><a class="btn btn-primary grow" href="#/${am ? 'americano' : 'match'}/${d.created}">${am ? L('Open board', 'Открыть') : t('open_match')}</a>`,
    };
  }
  const names = STEP_NAMES();
  const head = d.step < 4 ? `<div class="steps" aria-label="${L(`Step ${d.step + 1} of 4`, `Шаг ${d.step + 1} из 4`)}">
      <span class="steps-label">${L(`Step ${d.step + 1} of 4`, `Шаг ${d.step + 1} из 4`)} · <b>${names[d.step]}</b></span>
      <span class="steps-bar" aria-hidden="true"><i style="width:${(d.step + 1) * 25}%"></i></span></div>`
    : `<div class="steps"><span class="steps-label"><b>${L('Summary', 'Итог')}</b></span><span class="steps-bar" aria-hidden="true"><i style="width:100%"></i></span></div>`;
  let body = '';
  if (d.step === 0) {
    const fmts = d.sport === 'padel' ? ['singles', 'doubles', 'americano', 'vaticano'] : ['singles', 'doubles'];
    body = `<div class="field"><span class="label">${t('sport')}</span>
        <div class="sport-pick">${sportItems().map((it) => `<button type="button" class="sport-b${d.sport === it.v ? ' on' : ''}" data-a="cm-set" data-k="sport" data-v="${it.v}" aria-pressed="${d.sport === it.v}">${sportIc(it.v, 26)}<span>${it.label}</span></button>`).join('')}</div></div>
      <div class="field"><span class="label">${t('format')}</span>
        <div class="opts grid2">${fmts.map((f) => optCard(d.format === f, 'cm-set', `data-k="format" data-v="${f}"`, fmtName(f), t(`fmt_${f}_sub`))).join('')}</div></div>
      ${isAm(d.format) ? '' : `<div class="card list mt"><div class="row"><span class="row-main"><b>${t('rating_match')}</b><small>${t('rating_match_sub')}</small></span>${toggle(d.rated, 'cm-toggle', 'data-k="rated"', t('rating_match'))}</div></div>`}`;
  } else if (d.step === 1) {
    const quick = [['today', t('today'), isoDay(0)], ['tomorrow', t('tomorrow'), isoDay(1)], ['weekend', L('Weekend', 'Выходные'), nextSat()], ['date', L('Pick a date', 'Выбрать дату'), null]];
    const days = Array.from({ length: 14 }, (_, i) => isoDay(i));
    const quickTimes = ['08:00', '12:00', '18:00', '19:00', '20:00'];
    body = `<div class="field"><span class="label">${L('Day', 'День')}</span>
        <div class="opts grid2 low">${quick.map(([k, l, iso]) => optCard(d.dayMode === k, 'cm-day', `data-v="${k}"`, l, iso ? esc(dayShort(iso)) : (d.dayMode === 'date' ? esc(dayShort(d.day)) : L('Next 14 days', 'Ближайшие 14 дней')))).join('')}</div>
        ${d.dayMode === 'date' ? `<div class="days mt" data-sk="cm-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${d.day === x ? ' on' : ''}" data-a="cm-date" data-v="${x}" aria-pressed="${d.day === x}"><small>${esc(p.wd)}</small><b class="num">${p.d}</b></button>`; }).join('')}</div>` : ''}
      </div>
      <div class="field"><span class="label">${L('Start time', 'Время начала')}</span>
        <div class="time-pick">${stepper('cm-time', hmToMin(d.time), '', { min: 6 * 60, max: 22 * 60, label: L('Start time', 'Время начала'), display: d.time, cls: 'big' })}</div>
        <div class="chips">${quickTimes.map((x) => chip(x, d.time === x, 'cm-set', `data-k="time" data-v="${x}"`)).join('')}</div>
      </div>
      <div class="field"><span class="label">${t('duration')}</span>${seg([60, 90, 120].map((v) => ({ v, label: `${v} ${t('min')}` })), d.duration, 'cm-dur', '', 'full')}</div>`;
  } else if (d.step === 2) {
    const clubs = CLUBS.filter((c) => c.city === s.city && c.sports.includes(d.sport));
    const sel = d.club ? club(d.club) : null;
    const courts = sel ? freeCourtList(sel, d) : [];
    const people = peopleOf(d);
    body = `<p class="hint">${L(`Clubs for ${dayLabel(d.day)}, ${d.time}, ${d.duration} min`, `Клубы на ${dayLabel(d.day)}, ${d.time}, ${d.duration} мин`)}</p>
      <div class="opts">${clubs.map((c) => {
        const free = freeCourtList(c, d).length;
        return `<button type="button" class="opt club-opt${d.club === c.id ? ' on' : ''}" data-a="cm-club" data-v="${c.id}" aria-pressed="${d.club === c.id}">
          <span class="opt-text"><b>${esc(c.name)}</b><small class="${free ? 'ok' : 'bad'}">${free ? tn('n_free_courts', free) : t('fully_booked')} · ${c.dist} ${L('km', 'км')} · ${t(`surf_${c.surface}`)}</small></span>
          <b class="num plan-price">${money(c.price, cur)}</b>
          <span class="radio" aria-hidden="true">${d.club === c.id ? icon('check', 16) : ''}</span></button>`;
      }).join('')}</div>
      ${sel ? `<div class="card book-box">
        ${courts.length ? `<div class="row"><span class="row-main"><b>${L('Book a court now', 'Забронировать корт')}</b><small>${L(`${courts.length} free at ${d.time}`, `Свободно в ${d.time}: ${courts.length}`)}</small></span>${toggle(d.book, 'cm-toggle', 'data-k="book"', L('Book a court now', 'Забронировать корт'))}</div>
          ${d.book ? `<div class="chips">${courts.map((k) => chip(t('court_n', { n: k }), d.court === k, 'cm-court', `data-v="${k}"`)).join('')}</div>
          <div class="price-box">
            <div class="price-line"><span>${t('total')}</span><b class="num">${money(totalOf(d), cur)}</b></div>
            <div class="row"><span class="row-main"><b>${L('Split the cost', 'Разделить оплату')}</b><small>${L(`${money(Math.round(totalOf(d) / people), cur)} each for ${people} players`, `По ${money(Math.round(totalOf(d) / people), cur)} на ${people} игроков`)}</small></span>${toggle(d.split, 'cm-toggle', 'data-k="split"', L('Split the cost', 'Разделить оплату'))}</div>
          </div>` : ''}`
        : `<p class="pad muted small">${L('No free courts at this time. Go back and try another time.', 'В это время свободных кортов нет. Вернитесь и выберите другое время.')}</p>`}
      </div>` : ''}`;
  } else if (d.step === 3) {
    const myR = s.me.ratings[d.sport];
    const pool = suggestions(d.sport, s.city, myR);
    if (isAm(d.format)) {
      const n = d.amPlayers.length;
      body = `<div class="field"><span class="label">${L('Points per game', 'Очков в игре')}</span>${seg([16, 21, 24, 32].map((v) => ({ v, label: String(v) })), d.points, 'cm-points', '', 'full')}</div>
        <p class="hint">${tn('n_players', n)} · ${n < 4 ? L(`pick at least ${4 - n} more`, `выберите ещё минимум ${4 - n}`) : L(`${Math.floor(n / 4)} court${n >= 8 ? 's' : ''}${n % 4 ? `, ${n % 4} rest each round` : ''}`, `кортов: ${Math.floor(n / 4)}${n % 4 ? `, отдыхают по ${n % 4}` : ''}`)}</p>
        <div class="opts">${[player(ME_ID), ...pool.slice(0, 11)].map((p) => {
          const on = d.amPlayers.includes(p.id);
          const meP = p.id === ME_ID;
          return `<button type="button" class="opt person${on ? ' on' : ''}" data-a="cm-am" data-id="${p.id}" aria-pressed="${on}" ${meP || (!on && n >= 12) ? 'disabled' : ''}>${avatar(p, 40)}<span class="opt-text"><b>${esc(nameOf(p))}</b><small><span class="num">${fmtR3(ratingOf(p, d.sport))}</span> · ${tierName(ratingOf(p, d.sport))}</small></span><span class="check" aria-hidden="true">${on ? icon('check', 16) : ''}</span></button>`;
        }).join('')}</div>`;
    } else {
      const need = NEED[d.format];
      const pct = (v) => ((v - 1) / 6) * 100;
      let pairs = '';
      if (d.format === 'doubles' && d.mode === 'invite') {
        if (d.invites.length === 3) {
          const ps = pairings([ME_ID, ...d.invites], d.sport);
          pairs = `<div class="field"><span class="label">${t('balanced_pairs')}</span><p class="hint">${t('balanced_sub')}</p>
            <div class="opts">${ps.map((pp, i) => `<button type="button" class="opt pair${d.pairIdx === i ? ' on' : ''}" data-a="cm-pair" data-v="${i}" aria-pressed="${d.pairIdx === i}">
              <span class="opt-text"><b class="pair-names"><span>${pp.mine.map((id) => esc(shortName(player(id)))).join(' + ')}</span> <span class="muted-in">${t('vs')}</span> <span>${pp.other.map((id) => esc(shortName(player(id)))).join(' + ')}</span></b>
              <small>${i === 0 ? `<span class="gold-text">${t('most_balanced')}</span> · ` : ''}${L('your pair', 'ваша пара')} <span class="num">${pp.rA.toFixed(2)}</span> ${t('vs')} <span class="num">${pp.rB.toFixed(2)}</span></small></span>
              <span class="odds-mini"><b class="num">${Math.round(pp.odds * 100)}%</b><small>${t('win_odds')}</small></span></button>`).join('')}</div></div>`;
        } else pairs = `<p class="hint">${icon('info', 18)}${t('pick3_hint')}</p>`;
      }
      body = `${seg([{ v: 'open', label: L('Open call', 'Открытый запрос') }, { v: 'invite', label: t('invite_players') }], d.mode, 'cm-set', 'data-k="mode"', 'full')}
        ${d.mode === 'open' ? `<p class="hint">${t('post_open_sub')}</p>
          <div class="field"><span class="label">${t('level_range')}</span>
            <div class="range"><span class="range-track" aria-hidden="true"><i style="left:${pct(d.levelMin)}%;right:${100 - pct(d.levelMax)}%"></i><b style="left:${pct(myR)}%"></b></span>
            <div class="range-ctl">${stepper('cm-lvl', d.levelMin, 'data-k="levelMin"', { min: 1, max: d.levelMax, label: L('Lowest level', 'Минимальный уровень'), display: d.levelMin.toFixed(1) })}<span class="muted">${t('to')}</span>${stepper('cm-lvl', d.levelMax, 'data-k="levelMax"', { min: d.levelMin, max: 7, label: L('Highest level', 'Максимальный уровень'), display: d.levelMax.toFixed(1) })}</div>
            <small class="hint num">${L(`Your level ${fmtR(myR)}`, `Ваш уровень ${fmtR(myR)}`)}</small></div>
          </div>` : `<p class="hint">${L(`Pick ${need === 1 ? 'your opponent' : '3 players'}. Win odds are shown for each.`, `Выберите ${need === 1 ? 'соперника' : '3 игроков'}. Шанс на победу указан у каждого.`)} <span class="num">${d.invites.length}/${need}</span></p>
          <div class="opts">${pool.slice(0, 8).map((p) => {
            const on = d.invites.includes(p.id);
            const pr = ratingOf(p, d.sport);
            return `<button type="button" class="opt person${on ? ' on' : ''}" data-a="cm-invite" data-id="${p.id}" aria-pressed="${on}" ${!on && d.invites.length >= need ? 'disabled' : ''}>${avatar(p, 40)}<span class="opt-text"><b>${esc(p.name)}</b><small><span class="num">${fmtR3(pr)}</span> · ${t('odds_vs', { n: Math.round(winOdds(myR, pr) * 100) })}</small></span><span class="check" aria-hidden="true">${on ? icon('check', 16) : ''}</span></button>`;
          }).join('')}</div>
          ${pairs}`}`;
    }
  } else {
    const c = club(d.club);
    const rv = (step, label, val) => `<div class="row wrap"><span class="row-main"><small>${label}</small><b>${val}</b></span><button type="button" class="btn btn-text btn-sm" data-a="cm-step" data-v="${step}">${t('edit')}</button></div>`;
    const people = peopleOf(d);
    let who = '';
    if (isAm(d.format)) who = rv(3, t('players'), `${tn('n_players', d.amPlayers.length)} · ${d.points} ${L('points', 'очков')}`);
    else {
      const need = NEED[d.format];
      const inv = d.mode === 'invite' ? d.invites.map(player) : [];
      const pp = d.format === 'doubles' && d.mode === 'invite' && d.invites.length === 3 ? pairings([ME_ID, ...d.invites], d.sport)[d.pairIdx] : null;
      who = d.mode === 'open' ? rv(3, L('Who', 'С кем'), `${L('Open call', 'Открытый запрос')} · ${L('level', 'уровень')} ${LV(d.levelMin, d.levelMax)}`)
        : rv(3, L('Who', 'С кем'), inv.length ? inv.map((p) => esc(shortName(p))).join(', ') : t('nobody_yet'));
      if (pp) who += `<div class="row"><span class="row-main"><small>${t('your_pair')}</small><b>${pp.mine.map((id) => esc(shortName(player(id)))).join(' + ')} · ${t('win_odds')} <span class="num">${Math.round(pp.odds * 100)}%</span></b></span></div>`;
      if (d.mode === 'invite' && inv.length < need) who += `<p class="hint" style="padding:12px 0;margin:0">${t('will_post', { n: need - inv.length })}</p>`;
    }
    body = `<div class="card list">
        ${rv(0, L('What', 'Что'), `${sportName(d.sport)} · ${fmtName(d.format)}${isAm(d.format) ? '' : ` · ${d.rated ? t('rating_match') : t('practice')}`}`)}
        ${rv(1, L('When', 'Когда'), `${esc(dayLabel(d.day))}, <span class="num">${d.time}</span> · ${d.duration} ${t('min')}`)}
        ${rv(2, L('Where', 'Где'), `${esc(c.name)}${d.book && d.court ? ` · ${t('court_n', { n: d.court })}` : ''}`)}
        ${d.book && d.court ? rv(2, L('Court cost', 'Стоимость корта'), `<span class="num">${money(totalOf(d), curOf(s.city))}</span>${d.split ? ` · ${L(`${money(Math.round(totalOf(d) / people), curOf(s.city))} each`, `по ${money(Math.round(totalOf(d) / people), curOf(s.city))}`)}` : ''}`) : ''}
        ${who}
      </div>`;
  }
  const amOk = !isAm(d.format) || d.amPlayers.length >= 4;
  const canNext = (d.step !== 2 || d.club) && (d.step !== 3 || amOk) && (d.step !== 3 || d.mode !== 'invite' || isAm(d.format) || d.invites.length > 0);
  const foot = `${d.step > 0 ? `<button type="button" class="btn btn-secondary" data-a="cm-back" aria-label="${t('back')}" style="padding:0;width:54px">${icon('left', 22)}</button>` : `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button>`}
    ${d.step < 4 ? `<button type="button" class="btn btn-primary grow" data-a="cm-next" ${canNext ? '' : 'disabled'}>${d.step === 3 ? L('Review', 'Проверить') : t('next')}</button>`
      : `<button type="button" class="btn btn-primary grow" data-a="cm-create">${isAm(d.format) ? L('Start session', 'Начать сессию') : d.mode === 'open' ? L('Post game', 'Опубликовать') : L('Send invites', 'Отправить приглашения')}</button>`}`;
  const titles = [L('What are we playing?', 'Во что играем?'), L('When?', 'Когда?'), L('Where?', 'Где?'), isAm(d.format) ? L('Who is playing?', 'Кто играет?') : L('Who with?', 'С кем?'), isAm(d.format) ? `${L('New', 'Новый')} ${fmtName(d.format)}` : L('New game', 'Новая игра')];
  return { title: titles[d.step], head, body: `<div class="step-in" data-step="${d.step}">${body}</div>`, foot, size: 'lg' };
}

// ---------------------------------------------------------------------------
// SCORE ENTRY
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
function previewRows(rows) {
  return `<div class="card list">${rows.map((r) => { const p = player(r.id); return `<div class="row${r.id === ME_ID ? ' me' : ''}">${avatar(p, 36)}<span class="row-main"><b>${esc(nameOf(p))}</b><small class="num">${fmtR3(r.before)} → ${fmtR3(r.after)}</small></span><span class="row-trail">${delta(r.d)}</span></div>`; }).join('')}</div>`;
}
function scoreSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const m = s.matches.find((x) => x.id === d.matchId);
  if (!m) return { title: '', body: empty('info', t('not_found')) };
  const mi = myTeamIdx(m);
  const names = [0, 1].map((ti) => m.teams[ti].map((id) => shortName(player(id))).join(' + '));
  if (d.saved) {
    const won = d.saved.won;
    return {
      title: '', size: 'md', cls: 'done-sheet',
      body: `<div class="done-view"><span class="done-mark${won ? ' gold' : ''}">${icon(won ? 'trophy' : 'check', 32)}</span>
        <h3 class="display">${won ? t('you_won') : t('good_game')}</h3>
        <p class="score-big num">${m.sets.map((x, i) => { const [a, b] = mi === 0 ? x : [x[1], x[0]]; return m.stb && i === m.sets.length - 1 ? `[${a}-${b}]` : `${a}-${b}`; }).join('  ')}</p>
        ${m.rated ? `<p class="muted">${t('new_rating_is', { r: fmtR3(s.me.ratings[m.sport]) })} ${delta(d.saved.delta)}</p>` : `<p class="muted">${t('practice_saved')}</p>`}
      </div>
      ${m.rated && d.saved.rows && d.saved.rows.length ? `<div class="field"><span class="label">${L('Ratings updated for every player', 'Рейтинг обновлён у всех игроков')}</span>${previewRows(d.saved.rows)}</div>` : ''}`,
      foot: `<button type="button" class="btn btn-secondary grow" data-a="share" data-v="#/match/${m.id}">${icon('share', 20)}${t('share_result')}</button><button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  const sq = m.sport === 'squash';
  const maxSets = sq ? d.bestOf : 3;
  const chk = checkMatch(m.sport, d.sets, { superTb: d.superTb, bestOf: d.bestOf });
  const errAt = (i) => chk.errors.find((e) => e.i === i);
  const presets = sq ? [[11, 5], [11, 8], [11, 9], [12, 10]] : [[6, 2], [6, 3], [6, 4], [7, 5], [7, 6]];
  const stbPresets = [[10, 6], [10, 8], [11, 9]];
  const sets = d.sets.map((set, i) => {
    const isStb = !sq && d.superTb && i === 2;
    const e = errAt(i);
    const max = isStb || sq ? 30 : 7;
    const touched = set.a || set.b;
    const showTb = !sq && !isStb && Math.max(set.a, set.b) === 7 && Math.min(set.a, set.b) === 6;
    return `<div class="set-card${e && touched && e.code !== 'need_more' ? ' err' : ''}">
      <div class="set-head"><b>${isStb ? L('Super tiebreak', 'Супер тай-брейк') : sq ? L(`Game ${i + 1}`, `Гейм ${i + 1}`) : t('set_n', { n: i + 1 })}</b>
        <span class="chips mini" data-sk="pr-${i}">${(isStb ? stbPresets : presets).map((p) => `<button type="button" class="chip sm" data-a="sc-preset" data-i="${i}" data-v="${p.join('-')}">${p[0]}-${p[1]}</button>`).join('')}</span></div>
      ${[0, 1].map((side) => { const v = side === 0 ? set.a : set.b; const o = side === 0 ? set.b : set.a; return `<div class="set-row${v > o ? ' lead' : ''}"><span class="set-name">${esc(names[side])}</span>${stepper('sc-step', v, `data-i="${i}" data-s="${side}"`, { min: 0, max, label: names[side] })}</div>`; }).join('')}
      ${showTb ? (set.ta == null ? `<button type="button" class="btn btn-text btn-sm" data-a="sc-tb-add" data-i="${i}">${icon('plus', 18)}${L('Add tiebreak points (optional)', 'Добавить очки тай-брейка')}</button>`
        : `<div class="set-row"><span class="set-name">${L('Tiebreak', 'Тай-брейк')}</span><span class="tb-pair">${stepper('sc-tb', set.ta, `data-i="${i}" data-s="0"`, { min: 0, max: 30, label: 'tb 1' })}${stepper('sc-tb', set.tb, `data-i="${i}" data-s="1"`, { min: 0, max: 30, label: 'tb 2' })}</span></div>`) : ''}
      ${e && e.code !== 'need_more' && (touched || e.code !== 'empty') ? `<p class="err">${icon('info', 18)}${pick(ERR[e.code])}</p>` : ''}
    </div>`;
  }).join('');
  let preview = '';
  const needMore = chk.errors.find((e) => e.code === 'need_more');
  if (chk.ok) {
    const w = chk.winner;
    const won = w === mi;
    const pv = ratingPreview(m, d.sets.map((x) => [x.a, x.b]), w);
    const myE = mi === 0 ? pv.E : 1 - pv.E;
    preview = `<div class="verdict ${won ? 'win' : ''}">${icon(won ? 'trophy' : 'check', 22)}<span>${won ? L(`You win ${w === 0 ? chk.wa : chk.wb}-${w === 0 ? chk.wb : chk.wa}`, `Вы побеждаете ${w === 0 ? chk.wa : chk.wb}:${w === 0 ? chk.wb : chk.wa}`) : t('wins_by', { n: esc(names[w]), s: `${w === 0 ? chk.wa : chk.wb}-${w === 0 ? chk.wb : chk.wa}` })}</span></div>
      ${m.rated ? `<div class="field"><span class="label">${L('Rating change for every player', 'Изменение рейтинга у всех игроков')}</span>${previewRows(pv.rows)}
        <p class="hint">${L(`Expected win chance ${Math.round(myE * 100)}%.`, `Ожидаемый шанс ${Math.round(myE * 100)}%.`)} ${myE > 0.5 ? (won ? t('why_fav_win') : t('why_fav_loss')) : (won ? t('why_dog_win') : t('why_dog_loss'))}</p></div>` : `<p class="hint">${t('practice_no_rating')}</p>`}`;
  } else if (needMore) {
    preview = `<div class="verdict pending">${icon('info', 22)}<span>${pick(ERR.need_more)}${d.sets.length < maxSets ? `. ${L('Add the next set.', 'Добавьте следующий сет.')}` : ''}</span></div>`;
  } else {
    preview = `<div class="verdict pending">${icon('edit', 22)}<span>${L('Fix the marked sets to see the rating change.', 'Исправьте отмеченные сеты, чтобы увидеть изменение рейтинга.')}</span></div>`;
  }
  const opts = sq ? `<div class="field"><span class="label">${L('Match length', 'Длина матча')}</span>${seg([{ v: 3, label: L('Best of 3', 'До 2 побед') }, { v: 5, label: L('Best of 5', 'До 3 побед') }], d.bestOf, 'sc-best', '', 'full')}</div>`
    : `<div class="card list"><div class="row"><span class="row-main"><b>${L('Third set is a super tiebreak', 'Третий сет: супер тай-брейк')}</b><small>${L('First to 10, win by 2', 'До 10 очков, разница 2')}</small></span>${toggle(d.superTb, 'sc-stb', '', L('Super tiebreak', 'Супер тай-брейк'))}</div></div>`;
  return {
    title: t('enter_score'), size: 'md',
    head: `<p class="sheet-meta">${sportName(m.sport)} · ${esc(club(m.club).name)} · ${esc(dayLabel(m.day))}${m.rated ? ` · ${t('rated_short')}` : ''}</p>`,
    body: `${opts}
      <div class="stack mt">${sets}</div>
      <div class="btn-row mt"><button type="button" class="btn btn-secondary" data-a="sc-add" ${d.sets.length >= maxSets ? 'disabled' : ''}>${icon('plus', 20)}${t('add_set')}</button><button type="button" class="btn btn-text" data-a="sc-remove" ${d.sets.length <= 1 ? 'disabled' : ''}>${t('remove_set')}</button></div>
      ${preview}
      <div class="field"><span class="label">${L('Photo, video and review', 'Фото, видео и отзыв')}</span>
        <div class="card list">
          <div class="row"><span class="round-ic">${icon('camera', 22)}</span><span class="row-main"><b>${t('add_photo')}</b><small>${d.photo ? t('photo_added') : L('Attach a court photo', 'Прикрепить фото корта')}</small></span>${toggle(d.photo, 'sc-photo', '', t('add_photo'))}</div>
          <label class="row"><span class="round-ic">${icon('video', 22)}</span><span class="row-main"><b>${L('Video link', 'Ссылка на видео')}</b><input class="input bare" type="url" inputmode="url" data-fk="sc-video" data-in="d:video" value="${esc(d.video)}" placeholder="https://"></span></label>
          <div class="row review-row"><span class="round-ic">${icon('star', 22)}</span><span class="row-main"><b>${L('Review', 'Отзыв')}</b></span>${stars(d.stars, 'sc-star', 22)}</div>
        </div></div>
      <label class="field"><span class="label">${t('comment')}</span><textarea class="input" data-fk="sc-cm" data-in="d:comment" rows="2" placeholder="${t('comment_ph')}">${esc(d.comment)}</textarea></label>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="sc-save" ${chk.ok ? '' : 'disabled'}>${t('save_result')}</button>`,
  };
}

// ---------------------------------------------------------------------------
// LEVEL TEST
// ---------------------------------------------------------------------------
function quizSheet(ctx, sh) {
  const d = sh.draft;
  if (d.i >= QUIZ.length) {
    const avg = d.answers.reduce((a, b) => a + b, 0) / d.answers.length;
    const lvl = Math.round(avg * 2) / 2;
    const applied = ctx.s.me.testLevel[d.sport] === lvl;
    return {
      title: t('level_test'), size: 'sm', cls: 'done-sheet',
      body: `<div class="done-view"><p class="eyebrow">${sportName(d.sport)} · ${t('your_est_level')}</p><p class="huge num">${lvl.toFixed(1)}</p><span class="tier">${tierName(lvl)}</span><p class="muted">${t('quiz_result_sub')}</p></div>`,
      foot: `<button type="button" class="btn btn-secondary grow" data-a="quiz-restart">${t('retake')}</button><button type="button" class="btn btn-primary grow" data-a="quiz-apply" data-v="${lvl}" ${applied ? 'disabled' : ''}>${applied ? t('applied') : t('apply_level')}</button>`,
    };
  }
  const q = QUIZ[d.i];
  const cur = d.answers[d.i];
  return {
    title: t('level_test'), size: 'sm',
    head: `<div class="steps"><span class="steps-label">${t('question_n', { a: d.i + 1, b: QUIZ.length })}</span><span class="steps-bar" aria-hidden="true"><i style="width:${Math.round(((d.i + 1) / QUIZ.length) * 100)}%"></i></span></div>`,
    body: `<div class="step-in" data-step="${d.i}">${d.i === 0 ? `<div class="field">${seg(sportItems(), d.sport, 'quiz-sport', '', 'full')}</div>` : ''}<h3 class="q-title">${pick(q.q)}</h3>
      <div class="opts">${q.a.map((a) => optCard(cur === a.v, 'quiz-answer', `data-v="${a.v}"`, pick(a), '')).join('')}</div></div>`,
    foot: `${d.i > 0 ? `<button type="button" class="btn btn-secondary" data-a="quiz-back">${icon('left', 20)}${t('back')}</button>` : `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button>`}<button type="button" class="btn btn-primary grow" data-a="quiz-next" ${cur == null ? 'disabled' : ''}>${d.i === QUIZ.length - 1 ? t('see_result') : t('next')}</button>`,
  };
}

export const sheets = { create: createSheet, score: scoreSheet, quiz: quizSheet };

// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  const D = () => ui.sheet && ui.sheet.draft;
  const r = () => app.render();
  const openCreate = (preset = {}) => app.openSheet('create', { draft: newCreateDraft(store.s, preset), step: 0 });
  return {
    create() { openCreate(); },
    rematch(el) {
      const m = store.s.matches.find((x) => x.id === el.dataset.id);
      if (!m) return;
      const mi = myTeamIdx(m);
      const others = [...m.teams[mi], ...m.teams[1 - mi]].filter((x) => x && x !== ME_ID);
      openCreate({ sport: m.sport, format: m.format, invites: others.slice(0, m.format === 'singles' ? 1 : 3), club: null });
    },
    'invite-player'(el) {
      const p = player(el.dataset.id);
      const sp = p.ratings[store.s.sport] != null ? store.s.sport : 'tennis';
      openCreate({ sport: sp, format: 'singles', invites: [p.id] });
    },
    'cm-step'(el) { D().step = Number(el.dataset.v); ui.sheet.step = D().step; r(); },
    'cm-next'() { const d = D(); if (d.step === 2 && !d.club) return; d.step = Math.min(4, d.step + 1); ui.sheet.step = d.step; r(); },
    'cm-back'() { const d = D(); d.step = Math.max(0, d.step - 1); ui.sheet.step = d.step; r(); },
    'cm-set'(el) {
      const d = D(); const k = el.dataset.k; const v = el.dataset.v;
      d[k] = v;
      if (k === 'sport') {
        d.club = null; d.invites = []; d.amPlayers = [ME_ID]; d.court = null; d.book = false;
        [d.levelMin, d.levelMax] = lvlRange(store.s.me.ratings[v] ?? 3);
        if (v !== 'padel' && isAm(d.format)) d.format = 'singles';
        if (v === 'padel' && d.format === 'singles') d.format = 'doubles';
      }
      if (k === 'format') { d.invites = d.invites.slice(0, NEED[v] || 0); d.pairIdx = 0; if (isAm(v)) { d.rated = false; d.duration = 120; } }
      if (k === 'time') { d.court = null; d.book = false; }
      r();
    },
    'cm-day'(el) {
      const d = D(); const v = el.dataset.v; d.dayMode = v;
      if (v === 'today') d.day = isoDay(0); else if (v === 'tomorrow') d.day = isoDay(1); else if (v === 'weekend') d.day = nextSat();
      d.court = null; d.book = false; r();
    },
    'cm-date'(el) { const d = D(); d.day = el.dataset.v; d.court = null; d.book = false; r(); },
    'cm-time'(el) { const d = D(); const m = Math.max(360, Math.min(1320, hmToMin(d.time) + Number(el.dataset.d) * 30)); d.time = minHM(m); d.court = null; d.book = false; r(); },
    'cm-dur'(el) { const d = D(); d.duration = Number(el.dataset.v); d.court = null; d.book = false; r(); },
    'cm-club'(el) {
      const d = D(); d.club = el.dataset.v;
      const free = freeCourtList(club(d.club), d);
      d.court = free[0] || null; d.book = !!d.court; r();
    },
    'cm-toggle'(el) {
      const d = D(); const k = el.dataset.k; d[k] = !d[k];
      if (k === 'book' && d.book && !d.court) { const free = freeCourtList(club(d.club), d); d.court = free[0] || null; }
      r();
    },
    'cm-court'(el) { D().court = Number(el.dataset.v); r(); },
    'cm-lvl'(el) {
      const d = D(); const k = el.dataset.k;
      d[k] = Math.max(1, Math.min(7, d[k] + Number(el.dataset.d) * 0.5));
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
        if (d.book && d.court) act.book({ club: d.club, day: d.day, start: hmToMin(d.time), dur: d.duration, court: d.court, price: totalOf(d), split: null });
        d.created = act.createAmericano({ kind: d.format, sport: d.sport, club: d.club, day: d.day, time: d.time, points: d.points, players: d.amPlayers });
      } else {
        const invites = d.mode === 'invite' ? d.invites : [];
        const pairing = d.format === 'doubles' && invites.length === 3 ? pairings([ME_ID, ...invites], d.sport)[d.pairIdx] : null;
        d.created = act.createMatch({ ...d, invites, pairing });
      }
      r();
    },
    // score
    'enter-score'(el) { const m = store.s.matches.find((x) => x.id === el.dataset.id); app.openSheet('score', { draft: newScoreDraft(m) }); },
    'sc-step'(el) { const set = D().sets[Number(el.dataset.i)]; const k = el.dataset.s === '0' ? 'a' : 'b'; set[k] = Math.max(0, set[k] + Number(el.dataset.d)); r(); },
    'sc-tb'(el) { const set = D().sets[Number(el.dataset.i)]; const k = el.dataset.s === '0' ? 'ta' : 'tb'; set[k] = Math.max(0, (set[k] || 0) + Number(el.dataset.d)); r(); },
    'sc-tb-add'(el) { const set = D().sets[Number(el.dataset.i)]; if (set.a > set.b) { set.ta = 7; set.tb = 5; } else { set.ta = 5; set.tb = 7; } r(); },
    'sc-preset'(el) {
      const d = D(); const m = store.s.matches.find((x) => x.id === d.matchId);
      const [a, b] = el.dataset.v.split('-').map(Number);
      const set = d.sets[Number(el.dataset.i)];
      [set.a, set.b] = myTeamIdx(m) === 0 ? [a, b] : [b, a];
      set.ta = null; set.tb = null; r();
    },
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
    'level-test'() { app.openSheet('quiz', { draft: { i: 0, answers: [], sport: store.s.sport } }); },
    'quiz-sport'(el) { D().sport = el.dataset.v; r(); },
    'quiz-answer'(el) {
      const d = D(); d.answers[d.i] = Number(el.dataset.v); r();
      const i = d.i;
      setTimeout(() => { if (ui.sheet && ui.sheet.draft === d && d.i === i) { d.i++; r(); } }, 280);
    },
    'quiz-next'() { const d = D(); if (d.answers[d.i] != null) { d.i++; r(); } },
    'quiz-back'() { const d = D(); d.i = Math.max(0, d.i - 1); r(); },
    'quiz-restart'() { ui.sheet.draft = { i: 0, answers: [], sport: D().sport }; r(); },
    'quiz-apply'(el) { act.setTestLevel(D().sport, Number(el.dataset.v)); app.toast(t('level_applied')); },
  };
};
export { courtArt };
