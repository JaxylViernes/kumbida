/**
 * The customer area: orders, the order page (payment, invitation, guests,
 * RSVPs, guestbook, share kit, messages) and the builder.
 */
import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { ArrowRight, CalendarHeart, Eye, PenLine, Share2, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { findTemplate } from '../../templates/registry';
import { img, usePageTitle } from '../../site/ui';
import { useAuth } from '../auth';
import {
  AccountShell,
  Card,
  ErrorNote,
  InvitationBadge,
  LinkButton,
  ORDER_STATUS,
  OrderBadge,
  PageTitle,
  Spinner,
  fmtDate,
  liveUrl,
  must,
  one,
  peso,
  previewUrl,
  useLoad,
  type Invitation,
  type Order,
} from '../kit';
import { GuestbookPanel, GuestsPanel, PaymentsPanel, RsvpPanel, SharePanel, Thread, Timeline } from '../orders';

const BuilderPage = lazy(() => import('../builder/BuilderPage'));

export default function Dashboard() {
  return (
    <Routes>
      <Route index element={<OrdersHome />} />
      <Route path="orders/:id/*" element={<OrderView />} />
      <Route
        path="invitations/:id/edit"
        element={
          <Suspense fallback={<Spinner className="min-h-screen" />}>
            <BuilderPage />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

type OrderRow = Order & { invitation: Invitation | Invitation[] | null };

/** The one thing the couple should do next. */
function nextStep(o: Order, inv: Invitation | null): { label: string; to: string } | null {
  if (o.status === 'pending_payment') return { label: 'Pay & upload receipt', to: `/dashboard/orders/${o.id}` };
  if (!inv) return null;
  if (inv.status === 'draft' && !['cancelled', 'refunded'].includes(o.status)) return { label: inv.draft_config ? 'Continue your details' : 'Add your details', to: `/dashboard/invitations/${inv.id}/edit` };
  if (inv.status === 'published') return { label: 'Share & track RSVPs', to: `/dashboard/orders/${o.id}/share` };
  return null;
}

function OrdersHome() {
  usePageTitle('My orders');
  const { session, profile } = useAuth();
  const { data, error, loading } = useLoad(
    () => must(supabase.from('orders').select('*, invitation:invitations(*)').eq('customer_id', session!.user.id).order('created_at', { ascending: false })),
    [session?.user.id],
  );
  const orders = (data ?? []) as OrderRow[];
  const name = profile?.full_name?.split(' ')[0];

  return (
    <AccountShell>
      <PageTitle eyebrow={name ? `Hello, ${name}` : 'Welcome'} title="Your invitations">
        <LinkButton to="/templates" variant="ghost" size="sm">
          Browse designs
        </LinkButton>
      </PageTitle>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading && !data ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <div className="rounded-[12px] border border-olive/10 bg-white/80 px-6 py-14 text-center">
          <p className="font-script text-[48px] leading-none text-olive">Let’s begin</p>
          <p className="mx-auto mt-3 max-w-[420px] font-serif text-[18px] italic text-ink/65">You haven’t ordered an invitation yet. Pick a design you love — you can try every one live.</p>
          <LinkButton to="/templates" className="mt-6">
            Choose a design
          </LinkButton>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {orders.map((o) => {
            const inv = one(o.invitation);
            const t = inv ? findTemplate(inv.template_slug) : undefined;
            const step = nextStep(o, inv);
            const couple = (inv?.draft_config ?? inv?.config) as { couple?: { one?: { first?: string }; two?: { first?: string } } } | undefined;
            const names = couple?.couple?.one?.first ? (couple.couple.two?.first ? `${couple.couple.one.first} & ${couple.couple.two.first}` : couple.couple.one.first) : null;
            return (
              <li key={o.id} className="flex gap-4 overflow-hidden rounded-[12px] border border-olive/10 bg-white/85 p-4 shadow-[0_12px_30px_-24px_rgba(60,50,30,.6)]">
                {t && <img src={img(t.preview)} alt="" className="h-[150px] w-[92px] shrink-0 rounded-[6px] object-cover object-top shadow-md" />}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderBadge s={o.status} />
                    {inv && inv.status !== 'draft' && <InvitationBadge s={inv.status} />}
                  </div>
                  <Link to={`/dashboard/orders/${o.id}`} className="mt-2 font-serif text-[22px] leading-tight text-olive hover:underline">
                    {names ?? o.template_name}
                  </Link>
                  <p className="font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/45">
                    {o.template_name} · {o.package_name} · {o.order_no}
                  </p>
                  <p className="mt-1.5 font-serif text-[15px] italic text-ink/60">{ORDER_STATUS[o.status].hint}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                    {step && (
                      <LinkButton to={step.to} size="sm">
                        {step.label} <ArrowRight size={13} />
                      </LinkButton>
                    )}
                    <LinkButton to={`/dashboard/orders/${o.id}`} size="sm" variant="ghost">
                      Open
                    </LinkButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AccountShell>
  );
}

function OrderView() {
  const { id = '' } = useParams();
  const { data, error, reload } = useLoad(async () => (await must(supabase.from('orders').select('*, invitation:invitations(*)').eq('id', id).single())) as unknown as OrderRow, [id]);
  usePageTitle(data ? data.order_no : 'Order');
  if (error) return <AccountShell><ErrorNote>We couldn’t find that order.</ErrorNote></AccountShell>;
  if (!data) return <AccountShell><Spinner /></AccountShell>;
  const inv = one(data.invitation);
  const base = `/dashboard/orders/${id}`;
  const cfg = (inv?.draft_config ?? inv?.config ?? {}) as { couple?: { one?: { first?: string }; two?: { first?: string } } };
  const names = cfg.couple?.one?.first ? (cfg.couple.two?.first ? `${cfg.couple.one.first} & ${cfg.couple.two.first}` : cfg.couple.one.first) : 'Our invitation';

  const tabs = [
    { to: base, label: 'Overview', end: true },
    ...(inv
      ? [
          { to: `${base}/guests`, label: 'Guests' },
          { to: `${base}/rsvps`, label: 'RSVPs' },
          { to: `${base}/guestbook`, label: 'Guestbook' },
          { to: `${base}/share`, label: 'Share' },
        ]
      : []),
    { to: `${base}/messages`, label: 'Messages' },
  ];

  return (
    <AccountShell nav={tabs}>
      <PageTitle eyebrow={`${data.order_no} · ${data.template_name}`} title={names}>
        <OrderBadge s={data.status} />
      </PageTitle>
      <Routes>
        <Route index element={<Overview order={data} inv={inv} reload={reload} />} />
        {inv && <Route path="guests" element={<GuestsPanel invitation={inv} />} />}
        {inv && <Route path="rsvps" element={<RsvpPanel invitation={inv} />} />}
        {inv && <Route path="guestbook" element={<GuestbookPanel invitation={inv} />} />}
        {inv && <Route path="share" element={<SharePanel invitation={inv} coupleNames={names} />} />}
        <Route path="messages" element={<Thread orderId={data.id} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </AccountShell>
  );
}

function Overview({ order, inv, reload }: { order: Order; inv: Invitation | null; reload: () => void }) {
  const closed = order.status === 'cancelled' || order.status === 'refunded';
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <div className="rounded-[12px] bg-olive px-6 py-5 text-[#faf7f0]">
          <p className="font-caps text-[10px] uppercase tracking-[0.24em] text-[#e6d3a8]">What’s next</p>
          <p className="mt-1 font-serif text-[21px] leading-snug">{ORDER_STATUS[order.status].hint}</p>
        </div>

        {(order.status === 'pending_payment' || order.status === 'payment_review') && <PaymentsPanel order={order} onChange={reload} />}

        {inv && !closed && <InvitationCard order={order} inv={inv} />}

        {!(order.status === 'pending_payment' || order.status === 'payment_review') && <PaymentsPanel order={order} onChange={reload} />}
      </div>

      <div className="space-y-5">
        <Card title="Order summary">
          <dl className="space-y-2 font-serif text-[16px]">
            <Line k={`${order.package_name} package`} v={peso(order.package_price)} />
            {order.addons.map((a) => (
              <Line key={a.slug} k={a.name} v={peso(a.price)} />
            ))}
            {Number(order.discount) > 0 && <Line k={`Discount${order.coupon_code ? ` (${order.coupon_code})` : ''}`} v={`− ${peso(order.discount)}`} />}
            <div className="border-t border-olive/15 pt-2">
              <Line k={<b className="font-medium">Total</b>} v={<b className="font-medium">{peso(order.total)}</b>} />
            </div>
          </dl>
          <dl className="mt-4 space-y-1.5 border-t border-olive/10 pt-3 font-serif text-[15px] text-ink/70">
            <Line k="Ordered" v={fmtDate(order.created_at)} />
            {order.event_date && <Line k="Wedding date" v={fmtDate(order.event_date)} />}
          </dl>
        </Card>
        <Card title="Progress">
          <Timeline orderId={order.id} />
        </Card>
      </div>
    </div>
  );
}

const Line = ({ k, v }: { k: React.ReactNode; v: React.ReactNode }) => (
  <div className="flex justify-between gap-3">
    <dt>{k}</dt>
    <dd className="text-right">{v}</dd>
  </div>
);

function InvitationCard({ order, inv }: { order: Order; inv: Invitation }) {
  const live = inv.published_at !== null && inv.status !== 'archived';
  const base = `/dashboard/orders/${order.id}`;
  return (
    <Card title="Your invitation" action={<InvitationBadge s={inv.status} />}>
      {live && (
        <a href={liveUrl(inv.slug)} target="_blank" rel="noreferrer" className="mb-4 block truncate rounded-[8px] bg-[#f2eee6] px-4 py-2.5 font-serif text-[17px] text-olive hover:underline">
          {liveUrl(inv.slug).replace(/^https?:\/\//, '')}
        </a>
      )}
      <p className="font-serif text-[16.5px] text-ink/70">
        {inv.status === 'draft' && (inv.published_at ? 'You’re making changes. Guests keep seeing the current version until we publish them.' : 'Fill in your names, venues, story and photos — with a live preview as you type.')}
        {inv.status === 'in_review' && 'Submitted! Our team is checking every detail.'}
        {inv.status === 'published' && 'Live and ready to share.'}
        {inv.status === 'archived' && 'Currently offline — message us if you need it back.'}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Action to={`/dashboard/invitations/${inv.id}/edit`} icon={<PenLine size={16} />} title={inv.status === 'draft' ? 'Edit details' : 'View details'} />
        <Action href={previewUrl(inv)} icon={<Eye size={16} />} title="Preview" />
        <Action to={`${base}/guests`} icon={<Users size={16} />} title="Guest list & links" />
        <Action to={`${base}/rsvps`} icon={<CalendarHeart size={16} />} title="RSVPs" />
        <Action to={`${base}/share`} icon={<Share2 size={16} />} title="Share & QR code" />
      </div>
    </Card>
  );
}

function Action({ to, href, icon, title }: { to?: string; href?: string; icon: React.ReactNode; title: string }) {
  const cls = 'flex items-center gap-3 rounded-[8px] border border-olive/12 bg-white px-4 py-3 font-serif text-[17px] text-olive transition hover:border-gold hover:shadow-sm';
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      <span className="text-gold">{icon}</span>
      {title}
    </a>
  ) : (
    <Link to={to!} className={cls}>
      <span className="text-gold">{icon}</span>
      {title}
    </Link>
  );
}
