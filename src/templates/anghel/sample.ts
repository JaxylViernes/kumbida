/**
 * "Munting Anghel" (little angel): a christening / baptism invitation. Sample content (FICTIONAL family).
 *
 * Everything shared with the other designs (date, church, reception, godparents, RSVP, guestbook…) lives in the
 * normal invitation config. `couple.one` is the baby; `couple.two` stays empty. What only this design needs is
 * the `anghel` block: colours, language, the baby's photo and details, and the month-by-month album.
 */
import { deepMerge } from '../../lib/merge';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export type AnghelColorway = 'mantikilya' | 'langit' | 'rosas';
export type AnghelLang = 'tl' | 'en';

export interface AlbumItem {
  /** "1 buwan", "Unang ngiti"… */
  label: string;
  photo?: string;
  caption?: string;
}

/** Every line of copy the template shows. `{name}` is the baby's first name. Each one can be changed in the editor. */
export interface AnghelWords {
  hush: string;
  wake: string;
  wakeHint: string;
  skip: string;
  kicker: string;
  invite: string;
  cue: string;
  today: string;
  after: string;
  meetTitle: string;
  meetText: string;
  bornLabel: string;
  weightLabel: string;
  lengthLabel: string;
  nicknameLabel: string;
  albumTitle: string;
  albumSub: string;
  momentsTitle: string;
  sleepsTitle: string;
  sleepsSub: string;
  units: [string, string, string, string];
  google: string;
  apple: string;
  whereTitle: string;
  directions: string;
  familyTitle: string;
  parentsLabel: string;
  godparentsTitle: string;
  godparentsSub: string;
  programTitle: string;
  dressTitle: string;
  dressPick: string;
  dressAvoid: string;
  rsvpTitle: string;
  rsvpSub: string;
  fName: string;
  fYes: string;
  fNo: string;
  fSeats: string;
  fNote: string;
  fSend: string;
  fSending: string;
  reservedTitle: string;
  reservedText: string;
  declined: string;
  again: string;
  closed: string;
  wishesTitle: string;
  wishesSub: string;
  wName: string;
  wMsg: string;
  wShare: string;
  wSend: string;
  wThanks: string;
  wFull: string;
  byeTitle: string;
  byeLine: string;
  musicOn: string;
  musicOff: string;
  close: string;
  prev: string;
  next: string;
}

