/**
 * "Kislap" — a working photobooth. Sample content (FICTIONAL couple).
 *
 * Everything shared with the other designs (names, date, venues, RSVP…) lives in the
 * normal invitation config. What only Kislap needs is the `kislap` block below.
 */
import { deepMerge } from '../../lib/merge';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export type KislapOccasion = 'wedding' | 'debut' | 'birthday';
export type KislapColorway = 'cherry' | 'matcha' | 'ube';
export type KislapLang = 'tl' | 'en';

/** Every line of copy the template shows. Each one can be changed in the editor. */
export interface KislapWords {
  pasok: string;
  ready: string;
  cue: string;
  skip: string;
  invited: string;
  today: string;
  rec: string;
  units: [string, string, string, string];
  thanks: string;
  google: string;
  apple: string;
  whereTitle: string;
  ticketNo: string;
  directions: string;
  rsvpTitle: string;
  rsvpIntro: string;
  nameLabel: string;
  comeQ: string;
  seatsQ: string;
  yes: string;
  no: string;
  reserved: string;
  seatWord: string;
  seatsWord: string;
  declined: string;
  again: string;
  saved: string;
  print: string;
  printing: string;
  note: string;
  closed: string;
  retry: string;
  pictureCta: string;
  storyTitle: string;
  storyHint: string;
  galleryTitle: string;
  galleryHint: string;
  filmTitle: string;
  filmPlay: string;
  programTitle: string;
  peopleTitle: string;
  peopleSub: string;
  dressTitle: string;
  dressPick: string;
  dressAvoid: string;
  gbTitle: string;
  gbIntro: string;
  gbName: string;
  gbMsg: string;
  gbShare: string;
  gbSign: string;
  gbThanks: string;
  gbStrips: string;
  byeTitle: string;
  byeLine: string;
  playerPlay: string;
  playerPause: string;
  coinFound: string;
  prev: string;
  next: string;
  close: string;
  develop: string;
  madeWith: string;
}

export interface KislapPerson {
  name: string;
  role?: string;
  photo?: string;
}

export interface KislapConfig {
  occasion: KislapOccasion;
  colorway: KislapColorway;
  /** wording: Taglish (default) or English; any single line can still be changed below */
  lang: KislapLang;
  /** the three photos in the opening strip (frame 4 is the invitation itself) */
  strip: string[];
  /** close the RSVP booth (guests who already replied still see their stub) */
  rsvpClosed: boolean;
  /** handwritten notes on the back of frames 1–3 (tap a frame to flip it) */
  notes: string[];
  /** the yearbook page: the entourage, the 18 roses and candles, or the barkada. Empty = a wedding uses its entourage list. */
  people: KislapPerson[];
  /** changes to the wording; leave out what you don't change */
  words: KislapWords;
}

export const WORDS_TL: KislapWords = {
  pasok: 'Pasok ka!',
  ready: 'Ready ka na?',
  cue: 'Baba pa, may chika pa',
  skip: 'Skip',
  invited: 'Kayo ay imbitado',
  today: 'NGAYON NA!',
  rec: 'REC',
  units: ['ARAW', 'ORAS', 'MIN', 'SEG'],
  thanks: 'Salamat!',
  google: 'Google',
  apple: 'Apple / .ics',
  whereTitle: 'Saan at kailan',
  ticketNo: 'No.',
  directions: 'Directions',
  rsvpTitle: 'Magpa-reserve ka',
  rsvpIntro: 'Isang tap lang, may upuan ka na.',
  nameLabel: 'Pangalan',
  comeQ: 'Pupunta ka ba?',
  seatsQ: 'Ilan kayo? (hanggang {n})',
  yes: 'Pupunta ako!',
  no: 'Hindi ako makakapunta',
  reserved: 'Reserved',
  seatWord: 'seat',
  seatsWord: 'seats',
  declined: 'Sayang! Mami-miss ka namin.',
  again: 'May reply ka na. Salamat!',
  saved: 'Naka-save na ang upuan mo. Kita-kits!',
  print: 'I-print ang stub',
  printing: 'Piniprint…',
  note: 'May mensahe ka ba? (optional)',
  closed: 'Sarado na ang RSVP. Mag-message sa host kung may kailangan baguhin.',
  retry: 'Subukan ulit',
  pictureCta: 'Magpa-picture ka! (optional)',
  storyTitle: 'Kwento namin',
  storyHint: 'Tap ang may bilog na pula para tingnan sa loupe',
  galleryTitle: 'Mga kuha',
  galleryHint: 'Hatakin, i-toss, o tap para palakihin. Double-tap para i-develop.',
  filmTitle: 'Maikling pelikula',
  filmPlay: 'I-play',
  programTitle: 'Takbo ng araw',
  peopleTitle: 'Entourage',
  peopleSub: 'Ang mga kasama namin sa araw na ito',
  dressTitle: 'Dress code',
  dressPick: 'Pumili ng backdrop',
  dressAvoid: 'Pakiiwasan',
  gbTitle: 'Mag-iwan ng chika',
  gbIntro: 'Idikit ang mensahe mo sa corkboard namin.',
  gbName: 'Pangalan mo',
  gbMsg: 'Ano’ng gusto mong sabihin?',
  gbShare: 'Puwedeng ipakita ang mensahe ko sa slideshow',
  gbSign: 'Idikit sa board',
  gbThanks: 'Naidikit na! Salamat.',
  gbStrips: 'Mga strip ng bisita',
  byeTitle: 'Kita-kits!',
  byeLine: 'Magdala ng ngiti at pang-pose.',
  playerPlay: 'Patugtugin ang musika',
  playerPause: 'Patayin ang musika',
  coinFound: 'Nakita mo ang barya! May bago kang sticker sa photo strip.',
  prev: 'Nakaraan',
  next: 'Susunod',
  close: 'Isara',
  develop: 'I-develop',
  madeWith: 'Made with Kumbida',
};

