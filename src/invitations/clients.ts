/**
 * Invitations prepared by the Kumbida team and shipped with the site, for
 * customers whose invitation isn't in the database yet. `/i/<slug>` always
 * looks in the database first; these are only used when it has nothing.
 *
 * They run in demonstration mode (replies stay on the guest's device), so
 * publish the customer's invitation from the admin before guests reply.
 * Each one also needs a share page in share-pages.json for its link preview.
 */
export interface ClientInvitation {
  /** template slug from the registry */
  template: string;
  /** merged over the template's sample */
  config: Record<string, unknown>;
}

export const CLIENTS: Record<string, ClientInvitation> = {
  generose: {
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
      music: { artist: 'for Generose' },
      calendar: {
        eventTitle: 'Generose’s Debut',
        endIso: '2027-01-04T22:00:00+08:00',
        location: 'The Avenue Event Center, Lelemaan, Manaoag, Pangasinan',
        description: 'The Enchanted Eighteenth — Generose’s debut, 5:00 PM at The Avenue Event Center, Manaoag.',
      },
      guestbook: {
        shareLabel: 'Generose may read my wish aloud or show it at the debut',
        privacyNote: 'Wishes are private to Generose and her family unless you allow sharing.',
      },
      debut: {
        // only what we know about her night; the rest is added as she sends it
        hidden: ['intro', 'timeline', 'treasures', 'roses', 'whiteRoses', 'candles', 'balloons', 'blueBills', 'bills', 'toasts', 'program', 'film'],
        celebrant: { nickname: '', birthday: '', signature: 'Generose', message: '', quote: '', quoteBy: '', interests: [], dreams: '', intro: '' },
        event: { arrival: '' },
        venue: { hall: 'The Avenue Event Center', arrival: '' },
        dress: { reminders: [] },
      },
    },
  },
};
