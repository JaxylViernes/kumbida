/**
 * "Hiyawan" — the celebration as a sold-out concert, the celebrant as the headliner.
 * Sample content (FICTIONAL debutante).
 *
 * Everything shared with the other designs (names, date, venue, RSVP, story, dress code…) lives in the
 * normal invitation config. What only Hiyawan needs is the `hiyawan` block below.
 */
import { deepMerge } from '../../lib/merge';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export type HiyawanOccasion = 'wedding' | 'debut' | 'birthday';
export type HiyawanColorway = 'coral' | 'bughaw' | 'rosas';
export type HiyawanLang = 'tl' | 'en';

const EN_NUMBERS = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];

/** Every line of copy the template shows. Each one can be changed in the editor. */
export interface HiyawanWords {
  // opening
  tear: string;
  tearHint: string;
  skip: string;
  admit: string[];
  vip: string;
  headliner: string;
  doors: string;
  units: string[];
  tonight: string;
  today: string;
  soundOn: string;
  soundOff: string;
  holdHint: string;
  cheer: string;
  scroll: string;
  // tour poster
  posterTitle: string;
  posterSub: string;
  soldOut: string;
  // stage monitor
  google: string;
  apple: string;
  showtime: string;
  // backstage
  passesTitle: string;
  passesHint: string;
  passRole: string;
  // film
  filmTitle: string;
  filmPlay: string;
  filmPause: string;
  // venue
  venueTitle: string;
  gate: string;
  seat: string;
  directions: string;
  routeNote: string;
  // setlist
  setlistTitle: string;
  setlistSub: string;
  now: string;
  // lineup
  lineupTitle: string;
  lineupSub: string;
  // merch
  merchTitle: string;
  merchHint: string;
  merchAvoid: string;
  merchPicked: string;
  // rsvp
  rsvpTitle: string;
  rsvpSub: string;
  fName: string;
  fYes: string;
  fNo: string;
  fGuests: string;
  fSeats: string;
  fMessage: string;
  fSend: string;
  fSending: string;
  fSlow: string;
  fRetry: string;
  fFailed: string;
  already: string;
  closed: string;
  noLink: string;
  thanksYes: string;
  thanksNo: string;
  pickColor: string;
  pickTopper: string;
  release: string;
  released: string;
  crowd: string;
  crowdCount: string;
  phoneStick: string;
  modeSteady: string;
  modePulse: string;
  modeWave: string;
  close: string;
  modeNote: string;
  noTilt: string;
  noWake: string;
  shareTitle: string;
  save: string;
  share: string;
  shareText: string;
  shareFail: string;
  // fan wall
  wallTitle: string;
  wallSub: string;
  wallName: string;
  wallMessage: string;
  wallSend: string;
  wallThanks: string;
  // finale
  finaleLine1: string;
  finaleLine2: string;
  cymbal: string;
  secretTitle: string;
  secretClose: string;
}

