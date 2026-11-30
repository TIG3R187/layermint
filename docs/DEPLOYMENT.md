# GitHub Pages and release guide

## One-time repository setup

1. Push the release source to your GitHub repository. Make the repository public under **Settings → General → Change repository visibility** if it is not already public. Review the files before changing visibility.
2. Open **Settings → Pages → Build and deployment**.
3. Select **GitHub Actions** as the source.
4. Push to `main`, or run **Release checks and GitHub Pages** from the Actions tab.
5. Use the deployment URL returned by the workflow. For `TIG3R187/layermint`, the standard project-site URL is `https://tig3r187.github.io/layermint/`.

The workflow installs from the lockfile, type-checks, runs unit tests, builds, installs Chromium, runs browser tests, and deploys only after all checks pass. Pull requests run validation without deployment. The Pages deployment environment can require approval if you configure repository protection.

## Static hosting details

The output is `layermint-web/dist`. Vite uses relative asset paths and hash navigation (`#studio`, `#guide`), so the app works under a project subdirectory and survives refreshes without server rewrites. No Supabase project, server function, or database is needed. The local AI server is not included in the deployment.

For a custom base path, set `PAGES_BASE_PATH` when building. The default `./` works with both a project site and most custom domains.

```sh
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
npm run preview
```

Open `http://127.0.0.1:4173`. Serve the built directory over HTTP; do not double-click its index file. Exported standalone HTML files, by contrast, are designed to open directly.

## Optional AI

Never add provider secrets to Pages. Follow the README's local setup. If you intentionally connect a Pages origin to your local generator, add that exact origin to `LAYERMINT_ALLOWED_ORIGINS`; browser local-network permissions may still apply. Running both app and generator locally is the supported simple path.

## Assets and releases

Run `npm run demo:record` after building and installing Chromium to refresh the actual UI screenshot, reduced-motion still image, and animated walkthrough in `docs/media`. Review changes before committing them. The script records only the bundled example and does not make AI calls.

GitHub READMEs support images, GIFs, tables, and expandable details, but do not provide a general CSS/JavaScript app runtime. The README links to the full interactive Pages workspace; animations are pre-rendered GIF assets.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Assets return 404 | Build using the included relative `base`; publish the `dist` directory |
| Pages deployment fails | Enable Pages with GitHub Actions and inspect environment protection/settings |
| `npm ci` fails | Use Node 24+, run from the root, and commit matching package manifests and lockfile |
| AI cannot connect | Run the generator locally; check its port, API key, allowed origin, and browser permissions |
| Imported page loses images or interactions | Remote assets and active content are outside this static release's import boundary |
| Projects disappeared | Storage belongs to each browser/origin; restore an exported JSON backup |
