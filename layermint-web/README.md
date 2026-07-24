Layermint web dashboard (dev)

Quick start:

```bash
npm install --prefix layermint-web
npm --prefix layermint-web run dev
```

Copy `layermint-web/.env.example` to `.env.local` and fill the values before running.

Optional billing/contact env vars:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_GENERATE_RULE_URL=https://your-project-ref.functions.supabase.co/generate-rule
NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL=https://your-store.lemonsqueezy.com/buy/...
NEXT_PUBLIC_FOUNDER_EMAIL=TIG3R187@outlook.com
NEXT_PUBLIC_FOUNDER_CONTACT_URL=mailto:TIG3R187@outlook.com?subject=Layermint%20Teams
NEXT_PUBLIC_FOUNDER_WHATSAPP_URL=https://wa.me/2349038180917
```

Notes:

- Every `NEXT_PUBLIC_*` variable is exposed to the browser, so only put public-safe values there.
- `SUPABASE_SERVICE_ROLE_KEY` belongs only in server environments for future server routes or webhooks.
- The dashboard uses Supabase auth plus the `rules` table. Run both `infra/supabase/001_init.sql` and `infra/supabase/002_app_bootstrap.sql` before testing the hosted flow.

Deployment
----------

Recommended target: Vercel.

Before deploying:

1. Confirm the production build passes locally.

```bash
npm --prefix layermint-web run build
```

2. Add these environment variables in your hosting provider:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_GENERATE_RULE_URL=...
NEXT_PUBLIC_LEMON_SQUEEZY_PRO_URL=...
NEXT_PUBLIC_FOUNDER_EMAIL=TIG3R187@outlook.com
NEXT_PUBLIC_FOUNDER_CONTACT_URL=mailto:TIG3R187@outlook.com?subject=Layermint%20Teams
NEXT_PUBLIC_FOUNDER_WHATSAPP_URL=https://wa.me/2349038180917
```

3. In Supabase Auth, add your production site URL and make sure the auth callback URL is allowed:

```text
https://your-domain.com/auth/callback
```

4. Redeploy after every env change.

Quick deploy note:

- If you want GitHub-based deployment, make sure this folder lives inside a real git repository before connecting it to Vercel.
- If you want same-day deployment without GitHub first, you can deploy directly from the local folder with the Vercel CLI.