export const WORDS_TL: AnghelWords = {
  hush: 'Shhh… natutulog pa si {name}.',
  wake: 'Gisingin si {name}',
  wakeHint: 'Pindutin ang kumot',
  skip: 'Laktawan',
  kicker: 'Ang binyag ni',
  invite: 'Kayo po ay iniimbitahan naming masaksihan ang pagbibinyag sa aming munting anghel.',
  cue: 'Bumaba pa, may sorpresa',
  today: 'Ngayon na ang binyag!',
  after: 'Salamat sa pagmamahal sa aming munting anghel.',
  meetTitle: 'Kilalanin si {name}',
  meetText: 'Isang maliit na bata na may malaking ngiti. Siya ang dahilan ng mga puyat, ng mga halakhak, at ng araw na ito.',
  bornLabel: 'Isinilang',
  weightLabel: 'Timbang',
  lengthLabel: 'Haba',
  nicknameLabel: 'Tawag sa kanya',
  albumTitle: 'Buwan-buwan',
  albumSub: 'Mag-swipe at tingnan kung paano siya lumaki. Pindutin ang larawan para palakihin.',
  momentsTitle: 'Mga munting sandali',
  sleepsTitle: 'Ilang tulog pa?',
  sleepsSub: 'Bibilangin natin hanggang sa araw ng binyag.',
  units: ['tulog', 'oras', 'minuto', 'segundo'],
  google: 'Idagdag sa Google Calendar',
  apple: 'I-download ang .ics',
  whereTitle: 'Saan at kailan',
  directions: 'Kumuha ng direksyon',
  familyTitle: 'Ang pamilya',
  parentsLabel: 'Mga magulang',
  godparentsTitle: 'Mga ninong at ninang',
  godparentsSub: 'Mga gagabay sa kanya habang lumalaki.',
  programTitle: 'Takbo ng araw',
  dressTitle: 'Ano ang isusuot',
  dressPick: 'Mga kulay ng araw',
  dressAvoid: 'Paki-iwasan po',
  rsvpTitle: 'Makakapunta ka ba?',
  rsvpSub: 'Sagutin po bago ang {deadline}.',
  fName: 'Pangalan mo',
  fYes: 'Pupunta ako',
  fNo: 'Hindi ako makakapunta',
  fSeats: 'Ilan kayo?',
  fNote: 'Mensahe (puwedeng wala)',
  fSend: 'Ipadala',
  fSending: 'Ipinapadala…',
  reservedTitle: 'Nakareserba ang upuan mo!',
  reservedText: 'Pinalipad na namin ang lobo mo. Kita-kits!',
  declined: 'Salamat sa pagsabi. Mami-miss ka namin.',
  again: 'Natanggap na namin ang sagot mo. Salamat!',
  closed: 'Sarado na ang pagsagot.',
  wishesTitle: 'Mga basbas at hiling',
  wishesSub: 'Magsulat ng hiling para kay {name}. Isasabit namin ito sa kanyang mobile.',
  wName: 'Pangalan mo',
  wMsg: 'Ang hiling o payo mo para sa kanya',
  wShare: 'Puwedeng basahin ng pamilya sa handaan',
  wSend: 'Isabit ang bituin',
  wThanks: 'Naisabit na! Salamat sa hiling mo.',
  wFull: 'Marami ka nang naisabit. Salamat!',
  byeTitle: 'Maraming salamat',
  byeLine: 'Hanggang sa binyag ni {name}. Ingat po kayo at magdala ng yakap.',
  musicOn: 'Patugtugin ang music box',
  musicOff: 'Patayin ang music box',
  close: 'Isara',
  prev: 'Nakaraan',
  next: 'Susunod',
};

export const WORDS_EN: AnghelWords = {
  ...WORDS_TL,
  hush: 'Shhh… {name} is still asleep.',
  wake: 'Wake {name} up',
  wakeHint: 'Tap the blanket',
  skip: 'Skip',
  kicker: 'The christening of',
  invite: 'You are warmly invited to celebrate the baptism of our little angel.',
  cue: 'Scroll down, there is more',
  today: 'It is christening day!',
  after: 'Thank you for loving our little angel.',
  meetTitle: 'Meet {name}',
  meetText: 'A small person with a very big smile. The reason for the sleepless nights, the giggles and today.',
  bornLabel: 'Born',
  weightLabel: 'Weight',
  lengthLabel: 'Length',
  nicknameLabel: 'We call her',
  albumTitle: 'Month by month',
  albumSub: 'Swipe to watch them grow. Tap a photo to make it bigger.',
  momentsTitle: 'Little moments',
  sleepsTitle: 'How many sleeps?',
  sleepsSub: 'Counting down to the big day.',
  units: ['sleeps', 'hours', 'minutes', 'seconds'],
  google: 'Add to Google Calendar',
  apple: 'Download .ics',
  whereTitle: 'Where and when',
  directions: 'Get directions',
  familyTitle: 'The family',
  parentsLabel: 'Parents',
  godparentsTitle: 'Godparents',
  godparentsSub: 'The people who will guide them as they grow.',
  programTitle: 'The day',
  dressTitle: 'What to wear',
  dressPick: 'Colours of the day',
  dressAvoid: 'Kindly avoid',
  rsvpTitle: 'Can you make it?',
  rsvpSub: 'Please reply by {deadline}.',
  fName: 'Your name',
  fYes: 'I will be there',
  fNo: 'I cannot come',
  fSeats: 'How many of you?',
  fNote: 'A note (optional)',
  fSend: 'Send',
  fSending: 'Sending…',
  reservedTitle: 'Your seat is saved!',
  reservedText: 'We just let your balloon fly. See you there!',
  declined: 'Thank you for telling us. We will miss you.',
  again: 'We already have your reply. Thank you!',
  closed: 'Replies are closed.',
  wishesTitle: 'Blessings and wishes',
  wishesSub: 'Write a wish for {name}. We will hang it on the mobile above the crib.',
  wName: 'Your name',
  wMsg: 'Your wish or advice for them',
  wShare: 'The family may read this aloud at the party',
  wSend: 'Hang the star',
  wThanks: 'Hung up! Thank you for your wish.',
  wFull: 'You have hung plenty already. Thank you!',
  byeTitle: 'Thank you',
  byeLine: 'See you at the christening of {name}. Bring hugs.',
  musicOn: 'Play the music box',
  musicOff: 'Stop the music box',
  close: 'Close',
  prev: 'Previous',
  next: 'Next',
};

