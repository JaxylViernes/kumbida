import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ADMIN } from '../adminPath';
import { useAuth } from '../auth';
import { usePageTitle } from '../../site/ui';

/** Team usernames are stored as <username>@this-domain in Supabase Auth (it needs an email-shaped login). */
const TEAM_DOMAIN = 'team.kumbida.app';

/**
 * Team sign-in: email + password, on its own page. Customers never see this
 * (they use /login with an email link), and customer accounts can't use it
 * to get in: the admin area checks the role again after signing in.
 */
export default function AdminLogin() {
  usePageTitle('Team sign-in');
  const { session, profile, loading, isStaff, signInWithPassword, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // signed in with a team account: go in
  if (!loading && session && profile && isStaff) return <Navigate to={ADMIN} replace />;
  const notTeam = !loading && session && profile && !isStaff;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const who = email.trim().toLowerCase();
    // a plain username is the part before @ of a team address (see docs/make-admin.sql)
    const address = who.includes('@') ? who : /^[a-z0-9._-]{2,40}$/.test(who) ? `${who}@${TEAM_DOMAIN}` : '';
    if (!address || !password) return setError('Enter your username (or email) and password.');
    setBusy(true);
    const err = await signInWithPassword(address, password);
    if (err) setError(err);
    setBusy(false);
  };

  const field = 'w-full rounded-[4px] border border-white/15 bg-white/[0.06] px-3.5 py-3 font-serif text-[17px] text-[#f3ede2] placeholder:text-white/30 focus:border-gold focus:outline-none';
  const label = 'block font-caps text-[11px] uppercase tracking-[0.22em] text-[#f3ede2]/60';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#2c2f26] px-5 py-12">
      <div className="w-full max-w-[380px] rounded-[8px] border border-white/10 bg-[#363a2f] px-7 py-9 text-center shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]">
        <img src="/brand/kumbida-emblem.svg" alt="" width={64} height={64} className="mx-auto h-16 w-16" />
        <p className="mt-3 font-caps text-[11px] uppercase tracking-[0.32em] text-gold">Kumbida · Team</p>
        <h1 className="mt-1 font-serif text-[26px] text-[#f3ede2]">Team sign-in</h1>

        {notTeam ? (
          <div className="mt-6" role="alert">
            <p className="font-serif text-[16px] italic text-[#f3ede2]/75">This account isn’t part of the team.</p>
            <button type="button" onClick={signOut} className="mt-5 font-caps text-[11px] uppercase tracking-[0.22em] text-gold underline underline-offset-4">
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-3 text-left" noValidate>
            <label htmlFor="t-email" className={label}>
              Username or email
            </label>
            <input id="t-email" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            <label htmlFor="t-password" className={`${label} pt-1`}>
              Password
            </label>
            <input id="t-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
            <button
              type="submit"
              disabled={busy}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-[4px] bg-gold font-caps text-[12px] uppercase tracking-[0.24em] text-[#2c2f26] transition-opacity disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            {error && (
              <p role="alert" className="pt-2 text-center font-serif text-[15px] italic text-[#e8a89f]">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