export const WORDS_TL: HiyawanWords = {
  tear: 'Punitin para pumasok',
  tearHint: 'Hilahin pakanan sa butas-butas na linya',
  skip: 'Laktawan',
  admit: EN_NUMBERS,
  vip: 'VIP',
  headliner: 'Ang headliner',
  doors: 'Bukas ang pinto sa loob ng',
  units: ['araw', 'oras', 'min', 'seg'],
  tonight: 'NGAYONG GABI NA!',
  today: 'NGAYONG ARAW NA!',
  soundOn: 'Buksan ang tunog',
  soundOff: 'Patayin ang tunog',
  holdHint: 'Hawakan ang pangalan para lumakas ang hiyaw',
  cheer: 'HIYAW!',
  scroll: 'Baba pa',
  posterTitle: 'Tour dates',
  posterSub: 'Ang mga palabas bago ang malaking gabi',
  soldOut: 'SOLD OUT',
  google: 'Idagdag sa Google Calendar',
  apple: 'I-download ang .ics',
  showtime: 'SHOWTIME NA!',
  passesTitle: 'Backstage',
  passesHint: 'Hilahin ang lanyard',
  passRole: 'ALL ACCESS',
  filmTitle: 'Ang short film',
  filmPlay: 'I-play ang pelikula',
  filmPause: 'I-pause',
  venueTitle: 'Ang venue',
  gate: 'GATE',
  seat: 'IKAW',
  directions: 'Kumuha ng directions',
  routeNote: 'Larawan lang ito ng ruta. Gamitin ang Directions para sa totoong daan.',
  setlistTitle: 'Setlist',
  setlistSub: 'Ang takbo ng gabi',
  now: 'NGAYON',
  lineupTitle: 'The lineup',
  lineupSub: 'Ang mga kasama sa entablado',
  merchTitle: 'Merch booth',
  merchHint: 'Pumili ng kulay. Magbabago ang kulay ng light stick.',
  merchAvoid: 'Iwasan',
  merchPicked: 'Napili: {name}',
  rsvpTitle: 'Kunin ang ticket mo',
  rsvpSub: 'Sabihin kung makakapunta ka bago ang {deadline}.',
  fName: 'Buong pangalan',
  fYes: 'Pupunta ako',
  fNo: 'Hindi ako makakapunta',
  fGuests: 'Ilan kayong darating?',
  fSeats: 'hanggang {n}',
  fMessage: 'Mensahe (opsyonal)',
  fSend: 'Ipadala ang sagot',
  fSending: 'Ipinapadala…',
  fSlow: 'Medyo mabagal ang net. Hintayin lang…',
  fRetry: 'Subukan ulit',
  fFailed: 'Hindi naipadala. Walang nawala sa isinulat mo.',
  already: 'May sagot na kami galing sa iyo. Salamat!',
  closed: 'Sarado na ang RSVP. Magtanong sa host kung may kailangan kang baguhin.',
  noLink: 'Isulat ang buong pangalan mo para mahanap ka ng host.',
  thanksYes: 'Nasa listahan ka na! Ngayon, kunin ang light stick mo.',
  thanksNo: 'Sayang! Ise-save namin ang energy mo.',
  pickColor: 'Kulay ng light stick',
  pickTopper: 'Hugis sa ibabaw',
  release: 'Ilunsad ang light ko',
  released: 'Nasa crowd na ang light mo!',
  crowd: 'Ang crowd',
  crowdCount: 'mga {n} na ang naka-light stick',
  phoneStick: 'Gawing light stick ang phone',
  modeSteady: 'Steady',
  modePulse: 'Dahan-dahang pulse',
  modeWave: 'Wave',
  close: 'Isara',
  modeNote: 'Ililihis ng telepono mo ang ilaw. Pwede ring ikaw ang gumalaw gamit ang daliri.',
  noTilt: 'Hindi sinusuportahan ng telepono mo ang tilt. Hilahin ang daliri sa screen para gumalaw.',
  noWake: 'Hindi mapapanatiling bukas ng browser na ito ang screen. Ilagay sa “never sleep” kung kailangan.',
  shareTitle: 'Ang ticket mo',
  save: 'I-save',
  share: 'I-share',
  shareText: 'Nasa crowd na ako!',
  shareFail: 'Hindi ma-share dito. Na-save na lang ang larawan.',
  wallTitle: 'Fan wall',
  wallSub: 'Mga banner mula sa crowd',
  wallName: 'Pangalan mo',
  wallMessage: 'Isulat ang banner mo',
  wallSend: 'Itaas ang banner',
  wallThanks: 'Naitaas na ang banner mo. Salamat!',
  finaleLine1: 'Salamat!',
  finaleLine2: 'Kita-kits sa venue!',
  cymbal: 'Cymbal',
  secretTitle: 'Mensahe galing sa host',
  secretClose: 'Isara',
};

