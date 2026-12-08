// Secondary pages: tournaments, messages, profile, stats, achievements & battles,
// communities, premium, search, notifications, settings.
import { ME_ID, COMMUNITIES, CLUBS, isoDay } from './data.js';
import {
  store, act, player, club, city, community, ratingOf, myDone, myTeamIdx, iWon, winRate, stats, achievementState, myRank, monthDelta,
  allTournaments, tournament, tournamentDraw, commMembers, battleProgress, search, unreadMessages, h2h, winOdds,
} from './store.js';
import { t, L, pick, dayLabel, dayParts, timeAgo, money, tn, locale } from './i18n.js';
import { esc, icon, avatar, avatarStack, levelBadge, delta, courtArt, lineChart, tierOf, fmtR, donut, wlBars, formStrip, ratioBar, logoMark } from './ui.js';
import { chip, seg, toggle, sportIc, sportItems, secHead, empty, countPill, nameOf, shortName, SPI, curOf } from './parts.js';
import { citySeg, archiveRow } from './screens.js';

// ---------------------------------------------------------------------------
// TOURNAMENTS
// ---------------------------------------------------------------------------
const KIND = {
  league: { en: 'League', ru: 'Лига' }, playoff: { en: 'Playoff', ru: 'Плей-офф' }, groups: { en: 'Groups + playoff', ru: 'Группы + плей-офф' }, americano: { en: 'Americano', ru: 'Американо' },
};
const statusPill = (tr) => tr.status === 'live' ? `<span class="pill live">${tr.kind === 'league' ? t('playoffs_live') : L('Live', 'Идёт')}</span>`
  : tr.status === 'done' ? `<span class="pill">${L('Finished', 'Завершён')}</span>` : `<span class="pill ok">${t('reg_open')}</span>`;
const feeText = (tr, cy) => (tr.fee ? money(tr.feeAbs ? tr.fee : tr.fee * (cy.currency === 'THB' ? 400 : cy.currency === 'PLN' ? 50 : 25), cy.currency) : L('Free', 'Бесплатно'));

export function tournamentsScreen(ctx) {
  const { s, ui, desk } = ctx;
  const cy = city(s.city);
  const f = ui.tf || 'all';
  let ts = allTournaments();
  if (f !== 'all') ts = ts.filter((tr) => tr.status === f);
  const cards = ts.map((tr) => {
    const reg = s.registered.includes(tr.id);
    const count = tr.players + (reg && !tr.mine ? 1 : 0);
    const fill = tr.cap ? Math.min(100, Math.round((count / tr.cap) * 100)) : 0;
    return `<a class="tcard t-${tr.kind}" href="#/tournament/${tr.id}">
      <span class="tcard-art" aria-hidden="true"><span>${icon(tr.kind === 'league' ? 'trophy' : tr.kind === 'americano' ? 'refresh' : tr.kind === 'groups' ? 'grid' : 'medal', 28)}</span></span>
      <span class="tcard-main">
        <span class="tcard-top">${statusPill(tr)}${tr.mine ? `<span class="pill rated">${L('Organiser', 'Организатор')}</span>` : reg ? `<span class="pill ok">${icon('check', 12)}${t('registered')}</span>` : ''}</span>
        <b class="tcard-name">${esc(pick(tr.name))}</b>
        <span class="muted small">${pick(KIND[tr.kind])} · ${dayLabel(tr.day)}${tr.endDay && tr.endDay !== tr.day ? ` – ${dayLabel(tr.endDay)}` : ''} · ${feeText(tr, cy)}</span>
        ${tr.cap ? `<span class="bar thin"><i style="width:${fill}%"></i></span><small class="muted">${tn('n_players', count)} / ${tr.cap}</small>` : ''}
      </span>
    </a>`;
  }).join('');
  const body = `${desk ? '' : citySeg(ctx, 'tournaments')}
    <div class="filters" data-sk="tf">${[['all', t('all')], ['registration', t('reg_open')], ['live', L('Live', 'Идут')], ['done', L('Finished', 'Завершённые')]].map(([v, l]) => chip(l, f === v, 'tour-filter', `data-v="${v}"`)).join('')}</div>
    <button type="button" class="create-tile" data-a="sheet" data-v="tour-create">${icon('plus', 22)}<span><b>${L('Create a tournament', 'Создать турнир')}</b><small>${L('Playoff, groups, league or Americano', 'Плей-офф, группы, лига или Американо')}</small></span>${icon('right', 18)}</button>
    ${ts.length ? `<div class="tlist">${cards}</div>` : empty('trophy', L('Nothing here yet', 'Пока пусто'), L('Try another filter or create your own tournament.', 'Смените фильтр или создайте свой турнир.'))}`;
  return { title: t('tournaments'), sub: `${pick(cy.name)} · ${t(`sp_${s.sport}`)}`, body, head: 'large', ctxChip: true, tab: 'courts', deskTab: 'tournaments' };
}

function brBox(m, sport) {
  const row = (p, side) => {
    if (!p) return `<div class="br-row tbd"><span class="av av-empty" style="--sz:26px"></span><span class="br-name"><b>${t('tbd')}</b></span></div>`;
    const won = m.w === side;
    return `<a class="br-row${won ? ' w' : ''}${m.w != null && !won ? ' l' : ''}${p.id === ME_ID ? ' me' : ''}" href="#/player/${p.id === ME_ID ? 'me' : p.id}">
      ${avatar(p, 26)}<span class="br-name"><b>${esc(shortName(p))}</b><small>${fmtR(ratingOf(p, sport))}</small></span>
      ${won ? icon('trophy', 14, 'tro') : ''}
      <span class="sets">${m.sets ? m.sets.map((x, i) => `<span class="set${x[side] > x[1 - side] ? ' w' : ''}">${m.stb && i === m.sets.length - 1 ? `[${x[side]}]` : x[side]}</span>`).join('') : ''}</span>
    </a>`;
  };
  return `<div class="br-box${m.sets ? '' : ' pending'}">${row(m.a, 0)}${row(m.b, 1)}${m.sets ? '' : `<span class="br-when">${icon('clock', 12)} ${m.a && m.b ? `${t('scheduled')}: ${dayLabel(isoDay(2))}, 18:00` : L('Waiting for previous round', 'Ждём предыдущий раунд')}</span>`}</div>`;
}
export function bracketHtml(ko, sport) {
  const R = ko.rounds.length;
  const label = (ri) => { const left = R - ri; return left === 1 ? t('final') : left === 2 ? t('semis') : L('Quarter-finals', 'Четвертьфиналы'); };
  const n0 = ko.rounds[0].length;
  const cols = ko.rounds.map((ms, ri) => {
    let inner = '';
    if (ms.length === 1) inner = `<div class="br-slot">${brBox(ms[0], sport)}</div>`;
    else for (let i = 0; i < ms.length; i += 2) inner += `<div class="br-pair"><div class="br-slot">${brBox(ms[i], sport)}</div><div class="br-slot">${brBox(ms[i + 1], sport)}</div></div>`;
    return `<div class="br-col"><h4>${label(ri)}</h4><div class="br-col-body">${inner}</div></div>`;
  }).join('');
  const f = ko.rounds[R - 1][0];
  const champ = f.w != null ? (f.w === 0 ? f.a : f.b) : null;
  const side = `<div class="br-col end"><h4>${t('champion')}</h4><div class="br-col-body"><div class="br-slot solo">
    <div class="champ${champ ? '' : ' tbd'}">${icon('trophy', 22)}<span><small>${t('champion')}</small><b>${champ ? esc(champ.name) : t('tbd')}</b></span></div>
    ${ko.third ? `<div class="third"><small class="muted">${t('third_place')}</small>${brBox(ko.third, sport)}</div>` : ''}
  </div></div></div>`;
  return `<div class="bracket-scroll" data-sk="bracket"><div class="bracket" style="--n:${n0}">${cols}${side}</div></div>`;
}
function tableHtml(rows, sport, promote = 0) {
  return `<div class="ltable" role="table">
    <div class="lt-row head" role="row"><span>#</span><span>${L('Player', 'Игрок')}</span><span>${L('P', 'И')}</span><span>${L('W', 'В')}</span><span>${L('L', 'П')}</span><span>${L('Sets', 'Сеты')}</span><span>${L('Pts', 'Очки')}</span></div>
    ${rows.map((r, i) => `<a class="lt-row${r.p.id === ME_ID ? ' me' : ''}${i < promote ? ' up' : ''}" role="row" href="#/player/${r.p.id === ME_ID ? 'me' : r.p.id}">
      <span class="rk-n">${i + 1}</span><span class="lt-name">${avatar(r.p, 26)}<b>${esc(shortName(r.p))}</b></span><span>${r.pl}</span><span>${r.w}</span><span>${r.l}</span><span>${r.sw}-${r.sl}</span><span class="pts">${r.pts}</span></a>`).join('')}
  </div>${promote ? `<p class="hint">${icon('info', 14)} ${L(`Top ${promote} go to the playoffs`, `Топ-${promote} выходят в плей-офф`)}</p>` : ''}`;
}

