/**
 * One order, for the team: invitation workflow (edit, preview, request
 * changes, publish, take offline), payments, status, notes, assignment,
 * the customer's guests/RSVPs/guestbook and the message thread.
 */
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Eye, ExternalLink, PenLine, Rocket, Undo2, PowerOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePageTitle } from '../../site/ui';
import {
  Button,
  Card,
  ErrorNote,
  Field,
  InvitationBadge,
  LinkButton,
  Modal,
  ORDER_STATUS,
  OrderBadge,
  PageTitle,
  Select,
  Spinner,
  TabLinks,
  Textarea,
  copyText,
  fmtDate,
  liveUrl,
  must,
  one,
  peso,
  previewUrl,
  rpc,
  useAction,
  useLoad,
  type Invitation,
  type Order,
  type OrderStatus,
} from '../kit';
import { GuestbookPanel, GuestsPanel, PaymentsPanel, RsvpPanel, Thread, Timeline } from '../orders';
import { CUSTOMER } from './Admin';
import { ADMIN } from '../adminPath';

type Row = Order & { customer: { email: string | null; full_name: string | null; phone: string | null } | null; invitation: Invitation | Invitation[] | null };

export default function OrderAdmin() {
  const { id = '' } = useParams();
  const { data, error, reload } = useLoad(async () => (await must(supabase.from('orders').select(`*, ${CUSTOMER}, invitation:invitations(*)`).eq('id', id).single())) as unknown as Row, [id]);
  usePageTitle(data?.order_no ?? 'Order');
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Spinner />;
  const inv = one(data.invitation);
  const base = `${ADMIN}/orders/${id}`;
  const cfg = (inv?.draft_config ?? inv?.config ?? {}) as { couple?: { one?: { first?: string }; two?: { first?: string } } };
  const names = cfg.couple?.one?.first ? (cfg.couple.two?.first ? `${cfg.couple.one.first} & ${cfg.couple.two.first}` : cfg.couple.one.first) : data.customer?.full_name || data.customer?.email || data.order_no;

  return (
    <>
      <PageTitle eyebrow={`${data.order_no} · ${data.template_name} · ${data.package_name}`} title={names}>
        <OrderBadge s={data.status} />
        {inv && <InvitationBadge s={inv.status} />}
      </PageTitle>
      <div className="mb-6">
        <TabLinks
          tabs={[
            { to: base, label: 'Order', end: true },
            ...(inv
              ? [
                  { to: `${base}/guests`, label: 'Guests' },
                  { to: `${base}/rsvps`, label: 'RSVPs' },
                  { to: `${base}/guestbook`, label: 'Guestbook' },
                ]
              : []),
            { to: `${base}/messages`, label: 'Messages' },
          ]}
        />
      </div>
      <Routes>
        <Route index element={<Main order={data} inv={inv} reload={reload} />} />
        {inv && <Route path="guests" element={<GuestsPanel invitation={inv} />} />}
        {inv && <Route path="rsvps" element={<RsvpPanel invitation={inv} />} />}
        {inv && <Route path="guestbook" element={<GuestbookPanel invitation={inv} />} />}
        <Route path="messages" element={<Thread orderId={data.id} staffView />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </>
  );
}

function Main({ order, inv, reload }: { order: Row; inv: Invitation | null; reload: () => void }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {inv && <InvitationAdmin order={order} inv={inv} reload={reload} />}
        <PaymentsPanel order={order} staff onChange={reload} />
        <Thread orderId={order.id} staffView />
      </div>
      <div className="space-y-5">
        <StatusCard order={order} reload={reload} />
        <Card title="Customer">
          <dl className="space-y-1.5 font-serif text-[16px]">
            <p className="text-[18px] text-ink">{order.customer?.full_name || 'No name yet'}</p>
            {order.customer?.email && (
              <button onClick={() => copyText(order.customer!.email!, 'Email copied')} className="block text-olive underline decoration-gold/40 underline-offset-4">
                {order.customer.email}
              </button>
            )}
            {(order.contact_phone || order.customer?.phone) && <p>{order.contact_phone || order.customer?.phone}</p>}
            {order.event_date && <p className="text-ink/65">Event: {fmtDate(order.event_date)}</p>}
            {!order.customer?.email && <p className="font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/45">Offline customer · no sign-in</p>}
          </dl>
          {order.customer_notes && <p className="mt-3 rounded-[6px] bg-[#f2eee6] px-3 py-2 font-serif text-[15px] italic text-ink/75">“{order.customer_notes}”</p>}
        </Card>
        <Card title="Summary">
          <dl className="space-y-1.5 font-serif text-[15.5px]">
            <Line k={`${order.package_name}`} v={peso(order.package_price)} />
            {order.addons.map((a) => (
              <Line key={a.slug} k={a.name} v={peso(a.price)} />
            ))}
            {Number(order.discount) > 0 && <Line k={`Discount ${order.coupon_code ?? ''}`} v={`− ${peso(order.discount)}`} />}
            <div className="border-t border-olive/15 pt-1.5">
              <Line k="Total" v={<b className="font-medium">{peso(order.total)}</b>} />
            </div>
          </dl>
        </Card>
        <NotesCard order={order} reload={reload} />
        <Card title="Timeline">
          <Timeline orderId={order.id} />
        </Card>
      </div>
    </div>
  );
}