export const WORDS_EN: HiyawanWords = {
  tear: 'Tear to enter',
  tearHint: 'Drag right along the dotted line',
  skip: 'Skip',
  admit: EN_NUMBERS,
  vip: 'VIP',
  headliner: 'The headliner',
  doors: 'Doors open in',
  units: ['days', 'hrs', 'min', 'sec'],
  tonight: 'IT’S TONIGHT!',
  today: 'IT’S TODAY!',
  soundOn: 'Turn sound on',
  soundOff: 'Turn sound off',
  holdHint: 'Hold the name to make the crowd louder',
  cheer: 'ROAR!',
  scroll: 'Scroll',
  posterTitle: 'Tour dates',
  posterSub: 'The shows before the big night',
  soldOut: 'SOLD OUT',
  google: 'Add to Google Calendar',
  apple: 'Download the .ics',
  showtime: 'SHOWTIME!',
  passesTitle: 'Backstage',
  passesHint: 'Drag a lanyard',
  passRole: 'ALL ACCESS',
  filmTitle: 'The short film',
  filmPlay: 'Play the film',
  filmPause: 'Pause',
  venueTitle: 'The venue',
  gate: 'GATE',
  seat: 'YOU',
  directions: 'Get directions',
  routeNote: 'This is a picture of the route. Use Directions for the real way there.',
  setlistTitle: 'Setlist',
  setlistSub: 'How the night runs',
  now: 'NOW',
  lineupTitle: 'The lineup',
  lineupSub: 'Everyone on the bill',
  merchTitle: 'Merch booth',
  merchHint: 'Pick a colour. The light sticks change colour.',
  merchAvoid: 'Please avoid',
  merchPicked: 'Picked: {name}',
  rsvpTitle: 'Get your ticket',
  rsvpSub: 'Tell us if you can make it by {deadline}.',
  fName: 'Full name',
  fYes: 'I’ll be there',
  fNo: 'I can’t make it',
  fGuests: 'How many are coming?',
  fSeats: 'up to {n}',
  fMessage: 'Message (optional)',
  fSend: 'Send my reply',
  fSending: 'Sending…',
  fSlow: 'The network is slow. Hang on…',
  fRetry: 'Try again',
  fFailed: 'It didn’t send. Nothing you wrote was lost.',
  already: 'We already have your reply. Thank you!',
  closed: 'RSVPs are closed. Ask the host if you need to change something.',
  noLink: 'Write your full name so the host can find you.',
  thanksYes: 'You’re on the list! Now get your light stick.',
  thanksNo: 'Too bad! We’ll save your energy.',
  pickColor: 'Light stick colour',
  pickTopper: 'Topper shape',
  release: 'Send my light into the crowd',
  released: 'Your light is in the crowd!',
  crowd: 'The crowd',
  crowdCount: 'about {n} light sticks are up',
  phoneStick: 'Turn my phone into a light stick',
  modeSteady: 'Steady',
  modePulse: 'Slow pulse',
  modeWave: 'Wave',
  close: 'Close',
  modeNote: 'Tilt your phone to sway the light, or drag a finger on the screen.',
  noTilt: 'This phone can’t sense tilt. Drag a finger on the screen to sway.',
  noWake: 'This browser can’t keep the screen awake. Set it to never sleep if you need to.',
  shareTitle: 'Your ticket',
  save: 'Save',
  share: 'Share',
  shareText: 'I’m in the crowd!',
  shareFail: 'Sharing isn’t available here, so the picture was saved instead.',
  wallTitle: 'Fan wall',
  wallSub: 'Banners from the crowd',
  wallName: 'Your name',
  wallMessage: 'Write your banner',
  wallSend: 'Raise the banner',
  wallThanks: 'Your banner is up. Thank you!',
  finaleLine1: 'Thank you!',
  finaleLine2: 'See you at the venue!',
  cymbal: 'Cymbal',
  secretTitle: 'A message from the host',
  secretClose: 'Close',
};

