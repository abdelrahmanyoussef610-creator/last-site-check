# Last Site Check

A small website checker. Paste a public URL and it returns a score and a report on
the things a visitor or a search engine sees: HTTPS and HSTS, protective response
headers, cookie flags, CORS, SEO and mobile tags, `security.txt` and policy links.
Arabic and English, right-to-left aware, no sign-up, nothing stored.

Live at <https://lastsitecheck.netlify.app/abdelrahmanyoussef610/>

## What is in here

This repository is the static site only: plain HTML, one stylesheet, two small
scripts, a share card, `robots.txt`, `sitemap.xml`, and two Netlify control files.

```
index.html      the checker page (hero, scan form, result area)
checks.html     what each of the 21 checks means and its weight
about.html      what the site is
privacy.html    what is and is not collected
404.html        not-found page
scan.html       legacy redirect to the home page
site.css        all styling
site.js         language switch and footer year
scan.js         the scan flow, the result renderer, the findings list,
                and the header-fix generator
config.js       the one place the addresses live
lang.js         language bootstrap, runs before paint
redirect.js     the legacy redirect helper
mark.svg        logo
og.png          share card
robots.txt      crawl rules and sitemap pointer
sitemap.xml     the four pages
security.txt    contact for security reports
_headers        response headers for every route
_redirects      the named path, the old path, and the security.txt rewrite
```

## The scanner is not in this repository

The checks run in a separate Cloudflare Worker. The site only calls it:

- `GET /scan?url=<target>` - the passive scan: 21 checks, no requests beyond the
  page itself.
- `GET /deep?url=<target>&own=1` - the deep checks: exposed files, keys left in
  the page source, reflected XSS, open redirect, outdated libraries, CORS with
  credentials, cookie flags, mixed content. Only runs with the ownership
  confirmation, and never returns any content from the target.

Both answer with the same JSON envelope, which is why `scan.js` renders them with
the same code. The worker is deployed and versioned on its own; changing this
repository does not touch it.

## How a deploy works

Netlify builds nothing here. The folder is the deploy:

1. Drag the folder onto Netlify Drop, or run `netlify deploy --prod --dir .`.
2. `_headers` sets the security headers for `/*` (CSP, `X-Frame-Options`,
   `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS).
3. `_redirects` does three things: it serves the checker at
   `/abdelrahmanyoussef610/` without a redirect, it 301s the old `/squad/` path to
   the root, and it serves `/.well-known/security.txt` from `/security.txt`
   (Netlify skips dot-directories in a zip deploy, so the rewrite is how that file
   is reachable).
4. Nothing is compiled, so any static host works. A host that cannot set response
   headers will cap the site's own score - which is exactly what the site tells
   visitors, and why the result page generates the missing headers for them.

## Addresses

`config.js` holds the only addresses in the project: the worker's scan and deep
endpoints, the site's own URL (used for share links), and the games link in the
footer. Change the host there and in `sitemap.xml`, `robots.txt` and the canonical
tags, and the site moves.

## Secrets

There are none in this repository, and none should ever be added. The site is
static; it holds no keys, no tokens and no build credentials.
