import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookHeart,
  CalendarHeart,
  Check,
  Clapperboard,
  Images,
  MailOpen,
  Music2,
  NotebookPen,
  QrCode,
  Sparkles,
  Stamp,
  UserRoundCheck,
  UsersRound,
} from 'lucide-react';
import { DEFAULT_TEMPLATE, TEMPLATES } from '../templates/registry';
import { FAQS, STEPS, useCatalog } from './data';
import { Art, ButtonLink, Container, Eyebrow, Flourish, PhoneFrame, SectionHeading, TemplateCard, img, tint, usePageTitle } from './ui';
import type { ArtName } from './art';
import './home.css';
import { FaqList } from './FaqPage';
import { PackageCards } from './PricingPage';

const FEATURES = [
  { icon: Stamp, title: 'A grand opening', body: 'A wax seal, capiz shutters, a constellation or a magazine cover. Every design opens with a moment.' },
  { icon: Clapperboard, title: 'Cinematic intro', body: 'Open with your own pre-wedding film, framed in gold.' },
  { icon: BookHeart, title: 'Your whole story', body: 'Story, details, entourage and dress code, laid out beautifully in your own words.' },
  { icon: UserRoundCheck, title: 'RSVP built in', body: 'Guests reply inside the invitation. Totals update in your dashboard instantly.' },
  { icon: UsersRound, title: 'Personal guest links', body: 'Each guest is greeted by name, with their reserved seats already set.' },
  { icon: Images, title: 'Scrapbook & moments', body: 'A photo scrapbook and little film strip of the two of you.' },
  { icon: NotebookPen, title: 'Guestbook', body: 'Wishes and messages, kept for you long after the day.' },
  { icon: CalendarHeart, title: 'Countdown & calendar', body: 'A live countdown and one-tap “add to calendar” for every guest.' },
  { icon: Music2, title: 'Your song', body: 'A little vinyl player plays your music as they read.' },
  { icon: Sparkles, title: 'Hidden surprises', body: 'Secret notes for guests to discover, and a wedding-day mode on the day itself.' },
  { icon: QrCode, title: 'QR & share kit', body: 'Share by Messenger or Viber, or print QR cards for your titos and titas.' },
  { icon: MailOpen, title: 'No app needed', body: 'Opens in any phone browser. Nothing to download, nothing to sign up for.' },
];

const WORDS = ['keep', 'open twice', 'screenshot', 'remember'];

/** Illustrations for the four big feature tiles, by index. */
const TILE_ART: Partial<Record<number, ArtName>> = { 0: 'feature-seal', 1: 'feature-film', 10: 'feature-qr', 11: 'feature-phone' };

/** Adds `is-in` to [data-kb] elements as they scroll into view. */
function useKbReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-kb]');
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

function useTicker(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => window.clearInterval(t);
  }, [n, ms]);
  return i;
}

