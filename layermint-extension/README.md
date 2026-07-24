Layermint Extension
================

Layermint is the browser-native layer for generating, previewing, undoing, and saving AI-produced UI mods on the site you are currently using.

Current MVP surface
-------------------

- `Cmd/Ctrl + K` opens the command panel on any supported page.
- Plain-English prompts generate scoped JS/CSS previews through the generator backend.
- Live previews stay local to the current tab until you save them.
- Saved rules are stored per-domain in extension storage with independent toggles.
- Preview history is retained for the current domain so you can reapply or inspect recent changes.
- Sensitive targets like payment, billing, and auth flows are blocked in both the content UI and the background worker.

Key files
---------

- [entrypoints/layermint.content.tsx](/c:/Users/USER/Documents/Weaver/layermint-extension/entrypoints/layermint.content.tsx)
- [src/components/CommandBar.tsx](/c:/Users/USER/Documents/Weaver/layermint-extension/src/components/CommandBar.tsx)
- [src/entrypoints/background.ts](/c:/Users/USER/Documents/Weaver/layermint-extension/src/entrypoints/background.ts)
- [src/lib/preview.ts](/c:/Users/USER/Documents/Weaver/layermint-extension/src/lib/preview.ts)
- [src/lib/storage.ts](/c:/Users/USER/Documents/Weaver/layermint-extension/src/lib/storage.ts)
- [src/lib/safety.ts](/c:/Users/USER/Documents/Weaver/layermint-extension/src/lib/safety.ts)

Local development
-----------------

1. Install workspace dependencies from the repo root.

```bash
npm ci
```

2. Start the local generator fallback.

```bash
node infra/supabase/dev_generate_rule_server.js
```

3. Start the extension dev server.

```bash
npm --prefix layermint-extension run dev
```

Copy `layermint-extension/.env.example` to `.env` if you want to set the runner target explicitly.

By default the WXT browser runner now opens `https://example.com`. You can override that with `WXT_START_URL`.

```bash
$env:WXT_START_URL='http://localhost:3000'
npm --prefix layermint-extension run dev
```

4. In the WXT browser window, open a normal `http` or `https` page, press `Cmd/Ctrl + K`, generate a preview, then test `Undo Preview` and `Apply & Save`.

Chrome site access
------------------

- Chrome may show `Access requested` the first time Layermint touches a site. That means the extension is installed, but Chrome has not granted it access to the current page yet.
- Click the Layermint entry in the extensions menu, or open `Manage extensions` and set site access to `On all sites` or the specific sites you want Layermint to customize.
- `about:blank`, `chrome://*`, the Chrome Web Store, and other browser-internal pages are not valid test targets for Layermint.
- Sensitive billing, payment, and auth pages are also blocked on purpose by Layermint's own safety layer.

Runtime behavior
----------------

- Saved rules auto-apply on page load for the current hostname.
- Each saved rule gets its own wrapped cleanup handler so toggles can revert rules independently.
- Preview history and runtime logs live in `chrome.storage.local`.
- The background worker reads `chrome.storage.local.generateRuleUrl` if you want to point the extension at another generator endpoint.

Testing
-------

Generator smoke test:

```bash
node infra/supabase/dev_generate_rule_server.js
node infra/supabase/e2e_preview_test.js
```

Browser E2E:

```bash
npm --prefix layermint-extension run build
npm ci --prefix layermint-extension/layermint-extension
node layermint-extension/e2e_browser_test.js
```

The browser test captures a screenshot under `artifacts/layermint-extension-preview.png`.
It uses a localhost-only deterministic preview payload so the test validates preview styling and undo reliably without depending on MV3 background networking.

CI
--

GitHub Actions now runs:

- generator smoke test
- web app type-check and production build
- extension type-check and production build
- browser E2E with an uploaded screenshot artifact

Chrome Web Store checklist
--------------------------

Before packaging:

1. Build the production extension.

```bash
npm --prefix layermint-extension run build
```

2. Zip the generated production output from `layermint-extension/.output/chrome-mv3`.
3. Verify the manifest permissions are still minimal: `storage`, `commands`, `activeTab`, `scripting`.
4. Prepare store assets:
   - 128x128 icon
   - screenshots showing prompt, preview, saved rules, and undo
   - short and long description
   - support URL
   - privacy policy URL

Store listing notes:

- Explain that prompts are sent to a configured generator endpoint and previews are limited to the current tab until saved.
- State clearly that payment, billing, and authentication pages are blocked.
- Mention that saved rules and preview history are stored locally unless cloud sync is later enabled.
- Be ready to describe why `<all_urls>` host permissions are required: Layermint only works because it customizes whichever site the user is actively viewing.

Recommended submission QA
-------------------------

- Test Slack, Gmail, and Jira on non-sensitive pages.
- Verify `Cmd/Ctrl + K` does not break text inputs.
- Confirm saved rule toggles reapply and undo cleanly after reload.
- Capture Chrome Web Store screenshots from the production build, not the dev build.

