/** Everything below the hero, in the order a guest meets it. Lazy-loaded after the opening. */
import { useRef } from 'react';
import { useReveal } from '../../invitation/kit';
import type { Crowd } from './Crowd';
import { FanWall, Finale } from './Finish';
import { Film, Lineup, Merch, Monitor, Passes, Poster, Setlist, Venue } from './Parts';
import { Rsvp } from './Rsvp';
import './sections.css';

export default function Sections({ crowdFor }: { crowdFor: () => Crowd | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return (
    <div ref={ref} className="hy-sections">
      <Poster />
      <Monitor />
      <Passes />
      <Film />
      <Venue />
      <Setlist />
      <Lineup />
      <Merch />
      <Rsvp crowdFor={crowdFor} />
      <FanWall />
      <Finale />
    </div>
  );
}
