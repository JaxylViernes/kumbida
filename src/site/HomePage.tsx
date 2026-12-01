import { Link } from 'react-router-dom';
import {
  BookHeart,
  CalendarHeart,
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
import { ButtonLink, Container, Eyebrow, SectionHeading, TemplateCard, img, usePageTitle } from './ui';
import { FaqList } from './FaqPage';
import { PackageCards } from './PricingPage';

const FEATURES = [
  { icon: Stamp, title: 'A grand opening', body: 'A wax seal, capiz shutters, a constellation or a magazine cover — every design opens with a moment.' },
  { icon: Clapperboard, title: 'Cinematic intro', body: 'Open with your own pre-wedding film, framed in gold.' },
  { icon: BookHeart, title: 'Your whole story', body: 'Story, details, entourage and dress code — laid out beautifully, in your own words.' },
  { icon: UserRoundCheck, title: 'RSVP built in', body: 'Guests reply inside the invitation. Totals update in your dashboard instantly.' },
  { icon: UsersRound, title: 'Personal guest links', body: 'Each guest is greeted by name, with their reserved seats already set.' },
  { icon: Images, title: 'Scrapbook & moments', body: 'A photo scrapbook and little film strip of the two of you.' },
  { icon: NotebookPen, title: 'Guestbook', body: 'Wishes and messages, kept for you long after the day.' },
  { icon: CalendarHeart, title: 'Countdown & calendar', body: 'A live countdown and one-tap “add to calendar” for every guest.' },
  { icon: Music2, title: 'Your song', body: 'A little vinyl player plays your music as they read.' },
  { icon: Sparkles, title: 'Hidden surprises', body: 'Secret notes for guests to discover — and a wedding-day mode on the day itself.' },
  { icon: QrCode, title: 'QR & share kit', body: 'Share by Messenger or Viber, or print QR cards for your titos and titas.' },
  { icon: MailOpen, title: 'No app needed', body: 'Opens in any phone browser. Nothing to download, nothing to sign up for.' },
];

function Hero() {
  const [front, ...rest] = [DEFAULT_TEMPLATE, ...TEMPLATES.filter((t) => t !== DEFAULT_TEMPLATE)];
  const back = rest.slice(0, 2);
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 60% at 85% 30%, rgb(165 170 145 / .28), transparent 70%), radial-gradient(50% 50% at 10% 90%, rgb(216 185 178 / .3), transparent 70%)',
        }}
      />
      <Container className="relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-24 lg:pt-20">
        <div className="text-center lg:text-left">
          <Eyebrow>Digital wedding invitations</Eyebrow>
          <h1 className="mx-auto mt-4 max-w-[620px] font-serif text-[42px] font-medium leading-[1.04] text-olive sm:text-[60px] lg:mx-0 lg:text-[68px]">
            Invitations your guests will <span className="font-script font-normal text-gold">keep</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] font-serif text-[19px] leading-relaxed text-ink/70 sm:text-[21px] lg:mx-0">
            Wax seals, capiz windows, starry skies or a magazine cover — and RSVPs that come straight to you, all in one link
            your guests open on their phone.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink to="/templates" className="w-full sm:w-auto">
              Browse designs
            </ButtonLink>
            <ButtonLink to={`/demo/${DEFAULT_TEMPLATE.slug}`} external variant="ghost" className="w-full sm:w-auto">
              Open a live demo
            </ButtonLink>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 font-caps text-[10.5px] uppercase tracking-[0.2em] text-ink/55 lg:justify-start">
            <li>No app needed</li>
            <li>Pay by GCash · Maya</li>
            <li>RSVPs in one place</li>
          </ul>
        </div>

        {/* a fanned stack of real designs */}
        <div className="relative mx-auto h-[440px] w-full max-w-[460px] sm:h-[540px]">
          {back.map((t, i) => (
            <img
              key={t.slug}
              src={img(t.preview)}
              alt=""
              width={540}
              height={876}
              className="absolute top-[6%] w-[52%] rounded-[6px] shadow-[0_24px_50px_-24px_rgba(40,35,25,.5)]"
              style={{ left: i === 0 ? '4%' : '44%', transform: `rotate(${i === 0 ? -9 : 8}deg)` }}
            />
          ))}
          <img
            src={img(front.preview)}
            alt={`${front.name} invitation`}
            width={540}
            height={876}
            className="absolute left-1/2 top-0 w-[60%] -translate-x-1/2 rounded-[6px] shadow-[0_34px_70px_-26px_rgba(40,35,25,.6)]"
          />
          <img
            src={img(`/previews/${front.slug}-envelope.jpg`)}
            alt=""
            width={540}
            height={409}
            className="absolute bottom-0 left-1/2 w-[78%] -translate-x-1/2 rounded-[8px] shadow-[0_30px_60px_-28px_rgba(40,35,25,.6)]"
          />
        </div>
      </Container>
    </section>
  );
}

function Meaning() {
  return (
    <section className="border-y border-olive/10 bg-[#f1ebdf]">
      <Container className="py-12 text-center sm:py-14">
        <p className="font-script text-[44px] leading-none text-olive sm:text-[54px]">Kumbida</p>
        <p className="mt-2 font-caps text-[11px] uppercase tracking-[0.3em] text-gold">kum · bi · da &nbsp;·&nbsp; Ilocano</p>
        <p className="mx-auto mt-4 max-w-[560px] font-serif text-[20px] italic leading-relaxed text-ink/75">
          “An invitation.” The very first thing your guests hold of your wedding — so we make it something worth holding on to.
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
          intro="Each design is its own world — its own opening, layout and details — with RSVP, guestbook and countdown built in. Tap one to try its live demo."
        />
        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-4">
          {TEMPLATES.map((t) => (
            <TemplateCard key={t.slug} t={t} fromPrice={fromPrice} />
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

export function Steps() {
  return (
    <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative rounded-[16px] border border-olive/10 bg-white/60 p-6">
          <span className="font-serif text-[44px] font-medium leading-none text-gold/80">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-3 font-serif text-[23px] font-medium text-olive">{s.title}</h3>
          <p className="mt-2 font-serif text-[17px] leading-relaxed text-ink/70">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

function HowItWorks() {
  return (
    <section className="bg-[#f1ebdf] py-20 sm:py-24">
      <Container>
        <SectionHeading eyebrow="How it works" title="From “yes” to RSVPs in four steps" />
        <div className="mt-12">
          <Steps />
        </div>
        <p className="mt-10 text-center">
          <Link to="/how-it-works" className="font-caps text-[11.5px] uppercase tracking-[0.22em] text-olive underline decoration-gold/60 underline-offset-4">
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
          intro="Designed like stationery, built to do the work for you — from the first tap to the last “thank you”."
        />
        <div className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-gold/40 text-gold">
                <Icon size={19} strokeWidth={1.5} />
              </span>
              <div>
                <h3 className="font-serif text-[21px] font-medium text-olive">{title}</h3>
                <p className="mt-1 font-serif text-[17px] leading-relaxed text-ink/70">{body}</p>
              </div>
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
    <section className="bg-olive py-20 text-center text-[#faf7f0]">
      <Container>
        <p className="font-script text-[46px] leading-none text-[#e6d3a8] sm:text-[58px]">You’re invited</p>
        <h2 className="mx-auto mt-4 max-w-[560px] font-serif text-[30px] leading-tight sm:text-[38px]">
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
  const { packages } = useCatalog();
  const fromPrice = Math.min(...packages.map((p) => p.price));
  return (
    <>
      <Hero />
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
