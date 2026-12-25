/**
 * Development only (vite dev server): lets the browser tests push awkward data into the invitation,
 * e.g. 60 people, 30 photos, a very long name, or a failing send. Nothing here ships in the build.
 */
import { H, inv } from './config';

export interface HiyawanTest {
  people?: number;
  photos?: number;
  noPhotos?: boolean;
  sendMode?: 'fail' | 'slow';
  rsvpClosed?: boolean;
  noSetlist?: boolean;
}
declare global {
  interface Window {
    __HIYAWAN_TEST__?: HiyawanTest;
  }
}

export const testFlags = (): HiyawanTest => (import.meta.env.DEV && typeof window !== 'undefined' ? window.__HIYAWAN_TEST__ ?? {} : {});

export function applyTestData() {
  const t = testFlags();
  const x = inv as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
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
  if (t.people) H.people = Array.from({ length: t.people }, (_, i) => ({ name: i % 7 === 0 ? 'Engr. Maria Concepcion de los Santos-Villanueva y Aquino' : `Guest Number ${i + 1}`, role: 'Friend', tier: (i < 4 ? 1 : i < 16 ? 2 : 3) as 1 | 2 | 3 }));
  if (t.rsvpClosed) H.rsvpClosed = true;
  if (t.noSetlist) {
    H.setlist = [];
    x.weddingDay.schedule = [];
  }
}
