// Concept F · Noir. Profile and everything personal: stats, achievements and battles, archive, privacy, membership, settings.
import { ME_ID, cityPlayers } from '../../core/data.js';
import {
  store, act, player, club, ratingOf, myDone, myTeamIdx, iWon, stats, achievementState, battleProgress, unreadMessages,
} from '../../core/store.js';
import { formatScore } from '../../core/scoring.js';
import { t, L, pick, dayLabel, money, locale, tn } from '../../core/i18n.js';
import {
  icon, avatar, esc, seg, chip, toggle, stepper, row, empty, pill, secHead, fmtR3, delta, tierName, sportName, sportIc, shortName, nameOf, cityName, curOf, sportItems,
} from './ui.js';

export const PLANS = { month: { price: { THB: 249, PLN: 29, GEL: 19 } }, year: { price: { THB: 1990, PLN: 229, GEL: 149 } } };
export const COFFEE = { s: { THB: 79, PLN: 9, GEL: 6 }, m: { THB: 159, PLN: 19, GEL: 12 }, l: { THB: 349, PLN: 39, GEL: 25 } };
const COFFEE_NAMES = () => ({ s: L('Espresso', 'Эспрессо'), m: L('Cappuccino', 'Капучино'), l: L('Coffee for the team', 'Кофе для команды') });
const HUES = [40, 12, 340, 280, 230, 200, 160, 110];
const ric = (ic) => `<span class="round-ic">${icon(ic, 22)}</span>`;

// ---------------------------------------------------------------------------
export function profileScreen(ctx) {
  const { s } = ctx;
  const me = { ...s.me, id: ME_ID };
  const prem = s.me.premium;
  const done = myDone().length;
  const ach = achievementState().filter((a) => a.unlocked).length;
  const head = `<section class="profile-head">
      ${avatar(me, 88)}
      <h2 class="display">${esc(s.me.name)}</h2>
      <p class="muted">${cityName(s.city)} · ${L(`member since ${s.me.since}`, `в клубе с ${s.me.since}`)}</p>
      ${prem ? `<a class="prem-badge" href="#/premium">${icon('crown', 16)}${L('Premium member', 'Премиум')}</a>` : ''}
      <button type="button" class="btn btn-secondary btn-sm" data-a="edit-profile">${L('Edit profile', 'Редактировать')}</button>
    </section>
    <section class="sec">${secHead(L('Sports and levels', 'Виды спорта и уровни'))}
      <div class="card list">${s.me.sports.map((sp) => row({ href: '#/rating', lead: ric(sp), title: sportName(sp), sub: `${tierName(s.me.ratings[sp])}${s.me.testLevel[sp] ? ` · ${t('test_level_val', { v: s.me.testLevel[sp].toFixed(1) })}` : ''}`, trail: `<b class="num big-num">${fmtR3(s.me.ratings[sp])}</b>`, chev: false })).join('')}</div></section>`;
  const game = `<section class="sec">${secHead(L('Your game', 'Ваша игра'))}<div class="card list">
      ${row({ href: '#/stats', lead: ric('rating'), title: L('Statistics', 'Статистика'), sub: L('Win rate, form, streaks, partners', 'Победы, форма, серии, партнёры') })}
      ${row({ href: '#/achievements', lead: ric('award'), title: L('Achievements and battles', 'Достижения и батлы'), sub: L(`${ach} unlocked`, `Получено: ${ach}`) })}
      ${row({ href: '#/archive', lead: ric('list'), title: t('match_archive'), sub: tn('n_matches', done) })}
    </div></section>`;
  const rest = `<section class="sec">${secHead(L('Club life', 'Клубная жизнь'))}<div class="card list">
      ${row({ href: '#/tournaments', lead: ric('trophy'), title: t('tournaments'), sub: L('Leagues, cups and Americano nights', 'Лиги, кубки и вечера Американо') })}
      ${row({ href: '#/community', lead: ric('users'), title: L('Community', 'Сообщества'), sub: L('Groups in your city and clubs', 'Группы города и клубов') })}
      ${row({ href: '#/messages', lead: ric('chat'), title: t('messages'), sub: unreadMessages() ? tn('n_unread', unreadMessages()) : L('All read', 'Всё прочитано') })}
    </div></section>
    <section class="sec">${secHead(L('Account', 'Аккаунт'))}<div class="card list">
      ${row({ href: '#/premium', lead: `<span class="round-ic gold">${icon('crown', 22)}</span>`, title: L('Membership', 'Членство'), sub: prem ? L(`Premium, ${prem.plan === 'year' ? 'yearly' : 'monthly'}`, `Премиум, ${prem.plan === 'year' ? 'на год' : 'на месяц'}`) : L('Premium benefits and support', 'Премиум и поддержка проекта') })}
      ${row({ href: '#/privacy', lead: ric('lock'), title: L('Privacy and messengers', 'Приватность'), sub: L('Who sees you, linked accounts', 'Кто вас видит, мессенджеры') })}
      ${row({ href: '#/settings', lead: ric('gear'), title: t('settings'), sub: L('Language, theme, notifications', 'Язык, тема, уведомления') })}
    </div></section>`;
  const base = { tab: 'profile', title: t('profile') };
  if (ctx.desk) return { ...base, even: true, body: `${head}${game}`, right: rest };
  return { ...base, body: `${head}${game}${rest}` };
}

