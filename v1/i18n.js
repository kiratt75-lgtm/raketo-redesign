// EN / RU strings and locale-aware formatting. No em dashes in copy.
import { store } from './store.js';

const en = {
  // shell
  shell_concept: 'Redesign concept', shell_desktop: 'Desktop', shell_phone: 'Phone', shell_both: 'Both',
  shell_theme: 'Toggle theme', shell_lang: 'Language', shell_reset: 'Reset demo', shell_closed: 'Raketo is closed',
  shell_reopen: 'Reopen app', shell_min: 'Minimise', shell_max: 'Maximise', shell_restore: 'Restore', shell_close: 'Close',
  shell_hint: 'Desktop and phone share one live state: create a match in one, it appears in the other.',
  // navigation
  home: 'Home', ratings: 'Ratings', activity: 'Activity', city: 'City', courts: 'Courts', tournaments: 'Tournaments',
  messages: 'Messages', profile: 'Profile', settings: 'Settings', navigation: 'Main navigation', back: 'Back', close: 'Close', save: 'Save',
  // sports & formats
  sp_tennis: 'Tennis', sp_padel: 'Padel', sp_squash: 'Squash', sport: 'Sport',
  fmt_singles: 'Singles', fmt_doubles: 'Doubles', fmt_americano: 'Americano', fmt_vaticano: 'Vaticano',
  fmt_singles_sub: '1 vs 1', fmt_doubles_sub: '2 vs 2, balanced pairs', fmt_americano_sub: '4 to 12 players, partners rotate', fmt_vaticano_sub: 'Rounds drawn from the live table',
  singles: 'Singles', doubles: 'Doubles',
  // levels
  lvl_beginner: 'Beginner', lvl_improver: 'Improver', lvl_intermediate: 'Intermediate', lvl_advanced: 'Advanced', lvl_expert: 'Expert', lvl_pro: 'Pro',
  // generic
  you: 'You', you_team: 'Your team', vs: 'vs', with: 'with', all: 'All', today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday',
  this_week: 'This week', next: 'Next', cancel: 'Cancel', done: 'Done', edit: 'Edit', see_all: 'See all', min: 'min', to: 'to',
  free: 'Free', open_slot: 'Open slot', premium: 'Premium', share: 'Share', like: 'Like', send: 'Send', reset: 'Reset',
  just_now: 'just now', min_ago: '{n} min ago', h_ago: '{n} h ago', d_ago: '{n} d ago', hour_short: 'h',
  w_short: 'W', l_short: 'L', avg: 'avg', type: 'Type', when: 'When', where: 'Where', players: 'Players', winner: 'Winner',
  link_copied: 'Link copied to clipboard', comments_soon: 'Comments open in the match card', not_found: 'Not found',
  // home
  good_morning: 'Good morning', good_afternoon: 'Good afternoon', good_evening: 'Good evening',
  your_rating: 'Your rating', your_rating_sp: 'Your {sp} rating', take_level_test: 'Take the level test', test_level_val: 'Level test: {v}',
  this_month: 'this month', rank_in: 'Rank in {c}', peak: 'Peak', win_rate: 'Win rate',
  next_level: '{lvl} from {v}', top_level: 'Top level reached',
  create_match: 'Create match', create_match_sub: 'Pick a court, time and players in 30 seconds', book_court: 'Book a court', level_test: 'Level test',
  upcoming: 'Upcoming', no_upcoming: 'Nothing planned yet', no_upcoming_sub: 'Create a match or join an open call below.',
  open_calls: 'Open calls', open_calls_sub: 'Players looking for a game right now',
  near_level: 'My level {a}–{b}', no_calls: 'No open calls match', no_calls_sub: 'Try a wider filter or post your own call.', post_call: 'Post a call',
  want_to_play: 'I want to play', youre_in: "You're in", your_call: 'Your call', be_first: 'Be the first',
  looking_lvl: 'Level {a}–{b}', booked: 'booked', call_practice: 'Practice', call_rating: 'Rating match', call_doubles: 'Doubles · needs {n}',
  join_sent: 'Request sent. The organiser will confirm.', join_removed: 'Request withdrawn',
  playoffs_live: 'Playoffs live', divisions_n: '{n} divisions', free_now: 'Free now', no_free: 'No free courts right now', from_price: 'from {p}',
  court_booking: 'Court booking', court_n: 'Court {n}', rated_short: 'Rated', match_btn: 'Match',
  // ratings
  worldwide: 'Worldwide', all_time: 'All time', season: 'Season', month: 'Month', your_position: 'Your position',
  // activity
  activity_sub: 'Who, where and when is playing in {c}', results: 'Results', new_players: 'New players', achievements: 'Achievements',
  only_sp: 'Only {sp}', feed_empty: 'Quiet here', feed_empty_sub: 'No activity for these filters yet.',
  feed_beat: '{a} beat {b}', feed_joined: '{a} joined Raketo', feed_unlocked: '{a} unlocked an achievement',
  rating_word: 'Rating', plays_sports: 'Plays {list}', invite_to_play: 'Invite to play',
  // courts
  search_courts: 'Search clubs or areas', indoor: 'Indoor', outdoor: 'Outdoor', list: 'List', map: 'Map',
  surf_hard: 'Hard', surf_clay: 'Clay', surf_grass: 'Artificial grass', surf_glass: 'Panoramic glass', surf_wood: 'Wooden floor',
  free_now_pill: 'Free now', busy_now: 'Busy now', no_courts: 'No courts found', no_courts_sub: 'Try removing a filter.', clear_filters: 'Clear filters',
  am_lights: 'Lights', am_shower: 'Showers', am_cafe: 'Cafe', am_parking: 'Parking', am_ac: 'Air con', am_shop: 'Pro shop', am_coach: 'Coaches', am_pool: 'Pool',
  book_a_court: 'Book a court', book_sub: 'Pick a day, a court and up to 3 hours', past: 'past', taken: 'taken',
  slot_hint: 'Tap a slot, then tap the next one to extend. Up to 3 hours.',
  summary: 'Summary', club: 'Club', date: 'Date', court: 'Court', time: 'Time', total: 'Total',
  confirm_booking: 'Confirm booking', pick_slot: 'Pick a time slot', create_match_here: 'Create a match here',
  free_cancel: 'Free cancellation up to 12 hours before.',
  booking_confirmed: 'Court booked', booking_sub: 'The club has your booking. Details are in Messages.', find_players: 'Find players',
  // tournaments
  starts: 'Starts {d}', reg_open: 'Registration open', spots_left: '{n} spots left', view_bracket: 'View bracket',
  register: 'Register', registered: 'Registered', entry_fee: 'Entry', tk_americano: 'Americano', tk_cup: 'Knockout cup',
  registered_toast: 'You are registered. See you there!', unregistered: 'Registration cancelled',
  playoffs: 'Playoffs', division: 'Division', semis: 'Semi-finals', final: 'Final', third_place: '3rd place',
  champion: 'Champion', tbd: 'To be decided', scheduled: 'Scheduled',
  // messages
  search_chats: 'Search chats', club_chat: 'Club', online: 'online', type_message: 'Message', attach: 'Attach', attach_soon: 'Attachments are coming soon',
  // profile
  since: 'since {y}', lefty: 'left-handed', righty: 'right-handed', message: 'Message', matches: 'Matches', streak: 'Streak',
  wins_row: 'wins in a row', no_streak: 'no streak', rating_history: 'Rating history', last_12: 'Last 12 months',
  head2head: 'Head to head', h2h_sub: 'Pick a rival to compare', h2h_you_vs: 'You vs {n}', next_odds: 'Next match win odds: {n}%',
  match_archive: 'Match archive', no_matches: 'No matches yet', no_matches_sub: 'Your finished matches will appear here.',
  level_word: 'Level', practice: 'Practice', achievement: 'Achievement', unlocked: 'Unlocked', locked: 'Locked',
  // match
  match_details: 'Match', match_result: 'Match result', finished: 'Finished', upcoming_one: 'Upcoming', rating_match: 'Rating match',
  friendly: 'Friendly', lvl_range: 'Level {a}–{b}', result: 'Result', invite_more: 'Invite', invite_sent: 'Invites sent to players near your level',
  rating_explain_done: 'Rating change {d} is based on expected win chance and the score margin.',
  photos: 'Photos & video', add_photo: 'Add photo', add_video: 'Add video', video_soon: 'Video upload is coming soon', photo_added: 'Photo added',
  after_match: 'Played already?', after_match_sub: 'Enter the score set by set. Ratings update instantly.', enter_score: 'Enter score',
  add_calendar: 'Calendar', cal_added: 'Added to your calendar', on_watch: 'Watch', watch_ready: 'Score keeping is ready on your watch',
  comments: 'Comments', no_comments: 'No comments yet. Say good game!', write_comment: 'Write a comment',
  // create
  new_match: 'New match', st_game: 'Game', st_when: 'When', st_where: 'Where', st_players: 'Players', st_review: 'Review',
  which_sport: 'Which sport?', format: 'Format', rating_match_sub: 'Counts towards your rating. Turn off for practice.',
  pick_day: 'Pick a day', start_time: 'Start time', duration: 'Duration', pick_court: 'Courts for {d}, {t}', pick_court_btn: 'Pick a court',
  fully_booked: 'Fully booked', level_range: 'Level range', invite_players: 'Invite players', odds_vs: 'your win odds {n}%',
  balanced_pairs: 'Suggested pairs', balanced_sub: 'We split the four of you so both teams have a fair chance.',
  most_balanced: 'Most balanced', win_odds: 'win odds', pick3_hint: 'Pick 3 players to see balanced pairs and win odds.',
  post_open: 'Post as open call', post_open_sub: 'Players near your level can request the free spots.',
  nobody_yet: 'Nobody invited yet', your_pair: 'Your pair', will_post: '{n} open spots will be posted to Open calls.',
  match_created: 'Match created', match_created_sub: 'Invites are on their way. You will get a notification when players respond.', open_match: 'Open match',
  // score
  set_n: 'Set {n}', swap: 'Swap', add_set: 'Add set', remove_set: 'Remove set', no_winner_yet: 'Enter the sets to see the winner',
  wins_by: '{n} wins {s}', rating_change: 'Rating change', expected_win: 'Your expected win chance', ratings_cmp: 'Team ratings',
  games_margin: 'Score margin, games {a}–{b}', if_lost: 'If you had lost', if_won: 'If you had won',
  why_fav_win: 'You were the favourite, so a win brings a modest gain.', why_fav_loss: 'You were the favourite, so a loss costs more.',
  why_dog_win: 'An upset win against stronger players earns a bigger boost.', why_dog_loss: 'Losing to stronger players costs only a little.',
  practice_no_rating: 'Practice match: ratings stay the same.', comment: 'Comment', comment_ph: 'How did it go?',
  save_result: 'Save result', score_saved: 'Result saved', you_won: 'You won!', good_game: 'Good game',
  new_rating_is: 'Your new rating is {r}', practice_saved: 'Saved to your match archive.', share_result: 'Share',
  // quiz
  question_n: 'Question {a} of {b}', see_result: 'See result', your_est_level: 'Your estimated level',
  quiz_result_sub: 'A starting point for matchmaking. Your rating then moves with every rated match.',
  retake: 'Retake', apply_level: 'Apply level', applied: 'Applied', level_applied: 'Level saved to your profile',
  // notifications & settings
  notifications: 'Notifications', mark_all_read: 'Mark all read', no_notifs: 'You are all caught up.',
  appearance: 'Appearance', theme: 'Theme', light: 'Light', dark: 'Dark', language: 'Language', lang_sub: '20 languages in the app, 2 in this demo',
  nt_calls: 'Open calls in my city', nt_calls_sub: 'New requests in {c}', nt_matches: 'Match reminders', nt_matches_sub: '2 hours before start',
  nt_messages: 'Messages', nt_rating: 'Rating changes', match_tools: 'Match tools',
  live_activity: 'Live Activity', live_activity_sub: 'Score on your lock screen', watch_score: 'Score on watch', watch_score_sub: 'Keep score from your wrist',
  sign_in_with: 'Sign in with', connected: 'Connected', not_connected: 'Not connected',
  demo: 'Demo', reset_demo: 'Reset demo', reset_demo_sub: 'Restore the original demo data', tap_confirm: 'Tap to confirm', demo_reset: 'Demo data restored',
  city_sport: 'City and sport',
};

