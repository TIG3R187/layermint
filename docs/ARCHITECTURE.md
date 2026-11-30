# Architecture

LayerMint is a static UI redesign workbench with two adjacent modes: readability presets and CSS lessons. The same sanitized page, preview engine, and history model power all three.

```mermaid
flowchart LR
  A[HTML + CSS import] --> B[DOMPurify + CSS validation]
  B --> C[Local project]
  C --> D[Sandboxed preview]
  D --> E[Selected element]
  E --> F[Demo recipe or local AI]
  F --> G[Validated CSS proposal]
  G --> H[Compare + resize + inspect]
  H --> I[Keep or discard]
  I --> C
  C --> J[Local snapshots + exports]
```

## Active workspace

| Package | Responsibility |
| --- | --- |
| `layermint-web/src` | React UI, Vite static build, import/export, local library, lessons |
| `packages/core/src` | Sanitization, CSS validation, project schema, history, preview/export documents |
| `packages/generator` | Optional loopback-only Anthropic proxy; never deployed to Pages |
| `tests` | Unit, boundary, generator-contract, and browser tests |
| `scripts/record-demo.mjs` | Reproducible browser screenshots and animated README walkthrough |

Node 24+ and npm are the supported development toolchain. Dependencies are pinned. The root `package-lock.json` is authoritative for the active workspace.

## State and history

Projects contain sanitized HTML, baseline CSS, complete CSS snapshots, a cursor, and timestamps. A preview proposal is transient. **Keep change** commits a snapshot; **Discard** removes the proposal. Undo/redo move the cursor. A new layer from an earlier snapshot replaces the later branch.

The library uses the versioned local-storage key `layermint.library.v1`. Limits are eight projects and thirty snapshots per project. When old snapshots are trimmed, the baseline advances to the last dropped snapshot. Export backups to preserve older history. Failed reads do not silently overwrite unreadable saved data; failed writes display an export warning.

## Preview and selection

Imported elements receive stable `data-lm-id` identifiers. The preview frame has an opaque origin. Its only script is a bundled selection bridge; imported scripts are absent. Selection messages must match the actual frame and per-frame token. The parent looks up the element in trusted sanitized source rather than trusting HTML from a message.

Device buttons change the actual iframe viewport width (1040, 768, or 390 pixels). The frame is scaled to fit the workbench, so media queries run against the selected width. Compare renders original baseline and working CSS side by side. The viewport is scrollable for longer pages.

## AI contract

`POST /generate` accepts `instruction`, `mode`, `context: {selector, structure}`, and `currentCss`. The browser bounds and sanitizes context; the server validates sizes, origin, and shape. Anthropic returns a CSS patch and explanation through a structured tool result. The server and browser both validate CSS. The model's text is rendered as plain text, never as markup or executable code.

Input page text is untrusted prompt data. The model is instructed to treat it as such. The actual enforcement boundary is the accepted CSS-only output and isolated frame, not the system prompt.

## Exports

- ZIP: `index.html`, `styles.css`, `project.layermint.json`, `README.txt`.
- Standalone HTML: embedded styles, sanitized markup, no script/runtime dependency.
- Project JSON: schema version, source, and history; validated again when imported.

## Historical code

`layermint-extension/`, `infra/supabase/`, and the earlier Next.js files under `layermint-web/app`, `components`, `lib`, and `styles` are historical references. They are excluded from the active workspace, TypeScript scope, Vite entrypoint, tests, and deployment artifact. They require no configuration for the new release. The previous revenue roadmap is preserved in [history/REVENUE_ROADMAP.md](history/REVENUE_ROADMAP.md).
