import { deepMerge } from '../lib/merge';
/**
 * Invitations prepared by the Kumbida team and shipped with the site, for
 * customers whose invitation isn't in the database yet. `/i/<slug>` always
 * looks in the database first; these are only used when it has nothing.
 *
 * They run in demonstration mode (replies stay on the guest's device), so
 * publish the customer's invitation from the admin before guests reply.
 * Each one also needs a share page in share-pages.json for its link preview.
 */
import { enchantedEighteenthSample, type TraditionId } from '../templates/enchanted-eighteenth/sample';

/**
 * The seven debut traditions filled with the names the family sent, in their
 * order. A missing name keeps its place as "To be announced".
 */
const withNames = (names: Partial<Record<TraditionId, string[]>>, titles: Partial<Record<TraditionId, string>> = {}, count = 18) =>
  enchantedEighteenthSample.debut.traditions.map((t) => {
    const list = names[t.id] ?? [];
    return {
      ...t,
      title: titles[t.id] ?? t.title,
      participants: Array.from({ length: Math.max(count, list.length) }, (_, i) =>
        list[i]?.trim() ? { id: `${t.id}-${i + 1}`, name: list[i].trim() } : { id: `${t.id}-${i + 1}`, name: 'To be announced', pending: true },
      ),
    };
  });

const GENEROSE: Record<TraditionId, string[]> = {
  roses: [
    'Kuya Japs Gamay',
    'Mark Jayson De Vera',
    'Harley Geronimo',
    'Marc Lawrence Vencilao',
    'Ejay Boy Guadiz',
    'Jayzer Guadiz',
    'Ian Guadiz',
    'Jeffrey Guadiz',
    'John Merick Pagador',
    'Roger Guadiz',
    'Owel Guadiz',
    'Pfizer Sison',
    'Bernard Calachan',
    'Pablo Geronimo',
    'Rickson Gamay',
    'Daddy Remegio Guadiz',
    'Lolo Rodolfo Gamay',
    'Papa Rodolfo Gamay Jr.',
  ],
  whiteRoses: [
    'Harold Geronimo',
    'Joshua Guadiz',
    'Andrie Guadiz',
    'Remeyo Guadiz',
    'Rainer Aquino',
    'Julius Pagador',
    'Jc Aquino',
    'Tom Ivan Caasi',
    'Villanueva Aeron',
    'Joross Barrozo',
    'Gil Carlos C. Fernandez',
    'Clarence Lacson',
    'Carlos Bonecillon',
    'John Polo Cavero',
    'Menard Aquino',
    'Adrienne Surro',
    'Juanito Garcia',
    'Arjong Guadiz',
  ],
  candles: [
    'Genevive Guadiz',
    'Remeleh Guadiz',
    'Juliet Josephine Calachan',
    'Shainnea Guadiz',
    'Iscarlette Guadiz',
    'Jessica Guadiz',
    'Jamaica Guadiz',
    'Jenika Samson',
    'Jean Nicole Aquino',
    'Yuan Balolong',
    'Denise Balolong',
    'Carmelo Bautista',
    'Richelle Cababat',
    'Alexa Cereno',
    'Kimberly Barozzo',
    'Rellyrose Gamay Geronimo',
    'Lola Leyte Gamay',
    'Redalen Guadiz',
  ],
  balloons: [
    'Bernice Calachan',
    'Iya Guadiz',
    'Sav Guadiz',
    'Charmaine Guadiz',
    'Yana Guadiz',
    'Sean Guadiz',
    'Jadon Guadiz',
    'Zyzy Guadiz',
    'Kaela Guadiz',
    'Owen Guadiz',
    'Jacob Abella',
    'Jamarah Bia Abella',
    'Zayne Vencilao',
    'Sapphira Taylor Gavino',
    'Khiela Nicole Pagador',
    'Prince Benedict Pagador',
    'Chikito Guadiz',
    'Harleen Quinzel Pagador',
  ],
  blueBills: [
    'Ninong Pfizer Sison',
    'Irian Mark Soriano',
    'Avriylle April',
    'Melanie Guadiz',
    'Allana Fernandez',
    'Joanna Aquino',
    'Bernard Calachan',
    'Analyn Aquilan',
    'Sheryl Collado',
    'Verns Vencilao',
    'Marie Dela Cruz',
    'Jerome Glua and Mary Joy Gavino',
    'Onad Serrano',
    'Nikko Barrozo',
    'Norma Aquino',
    'Benjie Pagador',
    'Bernie Galaban',
    'John Merick Pagador',
  ],
  bills: [
    'Ruby Guadiz',
    'Rechelle Guadiz',
    'Rizzie Guadiz',
    'Rommel Guadiz',
    'Romnick Guadiz',
    'Rustom Guadiz',
    'Remeleh Guadiz',
    'Owel Guadiz',
    'Randy Guadiz',
    'Jocelyn Calachan',
    'Madam Aster Martinez',
    'Josefina Guadiz',
    'Remegio Guadiz',
    'Harold Abella',
    'Kuya Japs Gamay',
    'Mark Jayson De Vera',
    'Genevive Guadiz',
    'Redalen Guadiz',
  ],
  toasts: [
    'Joriel Llamido',
    'Rizie Kang Mabagos',
    'Allan Guadiz',
    'Normain James',
    'Shyje Kariwano',
    'Princess Laurino',
    'Elizabeth Briones',
    'Marco Baustista',
    'Cristaly Reyes Dulay',
    'Chaw Barrozo',
    'Jhomel Sansano',
    'Jedan De Guzman',
    'Maeka Aquino',
    'Jea Apilada',
    'John Carlo Serrano',
    'Ashley Sison',
    'Andre Tomayo',
    'Kendra Aquino',
  ],
};

