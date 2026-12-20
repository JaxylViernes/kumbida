import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth';
import { usePageTitle } from '../site/ui';

/** Passwordless sign-in: a magic link by email, or Google. */
export default function LoginPage() {
  usePageTitle('Sign in');
  const { session, loading, signInWithEmail, signInWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const next = params.get('next') || '/dashboard';
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  if (!loading && session) return <Navigate to={next} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    setState('sending');
    const err = await signInWithEmail(email.trim(), next);
    if (err) {
      setError(err);
      setState('idle');
    } else setState('sent');
  };

  const google = async () => {
    setError('');
    const err = await signInWithGoogle(next);
    if (err) setError(/provider is not enabled/i.test(err) ? 'Google sign-in is not set up yet. Please use your email for now.' : err);
  };

  return (
    <div className="kp-dots relative flex min-h-[78vh] items-center justify-center overflow-hidden px-5 py-14">
      <span aria-hidden="true" className="absolute -left-10 top-16 hidden h-40 w-40 rounded-full border-2 border-ink bg-[#FFCF4A] sm:block" />
      <span aria-hidden="true" className="absolute -right-8 bottom-14 hidden h-32 w-48 rotate-[8deg] rounded-[18px] border-2 border-ink bg-[#A6D1F5] sm:block" />
      <div className="kp-card kp-tape relative w-full max-w-[420px] -rotate-[0.6deg] px-7 pb-9 pt-11 text-center" style={{ ['--tape' as string]: 'rgb(247 179 198 / .9)', ['--tape-r' as string]: '-4deg' } as CSSProperties}>
        <p className="kp-hand text-[26px] leading-none text-gold">hello again!</p>
        <h1 className="mt-2 text-[40px] font-semibold leading-[0.95] text-olive">
          Sign in to your <span className="kp-mark" style={{ ['--mark' as string]: '#8FD6BB' }}>invitations</span>
        </h1>
        <p className="mt-3 font-serif text-[16px] text-ink/65">No passwords. We email you a link, or you use Google.</p>

        {state === 'sent' ? (
          <div className="mt-8" role="status">
            <h2 className="text-[26px] font-semibold text-olive">Check your email</h2>
            <p className="mt-2 font-serif text-[16px] leading-relaxed text-ink/75">
              We sent a sign-in link to <span className="font-semibold text-olive">{email}</span>. Open it on this device to continue.
            </p>
            <button type="button" onClick={() => setState('idle')} className="kp-btn is-ghost is-sm mt-6">
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={submit} className="mt-8 space-y-3 text-left" noValidate>
              <label htmlFor="email" className="block font-caps text-[11px] uppercase tracking-[0.22em] text-olive/70">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[12px] border-2 border-ink bg-white px-3.5 py-3 font-serif text-[17px] text-ink placeholder:text-ink/35 focus:outline-none focus:ring-4 focus:ring-[#FFCF4A]/60"
              />
              <button
                type="submit"
                disabled={state === 'sending'}
                className="kp-btn is-solid is-md w-full disabled:opacity-60"
              >
                {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
              </button>
            </form>
            <div className="my-5 flex items-center gap-3 text-olive/40" aria-hidden="true">
              <span className="h-0.5 flex-1 rounded bg-current" />
              <span className="kp-hand text-[20px] text-olive/60">or</span>
              <span className="h-0.5 flex-1 rounded bg-current" />
            </div>
            <button
              type="button"
              onClick={google}
              className="kp-btn is-ghost is-md w-full gap-2.5"
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
              </svg>
              Continue with Google
            </button>
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-[10px] bg-[#f3dcd7] px-3 py-2 font-serif text-[15px] text-[#86322a]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