export function tournamentScreen(ctx, route) {
  const { s, ui } = ctx;
  const tr = tournament(route.id);
  if (!tr) return { title: t('not_found'), body: empty('trophy', t('not_found'), L('This tournament is in another city or sport. Switch the context and try again.', 'Турнир в другом городе или виде спорта. Переключите контекст.')), head: 'nav', back: '#/tournaments' };
  const cy = city(tr.city);
  const reg = s.registered.includes(tr.id);
  const count = tr.players + (reg && !tr.mine ? 1 : 0);
  let main = '';
  if (tr.kind === 'league') {
    const si = Math.min(ui.tSeason || 0, tr.seasons.length - 1);
    const season = tr.seasons[si];
    const di = Math.min(ui.tDiv || 0, season.divisions.length - 1);
    const dv = season.divisions[di];
    const tab = ui.tTab || (season.status === 'done' ? 'table' : 'playoff');
    main = `<div class="filters wrap">
        ${seg('tseason', tr.seasons.map((x, i) => ({ v: String(i), label: pick(x.name) })), String(si), 'tour-season', 'sm')}
        ${seg('tdiv', season.divisions.map((d, i) => ({ v: String(i), label: `${t('division')} ${d.name}` })), String(di), 'tour-div', 'sm')}
      </div>
      ${seg('ttab', [{ v: 'playoff', label: t('playoffs'), icon: 'trophy' }, { v: 'table', label: L('Table', 'Таблица'), icon: 'list' }], tab, 'tour-tab', 'full')}
      <div class="after-seg">${tab === 'table' ? tableHtml(dv.table, tr.sport, 4) : bracketHtml(dv.playoff, tr.sport)}</div>`;
  } else if (tr.kind === 'playoff' && tr.bracket) {
    main = bracketHtml(tr.bracket, tr.sport);
  } else {
    const draw = tournamentDraw(tr);
    if (draw) {
      if (draw.kind === 'playoff') main = bracketHtml(draw.bracket, tr.sport);
      else if (draw.kind === 'groups') main = `${draw.groups.map((g) => `<h3 class="q">${L('Group', 'Группа')} ${g.name}</h3>${tableHtml(g.table, tr.sport, 2)}`).join('')}<h3 class="q">${t('playoffs')}</h3>${bracketHtml(draw.bracket, tr.sport)}`;
      else if (draw.kind === 'league') main = tableHtml(draw.groups[0].table, tr.sport, 0);
      else main = `<a class="mcard amer" href="#/americano/${draw.americano}">${icon('refresh', 22)}<span class="mcard-main"><b>${L('Open the Americano board', 'Открыть доску Американо')}</b><small class="muted">${L('Rounds, live scores and the table', 'Раунды, счёт и таблица')}</small></span>${icon('right', 18)}</a>`;
    } else {
      const sample = store.s && cyPlayers(tr.city, tr.sport).slice(0, Math.min(12, Math.max(0, count - (reg ? 1 : 0))));
      main = `<section class="block card">
        ${secHead(L('Registered players', 'Зарегистрированы'), countPill(count))}
        <div class="reg-grid">${(reg ? [player(ME_ID)] : []).concat(sample).slice(0, 12).map((p) => `<a class="reg-p" href="#/player/${p.id === ME_ID ? 'me' : p.id}">${avatar(p, 40)}<small>${esc(shortName(p))}</small></a>`).join('')}</div>
        <p class="hint">${icon('info', 14)} ${tr.kind === 'groups' ? L('Groups of four, the top two of each group go to the playoffs. The draw happens when registration closes.', 'Группы по четыре, двое лучших выходят в плей-офф. Жеребьёвка после закрытия регистрации.') : tr.kind === 'americano' ? L('Partners rotate each round. Points add up to a single table.', 'Партнёры меняются каждый раунд. Очки идут в общую таблицу.') : tr.kind === 'league' ? L('Everyone plays everyone in their division.', 'Каждый играет с каждым в своём дивизионе.') : L('Single elimination, seeded by rating.', 'На выбывание, посев по рейтингу.')}</p>
      </section>`;
    }
  }
  const actions = [];
  if (tr.status === 'registration' && !tr.mine) actions.push(`<button type="button" class="btn ${reg ? 'success' : 'primary'}" data-a="register" data-id="${tr.id}" aria-pressed="${reg}">${icon(reg ? 'check' : 'plus', 18)}${reg ? t('registered') : `${t('register')} · ${feeText(tr, cy)}`}</button>`);
  if (tr.mine && tr.status === 'registration') actions.push(`<button type="button" class="btn primary" data-a="tour-draw" data-id="${tr.id}">${icon('grid', 18)}${L('Close registration and draw', 'Закрыть регистрацию и провести жеребьёвку')}</button>`);
  if (tr.mine && tr.status === 'live' && tr.kind !== 'americano') actions.push(`<button type="button" class="btn primary" data-a="tour-play" data-id="${tr.id}">${icon('play', 18)}${L('Simulate results (demo)', 'Сыграть результаты (демо)')}</button>`);
  if (tr.mine) actions.push(`<button type="button" class="btn ghost danger-text" data-a="sheet" data-v="confirm-tour-delete" data-id="${tr.id}">${icon('x', 18)}${L('Delete', 'Удалить')}</button>`);
  const body = `<section class="t-hero t-${tr.kind}">
      <div class="t-hero-top">${statusPill(tr)}<span class="muted small">${sportIc(tr.sport, 13)} ${t(`sp_${tr.sport}`)} · ${pick(cy.name)}</span></div>
      <h2>${esc(pick(tr.name))}${tr.kind === 'league' ? ` · ${pick(tr.seasons[Math.min(ui.tSeason || 0, tr.seasons.length - 1)].name)}` : ''}</h2>
      <div class="t-facts">
        <span>${icon('layers', 16)}<b>${pick(KIND[tr.kind])}</b></span>
        <span>${icon('calendar', 16)}<b>${dayLabel(tr.day)}${tr.endDay && tr.endDay !== tr.day ? ` – ${dayLabel(tr.endDay)}` : ''}</b></span>
        <span>${icon('users', 16)}<b>${count}${tr.cap ? ` / ${tr.cap}` : ''}</b></span>
        <span>${icon('wallet', 16)}<b>${feeText(tr, cy)}</b></span>
        ${tr.divisions && tr.kind !== 'league' ? `<span>${icon('grid', 16)}<b>${tr.divisions.map((d) => `${t('division')} ${d}`).join(', ')}</b></span>` : ''}
      </div>
      ${tr.cap ? `<span class="bar thin"><i style="width:${Math.min(100, (count / tr.cap) * 100)}%"></i></span>` : ''}
      ${actions.length ? `<div class="row-btns">${actions.join('')}</div>` : ''}
    </section>
    <div class="block">${main}</div>`;
  return { title: pick(tr.name), sub: pick(KIND[tr.kind]), body, head: 'nav', back: '#/tournaments', tab: 'courts', deskTab: 'tournaments' };
}
import { cityPlayers } from './data.js';
const cyPlayers = (cityId, sport) => cityPlayers(cityId).filter((p) => p.ratings[sport] != null).map((p) => player(p.id));

