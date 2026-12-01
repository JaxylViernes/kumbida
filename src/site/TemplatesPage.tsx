import { useSearchParams } from 'react-router-dom';
import { TEMPLATES, TEMPLATE_TAGS } from '../templates/registry';
import { useCatalog } from './data';
import { Container, SectionHeading, TemplateCard, usePageTitle } from './ui';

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
    `min-h-[38px] rounded-full px-4 font-caps text-[11px] uppercase tracking-[0.2em] transition-colors ${
      active ? 'bg-olive text-[#faf7f0]' : 'border border-olive/20 text-ink/70 hover:border-olive/50'
    }`;

  return (
    <section className="pb-24 pt-14 sm:pt-20">
      <Container>
        <SectionHeading
          eyebrow="The collection"
          title="Invitation designs"
          intro="Every design is completely different — its own opening, layout and personality — and all include RSVP, guest links, guestbook and countdown. Tap one to try its live demo."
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

        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-4">
          {shown.map((t) => (
            <TemplateCard key={t.slug} t={t} fromPrice={fromPrice} />
          ))}
        </div>
        {!shown.length && <p className="mt-12 text-center font-serif text-[18px] italic text-ink/60">No designs in this style yet.</p>}

        <p className="mx-auto mt-20 max-w-[560px] text-center font-serif text-[18px] italic leading-relaxed text-ink/65">
          New designs are added regularly. Want something made just for you? Message us about a custom design.
        </p>
      </Container>
    </section>
  );
}
