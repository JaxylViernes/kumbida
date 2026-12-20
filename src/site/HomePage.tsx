import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Check,
  Clapperboard,
  Images,
  MailOpen,
  Music2,
  NotebookPen,
  QrCode,
  Scissors,
  Sparkles,
  Stamp,
  UserRoundCheck,
  UsersRound,
} from 'lucide-react';
import { DEFAULT_TEMPLATE, TEMPLATES } from '../templates/registry';
import { FAQS, STEPS, useCatalog } from './data';
import { ButtonLink, Container, PhoneFrame, SectionHeading, TemplateCard, img, tint, usePageTitle } from './ui';
import { FaqList } from './FaqPage';
import { PackageCards } from './PricingPage';
import './home.css';

const css = (o: Record<string, string | number>) => o as CSSProperties;

const PAPERS = ['#FFCF4A', '#A6D1F5', '#F7B3C6', '#8FD6BB', '#C9B8F2', '#FFFAF1'];

const FEATURES = [
  { icon: Stamp, title: 'An opening they remember', body: 'Break a wax seal, open capiz shutters, pull a cork from a bottle. Every design starts with a little show.' },
  { icon: UserRoundCheck, title: 'RSVPs that count themselves', body: 'Guests reply inside the invitation. You see who is coming, how many seats, and who is still quiet.' },
  { icon: Clapperboard, title: 'Your film, framed', body: 'Open with your own prenup video.' },
  { icon: UsersRound, title: 'A link for every guest', body: 'Each guest is greeted by name, with their seats already set.' },
  { icon: BookHeart, title: 'Your whole story', body: 'Story, venues, entourage and dress code, in your own words.' },
  { icon: Images, title: 'Photos & moments', body: 'A scrapbook of the two of you, or of the debutante.' },
  { icon: NotebookPen, title: 'A guestbook to keep', body: 'Wishes and messages, saved long after the day.' },
  { icon: CalendarHeart, title: 'Countdown & calendar', body: 'A live countdown and one tap to save the date.' },
  { icon: Music2, title: 'Your song', body: 'Music plays softly as they read.' },
  { icon: Sparkles, title: 'Little surprises', body: 'Hidden notes, and a special mode on the day itself.' },
  { icon: QrCode, title: 'QR & share kit', body: 'Send by Messenger or Viber, or print QR cards for the titos and titas.' },
  { icon: MailOpen, title: 'Nothing to install', body: 'It opens in any phone browser. No app and no sign up for guests.' },
];

const WORDS = ['keep', 'screenshot', 'open twice', 'show their lola'];

function useTicker(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => window.clearInterval(t);
  }, [n, ms]);
  return i;
}

// ── Hero: a paper collage around a living phone ─────────────────────────────