// ---------------------------------------------------------------------------
// MESSAGES
// ---------------------------------------------------------------------------
export function chatMeta(c) {
  if (c.kind === 'community') { const cm = community(c.comm); return { name: pick(cm.name), av: `<span class="av av-group" style="--sz:44px;--h:${cm.hue}">${icon('users', 20)}</span>`, sub: tn('n_members', cm.count), href: `#/community/${cm.id}` }; }
  if (c.kind === 'club') { const k = club(c.club); return { name: k.name, av: `<span class="av av-club" style="--sz:44px">${icon('roof', 20)}</span>`, sub: t('club_chat'), href: `#/club/${k.id}` }; }
  if (c.kind === 'match') {
    const m = store.s.matches.find((x) => x.id === c.match);
    const ids = m ? m.teams.flat().filter((x) => x && x !== ME_ID) : [];
    return { name: m ? `${t(`sp_${m.sport}`)} · ${dayLabel(m.day)} ${m.time}` : L('Match chat', 'Чат матча'), av: `<span class="av av-match" style="--sz:44px">${icon(m ? SPI[m.sport] : 'ball', 20)}</span>`, sub: ids.map((id) => shortName(player(id))).join(', ') || L('Match chat', 'Чат матча'), href: m ? `#/match/${m.id}` : null };
  }
  const p = player(c.with);
  return { name: p.name, av: avatar(p, 44), sub: t('online'), p, href: `#/player/${p.id}` };
}
const KINDS = [['all', 'all'], ['direct', { en: 'Direct', ru: 'Личные' }], ['match', { en: 'Matches', ru: 'Матчи' }], ['community', { en: 'Communities', ru: 'Сообщества' }], ['club', { en: 'Clubs', ru: 'Клубы' }]];
function chatList(ctx, activeId) {
  const { s, ui } = ctx;
  const q = (ui.in.chatQ || '').toLowerCase();
  const kf = ui.msgKind || 'all';
  const chats = s.chats.map((c) => ({ c, m: chatMeta(c), last: c.msgs[c.msgs.length - 1] }))
    .filter((x) => (kf === 'all' || x.c.kind === kf) && (!q || x.m.name.toLowerCase().includes(q)))
    .sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0));
  return `<label class="search">${icon('search', 18)}<input type="search" data-fk="chatq" data-in="chatQ" data-live="1" value="${esc(ui.in.chatQ || '')}" placeholder="${t('search_chats')}" aria-label="${t('search_chats')}"></label>
    <div class="filters" data-sk="msgf">${KINDS.map(([v, l]) => chip(v === 'all' ? t('all') : pick(l), kf === v, 'msg-kind', `data-v="${v}"`)).join('')}</div>
    <div class="chats">${chats.map(({ c, m, last }) => `
      <a class="crow${activeId === c.id ? ' on' : ''}" href="#/chat/${c.id}">
        ${m.av}
        <span class="crow-main"><b>${esc(m.name)}</b><small>${last ? (last.by === ME_ID ? `${t('you')}: ` : last.by !== 'system' && last.by !== 'club' && c.kind !== 'direct' && player(last.by) ? `${esc(player(last.by).name.split(' ')[0])}: ` : '') + esc(pick(last.text)) : ''}</small></span>
        <span class="crow-side"><small>${last ? timeAgo(last.at, true) : ''}</small>${c.unread ? `<span class="badge">${c.unread}</span>` : ''}</span>
      </a>`).join('') || empty('chat', L('No chats here', 'Здесь нет чатов'), '')}</div>`;
}
export function thread(ctx, chatId) {
  const { s, ui } = ctx;
  const c = s.chats.find((x) => x.id === chatId);
  if (!c) return empty('chat', L('Pick a chat', 'Выберите чат'), '');
  const m = chatMeta(c);
  let lastDay = '';
  const bubbles = c.msgs.map((msg) => {
    const d = new Date(msg.at);
    const dayKey = d.toDateString();
    let sep = '';
    if (dayKey !== lastDay) { lastDay = dayKey; sep = `<div class="day-sep"><span>${dayLabel(isoFromDate(d))}</span></div>`; }
    if (msg.by === 'system') return `${sep}<div class="sys-msg">${esc(pick(msg.text))}</div>`;
    const mine = msg.by === ME_ID;
    const who = !mine && c.kind !== 'direct' && msg.by !== 'club' ? player(msg.by) : null;
    return `${sep}<div class="bubble-row${mine ? ' mine' : ''}">${who ? avatar(who, 28) : ''}<div class="bubble">${who ? `<small class="bub-name">${esc(who.name)}</small>` : ''}${esc(pick(msg.text))}<time>${d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}${mine ? icon('check', 12) : ''}</time></div></div>`;
  }).join('');
  const typing = s.typing === c.id ? '<div class="bubble-row"><div class="bubble typing"><i></i><i></i><i></i></div></div>' : '';
  return `<div class="thread">
    <header class="thread-head">
      ${m.href ? `<a class="th-link" href="${m.href}">${m.av}<span class="th-name"><b>${esc(m.name)}</b><small class="${m.p ? 'ok' : ''}">${esc(m.sub)}</small></span></a>` : `${m.av}<span class="th-name"><b>${esc(m.name)}</b><small>${esc(m.sub)}</small></span>`}
      <span class="sp"></span>
      ${m.p ? `<button type="button" class="ic-btn" data-a="invite-player" data-id="${m.p.id}" aria-label="${t('invite_to_play')}">${icon('plus', 20)}</button>` : ''}
    </header>
    <div class="thread-body" data-sk="thread-${c.id}" data-bottom="1">${bubbles}${typing}</div>
    <form class="composer" data-a="send" data-id="${c.id}">
      <button type="button" class="ic-btn" data-a="toast" data-v="${t('attach_soon')}" aria-label="${t('attach')}">${icon('plus', 20)}</button>
      <input type="text" data-fk="msg-${c.id}" data-in="draft" data-id="${c.id}" value="${esc(ui.drafts[c.id] || '')}" placeholder="${t('type_message')}" aria-label="${t('type_message')}" autocomplete="off" enterkeyhint="send">
      <button type="submit" class="send" aria-label="${t('send')}">${icon('send', 18)}</button>
    </form>
  </div>`;
}
const isoFromDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function messages(ctx, route) {
  const { desk, s } = ctx;
  const n = unreadMessages();
  if (desk) {
    const id = route && route.id ? route.id : (ctx.ui.chatId && s.chats.some((c) => c.id === ctx.ui.chatId) ? ctx.ui.chatId : s.chats[0]?.id);
    return { title: t('messages'), sub: n ? tn('n_unread', n) : '', body: `<div class="msg-split"><div class="msg-list" data-sk="clist2">${chatList(ctx, id)}</div><div class="msg-pane">${thread(ctx, id)}</div></div>`, fill: true, head: 'large', tab: 'messages', chatId: id };
  }
  return { title: t('messages'), body: chatList(ctx), head: 'large', tab: 'messages' };
}
export function chatScreen(ctx, route) {
  if (ctx.desk) return messages(ctx, route);
  const c = store.s.chats.find((x) => x.id === route.id);
  const m = c ? chatMeta(c) : null;
  const navRight = m && m.p ? `<button type="button" class="ic-btn" data-a="invite-player" data-id="${m.p.id}" aria-label="${t('invite_to_play')}">${icon('plus', 22)}</button>`
    : m && m.href ? `<a class="ic-btn" href="${m.href}" aria-label="${L('Details', 'Подробнее')}">${icon('info', 22)}</a>` : '';
  return { title: m ? m.name : t('not_found'), body: thread(ctx, route.id), head: 'nav', back: '#/messages', fill: true, noPad: true, tab: 'messages', chatId: route.id, hideTabbar: true, navRight };
}

// ---------------------------------------------------------------------------
// PROFILE
// ---------------------------------------------------------------------------
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SLOTS = [['morn', { en: 'Morning', ru: 'Утро' }], ['day', { en: 'Day', ru: 'День' }], ['eve', { en: 'Evening', ru: 'Вечер' }]];
export function dayShort(k) {
  const base = new Date(2024, 0, 1 + DAYS.indexOf(k)); // 2024-01-01 is a Monday
  return base.toLocaleDateString(locale(), { weekday: 'short' }).replace('.', '');
}
export function availGrid(avail, action = '') {
  return `<div class="avail" role="grid">
    <span></span>${DAYS.map((d) => `<span class="av-h">${dayShort(d)}</span>`).join('')}
    ${SLOTS.map(([k, l]) => `<span class="av-l">${pick(l)}</span>${DAYS.map((d) => { const on = (avail[d] || []).includes(k); return action ? `<button type="button" class="av-c${on ? ' on' : ''}" data-a="${action}" data-d="${d}" data-v="${k}" aria-pressed="${on}" aria-label="${dayShort(d)} ${pick(l)}"></button>` : `<span class="av-c${on ? ' on' : ''}"></span>`; }).join('')}`).join('')}
  </div>`;
}
const HAND = { right: { en: 'Right-handed', ru: 'Правша' }, left: { en: 'Left-handed', ru: 'Левша' } };
const BACK = { one: { en: 'One-handed backhand', ru: 'Одноручный бэкхенд' }, two: { en: 'Two-handed backhand', ru: 'Двуручный бэкхенд' } };
const SIDE = { left: { en: 'Left side', ru: 'Левая сторона' }, right: { en: 'Right side', ru: 'Правая сторона' }, both: { en: 'Both sides', ru: 'Обе стороны' } };

