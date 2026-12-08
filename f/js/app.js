// Concept F · Noir. App shell: hash router, rail and floating pill bar, sheets, toasts, banners, event delegation.
import { ME_ID } from '../../core/data.js';
import { store, act, player, unreadMessages, unreadNotifs, resumeSimulations } from '../../core/store.js';
import { t, L, lang, pick } from '../../core/i18n.js';
import { icon, avatar, esc, badge } from './ui.js';
import * as home from './home.js';
import * as play from './play.js';
import * as create from './create.js';
import * as courts from './courts.js';
import * as rating from './rating.js';
import * as me from './me.js';
import * as social from './social.js';
import * as onboarding from './onboarding.js';

const UIKEY = 'raketo-f-ui-v1';
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(UIKEY) || '{}'); } catch (e) { prefs = {}; }
const savePrefs = () => { try { localStorage.setItem(UIKEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } };

const ui = {
  theme: prefs.theme || 'dark',
  sheet: null,
  in: {},
  f: { sport: null, day: 'all', time: 'any', level: 'any', format: 'any', dist: 'any' },
  cf: { free: false, indoor: 'any', surface: 'any' },
  ob: { step: 0, sports: ['tennis'], city: 'phuket', answers: [], provider: null, name: '' },
};

const appEl = document.getElementById('app');
const sheetRoot = document.getElementById('sheet-root');
const mqDesk = matchMedia('(min-width: 1100px)');
const mqTab = matchMedia('(min-width: 768px)');
const mqDark = matchMedia('(prefers-color-scheme: dark)');
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');

const ROUTES = {
  home: home.homeScreen,
  play: play.playScreen, match: play.matchScreen, live: play.liveScreen, americano: play.americanoScreen, player: play.playerScreen,
  courts: courts.courtsScreen, club: courts.clubScreen, bookings: courts.bookingsScreen,
  rating: rating.ratingScreen, leaderboard: rating.leaderboardScreen, h2h: rating.h2hScreen,
  profile: me.profileScreen, stats: me.statsScreen, achievements: me.achievementsScreen, archive: me.archiveScreen,
  privacy: me.privacyScreen, premium: me.premiumScreen, settings: me.settingsScreen,
  tournaments: social.tournamentsScreen, tournament: social.tournamentScreen, community: social.communityScreen,
  messages: social.messagesScreen, chat: social.chatScreen, notifications: social.notificationsScreen, search: social.searchScreen,
};
const SHEETS = { ...create.sheets, ...play.sheets, ...courts.sheets, ...rating.sheets, ...me.sheets, ...social.sheets };

function parseRoute() {
  const h = (location.hash || '#/home').replace(/^#\/?/, '');
  const [name, id, sub] = h.split('/').map((x) => decodeURIComponent(x || ''));
  if (name === 'player' && (id === 'me' || id === ME_ID)) return { name: 'profile', id: null, sub: null, raw: `#/${h}` };
  return { name: ROUTES[name] ? name : 'home', id: id || null, sub: sub || null, raw: `#/${h}` };
}

const app = {
  ui,
  route: parseRoute(),
  get desk() { return mqDesk.matches; },
  get tablet() { return mqTab.matches && !mqDesk.matches; },
  get mode() { return mqDesk.matches ? 'desk' : mqTab.matches ? 'tablet' : 'mobile'; },
  render: () => schedule(),
  renderNow: () => render(),
  go(hash, replace = false) {
    if (ui.sheet) {
      ui.sheet = null;
      document.body.classList.remove('locked');
      history.replaceState(null, '', hash);
      applyRoute();
      return;
    }
    if (hash === location.hash) { render(); return; }
    if (replace) location.replace(hash); else location.hash = hash;
  },
  back(fallback = '#/home') {
    if (history.length > 1 && app.navDepth > 0) history.back(); else app.go(fallback, true);
  },
  navDepth: 0,
  openSheet(type, data = {}) {
    const had = !!ui.sheet;
    ui.sheet = { type, fresh: !had, ...data };
    if (!had) history.pushState({ sheet: true }, '', location.href);
    document.body.classList.add('locked');
    render();
  },
  closeSheet(fromPop = false) {
    if (!ui.sheet) return;
    if (!fromPop && history.state && history.state.sheet) { history.back(); return; }
    const wrap = sheetRoot.querySelector('.sheet-wrap');
    const done = () => { ui.sheet = null; document.body.classList.remove('locked'); render(); };
    if (wrap && !mqReduce.matches) { wrap.classList.add('leave'); setTimeout(done, 180); } else done();
  },
  toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 2900);
  },
  setTheme(th) { ui.theme = th; prefs.theme = th; savePrefs(); applyTheme(); render(); },
  resetDemo() {
    store.reset();
    store.update((s) => { s.onboarded = false; });
    ui.sheet = null; ui.ob = { step: 0, sports: ['tennis'], city: 'phuket', answers: [], provider: null, name: '' };
    document.body.classList.remove('locked');
    history.replaceState(null, '', '#/home');
    applyRoute();
    app.toast(t('demo_reset'));
  },
};
window.__raketoF = app;

