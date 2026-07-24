import React, { useEffect, useRef, useState } from 'react';
import { generateRulePreview } from '../ai/promptClient';
import { getRuntimeLogs, logEvent } from '../lib/logger';
import { applyRulePayload, undoAppliedRule } from '../lib/preview';
import { getSensitiveReason } from '../lib/safety';
import {
  buildEntityId,
  getPreviewHistory,
  getSavedRules,
  pushPreviewHistory,
  removeSavedRule,
  setSavedRuleEnabled,
  upsertSavedRule,
} from '../lib/storage';
import type {
  PreviewHistoryItem,
  PreviewResponse,
  PreviewRunMeta,
  RulePayload,
  RuntimeLogEntry,
  SavedRule,
} from '../lib/types';

const LIVE_PREVIEW_ID = 'layermint-preview-live';

const suggestedPrompts = [
  {
    title: 'Calm Slack noise',
    detail: 'Filter out reaction storms and keep the thread readable.',
    prompt: 'Hide emoji reactions unless they come from my team',
  },
  {
    title: 'Fix Gmail triage',
    detail: 'Add summary actions and flatten the clutter fast.',
    prompt: 'Add a summarize thread button above the composer',
  },
  {
    title: 'Re-rank Jira',
    detail: 'Surface blockers before everything else on the board.',
    prompt: 'Pin blocked Jira tickets at the top in red',
  },
];

