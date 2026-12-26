/**
 * "Alitaptap" (firefly): an enchanted Philippine forest at night that wakes up as the guest walks through it.
 * Sample content (FICTIONAL couple).
 *
 * Everything shared with the other designs (names, date, venue, RSVP, story, dress code…) lives in the normal
 * invitation config. What only Alitaptap needs is the `alitaptap` block.
 */
import { deepMerge } from '../../lib/merge';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export type AlitaptapOccasion = 'wedding' | 'debut' | 'birthday';
export type AlitaptapColorway = 'gubat' | 'liwayway' | 'buwan';
export type AlitaptapLang = 'tl' | 'en';

/** Every line of copy the template shows. Each one can be changed in the editor. */
export const WORDS_TL = {
  skip: 'Laktawan',
  // opening
  ask: 'May nakatira rito. Magpaalam muna.',
  tabi: 'Tabi-tabi po',
  tabiNote: '',
  answer: 'Sige, tuloy ka.',
  setFree: 'Pakawalan mo ako',
  setFreeHint: 'Paikutin ang takip, o i-tap',
  // hero
  kicker: 'Ang gabi ng',
  dayLine: 'Ngayon na ang araw.',
  nightLine: 'Ngayon na ang gabi.',
  guideOf: 'Gabay ni {name}',
  scrollOn: 'Sundan ang ilaw',
  guideLabel: 'Ang alitaptap. I-tap para paikutin.',
  soundOn: 'Buksan ang tunog ng gubat',
  soundOff: 'Patayin ang tunog',
  close: 'Isara',
  // the moon
  moonTitle: 'Ang buwan',
  moonSub: 'Lumalaki ang buwan habang papalapit ang araw, at buo ito sa mismong araw.',
  moonFull: 'Kabilugan na ang buwan.',
  moonAfter: 'Salamat sa gabing ito.',
  units: ['araw', 'oras', 'minuto', 'segundo'],
  google: 'Idagdag sa Google Calendar',
  apple: 'I-download ang .ics',
  orchidsTitle: 'Labingwalong orchid para sa ika-18',
  milestonesTitle: 'Mga hakbang na pinasalamatan',
  // the trail
  trailTitle: 'Ang landas',
  trailSub: 'Sundan ang ilaw. Bawat bato ay may kuwento.',
  // the hollow
  hollowTitle: 'Ang guwang ng balete',
  hollowSub: 'Mga alaalang lumulutang. I-tap para palakihin.',
  prev: 'Nakaraan',
  next: 'Susunod',
  photoOf: 'Larawan {n} ng {total}',
  // the pool
  poolTitle: 'Ang tubig',
  poolPlay: 'I-play ang pelikula',
  poolPause: 'I-pause',
  // the houses
  housesTitle: 'Ang dalawang bahay',
  houseTitle: 'Ang bahay',
  directions: 'Kumuha ng direksyon',
  pathNote: 'Susundan ang ilaw mula sa isang bahay papunta sa kabila.',
  // the night's order
  orderTitle: 'Takbo ng gabi',
  orderSub: 'Mamumukadkad ang bawat orchid sa tamang oras.',
  now: 'Ngayon',
  // the keepers
  keepersTitle: 'Ang mga tagapag-alaga',
  keepersSub: 'Mga pangalang nakasabit sa dahon ng anahaw.',
  // what the forest wears
  wearsTitle: 'Ang suot ng gubat',
  wearsHint: 'Pumili ng kulay at mamumulaklak ang paligid.',
  wearsAvoid: 'Iwasan',
  wearsPicked: 'Piniling kulay: {name}',
  // the river
  rsvpTitle: 'Ang ilog',
  rsvpSub: 'Sagutin bago ang {deadline}. Tatawid ang alitaptap mo.',
  fName: 'Buong pangalan',
  fYes: 'Pupunta ako',
  fNo: 'Hindi ako makakapunta',
  fGuests: 'Ilan kayo',
  fSeats: 'hanggang {n}',
  fMessage: 'Mensahe (opsyonal)',
  fSend: 'Ipadala',
  fSending: 'Ipinapadala…',
  fSlow: 'Medyo mabagal ang koneksyon. Hintay lang, nandito pa kami.',
  fFailed: 'Hindi naipadala. Nandito pa ang sagot mo, subukan ulit.',
  fRetry: 'Subukan ulit',
  closed: 'Sarado na ang RSVP. Magtanong sa host kung may kailangan kang baguhin.',
  noLink: 'Isulat ang buong pangalan mo para mahanap ka ng host.',
  already: 'May sagot ka na. Salamat,',
  thanksYes: 'Tumawid na ang alitaptap mo sa ilog.',
  thanksNo: 'Naiintindihan ng gubat. Ipagdarasal ka namin ng magandang gabi.',
  crowdCount: 'mga {n} na alitaptap ang nag-aabang',
  yourFly: 'Ang alitaptap mo',
  // share card
  shareTitle: 'Ang card mo',
  shareHint: 'Isang larawang gawa sa phone mo, hindi ina-upload kahit saan.',
  save: 'I-save',
  share: 'I-share',
  shuffle: 'Ibang alitaptap',
  shareText: 'May alitaptap na ako para kina {names}!',
  shareFail: 'Hindi suportado ang pag-share dito, kaya na-save na lang ang larawan.',
  youAre: 'Ikaw ang',
  // the whispers
  whisperTitle: 'Ang mga bulong',
  whisperSub: 'Isulat ang hiling. Hawakan ang button nang dalawang segundo at magiging parol ito.',
  whisperName: 'Pangalan mo',
  whisperMessage: 'Ang bulong mo',
  whisperHold: 'Hawakan para ipalutang',
  whisperHolding: 'Pinag-iipon ang liwanag…',
  whisperSend: 'Ipadala ang bulong',
  whisperThanks: 'Lumulutang na ang parol mo.',
  whisperOr: 'O pindutin lang ang Ipadala.',
  // the clearing
  closingTitle: 'Ang kaparangan',
  closingLine: 'Hihintayin ka namin.',
  // secrets
  orchidBloom: 'May namukadkad na orchid.',
  creaturesProgress: 'Mga nakatagong nilalang: {n} sa 5',
  creatureFound: 'Nakita mo ang {name}!',
  secretTitle: 'Bulong mula sa host',
  creatureNames: ['Tarsier', 'Tuko', 'Kuwago', 'Suso', 'Palaka'],
  // the 8 fireflies
  personalities: [
    { name: 'Alitaptap na Laging Gutom', line: 'Una sa handaan, huli sa pag-uwi.' },
    { name: 'Alitaptap na Late', line: 'Darating ka rin. Tapos na ang unang kanta.' },
    { name: 'Alitaptap na Unang Iiyak', line: 'Hindi pa nagsisimula ang seremonya, basa na ang panyo.' },
    { name: 'Alitaptap na Photographer', line: 'Bawat sandali, may anim na kuha.' },
    { name: 'Alitaptap na Hari ng Sayawan', line: 'Hindi mo kailangan ng ilaw. Ikaw ang ilaw.' },
    { name: 'Alitaptap na May Baon', line: 'May tupperware sa bag. Lagi.' },
    { name: 'Alitaptap na Tahimik Pero Nakakatawa', line: 'Isang biro lang, panalo na ang gabi.' },
    { name: 'Alitaptap na Unang Dumating', line: 'Nandoon ka na bago pa magbukas ang gubat.' },
  ],
};
export type AlitaptapWords = typeof WORDS_TL;

