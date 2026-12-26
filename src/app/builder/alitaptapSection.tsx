/** The builder's extra "Forest" section, shown only for the Alitaptap design. */
import { Field, Select } from '../kit';
import { Group, ListField, NumberField, Row, TextField, ToggleField, getIn, useBuilder } from './fields';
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

export const ALITAPTAP_SECTION: SectionDef = {
  id: 'forest',
  title: 'The forest',
  blurb: 'Occasion, colours, the keepers, lanterns, a secret note and the wording',
  render: () => (
    <>
      <Group title="Look and feel">
        <Row>
          <Choice path="alitaptap.occasion" label="Occasion" options={[['wedding', 'Wedding'], ['debut', 'Debut'], ['birthday', 'Birthday']]} hint="A debut blooms eighteen orchids; a birthday blooms one per milestone." />
          <Choice path="alitaptap.colorway" label="Colours" options={[['gubat', 'Gubat (forest night)'], ['liwayway', 'Bukang-liwayway (misty dawn)'], ['buwan', 'Asul na Buwan (silver blue)']]} />
        </Row>
        <Choice path="alitaptap.lang" label="Language of the wording" options={[['tl', 'Taglish'], ['en', 'English']]} />
        <Row>
          <NumberField path="alitaptap.age" label="Age (birthdays)" min={1} max={120} />
          <ToggleField path="alitaptap.hideAge" label="Keep the age secret" />
        </Row>
      </Group>
      <Group title="RSVP and the fireflies">
        <ToggleField path="alitaptap.rsvpClosed" label="Close the RSVP" hint="Guests who already replied keep their firefly and share card." />
        <ToggleField path="alitaptap.showCount" label="Show a rounded count of guests who are coming" hint="Shown as “mga 40”, only once five or more have said yes, rounded to the nearest 5. Off by default." />
      </Group>
      <Group title="Milestones (birthdays)" hint="One orchid blooms for each. Leave empty for other occasions.">
        <ListField path="alitaptap.milestones" label="Milestones" itemLabel={(p) => String(p.text ?? '')} newItem={() => ({ text: '' })} max={20}>
          {(base) => <TextField path={`${base}.text`} label="Milestone" max={80} />}
        </ListField>
      </Group>
      <Group title="The keepers" hint="Names that hang on leaves. A wedding with an entourage list fills this in by itself. Up to 80 people.">
        <ListField path="alitaptap.people" label="People" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', role: '', group: '' })} max={80}>
          {(base) => (
            <Row>
              <TextField path={`${base}.name`} label="Name" />
              <TextField path={`${base}.role`} label="Role (optional)" placeholder="Bridesmaid, 18th Rose…" />
              <TextField path={`${base}.group`} label="Branch" placeholder="18 Orchids" hint="People with the same branch hang together." />
            </Row>
          )}
        </ListField>
      </Group>
      <Group title="Lanterns" hint="Wishes from the host and the people closest to you, floating before guests add their own.">
        <ListField path="alitaptap.lanterns" label="Lanterns" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', text: '' })} max={12}>
          {(base) => (
            <>
              <TextField path={`${base}.name`} label="From" />
              <TextField path={`${base}.text`} label="Wish" max={140} />
            </>
          )}
        </ListField>
      </Group>
      <Group title="Secret note" hint="Guests who find the five hidden creatures in the forest unlock this. Leave blank for no hidden creatures.">
        <TextField path="alitaptap.hostMessage" label="Note from the host" multiline={3} max={400} />
      </Group>
      <Group title="Wording" hint="Any line can be changed. Blank keeps the default.">
        <TextField path="alitaptap.words.ask" label="Opening question" />
        <TextField path="alitaptap.words.tabi" label="Opening button" />
        <TextField path="alitaptap.words.answer" label="The forest's answer" />
        <TextField path="alitaptap.words.rsvpTitle" label="RSVP title" />
        <TextField path="alitaptap.words.thanksYes" label="After “yes”" />
        <TextField path="alitaptap.words.thanksNo" label="After “no”" />
        <TextField path="alitaptap.words.closingLine" label="Closing line" />
      </Group>
    </>
  ),
};
