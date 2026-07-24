'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getBrowserSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

export default function Auth({ onSignedIn }: { onSignedIn?: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError('Supabase environment variables are missing. Add them to enable real authentication.');
      return;
    }

    setLoading(true);
    try {
      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/auth/callback?next=/dashboard` : undefined;
      const result = isLogin
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo,
            },
          });

      if (result.error) {
        throw result.error;
      }

      if (isLogin || result.data.session) {
        setMessage('Signed in successfully. Loading your workspace…');
        onSignedIn?.();
        router.refresh();
        return;
      }

      setMessage('Account created. Check your email to confirm your workspace, then you will land back in the dashboard.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="eyebrow">{isSupabaseConfigured ? 'Auth Ready' : 'Demo Mode'}</div>
      <h3 className="mt-4 text-2xl font-semibold text-white">{isLogin ? 'Sign in to sync rules' : 'Create your workspace'}</h3>
      <p className="mt-2 text-sm text-white/66">
        Use Supabase auth for cloud sync, shared recipes, and billing-aware entitlements. Without env vars, the dashboard stays in polished demo mode.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@company.com"
          className="field"
          type="email"
          autoComplete="email"
        />
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
          className="field"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
        />

        {error ? <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
        {message ? <div className="rounded-2xl border border-emerald-300/25 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{message}</div> : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Working…' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
          <button type="button" onClick={() => setIsLogin((value) => !value)} className="text-sm text-white/70 transition hover:text-white">
            {isLogin ? 'Need an account? Sign up' : 'Already a member? Sign in'}
          </button>
        </div>
      </form>
    </div>
  );
}