const styles = `
.layermint-shell,.layermint-shell *{box-sizing:border-box;font-family:"Sora","Segoe UI",ui-sans-serif,sans-serif}
.layermint-shell{position:fixed;inset:0;z-index:2147483647;pointer-events:none}
.layermint-shell button,.layermint-shell input,.layermint-shell textarea{font:inherit}
.layermint-sidecar{position:absolute;top:14px;right:14px;bottom:14px;width:min(460px,calc(100vw - 28px));pointer-events:none}
.layermint-sidecar::before{content:'';position:absolute;left:-54px;top:0;bottom:0;width:78px;background:linear-gradient(270deg,rgba(4,8,20,.34),transparent);pointer-events:none}
.layermint-panel{position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;border:1px solid rgba(137,221,255,.14);border-radius:30px;background:linear-gradient(180deg,rgba(6,12,26,.96),rgba(8,16,32,.96));backdrop-filter:blur(24px);box-shadow:0 36px 90px rgba(2,8,23,.52),inset 0 1px 0 rgba(255,255,255,.05);color:#eff6ff}
.layermint-panel::after{content:'';position:absolute;inset:0;background:radial-gradient(circle at top right,rgba(87,212,255,.12),transparent 26%),radial-gradient(circle at top left,rgba(129,140,248,.1),transparent 22%);pointer-events:none}
.layermint-topbar{position:relative;z-index:1;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 18px 16px;border-bottom:1px solid rgba(255,255,255,.06)}
.layermint-brand{display:flex;align-items:flex-start;gap:12px;min-width:0}
.layermint-logo{display:flex;align-items:center;justify-content:center;width:48px;height:48px;flex-shrink:0;border-radius:16px;border:1px solid rgba(137,221,255,.22);background:linear-gradient(180deg,rgba(87,212,255,.16),rgba(87,212,255,.05));box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.layermint-logo img{width:30px;height:30px;display:block;object-fit:contain}
.layermint-brand-copy{min-width:0}
.layermint-title{font-size:21px;line-height:1.05;font-weight:700;color:#fff}
.layermint-subtitle{margin-top:6px;color:rgba(226,232,240,.64);font-size:13px;line-height:1.55}
.layermint-badge-row,.layermint-chip-row,.layermint-actionbar,.layermint-actions{display:flex;flex-wrap:wrap;gap:8px}
.layermint-badge,.layermint-chip{display:inline-flex;align-items:center;gap:8px;padding:8px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.05);color:rgba(226,232,240,.8);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.layermint-chip{font-size:12px;letter-spacing:0;text-transform:none;font-weight:600}
.layermint-badge[data-tone='good'],.layermint-chip[data-tone='good']{border-color:rgba(58,217,164,.26);background:rgba(58,217,164,.12);color:#dbfff1}
.layermint-badge[data-tone='warn'],.layermint-chip[data-tone='warn']{border-color:rgba(247,185,85,.25);background:rgba(247,185,85,.12);color:#fff3d8}
.layermint-badge[data-tone='danger'],.layermint-chip[data-tone='danger']{border-color:rgba(255,122,143,.28);background:rgba(255,122,143,.12);color:#ffe4ea}
.layermint-close{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:44px;height:44px;padding:0 14px;border:1px solid rgba(255,255,255,.08);border-radius:16px;background:rgba(255,255,255,.05);color:#fff;cursor:pointer;font-size:13px;font-weight:700}
.layermint-close:hover,.layermint-button:hover,.layermint-prompt-card:hover,.layermint-link:hover{transform:translateY(-1px)}
.layermint-body{position:relative;z-index:1;display:flex;flex:1;min-height:0;flex-direction:column}
.layermint-status-strip{padding:14px 18px 0}
.layermint-panel-scroll{flex:1;min-height:0;overflow:auto;padding:14px 18px 18px}
.layermint-stack{display:flex;flex-direction:column;gap:14px}
.layermint-card{border:1px solid rgba(255,255,255,.08);border-radius:24px;background:rgba(10,18,35,.78);padding:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.03)}
.layermint-card-hero{background:radial-gradient(circle at top right,rgba(87,212,255,.15),transparent 30%),linear-gradient(180deg,rgba(17,28,53,.96),rgba(9,18,35,.96))}
.layermint-label{color:rgba(226,232,240,.48);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.layermint-heading{margin-top:10px;font-size:30px;line-height:1.02;font-weight:700;color:#fff}
.layermint-subheading{margin-top:9px;font-size:17px;font-weight:700;color:#fff}
.layermint-copy,.layermint-secondary{color:rgba(226,232,240,.7);line-height:1.62}
.layermint-copy{margin-top:10px;font-size:14px}
.layermint-secondary{font-size:13px}
.layermint-input{width:100%;min-height:144px;margin-top:16px;padding:16px 17px;border:1px solid rgba(90,223,255,.22);border-radius:22px;resize:vertical;background:rgba(4,10,23,.86);color:#fff;outline:none;box-shadow:inset 0 0 0 1px rgba(87,212,255,.08)}
.layermint-input:focus{border-color:rgba(90,223,255,.5);box-shadow:0 0 0 3px rgba(87,212,255,.16)}
.layermint-actionbar{margin-top:14px}
.layermint-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:12px 16px;border:0;border-radius:16px;background:rgba(255,255,255,.08);color:#fff;cursor:pointer;font-size:14px;font-weight:700;transition:transform .16s ease,opacity .16s ease,background .16s ease}
.layermint-button-primary{background:linear-gradient(135deg,#57d4ff 0%,#85ffc8 100%);color:#06111e;box-shadow:0 18px 36px rgba(87,212,255,.22)}
.layermint-button[disabled]{opacity:.42;cursor:not-allowed;transform:none}
.layermint-prompt-list,.layermint-list{display:grid;gap:10px;margin-top:14px}
.layermint-prompt-card,.layermint-item,.layermint-empty,.layermint-preview-panel{border:1px solid rgba(255,255,255,.08);border-radius:20px;background:rgba(4,10,23,.54)}
.layermint-prompt-card{padding:13px 14px;text-align:left;color:#fff;cursor:pointer}
.layermint-prompt-title,.layermint-name{font-size:14px;font-weight:700;color:#fff;line-height:1.45}
.layermint-prompt-detail{margin-top:5px;color:rgba(226,232,240,.58);font-size:12px;line-height:1.5}
.layermint-preview-panel{padding:14px}
.layermint-preview-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.layermint-code-grid{display:grid;gap:10px;margin-top:12px}
.layermint-code-block{border:1px solid rgba(255,255,255,.06);border-radius:18px;background:rgba(2,8,23,.82);overflow:hidden}
.layermint-code-title{padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.06);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(226,232,240,.48)}
.layermint-code{margin:0;padding:12px 13px;max-height:144px;overflow:auto;color:#b7ecff;font-size:12px;line-height:1.62;font-family:"Cascadia Code","Consolas",monospace;white-space:pre-wrap;word-break:break-word}
.layermint-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}
.layermint-stat{padding:12px 13px;border:1px solid rgba(255,255,255,.08);border-radius:18px;background:rgba(4,10,23,.54)}
.layermint-stat-label{color:rgba(226,232,240,.46);font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.layermint-stat-value{margin-top:7px;font-size:24px;font-weight:700;color:#fff}
.layermint-item{padding:13px}
.layermint-item-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.layermint-link{border:0;padding:0;background:transparent;color:#96e9ff;cursor:pointer;font-size:13px;font-weight:600;transition:transform .16s ease,color .16s ease}
.layermint-toggle{display:inline-flex;align-items:center;gap:8px;padding:7px 10px;border-radius:999px;background:rgba(255,255,255,.05);color:rgba(226,232,240,.76);font-size:12px;font-weight:600}
.layermint-toggle input{width:16px;height:16px;accent-color:#57d4ff}
.layermint-empty{padding:14px;color:rgba(226,232,240,.64);font-size:13px;line-height:1.62;border-style:dashed}
.layermint-error,.layermint-success{margin-top:14px;padding:13px 14px;border-radius:18px;font-size:13px;line-height:1.58}
.layermint-error{border:1px solid rgba(255,122,143,.28);background:rgba(255,122,143,.12);color:#ffe4ea}
.layermint-success{border:1px solid rgba(58,217,164,.24);background:rgba(58,217,164,.1);color:#d8fff1}
.layermint-note{margin-top:12px;color:rgba(226,232,240,.56);font-size:12px;line-height:1.56}
.layermint-accent{color:#8fe6ff}
.layermint-mini{margin-top:10px;color:rgba(226,232,240,.54);font-size:12px;line-height:1.56}
.layermint-panel-scroll::-webkit-scrollbar,.layermint-code::-webkit-scrollbar{width:9px;height:9px}
.layermint-panel-scroll::-webkit-scrollbar-thumb,.layermint-code::-webkit-scrollbar-thumb{border:2px solid transparent;border-radius:999px;background:rgba(255,255,255,.22);background-clip:padding-box}
@media (max-width:760px){
  .layermint-sidecar{inset:10px}
  .layermint-sidecar::before{display:none}
  .layermint-panel{border-radius:24px}
  .layermint-topbar{padding:16px}
  .layermint-status-strip{padding:12px 16px 0}
  .layermint-panel-scroll{padding:12px 16px 16px}
  .layermint-heading{font-size:25px}
  .layermint-stats{grid-template-columns:1fr}
  .layermint-button{flex:1 1 calc(50% - 4px)}
  .layermint-button-primary{flex-basis:100%}
}
`;

