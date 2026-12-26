/**
 * Checkout: choose a package and add-ons, apply a coupon, and place the order.
 * Choices live in the URL so they survive signing in halfway through.
 */
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Tag } from 'lucide-react';
import { rpc as restRpc } from '../lib/rest';
import { findTemplate } from '../templates/registry';
import { FEATURED_PACKAGE, saleOff, useCatalog } from '../site/data';
import { Container, img, usePageTitle } from '../site/ui';
import { rememberDestination, useAuth, useLinkProblem } from './auth';
import { Button, Field, Input, Textarea, Toaster, errMsg, peso, rpc, toast } from './kit';

export default function OrderPage() {
  const { slug = '' } = useParams();
  const t = findTemplate(slug);
  const { packages, addons } = useCatalog();
  const { session, loading: authLoading } = useAuth();
  const linkProblem = useLinkProblem();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  usePageTitle('Order');

  const pkgSlug = params.get('package') || FEATURED_PACKAGE;
  const chosen = useMemo(() => new Set((params.get('addons') || '').split(',').filter(Boolean)), [params]);
  const pkg = packages.find((p) => p.slug === pkgSlug) ?? packages[0];
  const [date, setDate] = useState(params.get('date') || '');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [coupon, setCoupon] = useState(params.get('coupon') || '');
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const toggleAddon = (s: string) => {
    const next = new Set(chosen);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    update({ addons: [...next].join(',') });
  };

  const subtotal = (pkg?.price ?? 0) + addons.filter((a) => chosen.has(a.slug)).reduce((s, a) => s + a.price, 0);

  // re-check the coupon whenever the subtotal changes
  const applied = params.get('coupon') || '';
  useEffect(() => {
    if (!applied) return setDiscount(0);
    let alive = true;
    restRpc<number>('check_coupon', { p_code: applied, p_subtotal: subtotal })
      .then((d) => {
        if (!alive) return;
        setDiscount(Number(d));
        setCouponMsg(`Coupon applied: − ${peso(Number(d))}`);
      })
      .catch((e) => {
        if (!alive) return;
        setDiscount(0);
        setCouponMsg(errMsg(e));
      });
    return () => {
      alive = false;
    };
  }, [applied, subtotal]);

  if (!t) {
    return (
      <Container className="py-24 text-center">
        <p className="font-serif text-[22px] text-olive">That design isn’t available.</p>
        <Link to="/templates" className="mt-4 inline-block underline">
          See all designs
        </Link>
      </Container>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!session) {
      const here = `/order/${slug}?${new URLSearchParams({ ...Object.fromEntries(params), package: pkg.slug, ...(date ? { date } : {}) })}`;
      rememberDestination(here);
      navigate(`/login?next=${encodeURIComponent(here)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await rpc<{ order_id: string }>('create_order', {
        p_template_slug: t.slug,
        p_package_slug: pkg.slug,
        p_addon_slugs: [...chosen],
        p_coupon: discount > 0 ? applied : null,
        p_event_date: date || null,
        p_phone: phone || null,
        p_notes: notes || null,
      });
      navigate(`/dashboard/orders/${res.order_id}`);
    } catch (e) {
      toast(errMsg(e), true);
      setBusy(false);
    }
  };

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <div className="mb-8 flex items-center gap-5">
          <img src={img(t.preview)} alt="" className="h-[120px] w-[74px] rounded-[6px] object-cover object-top shadow-md" />
          <div>
            <p className="font-caps text-[11px] uppercase tracking-[0.3em] text-gold">Your order</p>
            <h1 className="mt-1 font-serif text-[36px] font-medium leading-tight text-olive sm:text-[44px]">{t.name}</h1>
            <Link to={`/templates/${t.slug}`} className="font-serif text-[16px] italic text-ink/60 underline decoration-gold/40 underline-offset-4">
              Change design
            </Link>
          </div>
        </div>

        <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-9">
            <fieldset>
              <legend className="mb-3 font-serif text-[24px] text-olive">1 · Choose a package</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {packages.map((p) => {
                  const on = p.slug === pkg.slug;
                  return (
                    <label key={p.slug} className={`relative cursor-pointer rounded-[10px] border bg-white p-4 transition ${on ? 'border-olive shadow-[0_10px_26px_-18px_rgba(60,50,30,.7)] ring-1 ring-olive' : 'border-olive/15 hover:border-olive/40'}`}>
                      <input type="radio" name="package" className="sr-only" checked={on} onChange={() => update({ package: p.slug })} />
                      {p.slug === FEATURED_PACKAGE && <span className="absolute -top-2.5 right-3 rounded-full bg-gold px-2 py-0.5 font-caps text-[8.5px] uppercase tracking-[0.16em] text-white">Most loved</span>}
                      <span className="block font-serif text-[21px] text-olive">{p.name}</span>
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-serif text-[26px] text-ink">{peso(p.price)}</span>
                        {saleOff(p) && <span className="font-serif text-[16px] text-ink/45 line-through decoration-[#b3472f] decoration-2">{peso(p.compare_price!)}</span>}
                      </span>
                      {saleOff(p) && <span className="mt-0.5 inline-block rounded-full bg-[#b3472f] px-2 py-0.5 font-caps text-[9px] uppercase tracking-[0.16em] text-white">Sale · {saleOff(p)}% off</span>}
                      <ul className="mt-2 space-y-1">
                        {p.features.map((f) => (
                          <li key={f} className="flex gap-1.5 font-serif text-[14.5px] leading-snug text-ink/70">
                            <Check size={13} className="mt-1 shrink-0 text-gold" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-3 font-serif text-[24px] text-olive">2 · Add-ons</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {addons.map((a) => (
                  <label key={a.slug} className={`flex cursor-pointer gap-3 rounded-[10px] border bg-white p-4 ${chosen.has(a.slug) ? 'border-olive ring-1 ring-olive' : 'border-olive/15 hover:border-olive/40'}`}>
                    <input type="checkbox" checked={chosen.has(a.slug)} onChange={() => toggleAddon(a.slug)} className="mt-1 h-4 w-4 accent-[#414638]" />
                    <span>
                      <span className="block font-serif text-[18px] text-ink">
                        {a.name} <span className="text-ink/55">+{peso(a.price)}</span>
                      </span>
                      {a.description && <span className="block font-serif text-[14.5px] italic text-ink/60">{a.description}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-3 font-serif text-[24px] text-olive">3 · A few details</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Wedding date" hint="You can change it later.">
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <Field label="Mobile number" hint="In case we need to reach you quickly.">
                  <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09XX XXX XXXX" />
                </Field>
              </div>
              <Field label="Anything we should know? (optional)">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
              </Field>
            </fieldset>
          </div>

          <aside>
            <div className="sticky top-24 rounded-[12px] border border-olive/12 bg-white p-6 shadow-[0_18px_40px_-28px_rgba(60,50,30,.6)]">
              <p className="font-caps text-[10.5px] uppercase tracking-[0.24em] text-gold">Summary</p>
              <dl className="mt-3 space-y-2 font-serif text-[16.5px]">
                <div className="flex justify-between">
                  <dt>{pkg.name} package</dt>
                  <dd>{peso(pkg.price)}</dd>
                </div>
                {addons
                  .filter((a) => chosen.has(a.slug))
                  .map((a) => (
                    <div key={a.slug} className="flex justify-between">
                      <dt>{a.name}</dt>
                      <dd>{peso(a.price)}</dd>
                    </div>
                  ))}
                {discount > 0 && (
                  <div className="flex justify-between text-[#3d5226]">
                    <dt>Discount</dt>
                    <dd>− {peso(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-olive/15 pt-2 text-[20px]">
                  <dt>Total</dt>
                  <dd className="font-medium">{peso(subtotal - discount)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex gap-2">
                <Input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code" className="!py-2 !text-[15px]" aria-label="Coupon code" />
                <Button size="sm" variant="ghost" onClick={() => update({ coupon: coupon.trim() })}>
                  <Tag size={13} /> Apply
                </Button>
              </div>
              {applied && couponMsg && <p className={`mt-2 font-serif text-[14.5px] ${discount > 0 ? 'text-[#3d5226]' : 'text-[#86322a]'}`}>{couponMsg}</p>}
              {linkProblem && (
                <p role="alert" className="mt-4 rounded-[6px] bg-[#f6e4e0] px-3 py-2 font-serif text-[15px] italic leading-snug text-[#86322a]">
                  {linkProblem}
                </p>
              )}
              <Button type="submit" busy={busy || authLoading} className="mt-5 w-full">
                {authLoading ? 'Checking your sign-in…' : session ? 'Place order' : 'Sign in to continue'}
              </Button>
              <p className="mt-3 text-center font-serif text-[14px] italic text-ink/55">Next, you’ll pay by GCash, Maya or bank transfer and upload your receipt. You can start adding your details right away.</p>
            </div>
          </aside>
        </form>
      </Container>
      <Toaster />
    </section>
  );
}