export const WORDS_EN: AlitaptapWords = {
  skip: 'Skip',
  ask: 'Someone lives here. Ask permission first.',
  tabi: 'Tabi-tabi po',
  tabiNote: 'Excuse us, we’re just passing through.',
  answer: 'All right, come in.',
  setFree: 'Set me free',
  setFreeHint: 'Turn the lid, or just tap',
  kicker: 'The night of',
  dayLine: 'Today is the day.',
  nightLine: 'Tonight is the night.',
  guideOf: '{name}’s guide',
  scrollOn: 'Follow the light',
  guideLabel: 'The firefly. Tap to make it circle.',
  soundOn: 'Turn on forest sounds',
  soundOff: 'Turn sounds off',
  close: 'Close',
  moonTitle: 'The moon',
  moonSub: 'The moon grows as the day comes closer, and is full on the day itself.',
  moonFull: 'The moon is full.',
  moonAfter: 'Thank you for this night.',
  units: ['days', 'hours', 'minutes', 'seconds'],
  google: 'Add to Google Calendar',
  apple: 'Download the .ics',
  orchidsTitle: 'Eighteen orchids for the eighteenth',
  milestonesTitle: 'Steps worth thanking',
  trailTitle: 'The trail',
  trailSub: 'Follow the light. Every stone has a story.',
  hollowTitle: 'The hollow of the balete',
  hollowSub: 'Memories floating in water. Tap to enlarge.',
  prev: 'Previous',
  next: 'Next',
  photoOf: 'Photo {n} of {total}',
  poolTitle: 'The pool',
  poolPlay: 'Play the film',
  poolPause: 'Pause',
  housesTitle: 'The two houses',
  houseTitle: 'The house',
  directions: 'Get directions',
  pathNote: 'The light leads from one house to the other.',
  orderTitle: 'The night’s order',
  orderSub: 'Each orchid blooms at its time.',
  now: 'Now',
  keepersTitle: 'The keepers',
  keepersSub: 'Names hanging on anahaw leaves.',
  wearsTitle: 'What the forest wears',
  wearsHint: 'Pick a colour and the flowers nearby will bloom in it.',
  wearsAvoid: 'Please avoid',
  wearsPicked: 'Colour picked: {name}',
  rsvpTitle: 'The river',
  rsvpSub: 'Reply by {deadline}. Your firefly will cross.',
  fName: 'Full name',
  fYes: 'I’ll be there',
  fNo: 'I can’t make it',
  fGuests: 'How many of you',
  fSeats: 'up to {n}',
  fMessage: 'Message (optional)',
  fSend: 'Send',
  fSending: 'Sending…',
  fSlow: 'The connection is slow. Hang on, we’re still here.',
  fFailed: 'It didn’t send. Your answer is still here, please try again.',
  fRetry: 'Try again',
  closed: 'RSVPs are closed. Ask the host if you need to change something.',
  noLink: 'Write your full name so the host can find you.',
  already: 'You’ve already replied. Thank you,',
  thanksYes: 'Your firefly has crossed the river.',
  thanksNo: 'The forest understands. We wish you a beautiful night.',
  crowdCount: 'about {n} fireflies are waiting',
  yourFly: 'Your firefly',
  shareTitle: 'Your card',
  shareHint: 'A picture made on your phone. Nothing is uploaded anywhere.',
  save: 'Save',
  share: 'Share',
  shuffle: 'Another firefly',
  shareText: 'I have my firefly for {names}!',
  shareFail: 'Sharing isn’t supported here, so the picture was saved instead.',
  youAre: 'You are the',
  whisperTitle: 'The whispers',
  whisperSub: 'Write a wish. Hold the button for two seconds and it becomes a lantern.',
  whisperName: 'Your name',
  whisperMessage: 'Your whisper',
  whisperHold: 'Hold to let it float',
  whisperHolding: 'Gathering the light…',
  whisperSend: 'Send the whisper',
  whisperThanks: 'Your lantern is floating.',
  whisperOr: 'Or just press Send.',
  closingTitle: 'The clearing',
  closingLine: 'We’ll be waiting.',
  orchidBloom: 'An orchid bloomed.',
  creaturesProgress: 'Hidden creatures: {n} of 5',
  creatureFound: 'You found the {name}!',
  secretTitle: 'A note from the host',
  creatureNames: ['tarsier', 'gecko', 'eagle-owl', 'snail', 'frog'],
  personalities: [
    { name: 'The Always-Hungry Firefly', line: 'First at the buffet, last to leave.' },
    { name: 'The Fashionably Late Firefly', line: 'You’ll get there. The first song is over.' },
    { name: 'The First-to-Cry Firefly', line: 'The ceremony hasn’t started and the hankie is already wet.' },
    { name: 'The Photographer Firefly', line: 'Six shots of every moment.' },
    { name: 'The Dance-Floor Firefly', line: 'You don’t need a light. You are the light.' },
    { name: 'The Brings-Snacks Firefly', line: 'There is a tupperware in the bag. Always.' },
    { name: 'The Quiet but Funny Firefly', line: 'One joke, and the night is won.' },
    { name: 'The First-to-Arrive Firefly', line: 'You were there before the forest opened.' },
  ],
};

