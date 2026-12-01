import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FAQS } from './data';
import { Container, SectionHeading, usePageTitle } from './ui';

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-olive/12 border-y border-olive/12">
      {items.map((f) => (
        <details key={f.q} className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-serif text-[20px] font-medium text-olive [&::-webkit-details-marker]:hidden">
            {f.q}
            <Plus size={20} strokeWidth={1.5} className="flex-none text-gold transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="pb-5 pr-8 font-serif text-[17.5px] leading-relaxed text-ink/75">{f.a}</p>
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
        <SectionHeading eyebrow="FAQ" title="Questions, answered" intro="Everything couples usually ask before ordering." />
        <div className="mt-12">
          <FaqList items={FAQS} />
        </div>
        <p className="mt-12 text-center font-serif text-[18px] text-ink/70">
          Still wondering about something?{' '}
          <Link to="/contact" className="text-olive underline decoration-gold/60 underline-offset-4">
            Send us a message
          </Link>
          .
        </p>
      </Container>
    </section>
  );
}