export function profile(ctx, route) {
  const { s, ui } = ctx;
  const pid = route && route.id && route.id !== 'me' ? route.id : ME_ID;
  const p = player(pid);
  if (!p) return { title: t('not_found'), body: empty('user', t('not_found'), ''), head: 'nav', back: '#/home' };
  const isMe = pid === ME_ID;
  const sports = ['tennis', 'padel', 'squash'].filter((x) => ratingOf(p, x) != null && (!isMe || s.me.sports.includes(x) || x === s.sport));
  const sp = sports.includes(ui.profSport) ? ui.profSport : sports.includes(s.sport) ? s.sport : sports[0];
  const r = ratingOf(p, sp);
  const tier = tierOf(r);
  const cy = city(p.city);
  const prem = isMe ? s.me.premium : p.premium;
  const head = `<section class="prof-head">
    <div class="prof-cover" aria-hidden="true"></div>
    <div class="prof-id">
      ${avatar(p, 96)}
      <div class="prof-name">
        <h1>${esc(p.name)}${prem ? `<span class="pill premium">${icon('star', 12)} ${t('premium')}</span>` : ''}</h1>
        <p class="muted">${icon('pin', 14)} ${pick(cy.name)} · ${t('since', { y: p.since })} · ${pick(HAND[p.hand || 'right'])}</p>
      </div>
      <div class="prof-actions">
        ${isMe
          ? `<button type="button" class="btn ghost sm" data-a="sheet" data-v="edit-profile">${icon('edit', 16)}${L('Edit profile', 'Редактировать')}</button><a class="btn ghost sm icon-only" href="#/settings" aria-label="${t('settings')}">${icon('gear', 18)}</a>`
          : `<button type="button" class="btn ghost sm" data-a="message-player" data-id="${p.id}">${icon('chat', 16)}${t('message')}</button><button type="button" class="btn ghost sm" data-a="sheet" data-v="battle" data-id="${p.id}">${icon('versus', 16)}${L('Challenge', 'Вызов')}</button><button type="button" class="btn primary sm" data-a="invite-player" data-id="${p.id}">${icon('plus', 16)}${t('invite_to_play')}</button>`}
      </div>
    </div>
  </section>`;
  const levels = `<section class="block">
    ${secHead(L('Sports and levels', 'Виды спорта и уровни'))}
    <div class="lvl-cards">${sports.map((x) => { const rr = ratingOf(p, x); const tt = tierOf(rr); return `<button type="button" class="lvl-card${x === sp ? ' on' : ''}" data-a="prof-sport" data-v="${x}" aria-pressed="${x === sp}">
      <span class="lc-top">${sportIc(x, 18)}<b>${t(`sp_${x}`)}</b></span>
      <span class="lc-num">${fmtR(rr)}</span>
      <span class="tier-pill tier-${tt.idx}">${t(tt.key)}</span>
      ${isMe ? `<small class="muted">${s.me.testLevel[x] ? t('test_level_val', { v: s.me.testLevel[x].toFixed(1) }) : `#${myRank(x)} ${pick(cy.name)}`}</small>` : ''}
    </button>`; }).join('')}</div>
  </section>`;
  const style = `<section class="block card">
    ${secHead(L('Play style', 'Стиль игры'), isMe ? `<button type="button" class="link" data-a="sheet" data-v="edit-profile">${t('edit')}</button>` : '')}
    <div class="style-tags"><span class="tag">${icon('hand', 14)} ${pick(HAND[p.hand || 'right'])}</span><span class="tag">${icon('ball', 14)} ${pick(BACK[p.backhand || 'two'])}</span><span class="tag">${icon('paddle', 14)} ${L('Padel', 'Падел')}: ${pick(SIDE[p.side || 'right'])}</span></div>
    ${isMe ? `<h3 class="q">${L('Usually available', 'Обычно свободен')}</h3>${availGrid(s.me.avail)}` : ''}
  </section>`;
  let rest = '';
  if (isMe) {
    const st = stats(sp);
    const months = s.history[sp].map((h) => monthLabel(h.m));
    const done = myDone();
    const shown = ui.archAll ? done : done.slice(0, 6);
    rest = `
      <div class="links-grid">
        <a class="link-tile" href="#/stats">${icon('chart', 20)}<span><b>${L('Statistics', 'Статистика')}</b><small>${Math.round(st.winRate * 100)}% ${L('wins', 'побед')}</small></span></a>
        <a class="link-tile" href="#/achievements">${icon('award', 20)}<span><b>${t('achievements')}</b><small>${achievementState().filter((a) => a.unlocked).length}/${achievementState().length}</small></span></a>
        <a class="link-tile" href="#/bookings">${icon('ticket', 20)}<span><b>${L('Bookings', 'Брони')}</b><small>${s.bookings.filter((b) => b.status === 'active').length}</small></span></a>
        <a class="link-tile" href="#/communities">${icon('users', 20)}<span><b>${L('Communities', 'Сообщества')}</b><small>${s.comms.length}</small></span></a>
        <a class="link-tile" href="#/ratings/h2h">${icon('versus', 20)}<span><b>${t('head2head')}</b><small>${L('Compare', 'Сравнить')}</small></span></a>
        <a class="link-tile prem" href="#/premium">${icon('star', 20)}<span><b>${t('premium')}</b><small>${s.me.premium ? L('Active', 'Активен') : L('Upgrade', 'Подключить')}</small></span></a>
      </div>
      <div class="prof-grid">
        <div>
          <section class="block card">${secHead(t('rating_history'), `<span class="muted small">${t('last_12')}</span>`)}${lineChart(s.history[sp], months, { label: t('rating_history') })}</section>
          ${style}
          <section class="block card">
            ${secHead(L('Privacy and messengers', 'Приватность и мессенджеры'), `<a class="link" href="#/settings">${t('settings')}</a>`)}
            <div class="set-row compact">${icon('eye', 20)}<span><b>${L('Profile visible to', 'Профиль виден')}</b><small>${pick(VIS[s.me.privacy.visibility])}</small></span></div>
            ${['tg', 'wa', 'viber'].map((k) => `<div class="set-row compact">${icon(MSG[k].icon, 20)}<span><b>${MSG[k].name}</b><small>${s.me.links[k] ? t('connected') : t('not_connected')}</small></span>${toggle(s.me.links[k], 'link-toggle', `data-k="${k}"`, MSG[k].name)}</div>`).join('')}
          </section>
        </div>
        <div>
          <section class="block">${secHead(t('match_archive'), countPill(done.length))}
            <div class="archive">${shown.map(archiveRow).join('') || empty('calendar', t('no_matches'), t('no_matches_sub'))}</div>
            ${done.length > 6 ? `<button type="button" class="btn ghost block" data-a="arch-all">${ui.archAll ? L('Show less', 'Свернуть') : L(`Show all ${done.length}`, `Показать все ${done.length}`)}</button>` : ''}
          </section>
        </div>
      </div>`;
  } else {
    const rec = h2h(ME_ID, p.id, sp);
    const odds = Math.round(winOdds(ratingOf(player(ME_ID), sp) ?? 3, r ?? 3) * 100);
    rest = `<div class="stats">
        <div class="stat accent"><small>${t('rating_word')}</small><b>${fmtR(r)}</b><small class="muted">${t(tier.key)}</small></div>
        <div class="stat"><small>${t('win_rate')}</small><b>${Math.round(p.winRate * 100)}%</b></div>
        <div class="stat"><small>${t('matches')}</small><b>${p.matches}</b></div>
        <div class="stat"><small>${L('Your odds', 'Ваши шансы')}</small><b>${odds}%</b></div>
      </div>
      <div class="prof-grid">
        <div>${style}</div>
        <div><section class="block card">${secHead(t('head2head'), `<a class="link" href="#/ratings/h2h" data-a="h2h-with" data-id="${p.id}">${L('Open', 'Открыть')}</a>`)}
          <div class="h2h mini"><div class="h2h-side">${avatar(player(ME_ID), 48)}<b>${t('you')}</b></div>
          <div class="h2h-mid"><div class="h2h-score"><b class="${rec.w >= rec.l ? 'lead' : ''}">${rec.w}</b><span>:</span><b class="${rec.l > rec.w ? 'lead' : ''}">${rec.l}</b></div><small class="muted">${t('next_odds', { n: odds })}</small></div>
          <div class="h2h-side">${avatar(p, 48)}<b>${esc(p.name.split(' ')[0])}</b></div></div>
          ${rec.recent.length ? `<div class="archive compact">${rec.recent.slice(0, 3).map(archiveRow).join('')}</div>` : ''}
        </section></div>
      </div>`;
  }
  const body = `${head}${levels}${rest}`;
  return { title: isMe ? t('profile') : p.name, body, head: 'nav', back: isMe ? '#/home' : '#/ratings', bare: true, tab: isMe ? 'profile' : null, deskTab: isMe ? 'profile' : null };
}
export const VIS = { all: { en: 'Everyone', ru: 'Все' }, players: { en: 'Players I played with', ru: 'Игроки, с кем я играл' }, me: { en: 'Only me', ru: 'Только я' } };
export const MSG = { tg: { name: 'Telegram', icon: 'telegram' }, wa: { name: 'WhatsApp', icon: 'whatsapp' }, viber: { name: 'Viber', icon: 'viber' } };
function monthLabel(offset) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset);
  return d.toLocaleDateString(locale(), { month: 'short' }).replace('.', '');
}

