// Concept F · Noir. Tournaments, communities, messages, notifications and global search.
import { ME_ID, COMMUNITIES, isoDay, cityPlayers } from '../../core/data.js';
import {
  store, act, player, club, city, community, ratingOf, allTournaments, tournament, tournamentDraw, commMembers, search,
} from '../../core/store.js';
import { t, L, pick, dayLabel, dayParts, timeAgo, money, tn, locale } from '../../core/i18n.js';
import { icon, avatar, avatarStack, esc, seg, chip, stepper, row, empty, pill, secHead, fmtR3, tierName, sportName, shortName, nameOf, cityName, curOf, clubArt, sportItems, sportIc } from './ui.js';

// compact time for list rows: 12 min, 3 h, 2 d, then a date
function timeTiny(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60e3));
  if (m < 1) return L('now', 'сейчас');
  if (m < 60) return L(`${m} min`, `${m} мин`);
  const h = Math.round(m / 60);
  if (h < 24) return L(`${h} h`, `${h} ч`);
  const d = Math.round(h / 24);
  if (d > 6) return new Date(ts).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  return L(`${d} d`, `${d} д`);
}

// ---------------------------------------------------------------------------
// TOURNAMENTS
// ---------------------------------------------------------------------------
const KIND = { league: { en: 'League', ru: 'Лига' }, playoff: { en: 'Playoff', ru: 'Плей-офф' }, groups: { en: 'Groups and playoff', ru: 'Группы и плей-офф' }, americano: { en: 'Americano', ru: 'Американо' } };
const KIND_IC = { league: 'trophy', playoff: 'medal', groups: 'grid', americano: 'refresh' };
const feeText = (tr, cur) => (tr.fee ? money(tr.feeAbs ? tr.fee : tr.fee * (cur === 'THB' ? 400 : cur === 'PLN' ? 50 : 25), cur) : L('Free entry', 'Бесплатно'));
const statusPill = (tr) => (tr.status === 'live' ? pill(L('In play', 'Идёт'), 'pill-green') : tr.status === 'done' ? pill(L('Finished', 'Завершён')) : pill(t('reg_open'), 'pill-gold'));
const statusShort = (tr) => (tr.status === 'live' ? pill(L('In play', 'Идёт'), 'pill-green') : tr.status === 'done' ? pill(L('Finished', 'Завершён')) : pill(L('Open', 'Набор'), 'pill-gold'));
const dates = (tr) => `${esc(dayLabel(tr.day))}${tr.endDay && tr.endDay !== tr.day ? ` – ${esc(dayLabel(tr.endDay))}` : ''}`;

export function tournamentsScreen(ctx) {
  const { s, ui } = ctx;
  const cur = curOf(s.city);
  const f = ui.tf || 'all';
  let ts = allTournaments();
  if (f !== 'all') ts = ts.filter((tr) => tr.status === f);
  const body = `<div class="chips scroll" data-sk="tf">${[['all', t('all')], ['registration', t('reg_open')], ['live', L('In play', 'Идут')], ['done', L('Finished', 'Завершённые')]].map(([v, l]) => chip(l, f === v, 'tour-filter', `data-v="${v}"`)).join('')}</div>
    ${ts.length ? `<div class="card list">${ts.map((tr) => {
      const reg = s.registered.includes(tr.id);
      const count = tr.players + (reg && !tr.mine ? 1 : 0);
      return row({ href: `#/tournament/${tr.id}`, lead: `<span class="round-ic">${icon(KIND_IC[tr.kind], 22)}</span>`, title: esc(pick(tr.name)), sub: `${reg ? `${tr.mine ? L('Organiser', 'Организатор') : t('registered')} · ` : ''}${dates(tr)} · ${pick(KIND[tr.kind])}${tr.cap ? ` · <span class="num">${count}/${tr.cap}</span>` : ''}`, trail: statusShort(tr), chev: false });
    }).join('')}</div>` : `<div class="card">${empty('trophy', L('Nothing here yet', 'Пока пусто'), L('Try another filter or create your own tournament.', 'Смените фильтр или создайте свой турнир.'))}</div>`}`;
  return { tab: 'tournaments', title: t('tournaments'), sub: `${cityName(s.city)} · ${sportName(s.sport)}`, tools: `<button type="button" class="btn btn-primary btn-sm" data-a="tour-create">${icon('plus', 18)}${L('Create', 'Создать')}</button>`, back: ctx.tablet || ctx.desk ? null : '#/profile', body: `${body}<button type="button" class="link-row" style="background:none;border:0;cursor:pointer" data-a="sheet" data-v="context">${icon('pin', 18)}${esc(cityName(s.city))} · ${sportName(s.sport)}${icon('right', 16)}</button>` };
}

