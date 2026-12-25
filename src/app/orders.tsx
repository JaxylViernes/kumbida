/**
 * Order panels used by both the customer dashboard and the admin:
 * timeline, payments, message thread, guest list, RSVPs, guestbook, share kit.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, FileText, MessageCircle, Send, Share2, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from './auth';
import { proofUrl, uploadProof } from './media';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorNote,
  Field,
  Input,
  METHODS,
  Modal,
  ORDER_STATUS,
  Select,
  Spinner,
  Stat,
  Textarea,
  copyText,
  downloadCsv,
  fmtDate,
  liveUrl,
  must,
  peso,
  rpc,
  toast,
  useAction,
  useLoad,
  type Guest,
  type GuestbookEntry,
  type HistoryRow,
  type Invitation,
  type Order,
  type Payment,
  type PaymentMethod,
  type Rsvp,
} from './kit';

// ── Timeline ────────────────────────────────────────────────────────────────

export function Timeline({ orderId }: { orderId: string }) {
  const { data } = useLoad(
    () => must(supabase.from('order_status_history').select('id, from_status, to_status, note, created_at').eq('order_id', orderId).order('created_at')),
    [orderId],
  );
  const rows = (data ?? []) as HistoryRow[];
  return (
    <ol className="relative ml-2 border-l border-gold/40">
      {rows.map((h, i) => (
        <li key={h.id} className="mb-4 ml-5 last:mb-0">
          <span className={`absolute -left-[6px] mt-1.5 h-3 w-3 rounded-full border-2 border-[#faf7f0] ${i === rows.length - 1 ? 'bg-gold' : 'bg-olive/30'}`} />
          <p className="font-serif text-[16.5px] text-olive">{ORDER_STATUS[h.to_status]?.label ?? h.to_status}</p>
          <p className="font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/45">{fmtDate(h.created_at, true)}</p>
          {h.note && <p className="mt-1 font-serif text-[15px] italic text-ink/65">“{h.note}”</p>}
        </li>
      ))}
    </ol>
  );
}

// ── Payments ────────────────────────────────────────────────────────────────

const WALLET: Record<string, string> = {
  gcash: 'GCash', paymaya: 'Maya', grab_pay: 'GrabPay', shopee_pay: 'ShopeePay', qrph: 'QR Ph',
  card: 'Card', dob: 'Online banking', billease: 'BillEase',
};

/** Email the customer a receipt for what was just confirmed. Never blocks or fails the action. */
async function emailReceipt(orderId: string) {
  const { error } = await supabase.functions.invoke('send-receipt', { body: { order_id: orderId } });
  if (error) {
    console.warn('[receipt] not sent', error);
    toast('Payment saved, but the receipt email could not be sent. Check the send-receipt setup.', true);
  } else toast('Receipt emailed to the customer');
}

/** Hands the customer to PayMongo's hosted checkout. */
function PayOnline({ order }: { order: Order }) {
  const { busy, run } = useAction();
  const go = () =>
    run(async () => {
      const { data, error } = await supabase.functions.invoke('paymongo-checkout', { body: { order_id: order.id } });
      if (error) {
        const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
        throw new Error(body?.error ?? 'Could not start the payment. Please try again.');
      }
      window.location.href = (data as { url: string }).url;
    });
  return (
    <div className="mb-5 flex flex-col items-start gap-3 rounded-[8px] border border-olive/15 bg-[#f3f1e6] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-caps text-[11px] uppercase tracking-[0.2em] text-olive">Pay online · confirmed instantly</p>
        <p className="mt-1 font-serif text-[15.5px] text-ink/70">GCash, Maya, QR Ph or card, secured by PayMongo.</p>
      </div>
      <Button busy={busy} onClick={go}>
        Pay online
      </Button>
    </div>
  );
}

