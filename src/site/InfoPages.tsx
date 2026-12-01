import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Facebook, Instagram, Mail, MessageCircle } from 'lucide-react';
import { insert, select } from '../lib/rest';
import { findTemplate } from '../templates/registry';
import { peso, useCatalog } from './data';
import { ClosingCta, Steps } from './HomePage';
import { ButtonLink, Container, Eyebrow, SectionHeading, img, usePageTitle } from './ui';

// ── How it works ───────────────────────────────────────────────────────────

const NEED = [
  'Your full names and the names you go by',
  'Wedding date, time, ceremony and reception venues',
  'Your love story (a few short moments) and photos',
  'Entourage and principal sponsors',
  'Dress code and color palette',
  'Your song and, for Luxe, your intro video clips',
];

export function HowItWorksPage() {
  usePageTitle('How it works');
  return (
    <>
      <section className="pb-16 pt-14 sm:pt-20">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="Made together, made simple"
            intro="You tell us your story; we make sure it looks perfect. Most invitations go live within a week of ordering."
          />
          <div className="mt-14">
            <Steps />
          </div>
        </Container>
      </section>
      <section className="bg-[#f1ebdf] py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>What we’ll ask for</Eyebrow>
            <h2 className="mt-3 font-serif text-[34px] font-medium leading-tight text-olive">Have these ready</h2>
            <ul className="mt-6 space-y-3">
              {NEED.map((n) => (
                <li key={n} className="flex gap-3 font-serif text-[18px] text-ink/80">
                  <span className="mt-[11px] h-1.5 w-1.5 flex-none rounded-full bg-gold" />
                  {n}
                </li>
              ))}
            </ul>
            <p className="mt-6 font-serif text-[16.5px] italic text-ink/60">Don’t have everything yet? Start anyway — your progress saves as you go.</p>
          </div>
          <div>
            <Eyebrow>After you order</Eyebrow>
            <h2 className="mt-3 font-serif text-[34px] font-medium leading-tight text-olive">What happens next</h2>
            <ol className="mt-6 space-y-5">
              {[
                ['Payment check', 'We verify your GCash, Maya or bank receipt — usually the same day.'],
                ['Your details', 'Fill in the editor at your own pace, with a live preview of your invitation.'],
                ['Our review', 'Our team checks spelling, photos and layout, and polishes every page.'],
                ['Go live', 'You approve, we publish, and you get your link, QR code and guest links.'],
                ['RSVPs roll in', 'Track replies, seats and wishes in your dashboard right up to the big day.'],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full border border-gold/50 font-serif text-[16px] text-gold">{i + 1}</span>
                  <div>
                    <h3 className="font-serif text-[20px] font-medium text-olive">{t}</h3>
                    <p className="font-serif text-[17px] leading-relaxed text-ink/70">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>
      <ClosingCta />
    </>
  );
}

// ── Contact ────────────────────────────────────────────────────────────────

interface Business {
  email?: string;
  messenger?: string;
  facebook?: string;
  instagram?: string;
}

/** Contact details from the admin settings (placeholders are hidden). */
function useBusiness() {
  const [biz, setBiz] = useState<Business>({});
  useEffect(() => {
    select<{ value: Business }>('settings', 'select=value&key=eq.business')
      .then((rows) => setBiz(rows[0]?.value ?? {}))
      .catch(() => {});
  }, []);
  const real = (v?: string) => (v && !/example\.com|replace me/i.test(v) ? v : undefined);
  return { email: real(biz.email), messenger: real(biz.messenger), facebook: real(biz.facebook), instagram: real(biz.instagram) };
}

const field =
  'w-full rounded-[10px] border border-olive/20 bg-white/80 px-4 py-3 font-serif text-[17px] text-ink placeholder:text-ink/35 focus:border-gold focus:outline-none';

export function ContactPage() {
  usePageTitle('Contact');
  const biz = useBusiness();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Please tell us your name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.message.trim().length < 5) return setError('Please write a short message.');
    setState('sending');
    try {
      await insert('contact_messages', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        message: form.message.trim(),
      });
      setState('sent');
    } catch {
      setError('We couldn’t send that just now. Please try again, or reach us on Messenger.');
      setState('idle');
    }
  };

  const channels: { icon: typeof Mail; label: string; href: string }[] = [
    biz.messenger && { icon: MessageCircle, label: 'Message us on Messenger', href: biz.messenger },
    biz.email && { icon: Mail, label: biz.email, href: `mailto:${biz.email}` },
    biz.facebook && { icon: Facebook, label: 'Facebook', href: biz.facebook },
    biz.instagram && { icon: Instagram, label: 'Instagram', href: biz.instagram },
  ].filter(Boolean) as { icon: typeof Mail; label: string; href: string }[];

  return (
    <section className="py-14 sm:py-20">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <Eyebrow>Contact</Eyebrow>
          <h1 className="mt-3 font-serif text-[42px] font-medium leading-[1.05] text-olive sm:text-[52px]">We’d love to hear from you</h1>
          <p className="mt-5 max-w-[460px] font-serif text-[19px] leading-relaxed text-ink/70">
            Questions about a design, a custom request, or help with your order — send us a note and we’ll reply within a day.
          </p>
          {channels.length > 0 && (
            <ul className="mt-8 space-y-3">
              {channels.map(({ icon: Icon, label, href }) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-3 font-serif text-[18px] text-olive hover:underline">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 text-gold">
                      <Icon size={18} strokeWidth={1.5} />
                    </span>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[20px] border border-olive/12 bg-white/60 p-6 sm:p-8">
          {state === 'sent' ? (
            <div className="py-10 text-center" role="status">
              <p className="font-script text-[46px] leading-none text-olive">Thank you</p>
              <p className="mt-3 font-serif text-[18px] italic text-ink/70">Your message is on its way. We’ll get back to you at {form.email}.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Your name">
                <input className={field} value={form.name} onChange={set('name')} autoComplete="name" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email">
                  <input className={field} type="email" inputMode="email" value={form.email} onChange={set('email')} autoComplete="email" />
                </Field>
                <Field label="Mobile (optional)">
                  <input className={field} type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="09XX XXX XXXX" />
                </Field>
              </div>
              <Field label="Message">
                <textarea className={`${field} min-h-[150px] resize-y`} value={form.message} onChange={set('message')} />
              </Field>
              {error && (
                <p role="alert" className="font-serif text-[16px] italic text-[#8a4a42]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={state === 'sending'}
                className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-olive font-caps text-[12px] uppercase tracking-[0.22em] text-[#faf7f0] transition-colors hover:bg-[#2f3328] disabled:opacity-60"
              >
                {state === 'sending' ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-caps text-[10.5px] uppercase tracking-[0.22em] text-ink/60">{label}</span>
      {children}
    </label>
  );
}

// ── Ordering (opens in the next phase) ─────────────────────────────────────

export function OrderPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const t = findTemplate(slug);
  const { packages } = useCatalog();
  const pkg = packages.find((p) => p.slug === params.get('package'));
  usePageTitle('Order');

  return (
    <section className="py-16 sm:py-24">
      <Container className="max-w-[640px] text-center">
        <Eyebrow>Your order</Eyebrow>
        <h1 className="mt-3 font-serif text-[40px] font-medium leading-tight text-olive">{t ? t.name : 'Your invitation'}</h1>
        {pkg && (
          <p className="mt-2 font-serif text-[19px] italic text-ink/70">
            {pkg.name} package · {peso(pkg.price)}
          </p>
        )}
        {t && <img src={img(t.preview)} alt="" width={540} height={876} className="mx-auto mt-8 w-[200px] rounded-[6px] shadow-[0_24px_50px_-24px_rgba(40,35,25,.5)]" />}
        <p className="mx-auto mt-8 max-w-[480px] font-serif text-[19px] leading-relaxed text-ink/75">
          Online checkout is opening very soon. In the meantime, send us a message with this design and package and we’ll reserve it
          for you.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink to="/contact">Message us</ButtonLink>
          <ButtonLink to="/templates" variant="ghost">
            Keep browsing
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

// ── Policies (drafts — have these reviewed before launch) ─────────────────

function Legal({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <section className="py-14 sm:py-20">
      <Container className="max-w-[760px]">
        <Eyebrow>Policies</Eyebrow>
        <h1 className="mt-3 font-serif text-[42px] font-medium text-olive">{title}</h1>
        <p className="mt-2 font-caps text-[10.5px] uppercase tracking-[0.22em] text-ink/50">Last updated {updated}</p>
        <div className="legal mt-10 space-y-5 font-serif text-[18px] leading-relaxed text-ink/80 [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-[24px] [&_h2]:font-medium [&_h2]:text-olive [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
        <p className="mt-12 font-serif text-[17px] text-ink/65">
          Questions about this policy?{' '}
          <Link to="/contact" className="text-olive underline decoration-gold/60 underline-offset-4">
            Contact us
          </Link>
          .
        </p>
      </Container>
    </section>
  );
}

export function TermsPage() {
  return (
    <Legal title="Terms of service" updated="November 2026">
      <p>
        These terms apply when you order a digital invitation from Kumbida. By placing an order you agree to them.
      </p>
      <h2>Your order</h2>
      <ul>
        <li>Your order is confirmed once we verify your full payment.</li>
        <li>You are responsible for the accuracy of the details, names, photos and music you provide, and for having the right to use them.</li>
        <li>Publishing timelines start once your payment is verified and your details are complete.</li>
      </ul>
      <h2>Revisions</h2>
      <p>
        Each package includes the number of revisions after publishing shown on our pricing page. Changes requested during our review,
        before publishing, don’t count. Extra revisions can be purchased.
      </p>
      <h2>Your invitation</h2>
      <ul>
        <li>Your invitation is for personal, non-commercial use for your event.</li>
        <li>The designs, illustrations and code remain the property of Kumbida.</li>
        <li>We may decline or remove content that is unlawful or harmful.</li>
      </ul>
      <h2>Availability</h2>
      <p>
        We work hard to keep every invitation online and fast, but we can’t guarantee uninterrupted access caused by events outside our
        control (for example, internet or hosting outages).
      </p>
    </Legal>
  );
}

export function PrivacyPage() {
  return (
    <Legal title="Privacy policy" updated="November 2026">
      <p>We respect your privacy and your guests’ privacy, in line with the Philippine Data Privacy Act of 2012.</p>
      <h2>What we collect</h2>
      <ul>
        <li>From you: your name, email, mobile number, order and payment details, and the content of your invitation.</li>
        <li>From your guests: the RSVP and guestbook details they choose to send.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To make, publish and support your invitation, and to verify payments.</li>
        <li>To show you your guests’ RSVPs and messages.</li>
        <li>We never sell your data or your guests’ data.</li>
      </ul>
      <h2>Where it’s kept</h2>
      <p>
        Data is stored securely with our hosting and database providers. Only you and our team can see your orders, guest list and
        replies.
      </p>
      <h2>Your choices</h2>
      <p>You may ask us anytime to correct or delete your data, or to take your invitation offline.</p>
    </Legal>
  );
}

export function RefundsPage() {
  return (
    <Legal title="Refund policy" updated="November 2026">
      <ul>
        <li>Before we start working on your invitation, you may cancel for a full refund.</li>
        <li>Once we’ve begun reviewing or designing, refunds are partial, depending on the work already done.</li>
        <li>After your invitation is published, orders are non-refundable — but we’ll always work with you to make it right.</li>
        <li>Refunds are returned through the same payment method within 7 business days.</li>
      </ul>
    </Legal>
  );
}
