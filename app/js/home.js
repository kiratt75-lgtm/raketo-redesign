// Home: a court hero with the next match on glass, three quick actions, the green rating card, requests, open games, free courts.
import { store, act, player, club, myUpcoming, myCalls, myRank, monthDelta, ratingOf, myTeamIdx } from '../core/store.js';
import { t, L, dayLabel, locale } from '../core/i18n.js';
import { icon, avatar, avatarStack, esc, secHead, fmtR, fmtR3, fmtD, sportName, fmtName, cityName, tierName, empty, areaChart, art, artKind, artPos } from './ui.js';
import { openCalls, callCard, freeClubRows, freeClubCard, teamNames, ratingsLine, matchChatId, topIcons, shortDay } from './common.js';

// the club card: deep green, the rating in big lime numerals over a lime area chart
export function ratingCard(s) {
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  const hist = (s.history[sp] || []).slice(-10).map((h) => h.r);
  return `<a class="gcard rate" href="#/rating" aria-label="${L('Rating', 'Рейтинг')} ${fmtR3(r)}">
    <span class="rate-top"><span class="label">${L(`${sportName(sp)} rating`, `Рейтинг · ${sportName(sp)}`)}</span><span class="stat-chip ${d >= 0 ? 'up' : 'down'}"><span class="num">${fmtD(d)}</span> ${t('this_month')}</span></span>
    <b class="rate-num num">${fmtR3(r)}</b>
    ${areaChart(hist)}
    <span class="rate-foot"><span>${rank ? L(`No. ${rank} in ${cityName(s.city)}`, `${rank}-е место, ${cityName(s.city)}`) : cityName(s.city)} · ${tierName(r)}</span>${icon('right', 18)}</span>
  </a>`;
}

function hero(s, m, mode) {
  const first = s.me.name.split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? t('good_evening') : h < 12 ? t('good_morning') : h < 18 ? t('good_afternoon') : t('good_evening');
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const kind = artKind(m ? m.sport : s.sport, m ? club(m.club).surface : null);
  const top = `<div class="hero-top"><div class="hero-hello"><p class="label">${esc(today)}</p><h1 class="hero-greet">${greet}, ${esc(first)}</h1></div><div class="hero-icons">${topIcons(mode === 'mobile' ? 'glass' : 'glass-wide')}</div></div>`;
  let panel;
  if (m) {
    const c = club(m.club);
    const oi = 1 - myTeamIdx(m);
    const opp = m.teams[oi].filter(Boolean);
    panel = `<section class="glass next" aria-label="${L('Next match', 'Следующий матч')}">
      <a class="next-main" href="#/match/${m.id}">
        <span class="label">${L('Next match', 'Следующий матч')} · ${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}</span>
        <span class="next-row"><b class="next-time num">${m.time}</b>
          <span class="next-opp">${avatarStack(m.teams[oi].map(player), 36)}<small>${opp.length ? `${esc(teamNames(m, oi))} · <span class="num">${ratingsLine(m, oi)}</span>` : L('Waiting for a player', 'Ждём игрока')}</small></span></span>
        <span class="next-where">${icon('pin', 16)}<span>${esc(dayLabel(m.day))} · ${esc(c.name)}</span></span>
      </a>
      <div class="next-acts"><a class="btn btn-primary grow" href="#/match/${m.id}">${L('Open match', 'К матчу')}</a>
        <button type="button" class="icon-btn glass lg" data-a="match-chat" data-id="${m.id}" aria-label="${L('Match chat', 'Чат матча')}">${icon('chat', 22)}</button>
        <button type="button" class="icon-btn glass lg" data-a="directions" data-v="${esc(c.name)}" aria-label="${L('Directions', 'Маршрут')}">${icon('nav', 22)}</button></div>
    </section>`;
  } else {
    panel = `<section class="glass next next-empty" aria-label="${L('Next match', 'Следующий матч')}">
      <div class="next-main"><span class="label">${L('Next match', 'Следующий матч')}</span>
        <b class="next-none">${L('No match planned', 'Матчей пока нет')}</b>
        <span class="next-where"><span>${L('Join an open game or start your own.', 'Откликнитесь на игру или создайте свою.')}</span></span></div>
      <div class="next-acts"><a class="btn btn-primary grow" href="#/play">${L('Find a game', 'Найти игру')}</a>
        <button type="button" class="icon-btn glass lg" data-a="create" aria-label="${L('Create a game', 'Создать игру')}">${icon('plus', 22)}</button></div>
    </section>`;
  }
  return `<div class="art art-${kind} hero">${art(kind, artPos(m ? m.id : s.sport))}<span class="art-scrim" aria-hidden="true"></span>${top}${panel}</div>`;
}