// ---------------------------------------------------------------------------
export function statsScreen(ctx) {
  const { s } = ctx;
  const sp = s.sport;
  const st = stats(sp);
  const tile = (label, val, sub = '') => `<div class="tile"><small>${label}</small><b class="num">${val}</b>${sub ? `<span class="muted">${sub}</span>` : ''}</div>`;
  const surf = Object.entries(st.bySurface);
  const wl = (rec) => `<span class="num">${rec.w}–${rec.l}</span>`;
  const bar = (w, l) => `<span class="wl-bar" aria-hidden="true"><i style="width:${(w + l) ? Math.round((w / (w + l)) * 100) : 0}%"></i></span>`;
  const body = `${seg(sportItems(), sp, 'set-sport', '', 'full')}
    ${st.played ? `<div class="tiles">
      ${tile(t('matches'), st.played, L(`${st.wins} won`, `побед: ${st.wins}`))}
      ${tile(t('win_rate'), `${Math.round(st.winRate * 100)}%`)}
      ${tile(L('Current streak', 'Текущая серия'), st.cur, st.curW == null ? '' : st.curW ? L('wins', 'побед') : L('losses', 'поражений'))}
      ${tile(L('Best streak', 'Лучшая серия'), st.best, L('wins in a row', 'побед подряд'))}
    </div>
    <section class="sec">${secHead(L('Form, last 10', 'Форма, последние 10'))}
      <div class="card form-card"><div class="form">${st.form.map((w) => `<span class="wl ${w ? 'w' : 'l'}">${w ? t('w_short') : t('l_short')}</span>`).join('')}</div><p class="muted small">${L('Oldest on the left, newest on the right', 'Слева старые, справа новые')}</p></div></section>
    <section class="sec">${secHead(L('By surface', 'По покрытию'))}
      <div class="card list">${surf.map(([k, v]) => `<div class="row"><span class="row-main"><b>${t(`surf_${k}`)}</b>${bar(v.w, v.l)}</span><span class="row-trail">${wl(v)}</span></div>`).join('')}</div></section>
    <section class="sec">${secHead(L('Sets and games', 'Сеты и геймы'))}
      <div class="card list"><div class="row"><span class="row-main"><b>${L('Sets', 'Сеты')}</b>${bar(st.sets.w, st.sets.l)}</span><span class="row-trail">${wl(st.sets)}</span></div>
      <div class="row"><span class="row-main"><b>${L('Games', 'Геймы')}</b>${bar(st.games.w, st.games.l)}</span><span class="row-trail">${wl(st.games)}</span></div></div></section>
    ${st.partners.length ? `<section class="sec">${secHead(L('With partners', 'С партнёрами'))}<div class="card list">${st.partners.slice(0, 5).map((x) => row({ href: `#/player/${x.id}`, lead: avatar(player(x.id), 40), title: esc(player(x.id).name), sub: L(`${x.w + x.l} matches together`, `Вместе матчей: ${x.w + x.l}`), trail: wl(x), chev: false })).join('')}</div></section>` : ''}
    <section class="sec">${secHead(L('Against opponents', 'Против соперников'))}<div class="card list">${st.opps.slice(0, 5).map((x) => row({ href: `#/player/${x.id}`, lead: avatar(player(x.id), 40), title: esc(player(x.id).name), sub: `<span class="num">${fmtR3(ratingOf(player(x.id), sp))}</span>`, trail: wl(x), chev: false })).join('')}</div></section>`
    : `<div class="card mt">${empty('rating', t('no_matches'), t('no_matches_sub'))}</div>`}`;
  return { title: L('Statistics', 'Статистика'), sub: L('Win rate, form, streaks and partners in every sport.', 'Победы, форма, серии и партнёры в каждом виде спорта.'), back: '#/profile', tab: 'profile', body };
}

// ---------------------------------------------------------------------------
const goalText = (b) => {
  const n = b.goal === 'rating' ? `+${Number(b.target).toFixed(2)}` : b.target;
  return { matches: L(`Play ${n} matches`, `Сыграть матчей: ${n}`), wins: L(`Win ${n} matches`, `Выиграть матчей: ${n}`), sets: L(`Win ${n} sets`, `Выиграть сетов: ${n}`), rating: L(`Gain ${n} rating`, `Набрать ${n} рейтинга`) }[b.goal];
};
export function achievementsScreen(ctx) {
  const { s, ui } = ctx;
  const tab = ui.achTab || 'ach';
  let body;
  if (tab === 'ach') {
    const list = achievementState();
    body = `<div class="card list">${list.map((a) => `<button type="button" class="row ach${a.unlocked ? ' done' : ''}" data-a="sheet" data-v="ach" data-id="${a.id}">
      <span class="ach-ic">${icon(a.icon, 22)}</span>
      <span class="row-main"><b>${pick(a.name)}</b><small>${pick(a.desc)}</small>${a.unlocked ? '' : `<span class="prog" aria-hidden="true"><i style="width:${Math.round(a.progress * 100)}%"></i></span>`}</span>
      <span class="row-trail">${a.unlocked ? `<span class="gold-text">${icon('check', 18)}</span>` : `<span class="muted num">${Math.min(a.value, a.goal)}/${a.goal}</span>`}</span></button>`).join('')}</div>`;
  } else {
    const inc = s.battles.filter((b) => b.status === 'incoming');
    const act2 = s.battles.filter((b) => b.status === 'active' || b.status === 'pending');
    body = `<button type="button" class="btn btn-primary btn-lg block" data-a="sheet" data-v="battle">${L('Challenge a friend', 'Вызвать друга')}</button>
      ${inc.length ? `<section class="sec">${secHead(L('Challenges for you', 'Вызовы вам'))}<div class="card list">${inc.map((b) => `<div class="req"><span class="req-who">${avatar(player(b.opp), 40)}<span class="row-main"><b>${esc(player(b.opp).name)}</b><small>${goalText(b)} · ${L(`until ${dayLabel(b.end)}`, `до ${dayLabel(b.end)}`)}</small></span></span>
        <button type="button" class="icon-btn" data-a="battle-no" data-id="${b.id}" aria-label="${L('Decline', 'Отклонить')}">${icon('x', 20)}</button><button type="button" class="btn btn-primary btn-sm" data-a="battle-yes" data-id="${b.id}">${L('Accept', 'Принять')}</button></div>`).join('')}</div></section>` : ''}
      <section class="sec">${secHead(L('Active battles', 'Активные батлы'))}
        ${act2.length ? `<div class="stack">${act2.map((b) => { const pr = battleProgress(b); const opp = player(b.opp); const pct = (v) => Math.min(100, Math.round((v / b.target) * 100)); const fmt = (v) => (b.goal === 'rating' ? Number(v).toFixed(2) : v); return `<article class="card battle">
          <div class="bt-head"><span><b>${goalText(b)}</b><small class="muted">${b.status === 'pending' ? L('Waiting for an answer', 'Ждём ответа') : L(`Ends ${dayLabel(b.end)}`, `До ${dayLabel(b.end)}`)}${b.sport ? ` · ${sportName(b.sport)}` : ''}</small></span></div>
          <div class="bt-row"><span class="bt-name">${t('you')}</span><span class="prog"><i style="width:${pct(pr.me)}%"></i></span><b class="num">${fmt(pr.me)}</b></div>
          <div class="bt-row"><span class="bt-name">${esc(shortName(opp))}</span><span class="prog alt"><i style="width:${pct(pr.opp)}%"></i></span><b class="num">${fmt(pr.opp)}</b></div>
        </article>`; }).join('')}</div>` : `<div class="card">${empty('versus', L('No battles yet', 'Батлов пока нет'), L('Pick a goal and race a friend for two weeks.', 'Выберите цель и посоревнуйтесь с другом две недели.'))}</div>`}
      </section>`;
  }
  return {
    title: L('Achievements', 'Достижения'), back: '#/profile', tab: 'profile',
    body: `${seg([{ v: 'ach', label: t('achievements') }, { v: 'battles', label: L('Battles', 'Батлы') }], tab, 'ach-tab', '', 'full')}<div class="sec first">${body}</div>`,
  };
}

// ---------------------------------------------------------------------------
export function archiveRow(m) {
  const w = iWon(m);
  const mi = myTeamIdx(m);
  const opp = m.teams[1 - mi].map((id) => shortName(player(id))).join(' + ');
  return row({ href: `#/match/${m.id}`, lead: `<span class="wl ${w ? 'w' : 'l'}">${w ? t('w_short') : t('l_short')}</span>`, title: esc(opp), sub: `<span class="num">${formatScore(m.sets, m.tbs, m.stb, mi === 1)}</span> · ${esc(dayLabel(m.day))}`, trail: m.rated ? delta(m.delta || 0) : `<span class="muted">${t('practice')}</span>` });
}
export function archiveScreen(ctx) {
  const { ui } = ctx;
  const f = ui.arcSport || 'all';
  const list = myDone(f === 'all' ? null : f);
  const groups = {};
  list.forEach((m) => { const k = m.day.slice(0, 7); (groups[k] = groups[k] || []).push(m); });
  const keys = Object.keys(groups).slice(0, ui.arcMore ? 99 : 3);
  const body = `<div class="chips">${[['all', L('All sports', 'Все виды')], ...['tennis', 'padel', 'squash'].map((x) => [x, sportName(x)])].map(([v, l]) => chip(l, f === v, 'arc-sport', `data-v="${v}"`)).join('')}</div>
    ${list.length ? keys.map((k) => { const d = new Date(`${k}-15T12:00:00`); return `<section class="sec">${secHead(esc(d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })))}<div class="card list">${groups[k].map(archiveRow).join('')}</div></section>`; }).join('')
      + (Object.keys(groups).length > keys.length ? `<button type="button" class="btn btn-secondary block mt" data-a="arc-more">${L('Show older matches', 'Показать старые матчи')}</button>` : '')
      : `<div class="card mt">${empty('list', t('no_matches'), t('no_matches_sub'))}</div>`}`;
  return { title: t('match_archive'), sub: L('Every finished match with its score.', 'Все сыгранные матчи со счётом.'), back: '#/profile', tab: 'profile', body };
}

