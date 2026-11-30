import Anthropic from 'npm:@anthropic-ai/sdk@^0.120.0';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk@^0.120.0/helpers/zod';
import { z } from 'npm:zod@^4.4.3';

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization',
  'content-type': 'application/json',
};

const MAX_INSTRUCTION_LENGTH = 600;
const MAX_DOMAIN_LENGTH = 255;
const DEFAULT_MODEL = 'claude-opus-5';

const BLOCKED_PATTERNS = [
  /\/(checkout|payment|cart|order|billing|invoice)(\/|$)/i,
  /\/(login|sign-in|signin|sign-up|signup|auth|password|reset)(\/|$)/i,
  /(paypal|stripe|wise|bankofamerica|chase|wellsfargo|discover)\./i,
];

// Layermint is CSS-first by design: CSS is safer, reversible by simply removing
// the <style> node, and avoids the remotely-hosted-code problem that JS creates
// under Chrome MV3 policy. JS is a last resort, not the default.
const RuleSchema = z.object({
  css: z.string().describe('Scoped CSS implementing the change. Preferred. Empty string only if CSS genuinely cannot express it.'),
  js: z.string().describe('Minimal IIFE, ONLY if CSS cannot do it. Must set window.layermint_revert to a function that fully undoes it. Empty string otherwise.'),
  revert: z.string().describe('Statement that triggers the undo, e.g. window.layermint_revert && window.layermint_revert(). Empty string if css-only.'),
  explanation: z.string().describe('One or two plain-English sentences describing what changed and what the user will see.'),
});

function logEvent(event: string, meta: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ scope: 'generate-rule', event, ...meta }));
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function sanitizeText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function isValidDomain(domain: string) {
  return /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/i.test(domain);
}

function isBlockedTarget(domain: string, url?: string) {
  return BLOCKED_PATTERNS.some((pattern) => pattern.test(`${domain}${url || ''}`));
}

const SYSTEM_PROMPT = `You are Layermint. You rewrite the layout and appearance of a web page the user is currently looking at, based on a plain-English instruction.

Output rules:
- Strongly prefer CSS. CSS is safer and trivially reversible. Reach for JS only when the change is genuinely impossible in CSS (for example, reordering nodes or injecting new controls).
- Scope every selector as tightly as you can to the described domain and the described intent. Never write bare element selectors like "div" or "*" that would repaint the whole page.
- Use !important only where a site's own specificity would otherwise win.
- Never access cookies, localStorage, sessionStorage, IndexedDB, credentials, or any form field values.
- Never make network requests, and never inject external resources.
- Any JS must be a single IIFE that assigns window.layermint_revert to a function fully restoring the original state.
- Prefer changes that degrade gracefully: if a selector does not match, nothing should break.
- If the instruction is ambiguous, choose the most conservative reasonable interpretation and say so in the explanation.`;

async function generateRule(domain: string, instruction: string) {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured on this function.');
  }

  const client = new Anthropic({
    apiKey,
    baseURL: Deno.env.get('ANTHROPIC_BASE_URL') || undefined,
  });
  const model = Deno.env.get('ANTHROPIC_MODEL') || DEFAULT_MODEL;

  const response = await client.messages.parse({
    model,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    output_config: {
      effort: 'medium',
      format: zodOutputFormat(RuleSchema, 'layermint_rule'),
    },
    messages: [
      {
        role: 'user',
        content: `Domain: ${domain}\nInstruction: ${instruction}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') {
    throw new Error('The model declined to generate a change for this instruction.');
  }

  const parsed = response.parsed_output;
  if (!parsed) {
    throw new Error('The model returned a response that did not match the expected schema.');
  }

  if (!parsed.css.trim() && !parsed.js.trim()) {
    throw new Error('The model could not express this change as CSS or JS. Try rewording the instruction.');
  }

  return {
    payload: parsed,
    meta: { source: 'provider' as const, provider: 'anthropic', model },
  };
}

Deno.serve(async (request: Request) => {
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
      logEvent('blocked-target', { requestId, domain });
      return jsonResponse(403, {
        success: false,
        error: { code: 'UNSAFE_DOMAIN_BLOCKED', message: 'This target is blocked for safety.' },
        requestId,
      });
    }

    const startedAt = Date.now();
    const { payload, meta } = await generateRule(domain, instruction);
    logEvent('provider-success', { requestId, domain, model: meta.model, latencyMs: Date.now() - startedAt });

    return jsonResponse(200, { success: true, data: payload, meta, requestId });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logEvent('generation-failed', { requestId, message });

    // No silent fallback. A wrong-but-plausible page edit is worse than an honest failure.
    return jsonResponse(502, {
      success: false,
      error: { code: 'GENERATION_FAILED', message },
      requestId,
    });
  }
});
