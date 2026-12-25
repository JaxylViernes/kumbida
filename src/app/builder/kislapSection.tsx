/** The builder's extra "Photobooth" section, shown only for the Kislap design. */
import { Field, Select } from '../kit';
import { Group, ListField, MediaField, Row, TextField, ToggleField, getIn, useBuilder } from './fields';
import type { SectionDef } from './sections';

function Choice({ path, label, options, hint }: { path: string; label: string; options: [string, string][]; hint?: string }) {
  const { value, set, readOnly } = useBuilder();
  const v = (getIn(value, path) as string) || options[0][0];
  return (
    <Field label={label} hint={hint}>
      <Select value={v} disabled={readOnly} onChange={(e) => set(path, e.target.value)}>
        {options.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export const KISLAP_SECTION: SectionDef = {
  id: 'photobooth',
  title: 'Photobooth',
  blurb: 'Occasion, colours, the strip and the wording',
  render: () => (
    <>
      <Group title="Look and feel">
        <Row>
          <Choice path="kislap.occasion" label="Occasion" options={[['wedding', 'Wedding'], ['debut', 'Debut'], ['birthday', 'Birthday']]} hint="Changes the section names and the wording." />
          <Choice path="kislap.colorway" label="Colours" options={[['cherry', 'Cherry (red velvet)'], ['matcha', 'Matcha (green)'], ['ube', 'Ube (purple)']]} hint="Matcha and Ube recolour the page; the booth picture stays red for now." />
        </Row>
        <Choice path="kislap.lang" label="Language of the wording" options={[['tl', 'Taglish'], ['en', 'English']]} />
      </Group>
      <Group title="The photo strip" hint="Three photos for the strip that prints in the opening. The fourth frame is the invitation itself.">
        <MediaField path="kislap.strip.0" label="Photo 1" />
        <MediaField path="kislap.strip.1" label="Photo 2" />
        <MediaField path="kislap.strip.2" label="Photo 3" />
        <TextField path="kislap.notes.0" label="Handwritten note on the back of photo 1" max={70} />
        <TextField path="kislap.notes.1" label="Note on photo 2" max={70} />
        <TextField path="kislap.notes.2" label="Note on photo 3" max={70} />
      </Group>
      <Group title="The people page" hint="The entourage, the 18 Roses and Candles, or the barkada. A wedding with an entourage list fills this in by itself.">
        <ListField path="kislap.people" label="People" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', role: '' })} max={80}>
          {(base) => (
            <>
              <Row>
                <TextField path={`${base}.name`} label="Name" />
                <TextField path={`${base}.role`} label="Role (optional)" placeholder="Bridesmaid, 18th Rose…" />
              </Row>
              <MediaField path={`${base}.photo`} label="Photo (optional)" />
            </>
          )}
        </ListField>
      </Group>
      <Group title="Wording">
        <TextField path="kislap.words.pasok" label="Sticker on the booth" placeholder="Pasok ka!" />
        <TextField path="kislap.words.cue" label="Scroll cue" placeholder="Baba pa, may chika pa" />
        <TextField path="kislap.words.byeTitle" label="Closing sign" placeholder="Kita-kits!" />
        <TextField path="kislap.words.byeLine" label="Closing line" />
        <ToggleField path="kislap.rsvpClosed" label="Close the RSVP booth" hint="Guests who already replied still see their stub." />
      </Group>
    </>
  ),
};