// ---------------------------------------------------------------------------
export function privacyScreen(ctx) {
  const { s } = ctx;
  const pv = s.me.privacy;
  const tg = (k, title, sub) => `<div class="row"><span class="row-main"><b>${title}</b><small>${sub}</small></span>${toggle(pv[k], 'pv-toggle', `data-k="${k}"`, title)}</div>`;
  const ln = (k, name) => `<div class="row"><span class="msg-mark">${name[0]}</span><span class="row-main"><b>${name}</b><small>${s.me.links[k] ? t('connected') : t('not_connected')}</small></span>${toggle(s.me.links[k], 'link-toggle', `data-k="${k}"`, name)}</div>`;
  const body = `<section class="sec first">${secHead(L('Who can see your profile', 'Кто видит ваш профиль'))}
      ${seg([{ v: 'all', label: L('Everyone', 'Все') }, { v: 'friends', label: L('Partners', 'Партнёры') }, { v: 'none', label: L('Only me', 'Только я') }], pv.visibility, 'pv-vis', '', 'full')}
      <div class="card list mt">
        ${tg('showRating', L('Show my rating', 'Показывать рейтинг'), L('Visible in leaderboards and open games', 'Виден в таблицах и открытых играх'))}
        ${tg('searchable', L('Appear in search', 'Показывать в поиске'), L('Players can find you by name', 'Игроки могут найти вас по имени'))}
        ${tg('showOnline', L('Show when I am online', 'Показывать, что я в сети'), L('In chats and on your profile', 'В чатах и в профиле'))}
      </div></section>
    <section class="sec">${secHead(L('Linked messengers', 'Связанные мессенджеры'))}
      <div class="card list">${ln('tg', 'Telegram')}${ln('wa', 'WhatsApp')}${ln('viber', 'Viber')}</div>
      <p class="hint">${L('Used only for sign-in and match reminders. Demo: nothing is connected for real.', 'Только для входа и напоминаний о матчах. Демо: ничего на самом деле не подключается.')}</p></section>`;
  return { title: L('Privacy', 'Приватность'), sub: L('Who sees you, and the messengers linked to your profile.', 'Кто вас видит и какие мессенджеры связаны с профилем.'), back: '#/profile', tab: 'profile', body };
}

