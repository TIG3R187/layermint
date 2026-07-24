'use client';

import { useEffect, useState } from 'react';
import { getBrowserSupabaseClient } from '../lib/supabaseClient';

export default function RuleEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id !== 'new') {
      void load();
    }
  }, [id]);

  async function load() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError('Supabase is not configured for editing.');
      return;
    }

    const { data, error: loadError } = await supabase.from('rules').select('*').eq('id', id).single();
    if (loadError) {
      setError(loadError.message);
      return;
    }

    if (data) {
      setName(data.name);
      setDomain(data.domain);
      setDescription(data.description || '');
    }
  }

  async function save() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError('Supabase is not configured for saving.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = { name, domain, description };
      const result =
        id === 'new'
          ? await supabase.from('rules').insert(payload)
          : await supabase.from('rules').update(payload).eq('id', id);

      if (result.error) {
        throw result.error;
      }

      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save rule.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h4 className="text-xl font-semibold text-white">{id === 'new' ? 'Create rule' : 'Edit rule'}</h4>
      <p className="mt-2 text-sm text-white/64">Capture the intent now so the extension and dashboard stay aligned later.</p>

      <div className="mt-5 space-y-3">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Hide Slack emoji storms" className="field" />
        <input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="app.slack.com" className="field" />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Explain what the rule changes and who it helps."
          className="field min-h-32 resize-none"
        />
      </div>

      {error ? <div className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

      <div className="mt-5 flex gap-3">
        <button onClick={onClose} className="btn-secondary">
          Cancel
        </button>
        <button onClick={save} disabled={saving || !name || !domain} className="btn-primary">
          {saving ? 'Saving…' : 'Save Rule'}
        </button>
      </div>
    </div>
  );
}
