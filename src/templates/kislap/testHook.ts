/**
 * Development only (vite dev server): lets the browser tests push awkward data into the invitation,
 * e.g. 60 people, 30 photos, a very long name, or a failing upload. Nothing here ships in the build.
 */
import { invitation as inv } from '../../invitation/kit';

export interface KislapTest {
  people?: number;
  photos?: number;
  longName?: boolean;
  oneWord?: boolean;
  noPhotos?: boolean;
  sendMode?: 'fail' | 'slow';
  rsvpClosed?: boolean;
}
declare global {
  interface Window {
    __KISLAP_TEST__?: KislapTest;
  }
}

export const testFlags = (): KislapTest => (import.meta.env.DEV && typeof window !== 'undefined' ? window.__KISLAP_TEST__ ?? {} : {});

export function applyTestData() {
  const t = testFlags();
  const x = inv as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (t.longName) {
    x.couple.one.first = 'Maria Cristina Esperanza';
    x.couple.two.first = 'Juan Carlos Bartolomé-Villanueva';
  }
  if (t.oneWord) {
    x.couple.one.first = 'Yanna';
    x.couple.two.first = '';
  }
  if (t.photos) {
    const photos = ['/photos/together.jpg', '/photos/smile.jpg', '/photos/gaze.jpg', '/photos/walk.jpg', '/photos/sunset.jpg', '/photos/field.jpg'];
    x.story.collage = Array.from({ length: t.photos }, (_, i) => ({ caption: `Kuha ${i + 1}`, illustration: 'meet', photo: `${photos[i % 6]}?n=${i}` }));
    x.story.film = [];
  }
  if (t.noPhotos) {
    x.story.collage = [];
    x.story.film = [];
    x.story.moments = x.story.moments.map((m: Record<string, unknown>) => ({ ...m, photo: undefined }));
  }
}

export function patchConfig<T extends { people: { name: string; role?: string }[]; rsvpClosed: boolean }>(k: T): T {
  const t = testFlags();
  if (t.people) k.people = Array.from({ length: t.people }, (_, i) => ({ name: i % 7 === 0 ? 'Engr. Maria Concepcion de los Santos-Villanueva y Aquino' : `Guest Number ${i + 1}`, role: i % 3 ? 'Bridesmaid' : 'Principal Sponsor' }));
  if (t.rsvpClosed) k.rsvpClosed = true;
  return k;
}