// ---------------------------------------------------------------------------
// STATISTICS
// ---------------------------------------------------------------------------
const SURF_K = ['hard', 'clay', 'grass', 'glass', 'wood'];
export function statsScreen(ctx) {
  const { s, ui } = ctx;
  const sp = ui.statSport || s.sport;
  const st = stats(sp);
  const sportSeg = seg('stsp', sportItems(), sp, 'stats-sport', 'full');
  if (!st.played) return { title: L('Statistics', 'Статистика'), body: sportSeg + empty('chart', t('no_matches'), t('no_matches_sub')), head: 'nav', back: '#/profile' };
  const months = s.history[sp].map((h) => monthLabel(h.m));
  const surf = SURF_K.filter((k) => st.bySurface[k]).map((k) => ({ label: t(`surf_${k}`), w: st.bySurface[k].w, l: st.bySurface[k].l, lead: `<i class="sw surf-${k}"></i>` }));
  const pRows = (arr) => arr.slice(0, 5).map((x) => { const p = player(x.id); return { label: shortName(p), w: x.w, l: x.l, lead: avatar(p, 22) }; });
  const prem = !!s.me.premium;
  const lockedCard = (title) => `<section class="block card locked">${secHead(title)}<div class="lock-body">${icon('lock', 22)}<span>${L('Deep stats are part of Premium', 'Подробная статистика доступна в Премиум')}</span><a class="btn primary sm" href="#/premium">${L('Unlock', 'Открыть')}</a></div></section>`;
  const body = `${sportSeg}
    <div class="kpis">
      <div class="kpi donut-kpi">${donut(st.winRate, `${Math.round(st.winRate * 100)}%`, t('win_rate'))}<span class="kpi-sub"><b>${st.wins}</b> ${L('wins', 'побед')} · <b>${st.losses}</b> ${L('losses', 'поражений')}</span></div>
      <div class="kpi"><small>${t('matches')}</small><b>${st.played}</b><span class="muted small">${t(`sp_${sp}`)}</span></div>
      <div class="kpi"><small>${L('Current streak', 'Текущая серия')}</small><b class="${st.curW ? 'ok' : 'bad'}">${st.cur}${st.curW ? t('w_short') : t('l_short')}</b><span class="muted small">${st.curW ? L('wins in a row', 'побед подряд') : L('losses in a row', 'поражений подряд')}</span></div>
      <div class="kpi"><small>${L('Best streak', 'Лучшая серия')}</small><b>${icon('flame', 20, 'flame')}${st.best}</b><span class="muted small">${L('wins in a row', 'побед подряд')}</span></div>
    </div>
    <section class="block card">${secHead(L('Form, last 10', 'Форма, последние 10'), `<span class="muted small">${L('oldest to newest', 'от старых к новым')}</span>`)}${formStrip(st.form, [t('w_short'), t('l_short')])}</section>
    <section class="block card">${secHead(t('rating_history'), delta(monthDelta(sp)))}${lineChart(s.history[sp], months, { label: t('rating_history') })}</section>
    <div class="stats-grid">
      <section class="block card">${secHead(L('Sets and games', 'Сеты и геймы'))}${ratioBar(st.sets.w, st.sets.l, L('sets won', 'сетов выиграно'), L('lost', 'проиграно'))}${ratioBar(st.games.w, st.games.l, L('games won', 'геймов выиграно'), L('lost', 'проиграно'))}</section>
      <section class="block card">${secHead(L('By surface', 'По покрытию'), `<span class="legend"><i class="w"></i>${t('w_short')}<i class="l"></i>${t('l_short')}</span>`)}${wlBars(surf)}</section>
      ${prem ? `<section class="block card">${secHead(L('By opponent', 'По соперникам'))}${wlBars(pRows(st.opps))}</section>` : lockedCard(L('By opponent', 'По соперникам'))}
      ${st.partners.length ? (prem ? `<section class="block card">${secHead(L('By partner', 'По партнёрам'))}${wlBars(pRows(st.partners))}</section>` : lockedCard(L('By partner', 'По партнёрам'))) : ''}
    </div>`;
  return { title: L('Statistics', 'Статистика'), sub: t(`sp_${sp}`), body, head: 'nav', back: '#/profile', deskTab: 'stats' };
}

// ---------------------------------------------------------------------------
// ACHIEVEMENTS + BATTLES
// ---------------------------------------------------------------------------
const GOALS = {
  matches: { en: 'Play {n} matches', ru: 'Сыграть {n} матчей' }, wins: { en: 'Win {n} matches', ru: 'Выиграть {n} матчей' },
  sets: { en: 'Win {n} sets', ru: 'Выиграть {n} сетов' }, rating: { en: 'Gain +{n} rating', ru: 'Набрать +{n} рейтинга' },
};
export const goalText = (b) => pick(GOALS[b.goal]).replace('{n}', b.goal === 'rating' ? b.target.toFixed(2) : b.target);
export function achievementsScreen(ctx) {
  const { s, ui } = ctx;
  const tab = ui.achTab || 'ach';
  const list = achievementState();
  const unlocked = list.filter((a) => a.unlocked).length;
  const tabs = seg('achtab', [{ v: 'ach', label: `${t('achievements')} · ${unlocked}/${list.length}`, icon: 'award' }, { v: 'battles', label: `${L('Battles', 'Батлы')} · ${s.battles.length}`, icon: 'versus' }], tab, 'ach-tab', 'full');
  let body;
  if (tab === 'ach') {
    body = `${tabs}<div class="after-seg"><div class="ach-grid big">${list.map((a) => `<button type="button" class="ach${a.unlocked ? ' unlocked' : ''}" data-a="sheet" data-v="ach" data-id="${a.id}">
      <span class="ach-ic${a.unlocked ? ' unlocked' : ''}">${icon(a.unlocked ? a.icon : 'lock', 22)}</span><b>${pick(a.name)}</b>
      <span class="ach-prog"><i style="width:${(a.progress * 100).toFixed(0)}%"></i></span><small>${a.unlocked ? t('unlocked') : `${Math.min(a.value, a.goal)}/${a.goal}`}</small></button>`).join('')}</div></div>`;
  } else {
    const days = (iso) => Math.max(0, Math.round((new Date(iso) - new Date(isoDay(0))) / 864e5));
    const card = (b) => {
      const p = player(b.opp);
      const pr = battleProgress(b);
      const fmt = (v) => (b.goal === 'rating' ? (v >= 0 ? '+' : '') + Number(v).toFixed(3) : v);
      const pct = (v) => Math.max(0, Math.min(100, (v / b.target) * 100));
      const lead = pr.me > pr.opp ? 'me' : pr.opp > pr.me ? 'opp' : '';
      return `<article class="battle ${b.status}">
        <header>${avatarStack([player(ME_ID), p], 34)}<span><b>${t('you')} ${t('vs')} ${esc(p.name)}</b><small>${goalText(b)}${b.sport ? ` · ${t(`sp_${b.sport}`)}` : ''}</small></span>
          ${b.status === 'active' ? `<span class="pill">${icon('clock', 12)}${L(`${days(b.end)} d left`, `осталось ${days(b.end)} дн`)}</span>` : b.status === 'pending' ? `<span class="pill">${L('Waiting', 'Ожидание')}</span>` : `<span class="pill hot">${L('New challenge', 'Новый вызов')}</span>`}</header>
        ${b.status !== 'incoming' ? `<div class="bt-bars">
          <div class="bt-row${lead === 'me' ? ' lead' : ''}"><span>${t('you')}</span><span class="bt-track"><i style="width:${pct(pr.me)}%"></i></span><b>${fmt(pr.me)}</b></div>
          <div class="bt-row opp${lead === 'opp' ? ' lead' : ''}"><span>${esc(p.name.split(' ')[0])}</span><span class="bt-track"><i style="width:${pct(pr.opp)}%"></i></span><b>${fmt(pr.opp)}</b></div>
        </div>` : `<p class="muted">${L(`${p.name} wants to race you. ${days(b.end)} days to reach the goal.`, `${p.name} предлагает гонку. ${days(b.end)} дней, чтобы достичь цели.`)}</p>
        <div class="row-btns"><button type="button" class="btn ghost sm" data-a="battle-answer" data-id="${b.id}" data-v="0">${L('Decline', 'Отклонить')}</button><button type="button" class="btn primary sm" data-a="battle-answer" data-id="${b.id}" data-v="1">${icon('check', 16)}${L('Accept', 'Принять')}</button></div>`}
      </article>`;
    };
    const incoming = s.battles.filter((b) => b.status === 'incoming');
    const rest = s.battles.filter((b) => b.status !== 'incoming');
    body = `${tabs}<div class="after-seg">
      <button type="button" class="create-tile" data-a="sheet" data-v="battle">${icon('versus', 22)}<span><b>${L('New battle', 'Новый батл')}</b><small>${L('Challenge a friend on a goal and race each other', 'Вызовите друга на цель и соревнуйтесь')}</small></span>${icon('right', 18)}</button>
      ${incoming.length ? `<h3 class="q">${L('Challenges for you', 'Вызовы вам')}</h3>${incoming.map(card).join('')}` : ''}
      ${rest.length ? `<h3 class="q">${L('Active', 'Активные')}</h3><div class="battles">${rest.map(card).join('')}</div>` : ''}
    </div>`;
  }
  return { title: t('achievements'), body, head: 'nav', back: '#/profile', deskTab: 'achievements' };
}

