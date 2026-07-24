Supabase setup for Layermint
=========================

This guide shows the production-safe order for bringing Layermint online with Supabase: schema, auth bootstrap, hosted function, and environment variables.

1) Create a Supabase project
----------------------------
- Go to https://app.supabase.com and sign in.
- Click "New Project" and follow the prompts. Note the Project URL (e.g. `https://xyz.supabase.co`) and the Project Ref (used by CLI).

2) Apply the SQL migrations
---------------------------
Run both SQL files in order. `001_init.sql` creates the base tables. `002_app_bootstrap.sql` makes the schema match the current dashboard and auth flow by:

- auto-creating `public.profiles` rows from `auth.users`
- generating `rules.slug` automatically
- filling `rules.creator_id` from the authenticated user where possible
- enabling and tightening RLS for the current app tables

Dashboard method (recommended for first run):

- In your Supabase project, open "SQL Editor" → "New Query".
- Open the file `infra/supabase/001_init.sql` from this repo and paste its contents into the editor.
- Run the query.
- Open the file `infra/supabase/002_app_bootstrap.sql` and run that immediately after `001_init.sql`.

CLI method:

```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
psql <your-db-connection> -f infra/supabase/001_init.sql
psql <your-db-connection> -f infra/supabase/002_app_bootstrap.sql
```

3) Deploy the `generate-rule` function
-------------------------------------
You can deploy the function using the Supabase dashboard or the Supabase CLI.

Dashboard method:

- In your Supabase project, go to "Functions" → "Create a New Function".
- Choose TypeScript and paste the contents of `infra/supabase/functions/generate-rule/index.ts`.
- Deploy the function and note its public URL (e.g. `https://<project>.functions.supabase.co/generate-rule`).

CLI method:

```bash
supabase functions deploy generate-rule --project-ref <your-project-ref> --no-verify
# To test locally:
supabase functions serve generate-rule
```

4) Add environment variables to your web app
------------------------------------------
- Copy the examples from:

- `/.env.example`
- `/layermint-web/.env.example`
- `/infra/supabase/.env.example`
- `/layermint-extension/.env.example`

- Set the following environment variables for the web app host (e.g. Vercel or local `layermint-web/.env.local`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon_key>
NEXT_PUBLIC_GENERATE_RULE_URL=https://<project>.functions.supabase.co/generate-rule
NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL=https://<your-store>.lemonsqueezy.com/buy/<product>
NEXT_PUBLIC_FOUNDER_EMAIL=TIG3R187@outlook.com
NEXT_PUBLIC_FOUNDER_CONTACT_URL=mailto:TIG3R187@outlook.com?subject=Layermint%20Teams
NEXT_PUBLIC_FOUNDER_WHATSAPP_URL=https://wa.me/2349038180917
```

- The `generate-rule` function accepts:

```bash
# Anthropic Claude
ANTHROPIC_API_KEY=<secret>
ANTHROPIC_BASE_URL=https://api.anthropic.com/v1
ANTHROPIC_MODEL=claude-sonnet-4-6
ANTHROPIC_VERSION=2023-06-01
```

- Reserve `SUPABASE_SERVICE_ROLE_KEY` for server-side code only. Never expose it to the client.

5) Update the extension default function URL
-------------------------------------------
- The extension can keep using its local default in development.
- For production or shared testing, either:
  - update `DEFAULT_GENERATE_RULE_URL` in `layermint-extension/src/entrypoints/background.ts`, or
  - set `chrome.storage.local.generateRuleUrl` at runtime from an options page later

6) Test the function
---------------------
Use curl to test the function quickly:

```bash
curl -X POST '<YOUR_FUNCTION_URL>' \
  -H 'Content-Type: application/json' \
  -d '{"domain":"example.com","instruction":"Hide emoji reactions"}'
```

Expected: JSON with keys `js`, `css`, `revert`, and `explanation` (the function returns a canned example when no AI key is configured).

7) Notes on security
--------------------
- Avoid embedding service role keys in client-side code. Use Supabase Functions or your own server to hold secrets.
- `002_app_bootstrap.sql` already adds the baseline RLS needed for the current app.
- Team/org tables are scaffolded, but the actively used hosted flow today is: `auth.users` → `profiles` → `rules`.

Production checklist
--------------------

1. Create the Supabase project.
2. Run `001_init.sql`.
3. Run `002_app_bootstrap.sql`.
4. Deploy `functions/generate-rule/index.ts`.
5. Add AI provider secrets to the function environment.
6. Add the public `NEXT_PUBLIC_*` vars to the web host.
7. Sign up once in the web dashboard and confirm a `profiles` row appears.
8. Create a rule from the dashboard and confirm it writes into `public.rules`.

If you want, I can deploy the function for you (requires access to your Supabase project or CLI logged-in environment) or produce an API proxy in the Next.js app that calls the Supabase Function using server-side keys.

