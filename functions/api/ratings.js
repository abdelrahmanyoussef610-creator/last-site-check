/* Ratings for the projects list.
   GET  /api/ratings            -> averages for every project
   POST /api/ratings {id,stars} -> record or change one device's rating
   Storage is the D1 database the visitor counter already uses (env.DB).
   One row per project per device: a second vote updates the first, never adds
   a second row, so the average cannot be stuffed by tapping again.
   The device id comes from the page's localStorage; it is a random string, not
   a fingerprint, and it is not linked to the visit rows. */

const PROJECTS = ['imposter-squad', 'game-shelf', 'last-site-check', 'personal-site', 'designs'];

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

async function ensure(env) {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS ratings (project TEXT NOT NULL, device TEXT NOT NULL, stars INTEGER NOT NULL, ts TEXT NOT NULL, PRIMARY KEY (project, device))'
  ).run();
}

function deviceOf(request) {
  const d = (request.headers.get('x-device') || '').trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(d) ? d : '';
}

async function summary(env) {
  const r = await env.DB.prepare(
    'SELECT project, COUNT(*) AS count, AVG(stars) AS avg FROM ratings GROUP BY project'
  ).all();
  const out = {};
  for (const row of (r && r.results) || []) {
    out[row.project] = { count: row.count, avg: Math.round(row.avg * 100) / 100 };
  }
  return out;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'not configured' }, 500);
  await ensure(env);
  const ratings = await summary(env);
  const device = deviceOf(request);
  let mine = {};
  if (device) {
    const r = await env.DB.prepare('SELECT project, stars FROM ratings WHERE device = ?').bind(device).all();
    for (const row of (r && r.results) || []) mine[row.project] = row.stars;
  }
  return json({ ok: true, ratings, mine });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'not configured' }, 500);
  const device = deviceOf(request);
  if (!device) return json({ ok: false, error: 'missing device id' }, 400);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, 400); }
  const id = String((body && body.id) || '');
  const stars = Number(body && body.stars);
  if (PROJECTS.indexOf(id) < 0) return json({ ok: false, error: 'unknown project' }, 400);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return json({ ok: false, error: 'stars must be 1 to 5' }, 400);

  await ensure(env);
  await env.DB.prepare(
    'INSERT INTO ratings (project, device, stars, ts) VALUES (?, ?, ?, ?) ' +
    'ON CONFLICT(project, device) DO UPDATE SET stars = excluded.stars, ts = excluded.ts'
  ).bind(id, device, stars, new Date().toISOString()).run();

  const ratings = await summary(env);
  return json({ ok: true, ratings, mine: { [id]: stars } });
}
