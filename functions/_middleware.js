// Visitor counter (additive). Records one row per visitor per day in D1.
// Runs for every request but only records top-level page opens; the write is
// handed to waitUntil so it never delays the response.
//
// Two rules keep the number honest:
//  - one row per browser per day: a later page load by the same browser on the
//    same day is not recorded, so a row is a visit and not a page load.
//  - the /<slug>/check and /<slug>/fix rewrites are folded back to /check and
//    /fix, so one trip through the checker is one page and not three.

const BOT_RE =
  /bot|crawl|spider|slurp|archiver|preview|monitor|uptime|headless|lighthouse|curl|wget|python-requests|go-http-client|facebookexternalhit|whatsapp|telegram|discord|embedly|ahrefs|semrush|mj12|dotbot|yandex|baidu|applebot/i;

function isPageView(request, response) {
  if (request.method !== 'GET') return false;
  if (response.status !== 200) return false;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return false;
  const dest = request.headers.get('sec-fetch-dest');
  if (dest) return dest === 'document';
  const accept = request.headers.get('accept') || '';
  if (!accept.includes('text/html')) return false;
  return !/\.[a-z0-9]{2,5}$/i.test(url.pathname);
}

function refHost(request) {
  const r = request.headers.get('referer');
  if (!r) return 'direct';
  try {
    const h = new URL(r).hostname.replace(/^www\./, '');
    const self = new URL(request.url).hostname.replace(/^www\./, '');
    return h === self ? 'internal' : h;
  } catch (e) {
    return 'direct';
  }
}

// The day used for the fingerprint and for the once-a-day rule flips at Cairo
// midnight, not at UTC midnight, so a visit at 1 AM and another at 3 AM are the
// same visit. en-CA formats as YYYY-MM-DD.
const DAY_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
function dayKey(d) {
  try { return DAY_FMT.format(d); } catch (e) { return d.toISOString().slice(0, 10); }
}

// The per-site slug pages are rewrites of the root pages, and the checker
// bounces through them. Record the page underneath instead.
const SLUG_HOP_RE = /^\/[^/]+\/(check|fix)\/?$/i;
function canonPath(p) {
  const m = SLUG_HOP_RE.exec(p);
  return m ? '/' + m[1].toLowerCase() : p;
}

async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function record(request, env) {
  if (!env.DB || !env.SALT) return;
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT_RE.test(ua)) return;
  if (request.cf && request.cf.botManagement && request.cf.botManagement.verifiedBot) return;
  const ip = request.headers.get('cf-connecting-ip') || '';
  const now = new Date();
  // The fingerprint rotates every day: the date is part of the hash, so the same
  // browser gets a different value tomorrow and visits on one day cannot be
  // linked to visits on another.
  const day = dayKey(now);
  const visitor = (await sha256hex(ip + '|' + ua + '|' + env.SALT + '|' + day)).slice(0, 32);
  const country = (request.cf && request.cf.country) || null;
  const path = canonPath(new URL(request.url).pathname);
  // One row per browser per day. visitor already carries the day, and the
  // unique index on visit_key turns a second page load into a no-op instead of
  // a second row. It has to be the database that refuses the duplicate: a page
  // that redirects into another page a few milliseconds later would beat any
  // read-then-insert check, and D1 reads can lag a write by a moment.
  await env.DB.prepare(
    'INSERT OR IGNORE INTO hits (ts, path, ref_host, country, visitor, visit_key) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(now.toISOString(), path, refHost(request), country, visitor, visitor)
    .run();

  // Retention: rows older than 90 days are deleted. The prune runs on a small
  // share of writes so it costs almost nothing and needs no scheduler.
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
    try {
      await env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(cutoff).run();
    } catch (e) {}
  }
}

export async function onRequest(context) {
  const { request, next, env, waitUntil } = context;
  const response = await next();
  try {
    if (isPageView(request, response)) {
      waitUntil(record(request, env).catch(() => {}));
    }
  } catch (e) {}
  return response;
}
