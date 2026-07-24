'use client';

import type { EmailOtpType } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getBrowserSupabaseClient, isSupabaseConfigured } from '../../../lib/supabaseClient';

type CallbackState = 'working' | 'success' | 'error';

function normalizeNextPath(value?: string) {
  if (!value || !value.startsWith('/')) {
    return '/dashboard';
  }

  return value;
}

export default function AuthCallbackClient({
  code,
  next,
  tokenHash,
  type,
}: {
  code?: string;
  next?: string;
  tokenHash?: string;
  type?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<CallbackState>('working');
  const [message, setMessage] = useState('Confirming your Layermint workspace…');

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    const nextPath = normalizeNextPath(next);

    async function completeAuth() {
      if (!supabase) {
        setStatus('error');
        setMessage('Supabase is not configured for this environment.');
        return;
      }

      try {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hashError = hashParams.get('error_description') || hashParams.get('error');
        if (hashError) {
          throw new Error(hashError);
        }

        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            throw error;
          }
        } else if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            throw error;
          }
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as EmailOtpType,
          });

          if (error) {
            throw error;
          }
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        if (!session) {
          throw new Error('Confirmation completed, but no active session was created. Try signing in manually from the dashboard.');
        }

        setStatus('success');
        setMessage('Workspace confirmed. Redirecting you back to the dashboard…');
        window.history.replaceState({}, document.title, nextPath);
        router.replace(nextPath);
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'We could not finish signing you in.');
      }
    }

    if (!isSupabaseConfigured) {
      setStatus('error');
      setMessage('Supabase is not configured for this environment.');
      return;
    }

    void completeAuth();
  }, [code, next, router, tokenHash, type]);

  return (
    <section className="card mx-auto max-w-2xl">
      <div className="eyebrow">{status === 'error' ? 'Auth Error' : 'Auth Callback'}</div>
      <h1 className="mt-4 text-3xl font-semibold text-white">Finishing your sign-in</h1>
      <p className="mt-4 text-base leading-8 text-white/70">{message}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dashboard" className="btn-primary">
          Go to Dashboard
        </Link>
        <Link href="/" className="btn-secondary">
          Back to Product
        </Link>
      </div>
    </section>
  );
}
