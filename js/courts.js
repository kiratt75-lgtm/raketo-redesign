// Courts: club cards and map, club page with big slot tiles, booking sheet with a price split, ticket, my bookings.
import { CLUBS, CITIES, ME_ID, isoDay } from '../core/data.js';
import { store, act, player, club, city, rangeFree, freeCourts, stats, minToHM } from '../core/store.js';
import { t, L, pick, dayLabel, dayParts, money, tn, dayDiff } from '../core/i18n.js';
import { icon, avatar, esc, seg, chip, toggle, empty, pill, secHead, mapArt, curOf, cityName, shortName, nameOf, sportName, art, clubKind, artPos, clubThumb } from './ui.js';
import { nextSlot, minHM } from './common.js';

const SURFACES = ['hard', 'clay', 'grass', 'glass', 'wood'];
// the first court of a larger club is its centre court: same price, marked with a crown
export const isCentre = (c, k) => k === 1 && c.courts >= 4;
const freeNowCount = (c) => { const st = nextSlot(); return st >= 23 * 60 ? 0 : freeCourts(c, isoDay(0), st, 60); };

function clubList(s, ui) {
  const q = (ui.in.cq || '').trim().toLowerCase();
  const f = ui.cf;
  return CLUBS.filter((c) => c.city === s.city)
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q))
    .filter((c) => !f.free || freeNowCount(c) > 0)
    .filter((c) => f.indoor === 'any' || (f.indoor === 'in' ? c.indoor : !c.indoor))
    .filter((c) => f.surface === 'any' || c.surface === f.surface)
    .sort((a, b) => a.dist - b.dist);
}
// a club as a card: artwork header with glass chips and a glass price tag, then the name and free courts now
function clubCard(c, compact = false) {
  const cur = curOf(c.city);
  const n = freeNowCount(c);
  const k = clubKind(c);
  return `<a class="club-card${compact ? ' compact' : ''}" href="#/club/${c.id}">
    <span class="cc-art art art-${k}">${art(k, artPos(c.id))}
      <span class="cc-chips"><span class="glass-chip">${icon('pin', 14)}${c.dist} ${L('km', 'км')}</span><span class="glass-chip">${t(`surf_${c.surface}`)}</span></span>
      <span class="glass-chip cc-price"><b class="num">${money(c.price, cur)}</b>/${t('hour_short')}</span>
    </span>
    <span class="cc-body"><span class="cc-text"><b>${esc(c.name)}</b><small>${esc(c.area)} · ${c.sports.map(sportName).join(', ')}</small></span>
      <span class="cc-free${n ? ' ok' : ''}">${n ? L(`${n} free now`, `Свободно: ${n}`) : L('Busy now', 'Занято')}</span></span>
  </a>`;
}

