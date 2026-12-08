// Onboarding: a full-screen clay welcome, a pretend sign-in, sports and city, a five-question level quiz. Skippable at every step.
import { CITIES, CLUBS, QUIZ } from '../core/data.js';
import { act } from '../core/store.js';
import { t, L, pick, tn } from '../core/i18n.js';
import { icon, esc, art, tierName, sportItems } from './ui.js';

const PROVIDERS = [['tg', 'Telegram', 'send'], ['wa', 'WhatsApp', 'chat'], ['viber', 'Viber', 'chat'], ['apple', 'Apple', 'user'], ['google', 'Google', 'globe']];
const wordmark = '<span class="wordmark" aria-label="Raketo"><span class="wm-full">RAKETO</span><i class="wm-dot" aria-hidden="true"></i></span>';

// steps on cream: back, a thin lime progress line, skip
function shell(ob, inner) {
  const stage = ob.step === 1 ? 1 : ob.step === 2 ? 2 : ob.step < 8 ? 3 + (ob.step - 3) : 8;
  return `<div class="ob">
    <header class="ob-top">
      ${ob.step < 8 ? `<button type="button" class="icon-btn soft" data-a="ob-back" aria-label="${t('back')}">${icon('left', 24)}</button>` : wordmark}
      <span class="steps-line" aria-hidden="true"><i style="width:${Math.round((stage / 8) * 100)}%"></i></span>
      ${ob.step < 8 ? `<button type="button" class="btn btn-text btn-sm" data-a="ob-skip">${L('Skip', 'Пропустить')}</button>` : '<span class="ob-top-gap"></span>'}
    </header>
    <div class="ob-body step-in" data-step="${ob.step}">${inner}</div>
  </div>`;
}

