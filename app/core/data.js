// Raketo redesign concept: fictional demo data.
// All people, clubs, communities and events below are invented for the prototype.
import { americanoRounds } from './scoring.js';

export const SPORTS = ['tennis', 'padel', 'squash'];

export const CITIES = [
  { id: 'phuket', name: { en: 'Phuket', ru: 'Пхукет' }, country: { en: 'Thailand', ru: 'Таиланд' }, currency: 'THB', water: 'west' },
  { id: 'warsaw', name: { en: 'Warsaw', ru: 'Варшава' }, country: { en: 'Poland', ru: 'Польша' }, currency: 'PLN', water: 'river' },
  { id: 'tbilisi', name: { en: 'Tbilisi', ru: 'Тбилиси' }, country: { en: 'Georgia', ru: 'Грузия' }, currency: 'GEL', water: 'diag' },
  { id: 'batumi', name: { en: 'Batumi', ru: 'Батуми' }, country: { en: 'Georgia', ru: 'Грузия' }, currency: 'GEL', water: 'west' },
];

// ---------- deterministic randomness ----------
export function rng(seed) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const r3 = (n) => Math.round(n * 1000) / 1000;

// ---------- players ----------
const NAMES = {
  phuket: ['Nina Hart', 'Leon Brandt', 'Arun Chaiyo', 'Maya Petrova', 'Tom Keller', 'Sara Lindqvist', 'Pim Suwanna', 'Ivan Rudnev', 'Chloe Marchand', 'Oskar Berglund', 'Dina Saar', 'Max Ferreira', 'Lukas Reiner', 'Anya Belova', 'Yuki Tanabe', 'Felix Ortmann'],
  warsaw: ['Kasia Nowicka', 'Piotr Lisowski', 'Ola Wronska', 'Jakub Mazurek', 'Ewa Sobczak', 'Marek Pawlak', 'Zofia Kralik', 'Bartek Rogalski', 'Hanna Wolska', 'Tomek Bielski', 'Agata Lenart', 'Filip Gorski', 'Julia Ziemba'],
  tbilisi: ['Nika Beridze', 'Ana Kapanadze', 'Levan Gelashvili', 'Salome Tsertsvadze', 'Giorgi Abashidze', 'Mariam Lomidze', 'Dato Meskhi', 'Tamar Jgenti', 'Saba Kiknadze', 'Elene Gogoladze', 'Irakli Natsvlishvili', 'Lika Chikvaidze', 'Beka Maisuradze'],
  batumi: ['Eka Dolidze', 'Sandro Tsulaia', 'Nino Gogua', 'Luka Bolkvadze', 'Keti Surmava', 'Vakho Khalvashi', 'Tako Diasamidze', 'Rati Abuladze', 'Mari Putkaradze', 'Zura Tavdgiridze', 'Natia Shervashidze', 'Gio Tsintsadze', 'Ilia Varshanidze'],
};

export const ME_ID = 'me';

function buildPlayers() {
  const out = [];
  for (const [city, names] of Object.entries(NAMES)) {
    names.forEach((name, i) => {
      const r = rng(name);
      const base = 2.1 + r() * 3.3;
      const ratings = {
        tennis: r3(base),
        padel: r() < 0.82 ? r3(Math.max(1.4, base - 0.6 + r() * 1.1)) : null,
        squash: r() < 0.55 ? r3(Math.max(1.3, base - 0.9 + r() * 1.2)) : null,
      };
      out.push({
        id: `${city}-${i}`, name, city,
        hue: Math.floor(r() * 360),
        ratings,
        matches: 12 + Math.floor(r() * 160),
        winRate: 0.32 + r() * 0.4,
        premium: r() < 0.22,
        hand: r() < 0.84 ? 'right' : 'left',
        backhand: r() < 0.7 ? 'two' : 'one',
        side: r() < 0.5 ? 'right' : 'left',
        since: 2020 + Math.floor(r() * 6),
        isNew: i >= names.length - 2,
      });
    });
  }
  return out;
}
export const PLAYERS = buildPlayers();

export const ME_SEED = {
  id: ME_ID,
  name: 'Artem Volkov',
  city: 'phuket',
  hue: 40,
  premium: null,
  hand: 'right',
  backhand: 'two',
  side: 'right',
  since: 2021,
  sports: ['tennis', 'padel', 'squash'],
  avail: { mon: ['eve'], tue: [], wed: ['eve'], thu: [], fri: ['eve'], sat: ['morn', 'day'], sun: ['morn'] },
  privacy: { visibility: 'all', showRating: true, searchable: true, showOnline: true },
  links: { tg: true, wa: false, viber: false },
  ratings: { tennis: 3.447, padel: 2.928, squash: 2.214 },
  peak: { tennis: 3.512, padel: 2.961, squash: 2.214 },
  testLevel: { tennis: null, padel: null, squash: null },
};