// ---------------------------------------------------------------------------
export function premiumScreen(ctx) {
  const { s, ui } = ctx;
  const cur = curOf(s.city);
  const prem = s.me.premium;
  const plan = ui.plan || 'year';
  const monthly = PLANS.year.price[cur] / 12;
  const save = Math.round((1 - PLANS.year.price[cur] / (PLANS.month.price[cur] * 12)) * 100);
  const perks = [
    ['rating', L('Deep statistics', 'Подробная статистика'), L('Form by surface, partner and opponent', 'Форма по покрытию, партнёрам и соперникам')],
    ['versus', L('Unlimited battles', 'Безлимитные батлы'), L('Challenge as many friends as you like', 'Вызывайте сколько угодно друзей')],
    ['calendar', L('Priority booking', 'Приоритетная бронь'), L('See new court slots before everyone else', 'Видите новые слоты раньше других')],
    ['crown', L('Member badge', 'Знак участника'), L('A quiet champagne ring around your photo', 'Неброское кольцо цвета шампань вокруг фото')],
  ];
  const body = `<section class="prem-hero">
      <span class="prem-mark" aria-hidden="true">${icon('crown', 32)}</span>
      <p class="eyebrow gold-text">Raketo Premium</p>
      <h2 class="display">${prem ? L('Thank you for being a member', 'Спасибо, что вы с нами') : L('The members’ edition of Raketo', 'Raketo для участников клуба')}</h2>
      <p class="muted">${L('Everything you need to play well is free. Membership adds depth and supports the people who build Raketo.', 'Всё для хорошей игры бесплатно. Членство добавляет глубины и поддерживает команду Raketo.')}</p>
    </section>
    ${prem ? `<section class="hero member-card">
        <span class="prem-badge">${icon('crown', 16)}${L('Premium member', 'Премиум')}</span>
        <div class="list">
          <div class="row"><span class="row-main"><small>${L('Plan', 'План')}</small><b>${prem.plan === 'year' ? L('Yearly', 'Годовой') : L('Monthly', 'Месячный')}</b></span></div>
          <div class="row"><span class="row-main"><small>${L('Renews', 'Продление')}</small><b>${new Date(prem.until).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })}</b></span></div>
        </div>
        <button type="button" class="btn btn-text btn-sm danger" style="margin-left:-10px" data-a="sheet" data-v="confirm" data-k="prem-cancel">${L('End membership', 'Отключить членство')}</button>
      </section>` : ''}
    <section class="sec"><div class="card list">${perks.map(([ic, a, b]) => `<div class="row"><span class="round-ic gold">${icon(ic, 22)}</span><span class="row-main"><b>${a}</b><small>${b}</small></span></div>`).join('')}</div></section>
    ${prem ? '' : `<section class="sec">${secHead(L('Choose a plan', 'Выберите план'))}
      <div class="opts">
        <button type="button" class="opt plan${plan === 'year' ? ' on' : ''}" data-a="plan" data-v="year" aria-pressed="${plan === 'year'}"><span class="opt-text"><b>${L('Yearly', 'На год')} <span class="gold-text small">${L(`save ${save}%`, `выгода ${save}%`)}</span></b><small class="num">${L(`${money(Math.round(monthly), cur)} a month`, `${money(Math.round(monthly), cur)} в месяц`)}</small></span><b class="num plan-price">${money(PLANS.year.price[cur], cur)}</b><span class="radio" aria-hidden="true">${plan === 'year' ? icon('check', 16) : ''}</span></button>
        <button type="button" class="opt plan${plan === 'month' ? ' on' : ''}" data-a="plan" data-v="month" aria-pressed="${plan === 'month'}"><span class="opt-text"><b>${L('Monthly', 'На месяц')}</b><small>${L('Cancel any time', 'Отмена в любой момент')}</small></span><b class="num plan-price">${money(PLANS.month.price[cur], cur)}</b><span class="radio" aria-hidden="true">${plan === 'month' ? icon('check', 16) : ''}</span></button>
      </div>
      <button type="button" class="btn btn-primary btn-lg block mt" data-a="buy" data-k="${plan}">${L('Continue', 'Продолжить')}</button>
      <p class="hint center">${L('Demo: no card is asked for and nothing is charged.', 'Демо: карта не нужна, деньги не списываются.')}</p></section>`}
    <section class="sec">${secHead(L('Support with a coffee', 'Поддержать кофе'))}
      <div class="card list">${['s', 'm', 'l'].map((k) => row({ a: 'coffee', attrs: `data-k="${k}"`, lead: ric('cup'), title: COFFEE_NAMES()[k], sub: L('One-off thank you to the team', 'Разовое спасибо команде'), trail: `<b class="num">${money(COFFEE[k][cur], cur)}</b>` })).join('')}</div>
      ${s.supported.length ? `<p class="hint">${L(`You have supported us ${s.supported.length} time${s.supported.length > 1 ? 's' : ''}. Thank you.`, `Вы поддержали нас: ${s.supported.length}. Спасибо.`)}</p>` : ''}</section>`;
  return { title: L('Membership', 'Членство'), back: '#/profile', tab: 'premium', body };
}