const ru = {
  shell_concept: 'Концепт редизайна', shell_desktop: 'Десктоп', shell_phone: 'Телефон', shell_both: 'Оба',
  shell_theme: 'Сменить тему', shell_lang: 'Язык', shell_reset: 'Сбросить демо', shell_closed: 'Raketo закрыто',
  shell_reopen: 'Открыть снова', shell_min: 'Свернуть', shell_max: 'Развернуть', shell_restore: 'Восстановить', shell_close: 'Закрыть', save: 'Сохранить',
  shell_hint: 'Десктоп и телефон работают с одним состоянием: создайте матч в одном, он появится в другом.',
  home: 'Главная', ratings: 'Рейтинг', activity: 'Лента', city: 'Город', courts: 'Корты', tournaments: 'Турниры',
  messages: 'Чаты', profile: 'Профиль', settings: 'Настройки', navigation: 'Основная навигация', back: 'Назад', close: 'Закрыть',
  sp_tennis: 'Теннис', sp_padel: 'Падел', sp_squash: 'Сквош', sport: 'Спорт',
  fmt_singles: 'Одиночка', fmt_doubles: 'Пара', fmt_americano: 'Американо', fmt_vaticano: 'Ватикано',
  fmt_singles_sub: '1 на 1', fmt_doubles_sub: '2 на 2, равные пары', fmt_americano_sub: 'От 4 до 12 игроков, смена партнёров', fmt_vaticano_sub: 'Раунды по живой таблице',
  singles: 'Одиночки', doubles: 'Пары',
  lvl_beginner: 'Новичок', lvl_improver: 'Любитель', lvl_intermediate: 'Средний', lvl_advanced: 'Продвинутый', lvl_expert: 'Эксперт', lvl_pro: 'Профи',
  you: 'Вы', you_team: 'Ваша команда', vs: 'против', with: 'с', all: 'Все', today: 'Сегодня', tomorrow: 'Завтра', yesterday: 'Вчера',
  this_week: 'Неделя', next: 'Далее', cancel: 'Отмена', done: 'Готово', edit: 'Изменить', see_all: 'Все', min: 'мин', to: 'до',
  free: 'Свободно', open_slot: 'Свободное место', premium: 'Премиум', share: 'Поделиться', like: 'Нравится', send: 'Отправить', reset: 'Сбросить',
  just_now: 'только что', min_ago: '{n} мин назад', h_ago: '{n} ч назад', d_ago: '{n} дн назад', hour_short: 'ч',
  w_short: 'В', l_short: 'П', avg: 'ср.', type: 'Тип', when: 'Когда', where: 'Где', players: 'Игроки', winner: 'Победитель',
  link_copied: 'Ссылка скопирована', comments_soon: 'Комментарии открываются в карточке матча', not_found: 'Не найдено',
  good_morning: 'Доброе утро', good_afternoon: 'Добрый день', good_evening: 'Добрый вечер',
  your_rating: 'Ваш рейтинг', your_rating_sp: 'Рейтинг: {sp}', take_level_test: 'Пройти тест уровня', test_level_val: 'Тест уровня: {v}',
  this_month: 'за месяц', rank_in: 'Место: {c}', peak: 'Пик', win_rate: 'Победы',
  next_level: '{lvl} с {v}', top_level: 'Максимальный уровень',
  create_match: 'Создать матч', create_match_sub: 'Корт, время и игроки за 30 секунд', book_court: 'Забронировать корт', level_test: 'Тест уровня',
  upcoming: 'Ближайшие', no_upcoming: 'Пока ничего не запланировано', no_upcoming_sub: 'Создайте матч или откликнитесь на запрос ниже.',
  open_calls: 'Открытые запросы', open_calls_sub: 'Игроки, которые ищут игру прямо сейчас',
  near_level: 'Мой уровень {a}–{b}', no_calls: 'Нет подходящих запросов', no_calls_sub: 'Расширьте фильтр или создайте свой запрос.', post_call: 'Создать запрос',
  want_to_play: 'Хочу играть!', youre_in: 'Вы в игре', your_call: 'Ваш запрос', be_first: 'Будьте первым',
  looking_lvl: 'Уровень {a}–{b}', booked: 'забронирован', call_practice: 'Тренировка', call_rating: 'Рейтинговый', call_doubles: 'Пара · нужно {n}',
  join_sent: 'Заявка отправлена. Организатор подтвердит.', join_removed: 'Заявка отозвана',
  playoffs_live: 'Идёт плей-офф', divisions_n: 'дивизионов: {n}', free_now: 'Свободно сейчас', no_free: 'Сейчас свободных кортов нет', from_price: 'от {p}',
  court_booking: 'Бронь корта', court_n: 'Корт {n}', rated_short: 'Рейтинг', match_btn: 'Матч',
  worldwide: 'Все города', all_time: 'Всё время', season: 'Сезон', month: 'Месяц', your_position: 'Ваше место',
  activity_sub: 'Кто, где и когда играет: {c}', results: 'Результаты', new_players: 'Новички', achievements: 'Достижения',
  only_sp: 'Только {sp}', feed_empty: 'Здесь пока тихо', feed_empty_sub: 'По этим фильтрам активности нет.',
  feed_beat: '{a} обыграл(а) {b}', feed_joined: '{a} теперь в Raketo', feed_unlocked: '{a} получил(а) достижение',
  rating_word: 'Рейтинг', plays_sports: 'Играет: {list}', invite_to_play: 'Позвать играть',
  search_courts: 'Поиск клубов и районов', indoor: 'Крытые', outdoor: 'Открытые', list: 'Список', map: 'Карта',
  surf_hard: 'Хард', surf_clay: 'Грунт', surf_grass: 'Искусственная трава', surf_glass: 'Панорамное стекло', surf_wood: 'Паркет',
  free_now_pill: 'Свободно', busy_now: 'Занято', no_courts: 'Корты не найдены', no_courts_sub: 'Попробуйте убрать фильтр.', clear_filters: 'Сбросить фильтры',
  am_lights: 'Свет', am_shower: 'Душ', am_cafe: 'Кафе', am_parking: 'Парковка', am_ac: 'Кондиционер', am_shop: 'Магазин', am_coach: 'Тренеры', am_pool: 'Бассейн',
  book_a_court: 'Бронирование', book_sub: 'Выберите день, корт и до 3 часов', past: 'прошло', taken: 'занято',
  slot_hint: 'Нажмите на слот, затем на соседний, чтобы продлить. До 3 часов.',
  summary: 'Итого', club: 'Клуб', date: 'Дата', court: 'Корт', time: 'Время', total: 'Сумма',
  confirm_booking: 'Подтвердить бронь', pick_slot: 'Выберите время', create_match_here: 'Создать матч здесь',
  free_cancel: 'Бесплатная отмена за 12 часов.',
  booking_confirmed: 'Корт забронирован', booking_sub: 'Клуб получил бронь. Детали в чатах.', find_players: 'Найти игроков',
  starts: 'Старт: {d}', reg_open: 'Идёт регистрация', spots_left: 'Осталось мест: {n}', view_bracket: 'Сетка',
  register: 'Записаться', registered: 'Вы записаны', entry_fee: 'Взнос', tk_americano: 'Американо', tk_cup: 'Кубок на вылет',
  registered_toast: 'Вы записаны. До встречи!', unregistered: 'Запись отменена',
  playoffs: 'Плей-офф', division: 'Дивизион', semis: 'Полуфиналы', final: 'Финал', third_place: 'За 3-е место',
  champion: 'Чемпион', tbd: 'Определится', scheduled: 'Запланирован',
  search_chats: 'Поиск чатов', club_chat: 'Клуб', online: 'в сети', type_message: 'Сообщение', attach: 'Вложение', attach_soon: 'Вложения скоро появятся',
  since: 'с {y}', lefty: 'левша', righty: 'правша', message: 'Написать', matches: 'Матчи', streak: 'Серия',
  wins_row: 'побед подряд', no_streak: 'нет серии', rating_history: 'История рейтинга', last_12: 'За 12 месяцев',
  head2head: 'Личные встречи', h2h_sub: 'Выберите соперника для сравнения', h2h_you_vs: 'Вы против {n}', next_odds: 'Шанс на победу в следующем матче: {n}%',
  match_archive: 'Архив матчей', no_matches: 'Матчей пока нет', no_matches_sub: 'Сыгранные матчи появятся здесь.',
  level_word: 'Уровень', practice: 'Тренировка', achievement: 'Достижение', unlocked: 'Получено', locked: 'Закрыто',
  match_details: 'Матч', match_result: 'Результат матча', finished: 'Сыгран', upcoming_one: 'Предстоит', rating_match: 'Рейтинговый матч',
  friendly: 'Дружеский', lvl_range: 'Уровень {a}–{b}', result: 'Результат', invite_more: 'Позвать', invite_sent: 'Приглашения отправлены игрокам вашего уровня',
  rating_explain_done: 'Изменение рейтинга {d} зависит от ожидаемого шанса на победу и разницы в счёте.',
  photos: 'Фото и видео', add_photo: 'Добавить фото', add_video: 'Добавить видео', video_soon: 'Загрузка видео скоро появится', photo_added: 'Фото добавлено',
  after_match: 'Уже сыграли?', after_match_sub: 'Внесите счёт по сетам. Рейтинг обновится сразу.', enter_score: 'Внести счёт',
  add_calendar: 'Календарь', cal_added: 'Добавлено в календарь', on_watch: 'Часы', watch_ready: 'Счёт можно вести на часах',
  comments: 'Комментарии', no_comments: 'Пока нет комментариев. Напишите «good game»!', write_comment: 'Написать комментарий',
  new_match: 'Новый матч', st_game: 'Игра', st_when: 'Когда', st_where: 'Где', st_players: 'Игроки', st_review: 'Проверка',
  which_sport: 'Какой спорт?', format: 'Формат', rating_match_sub: 'Влияет на рейтинг. Выключите для тренировки.',
  pick_day: 'Выберите день', start_time: 'Время начала', duration: 'Длительность', pick_court: 'Корты на {d}, {t}', pick_court_btn: 'Выберите корт',
  fully_booked: 'Всё занято', level_range: 'Диапазон уровня', invite_players: 'Пригласить игроков', odds_vs: 'ваш шанс {n}%',
  balanced_pairs: 'Предлагаемые пары', balanced_sub: 'Делим вас четверых так, чтобы у обеих пар были равные шансы.',
  most_balanced: 'Самые равные', win_odds: 'шанс победы', pick3_hint: 'Выберите 3 игроков, чтобы увидеть равные пары и шансы.',
  post_open: 'Открытый запрос', post_open_sub: 'Игроки вашего уровня смогут занять свободные места.',
  nobody_yet: 'Пока никого', your_pair: 'Ваша пара', will_post: 'Свободных мест: {n}, они появятся в открытых запросах.',
  match_created: 'Матч создан', match_created_sub: 'Приглашения отправлены. Мы сообщим, когда игроки ответят.', open_match: 'Открыть матч',
  set_n: 'Сет {n}', swap: 'Поменять', add_set: 'Добавить сет', remove_set: 'Убрать сет', no_winner_yet: 'Внесите сеты, чтобы определить победителя',
  wins_by: '{n}: победа {s}', rating_change: 'Изменение рейтинга', expected_win: 'Ожидаемый шанс на победу', ratings_cmp: 'Рейтинги команд',
  games_margin: 'Разница в счёте, геймы {a}–{b}', if_lost: 'При поражении', if_won: 'При победе',
  why_fav_win: 'Вы были фаворитом, поэтому победа даёт умеренный прирост.', why_fav_loss: 'Вы были фаворитом, поэтому поражение стоит дороже.',
  why_dog_win: 'Победа над более сильными соперниками даёт большой прирост.', why_dog_loss: 'Поражение от более сильных стоит немного.',
  practice_no_rating: 'Тренировка: рейтинг не меняется.', comment: 'Комментарий', comment_ph: 'Как прошла игра?',
  save_result: 'Сохранить результат', score_saved: 'Результат сохранён', you_won: 'Победа!', good_game: 'Хорошая игра',
  new_rating_is: 'Ваш новый рейтинг: {r}', practice_saved: 'Сохранено в архив матчей.', share_result: 'Поделиться',
  question_n: 'Вопрос {a} из {b}', see_result: 'Результат', your_est_level: 'Ваш примерный уровень',
  quiz_result_sub: 'Это стартовая точка для подбора соперников. Дальше рейтинг меняется после каждого рейтингового матча.',
  retake: 'Пройти заново', apply_level: 'Применить', applied: 'Применено', level_applied: 'Уровень сохранён в профиле',
  notifications: 'Уведомления', mark_all_read: 'Прочитать все', no_notifs: 'Новых уведомлений нет.',
  appearance: 'Оформление', theme: 'Тема', light: 'Светлая', dark: 'Тёмная', language: 'Язык', lang_sub: 'В приложении 20 языков, в демо 2',
  nt_calls: 'Запросы в моём городе', nt_calls_sub: 'Новые запросы: {c}', nt_matches: 'Напоминания о матчах', nt_matches_sub: 'За 2 часа до начала',
  nt_messages: 'Сообщения', nt_rating: 'Изменения рейтинга', match_tools: 'Инструменты матча',
  live_activity: 'Live Activity', live_activity_sub: 'Счёт на экране блокировки', watch_score: 'Счёт на часах', watch_score_sub: 'Ведите счёт с запястья',
  sign_in_with: 'Вход через', connected: 'Подключено', not_connected: 'Не подключено',
  demo: 'Демо', reset_demo: 'Сбросить демо', reset_demo_sub: 'Вернуть исходные данные', tap_confirm: 'Нажмите ещё раз', demo_reset: 'Демо-данные восстановлены',
  city_sport: 'Город и спорт',
};