// ---------- clubs ----------
export const CLUBS = [
  // Phuket
  { id: 'lagoon', city: 'phuket', name: 'Lagoon Racquet Club', sports: ['tennis', 'padel'], surface: 'hard', indoor: false, courts: 6, price: 800, x: 38, y: 30, dist: 2.4, rating: 4.8, area: 'Cherngtalay', amen: ['lights', 'shower', 'cafe', 'parking'] },
  { id: 'katahills', city: 'phuket', name: 'Kata Hills Tennis', sports: ['tennis'], surface: 'clay', indoor: false, courts: 4, price: 700, x: 46, y: 78, dist: 11.8, rating: 4.6, area: 'Kata', amen: ['lights', 'coach', 'shower'] },
  { id: 'palmpadel', city: 'phuket', name: 'Palm Padel Arena', sports: ['padel'], surface: 'glass', indoor: true, courts: 5, price: 1100, x: 62, y: 52, dist: 6.1, rating: 4.9, area: 'Kathu', amen: ['ac', 'shop', 'cafe', 'parking'] },
  { id: 'chalong', city: 'phuket', name: 'Chalong Sports Park', sports: ['tennis', 'squash'], surface: 'hard', indoor: true, courts: 8, price: 600, x: 70, y: 70, dist: 9.3, rating: 4.4, area: 'Chalong', amen: ['ac', 'lights', 'parking'] },
  { id: 'rawai', city: 'phuket', name: 'Rawai Squash House', sports: ['squash'], surface: 'wood', indoor: true, courts: 3, price: 450, x: 58, y: 88, dist: 14.2, rating: 4.5, area: 'Rawai', amen: ['ac', 'shower'] },
  { id: 'bangtao', city: 'phuket', name: 'Bang Tao Beach Courts', sports: ['tennis', 'padel'], surface: 'grass', indoor: false, courts: 4, price: 900, x: 32, y: 16, dist: 4.0, rating: 4.7, area: 'Bang Tao', amen: ['lights', 'cafe', 'pool'] },
  // Warsaw
  { id: 'vistula', city: 'warsaw', name: 'Vistula Tennis Centre', sports: ['tennis'], surface: 'hard', indoor: true, courts: 10, price: 140, x: 56, y: 40, dist: 1.8, rating: 4.7, area: 'Powisle', amen: ['ac', 'shower', 'shop', 'cafe'] },
  { id: 'mokotow', city: 'warsaw', name: 'Mokotow Padel Hub', sports: ['padel'], surface: 'glass', indoor: true, courts: 6, price: 160, x: 44, y: 70, dist: 4.6, rating: 4.8, area: 'Mokotow', amen: ['ac', 'cafe', 'parking'] },
  { id: 'praga', city: 'warsaw', name: 'Praga Squash Lab', sports: ['squash'], surface: 'wood', indoor: true, courts: 5, price: 90, x: 74, y: 34, dist: 3.9, rating: 4.5, area: 'Praga', amen: ['ac', 'shower'] },
  { id: 'kabaty', city: 'warsaw', name: 'Kabaty Park Courts', sports: ['tennis'], surface: 'clay', indoor: false, courts: 6, price: 110, x: 40, y: 90, dist: 11.2, rating: 4.6, area: 'Kabaty', amen: ['lights', 'parking', 'coach'] },
  { id: 'wola', city: 'warsaw', name: 'Wola Racquet Club', sports: ['tennis', 'squash', 'padel'], surface: 'hard', indoor: true, courts: 7, price: 130, x: 26, y: 36, dist: 3.2, rating: 4.4, area: 'Wola', amen: ['ac', 'shower', 'shop'] },
  // Tbilisi
  { id: 'vake', city: 'tbilisi', name: 'Vake Tennis Club', sports: ['tennis'], surface: 'clay', indoor: false, courts: 8, price: 60, x: 30, y: 58, dist: 2.1, rating: 4.8, area: 'Vake', amen: ['lights', 'coach', 'cafe'] },
  { id: 'mtats', city: 'tbilisi', name: 'Mtatsminda Padel', sports: ['padel'], surface: 'glass', indoor: false, courts: 4, price: 80, x: 44, y: 76, dist: 3.4, rating: 4.7, area: 'Mtatsminda', amen: ['lights', 'cafe'] },
  { id: 'saburtalo', city: 'tbilisi', name: 'Saburtalo Sports Hall', sports: ['squash', 'tennis'], surface: 'wood', indoor: true, courts: 6, price: 45, x: 36, y: 30, dist: 4.0, rating: 4.3, area: 'Saburtalo', amen: ['ac', 'shower'] },
  { id: 'lisi', city: 'tbilisi', name: 'Lisi Lake Courts', sports: ['tennis', 'padel'], surface: 'hard', indoor: false, courts: 5, price: 55, x: 18, y: 18, dist: 7.5, rating: 4.6, area: 'Lisi', amen: ['lights', 'parking'] },
  // Batumi
  { id: 'boulevard', city: 'batumi', name: 'Boulevard Tennis', sports: ['tennis'], surface: 'hard', indoor: false, courts: 6, price: 50, x: 40, y: 34, dist: 0.9, rating: 4.6, area: 'Old Boulevard', amen: ['lights', 'shower'] },
  { id: 'blacksea', city: 'batumi', name: 'Black Sea Padel', sports: ['padel'], surface: 'glass', indoor: true, courts: 4, price: 70, x: 52, y: 56, dist: 2.3, rating: 4.8, area: 'New Boulevard', amen: ['ac', 'cafe'] },
  { id: 'arena', city: 'batumi', name: 'Batumi Arena Squash', sports: ['squash'], surface: 'wood', indoor: true, courts: 3, price: 35, x: 66, y: 40, dist: 3.1, rating: 4.4, area: 'Rustaveli', amen: ['ac', 'shower'] },
  { id: 'greencape', city: 'batumi', name: 'Green Cape Racquet Club', sports: ['tennis', 'padel'], surface: 'clay', indoor: false, courts: 4, price: 45, x: 48, y: 12, dist: 8.6, rating: 4.7, area: 'Green Cape', amen: ['lights', 'coach', 'parking'] },
];