function brBox(m, sport) {
  const r = (p, side) => {
    if (!p) return `<div class="br-p tbd"><span>${t('tbd')}</span></div>`;
    const won = m.w === side;
    return `<div class="br-p${won ? ' w' : ''}${p.id === ME_ID ? ' me' : ''}"><span class="br-n">${esc(shortName(p))}</span><span class="br-s num">${m.sets ? m.sets.map((x, i) => (m.stb && i === m.sets.length - 1 ? `[${x[side]}]` : x[side])).join(' ') : `<small>${fmtR3(ratingOf(p, sport))}</small>`}</span></div>`;
  };
  return `<div class="br-box">${r(m.a, 0)}${r(m.b, 1)}</div>`;
}
function bracketHtml(ko, sport) {
  const R = ko.rounds.length;
  const label = (ri) => { const left = R - ri; return left === 1 ? t('final') : left === 2 ? t('semis') : L('Quarter-finals', 'Четвертьфиналы'); };
  const f = ko.rounds[R - 1][0];
  const champ = f.w != null ? (f.w === 0 ? f.a : f.b) : null;
  return `<div class="bracket" data-sk="bracket">${ko.rounds.map((ms, ri) => `<div class="br-col"><h4>${label(ri)}</h4><div class="br-list">${ms.map((m) => brBox(m, sport)).join('')}</div></div>`).join('')}
    <div class="br-col"><h4>${t('champion')}</h4><div class="br-list"><div class="champ">${icon('trophy', 24)}<b>${champ ? esc(champ.name) : t('tbd')}</b></div>${ko.third ? `<p class="muted small">${t('third_place')}</p>${brBox(ko.third, sport)}` : ''}</div></div></div>`;
}
function tableHtml(rows, promote = 0) {
  return `<div class="card list ltable">${rows.map((r, i) => `<a class="row${r.p.id === ME_ID ? ' me' : ''}" href="#/player/${r.p.id === ME_ID ? 'me' : r.p.id}"><span class="rank num${i < promote ? ' up' : ''}">${i + 1}</span>${avatar(r.p, 36)}<span class="row-main"><b>${esc(nameOf(r.p))}</b><small class="num">${L(`${r.w}–${r.l} · sets ${r.sw}–${r.sl}`, `${r.w}–${r.l} · сеты ${r.sw}–${r.sl}`)}</small></span><b class="num pts">${r.pts}</b></a>`).join('')}</div>${promote ? `<p class="hint">${L(`Top ${promote} go through to the playoffs.`, `Первые ${promote} выходят в плей-офф.`)}</p>` : ''}`;
}
export function tournamentScreen(ctx, route) {
  const { s, ui } = ctx;
  const tr = tournament(route.id);
  if (!tr) return { title: t('not_found'), back: '#/tournaments', tab: 'tournaments', body: `<div class="card">${empty('trophy', t('not_found'), L('This tournament is in another city or sport.', 'Турнир в другом городе или виде спорта.'))}</div>` };
  const cur = curOf(tr.city);
  const reg = s.registered.includes(tr.id);
  const count = tr.players + (reg && !tr.mine ? 1 : 0);
  let main = '';
  if (tr.kind === 'league') {
    const si = Math.min(ui.tSeason || 0, tr.seasons.length - 1);
    const season = tr.seasons[si];
    const di = Math.min(ui.tDiv || 0, season.divisions.length - 1);
    const dv = season.divisions[di];
    const tab = ui.tTab || 'playoff';
    main = `<div class="t-ctl">${seg(tr.seasons.map((x, i) => ({ v: i, label: pick(x.name) })), si, 'tour-season', '', 'compact')}</div>
      <div class="chips scroll mt" data-sk="tdiv">${season.divisions.map((d, i) => chip(`${t('division')} ${d.name}`, i === di, 'tour-div', `data-v="${i}"`)).join('')}</div>
      <div class="sec-head"><h2>${t('division')} ${esc(dv.name)}</h2>${seg([{ v: 'playoff', label: t('playoffs') }, { v: 'table', label: L('Table', 'Таблица') }], tab, 'tour-tab', '', 'compact')}</div>
      <div class="sec first" style="margin-top:0">${tab === 'table' ? tableHtml(dv.table, 4) : bracketHtml(dv.playoff, tr.sport)}</div>`;
  } else if (tr.kind === 'playoff' && tr.bracket) {
    main = bracketHtml(tr.bracket, tr.sport);
  } else {
    const draw = tournamentDraw(tr);
    if (draw) {
      if (draw.kind === 'playoff') main = bracketHtml(draw.bracket, tr.sport);
      else if (draw.kind === 'groups') main = `${draw.groups.map((g) => `<section class="sec first">${secHead(`${L('Group', 'Группа')} ${g.name}`)}${tableHtml(g.table, 2)}</section>`).join('')}<section class="sec">${secHead(t('playoffs'))}${bracketHtml(draw.bracket, tr.sport)}</section>`;
      else if (draw.kind === 'league') main = tableHtml(draw.groups[0].table, 0);
      else main = `<div class="card list">${row({ href: `#/americano/${draw.americano}`, lead: `<span class="round-ic">${icon('refresh', 22)}</span>`, title: L('Open the Americano board', 'Открыть доску Американо'), sub: L('Rounds, points and the table', 'Раунды, очки и таблица') })}</div>`;
    } else {
      const sample = cityPlayers(tr.city).filter((p) => p.ratings[tr.sport] != null).map((p) => player(p.id)).slice(0, Math.min(10, Math.max(0, count - (reg ? 1 : 0))));
      const list = (reg ? [player(ME_ID)] : []).concat(sample).slice(0, 10);
      main = `<section class="sec first">${secHead(L('Registered players', 'Записались'))}<div class="card"><div class="people wrap">${list.map((p) => `<a class="person-b" href="#/player/${p.id === ME_ID ? 'me' : p.id}">${avatar(p, 48)}<span>${esc(shortName(p))}</span></a>`).join('') || `<p class="muted">${L('Nobody yet', 'Пока никого')}</p>`}</div>
        <p class="hint">${tr.kind === 'groups' ? L('Groups of four. The top two of each group go to the playoffs. The draw happens when registration closes.', 'Группы по четыре, двое лучших выходят в плей-офф. Жеребьёвка после закрытия регистрации.') : tr.kind === 'americano' ? L('Partners change every round. Points add up to one table.', 'Партнёры меняются каждый раунд. Очки идут в общую таблицу.') : tr.kind === 'league' ? L('Everyone plays everyone in their division.', 'Каждый играет с каждым в своём дивизионе.') : L('Single elimination, seeded by rating.', 'На выбывание, посев по рейтингу.')}</p></div></section>`;
    }
  }
  let action = '';
  if (tr.status === 'registration' && !tr.mine) action = `<button type="button" class="btn ${reg ? 'btn-secondary' : 'btn-primary'} btn-lg block" data-a="register" data-id="${tr.id}" aria-pressed="${reg}">${reg ? `${icon('check', 20)}${L('Registered · cancel', 'Вы записаны · отменить')}` : `${t('register')} · ${feeText(tr, cur)}`}</button>`;
  if (tr.mine && tr.status === 'registration') action = `<button type="button" class="btn btn-primary btn-lg block" data-a="tour-draw" data-id="${tr.id}">${L('Close registration and draw', 'Закрыть регистрацию и провести жеребьёвку')}</button>`;
  if (tr.mine && tr.status === 'live' && tr.kind !== 'americano') action = `<button type="button" class="btn btn-primary btn-lg block" data-a="tour-play" data-id="${tr.id}">${L('Play out results (demo)', 'Сыграть результаты (демо)')}</button>`;
  const body = `<section class="hero t-hero">
      <div class="t-top">${statusPill(tr)}<span class="muted">${sportName(tr.sport)} · ${cityName(tr.city)}</span></div>
      <h2 class="display t-name">${esc(pick(tr.name))}</h2>
      <div class="facts">
        <span><small>${t('format')}</small><b>${pick(KIND[tr.kind])}</b></span>
        <span><small>${L('Dates', 'Даты')}</small><b>${dates(tr)}</b></span>
        <span><small>${t('players')}</small><b class="num">${count}${tr.cap ? ` / ${tr.cap}` : ''}</b></span>
        <span><small>${t('entry_fee')}</small><b class="num">${feeText(tr, cur)}</b></span>
      </div>
      ${tr.divisions && tr.kind !== 'league' ? `<p class="muted">${tr.divisions.map((d) => `${t('division')} ${d}`).join(', ')}</p>` : ''}
    </section>
    ${action ? `<div class="sec">${action}</div>` : ''}
    <div class="sec">${main}</div>
    ${tr.mine ? `<button type="button" class="btn btn-text danger block mt" data-a="sheet" data-v="confirm" data-k="tour-delete" data-id="${tr.id}">${L('Delete tournament', 'Удалить турнир')}</button>` : ''}`;
  return { title: ctx.tablet || ctx.desk ? esc(pick(tr.name)) : L('Tournament', 'Турнир'), back: '#/tournaments', tab: 'tournaments', body };
}

