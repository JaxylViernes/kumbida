import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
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
    <Link to="/" className={`group inline-flex flex-col leading-none ${className}`} aria-label="Kumbida home">
      <span className="font-script text-[34px] leading-none text-olive sm:text-[38px]">Kumbida</span>
      <span className="-mt-0.5 pl-1 font-caps text-[8.5px] uppercase tracking-[0.42em] text-gold">Invitations</span>
    </Link>
  );
}

function Header() {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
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

  const account = session ? { to: '/dashboard', label: 'My account' } : { to: '/login', label: 'Sign in' };

  return (
    <header className="sticky top-0 z-40 border-b border-olive/10 bg-[#faf7f0]">
      <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `font-caps text-[11.5px] uppercase tracking-[0.2em] transition-colors ${isActive ? 'text-olive' : 'text-ink/60 hover:text-olive'}`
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
          className="-mr-2 flex h-11 w-11 items-center justify-center text-olive lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={24} strokeWidth={1.5} /> : <Menu size={24} strokeWidth={1.5} />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[68px] z-40 overflow-y-auto bg-[#faf7f0] px-6 pb-10 pt-4 lg:hidden">
          <nav className="flex flex-col" aria-label="Main">
            {[...NAV, account].map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `border-b border-olive/10 py-4 font-serif text-[24px] ${isActive ? 'text-olive' : 'text-ink/80'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <ButtonLink to="/templates" className="mt-8 w-full">
            Browse designs
          </ButtonLink>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-olive/10 bg-[#f1ebdf]">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[300px] font-serif text-[16px] leading-relaxed text-ink/70">
            <span className="italic">Kumbida</span> is Ilocano for “invitation”. We make digital wedding invitations your guests will
            want to keep.
          </p>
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
      <div className="border-t border-olive/10 py-5 text-center font-caps text-[10.5px] uppercase tracking-[0.22em] text-ink/45">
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
    <div className={center ? 'mx-auto max-w-[680px] text-center' : 'max-w-[680px]'}>
      {eyebrow && <Eyebrow className={dark ? '!text-[#e6d3a8]' : ''}>{eyebrow}</Eyebrow>}
      <h2 className={`mt-3 font-serif text-[38px] font-medium leading-[1.05] sm:text-[54px] ${dark ? 'text-[#faf7f0]' : 'text-olive'}`}>{title}</h2>
      <Flourish className={`mt-5 ${center ? 'mx-auto' : ''} ${dark ? 'text-[#e6d3a8]' : 'text-gold'}`} />
      {intro && <p className={`mt-5 font-serif text-[18px] leading-relaxed sm:text-[20px] ${dark ? 'text-[#faf7f0]/75' : 'text-ink/70'}`}>{intro}</p>}
    </div>
  );
}

const btn = {
  base: 'inline-flex items-center justify-center gap-2 rounded-full font-caps uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
  solid: 'bg-olive text-[#faf7f0] hover:bg-[#2f3328]',
  ghost: 'border border-olive/30 text-olive hover:border-olive hover:bg-olive/5',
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
  return external ? (
    <a href={img(to)} className={cls}>
      {children}
    </a>
  ) : (
    <Link to={to} className={cls}>
      {children}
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

export function TemplateCard({ t, fromPrice }: { t: TemplateDef; fromPrice?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-[14px] px-[14%] pb-0 pt-[12%] sm:rounded-[18px]" style={{ background: tint(t) }}>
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

/** A phone-shaped frame for screenshots and live demos. */
export function PhoneFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative mx-auto aspect-[9/19] w-full max-w-[320px] rounded-[44px] bg-[#23261f] p-[10px] shadow-[0_40px_80px_-30px_rgba(40,35,25,.55)] ${className}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[35px] bg-[#ece4d5]">{children}</div>
      <span className="pointer-events-none absolute left-1/2 top-[18px] h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#23261f]" />
    </div>
  );
}