/** The lines that change with the occasion. */
export const OCCASION_WORDS: Record<AlitaptapLang, Record<AlitaptapOccasion, Partial<AlitaptapWords>>> = {
  tl: {
    wedding: { kicker: 'Ang kasal nina', keepersTitle: 'Ang mga tagapag-alaga', shareText: 'May alitaptap na ako para sa kasal nina {names}!' },
    debut: { kicker: 'Ang ika-18 na kaarawan ni', housesTitle: 'Ang bahay', keepersTitle: 'Ang 18 Orchids at 18 Candles', keepersSub: 'Mga pangalang nakasabit sa dahon ng anahaw.', shareText: 'May alitaptap na ako para sa debut ni {names}!', rsvpSub: 'Sagutin bago ang {deadline}. Tatawid ang alitaptap mo.' },
    birthday: { kicker: 'Ang kaarawan ni', housesTitle: 'Ang bahay', keepersTitle: 'Ang mga kasama sa gabi', shareText: 'May alitaptap na ako para sa birthday ni {names}!' },
  },
  en: {
    wedding: { kicker: 'The wedding of', shareText: 'I have my firefly for the wedding of {names}!' },
    debut: { kicker: 'The eighteenth birthday of', housesTitle: 'The house', keepersTitle: 'The 18 Orchids and 18 Candles', shareText: 'I have my firefly for {names}’s debut!' },
    birthday: { kicker: 'The birthday of', housesTitle: 'The house', keepersTitle: 'The people of the night', shareText: 'I have my firefly for {names}’s birthday!' },
  },
};