// ---------------------------------------------------------------------------
export function settingsScreen(ctx) {
  const { s, ui } = ctx;
  const nt = [['calls', t('nt_calls')], ['applicants', L('Requests to my games', 'Заявки в мои игры')], ['matches', t('nt_matches')], ['messages', t('nt_messages')], ['rating', t('nt_rating')], ['tournaments', t('tournaments')], ['bookings', L('Bookings and payments', 'Брони и оплаты')]];
  const body = `<section class="sec first">${secHead(t('language'))}${seg([{ v: 'en', label: 'English' }, { v: 'ru', label: 'Русский' }], s.lang, 'set-lang', '', 'full')}</section>
    <section class="sec">${secHead(t('theme'))}${seg([{ v: 'light', label: t('light'), icon: 'sun' }, { v: 'dark', label: t('dark'), icon: 'moon' }, { v: 'system', label: L('System', 'Как в системе') }], ui.theme, 'set-theme', '', 'full')}</section>
    <section class="sec">${secHead(t('notifications'))}<div class="card list">${nt.map(([k, l]) => `<div class="row"><span class="row-main"><b>${l}</b></span>${toggle(s.settings[k] !== false, 'nt-toggle', `data-k="${k}"`, l)}</div>`).join('')}</div></section>
    <section class="sec">${secHead(t('city_sport'))}<div class="card list">${row({ a: 'sheet', attrs: 'data-v="context"', lead: ric('pin'), title: `${cityName(s.city)} · ${sportName(s.sport)}`, sub: L('Changes clubs, games and leaderboards', 'Меняет клубы, игры и таблицы') })}</div></section>
    <section class="sec">${secHead(t('demo'))}<div class="card list">${row({ a: 'sheet', attrs: 'data-v="confirm" data-k="reset"', lead: ric('refresh'), title: t('reset_demo'), sub: t('reset_demo_sub') })}</div></section>
    <section class="sec about">
      <p class="eyebrow">${L('About · unofficial concept', 'О концепте · неофициальный концепт')}</p>
      <p class="about-title">Concept F · Noir</p>
      <p class="muted">${L('An unofficial concept, a redesign study for Raketo. All people, clubs and results are fictional. Nothing is sent anywhere.', 'Неофициальный концепт редизайна Raketo. Все люди, клубы и результаты вымышлены. Никакие данные никуда не отправляются.')}</p>
      <a class="btn btn-secondary" href="../index.html">${L('All concepts', 'Все концепты')}</a>
    </section>`;
  return { title: t('settings'), sub: L('Language, theme and notifications.', 'Язык, тема и уведомления.'), back: '#/profile', tab: 'settings', body };
}