function applyTheme() {
  const th = ui.theme === 'system' ? (mqDark.matches ? 'dark' : 'light') : ui.theme;
  document.documentElement.dataset.theme = th;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = th === 'dark' ? '#0B0B0C' : '#F4F2EE';
}

// ---------- layout ----------
const TABS = [
  ['home', 'home', () => t('home')],
  ['play', 'play', () => L('Play', 'Игра')],
  ['courts', 'court', () => t('courts')],
  ['rating', 'rating', () => L('Rating', 'Рейтинг')],
  ['profile', 'user', () => t('profile')],
];
const MORE = [
  ['tournaments', 'trophy', () => t('tournaments')],
  ['community', 'users', () => L('Community', 'Сообщества')],
  ['messages', 'chat', () => t('messages')],
];

const mark = (size = 22) => `<span class="mark" aria-hidden="true">${icon('mark', size)}</span>`;
function rail(v) {
  const s = store.s;
  const link = (key, ic, label, n = 0, cls = '') => `<a class="rail-link${v.tab === key ? ' on' : ''}${cls}" href="#/${key}" ${v.tab === key ? 'aria-current="page"' : ''}><span class="rail-ic">${icon(ic, 22)}${badge(n)}</span><span class="rail-lab">${label}</span></a>`;
  const meP = player(ME_ID);
  return `<aside class="rail" aria-label="${t('navigation')}">
    <a class="rail-brand" href="#/home" aria-label="Raketo">${mark()}</a>
    <nav class="rail-nav">
      ${TABS.map(([k, ic, lab]) => link(k, ic, lab())).join('')}
      <span class="rail-gap" aria-hidden="true"></span>
      ${MORE.map(([k, ic, lab]) => link(k, ic, lab(), k === 'messages' ? unreadMessages() : 0)).join('')}
    </nav>
    <div class="rail-foot">
      ${link('premium', 'crown', s.me.premium ? t('premium') : L('Membership', 'Членство'), 0, ' prem')}
      <a class="rail-link${v.tab === 'settings' ? ' on' : ''}" href="#/settings" ${v.tab === 'settings' ? 'aria-current="page"' : ''}>${avatar(meP, 32)}<span class="rail-lab">${t('settings')}</span></a>
    </div>
  </aside>`;
}
const searchBtn = () => `<a class="icon-btn" href="#/search" aria-label="${L('Search', 'Поиск')}">${icon('search', 22)}</a>`;
function bellBtn() {
  const n = unreadNotifs();
  return `<a class="icon-btn" href="#/notifications" aria-label="${t('notifications')}${n ? `, ${n}` : ''}">${icon('bell', 22)}${n ? '<i class="dot" aria-hidden="true"></i>' : ''}</a>`;
}
function msgBtn() {
  const m = unreadMessages();
  return `<a class="icon-btn" href="#/messages" aria-label="${t('messages')}${m ? `, ${m}` : ''}">${icon('chat', 22)}${m ? '<i class="dot" aria-hidden="true"></i>' : ''}</a>`;
}
app.topIcons = () => (mqTab.matches ? `${searchBtn()}${bellBtn()}` : `${msgBtn()}${bellBtn()}`);
function topbar(v) {
  // phones only, and only on nested pages: back, title, the page's own quiet action
  if (!v.back) return '';
  return `<header class="topbar"><div class="topbar-in"><button type="button" class="icon-btn back" data-a="back" data-v="${esc(v.back)}" aria-label="${t('back')}">${icon('left', 24)}</button><h1 class="top-title">${v.title}</h1><span class="top-actions">${v.tools || ''}</span></div></header>`;
}
function tabbar(v) {
  const cur = ['tournaments', 'community', 'premium', 'settings'].includes(v.tab) ? 'profile' : TABS.some(([k]) => k === v.tab) ? v.tab : 'home';
  return `<nav class="tabbar" aria-label="${t('navigation')}">${TABS.map(([k, ic, lab]) => `<a class="tab${cur === k ? ' on' : ''}" href="#/${k}" ${cur === k ? 'aria-current="page"' : `aria-label="${lab()}"`}>${icon(ic, 22)}<span>${lab()}</span></a>`).join('')}</nav>`;
}
function pageHead(v) {
  if (v.noHead) return '';
  const tab = mqTab.matches;
  const split = mqDesk.matches && !v.right && !v.wide;
  // the split desktop layout keeps only the page's own action next to the title
  const tools = split ? (v.tools || '') : tab ? `${v.tools || ''}${searchBtn()}${bellBtn()}` : `${v.tools || ''}${searchBtn()}`;
  return `<div class="page-head${v.back ? ' nested' : ''}">
    ${tab && v.back ? `<button type="button" class="back-link" data-a="back" data-v="${esc(v.back)}">${icon('left', 18)}<span>${t('back')}</span></button>` : ''}
    <div class="ph-row">
      <div class="ph-text"><h1 class="ph-title">${v.title || ''}</h1>${v.sub ? `<p class="ph-sub">${v.sub}</p>` : ''}</div>
      ${tools ? `<div class="ph-tools">${tools}</div>` : ''}
    </div>
  </div>`;
}

