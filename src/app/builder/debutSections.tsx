/**
 * Builder sections for debut designs (layout "debut" — The Enchanted Eighteenth).
 * The shared fields (date, venue, dress code, RSVP, guestbook, music) use the
 * same paths as weddings; everything debut-specific lives under `debut.*`.
 */
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import type { InvitationConfig } from '../../invitation/config/invitation';
import { DEFAULT_ORDER, SECTION_LABELS, type SectionId, type Tradition } from '../../templates/enchanted-eighteenth/sample';
import { Field, Input } from '../kit';
import { Group, LinesField, ListField, MediaField, NumberField, Row, SwatchesField, TextField, ToggleField, getIn, replaceEverywhere, useBuilder } from './fields';
import { clockWords, splitIso, type Check, type SectionDef } from './sections';

type Obj = Record<string, unknown>;

function SelectField({ path, label, options, hint }: { path: string; label: ReactNode; options: [string, string][]; hint?: ReactNode }) {
  const { value, set, readOnly } = useBuilder();
  const v = (getIn(value, path) as string) ?? '';
  return (
    <Field label={label} hint={hint}>
      <select value={v} disabled={readOnly} onChange={(e) => set(path, e.target.value)} className="h-11 w-full rounded-[8px] border border-olive/20 bg-white px-3 font-serif text-[16px] text-ink">
        {options.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
    </Field>
  );
}

// ── Celebrant & date ────────────────────────────────────────────────────────

function Basics() {
  const { value, set } = useBuilder();
  const { date, time } = splitIso(getIn(value, 'wedding.iso') as string);
  const setWhen = (d: string, t: string) => d && t && set('wedding.iso', `${d}T${t}:00+08:00`);
  const committed = useRef(getIn(value, 'couple.one.first') as string);
  const commitName = () => {
    const now = ((getIn(value, 'couple.one.first') as string) ?? '').trim();
    const was = committed.current;
    if (now && was && now !== was) set('', replaceEverywhere(value, was, now));
    if (now) committed.current = now;
  };
  return (
    <>
      <Group title="The debutante" hint="Her first name appears large throughout; the full name in the introduction.">
        <Row>
          <Field label="First name">
            <Input value={(getIn(value, 'couple.one.first') as string) ?? ''} onChange={(e) => set('couple.one.first', e.target.value)} onBlur={commitName} maxLength={30} />
          </Field>
          <TextField path="debut.celebrant.nickname" label="Nickname (optional)" max={30} />
        </Row>
        <TextField path="couple.one.full" label="Full name" max={80} />
        <Row>
          <Field label="Birthday (optional)">
            <Input type="date" value={(getIn(value, 'debut.celebrant.birthday') as string) ?? ''} onChange={(e) => set('debut.celebrant.birthday', e.target.value)} />
          </Field>
          <TextField path="debut.celebrant.signature" label="Signature" hint="Signs her message, in script." max={30} />
        </Row>
      </Group>
      <Group title="The night" hint="Philippine time. The weekday, countdown and calendar invite are worked out for you.">
        <Row>
          <Field label="Debut date">
            <Input type="date" value={date} onChange={(e) => setWhen(e.target.value, time)} />
          </Field>
          <Field label="Program begins" hint={date && time ? `Reads as “${clockWords(time)}”` : undefined}>
            <Input type="time" value={time} onChange={(e) => setWhen(date, e.target.value)} />
          </Field>
        </Row>
        <TextField path="debut.event.arrival" label="Guests arrive" placeholder="5:30 PM" max={20} />
      </Group>
      <Group title="Opening">
        <TextField path="debut.envelope.line" label="Line under the envelope" />
        <Row>
          <TextField path="debut.hero.kicker" label="Line above her name" />
          <TextField path="debut.hero.title" label="Line below her name" />
        </Row>
        <TextField path="debut.hero.line" label="Hero tagline" />
        <TextField path="greeting.line" label="Personal greeting" hint="Shown on personal links. {name} becomes the guest’s name." />
        <TextField path="debut.envelope.special" label="Line for guests with a role" hint="Shown on the envelope when a personal link belongs to someone in a tradition (e.g. Rose No. 08)." />
      </Group>
    </>
  );
}

// ── Her story ───────────────────────────────────────────────────────────────

const HERO_BG: [string, string][] = [
  ['lavender', 'Lavender sky'],
  ['twilight', 'Twilight with castle'],
  ['castle', 'Castle silhouette'],
  ['garden', 'Garden hills'],
  ['landscape', 'Soft landscape'],
  ['photo', 'My own photo'],
  ['video', 'My own video'],
];

function Story() {
  const { value } = useBuilder();
  const bg = getIn(value, 'debut.celebrant.heroBackground') as string;
  return (
    <>
      <Group title="Hero" hint="Without a photo, an elegant placeholder is shown — never a stock face.">
        <Row>
          <MediaField path="debut.celebrant.heroPhoto" label="Hero portrait" />
          <SelectField path="debut.celebrant.heroBackground" label="Background" options={HERO_BG} />
        </Row>
        {bg === 'photo' && <MediaField path="debut.celebrant.heroBackgroundImage" label="Background photo" />}
        {bg === 'video' && (
          <Row>
            <MediaField path="debut.celebrant.heroVideo" label="Background video (MP4, short, muted)" kind="video" />
            <MediaField path="debut.celebrant.heroBackgroundImage" label="Still image while it loads" />
          </Row>
        )}
        <TextField path="debut.celebrant.heroFocus" label="Photo focus" hint="Which part of the photo stays in view when cropped, e.g. “50% 20%” (left → right, top → bottom)." max={20} />
      </Group>
      <Group title="The girl behind the fairytale">
        <TextField path="debut.introTitle" label="Heading" />
        <Row>
          <MediaField path="debut.celebrant.portrait" label="Portrait" />
          <MediaField path="debut.celebrant.candid" label="Candid photo (optional)" />
        </Row>
        <MediaField path="debut.celebrant.clip" label="Short clip (optional)" kind="video" />
        <TextField path="debut.celebrant.intro" label="About her" multiline={4} max={600} />
        <LinesField path="debut.celebrant.interests" label="She loves" rows={4} />
        <TextField path="debut.celebrant.dreams" label="She dreams" multiline={2} max={300} />
        <Row>
          <TextField path="debut.celebrant.quote" label="A favourite quote" multiline={2} max={200} />
          <TextField path="debut.celebrant.quoteBy" label="Quote by" max={60} />
        </Row>
        <TextField path="debut.celebrant.message" label="Her message to guests" multiline={3} max={500} />
      </Group>
      <Group title="Interlude" hint="A quiet full-screen moment between chapters.">
        <TextField path="debut.interlude.line" label="Line" />
        <Row>
          <MediaField path="debut.interlude.video" label="Video (optional)" kind="video" />
          <MediaField path="debut.interlude.poster" label="Still image" />
        </Row>
      </Group>
    </>
  );
}

// ── Timeline ────────────────────────────────────────────────────────────────

function Timeline() {
  return (
    <>
      <Group title="Headings">
        <Row>
          <TextField path="debut.timeline.title" label="Title" />
          <TextField path="debut.timeline.subtitle" label="Subtitle" />
        </Row>
      </Group>
      <Group title="Milestones" hint="From her first day to eighteen. Photos are optional.">
        <ListField path="debut.timeline.milestones" label="Milestones" max={10} itemLabel={(m) => `${m.age ?? ''} — ${m.title ?? ''}`} newItem={() => ({ age: '', title: '', text: '', photo: '' })}>
          {(b) => (
            <>
              <Row>
                <TextField path={`${b}.age`} label="Age" placeholder="Age 8" max={20} />
                <TextField path={`${b}.title`} label="Title" max={60} />
              </Row>
              <TextField path={`${b}.text`} label="What happened" multiline max={300} />
              <Row>
                <MediaField path={`${b}.photo`} label="Photo" />
                <MediaField path={`${b}.video`} label="Video (optional)" kind="video" />
              </Row>
              <Row>
                <TextField path={`${b}.quote`} label="Quote (optional)" max={160} />
                <TextField path={`${b}.family`} label="A note from family (optional)" max={200} />
              </Row>
            </>
          )}
        </ListField>
      </Group>
      <Group title="Ending">
        <TextField path="debut.timeline.finale" label="Closing line" />
        <MediaField path="debut.timeline.finalePhoto" label="Photo of her today" />
      </Group>
    </>
  );
}

// ── Traditions ──────────────────────────────────────────────────────────────

const ROLE_HINT: Record<string, string> = {
  roses: 'Gentlemen who give a rose and share a dance.',
  whiteRoses: 'Friends who give a white rose.',
  candles: 'Women who light a candle and share a wish.',
  balloons: 'Friends who release a balloon and a dream.',
  blueBills: 'Loved ones who give a blessing in a blue envelope.',
  bills: 'Titas and ninangs who give a golden blessing.',
  toasts: 'Friends who raise a glass. Anything works — juice, tea or wine.',
};

function TraditionEditor({ i }: { i: number }) {
  const { value } = useBuilder();
  const t = getIn(value, `debut.traditions.${i}`) as Tradition | undefined;
  if (!t) return null;
  const b = `debut.traditions.${i}`;
  const money = t.id === 'blueBills' || t.id === 'bills';
  const count = (t.participants ?? []).filter((p) => !p.hidden).length;
  return (
    <Group title={t.title} hint={`${ROLE_HINT[t.id] ?? ''} ${count} shown.`}>
      <ToggleField path={`${b}.visible`} label="Include this tradition" />
      {t.visible && (
        <>
          <Row>
            <TextField path={`${b}.title`} label="Title" max={30} />
            <TextField path={`${b}.name`} label="Chapter name" max={50} />
          </Row>
          <TextField path={`${b}.subtitle`} label="Poetic line" multiline={2} max={220} />
          <TextField path={`${b}.description`} label="What it means at her debut" multiline={2} max={300} />
          <Row>
            <MediaField path={`${b}.background`} label="Background photo (optional)" />
            <MediaField path={`${b}.backgroundVideo`} label="Background video (optional)" kind="video" />
          </Row>
          {money && <ToggleField path={`${b}.showAmounts`} label="Show gift amounts" hint="Off by default — most families keep these private." />}
          <ListField
            path={`${b}.participants`}
            label="Participants"
            max={30}
            itemLabel={(p) => `${p.hidden ? '(hidden) ' : ''}${p.name ?? ''}${p.relation ? ` · ${p.relation}` : ''}`}
            newItem={() => ({ id: `${t.id}-${Date.now().toString(36)}`, name: '', relation: '', photo: '', message: '' })}
          >
            {(pb) => (
              <>
                <Row>
                  <TextField path={`${pb}.name`} label="Name" max={60} />
                  <TextField path={`${pb}.relation`} label="Relationship" placeholder="Her tita, best friend…" max={40} />
                </Row>
                <Row>
                  <TextField path={`${pb}.nickname`} label="Nickname (optional)" max={30} />
                  {t.id === 'roses' && <TextField path={`${pb}.song`} label="Dance song (optional)" max={60} />}
                  {money && <TextField path={`${pb}.amount`} label="Amount (optional)" max={20} />}
                </Row>
                <TextField path={`${pb}.message`} label="Message for her (optional)" multiline={2} max={300} hint="Only real messages — leave empty if there isn’t one." />
                <Row>
                  <MediaField path={`${pb}.photo`} label="Photo (optional)" />
                  <MediaField path={`${pb}.video`} label="Video message (optional)" kind="video" />
                </Row>
                <Row>
                  <ToggleField path={`${pb}.featured`} label="Feature this person" />
                  <ToggleField path={`${pb}.hidden`} label="Hide for now" />
                </Row>
              </>
            )}
          </ListField>
        </>
      )}
    </Group>
  );
}

function Traditions() {
  const { value } = useBuilder();
  const list = (getIn(value, 'debut.traditions') as Tradition[] | undefined) ?? [];
  return (
    <>
      <Group title="The treasures" hint="The chapter where guests choose a tradition to open.">
        <TextField path="debut.treasures.title" label="Heading" />
        <TextField path="debut.treasures.text" label="Line" multiline={2} />
      </Group>
      {list.map((_, i) => (
        <TraditionEditor key={i} i={i} />
      ))}
    </>
  );
}

// ── Program ─────────────────────────────────────────────────────────────────

function Program() {
  return (
    <Group title="A night written in the stars" hint="The evening’s programme, in order.">
      <Row>
        <TextField path="debut.program.title" label="Title" />
        <TextField path="debut.program.subtitle" label="Subtitle" />
      </Row>
      <ListField path="debut.program.items" label="Programme" max={30} itemLabel={(s) => `${s.hidden ? '(hidden) ' : ''}${s.time ?? ''} ${s.title ?? ''}`.trim()} newItem={() => ({ time: '', title: '' })}>
        {(b) => (
          <>
            <Row>
              <TextField path={`${b}.time`} label="Time" placeholder="7:00 PM" max={12} />
              <TextField path={`${b}.title`} label="What happens" max={60} />
            </Row>
            <TextField path={`${b}.note`} label="Note (optional)" max={120} />
            <ToggleField path={`${b}.hidden`} label="Hide this item" />
          </>
        )}
      </ListField>
    </Group>
  );
}

// ── Gallery & film ──────────────────────────────────────────────────────────

const CATEGORIES: [string, string][] = ['Pre-debut photoshoot', 'Family', 'Childhood', 'Friends', 'Behind the scenes', 'Personal favorites'].map((c) => [c, c]);

function Gallery() {
  return (
    <>
      <Group title="Gallery" hint="The first photo is shown large; then a collage, polaroids and a film strip. Photos without an upload show a soft placeholder.">
        <Row>
          <TextField path="debut.gallery.title" label="Title" />
          <TextField path="debut.gallery.subtitle" label="Subtitle" />
        </Row>
        <ListField path="debut.gallery.items" label="Photos" max={40} itemLabel={(g) => `${g.caption ?? ''}${g.photo ? '' : ' (no photo yet)'}`} newItem={() => ({ photo: '', caption: '', category: 'Pre-debut photoshoot' })}>
          {(b) => (
            <>
              <Row>
                <MediaField path={`${b}.photo`} label="Photo" />
                <MediaField path={`${b}.video`} label="Video (optional)" kind="video" />
              </Row>
              <Row>
                <TextField path={`${b}.caption`} label="Caption" max={50} />
                <SelectField path={`${b}.category`} label="Category" options={CATEGORIES} />
              </Row>
              <TextField path={`${b}.credit`} label="Photographer credit (optional)" max={60} />
            </>
          )}
        </ListField>
        <MediaField path="debut.gallery.princessPhoto" label="Princess portrait (under the arch)" />
      </Group>
      <Group title="The film" hint="A pre-debut film or same-day edit. Hidden until a video is uploaded.">
        <Row>
          <TextField path="debut.film.title" label="Title" />
          <TextField path="debut.film.duration" label="Length" placeholder="3:20" max={10} />
        </Row>
        <TextField path="debut.film.description" label="Description" multiline={2} />
        <Row>
          <MediaField path="debut.film.video" label="Video (MP4)" kind="video" />
          <MediaField path="debut.film.poster" label="Cover image" />
        </Row>
      </Group>
    </>
  );
}

// ── Venue ───────────────────────────────────────────────────────────────────

function Venue() {
  return (
    <>
      <Group title="Where the magic happens">
        <TextField path="details.ceremony.name" label="Venue name" />
        <LinesField path="details.ceremony.address" label="Address" hint="One line each — the last line is shown as the city" rows={2} />
        <TextField path="details.ceremony.mapsUrl" label="Google Maps link (optional)" hint="Paste the venue’s share link. Left empty, we search the address." placeholder="https://maps.app.goo.gl/…" />
        <Row>
          <TextField path="debut.venue.hall" label="Hall or room (optional)" />
          <MediaField path="debut.venue.photo" label="Venue photo (optional)" />
        </Row>
        <ToggleField path="debut.venue.map" label="Offer a map on the page" hint="Loads only when a guest taps it." />
      </Group>
      <Group title="Helpful details" hint="Shown under “View venue details”. Leave any empty to hide it.">
        <TextField path="debut.venue.arrival" label="Arrival" multiline={2} />
        <TextField path="debut.venue.parking" label="Parking" multiline={2} />
        <TextField path="debut.venue.transport" label="Getting there" multiline={2} />
        <TextField path="debut.venue.accessibility" label="Accessibility" multiline={2} />
        <Row>
          <TextField path="debut.venue.contact" label="Contact person" />
          <TextField path="debut.venue.website" label="Venue website" />
        </Row>
      </Group>
    </>
  );
}

// ── Dress code ──────────────────────────────────────────────────────────────

function Dress() {
  return (
    <>
      <Group title="Attire">
        <TextField path="dressCode.style" label="Dress code" placeholder="Formal · Enchanted Evening" />
        <Row>
          <TextField path="dressCode.ladies.text" label="Ladies" multiline={2} />
          <TextField path="dressCode.gentlemen.text" label="Gentlemen" multiline={2} />
        </Row>
        <TextField path="dressCode.note" label="A gentle note" />
      </Group>
      <Group title="Colours">
        <SwatchesField path="dressCode.palette" label="Suggested palette" />
        <SwatchesField path="debut.dress.reserved" label="Reserved for the debutante" max={4} />
        <SwatchesField path="dressCode.avoid" label="Kindly avoid" max={5} />
      </Group>
      <Group title="Reminders">
        <LinesField path="debut.dress.reminders" label="A few gentle reminders" rows={4} />
      </Group>
    </>
  );
}

// ── RSVP & wishes ───────────────────────────────────────────────────────────

function Rsvp() {
  return (
    <>
      <Group title="RSVP">
        <TextField path="rsvp.heading" label="Heading" />
        <Row>
          <TextField path="rsvp.deadline" label="Reply by" placeholder="April 15, 2027" />
          <NumberField path="rsvp.maxGuests" label="Seats per reply" max={10} hint="For guests without a personal link" />
        </Row>
        <Row>
          <TextField path="rsvp.thankYouAccept" label="Thank-you (attending)" multiline={2} />
          <TextField path="rsvp.thankYouDecline" label="Thank-you (declining)" multiline={2} />
        </Row>
        <ToggleField path="debut.rsvpOptions.askContact" label="Ask for an email or mobile number" />
        <ToggleField path="debut.rsvpOptions.askCompanions" label="Ask for companions’ names" />
        <ToggleField path="debut.rsvpOptions.askDietary" label="Ask about dietary needs" />
        <ToggleField path="debut.rsvpOptions.askAccessibility" label="Ask about accessibility needs" />
      </Group>
      <Group title="Wish tree" hint="Guests leave wishes that become butterflies. Wishes are private to the family.">
        <Row>
          <TextField path="guestbook.heading" label="Heading" />
          <TextField path="guestbook.sub" label="Subtitle" />
        </Row>
        <TextField path="guestbook.shareLabel" label="Permission checkbox" />
      </Group>
    </>
  );
}

// ── Music & chapters ────────────────────────────────────────────────────────

function OrderEditor() {
  const { value, set, readOnly } = useBuilder();
  const order = ((getIn(value, 'debut.order') as SectionId[] | undefined) ?? DEFAULT_ORDER).filter((s) => s in SECTION_LABELS);
  // sections added in later versions of the design go at the end
  const full = [...order, ...DEFAULT_ORDER.filter((s) => !order.includes(s))];
  const hidden = new Set((getIn(value, 'debut.hidden') as SectionId[] | undefined) ?? []);
  const fixed = (s: SectionId) => s === 'hero' || s === 'rsvp';
  const move = (i: number, d: number) => {
    const next = [...full];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set('debut.order', next);
  };
  const toggle = (s: SectionId) => {
    const next = new Set(hidden);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    set('debut.hidden', [...next]);
  };
  return (
    <ol className="space-y-1.5">
      {full.map((s, i) => (
        <li key={s} className={`flex items-center justify-between gap-2 rounded-[8px] border border-olive/12 bg-white px-3 py-2 ${hidden.has(s) ? 'opacity-50' : ''}`}>
          <span className="font-serif text-[16px] text-ink">
            <span className="mr-2 font-caps text-[10px] text-gold">{i + 1}</span>
            {SECTION_LABELS[s]}
          </span>
          {!readOnly && (
            <span className="flex shrink-0 gap-0.5">
              <button type="button" aria-label="Move up" disabled={i === 0 || s === 'hero'} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-olive/50 hover:bg-olive/10 disabled:opacity-30">
                <ArrowUp size={14} />
              </button>
              <button type="button" aria-label="Move down" disabled={i === full.length - 1 || s === 'hero'} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-olive/50 hover:bg-olive/10 disabled:opacity-30">
                <ArrowDown size={14} />
              </button>
              <button type="button" aria-label={hidden.has(s) ? 'Show' : 'Hide'} disabled={fixed(s)} onClick={() => toggle(s)} className="rounded-full p-1.5 text-olive/60 hover:bg-olive/10 disabled:opacity-30">
                {hidden.has(s) ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

function Finish() {
  return (
    <>
      <Group title="Music" hint="Plays softly once a guest turns it on. Leave empty for our gentle music box.">
        <MediaField path="music.src" label="Song (MP3 or M4A, under 10 MB)" kind="audio" />
        <Row>
          <TextField path="music.title" label="Song title" />
          <TextField path="music.artist" label="Artist" />
        </Row>
        <ToggleField path="debut.sounds" label="Little chimes on taps (only while music is on)" />
      </Group>
      <Group title="Chapters" hint="Reorder or hide chapters. The opening and RSVP always stay. Chapters with nothing in them hide themselves.">
        <OrderEditor />
      </Group>
      <Group title="Finale">
        <TextField path="debut.finale.title" label="Title" />
        <LinesField path="debut.finale.lines" label="Closing lines" rows={3} />
        <TextField path="wording.closing" label="Her thank-you" multiline={2} />
        <Row>
          <MediaField path="debut.finale.photo" label="Final portrait" />
          <MediaField path="debut.finale.video" label="Final video (optional)" kind="video" />
        </Row>
      </Group>
      <Group title="Privacy">
        <ToggleField path="debut.noindex" label="Keep the invitation out of search engines" />
      </Group>
    </>
  );
}

export const DEBUT_SECTIONS: SectionDef[] = [
  { id: 'basics', title: 'Debutante & date', blurb: 'Her name, the night and opening words', render: () => <Basics /> },
  { id: 'story', title: 'Her story', blurb: 'Hero, portrait and introduction', render: () => <Story /> },
  { id: 'timeline', title: 'Timeline', blurb: 'From little wings to eighteen', render: () => <Timeline /> },
  { id: 'traditions', title: 'The 18s', blurb: 'Roses, candles, bills, toasts…', render: () => <Traditions /> },
  { id: 'program', title: 'Programme', blurb: 'The evening, in order', render: () => <Program /> },
  { id: 'gallery', title: 'Gallery & film', blurb: 'Photos and videos', render: () => <Gallery /> },
  { id: 'venue', title: 'Venue', blurb: 'Where, maps and details', render: () => <Venue /> },
  { id: 'attire', title: 'Dress code', blurb: 'Attire, colours and reminders', render: () => <Dress /> },
  { id: 'rsvp', title: 'RSVP & wishes', blurb: 'Replies and the wish tree', render: () => <Rsvp /> },
  { id: 'finish', title: 'Music & chapters', blurb: 'Song, order and finale', render: () => <Finish /> },
];

/** What still looks like the sample — so no fictional name slips onto a real invitation. */
export function debutChecklist(c: InvitationConfig, sample: InvitationConfig): Check[] {
  const same = (path: string) => JSON.stringify(getIn(c, path)) === JSON.stringify(getIn(sample, path));
  const traditions = (getIn(c, 'debut.traditions') as Tradition[] | undefined) ?? [];
  const sampleTraditions = (getIn(sample, 'debut.traditions') as Tradition[] | undefined) ?? [];
  const stillSample = traditions.filter((t) => {
    if (!t.visible) return false;
    const s = sampleTraditions.find((x) => x.id === t.id);
    const names = (p: Tradition | undefined) => (p?.participants ?? []).map((x) => x.name).join('|');
    return !!s && names(t) === names(s);
  });
  const photos = ['debut.celebrant.heroPhoto', 'debut.celebrant.portrait'].filter((p) => !getIn(c, p)).length;
  const galleryEmpty = ((getIn(c, 'debut.gallery.items') as Obj[] | undefined) ?? []).filter((g) => !g.photo).length;
  return [
    { ok: !same('couple.one.first'), label: 'Her name', section: 'basics', required: true },
    { ok: !same('wedding.iso'), label: 'The debut date', section: 'basics', required: true },
    { ok: !same('details.ceremony.name') && !same('details.ceremony.address'), label: 'Venue', section: 'venue', required: true },
    {
      ok: stillSample.length === 0,
      label: stillSample.length ? `Replace the sample names in ${stillSample.map((t) => t.title).join(', ')}` : 'The 18s participants',
      section: 'traditions',
      required: true,
    },
    { ok: photos === 0, label: photos ? 'Hero and portrait photos' : 'Her photos', section: 'story' },
    { ok: !same('debut.timeline.milestones'), label: 'Her timeline', section: 'timeline' },
    { ok: galleryEmpty === 0, label: galleryEmpty ? `${galleryEmpty} gallery photo${galleryEmpty > 1 ? 's' : ''} still empty (remove or upload)` : 'Gallery photos', section: 'gallery' },
    { ok: !same('debut.celebrant.intro'), label: 'About her', section: 'story' },
    { ok: !same('rsvp.deadline'), label: 'RSVP deadline', section: 'rsvp' },
  ];
}
