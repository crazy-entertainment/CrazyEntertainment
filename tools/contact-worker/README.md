# Contact form Worker

Receives the contact form from `index.html`, checks Cloudflare Turnstile, and emails the message through Resend. The "Games" topic goes to `TO_GAMES`, "Software" to `TO_SOFTWARE`. Nothing is stored. The visitor's address becomes the reply-to.

## One-time setup

1. **Turnstile.** In the Cloudflare dashboard open Turnstile, add a widget for `crazyentertainment.ch` and `www.crazyentertainment.ch`. Put the **site key** into `data-sitekey` on `#contact-form` in `index.html`. Keep the **secret key** for step 4.
2. **Resend.** Create a Resend account, add and verify the domain `crazyentertainment.ch` (it gives you SPF and DKIM DNS records), and create an API key. Keep the existing mail records for the inboxes.
3. **Mailboxes.** `contact@crazyentertainment.ch` and `contact@crazysoftware.ch` must exist, or change `TO_GAMES` and `TO_SOFTWARE` in `wrangler.toml`.
4. **Deploy.** From this folder:

   ```powershell
   npx wrangler login
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler deploy
   ```

5. **Endpoint.** Wrangler prints a `*.workers.dev` URL. Either put that into `data-endpoint` on the form, or, if `crazyentertainment.ch` is on Cloudflare, uncomment `routes` in `wrangler.toml` and keep `https://contact.crazyentertainment.ch/`.
6. **Privacy.** Update `privacy.html` before publishing: the site now handles names, email addresses and messages, using Cloudflare (Worker, Turnstile) and Resend as processors.

## Behaviour

- Only POST from the allowed origins is accepted; messages over about 12 KB are rejected.
- A filled hidden `website` field is treated as a bot and silently dropped.
- Without a valid Turnstile token nothing is sent.
- The form shows a fallback `mailto:` link if the Worker is unreachable.

Tests: `node --test tests/contact-worker.test.cjs` (uses mocked fetch, no network).
