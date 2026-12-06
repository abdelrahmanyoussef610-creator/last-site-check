# Last Site Check

A free website checker in Arabic and English: paste a public link and get a score out of 100
with a report on HTTPS, security headers, cookie flags, CORS, SEO and mobile basics, plus a
separate deep scan of the same page.

Live at <https://last-site-check.pages.dev/abdelrahmanyoussef610/>

## How it deploys

The site is hosted on Cloudflare Pages, and this repository is the deploy source. A push to
`main` is the deploy: Pages builds the folder as static files, no build step and no build
command. Cloudflare Pages applies `_headers` and `_redirects` from the folder as written.

There is no second host. Nothing in this repository deploys anything by itself, and no
credentials, tokens or account secrets belong in it.

## What is here

- `index.html`, `checks.html`, `about.html`, `privacy.html`, `terms.html`, `404.html` - the
  pages. Each carries its own title, description, canonical, Open Graph and Twitter tags.
- `scan.html` and `scan.js` - the checker UI and its client logic. `scan.html` is `noindex`.
- `lang.js` - the Arabic/English switch. `redirect.js` - legacy path redirects.
- `config.js` - the one place that holds the worker endpoints and the ad switches.
- `site.css`, `site.js`, `mark.svg`, `og.png` - styling, page behaviour, icon, share card.
- `_headers` - CSP, frame protection, nosniff, Referrer-Policy, Permissions-Policy, HSTS.
- `_redirects` - the named path, extensionless page paths, and the security.txt rewrite.
- `robots.txt`, `sitemap.xml`, `llms.txt`, `ai.txt`, `security.txt` - crawler and disclosure files.

`security.txt` is also kept under `.well-known/`. Some tooling drops dot-directories when it
packages a folder, so `_redirects` serves `/.well-known/security.txt` from the root copy as
well. That rewrite is why the file is reachable even if the dot-directory is missing.

## The checker's server side

The pages call a Cloudflare Worker, set in `config.js`. That worker is maintained separately
and is not part of this repository. The page never talks to a scanned site directly: it sends
the link to the worker, which fetches the page once and returns the result.

## Local check

Open `index.html` through any static server, for example `python3 -m http.server`, and the
checker works as long as the worker allows the origin you serve it from. The pages have no
build step, no bundler and no dependencies.

## Ads

Ads are off. `config.js` holds `adsEnabled: false` with empty `adsClient`, `adsSlotResult` and
`adsSlotPage`. The slots are in the markup and reserve no space while the flag is off. Turning
them on needs a real publisher ID, the two slot IDs, an `ads.txt` with the publisher line, and
`adsEnabled: true`. There is no `ads.txt` in this repository because there is no publisher ID.