export interface AlitaptapPerson {
  name: string;
  role?: string;
  /** the branch they hang on (e.g. "18 Orchids"); blank = grouped by role */
  group?: string;
}
export interface AlitaptapLantern {
  name: string;
  text: string;
}

export interface AlitaptapConfig {
  occasion: AlitaptapOccasion;
  colorway: AlitaptapColorway;
  lang: AlitaptapLang;
  /** the host's secret note, unlocked by finding the five hidden creatures */
  hostMessage: string;
  rsvpClosed: boolean;
  /** show a rounded count of guests who are coming */
  showCount: boolean;
  /** birthday: leave the age out */
  hideAge: boolean;
  age?: number;
  /** birthday: one orchid per milestone */
  milestones: { text: string }[];
  /** the keepers; blank = a wedding uses its entourage list */
  people: AlitaptapPerson[];
  /** wishes the host wants floating as lanterns */
  lanterns: AlitaptapLantern[];
  words: AlitaptapWords;
}

export const ALITAPTAP_DEFAULTS: AlitaptapConfig = {
  occasion: 'wedding',
  colorway: 'gubat',
  lang: 'tl',
  hostMessage: '',
  rsvpClosed: false,
  showCount: false,
  hideAge: false,
  milestones: [],
  people: [],
  lanterns: [],
  words: WORDS_TL,
};

