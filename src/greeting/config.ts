/**
 * A private greeting, written like a radiology report with a lot of Grey's Anatomy in it.
 * It is NOT a template: it isn't in the catalog, the sitemap or the link-preview list, and it tells search
 * engines to stay away. The only way in is this address, so keep it to yourself.
 *
 Change the words, drop photos into public/greeting/ and name them below.
 */
/**
 * Where her photos live. Her photos are NOT in the code (this repo is public). Upload s1.jpg ... s6.jpg to the
 * Supabase Storage bucket "site-assets", inside a folder with this exact name. Anyone with the folder name can
 * see them, nobody else can find them. Leave empty to use local files in public/greeting/ (development only).
 */
export const PHOTO_FOLDER = 'gr-e174a02ec2bdd841';
const photo = (file: string) =>
  PHOTO_FOLDER && import.meta.env.VITE_SUPABASE_URL
    ? `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site-assets/${PHOTO_FOLDER}/${file}`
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
  from: 'Your person',
  /** shown as the exam date; empty = today */
  date: '',
};

export const SLICES: Slice[] = [
  { title: 'Slice 01 · golden hour', text: 'Your arm doing all the selfie work, me just trying to keep up. Best scan of the day.', icon: 'star', photo: photo('s1.jpg'), pos: '50% 38%' },
  { title: 'Slice 02 · the smile', text: 'A whole tree of pink flowers behind you, and you’re still the prettiest thing in the frame.', icon: 'heart', photo: photo('s2.jpg'), pos: '50% 62%' },
  { title: 'Slice 03 · the orchidarium', text: 'Surrounded by orchids and you’re the one I couldn’t stop looking at.', icon: 'cup', photo: photo('s3.jpg'), pos: '45% 70%' },
  { title: 'Slice 04 · the red gate', text: 'You, walking out like the day was made for you. Iced drink in hand, as always.', icon: 'pager', photo: photo('s4.jpg'), pos: '50% 66%' },
  { title: 'Slice 05 · us, plus elephants', text: 'Two of us, a family of elephants and a hillside of yellow flowers. Matching energy.', icon: 'home', photo: photo('s5.jpg'), pos: '50% 56%' },
  { title: 'Slice 06 · home', text: 'Sun through the leaves, my arm around you. Pretty sure this is what home looks like.', icon: 'moon', photo: photo('s6.jpg'), pos: '45% 38%' },
];

/** what shows up as "hidden findings" under the flashlight */
export const HIDDEN = [
  'You’re my person.',
  'Pick me. Choose me. Love me.',
  'Dark and twisty? Maybe. Mine? Absolutely.',
  'It’s a beautiful day to be loved by me.',
  'Right person. Right side. Right time.',
];
