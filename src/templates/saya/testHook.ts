/** Development only (vite dev server): lets browser tests push awkward data in. Nothing here ships in the build. */
export interface SayaTest {
  sendMode?: 'fail' | 'slow';
  sewMode?: 'fail';
  rsvpClosed?: boolean;
  replies?: number;
  noPhotos?: boolean;
  sets?: number;
  photos?: number;
}
declare global {
  interface Window {
    __SAYA_TEST__?: SayaTest;
  }
}
export const testFlags = (): SayaTest => (import.meta.env.DEV && typeof window !== 'undefined' ? window.__SAYA_TEST__ ?? {} : {});
