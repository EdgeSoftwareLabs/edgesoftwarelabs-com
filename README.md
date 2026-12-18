# edgesoftwarelabs.com

Source for the Edge Software Labs company website: one page, dark theme, no trackers.
Live at https://edgesoftwarelabs.com and https://www.edgesoftwarelabs.com.

## Layout

- `public/` : the site files. Edit these. Subfolders are served too, so
  `public/spooky-boy/privacy.html` is available at `/spooky-boy/privacy.html`.
  - `index.html` (page with inline CSS), `favicon.svg`, `spooky-boy-icon.webp`, `robots.txt`, `app-ads.txt`
  - `spooky-boy/privacy.html`, `spooky-boy/support.html`
- `worker/worker.js` : the Cloudflare Worker that serves the site. It has every file in
  `public/` embedded in it, so it is generated. Don't edit it by hand.
- `scripts/build-worker.mjs` : regenerates `worker/worker.js` from `public/`
- `wrangler.jsonc` : Wrangler config for the existing Worker `edgesoftwarelabs-com`
- `_preview/` : desktop and mobile screenshots of the live site

## Making a change

1. Edit the files in `public/`.
2. Rebuild the Worker:
   ```
   node scripts/build-worker.mjs
   ```
   To check whether it is stale without changing anything:
   ```
   node scripts/build-worker.mjs --check
   ```
3. Test locally before deploying (see below).

## Testing locally (before any deploy)

```
npx wrangler dev --local
```

Then open the local address it prints (usually http://localhost:8787) and check the page on
desktop and mobile widths. Check `/`, `/favicon.svg`, `/spooky-boy-icon.webp`,
`/robots.txt`, `/app-ads.txt` (200, `text/plain`), `/spooky-boy/privacy.html`, and
`/spooky-boy/support.html`, and that an unknown path returns the page with a 404 status.

Always test changes before deploying. Get the owner's OK on the tested result before deploying
to the live site.

## Deploying

Hosting is the existing Cloudflare Worker `edgesoftwarelabs-com` (free plan), attached to
edgesoftwarelabs.com and www.edgesoftwarelabs.com as Worker custom domains. The workers.dev
address for this Worker is disabled.

```
npx wrangler login      # once, or set CLOUDFLARE_API_TOKEN
npx wrangler deploy
```

`wrangler deploy` uploads `worker/worker.js` to the existing Worker `edgesoftwarelabs-com`.
The custom domains and routes are managed in the Cloudflare dashboard. `wrangler.jsonc`
deliberately has no `routes` entry and sets `"workers_dev": false`, so a deploy leaves the
existing custom domains alone and does not turn the workers.dev address back on. Don't add
`routes` to the config unless you mean to change the domains.

Do not touch the Email Routing DNS records for this domain (MX route1-3.mx.cloudflare.net,
SPF TXT, DKIM cf2024-1._domainkey).

## Naming

Public pages use "Edge Software Labs" or "Edge Software Labs LLC" only.
