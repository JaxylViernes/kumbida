/**
 * The Kumbida admin: overview, orders, payments queue, catalog, customers,
 * inbox and settings. Staff see orders and payments; admins see everything.
 * (The database enforces the same rules — this only shapes the screens.)
 */
import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePageTitle } from '../../site/ui';
import { useAuth } from '../auth';
import {
  AccountShell,
  Badge,
  Card,
  Empty,
  ErrorNote,
  Input,
  InvitationBadge,
  ORDER_STATUS,
  OrderBadge,
  PageTitle,
  Spinner,
  Stat,
  fmtDate,
  must,
  one,
  peso,
  useLoad,
  type Invitation,
  type Order,
  type OrderStatus,
  type Payment,
} from '../kit';
import { PaymentRow } from '../orders';
import { ADMIN } from '../adminPath';
import AlertsPage, { useAlerts } from './Alerts';

const OrderAdmin = lazy(() => import('./OrderAdmin'));
const Catalog = lazy(() => import('./Catalog'));
const People = lazy(() => import('./People'));
const Analytics = lazy(() => import('./Analytics'));
const BuilderPage = lazy(() => import('../builder/BuilderPage'));

export const CUSTOMER = 'customer:profiles!orders_customer_id_fkey(email, full_name, phone)';

function AdminShell({ children }: { children: (feed: ReturnType<typeof useAlerts>) => React.ReactNode }) {
  const { isAdmin } = useAuth();
  const feed = useAlerts(isAdmin);
  const nav = [
    { to: ADMIN, label: 'Overview', end: true },
    { to: `${ADMIN}/orders`, label: 'Orders' },
    { to: `${ADMIN}/payments`, label: 'Payments' },
    { to: `${ADMIN}/customers`, label: 'Customers' },
    { to: `${ADMIN}/inbox`, label: 'Inbox' },
    ...(isAdmin
      ? [
          { to: `${ADMIN}/alerts`, label: feed.unread ? `Alerts (${feed.unread})` : 'Alerts' },
          { to: `${ADMIN}/analytics`, label: 'Analytics' },
          { to: `${ADMIN}/catalog`, label: 'Catalog' },
          { to: `${ADMIN}/settings`, label: 'Settings' },
        ]
      : []),
  ];
  return (
    <AccountShell nav={nav} wide>
      {children(feed)}
    </AccountShell>
  );
}

const lazyPage = (el: React.ReactNode) => <Suspense fallback={<Spinner />}>{el}</Suspense>;

export default function Admin() {
  return (
    <Routes>
      <Route path="invitations/:id/edit" element={<Suspense fallback={<Spinner className="min-h-screen" />}><BuilderPage staff /></Suspense>} />
      <Route
        path="*"
        element={
          <AdminShell>
            {(feed) => (
            <Routes>
              <Route index element={<Overview />} />
              <Route path="orders" element={<OrdersList />} />
              <Route path="orders/:id/*" element={lazyPage(<OrderAdmin />)} />
              <Route path="payments" element={<PaymentsQueue />} />
              <Route path="customers" element={lazyPage(<People tab="customers" />)} />
              <Route path="alerts" element={<AlertsPage feed={feed} />} />
              <Route path="analytics" element={lazyPage(<Analytics />)} />
              <Route path="inbox" element={lazyPage(<People tab="inbox" />)} />
              <Route path="catalog/*" element={lazyPage(<Catalog />)} />
              <Route path="settings" element={lazyPage(<People tab="settings" />)} />
              <Route path="*" element={<Navigate to={ADMIN} replace />} />
            </Routes>
            )}
          </AdminShell>
        }
      />
    </Routes>
  );
}

// ── Overview ────────────────────────────────────────────────────────────────

type OrderRow = Order & { customer: { email: string | null; full_name: string | null; phone: string | null } | null; invitation: Invitation | Invitation[] | null };

const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
};
const today = () => new Date().toISOString().slice(0, 10);

