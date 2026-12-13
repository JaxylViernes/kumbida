/**
 * Field editors for the invitation builder. Every field reads and writes one
 * path in the invitation content (e.g. "details.ceremony.name").
 */
import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Music, Plus, Trash2, Video, X } from 'lucide-react';
import { Field, Input, Textarea, errMsg, toast } from '../kit';
import { uploadMedia, type MediaKind } from '../media';

type Obj = Record<string, unknown>;

// ── Paths ───────────────────────────────────────────────────────────────────

export function getIn(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o == null ? undefined : (o as Obj)[k]), obj);
}

export function setIn<T>(obj: T, path: string, value: unknown): T {
  const [k, ...rest] = path.split('.');
  const src = (obj ?? (/^\d+$/.test(k) ? [] : {})) as Obj | unknown[];
  const copy = (Array.isArray(src) ? [...src] : { ...src }) as Obj;
  copy[k] = rest.length ? setIn(copy[k], rest.join('.'), value) : value;
  return copy as T;
}

/** Replace a word (e.g. the sample couple's first name) in every string of the content. */
export function replaceEverywhere<T>(obj: T, from: string, to: string): T {
  if (!from || !to || from === to) return obj;
  const re = new RegExp(`\\b${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return v.replace(re, to);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(obj) as T;
}

// ── Editing context ─────────────────────────────────────────────────────────

interface Ctx {
  value: Obj;
  set: (path: string, v: unknown) => void;
  invitationId: string;
  readOnly: boolean;
}
export const BuilderCtx = createContext<Ctx | null>(null);
export const useBuilder = () => useContext(BuilderCtx)!;

function useField<T>(path: string) {
  const { value, set, readOnly } = useBuilder();
  return [getIn(value, path) as T, (v: T) => set(path, v), readOnly] as const;
}

// ── Field types ─────────────────────────────────────────────────────────────

export function TextField({ path, label, hint, multiline, placeholder, max }: { path: string; label: ReactNode; hint?: ReactNode; multiline?: boolean | number; placeholder?: string; max?: number }) {
  const [v, set, ro] = useField<string>(path);
  return (
    <Field label={label} hint={hint}>
      {multiline ? (
        <Textarea rows={typeof multiline === 'number' ? multiline : 3} value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder={placeholder} maxLength={max} disabled={ro} />
      ) : (
        <Input value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder={placeholder} maxLength={max} disabled={ro} />
      )}
    </Field>
  );
}

/** A list of names, one per line. */
export function LinesField({ path, label, hint, rows = 4 }: { path: string; label: ReactNode; hint?: ReactNode; rows?: number }) {
  const [v, set, ro] = useField<string[]>(path);
  const [text, setText] = useState(() => (v ?? []).join('\n'));
  return (
    <Field label={label} hint={hint ?? 'One per line'}>
      <Textarea
        rows={rows}
        value={text}
        disabled={ro}
        onChange={(e) => {
          setText(e.target.value);
          set(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean));
        }}
      />
    </Field>
  );
}

/** Pairs of names, one pair per line: "Mr. A / Mrs. B". */
export function PairsField({ path, label }: { path: string; label: ReactNode }) {
  const [v, set, ro] = useField<[string, string][]>(path);
  const [text, setText] = useState(() => (v ?? []).map((p) => p.filter(Boolean).join(' / ')).join('\n'));
  return (
    <Field label={label} hint="One couple per line, separated by a slash — e.g. Mr. Antonio Ramos / Mrs. Lourdes Ramos">
      <Textarea
        rows={6}
        value={text}
        disabled={ro}
        onChange={(e) => {
          setText(e.target.value);
          set(
            e.target.value
              .split('\n')
              .map((l) => l.split('/').map((s) => s.trim()))
              .filter((p) => p[0])
              .map((p) => [p[0], p[1] ?? ''] as [string, string]),
          );
        }}
      />
    </Field>
  );
}

export function NumberField({ path, label, min = 1, max = 20, hint }: { path: string; label: ReactNode; min?: number; max?: number; hint?: ReactNode }) {
  const [v, set, ro] = useField<number>(path);
  return (
    <Field label={label} hint={hint}>
      <Input type="number" min={min} max={max} value={v ?? min} disabled={ro} onChange={(e) => set(Math.min(max, Math.max(min, Number(e.target.value) || min)))} className="max-w-[140px]" />
    </Field>
  );
}

export function ToggleField({ path, label, hint }: { path: string; label: ReactNode; hint?: ReactNode }) {
  const [v, set, ro] = useField<boolean>(path);
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={!!v} disabled={ro} onChange={(e) => set(e.target.checked)} className="mt-1 h-4 w-4 accent-[#414638]" />
      <span>
        <span className="block font-serif text-[17px] text-ink">{label}</span>
        {hint && <span className="block font-serif text-[14px] italic text-ink/55">{hint}</span>}
      </span>
    </label>
  );
}

const KIND_ICON = { image: ImagePlus, video: Video, audio: Music };
const ACCEPT = { image: 'image/*', video: 'video/mp4,video/quicktime', audio: 'audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a' };

/** Is this a demo file that shipped with the template (not the couple's own)? */
export const isSampleMedia = (v: unknown) => typeof v === 'string' && /^\/?(kumbida\/)?(photos|video|music)\//.test(v);

export function MediaField({ path, label, kind = 'image', hint }: { path: string; label: ReactNode; kind?: MediaKind; hint?: ReactNode }) {
  const [v, set, ro] = useField<string | undefined>(path);
  const { invitationId } = useBuilder();
  const [busy, setBusy] = useState(false);
  const Icon = KIND_ICON[kind];
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      set(await uploadMedia(invitationId, f, kind));
    } catch (e) {
      toast(errMsg(e), true);
    } finally {
      setBusy(false);
    }
  };
  const sample = isSampleMedia(v);
  const src = v && sample ? import.meta.env.BASE_URL + v.replace(/^\//, '') : v;
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-3">
        <div className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-olive/15 bg-[#f2eee6]">
          {v && kind === 'image' && <img src={src} alt="" className="h-full w-full object-cover" />}
          {v && kind === 'video' && <video src={src} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
          {v && kind === 'audio' && <Music size={26} className="text-olive/60" />}
          {!v && <Icon size={22} className="text-olive/35" />}
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Loader2 size={20} className="animate-spin text-olive" />
            </span>
          )}
          {sample && <span className="absolute inset-x-0 bottom-0 bg-[#7a531a]/85 py-0.5 text-center font-caps text-[8px] uppercase tracking-[0.14em] text-white">Sample</span>}
        </div>
        {!ro && (
          <div className="flex flex-col items-start gap-1.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-olive/25 bg-white px-3.5 py-1.5 font-caps text-[10px] uppercase tracking-[0.16em] text-olive hover:border-olive">
              <Icon size={13} /> {v ? 'Replace' : 'Upload'}
              <input type="file" accept={ACCEPT[kind]} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            {v && (
              <button type="button" onClick={() => set('')} className="inline-flex items-center gap-1 font-caps text-[9.5px] uppercase tracking-[0.14em] text-[#86322a]/70 hover:text-[#86322a]">
                <X size={12} /> Remove
              </button>
            )}
          </div>
        )}
      </div>
    </Field>
  );
}

/** A colour palette: name + hex per swatch. */
export function SwatchesField({ path, label, max = 8 }: { path: string; label: ReactNode; max?: number }) {
  const [v, set, ro] = useField<{ name: string; hex: string }[]>(path);
  const list = v ?? [];
  const update = (i: number, patch: Partial<{ name: string; hex: string }>) => set(list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <Field label={label}>
      <div className="space-y-2">
        {list.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(s.hex) ? s.hex : '#cccccc'} disabled={ro} onChange={(e) => update(i, { hex: e.target.value })} className="h-10 w-12 cursor-pointer rounded-[6px] border border-olive/20 bg-white p-1" aria-label={`Colour ${i + 1}`} />
            <Input value={s.name} disabled={ro} onChange={(e) => update(i, { name: e.target.value })} placeholder="Colour name" />
            {!ro && (
              <button type="button" aria-label="Remove colour" onClick={() => set(list.filter((_, j) => j !== i))} className="rounded-full p-2 text-[#86322a]/60 hover:bg-[#86322a]/10">
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
        {!ro && list.length < max && (
          <button type="button" onClick={() => set([...list, { name: '', hex: '#c6a46c' }])} className="inline-flex items-center gap-1.5 font-caps text-[10px] uppercase tracking-[0.16em] text-olive underline decoration-gold/50 underline-offset-4">
            <Plus size={13} /> Add a colour
          </button>
        )}
      </div>
    </Field>
  );
}

/**
 * A repeatable group (story chapters, photos, schedule…). `children` renders
 * one item's fields, given the item's base path.
 */
export function ListField({
  path,
  label,
  itemLabel,
  newItem,
  max = 12,
  min = 0,
  children,
}: {
  path: string;
  label: ReactNode;
  itemLabel: (item: Obj, i: number) => string;
  newItem: () => Obj;
  max?: number;
  min?: number;
  children: (base: string, i: number) => ReactNode;
}) {
  const [v, set, ro] = useField<Obj[]>(path);
  const list = v ?? [];
  const move = (i: number, d: number) => {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set(next);
  };
  return (
    <div>
      <p className="mb-2 font-caps text-[10px] uppercase tracking-[0.2em] text-olive/80">{label}</p>
      <div className="space-y-3">
        {list.map((item, i) => (
          <details key={i} className="group rounded-[8px] border border-olive/12 bg-white open:shadow-[0_8px_24px_-18px_rgba(60,50,30,.5)]" open={list.length <= 2}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3">
              <span className="truncate font-serif text-[17px] text-ink">
                <span className="mr-2 font-caps text-[10px] tracking-[0.16em] text-gold">{i + 1}</span>
                {itemLabel(item, i) || 'Untitled'}
              </span>
              {!ro && (
                <span className="flex shrink-0 gap-0.5" onClick={(e) => e.preventDefault()}>
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-olive/50 hover:bg-olive/10 disabled:opacity-30">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-olive/50 hover:bg-olive/10 disabled:opacity-30">
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove"
                    disabled={list.length <= min}
                    onClick={() => confirm('Remove this item?') && set(list.filter((_, j) => j !== i))}
                    className="rounded-full p-1.5 text-[#86322a]/60 hover:bg-[#86322a]/10 disabled:opacity-30"
                  >
                    <Trash2 size={14} />
                  </button>
                </span>
              )}
            </summary>
            <div className="space-y-4 border-t border-olive/10 px-4 py-4">{children(`${path}.${i}`, i)}</div>
          </details>
        ))}
      </div>
      {!ro && list.length < max && (
        <button type="button" onClick={() => set([...list, newItem()])} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-dashed border-olive/30 px-4 py-2 font-caps text-[10px] uppercase tracking-[0.16em] text-olive hover:border-olive">
          <Plus size={13} /> Add
        </button>
      )}
    </div>
  );
}

/** Two fields side by side on wider screens. */
export const Row = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;

export function Group({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 border-t border-olive/10 pt-6 first:border-0 first:pt-0">
      <legend className="float-left mb-1 w-full">
        <span className="block font-serif text-[21px] text-olive">{title}</span>
        {hint && <span className="block font-serif text-[15px] italic text-ink/55">{hint}</span>}
      </legend>
      <div className="clear-both space-y-4">{children}</div>
    </fieldset>
  );
}
