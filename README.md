# Crazy Entertainment website

Static site for the Swiss studio Crazy Entertainment and its software label Crazy Software, served by GitHub Pages at https://crazyentertainment.ch. Plain HTML, CSS and one `main.js`: no framework, build step or dependencies.

```sh
node tools/serve.cjs    # preview at http://localhost:8080 (Node 22+)
```

- [Architecture](docs/architecture.md): pages, project cards, contact form, file map.
- [Operations](docs/operations.md): tests, project media, hosting, DNS, mail, deploy checks, recovery.
- [Contact Worker](tools/contact-worker/README.md): the Cloudflare Worker behind the contact form.