function ctx() { return { s: store.s, ui, app, desk: mqDesk.matches, tablet: app.tablet, mode: app.mode }; }

let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }

function render() {
  raf = 0;
  document.documentElement.lang = lang();
  // remember focus and scroll positions
  const ae = document.activeElement;
  const fk = ae && ae.dataset ? ae.dataset.fk : null;
  const selS = fk && 'selectionStart' in ae ? ae.selectionStart : null;
  const sk = {};
  document.querySelectorAll('[data-sk]').forEach((el) => { sk[el.dataset.sk] = [el.scrollLeft, el.scrollTop]; });

  const c = ctx();
  if (!store.s.onboarded) {
    appEl.className = 'app app-full';
    appEl.innerHTML = onboarding.render(c);
  } else {
    const route = app.route;
    let v;
    try { v = ROUTES[route.name](c, route); } catch (e) { console.error(e); v = { title: t('not_found'), body: '' }; }
    if (!v) v = { title: t('not_found'), body: '' };
    app.view = v;
    if (v.full) {
      appEl.className = 'app app-full';
      appEl.innerHTML = `<main class="full-main" id="main">${v.body}</main>`;
    } else {
      const split = !v.right && !v.wide && !v.noHead;
      appEl.className = `app${v.back ? '' : ' no-top'}${v.cls ? ` ${v.cls}` : ''}`;
      appEl.innerHTML = `${rail(v)}${topbar(v)}
        <main class="main" id="main"><div class="wrap${v.right ? ' with-right' : ''}${v.wide ? ' wide' : ''}${split ? ' split' : ''}">
          ${pageHead(v)}
          ${v.right ? `<div class="cols${v.even ? ' even' : ''}"><div class="col-main">${v.body}</div><aside class="col-right">${v.right}</aside></div>` : `<div class="page-body">${v.body}</div>`}
        </div></main>
        ${tabbar(v)}`;
    }
  }
  renderSheet(c);
  // restore
  document.querySelectorAll('[data-sk]').forEach((el) => { const p = sk[el.dataset.sk]; if (p) { el.scrollLeft = p[0]; el.scrollTop = p[1]; } });
  if (fk) {
    const el = document.querySelector(`[data-fk="${fk}"]`);
    if (el) { el.focus({ preventScroll: true }); if (selS != null && el.setSelectionRange) try { el.setSelectionRange(selS, selS); } catch (e) { /* noop */ } }
  }
  if (ui.focusSel) { const el = document.querySelector(ui.focusSel); ui.focusSel = null; if (el) el.focus({ preventScroll: true }); }
  // chats always rest on the newest message
  const msgs = document.querySelector('.msgs');
  if (msgs) {
    if (msgs.scrollHeight > msgs.clientHeight + 2) msgs.scrollTop = msgs.scrollHeight;
    else if (app.route.name === 'chat' && !mqDesk.matches) window.scrollTo(0, document.documentElement.scrollHeight);
  }
}

function renderSheet(c) {
  const sh = ui.sheet;
  if (!sh) { sheetRoot.innerHTML = ''; return; }
  const fn = SHEETS[sh.type];
  if (!fn) { sheetRoot.innerHTML = ''; return; }
  let r;
  try { r = fn(c, sh); } catch (e) { console.error(e); r = { title: '', body: '' }; }
  const fresh = sh.fresh;
  sh.fresh = false;
  sheetRoot.innerHTML = `<div class="sheet-wrap${fresh ? ' enter' : ''}" data-sheet="${sh.type}">
    <div class="scrim" data-a="close-sheet"></div>
    <div class="sheet size-${r.size || 'md'}${r.cls ? ` ${r.cls}` : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <header class="sheet-head"><span class="grabber" aria-hidden="true"></span><h2 id="sheet-title">${r.title || ''}</h2><button type="button" class="icon-btn" data-a="close-sheet" aria-label="${t('close')}">${icon('x', 22)}</button></header>
      ${r.head ? `<div class="sheet-sub">${r.head}</div>` : ''}
      <div class="sheet-body" data-sk="sheet-${sh.type}-${sh.step ?? ''}">${r.body || ''}</div>
      ${r.foot ? `<footer class="sheet-foot">${r.foot}</footer>` : ''}
    </div>
  </div>`;
  if (fresh) { const b = sheetRoot.querySelector('.sheet .icon-btn'); if (b && !ui.focusSel) b.focus({ preventScroll: true }); }
}

