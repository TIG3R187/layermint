import { defineBackground } from 'wxt/utils/define-background';
import { getSensitiveReason, isSensitiveUrl } from '../lib/safety';
import { logEvent } from '../lib/logger';
import type { PreviewResponse } from '../lib/types';

declare const __LAYERMINT_GENERATE_RULE_URL__: string;
declare const __LAYERMINT_SUPABASE_KEY__: string;

const DEFAULT_GENERATE_RULE_URL = __LAYERMINT_GENERATE_RULE_URL__ || 'http://127.0.0.1:8787/generate-rule';
const GENERATOR_URL_KEY = 'layermint.generateRuleUrl';

// Supabase publishable/anon key. Public by design — safe to ship in the bundle.
// Sent so the function can stay deployed WITH jwt verification instead of --no-verify-jwt.
const SUPABASE_KEY = typeof __LAYERMINT_SUPABASE_KEY__ === 'string' ? __LAYERMINT_SUPABASE_KEY__ : '';

function buildRequestHeaders() {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (SUPABASE_KEY) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
    headers.apikey = SUPABASE_KEY;
  }
  return headers;
}

function buildDeterministicTestPayload() {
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

function isDeterministicTestMode(url: string, domain: unknown) {
  return typeof domain === 'string' && ['127.0.0.1', 'localhost'].includes(domain) && url.includes('__layermint_test__=1');
}

async function resolveGeneratorUrl() {
  const items = await chrome.storage.local.get([GENERATOR_URL_KEY]);
  return (typeof items[GENERATOR_URL_KEY] === 'string' && items[GENERATOR_URL_KEY]) || DEFAULT_GENERATE_RULE_URL;
}

async function fetchWithTimeout(url: string, body: unknown): Promise<PreviewResponse> {
  const controller = new AbortController();
  const startedAt = Date.now();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: buildRequestHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const rawText = await response.text();
    const data = rawText ? JSON.parse(rawText) : {};
    const meta = {
      ...(typeof data?.meta === 'object' && data?.meta ? data.meta : {}),
      requestId: typeof data?.requestId === 'string' ? data.requestId : undefined,
      latencyMs: Date.now() - startedAt,
      generatorUrl: url,
      receivedAt: new Date().toISOString(),
      source: typeof data?.meta?.source === 'string' ? data.meta.source : 'unknown',
    };

    if (!response.ok) {
      return {
        success: false,
        error: data?.error || `Generator returned ${response.status}`,
        meta,
      };
    }

    return {
      success: true,
      ...(data || {}),
      meta,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default defineBackground(() => {
  chrome.commands.onCommand.addListener((command) => {
    if (command === 'open_command_bar') {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs[0];
        if (tab?.id) {
          chrome.tabs.sendMessage(tab.id, { action: 'show-command-bar' });
        }
      });
    }
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.action === 'get-runtime-config') {
      void (async () => {
        const generatorUrl = await resolveGeneratorUrl();
        sendResponse({
          success: true,
          data: {
            generatorUrl,
            defaultGeneratorUrl: DEFAULT_GENERATE_RULE_URL,
          },
        });
      })();

      return true;
    }

    if (message?.action !== 'generate-preview') {
      return;
    }

    void (async () => {
      try {
        const payload = message.payload || {};
        const activeUrl = typeof payload.url === 'string' ? payload.url : '';

        if (activeUrl && isSensitiveUrl(activeUrl)) {
          const reason = getSensitiveReason(activeUrl);
          await logEvent('background', 'preview-blocked', { url: activeUrl }, 'warn');
          sendResponse({
            success: false,
            error: reason,
            meta: {
              source: 'blocked',
              receivedAt: new Date().toISOString(),
            },
          });
          return;
        }

        if (isDeterministicTestMode(activeUrl, payload.domain)) {
          await logEvent('background', 'preview-test-mode', { domain: payload.domain });
          sendResponse(buildDeterministicTestPayload());
          return;
        }

        const generatorUrl = await resolveGeneratorUrl();
        await logEvent('background', 'preview-requested', { domain: payload.domain, generatorUrl });
        const result = await fetchWithTimeout(generatorUrl, payload);
        await logEvent('background', result.success ? 'preview-succeeded' : 'preview-failed', {
          domain: payload.domain,
          requestId: result.meta?.requestId,
          source: result.meta?.source,
          latencyMs: result.meta?.latencyMs,
        }, result.success ? 'info' : 'warn');
        sendResponse(result);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        void logEvent('background', 'preview-exception', { message }, 'error');
        sendResponse({
          success: false,
          error: message,
          meta: {
            source: 'unknown',
            receivedAt: new Date().toISOString(),
          },
        });
      }
    })();

    return true;
  });
});

