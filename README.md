<div align="center">

<img src="docs/media/layermint-logo.png" alt="LayerMint logo" width="180" />

# LayerMint

**A fresh layer of possibility.**

**An open-source UI redesign workbench. A calmer reading studio. A hands-on CSS playground.**

Bring a page. Follow an idea. See what grows.

[![Release checks](https://github.com/TIG3R187/layermint/actions/workflows/pages.yml/badge.svg)](https://github.com/TIG3R187/layermint/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-CEFA98?style=flat-square&labelColor=202A1C)](LICENSE)
![Local first](https://img.shields.io/badge/local-first-CEFA98?style=flat-square&labelColor=202A1C)
![No database](https://img.shields.io/badge/database-not_required-CEFA98?style=flat-square&labelColor=202A1C)

### [Open the interactive demo](https://tig3r187.github.io/layermint/#studio) · [How it works](https://tig3r187.github.io/layermint/#guide) · [Install locally](#installation)

The demo is published through the included, verified-build GitHub Actions workflow. See [deployment setup](docs/DEPLOYMENT.md) to host your own fork.

</div>

---

## A small change. A whole new feeling.

LayerMint lets you explore the appearance of a static page without losing your starting point. Import HTML and CSS, select an element, try a change, compare versions, and export the result. Keep what works. Undo what doesn’t.

The default demo runs entirely in your browser. **No sign-up, subscription, database, extension, or API key is required.** An optional local generator supports open-ended AI instructions using your own Anthropic account.

<div align="center">

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/workbench.png" />
  <img src="docs/media/walkthrough.gif" alt="Recorded LayerMint walkthrough: redesign the sample page, compare versions, improve readability, inspect CSS, resize the preview, and export." width="100%" />
</picture>

*Recorded from the actual workbench with built-in recipes. [View a still image](docs/media/workbench.png).*

</div>

## Find your way in

| Mode | What you can do | Try this |
| --- | --- | --- |
| **Redesign** — the main workspace | Explore typography, colours, spacing, and layout | “Give this page an editorial look” |
| **Readability** | Increase text size, improve spacing, quiet decorative content | “Make the text bigger and easier to read” |
| **Learn CSS** | See an explanation and the CSS behind every change; write your own rules | “Show how clamp makes typography responsive” |

All three share the same canvas, project library, and history. Readability presets are design aids, **not a certified accessibility audit**.

<details>
<summary><strong>Redesign: follow a “what if”</strong></summary>

Start with the Fieldnotes sample or import your own static page. Select an element for a narrower target. Try an editorial look, a midnight palette, or a more spacious layout. Inspect the proposed CSS before committing it. Some structural demo recipes use the sample’s class names; use custom CSS or local AI for a different page structure.

</details>

<details>
<summary><strong>Readability: give the content room</strong></summary>

Explore larger paragraph text, generous line-height, stronger text colours, and quieter layouts. Resize the preview to check how those decisions behave. Always evaluate real foreground/background combinations and content before making accessibility claims.

</details>

<details>
<summary><strong>Learn CSS: connect the rule to the result</strong></summary>

Built-in lessons explain fluid typography with `clamp()`, responsive card grids with `auto-fit` and `minmax()`, and organic shapes with `border-radius`. Open the CSS inspector, edit a rule, preview it, and see the result immediately.

</details>

## Your first five minutes

1. Open the [workbench demo](https://tig3r187.github.io/layermint/#studio).
2. Choose a mode and try one of its demo recipes.
3. Click **Compare** to see the original and your version side by side.
4. Switch between **Desktop**, **Tablet**, and **Mobile**. The iframe uses the actual selected viewport width.
5. Open **Changes** for the explanation or **CSS** for the implementation.
6. Choose **Keep change** or **Discard preview**. Saved changes support undo and redo.
7. Open **Export project** to download your page or a complete editable backup.

**Demo mode is honest about its limits.** It maps common text, spacing, dark-palette, and responsive-grid requests to curated recipes. It does not pretend to be a model or make hidden provider calls. Use the optional local AI engine for other instructions.

## Installation

### Requirements

- [Node.js](https://nodejs.org/) **24 or newer**, with npm.
- A modern browser with local storage, iframe sandboxing, and `ResizeObserver` support.
- Internet access for the initial dependency install. The built demo does not need a provider connection.

```sh
git clone https://github.com/TIG3R187/layermint.git
cd layermint
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. Choose **Workspace** to start editing.

<details>
<summary><strong>Build and preview the release</strong></summary>

```sh
npm run check
npm run preview
```

Open **http://127.0.0.1:4173**. The static website is built into `layermint-web/dist/`. Serve it over HTTP; opening the application’s built `index.html` directly from disk is not supported. Exported standalone HTML files can be opened directly.

</details>

<details>
<summary><strong>Available commands</strong></summary>

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the static app’s local development server |
| `npm run dev:ai` | Start the optional loopback-only AI generator |
| `npm run type-check` | Check active TypeScript source |
| `npm test` | Run core and local-generator tests; no provider calls |
| `npm run build` | Type-check and build the static website |
| `npm run check` | Type-check, unit tests, and production build |
| `npm run preview` | Serve the production build locally |
| `npm run test:e2e` | Run Chromium browser tests |
| `npm run demo:record` | Record real UI screenshots and the README GIF |
| `npm run format` | Format the active source without changing historical files |

</details>

## Optional local AI

The default demo needs none of this setup. AI requests use your own provider account and may incur charges.

1. Copy the environment example to `.env` in the repository root.

   ```sh
   cp .env.example .env
   ```

   In Windows PowerShell, use `Copy-Item .env.example .env` instead. If you already have a `.env`, update its relevant values without overwriting other secrets.

2. Add your key locally:

   ```dotenv
   ANTHROPIC_API_KEY=your-anthropic-api-key
   ANTHROPIC_MODEL=claude-sonnet-5-5
   PORT=8787
   ```

   Model access depends on your Anthropic account. `ANTHROPIC_MODEL` can select another compatible Messages API model with tool use. Verify availability with your provider if it returns an error.

3. Keep `npm run dev` running. In another terminal:

   ```sh
   npm run dev:ai
   ```

4. In the workbench, open **Demo mode → Connect local server**.
5. Review the shared context and enable the permission checkbox.
6. Describe a change. The result still passes CSS validation and remains a preview until you keep it.

**Keys stay on the local server.** Do not put them in frontend code, `VITE_*` variables, GitHub Pages settings, or public issues. The generator binds to `127.0.0.1` and applies origin checks, size limits, concurrency limits, and in-memory request budgets. It is a personal local service, not a public API.

Your instruction, bounded current CSS, and sanitized page/selected-element structure are sent to Anthropic. Context redaction is heuristic, so review sensitive content yourself. Read the [security and privacy boundary](SECURITY.md).

Run both the app and generator locally for the simplest setup. Connecting the hosted demo to a local server may require browser local-network permissions and an explicit origin allowlist entry.

## Bring a page, keep your work

### Supported imports

- HTML files under **150 KB**, or pasted HTML with optional CSS.
- Embedded and inline styles when accepted by the CSS validator.
- LayerMint JSON backups under **3.5 MB**.

Scripts, forms, event handlers, remote images, external fonts/stylesheets, embedded applications, and unsupported CSS are excluded. Supported markup is assigned stable element IDs for targeting. The preview is intentionally static; links and buttons do not navigate.

LayerMint does not import an entire React app, sign into a website, or edit arbitrary live domains. It is a workbench for page appearance and CSS.

### Saving and versions

- Projects autosave to this browser’s local storage after changes are kept.
- The local library holds up to **8 projects**, with **30 snapshots per project**.
- Undo, redo, and History move between saved snapshots.
- Keeping a new layer from an older snapshot replaces the later branch.
- When history reaches its limit, the oldest snapshots are folded into the baseline.
- A storage error leaves current work in memory and displays an export warning.
- No account, database, telemetry, or cloud sync is involved. Clearing browser data can delete projects.

### Export formats

| Export | Contents | Use it for |
| --- | --- | --- |
| **HTML + CSS bundle** | ZIP with `index.html`, `styles.css`, a project backup, and notes | Hand off or host the finished static page |
| **Single HTML file** | Sanitized markup and embedded styles | Open and share a self-contained page |
| **LayerMint project backup** | Source, snapshots, cursor, and metadata | Move to another browser or keep editing later |

Exported pages contain no LayerMint editor runtime. Restore a JSON backup through **Import a page → Open a file** or **My projects → Restore backup**.

## How it works

```mermaid
flowchart LR
  A[Import HTML + CSS] --> B[Sanitize and validate]
  B --> C[Select and explore]
  C --> D[Demo recipe / custom CSS / local AI]
  D --> E[Isolated preview]
  E --> F[Compare and learn]
  F --> G{Keep it?}
  G -->|Yes| H[Local snapshot]
  G -->|No| C
  H --> I[HTML / CSS / project export]
```

The active app uses **React + TypeScript + Vite**, **DOMPurify**, **CSS Tree**, and browser-local storage. The optional generator is a small Node HTTP server. See the [architecture guide](docs/ARCHITECTURE.md) for the state model, message boundary, and API contract.

<details>
<summary><strong>Preview safety at a glance</strong></summary>

- Imported active content and resource attributes are removed.
- CSS is parsed before display and before accepting AI output.
- Network-loading CSS, executable constructs, unsupported at-rules, and CSS escapes are rejected.
- The preview has an opaque origin: `sandbox="allow-scripts"` without `allow-same-origin`.
- A restrictive CSP permits only the bundled, nonce-authorized selection bridge.
- Selection messages must come from the expected frame and match its token.
- Generated JavaScript is never accepted.

These are risk-reduction controls, not a guarantee that every untrusted document is safe. See [SECURITY.md](SECURITY.md).

</details>

## GitHub Pages & Actions

The included workflow validates the release and publishes the complete demo as a static site.

1. Push this source to your public GitHub repository.
2. In **Settings → Pages**, select **GitHub Actions** as the source.
3. Push to `main` or manually run **Release checks and GitHub Pages**.
4. Open the deployment URL shown by the workflow.

Pull requests run checks without deploying. The generator and API keys are never part of the Pages artifact. Relative assets and hash navigation support the `/layermint/` project path without server rewrites.

See the [deployment guide](docs/DEPLOYMENT.md) for setup, release assets, custom paths, and troubleshooting. GitHub sanitizes README content; the real CSS animations and interactive controls live on the Pages site. This README uses pre-rendered GIFs, expandable sections, diagrams, and links.

## Checks and reproducible media

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run demo:record
```

Tests cover import sanitization, CSS restrictions, context redaction, undo/redo and branching, backup restoration, static exports, local-server limits, responsive previews, mobile layout, and genuine element selection. Provider responses are mocked; CI never needs an API key.

The first public release passed 24 unit/generator tests and five Chromium tests on GitHub Actions. See [release validation](docs/RELEASE_VALIDATION.md) for the recorded checks and hosted verification.

The recording script uses the bundled example and writes `docs/media/workbench.png`, `landing.png`, and `walkthrough.gif`. Review generated assets before committing them.

## Project map

```text
layermint-web/src/       React workbench, guide, and landing page
packages/core/src/      Shared sanitization, CSS, history, and export logic
packages/generator/     Optional personal local AI server
tests/                  Unit and browser tests
scripts/                Reproducible demo recording
docs/                   Architecture, deployment, screenshots, and history
.github/                Validation, Pages deployment, and contribution templates
```

The original extension, Supabase code, and earlier Next.js scaffold are retained as **historical references**, outside the active build. They are not needed to install or use this release. The previous business roadmap is preserved in [docs/history](docs/history/REVENUE_ROADMAP.md).

## Help shape the next layer

Read [CONTRIBUTING.md](CONTRIBUTING.md), browse the [roadmap](ROADMAP.md), or open an issue with a concrete idea. A useful recipe, a better explanation, or a small accessibility improvement is a good place to start.

Licensed under [MIT](LICENSE). Your exported page content remains yours; respect licenses for anything you import.

<div align="center">

**Local first. Open by nature. Made for the curious.**

[Try LayerMint](https://tig3r187.github.io/layermint/#studio) · [Explore the source](https://github.com/TIG3R187/layermint) · [Report a bug](https://github.com/TIG3R187/layermint/issues/new/choose)

</div>