const PLURALS = {
  en: {
    n_interested: ['{n} interested', '{n} interested'], n_matches: ['{n} match', '{n} matches'], n_courts: ['{n} court', '{n} courts'],
    n_clubs: ['{n} club', '{n} clubs'], n_players: ['{n} player', '{n} players'], n_members: ['{n} member', '{n} members'],
    n_unread: ['{n} unread', '{n} unread'], n_open_slots: ['{n} open spot', '{n} open spots'], n_free_courts: ['{n} court free', '{n} courts free'],
  },
  ru: {
    n_interested: ['{n} откликнулся', '{n} откликнулись', '{n} откликнулись'], n_matches: ['{n} матч', '{n} матча', '{n} матчей'],
    n_courts: ['{n} корт', '{n} корта', '{n} кортов'], n_clubs: ['{n} клуб', '{n} клуба', '{n} клубов'],
    n_players: ['{n} игрок', '{n} игрока', '{n} игроков'], n_members: ['{n} участник', '{n} участника', '{n} участников'],
    n_unread: ['{n} непрочитанное', '{n} непрочитанных', '{n} непрочитанных'], n_open_slots: ['{n} свободное место', '{n} свободных места', '{n} свободных мест'],
    n_free_courts: ['свободен {n} корт', 'свободно {n} корта', 'свободно {n} кортов'],
  },
};

