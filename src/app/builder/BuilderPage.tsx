/**
 * The invitation builder: guided sections on the left, a live phone preview on
 * the right. Edits autosave to the invitation's working copy; guests only see
 * changes after the team publishes them.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Circle, Eye, ExternalLink, Lock, RefreshCw, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { deepMerge } from '../../lib/merge';
import { findTemplate, isDebutLayout } from '../../templates/registry';
import type { InvitationConfig } from '../../invitation/config/invitation';
import { usePageTitle } from '../../site/ui';
import { AccountShell, Button, ErrorNote, Field, Input, InvitationBadge, Spinner, errMsg, must, previewUrl, rpc, siteUrl, toast, useAction, useLoad, type Invitation, type Order } from '../kit';
import { BuilderCtx, isSampleMedia, setIn } from './fields';
import { SECTIONS as WEDDING_SECTIONS, checklist, clearSampleMedia, countSampleMedia, derive } from './sections';
import { DEBUT_SECTIONS, debutChecklist } from './debutSections';
import { ALITAPTAP_SECTION } from './alitaptapSection';
import { SAYA_SECTION } from './sayaSection';
import { HIYAWAN_SECTION } from './hiyawanSection';
import { KISLAP_SECTION } from './kislapSection';
import { ANGHEL_SECTION } from './anghelSection';
import { ADMIN } from '../adminPath';

type Obj = Record<string, unknown>;
type Loaded = Invitation & { order: Order };

/** The preview iframe reads the content from here (same origin). */
export const PREVIEW_KEY = 'kumbida-preview';
/** order states that mean the money is in; before these every preview is watermarked */
const PAID_STATES = ['paid', 'in_review', 'changes_requested', 'published', 'completed'];

export default function BuilderPage({ staff = false }: { staff?: boolean }) {
  const { id = '' } = useParams();
  const { data, error, reload } = useLoad(async () => {
    const row = await must(supabase.from('invitations').select('*, order:orders(*)').eq('id', id).single());
    return row as unknown as Loaded;
  }, [id]);
  usePageTitle('Edit invitation');
  if (error) return <AccountShell><ErrorNote>{error}</ErrorNote></AccountShell>;
  if (!data) return <AccountShell><Spinner /></AccountShell>;
  return <Editor key={data.id + data.status} inv={data} staff={staff} reload={reload} />;
}

