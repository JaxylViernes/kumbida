/**
 * Catalog: designs, packages, add-ons and coupons (admins only).
 * One small table editor drives all four.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { TEMPLATES } from '../../templates/registry';
import { usePageTitle } from '../../site/ui';
import { Badge, Button, Card, Empty, ErrorNote, Field, Input, Modal, PageTitle, Select, Spinner, TabLinks, Textarea, fmtDate, must, peso, useAction, useLoad } from '../kit';
import { ADMIN } from '../adminPath';

type Obj = Record<string, unknown>;

type Col =
  | { key: string; label: string; type: 'text' | 'slug' | 'code'; required?: boolean; hint?: string }
  | { key: string; label: string; type: 'longtext' | 'lines'; hint?: string }
  | { key: string; label: string; type: 'money' | 'int'; required?: boolean; hint?: string }
  | { key: string; label: string; type: 'bool'; hint?: string }
  | { key: string; label: string; type: 'date'; hint?: string }
  | { key: string; label: string; type: 'choice'; options: [string, string][] };

interface TableDef {
  table: 'templates' | 'packages' | 'addons' | 'coupons';
  title: string;
  order: string;
  cols: Col[];
  /** what a row looks like in the list */
  summary: (r: Obj) => { title: ReactNode; sub?: ReactNode; right?: ReactNode };
  blank: Obj;
  canDelete?: boolean;
  intro?: ReactNode;
}

const DEFS: TableDef[] = [
  {
    table: 'templates',
    title: 'Designs',
    order: 'sort',
    intro: 'Which designs are for sale, and in what order. The designs themselves live in the code.',
    blank: { active: true, sort: 10, tags: [] },
    cols: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'slug', required: true, hint: 'Must match a design in the code' },
      { key: 'layout_key', label: 'Layout', type: 'choice', options: [...new Set(TEMPLATES.map((t) => t.layout))].map((l) => [l, l]) },
      { key: 'tagline', label: 'Tagline', type: 'text' },
      { key: 'description', label: 'Description', type: 'longtext' },
      { key: 'tags', label: 'Tags', type: 'lines' },
      { key: 'sort', label: 'Sort order', type: 'int' },
      { key: 'active', label: 'For sale', type: 'bool' },
    ],
    summary: (r) => ({ title: String(r.name), sub: `/${r.slug} · ${r.layout_key}`, right: r.active ? <Badge tone="green">For sale</Badge> : <Badge>Hidden</Badge> }),
  },
  {
    table: 'packages',
    title: 'Packages',
    order: 'sort',
    blank: { active: true, sort: 10, features: [], revision_limit: 1, includes_video: false, includes_guestbook: false, price: 0 },
    cols: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'slug', required: true },
      { key: 'price', label: 'Price (₱)', type: 'money', required: true },
      { key: 'compare_price', label: 'Crossed-out “was” price (₱)', type: 'money', hint: 'Shown crossed out with a Sale tag. Leave empty to end the sale' },
      { key: 'description', label: 'Description', type: 'longtext' },
      { key: 'features', label: 'Features', type: 'lines', hint: 'One per line. Shown on the pricing page' },
      { key: 'revision_limit', label: 'Revisions after publishing', type: 'int', hint: '99 = unlimited' },
      { key: 'includes_video', label: 'Includes intro video', type: 'bool' },
      { key: 'includes_guestbook', label: 'Includes guestbook', type: 'bool' },
      { key: 'sort', label: 'Sort order', type: 'int' },
      { key: 'active', label: 'For sale', type: 'bool' },
    ],
    summary: (r) => ({ title: String(r.name), sub: `${r.revision_limit} revisions · /${r.slug}`, right: <span className="font-serif text-[18px]">{peso(Number(r.price))}{!r.active && <> <Badge>Hidden</Badge></>}</span> }),
  },
  {
    table: 'addons',
    title: 'Add-ons',
    order: 'sort',
    blank: { active: true, sort: 10, price: 0 },
    intro: 'Tip: the “extra-revision” add-on gives an order one more revision automatically.',
    cols: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'slug', required: true },
      { key: 'price', label: 'Price (₱)', type: 'money', required: true },
      { key: 'description', label: 'Description', type: 'longtext' },
      { key: 'sort', label: 'Sort order', type: 'int' },
      { key: 'active', label: 'For sale', type: 'bool' },
    ],
    summary: (r) => ({ title: String(r.name), sub: `/${r.slug}`, right: <span className="font-serif text-[18px]">{peso(Number(r.price))}{!r.active && <> <Badge>Hidden</Badge></>}</span> }),
  },
  {
    table: 'coupons',
    title: 'Coupons',
    order: 'created_at.desc',
    canDelete: true,
    blank: { kind: 'percent', active: true, value: 10 },
    cols: [
      { key: 'code', label: 'Code', type: 'code', required: true, hint: 'Customers type this at checkout' },
      { key: 'kind', label: 'Type', type: 'choice', options: [['percent', 'Percent off'], ['fixed', 'Fixed amount off (₱)']] },
      { key: 'value', label: 'Value', type: 'money', required: true },
      { key: 'max_uses', label: 'Maximum uses', type: 'int', hint: 'Empty = unlimited' },
      { key: 'expires_at', label: 'Expires on', type: 'date', hint: 'Empty = never' },
      { key: 'active', label: 'Active', type: 'bool' },
    ],
    summary: (r) => ({
      title: <span className="font-mono tracking-wide">{String(r.code)}</span>,
      sub: `${r.kind === 'percent' ? `${Number(r.value)}% off` : `${peso(Number(r.value))} off`} · used ${r.used_count}${r.max_uses ? ` of ${r.max_uses}` : ''}${r.expires_at ? ` · until ${fmtDate(String(r.expires_at))}` : ''}`,
      right: r.active ? <Badge tone="green">Active</Badge> : <Badge>Off</Badge>,
    }),
  },
];