function Overview() {
  usePageTitle('Admin');
  const { data, error } = useLoad(async () => {
    const [pending, review, revenue, upcoming, recent, inbox] = await Promise.all([
      supabase.from('payments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'in_review'),
      must(supabase.from('payments').select('amount, order:orders(status)').eq('status', 'verified').gte('verified_at', monthStart())),
      must(supabase.from('orders').select(`id, order_no, event_date, template_name, status, ${CUSTOMER}`).gte('event_date', today()).not('status', 'in', '(cancelled,refunded)').order('event_date').limit(8)),
      must(supabase.from('orders').select(`*, ${CUSTOMER}`).order('created_at', { ascending: false }).limit(8)),
      supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('handled', false),
    ]);
    return {
      pending: pending.count ?? 0,
      review: review.count ?? 0,
      // refunded orders don't count as revenue
      revenue: (revenue as unknown as { amount: number; order: { status: OrderStatus } | null }[])
        .filter((p) => p.order?.status !== 'refunded')
        .reduce((s, p) => s + Number(p.amount), 0),
      upcoming: upcoming as unknown as OrderRow[],
      recent: recent as unknown as OrderRow[],
      inbox: inbox.count ?? 0,
    };
  });
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Spinner />;
  const month = new Date().toLocaleString('en-PH', { month: 'long' });
  return (
    <>
      <PageTitle eyebrow="Kumbida" title="Overview" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link to={`${ADMIN}/payments`}>
          <Stat label="Payments to verify" value={data.pending} sub={data.pending ? 'Tap to review' : 'All clear'} />
        </Link>
        <Link to={`${ADMIN}/orders?status=in_review`}>
          <Stat label="Invitations to review" value={data.review} sub={data.review ? 'Waiting for the team' : 'All clear'} />
        </Link>
        <Stat label={`Revenue · ${month}`} value={peso(data.revenue)} sub="Verified payments" />
        <Link to={`${ADMIN}/inbox`}>
          <Stat label="Unread messages" value={data.inbox} sub="Contact form" />
        </Link>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card title="Upcoming events">
          {data.upcoming.length === 0 ? (
            <Empty>No upcoming events with a date yet.</Empty>
          ) : (
            <ul className="divide-y divide-olive/10">
              {data.upcoming.map((o) => (
                <li key={o.id}>
                  <Link to={`${ADMIN}/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-olive/[.03]">
                    <span>
                      <span className="block font-serif text-[17px] text-ink">{o.customer?.full_name || o.customer?.email}</span>
                      <span className="font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/45">
                        {o.order_no} · {o.template_name}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-serif text-[16px] text-olive">{fmtDate(o.event_date)}</span>
                      <OrderBadge s={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Latest orders" action={<Link to={`${ADMIN}/orders`} className="font-caps text-[10px] uppercase tracking-[0.16em] text-olive underline decoration-gold/50 underline-offset-4">All orders</Link>}>
          {data.recent.length === 0 ? <Empty>No orders yet.</Empty> : <OrderTable rows={data.recent} compact />}
        </Card>
      </div>
    </>
  );
}

// ── Orders ──────────────────────────────────────────────────────────────────

const FILTERS: (OrderStatus | 'all' | 'active')[] = ['active', 'pending_payment', 'payment_review', 'paid', 'in_review', 'changes_requested', 'published', 'completed', 'cancelled', 'refunded', 'all'];

function OrdersList() {
  usePageTitle('Orders');
  const params = new URLSearchParams(window.location.search);
  const [status, setStatus] = useState<(typeof FILTERS)[number]>((params.get('status') as OrderStatus) || 'active');
  const [q, setQ] = useState(params.get('q') ?? '');
  const { data, error, loading } = useLoad(
    () => must(supabase.from('orders').select(`*, ${CUSTOMER}, invitation:invitations(id, slug, status, published_at)`).order('created_at', { ascending: false }).limit(1000)),
  );
  const rows = (data ?? []) as unknown as OrderRow[];
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((o) => {
      if (status === 'active' && ['completed', 'cancelled', 'refunded'].includes(o.status)) return false;
      if (status !== 'all' && status !== 'active' && o.status !== status) return false;
      if (!s) return true;
      const inv = one(o.invitation);
      return [o.order_no, o.template_name, o.customer?.email, o.customer?.full_name, o.contact_phone, inv?.slug].some((x) => x?.toLowerCase().includes(s));
    });
  }, [rows, q, status]);
  const counts = useMemo(() => rows.reduce<Record<string, number>>((m, o) => ((m[o.status] = (m[o.status] ?? 0) + 1), m), {}), [rows]);

  return (
    <>
      <PageTitle eyebrow="Admin" title="Orders" />
      <div className="mb-4 flex flex-col gap-3">
        <div className="relative max-w-[420px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-olive/40" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no., name, email, phone, link…" className="!pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`rounded-full px-3 py-1.5 font-caps text-[9.5px] uppercase tracking-[0.14em] ${status === f ? 'bg-olive text-[#faf7f0]' : 'bg-white text-olive/70 ring-1 ring-olive/15 hover:text-olive'}`}
            >
              {f === 'all' ? 'All' : f === 'active' ? 'Active' : ORDER_STATUS[f].label}
              {f !== 'all' && f !== 'active' && counts[f] ? ` · ${counts[f]}` : ''}
            </button>
          ))}
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Card>{loading && !data ? <Spinner /> : shown.length === 0 ? <Empty>No orders match.</Empty> : <OrderTable rows={shown} />}</Card>
    </>
  );
}

function OrderTable({ rows, compact }: { rows: OrderRow[]; compact?: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead>
          <tr className="border-b border-olive/15 font-caps text-[9.5px] uppercase tracking-[0.16em] text-olive/70">
            <th className="py-2 pr-3 font-normal">Order</th>
            <th className="py-2 pr-3 font-normal">Customer</th>
            {!compact && <th className="py-2 pr-3 font-normal">Design</th>}
            <th className="py-2 pr-3 font-normal">Status</th>
            {!compact && <th className="py-2 pr-3 font-normal">Event</th>}
            <th className="py-2 pr-3 text-right font-normal">Total</th>
          </tr>
        </thead>
        <tbody className="font-serif text-[15.5px]">
          {rows.map((o) => {
            const inv = one(o.invitation);
            return (
              <tr key={o.id} onClick={() => navigate(`${ADMIN}/orders/${o.id}`)} className="cursor-pointer border-b border-olive/8 last:border-0 hover:bg-olive/[.035]">
                <td className="py-2.5 pr-3">
                  <Link to={`${ADMIN}/orders/${o.id}`} className="text-olive hover:underline" onClick={(e) => e.stopPropagation()}>
                    {o.order_no}
                  </Link>
                  <span className="block font-caps text-[9px] uppercase tracking-[0.12em] text-ink/40">{fmtDate(o.created_at)}</span>
                </td>
                <td className="max-w-[220px] truncate py-2.5 pr-3">{o.customer?.full_name || o.customer?.email || 'No name'}</td>
                {!compact && <td className="py-2.5 pr-3">{o.template_name}</td>}
                <td className="py-2.5 pr-3">
                  <div className="flex flex-wrap gap-1">
                    <OrderBadge s={o.status} />
                    {!compact && inv && inv.status !== 'draft' && <InvitationBadge s={inv.status} />}
                  </div>
                </td>
                {!compact && <td className="whitespace-nowrap py-2.5 pr-3">{fmtDate(o.event_date)}</td>}
                <td className="py-2.5 pr-3 text-right">{peso(o.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Payments queue ──────────────────────────────────────────────────────────

type PaymentRowT = Payment & { order: { id: string; order_no: string; total: number; template_name: string; customer: { email: string | null; full_name: string | null } | null } | null };

function PaymentsQueue() {
  usePageTitle('Payments');
  const [tab, setTab] = useState<'pending' | 'verified' | 'rejected'>('pending');
  const { data, error, loading, reload } = useLoad(
    () =>
      must(
        supabase
          .from('payments')
          .select(`*, order:orders(id, order_no, total, template_name, ${CUSTOMER})`)
          .eq('status', tab)
          .order('created_at', { ascending: tab === 'pending' })
          .limit(200),
      ),
    [tab],
  );
  const rows = (data ?? []) as unknown as PaymentRowT[];
  return (
    <>
      <PageTitle eyebrow="Admin" title="Payments" />
      <div className="mb-4 flex gap-1.5">
        {(['pending', 'verified', 'rejected'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3.5 py-1.5 font-caps text-[10px] uppercase tracking-[0.14em] ${tab === t ? 'bg-olive text-[#faf7f0]' : 'bg-white text-olive/70 ring-1 ring-olive/15'}`}>
            {t === 'pending' ? 'To verify' : t}
          </button>
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>{tab === 'pending' ? 'Nothing to verify. All caught up.' : 'None yet.'}</Empty>
      ) : (
        <ul className="space-y-4">
          {rows.map((p) => (
            <li key={p.id} className="rounded-[10px] border border-olive/10 bg-white/70 p-3">
              {p.order && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                  <Link to={`${ADMIN}/orders/${p.order.id}`} className="font-serif text-[17px] text-olive hover:underline">
                    {p.order.order_no} · {p.order.customer?.full_name || p.order.customer?.email}
                  </Link>
                  <span className="flex items-center gap-2 font-serif text-[15px] text-ink/65">
                    Order total {peso(p.order.total)}
                    {Number(p.amount) !== Number(p.order.total) && <Badge tone="amber">Amount differs</Badge>}
                    <Link to={`${ADMIN}/orders/${p.order.id}`} aria-label="Open order" className="text-olive/60 hover:text-olive">
                      <ArrowRight size={15} />
                    </Link>
                  </span>
                </div>
              )}
              <ul>
                <PaymentRow p={p} staff onChange={reload} />
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
