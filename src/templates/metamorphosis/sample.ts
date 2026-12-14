/**
 * "Metamorphosis" — a modern butterfly debut invitation.
 *
 * It shares the debut content model with The Enchanted Eighteenth (couple.one
 * is the celebrant, everything debut-specific lives under `debut`), so the
 * builder, RSVP, guestbook and personal links work unchanged. Only the demo's
 * palette and a few hero lines differ. Sample content is fictional.
 */
import { deepMerge } from '../../lib/merge';
import { enchantedEighteenthSample, type DebutInvitation } from '../enchanted-eighteenth/sample';

export const metamorphosisSample: DebutInvitation = deepMerge(enchantedEighteenthSample, {
  theme: {
    colors: {
      ivory: '#F3F1F6',
      champagne: '#5CE1FF',
      sage: '#B79CFF',
      rose: '#FF9EC4',
      gold: '#2F4BFF',
      olive: '#191326',
      ink: '#191326',
    },
    wax: ['#B79CFF', '#2F4BFF', '#191326'] as [string, string, string],
  },
  debut: {
    loading: { message: 'Something is unfolding…', showPercent: false },
    hero: {
      kicker: 'Once upon a time…',
      title: 'is turning eighteen',
      line: 'A fairytale eighteen years in the making.',
      scrollHint: 'Scroll to watch her change',
    },
  },
});
