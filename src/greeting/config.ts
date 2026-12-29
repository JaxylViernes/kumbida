/**
 * A private greeting, written like a radiology report with a lot of Grey's Anatomy in it.
 * It is NOT a template: it isn't in the catalog, the sitemap or the link-preview list, and it tells search
 * engines to stay away. The only way in is this address, so keep it to yourself.
 *
 Change the words, drop photos into public/greeting/ and name them below.
 */
/**
 * Where her photos live (the files are uploaded to the bucket's top level for now: s1.jpg, s2.jpeg, s3.jpeg, s4.jpeg, s5.jpg, s6.jpg). Her photos are NOT in the code (this repo is public). Upload s1.jpg ... s6.jpg to the
 * Supabase Storage bucket "site-assets", inside a folder with this exact name. Anyone with the folder name can
 * see them, nobody else can find them. Leave empty to use local files in public/greeting/ (development only).
 */
export const PHOTO_FOLDER = '';
const photo = (file: string) =>
  import.meta.env.VITE_SUPABASE_URL
    ? `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site-assets/${PHOTO_FOLDER ? PHOTO_FOLDER + '/' : ''}${file}`
    : `/greeting/${file}`;

export interface Slice {
  /** the little caption shown on this CT slice */
  title: string;
  text: string;
  /** a drawing cut into the slice */
  icon: 'heart' | 'cup' | 'moon' | 'star' | 'pager' | 'home';
  /** optional photo (put the file in public/greeting/): it shows as an X-ray and tapping "develops" it into color */
  photo?: string;
  /** where to center the photo inside the round scan, e.g. '50% 30%' */
  pos?: string;
}

export const HER = {
  /** her first name, or what you call her */
  name: 'Shane',
  /** shown in "Dr. ___" bits (empty = her name above) */
  doc: '',
  /** e.g. 'Happy birthday', 'Happy anniversary', or '' for none */
  occasion: 'Happy birthday',
  /** how you sign off */
  from: 'Ang person mo',
  /** shown as the exam date; empty = today */
  date: '',
};

export const SLICES: Slice[] = [
  { title: 'Slice 01 · golden hour', text: 'Ikaw na ang nag-selfie, ako taga-sunod lang. Pinakamagandang scan ng araw.', icon: 'star', photo: photo('s1.jpg'), pos: '50% 38%' },
  { title: 'Slice 02 · ang ngiti mo', text: 'Buong puno ng pink na bulaklak sa likod mo, pero ikaw pa rin ang pinakamaganda sa picture.', icon: 'heart', photo: photo('s2.jpeg'), pos: '50% 62%' },
  { title: 'Slice 03 · orchidarium', text: 'Andaming orchids, pero ikaw \u2019yung hindi ko matigilang tingnan.', icon: 'cup', photo: photo('s3.jpeg'), pos: '45% 70%' },
  { title: 'Slice 04 · ang pulang gate', text: 'Ang cute mo palabas ng gate, may hawak na iced drink gaya ng lagi.', icon: 'pager', photo: photo('s4.jpeg'), pos: '50% 66%' },
  { title: 'Slice 05 · tayo, plus mga elepante', text: 'Tayong dalawa, pamilya ng mga elepante, at bundok ng dilaw na bulaklak. Bagay na bagay.', icon: 'home', photo: photo('s5.jpg'), pos: '50% 56%' },
  { title: 'Slice 06 · home', text: 'Sikat ng araw sa mga dahon, nakaakbay ako sa\u2019yo. Siguro ganito ang itsura ng \u201chome\u201d.', icon: 'moon', photo: photo('s6.jpg'), pos: '45% 38%' },
];

/** what shows up as "hidden findings" under the flashlight */
export const HIDDEN = [
  'Ikaw ang person ko.',
  'Pick me. Choose me. Love me.',
  'Dark and twisty? Pwede. Basta akin.',
  'Maganda ang araw para mahalin ka.',
  'Tamang tao. Tamang side. Tamang panahon.',
];

/** the love letter near the end. Each string is a paragraph. */
export const LETTER = [
  'Shane,',
  'Hindi ko alam kung paano ipapaliwanag \u2019yung ginagawa mo sa puso ko. Kahit ikaw pa ang magaling magbasa ng scan, hindi \u2019yan lalabas sa kahit anong film.',
  'Sa lahat ng taong puwede kong makilala, ikaw ang pinili ko. At pipiliin kita ulit, bukas, sa makalawa, at sa lahat ng araw na darating.',
  'Ikaw \u2019yung tahanan na hindi ko na gustong lisanin. \u2019Yung person ko, \u2019yung una kong iisipin paggising, at \u2019yung huli bago ako matulog.',
  'Happy birthday, mahal ko. Salamat sa pagiging ikaw.',
  'Mahal na mahal kita.',
];
