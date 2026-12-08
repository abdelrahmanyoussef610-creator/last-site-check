# Last Site Check

Free browser tools and a website checker, in Arabic and English. The home page is a set of
tools that run entirely in the visitor's browser (PDF and programming tools); the checker and
the site stats each have their own page.

- `/` - the tools (home page)
- `/check` - the checker: 21 passive checks plus the deep checks, on one page
- `/fix` - the fix pack: the whole corrected files for the issues you ticked, to copy or download
- `/stats` - the site stats
- `/checks`, `/about`, `/privacy`, `/terms` - reachable from the footer

Live at <https://last-site-check.pages.dev/abdelrahmanyoussef610/>

## How it deploys

The site is hosted on Cloudflare Pages, and this repository is the deploy source. A push to
`main` is the deploy: Pages builds the folder as static files, no build step and no build
command. Cloudflare Pages applies `_headers` and `_redirects` from the folder as written.

There is no second host. Nothing in this repository deploys anything by itself, and no
credentials, tokens or account secrets belong in it.

## What is here

- `index.html` - the tools home page. `check.html` - the checker. `stats.html` - the stats.
- `tools/*.html` - one page per tool, each with its own title, description, canonical and
  structured data. `tools/*.js` - that tool's logic. `tools/common.js` - the shared helpers
  (file list, zip writer, downloads, bilingual text, lazy library loading).
- `tools.css` - styles for the tool pages only, so the checker pages carry nothing extra.
- `vendor/` - `pdf-lib` (MIT) for merging, splitting, rotating and building PDFs, and `pdf.js`
  (Apache-2.0) for rendering pages to images. Both are served from this site, never a CDN, so
  the `script-src 'self'` policy holds. Licences and sizes are in `vendor/LICENSES.md`.
- `checks.html`, `about.html`, `privacy.html`, `terms.html`, `404.html` - the remaining pages.
  Each carries its own title, description, canonical, Open Graph and Twitter tags.
- `scan.html` and `scan.js` - `scan.html` is a `noindex` stub that forwards to `check.html`;
  `scan.js` is the checker's client logic.
- `fix.html`, `fix.js`, `fixers.js` - the fix pack. `fixers.js` holds the whole engine and
  has no DOM and no network in it, so `node test/run.js` runs the same code the page runs.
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

## The fix pack

Each issue on the check page that a file can fix carries a tick; the visitor ticks what they
want and presses "Fix the selected", which opens `/fix?u=<page>&ids=<issue ids>`. That page
builds the pack and shows every file whole, with copy and download, plus a zip of the lot.

A pack covers the site, not only the page that was scanned.

- The scanned page gets every fix that was ticked.
- The other pages of the site come from the links on the scanned page: same host, real page
  addresses only, no query strings, up to five of them. Six pages in one pack is the hard
  stop, so a check never turns into a crawl of somebody's site. Those pages only get what is
  missing in them: a title or description they already have is left alone, because the check
  said nothing about them. The page lists which pages are in the pack, which are not and why,
  and carries a tick to leave the other pages out.
- Each page is saved under the file name its address maps to: `/` is `index.html`, `/about`
  is `about.html` (what Cloudflare Pages, Netlify and GitHub Pages serve for that address),
  `/about/` is `about/index.html`, and `/a/b.html` is itself. Every file's note says which
  address it came from, and for a bare name the other place the host may keep it.
- Problems in the response headers (CSP, X-Frame-Options, nosniff, Referrer, Permissions,
  HSTS) go in one `_headers` for the whole site, and the http-to-https redirect in
  `_redirects`. Both work on Cloudflare Pages and Netlify. On a host that cannot set headers,
  such as GitHub Pages, those issues are listed as manual instead and no `_headers` is
  written.
- `security.txt` is created once for `/.well-known/`. A privacy and a terms page are written
  only when no page of the site links to one, so a page the site already has is never
  overwritten.
- Anything that lives on the server or in server code - certificate, cookie flags, CORS,
  server version, redirect chains, response time, thin content, and every deep finding -
  is listed under "Needs the site owner" and never counted as fixed.

