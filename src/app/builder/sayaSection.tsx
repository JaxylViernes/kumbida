/** The builder's extra "Gown" section, shown only for the Saya design. */
import { Field, Select } from '../kit';
import { Group, ListField, MediaField, NumberField, Row, TextField, ToggleField, getIn, useBuilder } from './fields';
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

export const SAYA_SECTION: SectionDef = {
  id: 'gown',
  title: 'The gown',
  blurb: 'Colours, her cutout photo, the flowers, pockets and the wording',
  render: () => (
    <>
      <Group title="Look and feel">
        <Row>
          <Choice path="saya.colorway" label="Colours" options={[['peony', 'Peony (pink)'], ['sampaguita', 'Sampaguita (white and green)'], ['bougainvillea', 'Bougainvillea (hot pink and orange)'], ['asul', 'Asul (hydrangea blue)']]} />
          <Choice path="saya.lang" label="Language of the wording" options={[['tl', 'Taglish'], ['en', 'English']]} />
        </Row>
      </Group>
      <Group title="Her in the flower" hint="Never altered: the picture is placed as it is. With no cutout she appears as a headless couture mannequin wearing the gown.">
        <MediaField path="saya.cutout" label="Cutout photo (transparent PNG)" kind="image" />
        <Choice path="saya.cutoutKind" label="What the picture shows" options={[['none', 'No cutout (mannequin)'], ['full', 'Full body: the skirt flows from behind her'], ['waist', 'Waist up: she rises from the flower skirt'], ['portrait', 'Ordinary portrait inside the open flower']]} />
        <Row>
          <NumberField path="saya.waist" label="Waistline (0 top to 1 bottom)" min={0} max={1} />
          <NumberField path="saya.scale" label="Size (0.6 to 1.4)" min={0.6} max={1.4} />
        </Row>
      </Group>
      <Group title="Flowers and RSVP">
        <ToggleField path="saya.rsvpClosed" label="Close the RSVP" hint="Guests who already replied keep their flower and share card." />
        <ToggleField path="saya.showNames" label="Show first names next to the flowers" hint="Off by default. Guests only ever see first names." />
      </Group>
      <Group title="Letters in the pockets" hint="Notes from the family waiting in the gown's pockets before guests add their own.">
        <ListField path="saya.pockets" label="Letters" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', text: '' })} max={12}>
          {(base) => (
            <>
              <TextField path={`${base}.name`} label="From" />
              <TextField path={`${base}.text`} label="Letter" max={200} />
            </>
          )}
        </ListField>
      </Group>
      <Group title="Secret message" hint="Found by tapping the little bud at the very bottom eighteen times. Leave blank for no bud.">
        <TextField path="saya.secretMessage" label="Message from the host" multiline={3} max={400} />
      </Group>
      <Group title="Wording" hint="Any line can be changed. Blank keeps the default.">
        <TextField path="saya.words.secret" label="Opening line (on the bud)" />
        <TextField path="saya.words.hold" label="Hold to bloom" />
        <TextField path="saya.words.kicker" label="Hero line" />
        <TextField path="saya.words.follow" label="Follow the gown" />
        <TextField path="saya.words.rsvpTitle" label="RSVP title" />
        <TextField path="saya.words.thanksNo" label="After “no”" />
        <TextField path="saya.words.ballLine" label="Closing line" />
      </Group>
    </>
  ),
};