// ---------------------------------------------------------------------------
// COMMUNITIES
// ---------------------------------------------------------------------------
export function communitiesScreen(ctx) {
  const { s, ui, desk } = ctx;
  const tab = ui.commTab || 'discover';
  let list = COMMUNITIES.filter((c) => (tab === 'mine' ? s.comms.includes(c.id) : c.city === s.city));
  const card = (c) => {
    const joined = s.comms.includes(c.id);
    return `<article class="ccard">
      <a class="cc-cover" href="#/community/${c.id}" style="--h:${c.hue}"><span class="comm-ic big" style="--h:${c.hue}">${icon(c.kind === 'club' ? 'roof' : 'users', 26)}</span></a>
      <div class="cc-main">
        <a href="#/community/${c.id}"><b>${esc(pick(c.name))}</b></a>
        <small class="muted">${c.kind === 'club' ? L('Club community', 'Сообщество клуба') : L('City community', 'Сообщество города')} · ${t(`sp_${c.sport}`)} · ${pick(city(c.city).name)}</small>
        <p>${esc(pick(c.desc))}</p>
        <div class="cc-foot">${avatarStack(commMembers(c).slice(0, 4), 24)}<small class="muted">${tn('n_members', c.count + (joined ? 1 : 0))}</small><span class="sp"></span>
          <button type="button" class="btn sm ${joined ? 'success' : 'primary'}" data-a="comm-toggle" data-id="${c.id}" aria-pressed="${joined}">${icon(joined ? 'check' : 'plus', 16)}${joined ? L('Joined', 'Вы участник') : L('Join', 'Вступить')}</button></div>
      </div>
    </article>`;
  };
  const body = `${desk ? '' : citySeg(ctx, 'communities')}
    ${seg('commtab', [{ v: 'discover', label: `${L('In', 'В городе')} ${L(pick(city(s.city).name), '')}`.trim() }, { v: 'mine', label: `${L('My communities', 'Мои')} · ${s.comms.length}` }], tab, 'comm-tab', 'full')}
    <div class="after-seg">${list.length ? `<div class="ccards">${list.map(card).join('')}</div>` : empty('users', L('No communities yet', 'Пока нет сообществ'), L('Join one from your city to find partners faster.', 'Вступите в сообщество города, чтобы быстрее находить партнёров.'))}</div>`;
  return { title: L('Communities', 'Сообщества'), sub: pick(city(s.city).name), body, head: 'large', ctxChip: true, tab: 'courts', deskTab: 'communities' };
}
export function communityScreen(ctx, route) {
  const { s } = ctx;
  const c = community(route.id);
  if (!c) return { title: t('not_found'), body: empty('users', t('not_found'), ''), head: 'nav', back: '#/communities' };
  const joined = s.comms.includes(c.id);
  const members = commMembers(c);
  const k = c.club ? club(c.club) : null;
  const tours = allTournaments(c.city, c.sport).filter((x) => x.status !== 'done').slice(0, 2);
  const body = `<section class="comm-hero" style="--h:${c.hue}">
      <span class="comm-ic big" style="--h:${c.hue}">${icon(c.kind === 'club' ? 'roof' : 'users', 30)}</span>
      <h2>${esc(pick(c.name))}</h2>
      <p>${esc(pick(c.desc))}</p>
      <div class="t-facts light"><span>${icon('users', 16)}<b>${tn('n_members', c.count + (joined ? 1 : 0))}</b></span><span>${sportIc(c.sport, 16)}<b>${t(`sp_${c.sport}`)}</b></span><span>${icon('pin', 16)}<b>${pick(city(c.city).name)}</b></span></div>
      <div class="row-btns">
        <button type="button" class="btn ${joined ? 'ghost' : 'primary'}" data-a="comm-toggle" data-id="${c.id}">${icon(joined ? 'logout' : 'plus', 18)}${joined ? L('Leave', 'Выйти') : L('Join community', 'Вступить')}</button>
        <button type="button" class="btn ${joined ? 'primary' : 'ghost'}" data-a="comm-chat" data-id="${c.id}" ${joined ? '' : 'disabled'}>${icon('chat', 18)}${L('Community chat', 'Чат сообщества')}</button>
      </div>
      ${joined ? '' : `<p class="hint light">${icon('lock', 14)} ${L('Join to read and write in the chat.', 'Вступите, чтобы читать и писать в чат.')}</p>`}
    </section>
    <div class="prof-grid">
      <div>
        ${k ? `<a class="mini card-link" href="#/club/${k.id}"><span class="mini-art">${courtArt(c.sport, k.surface, k.id)}</span><span class="mini-main"><b>${esc(k.name)}</b><small>${esc(k.area)} · ${tn('n_courts', k.courts)}</small></span>${icon('right', 18)}</a>` : ''}
        <section class="block">${secHead(L('Upcoming events', 'Ближайшие события'))}
          <div class="mini-list">${tours.map((tr) => `<a class="mini" href="#/tournament/${tr.id}"><span class="comm-ic" style="--h:40">${icon(tr.kind === 'americano' ? 'refresh' : 'trophy', 20)}</span><span class="mini-main"><b>${esc(pick(tr.name))}</b><small>${dayLabel(tr.day)} · ${pick(KIND[tr.kind])}</small></span>${statusPill(tr)}</a>`).join('') || `<p class="muted pad">${L('No events planned', 'Событий не запланировано')}</p>`}</div>
        </section>
      </div>
      <section class="block">${secHead(L('Members', 'Участники'), countPill(members.length))}
        <div class="lb">${members.slice(0, 12).map((p) => `<a class="lrow" href="#/player/${p.id === ME_ID ? 'me' : p.id}"><span class="lr-rank"></span>${avatar(p, 36)}<span class="lr-name"><b>${esc(nameOf(p))}</b><small>${t(tierOf(ratingOf(p, c.sport) ?? 2).key)}</small></span><span></span>${levelBadge(ratingOf(p, c.sport), 'sm')}</a>`).join('')}</div>
      </section>
    </div>`;
  return { title: pick(c.name), body, head: 'nav', back: '#/communities', tab: 'courts', deskTab: 'communities' };
}

