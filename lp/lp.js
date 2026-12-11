// Raketo landing: language switch (shared with the app), nav state, reveal on scroll.
(function () {
  'use strict';
  var root = document.documentElement;
  var LANG_KEY = 'raketo-lang';

  var EN = {
    nav_features: 'Features', nav_how: 'How it works', nav_rating: 'Rating', nav_faq: 'FAQ',
    nav_cta: 'Open the app', nav_cta_short: 'Open',
    hero_chip: 'Tennis · Padel · Squash',
    hero_h: 'More tennis.<br>Less texting.',
    hero_lead: 'Raketo finds partners at your level, books the court and keeps an honest rating. All you do is show up and play.',
    cta_open: 'Open Raketo', cta_how: 'How it works', cta_try: 'Try it now',
    fact_1: 'Runs in the browser, nothing to install', fact_2: 'Phone, tablet and computer',
    fl_next: 'Booking confirmed', fl_where: 'Today · court 3', fl_rating: 'Win probability', fl_vs: 'against Leon B.', fl_up: '+0.022 this month',
    f_eyebrow: 'What is inside', f_h: 'Everything you need to play more',
    f_lead: 'One service instead of group chats, spreadsheets and calls to the club desk.',
    b1_eyebrow: 'Partners', b1_h: 'Someone at your level is already looking for a game',
    b1_p: 'Open games nearby, with level, time and distance. Join one or create your own in four steps.',
    g_today: 'Today', g_tomorrow: 'Tomorrow', g_singles: 'Singles', g_doubles: 'Doubles', km: 'km', g_join: 'Join',
    b2_eyebrow: 'Rating', b2_h: 'A number that grows with your game', b2_foot: 'No. 14 in the city · Intermediate',
    b3_h: 'A court when it suits you',
    b3_p: 'Free slots across every club in town, booking in a couple of taps and cost splitting with partners.',
    b4_h: 'Live score',
    b4_p: 'Your phone by the net instead of a scoreboard: tap your half, and games, sets and serve are tracked for you.',
    you: 'You',
    b5_h: 'Tournaments and Americano',
    b5_p: 'Leagues, cups and evening Americano: draws, rounds and tables build themselves.',
    b6_h: 'Chats and communities',
    b6_p: 'Match chat, club groups and invitations. Arrange everything without leaving the game.',
    bub_1: 'Court 3 is booked for 18:00', bub_2: 'Great. I will bring new balls',
    h_eyebrow: 'How it works', h_h: 'From the idea of a game to the final score',
    s1_h: 'Find a game', s1_p: 'Pick an open game by level and time or create your own. Requests come to you.',
    s2_h: 'Book a court', s2_p: 'Day, time, court. Busy slots are visible at once and the total can be split with partners.',
    s3_h: 'Play and enter the score', s3_p: 'Enter the score after the match. Your rating updates right away and the match stays in your archive.',
    w_eyebrow: 'In the browser', w_h: 'Opens from a link on any screen',
    w_lead: 'Nothing to download. On a phone Raketo feels like an app, on a computer it opens into two columns with a side menu.',
    r_eyebrow: 'Rating', r_h: 'A rating you can trust',
    r_lead: 'One clear scale for each sport. It is built only from the matches you have played.',
    r1_h: 'Every match counts', r1_p: 'Beating a stronger opponent gives more than beating an equal one. Losing to a stronger one costs almost nothing.',
    r2_h: 'Odds before you play', r2_p: 'Before the match Raketo shows each side’s chance of winning.',
    r3_h: 'History and city ranking', r3_p: 'A chart for three, six and twelve months, the city leaderboard and head to head records.',
    odds_label: 'Win probability',
    sp_eyebrow: 'Three sports', sp_h: 'One profile, three courts',
    sp1_h: 'Tennis', sp1_p: 'Singles and doubles on clay, hard and grass',
    sp2_h: 'Padel', sp2_p: 'Doubles, Americano and evening mixers',
    sp3_h: 'Squash', sp3_p: 'Fast matches and club ladders',
    q_eyebrow: 'Questions', q_h: 'The short version',
    q1_q: 'How much does it cost?',
    q1_a: 'Everything you need to play is free: finding partners, booking, scoring and rating. Premium membership adds deep statistics and priority booking.',
    q2_q: 'Do I need to install anything?',
    q2_a: 'No. Raketo opens in the browser on a phone, tablet or computer. You can add a shortcut to your home screen if you like.',
    q3_q: 'How is my level set?',
    q3_a: 'On first launch a short five question test gives you a starting rating. After that only match results move it.',
    q4_q: 'Is this a real service?',
    q4_a: 'This is an unofficial redesign concept. All players, clubs and prices are fictional, no account or payment is needed, and your data stays in your browser only.',
    fin_h: 'The court is free.<br>Just show up.', fin_p: 'Open Raketo and see who is playing near you today.',
    foot_tag: 'Tennis, padel and squash without the endless texting.',
    foot_note: 'Unofficial redesign concept. All data is fictional, there are no payments or accounts.',
    nav_aria: 'Sections', lang_aria: 'Language', foot_aria: 'Links',
    alt_play: 'Open games screen in the Raketo app', alt_book: 'Court booking screen in the Raketo app', alt_done: 'Finished match screen in the Raketo app',
  };
  var META = {
    ru: { title: 'Raketo · теннис без долгих переписок', desc: 'Raketo: партнёры вашего уровня, бронь корта и честный рейтинг для тенниса, падела и сквоша. Неофициальный концепт с вымышленными данными.' },
    en: { title: 'Raketo · tennis without the endless texting', desc: 'Raketo: partners at your level, court booking and an honest rating for tennis, padel and squash. Unofficial concept with fictional data.' },
  };

  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var textNodes = all('[data-i]');
  var ariaNodes = all('[data-i-aria]');
  var altNodes = all('[data-i-alt]');
  var shots = all('[data-shot]');
  var langBtns = all('.lang button');

  // Russian is the markup itself: remember it so switching back needs no second dictionary.
  var RU = {};
  textNodes.forEach(function (n) { if (!(n.dataset.i in RU)) RU[n.dataset.i] = n.innerHTML; });
  ariaNodes.forEach(function (n) { RU[n.dataset.iAria] = n.getAttribute('aria-label'); });
  altNodes.forEach(function (n) { RU[n.dataset.iAlt] = n.getAttribute('alt'); });

  function apply(lang) {
    var dict = lang === 'en' ? EN : RU;
    textNodes.forEach(function (n) { var v = dict[n.dataset.i]; if (v != null && n.innerHTML !== v) n.innerHTML = v; });
    ariaNodes.forEach(function (n) { var v = dict[n.dataset.iAria]; if (v != null) n.setAttribute('aria-label', v); });
    altNodes.forEach(function (n) { var v = dict[n.dataset.iAlt]; if (v != null) n.setAttribute('alt', v); });
    shots.forEach(function (img) {
      var src = 'lp/shots/' + img.dataset.shot + '-' + lang + '.webp';
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    });
    langBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    root.lang = lang;
    document.title = META[lang].title;
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute('content', META[lang].desc);
  }

  apply(root.lang === 'en' ? 'en' : 'ru');
  root.classList.remove('i18n-pending');

  langBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var lang = b.dataset.lang;
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* private mode: the choice lasts for this page only */ }
      apply(lang);
    });
  });

  // nav turns solid once the hero artwork is no longer behind it
  var nav = document.getElementById('nav');
  var ticking = false;
  function onScroll() {
    ticking = false;
    nav.classList.toggle('solid', window.scrollY > 24);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // reveal on scroll
  var rv = all('.rv');
  if (!('IntersectionObserver' in window)) {
    root.classList.add('rv-all');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (n) { io.observe(n); });
  }
})();
