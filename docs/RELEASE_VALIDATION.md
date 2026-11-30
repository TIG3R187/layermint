# LayerMint 1.0 release validation

Verified on 2026-11-30. The active application is deployed at [GitHub Pages](https://tig3r187.github.io/layermint/#studio).

| Check | Result |
| --- | --- |
| Clean root `npm ci` | Passed |
| Dependency advisory check | No known vulnerabilities reported by npm at verification time |
| React dependency resolution | One shared React 19.3.1 runtime |
| TypeScript | Passed |
| Unit and generator tests | 24 passed |
| Production static build | Passed |
| Chromium end-to-end tests | 5 passed |
| GitHub Pages project subpath and refresh | Passed |
| GitHub Actions validation and deployment | [Succeeded](https://github.com/TIG3R187/layermint/actions/runs/46425430204) |
| Published site HTTP response | 200 |
| Published CSS preview and usage guide | Verified in Chromium |
| Published page errors / provider calls during demo verification | 0 / 0 |

The browser suite checks actual preview styling, comparison, device widths, undo/redo across reloads, sanitization, cross-origin frame isolation, selected-element context, CSS rejection, ZIP exports and rendered exported styles, backup restoration, mobile layout, keyboard escape, and relative assets under `/layermint/`.

The walkthrough GIF and screenshots were recorded from the real application with the bundled example. Live AI provider generation was not billed or exercised; provider response and failure contracts are covered by mocked tests. Users configure their own account and model for optional local AI.

Historical extension/Supabase code is outside this release's validation scope. Existing uncommitted prototype edits were left untouched.
