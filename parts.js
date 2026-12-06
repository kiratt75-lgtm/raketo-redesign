// Shared building blocks used by screens, pages and sheets.
import { ME_ID } from './data.js';
import { store, player, club, city, ratingOf, winnerIdx, myTeamIdx, minToHM } from './store.js';
import { formatScore } from './scoring.js';
import { t, L, pick, dayLabel, dayParts, money, tn } from './i18n.js';
import { esc, icon, avatar, avatarStack, levelBadge, delta, tierOf, fmtR } from './ui.js';

export const SPI = { tennis: 'ball', padel: 'paddle', squash: 'racket' };
export const sportIc = (sp, n = 16) => icon(SPI[sp], n);
export const sportItems = () => ['tennis', 'padel', 'squash'].map((v) => ({ v, label: t(`sp_${v}`), icon: SPI[v] }));

export function chip(label, on, action, attrs = '', ic = '') {
  return `<button type="button" class="chip${on ? ' on' : ''}" data-a="${action}" ${attrs} aria-pressed="${on ? 'true' : 'false'}">${ic}<span>${label}</span></button>`;
}
export function seg(key, items, cur, action, cls = '', extra = '') {
  const idx = Math.max(0, items.findIndex((it) => it.v === cur));
  return `<div class="seg ${cls}" role="tablist" data-seg="${key}" style="--n:${items.length};--i:${idx}">
    <span class="seg-ind" aria-hidden="true"></span>
    ${items.map((it) => `<button type="button" role="tab" aria-selected="${it.v === cur}" class="${it.v === cur ? 'on' : ''}" data-a="${action}" data-v="${it.v}" ${extra}>${it.icon ? icon(it.icon, 16) : ''}<span>${it.label}</span></button>`).join('')}
  </div>`;
}
export function toggle(on, action, attrs = '', label = '') {
  return `<button type="button" class="switch${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-a="${action}" ${attrs} aria-label="${esc(label)}"><i></i></button>`;
}
export const secHead = (title, extra = '', sub = '') => `<div class="sec-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>`;
export const empty = (ic, title, text, btn = '') => `<div class="empty">${icon(ic, 28)}<b>${title}</b>${text ? `<p>${text}</p>` : ''}${btn}</div>`;
export const countPill = (n) => `<span class="count">${n}</span>`;
export const linkBtn = (label, href) => `<a class="link" href="${href}">${label}</a>`;

export const nameOf = (p) => (p ? (p.id === ME_ID ? t('you') : p.name) : t('open_slot'));
export function shortName(p) {
  if (!p) return t('open_slot');
  if (p.id === ME_ID) return t('you');
  const [f, l] = p.name.split(' ');
  return `${f} ${l ? `${l[0]}.` : ''}`;
}
export const hhmm = minToHM;
export const curOf = (cityId) => city(cityId).currency;

export function stepper(action, value, attrs = '', opts = {}) {
  const { min = -Infinity, max = Infinity, label = '', cls = '' } = opts;
  return `<span class="stepper ${cls}" role="group" aria-label="${esc(label)}">
    <button type="button" data-a="${action}" data-v="-1" ${attrs} aria-label="${L('Decrease', 'Меньше')}" ${value <= min ? 'disabled' : ''}>${icon('minus', 18)}</button>
    <b>${esc(opts.display ?? value)}</b>
    <button type="button" data-a="${action}" data-v="1" ${attrs} aria-label="${L('Increase', 'Больше')}" ${value >= max ? 'disabled' : ''}>${icon('plus', 18)}</button>
  </span>`;
}

export function playerRow(p, sport, right = '', action = 'open-player') {
  return `<button type="button" class="prow" data-a="${action}" data-id="${p.id}">
    ${avatar(p, 40)}
    <span class="prow-main"><b>${esc(nameOf(p))}</b><small>${t(tierOf(ratingOf(p, sport) ?? 2).key)}${p.premium ? ` · ${icon('star', 11)}` : ''}</small></span>
    ${levelBadge(ratingOf(p, sport), 'sm')}${right}
  </button>`;
}

export function scoreText(m, flip = false) {
  return formatScore(m.sets, m.tbs, m.stb, flip);
}

