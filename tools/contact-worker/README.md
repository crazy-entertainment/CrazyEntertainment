# Contact form Worker

`worker.mjs` receives the contact form from `index.html`, checks the Cloudflare Turnstile token and emails the message through Resend. Nothing is stored.

- Accepts `POST` only from the origins in `ALLOWED_ORIGINS`; `OPTIONS` answers CORS preflight. Bodies over about 12 KB are rejected.
- A filled hidden `website` field is a bot: the Worker answers success and sends nothing.
- The topic picks the recipient: `games` → `TO_GAMES`, `software` → `TO_SOFTWARE`. The subject starts with `[Games]` or `[Software]`.
- The visitor's address is the reply-to. Newlines are stripped from the name.

## Current deployment

| Item | Value |
| --- | --- |
| Worker | `crazy-contact` on the Cloudflare account `admin@crazyentertainment.ch` |
| Endpoint | `https://crazy-contact.crazyentertainment.workers.dev/` (the form's `data-endpoint`) |
| Turnstile | Widget "crazyentertainment.ch contact form", Managed mode, apex and `www`. Its public site key is the form's `data-sitekey`. |
| Sender | `forms@crazyentertainment.ch` through Resend (EU region, domain verified) |
| Recipients | Both topics go to `contact@crazyentertainment.ch` (a Migadu alias to `admin@`). `crazysoftware.ch` has no mailbox. |
| Secrets | `RESEND_API_KEY` (Resend key with sending access for the domain) and `TURNSTILE_SECRET`. They are stored in Cloudflare only. |

`crazyentertainment.ch` DNS is at GoDaddy, so the `contact.crazyentertainment.ch` custom-domain route in `wrangler.toml` stays commented out. If the zone ever moves to this Cloudflare account, uncomment it and update `data-endpoint`.

## Change and deploy

Settings that aren't secret live in `wrangler.toml`. Deploy from this folder:

```sh
npx wrangler login     # optionally: --scopes account:read user:read workers:write workers_scripts:write
npx wrangler deploy
```

Deploying keeps the secrets. To set or rotate one, use the dashboard (Workers → `crazy-contact` → Settings → Variables and secrets, type Secret), or `npx wrangler secret put <NAME>` in an interactive terminal. Never put a secret in the repository.

## Test

`node --test tests/contact-worker.test.cjs` uses a mocked `fetch` and no network. Against the live Worker:

```sh
curl -i -X OPTIONS https://crazy-contact.crazyentertainment.workers.dev/ -H "Origin: https://crazyentertainment.ch"   # 204 + Access-Control-Allow-Origin
curl -i -X POST https://crazy-contact.crazyentertainment.workers.dev/ -H "Origin: https://evil.example" -H "Content-Type: application/json" -d "{}"   # 403
```

End to end: send one Games and one Software message from the live site and confirm both arrive with the sender as reply-to. Resend's Emails log shows each delivery or bounce. Read the bounce's SMTP response: its summary text can be misleading.
