/** The builder's extra "Baby" section, shown only for the Munting Anghel design. */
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

export const ANGHEL_SECTION: SectionDef = {
  id: 'baby',
  title: 'The baby',
  blurb: 'Photo, details, the month-by-month album and the wording',
  render: () => (
    <>
      <Group title="Names" hint="Put the baby’s first name in the first name box of “Couple & date” and leave the second box empty. The godparents go under “Entourage”; the parents are the two parent lists there.">
        <span />
      </Group>
      <Group title="Look and feel">
        <Row>
          <Choice path="anghel.colorway" label="Colours" options={[['mantikilya', 'Mantikilya (butter and peach)'], ['langit', 'Langit (baby blue)'], ['rosas', 'Rosas (blush pink)']]} />
          <Choice path="anghel.lang" label="Language of the wording" options={[['tl', 'Taglish'], ['en', 'English']]} />
        </Row>
        <Choice path="anghel.tone" label="Skin tone of the drawn baby" hint="Only used where there is no photo yet." options={[['0', 'Light'], ['1', 'Medium'], ['2', 'Tan'], ['3', 'Deep']]} />
      </Group>
      <Group title="The portrait" hint="The big photo at the top of the invitation. A portrait (tall) photo works best.">
        <MediaField path="anghel.hero" label="Baby’s portrait" />
      </Group>
      <Group title="About the baby" hint="Small labels that appear as name tags. Leave any of them empty to hide it.">
        <Row>
          <TextField path="anghel.nickname" label="What you call them" max={30} placeholder="Amy" />
          <TextField path="anghel.born" label="Born on" max={40} placeholder="June 4, 2026" />
        </Row>
        <Row>
          <TextField path="anghel.weight" label="Weight" max={20} placeholder="3.2 kg" />
          <TextField path="anghel.length" label="Length" max={20} placeholder="50 cm" />
        </Row>
        <TextField path="anghel.about" label="A few words about the baby" multiline max={240} hint="Empty uses a sweet default line." />
      </Group>
      <Group title="Month-by-month album" hint="Add one photo for each month, or for each milestone (first smile, first bath…). Guests swipe through them and tap to enlarge. The more, the better.">
        <ListField path="anghel.album" label="Photos" itemLabel={(p) => String(p.label ?? 'Photo')} newItem={() => ({ label: '', caption: '' })} max={24}>
          {(base) => (
            <>
              <Row>
                <TextField path={`${base}.label`} label="Label" max={24} placeholder="3 months" />
                <TextField path={`${base}.caption`} label="Caption" max={70} placeholder="Loves her hands" />
              </Row>
              <MediaField path={`${base}.photo`} label="Photo" />
            </>
          )}
        </ListField>
      </Group>
      <Group title="Wording">
        <TextField path="anghel.words.kicker" label="Line above the name" placeholder="Ang binyag ni" />
        <TextField path="anghel.words.invite" label="Invitation line" multiline max={200} />
        <TextField path="anghel.words.meetText" label="“Meet the baby” text" multiline max={240} />
        <ToggleField path="anghel.rsvpClosed" label="Close the replies" hint="Guests who already replied still see their answer." />
      </Group>
    </>
  ),
};
