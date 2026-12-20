/**
 * Customers & team roles, the contact-form inbox, and business settings
 * (payment details shown at checkout).
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Search, Upload } from 'lucide-react';
import { supabase, type Role } from '../../lib/supabase';
import { usePageTitle } from '../../site/ui';
import { useAuth } from '../auth';
import { uploadSiteAsset } from '../media';
import { Badge, Button, Card, Empty, ErrorNote, Field, Input, PageTitle, Select, Spinner, Textarea, copyText, errMsg, fmtDate, must, toast, useAction, useLoad } from '../kit';
import type { PaymentSettings } from '../orders';

export default function People({ tab }: { tab: 'customers' | 'inbox' | 'settings' }) {
  if (tab === 'inbox') return <Inbox />;
  if (tab === 'settings') return <Settings />;
  return <Customers />;
}

// ── Customers ───────────────────────────────────────────────────────────────

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: Role;
  created_at: string;
}

function Customers() {
  usePageTitle('Customers');
  const { isAdmin, profile: me } = useAuth();
  const { data, error, loading, reload } = useLoad(async () => {
    const [people, orders, paid] = await Promise.all([
      must(supabase.from('profiles').select('id, email, full_name, phone, role, created_at').order('created_at', { ascending: false }).limit(2000)),
      must(supabase.from('orders').select('id, customer_id, total, status').limit(5000)),
      must(supabase.from('payments').select('amount, order:orders(customer_id, status)').eq('status', 'verified').limit(10000)),
    ]);
    return {
      people: people as ProfileRow[],
      orders: orders as { id: string; customer_id: string; total: number; status: string }[],
      paid: paid as unknown as { amount: number; order: { customer_id: string; status: string } | null }[],
    };
  });
  const [q, setQ] = useState('');
  const [role, setRole] = useState<'all' | Role>('all');
  const { run } = useAction();
  const stats = useMemo(() => {
    const m = new Map<string, { n: number; spent: number; last: string }>();
    for (const o of data?.orders ?? []) {
      const s = m.get(o.customer_id) ?? { n: 0, spent: 0, last: o.id };
      s.n++;
      m.set(o.customer_id, s);
    }
    // spent = money actually received (verified payments), minus refunded orders
    for (const p of data?.paid ?? []) {
      if (!p.order || p.order.status === 'refunded') continue;
      const s = m.get(p.order.customer_id);
      if (s) s.spent += Number(p.amount);
    }
    return m;
  }, [data]);
  const needle = q.trim().toLowerCase();
  const shown = (data?.people ?? []).filter(
    (p) => (role === 'all' || p.role === role) && (!needle || [p.email, p.full_name, p.phone].some((x) => x?.toLowerCase().includes(needle))),
  );

  const changeRole = (p: ProfileRow, r: Role) =>
    confirm(`Make ${p.full_name || p.email || 'this person'} ${r === 'customer' ? 'a customer (no admin access)' : r}?`) &&
    run(async () => {
      await must(supabase.from('profiles').update({ role: r }).eq('id', p.id));
      reload();
    }, 'Role updated');

  return (
    <>
      <PageTitle eyebrow="Admin" title="Customers & team" />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[260px] flex-1 sm:max-w-[380px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-olive/40" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone…" className="!pl-9" />
        </div>
        <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="!w-auto" aria-label="Role">
          <option value="all">Everyone</option>
          <option value="customer">Customers</option>
          <option value="staff">Staff</option>
          <option value="admin">Admins</option>
        </Select>
      </div>
      {isAdmin && <p className="mb-4 font-serif text-[15.5px] italic text-ink/60">To add a team member, ask them to sign in once, then set their role here.</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : shown.length === 0 ? (
          <Empty>No one matches.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-olive/15 font-caps text-[9.5px] uppercase tracking-[0.16em] text-olive/70">
                  <th className="py-2 pr-3 font-normal">Name</th>
                  <th className="py-2 pr-3 font-normal">Email</th>
                  <th className="py-2 pr-3 font-normal">Orders</th>
                  <th className="py-2 pr-3 font-normal">Joined</th>
                  <th className="py-2 pr-3 font-normal">Role</th>
                </tr>
              </thead>
              <tbody className="font-serif text-[15.5px]">
                {shown.map((p) => {
                  const s = stats.get(p.id);
                  return (
                    <tr key={p.id} className="border-b border-olive/8 last:border-0">
                      <td className="py-2.5 pr-3">
                        {p.full_name || 'No name yet'}
                        {p.phone && <span className="block text-[13.5px] text-ink/50">{p.phone}</span>}
                      </td>
                      <td className="py-2.5 pr-3">
                        {p.email ? (
                          <button onClick={() => copyText(p.email!, 'Email copied')} className="text-olive hover:underline">
                            {p.email}
                          </button>
                        ) : (
                          <span className="font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/45">Offline · no sign-in</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {s ? (
                          <Link to={`/admin/orders?q=${encodeURIComponent(p.email ?? p.full_name ?? '')}`} className="hover:underline">
                            {s.n} · ₱{s.spent.toLocaleString('en-PH')}
                          </Link>
                        ) : (
                          <span className="text-ink/40">·</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-ink/60">{fmtDate(p.created_at)}</td>
                      <td className="py-2.5 pr-3">
                        {isAdmin && p.id !== me?.id ? (
                          <Select value={p.role} onChange={(e) => changeRole(p, e.target.value as Role)} className="!w-auto !py-1 !text-[15px]" aria-label={`Role of ${p.email}`}>
                            <option value="customer">Customer</option>
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                          </Select>
                        ) : (
                          <Badge tone={p.role === 'customer' ? 'gray' : 'blue'}>{p.role}</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

// ── Inbox ───────────────────────────────────────────────────────────────────

interface ContactRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  handled: boolean;
  created_at: string;
}

function Inbox() {
  usePageTitle('Inbox');
  const [showDone, setShowDone] = useState(false);
  const { data, error, loading, reload } = useLoad(
    () => must(supabase.from('contact_messages').select('*').eq('handled', showDone).order('created_at', { ascending: false }).limit(300)),
    [showDone],
  );
  const rows = (data ?? []) as ContactRow[];
  const { run } = useAction();
  return (
    <>
      <PageTitle eyebrow="Admin" title="Inbox">
        <Button size="sm" variant="ghost" onClick={() => setShowDone(!showDone)}>
          {showDone ? 'Show new' : 'Show handled'}
        </Button>
      </PageTitle>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>{showDone ? 'Nothing handled yet.' : 'No new messages.'}</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.map((m) => (
            <li key={m.id} className="rounded-[10px] border border-olive/10 bg-white/85 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-[19px] text-ink">{m.name}</p>
                  <p className="font-serif text-[15px] text-ink/60">
                    <a href={`mailto:${m.email}`} className="text-olive underline decoration-gold/40 underline-offset-4">
                      {m.email}
                    </a>
                    {m.phone && <> · {m.phone}</>} · {fmtDate(m.created_at, true)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={m.handled ? 'ghost' : 'solid'}
                  onClick={() =>
                    run(async () => {
                      await must(supabase.from('contact_messages').update({ handled: !m.handled }).eq('id', m.id));
                      reload();
                    })
                  }
                >
                  <Check size={13} /> {m.handled ? 'Mark as new' : 'Done'}
                </Button>
              </div>
              <p className="mt-3 whitespace-pre-wrap font-serif text-[16.5px] leading-snug text-ink/85">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ── Settings ────────────────────────────────────────────────────────────────

interface Business {
  name: string;
  email: string;
  messenger: string;
  facebook: string;
  instagram: string;
}

const EMPTY_PAYMENT: PaymentSettings = {
  gcash: { name: '', number: '', qr: '' },
  maya: { name: '', number: '', qr: '' },
  bank: { bank: '', name: '', number: '', qr: '' },
  paypal: { username: '', email: '' },
  instructions: 'Send the exact amount, then upload a screenshot of your receipt and its reference number.',
};
const EMPTY_BUSINESS: Business = { name: 'Kumbida', email: '', messenger: '', facebook: '', instagram: '' };

function Settings() {
  usePageTitle('Settings');
  const { data, error } = useLoad(async () => {
    const rows = (await must(supabase.from('settings').select('key, value'))) as { key: string; value: unknown }[];
    const get = <T,>(k: string, d: T) => ({ ...d, ...((rows.find((r) => r.key === k)?.value as T) ?? {}) });
    return { payment: get('payment', EMPTY_PAYMENT), business: get('business', EMPTY_BUSINESS) };
  });
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Spinner />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: { payment: PaymentSettings; business: Business } }) {
  const [pay, setPay] = useState(initial.payment);
  const [biz, setBiz] = useState(initial.business);
  const { busy, run } = useAction();
  const save = () =>
    run(async () => {
      const now = new Date().toISOString();
      await must(
        supabase.from('settings').upsert([
          { key: 'payment', value: pay, updated_at: now },
          { key: 'business', value: biz, updated_at: now },
        ]),
      );
    }, 'Settings saved');
  const placeholder = (s: string) => /REPLACE ME|X{3}/.test(s);
  const warn = [pay.gcash.name, pay.gcash.number, pay.maya.name, pay.maya.number, pay.bank.name, pay.bank.number].some(placeholder);
  const paypal = pay.paypal ?? { username: '', email: '' };

  return (
    <>
      <PageTitle eyebrow="Admin" title="Settings">
        <Button busy={busy} onClick={save}>
          Save settings
        </Button>
      </PageTitle>
      {warn && <ErrorNote>Some payment details are still placeholders. Options left blank or as placeholders are hidden from customers.</ErrorNote>}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="GCash">
          <WalletFields v={pay.gcash} onChange={(gcash) => setPay({ ...pay, gcash })} label="gcash" />
        </Card>
        <Card title="Maya">
          <WalletFields v={pay.maya} onChange={(maya) => setPay({ ...pay, maya })} label="maya" />
        </Card>
        <Card title="Bank transfer">
          <div className="flex gap-4">
            <div className="flex-1 space-y-3">
            <Field label="Bank">
              <Input value={pay.bank.bank} onChange={(e) => setPay({ ...pay, bank: { ...pay.bank, bank: e.target.value } })} placeholder="BPI" />
            </Field>
            <Field label="Account name">
              <Input value={pay.bank.name} onChange={(e) => setPay({ ...pay, bank: { ...pay.bank, name: e.target.value } })} />
            </Field>
            <Field label="Account number">
              <Input value={pay.bank.number} onChange={(e) => setPay({ ...pay, bank: { ...pay.bank, number: e.target.value } })} />
            </Field>
            </div>
            <QrUpload value={pay.bank.qr ?? ''} onChange={(qr) => setPay({ ...pay, bank: { ...pay.bank, qr } })} label="bank" title="InstaPay QR" />
          </div>
        </Card>
        <Card title="PayPal">
          <div className="space-y-3">
            <Field label="PayPal.me username" hint="From paypal.me/yourname. Customers get a button with the amount filled in">
              <Input value={paypal.username} onChange={(e) => setPay({ ...pay, paypal: { ...paypal, username: e.target.value } })} placeholder="yourname" />
            </Field>
            <Field label="PayPal email (optional)">
              <Input value={paypal.email} onChange={(e) => setPay({ ...pay, paypal: { ...paypal, email: e.target.value } })} />
            </Field>
          </div>
        </Card>
        <Card title="Online payment (PayMongo)" className="lg:col-span-2">
          <label className="flex items-start gap-3 font-serif text-[16px] text-ink/80">
            <input type="checkbox" className="mt-1.5 accent-olive" checked={!!pay.online} onChange={(e) => setPay({ ...pay, online: e.target.checked })} />
            <span>
              Show a <b>Pay online</b> button at checkout (GCash, Maya, QR Ph, card). Payments are confirmed automatically, with no receipts to check.
              <span className="mt-1 block text-[14px] text-ink/55">Only turn this on after the PayMongo keys and webhook are set up in Supabase.</span>
            </span>
          </label>
        </Card>
        <Card title="Payment instructions">
          <Textarea rows={4} value={pay.instructions} onChange={(e) => setPay({ ...pay, instructions: e.target.value })} />
        </Card>
        <Card title="Business" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['name', 'Business name'],
                ['email', 'Contact email'],
                ['messenger', 'Messenger link (m.me/…)'],
                ['facebook', 'Facebook page'],
                ['instagram', 'Instagram'],
              ] as [keyof Business, string][]
            ).map(([k, l]) => (
              <Field key={k} label={l}>
                <Input value={biz[k]} onChange={(e) => setBiz({ ...biz, [k]: e.target.value })} />
              </Field>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function WalletFields({ v, onChange, label }: { v: PaymentSettings['gcash']; onChange: (v: PaymentSettings['gcash']) => void; label: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex-1 space-y-3">
        <Field label="Account name">
          <Input value={v.name} onChange={(e) => onChange({ ...v, name: e.target.value })} />
        </Field>
        <Field label="Mobile number">
          <Input value={v.number} onChange={(e) => onChange({ ...v, number: e.target.value })} placeholder="0917 123 4567" />
        </Field>
      </div>
      <QrUpload value={v.qr} onChange={(qr) => onChange({ ...v, qr })} label={label} />
    </div>
  );
}

function QrUpload({ value, onChange, label, title = 'QR code' }: { value: string; onChange: (url: string) => void; label: string; title?: string }) {
  const [busy, setBusy] = useState(false);
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      onChange(await uploadSiteAsset(f, `${label}-qr`));
      toast('QR uploaded. Remember to save');
    } catch (e) {
      toast(errMsg(e), true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="w-[120px] shrink-0">
      <p className="mb-1.5 font-caps text-[10px] uppercase tracking-[0.2em] text-olive/80">{title}</p>
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-[8px] border border-olive/15 bg-white">
        {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <span className="font-serif text-[13px] italic text-ink/40">none</span>}
      </div>
      <label className="mt-2 inline-flex cursor-pointer items-center gap-1 font-caps text-[9.5px] uppercase tracking-[0.14em] text-olive underline decoration-gold/50 underline-offset-4">
        <Upload size={12} /> {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
    </div>
  );
}
