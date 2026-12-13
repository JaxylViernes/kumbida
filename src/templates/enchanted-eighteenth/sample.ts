/**
 * "The Enchanted Eighteenth" — a fairytale-and-butterflies debut invitation.
 *
 * Shared fields are reused so the platform (RSVP, guestbook, calendar, personal
 * links, builder) works unchanged:
 *   couple.one     → the celebrant (couple.two is unused)
 *   wedding.*      → the debut's date and time
 *   details.*      → venue (ceremony) and optional reception
 *   dressCode, rsvp, guestbook, music, calendar, greeting
 * Everything debut-specific lives under `debut`.
 *
 * Sample content is FICTIONAL (a storefront demo). No photographs of people are
 * included — every photo slot shows a decorative placeholder until the
 * organizer uploads the real one, and participants show numbered motifs.
 */
import { deepMerge } from '../../lib/merge';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export type TraditionId = 'roses' | 'whiteRoses' | 'candles' | 'balloons' | 'blueBills' | 'bills' | 'toasts';

export interface Participant {
  id: string;
  name: string;
  nickname?: string;
  relation?: string;
  photo?: string;
  video?: string;
  message?: string;
  /** dance song (roses) */
  song?: string;
  /** gift amount — shown only when the tradition's showAmounts is on */
  amount?: string;
  featured?: boolean;
  hidden?: boolean;
}

export interface Tradition {
  id: TraditionId;
  visible: boolean;
  /** "Chapter I" */
  chapter: string;
  /** "The Garden of Roses" */
  name: string;
  /** "18 Roses" */
  title: string;
  /** short line shown on the treasure selector */
  symbol: string;
  subtitle: string;
  /** what the tradition means at this debut (editable) */
  description: string;
  /** accent colour for this chapter */
  accent: string;
  /** optional background photo or video */
  background?: string;
  backgroundVideo?: string;
  showAmounts?: boolean;
  participants: Participant[];
}

export interface Milestone {
  age: string;
  title: string;
  text: string;
  photo?: string;
  video?: string;
  quote?: string;
  family?: string;
}

export type GalleryCategory = 'Childhood' | 'Family' | 'Friends' | 'Pre-debut photoshoot' | 'Behind the scenes' | 'Personal favorites';

export interface GalleryItem {
  photo: string;
  caption: string;
  category: GalleryCategory;
  credit?: string;
  video?: string;
}

export interface ProgramItem {
  time: string;
  title: string;
  note?: string;
  hidden?: boolean;
}

export type SectionId =
  | 'hero'
  | 'intro'
  | 'interlude'
  | 'timeline'
  | 'event'
  | 'treasures'
  | TraditionId
  | 'program'
  | 'gallery'
  | 'film'
  | 'venue'
  | 'dress'
  | 'wishes'
  | 'rsvp'
  | 'finale';

export const SECTION_LABELS: Record<SectionId, string> = {
  hero: 'Once Upon a Time',
  intro: 'The Girl Behind the Fairytale',
  interlude: 'A Little Magic',
  timeline: 'From Little Wings',
  event: 'The Night',
  treasures: 'The Enchanted Entourage',
  roses: '18 Roses',
  whiteRoses: '18 White Roses',
  candles: '18 Candles',
  balloons: '18 Balloons',
  blueBills: '18 Blue Bills',
  bills: '18 Bills',
  toasts: '18 Toasts',
  program: 'The Royal Evening',
  gallery: 'Gallery',
  film: 'The Film',
  venue: 'The Venue',
  dress: 'Dress Code',
  wishes: 'Wishes',
  rsvp: 'RSVP',
  finale: 'A New Beginning',
};

export const DEFAULT_ORDER: SectionId[] = [
  'hero', 'intro', 'interlude', 'timeline', 'event', 'treasures',
  'roses', 'whiteRoses', 'candles', 'balloons', 'blueBills', 'bills', 'toasts',
  'program', 'gallery', 'film', 'venue', 'dress', 'wishes', 'rsvp', 'finale',
];