const Line = ({ k, v }: { k: React.ReactNode; v: React.ReactNode }) => (
  <div className="flex justify-between gap-3">
    <dt>{k}</dt>
    <dd>{v}</dd>
  </div>
);

function InvitationAdmin({ order, inv, reload }: { order: Order; inv: Invitation; reload: () => void }) {
  const { busy, run } = useAction();
  const [changes, setChanges] = useState(false);
  const [note, setNote] = useState('');
  const live = inv.published_at !== null && inv.status !== 'archived';
  const pendingEdits = inv.draft_config && JSON.stringify(inv.draft_config) !== JSON.stringify(inv.config);
  const paid = !['pending_payment', 'payment_review', 'cancelled', 'refunded'].includes(order.status);

  const publish = () =>
    (paid || confirm('This order isn’t marked as paid. Publish anyway?')) &&
    run(async () => {
      await rpc('publish_invitation', { p_invitation_id: inv.id });
      reload();
    }, 'Published. The link is live');

  return (
    <Card title="Invitation" action={<InvitationBadge s={inv.status} />}>
      <div className="mb-4 space-y-1 font-serif text-[16px] text-ink/75">
        <p>
          Link:{' '}
          <a href={liveUrl(inv.slug)} target="_blank" rel="noreferrer" className="text-olive underline decoration-gold/40 underline-offset-4">
            /i/{inv.slug}
          </a>{' '}
          {live ? '(live)' : '(not live)'}
        </p>
        <p>
          Revisions used: {inv.revisions_used} · last edited {fmtDate(inv.updated_at, true)}
        </p>
        {pendingEdits && live && <p className="italic text-[#7a531a]">The working copy has changes guests don’t see yet. Publish to push them live.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <LinkButton to={`${ADMIN}/invitations/${inv.id}/edit`} size="sm">
          <PenLine size={13} /> Open in builder
        </LinkButton>
        <LinkButton to={previewUrl(inv)} external size="sm" variant="ghost">
          <Eye size={13} /> Preview draft
        </LinkButton>
        {live && (
          <LinkButton to={liveUrl(inv.slug)} external size="sm" variant="ghost">
            <ExternalLink size={13} /> Live
          </LinkButton>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-olive/10 pt-4">
        {(inv.status !== 'published' || pendingEdits) && (
          <Button size="sm" variant="gold" busy={busy} onClick={publish}>
            <Rocket size={13} /> {inv.published_at ? 'Publish changes' : 'Publish'}
          </Button>
        )}
        {inv.status === 'in_review' && (
          <Button size="sm" variant="ghost" onClick={() => setChanges(true)}>
            <Undo2 size={13} /> Request changes
          </Button>
        )}
        {live && (
          <Button
            size="sm"
            variant="danger"
            busy={busy}
            onClick={() =>
              confirm('Take this invitation offline? Guests will see “not available” until you publish again.') &&
              run(async () => {
                await rpc('unpublish_invitation', { p_invitation_id: inv.id });
                reload();
              }, 'Taken offline')
            }
          >
            <PowerOff size={13} /> Take offline
          </Button>
        )}
      </div>
      {changes && (
        <Modal title="Request changes" onClose={() => setChanges(false)}>
          <p className="mb-3 font-serif text-[16px] text-ink/70">The couple can edit again, and sees this note in their messages.</p>
          <Textarea rows={5} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please add the reception address and replace the sample photos in “Our story”." />
          <div className="mt-4 flex justify-end">
            <Button
              busy={busy}
              disabled={!note.trim()}
              onClick={() =>
                run(async () => {
                  await rpc('request_changes', { p_invitation_id: inv.id, p_note: note.trim() });
                  setChanges(false);
                  reload();
                }, 'Sent to the couple')
              }
            >
              Send
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}

const ALL_STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];

function StatusCard({ order, reload }: { order: Order; reload: () => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [note, setNote] = useState('');
  // follow the order when something else moves it (a verified payment, a publish)
  useEffect(() => setStatus(order.status), [order.status]);
  const { busy, run } = useAction();
  const staff = useLoad(() => must(supabase.from('profiles').select('id, full_name, email').in('role', ['staff', 'admin']).order('full_name'))).data as
    | { id: string; full_name: string | null; email: string | null }[]
    | null;
  return (
    <Card title="Status">
      <Field label="Order status">
        <Select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS[s].label}
            </option>
          ))}
        </Select>
      </Field>
      {status !== order.status && (
        <>
          <Field label="Note for the timeline (optional)" className="mt-3">
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button
            size="sm"
            className="mt-3"
            busy={busy}
            variant={status === 'cancelled' || status === 'refunded' ? 'danger' : 'solid'}
            onClick={() =>
              (!['cancelled', 'refunded'].includes(status) || confirm(`Mark this order as ${ORDER_STATUS[status].label.toLowerCase()}? The customer will see it.`)) &&
              run(async () => {
                await rpc('set_order_status', { p_order_id: order.id, p_status: status, p_note: note.trim() || null });
                setNote('');
                reload();
              }, 'Status updated')
            }
          >
            Change to “{ORDER_STATUS[status].label}”
          </Button>
        </>
      )}
      <Field label="Assigned to" className="mt-4">
        <Select
          value={order.assigned_to ?? ''}
          onChange={(e) =>
            run(async () => {
              await must(supabase.from('orders').update({ assigned_to: e.target.value || null }).eq('id', order.id));
              reload();
            }, 'Assigned')
          }
        >
          <option value="">Nobody yet</option>
          {(staff ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name || s.email}
            </option>
          ))}
        </Select>
      </Field>
    </Card>
  );
}

function NotesCard({ order, reload }: { order: Order; reload: () => void }) {
  const [notes, setNotes] = useState(order.internal_notes ?? '');
  const { busy, run } = useAction();
  return (
    <Card title="Internal notes">
      <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only the team sees this." />
      {notes !== (order.internal_notes ?? '') && (
        <Button
          size="sm"
          className="mt-2"
          busy={busy}
          onClick={() =>
            run(async () => {
              await must(supabase.from('orders').update({ internal_notes: notes || null }).eq('id', order.id));
              reload();
            }, 'Notes saved')
          }
        >
          Save notes
        </Button>
      )}
    </Card>
  );
}
