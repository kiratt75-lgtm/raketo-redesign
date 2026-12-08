// Home: a compact header, the match pass, two tiles (rating, find a game), then requests, open games, free courts.
import { ME_ID } from '../../core/data.js';
import { store, act, player, club, myUpcoming, myCalls, myRank, monthDelta, ratingOf, myTeamIdx, leaderboard } from '../../core/store.js';
import { t, L, dayLabel } from '../../core/i18n.js';
import { icon, avatar, esc, secHead, fmtR, fmtR3, fmtD, sportName, fmtName, cityName, empty, spark, nameOf, row } from './ui.js';
import { openCalls, callCard, freeClubRows, freeClubRow, teamNames, pairAv, countdown, matchChatId, whenBlock, dayTiny, LV } from './common.js';

function ratingTile(s) {
  const sp = s.sport;
  const r = s.me.ratings[sp];
  const d = monthDelta(sp);
  const rank = myRank(sp);
  const hist = (s.history[sp] || []).slice(-8).map((h) => h.r);
  return `<a class="tile tile-rating" href="#/rating" aria-label="${L('Rating', 'Рейтинг')} ${fmtR3(r)}">
    <span class="tile-label">${L(`${sportName(sp)} rating`, `Рейтинг · ${sportName(sp).toLowerCase()}`)}</span>
    <b class="tile-num num">${fmtR3(r)}</b>
    <span class="tile-meta"><span class="delta ${d >= 0 ? 'up' : 'down'} num">${fmtD(d)}</span>${rank ? ` · ${L(`No. ${rank}`, `№ ${rank}`)}` : ` ${t('this_month')}`}</span>
    ${spark(hist)}
  </a>`;
}

// the hero: one raised "match pass"
function passCard(s, m) {
  if (!m) {
    return `<section class="hero pass empty-pass" aria-label="${L('Next match', 'Следующий матч')}"><span class="eyebrow">${L('Next match', 'Следующий матч')}</span><b>${t('no_upcoming')}</b><p>${L('Find a game below or create your own.', 'Найдите игру ниже или создайте свою.')}</p></section>`;
  }
  const c = club(m.club);
  const mi = myTeamIdx(m);
  const cd = countdown(m.day, m.time);
  const ratings = [mi, 1 - mi].map((ti) => m.teams[ti].filter(Boolean).map((id) => fmtR(ratingOf(player(id), m.sport))).join(' + ')).filter(Boolean).join(' · ');
  return `<section class="hero pass" aria-label="${L('Next match', 'Следующий матч')}">
    <a class="pass-main" href="#/match/${m.id}">
      <span class="pass-meta"><span>${esc(dayLabel(m.day))} · ${esc(c.name)}</span></span>
      <span class="pass-grid">
        <span class="pass-time num">${m.time}</span>
        <span class="pass-who">${pairAv([...m.teams[mi], ...m.teams[1 - mi]], 40)}<span class="row-main"><b>${esc(teamNames(m, mi))} <span class="muted-in">${t('vs')}</span> ${esc(teamNames(m, 1 - mi))}</b><small><span class="num">${ratings}</span> · ${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()}</small></span></span>
      </span>
    </a>
    <span class="cd" aria-hidden="true"><i style="width:${Math.round(cd.fill * 100)}%"></i></span>
    <div class="pass-foot"><span>${cd.label}</span>
      <button type="button" class="icon-btn" data-a="match-chat" data-id="${m.id}" aria-label="${L('Match chat', 'Чат матча')}">${icon('chat', 20)}</button>
      <button type="button" class="icon-btn" data-a="directions" data-v="${esc(c.name)}" aria-label="${L('Directions', 'Маршрут')}">${icon('nav', 20)}</button>
      <a class="icon-btn" href="#/live/${m.id}" aria-label="${L('Live score', 'Живой счёт')}">${icon('bolt', 20)}</a>
    </div>
  </section>`;
}

export function requestRows(s, limit = 5) {
  const reqs = myCalls().flatMap((c) => c.applicants.map((a) => ({ c, p: player(a.id) }))).filter((x) => x.p).slice(0, limit);
  if (!reqs.length) return '';
  return `<section class="sec">${secHead(L('Requests', 'Заявки'))}
    <div class="card list">${reqs.map(({ c, p }) => `<div class="req">
      <a class="req-who" href="#/player/${p.id}">${avatar(p, 40)}<span class="row-main"><b>${esc(p.name)}</b><small><span class="num">${fmtR(ratingOf(p, c.sport))}</span> · ${esc(dayTiny(c.day))}<span class="req-time">, <span class="num">${c.time}</span></span></small></span></a>
      <button type="button" class="icon-btn" data-a="decline" data-id="${c.id}" data-p="${p.id}" aria-label="${L('Decline', 'Отклонить')} ${esc(p.name)}">${icon('x', 20)}</button>
      <button type="button" class="btn btn-primary btn-sm" data-a="accept" data-id="${c.id}" data-p="${p.id}">${L('Accept', 'Принять')}</button>
    </div>`).join('')}</div></section>`;
}