export default function Catalog() {
  usePageTitle('Catalog');
  return (
    <>
      <PageTitle eyebrow="Admin" title="Catalog" />
      <div className="mb-6">
        <TabLinks tabs={DEFS.map((d) => ({ to: `${ADMIN}/catalog/${d.table}`, label: d.title }))} />
      </div>
      <Routes>
        {DEFS.map((d) => (
          <Route key={d.table} path={d.table} element={<TableEditor def={d} />} />
        ))}
        <Route path="*" element={<Navigate to={`${ADMIN}/catalog/templates`} replace />} />
      </Routes>
    </>
  );
}

function TableEditor({ def }: { def: TableDef }) {
  const [col, dir] = def.order.split('.');
  const { data, error, loading, reload } = useLoad(() => must(supabase.from(def.table).select('*').order(col, { ascending: dir !== 'desc' })), [def.table]);
  const rows = (data ?? []) as Obj[];
  const [editing, setEditing] = useState<Obj | null>(null);
  const { run } = useAction();
  const missing = def.table === 'templates' ? TEMPLATES.filter((t) => !rows.some((r) => r.slug === t.slug)) : [];

  return (
    <Card
      title={def.title}
      action={
        <Button size="sm" onClick={() => setEditing({ ...def.blank })}>
          <Plus size={13} /> Add
        </Button>
      }
    >
      {def.intro && <p className="-mt-2 mb-4 font-serif text-[15.5px] italic text-ink/60">{def.intro}</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {missing.length > 0 && (
        <div className="mb-4 rounded-[8px] bg-[#f6e7c8] px-4 py-3 font-serif text-[15.5px] text-[#7a531a]">
          Designs in the code that aren’t in the shop yet:{' '}
          {missing.map((t) => (
            <button
              key={t.slug}
              className="mr-2 underline underline-offset-4"
              onClick={() => setEditing({ ...def.blank, name: t.name, slug: t.slug, layout_key: t.layout, tagline: t.tagline, description: t.description, tags: t.tags.map((x) => x.toLowerCase()) })}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>Nothing here yet.</Empty>
      ) : (
        <ul className="divide-y divide-olive/10">
          {rows.map((r) => {
            const s = def.summary(r);
            return (
              <li key={String(r.id)} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-serif text-[18px] text-ink">{s.title}</p>
                  {s.sub && <p className="truncate font-serif text-[14.5px] italic text-ink/55">{s.sub}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {s.right}
                  <button aria-label="Edit" onClick={() => setEditing(r)} className="rounded-full p-2 text-olive/60 hover:bg-olive/10 hover:text-olive">
                    <Pencil size={15} />
                  </button>
                  {def.canDelete && (
                    <button
                      aria-label="Delete"
                      onClick={() =>
                        confirm('Delete this for good?') &&
                        run(async () => {
                          await must(supabase.from(def.table).delete().eq('id', String(r.id)));
                          reload();
                        }, 'Deleted')
                      }
                      className="rounded-full p-2 text-[#86322a]/60 hover:bg-[#86322a]/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <RowForm def={def} row={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </Card>
  );
}

function RowForm({ def, row, onClose, onSaved }: { def: TableDef; row: Obj; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState<Obj>(row);
  const { busy, run } = useAction();
  const set = (k: string, x: unknown) => setV((cur) => ({ ...cur, [k]: x }));
  const isNew = !row.id;

  const save = () =>
    run(async () => {
      const out: Obj = {};
      for (const c of def.cols) {
        let x = v[c.key];
        if (c.type === 'money' || c.type === 'int') x = x === '' || x === undefined || x === null ? null : Number(x);
        if (c.type === 'code' && typeof x === 'string') x = x.trim().toUpperCase();
        if (c.type === 'slug' && typeof x === 'string') x = x.trim().toLowerCase();
        if (c.type === 'date') x = x ? new Date(String(x).slice(0, 10) + 'T23:59:59+08:00').toISOString() : null;
        if ('required' in c && c.required && (x === null || x === undefined || x === '')) throw new Error(`${c.label} is required.`);
        out[c.key] = x;
      }
      if (isNew) await must(supabase.from(def.table).insert(out));
      else await must(supabase.from(def.table).update(out).eq('id', String(row.id)));
      onSaved();
      onClose();
    }, 'Saved');

  return (
    <Modal title={`${isNew ? 'Add' : 'Edit'} ${def.title.toLowerCase().replace(/s$/, '')}`} onClose={onClose}>
      <div className="space-y-4">
        {def.cols.map((c) => {
          const x = v[c.key];
          switch (c.type) {
            case 'bool':
              return (
                <label key={c.key} className="flex items-center gap-3 font-serif text-[17px]">
                  <input type="checkbox" checked={!!x} onChange={(e) => set(c.key, e.target.checked)} className="h-4 w-4 accent-[#414638]" />
                  {c.label}
                </label>
              );
            case 'longtext':
              return (
                <Field key={c.key} label={c.label} hint={c.hint}>
                  <Textarea value={(x as string) ?? ''} onChange={(e) => set(c.key, e.target.value)} />
                </Field>
              );
            case 'lines':
              return (
                <Field key={c.key} label={c.label} hint={c.hint ?? 'One per line'}>
                  <Textarea rows={5} value={((x as string[]) ?? []).join('\n')} onChange={(e) => set(c.key, e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} />
                </Field>
              );
            case 'choice':
              return (
                <Field key={c.key} label={c.label}>
                  <Select value={(x as string) ?? c.options[0][0]} onChange={(e) => set(c.key, e.target.value)}>
                    {c.options.map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </Select>
                </Field>
              );
            case 'date':
              return (
                <Field key={c.key} label={c.label} hint={c.hint}>
                  <Input type="date" value={x ? String(x).slice(0, 10) : ''} onChange={(e) => set(c.key, e.target.value)} />
                </Field>
              );
            default:
              return (
                <Field key={c.key} label={c.label} hint={c.hint}>
                  <Input
                    value={x === null || x === undefined ? '' : String(x)}
                    inputMode={c.type === 'money' || c.type === 'int' ? 'decimal' : undefined}
                    onChange={(e) => set(c.key, e.target.value)}
                    disabled={c.type === 'slug' && !isNew && def.table === 'templates'}
                  />
                </Field>
              );
          }
        })}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button busy={busy} onClick={save}>
          Save
        </Button>
      </div>
    </Modal>
  );
}