// ---------------------------------------------------------------------------
// PREMIUM
// ---------------------------------------------------------------------------
export const PLANS = { month: { price: { THB: 249, PLN: 29, GEL: 19 }, days: 30 }, year: { price: { THB: 1990, PLN: 229, GEL: 149 }, days: 365 } };
export const COFFEE = { s: { price: { THB: 79, PLN: 9, GEL: 6 }, icon: 'cup' }, m: { price: { THB: 159, PLN: 19, GEL: 12 }, icon: 'cup' }, l: { price: { THB: 349, PLN: 39, GEL: 25 }, icon: 'cup' } };
export function premiumScreen(ctx) {
  const { s, ui } = ctx;
  const cur = curOf(s.city);
  const plan = ui.plan || 'year';
  const pm = s.me.premium;
  const feats = [
    ['chart', L('Deep statistics', 'Подробная статистика'), L('Results by opponent and partner, trends and form', 'Результаты по соперникам и партнёрам, тренды и форма')],
    ['versus', L('Unlimited battles', 'Безлимитные батлы'), L('Free plan: 2 active battles at a time', 'Бесплатно: 2 активных батла одновременно')],
    ['bolt', L('Priority on open calls', 'Приоритет в запросах'), L('Your requests show first to organisers', 'Ваши заявки организаторы видят первыми')],
    ['calendar', L('Book 14 days ahead', 'Бронь на 14 дней вперёд'), L('Free plan books up to 10 days ahead', 'Бесплатно: до 10 дней вперёд')],
    ['star', L('Premium badge', 'Значок Премиум'), L('Stand out in ratings and calls', 'Выделяйтесь в рейтингах и запросах')],
  ];
  const monthly = PLANS.year.price[cur] / 12;
  const save = Math.round((1 - PLANS.year.price[cur] / (PLANS.month.price[cur] * 12)) * 100);
  const body = `<section class="prem-hero">
      ${logoMark(56)}
      <h2>Raketo ${t('premium')}</h2>
      <p>${L('More insight, more games, less admin.', 'Больше аналитики, больше игр, меньше рутины.')}</p>
      ${pm ? `<span class="pill premium">${icon('star', 12)} ${L('Active until', 'Активен до')} ${new Date(pm.until).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })}</span>` : ''}
    </section>
    <ul class="feat-list">${feats.map(([ic, a, b]) => `<li><span class="f-ic">${icon(ic, 20)}</span><span><b>${a}</b><small>${b}</small></span>${icon('check', 18, 'ok')}</li>`).join('')}</ul>
    ${pm ? `<section class="block card prem-active"><b>${L('Your plan', 'Ваш план')}: ${pm.plan === 'year' ? L('Yearly', 'Годовой') : L('Monthly', 'Месячный')}</b><p class="muted">${L('Thanks for supporting the app. You can cancel any time.', 'Спасибо за поддержку. Отменить можно в любой момент.')}</p><button type="button" class="btn ghost" data-a="sheet" data-v="confirm-prem-cancel">${L('Cancel Premium', 'Отключить Премиум')}</button></section>`
      : `<div class="plans" role="radiogroup">
      ${['month', 'year'].map((k) => `<button type="button" class="plan${plan === k ? ' on' : ''}" data-a="plan" data-v="${k}" role="radio" aria-checked="${plan === k}">
        ${k === 'year' ? `<span class="pill ok tagline">${L(`Save ${save}%`, `Выгода ${save}%`)}</span>` : ''}
        <span class="radio">${plan === k ? icon('check', 14) : ''}</span>
        <span class="plan-main"><b>${k === 'year' ? L('1 year', '1 год') : L('1 month', '1 месяц')}</b><small>${k === 'year' ? L(`${money(Math.round(monthly), cur)} per month`, `${money(Math.round(monthly), cur)} в месяц`) : L('Billed monthly', 'Оплата каждый месяц')}</small></span>
        <span class="plan-price">${money(PLANS[k].price[cur], cur)}</span>
      </button>`).join('')}
      <button type="button" class="btn primary block lg" data-a="sheet" data-v="buy" data-k="${plan}">${icon('star', 18)}${L('Continue', 'Продолжить')}</button>
      <p class="hint">${icon('shield', 14)} ${L('Concept demo: no real payment is ever taken.', 'Демо-концепт: реальная оплата никогда не списывается.')}</p>
    </div>`}
    <section class="block">
      ${secHead(L('Support with a coffee', 'Поддержать кофе'), '', L('A one-off thank you to the team', 'Разовая благодарность команде'))}
      <div class="coffee">${['s', 'm', 'l'].map((k, i) => `<button type="button" class="coffee-card" data-a="sheet" data-v="coffee" data-k="${k}"><span class="cup c${i}">${icon('cup', 22 + i * 6)}</span><b>${[L('Espresso', 'Эспрессо'), L('Cappuccino', 'Капучино'), L('Coffee for the team', 'Кофе команде')][i]}</b><small>${money(COFFEE[k].price[cur], cur)}</small></button>`).join('')}</div>
      ${s.supported.length ? `<p class="hint">${icon('heart', 14)} ${L(`You supported ${s.supported.length} time(s). Thank you!`, `Вы поддержали ${s.supported.length} раз(а). Спасибо!`)}</p>` : ''}
    </section>`;
  return { title: t('premium'), body, head: 'nav', back: '#/profile', deskTab: 'premium' };
}

