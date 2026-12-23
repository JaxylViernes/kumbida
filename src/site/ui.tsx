import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import { asset } from '../invitation/config/types';
import type { TemplateDef } from '../templates/registry';
import { useAuth } from '../app/auth';
import { peso } from './data';
import { READY } from './art';
import type { ArtName } from './art';
import './site.css';

export const img = asset;

/** Sets the browser tab title for a page. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Kumbida` : 'Kumbida · Digital wedding and debut invitations';
  }, [title]);
}

const NAV = [
  { to: '/templates', label: 'Designs' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`group inline-flex items-center ${className}`} aria-label="Kumbida home">
      <img
        src="/brand/kumbida-header.svg"
        alt="Kumbida Invitation"
        width={750}
        height={240}
        className="kb-logo h-[56px] w-auto transition-transform duration-500 group-hover:scale-[1.03] sm:h-[62px]"
      />
    </Link>
  );
}

function Header() {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const account = session ? { to: '/dashboard', label: 'My account' } : { to: '/login', label: 'Sign in' };

  return (
    <>
      <header className={`kb-header sticky top-0 z-40 ${open ? 'is-menu' : scrolled ? 'is-scrolled' : ''}`}>
        <div className="mx-auto flex h-[64px] max-w-[1160px] items-center justify-between px-5 sm:h-[68px] sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `kb-navlink font-caps text-[11.5px] uppercase tracking-[0.2em] transition-colors ${isActive ? 'is-active text-olive' : 'text-ink/60 hover:text-olive'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-5 lg:flex">
            <Link to={account.to} className="font-caps text-[11.5px] uppercase tracking-[0.2em] text-ink/60 hover:text-olive">
              {account.label}
            </Link>
            <ButtonLink to="/templates" size="sm">
              Browse designs
            </ButtonLink>
          </div>
          <button
            type="button"
            className={`kb-burger -mr-2 flex h-11 w-11 items-center justify-center lg:hidden ${open ? 'is-open text-[#faf7f0]' : 'text-olive'}`}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={26} strokeWidth={1.4} /> : <Menu size={26} strokeWidth={1.4} />}
          </button>
        </div>
      </header>

      {open && (
        <div className="kb-menu fixed inset-0 z-30 overflow-y-auto px-6 pb-10 pt-[88px] lg:hidden">
          <nav className="flex flex-col" aria-label="Main">
            {[...NAV, account].map((n, i) => (
              <NavLink
                key={n.to}
                to={n.to}
                style={{ animationDelay: `${80 + i * 55}ms` }}
                className={({ isActive }) => `kb-menu-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="kb-menu-n">{String(i + 1).padStart(2, '0')}</span>
                {n.label}
                <ArrowUpRight size={22} strokeWidth={1.3} className="ml-auto opacity-60" />
              </NavLink>
            ))}
          </nav>
          <p className="mt-10 font-script text-[44px] leading-none text-[#e6d3a8]">Kumbida</p>
          <p className="mt-2 font-caps text-[10px] uppercase tracking-[0.3em] text-[#faf7f0]/55">Digital wedding &amp; debut invitations</p>
        </div>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="kb-footer relative overflow-hidden bg-[#f1ebdf] pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 pb-6 pt-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="font-serif text-[26px] italic leading-tight text-olive sm:text-[30px]">
            Make the first page of your forever.
          </p>
          <p className="mt-4 max-w-[320px] font-serif text-[16px] leading-relaxed text-ink/70">
            <span className="italic">Kumbida</span> is Ilocano for “invitation”. We make digital wedding invitations your guests will
            want to keep.
          </p>
          <ButtonLink to="/templates" size="sm" className="mt-6">
            Browse designs
          </ButtonLink>
        </div>
        <FooterCol
          title="Explore"
          links={[
            ['/templates', 'All designs'],
            ['/pricing', 'Pricing'],
            ['/how-it-works', 'How it works'],
            ['/demo/enchanted-garden', 'Live demo'],
          ]}
        />
        <FooterCol
          title="Help"
          links={[
            ['/faq', 'FAQ'],
            ['/contact', 'Contact us'],
            ['/login', 'Sign in'],
          ]}
        />
        <FooterCol
          title="Policies"
          links={[
            ['/terms', 'Terms'],
            ['/privacy', 'Privacy'],
            ['/refunds', 'Refunds'],
          ]}
        />
      </div>
      <img src="/brand/kumbida-emblem.svg" alt="" width={96} height={96} className="mx-auto mb-2 h-20 w-20 sm:h-24 sm:w-24" />
      <p className="kb-wordmark kb-foil select-none text-center font-script" aria-hidden="true">
        Kumbida
      </p>
      <div className="relative border-t border-olive/10 py-5 text-center font-caps text-[10.5px] uppercase tracking-[0.22em] text-ink/50">
        © {new Date().getFullYear()} Kumbida · Made with love in the Philippines
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="font-caps text-[11px] uppercase tracking-[0.25em] text-gold">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([to, label]) => (
          <li key={to}>
            {to.startsWith('/demo/') ? (
              <a href={img(to)} className="font-serif text-[17px] text-ink/75 hover:text-olive">
                {label}
              </a>
            ) : (
              <Link to={to} className="font-serif text-[17px] text-ink/75 hover:text-olive">
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** A floating call to action for phones, once the first screen has scrolled by. */
function MobileCta() {
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);
  const wanted = pathname === '/' || pathname === '/how-it-works' || pathname === '/faq';
  useEffect(() => {
    if (!wanted) return;
    const on = () => setShow(window.scrollY > 520);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [wanted]);
  if (!wanted) return null;
  return (
    <div className={`kb-cta-bar lg:hidden ${show ? 'is-on' : ''}`} aria-hidden={!show}>
      <Link to="/templates" tabIndex={show ? 0 : -1}>
        <span>Browse designs</span>
        <i>
          <ArrowRight size={18} strokeWidth={1.8} />
        </i>
      </Link>
    </div>
  );
}