export function courtsScreen(ctx) {
  const { s, ui, desk, tablet } = ctx;
  const view = ui.courtView || 'list';
  const list = clubList(s, ui);
  const f = ui.cf;
  const active = s.bookings.filter((b) => b.status === 'active' && dayDiff(b.day) >= 0).length;
  const sel = ui.mapSel && list.find((c) => c.id === ui.mapSel) ? ui.mapSel : (list[0] && list[0].id);
  const filters = `<div class="chips scroll" data-sk="cf">
      <button type="button" class="chip" data-a="sheet" data-v="context">${icon('pin', 18)}${esc(cityName(s.city))}</button>
      <a class="chip" href="#/bookings">${icon('ticket', 18)}${L('My bookings', 'Мои брони')}${active ? ` <span class="num">${active}</span>` : ''}</a>
      ${chip(t('free_now'), f.free, 'cf-free')}
      ${chip(t('indoor'), f.indoor === 'in', 'cf-indoor', 'data-v="in"')}
      ${chip(t('outdoor'), f.indoor === 'out', 'cf-indoor', 'data-v="out"')}
      ${chip(f.surface === 'any' ? L('Surface', 'Покрытие') : t(`surf_${f.surface}`), f.surface !== 'any', 'sheet', 'data-v="surface"', '')}
    </div>`;
  const none = empty('court', t('no_courts'), t('no_courts_sub'), `<button type="button" class="btn btn-quiet" data-a="cf-clear">${t('clear_filters')}</button>`);
  const map = () => `<div class="map-card"><div class="map-wrap">${mapArt(city(s.city), list, sel)}
        ${list.map((k) => `<button type="button" class="map-hit${k.id === sel ? ' on' : ''}" style="left:${k.x}%;top:${k.y}%" data-a="map-pick" data-v="${k.id}" aria-label="${esc(k.name)}" aria-pressed="${k.id === sel}"></button>`).join('')}</div>
      ${clubCard(club(sel), true)}</div>`;
  const listHtml = () => `<div class="club-grid">${list.map((c) => clubCard(c)).join('')}</div>`;
  const search = `<label class="search">${icon('search', 20)}<input class="input bare" type="search" data-fk="cq" data-in="cq" data-live="1" value="${esc(ui.in.cq || '')}" placeholder="${t('search_courts')}" aria-label="${t('search_courts')}"></label>`;
  const base = { tab: 'courts', title: t('courts'), sub: `${cityName(s.city)} · ${tn('n_clubs', CLUBS.filter((c) => c.city === s.city).length)}`, cls: 'courts' };
  if (desk) return { ...base, body: `${search}${filters}${list.length ? listHtml() : none}`, right: list.length ? map() : '' };
  return {
    ...base, wide: tablet,
    body: `${search}${filters}
      ${seg([{ v: 'list', label: t('list'), icon: 'list' }, { v: 'map', label: t('map'), icon: 'map' }], view, 'court-view', '', 'full')}
      <div class="sec first">${!list.length ? none : view === 'map' ? map() : listHtml()}</div>`,
  };
}