// ---------------------------------------------------------------------------
// SEARCH
// ---------------------------------------------------------------------------
export function searchScreen(ctx) {
  const { s, ui } = ctx;
  const q = ui.in.search || '';
  const res = search(q);
  let results = '';
  if (!res) {
    results = `${s.recent.length ? `<section class="block">${secHead(L('Recent', 'Недавние'), `<button type="button" class="link" data-a="clear-recent">${L('Clear', 'Очистить')}</button>`)}<div class="filters wrap">${s.recent.map((r) => chip(esc(r), false, 'search-recent', `data-v="${esc(r)}"`, icon('clock', 14))).join('')}</div></section>` : ''}
      <section class="block">${secHead(L('Try', 'Попробуйте'))}<div class="filters wrap">${['Leon', 'Padel', 'Lagoon', 'Cup', 'Vake'].map((r) => chip(r, false, 'search-recent', `data-v="${r}"`, icon('search', 14))).join('')}</div></section>`;
  } else {
    const n = res.players.length + res.clubs.length + res.tours.length + res.comms.length;
    const sec = (title, items) => (items.length ? `<section class="block">${secHead(title, countPill(items.length))}<div class="mini-list">${items.join('')}</div></section>` : '');
    results = n ? [
      sec(t('players'), res.players.map((p) => `<a class="mini" href="#/player/${p.id}" data-a="search-hit">${avatar(p, 40)}<span class="mini-main"><b>${esc(p.name)}</b><small>${pick(city(p.city).name)} · ${t(`sp_${s.sport}`)}</small></span>${levelBadge(ratingOf(p, s.sport), 'sm')}</a>`)),
      sec(L('Clubs', 'Клубы'), res.clubs.map((c) => `<a class="mini" href="#/club/${c.id}" data-a="search-hit"><span class="mini-art">${courtArt(c.sports[0], c.surface, c.id)}</span><span class="mini-main"><b>${esc(c.name)}</b><small>${esc(c.area)}, ${pick(city(c.city).name)}</small></span></a>`)),
      sec(t('tournaments'), res.tours.map((tr) => `<a class="mini" href="#/tournament/${tr.id}" data-a="search-hit"><span class="comm-ic" style="--h:40">${icon('trophy', 20)}</span><span class="mini-main"><b>${esc(pick(tr.name))}</b><small>${t(`sp_${tr.sport}`)} · ${pick(KIND[tr.kind])}</small></span>${statusPill(tr)}</a>`)),
      sec(L('Communities', 'Сообщества'), res.comms.map((c) => `<a class="mini" href="#/community/${c.id}" data-a="search-hit"><span class="comm-ic" style="--h:${c.hue}">${icon('users', 20)}</span><span class="mini-main"><b>${esc(pick(c.name))}</b><small>${pick(city(c.city).name)} · ${tn('n_members', c.count)}</small></span></a>`)),
    ].join('') : empty('search', L('Nothing found', 'Ничего не найдено'), L('Try a player name, a club or a city area.', 'Попробуйте имя игрока, клуб или район.'));
  }
  const body = `<label class="search big">${icon('search', 20)}<input type="search" data-in="search" data-live="1" data-fk="search" value="${esc(q)}" placeholder="${L('Players, clubs, tournaments', 'Игроки, клубы, турниры')}" aria-label="${L('Search', 'Поиск')}" autocomplete="off" enterkeyhint="search"></label>${results}`;
  return { title: L('Search', 'Поиск'), body, head: 'nav', back: '#/home', autofocus: 'search' };
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS
// ---------------------------------------------------------------------------
export function notificationsList(ctx) {
  const ns = ctx.s.notifications;
  if (!ns.length) return empty('bell', t('no_notifs'), L('New requests, results and messages show up here.', 'Здесь появятся заявки, результаты и сообщения.'));
  const today = ns.filter((n) => Date.now() - n.at < 864e5);
  const older = ns.filter((n) => Date.now() - n.at >= 864e5);
  const row = (n) => `<a class="notif${n.read ? '' : ' unread'}" href="${n.link || '#/notifications'}" data-a="notif" data-id="${n.id}">
    <span class="n-ic">${icon(n.icon, 18)}</span><span class="n-main"><span>${esc(pick(n.text))}</span><small>${timeAgo(n.at)}</small></span>${n.read ? '' : '<i class="n-dot"></i>'}</a>`;
  return `${today.length ? `<h3 class="q">${t('today')}</h3><div class="notifs">${today.map(row).join('')}</div>` : ''}${older.length ? `<h3 class="q">${L('Earlier', 'Ранее')}</h3><div class="notifs">${older.map(row).join('')}</div>` : ''}`;
}
export function notificationsScreen(ctx) {
  const body = `<div class="row-btns end"><button type="button" class="btn ghost sm" data-a="read-all">${icon('check', 16)}${t('mark_all_read')}</button><button type="button" class="btn ghost sm" data-a="clear-notifs">${icon('x', 16)}${L('Clear', 'Очистить')}</button></div>${notificationsList(ctx)}`;
  return { title: t('notifications'), body, head: 'nav', back: '#/home' };
}

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
const NT = [
  ['calls', 'hand', { en: 'Open calls in my city', ru: 'Запросы в моём городе' }], ['applicants', 'users', { en: 'Requests to my matches', ru: 'Заявки на мои матчи' }],
  ['matches', 'calendar', { en: 'Match reminders and invites', ru: 'Напоминания и приглашения' }], ['messages', 'chat', { en: 'Messages', ru: 'Сообщения' }],
  ['rating', 'trending', { en: 'Rating changes and achievements', ru: 'Рейтинг и достижения' }], ['tournaments', 'trophy', { en: 'Tournaments', ru: 'Турниры' }],
  ['battles', 'versus', { en: 'Battles', ru: 'Батлы' }], ['bookings', 'ticket', { en: 'Bookings and payments', ru: 'Брони и оплаты' }], ['community', 'users', { en: 'Community posts', ru: 'Посты сообществ' }],
];
export function settingsScreen(ctx) {
  const { s, ui } = ctx;
  const st = s.settings;
  const row = (k, ic, label, sub) => `<div class="set-row">${icon(ic, 20)}<span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${toggle(st[k], 'setting', `data-k="${k}"`, label)}</div>`;
  const body = `<div class="settings">
    <a class="me-card" href="#/profile">${avatar(player(ME_ID), 56)}<span><b>${esc(s.me.name)}</b><small>${pick(city(s.me.city).name)}${s.me.premium ? ` · ${t('premium')}` : ''}</small></span>${icon('right', 18)}</a>
    <h3 class="set-h">${t('appearance')}</h3>
    <div class="card set-card">
      <div class="set-row wrap">${icon('moon', 20)}<span><b>${t('theme')}</b></span>${seg('set-theme', [{ v: 'light', label: t('light'), icon: 'sun' }, { v: 'dark', label: t('dark'), icon: 'moon' }, { v: 'system', label: L('System', 'Система'), icon: 'monitor' }], s.theme, 'set-theme', 'sm')}</div>
      <div class="set-row wrap">${icon('globe', 20)}<span><b>${t('language')}</b><small>${t('lang_sub')}</small></span>${seg('set-lang', [{ v: 'en', label: 'English' }, { v: 'ru', label: 'Русский' }], s.lang, 'set-lang', 'sm')}</div>
    </div>
    <h3 class="set-h">${L('Push notifications', 'Push-уведомления')}</h3>
    <div class="card set-card">${NT.map(([k, ic, l]) => row(k, ic, pick(l))).join('')}</div>
    <h3 class="set-h">${t('match_tools')}</h3>
    <div class="card set-card">${row('liveActivity', 'bolt', t('live_activity'), t('live_activity_sub'))}${row('watch', 'watch', t('watch_score'), t('watch_score_sub'))}</div>
    <h3 class="set-h">${L('Privacy', 'Приватность')}</h3>
    <div class="card set-card">
      <div class="set-row wrap">${icon('eye', 20)}<span><b>${L('Who can see my profile', 'Кто видит профиль')}</b></span>${seg('vis', Object.entries(VIS).map(([v, l]) => ({ v, label: pick(l).split(' ')[0] === 'Players' ? L('Partners', 'Партнёры') : pick(l) })), s.me.privacy.visibility, 'privacy', 'sm', 'data-k="visibility"')}</div>
      <div class="set-row">${icon('trending', 20)}<span><b>${L('Show my rating', 'Показывать рейтинг')}</b><small>${L('In leaderboards and calls', 'В рейтингах и запросах')}</small></span>${toggle(s.me.privacy.showRating, 'privacy', 'data-k="showRating"', 'rating')}</div>
      <div class="set-row">${icon('search', 20)}<span><b>${L('Find me in search', 'Находить меня в поиске')}</b></span>${toggle(s.me.privacy.searchable, 'privacy', 'data-k="searchable"', 'search')}</div>
      <div class="set-row">${icon('user', 20)}<span><b>${L('Show when I am online', 'Показывать, что я в сети')}</b></span>${toggle(s.me.privacy.showOnline, 'privacy', 'data-k="showOnline"', 'online')}</div>
    </div>
    <h3 class="set-h">${L('Linked messengers', 'Привязанные мессенджеры')}</h3>
    <div class="card set-card">${['tg', 'wa', 'viber'].map((k) => `<div class="set-row">${icon(MSG[k].icon, 20)}<span><b>${MSG[k].name}</b><small>${s.me.links[k] ? t('connected') : t('not_connected')}</small></span>${toggle(s.me.links[k], 'link-toggle', `data-k="${k}"`, MSG[k].name)}</div>`).join('')}</div>
    <h3 class="set-h">${t('premium')}</h3>
    <a class="card set-card set-link" href="#/premium">${icon('star', 20)}<span><b>Raketo ${t('premium')}</b><small>${s.me.premium ? L('Active', 'Активен') : L('Deep stats, unlimited battles and more', 'Подробная статистика, безлимитные батлы и другое')}</small></span>${icon('right', 18)}</a>
    <h3 class="set-h">${t('demo')}</h3>
    <div class="card set-card"><div class="set-row">${icon('refresh', 20)}<span><b>${t('reset_demo')}</b><small>${L('Restore the demo data and show the welcome screens again', 'Вернуть демо-данные и снова показать приветствие')}</small></span><button type="button" class="btn sm ghost" data-a="sheet" data-v="confirm-reset">${t('reset')}</button></div></div>
    <h3 class="set-h">${L('About', 'О приложении')}</h3>
    <div class="card set-card about">${logoMark(40)}<span><b>Raketo · ${L('redesign concept', 'концепт редизайна')}</b><small>${L('Concept by an independent designer, not the official app. All people, clubs and events are fictional. Data stays on this device.', 'Концепт независимого дизайнера, не официальное приложение. Все люди, клубы и события вымышлены. Данные хранятся только на этом устройстве.')}</small><small class="muted">v4.0 · ${L('build', 'сборка')} 2026.12</small></span></div>
  </div>`;
  return { title: t('settings'), body, head: 'nav', back: '#/profile', deskTab: 'settings' };
}

// ---------------------------------------------------------------------------
export const handlers = (app) => {
  const { ui } = app;
  return {
    'tour-filter'(el) { ui.tf = el.dataset.v; app.render(); },
    'tour-season'(el) { ui.tSeason = Number(el.dataset.v); ui.tTab = null; app.render(); },
    'tour-div'(el) { ui.tDiv = Number(el.dataset.v); app.render(); },
    'tour-tab'(el) { ui.tTab = el.dataset.v; app.render(); },
    register(el) { const r = act.toggleRegister(el.dataset.id); app.toast(r ? t('registered_toast') : t('unregistered')); },
    'tour-draw'(el) { act.drawTournament(el.dataset.id); app.toast(L('Draw done. Good luck!', 'Жеребьёвка проведена. Удачи!')); },
    'tour-play'(el) { act.playTournament(el.dataset.id); app.toast(L('Results simulated', 'Результаты сыграны')); },
    'msg-kind'(el) { ui.msgKind = el.dataset.v; app.render(); },
    'prof-sport'(el) { ui.profSport = el.dataset.v; app.render(); },
    'arch-all'() { ui.archAll = !ui.archAll; app.render(); },
    'stats-sport'(el) { ui.statSport = el.dataset.v; app.render(); },
    'ach-tab'(el) { ui.achTab = el.dataset.v; app.render(); },
    'battle-answer'(el) { act.answerBattle(el.dataset.id, el.dataset.v === '1'); app.toast(el.dataset.v === '1' ? L('Battle accepted. Game on!', 'Батл принят. Вперёд!') : L('Challenge declined', 'Вызов отклонён')); },
    'comm-tab'(el) { ui.commTab = el.dataset.v; app.render(); },
    'comm-toggle'(el) { const j = act.toggleComm(el.dataset.id); app.toast(j ? L('Welcome to the community!', 'Добро пожаловать в сообщество!') : L('You left the community', 'Вы вышли из сообщества')); },
    'comm-chat'(el) { const id = act.commChat(el.dataset.id); app.go(`#/chat/${id}`); },
    plan(el) { ui.plan = el.dataset.v; app.render(); },
    'set-theme'(el) { act.setTheme(el.dataset.v); },
    'set-lang'(el) { act.setLang(el.dataset.v); },
    setting(el) { act.toggleSetting(el.dataset.k); },
    privacy(el) { const k = el.dataset.k; if (k === 'visibility') act.setPrivacy(k, el.dataset.v); else act.setPrivacy(k, !store.s.me.privacy[k]); },
    'link-toggle'(el) { act.toggleLink(el.dataset.k); },
    notif(el) { act.readNotif(el.dataset.id); app.closePanels(); return 'nav'; },
    'read-all'() { act.readAllNotifs(); },
    'clear-notifs'() { act.clearNotifs(); },
    'search-recent'(el) { ui.in.search = el.dataset.v; app.render(); app.focusLater('search'); },
    'search-hit'() { if ((ui.in.search || '').trim()) act.addRecent(ui.in.search.trim()); return 'nav'; },
    'clear-recent'() { act.clearRecent(); },
    'h2h-with'(el) { ui.h2hA = ME_ID; ui.h2hB = el.dataset.id; ui.rbTab = 'h2h'; return 'nav'; },
  };
};
