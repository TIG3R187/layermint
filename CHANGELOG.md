# Changelog

## 1.0.0 — 2026-11-30

LayerMint becomes an MIT-licensed, local-first UI redesign workbench. The complete demo runs as a static GitHub Pages site without a database, sign-in, extension, or provider key.

### Added

- Redesign, Readability, and Learn CSS modes sharing one page workspace.
- Sanitized HTML/CSS imports, selected-element targeting, and bounded/redacted AI context.
- Deterministic demo recipes, explanations, and editable CSS layers.
- Isolated previews, real desktop/tablet/mobile viewport widths, and side-by-side comparison.
- Transient proposals, keep/discard controls, undo/redo, and local version snapshots.
- Local project library, JSON backup restoration, standalone HTML, and HTML/CSS ZIP exports.
- Optional loopback-only Anthropic generator with server-side keys and validated CSS-only output.
- Landing page, in-app guide, installation/security/architecture/contribution docs, and recorded README media.
- Pinned npm workspace, unit and browser checks, and verified-build GitHub Pages deployment workflow.

### Changed

- The active web app uses React, TypeScript, and Vite instead of the earlier Next.js dashboard scaffold.
- Billing, cloud accounts, team administration, and extension distribution are outside the release scope.
- The root npm lockfile is authoritative. Historical extension/Supabase files remain outside the active build.

### Migration note

Earlier extension rules are not automatically converted into HTML/CSS projects. Their original source remains available for reference. New local projects use the `layermint.library.v1` schema and can be moved between browsers using JSON backups.