export interface ClientInvitation {
  /** template slug from the registry */
  template: string;
  /** merged over the template's sample */
  config: Record<string, unknown>;
}

const GENEROSE_INVITE: ClientInvitation = {
    template: 'enchanted-eighteenth',
    config: {
      couple: {
        one: { first: 'Generose', full: 'Generose Guadiz Gamay' },
        two: { first: '', full: '' },
        initials: ['G', ''],
      },
      wedding: {
        iso: '2027-01-04T17:00:00+08:00',
        weekday: 'Monday',
        day: '4',
        month: 'January',
        year: '2027',
        short: '01 · 04 · 2027',
        timeWords: 'at five o’clock in the afternoon',
        venueShort: 'The Avenue Event Center',
        cityShort: 'Manaoag, Pangasinan',
      },
      details: {
        heading: 'Where the Magic Happens',
        ceremony: {
          label: 'The Venue',
          date: 'Monday, January 4, 2027',
          time: '5:00 in the afternoon',
          name: 'The Avenue Event Center',
          address: ['Lelemaan, Manaoag', 'Pangasinan'],
          mapsUrl: '',
        },
      },
      rsvp: { deadline: '' },
      // her song plays from the moment the wax seal is broken (the tap lets the browser start it)
      music: { src: '/music/generose.m4a', startOnOpen: true, title: 'Her debut song', artist: 'for Generose' },
      calendar: {
        eventTitle: 'Generose’s Debut',
        endIso: '2027-01-04T22:00:00+08:00',
        location: 'The Avenue Event Center, Lelemaan, Manaoag, Pangasinan',
        description: 'The Enchanted Eighteenth — Generose’s debut, 5:00 PM at The Avenue Event Center, Manaoag.',
      },
      guestbook: {
        shareLabel: 'Show my wish on Generose’s guest list page',
        privacyNote: 'Wishes are private to Generose and her family unless you tick the box above.',
      },
      debut: {
        // only what we know about her night; the rest is added as she sends it
        hidden: ['intro', 'timeline', 'program', 'film'],
        traditions: withNames(GENEROSE, { toasts: '18 Wine & Shots' }),
        celebrant: { nickname: '', birthday: '', signature: 'Generose', message: '', quote: '', quoteBy: '', interests: [], dreams: '', intro: '' },
        event: { arrival: '' },
        venue: { hall: 'The Avenue Event Center', arrival: '' },
        dress: {
          reserved: [
            { name: 'Pink', hex: '#E8A3C2' },
            { name: 'Purple', hex: '#8E6CC4' },
          ],
          reservedNote: 'Reserved for the debutante',
          reminders: [],
        },
      },
      dressCode: {
        style: 'Formal · Black & White',
        ladies: { label: 'Ladies', text: 'Long gowns or cocktail dresses in black or white.' },
        gentlemen: { label: 'Gentlemen', text: 'Suits or barong in black or white.' },
        palette: [
          { name: 'Black', hex: '#141414' },
          { name: 'White', hex: '#FBFAF6' },
        ],
        avoid: [],
        note: '',
      },
    },
};

/** For guests: the seal, her welcome, the night's card, then every name on one sheet of paper. */
const GENEROSE_GUESTS: ClientInvitation = {
  template: 'enchanted-eighteenth',
  config: deepMerge(GENEROSE_INVITE.config, {
    debut: {
      hidden: ['intro', 'interlude', 'timeline', 'treasures', 'roses', 'whiteRoses', 'candles', 'balloons', 'blueBills', 'bills', 'toasts',
        'board', 'program', 'film', 'venue', 'dress', 'wishes', 'rsvp', 'finale'],
      guestList: { show: true },
    },
  }),
};

/**
 * For Generose and her family only: who replied and the wishes guests shared.
 * Opens only with the secret key in the link (?k=…, the invitation's
 * preview_token in the database), so the address alone shows nothing.
 */
const GENEROSE_REPLIES: ClientInvitation = {
  template: 'enchanted-eighteenth',
  config: deepMerge(GENEROSE_INVITE.config, {
    debut: {
      hidden: ['intro', 'interlude', 'timeline', 'event', 'treasures', 'roses', 'whiteRoses', 'candles', 'balloons', 'blueBills', 'bills', 'toasts',
        'names', 'program', 'film', 'venue', 'dress', 'wishes', 'rsvp', 'finale'],
    },
    board: { from: 'generose' },
    music: { src: '' },
  }),
};

export const CLIENTS: Record<string, ClientInvitation> = {
  generose: GENEROSE_INVITE,
  'generose-guests': GENEROSE_GUESTS,
  'generose-replies': GENEROSE_REPLIES,
};
