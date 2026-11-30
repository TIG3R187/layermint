# LayerMint roadmap

LayerMint 1.0 is a local-first UI redesign workbench, with readability and CSS learning modes. The public demo is a static GitHub Pages app. No database, subscription, or extension is required.

## Release scope

- [x] Consolidate the active npm workspace and pin dependencies.
- [x] Replace the active Next.js dashboard with a static React/Vite workbench.
- [x] Add Redesign, Readability, and Learn CSS modes.
- [x] Import HTML/CSS and normalize it into a sanitized project.
- [x] Select elements from an isolated preview and reconstruct bounded context.
- [x] Provide deterministic demo recipes with honest engine labels.
- [x] Add an optional local AI server with server-side keys and structured CSS output.
- [x] Validate CSS in both browser and local server.
- [x] Preview, compare, inspect CSS, undo, redo, and resize to actual device widths.
- [x] Store projects and version snapshots locally with storage-error handling.
- [x] Export standalone HTML, HTML/CSS ZIP bundles, and editable JSON backups.
- [x] Add landing page, usage guide, architecture, installation, contribution, and security docs.
- [x] Add GitHub Actions checks and a GitHub Pages deployment workflow.
- [ ] Enable GitHub Pages in the repository settings and confirm a successful public deployment.

## Next improvements

- [ ] Search and tag larger local libraries; evaluate IndexedDB if project sizes grow.
- [ ] Add more component-focused CSS lessons and import fixtures.
- [ ] Add measured contrast checks with clear scope and limitations.
- [ ] Improve source formatting and add richer property-level diffs.
- [ ] Expand automated accessibility and cross-browser coverage.
- [ ] Add optional local raster assets with explicit size and format limits.

## Outside this release

Cloud accounts, billing, team administration, automatic URL scraping, arbitrary JavaScript generation, and browser-extension distribution are outside the current scope. They should not return merely because the old prototype contained scaffolding for them.

The previous extension/SaaS roadmap is preserved in [docs/history/REVENUE_ROADMAP.md](docs/history/REVENUE_ROADMAP.md). Earlier source folders remain historical and are excluded from the active build.
