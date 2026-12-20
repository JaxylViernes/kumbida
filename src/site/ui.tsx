import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { asset } from '../invitation/config/types';
import type { TemplateDef } from '../templates/registry';
import { useAuth } from '../app/auth';
import { peso } from './data';
import './paper.css';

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

export function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  return (
    <Link to="/" className={`kp-logo ${className}`} aria-label="Kumbida home" style={light ? { color: 'var(--paper)' } : undefined}>
      <span className="kp-logo-mark" aria-hidden="true" />
      <span className="kp-logo-word">
        kumbida<span className="kp-logo-dot">.</span>
      </span>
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
    <header className="kp-header sticky top-0 z-40">
      <div className="mx-auto flex h-[70px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="kp-nav hidden items-center gap-8 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="kp-nav hidden items-center gap-6 lg:flex">
          <NavLink to={account.to}>{account.label}</NavLink>
          <ButtonLink to="/templates" size="sm">
            Browse designs
          </ButtonLink>
        </div>
        <button
          type="button"
          className="kp-btn is-ghost is-sm -mr-1 !min-h-[44px] !w-[44px] !px-0 lg:!hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={20} strokeWidth={2.2} /> : <Menu size={20} strokeWidth={2.2} />}
        </button>
      </div>

      {open && (
        <div className="kp-dots fixed inset-x-0 bottom-0 top-[70px] z-40 overflow-y-auto bg-[#FBF4E8] px-6 pb-10 pt-6 lg:hidden">
          <nav className="flex flex-col gap-3" aria-label="Main">
            {[...NAV, account].map((n, i) => (
              <NavLink
                key={n.to}
                to={n.to}
                className="kp-card flex items-center justify-between px-5 py-4 font-serif text-[26px] font-semibold"
                style={{ transform: `rotate(${i % 2 ? 0.8 : -0.8}deg)`, background: ['#FFCF4A', '#A6D1F5', '#F7B3C6', '#8FD6BB', '#C9B8F2', '#FFFAF1'][i % 6] }}
              >
                <span className="kp-display">{n.label}</span>
                <span aria-hidden="true">→</span>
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
    <footer className="kp-footer kp-torn-top overflow-hidden">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 pb-10 pt-20 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-[320px] text-[15.5px] leading-relaxed text-[#FBF4E8]/75">
            <span className="kp-hand text-[22px] text-[#FFCF4A]">Kumbida</span> is Ilocano for “invitation”. We make the little
            link your guests open first, and keep coming back to.
          </p>
        </div>
        <FooterCol
          title="Explore"
          links={[
            ['/templates', 'All designs'],
            ['/pricing', 'Pricing'],
            ['/how-it-works', 'How it works'],
            ['/demo/isla', 'Live demo'],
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
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8" aria-hidden="true">
        <p className="kp-footer-word -mb-[0.12em] select-none">
          kumbida<span className="text-[#E85234]">.</span>
        </p>
      </div>
      <div className="border-t border-[#FBF4E8]/15 py-5 text-center text-[13px] text-[#FBF4E8]/55">
        © {new Date().getFullYear()} Kumbida · Cut, glued and coded in the Philippines
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="kp-hand text-[24px] text-[#FFCF4A]">{title}</p>
      <ul className="mt-3 space-y-2.5">
        {links.map(([to, label]) => (
          <li key={to}>
            {to.startsWith('/demo/') ? (
              <a href={img(to)} className="text-[16px] font-medium">
                {label}
              </a>
            ) : (
              <Link to={to} className="text-[16px] font-medium">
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

/** Adds `is-in` to [data-kb] elements as they scroll into view, including ones added later (lazy pages). */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const seen = new WeakSet<Element>();
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-kb]').forEach((e) => e.classList.add('is-in'));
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
      { threshold: 0.12 },
    );
    const scan = () =>
      document.querySelectorAll('[data-kb]:not(.is-in)').forEach((e) => {
        if (seen.has(e)) return;
        seen.add(e);
        io.observe(e);
      });
    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Header + page + footer for every storefront page. */
export function SiteLayout() {
  const { pathname, search } = useLocation();
  useReveal([pathname, search]);
  return (
    <div className="kp flex min-h-screen flex-col">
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
  return <p className={`kp-hand text-[24px] leading-none text-gold ${className}`}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  center = true,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  center?: boolean;
}) {
  return (
    <div className={center ? 'mx-auto max-w-[700px] text-center' : 'max-w-[700px]'}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-2 font-serif text-[38px] font-semibold leading-[1.02] text-olive sm:text-[54px]">{title}</h2>
      {intro && <p className="mx-auto mt-4 max-w-[580px] font-serif text-[19px] leading-relaxed text-ink/70 sm:text-[20px]">{intro}</p>}
    </div>
  );
}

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
  variant?: 'solid' | 'ghost' | 'sun';
  size?: 'md' | 'sm';
  className?: string;
  /** a plain link (leaves the storefront, e.g. a live demo) */
  external?: boolean;
}) {
  const cls = `kp-btn is-${variant} is-${size} ${className}`;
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
    <span className="inline-flex items-center" aria-hidden="true">
      {colors.map((c, i) => (
        <span key={c} className="rounded-full border-[1.5px] border-[#251D2B]" style={{ width: size, height: size, background: c, marginLeft: i ? -size * 0.28 : 0 }} />
      ))}
    </span>
  );
}

/** A soft wash of the template's palette behind its card. */
export const tint = (t: TemplateDef) =>
  `radial-gradient(120% 90% at 50% 0%, ${t.swatches[0]}, transparent 70%), linear-gradient(160deg, ${t.swatches[1]}66, ${t.swatches[2]}44), #FFFAF1`;

export function TemplateCard({ t, fromPrice }: { t: TemplateDef; fromPrice?: number }) {
  return (
    <Link to={`/templates/${t.slug}`} className="kp-tcard group">
      <div className="kp-tcard-frame" style={{ background: tint(t) }}>
        <span className="kp-sticker kp-tcard-try" aria-hidden="true">
          Try
          <br />
          it!
        </span>
        <img src={img(t.preview)} alt={`${t.name} invitation design`} loading="lazy" width={540} height={876} />
      </div>
      <div className="mt-4 px-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-[21px] font-semibold leading-tight sm:text-[25px]">{t.name}</h3>
          <Swatches colors={t.swatches.slice(0, 4)} size={14} />
        </div>
        <p className="mt-1 font-serif text-[15px] leading-snug text-ink/65 sm:text-[16px]">{t.tagline}</p>
        {fromPrice !== undefined && <p className="mt-2 text-[12.5px] font-bold uppercase tracking-[0.08em] text-gold">From {peso(fromPrice)}</p>}
      </div>
    </Link>
  );
}

/** A phone-shaped frame for screenshots and live demos. */
export function PhoneFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`kp-phone relative mx-auto aspect-[9/19] w-full max-w-[320px] rounded-[44px] p-[9px] ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-[35px] bg-[#ece4d5]">{children}</div>
      <span className="pointer-events-none absolute left-1/2 top-[18px] h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#251D2B]" />
    </div>
  );
}