function Hero() {
  const word = useTicker(WORDS.length, 2400);
  const shown = TEMPLATES.slice(0, 7);
  const slide = useTicker(shown.length, 3000);
  const cur = shown[slide];
  const stage = useRef<HTMLDivElement>(null);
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
    <section className="kh-hero kp-dots relative overflow-hidden">
      <Container className="relative grid items-center gap-16 pb-24 pt-10 sm:pt-14 lg:grid-cols-[1.08fr_1fr] lg:gap-6 lg:pb-28 lg:pt-16">
        <div className="kh-copy text-center lg:text-left">
          <p className="kp-hand text-[26px] text-gold">
            Hello, lovebirds <span className="text-ink/40">&amp;</span> debutantes!
          </p>
          <h1 className="mx-auto mt-3 max-w-[680px] font-serif text-[50px] leading-[0.98] text-olive sm:text-[72px] lg:mx-0 lg:text-[84px]">
            Invitations your guests will{' '}
            <span className="kh-word" aria-live="polite">
              {WORDS.map((w, i) => (
                <span key={w} className={`kp-mark${i === word ? ' is-on' : ''}`} aria-hidden={i !== word} style={css({ '--mark': PAPERS[i] })}>
                  {w}.
                </span>
              ))}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-[520px] font-serif text-[20px] leading-relaxed text-ink/75 sm:text-[22px] lg:mx-0">
            A wax seal to break. A bottle washed ashore. A pop-up card that stands up. Every RSVP lands in one place, and your guests
            only need their phone.
          </p>
          <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink to="/templates" className="w-full sm:w-auto">
              Browse designs <ArrowRight size={17} />
            </ButtonLink>
            <ButtonLink to={`/demo/${DEFAULT_TEMPLATE.slug}`} external variant="ghost" className="w-full sm:w-auto">
              Open a live demo
            </ButtonLink>
          </div>
          <ul className="mt-9 flex flex-wrap justify-center gap-2.5 lg:justify-start">
            {['No app needed', 'Pay by GCash or Maya', 'RSVPs in one place'].map((t, i) => (
              <li key={t} className="kp-chip" style={{ transform: `rotate(${[-2, 1.5, -1][i]}deg)` }}>
                <Check size={13} strokeWidth={3} className="text-gold" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="kh-stage relative mx-auto h-[580px] w-full max-w-[480px] sm:h-[620px]" ref={stage}>
          {/* cut paper behind the phone */}
          <i className="kh-cut is-sun" aria-hidden="true" />
          <i className="kh-cut is-arch" aria-hidden="true" style={{ background: tint(cur) }} />
          <i className="kh-cut is-squig" aria-hidden="true" />
          <svg className="kh-cut is-star" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 4 L61 37 L96 38 L68 59 L78 94 L50 73 L22 94 L32 59 L4 38 L39 37 Z" />
          </svg>
          <div className="kh-print kp-tape" key={`e-${cur.slug}`}>
            <img src={img(`/previews/${cur.slug}-envelope.jpg`)} alt="" width={540} height={876} />
          </div>
          <div className="kh-phone">
            <PhoneFrame className="max-w-[250px] sm:max-w-[272px]">
              {shown.map((t, i) => (
                <img
                  key={t.slug}
                  src={img(t.preview)}
                  alt={i === slide ? `${t.name} invitation` : ''}
                  width={540}
                  height={876}
                  className={`kh-slide${i === slide ? ' is-on' : ''}`}
                  loading={i < 2 ? 'eager' : 'lazy'}
                />
              ))}
            </PhoneFrame>
            <p className="kh-name">
              <Link to={`/templates/${cur.slug}`} className="kp-chip" key={cur.slug}>
                Now showing: <b>{cur.name}</b>
              </Link>
            </p>
          </div>
          <div className="kh-note is-rsvp kp-card" aria-hidden="true">
            <span className="kh-dot">
              <Check size={14} strokeWidth={3} />
            </span>
            <span>
              <b>Tita Marites</b> is coming!
              <small>2 seats · just now</small>
            </span>
          </div>
          <div className="kh-note is-count kp-card kp-tape" aria-hidden="true" style={css({ '--tape': 'rgb(166 209 245 / .85)', '--tape-r': '4deg' })}>
            <small>The big day in</small>
            <b className="kp-display">173 days</b>
          </div>
          <div className="kh-note is-wish kp-card" aria-hidden="true">
            <span className="kp-hand text-[22px] leading-[1.05]">So happy for you both! Save me a dance.</span>
          </div>
          <span className="kp-sticker kh-badge" aria-hidden="true">
            <span className="kp-spin kh-badge-ring">
              <svg viewBox="0 0 100 100">
                <defs>
                  <path id="kh-ring" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" />
                </defs>
                <text>
                  <textPath href="#kh-ring">made in the philippines · made in the philippines ·</textPath>
                </text>
              </svg>
            </span>
            <span className="kh-badge-heart">♥</span>
          </span>
        </div>
      </Container>
    </section>
  );
}

/** Every design, on a ribbon of taped prints. */
function Ribbon() {
  const rows = [TEMPLATES, [...TEMPLATES].reverse()];
  return (
    <section className="kh-ribbon kp-torn-both" aria-label="All invitation designs">
      <p className="kp-hand kh-ribbon-note">
        {TEMPLATES.length} designs and counting <span aria-hidden="true">↘</span>
      </p>
      {rows.map((row, r) => (
        <div key={r} className={`kh-row${r ? ' is-rev' : ''}`}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {row.map((t, i) => (
                <li
                  key={t.slug}
                  style={css({ '--rot': `${[-3, 2, -1.5, 3, -2.5, 1][i % 6]}deg`, '--tape': ['rgb(255 207 74 / .85)', 'rgb(247 179 198 / .85)', 'rgb(143 214 187 / .85)'][i % 3] })}
                >
                  <Link to={`/templates/${t.slug}`} tabIndex={copy ? -1 : undefined} className="kp-tape">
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
    <section className="py-24 sm:py-28">
      <Container>
        <div className="kh-dict kp-card kp-tape mx-auto max-w-[760px]" data-kb style={css({ '--r0': '-4deg', '--r1': '-1.2deg' })}>
          <p className="kp-display text-[54px] font-semibold leading-none text-olive sm:text-[76px]">kum·bi·da</p>
          <p className="mt-2 text-[15px] font-semibold text-ink/55">
            <i>noun</i> · Ilocano
          </p>
          <p className="mt-5 max-w-[560px] font-serif text-[21px] leading-relaxed text-ink/80 sm:text-[23px]">
            <b className="text-gold">1.</b> An invitation. <b className="text-gold">2.</b> The first piece of your wedding or debut that
            your guests get to hold, so we make it one worth keeping.
          </p>
          <span className="kp-sticker kh-dict-stamp" aria-hidden="true">
            Since
            <br />
            2026
          </span>
        </div>
      </Container>
    </section>
  );
}

function Designs({ fromPrice }: { fromPrice: number }) {
  return (
    <section className="pb-24 sm:pb-28">
      <Container>
        <SectionHeading
          eyebrow="the collection"
          title={
            <>
              Pick a world, <span className="kp-mark" style={css({ '--mark': '#A6D1F5' })}>make it yours</span>
            </>
          }
          intro="Each design has its own opening, layout and personality. RSVP, guest links, guestbook and countdown come with all of them. Tap any card to play with its live demo."
        />
        <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 sm:gap-y-16 lg:grid-cols-4">
          {TEMPLATES.map((t, i) => (
            <div key={t.slug} data-kb style={css({ transitionDelay: `${(i % 4) * 80}ms`, '--r0': `${i % 2 ? 4 : -4}deg` })}>
              <TemplateCard t={t} fromPrice={fromPrice} />
            </div>
          ))}
        </div>
        <div className="mt-16 text-center">
          <ButtonLink to="/templates" variant="ghost">
            See every design
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

export function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) return void el.classList.add('is-in');
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (el.classList.add('is-in'), io.disconnect()), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ol className="kh-steps" ref={ref}>
      <svg className="kh-steps-cut" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 20 C 120 0, 220 40, 340 20 S 560 0, 680 20 S 880 40, 1000 18" />
      </svg>
      <Scissors className="kh-steps-scissors" size={26} strokeWidth={2} aria-hidden="true" />
      {STEPS.map((s, i) => (
        <li key={s.title} className="kp-card" style={css({ background: PAPERS[i], '--rot': `${[-2.5, 1.8, -1.2, 2.4][i]}deg`, transitionDelay: `${250 + i * 180}ms` })}>
          <span className="kh-step-n kp-display">{i + 1}</span>
          <h3 className="mt-3 font-serif text-[25px] leading-tight">{s.title}</h3>
          <p className="mt-2 font-serif text-[17px] leading-relaxed text-ink/75">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

function HowItWorks() {
  return (
    <section className="kp-kraft kp-torn-both py-24 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="how it works"
          title={
            <>
              From <span className="kp-mark">“yes”</span> to RSVPs in four steps
            </>
          }
        />
        <div className="mt-16">
          <Steps />
        </div>
        <p className="mt-14 text-center">
          <Link to="/how-it-works" className="kp-squig text-[16px] font-bold text-olive">
            More about the process
          </Link>
        </p>
      </Container>
    </section>
  );
}

function Features() {
  return (
    <section className="py-24 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="inside every invitation"
          title={
            <>
              More than a <span className="kp-mark" style={css({ '--mark': '#F7B3C6' })}>pretty card</span>
            </>
          }
          intro="Designed like stationery and built to do the busywork for you, from the first tap to the last thank you."
        />
        <div className="kh-bento mt-16">
          {FEATURES.map(({ icon: Icon, title, body }, i) => {
            const big = i < 2 || i >= FEATURES.length - 2;
            return (
              <div
                key={title}
                className={`kh-tile kp-card${big ? ' is-big' : ''}`}
                data-kb
                style={css({ transitionDelay: `${(i % 4) * 70}ms`, background: big ? PAPERS[i < 2 ? i : i - FEATURES.length + 4] : '#FFFAF1', '--r0': `${i % 2 ? 3 : -3}deg` })}
              >
                <span className="kh-tile-icon" style={{ background: big ? '#FFFAF1' : PAPERS[i % 5] }}>
                  <Icon size={big ? 26 : 20} strokeWidth={2} />
                </span>
                <h3 className="font-serif text-[21px] leading-tight">{title}</h3>
                <p className="mt-1.5 font-serif text-[16.5px] leading-relaxed text-ink/75">{body}</p>
                {i === 0 && (
                  <div className="kh-tile-art" aria-hidden="true">
                    {['enchanted-garden', 'isla', 'papel'].map((s, k) => (
                      <img key={s} src={img(`/previews/${s}-envelope.jpg`)} alt="" loading="lazy" style={css({ '--k': k })} />
                    ))}
                  </div>
                )}
                {i === 1 && (
                  <ul className="kh-tile-rsvp" aria-hidden="true">
                    {[
                      ['Lola Nena', 'Coming', '#8FD6BB'],
                      ['Kuya Japs', 'Coming · 3', '#8FD6BB'],
                      ['Ninang Joy', 'Can’t make it', '#F7B3C6'],
                      ['Tito Boy', 'Waiting', '#FFFAF1'],
                    ].map(([n, s, c]) => (
                      <li key={n}>
                        <span>{n}</span>
                        <b style={{ background: c }}>{s}</b>
                      </li>
                    ))}
                  </ul>
                )}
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
    <section className="kp-kraft kp-torn-both py-24 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="pricing"
          title={
            <>
              Pay once. <span className="kp-mark" style={css({ '--mark': '#8FD6BB' })}>That’s it.</span>
            </>
          }
          intro="No subscriptions and no per-guest fees. Every design comes with every package."
        />
        <div className="mt-16">
          <PackageCards />
        </div>
        <p className="mt-12 text-center">
          <Link to="/pricing" className="kp-squig text-[16px] font-bold text-olive">
            Compare packages and add-ons
          </Link>
        </p>
      </Container>
    </section>
  );
}

function Questions() {
  return (
    <section className="py-24 sm:py-28">
      <Container className="max-w-[860px]">
        <SectionHeading eyebrow="questions" title="Good to know" />
        <div className="mt-12">
          <FaqList items={FAQS.slice(0, 5)} />
        </div>
        <p className="mt-10 text-center">
          <Link to="/faq" className="kp-squig text-[16px] font-bold text-olive">
            All questions
          </Link>
        </p>
      </Container>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="kh-cta kp-torn-top relative overflow-hidden pb-32 pt-28 text-center">
      <div className="kh-float" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} style={css({ left: `${(i * 23 + 6) % 94}%`, animationDelay: `${i * -2.2}s`, animationDuration: `${14 + (i % 4) * 3}s`, background: PAPERS[i % 6] })} />
        ))}
      </div>
      <Container className="relative">
        <p className="kp-hand text-[34px] text-[#FFCF4A] sm:text-[40px]">you’re invited</p>
        <h2 className="mx-auto mt-2 max-w-[760px] font-serif text-[44px] leading-[1] text-[#FBF4E8] sm:text-[72px]">
          Let’s make the first page of your big day.
        </h2>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <ButtonLink to="/templates" variant="sun" className="w-full sm:w-auto">
            Browse designs <ArrowRight size={17} />
          </ButtonLink>
          <ButtonLink to="/contact" variant="ghost" className="w-full sm:w-auto">
            Ask us anything
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  usePageTitle('');
  const { packages } = useCatalog();
  const fromPrice = Math.min(...packages.map((p) => p.price));
  return (
    <>
      <Hero />
      <Ribbon />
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
