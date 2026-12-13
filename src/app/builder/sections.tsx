/**
 * The builder's sections. Each one edits part of the invitation content; the
 * "Couple & date" section also fills in everything derived from the names and
 * date (weekday, calendar entry, initials, venue lines…) so couples type each
 * fact once.
 */
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { InvitationConfig } from '../../invitation/config/invitation';
import { Field, Input } from '../kit';
import { Group, LinesField, ListField, MediaField, NumberField, PairsField, Row, SwatchesField, TextField, ToggleField, getIn, replaceEverywhere, setIn, useBuilder } from './fields';

type Obj = Record<string, unknown>;

// ── Date & time helpers ─────────────────────────────────────────────────────

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NUM = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];

/** "2027-06-12T15:00:00+08:00" → { date: "2027-06-12", time: "15:00" } (Manila time) */
export function splitIso(iso: string | undefined) {
  const m = (iso ?? '').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return { date: m?.[1] ?? '', time: m?.[2] ?? '15:00' };
}

const partOfDay = (h: number) => (h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'in the evening');
export function clockWords(time: string) {
  const [h, m] = time.split(':').map(Number);
  const hr = NUM[h % 12];
  if (m === 0) return `at ${hr} o’clock ${partOfDay(h)}`;
  if (m === 30) return `at half past ${hr} ${partOfDay(h)}`;
  return `at ${h % 12 || 12}:${String(m).padStart(2, '0')} ${partOfDay(h)}`;
}
export const clockShort = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** Fill in everything that follows from the couple's names, date and venues. */
export function derive(c: InvitationConfig): InvitationConfig {
  let next = c;
  const set = (path: string, v: unknown) => (next = setIn(next, path, v));
  const one = c.couple.one.first.trim();
  const two = c.couple.two.first.trim();
  if (one && two) {
    set('couple.initials', [one[0].toUpperCase(), two[0].toUpperCase()]);
    set('calendar.eventTitle', `Wedding of ${one} & ${two}`);
  } else if (one && !two && 'debut' in c) {
    // single-celebrant designs (debut)
    set('couple.initials', [one[0].toUpperCase(), '']);
    set('calendar.eventTitle', `${one}’s Debut`);
  }
  const { date, time } = splitIso(c.wedding.iso);
  if (date) {
    const [y, mo, d] = date.split('-').map(Number);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    const weekday = DAYS[dt.getUTCDay()];
    const month = MONTHS[mo - 1];
    set('wedding.weekday', weekday);
    set('wedding.day', String(d));
    set('wedding.month', month);
    set('wedding.year', String(y));
    set('wedding.short', `${String(mo).padStart(2, '0')} · ${String(d).padStart(2, '0')} · ${y}`);
    set('wedding.timeWords', clockWords(time));
    const long = `${weekday}, ${month} ${d}, ${y}`;
    set('details.ceremony.date', long);
    set('details.reception.date', long);
    // the celebration ends ~8 hours after it starts (for calendar files)
    const [h, mi] = time.split(':').map(Number);
    const end = new Date(Date.UTC(y, mo - 1, d, h + 8, mi));
    set('calendar.endIso', end.toISOString().slice(0, 16) + ':00+08:00');
  }
  const cer = c.details.ceremony;
  if (cer.name) {
    set('wedding.venueShort', cer.name);
    const city = cer.address[cer.address.length - 1];
    if (city) set('wedding.cityShort', city);
    set('calendar.location', [cer.name, ...cer.address].filter(Boolean).join(', '));
  }
  return next;
}

// ── Sections ────────────────────────────────────────────────────────────────

export interface SectionDef {
  id: string;
  title: string;
  blurb: string;
  render: () => ReactNode;
}

