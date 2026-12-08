// Home: one calm overview. Greeting, next match, Find a game, rating, requests, open games, free courts.
import { ME_ID } from '../../core/data.js';
import { store, act, player, club, myUpcoming, myCalls, myRank, monthDelta, ratingOf } from '../../core/store.js';
import { t, L, dayLabel, locale } from '../../core/i18n.js';
import { icon, avatar, esc, secHead, fmtR3, fmtD, tierName, sportName, fmtName, cityName, clubArt, empty } from './ui.js';
import { openCalls, callCard, freeClubRows, freeClubRow, playersLine, matchChatId, LV } from './common.js';

export function ratingCard(s) {
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  return `<a class="card rating-card" href="#/rating">
    <span class="rc-top"><span class="eyebrow">${L(`${sportName(sp)} rating`, `Рейтинг: ${sportName(sp).toLowerCase()}`)}</span><span class="tier">${tierName(r)}</span></span>
    <span class="rc-num display num">${fmtR3(r)}</span>
    <span class="rc-meta"><span class="delta ${d >= 0 ? 'up' : 'down'} num">${fmtD(d)}</span><span>${t('this_month')}</span><span class="sep" aria-hidden="true"></span><span class="num">${rank ? L(`No. ${rank} in ${cityName(s.city)}`, `${rank}-е место, ${cityName(s.city)}`) : ''}</span></span>
  </a>`;
}

function nextMatchCard(s, m) {
  if (!m) {
    return `<section class="card next empty-next"><p class="eyebrow">${L('Next match', 'Следующий матч')}</p><p class="lead">${t('no_upcoming')}</p><p class="muted">${t('no_upcoming_sub')}</p></section>`;
  }
  const c = club(m.club);
  return `<section class="card next" aria-label="${L('Next match', 'Следующий матч')}">
    <a class="next-head" href="#/match/${m.id}">
      <span class="next-text"><span class="eyebrow">${L('Next match', 'Следующий матч')}</span>
        <span class="next-when display">${esc(dayLabel(m.day))}, <span class="num">${m.time}</span></span>
        <span class="muted">${esc(c.name)} · ${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}</span></span>
      <span class="next-art" aria-hidden="true">${clubArt(c, m.id)}</span>
    </a>
    ${playersLine(m)}
    <div class="quick">
      <button type="button" class="quick-b" data-a="match-chat" data-id="${m.id}">${icon('chat', 22)}<span>${L('Chat', 'Чат')}</span></button>
      <button type="button" class="quick-b" data-a="directions" data-v="${esc(c.name)}">${icon('nav', 22)}<span>${L('Directions', 'Маршрут')}</span></button>
      <a class="quick-b" href="#/live/${m.id}">${icon('bolt', 22)}<span>${L('Live score', 'Живой счёт')}</span></a>
    </div>
  </section>`;
}

export function requestRows(s, limit = 5) {
  const reqs = myCalls().flatMap((c) => c.applicants.map((a) => ({ c, p: player(a.id) }))).filter((x) => x.p).slice(0, limit);
  if (!reqs.length) return '';
  return `<section class="sec">${secHead(L('Requests to your games', 'Заявки в ваши игры'))}
    <div class="card list">${reqs.map(({ c, p }) => `<div class="req">
      <a class="req-who" href="#/player/${p.id}">${avatar(p, 44)}<span class="row-main"><b>${esc(p.name)}</b><small><span class="num">${fmtR3(ratingOf(p, c.sport))}</span> · ${tierName(ratingOf(p, c.sport))}</small><small>${sportName(c.sport)} · ${esc(dayLabel(c.day))}, ${c.time} · ${esc(club(c.club).name)}</small></span></a>
      <div class="req-actions"><button type="button" class="btn btn-text" data-a="decline" data-id="${c.id}" data-p="${p.id}">${L('Decline', 'Отклонить')}</button><button type="button" class="btn btn-secondary btn-sm" data-a="accept" data-id="${c.id}" data-p="${p.id}">${icon('check', 18)}${L('Accept', 'Принять')}</button></div>
    </div>`).join('')}</div></section>`;
}

export function homeScreen(ctx) {
  const { s, desk } = ctx;
  const first = s.me.name.split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? t('good_evening') : h < 12 ? t('good_morning') : h < 18 ? t('good_afternoon') : t('good_evening');
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const next = myUpcoming()[0];
  const calls = openCalls(s, { sport: s.sport }).slice(0, 3);
  const free = freeClubRows(s, 3);

  const greeting = `<section class="greet"><p class="eyebrow">${esc(today)}</p><h1 class="display greet-title">${greet},<br>${esc(first)}</h1></section>`;
  const find = `<section class="find">
    <a class="btn btn-primary btn-xl block" href="#/play">${icon('search', 22)}<span>${L('Find a game', 'Найти игру')}</span></a>
    <button type="button" class="btn btn-text block" data-a="create">${L('or create your own', 'или создайте свою')}</button>
  </section>`;
  const games = `<section class="sec">${secHead(L('Open games near you', 'Открытые игры рядом'), '#/play')}
    ${calls.length ? `<div class="stack">${calls.map((c) => callCard(s, c)).join('')}</div>` : `<div class="card">${empty('play', t('no_calls'), t('no_calls_sub'))}</div>`}</section>`;
  const courts = `<section class="sec">${secHead(L('Free courts now', 'Свободные корты сейчас'), '#/courts')}
    <div class="card list">${free.length ? free.map((x) => freeClubRow(s, x)).join('') : `<p class="pad muted">${t('no_free')}</p>`}</div></section>`;
  const rating = `<section class="sec">${ratingCard(s)}</section>`;

  if (desk) {
    return {
      tab: 'home', noHead: true,
      body: `${greeting}${nextMatchCard(s, next)}${find}${requestRows(s)}${games}`,
      right: `${rating}${courts}`,
    };
  }
  return { tab: 'home', noHead: true, body: `${greeting}${nextMatchCard(s, next)}${find}${rating}${requestRows(s)}${games}${courts}` };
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
});export { LV, ME_ID };
