/** Everything below the hero, in the order a guest walks through it. Lazy-loaded once the forest is awake. */
import { useRef } from 'react';
import { useReveal } from '../../invitation/kit';
import { Closing, Hollow, Houses, Keepers, Moon, Order, Pool, Trail, Wears, Whispers } from './Parts';
import { Rsvp } from './Rsvp';
import Secrets from './Secrets';
import './sections.css';

export default function Sections({ onSwirl }: { onSwirl: (x: number, y: number, r: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return (
    <div ref={ref} className="al-sections">
      <Moon />
      <Trail />
      <Hollow />
      <Pool />
      <Houses />
      <Order />
      <Keepers />
      <Wears />
      <Rsvp />
      <Whispers />
      <Closing />
      <Secrets onSwirl={onSwirl} />
    </div>
  );
}
