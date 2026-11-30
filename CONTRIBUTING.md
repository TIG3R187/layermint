# Contributing to LayerMint

Small, focused contributions are welcome: a better CSS lesson, a useful recipe, a clearer guide, a bug fix, or an accessibility improvement.

## Run the project

Use Node.js 24+ and npm. From the repository root:

```sh
npm ci
npm run dev
```

The demo uses no database, account, or API key. Optional AI setup is in the [README](README.md#optional-local-ai).

Run `npm run format` to format the active source. The command leaves the historical prototype files alone.

## Validate a change

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

Unit tests cover import sanitization, CSS validation, versions, backups, context redaction, and the local generator. Browser tests cover real preview behavior, saved state, exports, and isolation. Live provider calls are not part of CI.

## Add a recipe

Recipes live in `layermint-web/src/data.ts`. Add a title, description, instruction, explanation, and a CSS function that accepts the target selector. Keep changes reversible and relevant to the selected mode. Clearly explain limitations. Do not describe a preset as a certified accessibility fix.

The shared validator must accept the recipe. Add a behavioral browser test when a change introduces a new workflow or boundary; avoid tests that only repeat constants.

## Pull requests

1. Fork the repository and create a branch.
2. Make a focused change; update relevant documentation.
3. Run appropriate checks and include their results.
4. Include screenshots for interface changes.
5. Explain the resulting behavior for someone who has not read the issue.

Do not commit `.env`, API keys, private imported HTML, generated test reports, or `node_modules`. Keep dependency versions pinned and update the root lockfile with npm. The extension and Supabase directories are historical, outside the current workspace; do not add them back to the release build.

Contributions are provided under the repository's MIT license. Be kind and specific when reviewing someone else's work.
