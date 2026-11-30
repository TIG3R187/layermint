# Layermint — Path to Revenue

Working checklist. Ordered by what unblocks income, not by category.
Status: `[ ]` todo · `[~]` in progress · `[x]` done

---

## P0 — Make the product actually work, and make it cost-safe

Nothing can earn money until the generator runs in production and can't be drained by strangers.

- [x] **P0-1 · The edge function has no server entrypoint.**
      `infra/supabase/functions/generate-rule/index.ts` ends with `export default async function handler(request)`
      and never calls `Deno.serve(...)`. The production AI path is dead — only the localhost dev server works.
- [~] **P0-2 · The generator is unauthenticated and unmetered.** (auth header plumbed; per-user metering still open)
      No auth check, no rate limit, no user identity. Anyone with the URL spends the Anthropic budget forever.
      The `api_keys` and `rate_limits` tables exist but nothing reads them.
- [x] **P0-3 · Stale model config.** `ANTHROPIC_MODEL=claude-sonnet-4-6` should be `claude-opus-5`.
      `temperature: 0.15` is rejected outright by the 5-family models — remove it.
- [x] **P0-4 · JSON is scraped from prose.** `extractJson()` regexes the model output for `{...}` or ``` fences.
      Replace with structured outputs (`output_config.format`) so the shape is guaranteed.
- [x] **P0-5 · Use the official Anthropic SDK** instead of raw `fetch` against `/v1/messages`.
- [x] **P0-6 · The AI fallback is a product hazard.** When Anthropic fails, `fallbackPayload()` returns a canned rule
      that hides *every element containing non-ASCII text*, regardless of what was asked. To a user that is just a
      broken page. Surface a real error instead.
- [ ] **P0-7 · Restore the Supabase project** and verify the schema survived. If not, re-run `001_init.sql`
      then `002_app_bootstrap.sql` — both migrations are in the repo, so data loss is recoverable.

## P1 — Identity and entitlements (the free/paid boundary)

- [ ] **P1-1 · The extension never authenticates.** It has no idea who the user is and never talks to Supabase.
      Add a Supabase session to the extension and pass the JWT to the generator.
- [ ] **P1-2 · Add a `subscriptions` table** — user_id, provider, provider_customer_id, plan, status, current_period_end.
- [ ] **P1-3 · Add an entitlements check** — one function both apps call. Right now nothing anywhere
      distinguishes a paying user from a free one.
- [ ] **P1-4 · Enforce the advertised free limits.** "5 active site workspaces" is marketing copy in
      `layermint-web/lib/site-data.ts`; it is not enforced anywhere in code.
- [ ] **P1-5 · Meter generation per user per period** — this is the metered resource, so it's the natural paywall.

## P2 — Billing provider

- [ ] **P2-1 · Decide the target market** (global USD vs Nigerian NGN) — this decides the provider, not the code.
- [ ] **P2-2 · Confirm the provider will pay out to a Nigerian founder** before writing any integration.
- [ ] **P2-3 · Build the webhook handler provider-agnostically** so swapping providers is a day, not a rewrite.
      "Upgrade To Pro" is currently a bare `NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL` link with no webhook,
      no subscription record, and no entitlement effect.
- [ ] **P2-4 · Handle the lifecycle**, not just checkout: renewal, failed payment, cancellation, refund.

## P3 — Chrome Web Store submission blockers

- [ ] **P3-1 · Remote code execution.** `src/lib/preview.ts` takes model-generated JS from a remote server and
      injects it as a `<script>` into the page's main world. MV3 policy prohibits executing remotely-hosted code.
      This needs a design answer before submission — a CSS-only tier, a constrained DSL the extension interprets,
      or bundled client-side validation. Not a small patch.
- [ ] **P3-2 · The system prompt is not a security control.** It tells the model "no cookies, no localStorage,
      no network" but nothing enforces any of it. Needs real validation on the payload.
- [ ] **P3-3 · Prepare store assets** — 128px icon, screenshots, privacy policy URL, support URL,
      and a written justification for `<all_urls>`.

## P4 — Cloud sync (the actual Pro feature)

- [ ] **P4-1 · Cloud sync does not exist.** Rules live only in `chrome.storage.local`. It is the Pro headline feature.
- [ ] **P4-2 · `RuleEditor.tsx` saves only name/domain/description** — never the js/css. Dashboard rules are
      metadata-only shells with no connection to what the extension actually runs.
- [ ] **P4-3 · `rule_versions` is never written to.** The version-history table exists and is completely unused.
- [ ] **P4-4 · No extension → cloud path.** Saving a rule in the extension writes nothing to Supabase.

## P5 — Repo hygiene

- [ ] **P5-1 · Remove the duplicate nested `layermint-extension/layermint-extension/` folder.**
- [ ] **P5-2 · Root `workspaces` lists `infra`**, which has no `package.json`. The real package is `infra/supabase`.
- [ ] **P5-3 · Two lockfiles.** Both `pnpm-lock.yaml` and `package-lock.json` at root, while CI runs `npm ci`.
      Pick one package manager.
- [ ] **P5-4 · Delete dead code.** `layermint-web/lib/aiClient.ts` points at `/api/generate-rule`, a route
      that does not exist.
- [ ] **P5-5 · Fix stale README links.** Extension README links reference the old project path `Documents/Weaver/`.
- [ ] **P5-6 · Remove personal contact details from committed files.** A real email and WhatsApp number are in
      `infra/supabase/README.md` and `layermint-web/README.md`.
- [ ] **P5-7 · Add a root `README.md`.** There isn't one.