/** The settings from the invitation, with every missing line filled in. */
export function resolveAlitaptap(raw: unknown): AlitaptapConfig {
  const r = { ...((raw ?? {}) as Partial<AlitaptapConfig>) };
  // on the demo page only, ?lang=en&occasion=debut&colorway=buwan previews the other versions
  if (typeof window !== 'undefined' && !getInvitationMeta()) {
    const q = new URLSearchParams(window.location.search);
    if (q.get('lang')) r.lang = q.get('lang') as AlitaptapLang;
    if (q.get('occasion')) r.occasion = q.get('occasion') as AlitaptapOccasion;
    if (q.get('colorway')) r.colorway = q.get('colorway') as AlitaptapColorway;
  }
  const lang: AlitaptapLang = r.lang === 'en' ? 'en' : 'tl';
  const occasion: AlitaptapOccasion = r.occasion === 'debut' || r.occasion === 'birthday' ? r.occasion : 'wedding';
  const colorway: AlitaptapColorway = r.colorway === 'liwayway' || r.colorway === 'buwan' ? r.colorway : 'gubat';
  const base = lang === 'en' ? WORDS_EN : WORDS_TL;
  // a line the host left blank in the editor keeps its default
  const typed = Object.fromEntries(Object.entries((r.words ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v !== 'string' || v.trim() !== ''));
  const words = deepMerge(deepMerge(base, OCCASION_WORDS[lang][occasion]), typed) as AlitaptapWords;
  return { ...ALITAPTAP_DEFAULTS, ...r, lang, occasion, colorway, words, milestones: r.milestones ?? [], people: r.people ?? [], lanterns: r.lanterns ?? [] } as AlitaptapConfig;
}

export const alitaptapSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Luna', full: 'Luna Marisol Dela Cruz' },
    two: { first: 'Elias', full: 'Elias Andres Navarro' },
    initials: ['L', 'E'],
  },
  wedding: {
    iso: '2027-12-11T16:00:00+08:00',
    weekday: 'Saturday',
    day: '11',
    month: 'December',
    year: '2027',
    short: '12 · 11 · 2027',
    timeWords: 'at four o’clock in the afternoon',
    venueShort: 'Hardin ng Gubat',
    cityShort: 'Los Baños, Laguna',
  },
  details: {
    ceremony: {
      label: 'Ang seremonya',
      date: 'Sabado, December 11, 2027',
      time: '4:00 ng hapon',
      name: 'Hardin ng Gubat Chapel',
      address: ['Mt. Makiling Foothills', 'Los Baños, Laguna'],
      mapsUrl: '',
    },
    reception: {
      label: 'Ang handaan',
      date: 'Sabado, December 11, 2027',
      time: '6:00 ng gabi',
      name: 'Bahay Alitaptap',
      address: ['Mt. Makiling Foothills', 'Los Baños, Laguna'],
      mapsUrl: '',
    },
  },
  calendar: {
    eventTitle: 'Ang kasal nina Luna at Elias',
    endIso: '2027-12-11T22:00:00+08:00',
    location: 'Hardin ng Gubat, Los Baños, Laguna',
    description: 'Sundan ang alitaptap. Magkita tayo sa gubat.',
  },
  rsvp: { deadline: 'November 15, 2027', maxGuests: 2 },
  weddingDay: {
    greeting: 'Ngayon na ang gabi.',
    sub: 'Salamat sa pagpunta!',
    scheduleHeading: 'Takbo ng gabi',
    schedule: [
      { time: '3:30 PM', title: 'Pagdating ng mga bisita', note: 'Hanapin ang alitaptap mo' },
      { time: '4:00 PM', title: 'Ang seremonya' },
      { time: '5:00 PM', title: 'Mga larawan sa hardin' },
      { time: '6:00 PM', title: 'Ang handaan', note: 'Sa Bahay Alitaptap' },
      { time: '8:00 PM', title: 'Ang unang sayaw' },
      { time: '9:30 PM', title: 'Parol at bulong' },
    ],
  },
  story: {
    heading: 'Ang landas namin',
    moments: [
      { title: 'Ang unang gabi sa Makiling', when: '2016', text: 'Naligaw kami pareho. Doon kami nagkakilala, sa ilalim ng iisang flashlight.', note: '', illustration: 'meet' },
      { title: 'Ang unang alitaptap', when: '2019', text: 'Nagtago kami sa ulan sa isang kubo. Pagtila, puno ng ilaw ang paligid.', note: '', illustration: 'date' },
      { title: 'Ang tanong sa tabing-ilog', when: '2025', text: 'Walang singsing na hindi nahulog sa tubig. Oo pa rin ang sagot.', note: '', illustration: 'proposal' },
      { title: 'Ang gabing ito', when: '2027', text: 'Ikaw ang huling bisitang hinihintay namin.', note: '', illustration: 'forever' },
    ],
  },
  dressCode: {
    heading: 'Ang suot ng gubat',
    style: 'Garden formal, kulay ng gubat',
    ladies: { label: 'Ladies', text: 'Mahabang dress o filipiniana sa kulay ng gubat.' },
    gentlemen: { label: 'Gentlemen', text: 'Barong o long-sleeve na may kulay.' },
    palette: [
      { name: 'Dahon', hex: '#2F6B4F' },
      { name: 'Pako', hex: '#6E9B6A' },
      { name: 'Lamplight', hex: '#E9A15A' },
      { name: 'Waling-waling', hex: '#C85B93' },
      { name: 'Buwan', hex: '#E8DFC2' },
    ],
    avoid: [{ name: 'Puti', hex: '#FFFFFF' }],
    note: 'Puti ay para sa nobya.',
  },
  guestbook: { heading: 'Ang mga bulong', shareLabel: 'Puwedeng ipakita ang parol ko', privacyNote: 'Ang couple lang ang makakabasa maliban kung pumayag ka.' },
  greeting: { line: 'Hi, {name}!' },
  intro: { enabled: false },
  alitaptap: {
    occasion: 'wedding',
    colorway: 'gubat',
    lang: 'tl',
    hostMessage: 'Para sa mga naniwala sa amin bago pa kami naniwala sa sarili namin: salamat. Kayo ang unang ilaw namin. — Luna at Elias',
    rsvpClosed: false,
    showCount: true,
    milestones: [],
    people: [],
    lanterns: [
      { name: 'Lola Remy', text: 'Sana laging may ilaw ang bahay ninyo.' },
      { name: 'Barkada', text: 'Kami ang unang sasayaw. Walang kokontra.' },
      { name: 'Ninang Cecile', text: 'Alagaan ninyo ang isa’t isa, lalo na sa ulan.' },
    ],
  },
} as unknown as Partial<InvitationConfig>);