export interface AnghelConfig {
  lang: AnghelLang;
  colorway: AnghelColorway;
  /** the big portrait */
  hero?: string;
  /** "Anghel" */
  nickname: string;
  born: string;
  weight: string;
  length: string;
  /** a short paragraph about the baby; empty uses the default line */
  about: string;
  /** which skin tone the drawn baby has when there is no photo (0 to 3) */
  tone: number;
  album: AlbumItem[];
  rsvpClosed: boolean;
  words: AnghelWords;
}

const DEFAULTS = { lang: 'tl', colorway: 'mantikilya', nickname: '', born: '', weight: '', length: '', about: '', tone: 0, album: [], rsvpClosed: false } as const;

/** The settings from the invitation, with every missing line filled in for the chosen language. */
export function resolveAnghel(raw: unknown): AnghelConfig {
  const r = { ...((raw ?? {}) as Partial<AnghelConfig>) };
  // on the demo page only, ?lang=en&colorway=langit previews the other versions
  if (typeof window !== 'undefined' && !getInvitationMeta()) {
    const q = new URLSearchParams(window.location.search);
    if (q.get('lang')) r.lang = q.get('lang') as AnghelLang;
    if (q.get('colorway')) r.colorway = q.get('colorway') as AnghelColorway;
  }
  const lang: AnghelLang = r.lang === 'en' ? 'en' : 'tl';
  const colorway: AnghelColorway = r.colorway === 'langit' || r.colorway === 'rosas' ? r.colorway : 'mantikilya';
  const words = deepMerge(lang === 'en' ? WORDS_EN : WORDS_TL, r.words ?? {});
  return { ...DEFAULTS, ...r, lang, colorway, tone: Number(r.tone) || 0, words, album: r.album ?? [] } as AnghelConfig;
}