function Basics() {
  const { value, set } = useBuilder();
  const iso = getIn(value, 'wedding.iso') as string;
  const { date, time } = splitIso(iso);
  const setWhen = (d: string, t: string) => d && t && set('wedding.iso', `${d}T${t}:00+08:00`);
  // When a first name changes, update it everywhere it appears in the wording.
  const committed = useRef({ one: getIn(value, 'couple.one.first') as string, two: getIn(value, 'couple.two.first') as string });
  const commitName = (who: 'one' | 'two') => {
    const now = (getIn(value, `couple.${who}.first`) as string).trim();
    const was = committed.current[who];
    if (now && was && now !== was) {
      set('', replaceEverywhere(value, was, now));
    }
    if (now) committed.current[who] = now;
  };
  return (
    <>
      <Group title="The couple" hint="First names appear large on the invitation; full names in the formal wording.">
        <Row>
          <Field label="Partner one — first name">
            <Input value={(getIn(value, 'couple.one.first') as string) ?? ''} onChange={(e) => set('couple.one.first', e.target.value)} onBlur={() => commitName('one')} maxLength={30} />
          </Field>
          <Field label="Partner two — first name">
            <Input value={(getIn(value, 'couple.two.first') as string) ?? ''} onChange={(e) => set('couple.two.first', e.target.value)} onBlur={() => commitName('two')} maxLength={30} />
          </Field>
        </Row>
        <Row>
          <TextField path="couple.one.full" label="Full name" max={80} />
          <TextField path="couple.two.full" label="Full name" max={80} />
        </Row>
      </Group>
      <Group title="The date" hint="Philippine time. The weekday, countdown and calendar invite are worked out for you.">
        <Row>
          <Field label="Wedding date">
            <Input type="date" value={date} onChange={(e) => setWhen(e.target.value, time)} />
          </Field>
          <Field label="Ceremony starts" hint={date && time ? `Reads as “${clockWords(time)}”` : undefined}>
            <Input type="time" value={time} onChange={(e) => setWhen(date, e.target.value)} />
          </Field>
        </Row>
      </Group>
      <Group title="Opening words">
        <TextField path="wording.together" label="Line above your names" />
        <TextField path="wording.invite" label="Line below your names" />
        <TextField path="greeting.line" label="Personal greeting" hint="Shown on personal links. {name} becomes the guest’s name." multiline={2} />
      </Group>
    </>
  );
}

function VenueFields({ base, title }: { base: string; title: string }) {
  return (
    <Group title={title}>
      <TextField path={`${base}.name`} label="Venue name" />
      <TextField path={`${base}.time`} label="Time" placeholder="3:00 in the afternoon" />
      <LinesField path={`${base}.address`} label="Address" hint="One line each — the last line is shown as the city" rows={2} />
      <TextField path={`${base}.mapsUrl`} label="Google Maps link (optional)" hint="Paste the venue’s share link. Left empty, we search the address." placeholder="https://maps.app.goo.gl/…" />
    </Group>
  );
}

const STORY_ART = ['meet', 'date', 'proposal', 'forever'];

