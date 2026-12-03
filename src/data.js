export const CRITERIA = [
  {
    key: 'flow',
    label: 'Флоу',
    hint: 'не хочется перематывать? держит от начала до конца?',
  },
  {
    key: 'beat',
    label: 'Инструментал',
    hint: 'бит, аранжировка, продакшн: звучит дорого или изобретательно?',
  },
  {
    key: 'text',
    label: 'Текст / посыл',
    hint: 'есть что переслушать и разобрать? для инструментала — концепт',
  },
  {
    key: 'delivery',
    label: 'Реализация',
    hint: 'вокал, подача, сведение: веришь исполнителю?',
  },
  {
    key: 'charisma',
    label: 'Харизма / индивидуальность',
    hint: 'это мог сделать только он?',
  },
];

export const TYPES = ['Альбом', 'EP', 'Сингл', 'Микстейп'];

/* Четыре приглушённых тона одной семьи — как серия расфокусированных
   снимков. У каждого релиза своя семья и свой угол света. */
export const TONES = {
  lilac: ['#b3b3e0', '#8f8fc9', '#6f6fae', '#4f4f86'],
  slate: ['#a8b4c8', '#7d8ca6', '#5c6a84', '#414c63'],
  sand: ['#d8c6a4', '#c0a983', '#a08a67', '#7d6a4d'],
  moss: ['#a9b896', '#889a74', '#697b58', '#4e5c42'],
  rose: ['#d9aeb0', '#bd8a8f', '#9c6a72', '#7a4f58'],
  plum: ['#b59ac8', '#9375a8', '#725789', '#533d66'],
};

export const RELEASES = [
  {
    id: 'glass-hour',
    artist: 'Mira Vell',
    title: 'Glass Hour',
    year: 2025,
    type: 'Альбом',
    avg: 41.2,
    count: 18,
    spread: 9,
    mine: null,
    tones: TONES.lilac,
    light: 168,
  },
  {
    id: 'night-shift',
    artist: 'Koldun',
    title: 'Night Shift Tapes',
    year: 2025,
    type: 'Микстейп',
    avg: 38.4,
    count: 12,
    spread: 12,
    mine: 38,
    tones: TONES.slate,
    light: 205,
  },
  {
    id: 'low-tide',
    artist: 'Sasha Ryb',
    title: 'Low Tide',
    year: 2024,
    type: 'EP',
    avg: 36.9,
    count: 9,
    spread: 15,
    mine: null,
    tones: TONES.sand,
    light: 180,
  },
  {
    id: 'paper-lungs',
    artist: 'The Quiett Room',
    title: 'Paper Lungs',
    year: 2024,
    type: 'Альбом',
    avg: 43.6,
    count: 24,
    spread: 7,
    mine: 44,
    tones: TONES.moss,
    light: 145,
  },
  {
    id: 'krug',
    artist: 'Олег Тень',
    title: 'Круг',
    year: 2024,
    type: 'Сингл',
    avg: 34.1,
    count: 7,
    spread: 11,
    mine: null,
    tones: TONES.rose,
    light: 190,
  },
  {
    id: 'static-bloom',
    artist: 'Pale Arcade',
    title: 'Static Bloom',
    year: 2023,
    type: 'Альбом',
    avg: 39.8,
    count: 31,
    spread: 10,
    mine: null,
    tones: TONES.plum,
    light: 160,
  },
];

export const SUMMARY = {
  avg: 41.2,
  count: 18,
  spread: 9,
  min: 32,
  max: 47,
  criteria: {
    flow: { avg: 8.4, min: 6, max: 10 },
    beat: { avg: 8.9, min: 7, max: 10 },
    text: { avg: 7.6, min: 5, max: 9 },
    delivery: { avg: 8.1, min: 6, max: 9 },
    charisma: { avg: 8.2, min: 6, max: 10 },
  },
};

export const TRACKS = [
  { n: 1, name: 'Intro (Glass)', dur: '1:12' },
  { n: 2, name: 'Hourglass', dur: '3:04' },
  { n: 3, name: 'Cold Open', dur: '2:48' },
  { n: 4, name: 'Mira, Wait', dur: '3:31' },
  { n: 5, name: 'Sodium Lights', dur: '2:57' },
  { n: 6, name: 'Interlude', dur: '0:58' },
  { n: 7, name: 'Tenth Floor', dur: '3:22' },
  { n: 8, name: 'Glass Hour', dur: '4:05' },
  { n: 9, name: 'Nobody Home', dur: '3:10' },
  { n: 10, name: 'Slow Leak', dur: '2:44' },
  { n: 11, name: 'Outro', dur: '1:36' },
];