// ---------------------------------------------------------------------------
// SHEETS
// ---------------------------------------------------------------------------
function editProfileSheet(ctx, sh) {
  const d = sh.draft;
  const preview = { ...ctx.s.me, id: ME_ID, name: d.name || '?', hue: d.hue };
  const segRow = (label, key, items) => `<div class="field"><span class="label">${label}</span>${seg(items, d[key], 'ep-set', `data-k="${key}"`, 'full')}</div>`;
  const days = [['mon', L('Mon', 'Пн')], ['tue', L('Tue', 'Вт')], ['wed', L('Wed', 'Ср')], ['thu', L('Thu', 'Чт')], ['fri', L('Fri', 'Пт')], ['sat', L('Sat', 'Сб')], ['sun', L('Sun', 'Вс')]];
  const parts = [['morn', L('Morning', 'Утро')], ['day', L('Day', 'День')], ['eve', L('Evening', 'Вечер')]];
  return {
    title: L('Edit profile', 'Профиль'), size: 'md',
    body: `<div class="ep-top">${avatar(preview, 72)}<label class="field grow"><span class="label">${L('Name', 'Имя')}</span><input class="input" type="text" data-fk="ep-name" data-in="d:name" data-live="1" value="${esc(d.name)}" maxlength="40" autocomplete="name"></label></div>
      ${d.name.trim().length < 2 ? `<p class="err">${icon('info', 18)}${L('Name is too short', 'Слишком короткое имя')}</p>` : ''}
      <div class="field"><span class="label">${L('Colour', 'Цвет')}</span><div class="swatches" role="radiogroup" aria-label="${L('Avatar colour', 'Цвет аватара')}">${HUES.map((h) => `<button type="button" class="sw${d.hue === h ? ' on' : ''}" style="--h:${h}" data-a="ep-hue" data-v="${h}" role="radio" aria-checked="${d.hue === h}" aria-label="${L('Colour', 'Цвет')} ${h}"></button>`).join('')}</div></div>
      <div class="field"><span class="label">${L('Sports', 'Виды спорта')}</span><div class="chips">${sportItems().map((it) => chip(it.label, d.sports.includes(it.v), 'ep-sport', `data-v="${it.v}"`)).join('')}</div></div>
      ${segRow(L('Playing hand', 'Игровая рука'), 'hand', [{ v: 'right', label: L('Right', 'Правая') }, { v: 'left', label: L('Left', 'Левая') }])}
      ${segRow(L('Backhand', 'Бэкхенд'), 'backhand', [{ v: 'one', label: L('One-handed', 'Одноручный') }, { v: 'two', label: L('Two-handed', 'Двуручный') }])}
      ${segRow(L('Padel side', 'Сторона в паделе'), 'side', [{ v: 'left', label: L('Left', 'Левая') }, { v: 'right', label: L('Right', 'Правая') }, { v: 'both', label: L('Both', 'Обе') }])}
      <div class="field"><span class="label">${L('When you like to play', 'Когда удобно играть')}</span>
        <div class="avail">${days.map(([k, l]) => `<div class="av-row"><span class="av-day">${l}</span>${parts.map(([p, pl]) => chip(pl, (d.avail[k] || []).includes(p), 'ep-avail', `data-d="${k}" data-v="${p}"`)).join('')}</div>`).join('')}</div></div>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="ep-save" ${d.name.trim().length < 2 ? 'disabled' : ''}>${t('save')}</button>`,
  };
}
const GOAL_DEF = { matches: { target: 5, step: 1 }, wins: { target: 3, step: 1 }, sets: { target: 6, step: 1 }, rating: { target: 0.05, step: 0.01 } };
function battleSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft || (sh.draft = { opp: sh.id || null, goal: 'wins', target: 3, days: 14, sport: null });
  if (d.done) {
    return {
      title: '', size: 'sm', cls: 'done-sheet',
      body: `<div class="done-view"><span class="done-mark">${icon('versus', 30)}</span><h3 class="display">${L('Challenge sent', 'Вызов отправлен')}</h3><p class="muted">${L(`${player(d.opp).name} gets a notification. Progress counts from today.`, `${player(d.opp).name} получит уведомление. Прогресс считается с сегодняшнего дня.`)}</p></div>`,
      foot: `<button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  const active = s.battles.filter((b) => b.status === 'active' || b.status === 'pending').length;
  if (!s.me.premium && active >= 2) {
    return {
      title: L('New battle', 'Новый батл'), size: 'sm',
      body: `<div class="done-view"><span class="done-mark gold">${icon('lock', 28)}</span><h3 class="display">${L('Two battles at a time', 'Два батла одновременно')}</h3><p class="muted">${L('The free plan allows two active battles. Finish one, or become a member for unlimited battles.', 'В бесплатном плане два активных батла. Завершите один или станьте участником Премиум.')}</p></div>`,
      foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('close')}</button><a class="btn btn-primary grow" href="#/premium">${L('See membership', 'О членстве')}</a>`,
    };
  }
  const friends = cityPlayers(s.city).filter((p) => p.ratings[s.sport] != null).slice(0, 10).map((p) => player(p.id));
  const g = GOAL_DEF[d.goal];
  return {
    title: L('New battle', 'Новый батл'), size: 'md',
    body: `<div class="field"><span class="label">${L('Who do you challenge?', 'Кого вызываете?')}</span><div class="people" data-sk="bt-opp">${friends.map((p) => `<button type="button" class="person-b${d.opp === p.id ? ' on' : ''}" data-a="bt-set" data-k="opp" data-v="${p.id}" aria-pressed="${d.opp === p.id}">${avatar(p, 52)}<span>${esc(shortName(p))}</span></button>`).join('')}</div></div>
      <div class="field"><span class="label">${L('Goal', 'Цель')}</span>${seg([{ v: 'matches', label: L('Matches', 'Матчи') }, { v: 'wins', label: L('Wins', 'Победы') }, { v: 'sets', label: L('Sets', 'Сеты') }, { v: 'rating', label: L('Rating', 'Рейтинг') }], d.goal, 'bt-set', 'data-k="goal"', 'full')}</div>
      <div class="card list"><div class="row"><span class="row-main"><b>${L('Target', 'Цель')}</b><small>${goalText(d)}</small></span>${stepper('bt-target', d.target, '', { min: g.step, max: d.goal === 'rating' ? 0.5 : 50, label: L('Target', 'Цель'), display: d.goal === 'rating' ? `+${d.target.toFixed(2)}` : d.target })}</div></div>
      <div class="field"><span class="label">${L('Time limit', 'Срок')}</span>${seg([7, 14, 30].map((v) => ({ v, label: L(`${v} days`, `${v} дн.`) })), d.days, 'bt-set', 'data-k="days"', 'full')}</div>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="bt-create" ${d.opp ? '' : 'disabled'}>${L('Send challenge', 'Бросить вызов')}</button>`,
  };
}
function achSheet(ctx, sh) {
  const a = achievementState().find((x) => x.id === sh.id);
  if (!a) return { title: '', body: '' };
  return {
    title: '', size: 'sm', cls: 'done-sheet',
    body: `<div class="done-view"><span class="done-mark ${a.unlocked ? 'gold' : 'muted'}">${icon(a.icon, 30)}</span><h3 class="display">${pick(a.name)}</h3><p class="muted">${pick(a.desc)}</p>
      <span class="prog wide" aria-hidden="true"><i style="width:${Math.round(a.progress * 100)}%"></i></span><p class="num muted">${Math.min(a.value, a.goal)} / ${a.goal} · ${a.unlocked ? t('unlocked') : t('locked')}</p></div>`,
    foot: `${a.unlocked ? '' : `<button type="button" class="btn btn-secondary grow" data-a="sheet" data-v="battle">${L('Race a friend', 'Гонка с другом')}</button>`}<button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
  };
}
function buySheet(ctx, sh) {
  const { s } = ctx;
  const cur = curOf(s.city);
  const coffee = sh.type === 'coffee';
  const price = coffee ? COFFEE[sh.k][cur] : PLANS[sh.k].price[cur];
  const name = coffee ? COFFEE_NAMES()[sh.k] : sh.k === 'year' ? L('Premium, 1 year', 'Премиум, 1 год') : L('Premium, 1 month', 'Премиум, 1 месяц');
  if (sh.done) {
    return {
      title: '', size: 'sm', cls: 'done-sheet',
      body: `<div class="done-view"><span class="done-mark gold">${icon(coffee ? 'cup' : 'crown', 30)}</span><h3 class="display">${coffee ? L('Thank you for the coffee', 'Спасибо за кофе') : L('Welcome to Premium', 'Добро пожаловать в Премиум')}</h3>
        <p class="muted">${coffee ? L('It means a lot to a small team.', 'Для маленькой команды это очень важно.') : L('Your member badge is now on your profile.', 'Знак участника появился в вашем профиле.')}</p>
        ${coffee ? '' : `<span class="prem-badge">${icon('crown', 16)}${L('Premium member', 'Премиум')}</span>`}
        <p class="hint">${L('Demo: no payment was taken.', 'Демо: оплата не списана.')}</p></div>`,
      foot: `${coffee ? '' : '<a class="btn btn-secondary grow" href="#/profile">' + t('profile') + '</a>'}<button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
    };
  }
  return {
    title: L('Confirm', 'Подтверждение'), size: 'sm',
    body: `<div class="card list"><div class="row"><span class="round-ic gold">${icon(coffee ? 'cup' : 'crown', 22)}</span><span class="row-main"><b>${name}</b><small>${coffee ? L('One-off support', 'Разовая поддержка') : sh.k === 'year' ? L('Renews yearly, cancel any time', 'Продление раз в год, отмена в любой момент') : L('Renews monthly, cancel any time', 'Продление раз в месяц, отмена в любой момент')}</small></span><b class="num">${money(price, cur)}</b></div></div>
      <p class="note">${icon('shield', 18)}${L('This is a concept app. No card details are collected and nothing is charged. Confirming only unlocks the feature on this device.', 'Это концепт. Данные карты не запрашиваются, деньги не списываются. Подтверждение только включает функцию на этом устройстве.')}</p>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="buy-confirm">${L('Confirm (demo, no payment)', 'Подтвердить (демо, без оплаты)')}</button>`,
  };
}
export const sheets = { 'edit-profile': editProfileSheet, battle: battleSheet, ach: achSheet, buy: buySheet, coffee: buySheet };

