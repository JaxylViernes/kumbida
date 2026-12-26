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

/** Every line of copy the opening and hero show (more arrive with later steps). Each can be changed in the editor. */
export interface AlitaptapWords {
  skip: string;
  // 1. ask permission
  ask: string;
  tabi: string;
  /** a small friendly translation under the button (English mode only) */
  tabiNote: string;
  // 2. the forest answers
  answer: string;
  // 3. the jar
  setFree: string;
  setFreeHint: string;
  // hero
  kicker: string;
  /** shown when the page opens on the day itself */
  dayLine: string;
  nightLine: string;
  guideOf: string;
  scrollOn: string;
}

export interface AlitaptapConfig {
  occasion: AlitaptapOccasion;
  colorway: AlitaptapColorway;
  lang: AlitaptapLang;
  /** the host's secret note (revealed later, by finding the five hidden creatures) */
  hostMessage: string;
  rsvpClosed: boolean;
  showCount: boolean;
  words: AlitaptapWords;
}

export const WORDS_TL: AlitaptapWords = {
  skip: 'Laktawan',
  ask: 'May nakatira rito. Magpaalam muna.',
  tabi: 'Tabi-tabi po',
  tabiNote: '',
  answer: 'Sige, tuloy ka.',
  setFree: 'Pakawalan mo ako',
  setFreeHint: 'Paikutin ang takip, o i-tap',
  kicker: 'Ang gabi ng',
  dayLine: 'Ngayon na ang araw.',
  nightLine: 'Ngayon na ang gabi.',
  guideOf: 'Gabay ni {name}',
  scrollOn: 'Sundan ang ilaw',
};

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
};

/** The line above the names, by occasion. */
export const OCCASION_WORDS: Record<AlitaptapLang, Record<AlitaptapOccasion, Partial<AlitaptapWords>>> = {
  tl: {
    wedding: { kicker: 'Ang kasal nina' },
    debut: { kicker: 'Ang ika-18 na kaarawan ni' },
    birthday: { kicker: 'Ang kaarawan ni' },
  },
  en: {
    wedding: { kicker: 'The wedding of' },
    debut: { kicker: 'The eighteenth birthday of' },
    birthday: { kicker: 'The birthday of' },
  },
};

export const ALITAPTAP_DEFAULTS: AlitaptapConfig = {
  occasion: 'wedding',
  colorway: 'gubat',
  lang: 'tl',
  hostMessage: '',
  rsvpClosed: false,
  showCount: false,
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
  const words = deepMerge(deepMerge(base, OCCASION_WORDS[lang][occasion]), r.words ?? {}) as AlitaptapWords;
  return { ...ALITAPTAP_DEFAULTS, ...r, lang, occasion, colorway, words } as AlitaptapConfig;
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
  greeting: { line: 'Hi, {name}!' },
  intro: { enabled: false },
  alitaptap: {
    occasion: 'wedding',
    colorway: 'gubat',
    lang: 'tl',
    hostMessage: '',
    rsvpClosed: false,
    showCount: false,
  },
} as unknown as Partial<InvitationConfig>);