function formatTimestamp(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatLatency(latencyMs?: number) {
  if (!latencyMs) return 'Instant';
  return latencyMs >= 1000 ? `${(latencyMs / 1000).toFixed(1)}s` : `${latencyMs}ms`;
}

function payloadHasOutput(payload: RulePayload) {
  return Boolean(payload.css || payload.js || payload.safe_js);
}

function getDeterministicTestPayload(): PreviewResponse {
  return {
    success: true,
    data: {
      css: `#p1 { display: none !important; }`,
      explanation: 'Deterministic localhost preview for browser E2E.',
    },
    meta: {
      source: 'test',
      provider: 'local-e2e',
      model: 'deterministic',
      receivedAt: new Date().toISOString(),
    },
  };
}

function isDeterministicTestMode(url: string, domain: string) {
  return ['127.0.0.1', 'localhost'].includes(domain) && url.includes('__layermint_test__=1');
}

function getSourceTone(meta?: PreviewRunMeta) {
  if (meta?.source === 'fallback' || meta?.source === 'test') return 'warn';
  if (meta?.source === 'blocked') return 'danger';
  return 'good';
}

function getSourceLabel(meta?: PreviewRunMeta) {
  switch (meta?.source) {
    case 'provider':
      return meta.provider ? `Live via ${meta.provider}` : 'Live generator';
    case 'fallback':
      return 'Fallback payload';
    case 'test':
      return 'Local test mode';
    case 'blocked':
      return 'Blocked for safety';
    case 'extension':
      return 'Extension transport';
    default:
      return 'Preview state';
  }
}

function describePayload(payload: RulePayload) {
  const details: string[] = [];
  if (payload.css) details.push('Scoped CSS');
  if (payload.js || payload.safe_js) details.push('Reversible JS');
  if (payload.revert) details.push('Custom undo');
  return details.length > 0 ? details : ['Preview output'];
}

function extractErrorMessage(response: PreviewResponse) {
  return typeof response.error === 'string' ? response.error : response.error?.message || 'Preview failed.';
}

function buildSnippet(source?: string, limit = 10) {
  if (!source) return '';
  const lines = source.trim().split(/\r?\n/);
  const clipped = lines.slice(0, limit).join('\n');
  return lines.length > limit ? `${clipped}\n...` : clipped;
}

function summarizeMeta(meta?: Record<string, unknown>) {
  if (!meta) {
    return 'No metadata recorded.';
  }

  const entries = Object.entries(meta).slice(0, 3);
  if (entries.length === 0) {
    return 'No metadata recorded.';
  }

  return entries
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' | ');
}