// ---------- communities ----------
export const COMMUNITIES = [
  { id: 'phk-padel', city: 'phuket', kind: 'city', sport: 'padel', hue: 200, count: 186, name: { en: 'Phuket Padel Crew', ru: 'Падел-тусовка Пхукета' }, desc: { en: 'Americano nights, weekend ladders and a friendly crowd for every level.', ru: 'Вечера Американо, лестницы по выходным и дружная компания для любого уровня.' } },
  { id: 'phk-lagoon', city: 'phuket', kind: 'club', club: 'lagoon', sport: 'tennis', hue: 30, count: 312, name: { en: 'Lagoon Racquet Club', ru: 'Lagoon Racquet Club' }, desc: { en: 'Official club community: court news, coaching clinics and club events.', ru: 'Официальное сообщество клуба: новости кортов, клиники с тренерами и события.' } },
  { id: 'phk-early', city: 'phuket', kind: 'city', sport: 'tennis', hue: 48, count: 74, name: { en: 'Early Birds Phuket', ru: 'Жаворонки Пхукета' }, desc: { en: 'Games between 6 and 8 am before the heat. Coffee after.', ru: 'Игры с 6 до 8 утра, пока не жарко. Кофе после игры.' } },
  { id: 'phk-squash', city: 'phuket', kind: 'club', club: 'rawai', sport: 'squash', hue: 340, count: 58, name: { en: 'Rawai Squash Ladder', ru: 'Лестница Rawai Squash' }, desc: { en: 'Monthly ladder: challenge anyone up to 3 places above you.', ru: 'Месячная лестница: вызывайте игроков до 3 мест выше вас.' } },
  { id: 'waw-tennis', city: 'warsaw', kind: 'city', sport: 'tennis', hue: 210, count: 540, name: { en: 'Warsaw Tennis Community', ru: 'Теннис в Варшаве' }, desc: { en: 'Find partners across the city, indoor season all winter.', ru: 'Партнёры по всему городу, крытый сезон всю зиму.' } },
  { id: 'waw-mokotow', city: 'warsaw', kind: 'club', club: 'mokotow', sport: 'padel', hue: 170, count: 228, name: { en: 'Mokotow Padel Hub', ru: 'Mokotow Padel Hub' }, desc: { en: 'Club events, leagues and open mixers every Friday.', ru: 'Клубные события, лиги и открытые миксы по пятницам.' } },
  { id: 'tbs-padel', city: 'tbilisi', kind: 'city', sport: 'padel', hue: 140, count: 131, name: { en: 'Tbilisi Padel Friends', ru: 'Падел-друзья Тбилиси' }, desc: { en: 'The fastest growing padel group in the city.', ru: 'Самая быстрорастущая падел-группа города.' } },
  { id: 'tbs-vake', city: 'tbilisi', kind: 'club', club: 'vake', sport: 'tennis', hue: 20, count: 205, name: { en: 'Vake Tennis Club', ru: 'Vake Tennis Club' }, desc: { en: 'Clay courts, club ladder and junior programmes.', ru: 'Грунтовые корты, клубная лестница и детские программы.' } },
  { id: 'btm-sea', city: 'batumi', kind: 'city', sport: 'tennis', hue: 190, count: 96, name: { en: 'Batumi Seaside Tennis', ru: 'Теннис у моря, Батуми' }, desc: { en: 'Sunset games on the boulevard courts.', ru: 'Игры на закате на кортах бульвара.' } },
];

// ---------- achievements (progress computed from real match data in store.js) ----------
export const ACHIEVEMENTS = [
  { id: 'first', icon: 'flag', metric: 'played', goal: 1, name: { en: 'First serve', ru: 'Первая подача' }, desc: { en: 'Play your first match', ru: 'Сыграйте первый матч' } },
  { id: 'hattrick', icon: 'flame', metric: 'bestStreak', goal: 3, name: { en: 'Hat-trick', ru: 'Хет-трик' }, desc: { en: 'Win 3 matches in a row', ru: 'Выиграйте 3 матча подряд' } },
  { id: 'early', icon: 'sunrise', metric: 'early', goal: 1, name: { en: 'Early bird', ru: 'Ранняя пташка' }, desc: { en: 'Play a match before 8:00', ru: 'Сыграйте матч до 8:00' } },
  { id: 'globe', icon: 'globe', metric: 'cities', goal: 2, name: { en: 'Globetrotter', ru: 'Путешественник' }, desc: { en: 'Play in 2 different cities', ru: 'Сыграйте в 2 разных городах' } },
  { id: 'social', icon: 'users', metric: 'people', goal: 10, name: { en: 'Social player', ru: 'Душа компании' }, desc: { en: 'Play with 10 different people', ru: 'Сыграйте с 10 разными людьми' } },
  { id: 'marathon', icon: 'timer', metric: 'threeSetWins', goal: 1, name: { en: 'Marathon', ru: 'Марафон' }, desc: { en: 'Win a match that went the distance', ru: 'Выиграйте матч в решающей партии' } },
  { id: 'bagel', icon: 'target', metric: 'bagels', goal: 1, name: { en: 'Bagel', ru: 'Баранка' }, desc: { en: 'Win a set 6-0', ru: 'Выиграйте сет 6:0' } },
  { id: 'league', icon: 'trophy', metric: 'tournaments', goal: 1, name: { en: 'Tournament debut', ru: 'Дебют в турнире' }, desc: { en: 'Register for a tournament', ru: 'Запишитесь на турнир' } },
  { id: 'padel', icon: 'paddle', metric: 'padel', goal: 5, name: { en: 'Padel pioneer', ru: 'Пионер падела' }, desc: { en: 'Play 5 padel matches', ru: 'Сыграйте 5 матчей в падел' } },
  { id: 'americano', icon: 'refresh', metric: 'americano', goal: 1, name: { en: 'Mixer', ru: 'Миксер' }, desc: { en: 'Finish an Americano', ru: 'Завершите Американо' } },
  { id: 'night', icon: 'moon', metric: 'night', goal: 1, name: { en: 'Night owl', ru: 'Сова' }, desc: { en: 'Start a match at 21:00 or later', ru: 'Начните матч в 21:00 или позже' } },
  { id: 'century', icon: 'medal', metric: 'played', goal: 100, name: { en: 'Century', ru: 'Сотня' }, desc: { en: 'Play 100 matches', ru: 'Сыграйте 100 матчей' } },
];

