// Courts: list and map, club page with a slot grid, booking with a price split, my bookings.
import { CLUBS, CITIES, ME_ID, isoDay } from '../../core/data.js';
import { store, act, player, club, city, slotTaken, rangeFree, freeNow, freeCourts, stats, minToHM } from '../../core/store.js';
import { t, L, pick, dayLabel, dayParts, money, tn, dayDiff } from '../../core/i18n.js';
import { icon, avatar, esc, seg, chip, toggle, row, empty, pill, secHead, clubArt, mapArt, curOf, cityName, shortName, nameOf, sportName } from './ui.js';
import { nextSlot, minHM } from './common.js';

const SURFACES = ['hard', 'clay', 'grass', 'glass', 'wood'];

function clubList(s, ui) {
  const q = (ui.in.cq || '').trim().toLowerCase();
  const f = ui.cf;
  return CLUBS.filter((c) => c.city === s.city)
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q))
    .filter((c) => !f.free || freeNow(c))
    .filter((c) => f.indoor === 'any' || (f.indoor === 'in' ? c.indoor : !c.indoor))
    .filter((c) => f.surface === 'any' || c.surface === f.surface)
    .sort((a, b) => a.dist - b.dist);
}
function clubRow(c) {
  const cur = curOf(c.city);
  const fn = freeNow(c);
  return `<a class="row club-row" href="#/club/${c.id}">
    <span class="row-lead"><span class="thumb lg">${clubArt(c)}</span></span>
    <span class="row-main"><b>${esc(c.name)}</b><small>${esc(c.area)} · ${c.dist} ${L('km', 'км')} · ${t(`surf_${c.surface}`)}, ${c.indoor ? L('indoor', 'крытый') : L('outdoor', 'открытый')}</small>
      <small><span class="num">${money(c.price, cur)}</span>/${t('hour_short')} · <span class="num">★ ${c.rating}</span>${fn ? ` · <span class="ok-text">${t('free_now')}</span>` : ''}</small></span>
    ${icon('right', 18, 'chev')}
  </a>`;
}

export function courtsScreen(ctx) {
  const { s, ui } = ctx;
  const view = ui.courtView || 'list';
  const list = clubList(s, ui);
  const f = ui.cf;
  const active = s.bookings.filter((b) => b.status === 'active' && dayDiff(b.day) >= 0).length;
  const sel = ui.mapSel && list.find((c) => c.id === ui.mapSel) ? ui.mapSel : (list[0] && list[0].id);
  const filters = `<div class="chips scroll" data-sk="cf">
      ${chip(t('free_now'), f.free, 'cf-free')}
      ${chip(t('indoor'), f.indoor === 'in', 'cf-indoor', 'data-v="in"')}
      ${chip(t('outdoor'), f.indoor === 'out', 'cf-indoor', 'data-v="out"')}
      ${chip(f.surface === 'any' ? L('Surface', 'Покрытие') : t(`surf_${f.surface}`), f.surface !== 'any', 'sheet', 'data-v="surface"', '')}
    </div>`;
  let content;
  if (!list.length) content = `<div class="card">${empty('court', t('no_courts'), t('no_courts_sub'), `<button type="button" class="btn btn-secondary" data-a="cf-clear">${t('clear_filters')}</button>`)}</div>`;
  else if (view === 'map') {
    const c = club(sel);
    content = `<div class="card map-card"><div class="map-wrap">${mapArt(city(s.city), list, sel)}
        ${list.map((k) => `<button type="button" class="map-hit${k.id === sel ? ' on' : ''}" style="left:${k.x}%;top:${k.y}%" data-a="map-pick" data-v="${k.id}" aria-label="${esc(k.name)}" aria-pressed="${k.id === sel}"></button>`).join('')}</div>
      <div class="list">${clubRow(c)}</div></div>`;
  } else content = `<div class="card list">${list.map(clubRow).join('')}</div>`;
  return {
    tab: 'courts', title: t('courts'), sub: `${cityName(s.city)} · ${tn('n_clubs', CLUBS.filter((c) => c.city === s.city).length)}`,
    tools: `<button type="button" class="btn btn-quiet btn-sm" data-a="sheet" data-v="context">${icon('pin', 18)}${esc(cityName(s.city))}</button>`,
    body: `${active ? `<a class="filter-bar" href="#/bookings">${icon('ticket', 20)}<span><b>${L('My bookings', 'Мои брони')} <span class="count num">${active}</span></b><small>${L('Upcoming court bookings and payments', 'Ближайшие брони и оплаты')}</small></span>${icon('right', 18, 'chev')}</a>` : `<a class="link-row" href="#/bookings">${icon('ticket', 18)}${L('My bookings', 'Мои брони')}</a>`}
      <label class="search">${icon('search', 20)}<input class="input bare" type="search" data-fk="cq" data-in="cq" data-live="1" value="${esc(ui.in.cq || '')}" placeholder="${t('search_courts')}" aria-label="${t('search_courts')}"></label>
      ${filters}
      ${seg([{ v: 'list', label: t('list'), icon: 'list' }, { v: 'map', label: t('map'), icon: 'map' }], view, 'court-view', '', 'full')}
      <div class="sec first">${content}</div>`,
  };
}

