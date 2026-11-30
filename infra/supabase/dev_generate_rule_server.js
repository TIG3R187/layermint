// Local generator for development.
//
// If ANTHROPIC_API_KEY is present (root .env or process env) this calls the REAL
// Anthropic API using the exact prompt + schema the deployed edge function uses,
// so you can test the full extension flow on real websites without deploying.
//
// If no key is present it serves a deterministic canned payload instead, which is
// what CI and the puppeteer e2e test rely on.
const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 8787;

function loadEnv(file) {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs.readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );
}

const env = { ...loadEnv(path.resolve(__dirname, '..', '..', '.env')), ...process.env };
const apiKey = env.ANTHROPIC_API_KEY && !env.ANTHROPIC_API_KEY.startsWith('your-') ? env.ANTHROPIC_API_KEY : null;
const model = env.ANTHROPIC_MODEL && !env.ANTHROPIC_MODEL.startsWith('your-') ? env.ANTHROPIC_MODEL : 'claude-opus-5';

const blockedPatterns = [
  /\/(checkout|payment|cart|order|billing|invoice)(\/|$)/i,
  /\/(login|sign-in|signin|sign-up|signup|auth|password|reset)(\/|$)/i,
  /(paypal|stripe|wise|bankofamerica|chase|wellsfargo|discover)\./i,
];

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

const cannedPayload = {
  css: '.layermint-hidden { display: none !important; }',
  js: `(function(){
  document.querySelectorAll('body *').forEach(function(el){
    try{
      if (el && el.textContent && /[^\x00-\x7F]/.test(el.textContent)){
        el.classList.add('layermint-hidden');
      }
    }catch(e){}
  });
  window.layermint_revert = function(){
    document.querySelectorAll('.layermint-hidden').forEach(function(e){ try{ e.classList.remove('layermint-hidden'); }catch(_){} });
  };
})();`,
  revert: 'window.layermint_revert && window.layermint_revert();',
  explanation: 'Canned offline payload (no ANTHROPIC_API_KEY configured).',
};

let generateWithClaude = null;
if (apiKey) {
  const Anthropic = require('@anthropic-ai/sdk');
  const { zodOutputFormat } = require('@anthropic-ai/sdk/helpers/zod');
  const { z } = require('zod');

  const RuleSchema = z.object({
    css: z.string().describe('Scoped CSS implementing the change. Preferred. Empty string only if CSS genuinely cannot express it.'),
    js: z.string().describe('Minimal IIFE, ONLY if CSS cannot do it. Must set window.layermint_revert to a function that fully undoes it. Empty string otherwise.'),
    revert: z.string().describe('Statement that triggers the undo, e.g. window.layermint_revert && window.layermint_revert(). Empty string if css-only.'),
    explanation: z.string().describe('One or two plain-English sentences describing what changed and what the user will see.'),
  });

  const client = new Anthropic({ apiKey });

  generateWithClaude = async (domain, instruction) => {
    const response = await client.messages.parse({
      model,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      output_config: { effort: 'medium', format: zodOutputFormat(RuleSchema, 'layermint_rule') },
      messages: [{ role: 'user', content: `Domain: ${domain}\nInstruction: ${instruction}` }],
    });
    if (!response.parsed_output) {
      throw new Error(`Model returned no parsed output (stop_reason: ${response.stop_reason})`);
    }
    return { payload: response.parsed_output, usage: response.usage };
  };
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'content-type,authorization,apikey',
  'Content-Type': 'application/json',
};

function send(res, status, body) {
  res.writeHead(status, CORS);
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  let raw = '';
  req.on('data', (chunk) => { raw += chunk; });
  req.on('end', async () => {
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch (_) {}

    const domain = String(body.domain || '').toLowerCase().trim();
    const instruction = String(body.instruction || '').trim();
    const url = String(body.url || '');

    if (!domain || !instruction) {
      return send(res, 400, { success: false, error: { code: 'INVALID_INPUT', message: 'Missing domain or instruction.' } });
    }

    if (blockedPatterns.some((p) => p.test(`${domain}${url}`))) {
      console.log(`[blocked] ${domain}`);
      return send(res, 403, { success: false, error: { code: 'UNSAFE_DOMAIN_BLOCKED', message: 'This target is blocked for safety.' } });
    }

    if (!generateWithClaude) {
      console.log(`[canned] ${domain} :: ${instruction}`);
      return send(res, 200, {
        success: true,
        data: cannedPayload,
        meta: { source: 'fallback', provider: 'local-canned', model: 'none' },
      });
    }

    const startedAt = Date.now();
    try {
      const { payload, usage } = await generateWithClaude(domain, instruction);
      const elapsed = Date.now() - startedAt;
      const mode = payload.css.trim() && !payload.js.trim() ? 'CSS-only' : 'CSS+JS';
      console.log(`[ok] ${domain} :: "${instruction}" -> ${mode}, ${elapsed}ms, ${usage.output_tokens} out-tokens`);
      send(res, 200, {
        success: true,
        data: payload,
        meta: { source: 'provider', provider: 'anthropic', model },
      });
    } catch (error) {
      console.error(`[fail] ${domain} :: ${error.message}`);
      send(res, 502, { success: false, error: { code: 'GENERATION_FAILED', message: error.message } });
    }
  });
});

server.listen(port, () => {
  console.log(`\nLayermint dev generator on http://127.0.0.1:${port}/generate-rule`);
  console.log(apiKey ? `Mode: LIVE (${model})` : 'Mode: CANNED (no ANTHROPIC_API_KEY found in root .env)');
  console.log('');
});
