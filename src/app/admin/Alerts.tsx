/**
 * Alerts: new orders, payments to verify, customer messages and contact-form messages.
 * `useAlerts` also drives the unread badge in the admin menu, the browser tab title and (if allowed) desktop notifications.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CreditCard, Mail, MessageCircle, ShoppingBag } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePageTitle } from '../../site/ui';
import { Button, Card, Empty, ErrorNote, PageTitle, Spinner, fmtDate, toast } from '../kit';
import { ADMIN } from '../adminPath';

export interface Alert {
  id: number;
  at: string;
  kind: 'checkout' | 'payment' | 'message' | 'contact';
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
}

const ICON = { checkout: ShoppingBag, payment: CreditCard, message: MessageCircle, contact: Mail } as const;
const KIND = { checkout: 'New order', payment: 'Payment', message: 'Message', contact: 'Contact form' } as const;

/** Polls for alerts while an admin screen is open. */
export function useAlerts(enabled: boolean) {
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [error, setError] = useState('');
  const seen = useRef<number | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('admin_alerts').select('*').order('at', { ascending: false }).limit(100);
    if (error) return setError(error.message.includes('admin_alerts') ? 'Run the analytics and alerts migration (20261233000000) in Supabase first.' : error.message);
    setError('');
    const rows = (data ?? []) as Alert[];
    const top = rows[0]?.id ?? 0;
    // tell the admin about anything that arrived since the last look (not on the first load)
    if (seen.current !== null && top > seen.current) {
      const fresh = rows.filter((a) => a.id > seen.current! && !a.read);
      fresh.slice(0, 3).forEach((a) => {
        toast(`${a.title}`);
        try {
          if ('Notification' in window && Notification.permission === 'granted') new Notification(a.title, { body: a.body ?? '', tag: `kumbida-${a.id}` });
        } catch {
          /* some browsers only allow notifications from a service worker */
        }
      });
    }
    seen.current = Math.max(seen.current ?? 0, top);
    setAlerts(rows);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 30_000);
    const v = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', v);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', v);
    };
  }, [enabled, load]);

  const unread = alerts?.filter((a) => !a.read).length ?? 0;
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, '');
    document.title = unread ? `(${unread}) ${base}` : base;
  }, [unread, alerts]);

  return { alerts, error, unread, reload: load, setAlerts };
}

export default function AlertsPage({ feed }: { feed: ReturnType<typeof useAlerts> }) {
  usePageTitle('Alerts');
  const { alerts, error, setAlerts, unread } = feed;
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

  const mark = async (ids: number[]) => {
    setAlerts((a) => a && a.map((x) => (ids.includes(x.id) ? { ...x, read: true } : x)));
    await supabase.from('admin_alerts').update({ read: true }).in('id', ids);
  };

  return (
    <>
      <PageTitle eyebrow="Kumbida" title="Alerts">
        {perm === 'default' && (
          <Button size="sm" variant="ghost" onClick={async () => setPerm(await Notification.requestPermission())}>
            <Bell size={14} /> Allow desktop alerts
          </Button>
        )}
        {unread > 0 && (
          <Button size="sm" variant="ghost" onClick={() => mark((alerts ?? []).filter((a) => !a.read).map((a) => a.id))}>
            Mark all read
          </Button>
        )}
      </PageTitle>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!alerts && !error && <Spinner />}
      {alerts && (
        <Card>
          {alerts.length === 0 ? (
            <Empty>Nothing yet. You’ll see new orders, payments and messages here.</Empty>
          ) : (
            <ul className="divide-y divide-olive/10">
              {alerts.map((a) => {
                const I = ICON[a.kind];
                const row = (
                  <span className={`flex items-start gap-3 py-3 ${a.read ? 'opacity-60' : ''}`}>
                    <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${a.read ? 'bg-olive/10 text-olive' : 'bg-gold/25 text-olive'}`}>
                      <I size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-[17px] text-ink">{a.title}</span>
                      {a.body && <span className="block truncate font-serif text-[14.5px] italic text-ink/60">{a.body}</span>}
                      <span className="font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/40">{KIND[a.kind]} · {fmtDate(a.at, true)}</span>
                    </span>
                    {!a.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#b3472f]" aria-label="Unread" />}
                  </span>
                );
                return (
                  <li key={a.id}>
                    {a.link ? (
                      <Link to={`${ADMIN}/${a.link}`} onClick={() => !a.read && mark([a.id])} className="block hover:bg-olive/[.03]">
                        {row}
                      </Link>
                    ) : (
                      <button className="block w-full text-left" onClick={() => mark([a.id])}>{row}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