export type HeroBackground = 'twilight' | 'garden' | 'castle' | 'lavender' | 'landscape' | 'photo' | 'video';

// ── sample participants (fictional) ─────────────────────────────────────────

const people = (prefix: string, list: string[], extra: Record<number, Partial<Participant>> = {}): Participant[] =>
  list.map((row, i) => {
    const [name, relation] = row.split('|');
    return { id: `${prefix}${i + 1}`, name, relation, photo: '', message: '', ...extra[i] };
  });

const ROSES = people(
  'r',
  [
    'Ramon Villafuerte|Her father', 'Paolo Villafuerte|Her kuya', 'Miguel Villafuerte|Her younger brother', 'Lorenzo Castañeda|Her lolo',
    'Tito Ben Aquino|Her tito', 'Tito Dennis Ramos|Her tito', 'Carlo Mendoza|Her cousin', 'Joaquin Lim|Her cousin',
    'Rafael Santos|Her escort', 'Gabriel Dizon|Childhood best friend', 'Nathan Uy|Classmate since grade one', 'Adrian Cruz|Friend',
    'Marco Bautista|Friend', 'Elijah Tan|Choir mate', 'Sebastian Reyes|Friend', 'Luis Ocampo|Family friend',
    'Daniel Gomez|Friend', 'Ninong Arturo Velasco|Her godfather',
  ],
  {
    0: { featured: true, message: 'You will always be my little girl — even on the night the whole room sees the young woman you’ve become.', song: 'My Little Girl' },
    1: { message: 'Sorry for every time I hid your stuff. Not sorry for every time I had your back.', song: 'Count on Me' },
    8: { song: 'Enchanted' },
  },
);

const WHITE_ROSES = people('w', [
  'Andre Salazar|Friend from church', 'Jericho Navarro|Cousin', 'Kian Robles|Debate teammate', 'Paul Mercado|Friend',
  'Theo Aguilar|Neighbour since forever', 'Simon Ferrer|Friend', 'Vince Pascual|Classmate', 'Iñigo Lopez|Cousin',
  'Aaron Javier|Friend', 'Bryce Manalo|Classmate', 'Caleb Torres|Friend', 'Dominic Valdez|Friend',
  'Ethan Soriano|Cousin', 'Felix de Guzman|Friend', 'Gio Santiago|Band mate', 'Hans Morales|Friend',
  'Isaac Flores|Friend', 'Jared Padilla|Family friend',
], { 0: { message: 'Thank you for always saving me a seat — at Sunday mass and at lunch.' } });

const CANDLES = people(
  'c',
  [
    'Teresa Villafuerte|Her mother', 'Lola Remedios Castañeda|Her lola', 'Ninang Grace Velasco|Her godmother', 'Tita Mylene Aquino|Her tita',
    'Tita Cecile Ramos|Her tita', 'Bianca Villafuerte|Her ate', 'Andrea Lim|Cousin', 'Sofia Mendoza|Best friend',
    'Patricia Reyes|Best friend', 'Kristine Garcia|Classmate', 'Hannah Cruz|Choir mate', 'Isabel Tan|Friend',
    'Camille Santos|Friend', 'Nicole Ocampo|Cousin', 'Maxine Uy|Friend', 'Ria Bautista|Friend',
    'Leah Dizon|Teacher and mentor', 'Joanna Gomez|Family friend',
  ],
  {
    0: { featured: true, message: 'May you always be brave enough to be gentle, and gentle enough to be brave.' },
    1: { message: 'Keep your heart soft and your prayers close. Lola is always proud of you.' },
    7: { message: 'To the girl who knows all my secrets: may your light never dim for anyone.' },
  },
);