// ---------- level test ----------
export const QUIZ = [
  { q: { en: 'How long have you been playing?', ru: 'Как давно вы играете?' }, a: [
    { en: 'Just started', ru: 'Только начал(а)', v: 1.5 }, { en: '1 to 2 years', ru: '1–2 года', v: 2.5 },
    { en: '3 to 5 years', ru: '3–5 лет', v: 3.5 }, { en: 'More than 5 years', ru: 'Больше 5 лет', v: 4.5 }] },
  { q: { en: 'How consistent is your rally?', ru: 'Насколько стабилен ваш розыгрыш?' }, a: [
    { en: 'I keep the ball in for 2 to 3 shots', ru: 'Держу мяч 2–3 удара', v: 1.5 }, { en: 'Steady at medium pace', ru: 'Стабильно в среднем темпе', v: 2.8 },
    { en: 'I can vary pace and depth', ru: 'Меняю темп и глубину', v: 3.8 }, { en: 'I build points on purpose', ru: 'Строю розыгрыш осознанно', v: 4.8 }] },
  { q: { en: 'What about your serve?', ru: 'Как с подачей?' }, a: [
    { en: 'Getting it in is the goal', ru: 'Главное попасть', v: 1.5 }, { en: 'Reliable, not a weapon', ru: 'Надёжная, но не оружие', v: 2.8 },
    { en: 'I use spin and placement', ru: 'Использую вращение и точку', v: 3.8 }, { en: 'I win free points with it', ru: 'Выигрываю очки с подачи', v: 4.8 }] },
  { q: { en: 'Playing at the net?', ru: 'Игра у сетки?' }, a: [
    { en: 'I avoid it', ru: 'Стараюсь не выходить', v: 1.6 }, { en: 'Comfortable on easy balls', ru: 'Уверенно на простых мячах', v: 2.7 },
    { en: 'I finish points there', ru: 'Завершаю там розыгрыши', v: 3.8 }, { en: 'It is my favourite zone', ru: 'Моя любимая зона', v: 4.6 }] },
  { q: { en: 'Do you play competitively?', ru: 'Играете в соревнованиях?' }, a: [
    { en: 'Not yet', ru: 'Пока нет', v: 1.8 }, { en: 'Friendly matches only', ru: 'Только дружеские матчи', v: 2.8 },
    { en: 'Local leagues', ru: 'Местные лиги', v: 3.7 }, { en: 'Ranked tournaments', ru: 'Рейтинговые турниры', v: 4.8 }] },
];