export const SECTIONS: SectionDef[] = [
  { id: 'basics', title: 'Couple & date', blurb: 'Names, date and opening words', render: () => <Basics /> },
  {
    id: 'venues',
    title: 'Ceremony & reception',
    blurb: 'Where and when',
    render: () => (
      <>
        <VenueFields base="details.ceremony" title="Ceremony" />
        <VenueFields base="details.reception" title="Reception" />
      </>
    ),
  },
  {
    id: 'story',
    title: 'Story & photos',
    blurb: 'Your chapters, photos and a letter',
    render: () => (
      <>
        <Group title="Headings">
          <Row>
            <TextField path="story.heading" label="Title" />
            <TextField path="story.subheading" label="Subtitle" />
          </Row>
        </Group>
        <Group title="Chapters" hint="How you met, the first date, the proposal… Photos are optional — without one, a drawing is shown.">
          <ListField
            path="story.moments"
            label="Your story"
            max={8}
            itemLabel={(m) => String(m.title ?? '')}
            newItem={() => ({ title: '', when: '', text: '', note: '', illustration: 'forever' })}
          >
            {(b) => (
              <>
                <Row>
                  <TextField path={`${b}.title`} label="Chapter title" />
                  <TextField path={`${b}.when`} label="When" placeholder="March 2019" />
                </Row>
                <TextField path={`${b}.text`} label="What happened" multiline max={400} />
                <TextField path={`${b}.note`} label="Little handwritten note" placeholder="the very first hello" max={60} />
                <MediaField path={`${b}.photo`} label="Photo" />
              </>
            )}
          </ListField>
        </Group>
        <Group title="Photo collage" hint="Two favourite photos with a short caption.">
          <ListField path="story.collage" label="Collage" max={4} itemLabel={(m) => String(m.caption ?? '')} newItem={() => ({ caption: '', illustration: 'date' })}>
            {(b) => (
              <>
                <TextField path={`${b}.caption`} label="Caption" max={40} />
                <MediaField path={`${b}.photo`} label="Photo" />
              </>
            )}
          </ListField>
        </Group>
        <Group title="Little moments" hint="A film strip of photos — one can be a short video (under 20 MB).">
          <TextField path="story.filmHeading" label="Heading" />
          <ListField
            path="story.film"
            label="Frames"
            max={8}
            itemLabel={(m) => String(m.title ?? '')}
            newItem={() => ({ title: '', caption: '', illustration: STORY_ART[Math.floor(Math.random() * 4)] })}
          >
            {(b) => (
              <>
                <Row>
                  <TextField path={`${b}.title`} label="Title" max={40} />
                  <TextField path={`${b}.caption`} label="Caption" max={120} />
                </Row>
                <Row>
                  <MediaField path={`${b}.photo`} label="Photo" />
                  <MediaField path={`${b}.video`} label="Video (optional)" kind="video" />
                </Row>
              </>
            )}
          </ListField>
        </Group>
        <Group title="A letter" hint="A short letter guests unfold — e.g. the note from the proposal.">
          <Row>
            <TextField path="story.letter.to" label="Opening" placeholder="My Amelia," />
            <TextField path="story.letter.label" label="Label on the envelope" />
          </Row>
          <TextField path="story.letter.body" label="Letter" multiline={5} max={900} />
          <Row>
            <TextField path="story.letter.signoff" label="Sign-off" placeholder="Forever yours," />
            <TextField path="story.letter.from" label="From" />
          </Row>
        </Group>
        <Group title="First-date ticket">
          <Row>
            <TextField path="story.ticket.event" label="Event" />
            <TextField path="story.ticket.date" label="Date" />
          </Row>
          <Row>
            <TextField path="story.ticket.place" label="Place" />
            <TextField path="story.ticket.seat" label="Seat line" />
          </Row>
        </Group>
      </>
    ),
  },
  {
    id: 'people',
    title: 'Entourage & sponsors',
    blurb: 'Parents, wedding party and sponsors',
    render: () => (
      <>
        <Group title="Parents">
          <Row>
            <TextField path="entourage.parents.oneLabel" label="Heading" />
            <TextField path="entourage.parents.twoLabel" label="Heading" />
          </Row>
          <Row>
            <LinesField path="entourage.parents.one" label="Names" rows={2} />
            <LinesField path="entourage.parents.two" label="Names" rows={2} />
          </Row>
        </Group>
        <Group title="Maid of honor & best man">
          <Row>
            <TextField path="entourage.honor.oneLabel" label="Title" />
            <TextField path="entourage.honor.twoLabel" label="Title" />
          </Row>
          <Row>
            <TextField path="entourage.honor.one" label="Name" />
            <TextField path="entourage.honor.two" label="Name" />
          </Row>
        </Group>
        <Group title="Wedding party">
          <Row>
            <TextField path="entourage.attendants.oneLabel" label="Heading" />
            <TextField path="entourage.attendants.twoLabel" label="Heading" />
          </Row>
          <Row>
            <LinesField path="entourage.attendants.one" label="Names" rows={5} />
            <LinesField path="entourage.attendants.two" label="Names" rows={5} />
          </Row>
        </Group>
        <Group title="Principal sponsors">
          <TextField path="entourage.principalSponsorsLabel" label="Heading" />
          <PairsField path="entourage.principalSponsors" label="Ninong & Ninang" />
        </Group>
        <Group title="Secondary sponsors">
          <ListField path="entourage.secondarySponsors" label="Roles" max={8} itemLabel={(s) => String(s.role ?? '')} newItem={() => ({ role: '', names: [] })}>
            {(b) => (
              <>
                <TextField path={`${b}.role`} label="Role" placeholder="Candle, Veil, Cord, Coin…" />
                <LinesField path={`${b}.names`} label="Names" rows={2} />
              </>
            )}
          </ListField>
        </Group>
      </>
    ),
  },
  {
    id: 'attire',
    title: 'Dress code',
    blurb: 'Attire and colour palette',
    render: () => (
      <>
        <Group title="Attire">
          <TextField path="dressCode.style" label="Dress code" placeholder="Formal Garden Attire" />
          <Row>
            <TextField path="dressCode.ladies.text" label="Ladies" multiline={2} />
            <TextField path="dressCode.gentlemen.text" label="Gentlemen" multiline={2} />
          </Row>
          <TextField path="dressCode.note" label="A gentle note" placeholder="White is lovingly reserved for the bride." />
        </Group>
        <Group title="Colours">
          <SwatchesField path="dressCode.palette" label="Our palette" />
          <SwatchesField path="dressCode.avoid" label="Kindly avoid" max={5} />
        </Group>
      </>
    ),
  },
  {
    id: 'rsvp',
    title: 'RSVP & guestbook',
    blurb: 'Reply deadline, seats and messages',
    render: () => (
      <>
        <Group title="RSVP">
          <Row>
            <TextField path="rsvp.deadline" label="Reply by" placeholder="May 1, 2027" />
            <NumberField path="rsvp.maxGuests" label="Seats per reply" max={10} hint="For guests without a personal link" />
          </Row>
          <Row>
            <TextField path="rsvp.thankYouAccept" label="Thank-you (attending)" multiline={2} />
            <TextField path="rsvp.thankYouDecline" label="Thank-you (declining)" multiline={2} />
          </Row>
        </Group>
        <Group title="Guestbook">
          <Row>
            <TextField path="guestbook.heading" label="Heading" />
            <TextField path="guestbook.sub" label="Subtitle" />
          </Row>
        </Group>
      </>
    ),
  },
  {
    id: 'music',
    title: 'Music & intro',
    blurb: 'Your song and opening film',
    render: () => (
      <>
        <Group title="Music" hint="Plays softly once guests open the invitation. Leave empty for our gentle music box.">
          <MediaField path="music.src" label="Song (MP3 or M4A, under 10 MB)" kind="audio" />
          <Row>
            <TextField path="music.title" label="Song title" />
            <TextField path="music.artist" label="Artist" />
          </Row>
          <ToggleField path="music.startOnOpen" label="Start playing when the invitation opens" />
        </Group>
        <Group title="Intro film" hint="A short clip that plays after the envelope opens (Enchanted Garden).">
          <ToggleField path="intro.enabled" label="Show the intro" />
          <Row>
            <MediaField path="intro.video" label="Video (MP4, ≤ 20 s)" kind="video" />
            <MediaField path="intro.poster" label="Still image" />
          </Row>
          <LinesField path="intro.lines" label="Words on screen" rows={2} />
        </Group>
      </>
    ),
  },
  {
    id: 'extras',
    title: 'Wedding day & extras',
    blurb: 'Schedule, thank-you and secret notes',
    render: () => (
      <>
        <Group title="On the day" hint="On your wedding day the invitation shows this programme.">
          <ListField path="weddingDay.schedule" label="Programme" max={14} itemLabel={(s) => `${s.time ?? ''} ${s.title ?? ''}`.trim()} newItem={() => ({ time: '', title: '' })}>
            {(b) => (
              <Row>
                <TextField path={`${b}.time`} label="Time" placeholder="3:00 PM" />
                <TextField path={`${b}.title`} label="What happens" />
              </Row>
            )}
          </ListField>
        </Group>
        <Group title="After the wedding" hint="The invitation turns into a thank-you card.">
          <TextField path="thankYou.message" label="Thank-you message" multiline={3} />
          <ListField path="thankYou.photos" label="Photos" max={6} itemLabel={(p) => String(p.caption ?? '')} newItem={() => ({ caption: '', illustration: 'forever' })}>
            {(b) => (
              <>
                <TextField path={`${b}.caption`} label="Caption" />
                <MediaField path={`${b}.photo`} label="Photo" />
              </>
            )}
          </ListField>
        </Group>
        <Group title="Secret notes" hint="Little surprises guests find by tapping hidden details.">
          <TextField path="secrets.heart.body" label="A love note" multiline={2} />
          <TextField path="secrets.flower.body" label="A pressed memory" multiline={2} />
          <TextField path="secrets.envelope.body" label="For your guests" multiline={2} />
          <TextField path="secrets.explorer.body" label="For those who read every page" multiline={2} />
        </Group>
        <Group title="Closing">
          <TextField path="wording.closing" label="Closing line" multiline={2} />
          <TextField path="wording.closingSignoff" label="Sign-off" />
        </Group>
      </>
    ),
  },
];