const BALLOONS = people('b', [
  'Mika Villafuerte|Cousin', 'Lia Aquino|Cousin', 'Yna Ramos|Cousin', 'Zoe Mendoza|Cousin',
  'Ella Lim|Friend', 'Chloe Tan|Friend', 'Bea Santos|Friend', 'Ally Cruz|Friend',
  'Janelle Ocampo|Friend', 'Kaye Uy|Friend', 'Trina Reyes|Friend', 'Shan Dizon|Friend',
  'Pia Garcia|Friend', 'Rina Bautista|Friend', 'Gwen Navarro|Friend', 'Ivy Gomez|Friend',
  'Faith Robles|Friend', 'Lexi Mercado|Friend',
], { 0: { message: 'I hope you get into your dream school and take me on a trip when you’re famous.' }, 4: { message: 'May all your dreams be as big as your laugh.' } });

const BLUE_BILLS = people('bb', [
  'Tito Ben Aquino|Her tito', 'Tito Dennis Ramos|Her tito', 'Ninong Arturo Velasco|Her godfather', 'Lolo Ernesto Villafuerte|Her lolo',
  'Tito Jun Mendoza|Her tito', 'Tito Rey Lim|Her tito', 'Ninong Fred Salazar|Her godfather', 'Tito Allan Cruz|Her tito',
  'Tito Boyet Santos|Her tito', 'Tito Noel Tan|Her tito', 'Tito Sonny Ocampo|Her tito', 'Tito Edwin Uy|Her tito',
  'Tito Raul Reyes|Family friend', 'Tito Manny Dizon|Family friend', 'Tito Gary Garcia|Family friend', 'Tito Leo Bautista|Family friend',
  'Tito Jojo Navarro|Family friend', 'Tito Vic Gomez|Family friend',
], { 2: { message: 'For your first adventure as a grown-up — spend it on something that makes you brave.' } });

const BILLS = people('g', [
  'Ninang Grace Velasco|Her godmother', 'Tita Mylene Aquino|Her tita', 'Tita Cecile Ramos|Her tita', 'Lola Remedios Castañeda|Her lola',
  'Tita Joy Mendoza|Her tita', 'Tita Weng Lim|Her tita', 'Ninang Rose Salazar|Her godmother', 'Tita Bing Cruz|Her tita',
  'Tita Malou Santos|Her tita', 'Tita Lorna Tan|Her tita', 'Tita Pinky Ocampo|Her tita', 'Tita Dang Uy|Her tita',
  'Tita Marissa Reyes|Family friend', 'Tita Baby Dizon|Family friend', 'Tita Cora Garcia|Family friend', 'Tita Nora Bautista|Family friend',
  'Tita Elvie Navarro|Family friend', 'Tita Liza Gomez|Family friend',
], { 0: { message: 'Save some, spend some, and always give some away. Love, Ninang.' } });

const TOASTS = people('t', [
  'Sofia Mendoza|Best friend', 'Patricia Reyes|Best friend', 'Gabriel Dizon|Childhood best friend', 'Paolo Villafuerte|Her kuya',
  'Bianca Villafuerte|Her ate', 'Kristine Garcia|Classmate', 'Nathan Uy|Classmate', 'Hannah Cruz|Choir mate',
  'Elijah Tan|Choir mate', 'Isabel Tan|Friend', 'Adrian Cruz|Friend', 'Camille Santos|Friend',
  'Marco Bautista|Friend', 'Andrea Lim|Cousin', 'Carlo Mendoza|Cousin', 'Maxine Uy|Friend',
  'Sebastian Reyes|Friend', 'Ria Bautista|Friend',
], { 0: { message: 'To eighteen years of you being the main character. Here’s to the sequel!' }, 3: { message: 'To my baby sister — officially an adult, unofficially still the youngest at heart.' } });

// ── the sample ──────────────────────────────────────────────────────────────