// ---------- helpers ----------
export function isoDay(offset = 0, base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const cityPlayers = (city) => PLAYERS.filter((p) => p.city === city);
const pid = (city, i) => `${city}-${i}`;
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;

function ratingHistory(current, seed) {
  const r = rng(seed);
  const pts = [current];
  pts.unshift(r3(current - 0.022));
  for (let i = 2; i < 12; i++) pts.unshift(r3(pts[0] - (r() - 0.42) * 0.09));
  return pts.map((v, i) => ({ m: i - 11, r: v }));
}

// plausible set scores for a winner (index 0) in a sport
export function fakeSets(sport, r, close = false) {
  if (sport === 'squash') {
    const g = () => { const l = Math.floor(r() * 10); return l >= 10 ? [12, 10] : [11, l]; };
    const lose = () => { const l = 5 + Math.floor(r() * 5); return [l, 11]; };
    return close ? [g(), lose(), g(), g()] : [g(), g(), g()];
  }
  const win = () => { const x = r(); return x < 0.15 ? [6, 1] : x < 0.35 ? [6, 2] : x < 0.6 ? [6, 3] : x < 0.82 ? [6, 4] : x < 0.93 ? [7, 5] : [7, 6]; };
  if (!close) return [win(), win()];
  const l = win();
  return [win(), [l[1], l[0]], [10, 6 + Math.floor(r() * 3)]];
}

function archive() {
  const list = [
    { sport: 'tennis', club: 'lagoon', opp: [1], sets: [[6, 4], [7, 5]], d: -3, delta: 0.022, time: '18:00' },
    { sport: 'tennis', club: 'katahills', opp: [4], sets: [[3, 6], [6, 4], [8, 10]], stb: true, d: -8, delta: -0.017, time: '07:00' },
    { sport: 'tennis', club: 'bangtao', opp: [7], sets: [[6, 2], [6, 3]], d: -14, delta: 0.011, time: '17:30' },
    { sport: 'tennis', club: 'lagoon', opp: [9], sets: [[6, 7], [4, 6]], tbs: [[5, 7], null], d: -21, delta: -0.024, time: '19:00' },
    { sport: 'tennis', club: 'chalong', opp: [11], sets: [[6, 3], [3, 6], [10, 6]], stb: true, d: -30, delta: 0.019, time: '18:30' },
    { sport: 'padel', club: 'palmpadel', partner: 0, opp: [3, 6], sets: [[6, 3], [6, 0]], d: -5, delta: 0.036, time: '20:00', doubles: true },
    { sport: 'padel', club: 'lagoon', partner: 5, opp: [2, 10], sets: [[4, 6], [6, 7]], tbs: [null, [4, 7]], d: -16, delta: -0.028, time: '19:00', doubles: true },
    { sport: 'padel', club: 'bangtao', partner: 8, opp: [12, 13], sets: [[6, 4], [6, 4]], d: -27, delta: 0.021, time: '08:00', doubles: true },
    { sport: 'squash', club: 'rawai', opp: [10], sets: [[11, 8], [9, 11], [11, 7], [11, 6]], d: -9, delta: 0.015, time: '12:00' },
    { sport: 'squash', club: 'chalong', opp: [3], sets: [[7, 11], [8, 11], [11, 9], [6, 11]], d: -19, delta: -0.012, time: '18:00' },
    { sport: 'tennis', club: 'boulevard', city: 'batumi', oppId: 'batumi-3', sets: [[6, 4], [6, 4]], d: -48, delta: 0.014, time: '10:00' },
  ];
  // older history, generated deterministically
  const r = rng('archive-old');
  const phk = cityPlayers('phuket');
  for (let i = 0; i < 22; i++) {
    const roll = r();
    const sport = roll < 0.5 ? 'tennis' : roll < 0.8 ? 'padel' : 'squash';
    const clubs = CLUBS.filter((c) => c.city === 'phuket' && c.sports.includes(sport));
    const club = clubs[Math.floor(r() * clubs.length)].id;
    const pool = phk.filter((p) => p.ratings[sport] != null);
    const pickIdx = () => Number(pool[Math.floor(r() * pool.length)].id.split('-')[1]);
    const doubles = sport === 'padel';
    const used = new Set();
    const take = () => { let x; do { x = pickIdx(); } while (used.has(x)); used.add(x); return x; };
    const iWin = r() < 0.56;
    const close = r() < 0.3;
    let sets = fakeSets(sport, r, close);
    if (!iWin) sets = sets.map(([a, b]) => [b, a]);
    const isStb = sport !== 'squash' && close;
    const hour = [7, 8, 10, 17, 18, 19, 20, 21][Math.floor(r() * 8)];
    list.push({
      sport, club, partner: doubles ? take() : null, opp: doubles ? [take(), take()] : [take()], sets, stb: isStb,
      tbs: sets.map(([a, b]) => (Math.max(a, b) === 7 && Math.min(a, b) === 6 ? (a > b ? [7, 3 + Math.floor(r() * 4)] : [3 + Math.floor(r() * 4), 7]) : null)),
      d: -52 - i * 13 - Math.floor(r() * 6), delta: r3((iWin ? 1 : -1) * (0.008 + r() * 0.026)), time: `${String(hour).padStart(2, '0')}:00`, doubles,
    });
  }
  return list.map((m, i) => {
    const city = m.city || 'phuket';
    const mine = m.partner != null ? [ME_ID, pid('phuket', m.partner)] : [ME_ID];
    const theirs = m.oppId ? [m.oppId] : m.opp.map((o) => pid('phuket', o));
    return {
      id: `a${i}`, sport: m.sport, city, format: m.doubles ? 'doubles' : 'singles', club: m.club,
      day: isoDay(m.d), time: m.time, duration: 90, rated: true, teams: [mine, theirs], status: 'done',
      sets: m.sets, tbs: m.tbs || m.sets.map(() => null), stb: !!m.stb, delta: m.delta,
      photos: i % 3 === 0 ? [{ art: (i % 4) + 1 }] : [], video: null,
      comments: i === 0 ? [{ by: pid('phuket', 1), text: { en: 'Great match! Rematch next week?', ru: 'Отличный матч! Реванш на следующей неделе?' }, at: Date.now() - 3 * DAY }] : [],
      likes: 3 + (i * 7) % 11, review: null,
    };
  });
}

function upcoming() {
  const base = { sets: [], tbs: [], photos: [], comments: [], likes: 0, video: null, review: null };
  return [
    { ...base, id: 'u1', sport: 'tennis', city: 'phuket', format: 'singles', club: 'lagoon', day: isoDay(1), time: '18:00', duration: 90, rated: true, teams: [[ME_ID], [pid('phuket', 1)]], status: 'upcoming', levelMin: 3, levelMax: 4, chat: 'ch1' },
    { ...base, id: 'u2', sport: 'padel', city: 'phuket', format: 'doubles', club: 'palmpadel', day: isoDay(3), time: '19:30', duration: 90, rated: true, teams: [[ME_ID, pid('phuket', 0)], [pid('phuket', 5), null]], status: 'upcoming', levelMin: 2.5, levelMax: 3.5, open: true, call: 'cme', chat: 'chm-u2' },
    { ...base, id: 'u3', sport: 'squash', city: 'phuket', format: 'singles', club: 'rawai', day: isoDay(5), time: '07:30', duration: 60, rated: false, teams: [[ME_ID], [pid('phuket', 10)]], status: 'upcoming', levelMin: 2, levelMax: 3 },
  ];
}

function openCalls() {
  const out = [];
  let n = 0;
  for (const c of CITIES) {
    const players = cityPlayers(c.id);
    for (const sport of SPORTS) {
      const clubs = CLUBS.filter((k) => k.city === c.id && k.sports.includes(sport));
      const r = rng(`${c.id}-${sport}-calls`);
      const count = sport === 'tennis' ? 7 : 6;
      for (let i = 0; i < count; i++) {
        const pool = players.filter((p) => p.ratings[sport] != null);
        const by = pool[Math.floor(r() * pool.length)];
        const kindRoll = r();
        const format = sport === 'squash' ? 'singles' : kindRoll < 0.4 ? 'doubles' : 'singles';
        const rated = r() < 0.55;
        const partner = format === 'doubles' && r() < 0.6 ? pool.find((p) => p.id !== by.id && Math.abs(p.ratings[sport] - by.ratings[sport]) < 0.8) : null;
        const lvl = by.ratings[sport];
        const hour = [7, 8, 9, 12, 15, 17, 18, 19, 20, 21][Math.floor(r() * 10)];
        const interested = pool.filter((p) => p.id !== by.id && r() < 0.15).slice(0, 3).map((p) => p.id);
        const club = clubs[Math.floor(r() * clubs.length)];
        out.push({
          id: `c${n++}`, city: c.id, sport, by: by.id, partner: partner ? partner.id : null, format, rated,
          needed: format === 'doubles' ? (partner ? 2 : 3) : 1,
          club: club.id, dist: club.dist, booked: r() < 0.6,
          day: isoDay(i < 2 ? 0 : i < 4 ? 1 : 2 + Math.floor(r() * 6)),
          time: `${String(hour).padStart(2, '0')}:00`, dur: r() < 0.5 ? 60 : 90,
          levelMin: Math.max(1, Math.floor((lvl - 0.5) * 2) / 2),
          levelMax: Math.min(7, Math.ceil((lvl + 0.5) * 2) / 2),
          interested, applicants: [], comments: Math.floor(r() * 4), status: 'open',
        });
      }
    }
  }
  // my own open call for the padel doubles on u2, with one applicant waiting
  out.unshift({
    id: 'cme', city: 'phuket', sport: 'padel', by: ME_ID, partner: pid('phuket', 0), format: 'doubles', rated: true, needed: 1,
    club: 'palmpadel', dist: 6.1, booked: true, day: isoDay(3), time: '19:30', dur: 90, levelMin: 2.5, levelMax: 3.5,
    interested: [], applicants: [{ id: pid('phuket', 11), at: Date.now() - 12 * MIN }], comments: 1, status: 'open', match: 'u2',
  });
  return out;
}

function activity() {
  const out = [];
  let n = 0;
  for (const c of CITIES) {
    const ps = cityPlayers(c.id);
    const r = rng(`${c.id}-feed`);
    const clubs = CLUBS.filter((k) => k.city === c.id);
    for (let i = 0; i < 10; i++) {
      const roll = i % 4;
      const a = ps[(i * 3) % ps.length];
      const b = ps[(i * 3 + 5) % ps.length];
      const ago = Math.floor((i + 1) * (50 + r() * 140));
      if (roll === 0 || roll === 2) {
        const sport = SPORTS[i % 3 === 2 ? 2 : i % 2];
        const sport2 = a.ratings[sport] != null ? sport : 'tennis';
        const club = clubs.find((k) => k.sports.includes(sport2)) || clubs[0];
        const sets = sport2 === 'squash' ? [[11, 7], [8, 11], [11, 9], [11, 4]] : r() < 0.5 ? [[6, 3], [6, 4]] : [[6, 7], [6, 2], [10, 7]];
        out.push({ id: `f${n++}`, city: c.id, type: 'result', sport: sport2, a: a.id, b: b.id, sets, club: club.id, delta: r3(0.01 + r() * 0.03), ago, likes: Math.floor(r() * 14), comments: Math.floor(r() * 5) });
      } else if (roll === 1) {
        const np = ps[ps.length - 1 - (i % 2)];
        out.push({ id: `f${n++}`, city: c.id, type: 'newplayer', sport: 'tennis', a: np.id, ago, likes: Math.floor(r() * 9), comments: 0 });
      } else {
        const ach = ACHIEVEMENTS[(i * 5) % ACHIEVEMENTS.length];
        out.push({ id: `f${n++}`, city: c.id, type: 'achievement', sport: 'tennis', a: a.id, ach: ach.id, ago, likes: Math.floor(r() * 20), comments: Math.floor(r() * 3) });
      }
    }
  }
  return out;
}

function chats() {
  const now = Date.now();
  return [
    { id: 'ch1', kind: 'direct', with: pid('phuket', 1), unread: 2, msgs: [
      { by: pid('phuket', 1), text: { en: 'Hey! Still on for tomorrow at Lagoon?', ru: 'Привет! Завтра в силе, в Lagoon?' }, at: now - 190 * MIN },
      { by: ME_ID, text: { en: 'Yes, 18:00. I booked court 3.', ru: 'Да, в 18:00. Я забронировал корт 3.' }, at: now - 182 * MIN },
      { by: pid('phuket', 1), text: { en: 'Perfect. I will bring new balls.', ru: 'Отлично. Возьму новые мячи.' }, at: now - 40 * MIN },
      { by: pid('phuket', 1), text: { en: 'Rating match, right?', ru: 'Рейтинговый матч, да?' }, at: now - 38 * MIN },
    ] },
    { id: 'ch2', kind: 'direct', with: pid('phuket', 0), unread: 0, msgs: [
      { by: pid('phuket', 0), text: { en: 'We still need a fourth for padel on the weekend', ru: 'Нам всё ещё нужен четвёртый на падел в выходные' }, at: now - 26 * HOUR },
      { by: ME_ID, text: { en: 'I posted an open call, someone will join', ru: 'Я создал открытый запрос, кто-нибудь присоединится' }, at: now - 25 * HOUR },
    ] },
    { id: 'ch3', kind: 'community', comm: 'phk-padel', unread: 5, msgs: [
      { by: pid('phuket', 6), text: { en: 'Americano night at Palm Padel on Saturday, who is in?', ru: 'Американо в Palm Padel в субботу, кто с нами?' }, at: now - 5 * HOUR },
      { by: pid('phuket', 3), text: { en: 'Me! 🎾', ru: 'Я! 🎾' }, at: now - 4 * HOUR },
      { by: pid('phuket', 12), text: { en: 'Count me in, bringing a friend', ru: 'Я тоже, приведу друга' }, at: now - 3 * HOUR },
    ] },
    { id: 'chm-u2', kind: 'match', match: 'u2', unread: 1, msgs: [
      { by: pid('phuket', 5), text: { en: 'Hi both! Looking forward to it. Who brings balls?', ru: 'Всем привет! Жду игру. Кто берёт мячи?' }, at: now - 9 * HOUR },
      { by: pid('phuket', 0), text: { en: 'I have a fresh tube', ru: 'У меня новая банка' }, at: now - 8 * HOUR },
    ] },
    { id: 'ch4', kind: 'club', club: 'lagoon', unread: 0, msgs: [
      { by: 'club', text: { en: 'Your booking is confirmed: Court 3, tomorrow 18:00 to 19:30.', ru: 'Бронь подтверждена: корт 3, завтра 18:00–19:30.' }, at: now - 30 * HOUR },
    ] },
  ];
}

function notifications() {
  const now = Date.now();
  return [
    { id: 'n1', type: 'apply', icon: 'hand', text: { en: 'Max Ferreira wants to join your padel match', ru: 'Max Ferreira хочет присоединиться к вашему паделу' }, at: now - 12 * MIN, read: false, link: '#/match/u2' },
    { id: 'n2', type: 'message', icon: 'chat', text: { en: 'Leon Brandt: Rating match, right?', ru: 'Leon Brandt: Рейтинговый матч, да?' }, at: now - 38 * MIN, read: false, link: '#/chat/ch1' },
    { id: 'n6', type: 'battle', icon: 'versus', text: { en: 'Max Ferreira challenged you to a rating battle', ru: 'Max Ferreira вызвал вас на рейтинговый батл' }, at: now - 2 * HOUR, read: false, link: '#/achievements' },
    { id: 'n3', type: 'rating', icon: 'trending', text: { en: 'Your tennis rating went up by +0.022', ru: 'Ваш рейтинг в теннисе вырос на +0.022' }, at: now - 3 * DAY, read: true, link: '#/stats' },
    { id: 'n4', type: 'tournament', icon: 'trophy', text: { en: 'League Season 2 playoffs are live', ru: 'Плей-офф Лиги, сезон 2, начался' }, at: now - 4 * DAY, read: true, link: '#/tournament/league' },
    { id: 'n5', type: 'achievement', icon: 'award', text: { en: 'Achievement unlocked: Marathon', ru: 'Новое достижение: Марафон' }, at: now - 6 * DAY, read: true, link: '#/achievements' },
  ];
}

function battles() {
  return [
    { id: 'bt1', opp: pid('phuket', 1), goal: 'matches', target: 6, start: isoDay(-10), end: isoDay(4), oppProgress: 3, status: 'active' },
    { id: 'bt2', opp: pid('phuket', 0), goal: 'wins', target: 4, start: isoDay(-6), end: isoDay(8), oppProgress: 1, status: 'active' },
    { id: 'bt3', opp: pid('phuket', 11), goal: 'rating', target: 0.05, start: isoDay(0), end: isoDay(14), oppProgress: 0, status: 'incoming' },
  ];
}

function americanoSeed() {
  const players = [ME_ID, pid('phuket', 0), pid('phuket', 3), pid('phuket', 5), pid('phuket', 6), pid('phuket', 8), pid('phuket', 11), pid('phuket', 12)];
  const rounds = americanoRounds(players, 7, 'am1');
  const r = rng('am1-scores');
  [0, 1].forEach((ri) => rounds[ri].matches.forEach((m) => { const a = 8 + Math.floor(r() * 9); m.sa = a; m.sb = 24 - a; }));
  return [{ id: 'am1', kind: 'americano', sport: 'padel', city: 'phuket', club: 'palmpadel', day: isoDay(0), time: '19:00', points: 24, players, rounds, status: 'live', created: Date.now() - 2 * HOUR }];
}

export function makeSeed() {
  return {
    v: 4,
    onboarded: false,
    me: structuredClone(ME_SEED),
    city: 'phuket',
    sport: 'tennis',
    theme: 'dark',
    lang: 'en',
    history: {
      tennis: ratingHistory(ME_SEED.ratings.tennis, 'h-t'),
      padel: ratingHistory(ME_SEED.ratings.padel, 'h-p'),
      squash: ratingHistory(ME_SEED.ratings.squash, 'h-s'),
    },
    pr: {}, // rating overrides for other players after shared matches
    matches: [...upcoming(), ...archive()],
    calls: openCalls(),
    joined: [],
    feed: activity(),
    liked: [],
    chats: chats(),
    notifications: notifications(),
    bookings: [],
    registered: [],
    tours: [],
    draws: {},
    comms: ['phk-padel'],
    battles: battles(),
    americanos: americanoSeed(),
    supported: [],
    recent: [],
    settings: {
      calls: true, applicants: true, matches: true, messages: true, rating: false, tournaments: true, battles: true, bookings: true, community: false,
      liveActivity: true, watch: false,
    },
  };
}

// ---------- tournaments (derived from city players) ----------
function playMatch(a, b, sport, seed) {
  const r = rng(seed);
  const ra = a.ratings[sport] ?? 3, rb = b.ratings[sport] ?? 3;
  const pA = 1 / (1 + Math.pow(10, (rb - ra)));
  const aWins = r() < pA;
  const close = r() < 0.3;
  let sets = fakeSets(sport, r, close);
  if (!aWins) sets = sets.map(([x, y]) => [y, x]);
  return { a, b, sets, w: aWins ? 0 : 1, stb: close && sport !== 'squash' };
}
function roundRobin(ps, sport, seed) {
  const rows = ps.map((p) => ({ p, pl: 0, w: 0, l: 0, sw: 0, sl: 0, pts: 0 }));
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const m = playMatch(ps[i], ps[j], sport, `${seed}-${i}-${j}`);
    const A = rows[i], B = rows[j];
    A.pl++; B.pl++;
    m.sets.forEach(([x, y]) => { if (x > y) { A.sw++; B.sl++; } else { B.sw++; A.sl++; } });
    if (m.w === 0) { A.w++; B.l++; A.pts += 2; } else { B.w++; A.l++; B.pts += 2; }
  }
  return rows.sort((x, y) => y.pts - x.pts || (y.sw - y.sl) - (x.sw - x.sl) || y.p.ratings[sport] - x.p.ratings[sport]);
}
export function knockout(ps, sport, seed, played = Infinity) {
  // ps length 4 or 8, seeded 1..n; returns rounds of matches, plus third place for 4+
  const order = ps.length === 8 ? [0, 7, 3, 4, 1, 6, 2, 5] : [0, 3, 1, 2];
  let cur = order.map((i) => ps[i]);
  const rounds = [];
  let ri = 0;
  let losersSemi = [];
  while (cur.length > 1) {
    const ms = [];
    const next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i], b = cur[i + 1];
      if (a && b && ri < played) {
        const m = playMatch(a, b, sport, `${seed}-${ri}-${i}`);
        ms.push(m); next.push(m.w === 0 ? a : b);
        if (cur.length === 4) losersSemi.push(m.w === 0 ? b : a);
      } else {
        ms.push({ a: a || null, b: b || null, sets: null, w: null });
        next.push(null);
      }
    }
    rounds.push(ms);
    cur = next;
    ri++;
  }
  let third = null;
  if (losersSemi.length === 2) third = ri - 1 < played ? playMatch(losersSemi[0], losersSemi[1], sport, `${seed}-3rd`) : { a: losersSemi[0], b: losersSemi[1], sets: null, w: null };
  return { rounds, third };
}