export function teamsBlock(m, opts = {}) {
  const w = winnerIdx(m.sets);
  const mi = myTeamIdx(m);
  return `<div class="teams">${m.teams.map((team, ti) => `
    <div class="team${w === ti ? ' won' : ''}${w != null && w !== ti ? ' lost' : ''}">
      <span class="team-av">${team.map((id) => avatar(player(id), opts.size || 36)).join('')}</span>
      <span class="team-names">${team.map((id) => {
        const p = player(id);
        const d = m.deltas && id ? m.deltas[id] : null;
        return `<span class="tn">${p ? `<a href="#/player/${p.id === ME_ID ? 'me' : p.id}" data-a="noop-link">${esc(nameOf(p))}</a>` : esc(nameOf(p))}${p ? ` <em>${fmtR(ratingOf(p, m.sport))}</em>` : ''}${m.status === 'done' && m.rated && d != null ? ` ${delta(d, 'sm')}` : ''}</span>`;
      }).join('')}
        ${m.status === 'done' && m.rated && !m.deltas && m.delta != null ? delta(ti === mi ? m.delta : -m.delta, 'sm') : ''}
      </span>
      ${w === ti ? `<span class="trophy" title="${t('winner')}">${icon('trophy', 18)}</span>` : ''}
      <span class="sets">${m.sets.length ? m.sets.map((s, i) => {
        const isStb = m.stb && i === m.sets.length - 1;
        const tb = m.tbs && m.tbs[i];
        return `<span class="set${s[ti] > s[1 - ti] ? ' w' : ''}${isStb ? ' stb' : ''}">${s[ti]}${tb && s[ti] < s[1 - ti] ? `<sup>${tb[ti]}</sup>` : ''}</span>`;
      }).join('') : ''}</span>
    </div>`).join('')}</div>`;
}

export function matchCard(m) {
  const c = club(m.club);
  const mi = myTeamIdx(m);
  const opp = m.teams[1 - mi];
  const partner = m.teams[mi].filter((x) => x !== ME_ID);
  const missing = m.teams.flat().filter((x) => !x).length;
  const { wd, d } = dayParts(m.day);
  const call = m.call ? store.s.calls.find((x) => x.id === m.call) : null;
  const apps = call && call.status === 'open' ? call.applicants.length : 0;
  return `<a class="mcard" href="#/match/${m.id}">
    <span class="mcard-date"><small>${wd}</small><b>${d}</b></span>
    <span class="mcard-main">
      <span class="mcard-top"><span class="pill sport">${sportIc(m.sport, 14)}${t(`sp_${m.sport}`)} · ${t(`fmt_${m.format}`)}</span>${m.rated ? `<span class="pill rated">${icon('trending', 13)}${t('rated_short')}</span>` : ''}${apps ? `<span class="pill hot">${icon('hand', 12)}${apps}</span>` : ''}</span>
      <span class="mcard-title">${dayLabel(m.day)}, ${m.time}</span>
      <span class="mcard-sub">${icon('pin', 14)}<span>${esc(c.name)}</span></span>
      <span class="mcard-vs">${avatarStack([...partner, ...opp].map(player).filter(Boolean).concat(missing ? [null] : []), 24)}<span>${partner.filter(Boolean).length ? `${t('with')} ${esc(shortName(player(partner[0])))} · ` : ''}${t('vs')} ${opp.map((id) => esc(shortName(player(id)))).join(', ')}</span></span>
    </span>
  </a>`;
}

export function bookingCard(b) {
  const c = club(b.club);
  const { wd, d } = dayParts(b.day);
  const unpaid = b.split ? b.split.filter((x) => !x.paid).length : 0;
  return `<a class="mcard booking" href="#/bookings">
    <span class="mcard-date"><small>${wd}</small><b>${d}</b></span>
    <span class="mcard-main">
      <span class="mcard-top"><span class="pill booked">${icon('check', 13)}${t('court_booking')}</span>${b.split ? `<span class="pill">${icon('split', 12)}${unpaid ? L(`${unpaid} to pay`, `ждём ${unpaid}`) : L('All paid', 'Всё оплачено')}</span>` : ''}</span>
      <span class="mcard-title">${dayLabel(b.day)}, ${hhmm(b.start)}–${hhmm(b.start + b.dur)}</span>
      <span class="mcard-sub">${icon('pin', 14)}<span>${esc(c.name)} · ${t('court_n', { n: b.court })}</span></span>
    </span>
  </a>`;
}

