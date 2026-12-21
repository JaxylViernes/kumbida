import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BookHeart,
  CalendarHeart,
  ArrowRight,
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
import { Art, ButtonLink, Container, Flourish, SectionHeading, TemplateCard, img, tint, usePageTitle } from './ui';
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

/** A round, slowly turning badge: part postmark, part wax seal. */
function Postmark({ className = '' }: { className?: string }) {
  return (
    <div className={`kb-stamp ${className}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="kb-stamp-ring">
        <defs>
          <path id="kb-ring" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
        </defs>
        <text>
          <textPath href="#kb-ring" textLength="285" lengthAdjust="spacing">
            KUMBIDA · DIGITAL INVITATIONS · MADE IN THE PHILIPPINES ·
          </textPath>
        </text>
      </svg>
      <span className="kb-stamp-core font-script">K</span>
    </div>
  );
}

function Hero() {
  const word = useTicker(WORDS.length, 2600);
  const shown = TEMPLATES.slice(0, 6);
  const n = shown.length;
  const [slide, setSlide] = useState(0);
  const [run, setRun] = useState(0);
  const cur = shown[slide];
  const stage = useRef<HTMLDivElement>(null);
  const down = useRef<number | null>(null);

  // the fan turns by itself; touching it hands control to the guest
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setSlide((v) => (v + 1) % n), 3600);
    return () => window.clearInterval(t);
  }, [n, run]);
  const go = (i: number) => {
    setSlide(((i % n) + n) % n);
    setRun((r) => r + 1);
  };
  const onDown = (e: RPointerEvent) => {
    down.current = e.clientX;
  };
  const onUp = (e: RPointerEvent) => {
    if (down.current === null) return;
    const dx = e.clientX - down.current;
    down.current = null;
    if (Math.abs(dx) > 36) go(slide + (dx < 0 ? 1 : -1));
  };

  // the chips lean a little towards the pointer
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
      <Art name="hero-left" className="kb-hero-art is-left" />
      <Art name="hero-right" className="kb-hero-art is-right" />
      <Container className="relative grid items-center gap-6 pb-14 pt-9 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="kb-hero-copy text-center lg:text-left">
          <p className="kb-pill">
            <i aria-hidden="true" />
            Digital wedding &amp; debut invitations
          </p>
          <h1 className="kb-h1 mx-auto mt-5 max-w-[680px] font-serif font-medium text-olive lg:mx-0">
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
          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink to="/templates" className="kb-shine w-full sm:w-auto">
              Browse designs
            </ButtonLink>
            <ButtonLink to={`/demo/${DEFAULT_TEMPLATE.slug}`} external variant="ghost" className="w-full sm:w-auto">
              Open a live demo
            </ButtonLink>
          </div>
          <ul className="kb-trust mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 font-caps text-[10.5px] uppercase tracking-[0.2em] text-ink/60 lg:justify-start">
            <li>No app needed</li>
            <li>Pay by GCash · Maya</li>
            <li>RSVPs in one place</li>
          </ul>
        </div>

        {/* a fan of real designs: swipe it, tap a side card, or just watch */}
        <div className="kb-stage relative mx-auto w-full max-w-[470px]" ref={stage}>
          <div className="kb-glow" style={{ background: tint(cur) }} aria-hidden="true" />
          <div className="kb-fan" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (down.current = null)}>
            {shown.map((t, i) => {
              const d = (i - slide + n) % n;
              const pos = d === 0 ? 'is-mid' : d === 1 ? 'is-right' : d === n - 1 ? 'is-left' : 'is-back';
              return (
                <button
                  type="button"
                  key={t.slug}
                  className={`kb-fan-card ${pos}`}
                  onClick={() => d !== 0 && go(i)}
                  aria-label={d === 0 ? `${t.name} invitation` : `Show ${t.name}`}
                  tabIndex={d === 0 || d === 1 || d === n - 1 ? 0 : -1}
                >
                  <img src={img(t.preview)} alt="" width={540} height={876} draggable={false} loading={i < 3 ? 'eager' : 'lazy'} />
                </button>
              );
            })}
          </div>
          <p className="kb-name" key={cur.slug}>
            <span>{cur.name}</span>
          </p>
          <Postmark className="kb-stamp-hero" />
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

/** A tilted band of gold, scrolling forever. */
function Ticker() {
  const items = ['Wax seals', 'Pop-up cards', 'Capiz shutters', 'Cinematic intros', 'RSVPs that come to you', 'Guestbook', 'Your song', 'Hidden notes'];
  return (
    <section className="kb-ticker" aria-label="What every invitation can do">
      <div className="kb-ticker-band">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1}>
            {items.map((t) => (
              <li key={t}>
                {t}
                <i aria-hidden="true">✦</i>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function Meaning() {
  return (
    <section className="kb-meaning relative overflow-hidden">
      <Art name="meaning-seal" className="kb-meaning-art" />
      <span className="kb-ghost" aria-hidden="true">
        K
      </span>
      <Container className="relative py-20 sm:py-28">
        <div className="kb-entry" data-kb>
          <p className="kb-foil font-script text-[88px] leading-[1] sm:text-[132px]">Kumbida</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-caps text-[11px] uppercase tracking-[0.3em] text-olive/75">
            <span>kum · bi · da</span>
            <i className="kb-dot" aria-hidden="true" />
            <span>Ilocano</span>
            <i className="kb-dot" aria-hidden="true" />
            <span>noun</span>
          </p>
          <Flourish className="mt-6 text-gold" />
          <p className="mt-6 font-serif text-[30px] italic leading-[1.2] text-olive sm:text-[46px]">“An invitation.”</p>
          <p className="mt-4 max-w-[560px] font-serif text-[20px] leading-relaxed text-ink/75 sm:text-[23px]">
            The very first thing your guests hold of your celebration, so we make it something worth holding on to.
          </p>
        </div>
      </Container>
    </section>
  );
}

function Designs({ fromPrice }: { fromPrice: number }) {
  return (
    <section className="kb-designs overflow-hidden py-20 sm:py-28">
      <Container>
        <SectionHeading
          center={false}
          eyebrow="The collection"
          title={
            <>
              Ten little <em>worlds</em>, <br className="hidden sm:block" />
              pick yours
            </>
          }
          intro="Each design has its own opening, layout and details. RSVP, guestbook and countdown come built in. Tap one to try its live demo."
        />
        <p className="kb-swipe mt-6 sm:hidden" aria-hidden="true">
          Swipe through
          <ArrowRight size={16} strokeWidth={1.6} />
        </p>
      </Container>
      <Container>
        <div className="kb-rail mt-8 sm:mt-14">
          {TEMPLATES.map((t, i) => (
            <div key={t.slug} className="kb-card" data-kb style={{ transitionDelay: `${(i % 4) * 90}ms` }}>
              <TemplateCard t={t} fromPrice={fromPrice} index={i} />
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
  // cards stack up as you scroll on phones, and sit in a row on wide screens
  return (
    <ol className={`kb-steps${dark ? ' is-dark' : ''}`}>
      {STEPS.map((s, i) => (
        <li key={s.title} className={`kb-step is-${i + 1}`} style={{ ['--i' as string]: i }}>
          <span className="kb-step-n" aria-hidden="true">
            {String(i + 1).padStart(2, '0')}
          </span>
          <p className="kb-step-k">Step {i + 1}</p>
          <h3 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] text-olive sm:text-[32px]">{s.title}</h3>
          <p className="mt-3 font-serif text-[18px] leading-relaxed text-ink/75">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

function HowItWorks() {
  return (
    <section className="kb-how kb-scallop relative bg-olive pb-28 pt-24 sm:pb-32 sm:pt-28">
      <Art name="steps-flatlay" className="kb-how-art" />
      <Container className="relative">
        <SectionHeading dark eyebrow="How it works" title={<>From “yes” to RSVPs in <span className="kb-foil is-light font-script text-[1.25em] font-normal">four steps</span></>} />
        <div className="mt-12 sm:mt-16">
          <Steps dark />
        </div>
        <p className="mt-14 text-center">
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
    <section className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          center={false}
          eyebrow="Inside every invitation"
          title={
            <>
              More than a <em>pretty</em> card
            </>
          }
          intro="Designed like stationery, built to do the work for you, from the first tap to the last “thank you”."
        />
        <div className="kb-bento mt-10 sm:mt-14">
          {FEATURES.map(({ icon: Icon, title, body }, i) => {
            const big = i < 2 || i >= FEATURES.length - 2;
            return (
              <div key={title} className={`kb-tile${big ? ' is-big' : ''}`} data-kb style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                {TILE_ART[i] && <Art name={TILE_ART[i]!} className="kb-tile-art" />}
                <span className="kb-tile-icon">
                  <Icon size={big ? 26 : 20} strokeWidth={1.5} />
                </span>
                <h3 className={`font-serif font-medium leading-tight text-olive ${big ? 'text-[26px] sm:text-[28px]' : 'text-[18px] sm:text-[21px]'}`}>{title}</h3>
                <p className={`mt-1.5 font-serif leading-snug text-ink/70 ${big ? 'text-[17px]' : 'text-[15px] sm:text-[17px]'}`}>{body}</p>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

function Pricing() {
  return (
    <section className="bg-[#f1ebdf] py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow="Pricing" title={<>One payment. <em>No</em> subscriptions.</>} intro="Pick the package that fits your celebration. Every design is available in every package." />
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
        <SectionHeading center={false} eyebrow="Questions" title={<>Good to <em>know</em></>} />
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
    <section className="kb-cta relative overflow-hidden bg-olive py-28 text-center text-[#faf7f0] sm:py-36">
      <div className="kb-float" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 23 + 6) % 94}%`, animationDelay: `${i * -2.1}s`, animationDuration: `${15 + (i % 4) * 3}s` }} />
        ))}
      </div>
      <div className="kb-frame is-dark" aria-hidden="true" />
      <Art name="cta-florals" className="kb-cta-art" />
      <Container className="relative">
        <Postmark className="kb-stamp-cta" />
        <p className="kb-foil is-light font-script text-[68px] leading-[1.1] sm:text-[104px]">You’re invited</p>
        <h2 className="mx-auto mt-4 max-w-[640px] font-serif text-[34px] leading-[1.1] sm:text-[52px]">
          Let’s make the first page of your <em className="kb-em-light">forever.</em>
        </h2>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/templates"
            className="kb-btn inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#faf7f0] px-8 font-caps text-[12px] uppercase tracking-[0.22em] text-olive hover:bg-white sm:w-auto"
          >
            Browse designs <ArrowRight size={17} strokeWidth={1.8} className="kb-btn-arrow" />
          </Link>
          <Link
            to="/contact"
            className="kb-btn inline-flex min-h-[54px] w-full items-center justify-center rounded-full border border-[#faf7f0]/40 px-8 font-caps text-[12px] uppercase tracking-[0.22em] text-[#faf7f0] hover:border-[#faf7f0] sm:w-auto"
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
      <Ticker />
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