export function tournamentsFor(city, sport) {
  const ps = cityPlayers(city).filter((p) => p.ratings[sport] != null).sort((a, b) => b.ratings[sport] - a.ratings[sport]);
  const divNames = ['PRO', 'A', 'B'];
  const mkSeason = (sid, status) => {
    const divisions = [];
    divNames.forEach((n, i) => {
      const slice = ps.slice(i * 4, i * 4 + 4);
      if (slice.length < 4) return;
      const table = roundRobin(slice, sport, `${city}-${sport}-${sid}-${n}`);
      const top = table.map((x) => x.p);
      const ko = knockout(top, sport, `${city}-${sport}-${sid}-${n}-po`, status === 'done' ? Infinity : i < 2 ? 2 : 1);
      divisions.push({ name: n, table, playoff: ko });
    });
    return { id: sid, status, divisions };
  };
  const list = [
    { id: 'league', kind: 'league', status: 'live', city, sport, name: { en: 'Raketo League', ru: 'Лига Raketo' }, players: 48, day: isoDay(-70), endDay: isoDay(20), fee: 0, cap: 48,
      seasons: [{ ...mkSeason('s2', 'playoffs'), name: { en: 'Season 2', ru: 'Сезон 2' } }, { ...mkSeason('s1', 'done'), name: { en: 'Season 1', ru: 'Сезон 1' } }] },
    { id: 'americano', kind: 'americano', status: 'registration', city, sport, name: { en: 'Americano Night', ru: 'Вечер Американо' }, players: 12, cap: 16, day: isoDay(4), endDay: isoDay(4), time: '19:00', fee: 1 },
    { id: 'winter', kind: 'groups', status: 'registration', city, sport, name: { en: 'Winter Cup', ru: 'Зимний кубок' }, players: 23, cap: 32, day: isoDay(18), endDay: isoDay(20), time: '09:00', fee: 2, divisions: ['A', 'B'] },
  ];
  if (ps.length >= 8) {
    const eight = ps.slice(2, 10);
    list.push({ id: 'open', kind: 'playoff', status: 'done', city, sport, name: { en: 'Autumn Open', ru: 'Осенний Open' }, players: 8, cap: 8, day: isoDay(-24), endDay: isoDay(-23), time: '10:00', fee: 2, bracket: knockout(eight, sport, `${city}-${sport}-open`) });
  }
  return list;
}

// group stage for a groups+playoff tournament once drawn
export function groupStage(ps, sport, seed, played = true) {
  const groups = [];
  const g = Math.max(2, Math.floor(ps.length / 4));
  for (let i = 0; i < g; i++) groups.push([]);
  ps.forEach((p, i) => { const row = Math.floor(i / g); groups[row % 2 === 0 ? i % g : g - 1 - (i % g)].push(p); });
  const tables = groups.map((gp, i) => ({ name: String.fromCharCode(65 + i), table: played ? roundRobin(gp, sport, `${seed}-g${i}`) : gp.map((p) => ({ p, pl: 0, w: 0, l: 0, sw: 0, sl: 0, pts: 0 })) }));
  return tables;
}
