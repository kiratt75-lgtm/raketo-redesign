// First run: welcome, sign in (simulated), profile and sports, city, a short level test, done.
import { CITIES, CLUBS, QUIZ, cityPlayers } from './data.js';
import { store, act } from './store.js';
import { t, L, pick, tn } from './i18n.js';
import { esc, icon, logoMark, courtArt, tierOf, avatarStack } from './ui.js';
import { sportItems } from './parts.js';

const PROVIDERS = [
  ['tg', 'telegram', 'Telegram'], ['wa', 'whatsapp', 'WhatsApp'], ['viber', 'viber', 'Viber'], ['apple', 'apple', 'Apple'], ['google', 'google', 'Google'],
];
const QN = 3;
export function newOnboarding(s) {
  return { step: 0, provider: null, name: '', sports: ['tennis'], city: s.city, answers: [], qi: 0, busy: null };
}

export function onboardingScreen(ctx) {
  const { ui } = ctx;
  const o = ui.ob || (ui.ob = newOnboarding(ctx.s));
  const total = 5;
  const dots = `<div class="ob-dots" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < o.step ? 'done' : i === o.step ? 'on' : ''}"></i>`).join('')}</div>`;
  const top = `<header class="ob-top">${o.step > 0 && o.step < 5 ? `<button type="button" class="ic-btn" data-a="ob-back" aria-label="${t('back')}">${icon('left', 22)}</button>` : '<span class="ic-btn" aria-hidden="true"></span>'}
    ${o.step > 0 && o.step < 5 ? dots : `<span class="ob-brand">${logoMark(26)}<b>raketo</b></span>`}
    ${o.step < 5 ? `<button type="button" class="link" data-a="ob-skip">${L('Skip', 'Пропустить')}</button>` : '<span></span>'}</header>`;
  let body = '';
  if (o.step === 0) {
    const faces = cityPlayers('phuket').slice(0, 5);
    body = `<div class="ob-hero">
        <div class="ob-art" aria-hidden="true">${courtArt('tennis', 'hard', 'ob1')}<span class="ob-ball"></span></div>
        <h1>${L('Find your game.<br>Track your level.', 'Найди игру.<br>Следи за уровнем.')}</h1>
        <p>${L('Partners, courts, ratings and tournaments for tennis, padel and squash. All in one place.', 'Партнёры, корты, рейтинги и турниры для тенниса, падела и сквоша. Всё в одном месте.')}</p>
        <div class="ob-social">${avatarStack(faces, 30)}<small>${L('2 400 players in 3 cities', '2 400 игроков в 3 городах')}</small></div>
      </div>
      <div class="ob-foot"><button type="button" class="btn primary block lg" data-a="ob-next">${L('Get started', 'Начать')}${icon('right', 18)}</button></div>`;
  } else if (o.step === 1) {
    body = `<div class="ob-body">
        <h2>${L('Sign in', 'Вход')}</h2>
        <p class="muted">${L('Use a messenger or account you already have. Demo: nothing is sent anywhere.', 'Используйте мессенджер или аккаунт. Демо: никакие данные никуда не отправляются.')}</p>
        <div class="providers">${PROVIDERS.map(([k, ic, n]) => `<button type="button" class="provider p-${k}${o.busy === k ? ' busy' : ''}" data-a="ob-provider" data-v="${k}" ${o.busy ? 'disabled' : ''}>
          <span class="pv-ic">${icon(ic, 22)}</span><span>${L(`Continue with ${n}`, `Продолжить с ${n}`)}</span>${o.busy === k ? '<span class="spinner" aria-hidden="true"></span>' : icon('right', 16)}</button>`).join('')}</div>
        <p class="hint">${icon('shield', 14)} ${L('Concept demo. No real sign in happens and your data stays on this device.', 'Демо-концепт. Реального входа нет, данные остаются на этом устройстве.')}</p>
      </div>`;
  } else if (o.step === 2) {
    const ok = o.name.trim().length >= 2;
    body = `<div class="ob-body">
        <h2>${L('About you', 'О вас')}</h2>
        <label class="field"><small>${L('Your name', 'Ваше имя')}</small><input type="text" data-fk="ob-name" data-in="ob:name" data-live="1" value="${esc(o.name)}" placeholder="${L('First and last name', 'Имя и фамилия')}" autocomplete="name" maxlength="40"></label>
        <h3 class="q">${L('What do you play?', 'Во что вы играете?')}</h3>
        <div class="opt-grid three">${sportItems().map((it) => `<button type="button" class="opt${o.sports.includes(it.v) ? ' on' : ''}" data-a="ob-sport" data-v="${it.v}" aria-pressed="${o.sports.includes(it.v)}">${icon(it.icon, 28)}<b>${it.label}</b><span class="check">${o.sports.includes(it.v) ? icon('check', 14) : ''}</span></button>`).join('')}</div>
      </div>
      <div class="ob-foot"><button type="button" class="btn primary block lg" data-a="ob-next" ${ok && o.sports.length ? '' : 'disabled'}>${t('next')}${icon('right', 18)}</button></div>`;
  } else if (o.step === 3) {
    body = `<div class="ob-body">
        <h2>${L('Where do you play?', 'Где вы играете?')}</h2>
        <div class="pick-list">${CITIES.map((c) => `<button type="button" class="pick${o.city === c.id ? ' on' : ''}" data-a="ob-city" data-v="${c.id}" aria-pressed="${o.city === c.id}">
          <span class="city-ic">${icon('pin', 20)}</span><span class="mini-main"><b>${pick(c.name)}</b><small>${pick(c.country)} · ${tn('n_clubs', CLUBS.filter((k) => k.city === c.id).length)} · ${tn('n_players', cityPlayers(c.id).length * 150)}</small></span><span class="radio">${o.city === c.id ? icon('check', 14) : ''}</span></button>`).join('')}</div>
      </div>
      <div class="ob-foot"><button type="button" class="btn primary block lg" data-a="ob-next">${t('next')}${icon('right', 18)}</button></div>`;
  } else if (o.step === 4) {
    const q = QUIZ[o.qi];
    const cur = o.answers[o.qi];
    body = `<div class="ob-body">
        <span class="eyebrow">${L('Quick level test', 'Быстрый тест уровня')} · ${o.qi + 1}/${QN}</span>
        <h2 class="quiz-q">${pick(q.q)}</h2>
        <div class="answers">${q.a.map((a) => `<button type="button" class="answer${cur === a.v ? ' on' : ''}" data-a="ob-answer" data-v="${a.v}" aria-pressed="${cur === a.v}"><span class="radio">${cur === a.v ? icon('check', 14) : ''}</span>${pick(a)}</button>`).join('')}</div>
        <p class="hint">${icon('info', 14)} ${L('This sets your starting rating. Matches will refine it.', 'Это задаёт стартовый рейтинг. Матчи его уточнят.')}</p>
      </div>`;
  } else {
    const lvl = levelOf(o);
    const tier = tierOf(lvl);
    body = `<div class="ob-hero done">
        <span class="ok-burst">${icon('check', 40)}</span>
        <h1>${L(`You are all set, ${esc(o.name.split(' ')[0] || 'champ')}!`, `Всё готово, ${esc(o.name.split(' ')[0] || 'чемпион')}!`)}</h1>
        <div class="quiz-result"><small>${L('Your starting level', 'Ваш стартовый уровень')}</small><b>${lvl.toFixed(1)}</b><span class="tier-pill tier-${tier.idx}">${t(tier.key)}</span></div>
        <p>${L(`${pick(CITIES.find((c) => c.id === o.city).name)} · ${o.sports.map((x) => t(`sp_${x}`)).join(', ')}`, `${pick(CITIES.find((c) => c.id === o.city).name)} · ${o.sports.map((x) => t(`sp_${x}`)).join(', ')}`)}</p>
      </div>
      <div class="ob-foot"><button type="button" class="btn primary block lg" data-a="ob-finish">${L('Find a game', 'Найти игру')}${icon('right', 18)}</button></div>`;
  }
  return { title: 'Raketo', full: true, body: `<div class="onboard step-${o.step}">${top}<div class="ob-main step-anim" data-step="${o.step}-${o.qi}">${body}</div></div>` };
}
function levelOf(o) {
  const a = o.answers.filter((x) => x != null);
  if (!a.length) return 3;
  return Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 2) / 2;
}

export const handlers = (app) => {
  const { ui } = app;
  const O = () => ui.ob;
  return {
    'ob-next'() { const o = O(); o.step = Math.min(5, o.step + 1); app.render(); },
    'ob-back'() { const o = O(); if (o.step === 4 && o.qi > 0) o.qi--; else o.step = Math.max(0, o.step - 1); app.render(); },
    'ob-skip'() { act.skipOnboarding(); ui.ob = null; app.go('#/home', true); },
    'ob-provider'(el) {
      const o = O(); o.busy = el.dataset.v; o.provider = el.dataset.v; app.render();
      setTimeout(() => { if (ui.ob !== o) return; o.busy = null; if (!o.name) o.name = store.s.me.name; o.step = 2; app.render(); }, 700);
    },
    'ob-sport'(el) { const o = O(); const v = el.dataset.v; const i = o.sports.indexOf(v); if (i >= 0) o.sports.splice(i, 1); else o.sports.push(v); app.render(); },
    'ob-city'(el) { O().city = el.dataset.v; app.render(); },
    'ob-answer'(el) {
      const o = O(); o.answers[o.qi] = Number(el.dataset.v); app.render();
      const qi = o.qi;
      setTimeout(() => { if (ui.ob !== o || o.qi !== qi || o.step !== 4) return; if (o.qi < QN - 1) o.qi++; else o.step = 5; app.render(); }, 300);
    },
    'ob-finish'() {
      const o = O();
      act.completeOnboarding({ name: o.name, sports: o.sports, city: o.city, level: levelOf(o), provider: ['tg', 'wa', 'viber'].includes(o.provider) ? o.provider : null });
      ui.ob = null;
      app.go('#/home', true);
      app.toast(L('Welcome to Raketo!', 'Добро пожаловать в Raketo!'));
    },
  };
};
