'use client';

import { useEffect, useState } from 'react';
import Auth from '../../components/Auth';
import DashboardShell from '../../components/DashboardShell';
import PricingCards from '../../components/PricingCards';
import RuleList from '../../components/RuleList';
import { dashboardMetrics, previewTimeline, rolloutChecklist, workspaceLanes } from '../../lib/site-data';
import { getBrowserSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';

type SessionState = {
  user?: {
    id?: string;
    email?: string;
  } | null;
} | null;

export default function DashboardPage() {
  const [session, setSession] = useState<SessionState>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const isSignedIn = Boolean(session?.user?.email);

  const planLabel = isSignedIn ? 'Connected workspace' : isSupabaseConfigured ? 'Awaiting sign-in' : 'Demo workspace';

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setSessionChecked(true);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionChecked(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setSessionChecked(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
  }

  return (
    <DashboardShell>
      <section className="panel p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="eyebrow">
              {isSignedIn ? 'Signed In' : isSupabaseConfigured ? (sessionChecked ? 'Ready To Sync' : 'Checking session') : 'Demo Workspace'}
            </div>
            <h1 className="mt-4 text-4xl font-semibold text-white">Command center for your browser rules</h1>
            <p className="mt-3 max-w-2xl text-white/66">
              Track what is live, what was previewed, and what deserves to become a reusable team recipe.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {isSignedIn ? (
              <button onClick={handleSignOut} className="btn-secondary">
                Sign Out
              </button>
            ) : null}
            <a href="/pricing" className="btn-primary">
              Manage Billing
            </a>
          </div>
        </div>

        <div className="metric-grid mt-8">
          {dashboardMetrics.map((metric) => (
            <div key={metric.label} className="metric-card">
              <div className="text-sm uppercase tracking-[0.2em] text-white/45">{metric.label}</div>
              <div className="mt-3 text-4xl font-semibold text-white">{metric.value}</div>
              <div className="mt-3 text-sm text-white/62">{metric.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {workspaceLanes.map((lane) => (
          <div key={lane.title} className="card">
            <div className="text-sm uppercase tracking-[0.2em] text-white/45">{lane.status}</div>
            <h2 className="mt-4 text-2xl font-semibold text-white">{lane.title}</h2>
            <p className="mt-4 text-sm text-white/66">{lane.detail}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <RuleList sessionEmail={session?.user?.email || null} />

        <div className="space-y-6">
          {isSignedIn ? (
            <div className="card">
              <div className="eyebrow">Connected Account</div>
              <h3 className="mt-4 text-2xl font-semibold text-white">Workspace sync is active</h3>
              <p className="mt-2 text-sm text-white/66">
                Signed in as <span className="font-medium text-white">{session?.user?.email}</span>. New synced rules will save to Supabase and appear in this dashboard.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[22px] border border-white/8 bg-slate-950/55 p-4">
                  <div className="text-sm uppercase tracking-[0.18em] text-white/42">Auth status</div>
                  <div className="mt-2 text-lg font-semibold text-white">Session live</div>
                  <div className="mt-2 text-sm text-white/62">The dashboard can now read and write your cloud-synced rule library.</div>
                </div>
                <div className="rounded-[22px] border border-white/8 bg-slate-950/55 p-4">
                  <div className="text-sm uppercase tracking-[0.18em] text-white/42">Next real test</div>
                  <div className="mt-2 text-lg font-semibold text-white">Create a rule</div>
                  <div className="mt-2 text-sm text-white/62">Use the rule editor below, then confirm the row appears in your Supabase <code>rules</code> table.</div>
                </div>
              </div>
            </div>
          ) : (
            <Auth onSignedIn={() => setSessionChecked(true)} />
          )}

          <div className="card">
            <div className="eyebrow">Preview History</div>
            <h3 className="mt-4 text-2xl font-semibold text-white">Recent activity</h3>
            <div className="mt-5 space-y-3">
              {previewTimeline.map((item) => (
                <div key={item.id} className="rounded-[22px] border border-white/8 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="font-semibold text-white">{item.title}</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-white/42">{item.timestamp}</div>
                  </div>
                  <div className="mt-2 text-sm text-white/64">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.96fr_1.04fr]">
        <div className="card">
          <div className="eyebrow">Rollout Checklist</div>
          <h2 className="mt-4 text-3xl font-semibold text-white">The remaining product work is now operational, not conceptual.</h2>
          <div className="mt-6 space-y-4">
            {rolloutChecklist.map((item, index) => (
              <div key={item.title} className="flex gap-4 rounded-[22px] border border-white/8 bg-white/[0.04] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-300/14 font-semibold text-cyan-100">
                  {index + 1}
                </div>
                <div>
                  <div className="font-semibold text-white">{item.title}</div>
                  <div className="mt-2 text-sm text-white/66">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="eyebrow">Workspace Status</div>
          <h2 className="mt-4 text-3xl font-semibold text-white">{planLabel}</h2>
          <p className="mt-4 text-white/68">
            The dashboard now reads like a real operating console: product metrics up top, stateful rule inventory in the middle, and rollout economics beneath it.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] border border-white/8 bg-slate-950/55 p-5">
              <div className="text-sm uppercase tracking-[0.2em] text-white/45">Billing posture</div>
              <div className="mt-3 text-xl font-semibold text-white">UI wired for Pro and Teams</div>
              <div className="mt-3 text-sm text-white/64">Hosted checkout can slot in now without redesigning the dashboard later.</div>
            </div>
            <div className="rounded-[24px] border border-white/8 bg-slate-950/55 p-5">
              <div className="text-sm uppercase tracking-[0.2em] text-white/45">Observability</div>
              <div className="mt-3 text-xl font-semibold text-white">Preview history visible</div>
              <div className="mt-3 text-sm text-white/64">The product already exposes the right surfaces to connect runtime logs and analytics.</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div>
          <div className="eyebrow">Billing</div>
          <h2 className="mt-4 max-w-3xl text-balance text-3xl font-semibold leading-[0.95] text-white sm:text-4xl">
            Upgrade when the local win becomes a company habit.
          </h2>
        </div>
        <PricingCards compact />
      </section>
    </DashboardShell>
  );
}