// ---------------------------------------------------------------------------
// COMMUNITY
// ---------------------------------------------------------------------------
const commIc = (cm, size = 44) => `<span class="comm-ic" style="--h:${cm.hue};--sz:${size}px">${icon(cm.kind === 'club' ? 'court' : 'users', Math.round(size * 0.45))}</span>`;
export function communityScreen(ctx, route) {
  const { s } = ctx;
  if (route.id) {
    const cm = community(route.id);
    if (!cm) return { title: t('not_found'), back: '#/community', tab: 'community', body: '' };
    const joined = s.comms.includes(cm.id);
    const members = commMembers(cm);
    const body = `<section class="profile-head">${commIc(cm, 72)}<h2 class="display">${esc(pick(cm.name))}</h2><p class="muted">${sportName(cm.sport)} · ${cityName(cm.city)} · ${tn('n_members', cm.count + (joined ? 1 : 0))}</p></section>
      <p class="lead center" style="margin:12px 0 20px">${esc(pick(cm.desc))}</p>
      <div class="btn-row"><button type="button" class="btn ${joined ? 'btn-secondary' : 'btn-primary'}" data-a="comm-join" data-id="${cm.id}">${joined ? L('Leave', 'Выйти') : L('Join', 'Вступить')}</button>
        <button type="button" class="btn btn-secondary" data-a="comm-chat" data-id="${cm.id}">${L('Community chat', 'Чат сообщества')}</button></div>
      <section class="sec">${secHead(L('Members', 'Участники'))}<div class="card list">${members.slice(0, 8).map((p) => row({ href: `#/player/${p.id === ME_ID ? 'me' : p.id}`, lead: avatar(p, 40), title: esc(nameOf(p)), sub: `<span class="num">${fmtR3(ratingOf(p, cm.sport))}</span> · ${tierName(ratingOf(p, cm.sport))}` })).join('')}</div></section>`;
    return { title: L('Group', 'Группа'), back: '#/community', tab: 'community', body };
  }
  const list = COMMUNITIES.filter((c) => c.city === s.city).sort((a, b) => (s.comms.includes(b.id) ? 1 : 0) - (s.comms.includes(a.id) ? 1 : 0));
  const others = COMMUNITIES.filter((c) => c.city !== s.city);
  const r = (cm) => row({ href: `#/community/${cm.id}`, lead: commIc(cm), title: esc(pick(cm.name)), sub: `${sportName(cm.sport)} · ${tn('n_members', cm.count + (s.comms.includes(cm.id) ? 1 : 0))}`, trail: s.comms.includes(cm.id) ? `<span class="joined-mark" role="img" aria-label="${L('Joined', 'Вы в группе')}">${icon('check', 18)}</span>` : '', chev: !s.comms.includes(cm.id) });
  const body = `<section class="sec first">${secHead(L(`In ${cityName(s.city)}`, `${cityName(s.city)}`))}<div class="card list">${list.map(r).join('') || `<p class="pad muted">${L('No groups yet', 'Групп пока нет')}</p>`}</div></section>
    <section class="sec">${secHead(L('Other cities', 'Другие города'))}<div class="card list">${others.slice(0, 4).map(r).join('')}</div></section>`;
  return { title: L('Community', 'Сообщества'), sub: L('Groups in your city and clubs.', 'Группы города и клубов.'), back: ctx.tablet || ctx.desk ? null : '#/profile', tab: 'community', body };
}

