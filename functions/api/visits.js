// Read the visitor counts. The key travels in an Authorization: Bearer header,
// never in the query string, so it does not land in URLs, logs or history.
// Aggregates only: no IP addresses and no per-visitor rows are ever returned.

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function keyFrom(request) {
  const auth = (request.headers.get('authorization') || '').trim();
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (m) return m[1].trim();
  return (request.headers.get('x-stats-key') || '').trim();
}

function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

async function rows(env, sql, ...binds) {
  const r = await env.DB.prepare(sql).bind(...binds).all();
  return (r && r.results) || [];
}

export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.STATS_KEY) return json({ error: 'not configured' }, 500);
  const key = keyFrom(request);
  if (!sameSecret(key, env.STATS_KEY)) return new Response('Not found', { status: 404 });

  // Retention: drop anything older than 90 days before reading.
  try {
    const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
    await env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(cutoff).run();
  } catch (e) {}

  const total = (await rows(env, 'SELECT COUNT(*) AS views, MIN(ts) AS first_hit FROM hits'))[0] || {};
  const today = (await rows(env, "SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS uniques FROM hits WHERE ts >= ?", new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z').toISOString()))[0] || {};
  const last24 = (await rows(env, "SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS uniques FROM hits WHERE ts >= ?", new Date(Date.now() - 86400000).toISOString()))[0] || {};
  const days = await rows(
    env,
    "SELECT date(ts) AS day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS uniques FROM hits WHERE ts >= date('now', '-13 days') GROUP BY 1 ORDER BY 1 DESC"
  );
  const referrers = await rows(env, 'SELECT ref_host AS source, COUNT(*) AS views FROM hits GROUP BY 1 ORDER BY views DESC LIMIT 10');
  const pages = await rows(env, 'SELECT path, COUNT(*) AS views FROM hits GROUP BY 1 ORDER BY views DESC LIMIT 10');
  const countries = await rows(env, 'SELECT country, COUNT(*) AS views FROM hits GROUP BY 1 ORDER BY views DESC LIMIT 10');

  return json({
    generated_at: new Date().toISOString(),
    total_views: total.views || 0,
    first_hit: total.first_hit || null,
    // Unique visitors are counted per day: the fingerprint rotates daily, so a
    // single all-time unique number would no longer mean anything.
    today: { views: today.views || 0, uniques: today.uniques || 0 },
    last_24h: { views: last24.views || 0, uniques: last24.uniques || 0 },
    uniques_note: 'unique visitors are counted per day',
    days,
    top_referrers: referrers,
    top_pages: pages,
    countries,
  });
}
