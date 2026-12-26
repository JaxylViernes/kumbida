import { lazy, Suspense } from 'react';
import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { track, templateOf } from '../lib/track';
import { AuthProvider, RequireAuth, RequireStaff, ResumeAfterLogin } from './auth';
import { ButtonLink, Container, SiteLayout, usePageTitle } from '../site/ui';
// home (and the pricing/FAQ blocks it shows) load with the app; other pages on demand
import HomePage from '../site/HomePage';
import PricingPage from '../site/PricingPage';
import FaqPage from '../site/FaqPage';
import { ADMIN } from './adminPath';

const page = <T,>(load: () => Promise<T>, pick: (m: T) => React.ComponentType) => lazy(() => load().then((m) => ({ default: pick(m) })));

const TemplatesPage = lazy(() => import('../site/TemplatesPage'));
const TemplateDetailPage = lazy(() => import('../site/TemplateDetailPage'));
const info = () => import('../site/InfoPages');
const HowItWorksPage = page(info, (m) => m.HowItWorksPage);
const ContactPage = page(info, (m) => m.ContactPage);
const OrderPage = lazy(() => import('./OrderPage'));
const TermsPage = page(info, (m) => m.TermsPage);
const PrivacyPage = page(info, (m) => m.PrivacyPage);
const RefundsPage = page(info, (m) => m.RefundsPage);
const LoginPage = lazy(() => import('./LoginPage'));
const Dashboard = lazy(() => import('./dashboard/Dashboard'));
const Admin = lazy(() => import('./admin/Admin'));
const AdminLogin = lazy(() => import('./admin/AdminLogin'));

/** The Kumbida platform: storefront, sign-in, customer dashboard and admin. */
function NotFound() {
  usePageTitle('Page not found');
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-4 py-20 text-center">
      <p className="font-script text-[56px] leading-none text-olive">Oh dear</p>
      <p className="font-serif text-[20px] italic text-ink/70">This page seems to have slipped out of its envelope.</p>
      <ButtonLink to="/" variant="ghost" className="mt-2">
        Back to home
      </ButtonLink>
    </Container>
  );
}

function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-gold/30 border-t-gold" aria-label="Loading" />
    </div>
  );
}


/** Counts storefront page views and clicks (anonymously). The admin, dashboard and sign-in pages are left out. */
function Analytics() {
  const { pathname } = useLocation();
  const skip = (p: string) => p.startsWith(ADMIN) || p.startsWith('/dashboard') || p.startsWith('/login');
  useEffect(() => {
    if (!skip(pathname)) track('view', pathname, { template: templateOf(pathname) });
  }, [pathname]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const here = location.pathname;
      if (skip(here)) return;
      const el = (e.target as HTMLElement | null)?.closest?.('a, button') as HTMLElement | null;
      if (!el) return;
      const label = (el.dataset.track || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!label) return;
      const href = el.getAttribute('href') || '';
      track('click', here, { label: href && !href.startsWith('/') ? `${label} → ${href.replace(/^https?:\/\//, '').slice(0, 30)}` : label, template: templateOf(href) ?? templateOf(here) });
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  return null;
}

export default function PlatformApp() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <AuthProvider>
        <ResumeAfterLogin />
        <Analytics />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              <Route path="templates" element={<Suspense fallback={<Loading />}><TemplatesPage /></Suspense>} />
              <Route path="templates/:slug" element={<Suspense fallback={<Loading />}><TemplateDetailPage /></Suspense>} />
              <Route path="pricing" element={<Suspense fallback={<Loading />}><PricingPage /></Suspense>} />
              <Route path="how-it-works" element={<Suspense fallback={<Loading />}><HowItWorksPage /></Suspense>} />
              <Route path="faq" element={<Suspense fallback={<Loading />}><FaqPage /></Suspense>} />
              <Route path="contact" element={<Suspense fallback={<Loading />}><ContactPage /></Suspense>} />
              <Route path="order/:slug" element={<Suspense fallback={<Loading />}><OrderPage /></Suspense>} />
              <Route path="terms" element={<Suspense fallback={<Loading />}><TermsPage /></Suspense>} />
              <Route path="privacy" element={<Suspense fallback={<Loading />}><PrivacyPage /></Suspense>} />
              <Route path="refunds" element={<Suspense fallback={<Loading />}><RefundsPage /></Suspense>} />
              <Route path="login" element={<Suspense fallback={<Loading />}><LoginPage /></Suspense>} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route
              path="/dashboard/*"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route path={`${ADMIN}/login`} element={<AdminLogin />} />
            <Route
              path={`${ADMIN}/*`}
              element={
                <RequireStaff>
                  <Admin />
                </RequireStaff>
              }
            />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
