import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Expand, Play } from 'lucide-react';
import { TEMPLATES, findTemplate } from '../templates/registry';
import { useCatalog, peso } from './data';
import { PackageCards } from './PricingPage';
import { ButtonLink, Container, PhoneFrame, SectionHeading, Swatches, TemplateCard, img, usePageTitle } from './ui';


/** The real invitation, running inside a phone. Loads only when asked (it plays music and video). */
function LiveDemo({ slug, name }: { slug: string; name: string }) {
  const [on, setOn] = useState(false);
  const src = img(`/demo/${slug}`);
  return (
    <div>
      <PhoneFrame>
        {on ? (
          <iframe src={src} title={`${name} live demo`} className="h-full w-full border-0 pt-[34px]" allow="autoplay; fullscreen" />
        ) : (
          <button type="button" onClick={() => setOn(true)} className="group relative block h-full w-full" aria-label={`Play the ${name} live demo`}>
            <img src={img(`/previews/${slug}.jpg`)} alt="" className="absolute inset-0 h-full w-full object-cover object-top pt-[38px]" />
            <span className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
            <span className="absolute inset-x-0 bottom-[12%] flex flex-col items-center gap-3">
              <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-[#251D2B] bg-[#FFCF4A] text-[#251D2B] shadow-[4px_4px_0_#251D2B] transition-transform group-hover:-rotate-12 group-hover:scale-110">
                <Play size={26} fill="currentColor" className="ml-1" />
              </span>
              <span className="kp-chip shadow-[3px_3px_0_#251D2B]">Try the live demo</span>
            </span>
          </button>
        )}
      </PhoneFrame>
      <p className="mt-5 text-center">
        <a href={src} className="kp-squig inline-flex items-center gap-2 text-[15px] font-bold text-olive">
          <Expand size={14} /> Open full screen
        </a>
      </p>
    </div>
  );
}

export default function TemplateDetailPage() {
  const { slug = '' } = useParams();
  const t = findTemplate(slug);
  usePageTitle(t ? t.name : 'Design not found');
  const { packages } = useCatalog();

  if (!t) {
    return (
      <Container className="py-24 text-center">
        <p className="font-serif text-[22px] italic text-ink/70">We couldn’t find that design.</p>
        <ButtonLink to="/templates" className="mt-6">
          See all designs
        </ButtonLink>
      </Container>
    );
  }

  const fromPrice = Math.min(...packages.map((p) => p.price));
  const others = TEMPLATES.filter((o) => o.slug !== t.slug).slice(0, 3);

  return (
    <>
      <section className="pb-16 pt-8 sm:pt-12">
        <Container>
          <Link to="/templates" className="kp-chip shadow-[2px_2px_0_#251D2B] hover:bg-[#FFCF4A]">
            <ChevronLeft size={15} strokeWidth={2.6} /> All designs
          </Link>
          <div className="mt-8 grid items-start gap-12 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-16">
            <div className="lg:sticky lg:top-24">
              <LiveDemo slug={t.slug} name={t.name} />
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                {t.tags.map((g, i) => (
                  <span key={g} className="kp-chip capitalize" style={{ background: ['#FFCF4A', '#A6D1F5', '#F7B3C6', '#8FD6BB'][i % 4], transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}>
                    {g}
                  </span>
                ))}
              </div>
              <h1 className="mt-5 font-serif text-[52px] leading-[0.95] text-olive sm:text-[76px]">{t.name}</h1>
              <p className="kp-hand mt-3 text-[28px] leading-tight text-gold">{t.tagline}</p>
              <div className="mt-5 flex items-center gap-3">
                <Swatches colors={t.swatches} size={26} />
                <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink/50">The palette</span>
              </div>
              <p className="mt-6 max-w-[560px] font-serif text-[19px] leading-relaxed text-ink/80">{t.description}</p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <ButtonLink to={`/order/${t.slug}`} className="w-full sm:w-auto">
                  Order this design
                </ButtonLink>
                <span className="kp-sticker mx-auto h-[74px] w-[74px] rotate-6 text-[11px] sm:mx-0">
                  From
                  <br />
                  {peso(fromPrice)}
                </span>
              </div>

              <div className="mt-12 grid gap-6 xl:grid-cols-[3fr_2fr]">
                <div className="kp-card kp-tape p-6" style={{ ['--tape' as string]: 'rgb(166 209 245 / .85)' }}>
                  <h2 className="kp-hand text-[28px] leading-none text-gold">What’s inside</h2>
                  <ol className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 min-[420px]:grid-cols-2">
                    {t.features.map((p, i) => (
                      <li key={p} className="flex gap-2.5 font-serif text-[16.5px] text-ink/85">
                        <span className="kp-display w-5 flex-none text-right font-bold text-gold">{i + 1}</span>
                        {p}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="kp-card rotate-[1deg] bg-[#8FD6BB] p-6">
                  <h2 className="kp-hand text-[28px] leading-none">Made yours</h2>
                  <ul className="mt-4 space-y-2 font-serif text-[16.5px] leading-snug text-ink/85">
                    <li>Your names, date, venues and story</li>
                    <li>Your photos, song and intro video</li>
                    <li>Your entourage and sponsors</li>
                    <li>Your dress code and colors</li>
                    <li>Personal links for every guest</li>
                  </ul>
                </div>
              </div>
              <p className="mt-8 font-serif text-[15.5px] italic text-ink/55">The demo uses a fictional couple. Your invitation shows your own details.</p>
            </div>
          </div>
        </Container>
      </section>

      <section className="kp-kraft kp-torn-both py-20 sm:py-24">
        <Container>
          <SectionHeading eyebrow="packages" title={`Order ${t.name}`} intro="Choose a package to continue. You can add extras on the next step." />
          <div className="mt-12">
            <PackageCards orderFor={t.slug} />
          </div>
        </Container>
      </section>

      {others.length > 0 && (
        <section className="py-16 sm:py-20">
          <Container>
            <SectionHeading eyebrow="more designs" title="You might also love" />
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-12">
              {others.map((o) => (
                <TemplateCard key={o.slug} t={o} fromPrice={fromPrice} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