export const CLUB_RATINGS = [
  {
    nick: 'deadbeat',
    sum: 46,
    date: '12 ноя',
    scores: [10, 9, 9, 9, 9],
    comment: 'Второй трек — лучший бит года, тут даже спорить не о чем.',
  },
  {
    nick: 'polina',
    sum: 43,
    date: '11 ноя',
    scores: [9, 9, 8, 9, 8],
    comment: 'Плотно, ровно, без провалов. Чуть меньше смелости в текстах.',
  },
  {
    nick: 'asya',
    sum: 45,
    date: '10 ноя',
    scores: [9, 10, 9, 8, 9],
    comment: 'Хочется перематывать только Intro. Дальше — без пауз.',
  },
  {
    nick: 'vlad0',
    sum: 38,
    date: '9 ноя',
    scores: [8, 9, 7, 7, 7],
    comment: 'Продакшн вытягивает всё. Подача местами слишком ровная.',
  },
  {
    nick: 'kto',
    sum: 34,
    date: '8 ноя',
    scores: [7, 8, 6, 7, 6],
    comment: 'К середине провисает. Но за Glass Hour прощаю.',
  },
];

export const REVIEWS = [
  {
    nick: 'deadbeat',
    title: 'Альбом, который не пытается быть чем-то ещё',
    date: '12 ноя',
    body: 'Первый раз послушал в дороге и не понял. Второй — дома, в наушниках, и вот тогда всё сложилось: это не альбом хитов, это альбом одного настроения, и оно держится от первого трека до последнего. Битовая часть тут работает как фундамент — ничего лишнего, но каждый слой на своём месте. Тексты местами нарочито простые, и это скорее приём, чем слабость. Единственная претензия — к длине: последние три трека можно было бы смело склеить в один, и релиз стал бы только сильнее.',
  },
  {
    nick: 'asya',
    title: 'Про то, как звучит пустая квартира',
    date: '9 ноя',
    body: 'Здесь очень много воздуха и очень мало желания понравиться. Glass Hour — редкий случай, когда исполнитель доверяет слушателю и не разжёвывает мысль. За это и ставлю почти максимум по харизме.',
  },
  {
    nick: 'polina',
    title: 'Коротко',
    date: '7 ноя',
    body: 'Хорошо, но не велико. Стабильные 43 из 50 — это ровно то, что я чувствую: крепкая работа без одного гениального трека, который переворачивает всё.',
  },
];

export const MEMBERS = [
  { nick: 'deadbeat', name: 'Кирилл', count: 84, avg: 41.2, role: 'админ', joined: 'март 2023' },
  { nick: 'polina', name: 'Полина', count: 61, avg: 38.7, role: 'участник', joined: 'май 2023' },
  { nick: 'vlad0', name: 'Влад', count: 55, avg: 35.4, role: 'участник', joined: 'июль 2023' },
  { nick: 'asya', name: 'Ася', count: 47, avg: 42.1, role: 'участник', joined: 'январь 2024' },
  { nick: 'kto', name: 'Тимур', count: 39, avg: 33.8, role: 'участник', joined: 'февраль 2024' },
  { nick: 'nul', name: 'Никита', count: 22, avg: 36.0, role: 'участник', joined: 'сентябрь 2024' },
];

export const PROFILE = {
  nick: 'deadbeat',
  name: 'Кирилл',
  joined: 'март 2023',
  role: 'админ',
  count: 84,
  avg: 41.2,
  criteria: { flow: 8.6, beat: 8.9, text: 7.8, delivery: 8.2, charisma: 8.0 },
};

export const SEARCH_RESULTS = [
  { id: 'glass-hour', title: 'Glass Hour', artist: 'Mira Vell', year: 2025, tracks: 11, inBase: true, tones: TONES.lilac },
  { id: 'glass-hour-deluxe', title: 'Glass Hour (Deluxe)', artist: 'Mira Vell', year: 2025, tracks: 15, inBase: false, tones: TONES.lilac },
  { id: 'glasshouse', title: 'Glasshouse', artist: 'Nora Feld', year: 2022, tracks: 9, inBase: false, tones: TONES.slate },
  { id: 'broken-glass', title: 'Broken Glass', artist: 'Sint', year: 2021, tracks: 1, inBase: false, tones: TONES.rose },
  { id: 'glassworks', title: 'Glassworks', artist: 'Ensemble 7', year: 2019, tracks: 12, inBase: true, tones: TONES.sand },
  { id: 'glass', title: 'Glass', artist: 'Yung Metro', year: 2024, tracks: 1, inBase: false, tones: TONES.moss },
];