function quickActions(hasNext) {
  const qa = (attrs, ic, label, tag = 'button') => `<${tag} class="qa" ${attrs}><span class="qa-ic">${icon(ic, 22)}</span><span class="qa-label">${label}</span></${tag}>`;
  return `<nav class="qas" aria-label="${L('Quick actions', 'Быстрые действия')}">
    ${hasNext ? qa('href="#/play"', 'search', L('Find a game', 'Найти игру'), 'a') : qa('type="button" data-a="go-mine"', 'calendar', L('My games', 'Мои игры'))}
    ${qa('type="button" data-a="create"', 'plus', L('Create a game', 'Создать игру'))}
    ${qa('href="#/courts"', 'court', L('Book a court', 'Бронь корта'), 'a')}
  </nav>`;
}

// requests to my games: one line each, Accept as a dark pill, decline as an icon
export function requestRows(s, limit = 5) {
  const reqs = myCalls().flatMap((c) => c.applicants.map((a) => ({ c, p: player(a.id) }))).filter((x) => x.p).slice(0, limit);
  if (!reqs.length) return '';
  return `<section class="sec">${secHead(`${L('Requests', 'Заявки')} <span class="count num">${reqs.length}</span>`)}
    <div class="card list">${reqs.map(({ c, p }) => `<div class="row req">
      <a class="req-who" href="#/player/${p.id}">${avatar(p, 44)}<span class="row-main"><b>${esc(p.name)}</b><small><span class="num">${fmtR(ratingOf(p, c.sport))}</span> · ${esc(shortDay(c.day))}, <span class="num">${c.time}</span></small></span></a>
      <span class="req-actions"><button type="button" class="icon-btn soft" data-a="decline" data-id="${c.id}" data-p="${p.id}" aria-label="${L('Decline', 'Отклонить')} ${esc(p.name)}">${icon('x', 20)}</button><button type="button" class="btn btn-dark btn-sm" data-a="accept" data-id="${c.id}" data-p="${p.id}">${L('Accept', 'Принять')}</button></span>
    </div>`).join('')}</div></section>`;
}

export function homeScreen(ctx) {
  const { s, desk, tablet, mode } = ctx;
  const next = myUpcoming()[0];
  const calls = openCalls(s, { sport: s.sport }).slice(0, 3);
  const free = freeClubRows(s, 4);

  const games = `<section class="sec">${secHead(L('Open games', 'Открытые игры'), '#/play')}
    ${calls.length ? `<div class="card list games">${calls.map((c) => callCard(s, c)).join('')}</div>` : empty('play', t('no_calls'), t('no_calls_sub'), `<button type="button" class="btn btn-quiet" data-a="create">${L('Create a game', 'Создать игру')}</button>`)}</section>`;
  const courts = (stack) => `<section class="sec">${secHead(L('Free courts now', 'Свободные корты'), '#/courts')}
    ${free.length ? `<div class="${stack ? 'fc-stack' : 'fc-scroll'}" data-sk="fc">${free.slice(0, stack ? 3 : 4).map((x) => freeClubCard(s, x)).join('')}</div>` : `<div class="card pad"><p class="muted">${t('no_free')}</p></div>`}</section>`;
  const rating = `<section class="sec sec-rate">${ratingCard(s)}</section>`;
  const top = `${hero(s, next, mode)}${quickActions(!!next)}`;
  const base = { tab: 'home', noHead: true, cls: 'home' };

  if (desk) return { ...base, body: `${top}${games}${requestRows(s)}`, right: `${rating}${courts(true)}` };
  if (tablet) return { ...base, top, even: true, body: `${rating}${courts(true)}`, right: `${requestRows(s)}${games}` };
  return { ...base, body: `${top}${rating}${requestRows(s)}${games}${courts(false)}` };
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
  'go-mine'() { app.ui.playTab = 'mine'; app.go('#/play'); },
});