The HTML edits are surgical: a page is changed only where the fix goes, and the rest of the
file stays byte for byte. The CSP is built from the hosts every page in the pack loads, since
one `_headers` covers them all, so the fix does not break fonts, ads or embedded players.

Reading a page's source takes the first route that answers: the site's own `/api/page` Pages
Function, then a direct read when the page allows it, then the worker's `html=1` field
(`WORKER-HTML-PATCH.md`). Without any of them the pack still builds every file that does not
need the source. A page that answers a non-200 status, or one that comes back cut off at the
size cap, never gets a file: we do not hand back code we could not read whole.

## The tools

Thirteen tools, all client-side: no upload, no server, no account. Each one is verified in a
browser against real files before it ships.

| Page | What it does | Engine |
| --- | --- | --- |
| `tools/merge` | join several PDFs, in the order chosen | pdf-lib, loaded on first press |
| `tools/split` | one file per page, one range, or several ranges (zip) | pdf-lib |
| `tools/rotate` | rotate all or selected pages by 90/180/270 | pdf-lib |
| `tools/pdf-to-images` | render pages to PNG or JPEG at x1.5/x2/x3 | pdf.js |
| `tools/images-to-pdf` | PNG/JPEG/WebP into one PDF, A4 or image size | pdf-lib |
| `tools/json` | format, minify, validate, error line and column | none |
| `tools/base64` | text and file to Base64, Base64 back to UTF-8 text | none |
| `tools/url` | encode/decode, and a query-string breakdown | none |
| `tools/hash` | MD5, SHA-1, SHA-256, SHA-384, SHA-512 for text or a file | Web Crypto + local MD5 |
| `tools/regex` | matches, positions and capture groups | none |
| `tools/uuid` | up to 100 v4 UUIDs, with formatting options | Web Crypto |
| `tools/color` | HEX/RGB/HSL, plus contrast against white and black | none |
| `tools/diff` | line diff, optionally ignoring spaces or case | none |

`designs.html` - six interactive UI pieces with their own stylesheet (`designs.css`) and script
(`designs.js`); no library and no outside file.
| `tools/audio-trim` | keep part of an audio clip, MP3 or WAV out | none (browser decoder) |
| `tools/audio-convert` | any readable audio or video into MP3 or WAV | lamejs for MP3 |
| `tools/audio-speed` | 0.5x to 2x, pitch moves with speed | none |
| `tools/video-audio` | the audio track of a video, as MP3 or WAV | lamejs |
| `tools/video-trim` | keep one part, copying the stream when it can | MediaBunny |
| `tools/video-compress` | re-encode at a lower bitrate | MediaBunny + WebCodecs |
| `tools/video-resize` | new width, height follows the shape | MediaBunny + WebCodecs |
| `tools/video-mute` | drop the audio track, keep the picture | MediaBunny |

The heavy engines load only when a tool is first used, so a tool page costs about 8 KB until
then: pdf-lib is 525 KB, pdf.js is 320 KB plus a 1.06 MB worker. Audio and video tools are not
built yet; they need a media engine (ffmpeg.wasm, roughly 30 MB) and that is a product decision
before it is an engineering one.

## Local check

Open `index.html` through any static server, for example `python3 -m http.server`, and the
checker works as long as the worker allows the origin you serve it from. The pages have no
build step, no bundler and no dependencies.

The tests are the other half of that. `npm i cheerio jsdom`, then `node test/run.js` runs the
fix engine over real scans and hand-made pages, and then runs the shipped `scan.js` and
`fix.js` against the shipped `check.html` and `fix.html` in a DOM with only the network
stubbed, so a broken wire on either page fails the run. It prints one line of counts and exits
non-zero on any failure.

## Ads

Ads are off. `config.js` holds `adsEnabled: false` with empty `adsClient`, `adsSlotResult` and
`adsSlotPage`. The slots are in the markup and reserve no space while the flag is off. Turning
them on needs a real publisher ID, the two slot IDs, an `ads.txt` with the publisher line, and
`adsEnabled: true`. There is no `ads.txt` in this repository because there is no publisher ID.
