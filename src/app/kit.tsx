/**
 * Building blocks shared by the customer dashboard, the builder and the admin:
 * types for the database rows, formatting, and small UI pieces.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Logo } from '../site/ui';
import { Link, NavLink } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from './auth';

// ── Types ───────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'pending_payment'
  | 'payment_review'
  | 'paid'
  | 'in_review'
  | 'changes_requested'
  | 'published'
  | 'completed'
  | 'cancelled'
  | 'refunded';
export type InvitationStatus = 'draft' | 'in_review' | 'published' | 'archived';
export type PaymentMethod = 'gcash' | 'maya' | 'bank_transfer' | 'paypal' | 'other' | 'online';

export interface Order {
  id: string;
  order_no: string;
  customer_id: string;
  template_name: string;
  package_id: string;
  package_name: string;
  package_price: number;
  addons: { slug: string; name: string; price: number }[];
  coupon_code: string | null;
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  event_date: string | null;
  contact_phone: string | null;
  customer_notes: string | null;
  internal_notes: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  customer?: { email: string | null; full_name: string | null; phone: string | null } | null;
  invitation?: Invitation | Invitation[] | null;
}

export interface Invitation {
  id: string;
  order_id: string;
  slug: string;
  template_slug: string;
  config: Record<string, unknown>;
  draft_config: Record<string, unknown> | null;
  status: InvitationStatus;
  preview_token: string;
  revisions_used: number;
  published_at: string | null;
  updated_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  method: PaymentMethod;
  amount: number;
  reference_no: string | null;
  proof_path: string | null;
  provider_method?: string | null;
  status: 'pending' | 'verified' | 'rejected';
  reject_reason: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface HistoryRow {
  id: number;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  note: string | null;
  created_at: string;
}

export interface Guest {
  id: string;
  invitation_id: string;
  name: string;
  seats: number;
  token: string;
  created_at: string;
}

export interface Rsvp {
  id: string;
  guest_id: string | null;
  name: string;
  attending: boolean;
  guests: number;
  message: string | null;
  created_at: string;
}

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  shareable: boolean;
  created_at: string;
}

/** Supabase returns a one-to-one embed as an object (or an array in some cases). */
export const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

// ── Formatting ──────────────────────────────────────────────────────────────

export const peso = (n: number | string) => '₱' + Number(n).toLocaleString('en-PH', { maximumFractionDigits: 2 });
export const fmtDate = (d: string | null | undefined, withTime = false) =>
  d
    ? new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
      })
    : '·';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone; hint: string }> = {
  pending_payment: { label: 'Awaiting payment', tone: 'amber', hint: 'Send your payment and upload the receipt.' },
  payment_review: { label: 'Verifying payment', tone: 'blue', hint: 'We’re checking your receipt, usually within the day.' },
  paid: { label: 'Paid', tone: 'green', hint: 'Fill in your details, then submit them for review.' },
  in_review: { label: 'In review', tone: 'blue', hint: 'Our team is polishing your invitation.' },
  changes_requested: { label: 'Changes requested', tone: 'amber', hint: 'We left you a note. Update your details and resubmit.' },
  published: { label: 'Published', tone: 'green', hint: 'Your invitation is live. Share it with your guests!' },
  completed: { label: 'Completed', tone: 'gray', hint: 'All done. Congratulations!' },
  cancelled: { label: 'Cancelled', tone: 'red', hint: 'This order was cancelled.' },
  refunded: { label: 'Refunded', tone: 'gray', hint: 'This order was refunded.' },
};

export const INVITATION_STATUS: Record<InvitationStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'gray' },
  in_review: { label: 'In review', tone: 'blue' },
  published: { label: 'Live', tone: 'green' },
  archived: { label: 'Offline', tone: 'red' },
};

export const METHODS: Record<PaymentMethod, string> = { gcash: 'GCash', maya: 'Maya', bank_transfer: 'Bank transfer', paypal: 'PayPal', other: 'Other', online: 'Online' };

/** Absolute links (for guests, QR codes, copying). */
export const siteUrl = (path: string) => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '') + path;
export const liveUrl = (slug: string, guestToken?: string) => siteUrl(`/i/${slug}`) + (guestToken ? `?g=${guestToken}` : '');
export const previewUrl = (inv: Pick<Invitation, 'slug' | 'preview_token'>) => siteUrl(`/i/${inv.slug}?preview=${inv.preview_token}`);

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

// ── Data hooks ──────────────────────────────────────────────────────────────