// ---------------------------------------------------------------------------
const PARTS = () => [{ v: 'morn', label: L('Morning', 'Утро'), from: 7 * 60, to: 12 * 60 }, { v: 'day', label: L('Day', 'День'), from: 12 * 60, to: 17 * 60 }, { v: 'eve', label: L('Evening', 'Вечер'), from: 17 * 60, to: 23 * 60 }];
const bookTotal = (c, b) => Math.round((c.price * b.dur) / 60);
const bookReady = (b) => b && b.start != null && b.court != null;
function freeAt(c, b, m) {
  if (m + b.dur > 23 * 60) return 0;
  if (b.day === isoDay(0) && m < nextSlot() - 30) return 0;
  let n = 0;
  for (let k = 1; k <= c.courts; k++) if (rangeFree(c.id, b.day, m, b.dur, k)) n++;
  return n;
}
export function clubScreen(ctx, route) {
  const { s, ui, desk, tablet } = ctx;
  const c = club(route.id);
  if (!c) return { title: t('not_found'), back: '#/courts', tab: 'courts', body: empty('court', t('not_found')) };
  const cur = curOf(c.city);
  const b = ui.bk && ui.bk.club === c.id ? ui.bk : (ui.bk = { club: c.id, day: isoDay(0), dur: 90, part: new Date().getHours() >= 15 ? 'eve' : new Date().getHours() >= 11 ? 'day' : 'morn', court: null, start: null, split: false, with: [] });
  const part = PARTS().find((p) => p.v === b.part);
  const days = Array.from({ length: 7 }, (_, i) => isoDay(i));
  const times = [];
  for (let m = part.from; m < part.to; m += 30) times.push(m);
  const kind = clubKind(c);
  const timeTiles = `<div class="slots" role="group" aria-label="${L('Start time', 'Время начала')}">${times.map((m) => {
    const n = freeAt(c, b, m);
    const on = b.start === m;
    return `<button type="button" class="slot${n ? '' : ' busy'}${on ? ' on' : ''}" data-a="bk-time" data-m="${m}" ${n ? '' : 'disabled'} aria-pressed="${on}" aria-label="${minToHM(m)}, ${n ? L(`${n} courts free`, `свободно кортов: ${n}`) : t('taken')}"><b class="num">${minToHM(m)}</b><small>${n ? L(`${n} free`, `${n} своб.`) : L('Busy', 'Занято')}</small></button>`;
  }).join('')}</div>`;
  const courtTiles = b.start == null ? `<p class="slot-idle">${icon('clock', 18)}<span>${L('Pick a start time to see the courts.', 'Выберите время, чтобы увидеть корты.')}</span></p>`
    : `<div class="slots courts" role="group" aria-label="${L('Court', 'Корт')}">${Array.from({ length: c.courts }, (_, i) => {
      const k = i + 1;
      const free = rangeFree(c.id, b.day, b.start, b.dur, k);
      const on = b.court === k;
      const prem = isCentre(c, k);
      return `<button type="button" class="slot${free ? '' : ' busy'}${on ? ' on' : ''}${prem && free ? ' prem' : ''}" data-a="slot" data-m="${b.start}" data-k="${k}" ${free ? '' : 'disabled'} aria-pressed="${on}" aria-label="${t('court_n', { n: k })}${prem ? `, ${L('centre court', 'центральный корт')}` : ''}${free ? '' : `, ${t('taken')}`}">${prem ? `<span class="slot-crown">${icon('crown', 16)}</span>` : ''}${on ? `<span class="slot-check">${icon('check', 14)}</span>` : ''}<b class="num">${k}</b><small>${!free ? L('Busy', 'Занято') : prem ? L('Centre', 'Центр') : L('Free', 'Своб.')}</small></button>`;
    }).join('')}</div>`;
  const total = bookTotal(c, b);
  const ready = bookReady(b);
  const summary = `<section class="gcard sum-card${ready ? '' : ' idle'}" id="book-sum">
      <p class="label">${L('Your booking', 'Ваша бронь')}</p>
      ${ready ? `<p class="sum-when num">${minToHM(b.start)}<i>-</i>${minToHM(b.start + b.dur)}</p>
        <p class="sum-meta">${esc(dayLabel(b.day))} · ${t('court_n', { n: b.court })}${isCentre(c, b.court) ? ` · ${L('centre court', 'центральный')}` : ''}</p>
        <div class="sum-foot"><span class="sum-price"><b class="num">${money(total, cur)}</b><small>${t('total')}</small></span>
          <button type="button" class="btn btn-primary grow" data-a="sheet" data-v="book">${L('Continue', 'Продолжить')}</button></div>`
      : `<p class="sum-idle">${b.start == null ? L('Choose a day, a start time and a court.', 'Выберите день, время и корт.') : L('Now choose a court.', 'Теперь выберите корт.')}</p>
        <div class="sum-foot"><span class="sum-price"><b class="num">${money(total, cur)}</b><small>${b.dur} ${t('min')}</small></span>
          <button type="button" class="btn btn-primary grow" disabled>${L('Continue', 'Продолжить')}</button></div>`}
    </section>`;
  const amen = { lights: t('am_lights'), shower: t('am_shower'), cafe: t('am_cafe'), parking: t('am_parking'), ac: t('am_ac'), shop: t('am_shop'), coach: t('am_coach'), pool: t('am_pool') };
  const hero = `<section class="art art-${kind} page-hero">${art(kind, artPos(c.id))}<span class="art-scrim" aria-hidden="true"></span>
      <div class="ph-top"><button type="button" class="icon-btn glass" data-a="back" data-v="#/courts" aria-label="${t('back')}">${icon('left', 24)}</button>
        <span class="ph-chips"><span class="glass-chip">${icon('star', 14)}<span class="num">${c.rating}</span></span><span class="glass-chip">${t(`surf_${c.surface}`)}</span></span></div>
      <div class="glass hero-panel with-price">
        <div class="hp-text"><p class="label">${esc(c.area)} · ${c.dist} ${L('km', 'км')}</p>
          <h1 class="hp-title">${esc(c.name)}</h1>
          <p class="hp-meta"><span>${tn('n_courts', c.courts)}, ${c.indoor ? L('indoor', 'крытые') : L('outdoor', 'открытые')} · ${c.sports.map(sportName).join(', ')}</span></p></div>
        <div class="hp-price"><b class="num">${money(c.price, cur)}</b><small>/${t('hour_short')}</small></div>
      </div>
    </section>`;
  const info = `<section class="sec">${secHead(L('About the club', 'О клубе'))}
      <div class="facts">
        <span><small>${L('Surface', 'Покрытие')}</small><b>${t(`surf_${c.surface}`)}</b></span>
        <span><small>${L('Courts', 'Корты')}</small><b class="num">${c.courts}</b></span>
        <span><small>${L('Rating', 'Оценка')}</small><b class="num">${c.rating}</b></span>
      </div>
      <div class="tags">${c.amen.map((x) => `<span class="tag">${amen[x]}</span>`).join('')}</div>
      <div class="btn-row"><button type="button" class="btn btn-quiet" data-a="directions" data-v="${esc(c.name)}">${icon('nav', 20)}${L('Directions', 'Маршрут')}</button><button type="button" class="btn btn-quiet" data-a="club-chat" data-id="${c.id}">${icon('chat', 20)}${L('Message', 'Написать')}</button></div>
    </section>`;
  const booking = `<section class="sec first">${secHead(t('book_a_court'))}
      <div class="days" data-sk="bk-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${b.day === x ? ' on' : ''}" data-a="bk-day" data-v="${x}" aria-pressed="${b.day === x}"><small>${esc(p.wd)}</small><b class="num">${p.d}</b></button>`; }).join('')}</div>
      <div class="field"><span class="label">${t('duration')}</span>${seg([60, 90, 120].map((v) => ({ v, label: `${v} ${t('min')}` })), b.dur, 'bk-dur', '', 'full')}</div>
      <div class="field"><div class="field-head"><span class="label">${L('Start time', 'Время начала')}</span>${seg(PARTS().map((p) => ({ v: p.v, label: p.label })), b.part, 'bk-part', '', 'compact')}</div>${timeTiles}</div>
      <div class="field"><span class="label">${L('Court', 'Корт')}</span>${courtTiles}
        <p class="legend"><span><i class="lg-free"></i>${t('free')}</span><span><i class="lg-on"></i>${L('Yours', 'Ваш')}</span><span><i class="lg-busy"></i>${L('Busy', 'Занято')}</span>${c.courts >= 4 ? `<span><i class="lg-prem"></i>${L('Centre court', 'Центральный')}</span>` : ''}</p></div>
    </section>`;
  const base = { title: esc(c.name), tab: 'courts', cls: 'club', noHead: true, top: hero };
  if (desk || tablet) return { ...base, even: tablet, body: booking, right: `${summary}${info}` };
  return { ...base, body: booking + summary + info };
}

// ---------------------------------------------------------------------------
export function bookingsScreen(ctx) {
  const { s } = ctx;
  const list = s.bookings.slice().sort((a, b) => (b.day + b.start).localeCompare(a.day + a.start));
  const up = list.filter((b) => b.status === 'active' && dayDiff(b.day) >= 0);
  const rest = list.filter((b) => !up.includes(b));
  const card = (b) => {
    const c = club(b.club);
    const cur = curOf(c.city);
    const unpaid = b.split ? b.split.filter((x) => !x.paid).length : 0;
    const active = up.includes(b);
    return `<article class="card booking${active ? '' : ' past'}">
      <div class="bk-top">${clubThumb(c, 56)}<span class="row-main"><b><span class="num">${minToHM(b.start)}–${minToHM(b.start + b.dur)}</span> · ${esc(dayLabel(b.day))}</b><small>${esc(c.name)} · ${t('court_n', { n: b.court })} · <span class="num">${money(b.price, cur)}</span></small></span></div>
      <div class="bk-state">${b.status === 'cancelled' ? pill(L('Cancelled', 'Отменена')) : active ? pill(`${icon('check', 14)} ${L('Confirmed', 'Подтверждена')}`, 'pill-live') : pill(L('Played', 'Прошла'))}</div>
      ${b.split ? `<div class="list split">${b.split.map((x) => `<div class="row">${avatar(player(x.id), 32)}<span class="row-main"><b>${esc(nameOf(player(x.id)))}</b></span><span class="row-trail"><span class="num">${money(x.amount, cur)}</span> ${x.paid ? `<span class="ok-text">${L('Paid', 'Оплачено')}</span>` : `<span class="muted">${L('Waiting', 'Ожидает')}</span>`}</span></div>`).join('')}</div>` : ''}
      ${active ? `<div class="btn-row">${unpaid ? `<button type="button" class="btn btn-quiet btn-sm" data-a="remind" data-id="${b.id}">${L('Remind', 'Напомнить')}</button>` : ''}<button type="button" class="btn btn-text btn-sm danger" data-a="sheet" data-v="confirm" data-k="cancel-booking" data-id="${b.id}">${L('Cancel booking', 'Отменить бронь')}</button></div>` : ''}
    </article>`;
  };
  return {
    title: L('My bookings', 'Мои брони'), back: '#/courts', tab: 'courts',
    body: `${up.length ? `<div class="stack">${up.map(card).join('')}</div>` : empty('ticket', L('No upcoming bookings', 'Ближайших броней нет'), L('Pick a club and a free slot to book a court.', 'Выберите клуб и свободное время, чтобы забронировать корт.'), '<a class="btn btn-quiet" href="#/courts">' + t('courts') + '</a>')}
      ${rest.length ? `<section class="sec">${secHead(L('Earlier', 'Ранее'))}<div class="stack">${rest.slice(0, 5).map(card).join('')}</div></section>` : ''}`,
  };
}

// ---------------------------------------------------------------------------
function surfaceSheet(ctx) {
  const f = ctx.ui.cf;
  return {
    title: L('Surface', 'Покрытие'), size: 'sm',
    body: `<div class="opts">${['any', ...SURFACES].map((v) => `<button type="button" class="opt${f.surface === v ? ' on' : ''}" data-a="cf-surface" data-v="${v}" aria-pressed="${f.surface === v}"><span class="opt-text"><b>${v === 'any' ? L('Any surface', 'Любое покрытие') : t(`surf_${v}`)}</b></span><span class="radio" aria-hidden="true">${f.surface === v ? icon('check', 16) : ''}</span></button>`).join('')}</div>`,
  };
}
function contextSheet(ctx) {
  const { s } = ctx;
  return {
    title: L('City and sport', 'Город и спорт'), size: 'sm',
    body: `<div class="field"><span class="label">${t('sport')}</span>${seg(['tennis', 'padel', 'squash'].map((v) => ({ v, label: sportName(v) })), s.sport, 'set-sport', '', 'full')}</div>
      <div class="field"><span class="label">${t('city')}</span><div class="opts">${CITIES.map((c) => `<button type="button" class="opt${s.city === c.id ? ' on' : ''}" data-a="set-city" data-v="${c.id}" aria-pressed="${s.city === c.id}"><span class="opt-text"><b>${pick(c.name)}</b><small>${pick(c.country)} · ${tn('n_clubs', CLUBS.filter((k) => k.city === c.id).length)}</small></span><span class="radio" aria-hidden="true">${s.city === c.id ? icon('check', 16) : ''}</span></button>`).join('')}</div></div>`,
    foot: `<button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
  };
}
// the ticket: artwork stub, details, and who pays what
function ticket(c, o) {
  const cur = curOf(c.city);
  const k = clubKind(c);
  return `<div class="ticket"><div class="ticket-art art art-${k}">${art(k, artPos(c.id))}<span class="art-scrim" aria-hidden="true"></span><div class="ticket-head"><span class="glass-chip">${o.tag}</span><b class="num">${minToHM(o.start)}<i>-</i>${minToHM(o.start + o.dur)}</b></div></div>
      <dl><div><dt>${t('club')}</dt><dd>${esc(c.name)}</dd></div><div><dt>${t('court')}</dt><dd>${t('court_n', { n: o.court })}</dd></div>
      <div><dt>${t('date')}</dt><dd>${esc(dayLabel(o.day))}</dd></div><div><dt>${t('total')}</dt><dd class="num">${money(o.price, cur)}</dd></div></dl>
      ${o.extra || ''}
    </div>`;
}
function bookSheet(ctx) {
  const { ui } = ctx;
  const b = ui.bk;
  if (!bookReady(b)) return { title: t('book_a_court'), size: 'sm', body: empty('ticket', L('Choose a time and a court first', 'Сначала выберите время и корт')) };
  const c = club(b.club);
  const cur = curOf(c.city);
  const total = bookTotal(c, b);
  const st = stats();
  const partners = st.partners.concat(st.opps).map((x) => x.id).filter((id, i, a) => a.indexOf(id) === i && player(id) && player(id).city === c.city).slice(0, 6);
  const per = Math.round(total / (1 + b.with.length));
  const mine = b.split && b.with.length ? per : total;
  return {
    title: L('Your booking', 'Ваша бронь'), size: 'md',
    body: `${ticket(c, { tag: L('Not paid yet', 'Ещё не оплачено'), start: b.start, dur: b.dur, court: b.court, day: b.day, price: total })}
      <div class="card list inset mt"><div class="row"><span class="row-main"><b>${L('Split the cost', 'Разделить оплату')}</b><small>${b.split && b.with.length ? L(`${money(per, cur)} each for ${b.with.length + 1} players`, `По ${money(per, cur)} на ${b.with.length + 1} игроков`) : L('Send payment requests to partners', 'Запросы на оплату партнёрам')}</small></span>${toggle(b.split, 'bk-split', '', L('Split the cost', 'Разделить оплату'))}</div></div>
      ${b.split ? `<div class="field"><span class="label">${L('Who plays with you', 'Кто играет с вами')}</span><div class="chips">${partners.map((id) => chip(shortName(player(id)), b.with.includes(id), 'bk-with', `data-v="${id}"`)).join('')}</div>${b.with.length ? '' : `<p class="hint">${L('Pick up to three partners.', 'Выберите до трёх партнёров.')}</p>`}</div>` : ''}
      <p class="hint center">${t('free_cancel')}</p>`,
    foot: `<button type="button" class="btn btn-primary grow" data-a="book" ${b.split && !b.with.length ? 'disabled' : ''}>${L(`Book for ${money(mine, cur)}`, `Забронировать за ${money(mine, cur)}`)}</button>`,
  };
}
function bookedSheet(ctx, sh) {
  const b = ctx.s.bookings.find((x) => x.id === sh.id);
  if (!b) return { title: '', body: '' };
  const c = club(b.club);
  const cur = curOf(c.city);
  return {
    title: '', size: 'md', cls: 'done-sheet',
    body: `<div class="done-view"><span class="done-mark">${icon('check', 32)}</span><h3>${t('booking_confirmed')}</h3><p class="muted">${t('booking_sub')}</p></div>
      ${ticket(c, { tag: L('Confirmed', 'Подтверждено'), start: b.start, dur: b.dur, court: b.court, day: b.day, price: b.price, extra: b.split ? `<div class="list split">${b.split.map((x) => `<div class="row">${avatar(player(x.id), 32)}<span class="row-main"><b>${esc(nameOf(player(x.id)))}</b></span><span class="row-trail"><span class="num">${money(x.amount, cur)}</span> ${x.paid ? `<span class="ok-text">${L('Paid', 'Оплачено')}</span>` : `<span class="muted">${L('Requested', 'Запрошено')}</span>`}</span></div>`).join('')}</div>` : '' })}`,
    foot: `<a class="btn btn-text" href="#/bookings">${L('My bookings', 'Мои брони')}</a><button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
  };
}
export const sheets = { surface: surfaceSheet, context: contextSheet, book: bookSheet, booked: bookedSheet };

export const handlers = (app) => {
  const { ui } = app;
  const r = () => app.render();
  const B = () => ui.bk;
  const reveal = () => requestAnimationFrame(() => { const s = document.getElementById('book-sum'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); });
  return {
    'court-view'(el) { ui.courtView = el.dataset.v; r(); },
    'cf-free'() { ui.cf.free = !ui.cf.free; r(); },
    'cf-indoor'(el) { ui.cf.indoor = ui.cf.indoor === el.dataset.v ? 'any' : el.dataset.v; r(); },
    'cf-surface'(el) { ui.cf.surface = el.dataset.v; app.closeSheet(); },
    'cf-clear'() { ui.cf = { free: false, indoor: 'any', surface: 'any' }; ui.in.cq = ''; r(); },
    'map-pick'(el) { ui.mapSel = el.dataset.v; r(); },
    'club-chat'(el) {
      let id = null;
      store.update((s) => { const ch = s.chats.find((x) => x.kind === 'club' && x.club === el.dataset.id); if (ch) id = ch.id; });
      if (!id) {
        store.update((s) => { id = `chd${Date.now().toString(36)}`; s.chats.push({ id, kind: 'club', club: el.dataset.id, unread: 0, msgs: [{ by: 'club', text: { en: 'Hello! How can we help you?', ru: 'Здравствуйте! Чем можем помочь?' }, at: Date.now() }] }); });
      }
      app.go(`#/chat/${id}`);
    },
    'bk-day'(el) { Object.assign(B(), { day: el.dataset.v, start: null, court: null }); r(); },
    'bk-dur'(el) {
      const b = B(); b.dur = Number(el.dataset.v);
      if (b.start != null && b.start + b.dur > 23 * 60) { b.start = null; b.court = null; }
      if (b.start != null && b.court != null && !rangeFree(b.club, b.day, b.start, b.dur, b.court)) b.court = null;
      r();
    },
    'bk-part'(el) { Object.assign(B(), { part: el.dataset.v }); r(); },
    'bk-time'(el) {
      const b = B(); const m = Number(el.dataset.m);
      if (b.start === m) { b.start = null; b.court = null; r(); return; }
      b.start = m;
      if (b.court != null && !rangeFree(b.club, b.day, m, b.dur, b.court)) b.court = null;
      r();
    },
    slot(el) {
      const b = B(); const m = Number(el.dataset.m); const k = Number(el.dataset.k);
      if (b.start === m && b.court === k) { b.court = null; r(); return; }
      if (m + b.dur > 23 * 60 || !rangeFree(b.club, b.day, m, b.dur, k)) { app.toast(L(`Court ${k} is not free for ${b.dur} min from ${minHM(m)}`, `Корт ${k} не свободен ${b.dur} мин с ${minHM(m)}`)); return; }
      b.start = m; b.court = k; r();
      reveal();
    },
    'bk-split'() { const b = B(); b.split = !b.split; r(); },
    'bk-with'(el) { const b = B(); const id = el.dataset.v; const i = b.with.indexOf(id); if (i >= 0) b.with.splice(i, 1); else if (b.with.length < 3) b.with.push(id); r(); },
    book() {
      const b = B();
      if (!bookReady(b)) return;
      const c = club(b.club);
      const total = bookTotal(c, b);
      let split = null;
      if (b.split && b.with.length) {
        const per = Math.round(total / (b.with.length + 1));
        split = [{ id: ME_ID, amount: per, paid: true }, ...b.with.map((id) => ({ id, amount: per, paid: false }))];
      }
      const id = act.book({ club: b.club, day: b.day, start: b.start, dur: b.dur, court: b.court, price: total, split });
      ui.bk = null;
      app.openSheet('booked', { id });
    },
    remind(el) { act.remindSplit(el.dataset.id); app.toast(L('Reminder sent', 'Напоминание отправлено')); },
  };
};