/** Wording that changes with the occasion. Anything not listed keeps the default above. */
export const OCCASION_WORDS: Record<HiyawanLang, Record<HiyawanOccasion, Partial<HiyawanWords>>> = {
  tl: {
    wedding: { posterSub: 'Ang mga palabas bago ang kasal', rsvpTitle: 'Kunin ang ticket mo sa kasal', headliner: 'Ang mga headliner', finaleLine2: 'Kita-kits sa kasal!' },
    debut: { posterSub: 'Ang mga palabas bago ang debut', rsvpTitle: 'Kunin ang ticket mo sa debut' },
    birthday: { posterSub: 'Ang mga palabas bago ang birthday', rsvpTitle: 'Kunin ang ticket mo sa birthday', finaleLine2: 'Kita-kits sa birthday!' },
  },
  en: {
    wedding: { posterSub: 'The shows before the wedding', rsvpTitle: 'Get your wedding ticket', headliner: 'The headliners', finaleLine2: 'See you at the wedding!' },
    debut: { posterSub: 'The shows before the debut', rsvpTitle: 'Get your debut ticket' },
    birthday: { posterSub: 'The shows before the birthday', rsvpTitle: 'Get your birthday ticket', finaleLine2: 'See you at the birthday!' },
  },
};

export interface HiyawanPerson {
  name: string;
  role?: string;
  /** 1 = headline act (biggest type), 2 = main bill, 3 = and everyone else */
  tier?: 1 | 2 | 3;
}
export interface HiyawanSetItem {
  time: string;
  title: string;
  note?: string;
}
export interface HiyawanBanner {
  name: string;
  text: string;
}

export interface HiyawanConfig {
  occasion: HiyawanOccasion;
  colorway: HiyawanColorway;
  lang: HiyawanLang;
  /** the tour's title; blank = made from the occasion */
  tourName: string;
  /** birthday only: leave the age out of the tour name */
  hideAge: boolean;
  age?: number;
  /** close the RSVP (guests who already replied still see their ticket) */
  rsvpClosed: boolean;
  /** show a rounded count of confirmed guests in the crowd */
  showCrowd: boolean;
  /** the hidden message under the drummer's cymbal */
  hostMessage: string;
  /** the programme; blank = the day's schedule */
  setlist: HiyawanSetItem[];
  /** the lineup; blank = a wedding uses its entourage list */
  people: HiyawanPerson[];
  /** banners the host wants on the fan wall */
  banners: HiyawanBanner[];
  words: HiyawanWords;
}

/** The tour name when the host hasn't written one. */
export function defaultTour(occasion: HiyawanOccasion, lang: HiyawanLang, age?: number, hideAge = false): string {
  if (occasion === 'wedding') return 'The Forever Tour';
  if (occasion === 'debut') return 'The Eighteen Tour';
  const n = age && !hideAge ? age : 0;
  return n ? `The ${n} Tour` : lang === 'tl' ? 'Ang Birthday Tour' : 'The Birthday Tour';
}

export const HIYAWAN_DEFAULTS: HiyawanConfig = {
  occasion: 'debut',
  colorway: 'coral',
  lang: 'tl',
  tourName: '',
  hideAge: false,
  rsvpClosed: false,
  showCrowd: true,
  hostMessage: '',
  setlist: [],
  people: [],
  banners: [],
  words: WORDS_TL,
};

