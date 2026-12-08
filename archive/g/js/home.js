// Home: the next match as the one hero block, the rating in one row, open games to swipe, requests, free courts.
import { ME_ID } from '../../core/data.js';
import { store, act, player, club, myUpcoming, myCalls, myRank, monthDelta, ratingOf } from '../../core/store.js';
import { t, L, dayLabel, locale } from '../../core/i18n.js';
import { icon, avatar, esc, secHead, fmtR3, fmtD, sportName, fmtName, cityName, courtArt, empty, spark } from './ui.js';
import { openCalls, callTile, freeClubRows, freeClubRow, opponentLine, matchChatId, topIcons, LV } from './common.js';

// rating in one compact row: number, delta this month, the line, the rank
export function ratingCard(s) {
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  const hist = (s.history[sp] || []).slice(-8).map((h) => h.r);
  return `<a class="rate" href="#/rating" aria-label="${L('Rating', 'Рейтинг')} ${fmtR3(r)}">
    <span class="rate-top"><span class="label">${L(`${sportName(sp)} rating`, `Рейтинг: ${sportName(sp).toLowerCase()}`)}</span><span class="rate-rank num">${rank ? L(`No. ${rank} in ${cityName(s.city)}`, `${rank}-е место, ${cityName(s.city)}`) : ''}</span></span>
    <span class="rate-row"><b class="rate-num num">${fmtR3(r)}</b>
      <span class="rate-delta"><span class="delta ${d >= 0 ? 'up' : 'down'} num">${fmtD(d)}</span><small>${t('this_month')}</small></span>
      ${spark(hist)}</span>
  </a>`;
}

function nextMatchCard(s, m) {
  if (!m) {
    return `<section class="hero hero-empty" aria-label="${L('Next match', 'Следующий матч')}">
      <div class="hero-art">${courtArt(s.sport)}</div>
      <div class="hero-body">
        <span class="hero-main"><span class="label">${L('Next match', 'Следующий матч')}</span><span class="hero-when">${t('no_upcoming')}</span><span class="hero-club">${L('Join an open game or start your own.', 'Откликнитесь на открытую игру или создайте свою.')}</span></span>
        <div class="hero-cta"><a class="btn btn-primary" href="#/play">${L('Find a game', 'Найти игру')}</a><button type="button" class="btn btn-text" data-a="create">${L('Create a game', 'Создать игру')}</button></div>
      </div>
    </section>`;
  }
  const c = club(m.club);
  return `<section class="hero" aria-label="${L('Next match', 'Следующий матч')}">
    <a class="hero-art" href="#/match/${m.id}" tabindex="-1" aria-hidden="true">${courtArt(m.sport)}</a>
    <div class="hero-body">
      <a class="hero-main" href="#/match/${m.id}">
        <span class="label">${L('Next match', 'Следующий матч')}</span>
        <span class="hero-when">${esc(dayLabel(m.day))}, <span class="num">${m.time}</span></span>
        <span class="hero-club">${esc(c.name)} · ${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}</span>
      </a>
      <div class="hero-foot">
        <a class="hero-opp" href="#/match/${m.id}">${opponentLine(m)}</a>
        <span class="hero-acts">
          <button type="button" class="icon-btn soft" data-a="match-chat" data-id="${m.id}" aria-label="${L('Match chat', 'Чат матча')}">${icon('chat', 20)}</button>
          <button type="button" class="icon-btn soft" data-a="directions" data-v="${esc(c.name)}" aria-label="${L('Directions', 'Маршрут')}">${icon('nav', 20)}</button>
          <a class="icon-btn soft" href="#/live/${m.id}" aria-label="${L('Live score', 'Живой счёт')}">${icon('bolt', 20)}</a>
        </span>
      </div>
    </div>
  </section>`;
}

// requests to my games: one line each, Accept inline
export function requestRows(s, limit = 5) {
  const reqs = myCalls().flatMap((c) => c.applicants.map((a) => ({ c, p: player(a.id) }))).filter((x) => x.p).slice(0, limit);
  if (!reqs.length) return '';
  return `<section class="sec">${secHead(L('Requests', 'Заявки'))}
    <div class="card list">${reqs.map(({ c, p }) => `<div class="row req">
      <a class="req-who" href="#/player/${p.id}">${avatar(p, 44)}<span class="row-main"><b>${esc(p.name)}</b><small><span class="num">${fmtR3(ratingOf(p, c.sport))}</span> · ${esc(dayLabel(c.day))}, <span class="num">${c.time}</span></small></span></a>
      <span class="req-actions"><button type="button" class="icon-btn" data-a="decline" data-id="${c.id}" data-p="${p.id}" aria-label="${L('Decline', 'Отклонить')} ${esc(p.name)}">${icon('x', 20)}</button><button type="button" class="btn btn-quiet btn-sm" data-a="accept" data-id="${c.id}" data-p="${p.id}">${L('Accept', 'Принять')}</button></span>
    </div>`).join('')}</div></section>`;
}

export function homeScreen(ctx) {
  const { s, desk, mode } = ctx;
  const first = s.me.name.split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? t('good_evening') : h < 12 ? t('good_morning') : h < 18 ? t('good_afternoon') : t('good_evening');
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const next = myUpcoming()[0];
  const calls = openCalls(s, { sport: s.sport }).slice(0, 6);
  const free = freeClubRows(s, 3);

  const greeting = `<header class="greet"><p class="greet-date">${esc(today)}</p>${mode === 'mobile' ? `<span class="greet-icons">${topIcons()}</span>` : ''}<h1 class="greet-title">${greet}, ${esc(first)}</h1></header>`;
  const games = `<section class="sec">${secHead(L('Open games', 'Открытые игры'), '#/play')}
    ${calls.length ? `<div class="og-scroll" data-sk="og">${calls.map((c) => callTile(s, c)).join('')}</div>` : empty('play', t('no_calls'), t('no_calls_sub'), `<button type="button" class="btn btn-quiet" data-a="create">${L('Create a game', 'Создать игру')}</button>`)}</section>`;
  const courts = `<section class="sec">${secHead(L('Free courts now', 'Свободные корты сейчас'), '#/courts')}
    ${free.length ? `<div class="card list">${free.map((x) => freeClubRow(s, x)).join('')}</div>` : `<p class="muted">${t('no_free')}</p>`}</section>`;
  const rating = ratingCard(s);

  if (desk) {
    return {
      tab: 'home', noHead: true, cls: 'home',
      body: `${greeting}${nextMatchCard(s, next)}${games}${requestRows(s)}`,
      right: `${rating}${courts}`,
    };
  }
  return { tab: 'home', noHead: true, cls: 'home', body: `${greeting}${nextMatchCard(s, next)}${rating}${games}${requestRows(s)}${courts}` };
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
export { LV, ME_ID };