const base = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Celestine', full: 'Celestine Amara Villafuerte' },
    two: { first: '', full: '' },
    initials: ['C', ''] as [string, string],
  },
  wedding: {
    iso: '2027-05-15T18:00:00+08:00',
    weekday: 'Saturday',
    day: '15',
    month: 'May',
    year: '2027',
    short: '05 · 15 · 2027',
    timeWords: 'at six o’clock in the evening',
    venueShort: 'The Glass Pavilion at Villa Isabela',
    cityShort: 'Tagaytay City, Cavite',
  },
  wording: {
    envelopeTitle: 'You are cordially invited to a fairytale…',
    envelopeHint: 'Break the Seal',
    envelopeFor: 'Prepared for',
    together: 'Together with her family',
    invite: 'invites you to celebrate her eighteenth birthday',
    swipeHint: 'Turn the page of her story',
    closing: 'Thank you for being part of my story. I cannot wait to create another beautiful memory with you.',
    closingSignoff: 'With love,',
  },
  greeting: { line: 'Dear {name},' },
  intro: { enabled: false, video: '', poster: '' },
  story: { film: [], collage: [], moments: [] },
  // wedding-only content the debut never shows — no stray couple photos
  thankYou: { photos: [] },
  details: {
    heading: 'Where the Magic Happens',
    ceremony: {
      label: 'The Venue',
      date: 'Saturday, May 15, 2027',
      time: '6:00 in the evening',
      name: 'The Glass Pavilion at Villa Isabela',
      address: ['Aguinaldo Highway, Brgy. Maitim II East', 'Tagaytay City, Cavite'],
      mapsUrl: '',
    },
    reception: {
      label: 'Reception',
      date: '',
      time: '',
      name: '',
      address: [],
      mapsUrl: '',
    },
  },
  dressCode: {
    heading: 'Dress for the Fairytale',
    style: 'Formal · Enchanted Evening',
    ladies: { label: 'Ladies', text: 'Long gowns or cocktail dresses in soft, dreamy tones.' },
    gentlemen: { label: 'Gentlemen', text: 'Suits or barong in neutral tones; a lavender or blush accent is lovely.' },
    paletteLabel: 'The palette',
    palette: [
      { name: 'Lavender', hex: '#B5A0D9' },
      { name: 'Dusty Rose', hex: '#D7A9B4' },
      { name: 'Soft Lilac', hex: '#D9C9EE' },
      { name: 'Champagne', hex: '#E7D3AE' },
      { name: 'Powder Blue', hex: '#BCD2EE' },
      { name: 'Muted Mauve', hex: '#A98AA6' },
    ],
    avoidLabel: 'Kindly avoid',
    avoid: [
      { name: 'Black', hex: '#141414' },
      { name: 'Neon tones', hex: '#C6F432' },
    ],
    note: 'Pearl white and silver are lovingly reserved for the debutante.',
  },
  rsvp: {
    heading: 'Will You Be Part of Her Fairytale?',
    deadline: 'April 15, 2027',
    maxGuests: 2,
    acceptLabel: 'Joyfully accept',
    declineLabel: 'Regretfully decline',
    submitLabel: 'Send my reply',
    thankYouAccept: 'A little magic awaits you. We cannot wait to celebrate with you, {name}.',
    thankYouDecline: 'Though you may not be there, your love and wishes are part of her story.',
    alreadyReplied: 'Your reply is already part of her story — thank you!',
  },
  music: {
    src: '',
    volume: 0.4,
    startOnOpen: false,
    label: 'Music',
    title: 'Music box waltz',
    artist: 'for Celestine',
  },
  calendar: {
    heading: 'Save the Date',
    eventTitle: 'Celestine’s Debut',
    endIso: '2027-05-15T23:30:00+08:00',
    location: 'The Glass Pavilion at Villa Isabela, Aguinaldo Highway, Tagaytay City, Cavite',
    description: 'The Enchanted Eighteenth — Celestine’s debut. Guests arrive at 5:30 PM; the program begins at 6:00 PM.',
    addLabel: 'Save the date',
  },
  guestbook: {
    heading: 'Leave a Little Magic',
    sub: 'Every wish becomes a butterfly on her wish tree',
    placeholder: 'A wish, a memory, a little advice for her eighteenth chapter…',
    shareLabel: 'Celestine may read my wish aloud or show it at the debut',
    privacyNote: 'Wishes are private to Celestine and her family unless you allow sharing.',
    submitLabel: 'Release my wish',
    thanks: 'Your butterfly has found its branch — thank you!',
    maxPerDevice: 3,
  },
  theme: {
    colors: {
      ivory: '#F8F3FF',
      champagne: '#D4B886',
      sage: '#B5A0D9',
      rose: '#EBCBD8',
      gold: '#D4B886',
      olive: '#211A38',
      ink: '#55436E',
    },
    wax: ['#C9B6E8', '#8E76B8', '#55436E'] as [string, string, string],
  },

});