function applyRoute() {
  const prev = app.route;
  app.route = parseRoute();
  if (prev.raw !== app.route.raw) {
    window.scrollTo(0, 0);
    if (prev.name !== app.route.name) { ui.in = {}; }
  }
  render();
  const main = document.getElementById('main');
  if (main && prev.raw !== app.route.raw && !mqReduce.matches) { main.classList.add('fade-in'); }
}

// ---------- events ----------
const H = {
  'close-sheet'() { app.closeSheet(); },
  back(el) { app.back(el.dataset.v || '#/home'); },
  go(el) { app.go(el.dataset.v); },
  sheet(el) { app.openSheet(el.dataset.v, { id: el.dataset.id, k: el.dataset.k }); },
  'set-lang'(el) { act.setLang(el.dataset.v); },
  'set-theme'(el) { app.setTheme(el.dataset.v); },
  'set-sport'(el) { act.setSport(el.dataset.v); },
  'set-city'(el) { act.setCity(el.dataset.v); },
  toast(el) { app.toast(el.dataset.v); },
  directions(el) { app.toast(L(`Route to ${el.dataset.v} opened in Maps (demo)`, `Маршрут до ${el.dataset.v} открыт в Картах (демо)`)); },
  share(el) {
    const url = new URL(el.dataset.v || location.hash, location.href).href;
    try { navigator.clipboard.writeText(url).catch(() => {}); } catch (e) { /* noop */ }
    app.toast(t('link_copied'));
  },
  'open-notif'(el) { act.readNotif(el.dataset.id); if (el.dataset.v) app.go(el.dataset.v); },
};
const MODS = [home, play, create, courts, rating, me, social, onboarding];
MODS.forEach((m) => { if (m.handlers) Object.assign(H, m.handlers(app)); });

let lastAct = 0;
document.addEventListener('click', (e) => {
  lastAct = Date.now();
  const a = e.target.closest('a[href^="#"]');
  if (a && ui.sheet && a.closest('#sheet-root') && !a.dataset.a) { e.preventDefault(); app.go(a.getAttribute('href')); return; }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.tagName === 'FORM') return;
  const fn = H[el.dataset.a];
  if (!fn) return;
  e.preventDefault();
  fn(el, e);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-a]');
  if (!f) return;
  e.preventDefault();
  const fn = H[f.dataset.a];
  if (fn) fn(f, e);
});
document.addEventListener('input', (e) => {
  const el = e.target;
  const k = el.dataset && el.dataset.in;
  if (!k) return;
  const v = el.value;
  if (k.startsWith('d:')) { if (ui.sheet && ui.sheet.draft) ui.sheet.draft[k.slice(2)] = v; }
  else if (k.startsWith('sh:')) { if (ui.sheet) ui.sheet[k.slice(3)] = v; }
  else if (k.startsWith('ob:')) ui.ob[k.slice(3)] = v;
  else ui.in[k] = v;
  if (el.dataset.live) schedule();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.sheet) { e.preventDefault(); app.closeSheet(); }
});

window.addEventListener('hashchange', () => { app.navDepth++; applyRoute(); });
window.addEventListener('popstate', () => {
  if (ui.sheet && !(history.state && history.state.sheet)) app.closeSheet(true);
});
[mqDesk, mqTab].forEach((mq) => mq.addEventListener('change', () => render()));
mqDark.addEventListener('change', () => { if (ui.theme === 'system') applyTheme(); });

let bannerTimer = 0;
store.onNotify((n) => {
  // a notice caused by the user's own tap is already confirmed on screen, so only remote events get a banner
  if (!store.s.onboarded || app.route.name === 'live' || Date.now() - lastAct < 1500) return;
  const b = document.getElementById('banner');
  clearTimeout(bannerTimer);
  b.innerHTML = `<button type="button" class="banner-in" data-a="open-notif" data-id="${n.id}" data-v="${esc(n.link || '')}">${icon(n.icon === 'chat' ? 'chat' : n.icon === 'wallet' ? 'wallet' : n.icon === 'trophy' ? 'trophy' : n.icon === 'hand' ? 'hand' : 'bell', 20)}<span>${esc(pick(n.text))}</span></button>`;
  b.classList.add('on');
  bannerTimer = setTimeout(() => b.classList.remove('on'), 4200);
});
store.subscribe(() => schedule());

// boot
if (history.state && history.state.sheet) history.replaceState(null, '', location.href);
if (!location.hash) history.replaceState(null, '', '#/home');
app.route = parseRoute();
applyTheme();
render();
resumeSimulations();
