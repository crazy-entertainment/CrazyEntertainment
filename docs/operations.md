# Operations

## Preview and verify

Run from the repository root with Node 22 or later, Git and Python 3.

```sh
node tools/serve.cjs
node --test tests/site.test.cjs tests/project-media.test.cjs
node tools/project-media.cjs
python -B -m unittest discover -s tests -p 'test_*.py'
node tests/project-dialog.spec.cjs
```

The preview listens on loopback and defaults to port 8080. Set `PORT` to choose another port. The test suite checks both domain-root and repository-subpath URLs. The browser suite uses an existing Playwright installation. Set `CE_PLAYWRIGHT_MODULE` to its module directory and `CHROME_PATH` to a Chromium-compatible browser when auto-detection is unavailable. Use `CE_SUITE=layout|media|navigation` for a focused run. `CE_BASE_URL` selects an already running preview, and `CE_SCREENSHOT_DIR` saves captures. `CE_OFFLINE=1` renders source in the browser without exercising HTTP navigation. Browser tests stub fonts and demo embeds.

## Maintain project cards

Add only owner-approved finished projects. Edit the card in `index.html` and copy approved media into its declared `assets/projects/<slug>/` paths. Use authentic, demo-safe captures. Keep private product identities, data and branding out of public captures.

- Use the declared WebP sizes and positions for `background.webp`, `icon.webp` and `ui.webp`. Backgrounds are opaque 2000 × 1125 and the two foreground layers use tight transparent crops.
- A local `demo.gif` is optional. A supplied demo is 640 × 360 and up to 3 MiB.
- Run `node tools/project-media.cjs --sync` after changing files to update the HTML availability flags. Run the browser suite to check actual rendering. `--require-all` checks that every card has all media when a release calls for complete previews.

For cards that already declare a Git date, `python tools/refresh-activity.py` updates it from local repositories. Supply a JSON object mapping card slugs to checkout paths in `.local/activity-paths.json` or use `--paths`. Add `--check` to report stale dates without writing. Leave the local mapping outside Git.

## Publish and recover

Public deployment and hosting changes require owner approval. Clear the portfolio and personal-data review holds before publishing. Review the entire tracked source for release, since GitHub Pages serves from the repository root.

GitHub Pages currently uses `crazy-entertainment/CrazyEntertainment`, `main`, and the repository root. Preserve `CNAME`, `.nojekyll`, the relative links and both legal URLs. Keep HTTPS enforcement enabled. Verify the current Pages deployment, account-level domain verification and DNS before any change. Record settings, refs, releases and dependencies and verify replacement access before retiring the existing repository.

`crazyentertainment.ch` uses GitHub Pages apex addresses and a `www` CNAME to `crazy-entertainment.github.io`. The separate `crazysoftware.ch` redirect uses a Cloudflare edge rule to send apex and `www` traffic to the primary root with HTTP 301 and the original query string. The recorded proxied apex value `192.0.2.1` is deliberate. If the secondary domain returns 522, inspect the published redirect rule and proxy status first. Preserve unrelated DNS and mail records.

After an approved deployment, check the primary HTTPS homepage and both legal pages, the primary `www` and Pages redirects, and both secondary domain redirects with a query string. Check the deployed commit and inspect the actual site on desktop and mobile.

The pre-cleanup Git bundle preserves the deployed source and previous portfolio media. A separate local archive preserves retired drafts and original brand assets. Both are kept in the project recovery folder outside the checkout. Confirm the bundle refs with `git bundle list-heads` and recover the required revision or files from the bundle before changing the live site. Verify recovery against the same Pages and endpoint checks.

## Contact form

The form in `index.html` posts JSON to a Cloudflare Worker (`tools/contact-worker`, see its README for setup and deploy). The Worker verifies Cloudflare Turnstile and emails the message through Resend, routing the Games topic to `TO_GAMES` and Software to `TO_SOFTWARE`. Secrets live in Cloudflare only. `data-endpoint` on `#contact-form` is `https://crazy-contact.crazyentertainment.workers.dev/` and `data-sitekey` is the public Turnstile site key. Both topics currently deliver to `contact@crazyentertainment.ch`; the subject line says which topic. Update `privacy.html` before publishing, because the form collects names, email addresses and messages. If the Worker is down, the form shows a `mailto:` fallback. Test with `node --test tests/contact-worker.test.cjs`.
