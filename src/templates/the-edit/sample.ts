/**
 * "The Edit" — a fashion-magazine invitation. Sample content (FICTIONAL couple).
 * Story moments read as an interview: the title is the question, the text the answer.
 */
import { deepMerge } from '../../lib/merge';
import { asset } from '../../invitation/config/types';
import { enchantedGardenSample, type InvitationConfig } from '../enchanted-garden/sample';

export const theEditSample: InvitationConfig = deepMerge(enchantedGardenSample, {
  couple: {
    one: { first: 'Bea', full: 'Beatriz Anne Soriano' },
    two: { first: 'Nico', full: 'Nicolas Andre Velasco' },
    initials: ['B', 'N'],
  },
  wedding: {
    iso: '2027-03-20T16:00:00+08:00',
    weekday: 'Saturday',
    day: '20',
    month: 'March',
    year: '2027',
    short: '03.20.27',
    timeWords: '4 PM sharp (fashionably late is not a thing today)',
    venueShort: 'The Foundry',
    cityShort: 'Poblacion, Makati',
  },
  wording: {
    envelopeTitle: 'The Wedding Issue',
    envelopeHint: 'Open the issue',
    envelopeFor: 'Reserved copy for',
    together: 'Together with their families',
    invite: 'request the pleasure of your company at their wedding',
    swipeHint: 'Scroll to read',
    closing: 'No plus-ones from the paparazzi. Just you, us, and a very good playlist.',
    closingSignoff: 'xx,',
  },
  greeting: { line: 'This copy is reserved for {name}.' },
  intro: { poster: asset('/photos/walk.jpg') },
  story: {
    heading: 'The Interview',
    subheading: 'Five minutes with the couple of the season',
    moments: [
      {
        title: 'How did you two meet?',
        when: 'BEA',
        text: 'At a friend’s gallery opening in 2019. He was critiquing a painting very loudly. It was mine.',
        note: '“He apologised for a month.”',
        illustration: 'meet',
      },
      {
        title: 'Who said “I love you” first?',
        when: 'NICO',
        text: 'Me, by accident, at a Jollibee drive-thru. She made me say it again properly. In a restaurant. With cloth napkins.',
        note: '“Chickenjoy was involved.”',
        illustration: 'date',
      },
      {
        title: 'Tell us about the proposal.',
        when: 'BEA',
        text: 'He printed a fake magazine with me on the cover. Page 12: “Will you marry me?” I said yes before I finished reading.',
        note: '“Hence, this invitation.”',
        illustration: 'proposal',
      },
      {
        title: 'What are you most excited for?',
        when: 'NICO',
        text: 'Seeing everyone we love in one room — and the dessert table. Mostly everyone. Partly the dessert table.',
        note: '“Equal parts, honestly.”',
        illustration: 'forever',
      },
    ],
    collage: [
      { caption: 'Off-duty, Poblacion', illustration: 'meet', photo: asset('/photos/gaze.jpg') },
      { caption: 'Golden hour, Batangas', illustration: 'date', photo: asset('/photos/field.jpg') },
    ],
  },
  details: {
    heading: 'Where & When',
    ceremony: {
      label: 'The Ceremony',
      date: 'Saturday, March 20, 2027',
      time: '4:00 PM',
      name: 'The Foundry',
      address: ['Gallery Hall, 5th Avenue, Poblacion', 'Makati City'],
      mapsUrl: '',
    },
    reception: {
      label: 'The Party',
      date: 'Saturday, March 20, 2027',
      time: '6:00 PM – late',
      name: 'The Foundry Rooftop',
      address: ['5th Avenue, Poblacion', 'Makati City'],
      mapsUrl: '',
    },
    directionsLabel: 'Get directions',
  },
  entourage: {
    heading: 'Credits',
    parents: {
      oneLabel: 'Parents of the Bride',
      one: ['Mr. Arnel Soriano', 'Mrs. Pilar Soriano'],
      twoLabel: 'Parents of the Groom',
      two: ['Mr. Dante Velasco', 'Mrs. Joanna Velasco'],
    },
    honor: { oneLabel: 'Maid of Honor', one: 'Ms. Kaye Soriano', twoLabel: 'Best Man', two: 'Mr. Gio Velasco' },
    attendants: {
      oneLabel: 'Bridesmaids',
      one: ['Ms. Tin Alvarez', 'Ms. Pia Robles', 'Ms. Jen Co', 'Ms. Abi Manalo'],
      twoLabel: 'Groomsmen',
      two: ['Mr. Iñigo Reyes', 'Mr. Bryce Tan', 'Mr. Enzo Morales', 'Mr. Jun Dela Rosa'],
    },
    principalSponsorsLabel: 'Principal Sponsors',
    principalSponsors: [
      ['Mr. Raymund Go', 'Mrs. Cecile Go'],
      ['Atty. Ben Salonga', 'Atty. Mia Salonga'],
      ['Mr. Oscar Lacson', 'Mrs. Nena Lacson'],
      ['Dr. Paul Yap', 'Dra. Ivy Yap'],
    ],
    secondarySponsors: [
      { role: 'Candle', names: ['Mr. Migs Soriano', 'Ms. Dani Velasco'] },
      { role: 'Veil', names: ['Mr. Rob Alvarez', 'Ms. Lia Alvarez'] },
      { role: 'Cord', names: ['Mr. Ken Co', 'Ms. Sam Co'] },
    ],
  },
  dressCode: {
    heading: 'What to Wear',
    style: 'Black & white — with one red accent',
    ladies: { label: 'Her', text: 'A black or white silhouette you love, plus one red thing: a lip, a bag, a shoe.' },
    gentlemen: { label: 'Him', text: 'Black suit or barong, white shirt. Red socks, pocket square or tie — your call.' },
    paletteLabel: 'The palette',
    palette: [
      { name: 'Ink', hex: '#111111' },
      { name: 'Bone', hex: '#F1EDE4' },
      { name: 'Vermilion', hex: '#D9432B' },
      { name: 'Charcoal', hex: '#3A3A3A' },
      { name: 'Stone', hex: '#B9B2A6' },
    ],
    avoidLabel: 'Not this season',
    avoid: [
      { name: 'Full white gown', hex: '#FFFFFF' },
      { name: 'Pastels', hex: '#F4C6D7' },
    ],
    note: 'An all-white look is the bride’s. Everything else, go wild (in black and white).',
  },
  rsvp: {
    heading: 'Reply Card',
    deadline: 'February 1, 2027',
    acceptLabel: 'Wouldn’t miss it',
    declineLabel: 'Sadly, can’t',
    submitLabel: 'Send reply',
    thankYouAccept: 'You’re on the list. See you on the rooftop.',
    thankYouDecline: 'We’ll save you a slice of cake in spirit.',
    alreadyReplied: 'Your reply is already in — thank you!',
  },
  music: { title: 'Golden Hour (Edit)', artist: 'for B & N' },
  calendar: {
    heading: 'Save the date',
    eventTitle: 'Bea & Nico — The Wedding',
    endIso: '2027-03-20T23:59:00+08:00',
    location: 'The Foundry, 5th Avenue, Poblacion, Makati City',
    description: 'Ceremony 4:00 PM at the Gallery Hall; party 6:00 PM on the rooftop. Dress code: black & white with one red accent.',
    addLabel: 'Add to calendar',
  },
  weddingDay: {
    greeting: 'It’s today.',
    sub: 'The issue is live. So are we.',
    scheduleHeading: 'Running order',
    schedule: [
      { time: '3:30 PM', title: 'Doors', note: 'Gallery Hall' },
      { time: '4:00 PM', title: 'Ceremony' },
      { time: '5:00 PM', title: 'Portraits & cocktails' },
      { time: '6:00 PM', title: 'Dinner', note: 'Rooftop' },
      { time: '8:30 PM', title: 'DJ set' },
    ],
  },
  thankYou: {
    envelopeTitle: 'The Thank-You Issue',
    heading: 'Thank you',
    message: 'Best. Night. Ever. Thank you for showing up, dressing up and dancing it out with us.',
  },
  guestbook: {
    heading: 'Letters to the Editor',
    sub: 'Your notes, published in our private edition',
    placeholder: 'Dear Bea & Nico…',
    shareLabel: 'Bea & Nico may feature my letter at the party',
    privacyNote: 'Only Bea & Nico read the letters.',
    submitLabel: 'Submit letter',
    thanks: 'Received by the editors — thank you!',
  },
  theme: {
    colors: { ivory: '#F1EDE4', champagne: '#E4DED2', sage: '#B9B2A6', rose: '#D9432B', gold: '#D9432B', olive: '#111111', ink: '#111111' },
    wax: ['#E0563E', '#D9432B', '#9C2C1A'],
  },
});