/** Load something once (and again on `reload`). */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadRef.current());
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}

/** Throw Supabase errors so callers can use try/catch. */
export async function must<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}

export const rpc = <T = unknown,>(fn: string, args: Record<string, unknown> = {}) => must<T>(supabase.rpc(fn, args) as unknown as PromiseLike<{ data: T; error: { message: string } | null }>);

/** A transient message at the bottom of the screen. */
let toastSink: ((m: { text: string; bad?: boolean }) => void) | null = null;
export const toast = (text: string, bad = false) => toastSink?.({ text, bad });
export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean; k: number } | null>(null);
  useEffect(() => {
    toastSink = (m) => setMsg({ ...m, k: Date.now() });
    return () => {
      toastSink = null;
    };
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3600);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <p className={`rounded-full px-5 py-3 font-caps text-[11px] uppercase tracking-[0.18em] shadow-lg ${msg.bad ? 'bg-[#8a2f25] text-white' : 'bg-olive text-[#FBF4E8]'}`}>{msg.text}</p>
    </div>
  );
}

/** Run an action with a busy flag and a toast for errors. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    try {
      await fn();
      if (success) toast(success);
      return true;
    } catch (e) {
      toast(errMsg(e), true);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, run };
}

export async function copyText(text: string, label = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    window.prompt('Copy this:', text);
  }
}

export function downloadCsv(name: string, rows: (string | number | boolean | null)[][]) {
  const esc = (v: string | number | boolean | null) => {
    const s = v === null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob(['﻿' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ── UI ──────────────────────────────────────────────────────────────────────

type Tone = 'green' | 'amber' | 'blue' | 'red' | 'gray';
const TONES: Record<Tone, string> = {
  green: 'bg-[#e6ecd9] text-[#3d5226]',
  amber: 'bg-[#f6e7c8] text-[#7a531a]',
  blue: 'bg-[#dfe6ef] text-[#2d4664]',
  red: 'bg-[#f3dcd7] text-[#86322a]',
  gray: 'bg-[#ebe6dc] text-[#5b574d]',
};

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 font-caps text-[10px] uppercase tracking-[0.14em] ${TONES[tone]}`}>{children}</span>;
}

export const OrderBadge = ({ s }: { s: OrderStatus }) => <Badge tone={ORDER_STATUS[s].tone}>{ORDER_STATUS[s].label}</Badge>;
export const InvitationBadge = ({ s }: { s: InvitationStatus }) => <Badge tone={INVITATION_STATUS[s].tone}>{INVITATION_STATUS[s].label}</Badge>;

const BTN = {
  base: 'inline-flex items-center justify-center gap-2 rounded-full font-caps uppercase transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
  solid: 'border-2 border-ink bg-ink text-[#FBF4E8] shadow-[3px_3px_0_#E85234] hover:-translate-y-px hover:shadow-[4px_4px_0_#E85234]',
  ghost: 'border-2 border-ink bg-[#FFFAF1] text-ink shadow-[3px_3px_0_#251D2B] hover:-translate-y-px hover:bg-[#FFCF4A]',
  danger: 'border-2 border-[#86322a] bg-[#FFFAF1] text-[#86322a] hover:bg-[#f3dcd7]',
  gold: 'border-2 border-ink bg-[#E85234] text-white shadow-[3px_3px_0_#251D2B] hover:-translate-y-px',
  md: 'min-h-[44px] px-6 text-[11px] tracking-[0.2em]',
  sm: 'min-h-[34px] px-4 text-[10px] tracking-[0.16em]',
};

export function Button({
  variant = 'solid',
  size = 'md',
  busy,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'solid' | 'ghost' | 'danger' | 'gold'; size?: 'md' | 'sm'; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} className={`${BTN.base} ${BTN[variant]} ${BTN[size]} ${className}`}>
      {busy && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({ to, variant = 'solid', size = 'md', className = '', children, external }: { to: string; variant?: 'solid' | 'ghost' | 'gold'; size?: 'md' | 'sm'; className?: string; children: ReactNode; external?: boolean }) {
  const cls = `${BTN.base} ${BTN[variant]} ${BTN[size]} ${className}`;
  return external ? (
    <a href={to} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link to={to} className={cls}>
      {children}
    </Link>
  );
}

const INPUT = 'w-full rounded-[10px] border-2 border-ink/80 bg-[#FFFAF1] px-3 py-2.5 font-serif text-[16px] text-ink placeholder:text-ink/35 focus:border-ink focus:outline-none focus:ring-4 focus:ring-[#FFCF4A]/60 disabled:bg-[#F6ECDD]';

export function Field({ label, hint, children, className = '' }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block font-caps text-[10px] uppercase tracking-[0.2em] text-olive/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block font-serif text-[14px] italic text-ink/55">{hint}</span>}
    </label>
  );
}

export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${INPUT} ${p.className ?? ''}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={`${INPUT} leading-snug ${p.className ?? ''}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${INPUT} ${p.className ?? ''}`} />;

export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[18px] border-2 border-ink bg-[#FFFAF1] p-5 shadow-[4px_4px_0_#251D2B] sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-serif text-[22px] font-semibold text-olive">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Spinner({ className = 'min-h-[40vh]' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-gold/30 border-t-gold" aria-label="Loading" />
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="rounded-[6px] bg-[#f3dcd7] px-4 py-3 font-serif text-[16px] text-[#86322a]">{children}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[14px] border-2 border-dashed border-ink/30 bg-[#FFFAF1]/60 px-5 py-8 text-center font-serif text-[17px] italic text-ink/55">{children}</p>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-[16px] border-2 border-ink bg-[#FFFAF1] px-5 py-4 shadow-[3px_3px_0_#251D2B] even:bg-[#FFCF4A]/35">
      <p className="font-caps text-[10px] uppercase tracking-[0.2em] text-olive/70">{label}</p>
      <h3 className="mt-1 text-[34px] font-semibold leading-none text-olive">{value}</h3>
      {sub && <p className="mt-1.5 font-serif text-[14px] italic text-ink/55">{sub}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-auto rounded-t-[20px] border-2 border-ink bg-[#FBF4E8] p-6 shadow-[6px_6px_0_#251D2B] sm:rounded-[20px] ${wide ? 'sm:max-w-[860px]' : 'sm:max-w-[520px]'}`}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-serif text-[24px] text-olive">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-olive/60 hover:bg-olive/10">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Tabs that are links (so each tab has its own URL). */