function Hero() {
  const word = useTicker(WORDS.length, 2600);
  const shown = TEMPLATES.slice(0, 6);
  const slide = useTicker(shown.length, 3200);
  const cur = shown[slide];
  const stage = useRef<HTMLDivElement>(null);
  // the stage leans a little towards the pointer
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
        el.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section className="kb-hero relative overflow-hidden">
      <div className="kb-aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="kb-frame hidden sm:block" aria-hidden="true" />
      <Art name="hero-left" className="kb-hero-art is-left" />
      <Art name="hero-right" className="kb-hero-art is-right" />
      <Container className="relative grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="kb-hero-copy text-center lg:text-left">
          <Eyebrow>Digital wedding &amp; debut invitations</Eyebrow>
          <h1 className="mx-auto mt-4 max-w-[640px] font-serif text-[46px] font-medium leading-[1.02] text-olive sm:text-[66px] lg:mx-0 lg:text-[84px]">
            Invitations your guests will{' '}
            <span className="kb-word" aria-live="polite">
              {WORDS.map((w, i) => (
                <span key={w} className={i === word ? 'is-on' : ''} aria-hidden={i !== word}>
                  {w}
                </span>
              ))}
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] font-serif text-[19px] leading-relaxed text-ink/70 sm:text-[21px] lg:mx-0">
            A wax seal to break, a bottle washed ashore, a pop-up card that stands up. RSVPs come straight to you, all in one link
            your guests open on their phone.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink to="/templates" className="kb-shine w-full sm:w-auto">
              Browse designs
            </ButtonLink>
            <ButtonLink to={`/demo/${DEFAULT_TEMPLATE.slug}`} external variant="ghost" className="w-full sm:w-auto">
              Open a live demo
            </ButtonLink>
          </div>
          <ul className="kb-trust mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 font-caps text-[10.5px] uppercase tracking-[0.2em] text-ink/60 lg:justify-start">
            <li>No app needed</li>
            <li>Pay by GCash · Maya</li>
            <li>RSVPs in one place</li>
          </ul>
        </div>

        {/* a phone that cycles through real designs, with the invitation's features floating around it */}
        <div className="kb-stage relative mx-auto h-[560px] w-full max-w-[460px] sm:h-[600px]" ref={stage}>
          <div className="kb-glow" style={{ background: tint(cur) }} aria-hidden="true" />
          <img src={img(`/previews/${cur.slug}-envelope.jpg`)} alt="" width={540} height={876} className="kb-env" key={`e-${cur.slug}`} />
          <div className="kb-phone">
            <PhoneFrame className="max-w-[248px] sm:max-w-[270px]">
              {shown.map((t, i) => (
                <img
                  key={t.slug}
                  src={img(t.preview)}
                  alt={i === slide ? `${t.name} invitation` : ''}
                  width={540}
                  height={876}
                  className={`kb-slide${i === slide ? ' is-on' : ''}`}
                  loading={i < 2 ? 'eager' : 'lazy'}
                />
              ))}
            </PhoneFrame>
            <p className="kb-name" key={cur.slug}>
              <span>{cur.name}</span>
            </p>
          </div>
          <div className="kb-chip is-rsvp" aria-hidden="true">
            <span className="kb-chip-dot">
              <Check size={13} strokeWidth={2.4} />
            </span>
            <span>
              <b>Tita Marites</b> is coming
              <small>2 seats · just now</small>
            </span>
          </div>
          <div className="kb-chip is-count" aria-hidden="true">
            <small>The big day in</small>
            <b>
              <span>173</span>d <span>19</span>h <span>04</span>m
            </b>
          </div>
          <div className="kb-chip is-wish" aria-hidden="true">
            <span className="font-script text-[24px] leading-none text-gold">“</span>
            <span>So happy for you both! See you on the dance floor.</span>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Every design, drifting past in two rows. */
