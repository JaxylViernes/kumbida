import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Expand, Play } from 'lucide-react';
import { TEMPLATES, findTemplate } from '../templates/registry';
import { useCatalog, peso } from './data';
import { PackageCards } from './PricingPage';
import { ButtonLink, Container, Eyebrow, PhoneFrame, SectionHeading, Swatches, TemplateCard, img, usePageTitle } from './ui';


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
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-olive/90 text-[#faf7f0] shadow-lg transition-transform group-hover:scale-105">
                <Play size={24} fill="currentColor" className="ml-1" />
              </span>
              <span className="rounded-full bg-[#faf7f0]/90 px-4 py-1.5 font-caps text-[10.5px] uppercase tracking-[0.22em] text-olive">
                Try the live demo
              </span>
            </span>
          </button>
        )}
      </PhoneFrame>
      <p className="mt-5 text-center">
        <a href={src} className="inline-flex items-center gap-2 font-caps text-[11px] uppercase tracking-[0.22em] text-olive underline decoration-gold/60 underline-offset-4">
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
          <Link to="/templates" className="inline-flex items-center gap-1 font-caps text-[11px] uppercase tracking-[0.2em] text-ink/55 hover:text-olive">
            <ChevronLeft size={15} /> All designs
          </Link>
          <div className="mt-8 grid items-start gap-12 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-16">
            <div className="lg:sticky lg:top-24">
              <LiveDemo slug={t.slug} name={t.name} />
            </div>
            <div>
              <Eyebrow>{t.tags.join(' · ')}</Eyebrow>
              <h1 className="mt-3 font-serif text-[44px] font-medium leading-[1.05] text-olive sm:text-[56px]">{t.name}</h1>
              <p className="mt-2 font-serif text-[20px] italic text-ink/65">{t.tagline}</p>
              <div className="mt-5 flex items-center gap-3">
                <Swatches colors={t.swatches} size={20} />
                <span className="font-caps text-[10.5px] uppercase tracking-[0.2em] text-ink/50">Palette</span>
              </div>
              <p className="mt-6 max-w-[560px] font-serif text-[18.5px] leading-relaxed text-ink/75">{t.description}</p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <ButtonLink to={`/order/${t.slug}`} className="w-full sm:w-auto">
                  Order this design
                </ButtonLink>
                <span className="text-center font-caps text-[11px] uppercase tracking-[0.2em] text-ink/55 sm:text-left">From {peso(fromPrice)}</span>
              </div>

              <div className="mt-12 grid gap-8 xl:grid-cols-[3fr_2fr]">
                <div>
                  <h2 className="font-caps text-[11px] uppercase tracking-[0.28em] text-gold">What’s inside</h2>
                  <ol className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 min-[420px]:grid-cols-2">
                    {t.features.map((p, i) => (
                      <li key={p} className="flex gap-2.5 font-serif text-[16.5px] text-ink/80">
                        <span className="w-5 flex-none text-right font-serif text-gold/80">{i + 1}</span>
                        {p}
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h2 className="font-caps text-[11px] uppercase tracking-[0.28em] text-gold">Made yours</h2>
                  <ul className="mt-4 space-y-2 font-serif text-[16.5px] leading-snug text-ink/80">
                    <li>Your names, date, venues and story</li>
                    <li>Your photos, song and intro video</li>
                    <li>Your entourage and sponsors</li>
                    <li>Your dress code and colors</li>
                    <li>Personal links for every guest</li>
                  </ul>
                </div>
              </div>
              <p className="mt-8 font-serif text-[15.5px] italic text-ink/55">
                The demo uses a fictional couple — your invitation shows your own details.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-[#f1ebdf] py-16 sm:py-20">
        <Container>
          <SectionHeading eyebrow="Packages" title={`Order ${t.name}`} intro="Choose a package to continue. You can add extras on the next step." />
          <div className="mt-12">
            <PackageCards orderFor={t.slug} />
          </div>
        </Container>
      </section>

      {others.length > 0 && (
        <section className="py-16 sm:py-20">
          <Container>
            <SectionHeading eyebrow="More designs" title="You might also love" />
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