/** After returning from PayMongo the webhook may land a few seconds later — poll briefly. */
function useReturnedFromCheckout(order: Order, refresh: () => void) {
  const returned = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('paid');
  const waiting = returned && (order.status === 'pending_payment' || order.status === 'payment_review');
  useEffect(() => {
    if (!waiting) return;
    let n = 0;
    const t = window.setInterval(() => {
      if (++n > 10) window.clearInterval(t);
      refresh();
    }, 3000);
    return () => window.clearInterval(t);
  }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  return waiting;
}

export interface PaymentSettings {
  gcash: { name: string; number: string; qr: string };
  maya: { name: string; number: string; qr: string };
  bank: { bank: string; name: string; number: string; qr?: string };
  /** personal PayPal — customers pay through a PayPal.me link, then upload the receipt */
  paypal?: { username: string; email: string };
  instructions: string;
  /** PayMongo checkout (GCash, Maya, QR Ph, cards) — needs the Edge Functions deployed */
  online?: boolean;
}

export function usePaymentSettings() {
  return useLoad(async () => {
    const rows = await must(supabase.from('settings').select('value').eq('key', 'payment'));
    return ((rows as { value: PaymentSettings }[])[0]?.value ?? null) as PaymentSettings | null;
  });
}

/** true when an admin has filled the field with something real (not blank / not the seeded placeholder) */
const filled = (v?: string) => !!v?.trim() && !/REPLACE ME|X{3}/.test(v);

function PayOption({ title, lines, qr, action }: { title: string; lines: [string, string][]; qr?: string; action?: ReactNode }) {
  return (
    <div className="rounded-[8px] border border-olive/12 bg-[#faf7f0] p-4">
      <p className="font-caps text-[11px] uppercase tracking-[0.2em] text-olive">{title}</p>
      {qr && <img src={qr} alt={`${title} QR code`} className="mt-3 aspect-square w-full max-w-[180px] rounded-[6px] border border-olive/10 bg-white object-contain p-1" />}
      <dl className="mt-3 space-y-1.5">
        {lines.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-2">
            <dt className="font-serif text-[14px] italic text-ink/55">{k}</dt>
            <dd className="flex items-center gap-1.5 font-serif text-[16px] text-ink">
              {v}
              {k === 'Number' && (
                <button aria-label={`Copy ${title} number`} onClick={() => copyText(v.replace(/\s/g, ''), 'Number copied')} className="text-olive/50 hover:text-olive">
                  <Copy size={13} />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {action}
    </div>
  );
}

export function PaymentRow({ p, staff, onChange }: { p: Payment; staff: boolean; onChange: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const { busy, run } = useAction();
  const view = async () => {
    if (!p.proof_path) return;
    const w = window.open('', '_blank');
    try {
      const url = await proofUrl(p.proof_path);
      if (w) w.location.href = url;
      else window.location.href = url;
    } catch (e) {
      w?.close();
      toast(String(e), true);
    }
  };
  const review = (approve: boolean) =>
    run(async () => {
      await rpc('review_payment', { p_payment_id: p.id, p_approve: approve, p_reason: approve ? null : reason.trim() || null });
      if (approve) void emailReceipt(p.order_id);
      setRejecting(false);
      onChange();
    }, approve ? 'Payment verified' : 'Payment rejected');
  return (
    <li className="rounded-[8px] border border-olive/10 bg-white px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-serif text-[17px] text-ink">
            {peso(p.amount)} <span className="text-ink/55">via {METHODS[p.method]}
            {p.provider_method && <> · {WALLET[p.provider_method] ?? p.provider_method}</>}
          </span>
          </p>
          <p className="font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/45">
            {fmtDate(p.created_at, true)}
            {p.reference_no && <> · Ref {p.reference_no}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={p.status === 'verified' ? 'green' : p.status === 'rejected' ? 'red' : 'amber'}>{p.status === 'pending' ? 'Checking' : p.status}</Badge>
          {p.proof_path && (
            <Button size="sm" variant="ghost" onClick={view}>
              <FileText size={13} /> Receipt
            </Button>
          )}
        </div>
      </div>
      {p.status === 'rejected' && p.reject_reason && <p className="mt-2 font-serif text-[15px] italic text-[#86322a]">Reason: {p.reject_reason}</p>}
      {staff && p.status === 'pending' && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-olive/10 pt-3">
          {!rejecting ? (
            <>
              <Button size="sm" busy={busy} onClick={() => review(true)}>
                <Check size={13} /> Verify
              </Button>
              <Button size="sm" variant="danger" onClick={() => setRejecting(true)}>
                <X size={13} /> Reject
              </Button>
            </>
          ) : (
            <div className="flex w-full flex-col gap-2 sm:flex-row">
              <Input placeholder="Reason the customer will see (e.g. amount doesn’t match)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button size="sm" variant="danger" busy={busy} onClick={() => review(false)} disabled={!reason.trim()}>
                Reject
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Staff: log money that reached the team outside the site (saved as verified). */
function RecordPayment({ order, due, onDone }: { order: Order; due: number; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<'gcash' | 'maya' | 'bank_transfer' | 'other'>('gcash');
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [day, setDay] = useState(() => new Date().toISOString().slice(0, 10));
  const { busy, run } = useAction();
  const n = Number(amount);
  const ok = Number.isFinite(n) && n > 0 && !!day;
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => (setAmount(due ? String(due) : ''), setOpen(true))}>
        <Check size={13} /> Record payment
      </Button>
      {open && (
        <Modal title="Record a payment" onClose={() => setOpen(false)}>
          <p className="mb-4 font-serif text-[16px] text-ink/70">For money the customer sent straight to the team. It is saved as verified, and the order is marked paid once the total is covered.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Method">
              <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                {(['gcash', 'maya', 'bank_transfer', 'other'] as const).map((m) => (
                  <option key={m} value={m}>
                    {m === 'other' ? 'Cash / other' : METHODS[m]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount (₱)">
              <Input type="number" inputMode="decimal" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Reference no. (optional)">
              <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. 1029 384 756" />
            </Field>
            <Field label="Date received">
              <Input type="date" value={day} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDay(e.target.value)} />
            </Field>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              busy={busy}
              disabled={!ok}
              onClick={() =>
                run(async () => {
                  await rpc('record_payment', { p_order_id: order.id, p_method: method, p_amount: n, p_reference: ref.trim() || null, p_paid_at: new Date(`${day}T12:00:00+08:00`).toISOString() });
                  void emailReceipt(order.id);
                  setOpen(false);
                  setRef('');
                  onDone();
                }, 'Payment recorded')
              }
            >
              Save payment
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function PaymentsPanel({ order, staff = false, onChange }: { order: Order; staff?: boolean; onChange: () => void }) {
  const { data: payments, reload } = useLoad(
    () => must(supabase.from('payments').select('*').eq('order_id', order.id).order('created_at', { ascending: false })),
    [order.id, order.status],
  );
  const list = (payments ?? []) as Payment[];
  const settings = usePaymentSettings().data;
  const canPay = !staff && (order.status === 'pending_payment' || order.status === 'payment_review');
  const pending = list.some((p) => p.status === 'pending');
  const refresh = () => {
    reload();
    onChange();
  };
  const confirming = useReturnedFromCheckout(order, refresh);
  const verified = list.filter((p) => p.status === 'verified').reduce((s, p) => s + Number(p.amount), 0);
  const due = Math.max(0, Number(order.total) - verified);

  return (
    <Card title="Payment" action={<span className="font-serif text-[20px] text-olive">{peso(order.total)}</span>}>
      {staff && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-[#f2eee6] px-4 py-3">
          <p className="font-serif text-[16px] text-ink/75">
            Received <b className="font-medium text-ink">{peso(verified)}</b>
            {due > 0 ? <> · still due <b className="font-medium text-[#86322a]">{peso(due)}</b></> : <> · fully paid</>}
          </p>
          {!['cancelled', 'refunded'].includes(order.status) && <RecordPayment order={order} due={due} onDone={refresh} />}
        </div>
      )}
      {confirming && <p className="mb-4 font-serif text-[16.5px] italic text-ink/70">Thank you! We’re confirming your payment with PayMongo. This page updates by itself in a few seconds.</p>}
      {canPay && settings && !pending && !confirming && (
        <>
          {settings.online && <PayOnline order={order} />}
          {settings.online && <p className="mb-3 font-caps text-[10px] uppercase tracking-[0.2em] text-ink/45">Or pay manually</p>}
          <p className="mb-4 font-serif text-[16.5px] text-ink/75">{settings.instructions}</p>
          <ManualOptions settings={settings} order={order} />
          <ProofForm order={order} onDone={refresh} />
        </>
      )}
      {canPay && pending && <p className="mb-4 font-serif text-[16.5px] italic text-ink/70">Thank you! We’re checking your receipt, usually within the day. You’ll see the status change here.</p>}
      {list.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {list.map((p) => (
            <PaymentRow key={p.id} p={p} staff={staff} onChange={refresh} />
          ))}
        </ul>
      ) : (
        !canPay && <Empty>No payments yet.</Empty>
      )}
    </Card>
  );
}

function ManualOptions({ settings: s, order }: { settings: PaymentSettings; order: Order }) {
  const opts: ReactNode[] = [];
  if (filled(s.gcash.number)) opts.push(<PayOption key="g" title="GCash" qr={s.gcash.qr} lines={[['Name', s.gcash.name], ['Number', s.gcash.number]]} />);
  if (filled(s.maya.number)) opts.push(<PayOption key="m" title="Maya" qr={s.maya.qr} lines={[['Name', s.maya.name], ['Number', s.maya.number]]} />);
  if (filled(s.bank.number))
    opts.push(<PayOption key="b" title="Bank transfer" qr={s.bank.qr} lines={[['Bank', s.bank.bank], ['Name', s.bank.name], ['Number', s.bank.number]]} />);
  const pp = s.paypal;
  if (pp && (filled(pp.username) || filled(pp.email))) {
    const user = pp.username.trim().replace(/^.*paypal\.me\//i, '').replace(/\/.*$/, '');
    opts.push(
      <PayOption
        key="p"
        title="PayPal · cards & abroad"
        lines={filled(pp.email) ? [['Email', pp.email]] : []}
        action={
          user ? (
            <a
              href={`https://www.paypal.com/paypalme/${encodeURIComponent(user)}/${Number(order.total).toFixed(2)}PHP`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1f3b70] px-4 py-2 font-caps text-[10.5px] uppercase tracking-[0.16em] text-white hover:bg-[#162c55]"
            >
              Pay {peso(order.total)} with PayPal <ExternalLink size={12} />
            </a>
          ) : undefined
        }
      />,
    );
  }
  if (!opts.length) return <p className="font-serif text-[16px] italic text-ink/60">Payment details are being set up. Please message us and we’ll send them right away.</p>;
  return <div className="grid gap-3 sm:grid-cols-2">{opts}</div>;
}

function ProofForm({ order, onDone }: { order: Order; onDone: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>('gcash');
  const [amount, setAmount] = useState(String(order.total));
  const [ref, setRef] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { busy, run } = useAction();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (!file) throw new Error('Please attach a screenshot of your receipt.');
      const amt = Number(amount);
      if (!(amt > 0)) throw new Error('Please enter the amount you sent.');
      const path = await uploadProof(order.id, file);
      await rpc('submit_payment', { p_order_id: order.id, p_method: method, p_amount: amt, p_reference: ref, p_proof_path: path });
      onDone();
    }, 'Receipt sent. Thank you!');
  };
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 rounded-[8px] border border-gold/30 bg-[#fbf6ea] p-4 sm:grid-cols-2">
      <p className="font-caps text-[11px] uppercase tracking-[0.2em] text-olive sm:col-span-2">I’ve paid. Upload my receipt</p>
      <Field label="Paid with">
        <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {Object.entries(METHODS).filter(([k]) => k !== 'online').map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Amount sent (₱)">
        <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Reference number" hint="Found on your receipt">
        <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. 1234 567 890123" />
      </Field>
      <Field label="Receipt screenshot">
        <label className="flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[6px] border border-dashed border-olive/30 bg-white px-3 font-serif text-[15.5px] text-ink/70 hover:border-gold">
          <Upload size={15} className="shrink-0 text-olive/60" />
          <span className="truncate">{file ? file.name : 'Choose an image or PDF'}</span>
          <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" busy={busy}>
          Send receipt
        </Button>
      </div>
    </form>
  );
}

// ── Messages ────────────────────────────────────────────────────────────────

interface ThreadMsg {
  id: number;
  body: string;
  created_at: string;
  mine: boolean;
  staff: boolean;
  sender: string;
}

export function Thread({ orderId, staffView = false }: { orderId: string; staffView?: boolean }) {
  const { session } = useAuth();
  const { data, reload } = useLoad(() => rpc<ThreadMsg[]>('order_thread', { p_order_id: orderId }), [orderId]);
  const [body, setBody] = useState('');
  const { busy, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const msgs = data ?? [];

  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [msgs.length]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    run(async () => {
      await must(supabase.from('order_messages').insert({ order_id: orderId, sender_id: session!.user.id, body: text }));
      setBody('');
      await reload();
    });
  };

  return (
    <Card title="Messages">
      <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
        {msgs.length === 0 && <Empty>{staffView ? 'No messages yet.' : 'Questions? Send us a message. We usually reply within the day.'}</Empty>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-[12px] px-4 py-2.5 ${m.mine ? 'rounded-br-[3px] bg-olive text-[#faf7f0]' : m.staff ? 'rounded-bl-[3px] bg-[#efe6d2] text-ink' : 'rounded-bl-[3px] bg-white text-ink ring-1 ring-olive/10'}`}>
              <p className="whitespace-pre-wrap font-serif text-[16px] leading-snug">{m.body}</p>
              <p className={`mt-1 font-caps text-[9px] uppercase tracking-[0.14em] ${m.mine ? 'text-[#faf7f0]/60' : 'text-ink/45'}`}>
                {m.mine ? 'You' : m.sender} · {fmtDate(m.created_at, true)}
              </p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message…" maxLength={4000} className="flex-1" />
        <Button type="submit" busy={busy} aria-label="Send" className="self-end">
          <Send size={14} />
        </Button>
      </form>
    </Card>
  );
}

// ── Guests (personal links) ─────────────────────────────────────────────────

/** "Maria Santos, 2" / "Maria Santos;2" / "Maria Santos" per line, or a CSV with name,seats columns. */
export function parseGuestList(text: string): { name: string; seats: number }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l, i) => !(i === 0 && /^"?name"?\s*[,;\t]/i.test(l)))
    .map((l) => {
      const m = l.match(/^"?(.*?)"?\s*[,;\t]\s*"?(\d{1,2})"?\s*$/);
      const name = (m ? m[1] : l.replace(/^"|"$/g, '')).trim().slice(0, 120);
      const seats = m ? Math.min(20, Math.max(1, Number(m[2]))) : 1;
      return { name, seats };
    })
    .filter((g) => g.name.length > 0);
}

export function GuestsPanel({ invitation }: { invitation: Invitation }) {
  const { data, reload, loading } = useLoad(
    () => must(supabase.from('guests').select('*').eq('invitation_id', invitation.id).order('created_at')),
    [invitation.id],
  );
  const guests = (data ?? []) as Guest[];
  const [name, setName] = useState('');
  const [seats, setSeats] = useState('2');
  const [bulk, setBulk] = useState(false);
  const [q, setQ] = useState('');
  const { busy, run } = useAction();
  const live = invitation.published_at !== null && invitation.status !== 'archived';
  const shown = guests.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()));
  const seatTotal = guests.reduce((s, g) => s + g.seats, 0);

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    run(async () => {
      await must(supabase.from('guests').insert({ invitation_id: invitation.id, name: name.trim(), seats: Number(seats) || 1 }));
      setName('');
      await reload();
    });
  };
  const remove = (g: Guest) => {
    if (!confirm(`Remove ${g.name}? Their personal link will stop greeting them.`)) return;
    run(async () => {
      await must(supabase.from('guests').delete().eq('id', g.id));
      await reload();
    });
  };
  const exportLinks = () => downloadCsv(`guest-links-${invitation.slug}.csv`, [['Name', 'Seats', 'Personal link'], ...guests.map((g) => [g.name, g.seats, liveUrl(invitation.slug, g.token)])]);

  return (
    <Card
      title={`Guest list · ${guests.length}`}
      action={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => setBulk(true)}>
            <Upload size={13} /> Import list
          </Button>
          {guests.length > 0 && (
            <Button size="sm" variant="ghost" onClick={exportLinks}>
              <Download size={13} /> Export links
            </Button>
          )}
        </div>
      }
    >
      <p className="mb-4 font-serif text-[16px] text-ink/70">
        Each guest gets a personal link that greets them by name and reserves their seats. {seatTotal > 0 && <>Seats reserved: <b>{seatTotal}</b>.</>}
        {!live && <em className="block text-ink/55">Links start working once your invitation is published.</em>}
      </p>
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <Input placeholder="Guest or family name (e.g. The Santos Family)" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        <Select value={seats} onChange={(e) => setSeats(e.target.value)} className="sm:w-[130px]" aria-label="Seats">
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1} seat{i ? 's' : ''}
            </option>
          ))}
        </Select>
        <Button type="submit" busy={busy}>
          Add
        </Button>
      </form>
      {guests.length > 8 && <Input placeholder="Search guests…" value={q} onChange={(e) => setQ(e.target.value)} className="mt-4" />}
      {loading && !data ? (
        <Spinner className="py-10" />
      ) : guests.length === 0 ? (
        <div className="mt-4">
          <Empty>No guests yet. Add them one by one, or import a list.</Empty>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-olive/10 rounded-[8px] border border-olive/10 bg-white">
          {shown.map((g) => (
            <li key={g.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-serif text-[17px] text-ink">{g.name}</p>
                <p className="font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/45">
                  {g.seats} seat{g.seats > 1 ? 's' : ''}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button className="rounded-full p-2 text-olive/60 hover:bg-olive/10 hover:text-olive" aria-label={`Copy ${g.name}'s link`} onClick={() => copyText(liveUrl(invitation.slug, g.token), 'Link copied')}>
                  <Copy size={15} />
                </button>
                <a
                  className="rounded-full p-2 text-olive/60 hover:bg-olive/10 hover:text-olive"
                  aria-label={`Send to ${g.name} on Messenger`}
                  href={`fb-messenger://share?link=${encodeURIComponent(liveUrl(invitation.slug, g.token))}`}
                >
                  <MessageCircle size={15} />
                </a>
                <button className="rounded-full p-2 text-[#86322a]/60 hover:bg-[#86322a]/10 hover:text-[#86322a]" aria-label={`Remove ${g.name}`} onClick={() => remove(g)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {bulk && <ImportGuests invitationId={invitation.id} onClose={() => setBulk(false)} onDone={reload} />}
    </Card>
  );
}

function ImportGuests({ invitationId, onClose, onDone }: { invitationId: string; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseGuestList(text), [text]);
  const { busy, run } = useAction();
  const readFile = async (f: File | undefined) => f && setText(await f.text());
  const save = () =>
    run(async () => {
      for (let i = 0; i < parsed.length; i += 200) {
        await must(supabase.from('guests').insert(parsed.slice(i, i + 200).map((g) => ({ ...g, invitation_id: invitationId }))));
      }
      onDone();
      onClose();
    }, `${parsed.length} guests added`);
  return (
    <Modal title="Import your guest list" onClose={onClose}>
      <p className="mb-3 font-serif text-[16px] text-ink/70">One guest per line. Add a comma and the number of seats, or upload a CSV with “name, seats” columns.</p>
      <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Maria Santos, 2\nThe Reyes Family, 4\nTito Ben'} />
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 font-caps text-[10.5px] uppercase tracking-[0.16em] text-olive underline decoration-gold/50 underline-offset-4">
        <Upload size={13} /> Upload a CSV
        <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
      </label>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="font-serif text-[15px] italic text-ink/60">
          {parsed.length} guest{parsed.length === 1 ? '' : 's'} · {parsed.reduce((s, g) => s + g.seats, 0)} seats
        </p>
        <Button busy={busy} disabled={!parsed.length} onClick={save}>
          Add guests
        </Button>
      </div>
    </Modal>
  );
}

// ── RSVPs ───────────────────────────────────────────────────────────────────

export function RsvpPanel({ invitation }: { invitation: Invitation }) {
  const { data, reload, loading } = useLoad(
    () => must(supabase.from('rsvps').select('*').eq('invitation_id', invitation.id).order('created_at', { ascending: false })),
    [invitation.id],
  );
  const guestsQ = useLoad(() => must(supabase.from('guests').select('id, name, seats').eq('invitation_id', invitation.id)), [invitation.id]);
  const rows = (data ?? []) as Rsvp[];
  const guestList = (guestsQ.data ?? []) as Pick<Guest, 'id' | 'name' | 'seats'>[];
  const [filter, setFilter] = useState<'all' | 'yes' | 'no'>('all');
  const { run } = useAction();
  const yes = rows.filter((r) => r.attending);
  const heads = yes.reduce((s, r) => s + r.guests, 0);
  const replied = new Set(rows.map((r) => r.guest_id).filter(Boolean));
  const waiting = guestList.filter((g) => !replied.has(g.id));
  const shown = rows.filter((r) => filter === 'all' || (filter === 'yes') === r.attending);

  const remove = (r: Rsvp) => {
    if (!confirm(`Delete ${r.name}'s reply? They’ll be able to reply again.`)) return;
    run(async () => {
      await must(supabase.from('rsvps').delete().eq('id', r.id));
      await reload();
    });
  };
  const exportCsv = () =>
    downloadCsv(`rsvps-${invitation.slug}.csv`, [
      ['Name', 'Attending', 'Seats', 'Message', 'Replied on'],
      ...rows.map((r) => [r.name, r.attending ? 'Yes' : 'No', r.guests, r.message ?? '', new Date(r.created_at).toLocaleString('en-PH')]),
    ]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Attending" value={heads} sub={`${yes.length} repl${yes.length === 1 ? 'y' : 'ies'}`} />
        <Stat label="Declined" value={rows.length - yes.length} />
        <Stat label="Replies" value={rows.length} />
        <Stat label="Not yet replied" value={guestList.length ? waiting.length : '·'} sub={guestList.length ? `of ${guestList.length} on your list` : 'add a guest list'} />
      </div>
      <Card
        title="Replies"
        action={
          <div className="flex flex-wrap gap-2">
            <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="!py-1.5 !text-[15px]" aria-label="Filter">
              <option value="all">All</option>
              <option value="yes">Attending</option>
              <option value="no">Declined</option>
            </Select>
            {rows.length > 0 && (
              <Button size="sm" variant="ghost" onClick={exportCsv}>
                <Download size={13} /> CSV
              </Button>
            )}
          </div>
        }
      >
        {loading && !data ? (
          <Spinner className="py-10" />
        ) : rows.length === 0 ? (
          <Empty>No replies yet. They’ll appear here the moment a guest answers.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-olive/15 font-caps text-[9.5px] uppercase tracking-[0.18em] text-olive/70">
                  <th className="py-2 pr-3 font-normal">Name</th>
                  <th className="py-2 pr-3 font-normal">Reply</th>
                  <th className="py-2 pr-3 font-normal">Seats</th>
                  <th className="py-2 pr-3 font-normal">Message</th>
                  <th className="py-2 pr-3 font-normal">When</th>
                  <th />
                </tr>
              </thead>
              <tbody className="font-serif text-[16px]">
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-olive/8 align-top last:border-0">
                    <td className="py-2.5 pr-3 text-ink">{r.name}</td>
                    <td className="py-2.5 pr-3">{r.attending ? <Badge tone="green">Attending</Badge> : <Badge tone="gray">Declined</Badge>}</td>
                    <td className="py-2.5 pr-3">{r.attending ? r.guests : '·'}</td>
                    <td className="max-w-[280px] py-2.5 pr-3 italic text-ink/70">{r.message || ''}</td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-[14px] text-ink/55">{fmtDate(r.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <button aria-label={`Delete ${r.name}'s reply`} className="rounded-full p-1.5 text-[#86322a]/50 hover:bg-[#86322a]/10 hover:text-[#86322a]" onClick={() => remove(r)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {waiting.length > 0 && (
        <Card title={`Still waiting on · ${waiting.length}`}>
          <ul className="flex flex-wrap gap-2">
            {waiting.map((g) => (
              <li key={g.id} className="rounded-full bg-white px-3 py-1 font-serif text-[15px] text-ink/75 ring-1 ring-olive/10">
                {g.name}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

// ── Guestbook ───────────────────────────────────────────────────────────────

export function GuestbookPanel({ invitation }: { invitation: Invitation }) {
  const { data, reload, loading } = useLoad(
    () => must(supabase.from('guestbook').select('*').eq('invitation_id', invitation.id).order('created_at', { ascending: false })),
    [invitation.id],
  );
  const rows = (data ?? []) as GuestbookEntry[];
  const { run } = useAction();
  const remove = (g: GuestbookEntry) => {
    if (!confirm(`Delete the message from ${g.name}?`)) return;
    run(async () => {
      await must(supabase.from('guestbook').delete().eq('id', g.id));
      await reload();
    });
  };
  return (
    <Card
      title={`Guestbook · ${rows.length}`}
      action={
        rows.length > 0 && (
          <Button size="sm" variant="ghost" onClick={() => downloadCsv(`guestbook-${invitation.slug}.csv`, [['Name', 'Message', 'May share', 'Date'], ...rows.map((g) => [g.name, g.message, g.shareable ? 'Yes' : 'No', fmtDate(g.created_at)])])}>
            <Download size={13} /> Keepsake CSV
          </Button>
        )
      }
    >
      {loading && !data ? (
        <Spinner className="py-10" />
      ) : rows.length === 0 ? (
        <Empty>No wishes yet. Messages your guests leave will be kept here.</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((g) => (
            <li key={g.id} className="relative rounded-[8px] bg-[#fdfaf3] p-4 shadow-[0_6px_18px_-12px_rgba(60,50,30,.4)] ring-1 ring-olive/10">
              <p className="whitespace-pre-wrap font-serif text-[17px] italic leading-snug text-ink/85">“{g.message}”</p>
              <p className="mt-2 font-hand text-[20px] text-olive">{g.name}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="font-caps text-[9px] uppercase tracking-[0.16em] text-ink/40">
                  {fmtDate(g.created_at)}
                  {g.shareable && ' · may share'}
                </span>
                <button aria-label={`Delete message from ${g.name}`} className="rounded-full p-1.5 text-[#86322a]/40 hover:bg-[#86322a]/10 hover:text-[#86322a]" onClick={() => remove(g)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ── Share kit ───────────────────────────────────────────────────────────────

export function SharePanel({ invitation, coupleNames }: { invitation: Invitation; coupleNames: string }) {
  const url = liveUrl(invitation.slug);
  const [qr, setQr] = useState('');
  const live = invitation.published_at !== null && invitation.status !== 'archived';
  const message = `You’re invited! ${coupleNames} would love for you to celebrate with them. Open your invitation: ${url}`;
  useEffect(() => {
    QRCode.toDataURL(url, { width: 900, margin: 2, color: { dark: '#2f3328', light: '#ffffff' } }).then(setQr);
  }, [url]);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${coupleNames} · invitation`, text: message, url });
      } catch {
        /* closed */
      }
    } else copyText(message, 'Message copied');
  };
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_300px]">
      <Card title="Your invitation link">
        {!live && <ErrorNote>Your link goes live once we publish your invitation. You can prepare everything now.</ErrorNote>}
        <div className="mt-3 flex items-center gap-2 rounded-[8px] border border-olive/15 bg-white p-2 pl-4">
          <span className="min-w-0 flex-1 truncate font-serif text-[17px] text-olive">{url}</span>
          <Button size="sm" onClick={() => copyText(url, 'Link copied')}>
            <Copy size={13} /> Copy
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={share}>
            <Share2 size={13} /> Share…
          </Button>
          <a className="inline-flex min-h-[34px] items-center gap-2 rounded-full border border-olive/25 bg-white/60 px-4 font-caps text-[10px] uppercase tracking-[0.16em] text-olive hover:border-olive" href={`fb-messenger://share?link=${encodeURIComponent(url)}`}>
            <MessageCircle size={13} /> Messenger
          </a>
          <a className="inline-flex min-h-[34px] items-center gap-2 rounded-full border border-olive/25 bg-white/60 px-4 font-caps text-[10px] uppercase tracking-[0.16em] text-olive hover:border-olive" href={`viber://forward?text=${encodeURIComponent(message)}`}>
            Viber
          </a>
          <a className="inline-flex min-h-[34px] items-center gap-2 rounded-full border border-olive/25 bg-white/60 px-4 font-caps text-[10px] uppercase tracking-[0.16em] text-olive hover:border-olive" href={url} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> Open
          </a>
        </div>
        <Field label="A message you can paste" className="mt-6">
          <Textarea rows={3} readOnly value={message} onFocus={(e) => e.currentTarget.select()} />
        </Field>
        <p className="mt-4 font-serif text-[15.5px] italic text-ink/60">Tip: personal links (from your guest list) greet each guest by name and reserve their seats.</p>
      </Card>
      <Card title="QR code">
        {qr ? <img src={qr} alt="QR code for your invitation" className="w-full rounded-[6px] bg-white" /> : <Spinner className="aspect-square" />}
        <a
          href={qr}
          download={`kumbida-${invitation.slug}-qr.png`}
          className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full bg-olive font-caps text-[10.5px] uppercase tracking-[0.18em] text-[#faf7f0] hover:bg-[#2f3328]"
        >
          <Download size={14} /> Download PNG
        </a>
        <p className="mt-3 font-serif text-[14.5px] italic text-ink/55">Print it on save-the-date cards, table signs or the welcome board.</p>
      </Card>
    </div>
  );
}