function Marquee() {
  const rows = [TEMPLATES, [...TEMPLATES].reverse()];
  return (
    <section className="kb-marquee" aria-label="All invitation designs">
      {rows.map((row, r) => (
        <div key={r} className={`kb-row${r ? ' is-rev' : ''}`}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {row.map((t) => (
                <li key={t.slug}>
                  <Link to={`/templates/${t.slug}`} tabIndex={copy ? -1 : undefined}>
                    <img src={img(t.preview)} alt={copy ? '' : t.name} width={540} height={876} loading="lazy" />
                    <span>{t.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </section>
  );
}

function Meaning() {
  return (
    <section className="kb-meaning relative overflow-hidden border-y border-gold/20 bg-[#f1ebdf]">
      <Art name="meaning-seal" className="kb-meaning-art" />
      <Container className="relative py-16 text-center sm:py-20">
        <p className="kb-foil font-script text-[64px] leading-[1.1] sm:text-[88px]">Kumbida</p>
        <p className="mt-1 font-caps text-[11px] uppercase tracking-[0.34em] text-olive/70">kum · bi · da &nbsp;·&nbsp; Ilocano &nbsp;·&nbsp; noun</p>
        <Flourish className="mx-auto mt-5 text-gold" />
        <p className="mx-auto mt-5 max-w-[600px] font-serif text-[22px] italic leading-relaxed text-ink/80 sm:text-[25px]">
          “An invitation.” The very first thing your guests hold of your celebration, so we make it something worth holding on to.
        </p>
      </Container>
    </section>
  );
}

function Designs({ fromPrice }: { fromPrice: number }) {
  return (
    <section className="py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="The collection"
          title="Choose your design"
          intro="Each design is its own world, with its own opening, layout and details. RSVP, guestbook and countdown come built in. Tap one to try its live demo."
        />
        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-4">
          {TEMPLATES.map((t, i) => (
            <div key={t.slug} className="kb-card" data-kb style={{ transitionDelay: `${(i % 4) * 90}ms` }}>
              <TemplateCard t={t} fromPrice={fromPrice} />
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <ButtonLink to="/templates" variant="ghost">
            See all designs
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

export function Steps({ dark = false }: { dark?: boolean }) {
  // its own reveal, since the How it works page uses it too
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) return el.classList.add('is-in');
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (el.classList.add('is-in'), io.disconnect()), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ol className={`kb-steps${dark ? ' is-dark' : ''}`} ref={ref}>
      {STEPS.map((s, i) => (
        <li key={s.title} style={{ transitionDelay: `${300 + i * 220}ms` }}>
          <span className="kb-step-n">{String(i + 1).padStart(2, '0')}</span>
          <h3 className={`mt-4 font-serif text-[25px] font-medium ${dark ? 'text-[#faf7f0]' : 'text-olive'}`}>{s.title}</h3>
          <p className={`mt-2 font-serif text-[17.5px] leading-relaxed ${dark ? 'text-[#faf7f0]/70' : 'text-ink/70'}`}>{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

function HowItWorks() {
  return (
    <section className="kb-how relative overflow-hidden bg-olive py-24 sm:py-28">
      <Art name="steps-flatlay" className="kb-how-art" />
      <div className="kb-frame is-dark" aria-hidden="true" />
      <Container className="relative">
        <SectionHeading dark eyebrow="How it works" title={<>From “yes” to RSVPs in <span className="kb-foil is-light font-script text-[1.2em] font-normal">four steps</span></>} />
        <div className="mt-14">
          <Steps dark />
        </div>
        <p className="mt-12 text-center">
          <Link to="/how-it-works" className="font-caps text-[11.5px] uppercase tracking-[0.22em] text-[#faf7f0] underline decoration-[#e6d3a8]/60 underline-offset-4 hover:decoration-[#e6d3a8]">
            More about the process
          </Link>
        </p>
      </Container>
    </section>
  );
}

function Features() {
  return (
    <section className="py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Inside every invitation"
          title="More than a pretty card"
          intro="Designed like stationery, built to do the work for you, from the first tap to the last “thank you”."
        />
        <div className="kb-bento mt-14">
          {FEATURES.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className={`kb-tile${i < 2 || i >= FEATURES.length - 2 ? ' is-big' : ''}`} data-kb style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              {TILE_ART[i] && <Art name={TILE_ART[i]!} className="kb-tile-art" />}
              <span className="kb-tile-icon">
                <Icon size={i < 2 || i >= FEATURES.length - 2 ? 26 : 19} strokeWidth={1.5} />
              </span>
              <h3 className="font-serif text-[21px] font-medium text-olive">{title}</h3>
              <p className="mt-1 font-serif text-[17px] leading-relaxed text-ink/70">{body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Pricing() {
  return (
    <section className="bg-[#f1ebdf] py-20 sm:py-24">
      <Container>
        <SectionHeading eyebrow="Pricing" title="One payment. No subscriptions." intro="Pick the package that fits your celebration. Every design is available in every package." />
        <div className="mt-12">
          <PackageCards />
        </div>
        <p className="mt-10 text-center">
          <Link to="/pricing" className="font-caps text-[11.5px] uppercase tracking-[0.22em] text-olive underline decoration-gold/60 underline-offset-4">
            Compare packages & add-ons
          </Link>
        </p>
      </Container>
    </section>
  );
}

function Questions() {
  return (
    <section className="py-20 sm:py-24">
      <Container className="max-w-[820px]">
        <SectionHeading eyebrow="Questions" title="Good to know" />
        <div className="mt-10">
          <FaqList items={FAQS.slice(0, 5)} />
        </div>
        <p className="mt-8 text-center">
          <Link to="/faq" className="font-caps text-[11.5px] uppercase tracking-[0.22em] text-olive underline decoration-gold/60 underline-offset-4">
            All questions
          </Link>
        </p>
      </Container>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="kb-cta relative overflow-hidden bg-olive py-28 text-center text-[#faf7f0] sm:py-32">
      <div className="kb-float" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 23 + 6) % 94}%`, animationDelay: `${i * -2.1}s`, animationDuration: `${15 + (i % 4) * 3}s` }} />
        ))}
      </div>
      <div className="kb-frame is-dark" aria-hidden="true" />
      <Art name="cta-florals" className="kb-cta-art" />
      <Container className="relative">
        <p className="kb-foil is-light font-script text-[58px] leading-[1.15] sm:text-[78px]">You’re invited</p>
        <Flourish className="mx-auto mt-3 text-[#e6d3a8]" />
        <h2 className="mx-auto mt-5 max-w-[620px] font-serif text-[32px] leading-tight sm:text-[44px]">
          Let’s make the first page of your forever.
        </h2>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/templates"
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#faf7f0] px-7 font-caps text-[12px] uppercase tracking-[0.22em] text-olive hover:bg-white sm:w-auto"
          >
            Browse designs
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full border border-[#faf7f0]/40 px-7 font-caps text-[12px] uppercase tracking-[0.22em] text-[#faf7f0] hover:border-[#faf7f0] sm:w-auto"
          >
            Ask us anything
          </Link>
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  usePageTitle('');
  useKbReveal();
  const { packages } = useCatalog();
  const fromPrice = Math.min(...packages.map((p) => p.price));
  return (
    <>
      <Hero />
      <Marquee />
      <Meaning />
      <Designs fromPrice={fromPrice} />
      <HowItWorks />
      <Features />
      <Pricing />
      <Questions />
      <ClosingCta />
    </>
  );
}