export function render(ctx) {
  const { ui, s } = ctx;
  const ob = ui.ob;
  if (ob.step === 0) {
    return `<div class="ob-welcome art art-tennis">${art('tennis', '56% 50%')}<span class="art-scrim" aria-hidden="true"></span>
      <header class="ob-w-top">${wordmark}<span class="glass-chip">${L('Tennis · Padel · Squash', 'Теннис · Падел · Сквош')}</span></header>
      <div class="ob-w-body step-in" data-step="0">
        <h1 class="ob-title">${L('Play more.<br>Arrange less.', 'Больше игры.<br>Меньше хлопот.')}</h1>
        <p class="ob-lead">${L('Partners at your level, courts when you want them and an honest rating.', 'Партнёры вашего уровня, корты в удобное время и честный рейтинг.')}</p>
        <button type="button" class="btn btn-primary block" data-a="ob-next">${L('Get started', 'Начать')}</button>
        <button type="button" class="btn btn-glass block" data-a="ob-skip">${L('Look around first', 'Сначала осмотреться')}</button>
        <p class="ob-note">${L('Unofficial concept with fictional data', 'Неофициальный концепт с вымышленными данными')}</p>
      </div>
    </div>`;
  }
  if (ob.step === 1) {
    return shell(ob, `<p class="label">${L('Step 1 of 3', 'Шаг 1 из 3')}</p><h1 class="ob-h">${L('Sign in', 'Вход')}</h1>
      <p class="lead">${L('Use the messenger you already have. We only use it for match reminders.', 'Через мессенджер, который у вас уже есть. Только для напоминаний о матчах.')}</p>
      <div class="opts">${PROVIDERS.map(([k, name, ic]) => `<button type="button" class="opt provider" data-a="ob-provider" data-v="${k}"><span class="opt-ic">${icon(ic, 22)}</span><span class="opt-text"><b>${L(`Continue with ${name}`, `Продолжить через ${name}`)}</b></span>${icon('right', 18, 'chev')}</button>`).join('')}</div>
      <p class="hint">${L('Demo: no account is created and nothing leaves this device.', 'Демо: аккаунт не создаётся, данные не покидают устройство.')}</p>`);
  }
  if (ob.step === 2) {
    return shell(ob, `<p class="label">${L('Step 2 of 3', 'Шаг 2 из 3')}</p><h1 class="ob-h">${L('About your game', 'О вашей игре')}</h1>
      <div class="field"><span class="label">${L('What do you play?', 'Во что вы играете?')}</span>
        <div class="sport-pick">${sportItems().map((it) => `<button type="button" class="sport-b${ob.sports.includes(it.v) ? ' on' : ''}" data-a="ob-sport" data-v="${it.v}" aria-pressed="${ob.sports.includes(it.v)}"><span class="sport-art art art-${it.v}">${art(it.v, '30% 40%')}${ob.sports.includes(it.v) ? `<span class="pick-check">${icon('check', 14)}</span>` : ''}</span><span class="sport-name">${it.label}</span></button>`).join('')}</div></div>
      <div class="field"><span class="label">${L('Where do you play?', 'Где вы играете?')}</span>
        <div class="opts">${CITIES.map((c) => `<button type="button" class="opt${ob.city === c.id ? ' on' : ''}" data-a="ob-city" data-v="${c.id}" aria-pressed="${ob.city === c.id}"><span class="opt-ic">${icon('pin', 22)}</span><span class="opt-text"><b>${pick(c.name)}</b><small>${pick(c.country)} · ${tn('n_clubs', CLUBS.filter((k) => k.city === c.id).length)}</small></span><span class="radio" aria-hidden="true">${ob.city === c.id ? icon('check', 16) : ''}</span></button>`).join('')}</div></div>
      <label class="field"><span class="label">${L('Your name (optional)', 'Ваше имя (необязательно)')}</span><input class="input" type="text" data-fk="ob-name" data-in="ob:name" value="${esc(ob.name)}" placeholder="${esc(s.me.name)}" maxlength="40" autocomplete="name"></label>
      <div class="ob-grow"></div><button type="button" class="btn btn-primary block" data-a="ob-next" ${ob.sports.length ? '' : 'disabled'}>${t('next')}</button>`);
  }
  if (ob.step >= 3 && ob.step < 8) {
    const i = ob.step - 3;
    const q = QUIZ[i];
    const cur = ob.answers[i];
    return shell(ob, `<p class="label">${L('Step 3 of 3', 'Шаг 3 из 3')} · ${t('question_n', { a: i + 1, b: QUIZ.length })}</p>
      <h1 class="ob-h">${pick(q.q)}</h1>
      <div class="opts">${q.a.map((a) => `<button type="button" class="opt${cur === a.v ? ' on' : ''}" data-a="ob-answer" data-v="${a.v}" aria-pressed="${cur === a.v}"><span class="opt-text"><b>${pick(a)}</b></span><span class="radio" aria-hidden="true">${cur === a.v ? icon('check', 16) : ''}</span></button>`).join('')}</div>
      <div class="ob-grow"></div><button type="button" class="btn btn-quiet block" data-a="ob-quizskip">${L('Skip the level test', 'Пропустить тест уровня')}</button>`);
  }
  const avg = ob.answers.length ? ob.answers.reduce((a, b) => a + b, 0) / ob.answers.length : null;
  const lvl = avg != null ? Math.round(avg * 2) / 2 : null;
  ob.level = lvl;
  return shell(ob, `<div class="ob-grow"></div>
    ${lvl != null ? `<div class="gcard level-card"><p class="label">${t('your_est_level')}</p><p class="huge num">${lvl.toFixed(1)}</p><span class="tier">${tierName(lvl)}</span></div><p class="lead center">${t('quiz_result_sub')}</p>`
      : `<h1 class="ob-h">${L('You are all set', 'Всё готово')}</h1><p class="lead">${L('You can take the level test later from the Rating tab.', 'Тест уровня можно пройти позже во вкладке «Рейтинг».')}</p>`}
    <div class="ob-grow"></div>
    <button type="button" class="btn btn-primary block" data-a="ob-finish">${L('Enter Raketo', 'Войти в Raketo')}</button>`);
}

export const handlers = (app) => {
  const { ui } = app;
  const r = () => app.render();
  const ob = () => ui.ob;
  return {
    'ob-next'() { ob().step = Math.min(8, ob().step + 1); r(); },
    'ob-back'() { const o = ob(); o.step = Math.max(0, o.step - 1); r(); },
    'ob-skip'() { act.skipOnboarding(); app.go('#/home', true); },
    'ob-provider'(el) { ob().provider = el.dataset.v; ob().step = 2; r(); },
    'ob-sport'(el) { const o = ob(); const v = el.dataset.v; const i = o.sports.indexOf(v); if (i >= 0) o.sports.splice(i, 1); else o.sports.push(v); r(); },
    'ob-city'(el) { ob().city = el.dataset.v; r(); },
    'ob-answer'(el) {
      const o = ob(); const i = o.step - 3; o.answers[i] = Number(el.dataset.v); r();
      setTimeout(() => { if (o.step === i + 3) { o.step++; r(); } }, 260);
    },
    'ob-quizskip'() { const o = ob(); o.answers = []; o.step = 8; r(); },
    'ob-finish'() {
      const o = ob();
      act.completeOnboarding({ name: o.name, sports: o.sports.length ? o.sports : ['tennis'], city: o.city, level: o.level, provider: ['tg', 'wa', 'viber'].includes(o.provider) ? o.provider : null });
      app.go('#/home', true);
      app.toast(L('Welcome to Raketo', 'Добро пожаловать в Raketo'));
    },
  };
};