export const WORDS_EN: KislapWords = {
  pasok: 'Come in!',
  ready: 'Ready?',
  cue: 'Scroll down, there’s more',
  skip: 'Skip',
  invited: 'You are invited',
  today: 'IT’S TODAY!',
  rec: 'REC',
  units: ['DAYS', 'HRS', 'MIN', 'SEC'],
  thanks: 'Thank you!',
  google: 'Google',
  apple: 'Apple / .ics',
  whereTitle: 'Where & when',
  ticketNo: 'No.',
  directions: 'Directions',
  rsvpTitle: 'Reserve your seat',
  rsvpIntro: 'One tap and your seat is saved.',
  nameLabel: 'Your name',
  comeQ: 'Can you come?',
  seatsQ: 'How many of you? (up to {n})',
  yes: 'I’ll be there!',
  no: 'I can’t make it',
  reserved: 'Reserved',
  seatWord: 'seat',
  seatsWord: 'seats',
  declined: 'Too bad! We’ll miss you.',
  again: 'You’ve already replied. Thank you!',
  saved: 'Your seat is saved. See you there!',
  print: 'Print my stub',
  printing: 'Printing…',
  note: 'Anything to tell us? (optional)',
  closed: 'RSVPs are closed. Message the host if anything has changed.',
  retry: 'Try again',
  pictureCta: 'Make your photo strip (optional)',
  storyTitle: 'Our story',
  storyHint: 'Tap a circled frame to look closer',
  galleryTitle: 'The prints',
  galleryHint: 'Drag, toss or tap to enlarge. Double-tap to develop.',
  filmTitle: 'The short film',
  filmPlay: 'Play',
  programTitle: 'The day',
  peopleTitle: 'The entourage',
  peopleSub: 'The people beside us on the day',
  dressTitle: 'Dress code',
  dressPick: 'Pick a backdrop',
  dressAvoid: 'Please avoid',
  gbTitle: 'Leave a note',
  gbIntro: 'Pin your message to our corkboard.',
  gbName: 'Your name',
  gbMsg: 'What would you like to say?',
  gbShare: 'You may show my message in the slideshow',
  gbSign: 'Pin it',
  gbThanks: 'Pinned! Thank you.',
  gbStrips: 'Strips from guests',
  byeTitle: 'See you!',
  byeLine: 'Bring a smile and your best pose.',
  playerPlay: 'Play music',
  playerPause: 'Pause music',
  coinFound: 'You found the coin! There’s a new sticker for your photo strip.',
  prev: 'Previous',
  next: 'Next',
  close: 'Close',
  develop: 'Develop',
  madeWith: 'Made with Kumbida',
};

/** Words that change with the occasion (on top of the language). */
export const OCCASION_WORDS: Record<KislapLang, Record<KislapOccasion, Partial<KislapWords>>> = {
  tl: {
    wedding: {},
    debut: { peopleTitle: '18 Roses at Candles', peopleSub: 'Ang mga espesyal na tao sa gabi ng debut', byeLine: 'Magdala ng ngiti at pang-pose sa debut!', storyTitle: 'Kwento ng aking 18' },
    birthday: { peopleTitle: 'Ang barkada', peopleSub: 'Ang mga kasama sa kasiyahan', byeLine: 'Kita-kits sa party! Magdala ng gutom at pang-pose.', storyTitle: 'Kwento ng taon' },
  },
  en: {
    wedding: {},
    debut: { peopleTitle: '18 Roses & Candles', peopleSub: 'The special people of the evening', byeLine: 'Bring a smile and your best pose.', storyTitle: 'My eighteen years' },
    birthday: { peopleTitle: 'The barkada', peopleSub: 'The people celebrating with us', byeLine: 'See you at the party! Bring an appetite.', storyTitle: 'The year in pictures' },
  },
};

export const KISLAP_DEFAULTS: KislapConfig = {
  occasion: 'wedding',
  colorway: 'cherry',
  lang: 'tl',
  strip: [],
  rsvpClosed: false,
  notes: [],
  people: [],
  words: WORDS_TL,
};