export const DICT = { en, ru };
export const lang = () => (store.s.lang === 'ru' ? 'ru' : 'en');
export const locale = () => (lang() === 'ru' ? 'ru-RU' : 'en-GB');

export function t(key, vars) {
  let s = DICT[lang()][key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}
export function tn(key, n) {
  const forms = PLURALS[lang()][key];
  if (!forms) return `${n}`;
  let f;
  if (lang() === 'ru') {
    const a = n % 10, b = n % 100;
    f = a === 1 && b !== 11 ? forms[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? forms[1] : forms[2];
  } else f = n === 1 ? forms[0] : forms[1];
  return f.replace('{n}', n);
}
// inline bilingual copy: L('English', 'Русский')
export const L = (en, ru) => (lang() === 'ru' ? ru : en);
export const pick = (o) => (o == null ? '' : typeof o === 'string' ? o : o[lang()] ?? o.en);

function parseISO(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export function dayDiff(iso) {
  const a = parseISO(iso); const n = new Date(); const b = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((a - b) / 864e5);
}
export function dayLabel(iso) {
  const diff = dayDiff(iso);
  if (diff === 0) return t('today');
  if (diff === 1) return t('tomorrow');
  if (diff === -1) return t('yesterday');
  const d = parseISO(iso);
  return d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\.(?=\s|$)/g, '');
}
export function dayParts(iso) {
  const d = parseISO(iso);
  return { wd: d.toLocaleDateString(locale(), { weekday: 'short' }).replace('.', ''), d: d.getDate() };
}
export function timeAgo(ts, short = false) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60e3));
  if (m < 1) return t('just_now');
  if (m < 60) return t('min_ago', { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t('h_ago', { n: h });
  const d = Math.round(h / 24);
  if (short && d > 6) return new Date(ts).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  return t('d_ago', { n: d });
}
export function money(amount, currency) {
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: 0, currencyDisplay: currency === 'GEL' ? 'symbol' : 'narrowSymbol' }).format(amount);
  } catch (e) { return `${amount} ${currency}`; }
}
