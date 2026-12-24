// Public visitor numbers, aggregate only, no key.
//
// The site already shows its own figures; this is the same data in a plain JSON
// shape anyone can read, an AI included, so a number can be cited without an
// account or a secret. No IP addresses and no per-visitor rows are ever returned.

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=120',
      'access-control-allow-origin': '*',
    },
  });

// Days are Cairo days, the same boundary the counter uses for its once-a-day
// rule, so a day here means what it means everywhere else on the site.
const DAY_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
function cairoDay(d) {
  try {
    return DAY_FMT.format(d);
  } catch (e) {
    return d.toISOString().slice(0, 10);
  }
}

// The last n Cairo calendar days, newest first, as YYYY-MM-DD. Walking back from
// now and keeping the first n distinct labels keeps a daylight-saving shift from
// repeating or skipping a day.
function recentDays(n) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < n * 2 && out.length < n; i++) {
    const label = cairoDay(new Date(Date.now() - i * 86400000));
    if (!seen.has(label)) {
      seen.add(label);
      out.push(label);
    }
  }
  return out;
}

const ROW_CAP = 50000;

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'not configured' }, 500);

  const labels = recentDays(30);
  const windowStart = new Date(Date.now() - 40 * 86400000).toISOString();

  const total = (
    await env.DB.prepare('SELECT COUNT(*) AS visits, MIN(ts) AS first_hit, MAX(ts) AS last_hit FROM hits').all()
  ).results?.[0] || {};

  const recent = await env.DB.prepare(
    'SELECT ts, visitor FROM hits WHERE ts >= ? ORDER BY ts DESC LIMIT ' + ROW_CAP
  )
    .bind(windowStart)
    .all();
  const rows = recent.results || [];
  const truncated = rows.length >= ROW_CAP;

  const byDay = new Map();
  const last24 = { visits: 0, visitors: new Set() };
  const since24 = Date.now() - 86400000;
  for (const r of rows) {
    const when = new Date(r.ts);
    const label = cairoDay(when);
    let day = byDay.get(label);
    if (!day) {
      day = { visits: 0, visitors: new Set() };
      byDay.set(label, day);
    }
    day.visits++;
    day.visitors.add(r.visitor);
    if (when.getTime() >= since24) {
      last24.visits++;
      last24.visitors.add(r.visitor);
    }
  }

  const days = labels.map((date) => {
    const day = byDay.get(date);
    return {
      date,
      visits: day ? day.visits : 0,
      unique_browsers: day ? day.visitors.size : 0,
    };
  });
  const today = days[0] || { date: cairoDay(new Date()), visits: 0, unique_browsers: 0 };

  const countries = (
    await env.DB.prepare(
      'SELECT COALESCE(country, \'unknown\') AS country, COUNT(*) AS visits FROM hits GROUP BY 1 ORDER BY visits DESC'
    ).all()
  ).results || [];

  const pages = (
    await env.DB.prepare('SELECT path, COUNT(*) AS visits FROM hits GROUP BY 1 ORDER BY visits DESC LIMIT 15').all()
  ).results || [];

  const referrers = (
    await env.DB.prepare(
      'SELECT ref_host AS source, COUNT(*) AS visits FROM hits GROUP BY 1 ORDER BY visits DESC LIMIT 15'
    ).all()
  ).results || [];

  return json({
    site: 'Last Site Check',
    canonical: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/',
    generated_at: new Date().toISOString(),
    counting_since: total.first_hit || null,
    last_hit: total.last_hit || null,
    total_visits: total.visits || 0,
    today,
    last_24h: { visits: last24.visits, unique_browsers: last24.visitors.size },
    days,
    countries,
    top_pages: pages,
    top_referrers: referrers,
    truncated,
    notes: [
      'A visit is one browser per Cairo day; later page loads by the same browser on the same day do not add a row, so these are visits and not page loads.',
      'Automated visits are counted too: search engine crawlers and scripts are recorded like anyone else, so these are visits and not people.',
      'Rows are deleted after 90 days, so per-day counts cover at most that long; total_visits counts what is stored now.',
      'No IP addresses, names, emails or per-visitor rows are published.',
    ],
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-max-age': '86400',
    },
  });
}