export const handlers = (app) => {
  const { ui } = app;
  const D = () => ui.sheet && ui.sheet.draft;
  const r = () => app.render();
  return {
    'edit-profile'() { const me = store.s.me; app.openSheet('edit-profile', { draft: { name: me.name, hue: me.hue, hand: me.hand, backhand: me.backhand, side: me.side, avail: JSON.parse(JSON.stringify(me.avail)), sports: me.sports.slice() } }); },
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
    'ach-tab'(el) { ui.achTab = el.dataset.v; r(); },
    'battle-yes'(el) { act.answerBattle(el.dataset.id, true); app.toast(L('Battle accepted', 'Батл принят')); },
    'battle-no'(el) { act.answerBattle(el.dataset.id, false); app.toast(L('Challenge declined', 'Вызов отклонён')); },
    'bt-set'(el) {
      const d = D(); const k = el.dataset.k; let v = el.dataset.v;
      if (k === 'days') v = Number(v);
      d[k] = v;
      if (k === 'goal') d.target = GOAL_DEF[v].target;
      r();
    },
    'bt-target'(el) { const d = D(); const g = GOAL_DEF[d.goal]; d.target = Math.round(Math.max(g.step, d.target + Number(el.dataset.d) * g.step) * 100) / 100; r(); },
    'bt-create'() { const d = D(); if (!d.opp) return; act.createBattle(d); d.done = true; ui.achTab = 'battles'; r(); },
    'arc-sport'(el) { ui.arcSport = el.dataset.v; r(); },
    'arc-more'() { ui.arcMore = true; r(); },
    'pv-vis'(el) { act.setPrivacy('visibility', el.dataset.v); },
    'pv-toggle'(el) { act.setPrivacy(el.dataset.k, !store.s.me.privacy[el.dataset.k]); },
    'link-toggle'(el) { act.toggleLink(el.dataset.k); },
    plan(el) { ui.plan = el.dataset.v; r(); },
    buy(el) { app.openSheet('buy', { k: el.dataset.k, done: false }); },
    coffee(el) { app.openSheet('coffee', { k: el.dataset.k, done: false }); },
    'buy-confirm'() { const sh = ui.sheet; if (sh.type === 'coffee') act.coffee(sh.k); else act.buyPremium(sh.k); sh.done = true; r(); },
    'nt-toggle'(el) { act.toggleSetting(el.dataset.k); },
  };
};
export { sportIc };