export function TabLinks({ tabs }: { tabs: { to: string; label: string; end?: boolean }[] }) {
  return (
    <nav className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-2 pb-1">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `rounded-full border-2 px-4 py-2 font-caps text-[11px] uppercase tracking-[0.14em] transition ${isActive ? 'border-ink bg-ink text-[#FBF4E8] shadow-[2px_2px_0_#E85234]' : 'border-ink/20 bg-[#FFFAF1] text-olive/70 hover:border-ink hover:text-olive'}`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** The signed-in area frame: top bar with the account menu and optional side navigation. */
export function AccountShell({ nav, children, wide }: { nav?: { to: string; label: string; end?: boolean }[]; children: ReactNode; wide?: boolean }) {
  const { profile, isStaff, signOut } = useAuth();
  return (
    <div className="kp kp-account min-h-screen text-ink">
      <header className="kp-account-head sticky top-0 z-30">
        <div className={`mx-auto flex items-center justify-between gap-4 px-5 py-3 ${wide ? 'max-w-[1320px]' : 'max-w-[1100px]'}`}>
          <Logo />
          <div className="flex items-center gap-4 font-caps text-[10.5px] uppercase tracking-[0.18em] text-olive/75">
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'text-olive' : 'hover:text-olive')}>
              My orders
            </NavLink>
            {isStaff && (
              <NavLink to="/admin" className={({ isActive }) => (isActive ? 'text-olive' : 'hover:text-olive')}>
                Admin
              </NavLink>
            )}
            <span className="hidden normal-case tracking-normal text-ink/50 sm:inline">{profile?.email}</span>
            <button onClick={signOut} className="underline decoration-gold/50 underline-offset-4 hover:text-olive">
              Sign out
            </button>
          </div>
        </div>
        {nav && (
          <div className={`mx-auto px-5 ${wide ? 'max-w-[1320px]' : 'max-w-[1100px]'}`}>
            <TabLinks tabs={nav} />
          </div>
        )}
      </header>
      <main className={`mx-auto px-5 py-8 sm:py-10 ${wide ? 'max-w-[1320px]' : 'max-w-[1100px]'}`}>{children}</main>
      <Toaster />
    </div>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="font-caps text-[10.5px] uppercase tracking-[0.28em] text-gold">{eyebrow}</p>}
        <h1 className="mt-1.5 font-serif text-[32px] font-medium leading-tight text-olive sm:text-[38px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
