/* GET /api/page?u=<url>
   Fetches a page server-side for the fix page, so it can hand back a corrected index.html.
   Returns JSON: { ok, url, status, html, htmlTruncated, error }
   Guards: http/https only, no private or loopback targets, 12s timeout, 500000-byte cap
   enforced while reading. Same origin as the site, so no CORS headers are needed. */

const MAX_BYTES = 500000;
const TIMEOUT_MS = 12000;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}

function privateHost(hostname) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') ||
      h.endsWith('.internal') || h === 'metadata.google.internal') return true;
  // IPv4 literals in private, loopback, link-local, CGNAT and 0/8 space
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  // IPv6 loopback, unique-local, link-local, mapped IPv4
  if (h === '::1' || h === '::') return true;
  if (/^f[cd][0-9a-f]{2}:/.test(h)) return true;
  if (/^fe[89ab][0-9a-f]:/.test(h)) return true;
  if (h.startsWith('::ffff:')) {
    const v4 = h.slice(7);
    return privateHost(v4);
  }
  return false;
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const raw = reqUrl.searchParams.get('u') || reqUrl.searchParams.get('url') || '';
  if (!raw) return json({ ok: false, error: 'missing u parameter' }, 400);

  let target;
  try {
    target = new URL(raw.trim());
  } catch {
    return json({ ok: false, error: 'not a valid absolute URL' }, 400);
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return json({ ok: false, error: 'only http and https are allowed' }, 400);
  }
  if (privateHost(target.hostname)) {
    return json({ ok: false, error: 'that host is not allowed' }, 403);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(target.toString(), {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'user-agent': 'LastSiteCheck/1.0 (+https://last-site-check.pages.dev)',
        'accept': 'text/html,application/xhtml+xml,*/*;q=0.8'
      }
    });
  } catch (err) {
    clearTimeout(timer);
    const aborted = err && err.name === 'AbortError';
    return json({ ok: false, error: aborted ? 'the page took too long to answer' : 'could not fetch that page' }, 502);
  }

  let html = '';
  let truncated = false;
  try {
    if (res.body) {
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        const room = MAX_BYTES - total;
        if (value.byteLength >= room) {
          chunks.push(value.slice(0, room));
          total += room;
          truncated = true;
          try { await reader.cancel(); } catch {}
          break;
        }
        chunks.push(value);
        total += value.byteLength;
      }
      const buf = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
      html = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    } else {
      const text = await res.text();
      html = text.slice(0, MAX_BYTES);
      truncated = text.length > MAX_BYTES;
    }
  } catch (err) {
    clearTimeout(timer);
    return json({ ok: false, error: 'could not read that page' }, 502);
  }
  clearTimeout(timer);

  return json({
    ok: true,
    url: target.toString(),
    finalUrl: res.url || target.toString(),
    status: res.status,
    html,
    htmlTruncated: truncated
  });
}
