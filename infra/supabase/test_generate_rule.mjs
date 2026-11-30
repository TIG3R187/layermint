// Local harness: exercises the SAME prompt + schema the edge function uses,
// against the real Anthropic API, without needing Deno or the Supabase CLI.
// Run:  node infra/supabase/test_generate_rule.mjs
//       node infra/supabase/test_generate_rule.mjs "make the sidebar narrower"
import fs from 'node:fs';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');

function loadEnv(file) {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs.readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );
}

const env = { ...loadEnv(path.join(repoRoot, '.env')), ...process.env };
const apiKey = env.ANTHROPIC_API_KEY;

if (!apiKey || apiKey.startsWith('your-')) {
  console.error('\n  ANTHROPIC_API_KEY is missing or still a placeholder in the root .env.');
  console.error('  Add your real key there (it is gitignored) to run this harness.\n');
  process.exit(1);
}

const RuleSchema = z.object({
  css: z.string().describe('Scoped CSS implementing the change. Preferred. Empty string only if CSS genuinely cannot express it.'),
  js: z.string().describe('Minimal IIFE, ONLY if CSS cannot do it. Must set window.layermint_revert to a function that fully undoes it. Empty string otherwise.'),
  revert: z.string().describe('Statement that triggers the undo, e.g. window.layermint_revert && window.layermint_revert(). Empty string if css-only.'),
  explanation: z.string().describe('One or two plain-English sentences describing what changed and what the user will see.'),
});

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

const client = new Anthropic({ apiKey });
const model = env.ANTHROPIC_MODEL && !env.ANTHROPIC_MODEL.startsWith('your-')
  ? env.ANTHROPIC_MODEL
  : 'claude-opus-5';

const cases = process.argv[2]
  ? [{ domain: 'example.com', instruction: process.argv[2] }]
  : [
      { domain: 'news.ycombinator.com', instruction: 'Make the text bigger and add more spacing between rows so it is easier to read' },
      { domain: 'app.slack.com', instruction: 'Hide emoji reactions on messages' },
      { domain: 'github.com', instruction: 'Widen the code view to use the full window width' },
      { domain: 'en.wikipedia.org', instruction: 'Dark mode with comfortable reading width' },
    ];

console.log(`\nModel: ${model}\n${'='.repeat(72)}`);

let pass = 0;
for (const testCase of cases) {
  const startedAt = Date.now();
  try {
    const response = await client.messages.parse({
      model,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      output_config: { effort: 'medium', format: zodOutputFormat(RuleSchema, 'layermint_rule') },
      messages: [{ role: 'user', content: `Domain: ${testCase.domain}\nInstruction: ${testCase.instruction}` }],
    });

    const out = response.parsed_output;
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);

    if (!out) {
      console.log(`\nFAIL  ${testCase.domain} — no parsed_output (stop_reason: ${response.stop_reason})`);
      continue;
    }

    const cssOnly = out.css.trim() && !out.js.trim();
    console.log(`\nPASS  ${testCase.domain}  (${elapsed}s, ${response.usage.output_tokens} out-tokens, ${cssOnly ? 'CSS-only' : 'uses JS'})`);
    console.log(`      "${testCase.instruction}"`);
    console.log(`      ${out.explanation}`);
    console.log(`      --- css (${out.css.length} chars) ---`);
    console.log(out.css.split('\n').slice(0, 12).map((l) => '      ' + l).join('\n'));
    if (out.js.trim()) {
      console.log(`      --- js (${out.js.length} chars) ---`);
      console.log(out.js.split('\n').slice(0, 10).map((l) => '      ' + l).join('\n'));
    }
    pass++;
  } catch (error) {
    console.log(`\nFAIL  ${testCase.domain} — ${error.message}`);
  }
}

console.log(`\n${'='.repeat(72)}\n${pass}/${cases.length} passed\n`);
process.exit(pass === cases.length ? 0 : 1);
