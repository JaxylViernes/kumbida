import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { supabase, type Profile } from '../lib/supabase';
import { ADMIN } from './adminPath';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  /** true until the first session check finishes */
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  signInWithEmail: (email: string, redirectTo?: string) => Promise<string | null>;
  signInWithGoogle: (redirectTo?: string) => Promise<string | null>;
  /** email + password, for the team (customers use the email link) */
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const absolute = (path: string) => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '') + path;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) return setProfile(null);
    const { data, error } = await supabase.from('profiles').select('id, email, full_name, phone, role').eq('id', s.user.id).single();
    if (error) console.error('[auth] profile', error);
    setProfile((data as Profile) ?? null);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await loadProfile(data.session);
      if (alive) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // run outside the auth callback (Supabase recommends not awaiting inside it)
      setTimeout(() => loadProfile(s), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      profile,
      loading,
      isStaff: profile?.role === 'staff' || profile?.role === 'admin',
      isAdmin: profile?.role === 'admin',
      signInWithEmail: async (email, redirectTo = '/dashboard') => {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: absolute(redirectTo) } });
        return error ? error.message : null;
      },
      signInWithGoogle: async (redirectTo = '/dashboard') => {
        const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: absolute(redirectTo) } });
        return error ? error.message : null;
      },
      signInWithPassword: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        // one message for every failure, so it never reveals which emails have accounts
        return error ? 'That email and password don’t match.' : null;
      },
      signOut: async () => {
        await supabase.auth.signOut();
      },
      refreshProfile: () => loadProfile(session),
    }),
    [session, profile, loading, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Did this page load come from an email/Google sign-in link? (Read before Supabase
 * tidies the address bar.) If so and no session appears, the link wasn't usable here.
 */
const ARRIVED_BY_LINK = (() => {
  if (typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return q.has('code') || q.has('error_description') || h.has('access_token') || h.has('error_description');
})();

/** A friendly note when a sign-in link was opened but didn't sign the visitor in, else ''. */
export function useLinkProblem(): string {
  const { session, loading } = useAuth();
  if (!ARRIVED_BY_LINK || loading || session) return '';
  return 'That sign-in link couldn’t be completed here. Please open the email link in the same browser (not inside the Gmail app’s viewer) where you asked for it, or request a new link.';
}

const PENDING_KEY = 'kumbida:after-login';

/** Remember where a signed-out visitor was heading (e.g. checkout), so sign-in can take them back. */
export function rememberDestination(path: string) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    /* private mode: the ?next= link still works */
  }
}

/** Forget a saved destination (a fresh sign-in that didn't start at checkout shouldn't use it). */
export function forgetDestination() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * After signing in or signing up *from checkout*, continue to the checkout —
 * even when the email link or Google brings the visitor back somewhere else.
 * It only acts on a sign-in that happens during this visit (or arrives by a
 * sign-in link), never on someone who was already signed in.
 */
export function ResumeAfterLogin() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const sawSignedOut = useRef(false);
  useEffect(() => {
    if (loading) return;
    if (!session) {
      sawSignedOut.current = true;
      return;
    }
    if (!sawSignedOut.current && !ARRIVED_BY_LINK) return;
    sawSignedOut.current = false;
    let pending: { path?: string; at?: number } | null = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
      localStorage.removeItem(PENDING_KEY);
    } catch {
      return;
    }
    const fresh = pending?.at && Date.now() - pending.at < 30 * 60 * 1000; // half an hour
    const path = pending?.path;
    if (fresh && path && path.startsWith('/order/') && path !== loc.pathname + loc.search) navigate(path, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, loading]);
  return null;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

function Checking() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-gold/30 border-t-gold" aria-label="Loading" />
    </div>
  );
}

/** Signed-in customers only; others go to /login and come back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Checking />;
  if (!session) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <>{children}</>;
}

/** Staff/admin only. (The database enforces this too — this just hides the UI.) */
export function RequireStaff({ children }: { children: ReactNode }) {
  const { session, profile, loading, isStaff } = useAuth();
  if (loading || (session && !profile)) return <Checking />;
  if (!session) return <Navigate to={`${ADMIN}/login`} replace />;
  if (!isStaff) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
