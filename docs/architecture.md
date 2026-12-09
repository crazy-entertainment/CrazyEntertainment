# Architecture

## Pages

- `index.html`: homepage, project catalog and contact form.
- `privacy.html`: privacy policy. The Crazy Enhancer for YouTube store listing links to `/privacy.html`; never move or rename it.
- `impressum.html`: legal notice, excluded from search indexing on purpose.

All pages share `style.css`, `main.js`, the CE and CS marks (`logo.svg`, `logo-cs.svg`) and `favicon.png`. Links are relative, so the site runs at the domain root and under a repository subpath. The only third-party resources are Google Fonts and, once a visitor focuses the contact form, Cloudflare Turnstile.

Header: `[CE] Crazy Entertainment | [CS] Crazy Software`. The CS part is a non-link `span.brand--sub`. At 560 px and below it collapses to `[CE] / [CS] Crazy Entertainment`. The footer shows the CE brand only.

## Project cards

Each card in `index.html` supplies the heading, description, chips and optional media for the single native `<dialog>`. There is no second catalog. The current card is a placeholder ("Project 1") until the owner approves real projects.

A card template declares up to three local WebP layers (`background`, `icon`, `ui`) with sizes and positions, plus an optional GIF. `main.js` activates a template when its images are marked ready and falls back if a layer fails. The dialog plays an optional live iframe or a local GIF with a static poster. It falls back to the preview after a failed or stalled load. Closing cancels pending media and restores focus to the card. A card with `time.card-updated` shows its relative Git activity date.

`main.js` also runs mobile navigation and scroll reveals. Content and navigation work without JavaScript. Animations deliberately ignore the OS reduced-motion setting.

## Contact form

`#contact-form` posts JSON to the Worker in `data-endpoint` and renders Turnstile with the public key in `data-sitekey`. `main.js` injects the Turnstile script on first focus; the HTML holds no remote `<script>` (a test enforces this). A Games or Software toggle picks the topic, and a hidden `website` field catches bots. If sending fails, the form shows a `mailto:` fallback. The Worker side is described in [its README](../tools/contact-worker/README.md).

## Files

| Path | Purpose |
| --- | --- |
| `CNAME`, `.nojekyll` | Required by GitHub Pages. Never remove. |
| `assets/projects/<slug>/` | Card media: `background.webp`, `icon.webp`, `ui.webp`, optional `demo.gif` |
| `tools/serve.cjs` | Local preview server (file allow-list) |
| `tools/project-media.cjs` | Media checker and HTML flag sync |
| `tools/refresh-activity.py` | Updates card Git-activity dates |
| `tools/contact-worker/` | Cloudflare Worker for the contact form |
| `tests/` | Node tests, Python test and the Playwright browser suite |