/** The settings from the invitation, with every missing line filled in for the chosen language and occasion. */
export function resolveKislap(raw: unknown): KislapConfig {
  const r = { ...((raw ?? {}) as Partial<KislapConfig>) };
  // on the demo page only, ?lang=en&occasion=debut&colorway=matcha previews the other versions
  if (typeof window !== 'undefined' && !getInvitationMeta()) {
    const q = new URLSearchParams(window.location.search);
    if (q.get('lang')) r.lang = q.get('lang') as KislapLang;
    if (q.get('occasion')) r.occasion = q.get('occasion') as KislapOccasion;
    if (q.get('colorway')) r.colorway = q.get('colorway') as KislapColorway;
  }
  const lang: KislapLang = r.lang === 'en' ? 'en' : 'tl';
  const occasion: KislapOccasion = r.occasion === 'debut' || r.occasion === 'birthday' ? r.occasion : 'wedding';
  const words = deepMerge(deepMerge(lang === 'en' ? WORDS_EN : WORDS_TL, OCCASION_WORDS[lang][occasion]), r.words ?? {});
  return { ...KISLAP_DEFAULTS, ...r, lang, occasion, words, people: r.people ?? [], strip: r.strip ?? [], notes: r.notes ?? [] } as KislapConfig;
}

export const kislapSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Migs', full: 'Miguel Andrei Tolentino' },
    two: { first: 'Yanna', full: 'Yanna Louise Bautista' },
    initials: ['M', 'Y'],
  },
  wedding: {
    iso: '2027-09-18T16:00:00+08:00',
    weekday: 'Saturday',
    day: '18',
    month: 'September',
    year: '2027',
    short: '09 · 18 · 2027',
    timeWords: 'at four o’clock in the afternoon',
    venueShort: 'The Glasshouse',
    cityShort: 'Tomas Morato, Quezon City',
  },
  wording: {
    envelopeTitle: 'Pasok ka sa booth!',
    envelopeHint: 'Tap the curtain to open',
    envelopeFor: 'Para kay',
    together: 'Kasama ang aming mga pamilya',
    invite: 'ay magpapakasal — at kasama ka sa picture',
    swipeHint: 'Baba pa, may chika pa',
    closing: 'Kita-kits sa kasal! Magdala ng ngiti at pang-pose.',
    closingSignoff: 'Smile lang,',
  },
  details: {
    ceremony: {
      label: 'Seremonya',
      date: 'Sabado, September 18, 2027',
      time: '4:00 ng hapon',
      name: 'The Glasshouse',
      address: ['Tomas Morato Avenue', 'Quezon City'],
      mapsUrl: '',
    },
    reception: {
      label: 'Handaan',
      date: 'Sabado, September 18, 2027',
      time: '6:30 ng gabi',
      name: 'The Glasshouse, Ballroom',
      address: ['Tomas Morato Avenue', 'Quezon City'],
      mapsUrl: '',
    },
  },
  calendar: {
    eventTitle: 'Kasal nina Migs & Yanna',
    endIso: '2027-09-18T22:00:00+08:00',
    location: 'The Glasshouse, Tomas Morato Avenue, Quezon City',
    description: 'Ceremony at 4:00 PM, reception at 6:30 PM. Magdala ng ngiti at pang-pose!',
  },
  rsvp: { deadline: 'August 15, 2027', maxGuests: 2 },
  weddingDay: {
    greeting: 'NGAYON NA!',
    sub: 'Salamat sa pagpunta!',
    scheduleHeading: 'Takbo ng araw',
    schedule: [
      { time: '3:30 PM', title: 'Dating ng mga bisita', note: 'The Glasshouse' },
      { time: '4:00 PM', title: 'Seremonya' },
      { time: '5:00 PM', title: 'Photo booth at cocktails' },
      { time: '6:30 PM', title: 'Handaan' },
      { time: '8:30 PM', title: 'First dance at party' },
    ],
  },
  dressCode: {
    heading: 'Dress code',
    style: 'Smart casual, pang-picture',
    ladies: { label: 'Ladies', text: 'Dress o jumpsuit sa kulay ng palette namin.' },
    gentlemen: { label: 'Gentlemen', text: 'Barong o polo na may kulay.' },
    palette: [
      { name: 'Cherry', hex: '#C81E3A' },
      { name: 'Butter', hex: '#FFE9A3' },
      { name: 'Baby blue', hex: '#A9D3F5' },
      { name: 'Mint', hex: '#B7E4C7' },
      { name: 'Blush', hex: '#FFC9D6' },
    ],
    avoid: [{ name: 'White', hex: '#FFFFFF' }],
    note: 'Puti ay para sa bride.',
  },
  guestbook: {
    heading: 'Guestbook',
    shareLabel: 'Puwedeng ipakita ang mensahe ko sa slideshow',
    privacyNote: 'Ang mag-asawa lang ang makakabasa.',
  },
  greeting: { line: 'Hi, {name}!' },
  intro: { enabled: false },
  kislap: {
    occasion: 'wedding',
    colorway: 'cherry',
    strip: ['/photos/together.jpg', '/photos/smile.jpg', '/photos/gaze.jpg'],
    notes: ['Unang date, unang tawa.', 'Yung araw na hindi ako nakatingin sa camera.', '“Oo” — kahit hindi pa tapos ang tanong.'],
  },
} as unknown as Partial<InvitationConfig>);
