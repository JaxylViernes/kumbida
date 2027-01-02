/**
 * Invitation templates Kumbida offers.
 *
 * A template = a layout (the renderer) + a palette + sample content for its demo.
 * The database holds what is sold (prices, active flag); this registry holds what
 * the code needs to render and present each design. New layouts plug in here.
 */
import { enchantedGardenSample, type InvitationConfig } from './enchanted-garden/sample';
import { capizSample } from './capiz/sample';
import { starlightSample } from './starlight/sample';
import { theEditSample } from './the-edit/sample';
import { patisserieSample } from './patisserie/sample';
import { lumiereSample } from './lumiere/sample';
import { enchantedEighteenthSample } from './enchanted-eighteenth/sample';
import { metamorphosisSample } from './metamorphosis/sample';
import { papelSample } from './papel/sample';
import { islaSample } from './isla/sample';
import { kislapSample } from './kislap/sample';
import { hiyawanSample } from './hiyawan/sample';
import { alitaptapSample } from './alitaptap/sample';
import { sayaSample } from './saya/sample';
import { anghelSample } from './anghel/sample';

export type LayoutKey = 'garden' | 'capiz' | 'starlight' | 'editorial' | 'patisserie' | 'lumiere' | 'debut' | 'metamorphosis' | 'papel' | 'isla' | 'kislap' | 'hiyawan' | 'alitaptap' | 'saya' | 'anghel';

/** Layouts that use the debut content model (and the debut builder). */
export const isDebutLayout = (l?: LayoutKey) => l === 'debut' || l === 'metamorphosis' || l === 'saya';

export interface TemplateDef {
  slug: string;
  name: string;
  layout: LayoutKey;
  /** one line for cards */
  tagline: string;
  /** a short paragraph for the template page */
  description: string;
  /** style filters shown in the gallery */
  tags: string[];
  /** a few colors that describe the palette (for swatches and card backgrounds) */
  swatches: string[];
  /** what guests will find inside, for the design page */
  features: string[];
  /** portrait screenshot of the demo, in /public */
  preview: string;
  /** demo content (also the starting point in the builder) */
  sample: InvitationConfig;
}