function Editor({ inv, staff, reload }: { inv: Loaded; staff: boolean; reload: () => void }) {
  const template = findTemplate(inv.template_slug);
  const sample = template?.sample;
  const SECTIONS = template?.layout === 'saya' ? [DEBUT_SECTIONS[0], SAYA_SECTION, ...DEBUT_SECTIONS.slice(1)] : isDebutLayout(template?.layout) ? DEBUT_SECTIONS : template?.layout === 'anghel' ? [WEDDING_SECTIONS[0], ANGHEL_SECTION, ...WEDDING_SECTIONS.slice(1)] : template?.layout === 'kislap' ? [WEDDING_SECTIONS[0], KISLAP_SECTION, ...WEDDING_SECTIONS.slice(1)] : template?.layout === 'hiyawan' ? [WEDDING_SECTIONS[0], HIYAWAN_SECTION, ...WEDDING_SECTIONS.slice(1)] : template?.layout === 'alitaptap' ? [WEDDING_SECTIONS[0], ALITAPTAP_SECTION, ...WEDDING_SECTIONS.slice(1)] : WEDDING_SECTIONS;
  const [params, setParams] = useSearchParams();
  const section = params.get('s') || SECTIONS[0].id;
  const [value, setValue] = useState<InvitationConfig>(() => derive(deepMerge(sample!, inv.draft_config ?? inv.config ?? {})));
  const [state, setState] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const readOnly = !staff && inv.status !== 'draft';
  const latest = useRef(value);
  latest.current = value;

  // ── preview ──
  const pushPreview = useCallback(() => {
    try {
      localStorage.setItem(PREVIEW_KEY, JSON.stringify({ template: inv.template_slug, config: latest.current, paid: staff || PAID_STATES.includes(inv.order.status) }));
    } catch {
      /* storage full: preview keeps the last version */
    }
    setPreviewKey((k) => k + 1);
  }, [inv.template_slug, inv.order.status, staff]);
  useEffect(pushPreview, [pushPreview]);

  // ── autosave ──
  const save = useCallback(async () => {
    setState('saving');
    const { error } = await supabase.from('invitations').update({ draft_config: latest.current }).eq('id', inv.id);
    if (error) {
      setState('error');
      toast(error.message, true);
      return false;
    }
    setState((s) => (s === 'saving' ? 'saved' : s));
    pushPreview();
    return true;
  }, [inv.id, pushPreview]);

  useEffect(() => {
    if (state !== 'dirty') return;
    const t = setTimeout(save, 1400);
    return () => clearTimeout(t);
  }, [value, state, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (state === 'dirty' || state === 'saving') e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);

  const set = useCallback(
    (path: string, v: unknown) => {
      if (readOnly) return;
      setValue((cur) => derive(path === '' ? (v as InvitationConfig) : setIn(cur, path, v)));
      setState('dirty');
    },
    [readOnly],
  );

  if (!template || !sample) return <AccountShell><ErrorNote>This invitation uses a design that no longer exists ({inv.template_slug}).</ErrorNote></AccountShell>;

  const current = SECTIONS.find((s) => s.id === section);
  const back = staff ? `${ADMIN}/orders/${inv.order_id}` : `/dashboard/orders/${inv.order_id}`;
  const go = (s: string) => {
    setParams({ s }, { replace: true });
    window.scrollTo({ top: 0 });
  };

  return (
    <BuilderCtx.Provider value={{ value: value as unknown as Obj, set, invitationId: inv.id, readOnly }}>
      <div className="min-h-screen bg-[#f6f2ea] text-ink">
        {/* top bar */}
        <header className="sticky top-0 z-30 border-b border-olive/10 bg-[#faf7f0]/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link to={back} aria-label="Back to order" className="rounded-full p-2 text-olive/70 hover:bg-olive/10">
                <ArrowLeft size={18} />
              </Link>
              <div className="min-w-0">
                <p className="truncate font-serif text-[19px] leading-tight text-olive">
                  {value.couple.two.first ? `${value.couple.one.first} & ${value.couple.two.first}` : value.couple.one.first}
                </p>
                <p className="flex items-center gap-2 font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/50">
                  {template.name} · {inv.order.order_no} <InvitationBadge s={inv.status} />
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SaveState state={state} onRetry={save} />
              <Button size="sm" variant="ghost" className="xl:hidden" onClick={() => setShowPreview(true)}>
                <Eye size={13} /> Preview
              </Button>
              {!readOnly && (
                <Button size="sm" onClick={() => go('review')} className="hidden sm:inline-flex">
                  Review{staff ? '' : ' & submit'}
                </Button>
              )}
            </div>
          </div>
          {/* section pills (phones/tablets) */}
          <nav className="mx-auto max-w-[1440px] overflow-x-auto px-4 pb-2 lg:hidden">
            <div className="flex min-w-max gap-1.5">
              {[...SECTIONS, { id: 'review', title: 'Review' }].map((s) => (
                <button
                  key={s.id}
                  onClick={() => go(s.id)}
                  className={`rounded-full px-3.5 py-1.5 font-caps text-[10px] uppercase tracking-[0.14em] ${s.id === section ? 'bg-olive text-[#faf7f0]' : 'bg-white text-olive/70 ring-1 ring-olive/15'}`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          </nav>
        </header>

        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_400px]">
          {/* section list */}
          <aside className="hidden lg:block">
            <nav className="sticky top-[84px] space-y-1">
              {SECTIONS.map((s, i) => (
                <button key={s.id} onClick={() => go(s.id)} className={`block w-full rounded-[8px] px-3 py-2.5 text-left transition ${s.id === section ? 'bg-white shadow-sm ring-1 ring-olive/10' : 'hover:bg-white/60'}`}>
                  <span className="block font-serif text-[17px] text-olive">
                    <span className="mr-2 font-caps text-[10px] text-gold">{i + 1}</span>
                    {s.title}
                  </span>
                  <span className="block pl-5 font-serif text-[13.5px] italic text-ink/50">{s.blurb}</span>
                </button>
              ))}
              <button onClick={() => go('review')} className={`mt-2 block w-full rounded-[8px] px-3 py-2.5 text-left ${section === 'review' ? 'bg-olive text-[#faf7f0]' : 'bg-[#efe6d2] text-olive hover:bg-[#e8dcc4]'}`}>
                <span className="font-caps text-[11px] uppercase tracking-[0.18em]">Review{staff ? '' : ' & submit'}</span>
              </button>
            </nav>
          </aside>

          {/* form */}
          <main className="min-w-0">
            <Lockbar inv={inv} staff={staff} reload={reload} />
            {section === 'review' ? (
              <Review inv={inv} staff={staff} value={value} sample={sample} go={go} save={save} reload={reload} setValue={(v) => set('', v)} readOnly={readOnly} />
            ) : (
              current && (
                <div className="rounded-[12px] border border-olive/10 bg-white/85 p-5 shadow-[0_10px_30px_-24px_rgba(60,50,30,.5)] sm:p-7">
                  <h1 className="mb-6 font-serif text-[30px] leading-tight text-olive">{current.title}</h1>
                  <div className="space-y-8">{current.render()}</div>
                  <div className="mt-8 flex justify-between border-t border-olive/10 pt-5">
                    {SECTIONS.indexOf(current) > 0 ? (
                      <Button variant="ghost" size="sm" onClick={() => go(SECTIONS[SECTIONS.indexOf(current) - 1].id)}>
                        Back
                      </Button>
                    ) : (
                      <span />
                    )}
                    <Button size="sm" onClick={() => go(SECTIONS[SECTIONS.indexOf(current) + 1]?.id ?? 'review')}>
                      Next
                    </Button>
                  </div>
                </div>
              )
            )}
          </main>

          {/* live preview */}
          <aside className="hidden xl:block">
            <div className="sticky top-[84px]">
              <Preview template={template.slug} k={previewKey} onRefresh={pushPreview} inv={inv} />
            </div>
          </aside>
        </div>

        {showPreview && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1f211b]/90 p-4 xl:hidden">
            <button onClick={() => setShowPreview(false)} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close preview">
              <X size={20} />
            </button>
            <Preview template={template.slug} k={previewKey} onRefresh={pushPreview} inv={inv} dark />
          </div>
        )}
      </div>
    </BuilderCtx.Provider>
  );
}

function SaveState({ state, onRetry }: { state: string; onRetry: () => void }) {
  if (state === 'error')
    return (
      <button onClick={onRetry} className="flex items-center gap-1 font-caps text-[10px] uppercase tracking-[0.14em] text-[#86322a]">
        <AlertCircle size={13} /> Not saved · retry
      </button>
    );
  return (
    <span className="hidden items-center gap-1.5 font-caps text-[10px] uppercase tracking-[0.14em] text-ink/45 sm:flex" aria-live="polite">
      {state === 'saved' ? <Check size={13} className="text-[#3d5226]" /> : <RefreshCw size={12} className={state === 'saving' ? 'animate-spin' : ''} />}
      {state === 'saved' ? 'Saved' : state === 'saving' ? 'Saving…' : 'Editing'}
    </span>
  );
}

function Preview({ template, k, onRefresh, inv, dark }: { template: string; k: number; onRefresh: () => void; inv: Invitation; dark?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative overflow-hidden rounded-[38px] border-[9px] border-[#1d1f1a] bg-black shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]" style={{ width: 'min(372px, 88vw)', height: 'min(760px, 78vh)' }}>
        <iframe key={k} title="Live preview" src={siteUrl(`/preview/${template}`)} className="h-full w-full border-0 bg-[#faf7f0]" />
      </div>
      <div className={`mt-3 flex items-center gap-4 font-caps text-[10px] uppercase tracking-[0.16em] ${dark ? 'text-white/75' : 'text-olive/70'}`}>
        <button onClick={onRefresh} className="inline-flex items-center gap-1.5 hover:underline">
          <RefreshCw size={12} /> Replay
        </button>
        <a href={previewUrl(inv)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:underline">
          <ExternalLink size={12} /> Full screen
        </a>
      </div>
    </div>
  );
}

/** Why the form can't be edited right now, and what to do about it. */
function Lockbar({ inv, staff, reload }: { inv: Loaded; staff: boolean; reload: () => void }) {
  const { busy, run } = useAction();
  const limit = useLoad(() => rpc<number>('revision_limit', { p_order_id: inv.order_id }), [inv.order_id]).data;
  if (staff) {
    return inv.status !== 'draft' ? (
      <p className="mb-5 rounded-[8px] bg-[#dfe6ef] px-4 py-3 font-serif text-[16px] text-[#2d4664]">
        Staff edit: changes save to the working copy. {inv.status === 'published' ? 'Guests see them after you publish again from the order page.' : 'Publish from the order page.'}
      </p>
    ) : null;
  }
  if (inv.status === 'draft') return null;
  const left = limit == null ? null : Math.max(0, limit - inv.revisions_used);
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-[#efe6d2] px-4 py-3">
      <p className="flex items-center gap-2 font-serif text-[16.5px] text-[#5b4521]">
        <Lock size={15} />
        {inv.status === 'in_review' && 'Submitted! Our team is reviewing your invitation. We’ll message you if anything needs changing.'}
        {inv.status === 'published' && <>Your invitation is live. {left !== null && <>You have {left >= 90 ? 'unlimited' : left} revision{left === 1 ? '' : 's'} left.</>}</>}
        {inv.status === 'archived' && 'This invitation is offline. Message us if you need it back.'}
      </p>
      {inv.status === 'published' && left !== 0 && (
        <Button
          size="sm"
          busy={busy}
          onClick={() =>
            confirm('Start a revision? Guests keep seeing the current version until we publish your changes. This uses one revision.') &&
            run(async () => {
              await rpc('start_revision', { p_invitation_id: inv.id });
              reload();
            }, 'You can edit now')
          }
        >
          Make changes
        </Button>
      )}
    </div>
  );
}

function Review({
  inv,
  staff,
  value,
  sample,
  go,
  save,
  reload,
  setValue,
  readOnly,
}: {
  inv: Loaded;
  staff: boolean;
  value: InvitationConfig;
  sample: InvitationConfig;
  go: (s: string) => void;
  save: () => Promise<boolean>;
  reload: () => void;
  setValue: (v: InvitationConfig) => void;
  readOnly: boolean;
}) {
  const sampleMedia = useMemo(() => countSampleMedia(value, isSampleMedia), [value]);
  const checks = isDebutLayout(findTemplate(inv.template_slug)?.layout) ? debutChecklist(value, sample) : checklist(value, sample, sampleMedia);
  const missing = checks.filter((c) => c.required && !c.ok);
  const { busy, run } = useAction();
  const [slug, setSlug] = useState(inv.slug);
  const [slugErr, setSlugErr] = useState('');
  const canEditSlug = staff || (!readOnly && inv.published_at === null);
  const paid = ['paid', 'changes_requested', 'published', 'completed'].includes(inv.order.status);

  const saveSlug = async () => {
    const s = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    setSlug(s);
    if (s === inv.slug) return setSlugErr('');
    if (!/^[a-z0-9-]{3,60}$/.test(s)) return setSlugErr('Use 3–60 letters, numbers or dashes.');
    const { error } = await supabase.from('invitations').update({ slug: s }).eq('id', inv.id);
    if (error) setSlugErr(/duplicate|unique/i.test(error.message) ? 'That link is taken. Try another.' : error.message);
    else {
      setSlugErr('');
      toast('Link updated');
      reload();
    }
  };

  const submit = () =>
    run(async () => {
      if (!(await save())) throw new Error('Couldn’t save your latest changes.');
      await rpc('submit_invitation', { p_invitation_id: inv.id });
      reload();
    }, 'Submitted for review. Thank you!');

  return (
    <div className="space-y-5">
      <div className="rounded-[12px] border border-olive/10 bg-white/85 p-5 sm:p-7">
        <h1 className="font-serif text-[30px] text-olive">Review</h1>
        <p className="mt-1 font-serif text-[16.5px] italic text-ink/60">Anything still showing sample content is flagged below.</p>
        <ul className="mt-5 divide-y divide-olive/10">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-2.5 font-serif text-[17px] text-ink">
                {c.ok ? <CheckCircle2 size={18} className="text-[#3d5226]" /> : c.required ? <AlertCircle size={18} className="text-[#86322a]" /> : <Circle size={18} className="text-[#b8945a]" />}
                {c.label}
                {!c.ok && c.required && <span className="font-caps text-[9px] uppercase tracking-[0.14em] text-[#86322a]">required</span>}
              </span>
              {!c.ok && (
                <button onClick={() => go(c.section)} className="font-caps text-[10px] uppercase tracking-[0.14em] text-olive underline decoration-gold/50 underline-offset-4">
                  Edit
                </button>
              )}
            </li>
          ))}
        </ul>
        {sampleMedia > 0 && !readOnly && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-4"
            onClick={() => confirm('Remove all sample photos and videos? Spots without a photo show a drawing instead.') && setValue(clearSampleMedia(value, isSampleMedia))}
          >
            Remove all sample photos
          </Button>
        )}
      </div>

      <div className="rounded-[12px] border border-olive/10 bg-white/85 p-5 sm:p-7">
        <h2 className="font-serif text-[24px] text-olive">Your link</h2>
        <Field label="Invitation address" hint={canEditSlug ? 'Choose something short. It can’t change once shared.' : 'The link is fixed now that guests have it.'} className="mt-3">
          <div className="flex items-center overflow-hidden rounded-[6px] border border-olive/20 bg-white focus-within:border-gold">
            <span className="hidden shrink-0 pl-3 font-serif text-[16px] text-ink/45 sm:inline">{siteUrl('/i/').replace(/^https?:\/\//, '')}</span>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} onBlur={saveSlug} disabled={!canEditSlug} className="!border-0 !ring-0" placeholder="amelia-and-julian" />
          </div>
        </Field>
        {slugErr && <p className="mt-2 font-serif text-[15px] text-[#86322a]">{slugErr}</p>}
      </div>

      {!staff && (
        <div className="rounded-[12px] border border-gold/40 bg-[#fbf6ea] p-5 sm:p-7">
          <h2 className="font-serif text-[24px] text-olive">Submit for review</h2>
          {readOnly ? (
            <p className="mt-2 font-serif text-[16.5px] text-ink/70">{inv.status === 'in_review' ? 'Submitted. We’re on it.' : 'Nothing to submit right now.'}</p>
          ) : (
            <>
              <p className="mt-2 font-serif text-[16.5px] text-ink/70">
                Our team checks every detail, polishes the wording and publishes your invitation. {inv.published_at ? 'Guests keep seeing the current version until then.' : ''}
              </p>
              {!paid && <p className="mt-3 font-serif text-[16px] italic text-[#7a531a]">You can keep editing. Submitting opens once your payment is verified.</p>}
              {missing.length > 0 && <p className="mt-3 font-serif text-[16px] italic text-[#86322a]">Please add: {missing.map((m) => m.label.toLowerCase()).join(', ')}.</p>}
              <Button className="mt-4" busy={busy} disabled={!paid || missing.length > 0} onClick={submit}>
                Submit for review
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