// ---------------------------------------------------------------------------
// MESSAGES
// ---------------------------------------------------------------------------
export function chatMeta(c) {
  if (c.kind === 'community') { const cm = community(c.comm); return { name: pick(cm.name), av: commIc(cm, 44), sub: tn('n_members', cm.count) }; }
  if (c.kind === 'club') { const k = club(c.club); return { name: k.name, av: `<span class="round-ic lg">${icon('court', 20)}</span>`, sub: t('club_chat') }; }
  if (c.kind === 'match') {
    const m = store.s.matches.find((x) => x.id === c.match);
    const ids = m ? m.teams.flat().filter((x) => x && x !== ME_ID) : [];
    return { name: m ? `${sportName(m.sport)} · ${dayLabel(m.day)}, ${m.time}` : L('Match chat', 'Чат матча'), av: `<span class="round-ic lg">${icon('calendar', 20)}</span>`, sub: ids.map((id) => shortName(player(id))).join(', ') || L('Match chat', 'Чат матча') };
  }
  const p = player(c.with);
  return { name: p.name, av: avatar(p, 44), sub: t('online') };
}
const KINDS = () => [['all', t('all')], ['direct', L('Direct', 'Личные')], ['match', L('Matches', 'Матчи')], ['community', L('Groups', 'Группы')], ['club', L('Clubs', 'Клубы')]];
function chatList(ctx, activeId) {
  const { s, ui } = ctx;
  const q = (ui.in.chatQ || '').toLowerCase();
  const kf = ui.msgKind || 'all';
  const chats = s.chats.map((c) => ({ c, m: chatMeta(c), last: c.msgs[c.msgs.length - 1] }))
    .filter((x) => (kf === 'all' || x.c.kind === kf) && (!q || x.m.name.toLowerCase().includes(q)))
    .sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0));
  return `<label class="search">${icon('search', 20)}<input class="input bare" type="search" data-fk="chatq" data-in="chatQ" data-live="1" value="${esc(ui.in.chatQ || '')}" placeholder="${t('search_chats')}" aria-label="${t('search_chats')}"></label>
    <div class="chips scroll" data-sk="msgf">${KINDS().map(([v, l]) => chip(l, kf === v, 'msg-kind', `data-v="${v}"`)).join('')}</div>
    <div class="card list chats">${chats.map(({ c, m, last }) => `<a class="row chat-row${activeId === c.id ? ' on' : ''}" href="#/chat/${c.id}">${m.av}<span class="row-main"><b>${esc(m.name)}</b><small>${last ? esc((last.by === ME_ID ? `${t('you')}: ` : '') + pick(last.text)) : ''}</small></span><span class="row-trail chat-side"><small>${last ? timeTiny(last.at) : ''}</small>${c.unread ? `<span class="badge num">${c.unread}</span>` : ''}</span></a>`).join('') || `<p class="pad muted">${L('No chats here', 'Здесь нет чатов')}</p>`}</div>`;
}
function isoOf(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function thread(ctx, chatId) {
  const { s, ui } = ctx;
  const c = s.chats.find((x) => x.id === chatId);
  if (!c) return `<div class="card">${empty('chat', L('Choose a chat', 'Выберите чат'))}</div>`;
  const meta = chatMeta(c);
  let lastDay = '';
  const bubbles = c.msgs.map((msg) => {
    const d = new Date(msg.at);
    let sep = '';
    if (d.toDateString() !== lastDay) { lastDay = d.toDateString(); sep = `<div class="day-sep"><span>${esc(dayLabel(isoOf(d)))}</span></div>`; }
    if (msg.by === 'system') return `${sep}<p class="sys-msg">${esc(pick(msg.text))}</p>`;
    const mine = msg.by === ME_ID;
    const who = !mine && c.kind !== 'direct' && msg.by !== 'club' ? player(msg.by) : null;
    return `${sep}<div class="bubble-row${mine ? ' mine' : ''}">${who ? avatar(who, 32) : ''}<div class="bubble">${who ? `<small class="bub-name">${esc(who.name)}</small>` : ''}<span>${esc(pick(msg.text))}</span><time class="num">${d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</time></div></div>`;
  }).join('');
  const typing = s.typing === c.id ? `<div class="bubble-row"><div class="bubble typing" aria-label="${L('typing', 'печатает')}"><i></i><i></i><i></i></div></div>` : '';
  return `<div class="thread">
    <div class="thread-head">${meta.av}<span class="row-main"><b>${esc(meta.name)}</b><small>${esc(meta.sub)}</small></span></div>
    <div class="msgs" data-sk="msgs-${c.id}">${bubbles}${typing}</div>
    <form class="composer" data-a="send-msg" data-id="${c.id}"><input class="input" type="text" data-fk="msg-${c.id}" data-in="msg" value="${esc(ui.in.msg || '')}" placeholder="${t('type_message')}" aria-label="${t('type_message')}" autocomplete="off" enterkeyhint="send"><button type="submit" class="icon-btn filled" aria-label="${t('send')}">${icon('send', 20)}</button></form>
  </div>`;
}
export function messagesScreen(ctx) {
  const { s, desk } = ctx;
  if (desk) {
    const first = s.chats.slice().sort((a, b) => (b.msgs[b.msgs.length - 1]?.at || 0) - (a.msgs[a.msgs.length - 1]?.at || 0))[0];
    return { tab: 'messages', title: t('messages'), wide: true, body: `<div class="two-pane"><div class="pane-list">${chatList(ctx, first && first.id)}</div><div class="pane-thread card">${first ? thread(ctx, first.id) : ''}</div></div>` };
  }
  return { tab: 'messages', title: t('messages'), back: ctx.tablet ? null : '#/home', body: chatList(ctx, null) };
}
export function chatScreen(ctx, route) {
  const { s, desk } = ctx;
  const c = s.chats.find((x) => x.id === route.id);
  if (c && c.unread) setTimeout(() => act.readChat(c.id), 400);
  const meta = c ? chatMeta(c) : { name: t('messages') };
  if (desk) return { tab: 'messages', title: t('messages'), wide: true, body: `<div class="two-pane"><div class="pane-list">${chatList(ctx, route.id)}</div><div class="pane-thread card">${thread(ctx, route.id)}</div></div>` };
  return { tab: 'messages', title: esc(meta.name), back: '#/messages', cls: 'chat-mode', body: thread(ctx, route.id) };
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS, SEARCH
// ---------------------------------------------------------------------------
const NI = { hand: 'hand', chat: 'chat', versus: 'versus', trending: 'trending', trophy: 'trophy', award: 'award', check: 'check', calendar: 'calendar', refresh: 'refresh', x: 'x', wallet: 'wallet', star: 'crown' };
export function notificationsScreen(ctx) {
  const { s } = ctx;
  const list = s.notifications;
  const fresh = list.filter((n) => Date.now() - n.at < 864e5);
  const older = list.filter((n) => !fresh.includes(n));
  const r = (n) => `<button type="button" class="row notif${n.read ? '' : ' unread'}" data-a="open-notif" data-id="${n.id}" data-v="${esc(n.link || '')}"><span class="round-ic">${icon(NI[n.icon] || 'bell', 22)}</span><span class="row-main"><b>${esc(pick(n.text))}</b><small>${timeAgo(n.at)}</small></span>${n.read ? '' : `<span class="unread-dot" aria-label="${L('Unread', 'Не прочитано')}"></span>`}</button>`;
  const body = list.length ? `${fresh.length ? `<section class="sec first">${secHead(L('Today', 'Сегодня'))}<div class="card list">${fresh.map(r).join('')}</div></section>` : ''}
    ${older.length ? `<section class="sec">${secHead(L('Earlier', 'Ранее'))}<div class="card list">${older.map(r).join('')}</div></section>` : ''}
    <a class="link-row" href="#/settings">${icon('gear', 18)}${L('Notification settings', 'Настройки уведомлений')}</a>`
    : `<div class="card">${empty('bell', t('no_notifs'))}</div>`;
  return { title: t('notifications'), back: '#/home', tools: list.some((n) => !n.read) ? `<button type="button" class="btn btn-text btn-sm" data-a="read-all">${t('mark_all_read')}</button>` : '', body };
}
export function searchScreen(ctx) {
  const { s, ui } = ctx;
  const q = ui.in.gq || '';
  const res = search(q);
  let results = '';
  if (res) {
    const sec = (title, items) => (items.length ? `<section class="sec">${secHead(title)}<div class="card list">${items.join('')}</div></section>` : '');
    results = sec(t('players'), res.players.slice(0, 6).map((p) => row({ href: `#/player/${p.id}`, lead: avatar(p, 40), title: esc(p.name), sub: `${cityName(p.city)} · <span class="num">${fmtR3(ratingOf(p, 'tennis'))}</span>` })))
      + sec(L('Clubs', 'Клубы'), res.clubs.slice(0, 5).map((c) => row({ href: `#/club/${c.id}`, lead: `<span class="round-ic">${icon('court', 22)}</span>`, title: esc(c.name), sub: `${esc(c.area)} · ${cityName(c.city)}` })))
      + sec(t('tournaments'), res.tours.slice(0, 5).map((tr) => row({ href: `#/tournament/${tr.id}`, lead: `<span class="round-ic">${icon(KIND_IC[tr.kind], 22)}</span>`, title: esc(pick(tr.name)), sub: `${sportName(tr.sport)} · ${dates(tr)}` })))
      + sec(L('Communities', 'Сообщества'), res.comms.slice(0, 5).map((cm) => row({ href: `#/community/${cm.id}`, lead: commIc(cm, 40), title: esc(pick(cm.name)), sub: cityName(cm.city) })));
    if (!results) results = `<div class="card mt">${empty('search', t('not_found'), L('Try a name, a club or an area.', 'Попробуйте имя, клуб или район.'))}</div>`;
  } else if (s.recent.length) {
    results = `<section class="sec">${secHead(L('Recent', 'Недавние'))}<div class="chips">${s.recent.map((x) => chip(x, false, 'recent-q', `data-v="${esc(x)}"`)).join('')}</div><button type="button" class="btn btn-text btn-sm" data-a="recent-clear">${L('Clear', 'Очистить')}</button></section>`;
  } else results = `<p class="hint center">${L('Search players, clubs, tournaments and groups.', 'Ищите игроков, клубы, турниры и группы.')}</p>`;
  return {
    title: L('Search', 'Поиск'), back: '#/home',
    body: `<form class="search big" data-a="gsearch">${icon('search', 22)}<input class="input bare" type="search" data-fk="gq" data-in="gq" data-live="1" value="${esc(q)}" placeholder="${L('Players, clubs, tournaments', 'Игроки, клубы, турниры')}" aria-label="${L('Search', 'Поиск')}" enterkeyhint="search"></form>${results}`,
  };
}

// ---------------------------------------------------------------------------
// CREATE TOURNAMENT
// ---------------------------------------------------------------------------
const FEE_STEP = { THB: 100, PLN: 10, GEL: 5 };
function tourCreateSheet(ctx, sh) {
  const { s } = ctx;
  const d = sh.draft;
  const cur = curOf(s.city);
  const days = Array.from({ length: 21 }, (_, i) => isoDay(i + 1));
  const caps = d.kind === 'americano' ? [8, 12, 16] : d.kind === 'league' ? [6, 8, 12] : [8, 16, 32];
  const lens = d.kind === 'league' ? [14, 30, 60] : d.kind === 'americano' ? [1] : [1, 2, 7];
  const ok = d.name.trim().length >= 3;
  const kinds = ['playoff', 'groups', 'league', 'americano'].filter((k) => k !== 'americano' || d.sport === 'padel');
  const subs = { playoff: L('Single elimination', 'На выбывание'), groups: L('Groups, then knockout', 'Группы, затем плей-офф'), league: L('Everyone plays everyone', 'Каждый с каждым'), americano: L('Rotating partners, one evening', 'Смена партнёров, один вечер') };
  return {
    title: L('New tournament', 'Новый турнир'), size: 'lg',
    body: `<label class="field"><span class="label">${L('Name', 'Название')}</span><input class="input" type="text" data-fk="tc-name" data-in="d:name" data-live="1" value="${esc(d.name)}" maxlength="48"></label>
      ${ok ? '' : `<p class="err">${icon('info', 18)}${L('At least 3 characters', 'Минимум 3 символа')}</p>`}
      <div class="field"><span class="label">${t('sport')}</span>${seg(sportItems(), d.sport, 'tc-set', 'data-k="sport"', 'full')}</div>
      <div class="field"><span class="label">${t('format')}</span><div class="opts">${kinds.map((k) => `<button type="button" class="opt${d.kind === k ? ' on' : ''}" data-a="tc-set" data-k="kind" data-v="${k}" aria-pressed="${d.kind === k}"><span class="opt-text"><b>${pick(KIND[k])}</b><small>${subs[k]}</small></span><span class="radio" aria-hidden="true">${d.kind === k ? icon('check', 16) : ''}</span></button>`).join('')}</div></div>
      <div class="field"><span class="label">${L('Divisions', 'Дивизионы')}</span><div class="chips">${['A', 'B', 'C', 'D'].map((x) => chip(`${t('division')} ${x}`, d.divisions.includes(x), 'tc-div', `data-v="${x}"`)).join('')}</div></div>
      <div class="field"><span class="label">${L('Start date', 'Дата начала')}</span><div class="days" data-sk="tc-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${d.day === x ? ' on' : ''}" data-a="tc-set" data-k="day" data-v="${x}" aria-pressed="${d.day === x}"><small>${esc(p.wd)}</small><b class="num">${p.d}</b></button>`; }).join('')}</div></div>
      ${lens.length > 1 ? `<div class="field"><span class="label">${L('Length', 'Длительность')}</span>${seg(lens.map((v) => ({ v, label: v === 1 ? L('1 day', '1 день') : v === 2 ? L('Weekend', 'Выходные') : v === 7 ? L('1 week', '1 неделя') : L(`${v} days`, `${v} дней`) })), d.len, 'tc-set', 'data-k="len"', 'full')}</div>` : ''}
      <div class="field"><span class="label">${L('Max players', 'Максимум игроков')}</span>${seg(caps.map((v) => ({ v, label: String(v) })), d.cap, 'tc-set', 'data-k="cap"', 'full')}</div>
      <div class="card list"><div class="row wrap"><span class="row-main"><b>${L('Entry fee per player', 'Взнос с игрока')}</b><small>${L('Collected by the organiser at the venue', 'Собирает организатор на месте')}</small></span>${stepper('tc-fee', d.fee, '', { min: 0, max: FEE_STEP[cur] * 50, label: L('Entry fee', 'Взнос'), display: d.fee ? money(d.fee, cur) : L('Free', 'Бесплатно') })}</div></div>`,
    foot: `<button type="button" class="btn btn-text" data-a="close-sheet">${t('cancel')}</button><button type="button" class="btn btn-primary grow" data-a="tc-create" ${ok ? '' : 'disabled'}>${L('Create tournament', 'Создать турнир')}</button>`,
  };
}
export const sheets = { 'tour-create': tourCreateSheet };

export const handlers = (app) => {
  const { ui } = app;
  const D = () => ui.sheet && ui.sheet.draft;
  const r = () => app.render();
  return {
    'tour-filter'(el) { ui.tf = el.dataset.v; r(); },
    'tour-season'(el) { ui.tSeason = Number(el.dataset.v); ui.tDiv = 0; r(); },
    'tour-div'(el) { ui.tDiv = Number(el.dataset.v); r(); },
    'tour-tab'(el) { ui.tTab = el.dataset.v; r(); },
    register(el) { const on = act.toggleRegister(el.dataset.id); app.toast(on ? t('registered_toast') : t('unregistered')); },
    'tour-draw'(el) { act.drawTournament(el.dataset.id); app.toast(L('Registration closed. The draw is done.', 'Регистрация закрыта. Жеребьёвка проведена.')); },
    'tour-play'(el) { act.playTournament(el.dataset.id); app.toast(L('Results are in', 'Результаты готовы')); },
    'tour-create'() {
      const s = store.s;
      app.openSheet('tour-create', { draft: { name: `${cityName(s.city)} ${sportName(s.sport)} ${L('Cup', 'Кубок')}`, kind: 'playoff', sport: s.sport, divisions: ['A'], day: isoDay(7), len: 2, cap: 16, fee: FEE_STEP[curOf(s.city)] * 5 } });
    },
    'tc-set'(el) {
      const d = D(); const k = el.dataset.k; let v = el.dataset.v;
      if (k === 'len' || k === 'cap') v = Number(v);
      d[k] = v;
      if (k === 'sport' && v !== 'padel' && d.kind === 'americano') d.kind = 'playoff';
      if (k === 'kind') { d.cap = v === 'americano' ? 8 : v === 'league' ? 8 : 16; d.len = v === 'league' ? 30 : v === 'americano' ? 1 : 2; }
      r();
    },
    'tc-div'(el) { const d = D(); const v = el.dataset.v; const i = d.divisions.indexOf(v); if (i >= 0) { if (d.divisions.length > 1) d.divisions.splice(i, 1); } else d.divisions.push(v); d.divisions.sort(); r(); },
    'tc-fee'(el) { const d = D(); d.fee = Math.max(0, d.fee + Number(el.dataset.d) * FEE_STEP[curOf(store.s.city)]); r(); },
    'tc-create'() {
      const d = D();
      if (d.name.trim().length < 3) return;
      const start = Math.round((new Date(`${d.day}T12:00:00`) - new Date(`${isoDay(0)}T12:00:00`)) / 864e5);
      if (store.s.sport !== d.sport) act.setSport(d.sport);
      const id = act.createTournament({ kind: d.kind, sport: d.sport, name: d.name.trim(), cap: d.cap, day: d.day, endDay: isoDay(start + Math.max(1, d.len) - 1), fee: d.fee, divisions: d.divisions });
      app.go(`#/tournament/${id}`, true);
      app.toast(L('Tournament created. Registration is open.', 'Турнир создан. Регистрация открыта.'));
    },
    'comm-join'(el) { const j = act.toggleComm(el.dataset.id); app.toast(j ? L('Welcome to the group', 'Добро пожаловать в группу') : L('You left the group', 'Вы вышли из группы')); },
    'comm-chat'(el) { const id = act.commChat(el.dataset.id); app.go(`#/chat/${id}`); },
    'msg-kind'(el) { ui.msgKind = el.dataset.v; r(); },
    'send-msg'(f) {
      const id = f.dataset.id;
      const text = (ui.in.msg || '').trim();
      if (!text) return;
      ui.in.msg = '';
      act.sendMessage(id, text);
      ui.focusSel = `[data-fk="msg-${id}"]`;
      setTimeout(() => act.receiveReply(id), 1400 + Math.random() * 900);
      requestAnimationFrame(() => { const m = document.querySelector('.msgs'); if (m) m.scrollTop = m.scrollHeight; });
    },
    'read-all'() { act.readAllNotifs(); },
    gsearch() { const q = (ui.in.gq || '').trim(); if (q) act.addRecent(q); },
    'recent-q'(el) { ui.in.gq = el.dataset.v; r(); },
    'recent-clear'() { act.clearRecent(); },
  };
};
export { city, sportIc, avatarStack };
