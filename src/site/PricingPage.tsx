import { Check, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURED_PACKAGE, peso, useCatalog, type Package } from './data';
import { ClosingCta } from './HomePage';
import { Container, SectionHeading, usePageTitle } from './ui';

/** The three package cards (home, pricing and template pages). `orderFor` links each to ordering that design. */
export function PackageCards({ orderFor }: { orderFor?: string }) {
  const { packages } = useCatalog();
  const papers = ['#A6D1F5', '#FFCF4A', '#F7B3C6'];
  return (
    <div className="mx-auto grid max-w-[1080px] items-start gap-8 md:grid-cols-3 md:gap-6">
      {packages.map((p, i) => {
        const featured = p.slug === FEATURED_PACKAGE;
        const to = orderFor ? `/order/${orderFor}?package=${p.slug}` : `/templates?package=${p.slug}`;
        return (
          <div
            key={p.slug}
            data-kb
            className={`kp-card relative flex flex-col p-7 ${featured ? 'md:-mt-4 md:pb-10' : ''}`}
            style={{ background: featured ? '#FFCF4A' : '#FFFAF1', ['--r1' as string]: `${[-1.5, 0, 1.5][i % 3]}deg`, transitionDelay: `${i * 90}ms` }}
          >
            {featured && (
              <span className="kp-sticker absolute -right-4 -top-6 h-[78px] w-[78px] rotate-12 bg-[#E85234] text-[11px] text-[#FBF4E8]">
                Most
                <br />
                loved
              </span>
            )}
            <span className="mb-4 inline-block h-3 w-16 rounded-full border-2 border-[#251D2B]" style={{ background: featured ? '#FFFAF1' : papers[i % 3] }} />
            <h3 className="font-serif text-[32px] leading-none">{p.name}</h3>
            <p className="mt-2 font-serif text-[16.5px] text-ink/70">{p.description}</p>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="kp-display text-[52px] font-bold leading-none tracking-tight">{peso(p.price)}</span>
              <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink/55">one time</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 border-t-2 border-dashed border-[#251D2B]/25 pt-5">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5 font-serif text-[16.5px] leading-snug">
                  <span className="mt-[2px] grid h-[19px] w-[19px] flex-none place-items-center rounded-full border-2 border-[#251D2B] bg-[#FFFAF1]">
                    <Check size={11} strokeWidth={3.5} />
                  </span>
                  <span className="text-ink/85">{f}</span>
                </li>
              ))}
            </ul>
            <Link to={to} className={`kp-btn is-md mt-8 w-full ${featured ? 'is-solid' : 'is-ghost'}`}>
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
  { label: 'Secret notes & wedding-day mode', has: (p) => p.slug === 'luxe' },
  { label: 'Revisions after publishing', has: (p) => (p.revision_limit >= 99 ? 'Unlimited' : String(p.revision_limit)) },
];

function Comparison() {
  const { packages } = useCatalog();
  return (
    <div className="kp-card mx-auto max-w-[900px] overflow-x-auto p-2 sm:p-4">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-[#251D2B]">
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
        <div key={a.slug} className="kp-card flex items-start justify-between gap-4 p-5" data-kb>
          <div>
            <h3 className="font-serif text-[20px] font-medium text-olive">{a.name}</h3>
            <p className="mt-1 font-serif text-[16px] leading-snug text-ink/65">{a.description}</p>
          </div>
          <span className="kp-chip flex-none bg-[#FFCF4A] text-[14px]">+{peso(a.price)}</span>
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
            eyebrow="pricing"
            title={
              <>
                Simple, <span className="kp-mark">one-time</span> pricing
              </>
            }
            intro="Pay once. No subscriptions and no per-guest fees. Your invitation stays online through the big day and after, so guests can come back to it."
          />
          <div className="mt-14">
            <PackageCards />
          </div>
        </Container>
      </section>
      <section className="kp-kraft kp-torn-both py-20 sm:py-24">
        <Container>
          <SectionHeading eyebrow="compare" title="What’s in each package" />
          <div className="mt-10">
            <Comparison />
          </div>
        </Container>
      </section>
      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading eyebrow="add-ons" title="Little extras" intro="Add any of these when you order." />
          <div className="mt-10">
            <Addons />
          </div>
          <p className="kp-card kp-tape mx-auto mt-14 max-w-[640px] -rotate-1 p-6 text-center font-serif text-[17px] leading-relaxed text-ink/75">
            We accept GCash, Maya and bank transfer. After ordering you’ll see our payment details. Send the exact amount, upload your
            receipt, and we’ll confirm it, usually within the day.
          </p>
        </Container>
      </section>
      <ClosingCta />
    </>
  );
}
