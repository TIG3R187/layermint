Layermint — Frontend scaffold
===========================

This folder contains a Next.js app with a premium Tailwind-based UI scaffold.

Quick start (from repository root):

```bash
cd layermint-web
# Install dependencies (pnpm recommended, npm/yarn also work)
pnpm install
pnpm dev
```

Notes:
- Tailwind is configured via `tailwind.config.js` and `postcss.config.js`.
- Global tokens are in `styles/globals.css` — adjust colors/variables there.
- Entry points: `app/layout.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`.
Next steps I can take for the frontend:
- Add polished design system tokens and a CSS variables extractor.
- Add Storybook or component playground for visual review.
- Implement auth flows and billing UI wiring.

PNPM setup (recommended) and npm fallback
----------------------------------------

We use `pnpm` in this repo but `npm` works as a fallback. Choose one of the options below.

1) Preferred: enable Corepack (Node >= 16.10+) and activate `pnpm`

```powershell
# verify Node
node -v

# enable Corepack (bundled with Node 16.10+)
corepack enable
corepack prepare pnpm@latest --activate

# verify pnpm
pnpm -v

# install and run locally
cd layermint-web
pnpm install
pnpm dev
```

2) If Corepack is not available: install `pnpm` globally via `npm`

```powershell
npm install -g pnpm
# then reopen your terminal (so pnpm is on PATH)
pnpm -v
cd layermint-web
pnpm install
pnpm dev
```

3) Quick fallback: use `npm` (works everywhere)

```powershell
cd layermint-web
npm install
npm run dev
```

Windows notes:
- If you hit permission errors when installing globally, run PowerShell as Administrator.
- After installing global tools, restart the terminal so the new binaries are available.

If you want, I can update CI/workflow docs to prefer `pnpm` or automatically fall back to `npm` when `pnpm` is not present.


