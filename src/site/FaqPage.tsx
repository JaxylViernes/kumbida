import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FAQS } from './data';
import { Container, SectionHeading, usePageTitle } from './ui';

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="space-y-4">
      {items.map((f, i) => (
        <details key={f.q} className="kp-card group px-5 open:bg-[#FFFAF1] sm:px-7" data-kb style={{ transitionDelay: `${(i % 5) * 60}ms` }}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-serif text-[21px] font-semibold [&::-webkit-details-marker]:hidden">
            {f.q}
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-[#251D2B] transition-transform duration-300 group-open:rotate-45"
              style={{ background: ['#FFCF4A', '#A6D1F5', '#F7B3C6', '#8FD6BB', '#C9B8F2'][i % 5] }}
            >
              <Plus size={18} strokeWidth={2.6} />
            </span>
          </summary>
          <p className="pb-6 pr-8 font-serif text-[17.5px] leading-relaxed text-ink/75">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export default function FaqPage() {
  usePageTitle('FAQ');
  return (
    <section className="py-14 sm:py-20">
      <Container className="max-w-[820px]">
        <SectionHeading eyebrow="faq" title={<>Questions, <span className="kp-mark">answered</span></>} intro="Everything couples and families usually ask before ordering." />
        <div className="mt-12">
          <FaqList items={FAQS} />
        </div>
        <p className="mt-12 text-center font-serif text-[18px] text-ink/70">
          Still wondering about something?{' '}
          <Link to="/contact" className="kp-squig font-bold text-olive">
            Send us a message
          </Link>
          .
        </p>
      </Container>
    </section>
  );
}
