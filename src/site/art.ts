/**
 * Illustrations that live in public/site/<name>.webp.
 * A slot only renders once its name is listed in READY, so a missing file
 * never costs a request or shows a broken image.
 */
export type ArtName =
  | 'hero-left'
  | 'hero-right'
  | 'meaning-seal'
  | 'steps-flatlay'
  | 'feature-seal'
  | 'feature-film'
  | 'feature-qr'
  | 'feature-phone'
  | 'cta-florals'
  | 'login-envelope';

export const READY = new Set<ArtName>([
  'hero-left',
  'hero-right',
  'meaning-seal',
  'steps-flatlay',
  'feature-seal',
  'feature-film',
  'feature-qr',
  'feature-phone',
  'cta-florals',
  'login-envelope',
]);
