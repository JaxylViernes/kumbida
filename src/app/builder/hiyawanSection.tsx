/** The builder's extra "Concert" section, shown only for the Hiyawan design. */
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

export const HIYAWAN_SECTION: SectionDef = {
  id: 'concert',
  title: 'The concert',
  blurb: 'Occasion, colours, the setlist, the lineup and the wording',
  render: () => (
    <>
      <Group title="Look and feel">
        <Row>
          <Choice path="hiyawan.occasion" label="Occasion" options={[['debut', 'Debut'], ['wedding', 'Wedding'], ['birthday', 'Birthday']]} hint="Changes the tour name and the wording." />
          <Choice path="hiyawan.colorway" label="Colours" options={[['coral', 'Coral (red and lime)'], ['bughaw', 'Bughaw (blue and silver)'], ['rosas', 'Rosas (rose and champagne)']]} />
        </Row>
        <Choice path="hiyawan.lang" label="Language of the wording" options={[['tl', 'Taglish'], ['en', 'English']]} />
        <TextField path="hiyawan.tourName" label="Tour name" placeholder="The Eighteen Tour" max={40} hint="Leave blank to use the occasion's name." />
        <Row>
          <NumberField path="hiyawan.age" label="Age (birthdays)" min={1} max={120} />
          <ToggleField path="hiyawan.hideAge" label="Keep the age secret" hint="Birthday tour becomes “The Birthday Tour”." />
        </Row>
      </Group>
      <Group title="RSVP and the crowd">
        <ToggleField path="hiyawan.rsvpClosed" label="Close the RSVP" hint="Guests who already replied still keep their ticket and light stick." />
        <ToggleField path="hiyawan.showCrowd" label="Show a rounded count of guests who are coming" hint="Shown as “mga 120”, only once five or more have said yes. Off by default." />
      </Group>
      <Group title="Setlist" hint="The programme, written like a setlist. Leave empty to use the day's schedule. On the day, the current item lights up.">
        <ListField path="hiyawan.setlist" label="Items" itemLabel={(p) => String(p.title ?? '')} newItem={() => ({ time: '', title: '', note: '' })} max={20}>
          {(base) => (
            <>
              <Row>
                <TextField path={`${base}.time`} label="Time" placeholder="6:45 PM" />
                <TextField path={`${base}.title`} label="Song title" placeholder="Grand entrance" />
              </Row>
              <TextField path={`${base}.note`} label="Note (optional)" />
            </>
          )}
        </ListField>
      </Group>
      <Group title="The lineup" hint="Tier 1 are the headliners (big), 2 the support acts, 3 the rest. A wedding with an entourage list fills this in by itself. Up to 80 people.">
        <ListField path="hiyawan.people" label="People" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', role: '', tier: 2 })} max={80}>
          {(base) => (
            <Row>
              <TextField path={`${base}.name`} label="Name" />
              <TextField path={`${base}.role`} label="Role (optional)" placeholder="18th Rose, Bridesmaid…" />
              <Choice path={`${base}.tier`} label="Tier" options={[['2', '2 · Support'], ['1', '1 · Headliner'], ['3', '3 · Everyone else']]} />
            </Row>
          )}
        </ListField>
      </Group>
      <Group title="Fan wall banners" hint="Cardboard signs from the host (and the people closest to you).">
        <ListField path="hiyawan.banners" label="Banners" itemLabel={(p) => String(p.name ?? '')} newItem={() => ({ name: '', text: '' })} max={12}>
          {(base) => (
            <>
              <TextField path={`${base}.name`} label="From" />
              <TextField path={`${base}.text`} label="Banner" max={120} />
            </>
          )}
        </ListField>
      </Group>
      <Group title="Secret message" hint="Hidden under the drummer's cymbal at the very bottom: tap it three times.">
        <TextField path="hiyawan.hostMessage" label="Message from the host" multiline={3} max={400} />
      </Group>
      <Group title="Wording" hint="Any line can be changed. Blank keeps the default.">
        <TextField path="hiyawan.words.tear" label="Opening: tear the ticket" />
        <TextField path="hiyawan.words.doors" label="Countdown title" />
        <TextField path="hiyawan.words.rsvpTitle" label="RSVP title" />
        <TextField path="hiyawan.words.thanksYes" label="After “yes”" />
        <TextField path="hiyawan.words.thanksNo" label="After “no”" />
        <TextField path="hiyawan.words.finaleLine1" label="Finale, line 1" />
        <TextField path="hiyawan.words.finaleLine2" label="Finale, line 2" />
      </Group>
    </>
  ),
};
