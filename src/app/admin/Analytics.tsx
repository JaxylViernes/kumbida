/**
 * Analytics: who visits, which templates they look at, and how far they get towards ordering.
 * Numbers come from one admin-only database function (analytics_summary); visitors are anonymous.
 */
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { usePageTitle } from '../../site/ui';
import { Card, Empty, ErrorNote, PageTitle, Spinner, Stat, useLoad } from '../kit';

interface Summary {
  visitors: number;
  views: number;
  demos: number;
  clicks: number;
  funnel: { visitors: number; saw_demo: number; opened_order: number; orders: number; paid: number };
  daily: { d: string; visitors: number; views: number }[];
  templates: { slug: string; name: string; visitors: number; demos: number; detail: number; order_page: number; orders: number }[];
  pages: { path: string; n: number; v: number }[];
  clicks_top: { label: string; path: string; n: number }[];
  sources: { source: string; n: number }[];
  devices: { device: string; n: number }[];
}

const RANGES = [7, 30, 90];
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const n = (x: number) => Number(x).toLocaleString('en-PH');

function Bars({ rows, total }: { rows: { label: string; value: number; sub?: string }[]; total?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <Empty>Nothing yet.</Empty>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label + (r.sub ?? '')}>
          <div className="flex items-baseline justify-between gap-3 font-serif text-[15px] text-ink">
            <span className="min-w-0 truncate">
              {r.label}
              {r.sub && <span className="ml-2 font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/40">{r.sub}</span>}
            </span>
            <span className="shrink-0 text-olive">{n(r.value)}{total ? <span className="ml-1.5 text-[12px] text-ink/45">{pct(r.value, total)}</span> : null}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-olive/10">
            <div className="h-full rounded-full bg-olive/70" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Daily({ rows }: { rows: Summary['daily'] }) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <div>
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={`Daily visitors, highest ${max}`}>
        {rows.map((r) => (
          <div key={r.d} className="group relative flex-1" title={`${r.d}: ${r.visitors} visitors, ${r.views} page views`}>
            <div className="w-full rounded-t-[3px] bg-olive/70 transition group-hover:bg-gold" style={{ height: `${Math.max(2, (r.visitors / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-caps text-[9.5px] uppercase tracking-[0.14em] text-ink/45">
        <span>{rows[0]?.d}</span>
        <span>most in a day: {max}</span>
        <span>{rows[rows.length - 1]?.d}</span>
      </div>
    </div>
  );
}

export default function Analytics() {
  usePageTitle('Analytics');
  const [days, setDays] = useState(30);
  const { data, error, loading } = useLoad<Summary>(async () => {
    const { data, error } = await supabase.rpc('analytics_summary', { p_days: days });
    if (error) throw error;
    return data as Summary;
  }, [days]);

  const f = data?.funnel;
  const steps = f
    ? [
        { label: 'Visited the site', value: f.visitors },
        { label: 'Opened a template demo', value: f.saw_demo },
        { label: 'Opened an order page', value: f.opened_order },
        { label: 'Placed an order', value: f.orders },
        { label: 'Paid (or in payment review)', value: f.paid },
      ]
    : [];

  return (
    <>
      <PageTitle eyebrow="Kumbida" title="Analytics">
        <div className="flex overflow-hidden rounded-full border border-olive/20 font-caps text-[10px] uppercase tracking-[0.16em]">
          {RANGES.map((r) => (
            <button key={r} onClick={() => setDays(r)} aria-pressed={days === r} className={`min-h-[36px] px-4 ${days === r ? 'bg-olive text-white' : 'bg-white/60 text-olive hover:bg-olive/5'}`}>
              {r} days
            </button>
          ))}
        </div>
      </PageTitle>
      {error && <ErrorNote>{error.includes('does not exist') ? 'Run the analytics migration (20261233000000) in Supabase first.' : error}</ErrorNote>}
      {!data && !error && <Spinner />}
      {data && f && (
        <div className={loading ? 'opacity-60 transition' : 'transition'}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Visitors" value={n(data.visitors)} sub="Different devices" />
            <Stat label="Page views" value={n(data.views)} sub="Storefront pages" />
            <Stat label="Demo opens" value={n(data.demos)} sub="Template previews" />
            <Stat label="Clicks" value={n(data.clicks)} sub="Buttons and links" />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card title="Visitors per day">
              <Daily rows={data.daily} />
            </Card>
            <Card title="The road to checkout">
              <Bars rows={steps} total={f.visitors} />
              <p className="mt-4 font-serif text-[13.5px] italic text-ink/50">
                Visitors are counted per device; orders and payments come from your orders list, so the last two steps count orders, not people.
              </p>
            </Card>
          </div>

          <Card title="Templates people look at" className="mt-5">
            {data.templates.length === 0 ? (
              <Empty>No template views yet.</Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-serif text-[15px]">
                  <thead>
                    <tr className="border-b border-olive/10 font-caps text-[9.5px] uppercase tracking-[0.16em] text-ink/45">
                      <th className="py-2 pr-3 font-normal">Template</th>
                      <th className="py-2 pr-3 text-right font-normal">Demo visitors</th>
                      <th className="py-2 pr-3 text-right font-normal">Demo opens</th>
                      <th className="py-2 pr-3 text-right font-normal">Detail page</th>
                      <th className="py-2 pr-3 text-right font-normal">Order page</th>
                      <th className="py-2 text-right font-normal">Orders</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-olive/10">
                    {data.templates.map((t) => (
                      <tr key={t.slug}>
                        <td className="py-2.5 pr-3 text-ink">{t.name}</td>
                        <td className="py-2.5 pr-3 text-right text-olive">{n(t.visitors)}</td>
                        <td className="py-2.5 pr-3 text-right">{n(t.demos)}</td>
                        <td className="py-2.5 pr-3 text-right">{n(t.detail)}</td>
                        <td className="py-2.5 pr-3 text-right">{n(t.order_page)}</td>
                        <td className="py-2.5 text-right text-olive">{n(t.orders)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card title="Top pages">
              <Bars rows={data.pages.map((p) => ({ label: p.path, value: p.n, sub: `${p.v} visitors` }))} />
            </Card>
            <Card title="Most clicked">
              <Bars rows={data.clicks_top.map((c) => ({ label: c.label, value: c.n, sub: c.path }))} />
            </Card>
            <Card title="Where they come from">
              <Bars rows={data.sources.map((s) => ({ label: s.source, value: s.n }))} />
            </Card>
            <Card title="Devices">
              <Bars rows={data.devices.map((s) => ({ label: s.device, value: s.n }))} />
            </Card>
          </div>
          <p className="mt-6 font-serif text-[13.5px] italic text-ink/50">
            Anonymous: no names, emails or IP addresses are stored, only a random id on each visitor’s own device. Devices that send “Do Not Track”, the admin and your customers’ invitations are never counted.
          </p>
        </div>
      )}
    </>
  );
}