export function upcomingRow(m) {
  const c = club(m.club);
  const opp = m.teams[1 - myTeamIdx(m)];
  const missing = m.teams.flat().filter((x) => !x).length;
  return `<a class="row" href="#/match/${m.id}">${whenBlock(m.day, m.time)}<span class="row-main"><b>${missing ? L(`${missing} open spot${missing > 1 ? 's' : ''}`, `Свободно мест: ${missing}`) : `${t('vs')} ${esc(opp.map((id) => nameOf(player(id))).join(' + '))}`}</b><small>${sportName(m.sport)}, ${fmtName(m.format).toLowerCase()} · ${esc(c.name)}</small></span>${icon('right', 18, 'chev')}</a>`;
}

export function homeScreen(ctx) {
  const { s, desk, app } = ctx;
  const first = s.me.name.split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? t('good_evening') : h < 12 ? t('good_morning') : h < 18 ? t('good_afternoon') : t('good_evening');
  const up = myUpcoming();
  const all = openCalls(s, { sport: s.sport });
  const calls = all.slice(0, desk ? 5 : 3);
  const free = freeClubRows(s, 3);
  const meP = player(ME_ID);

  const top = `<header class="home-top"><a class="av-link" href="#/profile" aria-label="${t('profile')}">${avatar(meP, 40)}</a><h1>${greet}, ${esc(first)}</h1><span class="top-actions">${app.topIcons()}</span></header>`;
  const tiles = `<div class="tiles2">
      ${ratingTile(s)}
      <a class="tile tile-find" href="#/play"><span class="tile-arrow">${icon('arrow', 20)}</span><span><b>${L('Find a game', 'Найти игру')}</b><small>${all.length ? L(`${all.length} open in ${cityName(s.city)}`, `Открытых игр: ${all.length}`) : L('Open games nearby', 'Открытые игры рядом')}</small></span></a>
      <button type="button" class="tile tile-create" data-a="create"><span class="tile-arrow">${icon('plus', 20)}</span><span><b>${L('Create a game', 'Создать игру')}</b><small>${L('Pick the time, court and players', 'Время, корт и игроки')}</small></span></button>
    </div>
    <button type="button" class="quiet-link" data-a="create">${L('Create your own game', 'Создать свою игру')}${icon('right', 16)}</button>`;
  const games = `<section class="sec">${secHead(L('Open games', 'Открытые игры'), '#/play')}
    <div class="card list">${calls.length ? calls.map((c) => callCard(s, c)).join('') : empty('play', t('no_calls'), t('no_calls_sub'))}</div></section>`;
  const courts = `<section class="sec">${secHead(L('Free courts now', 'Свободные корты сейчас'), '#/courts')}
    <div class="card list">${free.length ? free.map((x) => freeClubRow(s, x)).join('') : `<p class="pad-b muted small" style="padding-top:16px">${t('no_free')}</p>`}</div></section>`;

  if (desk) {
    const later = up.slice(1, 4);
    const lb = leaderboard(s.city, s.sport, 'all').slice(0, 4);
    const week = later.length ? `<section class="sec">${secHead(L('Coming up', 'Дальше в календаре'), '#/play')}<div class="card list">${later.map(upcomingRow).join('')}</div></section>` : '';
    const topList = `<section class="sec">${secHead(L(`Top in ${cityName(s.city)}`, `Лидеры: ${cityName(s.city)}`), '#/leaderboard')}<div class="card list">${lb.map((x) => row({ href: `#/player/${x.p.id === ME_ID ? 'me' : x.p.id}`, cls: x.p.id === ME_ID ? 'me' : '', lead: `<span class="rank num">${x.rank}</span>`, title: esc(nameOf(x.p)), trail: `<b class="num">${fmtR3(x.r)}</b>`, chev: false })).join('')}</div></section>`;
    return {
      tab: 'home', noHead: true, cls: 'home',
      body: `${top}${passCard(s, up[0])}${tiles}${requestRows(s)}${games}`,
      right: `${courts}${week}${topList}`,
    };
  }
  return { tab: 'home', noHead: true, cls: 'home', body: `${top}${passCard(s, up[0])}${tiles}${requestRows(s)}${games}${courts}` };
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