export function americanoCard(a) {
  const c = club(a.club);
  const { wd, d } = dayParts(a.day);
  const scored = a.rounds.filter((r) => r.matches.every((m) => m.sa != null)).length;
  return `<a class="mcard amer" href="#/americano/${a.id}">
    <span class="mcard-date"><small>${wd}</small><b>${d}</b></span>
    <span class="mcard-main">
      <span class="mcard-top"><span class="pill sport">${sportIc(a.sport, 14)}${t(`fmt_${a.kind}`)}</span>${a.status === 'live' ? `<span class="pill live">${L('Live', 'Идёт')}</span>` : `<span class="pill">${L('Finished', 'Завершён')}</span>`}</span>
      <span class="mcard-title">${dayLabel(a.day)}, ${a.time}</span>
      <span class="mcard-sub">${icon('pin', 14)}<span>${esc(c ? c.name : '')}</span></span>
      <span class="mcard-vs">${avatarStack(a.players.slice(0, 5).map(player), 24)}<span>${tn('n_players', a.players.length)} · ${L(`round ${Math.min(scored + 1, a.rounds.length)} of ${a.rounds.length}`, `раунд ${Math.min(scored + 1, a.rounds.length)} из ${a.rounds.length}`)}</span></span>
    </span>
  </a>`;
}

export function callCard(c, s) {
  const by = player(c.by);
  const partner = player(c.partner);
  const k = club(c.club);
  const joined = s.joined.includes(c.id);
  const mine = c.by === ME_ID;
  const accepted = !!c.myMatch;
  const interested = c.interested.map(player).concat(joined ? [player(ME_ID)] : []);
  const kindLbl = c.format === 'doubles' ? t('call_doubles', { n: c.needed }) : c.rated ? t('call_rating') : t('call_practice');
  const kindCls = c.format === 'doubles' ? 'doubles' : c.rated ? 'rating' : 'practice';
  let action;
  if (mine) {
    action = `<a class="btn sm ${c.applicants.length ? 'primary' : 'ghost'}" href="#/match/${c.match}">${c.applicants.length ? `${icon('hand', 16)}${L(`Review ${c.applicants.length}`, `Заявки: ${c.applicants.length}`)}` : t('your_call')}</a>`;
  } else if (accepted) {
    action = `<a class="btn sm success" href="#/match/${c.myMatch}">${icon('check', 16)}${L('Confirmed', 'Подтверждено')}</a>`;
  } else {
    action = `<button type="button" class="btn sm ${joined ? 'success' : 'primary'} want" data-a="toggle-join" data-id="${c.id}" aria-pressed="${joined}">${icon(joined ? 'clock' : 'hand', 16)}<span>${joined ? L('Requested', 'Заявка отправлена') : t('want_to_play')}</span></button>`;
  }
  return `<article class="call${joined ? ' joined' : ''}${mine ? ' mine' : ''}">
    <header class="call-head">
      <a class="call-who" href="#/player/${by.id === ME_ID ? 'me' : by.id}">
        <span class="av-pair">${avatar(by, 40)}${partner ? avatar(partner, 26, 'av-sub') : ''}</span>
        <span class="call-names"><b>${esc(nameOf(by))}${partner ? ` <span class="muted">+ ${esc(shortName(partner))}</span>` : ''}</b>
        <small>${levelBadge(ratingOf(by, c.sport), 'xs')} <span class="muted">${t('looking_lvl', { a: c.levelMin.toFixed(1), b: c.levelMax.toFixed(1) })}</span></small></span>
      </a>
      <span class="pill kind-${kindCls}">${kindLbl}</span>
    </header>
    <div class="call-info">
      <span>${icon('calendar', 16)}<b>${dayLabel(c.day)}</b>&nbsp;${c.time} · ${c.dur || 90} ${t('min')}</span>
      <span>${icon('pin', 16)}<span class="ell">${esc(k.name)}</span><small class="muted">${k.dist} km</small>${c.booked ? `<em class="ok">${icon('check', 12)}${t('booked')}</em>` : ''}</span>
    </div>
    <footer class="call-foot">
      <span class="call-meta">${interested.length ? avatarStack(interested, 22) : ''}<small>${interested.length ? tn('n_interested', interested.length) : t('be_first')}</small></span>
      ${action}
    </footer>
  </article>`;
}

export function stars(n, action = '', size = 22) {
  return `<span class="stars" role="radiogroup" aria-label="${L('Rating', 'Оценка')}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star${i <= n ? ' on' : ''}" ${action ? `data-a="${action}" data-v="${i}"` : 'disabled'} role="radio" aria-checked="${i === n}" aria-label="${i}">${icon('star', size)}</button>`).join('')}</span>`;
}

export function moneyFor(amount, cityId) { return money(amount, curOf(cityId)); }
export { pick };
