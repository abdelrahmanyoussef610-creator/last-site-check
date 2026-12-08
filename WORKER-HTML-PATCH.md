# The one worker change the fix pack needs

The fix page has to hand back a corrected `index.html`, so it needs the page's own
source. Only the worker fetches the page. Without this change the fix page still builds
every file that does not need the source (`_headers`, `_redirects`, `security.txt`,
`privacy.html`, `terms.html`) and says plainly that the HTML fixes need it.

Contract, as agreed: same origin allowlist, same rate limit, nothing else changed.

## What to add

In the `/scan` handler, in the object that is already returned as JSON (the one holding
`ok`, `url`, `finalUrl`, `host`, `score`, `grade`, `checks`, `scannedAt`, `truncated`),
add two fields before the response goes out. The handler already holds the page text as a
string, because `title`, `description`, `viewport` and `lang` are read from it.

```js
// the page text is already in `body` (the same string the title/description checks read)
if (params.get('html') === '1' && typeof body === 'string' && body.length) {
  out.html = body.slice(0, 500000);
  out.htmlTruncated = body.length > 500000;
}
```

- `params` is the `URLSearchParams` of the incoming request (`new URL(request.url).searchParams`).
- `out` is the object literal the handler returns; add the fields before the return.
- 500 KB is a hard cap. `htmlTruncated: true` tells the page the source was cut, and the
  page then refuses to build an `index.html` at all rather than hand back a half page.
- No new route, no new CORS header, no new counter. `html=1` is opt-in, so every existing
  caller keeps the smaller response it has now.

## How to check it after deploying

```bash
curl -s -H 'Origin: https://last-site-check.pages.dev' \
  'https://isq-site-check.abdelrahmanyoussef610-d05.workers.dev/scan?url=https%3A%2F%2Fexample.com&html=1' \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(len(d.get("html","")), d.get("htmlTruncated"))'
```

Expect a non-zero length and `False`. Then load
`https://last-site-check.pages.dev/abdelrahmanyoussef610/fix?u=https://example.com`
and the `index.html` card should appear.

## What the page does without it

The fix page takes the first of three routes that answers: the site's own `/api/page` Pages
Function, then a direct `fetch` of the target (works when the site sends CORS headers, as
GitHub Pages does), then this worker field. If none of them gives the page, it shows the
notice and builds the rest of the pack. The same routes read the other pages of the site
when the pack covers more than the scanned page.
