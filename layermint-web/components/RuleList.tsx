'use client';

import { useEffect, useState } from 'react';
import { demoRules, type DemoRule } from '../lib/site-data';
import { getBrowserSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import RuleEditor from './RuleEditor';

type Rule = DemoRule & {
  updated_at?: string;
};

export default function RuleList({ sessionEmail }: { sessionEmail?: string | null }) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canUseCloudRules = Boolean(sessionEmail);

  useEffect(() => {
    void fetchRules();
  }, [sessionEmail]);

  async function fetchRules() {
    setLoading(true);
    setError(null);

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setRules(demoRules);
      setLoading(false);
      return;
    }

    if (!sessionEmail) {
      setRules([]);
      setLoading(false);
      return;
    }

    const { data, error: fetchError } = await supabase
      .from('rules')
      .select('id, name, description, domain, status, updated_at')
      .order('updated_at', { ascending: false })
      .limit(50);

    if (fetchError) {
      setError(fetchError.message);
      setRules([]);
    } else {
      setRules(
        ((data as Rule[] | null) || []).map((rule) => ({
          ...rule,
          status: (rule.status as Rule['status']) || 'Draft',
        })),
      );
    }

    setLoading(false);
  }

  return (
    <div className="card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow">{isSupabaseConfigured ? (canUseCloudRules ? 'Synced Rules' : 'Sign In Required') : 'Demo Rules'}</div>
          <h3 className="mt-4 text-2xl font-semibold text-white">Current rule library</h3>
          <p className="mt-2 text-sm text-white/64">
            {isSupabaseConfigured
              ? canUseCloudRules
                ? 'Saved browser recipes stay searchable here, ready for editing, sharing, and billing-aware upgrades.'
                : 'Sign in first, then this panel will load your Supabase-backed rule library instead of sample data.'
              : 'Saved browser recipes stay searchable here, ready for editing, sharing, and billing-aware upgrades.'}
          </p>
        </div>

        <button
          onClick={() => setEditingId('new')}
          className="btn-secondary"
          disabled={isSupabaseConfigured && !canUseCloudRules}
        >
          + New Rule
        </button>
      </div>

      {editingId ? (
        <div className="mt-5">
          <RuleEditor
            id={editingId}
            onClose={() => {
              setEditingId(null);
              void fetchRules();
            }}
          />
        </div>
      ) : null}

      {error ? <div className="mt-5 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{error}</div> : null}

      {loading ? (
        <div className="mt-6 text-sm text-white/62">Loading rules…</div>
      ) : isSupabaseConfigured && !canUseCloudRules ? (
        <div className="mt-6 rounded-[24px] border border-white/8 bg-slate-950/45 px-5 py-8 text-sm text-white/64">
          Your cloud rule library appears here after you sign in. Once authenticated, try creating one rule and confirm it shows up in both the dashboard and Supabase.
        </div>
      ) : rules.length === 0 ? (
        <div className="mt-6 rounded-[24px] border border-white/8 bg-slate-950/45 px-5 py-8 text-sm text-white/64">
          No synced rules yet. Create your first rule to verify that dashboard writes are reaching Supabase correctly.
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/8">
          {rules.map((rule, index) => (
            <div
              key={rule.id}
              className={`grid gap-3 bg-slate-950/45 px-5 py-4 md:grid-cols-[1.2fr_0.7fr_0.4fr_auto] md:items-center ${
                index !== 0 ? 'border-t border-white/8' : ''
              }`}
            >
              <div>
                <div className="font-semibold text-white">{rule.name}</div>
                <div className="mt-1 text-sm text-white/62">{rule.description}</div>
              </div>
              <div className="text-sm text-white/65">{rule.domain}</div>
              <div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em] text-white/68">
                  {rule.status}
                </span>
              </div>
              <button onClick={() => setEditingId(rule.id)} className="text-left text-sm font-medium text-cyan-200 transition hover:text-cyan-100">
                Edit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
