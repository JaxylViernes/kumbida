import { useSearchParams } from 'react-router-dom';
import { TEMPLATES, TEMPLATE_TAGS } from '../templates/registry';
import { useCatalog } from './data';
import { ButtonLink, Container, SectionHeading, TemplateCard, usePageTitle } from './ui';

export default function TemplatesPage() {
  usePageTitle('Designs');
  const [params, setParams] = useSearchParams();
  const style = params.get('style');
  const { packages } = useCatalog();
  const fromPrice = Math.min(...packages.map((p) => p.price));
  const shown = style ? TEMPLATES.filter((t) => t.tags.includes(style)) : TEMPLATES;

  const pick = (s: string | null) => {
    const next = new URLSearchParams(params);
    if (s) next.set('style', s);
    else next.delete('style');
    setParams(next, { replace: true });
  };

  const chip = (active: boolean) =>
    `min-h-[40px] rounded-full border-2 border-[#251D2B] px-4 text-[14px] font-bold capitalize transition-all ${
      active ? 'bg-[#251D2B] text-[#FBF4E8] shadow-[3px_3px_0_#E85234]' : 'bg-[#FFFAF1] text-[#251D2B] shadow-[3px_3px_0_#251D2B] hover:-translate-x-0.5 hover:-translate-y-0.5'
    }`;

  return (
    <section className="kp-dots pb-28 pt-14 sm:pt-20">
      <Container>
        <SectionHeading
          eyebrow="the collection"
          title={
            <>
              Find your <span className="kp-mark">invitation</span>
            </>
          }
          intro="Every design is its own little world, with its own opening, layout and personality. All of them come with RSVP, guest links, guestbook and countdown. Tap one to try its live demo."
        />

        <div className="mt-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter by style">
          <button type="button" className={chip(!style)} onClick={() => pick(null)} aria-pressed={!style}>
            All
          </button>
          {TEMPLATE_TAGS.map((t) => (
            <button key={t} type="button" className={chip(style === t)} onClick={() => pick(t)} aria-pressed={style === t}>
              {t}
            </button>
          ))}
        </div>

        <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 sm:gap-y-16 lg:grid-cols-4">
          {shown.map((t, i) => (
            <div key={t.slug} data-kb style={{ transitionDelay: `${(i % 4) * 70}ms`, ['--r0' as string]: `${i % 2 ? 4 : -4}deg` }}>
              <TemplateCard t={t} fromPrice={fromPrice} />
            </div>
          ))}
        </div>
        {!shown.length && <p className="mt-12 text-center font-serif text-[18px] italic text-ink/60">No designs in this style yet.</p>}

        <div className="kp-card kp-tape mx-auto mt-24 max-w-[600px] rotate-[-1deg] bg-[#C9B8F2] p-7 text-center">
          <p className="kp-hand text-[30px] leading-none">Dreaming of something else?</p>
          <p className="mt-3 font-serif text-[17.5px] leading-relaxed text-ink/80">New designs arrive regularly. Want one made just for you? Tell us about it.</p>
          <ButtonLink to="/contact" variant="ghost" size="sm" className="mt-5">
            Ask for a custom design
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