const DEBUT = {
  /** Order of the chapters; remove an id from `hidden` to show it. */
  order: DEFAULT_ORDER,
  hidden: [] as SectionId[],
  /** Ask search engines not to index the invitation. */
  noindex: true,
  /** Play little chimes (only when the guest has turned music on). */
  sounds: true,

  loading: { message: 'A little magic is on its way…', showPercent: true },
  envelope: {
    line: 'You are cordially invited to a fairytale…',
    cta: 'Break the Seal',
    skip: 'Skip Introduction',
    special: 'You have a special place in her fairytale.',
  },

  celebrant: {
    nickname: 'Cele',
    birthday: '2009-05-15',
    intro: 'Once a little girl with dreams as wide as the sky, she now stands at the beginning of a beautiful new chapter, ready to spread her wings and discover the magic that awaits.',
    interests: ['Watercolour painting', 'Singing with the church choir', 'Old Disney soundtracks', 'Baking (mostly brownies)'],
    dreams: 'To study architecture, design homes filled with light, and see the northern lights at least once.',
    quote: 'Just living is not enough. One must have sunshine, freedom, and a little flower.',
    quoteBy: 'Hans Christian Andersen',
    message: 'Eighteen years of love from all of you made me who I am. I can’t wait to share this night with the people who wrote my story with me.',
    signature: 'Celestine',
    /** Photos & clips — empty shows an elegant placeholder. */
    heroPhoto: '',
    heroVideo: '',
    heroBackground: 'lavender' as HeroBackground,
    heroBackgroundImage: '',
    /** focal point for cropped photos, e.g. "50% 25%" */
    heroFocus: '50% 20%',
    portrait: '',
    portraitFocus: '50% 25%',
    candid: '',
    clip: '',
    messageVideo: '',
    messageVideoCaption: '',
  },

  hero: {
    kicker: 'Once Upon a Time…',
    title: 'Eighteen & Enchanted',
    line: 'A fairytale eighteen years in the making.',
    scrollHint: 'Turn the page of her story',
  },

  introTitle: 'The Girl Behind the Fairytale',

  interlude: {
    line: 'Some moments are too magical for words.',
    video: '',
    poster: '',
  },

  timeline: {
    title: 'From Little Wings to Endless Skies',
    subtitle: 'Eighteen years, one beautiful transformation',
    finale: 'And now, she is ready to fly.',
    finalePhoto: '',
    milestones: [
      { age: 'Day one', title: 'The beginning of her story', text: 'Born on a rainy May evening, she arrived quietly — and has been filling rooms with music ever since.', photo: '', quote: '', family: 'The night you were born, the rain stopped just in time for us to bring you home. — Mama' },
      { age: 'Age 4', title: 'Her first little adventures', text: 'A paper crown, a borrowed tutu and a garden she was certain was a kingdom.', photo: '', quote: 'Every garden is a kingdom if you believe hard enough.' },
      { age: 'Age 8', title: 'Childhood memories', text: 'Summers at Lola’s in Batangas, catching butterflies she always let go.', photo: '' },
      { age: 'Age 12', title: 'Growing into her dreams', text: 'The first sketchbook full of houses — with very big windows.', photo: '' },
      { age: 'Age 15', title: 'Her teenage years', text: 'Choir solos, late-night study sessions and friendships that turned into family.', photo: '' },
      { age: 'Eighteen', title: 'Her eighteenth chapter', text: 'Brave, kind and a little bit magical — ready for everything that comes next.', photo: '' },
    ] as Milestone[],
  },

  event: {
    title: 'The Night the Fairytale Comes Alive',
    arrival: '5:30 PM',
    timezone: 'Philippine Time (GMT+8)',
    arrived: 'The magical day has arrived.',
  },

  treasures: {
    title: 'Those Who Make Her Fairytale Complete',
    text: 'Every unforgettable story is made more beautiful by the people who become part of it.',
  },

  traditions: [
    {
      id: 'roses', visible: true, chapter: 'Chapter I', name: 'The Garden of Roses', title: '18 Roses', symbol: 'A crimson rose',
      subtitle: 'Eighteen meaningful dances, eighteen cherished moments, and eighteen special people who have become part of her story.',
      description: 'Eighteen gentlemen who have shaped her life each offer a rose and share a dance with the debutante.',
      accent: '#9E3B55', participants: ROSES,
    },
    {
      id: 'whiteRoses', visible: true, chapter: 'Chapter II', name: 'The Garden of Grace', title: '18 White Roses', symbol: 'A luminous white rose',
      subtitle: 'Pure intentions, beautiful memories, and heartfelt connections that remain timeless.',
      description: 'Eighteen friends offer a white rose as a promise of sincere friendship and respect.',
      accent: '#9C9FB8', participants: WHITE_ROSES,
    },
    {
      id: 'candles', visible: true, chapter: 'Chapter III', name: 'The Constellation of Wishes', title: '18 Candles', symbol: 'A glowing candle',
      subtitle: 'May every flame carry a wish, every wish become a dream, and every dream guide her toward a beautiful tomorrow.',
      description: 'Eighteen women who light her way each hold a candle and share a wish for her future.',
      accent: '#E0A458', participants: CANDLES,
    },
    {
      id: 'balloons', visible: true, chapter: 'Chapter IV', name: 'The Sky of Dreams', title: '18 Balloons', symbol: 'An iridescent balloon',
      subtitle: 'Eighteen dreams released into the sky, carrying hopes, laughter, and endless possibilities for the years ahead.',
      description: 'Eighteen friends each hold a balloon and a dream for her — then let them fly.',
      accent: '#8FB3DE', participants: BALLOONS,
    },
    {
      id: 'blueBills', visible: true, chapter: 'Chapter V', name: 'The Sapphire Blessings', title: '18 Blue Bills', symbol: 'A sapphire envelope',
      subtitle: 'A collection of heartfelt blessings, generosity, and encouragement as she begins her journey into adulthood.',
      description: 'Eighteen loved ones each offer a blessing in a sapphire envelope for the road ahead.',
      accent: '#2F4F8F', showAmounts: false, participants: BLUE_BILLS,
    },
    {
      id: 'bills', visible: true, chapter: 'Chapter VI', name: 'The Golden Treasures', title: '18 Bills', symbol: 'A golden gift envelope',
      subtitle: 'More than treasures, these are thoughtful blessings from the people who wish her a future filled with possibilities.',
      description: 'Eighteen titas and ninangs each give a golden blessing for her future.',
      accent: '#B8935A', showAmounts: false, participants: BILLS,
    },
    {
      id: 'toasts', visible: true, chapter: 'Chapter VII', name: 'A Toast to Eighteen', title: '18 Toasts', symbol: 'A crystal glass',
      subtitle: 'To the memories we have made, the dreams yet to come, and the beautiful young woman beginning her eighteenth chapter.',
      description: 'Eighteen friends raise a glass — sparkling juice, tea or wine, whatever they like — and share a toast to her. No one is ever asked to drink.',
      accent: '#7A2840', participants: TOASTS,
    },
  ] as Tradition[],

  program: {
    title: 'A Night Written in the Stars',
    subtitle: 'The royal evening',
    items: [
      { time: '5:30 PM', title: 'Guest arrival & registration' },
      { time: '6:00 PM', title: 'Welcome reception' },
      { time: '6:30 PM', title: 'Grand entrance of the debutante' },
      { time: '6:45 PM', title: 'Opening prayer & welcome' },
      { time: '7:00 PM', title: 'Dinner' },
      { time: '7:45 PM', title: '18 Roses' },
      { time: '8:15 PM', title: '18 White Roses' },
      { time: '8:30 PM', title: '18 Candles' },
      { time: '8:50 PM', title: '18 Balloons' },
      { time: '9:00 PM', title: '18 Blue Bills & 18 Bills' },
      { time: '9:15 PM', title: '18 Toasts' },
      { time: '9:30 PM', title: 'Birthday cake' },
      { time: '9:40 PM', title: 'Messages from family' },
      { time: '9:55 PM', title: 'The debutante’s message' },
      { time: '10:05 PM', title: 'Photos & celebration' },
      { time: '11:30 PM', title: 'Closing' },
    ] as ProgramItem[],
  },

  gallery: {
    title: 'Moments Before the Magic',
    subtitle: 'A few favourite frames',
    /** photo '' = decorative placeholder until the real photo is uploaded */
    items: [
      { photo: '', caption: 'The pre-debut shoot', category: 'Pre-debut photoshoot' },
      { photo: '', caption: 'Golden hour', category: 'Pre-debut photoshoot' },
      { photo: '', caption: 'With Mama', category: 'Family' },
      { photo: '', caption: 'Lola’s garden', category: 'Childhood' },
      { photo: '', caption: 'Choir night', category: 'Friends' },
      { photo: '', caption: 'Behind the lens', category: 'Behind the scenes' },
      { photo: '', caption: 'Favourite', category: 'Personal favorites' },
      { photo: '', caption: 'Frame one', category: 'Pre-debut photoshoot' },
      { photo: '', caption: 'Frame two', category: 'Pre-debut photoshoot' },
      { photo: '', caption: 'Frame three', category: 'Pre-debut photoshoot' },
    ] as GalleryItem[],
    princessPhoto: '',
  },

  film: {
    title: 'The Pre-Debut Film',
    description: 'A short film from her pre-debut shoot.',
    duration: '',
    video: '',
    poster: '',
    captions: '',
  },

  venue: {
    photo: '',
    hall: 'The Glass Pavilion',
    arrival: 'Please arrive by 5:30 PM — registration is at the pavilion entrance.',
    parking: '',
    transport: '',
    accessibility: '',
    contact: '',
    website: '',
    /** show an embedded map (loaded only when the guest taps it) */
    map: true,
  },

  dress: {
    groups: [] as { label: string; text: string }[],
    reserved: [{ name: 'Pearl white', hex: '#F7F3EA' }, { name: 'Silver', hex: '#C9CDD6' }],
    reservedNote: 'Reserved for the debutante',
    inspiration: [] as { photo: string; caption: string }[],
    reminders: ['Kindly RSVP by the date above so we can prepare your seat.', 'This is an adults-and-teens celebration; please confirm if bringing children.'],
  },

  rsvpOptions: {
    askContact: false,
    askCompanions: true,
    askDietary: true,
    askAccessibility: true,
    demoNote: 'Demonstration mode — replies are kept on this device only.',
  },

  finale: {
    title: 'And So, Her Next Chapter Begins…',
    lines: [
      'Every dream begins with a little magic.',
      'Every journey begins with the courage to spread your wings.',
      'And every fairytale deserves a beautiful beginning.',
    ],
    subtitle: 'Her Eighteenth Chapter',
    photo: '',
    video: '',
  },
};

export type DebutConfig = typeof DEBUT;
export type DebutInvitation = InvitationConfig & { debut: DebutConfig };

export const enchantedEighteenthSample: DebutInvitation = { ...base, debut: DEBUT };
