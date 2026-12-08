// Raketo concept: single responsive app. Hash router, layout per width, sheets, toasts, push banners.
import { CITIES, ME_ID } from './data.js';
import { store, act, player, city, unreadMessages, unreadNotifs, actionBadge, resumeSimulations } from './store.js';
import { t, L, pick, lang } from './i18n.js';
import { icon, avatar, logoMark, esc, levelBadge } from './ui.js';
import { seg, sportItems, sportIc } from './parts.js';
import * as S from './screens.js';
import * as PL from './play.js';
import * as P from './pages.js';
import * as SH from './sheets.js';
import * as OB from './onboarding.js';

// ---------------------------------------------------------------------------
// routes
// ---------------------------------------------------------------------------
const ROUTES = {
  home: S.home, ratings: S.ratings, feed: S.activity, courts: S.courts, club: S.clubScreen, bookings: S.bookingsScreen,
  tournaments: P.tournamentsScreen, tournament: P.tournamentScreen, communities: P.communitiesScreen, community: P.communityScreen,
  messages: P.messages, chat: P.chatScreen, profile: P.profile, player: P.profile, stats: P.statsScreen, achievements: P.achievementsScreen,
  premium: P.premiumScreen, search: P.searchScreen, notifications: P.notificationsScreen, settings: P.settingsScreen,
  match: PL.matchScreen, americano: PL.americanoScreen, live: PL.liveScreen, welcome: OB.onboardingScreen,
};
function parseHash() {
  const h = (location.hash || '').replace(/^#\/?/, '');
  const [name, id, extra] = h.split('/').map((x) => decodeURIComponent(x || ''));
  if (!name || !ROUTES[name]) return { name: 'home', id: null, key: 'home' };
  return { name, id: id || null, extra: extra || null, key: `${name}/${id || ''}` };
}
const MOBILE_TABS = [['home', 'home', 'home'], ['ratings', 'crown', 'ratings'], ['feed', 'bolt', 'activity'], ['courts', 'pin', 'courts'], ['messages', 'chat', 'messages']];
const SIDE_MAIN = [['home', 'home'], ['feed', 'bolt'], ['ratings', 'crown'], ['courts', 'pin'], ['tournaments', 'trophy'], ['communities', 'users'], ['messages', 'chat']];
const SIDE_MORE = [['stats', 'chart'], ['achievements', 'award'], ['bookings', 'ticket'], ['premium', 'star']];
const SIDE_LABEL = {
  home: () => t('home'), feed: () => t('activity'), ratings: () => t('ratings'), courts: () => t('courts'), tournaments: () => t('tournaments'),
  communities: () => L('Communities', 'Сообщества'), messages: () => t('messages'), stats: () => L('Statistics', 'Статистика'),
  achievements: () => t('achievements'), bookings: () => L('My bookings', 'Мои брони'), premium: () => t('premium'),
};
const modeOf = (w) => (w < 768 ? 'mobile' : w < 1100 ? 'tablet' : 'desktop');

// ---------------------------------------------------------------------------
export function createApp(host) {
  const ui = {
    sheet: null, toast: null, anim: 'fade', in: {}, drafts: {}, scroll: {},
    f: { sport: store.s.sport, day: 'all', time: 'any', format: 'any', near: false, dist: 'any' },
    rbTab: 'board', rbScope: 'city', rbPeriod: 'all', rbTier: null,
    feedType: 'all', feedSport: false, fFree: false, fIO: 'all', fSurface: null, cSort: 'dist', cityView: 'list', mapSel: null, bk: null,
    bkTab: 'up', h2hA: ME_ID, h2hB: null, chatId: null, ob: null, liveOpts: null,
  };
  const app = { ui, root: null, route: parseHash() };
  host.innerHTML = '<div class="rk" id="rk"><div class="rk-view"></div><div class="rk-toasts" aria-live="polite"></div><div class="rk-banner" aria-live="polite"></div></div>';
  const rk = host.querySelector('.rk');
  const view = rk.querySelector('.rk-view');
  const toastsEl = rk.querySelector('.rk-toasts');
  const bannerEl = rk.querySelector('.rk-banner');
  app.root = rk;
  let mode = modeOf(window.innerWidth);

  // ---------- theme ----------
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  function applyTheme() {
    const th = store.s.theme === 'system' ? (mq.matches ? 'light' : 'dark') : store.s.theme;
    document.documentElement.dataset.theme = th;
    rk.dataset.theme = th;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th === 'light' ? '#F6F3EC' : '#070D24');
    document.documentElement.lang = lang();
  }
  mq.addEventListener ? mq.addEventListener('change', () => { applyTheme(); }) : mq.addListener(applyTheme);

  // ---------- history ----------
  let idx = (history.state && history.state.i) || 0;
  if (!history.state || history.state.i == null) history.replaceState({ i: 0 }, '');
  function applyRoute(anim) {
    const prev = app.route;
    app.route = parseHash();
    if (anim === 'push' || anim === 'fade') delete ui.scroll[`main:${app.route.key}`];
    ui.anim = prev && prev.key === app.route.key ? null : anim;
    if (app.route.name === 'ratings') ui.rbTab = app.route.id === 'h2h' ? 'h2h' : (prev && prev.name === 'ratings' ? ui.rbTab : 'board');
    if (app.route.name === 'chat' && app.route.id) ui.chatId = app.route.id;
    render();
    if (anim !== 'pop') onEnter();
  }
  function onEnter() {
    const scr = app.lastScr;
    if (scr && scr.autofocus) setTimeout(() => { const el = view.querySelector(`[data-fk="${scr.autofocus}"]`); if (el && mode !== 'mobile') el.focus(); }, 60);
  }
  function go(hash, replace = false) {
    if (!hash.startsWith('#')) hash = `#${hash}`;
    const hadSheet = !!ui.sheet;
    if (hadSheet) { ui.sheet = null; }
    if (hash === location.hash && !hadSheet) { render(); return; }
    if (hadSheet && history.state && history.state.sheet) history.replaceState({ i: idx }, '', hash);
    else if (replace) history.replaceState({ i: idx }, '', hash);
    else { idx += 1; history.pushState({ i: idx }, '', hash); }
    applyRoute(replace ? 'fade' : 'push');
  }
  function back() {
    if (idx > 0) history.back();
    else go(app.lastScr && app.lastScr.back ? app.lastScr.back : '#/home', true);
  }
  window.addEventListener('popstate', (e) => {
    const st = e.state || {};
    const newI = st.i ?? 0;
    if (ui.sheet && !st.sheet) {
      idx = newI;
      const r = parseHash();
      if (r.key !== app.route.key) { ui.sheet = null; applyRoute('pop'); return; }
      closeSheetAnim();
      return;
    }
    const dir = newI < idx ? 'pop' : 'push';
    idx = newI;
    const r = parseHash();
    if (r.key === app.route.key) { render(); return; }
    applyRoute(dir);
  });

  // ---------- sheets ----------
  function openSheet(type, extra = {}) {
    const wasOpen = !!ui.sheet;
    ui.sheet = { type, fresh: !wasOpen, ...extra };
    if (!wasOpen) { idx += 1; history.pushState({ i: idx, sheet: true }, '', location.hash); }
    render();
  }
  function closeSheetAnim() {
    if (!ui.sheet || ui.sheet.closing) return;
    const sh = ui.sheet;
    sh.closing = true;
    render();
    setTimeout(() => { if (ui.sheet === sh) { ui.sheet = null; render(); } }, 220);
  }
  function closeSheet() {
    if (!ui.sheet) return;
    if (history.state && history.state.sheet) history.back();
    else closeSheetAnim();
  }
  function openCreate(preset = {}) {
    openSheet('create', { draft: SH.newCreateDraft(store.s, preset) });
  }

  // ---------- toasts & push banners ----------
  let toastTimer = 0;
  function toast(text) {
    clearTimeout(toastTimer);
    toastsEl.innerHTML = `<div class="toast enter" role="status">${icon('check', 16)}<span>${esc(text)}</span></div>`;
    toastTimer = setTimeout(() => { const el = toastsEl.firstElementChild; if (el) { el.classList.add('leave'); setTimeout(() => { if (toastsEl.firstElementChild === el) toastsEl.innerHTML = ''; }, 220); } }, 2600);
  }
  let bannerTimer = 0;
  store.onNotify((n) => {
    if (!store.s.onboarded || app.route.name === 'live') return;
    clearTimeout(bannerTimer);
    bannerEl.innerHTML = `<a class="banner enter" href="${n.link || '#/notifications'}" data-a="banner" data-id="${n.id}">${logoMark(30)}<span><small>Raketo · ${L('now', 'сейчас')}</small><b>${esc(pick(n.text))}</b></span></a>`;
    bannerTimer = setTimeout(() => { const el = bannerEl.firstElementChild; if (el) { el.classList.add('leave'); setTimeout(() => { if (bannerEl.firstElementChild === el) bannerEl.innerHTML = ''; }, 260); } }, 4200);
  });

  // ---------- layout pieces ----------
  function ctxChip(s, compact = false) {
    return `<button type="button" class="ctx-chip" data-a="sheet" data-v="context" aria-label="${t('city_sport')}">${icon('pin', 15)}<span>${pick(city(s.city).name)}</span>${compact ? '' : `<i class="sep"></i>${sportIc(s.sport, 15)}<span>${t(`sp_${s.sport}`)}</span>`}${icon('down', 15)}</button>`;
  }
  function bell(nNotif, panel) {
    const inner = `${icon('bell', 22)}${nNotif ? `<span class="dot-badge">${nNotif > 9 ? '9+' : nNotif}</span>` : ''}`;
    return panel ? `<button type="button" class="ic-btn bell" data-a="sheet" data-v="notifications" aria-label="${t('notifications')}">${inner}</button>`
      : `<a class="ic-btn bell" href="#/notifications" aria-label="${t('notifications')}">${inner}</a>`;
  }
  function sidebar(s, scr) {
    const nUnread = unreadMessages();
    const badge = actionBadge();
    const act0 = scr.deskTab || (scr.tab === 'courts' ? 'courts' : scr.tab) || app.route.name;
    const item = ([k, ic]) => `<a class="nav-i${act0 === k ? ' on' : ''}" href="#/${k}" aria-current="${act0 === k ? 'page' : 'false'}" title="${SIDE_LABEL[k]()}">
      <span class="nav-ic">${icon(ic, 20)}${k === 'messages' && nUnread ? `<span class="dot-badge">${nUnread}</span>` : ''}</span><span class="nav-l">${SIDE_LABEL[k]()}</span>${k === 'messages' && nUnread ? `<span class="badge">${nUnread}</span>` : ''}</a>`;
    const me = player(ME_ID);
    return `<aside class="side" aria-label="${t('navigation')}">
      <a class="brand" href="#/home">${logoMark(32)}<span>raketo</span></a>
      <button type="button" class="btn primary side-create" data-a="sheet" data-v="create" aria-label="${t('create_match')}">${icon('plus', 20)}<span>${t('create_match')}</span>${badge ? `<span class="dot-badge">${badge}</span>` : ''}</button>
      <nav class="nav">${SIDE_MAIN.map(item).join('')}</nav>
      <nav class="nav more"><small class="nav-h">${L('You', 'Вы')}</small>${SIDE_MORE.map(item).join('')}</nav>
      <div class="side-foot">
        <a class="side-me${act0 === 'profile' ? ' on' : ''}" href="#/profile" title="${t('profile')}">${avatar(me, 36)}<span><b>${esc(s.me.name)}</b><small>${levelBadge(s.me.ratings[s.sport], 'xs')}${s.me.premium ? ` <span class="prem-dot">${icon('star', 11)}</span>` : ''}</small></span></a>
        <a class="ic-btn${act0 === 'settings' ? ' on' : ''}" href="#/settings" aria-label="${t('settings')}" title="${t('settings')}">${icon('gear', 20)}</a>
      </div>
    </aside>`;
  }
  function deskTop(s, scr) {
    const nNotif = unreadNotifs();
    const isMain = SIDE_MAIN.some(([k]) => k === app.route.name) || app.route.name === 'home';
    const hr = new Date().getHours();
    const greet = hr < 12 ? t('good_morning') : hr < 18 ? t('good_afternoon') : t('good_evening');
    const title = scr.head === 'home' ? `${greet}, ${esc(s.me.name.split(' ')[0])}` : esc(scr.title);
    return `<header class="top">
      ${!isMain || scr.back && scr.head === 'nav' ? `<button type="button" class="ic-btn back" data-a="back" aria-label="${t('back')}">${icon('left', 22)}</button>` : ''}
      <div class="top-title"><h1>${title}</h1>${scr.sub ? `<small>${scr.sub}</small>` : ''}</div>
      <span class="sp"></span>
      <a class="top-search" href="#/search">${icon('search', 18)}<span>${L('Search players, clubs, tournaments', 'Поиск игроков, клубов, турниров')}</span></a>
      ${ctxChip(s, mode === 'tablet')}
      ${bell(nNotif, true)}
    </header>`;
  }
  function mobileHead(s, scr) {
    const nNotif = unreadNotifs();
    const search = `<a class="ic-btn" href="#/search" aria-label="${L('Search', 'Поиск')}">${icon('search', 22)}</a>`;
    if (scr.head === 'home') {
      const hr = new Date().getHours();
      const greet = hr < 12 ? t('good_morning') : hr < 18 ? t('good_afternoon') : t('good_evening');
      return `<header class="m-home">
        <div class="m-row">
          <a class="m-me" href="#/profile" aria-label="${t('profile')}">${avatar(player(ME_ID), 44)}</a>
          <span class="m-greet"><small>${greet}</small><b>${esc(s.me.name.split(' ')[0])}</b></span>
          <span class="sp"></span>${search}${bell(nNotif, false)}
        </div>
        <div class="m-row ctx">${ctxChip(s, true)}${seg('m-sport', sportItems(), s.sport, 'set-sport', 'sm grow')}</div>
      </header>`;
    }
    if (scr.head === 'large') {
      return `<header class="m-large">
        <div class="m-row"><h1>${esc(scr.title)}</h1><span class="sp"></span>${search}${bell(nNotif, false)}</div>
        ${scr.ctxChip ? ctxChip(s) : ''}
      </header>`;
    }
    return `<header class="m-nav${scr.bare ? ' over' : ''}">
      <button type="button" class="ic-btn back" data-a="back" aria-label="${t('back')}">${icon('left', 22)}</button>
      <span class="m-nav-title">${esc(scr.title)}</span>
      <span class="m-nav-r">${scr.navRight || ''}</span>
    </header>`;
  }
  function tabbar(scr) {
    const nUnread = unreadMessages();
    const cur = scr.tab || '';
    return `<nav class="tabbar" aria-label="${t('navigation')}">${MOBILE_TABS.map(([k, ic, lbl]) => `<a class="tb${cur === k ? ' on' : ''}" href="#/${k}" aria-current="${cur === k ? 'page' : 'false'}">
      <span class="tb-ic">${icon(ic, 22)}${k === 'messages' && nUnread ? `<span class="dot-badge">${nUnread}</span>` : ''}</span><small>${t(lbl)}</small></a>`).join('')}</nav>`;
  }

  // ---------- render ----------
  function ctx() { return { s: store.s, ui, mode, desk: mode !== 'mobile', route: app.route }; }
  let rendering = false;
  function render() {
    if (rendering) return;
    rendering = true;
    try { renderNow(); } finally { rendering = false; }
  }
  function renderNow() {
    const s = store.s;
    // onboarding gate
    if (!s.onboarded && app.route.name !== 'welcome') { history.replaceState({ i: idx }, '', '#/welcome'); app.route = parseHash(); }
    if (s.onboarded && app.route.name === 'welcome') { history.replaceState({ i: idx }, '', '#/home'); app.route = parseHash(); }
    // remember scroll, focus, segmented control positions
    view.querySelectorAll('[data-sk]').forEach((el) => { ui.scroll[el.dataset.sk] = [el.scrollTop, el.scrollLeft]; });
    const segs = {};
    view.querySelectorAll('.seg[data-seg]').forEach((el) => { segs[el.dataset.seg] = el.style.getPropertyValue('--i'); });
    const ae = document.activeElement;
    let focus = null;
    if (ae && view.contains(ae)) focus = { fk: ae.dataset.fk, a: ae.dataset.a, v: ae.dataset.v, id: ae.dataset.id, k: ae.dataset.k, start: ae.selectionStart, end: ae.selectionEnd };

    const c = ctx();
    const r = app.route;
    const fn = ROUTES[r.name];
    let scr;
    try { scr = fn(c, r) || {}; } catch (err) { console.error(err); scr = { title: 'Raketo', body: `<div class="empty">${icon('info', 28)}<b>${L('Something went wrong', 'Что-то пошло не так')}</b><p><a class="link" href="#/home">${t('home')}</a></p></div>`, head: 'nav' }; }
    app.lastScr = scr;
    const key = r.key;
    const animCls = ui.anim ? ` anim-${ui.anim}` : '';
    let html;
    if (scr.full) {
      html = `<div class="shell full" data-route="${r.name}"><div class="full-view${animCls}">${scr.body}</div></div>`;
    } else if (mode === 'mobile') {
      const showTabs = !scr.hideTabbar;
      html = `<div class="shell m${showTabs ? ' has-tabs' : ''}" data-route="${r.name}">
        <main class="main">
          <div class="scroll${scr.fill ? ' fill' : ''}" data-sk="main:${key}">
            ${mobileHead(s, scr)}
            <div class="content${scr.bare ? ' bare' : ''}${scr.fill ? ' fill' : ''}${scr.noPad ? ' nopad' : ''}${animCls}">${scr.body}</div>
          </div>
        </main>
        ${scr.fab ? `<button type="button" class="fab" data-a="sheet" data-v="create" aria-label="${t('create_match')}">${icon('plus', 24)}<span>${t('match_btn')}</span>${actionBadge() ? `<span class="dot-badge">${actionBadge()}</span>` : ''}</button>` : ''}
        ${showTabs ? tabbar(scr) : ''}
      </div>`;
    } else {
      html = `<div class="shell d ${mode}" data-route="${r.name}">
        ${sidebar(s, scr)}
        <main class="main">
          ${deskTop(s, scr)}
          <div class="scroll${scr.fill ? ' fill' : ''}" data-sk="main:${key}">
            <div class="content${scr.bare ? ' bare' : ''}${scr.fill ? ' fill' : ''}${animCls}">${scr.body}</div>
          </div>
        </main>
      </div>`;
    }
    view.innerHTML = html + SH.renderSheet(c);
    rk.dataset.mode = mode;

    // restore
    view.querySelectorAll('[data-sk]').forEach((el) => {
      if (el.dataset.bottom) { el.scrollTop = el.scrollHeight; return; }
      const sv = ui.scroll[el.dataset.sk];
      if (sv) { el.scrollTop = sv[0]; el.scrollLeft = sv[1]; }
    });
    navSolid();
    view.querySelectorAll('.seg[data-seg]').forEach((el) => {
      const old = segs[el.dataset.seg];
      const now = el.style.getPropertyValue('--i');
      if (old !== undefined && old !== '' && old !== now) {
        el.style.setProperty('--i', old);
        el.classList.add('no-anim');
        void el.offsetWidth;
        el.classList.remove('no-anim');
        requestAnimationFrame(() => el.style.setProperty('--i', now));
      }
    });
    if (focus) {
      let el = null;
      if (focus.fk) el = view.querySelector(`[data-fk="${focus.fk}"]`);
      else if (focus.a) el = [...view.querySelectorAll(`[data-a="${focus.a}"]`)].find((x) => x.dataset.v === focus.v && x.dataset.id === focus.id && x.dataset.k === focus.k);
      if (el) {
        el.focus({ preventScroll: true });
        if (focus.fk && focus.start != null && el.setSelectionRange) { try { el.setSelectionRange(focus.start, focus.end); } catch (e) { /* noop */ } }
      }
    }
    if (ui.sheet && ui.sheet.fresh) {
      ui.sheet.fresh = false;
      const first = view.querySelector('.sheet .sheet-head .ic-btn');
      if (first && (!focus || !focus.fk)) first.focus({ preventScroll: true });
    }
    ui.anim = null;
    document.title = scr.full && r.name === 'welcome' ? 'Raketo' : `${scr.title || 'Raketo'} · Raketo`;
    if (scr.chatId) { const ch = s.chats.find((x) => x.id === scr.chatId); if (ch && ch.unread) setTimeout(() => act.readChat(scr.chatId), 400); }
  }
  let scheduled = false;
  function scheduleRender() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => { scheduled = false; applyTheme(); render(); });
  }
  store.subscribe(scheduleRender);

  // ---------- actions ----------
  Object.assign(app, {
    render, go, back, toast, openSheet, closeSheet, openCreate,
    newScoreDraft: SH.newScoreDraft,
    closePanels() { if (ui.sheet) { ui.sheet = null; if (history.state && history.state.sheet) history.replaceState({ i: idx }, '', location.hash); } },
    focusLater(fk) { setTimeout(() => { const el = view.querySelector(`[data-fk="${fk}"]`); if (el) el.focus(); }, 30); },
    resetDemo() {
      ui.sheet = null; ui.ob = null; ui.bk = null; ui.in = {}; ui.drafts = {}; ui.scroll = {};
      store.reset();
      ui.f = { sport: store.s.sport, day: 'all', time: 'any', format: 'any', near: false, dist: 'any' };
      history.replaceState({ i: idx }, '', '#/welcome');
      applyTheme();
      applyRoute('fade');
      resumeSimulations();
    },
  });
  const H = {
    noop() {},
    back() { back(); },
    sheet(el) {
      const type = el.dataset.v;
      if (type === 'create') { const k = el.dataset.k; openCreate(k === 'americano' ? { format: 'americano' } : k === 'open' ? { mode: 'open' } : {}); return; }
      openSheet(type, SH.sheetPrep(type, el, store.s, ui));
    },
    'close-sheet'() { closeSheet(); },
    'set-sport'(el) { ui.f.sport = el.dataset.v; act.setSport(el.dataset.v); },
    'set-city'(el) { ui.mapSel = null; ui.bk = null; act.setCity(el.dataset.v); },
    toast(el) { toast(el.dataset.v); },
    share(el) {
      const url = `${location.href.split('#')[0]}${el.dataset.v || location.hash}`;
      if (navigator.share && mode === 'mobile') { navigator.share({ title: 'Raketo', url }).catch(() => {}); return; }
      try { navigator.clipboard.writeText(url).then(() => toast(t('link_copied')), () => toast(t('link_copied'))); } catch (e) { toast(t('link_copied')); }
    },
    'invite-player'(el) { openCreate({ invites: [el.dataset.id], mode: 'invite', step: 1 }); },
    'message-player'(el) { const id = act.directChat(el.dataset.id); go(`#/chat/${id}`); },
    'open-player'(el) { go(`#/player/${el.dataset.id === ME_ID ? 'me' : el.dataset.id}`); },
    banner(el) { act.readNotif(el.dataset.id); bannerEl.innerHTML = ''; return 'nav'; },
    'reset-demo'() { openSheet('confirm-reset', {}); },
  };
  [S.handlers(app), PL.handlers(app), P.handlers(app), SH.handlers(app), OB.handlers(app)].forEach((h) => {
    Object.keys(h).forEach((k) => { if (!H[k]) H[k] = h[k]; });
  });

  // ---------- events ----------
  rk.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a], a[href]');
    if (!el || !rk.contains(el)) return;
    if (el.tagName === 'FORM') return;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const a = el.dataset.a;
    const fn = a ? H[a] : null;
    let res;
    if (fn) {
      if (el.tagName === 'A') e.preventDefault();
      else e.preventDefault();
      res = fn(el, e);
    }
    if (el.tagName === 'A' && (!fn || res === 'nav')) {
      const href = el.getAttribute('href') || '';
      if (href.startsWith('#/')) { e.preventDefault(); go(href); }
    }
  });
  rk.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-a]');
    if (!f) return;
    e.preventDefault();
    const id = f.dataset.id;
    if (f.dataset.a === 'send') {
      const text = (ui.drafts[id] || '').trim();
      if (!text) return;
      ui.drafts[id] = '';
      act.sendMessage(id, text);
      setTimeout(() => act.receiveReply(id), 1400 + Math.random() * 900);
    } else if (f.dataset.a === 'comment') {
      const text = (ui.in.cdraft || '').trim();
      if (!text) return;
      ui.in.cdraft = '';
      act.addComment(id, text);
    } else if (f.dataset.a === 'fcomment') {
      const text = (ui.in.fcdraft || '').trim();
      if (!text) return;
      ui.in.fcdraft = '';
      act.addFeedComment(id, text);
    }
  });
  rk.addEventListener('input', (e) => {
    const el = e.target;
    const k = el.dataset.in;
    if (!k) return;
    if (k === 'draft') ui.drafts[el.dataset.id] = el.value;
    else if (k.startsWith('d:')) { if (ui.sheet && ui.sheet.draft) ui.sheet.draft[k.slice(2)] = el.value; }
    else if (k.startsWith('sh:')) { if (ui.sheet) ui.sheet[k.slice(3)] = el.value; }
    else if (k.startsWith('ob:')) { if (ui.ob) ui.ob[k.slice(3)] = el.value; }
    else ui.in[k] = el.value;
    if (el.dataset.live) render();
  });
  // transparent nav over a hero turns solid once the hero scrolls away
  function navSolid() {
    const nav = view.querySelector('.m-nav.over');
    if (!nav) return;
    const sc = view.querySelector('.shell.m .scroll');
    nav.classList.toggle('solid', !!sc && sc.scrollTop > 140);
  }
  rk.addEventListener('scroll', (e) => { if (e.target.classList && e.target.classList.contains('scroll')) navSolid(); }, true);
  rk.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (ui.sheet) { closeSheet(); e.stopPropagation(); return; }
      if (app.lastScr && (app.lastScr.head === 'nav' || app.lastScr.full) && app.route.name !== 'welcome') back();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-a], g[data-a]')) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    if (e.key === 'Enter' && e.target.matches('input[data-in="search"]') && e.target.value.trim()) act.addRecent(e.target.value.trim());
  });

  // chart hover layer
  rk.addEventListener('pointermove', (e) => {
    const ch = e.target.closest('.chart');
    if (!ch || !ch.dataset.chart) return;
    const pts = JSON.parse(ch.dataset.chart);
    const rect = ch.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(p.x - fx) < Math.abs(pts[best].x - fx)) best = i; });
    const p = pts[best];
    const tip = ch.querySelector('.chart-tip'), cross = ch.querySelector('.chart-cross'), dot = ch.querySelector('.chart-dot.hov');
    if (!tip || !cross || !dot) return;
    tip.hidden = cross.hidden = dot.hidden = false;
    cross.style.left = dot.style.left = `${p.x * 100}%`;
    dot.style.top = `${p.y * 100}%`;
    tip.style.left = `${Math.min(86, Math.max(14, p.x * 100))}%`;
    tip.style.top = `${p.y * 100}%`;
    const prev = best > 0 ? p.r - pts[best - 1].r : 0;
    tip.innerHTML = `<small>${esc(p.l)}</small><b>${p.r.toFixed(3)}</b>${best > 0 ? `<span class="delta ${prev >= 0 ? 'up' : 'down'} sm">${prev >= 0 ? '+' : '−'}${Math.abs(prev).toFixed(3)}</span>` : ''}`;
  });
  rk.addEventListener('pointerleave', (e) => {
    if (!e.target.classList || !e.target.classList.contains('chart')) return;
    rk.querySelectorAll('.chart-tip, .chart-cross, .chart-dot.hov').forEach((x) => { x.hidden = true; });
  }, true);

  // swipe down to close bottom sheets
  let drag = null;
  rk.addEventListener('pointerdown', (e) => {
    if (mode !== 'mobile' || !ui.sheet) return;
    const handle = e.target.closest('.sheet-drag');
    const sheetEl = e.target.closest('.sheet');
    if (!sheetEl) return;
    const body = sheetEl.querySelector('.sheet-body');
    if (!handle && !(body && body.contains(e.target) && body.scrollTop <= 0)) return;
    if (e.target.closest('button, a, input, textarea, select') && !handle) return;
    drag = { y0: e.clientY, t0: performance.now(), el: sheetEl, dy: 0, handle: !!handle, id: e.pointerId, active: false };
  });
  rk.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.active) {
      if (dy > 8) { drag.active = true; drag.el.classList.add('dragging'); try { drag.el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ } }
      else if (dy < -8) { drag = null; return; } else return;
    }
    drag.dy = Math.max(0, dy);
    drag.el.style.transform = `translateY(${drag.dy}px)`;
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    if (!d.active) return;
    d.el.classList.remove('dragging');
    const v = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > 110 || v > 0.6) { d.el.style.transform = ''; closeSheet(); }
    else { d.el.style.transition = 'transform .2s ease'; d.el.style.transform = ''; setTimeout(() => { d.el.style.transition = ''; }, 220); }
  };
  rk.addEventListener('pointerup', endDrag);
  rk.addEventListener('pointercancel', endDrag);

  // ---------- layout mode on resize / orientation ----------
  let rz = 0;
  const onResize = () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => {
      const m = modeOf(window.innerWidth);
      if (m !== mode) { mode = m; if (ui.sheet) ui.sheet.fresh = false; render(); }
    });
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  // ---------- boot ----------
  applyTheme();
  applyRoute('fade');
  resumeSimulations();
  window.__raketo = app;
  return app;
}

createApp(document.getElementById('app'));
void CITIES;