export default function CommandBar({ onClose }: { onClose?: () => void }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [savedRules, setSavedRules] = useState<SavedRule[]>([]);
  const [history, setHistory] = useState<PreviewHistoryItem[]>([]);
  const [runtimeLogs, setRuntimeLogs] = useState<RuntimeLogEntry[]>([]);
  const [currentPreview, setCurrentPreview] = useState<PreviewHistoryItem | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const domain = window.location.hostname || 'current-site';
  const activeUrl = window.location.href;
  const sensitiveReason = getSensitiveReason(activeUrl);
  const liveRuleCount = savedRules.filter((rule) => rule.enabled).length;
  const iconUrl = chrome.runtime.getURL('icon-128.png');

  async function refreshState() {
    const [nextRules, nextHistory, nextLogs] = await Promise.all([getSavedRules(domain), getPreviewHistory(domain), getRuntimeLogs(8)]);
    setSavedRules(nextRules);
    setHistory(nextHistory);
    setRuntimeLogs(nextLogs);
  }

  useEffect(() => {
    inputRef.current?.focus();
    void refreshState();
  }, [domain]);

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    }

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [onClose]);

  async function recordHistory(
    instruction: string,
    explanation: string,
    status: PreviewHistoryItem['status'],
    payload: RulePayload,
    meta?: PreviewRunMeta,
  ) {
    const item: PreviewHistoryItem = {
      id: buildEntityId('history'),
      domain,
      instruction,
      explanation,
      createdAt: new Date().toISOString(),
      status,
      payload,
      meta,
    };

    await pushPreviewHistory(item);
    await refreshState();
    return item;
  }

  async function handlePreview(options?: {
    instruction?: string;
    payload?: RulePayload;
    meta?: PreviewRunMeta;
  }) {
    const instruction = (options?.instruction || query).trim();
    if (!instruction || sensitiveReason) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      let payload: RulePayload;
      let meta: PreviewRunMeta | undefined = options?.meta;

      if (options?.payload) {
        payload = options.payload;
      } else {
        const response = isDeterministicTestMode(activeUrl, domain)
          ? getDeterministicTestPayload()
          : await generateRulePreview(instruction, domain, activeUrl);
        const candidate = response.data || response;

        if (!payloadHasOutput(candidate)) {
          throw new Error(extractErrorMessage(response));
        }

        payload = candidate;
        meta = response.meta;
      }

      applyRulePayload(LIVE_PREVIEW_ID, payload);
      const item = await recordHistory(
        instruction,
        payload.explanation || 'Preview ready.',
        options?.payload ? 'restored' : 'previewed',
        payload,
        meta,
      );
      setCurrentPreview(item);
      setQuery(instruction);
      setSuccess('Preview is live on this tab. The page on the left stays interactive until you decide to save it.');
      await logEvent('command-bar', 'preview-applied', { domain, source: meta?.source, requestId: meta?.requestId });
    } catch (previewError) {
      const message = previewError instanceof Error ? previewError.message : 'Preview failed.';
      setError(message);
      void logEvent('command-bar', 'preview-failed', { domain, message }, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleUndoPreview() {
    undoAppliedRule(LIVE_PREVIEW_ID);
    setCurrentPreview(null);
    setSuccess('Preview reverted. The page is back to its original state for this tab.');
    await logEvent('command-bar', 'preview-undone', { domain });
  }

  async function handleSavePreview() {
    if (!currentPreview) return;

    undoAppliedRule(LIVE_PREVIEW_ID);
    const now = new Date().toISOString();
    const savedRule: SavedRule = {
      id: buildEntityId('rule'),
      domain,
      name: currentPreview.instruction.slice(0, 56),
      instruction: currentPreview.instruction,
      enabled: true,
      createdAt: now,
      updatedAt: now,
      payload: currentPreview.payload,
      meta: currentPreview.meta,
    };

    await upsertSavedRule(savedRule);
    applyRulePayload(savedRule.id, savedRule.payload);
    await recordHistory(currentPreview.instruction, currentPreview.explanation, 'saved', currentPreview.payload, currentPreview.meta);
    setCurrentPreview(null);
    setSuccess('Rule saved for this site workspace and re-applied as a persistent local rule.');
    await refreshState();
  }

  async function handleToggleRule(rule: SavedRule, enabled: boolean) {
    await setSavedRuleEnabled(rule.id, enabled);
    if (enabled) {
      applyRulePayload(rule.id, rule.payload);
    } else {
      undoAppliedRule(rule.id);
    }
    await refreshState();
  }

  async function handleDeleteRule(rule: SavedRule) {
    undoAppliedRule(rule.id);
    await removeSavedRule(rule.id);
    setSuccess('Saved rule deleted from this site workspace.');
    await refreshState();
  }

  return (
    <div className="layermint-shell">
      <style>{styles}</style>
      <div className="layermint-sidecar">
        <aside className="layermint-panel" aria-label="Layermint workspace">
          <div className="layermint-topbar">
            <div className="layermint-brand">
              <div className="layermint-logo">
                <img src={iconUrl} alt="Layermint" />
              </div>
              <div className="layermint-brand-copy">
                <div className="layermint-badge-row">
                  <span className="layermint-badge" data-tone={sensitiveReason ? 'danger' : 'good'}>
                    {sensitiveReason ? 'Guardrails locked' : 'Live on current site'}
                  </span>
                  <span className="layermint-badge">Page stays interactive</span>
                </div>
                <div className="layermint-title">{domain}</div>
                <div className="layermint-subtitle">
                  Preview changes locally on the right, keep the page usable on the left, and only make them persistent when you choose
                  <strong className="layermint-accent"> Apply &amp; Save</strong>.
                </div>
              </div>
            </div>

            <button onClick={() => onClose?.()} className="layermint-close" type="button" aria-label="Close Layermint">
              Close
            </button>
          </div>

          <div className="layermint-body">
            <div className="layermint-status-strip">
              <div className="layermint-chip-row">
                <span className="layermint-chip" data-tone={currentPreview ? 'good' : 'warn'}>
                  {currentPreview ? 'Preview live in this tab' : 'No live preview yet'}
                </span>
                <span className="layermint-chip">{liveRuleCount} live rule{liveRuleCount === 1 ? '' : 's'}</span>
                <span className="layermint-chip">{history.length} history item{history.length === 1 ? '' : 's'}</span>
              </div>
            </div>

            <div className="layermint-panel-scroll">
              <div className="layermint-stack">
                <div className="layermint-card layermint-card-hero">
                  <div className="layermint-label">Compose</div>
                  <div className="layermint-heading">Describe the page you actually want.</div>
                  <div className="layermint-copy">
                    Prompt Layermint in plain English, preview the change live in this side workspace, then promote the good versions into permanent
                    rules for this domain.
                  </div>

                  <textarea
                    ref={inputRef}
                    className="layermint-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                        event.preventDefault();
                        void handlePreview();
                      }
                    }}
                    placeholder="Hide all emoji reactions in Slack unless they are from my team."
                  />

                  <div className="layermint-actionbar">
                    <button
                      type="button"
                      className="layermint-button layermint-button-primary"
                      onClick={() => void handlePreview()}
                      disabled={loading || !query.trim() || Boolean(sensitiveReason)}
                    >
                      {loading ? 'Generating...' : 'Preview'}
                    </button>
                    <button type="button" className="layermint-button" onClick={() => void handleUndoPreview()} disabled={!currentPreview}>
                      Undo Preview
                    </button>
                    <button type="button" className="layermint-button" onClick={() => void handleSavePreview()} disabled={!currentPreview}>
                      Apply &amp; Save
                    </button>
                  </div>

                  <div className="layermint-prompt-list">
                    {suggestedPrompts.map((prompt) => (
                      <button key={prompt.prompt} type="button" className="layermint-prompt-card" onClick={() => setQuery(prompt.prompt)}>
                        <div className="layermint-prompt-title">{prompt.title}</div>
                        <div className="layermint-prompt-detail">{prompt.detail}</div>
                      </button>
                    ))}
                  </div>

                  {sensitiveReason ? <div className="layermint-error">{sensitiveReason}</div> : null}
                  {error ? <div className="layermint-error">{error}</div> : null}
                  {success ? <div className="layermint-success">{success}</div> : null}
                </div>

                <div className="layermint-card">
                  <div className="layermint-label">Live Preview</div>
                  <div className="layermint-subheading">{currentPreview ? currentPreview.instruction : 'Nothing is live yet'}</div>
                  <div className="layermint-copy">
                    {currentPreview
                      ? currentPreview.explanation
                      : 'Generate a preview and Layermint will show the active explanation, output shape, provider source, and generated CSS or JS here.'}
                  </div>

                  {currentPreview ? (
                    <div className="layermint-preview-panel">
                      <div className="layermint-preview-header">
                        <div className="layermint-chip-row">
                          <span className="layermint-chip" data-tone={getSourceTone(currentPreview.meta)}>
                            {getSourceLabel(currentPreview.meta)}
                          </span>
                          {currentPreview.meta?.latencyMs ? <span className="layermint-chip">{formatLatency(currentPreview.meta.latencyMs)}</span> : null}
                          {describePayload(currentPreview.payload).map((item) => (
                            <span key={item} className="layermint-chip">
                              {item}
                            </span>
                          ))}
                        </div>
                        <span className="layermint-secondary">{formatTimestamp(currentPreview.createdAt)}</span>
                      </div>

                      <div className="layermint-mini">
                        Request: {currentPreview.meta?.requestId || 'Local preview state'}
                        <br />
                        Generator: {currentPreview.meta?.provider || 'Unknown'}
                        {currentPreview.meta?.model ? ` · ${currentPreview.meta.model}` : ''}
                      </div>

                      <div className="layermint-code-grid">
                        {currentPreview.payload.css ? (
                          <div className="layermint-code-block">
                            <div className="layermint-code-title">Generated CSS</div>
                            <pre className="layermint-code">{buildSnippet(currentPreview.payload.css)}</pre>
                          </div>
                        ) : null}
                        {currentPreview.payload.js || currentPreview.payload.safe_js ? (
                          <div className="layermint-code-block">
                            <div className="layermint-code-title">Generated JS</div>
                            <pre className="layermint-code">{buildSnippet(currentPreview.payload.js || currentPreview.payload.safe_js)}</pre>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="layermint-empty">
                      Try a high-signal request like "Make all blocked Jira tickets glow red and move them to the top."
                    </div>
                  )}
                </div>

                <div className="layermint-card">
                  <div className="layermint-label">Workspace State</div>
                  <div className="layermint-subheading">State on {domain}</div>
                  <div className="layermint-stats">
                    <div className="layermint-stat">
                      <div className="layermint-stat-label">Live rules</div>
                      <div className="layermint-stat-value">{liveRuleCount}</div>
                    </div>
                    <div className="layermint-stat">
                      <div className="layermint-stat-label">History items</div>
                      <div className="layermint-stat-value">{history.length}</div>
                    </div>
                    <div className="layermint-stat">
                      <div className="layermint-stat-label">Runtime logs</div>
                      <div className="layermint-stat-value">{runtimeLogs.length}</div>
                    </div>
                  </div>
                  <div className="layermint-note">
                    Saved rules auto-apply on page load. Previews stay local to this tab until you save them.
                  </div>
                </div>

                <div className="layermint-card">
                  <div className="layermint-label">Saved Rules</div>
                  <div className="layermint-subheading">This site workspace</div>
                  <div className="layermint-list">
                    {savedRules.length === 0 ? (
                      <div className="layermint-empty">
                        Save a preview and it will show up here with a persistent toggle, reusable prompt, and independent rollback.
                      </div>
                    ) : (
                      savedRules.map((rule) => (
                        <div key={rule.id} className="layermint-item">
                          <div className="layermint-item-top">
                            <div>
                              <div className="layermint-name">{rule.name}</div>
                              <div className="layermint-secondary">{rule.instruction}</div>
                            </div>
                            <label className="layermint-toggle">
                              <input type="checkbox" checked={rule.enabled} onChange={(event) => void handleToggleRule(rule, event.target.checked)} />
                              Live
                            </label>
                          </div>
                          <div className="layermint-chip-row">
                            {describePayload(rule.payload).map((item) => (
                              <span key={`${rule.id}-${item}`} className="layermint-chip">
                                {item}
                              </span>
                            ))}
                            {rule.meta?.source ? (
                              <span className="layermint-chip" data-tone={getSourceTone(rule.meta)}>
                                {getSourceLabel(rule.meta)}
                              </span>
                            ) : null}
                          </div>
                          <div className="layermint-actions">
                            <button type="button" className="layermint-link" onClick={() => setQuery(rule.instruction)}>
                              Edit prompt
                            </button>
                            <button type="button" className="layermint-link" onClick={() => void handleDeleteRule(rule)}>
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="layermint-card">
                  <div className="layermint-label">Preview History</div>
                  <div className="layermint-subheading">Recent work on this site</div>
                  <div className="layermint-list">
                    {history.length === 0 ? (
                      <div className="layermint-empty">No previews yet on this site.</div>
                    ) : (
                      history.map((item) => (
                        <div key={item.id} className="layermint-item">
                          <div className="layermint-item-top">
                            <div>
                              <div className="layermint-name">{item.instruction}</div>
                              <div className="layermint-secondary">{item.explanation}</div>
                            </div>
                            <div className="layermint-secondary">{formatTimestamp(item.createdAt)}</div>
                          </div>

                          <div className="layermint-chip-row">
                            <span className="layermint-chip">{item.status}</span>
                            {item.meta?.source ? (
                              <span className="layermint-chip" data-tone={getSourceTone(item.meta)}>
                                {getSourceLabel(item.meta)}
                              </span>
                            ) : null}
                          </div>

                          <div className="layermint-actions">
                            <button
                              type="button"
                              className="layermint-link"
                              onClick={() =>
                                void handlePreview({
                                  instruction: item.instruction,
                                  payload: item.payload,
                                  meta: item.meta,
                                })
                              }
                            >
                              Reapply
                            </button>
                            <button type="button" className="layermint-link" onClick={() => setQuery(item.instruction)}>
                              Edit prompt
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="layermint-card">
                  <div className="layermint-label">Runtime Health</div>
                  <div className="layermint-subheading">Recent extension events</div>
                  <div className="layermint-list">
                    {runtimeLogs.length === 0 ? (
                      <div className="layermint-empty">No runtime events captured yet.</div>
                    ) : (
                      runtimeLogs.map((entry, index) => (
                        <div key={`${entry.source}-${entry.event}-${entry.createdAt}-${index}`} className="layermint-item">
                          <div className="layermint-item-top">
                            <div>
                              <div className="layermint-name">{entry.event}</div>
                              <div className="layermint-secondary">{entry.source}</div>
                            </div>
                            <span
                              className="layermint-chip"
                              data-tone={entry.level === 'error' ? 'danger' : entry.level === 'warn' ? 'warn' : 'good'}
                            >
                              {entry.level}
                            </span>
                          </div>
                          <div className="layermint-secondary">{summarizeMeta(entry.meta)}</div>
                          <div className="layermint-mini">{formatTimestamp(entry.createdAt)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
