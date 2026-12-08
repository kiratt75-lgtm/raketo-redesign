// Home: the next match as the hero, two actions, the rating in one row, then quiet grouped lists.
import { store, act, player, club, myUpcoming, myCalls, myRank, monthDelta, ratingOf, myTeamIdx } from '../../core/store.js';
import { t, L, dayLabel, locale } from '../../core/i18n.js';
import { icon, avatar, esc, secHead, fmtR, fmtR3, fmtD, sportName, fmtName, cityName, empty, shortName, sparkline, dayShort } from './ui.js';
import { openCalls, callCard, freeClubRows, freeClubRow, matchChatId, clubShort } from './common.js';

// label, big number, a sparkline, then one meta line: delta this month and rank in the city
export function ratingCard(s) {
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  const hist = (s.history[sp] || []).slice(-8).map((h) => h.r);
  return `<a class="rating-row" href="#/rating" aria-label="${L('Rating', 'Рейтинг')} ${fmtR3(r)}">
    <span class="rr-main"><span class="label-s">${L(`${sportName(sp)} rating`, `Рейтинг · ${sportName(sp).toLowerCase()}`)}</span><b class="rr-num num">${fmtR3(r)}</b></span>
    ${sparkline(hist)}
    <span class="rr-meta"><span class="delta ${d >= 0 ? 'up' : 'down'} num">${fmtD(d)}</span> ${t('this_month')}${rank ? ` · <span class="num">${L(`No. ${rank} in ${cityName(s.city)}`, `${rank}-е место, ${cityName(s.city)}`)}</span>` : ''}</span>
  </a>`;
}

function nextMatchCard(s, m) {
  const label = L('Next match', 'Следующий матч');
  if (!m) {
    return `<section class="hero next empty-next"><p class="label-s">${label}</p><p class="lead">${t('no_upcoming')}</p><p class="muted">${t('no_upcoming_sub')}</p></section>`;
  }
  const c = club(m.club);
  const opp = m.teams[1 - myTeamIdx(m)];
  const there = opp.filter(Boolean);
  const oppName = there.length ? opp.map((id) => shortName(player(id))).join(', ') : L('Waiting for a player', 'Ждём игрока');
  const oppMeta = there.length ? there.map((id) => fmtR(ratingOf(player(id), m.sport))).join(' · ') : L('The spot is open', 'Место свободно');
  return `<section class="hero next" aria-label="${label}">
    <a class="next-main" href="#/match/${m.id}">
      <span class="next-label"><span>${label}</span><span>${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}</span></span>
      <span class="hero-num">${m.time}</span>
      <span class="next-where">${esc(dayLabel(m.day))} · ${esc(c.name)}</span>
    </a>
    <div class="next-foot">
      <a class="next-opp" href="#/match/${m.id}"><span class="av-stack">${opp.map((id) => avatar(player(id), 40)).join('')}</span><span class="row-main"><b>${esc(oppName)}</b><small class="num">${oppMeta}</small></span></a>
      <span class="next-actions">
        <button type="button" class="icon-btn round" data-a="match-chat" data-id="${m.id}" aria-label="${L('Match chat', 'Чат матча')}">${icon('chat', 20)}</button>
        <button type="button" class="icon-btn round" data-a="directions" data-v="${esc(c.name)}" aria-label="${L('Directions', 'Маршрут')}">${icon('nav', 20)}</button>
        <a class="icon-btn round" href="#/live/${m.id}" aria-label="${L('Live score', 'Живой счёт')}">${icon('bolt', 20)}</a>
      </span>
    </div>
  </section>`;
}

// requests to my games: who, one meta line, inline Accept and a quiet decline
export function requestRows(s, limit = 5) {
  const reqs = myCalls().flatMap((c) => c.applicants.map((a) => ({ c, p: player(a.id) }))).filter((x) => x.p).slice(0, limit);
  if (!reqs.length) return '';
  return `<section class="sec">${secHead(L('Requests', 'Заявки'))}
    <div class="group">${reqs.map(({ c, p }) => `<div class="row req">
      <a class="req-who" href="#/player/${p.id}">${avatar(p, 40)}<span class="row-main"><b>${esc(p.name)}</b><small><span class="num">${fmtR(ratingOf(p, c.sport))}</span> · ${esc(dayShort(c.day))}, ${c.time}<span class="meta-extra"> · ${esc(clubShort(club(c.club)))}</span></small></span></a>
      <button type="button" class="icon-btn quiet" data-a="decline" data-id="${c.id}" data-p="${p.id}" aria-label="${L('Decline', 'Отклонить')} ${esc(p.name)}">${icon('x', 20)}</button>
      <button type="button" class="btn btn-primary btn-sm" data-a="accept" data-id="${c.id}" data-p="${p.id}">${L('Accept', 'Принять')}</button>
    </div>`).join('')}</div></section>`;
}

export function homeScreen(ctx) {
  const { s, desk, mode } = ctx;
  const first = s.me.name.split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? t('good_evening') : h < 12 ? t('good_morning') : h < 18 ? t('good_afternoon') : t('good_evening');
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const next = myUpcoming()[0];
  const calls = openCalls(s, { sport: s.sport }).slice(0, desk ? 5 : 3);
  const free = freeClubRows(s, 3);

  const greeting = `<header class="greet"><div class="greet-row"><p class="greet-date">${esc(today)}</p><div class="greet-tools">${mode === 'mobile' ? ctx.topIcons() : `${ctx.searchIcon()}${ctx.topIcons()}`}</div></div><h1 class="greet-title">${greet}, ${esc(first)}</h1></header>`;
  const actions = `<div class="actions">
    <a class="btn btn-primary" href="#/play">${L('Find a game', 'Найти игру')}</a>
    <button type="button" class="btn btn-secondary" data-a="create">${L('Create', 'Создать')}</button>
  </div>`;
  const games = `<section class="sec">${secHead(L('Open games', 'Открытые игры'), '#/play')}
    <div class="group">${calls.length ? calls.map((c) => callCard(s, c)).join('') : empty('play', t('no_calls'), t('no_calls_sub'))}</div></section>`;
  const courts = `<section class="sec">${secHead(L('Free courts now', 'Свободные корты сейчас'), '#/courts')}
    <div class="group">${free.length ? free.map((x) => freeClubRow(s, x)).join('') : `<p class="pad muted small">${t('no_free')}</p>`}</div></section>`;

  if (desk) {
    return {
      tab: 'home', noHead: true, wide: true,
      body: `${greeting}<div class="cols"><div class="col-main">${nextMatchCard(s, next)}${actions}${requestRows(s)}${games}</div><aside class="col-right">${ratingCard(s)}${courts}</aside></div>`,
    };
  }
  return { tab: 'home', noHead: true, body: `${greeting}${nextMatchCard(s, next)}${actions}${ratingCard(s)}${requestRows(s)}${games}${courts}` };
}

export const handlers = (app) => ({
  accept(el) {
    const p = player(el.dataset.p);
    act.acceptApplicant(el.dataset.id, el.dataset.p);
    app.toast(L(`${p.name} is in. They will see it in the match chat.`, `${p.name} в игре. Сообщение появится в чате матча.`));
  },
  decline(el) {
    act.declineApplicant(el.dataset.id, el.dataset.p);
    app.toast(L('Request declined', 'Заявка отклонена'));
  },
  'match-chat'(el) {
    const id = el.dataset.id;
    const mm = store.s.matches.find((x) => x.id === id);
    const cid = (mm && matchChatId(mm)) || act.matchChat(id);
    app.go(`#/chat/${cid}`);
  },
});