/** The settings from the invitation, with every missing line filled in. */
export function resolveHiyawan(raw: unknown): HiyawanConfig {
  const r = { ...((raw ?? {}) as Partial<HiyawanConfig>) };
  // on the demo page only, ?lang=en&occasion=wedding&colorway=bughaw previews the other versions
  if (typeof window !== 'undefined' && !getInvitationMeta()) {
    const q = new URLSearchParams(window.location.search);
    if (q.get('lang')) r.lang = q.get('lang') as HiyawanLang;
    if (q.get('occasion')) r.occasion = q.get('occasion') as HiyawanOccasion;
    if (q.get('colorway')) r.colorway = q.get('colorway') as HiyawanColorway;
  }
  const lang: HiyawanLang = r.lang === 'en' ? 'en' : 'tl';
  const occasion: HiyawanOccasion = r.occasion === 'wedding' || r.occasion === 'birthday' ? r.occasion : 'debut';
  const colorway: HiyawanColorway = r.colorway === 'bughaw' || r.colorway === 'rosas' ? r.colorway : 'coral';
  const base = lang === 'en' ? WORDS_EN : WORDS_TL;
  const words = deepMerge(deepMerge(base, OCCASION_WORDS[lang][occasion]), r.words ?? {}) as HiyawanWords;
  const tourName = (r.tourName ?? '').trim() || defaultTour(occasion, lang, r.age, !!r.hideAge);
  return {
    ...HIYAWAN_DEFAULTS,
    ...r,
    lang,
    occasion,
    colorway,
    words,
    tourName,
    setlist: r.setlist ?? [],
    people: r.people ?? [],
    banners: r.banners ?? [],
  } as HiyawanConfig;
}

