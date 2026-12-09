# Operations

Deployment, hosting, DNS, mail and legal-text changes need the owner's approval.

## Verify

From the repository root (Node 22+, Python 3):

```sh
node --test tests/site.test.cjs tests/project-media.test.cjs tests/contact-worker.test.cjs
node tools/project-media.cjs
python -B -m unittest discover -s tests -p "test_*.py"
node tests/project-dialog.spec.cjs
```

- Name the test files: `node --test tests/` reports a bogus failure.
- The site tests check pages and links at the domain root and under a repository subpath. The preview server uses port 8080; set `PORT` to change it.
- The browser suite needs an external Playwright install. Set `CE_PLAYWRIGHT_MODULE` to a `playwright` or `playwright-core` module directory and `CHROME_PATH` to an installed Chrome. Options: `CE_SUITE=layout|media|navigation`, `CE_BASE_URL` (an already running preview), `CE_SCREENSHOT_DIR`, `CE_OFFLINE=1`.
- Check the preview at desktop width, 375 px and 320 px.

## Project cards

Add only owner-approved finished projects, with genuine, demo-safe media and no private data. Edit the card in `index.html` and put its media in `assets/projects/<slug>/`:

- `background.webp`: opaque, 2000 × 1125. `icon.webp` and `ui.webp`: tight transparent crops at the declared sizes.
- `demo.gif` is optional: 640 × 360, at most 3 MiB.
- Run `node tools/project-media.cjs --sync` to update the HTML availability flags. `--require-all` fails if any card is missing media.

`python tools/refresh-activity.py` refreshes declared Git dates from local checkouts. Pass a slug-to-path JSON map via `--paths` or `.local/activity-paths.json` (Git-ignored). Add `--check` to report stale dates only.

## Hosting and accounts

| What | Where |
| --- | --- |
| Source and Pages | GitHub user `crazy-entertainment`, repo `CrazyEntertainment`, branch `main`, root folder, HTTPS enforced |
| Pages domain verification | `crazyentertainment.ch` verified at account level (Settings → Pages) |
| DNS for `crazyentertainment.ch` | GoDaddy (nameservers `ns05`/`ns06.domaincontrol.com`) |
| Mail | Migadu. `admin@` is the mailbox; `contact@`, `support@`, `postmaster@` are aliases to it |
| Contact Worker and Turnstile | Cloudflare account `admin@crazyentertainment.ch` |
| Form email sending | Resend, team `crazyentertainment`, EU region, domain `crazyentertainment.ch` |
| `crazysoftware.ch` | A different Cloudflare account. No mail is set up for it. |

### DNS records for `crazyentertainment.ch`

Change only what a task needs; the mail records keep the inboxes working.

| Name | Type | Value | Purpose |
| --- | --- | --- | --- |
| `@` | A | `185.199.108.153` … `185.199.111.153` | GitHub Pages |
| `www` | CNAME | `crazy-entertainment.github.io` | GitHub Pages (redirects to apex) |
| `_github-pages-challenge-crazy-entertainment` | TXT | verification code | Pages domain verification; keep it |
| `@` | MX, TXT (SPF), `hosted-email-verify` | Migadu | Inbound mail |
| `key1`–`key3._domainkey` | CNAME | Migadu | Mail DKIM |
| `resend._domainkey` | TXT | Resend DKIM key | Form mail DKIM |
| `send`, `rsend` | CNAME | `*.forge.rmta.net` | Resend return path and SPF |

`crazysoftware.ch` redirects apex and `www` to `https://crazyentertainment.ch/` with HTTP 301 and keeps the query string, through a Cloudflare redirect rule. Its proxied apex record `192.0.2.1` is a deliberate dummy. If the domain returns 522, check the redirect rule and proxy status first.

## Deploy checks

GitHub Pages publishes every push to `main`, so review the whole tracked tree before pushing. Afterwards:

```sh
curl -sI https://crazyentertainment.ch                # 200
curl -sI https://www.crazyentertainment.ch            # 301 to apex
curl -sI "https://crazysoftware.ch/?x=1"              # 301 to https://crazyentertainment.ch/?x=1
curl -sI https://crazyentertainment.ch/privacy.html   # 200
curl -sI https://crazyentertainment.ch/impressum.html # 200
```

Then look at the live site on desktop and mobile. For contact-form checks, see the [Worker README](../tools/contact-worker/README.md).

## Recovery

Git history was rewritten on 2026-12-09 to a single author identity, so commit hashes from before that date no longer exist on GitHub. Two Git bundles are kept offline, outside the checkout. Never push them.

- The pre-rewrite bundle holds the full history as it was before the rewrite.
- The pre-cleanup bundle holds the earlier portfolio and its media. A separate local archive keeps retired drafts and the high-resolution brand PNGs.

To recover, run `git bundle list-heads <bundle>` and fetch the revision or files you need. Then run the deploy checks above.
