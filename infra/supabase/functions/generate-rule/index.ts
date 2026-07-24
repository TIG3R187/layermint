const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization',
  'content-type': 'application/json',
};

const MAX_INSTRUCTION_LENGTH = 600;
const MAX_DOMAIN_LENGTH = 255;

const BLOCKED_PATTERNS = [
  /\/(checkout|payment|cart|order|billing|invoice)(\/|$)/i,
  /\/(login|sign-in|signin|sign-up|signup|auth|password|reset)(\/|$)/i,
  /(paypal|stripe|wise|bankofamerica|chase|wellsfargo|discover)\./i,
];

type RulePayload = {
  js?: string;
  safe_js?: string;
  css?: string;
  revert?: string;
  explanation: string;
};

type ProviderMeta = {
  source: 'provider' | 'fallback';
  provider: string;
  model: string;
};

function logEvent(event: string, meta: Record<string, unknown> = {}) {
  console.log(
    JSON.stringify({
      scope: 'generate-rule',
      event,
      ...meta,
    }),
  );
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: CORS_HEADERS,
  });
}

function readEnv(key: string) {
  const denoValue = (globalThis as { Deno?: { env?: { get?: (name: string) => string | undefined } } }).Deno?.env?.get?.(key);
  if (denoValue) {
    return denoValue;
  }

  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[key];
}

function sanitizeText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function isValidDomain(domain: string) {
  return /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/i.test(domain);
}

function isBlockedTarget(domain: string, url?: string) {
  const haystack = `${domain}${url || ''}`;
  return BLOCKED_PATTERNS.some((pattern) => pattern.test(haystack));
}

function fallbackPayload(instruction: string): RulePayload {
  return {
    safe_js: `(function(){
  document.querySelectorAll('body *').forEach(function(el){
    try {
      if (el && el.textContent && /[^\\x00-\\x7F]/.test(el.textContent)) {
        el.classList.add('layermint-hidden');
      }
    } catch (_error) {}
  });
  window.layermint_revert = function(){
    document.querySelectorAll('.layermint-hidden').forEach(function(node){
      try { node.classList.remove('layermint-hidden'); } catch (_error) {}
    });
  };
})();`,
    css: `.layermint-hidden { display: none !important; }`,
    revert: `window.layermint_revert && window.layermint_revert();`,
    explanation: `Fallback preview generated for instruction: "${instruction}".`,
  };
}

function extractJson(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return null;
}

function normalizePayload(candidate: unknown, instruction: string): RulePayload {
  if (!candidate || typeof candidate !== 'object') {
    return fallbackPayload(instruction);
  }

  const payload = candidate as Record<string, unknown>;
  const normalized: RulePayload = {
    js: typeof payload.js === 'string' ? payload.js.slice(0, 15000) : undefined,
    safe_js: typeof payload.safe_js === 'string' ? payload.safe_js.slice(0, 15000) : undefined,
    css: typeof payload.css === 'string' ? payload.css.slice(0, 12000) : undefined,
    revert: typeof payload.revert === 'string' ? payload.revert.slice(0, 12000) : undefined,
    explanation:
      typeof payload.explanation === 'string' && payload.explanation.trim()
        ? payload.explanation.slice(0, 1200)
        : `Preview ready for "${instruction}".`,
  };

  if (!normalized.js && !normalized.safe_js && !normalized.css) {
    return fallbackPayload(instruction);
  }

  return normalized;
}

async function callClaudeModel(domain: string, instruction: string) {
  const apiKey = readEnv('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return null;
  }

  const baseUrl = (readEnv('ANTHROPIC_BASE_URL') || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
  const model = readEnv('ANTHROPIC_MODEL') || 'claude-sonnet-4-6';
  const anthropicVersion = readEnv('ANTHROPIC_VERSION') || '2023-06-01';
  const provider = 'anthropic';

  const systemPrompt = `You are Layermint, an AI that generates browser-safe UI modification payloads.
Return JSON only with keys: js, safe_js, css, revert, explanation.
Rules:
- Scope everything to the current domain.
- No external network calls.
- No localStorage, cookies, sessionStorage, IndexedDB, or credential access.
- Prefer CSS when possible.
- Any JS must be minimal, wrapped in an IIFE, and expose undo logic through window.layermint_revert.
- Keep selectors defensive and reversible.
Domain: ${domain}
Instruction: ${instruction}`;

  const response = await fetch(`${baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': anthropicVersion,
    },
    body: JSON.stringify({
      model,
      temperature: 0.15,
      max_tokens: 1400,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Generate the preview payload now.

Return only valid JSON with keys: js, safe_js, css, revert, explanation.
If a field is not needed, use an empty string.
Do not wrap the JSON in markdown fences.`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Provider returned ${response.status}`);
  }

  const data = await response.json();
  const content = Array.isArray(data?.content)
    ? data.content
        .filter((block: unknown) => block && typeof block === 'object' && (block as { type?: string }).type === 'text')
        .map((block: unknown) => (block as { text?: string }).text || '')
        .join('\n')
    : undefined;

  return {
    content,
    meta: {
      source: 'provider',
      provider,
      model,
    } satisfies ProviderMeta,
  };
}

export default async function handler(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== 'POST') {
    return jsonResponse(405, {
      success: false,
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' },
    });
  }

  const requestId = crypto.randomUUID();

  try {
    const body = await request.json();
    const domain = sanitizeText(body?.domain, MAX_DOMAIN_LENGTH).toLowerCase();
    const instruction = sanitizeText(body?.instruction, MAX_INSTRUCTION_LENGTH);
    const url = sanitizeText(body?.url, 1000);

    if (!domain || !instruction) {
      return jsonResponse(400, {
        success: false,
        error: { code: 'INVALID_INPUT', message: 'Missing domain or instruction.' },
        requestId,
      });
    }

    if (!isValidDomain(domain)) {
      return jsonResponse(400, {
        success: false,
        error: { code: 'INVALID_DOMAIN', message: 'The provided domain is not valid.' },
        requestId,
      });
    }

    if (isBlockedTarget(domain, url)) {
      logEvent('blocked-target', { requestId, domain, url });
      return jsonResponse(403, {
        success: false,
        error: { code: 'UNSAFE_DOMAIN_BLOCKED', message: 'This target is blocked for safety.' },
        requestId,
      });
    }

    try {
      const modelOutput = await callClaudeModel(domain, instruction);
      if (modelOutput?.content) {
        const jsonText = extractJson(modelOutput.content);
        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          const payload = normalizePayload(parsed, instruction);
          logEvent('provider-success', {
            requestId,
            domain,
            provider: modelOutput.meta.provider,
            model: modelOutput.meta.model,
          });
          return jsonResponse(200, {
            success: true,
            data: payload,
            meta: modelOutput.meta,
            requestId,
          });
        }
      }
    } catch (providerError) {
      logEvent('provider-fallback', {
        requestId,
        domain,
        message: providerError instanceof Error ? providerError.message : String(providerError),
      });
    }

    const payload = fallbackPayload(instruction);
    logEvent('fallback-success', { requestId, domain });
    return jsonResponse(200, {
      success: true,
      data: payload,
      meta: {
        source: 'fallback',
        provider: 'local-fallback',
        model: 'fallback-preset',
      } satisfies ProviderMeta,
      requestId,
    });
  } catch (error) {
    logEvent('handler-failed', {
      requestId,
      message: error instanceof Error ? error.message : String(error),
    });
    return jsonResponse(500, {
      success: false,
      error: { code: 'GENERATION_FAILED', message: 'Preview generation failed.' },
      requestId,
    });
  }
}