export const TEMPLATES: TemplateDef[] = [
  {
    slug: 'enchanted-garden',
    name: 'Enchanted Garden',
    layout: 'garden',
    tagline: 'Sage leaves, gold foil and a wax-sealed envelope',
    description:
      'Our signature design. A sage wax seal opens to a pressed-flower card that turns like real paper, holding your story, a photo scrapbook, an intro film, ceremony and reception details, entourage, dress code, RSVP and a guestbook.',
    tags: ['Garden', 'Classic', 'Romantic'],
    swatches: ['#FAF7F0', '#A5AA91', '#C6A46C', '#414638'],
    features: ['Wax-sealed envelope', 'Cinematic intro film', 'The invitation', 'Save the date & countdown', 'Our story', 'Photo scrapbook', 'Little moments', 'A letter to guests', 'Ceremony', 'Reception', 'Entourage', 'Principal sponsors', 'Dress code & palette', 'RSVP', 'Guestbook & thank you'],
    preview: '/previews/enchanted-garden.jpg',
    sample: enchantedGardenSample,
  },
  {
    slug: 'capiz',
    name: 'Capiz',
    layout: 'capiz',
    tagline: 'Carved shutters, pearly capiz panes and piña cloth',
    description:
      'A love letter to Filipino heritage. Guests tap a narra window and its capiz-shell shutters swing open into warm light. Inside, pages of embroidered piña cloth slide by, decorated with sampaguita, banig weaves, a church sketch and wording in Filipino and English.',
    tags: ['Filipiniana', 'Heritage', 'Church'],
    swatches: ['#F7F1E3', '#DCD3C3', '#B08D57', '#5B3A24'],
    features: ['Capiz-shell window opening', 'Paanyaya: the invitation', 'Kalendaryo & countdown', 'Our story in four chapters', 'Church & reception, with maps', 'Ang Abay: the entourage', 'Ninong at Ninang', 'Filipiniana dress code', 'RSVP in Filipino & English', 'Guestbook', 'Wedding-day programme'],
    preview: '/previews/capiz.jpg',
    sample: capizSample,
  },
  {
    slug: 'starlight',
    name: 'Starlight',
    layout: 'starlight',
    tagline: 'A constellation, moon phases and a midnight sky',
    description:
      'For evening and garden weddings under the stars. Guests touch the brightest star to draw your constellation, then drift down through a night sky. Your story is told in moon phases, the real moon on your wedding night, and RSVPs sent off as shooting stars.',
    tags: ['Night', 'Modern', 'Romantic'],
    swatches: ['#121A33', '#24345C', '#C7CCD6', '#D8BE84'],
    features: ['Constellation opening', 'Your names among the stars', 'The real moon on your wedding night', 'Countdown in nights', 'Your story in moon phases', 'Ceremony, dinner & timeline', 'Entourage “constellation”', 'Dress code as planets', 'RSVP sent as a shooting star', 'Messages in the sky'],
    preview: '/previews/starlight.jpg',
    sample: starlightSample,
  },
  {
    slug: 'the-edit',
    name: 'The Edit',
    layout: 'editorial',
    tagline: 'Your wedding as a fashion magazine cover story',
    description:
      'Bold, witty and very you. Guests get a magazine cover, “The Wedding Issue”, that opens into an editorial: a letter from the couple, an interview, photo spreads, a “What to Wear” fashion page, entourage credits and a tear-off reply card.',
    tags: ['Modern', 'Minimal', 'Playful'],
    swatches: ['#F1EDE4', '#111111', '#D9432B', '#B9B2A6'],
    features: ['Magazine cover opening', 'Contents page', 'Letter from the couple', 'Big-type save the date', 'The interview (your story)', 'Photo spread', 'Where & when + running order', '“What to Wear” fashion page', 'Entourage as magazine credits', 'Tear-off reply card', 'Letters to the editor'],
    preview: '/previews/the-edit.jpg',
    sample: theEditSample,
  },
  {
    slug: 'patisserie',
    name: 'Patisserie',
    layout: 'patisserie',
    tagline: 'A ribbon-tied cake box with a cake that builds itself',
    description:
      'The sweetest way to say “you’re invited”. Guests untie a satin bow on a striped cake box. The lid lifts, the box falls away, and a three-tier wedding cake builds itself, tier by tier, with dripping ganache, piped pearls and sugar roses. Inside: a scalloped invitation card, a recipe-card love story, the day as a dessert menu, macarons to bite, and an RSVP that plates a slice with confetti.',
    tags: ['Playful', 'Romantic', 'Garden'],
    swatches: ['#FFF8F0', '#F2B8B5', '#C6D7AE', '#5A3B32'],
    features: ['Untie-the-ribbon cake box', 'A cake that builds itself', 'Tap the cake to cut it', 'Scalloped letterpress card', 'Kitchen-timer countdown', 'Love story as a recipe card', 'The day as a dessert menu', 'Entourage on bunting', 'Macaron dress-code palette', 'RSVP that plates a slice', 'Sweet notes guestbook'],
    preview: '/previews/patisserie.jpg',
    sample: patisserieSample,
  },
  {
    slug: 'lumiere',
    name: 'Lumière',
    layout: 'lumiere',
    tagline: 'A laser-cut gatefold that opens onto a glowing garden',
    description:
      'Our most luxurious design. Navy gatefold doors, gilded with foliage and your initials, are held shut by a gold wax seal. Guests break the seal and the doors swing open onto a layered paper-cut garden: string lights flickering on, trees in silhouette, a lit pavilion with the two of you in its doorway, every layer drifting with the guest’s phone. Inside: a countdown in arches, your story in glowing windows, an RSVP sealed with wax, and wishes sent up as lanterns.',
    tags: ['Luxe', 'Night', 'Garden'],
    swatches: ['#18213F', '#C9A45C', '#F1D9A7', '#3D2817'],
    features: ['Gatefold doors with gold-foil monograms', 'Break the wax seal to open', 'Layered paper-cut scene with depth', 'String lights & fireflies', 'Couple silhouette in a glowing doorway', 'Countdown in arches', 'Story in lighting windows', 'Ceremony & reception cards', 'RSVP sealed with wax', 'Wishes released as lanterns'],
    preview: '/previews/lumiere.jpg',
    sample: lumiereSample,
  },
  {
    slug: 'papel',
    name: 'Papel',
    layout: 'papel',
    tagline: 'A hand-cut pop-up card, like a stop-motion papercraft film',
    description:
      'Made entirely of cut paper. A layered shadow-box card lies on a crafter’s cutting mat, held shut with washi tape. Guests pull the tape, the cover flips up and the scene inside stands up sheet by sheet — sky, sun, rolling hills with lollipop trees, your names on a paper ribbon and a fringe of tulips, then drifts apart in depth as they scroll. Every heading is snipped out letter by letter and drops into place frame by frame, your story pops up in little paper vignettes, snapshots are taped down like a scrapbook, the dress code fans out like paint chips, replies are sealed with a sticker and wishes fly off as paper planes.',
    tags: ['Playful', 'Romantic', 'Garden'],
    swatches: ['#FFF7EA', '#EE6A4F', '#F6C453', '#2E5A4B'],
    features: ['Pull-the-washi-tape opening', 'A pop-up scene that stands up layer by layer', 'Layered shadow-box cover with your initials', 'Stop-motion cut-paper lettering', 'Scene depth that drifts as you scroll', 'Torn-edge paper sheets on a cutting mat', 'Story told in pop-up vignettes', 'Taped scrapbook snapshots', 'Paper-tile countdown', 'Venues tucked in paper pockets', 'Paint-chip dress-code fan', 'Sticker-sealed RSVP with paper confetti', 'Wishes sent as paper planes', 'No photos needed'],
    preview: '/previews/papel.jpg',
    sample: papelSample,
  },
  {
    slug: 'isla',
    name: 'Isla',
    layout: 'isla',
    tagline: 'A message in a bottle, and a sunset that turns to starlight',
    description:
      'A barefoot beach wedding, from golden hour to starlight. A glass bottle has washed up on the sand; guests tap the cork and a rolled letter slides out and unrolls. Then a striped sun hangs over a glittering sea, framed by swaying palms. As guests scroll, the whole invitation passes from sunset to dusk to a starry night, the sun sinking into the sea and the moon rising. Inside: your story as vintage airmail postcards, photos in sunset arches, a film in a brass porthole, a sailing route between venues, the day timed by the sun, a sea-glass palette, an RSVP written in the sand and wishes cast out to sea in bottles.',
    tags: ['Romantic', 'Luxe', 'Destination'],
    swatches: ['#F4A67F', '#F6C177', '#1C6E80', '#0D3B4F'],
    features: ['Message-in-a-bottle opening', 'A letter that unrolls', 'Sunset that turns to night as guests scroll', 'Swaying palm silhouettes', 'Glittering sea & rising moon', 'Story as airmail postcards with stamps', 'Photos in sunset arches', 'Film in a brass porthole', 'Sailing route between venues', 'The day timed by the sun', 'Sea-glass dress-code palette', 'RSVP written in the sand', 'Wishes cast out in bottles', 'No photos needed'],
    preview: '/previews/isla.jpg',
    sample: islaSample,
  },
  {
    slug: 'enchanted-eighteenth',
    name: 'The Enchanted Eighteenth',
    layout: 'debut',
    tagline: 'A fairytale in flight: a butterfly debut invitation',
    description:
      'A debut told as a living fairytale book. A golden butterfly traces itself into being, a wax seal breaks into gold dust, and the story opens in four acts: the girl behind the fairytale, her flight from little wings to endless skies, the night itself, with all seven debut traditions as enchanted treasures (roses that bloom, candles you light, balloons you release, envelopes you open, glasses that catch the light), and a sunrise finale. A luminous butterfly companion guides guests the whole way.',
    tags: ['Debut', 'Luxe', 'Romantic'],
    swatches: ['#F8F3FF', '#B5A0D9', '#D4B886', '#211A38'],
    features: ['Butterfly loading sequence', 'Break-the-seal envelope that unfolds into the invitation', 'Every participant’s name on the page', 'Moonlit castle scene with parallax depth', 'The girl behind the fairytale', 'Metamorphosis timeline with a butterfly flight path', 'Editorial date & countdown', 'Seven treasures chapter selector', 'A dance card for the 18 Roses', '18 Roses, White Roses, Candles, Balloons, Blue Bills, Bills & Toasts', 'Personal “Rose No. 08” greetings', 'Program under the stars', 'Hand-drawn illustration, no photos needed', 'Venue with map & directions', 'Silk-ribbon dress code', 'Butterfly wish tree', 'Four-step RSVP', 'Sunrise finale'],
    preview: '/previews/enchanted-eighteenth.jpg',
    sample: enchantedEighteenthSample,
  },
  {
    slug: 'metamorphosis',
    name: 'Metamorphosis',
    layout: 'metamorphosis',
    tagline: 'A modern debut told as a butterfly’s becoming',
    description:
      'A contemporary fairytale in daylight and iridescent Morpho blue. Guests tilt a holographic invitation pass that splits into wings, then scroll to watch a chrysalis crack open and a butterfly unfold into her name. Her story is drawn as a naturalist’s specimen, her years glide past sideways, the countdown rolls like an odometer, and all seven debut traditions become “The Eighteen”: a living grid of butterflies, one for every guest who takes part. With an hour-by-hour program, a drawn route to the venue, a palette that blooms into a flower of wings, wishes released as butterflies, and an RSVP that ends in a burst of wings.',
    tags: ['Debut', 'Modern', 'Playful'],
    swatches: ['#F3F1F6', '#2F4BFF', '#5CE1FF', '#191326'],
    features: ['Holographic invitation pass that tilts and opens into wings', 'Scroll-scrubbed metamorphosis: chrysalis to butterfly to her name', 'Her story as a butterfly specimen diagram', 'Years that glide sideways as you scroll', 'Odometer countdown', '“The Eighteen”: every tradition as a grid of butterflies', 'Personal “You are Rose No. 08” highlights', 'Hour-by-hour program clock', 'Drawn route to the venue, map on demand', 'Palette as a flower of wings', 'Wishes released as butterflies', 'RSVP with a burst of wings', 'Butterfly cursor on desktop', 'No photos needed'],
    preview: '/previews/metamorphosis.jpg',
    sample: metamorphosisSample,
  },
  {
    slug: 'kislap',
    name: 'Kislap',
    layout: 'kislap',
    tagline: 'A photobooth that prints your invitation',
    description:
      'Guests step into a photobooth. The curtain opens, the countdown ticks 3, 2, 1, the flash pops and your invitation prints out as a photo strip. A playful, glossy design for couples and celebrants who want a first impression people screenshot and share.',
    tags: ['Playful', 'Modern', 'Debut'],
    swatches: ['#C81E3A', '#FFE9A3', '#A9D3F5', '#1B1719'],
    features: ['Photobooth curtain opening and a printed photo strip', 'Digicam countdown and thermal-paper tickets', 'Contact sheet story, pile of prints and a film in a viewfinder', 'Guests can make their own photo strip as their RSVP', 'Wedding, debut and birthday versions in Taglish or English', 'Three colorways'],
    preview: '/previews/kislap.jpg',
    sample: kislapSample,
  },
  {
    slug: 'hiyawan',
    name: 'Hiyawan',
    layout: 'hiyawan',
    tagline: 'Your day, the main event',
    description:
      'The celebration as a sold-out concert, and you are the headliner. Guests tear a foil ticket to enter, a crowd of light sticks switches on and the LED wall spells your name. Then the story is a tour poster, the countdown a stage monitor, the entourage a festival lineup, and every guest who says yes gets a light stick that joins the crowd, and can turn their phone into one. For weddings, debuts and birthdays.',
    tags: ['Playful', 'Modern', 'Debut'],
    swatches: ['#0B0C10', '#FF4F3A', '#D6FF3D', '#6FE3FF'],
    features: ['Tear-the-ticket opening on a foil concert ticket', 'A crowd of light sticks that switches on, back to front', 'Your name on an LED wall, under slow stage beams', 'Wedding, debut and birthday tours in Taglish or English', 'Backstage passes, a setlist, a lineup poster and a merch booth', 'Guests pick a light stick and topper, join the crowd, and get a shareable ticket', 'Three colorways: Coral, Bughaw and Rosas'],
    preview: '/previews/hiyawan.jpg',
    sample: hiyawanSample,
  },
  {
    slug: 'alitaptap',
    name: 'Alitaptap',
    layout: 'alitaptap',
    tagline: 'A forest that lights the way to your day',
    description:
      'An enchanted Philippine forest at night, woken by your guest. They politely ask permission (tabi-tabi po), free a firefly from a jar, and that same firefly writes your names in light and guides them through the whole invitation. Quiet, warm and a little mischievous. For weddings, debuts and birthdays.',
    tags: ['Night', 'Romantic', 'Debut'],
    swatches: ['#06201E', '#1F5A4A', '#F3EBD3', '#E6F27A'],
    features: ['Ask the forest for permission, then free a firefly from a jar', 'The firefly writes your names in light and guides guests from section to section', 'A moon that grows toward the day, a story on river stones, photos in water drops', 'Two lit bahay kubo for ceremony and reception, with directions', 'RSVP across a river: each yes sends the guest’s own firefly across, with a shareable card', 'Wishes become floating lanterns; hidden creatures unlock a secret note', 'Wedding, debut and birthday modes in Taglish or English, three colorways'],
    preview: '/previews/alitaptap.jpg',
    sample: alitaptapSample,
  },
  {
    slug: 'saya',
    name: 'Saya',
    layout: 'saya',
    tagline: 'A gown that blooms with everyone you love',
    description:
      'A debut where the whole invitation is one enormous gown made of flowers. A peony bud tied with a cherry ribbon blooms open to reveal the debutante, the petals turn out to be her skirt, and the page follows its train all the way down. Every guest who replies sews one flower onto the gown. Romantic and floral, but fresh, bold and styled like a fashion magazine.',
    tags: ['Floral', 'Modern', 'Debut'],
    swatches: ['#F6A9BE', '#FFE3E8', '#C9D9A3', '#B9152F'],
    features: ['Pull the cherry ribbon, hold to bloom a giant peony into a gown', 'The page is one continuous floral train from hero to footer', 'Eighteen buttons that fasten as the date gets closer', 'The 18 Roses, Candles and more as ruffles of unique flowers', 'Guests sew their own flower onto the gown when they reply, and get a share card', 'Four colorways in Taglish or English'],
    preview: '/previews/saya.jpg',
    sample: sayaSample,
  },
  {
    slug: 'anghel',
    name: 'Munting Anghel',
    layout: 'anghel',
    tagline: 'A nursery-soft christening, with your baby on every page',
    description:
      'A christening invitation that feels like a nursery. A sleeping baby lies under a blanket beneath a turning mobile of stars; guests tap the blanket, the baby wakes, the clouds part and the baby\u2019s name tumbles in on alphabet blocks. Then the baby\u2019s portrait, a month-by-month photo album, little moments on a clothesline, a count of sleeps, the church and the party, parents and godparents, and a reply that sends a balloon up. Warm, round and very cute, for christenings and baptisms.',
    tags: ['Christening', 'Playful', 'Cute'],
    swatches: ['#FFF6E8', '#FFD98A', '#FFB99A', '#BFE0F5'],
    features: ['Tap the blanket to wake the baby and part the clouds', 'The baby\u2019s name on tumbling alphabet blocks', 'A big portrait in a stitched frame', 'Month-by-month photo album you swipe, with tap-to-enlarge', 'Little moments hung on a clothesline', 'A countdown in sleeps, on clouds', 'Church and party cards, godparents as stars', 'RSVP that lets a balloon float up', 'Wishes hung as stars on the mobile', 'Lullaby music box', 'Three colorways in Taglish or English'],
    preview: '/previews/anghel.jpg',
    sample: anghelSample,
  },
];

export const DEFAULT_TEMPLATE = TEMPLATES[0];

export const findTemplate = (slug: string) => TEMPLATES.find((t) => t.slug === slug);

/** Every style tag used, in a stable order, for the gallery filters. */
export const TEMPLATE_TAGS = Array.from(new Set(TEMPLATES.flatMap((t) => t.tags)));