// ---------------------------------------------------------------------------
const PARTS = () => [{ v: 'morn', label: L('Morning', 'Утро'), from: 7 * 60, to: 12 * 60 }, { v: 'day', label: L('Day', 'День'), from: 12 * 60, to: 17 * 60 }, { v: 'eve', label: L('Evening', 'Вечер'), from: 17 * 60, to: 23 * 60 }];
export function clubScreen(ctx, route) {
  const { s, ui } = ctx;
  const c = club(route.id);
  if (!c) return { title: t('not_found'), back: '#/courts', tab: 'courts', body: `<div class="card">${empty('court', t('not_found'))}</div>` };
  const cur = curOf(c.city);
  const b = ui.bk && ui.bk.club === c.id ? ui.bk : (ui.bk = { club: c.id, day: isoDay(0), dur: 90, part: new Date().getHours() >= 15 ? 'eve' : new Date().getHours() >= 11 ? 'day' : 'morn', court: null, start: null, split: false, with: [] });
  const part = PARTS().find((p) => p.v === b.part);
  const days = Array.from({ length: 7 }, (_, i) => isoDay(i));
  const isToday = b.day === isoDay(0);
  const now = nextSlot();
  const times = [];
  for (let m = part.from; m < part.to; m += 30) times.push(m);
  const inSel = (m, k) => b.start != null && b.court === k && m >= b.start && m < b.start + b.dur;
  const grid = `<div class="slot-grid" style="--cols:${c.courts}" data-sk="slots" role="grid" aria-label="${L('Free slots', 'Свободное время')}">
      <div class="sg-row head"><span></span>${Array.from({ length: c.courts }, (_, i) => `<span class="num">${i + 1}</span>`).join('')}</div>
      ${times.map((m) => `<div class="sg-row"><span class="sg-time num">${minToHM(m)}</span>${Array.from({ length: c.courts }, (_, i) => {
        const k = i + 1;
        const past = isToday && m < now - 30;
        const taken = past || slotTaken(c.id, b.day, m, k);
        const on = inSel(m, k);
        return `<button type="button" class="slot${taken ? ' taken' : ''}${on ? ' on' : ''}" data-a="slot" data-m="${m}" data-k="${k}" ${taken ? 'disabled' : ''} aria-label="${t('court_n', { n: k })}, ${minToHM(m)}${taken ? `, ${t('taken')}` : ''}" aria-pressed="${on}"></button>`;
      }).join('')}</div>`).join('')}
    </div>`;
  const total = Math.round((c.price * b.dur) / 60);
  const partners = stats().partners.concat(stats().opps).map((x) => x.id).filter((id, i, a) => a.indexOf(id) === i && player(id) && player(id).city === c.city).slice(0, 5);
  const per = Math.round(total / (1 + b.with.length));
  const summary = b.start != null ? `<section class="card sum-card" id="book-sum">
      <div class="list">
        <div class="row"><span class="row-main"><small>${t('court')}</small><b>${t('court_n', { n: b.court })} · ${esc(dayLabel(b.day))}</b></span></div>
        <div class="row"><span class="row-main"><small>${t('time')}</small><b class="num">${minToHM(b.start)}–${minToHM(b.start + b.dur)}</b></span><span class="row-trail"><b class="num">${money(total, cur)}</b></span></div>
        <div class="row"><span class="row-main"><b>${L('Split the cost', 'Разделить оплату')}</b><small>${b.split && b.with.length ? L(`${money(per, cur)} each for ${b.with.length + 1} players`, `По ${money(per, cur)} на ${b.with.length + 1} игроков`) : L('Send payment requests to your partners', 'Отправить запросы на оплату партнёрам')}</small></span>${toggle(b.split, 'bk-split', '', L('Split the cost', 'Разделить оплату'))}</div>
        ${b.split ? `<div class="pad-x"><div class="chips">${partners.map((id) => chip(shortName(player(id)), b.with.includes(id), 'bk-with', `data-v="${id}"`)).join('')}</div></div>` : ''}
      </div>
      <p class="hint pad-x">${t('free_cancel')}</p>
      <div class="pad-x pad-b"><button type="button" class="btn btn-primary btn-lg block" data-a="book" ${b.split && !b.with.length ? 'disabled' : ''}>${L(`Book for ${money(b.split && b.with.length ? per : total, cur)}`, `Забронировать за ${money(b.split && b.with.length ? per : total, cur)}`)}</button></div>
    </section>` : `<p class="hint center">${L('Tap a free slot to choose a court and start time.', 'Выберите свободную ячейку: корт и время начала.')}</p>`;
  const amen = { lights: t('am_lights'), shower: t('am_shower'), cafe: t('am_cafe'), parking: t('am_parking'), ac: t('am_ac'), shop: t('am_shop'), coach: t('am_coach'), pool: t('am_pool') };
  const body = `<section class="club-hero"><div class="club-art" aria-hidden="true">${clubArt(c, 'hero', true)}</div></section>
    <section class="club-head">
      <p class="eyebrow">${esc(c.area)} · ${c.dist} ${L('km', 'км')} · <span class="num">★ ${c.rating}</span></p>
      <h2 class="display club-name">${esc(c.name)}</h2>
      <div class="facts">
        <span><small>${L('Surface', 'Покрытие')}</small><b>${t(`surf_${c.surface}`)}</b></span>
        <span><small>${L('Courts', 'Корты')}</small><b class="num">${c.courts} · ${c.indoor ? L('indoor', 'крытые') : L('outdoor', 'открытые')}</b></span>
        <span><small>${L('Price', 'Цена')}</small><b class="num">${money(c.price, cur)}/${t('hour_short')}</b></span>
      </div>
      <p class="muted">${c.sports.map(sportName).join(', ')} · ${c.amen.map((a) => amen[a]).join(', ')}</p>
      <div class="btn-row"><button type="button" class="btn btn-secondary" data-a="directions" data-v="${esc(c.name)}">${icon('nav', 20)}${L('Directions', 'Маршрут')}</button><button type="button" class="btn btn-secondary" data-a="club-chat" data-id="${c.id}">${icon('chat', 20)}${L('Message', 'Написать')}</button></div>
    </section>
    <section class="sec">${secHead(t('book_a_court'))}
      <div class="days" data-sk="bk-days">${days.map((x) => { const p = dayParts(x); return `<button type="button" class="day${b.day === x ? ' on' : ''}" data-a="bk-day" data-v="${x}" aria-pressed="${b.day === x}"><small>${esc(p.wd)}</small><b class="num">${p.d}</b></button>`; }).join('')}</div>
      <div class="two">
        <div class="field"><span class="label">${t('duration')}</span>${seg([60, 90, 120].map((v) => ({ v, label: `${v} ${t('min')}` })), b.dur, 'bk-dur', '', 'full')}</div>
        <div class="field"><span class="label">${L('Time of day', 'Время дня')}</span>${seg(PARTS().map((p) => ({ v: p.v, label: p.label })), b.part, 'bk-part', '', 'full')}</div>
      </div>
      <div class="card grid-card">${grid}<p class="legend"><span><i class="lg-free"></i>${t('free')}</span><span><i class="lg-taken"></i>${L('Taken', 'Занято')}</span><span><i class="lg-on"></i>${L('Your choice', 'Ваш выбор')}</span></p></div>
      ${summary}
    </section>`;
  return { title: esc(c.name), back: '#/courts', tab: 'courts', body };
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
      <div class="bk-top"><span class="thumb lg">${clubArt(c)}</span><span class="row-main"><b>${esc(c.name)}</b><small>${esc(dayLabel(b.day))} · <span class="num">${minToHM(b.start)}–${minToHM(b.start + b.dur)}</span></small><small>${t('court_n', { n: b.court })} · <span class="num">${money(b.price, cur)}</span></small></span>
        ${b.status === 'cancelled' ? pill(L('Cancelled', 'Отменена')) : active ? pill(L('Confirmed', 'Подтверждена'), 'pill-green') : pill(L('Played', 'Прошла'))}</div>
      ${b.split ? `<div class="list split">${b.split.map((x) => `<div class="row">${avatar(player(x.id), 32)}<span class="row-main"><b>${esc(nameOf(player(x.id)))}</b></span><span class="row-trail"><span class="num">${money(x.amount, cur)}</span> ${x.paid ? `<span class="ok-text">${L('Paid', 'Оплачено')}</span>` : `<span class="muted">${L('Waiting', 'Ожидает')}</span>`}</span></div>`).join('')}</div>` : ''}
      ${active ? `<div class="btn-row">${unpaid ? `<button type="button" class="btn btn-secondary" data-a="remind" data-id="${b.id}">${icon('bell', 20)}${L('Remind', 'Напомнить')}</button>` : ''}<button type="button" class="btn btn-text danger" data-a="sheet" data-v="confirm" data-k="cancel-booking" data-id="${b.id}">${L('Cancel booking', 'Отменить бронь')}</button></div>` : ''}
    </article>`;
  };
  return {
    title: L('My bookings', 'Мои брони'), back: '#/courts', tab: 'courts',
    body: `${up.length ? `<div class="stack">${up.map(card).join('')}</div>` : `<div class="card">${empty('ticket', L('No upcoming bookings', 'Ближайших броней нет'), L('Pick a club and a free slot to book a court.', 'Выберите клуб и свободное время, чтобы забронировать корт.'), '<a class="btn btn-secondary" href="#/courts">' + t('courts') + '</a>')}</div>`}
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
function bookedSheet(ctx, sh) {
  const b = ctx.s.bookings.find((x) => x.id === sh.id);
  if (!b) return { title: '', body: '' };
  const c = club(b.club);
  const cur = curOf(c.city);
  return {
    title: '', size: 'sm', cls: 'done-sheet',
    body: `<div class="done-view"><span class="done-mark">${icon('check', 32)}</span><h3 class="display">${t('booking_confirmed')}</h3><p class="muted">${t('booking_sub')}</p></div>
      <div class="ticket"><div class="ticket-art">${clubArt(c, 'tk', true)}</div>
        <dl><div><dt>${t('club')}</dt><dd>${esc(c.name)}</dd></div><div><dt>${t('court')}</dt><dd>${t('court_n', { n: b.court })}</dd></div>
        <div><dt>${t('date')}</dt><dd>${esc(dayLabel(b.day))}</dd></div><div><dt>${t('time')}</dt><dd class="num">${minToHM(b.start)}–${minToHM(b.start + b.dur)}</dd></div>
        <div><dt>${t('total')}</dt><dd class="num">${money(b.price, cur)}</dd></div></dl>
        ${b.split ? `<div class="list split">${b.split.map((x) => `<div class="row">${avatar(player(x.id), 32)}<span class="row-main"><b>${esc(nameOf(player(x.id)))}</b></span><span class="row-trail"><span class="num">${money(x.amount, cur)}</span> ${x.paid ? `<span class="ok-text">${L('Paid', 'Оплачено')}</span>` : `<span class="muted">${L('Request sent', 'Запрос отправлен')}</span>`}</span></div>`).join('')}</div>` : ''}
      </div>`,
    foot: `<a class="btn btn-secondary grow" href="#/bookings">${L('My bookings', 'Мои брони')}</a><button type="button" class="btn btn-primary grow" data-a="close-sheet">${t('done')}</button>`,
  };
}
export const sheets = { surface: surfaceSheet, context: contextSheet, booked: bookedSheet };

export const handlers = (app) => {
  const { ui } = app;
  const r = () => app.render();
  const B = () => ui.bk;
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
    'bk-dur'(el) { const b = B(); b.dur = Number(el.dataset.v); if (b.start != null && !rangeFree(b.club, b.day, b.start, b.dur, b.court)) { b.start = null; b.court = null; } r(); },
    'bk-part'(el) { Object.assign(B(), { part: el.dataset.v }); r(); },
    slot(el) {
      const b = B(); const m = Number(el.dataset.m); const k = Number(el.dataset.k);
      if (b.start === m && b.court === k) { b.start = null; b.court = null; r(); return; }
      if (m + b.dur > 23 * 60 || !rangeFree(b.club, b.day, m, b.dur, k)) { app.toast(L(`Court ${k} is not free for ${b.dur} min from ${minHM(m)}`, `Корт ${k} не свободен ${b.dur} мин с ${minHM(m)}`)); return; }
      b.start = m; b.court = k; r();
      requestAnimationFrame(() => { const s = document.getElementById('book-sum'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); });
    },
    'bk-split'() { const b = B(); b.split = !b.split; r(); },
    'bk-with'(el) { const b = B(); const id = el.dataset.v; const i = b.with.indexOf(id); if (i >= 0) b.with.splice(i, 1); else if (b.with.length < 3) b.with.push(id); r(); },
    book() {
      const b = B();
      if (b.start == null) return;
      const c = club(b.club);
      const total = Math.round((c.price * b.dur) / 60);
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
export { freeCourts };
