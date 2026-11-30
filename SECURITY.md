# Security and privacy

## Current release boundary

- The website is a static, browser-local app. It has no database, sign-in, telemetry, or embedded AI key.
- Projects persist in local storage on the current origin. Anyone using the same browser profile may access them. Browser data removal can delete them.
- DOMPurify removes active HTML, forms, event handlers, unsupported elements, and resource attributes. Supported inline CSS becomes a validated stylesheet.
- CSS is parsed with CSS Tree. URLs, resource-loading functions, unsupported at-rules, CSS escapes, executable constructs, and private-attribute selectors are rejected.
- Previews use `sandbox="allow-scripts"` **without** `allow-same-origin`. A CSP denies resources and only permits the bundled nonce-authorized selection bridge. Parent messages are accepted only from the expected frame and token, and element data is reconstructed from sanitized source.
- Generated JavaScript is never accepted. Static exports contain no editor script and include a restrictive CSP.

These controls reduce risk; they do not promise perfect sanitization or make untrusted documents universally safe. Review files before importing them and keep dependencies updated. Remote images, web fonts, scripts, forms, and external stylesheets are intentionally unsupported.

## Optional local AI

The generator binds to `127.0.0.1`, checks a fixed origin allowlist, caps request size, validates responses, limits concurrency, and applies in-memory request budgets. It sends requests only to the Anthropic Messages API. Limits reset when the process restarts; this is a personal local tool, not a public multi-user API.

The browser explicitly asks permission before sharing the instruction, bounded CSS, and sanitized selected-element/page context. Likely emails, numeric strings, and some token patterns are redacted from context text. Redaction is heuristic and cannot identify every secret. The instruction and CSS are not automatically redacted: review them yourself. Provider terms apply, and calls may incur charges.

Never put a real key in a `VITE_*` variable, GitHub Pages build setting, committed file, screenshot, or issue. Keep it in the ignored local `.env`. Do not expose the local generator through a tunnel or bind it to a public interface without adding appropriate authentication and durable cost controls.

## Reporting a vulnerability

Use the repository's **Security → Report a vulnerability** feature when private reporting is enabled. If unavailable, open an issue requesting a private reporting channel without including exploit details or sensitive material. Do not post API keys, private source pages, or personal data publicly.

The original extension and Supabase code is retained for historical reference and is not part of the supported release or its security boundary.