export const hiyawanSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Tala', full: 'Tala Marielle Reyes' },
    two: { first: '', full: '' },
    initials: ['T', 'R'],
  },
  wedding: {
    iso: '2027-11-20T18:00:00+08:00',
    weekday: 'Saturday',
    day: '20',
    month: 'November',
    year: '2027',
    short: '11 · 20 · 2027',
    timeWords: 'at six o’clock in the evening',
    venueShort: 'The Arena Hall',
    cityShort: 'Quezon City',
  },
  details: {
    ceremony: {
      label: 'Ang show',
      date: 'Sabado, November 20, 2027',
      time: '6:00 ng gabi',
      name: 'The Arena Hall',
      address: ['12 Timog Avenue', 'Quezon City'],
      mapsUrl: '',
    },
    reception: {
      label: 'Ang show',
      date: 'Sabado, November 20, 2027',
      time: '6:00 ng gabi',
      name: 'The Arena Hall',
      address: ['12 Timog Avenue', 'Quezon City'],
      mapsUrl: '',
    },
  },
  calendar: {
    eventTitle: 'The Eighteen Tour ni Tala',
    endIso: '2027-11-20T23:00:00+08:00',
    location: 'The Arena Hall, 12 Timog Avenue, Quezon City',
    description: 'Debut ni Tala! Doors open 6:00 PM. Dalhin ang pinakamalakas mong hiyaw.',
  },
  rsvp: { deadline: 'October 30, 2027', maxGuests: 2 },
  weddingDay: {
    greeting: 'NGAYONG GABI NA!',
    sub: 'Salamat sa pagpunta!',
    scheduleHeading: 'Setlist',
    schedule: [
      { time: '6:00 PM', title: 'Doors open', note: 'Hanapin ang ticket mo' },
      { time: '6:45 PM', title: 'Grand entrance ni Tala' },
      { time: '7:15 PM', title: 'Ang 18 Roses' },
      { time: '8:00 PM', title: 'Ang 18 Candles' },
      { time: '8:45 PM', title: 'Hapunan' },
      { time: '9:30 PM', title: 'Ang after-party' },
    ],
  },
  story: {
    heading: 'Tour dates',
    moments: [
      { title: 'Quezon City: ang unang show', when: '2009', text: 'Isinilang nang alas-tres ng madaling-araw, sa gitna ng bagyo. Maaga talagang mag-umpisa.', note: '', illustration: 'meet' },
      { title: 'Baguio: unang sakay sa bus', when: '2013', text: 'Unang road trip ng pamilya. Nawala ang sapatos, nakuha ang kuwento.', note: '', illustration: 'date' },
      { title: 'Cebu: ang unang medalya', when: '2017', text: 'Panalo sa school spelling bee, tapos natulog nang buong biyahe pauwi.', note: '', illustration: 'proposal' },
      { title: 'Davao: ang unang concert', when: '2023', text: 'Namaos sa unang kanta. Walang pinagsisihan.', note: '', illustration: 'forever' },
    ],
  },
  dressCode: {
    heading: 'Merch booth',
    style: 'Smart casual, may kulay ng tour',
    ladies: { label: 'Ladies', text: 'Dress o jumpsuit sa kulay ng tour.' },
    gentlemen: { label: 'Gentlemen', text: 'Polo o barong na may kulay.' },
    palette: [
      { name: 'Hot coral', hex: '#FF4F3A' },
      { name: 'Electric lime', hex: '#D6FF3D' },
      { name: 'Stage cyan', hex: '#6FE3FF' },
      { name: 'Ticket paper', hex: '#F4EFE3' },
      { name: 'Blackout', hex: '#2A2D38' },
    ],
    avoid: [{ name: 'White', hex: '#FFFFFF' }],
    note: 'Puti ay para sa celebrant.',
  },
  guestbook: { heading: 'Fan wall', shareLabel: 'Puwedeng ipakita ang banner ko', privacyNote: 'Ang host lang ang makakabasa maliban kung pumayag ka.' },
  greeting: { line: 'Hi, {name}!' },
  intro: { enabled: false },
  hiyawan: {
    occasion: 'debut',
    colorway: 'coral',
    lang: 'tl',
    tourName: '',
    showCrowd: true,
    hostMessage: 'Para sa lahat ng nagpunta noong hindi pa ako sikat: salamat. Kayo ang unang crowd ko. — Tala',
    setlist: [],
    people: [
      { name: 'Mr. & Mrs. Reyes', role: 'Mga magulang', tier: 1 },
      { name: 'Lola Remedios', role: 'Ang unang fan', tier: 1 },
      { name: 'Ninang Cecile Aquino', role: 'Ninang', tier: 1 },
      { name: 'Ninong Bong Salazar', role: 'Ninong', tier: 1 },
      { name: 'Kuya Migo Reyes', role: '18 Roses', tier: 2 },
      { name: 'Ate Bea Reyes', role: '18 Roses', tier: 2 },
      { name: 'Jasmine Cruz', role: '18 Roses', tier: 2 },
      { name: 'Paolo Mendoza', role: '18 Roses', tier: 2 },
      { name: 'Aya Dizon', role: '18 Roses', tier: 2 },
      { name: 'Luis Tan', role: '18 Roses', tier: 2 },
      { name: 'Kristine Lim', role: '18 Roses', tier: 2 },
      { name: 'Gabriel Ocampo', role: '18 Roses', tier: 2 },
      { name: 'Nica Santos', role: '18 Candles', tier: 3 },
      { name: 'Rafael Cruz', role: '18 Candles', tier: 3 },
      { name: 'Hannah Bautista', role: '18 Candles', tier: 3 },
      { name: 'Enzo Villanueva', role: '18 Candles', tier: 3 },
      { name: 'Mika Garcia', role: '18 Candles', tier: 3 },
      { name: 'Carlo Navarro', role: '18 Candles', tier: 3 },
      { name: 'Trixie Ramos', role: '18 Candles', tier: 3 },
      { name: 'Dino Castillo', role: '18 Candles', tier: 3 },
      { name: 'Pia Salazar', role: '18 Candles', tier: 3 },
      { name: 'Joaquin Lim', role: '18 Candles', tier: 3 },
    ],
    banners: [
      { name: 'Lola Remy', text: 'Apo, ikaw ang pinakamagaling kong headliner!' },
      { name: 'Barkada', text: 'TALA! TALA! TALA!' },
      { name: 'Ninang Cecile', text: 'Ang ganda mo, anak. Iyak na ako.' },
      { name: 'Kuya Migo', text: 'Libre mo ako ng merch ha' },
    ],
  },
} as unknown as Partial<InvitationConfig>);