/** Header + page + footer for every storefront page. */
export function SiteLayout() {
  return (
    <div className="kb-paper flex min-h-screen flex-col text-ink">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileCta />
    </div>
  );
}

// ── Building blocks ─────────────────────────────────────────────────────────

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1160px] px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`font-caps text-[11px] uppercase tracking-[0.32em] text-gold ${className}`}>{children}</p>;
}

/** A small gold flourish: hairline, diamond, hairline. */
export function Flourish({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 12" className={`kb-flourish ${className}`} aria-hidden="true">
      <path d="M2 6h44M74 6h44" stroke="currentColor" strokeWidth="1" />
      <path d="M60 1l5 5-5 5-5-5z" fill="currentColor" />
      <circle cx="50" cy="6" r="1.4" fill="currentColor" />
      <circle cx="70" cy="6" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** An illustration slot. Renders nothing until its file is listed in art.ts. */
export function Art({ name, className = '' }: { name: ArtName; className?: string }) {
  if (!READY.has(name)) return null;
  return <img src={img(`/site/${name}.webp`)} alt="" aria-hidden="true" decoding="async" loading="lazy" className={`kb-art ${className}`} />;
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  center = true,
  dark = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  center?: boolean;
  dark?: boolean;
}) {
  return (
    <div className={`kb-sh ${center ? 'mx-auto max-w-[720px] text-center' : 'max-w-[720px]'}`}>
      {eyebrow && (
        <p className={`kb-eyebrow ${center ? 'justify-center' : ''} ${dark ? 'is-dark' : ''}`}>
          <i aria-hidden="true" />
          {eyebrow}
          <i aria-hidden="true" className={center ? '' : 'hidden'} />
        </p>
      )}
      <h2 className={`kb-h mt-4 font-serif font-medium ${dark ? 'is-dark text-[#faf7f0]' : 'text-olive'}`}>{title}</h2>
      {intro && (
        <p className={`mt-5 font-serif text-[19px] leading-relaxed sm:text-[21px] ${dark ? 'text-[#faf7f0]/75' : 'text-ink/70'}`}>{intro}</p>
      )}
    </div>
  );
}

const btn = {
  base: 'kb-btn inline-flex items-center justify-center gap-2 rounded-full font-caps uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
  solid: 'is-solid text-[#faf7f0]',
  ghost: 'border border-olive/30 bg-white/40 text-olive hover:border-olive hover:bg-white/80',
  md: 'min-h-[50px] px-7 text-[12px] tracking-[0.22em]',
  sm: 'min-h-[40px] px-5 text-[11px] tracking-[0.2em]',
};

export function ButtonLink({
  to,
  children,
  variant = 'solid',
  size = 'md',
  className = '',
  external = false,
}: {
  to: string;
  children: ReactNode;
  variant?: 'solid' | 'ghost';
  size?: 'md' | 'sm';
  className?: string;
  /** a plain link (leaves the storefront, e.g. a live demo) */
  external?: boolean;
}) {
  const cls = `${btn.base} ${btn[variant]} ${btn[size]} ${className}`;
  const inner = (
    <>
      {children}
      {variant === 'solid' && <ArrowRight size={size === 'sm' ? 15 : 17} strokeWidth={1.8} className="kb-btn-arrow" />}
    </>
  );
  return external ? (
    <a href={img(to)} className={cls}>
      {inner}
    </a>
  ) : (
    <Link to={to} className={cls}>
      {inner}
    </Link>
  );
}

export function Swatches({ colors, size = 14 }: { colors: string[]; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-hidden="true">
      {colors.map((c) => (
        <span key={c} className="rounded-full ring-1 ring-black/10" style={{ width: size, height: size, background: c }} />
      ))}
    </span>
  );
}

/** A soft wash of the template's palette behind its card. */
export const tint = (t: TemplateDef) =>
  `radial-gradient(120% 90% at 50% 0%, ${t.swatches[0]}, transparent 70%), linear-gradient(160deg, ${t.swatches[1]}55, ${t.swatches[2]}33)`;

export function TemplateCard({ t, fromPrice, index }: { t: TemplateDef; fromPrice?: number; index?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="group block">
      <div className="kb-cardimg relative overflow-hidden rounded-[18px] px-[9%] pb-0 pt-[9%] sm:rounded-[22px]" style={{ background: tint(t) }}>
        {index !== undefined && <span className="kb-cardno">{String(index + 1).padStart(2, '0')}</span>}
        <span className="kb-cardgo" aria-hidden="true">
          <ArrowUpRight size={18} strokeWidth={1.6} />
        </span>
        <img
          src={img(t.preview)}
          alt={`${t.name} invitation design`}
          loading="lazy"
          width={540}
          height={876}
          className="block w-full rounded-t-[6px] shadow-[0_18px_40px_-18px_rgba(40,35,25,.45)] transition-transform duration-500 group-hover:-translate-y-1.5"
        />
      </div>
      <div className="mt-3 sm:mt-4">
        <h3 className="font-serif text-[19px] font-medium leading-tight text-olive sm:text-[24px]">{t.name}</h3>
        <p className="mt-1 font-serif text-[14.5px] italic leading-snug text-ink/65 sm:text-[16px]">{t.tagline}</p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <Swatches colors={t.swatches} size={11} />
          {fromPrice !== undefined && (
            <span className="font-caps text-[10px] uppercase tracking-[0.18em] text-ink/55 sm:text-[11px]">From {peso(fromPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

/** A phone-shaped frame that matches the screenshots (540 × 876), so nothing is cropped. */
export function PhoneFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative mx-auto w-full max-w-[400px] rounded-[40px] bg-[#23261f] p-[9px] shadow-[0_40px_80px_-30px_rgba(40,35,25,.55)] ring-1 ring-white/10 ${className}`}
    >
      <div className="relative aspect-[540/876] w-full overflow-hidden rounded-[32px] bg-[#ece4d5]">{children}</div>
    </div>
  );
}
