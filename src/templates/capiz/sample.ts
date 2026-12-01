/**
 * "Capiz" — a Filipino heritage invitation. Sample content (FICTIONAL couple).
 * Same content shape as every template, so the builder works the same way.
 */
import { deepMerge } from '../../lib/merge';
import { asset } from '../../invitation/config/types';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export const capizSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Isabela', full: 'Maria Isabela Concepcion Salcedo' },
    two: { first: 'Rafael', full: 'Rafael Jose Mercado Ilagan' },
    initials: ['I', 'R'],
  },
  wedding: {
    iso: '2027-01-23T10:00:00+08:00',
    weekday: 'Sabado',
    day: '23',
    month: 'Enero',
    year: '2027',
    short: '23 · 01 · 2027',
    timeWords: 'alas-diyes ng umaga · ten o’clock in the morning',
    venueShort: 'Parroquia de Santa Lucia',
    cityShort: 'Taal, Batangas',
  },
  wording: {
    envelopeTitle: 'Isabela at Rafael',
    envelopeHint: 'Tap the window to open',
    envelopeFor: 'Para kay',
    together: 'Sa biyaya ng Diyos at sa basbas ng aming mga magulang',
    invite: 'kayo po ay malugod naming inaanyayahan sa aming pag-iisang dibdib',
    swipeHint: 'Swipe to slide the panels',
    closing: 'Ang inyong presensya ang pinakamagandang regalo. Your presence is the most beautiful gift.',
    closingSignoff: 'Nagmamahal,',
  },
  greeting: { line: 'Mahal naming {name}, kayo po ay aming hinihintay.' },
  story: {
    heading: 'Ang Aming Kuwento',
    subheading: 'our story, told the old way',
    moments: [
      {
        title: 'Unang Pagkikita',
        when: 'Pista ng Taal, 2018',
        text: 'Two strangers sheltering from the rain under the same capiz window during the town fiesta.',
        note: 'the first meeting',
        illustration: 'meet',
      },
      {
        title: 'Harana',
        when: 'February 2019',
        text: 'He sang “Dahil Sa Iyo” off-key under her lola’s window. Lola approved first.',
        note: 'the serenade',
        illustration: 'date',
      },
      {
        title: 'Pamamanhikan',
        when: 'June 2026',
        text: 'Both families around one long table — adobo, laughter, and a yes from Papa.',
        note: 'the families meet',
        illustration: 'proposal',
      },
      {
        title: 'Habambuhay',
        when: 'Enero 2027',
        text: 'Under the same old church bells, we begin forever.',
        note: 'forever',
        illustration: 'forever',
      },
    ],
    collage: [
      { caption: 'ang unang ngiti', illustration: 'meet', photo: asset('/photos/smile.jpg') },
      { caption: 'sa piling mo', illustration: 'date', photo: asset('/photos/together.jpg') },
    ],
  },
  details: {
    heading: 'Ang Pagdiriwang',
    ceremony: {
      label: 'Banal na Misa',
      date: 'Sabado, 23 Enero 2027',
      time: '10:00 ng umaga',
      name: 'Parroquia de Santa Lucia',
      address: ['Calle Real, Poblacion', 'Taal, Batangas'],
      mapsUrl: '',
    },
    reception: {
      label: 'Salu-salo',
      date: 'Sabado, 23 Enero 2027',
      time: '12:30 ng tanghali',
      name: 'Casa Ilustrada',
      address: ['Calle Agoncillo, Poblacion', 'Taal, Batangas'],
      mapsUrl: '',
    },
    directionsLabel: 'Tingnan sa mapa',
  },
  entourage: {
    heading: 'Ang Abay',
    parents: {
      oneLabel: 'Mga Magulang ng Babae',
      one: ['G. Ernesto C. Salcedo', 'Gng. Remedios M. Salcedo'],
      twoLabel: 'Mga Magulang ng Lalaki',
      two: ['G. Leandro A. Ilagan', 'Gng. Corazon M. Ilagan'],
    },
    honor: { oneLabel: 'Abay na Babae', one: 'Bb. Katrina Salcedo', twoLabel: 'Abay na Lalaki', two: 'G. Joaquin Ilagan' },
    attendants: {
      oneLabel: 'Mga Dalaga',
      one: ['Bb. Clarisse Endaya', 'Bb. Jasmin Macaraig', 'Bb. Alyssa Panganiban'],
      twoLabel: 'Mga Binata',
      two: ['G. Paolo Aguila', 'G. Lance Marasigan', 'G. Diego Atienza'],
    },
    principalSponsorsLabel: 'Mga Ninong at Ninang',
    principalSponsors: [
      ['G. Teodoro Villanueva', 'Gng. Felicidad Villanueva'],
      ['Kgg. Arturo Mendoza', 'Gng. Natividad Mendoza'],
      ['Dr. Ramon Castillo', 'Dra. Lourdes Castillo'],
      ['G. Benigno Reyes', 'Gng. Esperanza Reyes'],
    ],
    secondarySponsorsLabel: 'Mga Pangalawang Ninong at Ninang',
    secondarySponsors: [
      { role: 'Kandila', names: ['G. Andres Salcedo', 'Bb. Mika Ilagan'] },
      { role: 'Belo', names: ['G. Rico Atienza', 'Bb. Tess Atienza'] },
      { role: 'Lubid', names: ['G. Noel Endaya', 'Bb. Grace Endaya'] },
      { role: 'Arras', names: ['G. Joel Macaraig'] },
    ],
  },
  dressCode: {
    heading: 'Kasuotan',
    style: 'Filipiniana',
    ladies: { label: 'Kababaihan', text: 'Filipiniana, baro’t saya or a modern terno with butterfly sleeves.' },
    gentlemen: { label: 'Kalalakihan', text: 'Barong Tagalog in piña or jusi, with dark trousers.' },
    paletteLabel: 'Mga kulay',
    palette: [
      { name: 'Piña', hex: '#EFE4CC' },
      { name: 'Narra', hex: '#8A5A3B' },
      { name: 'Capiz', hex: '#DCD3C3' },
      { name: 'Banig', hex: '#4F6B4F' },
      { name: 'Gumamela', hex: '#B5524A' },
    ],
    avoidLabel: 'Iwasan po',
    avoid: [
      { name: 'Puti', hex: '#FFFFFF' },
      { name: 'Itim', hex: '#111111' },
    ],
    note: 'Puti po ay para lamang sa ikakasal. White is reserved for the bride.',
  },
  rsvp: {
    heading: 'Inaasahan Namin Kayo',
    deadline: '15 Disyembre 2026',
    acceptLabel: 'Dadalo po',
    declineLabel: 'Hindi makadadalo',
    submitLabel: 'Ipadala',
    thankYouAccept: 'Maraming salamat po! Your seat at our table is ready.',
    thankYouDecline: 'Salamat po sa pagpapaalam. You will be missed.',
    alreadyReplied: 'Natanggap na po namin ang inyong tugon. Salamat!',
  },
  music: { title: 'Dahil Sa Iyo', artist: 'harana for I & R' },
  calendar: {
    heading: 'Itala ang Petsa',
    eventTitle: 'Kasal nina Isabela at Rafael',
    endIso: '2027-01-23T17:00:00+08:00',
    location: 'Parroquia de Santa Lucia, Calle Real, Poblacion, Taal, Batangas',
    description: 'Banal na Misa 10:00 AM, salu-salo 12:30 PM sa Casa Ilustrada. Filipiniana attire.',
    addLabel: 'Idagdag sa kalendaryo',
  },
  weddingDay: {
    greeting: 'Ngayon na ang araw!',
    sub: 'Maraming salamat sa inyong pagdating.',
    scheduleHeading: 'Ang Programa',
    schedule: [
      { time: '9:30 AM', title: 'Pagdating ng mga panauhin', note: 'Parroquia de Santa Lucia' },
      { time: '10:00 AM', title: 'Banal na Misa' },
      { time: '11:30 AM', title: 'Larawan sa simbahan' },
      { time: '12:30 PM', title: 'Salu-salo', note: 'Casa Ilustrada' },
      { time: '2:30 PM', title: 'Sayaw at kasiyahan' },
    ],
  },
  thankYou: {
    envelopeTitle: 'Maraming Salamat',
    heading: 'Maraming Salamat',
    message: 'Salamat sa pagmamahal, sa dasal, at sa pagiging bahagi ng aming kuwento.',
  },
  guestbook: {
    heading: 'Mga Mensahe',
    sub: 'Mag-iwan ng mensahe o payo para sa amin',
    placeholder: 'Isulat ang inyong pagbati, dasal o payo…',
    shareLabel: 'Isabela & Rafael may share my message at the reception',
    privacyNote: 'Only Isabela & Rafael can read these messages.',
    submitLabel: 'Ipadala ang mensahe',
    thanks: 'Salamat po! Your message is safe with us.',
  },
  theme: {
    colors: { ivory: '#F6F0E4', champagne: '#EDE6DA', sage: '#4F6B4F', rose: '#C98B7A', gold: '#B08D57', olive: '#5B3A24', ink: '#3B2A1E' },
    wax: ['#A56A47', '#7A4A30', '#4E2E1C'],
  },
});
