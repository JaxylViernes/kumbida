/**
 * Catalog data for the storefront. Prices come from the database (edited in the
 * admin); the fallbacks below match the seed so the site still renders offline.
 */
import { useEffect, useState } from 'react';
import { select } from '../lib/rest';

export interface Package {
  slug: string;
  name: string;
  description: string | null;
  price: number;
  /** the crossed-out "was" price while a sale is on */
  compare_price?: number | null;
  features: string[];
  revision_limit: number;
  includes_video: boolean;
  includes_guestbook: boolean;
}

export interface Addon {
  slug: string;
  name: string;
  description: string | null;
  price: number;
}

const FALLBACK_PACKAGES: Package[] = [
  {
    slug: 'essential',
    name: 'Essential',
    description: 'Everything you need to invite and collect RSVPs.',
    price: 749,
    compare_price: 1499,
    features: ['Live invitation link', 'RSVP tracking', 'Personal guest links', 'Save-the-date calendar', '1 revision after publishing'],
    revision_limit: 1,
    includes_video: false,
    includes_guestbook: false,
  },
  {
    slug: 'premium',
    name: 'Premium',
    description: 'Our most loved package: your story, photos and guestbook.',
    price: 1249,
    compare_price: 2499,
    features: ['Everything in Essential', 'Photo scrapbook & film strip', 'Digital guestbook', 'Background music', '3 revisions after publishing'],
    revision_limit: 3,
    includes_video: false,
    includes_guestbook: true,
  },
  {
    slug: 'luxe',
    name: 'Unli Edit',
    description: 'Edit as often as you like until your big day, plus the cinematic keepsake.',
    price: 2000,
    compare_price: 3999,
    features: ['Everything in Premium', 'Unlimited edits until the event', 'Cinematic intro video', 'Hidden secret notes', 'Wedding-day & thank-you modes'],
    revision_limit: 99,
    includes_video: true,
    includes_guestbook: true,
  },
  {
    slug: 'custom',
    name: 'Customized',
    description: 'A design made around your story, with our designer.',
    price: 3000,
    compare_price: 4999,
    features: ['Everything in Unli Edit', 'A layout customized for you', 'Your colors, wording and photos styled by our designer', 'Unlimited edits until the event'],
    revision_limit: 99,
    includes_video: true,
    includes_guestbook: true,
  },
];

const FALLBACK_ADDONS: Addon[] = [
  { slug: 'rush', name: 'Rush delivery', description: 'Published within 48 hours of your complete details.', price: 500 },
  { slug: 'extra-revision', name: 'Extra revision', description: 'One more round of changes after publishing.', price: 300 },
  { slug: 'qr-cards', name: 'Printable QR cards', description: 'Print-ready cards with a QR code to your invitation.', price: 400 },
  { slug: 'video-edit', name: 'Intro video editing', description: 'We edit your clips into a 10–20 second intro film.', price: 1200 },
];

/** The percentage off while a sale is on (the crossed-out price is higher than the price), else null. */
export const saleOff = (p: { price: number; compare_price?: number | null }) =>
  p.compare_price && p.compare_price > p.price ? Math.round((1 - p.price / p.compare_price) * 100) : null;

/** The package we highlight as most popular. */
export const FEATURED_PACKAGE = 'premium';

// one request per page load, shared by every component that asks
let catalog: Promise<{ packages: Package[]; addons: Addon[] }> | null = null;
function loadCatalog() {
  catalog ??= Promise.all([
    select<Package>('packages', 'select=*&active=eq.true&order=sort'),
    select<Addon>('addons', 'select=slug,name,description,price&active=eq.true&order=sort'),
  ])
    .then(([packages, addons]) => ({
      packages: packages.length ? packages.map((p) => ({ ...p, price: Number(p.price), compare_price: p.compare_price ? Number(p.compare_price) : null })) : FALLBACK_PACKAGES,
      addons: addons.length ? addons.map((a) => ({ ...a, price: Number(a.price) })) : FALLBACK_ADDONS,
    }))
    .catch(() => ({ packages: FALLBACK_PACKAGES, addons: FALLBACK_ADDONS }));
  return catalog;
}

export function useCatalog() {
  const [data, setData] = useState({ packages: FALLBACK_PACKAGES, addons: FALLBACK_ADDONS, loaded: false });
  useEffect(() => {
    let alive = true;
    loadCatalog().then((d) => alive && setData({ ...d, loaded: true }));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

export const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { maximumFractionDigits: 0 });

export const FAQS: { q: string; a: string }[] = [
  {
    q: 'What exactly do I get?',
    a: 'A private link (and QR code) to your own animated invitation. Guests open it on their phone, read your details, and RSVP right inside it. You see every reply in your dashboard as it comes in.',
  },
  {
    q: 'How long does it take?',
    a: 'Once your payment is verified and your details are complete, we review and publish within 3–5 days. Rush delivery publishes within 48 hours.',
  },
  {
    q: 'How do I pay?',
    a: 'Through GCash, Maya or bank transfer. Send the amount shown on your order, then upload a screenshot of the receipt. We verify it, usually within the day, and you’re notified.',
  },
  {
    q: 'Do I fill in the details myself?',
    a: 'Yes. A guided editor walks you through names, date, venues, story, photos, entourage and dress code, with a live preview as you type. Our team then checks everything and polishes it before it goes live.',
  },
  {
    q: 'Can I change things after it’s published?',
    a: 'Yes. Each package includes revisions after publishing (Unli Edit and Customized are unlimited until the event). Extra revisions can be added anytime.',
  },
  {
    q: 'Can each guest get a personal invitation?',
    a: 'Yes. Add your guest list and each guest gets their own link that greets them by name and knows how many seats are reserved for them.',
  },
  {
    q: 'Do my guests need to download anything?',
    a: 'No. It opens in any phone browser, including straight from Messenger, Viber and Instagram. No app and no sign-up.',
  },
  {
    q: 'Can I use my own music, photos and video?',
    a: 'Yes. Upload your photos and song. The Luxe package includes a cinematic intro video, and we can edit your clips into one for you.',
  },
  {
    q: 'Is it only for weddings?',
    a: 'No. We make wedding and debut invitations today, with christenings and anniversaries on the way. Message us if you need one sooner.',
  },
];

/** How it works, in four steps (used on home and the how-it-works page). */
export const STEPS: { title: string; body: string }[] = [
  { title: 'Choose a design', body: 'Browse the collection and open any live demo to see exactly what your guests will see.' },
  { title: 'Order & pay', body: 'Pick a package, then pay by GCash, Maya or bank transfer and upload your receipt.' },
  { title: 'Add your details', body: 'Fill in a guided editor with a live preview: names, venues, story, photos and more.' },
  { title: 'Share & track', body: 'We polish and publish. Share your link, and watch RSVPs and wishes arrive in your dashboard.' },
];
