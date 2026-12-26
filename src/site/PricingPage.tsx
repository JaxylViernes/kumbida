import { Check, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURED_PACKAGE, peso, saleOff, useCatalog, type Package } from './data';
import { ClosingCta } from './HomePage';
import { Container, SectionHeading, usePageTitle } from './ui';

/** The three package cards (home, pricing and template pages). `orderFor` links each to ordering that design. */
export function PackageCards({ orderFor }: { orderFor?: string }) {
  const { packages } = useCatalog();
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 md:grid-cols-2 lg:grid-cols-4">
      {packages.map((p) => {
        const featured = p.slug === FEATURED_PACKAGE;
        const off = saleOff(p);
        const to = orderFor ? `/order/${orderFor}?package=${p.slug}` : `/templates?package=${p.slug}`;
        return (
          <div
            key={p.slug}
            className={`relative flex flex-col rounded-[20px] p-7 ${
              featured ? 'bg-olive text-[#faf7f0] shadow-[0_30px_60px_-30px_rgba(40,35,25,.7)]' : 'border border-olive/15 bg-white/70'
            }`}
          >
            {featured && (
              <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 font-caps text-[10px] uppercase tracking-[0.22em] text-white">
                Most loved
              </span>
            )}
            <h3 className={`font-serif text-[28px] font-medium ${featured ? '' : 'text-olive'}`}>{p.name}</h3>
            <p className={`mt-1 font-serif text-[16.5px] italic ${featured ? 'text-[#faf7f0]/75' : 'text-ink/65'}`}>{p.description}</p>
            {off && (
              <p className="mt-5 flex items-center gap-2.5">
                <span className={`font-serif text-[20px] line-through decoration-[#b3472f] decoration-2 ${featured ? 'text-[#faf7f0]/60' : 'text-ink/45'}`}>{peso(p.compare_price!)}</span>
                <span className="rounded-full bg-[#b3472f] px-2.5 py-1 font-caps text-[10px] uppercase tracking-[0.16em] text-white">Sale · {off}% off</span>
              </p>
            )}
            <p className={`${off ? 'mt-1' : 'mt-5'} flex flex-wrap items-baseline gap-x-2`}>
              <span className={`font-serif text-[46px] font-medium leading-none ${featured ? 'text-[#e6d3a8]' : 'text-olive'}`}>{peso(p.price)}</span>
              <span className={`font-caps text-[10.5px] uppercase tracking-[0.2em] ${featured ? 'text-[#faf7f0]/60' : 'text-ink/50'}`}>one time</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2.5">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5 font-serif text-[17px] leading-snug">
                  <Check size={17} strokeWidth={1.75} className={`mt-[3px] flex-none ${featured ? 'text-[#e6d3a8]' : 'text-gold'}`} />
                  <span className={featured ? 'text-[#faf7f0]/90' : 'text-ink/80'}>{f}</span>
                </li>
              ))}
            </ul>
            <Link
              to={to}
              className={`mt-8 inline-flex min-h-[48px] items-center justify-center rounded-full font-caps text-[11.5px] uppercase tracking-[0.22em] transition-colors ${
                featured ? 'bg-[#faf7f0] text-olive hover:bg-white' : 'border border-olive/30 text-olive hover:border-olive hover:bg-olive/5'
              }`}
            >
              {orderFor ? `Choose ${p.name}` : 'Choose a design'}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

const ROWS: { label: string; has: (p: Package) => boolean | string }[] = [
  { label: 'Animated opening & your full invitation', has: () => true },
  { label: 'RSVP with live totals', has: () => true },
  { label: 'Personal guest links', has: () => true },
  { label: 'Countdown & add to calendar', has: () => true },
  { label: 'Photo scrapbook & film strip', has: (p) => p.slug !== 'essential' },
  { label: 'Digital guestbook', has: (p) => p.includes_guestbook },
  { label: 'Background music', has: (p) => p.slug !== 'essential' },
  { label: 'Cinematic intro video', has: (p) => p.includes_video },
  { label: 'Secret notes & wedding-day mode', has: (p) => p.slug === 'luxe' || p.slug === 'custom' },
  { label: 'Revisions after publishing', has: (p) => (p.revision_limit >= 99 ? 'Unlimited' : String(p.revision_limit)) },
];

function Comparison() {
  const { packages } = useCatalog();
  return (
    <div className="mx-auto max-w-[900px] overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="border-b border-olive/20">
            <th className="py-3 pr-4 font-caps text-[10.5px] font-normal uppercase tracking-[0.22em] text-ink/50">Included</th>
            {packages.map((p) => (
              <th key={p.slug} className="px-3 py-3 text-center font-serif text-[20px] font-medium text-olive">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="border-b border-olive/10">
              <td className="py-3.5 pr-4 font-serif text-[17px] text-ink/80">{r.label}</td>
              {packages.map((p) => {
                const v = r.has(p);
                return (
                  <td key={p.slug} className="px-3 py-3.5 text-center">
                    {typeof v === 'string' ? (
                      <span className="font-serif text-[17px] text-olive">{v}</span>
                    ) : v ? (
                      <Check size={18} className="mx-auto text-gold" aria-label="Included" />
                    ) : (
                      <Minus size={18} className="mx-auto text-ink/25" aria-label="Not included" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Addons() {
  const { addons } = useCatalog();
  return (
    <div className="mx-auto grid max-w-[900px] gap-4 sm:grid-cols-2">
      {addons.map((a) => (
        <div key={a.slug} className="flex items-start justify-between gap-4 rounded-[14px] border border-olive/12 bg-white/60 p-5">
          <div>
            <h3 className="font-serif text-[20px] font-medium text-olive">{a.name}</h3>
            <p className="mt-1 font-serif text-[16px] leading-snug text-ink/65">{a.description}</p>
          </div>
          <span className="flex-none font-serif text-[20px] text-olive">+{peso(a.price)}</span>
        </div>
      ))}
    </div>
  );
}

export default function PricingPage() {
  usePageTitle('Pricing');
  return (
    <>
      <section className="pb-16 pt-14 sm:pt-20">
        <Container>
          <SectionHeading
            eyebrow="Pricing"
            title="Simple, one-time pricing"
            intro="Sale on now: up to 50% off every package. Pay once. No subscriptions, no per-guest fees. Your invitation stays online through your wedding and after, so guests can revisit it."
          />
          <div className="mt-14">
            <PackageCards />
          </div>
        </Container>
      </section>
      <section className="bg-[#f1ebdf] py-16 sm:py-20">
        <Container>
          <SectionHeading eyebrow="Compare" title="What’s in each package" />
          <div className="mt-10">
            <Comparison />
          </div>
        </Container>
      </section>
      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading eyebrow="Add-ons" title="Little extras" intro="Add any of these when you order." />
          <div className="mt-10">
            <Addons />
          </div>
          <p className="mx-auto mt-12 max-w-[620px] text-center font-serif text-[17px] italic leading-relaxed text-ink/65">
            We accept GCash, Maya and bank transfer. After ordering you’ll see our payment details. Send the exact amount and upload
            your receipt, and we’ll confirm it, usually within the day.
          </p>
        </Container>
      </section>
      <ClosingCta />
    </>
  );
}