// ── Review checklist ────────────────────────────────────────────────────────

export interface Check {
  ok: boolean;
  label: string;
  section: string;
  required?: boolean;
}

/** What still looks like the sample — so nothing fictional slips onto a real invitation. */
export function checklist(c: InvitationConfig, sample: InvitationConfig, sampleMediaCount: number): Check[] {
  const same = (path: string) => JSON.stringify(getIn(c, path)) === JSON.stringify(getIn(sample, path));
  return [
    { ok: !same('couple.one.first') && !same('couple.two.first'), label: 'Your names', section: 'basics', required: true },
    { ok: !same('wedding.iso'), label: 'Your wedding date', section: 'basics', required: true },
    { ok: !same('details.ceremony.name') && !same('details.ceremony.address'), label: 'Ceremony venue', section: 'venues', required: true },
    { ok: !same('details.reception.name'), label: 'Reception venue', section: 'venues' },
    { ok: !same('story.moments'), label: 'Your story', section: 'story' },
    { ok: sampleMediaCount === 0, label: sampleMediaCount ? `Replace ${sampleMediaCount} sample photo${sampleMediaCount > 1 ? 's' : ''}` : 'Your photos', section: 'story' },
    { ok: !same('entourage.parents') && !same('entourage.principalSponsors'), label: 'Entourage & sponsors', section: 'people' },
    { ok: !same('rsvp.deadline'), label: 'RSVP deadline', section: 'rsvp' },
  ];
}

/** Count demo photos/videos still in the content. */
export function countSampleMedia(v: unknown, isSample: (x: unknown) => boolean): number {
  if (isSample(v)) return 1;
  if (Array.isArray(v)) return v.reduce((s: number, x) => s + countSampleMedia(x, isSample), 0);
  if (v && typeof v === 'object') return Object.values(v as Obj).reduce((s: number, x) => s + countSampleMedia(x, isSample), 0);
  return 0;
}

export function clearSampleMedia<T>(v: T, isSample: (x: unknown) => boolean): T {
  if (isSample(v)) return '' as T;
  if (Array.isArray(v)) return v.map((x) => clearSampleMedia(x, isSample)) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Obj).map(([k, x]) => [k, clearSampleMedia(x, isSample)])) as T;
  return v;
}