export const anghelSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Amara', full: 'Amara Sofia Reyes' },
    two: { first: '', full: '' },
    initials: ['A', ''],
  },
  wedding: {
    iso: '2027-03-20T10:00:00+08:00',
    weekday: 'Sabado',
    day: '20',
    month: 'Marso',
    year: '2027',
    short: '03 · 20 · 2027',
    timeWords: 'alas diyes ng umaga',
    venueShort: 'Parokya ng Sto. Niño',
    cityShort: 'Tagaytay, Cavite',
  },
  wording: {
    envelopeTitle: 'Munting Anghel',
    envelopeHint: 'Pindutin ang kumot',
    envelopeFor: 'Para kay',
    together: 'Kasama ang aming mga pamilya',
    invite: 'ay bibinyagan, at gusto ka naming makasama',
    swipeHint: 'Bumaba pa, may sorpresa',
    closing: 'Salamat sa pagiging bahagi ng buhay ng aming anak.',
    closingSignoff: 'Nagmamahal,',
  },
  greeting: { line: 'Para kay {name}, may upuan ka sa binyag ng aming munting anghel.' },
  intro: { enabled: false },
  story: {
    heading: 'Mga munting sandali',
    subheading: 'unang taon ni Amara',
    dragHint: '',
    ticket: { kind: '', event: '', place: '', date: '', seat: '' },
    collage: [],
    film: [],
    moments: [
      { title: 'Unang ngiti', when: '2 buwan', text: 'Gumising si Mommy sa isang ngiting walang ngipin.', note: 'unang ngiti', illustration: 'meet' },
      { title: 'Ang unang bubbles', when: '4 na buwan', text: 'Unang paligo sa baby tub, at unang halakhak.', note: 'paliguan', illustration: 'date' },
      { title: 'Gumulong na!', when: '6 na buwan', text: 'Isang gulong, dalawang gulong, at hindi na siya mapigilan.', note: 'gulong-gulong', illustration: 'proposal' },
      { title: 'Unang “mama”', when: '9 na buwan', text: 'Hindi pa sigurado kung ibig sabihin niya, pero umiyak pa rin si Mommy.', note: 'mama!', illustration: 'forever' },
    ],
  },
  details: {
    heading: 'Saan at kailan',
    ceremony: {
      label: 'Ang binyag',
      date: 'Sabado, Marso 20, 2027',
      time: '10:00 ng umaga',
      name: 'Parokya ng Sto. Niño',
      address: ['Brgy. Kaybagal, Tagaytay', 'Cavite'],
      mapsUrl: '',
    },
    reception: {
      label: 'Ang handaan',
      date: 'Sabado, Marso 20, 2027',
      time: '12:00 ng tanghali',
      name: 'Hardin ni Lola',
      address: ['Silang Crossing East', 'Tagaytay, Cavite'],
      mapsUrl: '',
    },
    directionsLabel: 'Kumuha ng direksyon',
  },
  entourage: {
    heading: 'Ang pamilya',
    parents: {
      oneLabel: 'Mommy',
      one: ['Bb. Kristine Reyes'],
      twoLabel: 'Daddy',
      two: ['G. Miguel Reyes'],
    },
    honor: { oneLabel: '', one: '', twoLabel: '', two: '' },
    attendants: { oneLabel: '', one: [], twoLabel: '', two: [] },
    principalSponsorsLabel: 'Mga ninong at ninang',
    principalSponsors: [
      ['G. Paolo Mendoza', 'Gng. Bea Mendoza'],
      ['G. Rafael Tan', 'Bb. Clarisse Tan'],
      ['G. Jun Villareal', 'Gng. Nina Villareal'],
    ],
    secondarySponsors: [
      { role: 'Kandila', names: ['Gng. Rosa Reyes'] },
      { role: 'Damit ng binyag', names: ['Gng. Lorna Santos'] },
      { role: 'Tuwalya', names: ['G. Eddie Santos'] },
    ],
  },
  dressCode: {
    heading: 'Ano ang isusuot',
    style: 'Magaan at kumportable, sa malalambot na kulay',
    ladies: { label: 'Mga babae', text: 'Mga dress o blouse sa pastel. Komportableng sapatos po dahil may laro ang mga bata.' },
    gentlemen: { label: 'Mga lalaki', text: 'Polo o barong na magaan. Hindi kailangan ng kurbata.' },
    paletteLabel: 'Mga kulay ng araw',
    palette: [
      { name: 'Mantikilya', hex: '#FFD98A' },
      { name: 'Melokoton', hex: '#FFB99A' },
      { name: 'Langit', hex: '#BFE0F5' },
      { name: 'Mint', hex: '#BFE3CC' },
      { name: 'Rosas', hex: '#FFC9D0' },
    ],
    avoidLabel: 'Paki-iwasan po',
    avoid: [{ name: 'Puti na buong-buo', hex: '#FFFFFF' }, { name: 'Itim', hex: '#1A1A1A' }],
    note: 'Puti po ang isusuot ng bibinyagan. Iba na lang po tayo para siya ang litaw.',
  },
  rsvp: {
    heading: 'Makakapunta ka ba?',
    deadline: 'Marso 1, 2027',
    acceptLabel: 'Pupunta ako',
    declineLabel: 'Hindi ako makakapunta',
    submitLabel: 'Ipadala',
    thankYouAccept: 'Salamat! Nakareserba na ang upuan mo.',
    thankYouDecline: 'Salamat sa pagsabi. Mami-miss ka namin.',
    alreadyReplied: 'Natanggap na namin ang sagot mo. Salamat!',
    maxGuests: 4,
  },
  music: { title: 'Lullaby', artist: 'music box' },
  calendar: {
    heading: 'Save the date',
    eventTitle: 'Binyag ni Amara',
    endIso: '2027-03-20T15:00:00+08:00',
    location: 'Parokya ng Sto. Niño, Brgy. Kaybagal, Tagaytay, Cavite',
    description: 'Binyag ng 10:00 AM; handaan sa Hardin ni Lola pagkatapos.',
    addLabel: 'Idagdag sa calendar',
  },
  weddingDay: {
    greeting: 'Ngayon na ang binyag!',
    sub: 'Salamat sa pagpunta. Kumain po kayo nang marami.',
    scheduleHeading: 'Takbo ng araw',
    schedule: [
      { time: '9:30 AM', title: 'Dating ng mga bisita', note: 'Parokya ng Sto. Niño' },
      { time: '10:00 AM', title: 'Ang binyag' },
      { time: '11:30 AM', title: 'Litratuhan kasama ang pamilya' },
      { time: '12:00 PM', title: 'Tanghalian sa Hardin ni Lola' },
      { time: '2:00 PM', title: 'Laro, cake at pasasalamat' },
    ],
  },
  thankYou: {
    envelopeTitle: 'Salamat',
    heading: 'Maraming salamat',
    message: 'Salamat sa pagmamahal kay Amara. Itatabi namin ang bawat yakap at bawat basbas.',
    photos: [],
  },
  guestbook: {
    heading: 'Mga basbas at hiling',
    sub: 'Magsulat ng hiling para kay Amara',
    placeholder: 'Ang hiling o payo mo para sa kanya…',
    shareLabel: 'Puwedeng basahin ng pamilya sa handaan',
    privacyNote: 'Ang pamilya lang ang makakabasa.',
    submitLabel: 'Isabit ang bituin',
    thanks: 'Naisabit na! Salamat sa hiling mo.',
    maxPerDevice: 3,
  },
  theme: {
    colors: { ivory: '#FFF6E8', champagne: '#FFD98A', sage: '#BFE3CC', rose: '#FFB199', gold: '#F2B84B', olive: '#5A3B34', ink: '#5A3B34' },
    wax: ['#FFC9A6', '#FF9D7E', '#D96C55'],
  },
  anghel: {
    lang: 'tl',
    colorway: 'mantikilya',
    nickname: 'Amy',
    born: 'Hunyo 4, 2026',
    weight: '3.2 kg',
    length: '50 cm',
    about: '',
    tone: 0,
    album: [
      { label: '1 buwan', caption: 'Ang unang litrato ng pamilya' },
      { label: '2 buwan', caption: 'Unang ngiti' },
      { label: '3 buwan', caption: 'Hilig ang mga kamay niya' },
      { label: '4 na buwan', caption: 'Hari ng paligo' },
      { label: '5 buwan', caption: 'Mahilig makinig sa kanta' },
      { label: '6 na buwan', caption: 'Gumugulong na!' },
      { label: '7 buwan', caption: 'Unang kain ng lugaw' },
      { label: '8 buwan', caption: 'Nakaupo nang mag-isa' },
    ],
    rsvpClosed: false,
  },
} as Record<string, unknown>) as InvitationConfig;
