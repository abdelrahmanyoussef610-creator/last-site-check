// Public visitor numbers, aggregate only, no key.
//
// The site already shows its own figures; this is the same data in a plain JSON
// shape anyone can read, an AI included, so a number can be cited without an
// account or a secret. No IP addresses and no per-visitor rows are ever returned.
//
// Every visit counts, as he asked. A load test also runs against the site, and
// its traffic is real rows in the same table, so the totals include it. Rather
// than hide it, the test is named: `load_test` holds its counts and `audience`
// holds the same figures with the test taken out.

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

// What makes a row the load test: it sends its own referrer, and no real site
// sends one under .invalid. Matched on the referrer host because that is the
// only field the counter stores that separates the test from a visitor.
const TEST_SQL = "(ref_host LIKE '%loadtest%' OR ref_host LIKE '%.invalid')";
const REAL_SQL = '(ref_host IS NULL OR NOT ' + TEST_SQL + ')';

const ROW_CAP = 50000;

async function rowsOf(env, sql, ...binds) {
  const r = await env.DB.prepare(sql).bind(...binds).all();
  return (r && r.results) || [];
}

const sum = (rows) => rows.reduce((n, r) => n + (r.visits || 0), 0);

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'not configured' }, 500);

  const labels = recentDays(30);
  const windowStart = new Date(Date.now() - 40 * 86400000).toISOString();

  const total = (await rowsOf(env, 'SELECT COUNT(*) AS visits, MIN(ts) AS first_hit, MAX(ts) AS last_hit FROM hits'))[0] || {};
  const testTotal = (
    await rowsOf(env, 'SELECT COUNT(*) AS visits, MIN(ts) AS first_hit, MAX(ts) AS last_hit FROM hits WHERE ' + TEST_SQL)
  )[0] || {};
  const realTotal = (await rowsOf(env, 'SELECT COUNT(*) AS visits FROM hits WHERE ' + REAL_SQL))[0] || {};

  const recent = await rowsOf(
    env,
    'SELECT ts, visitor, ' + TEST_SQL + ' AS is_test FROM hits WHERE ts >= ? ORDER BY ts DESC LIMIT ' + ROW_CAP,
    windowStart
  );
  const truncated = recent.length >= ROW_CAP;

  const byDay = new Map();
  const last24 = { visits: 0, visitors: new Set(), test: 0 };
  const since24 = Date.now() - 86400000;
  for (const r of recent) {
    const when = new Date(r.ts);
    const label = cairoDay(when);
    let day = byDay.get(label);
    if (!day) {
      day = { visits: 0, visitors: new Set(), test: 0 };
      byDay.set(label, day);
    }
    const isTest = r.is_test ? 1 : 0;
    day.visits++;
    day.visitors.add(r.visitor);
    day.test += isTest;
    if (when.getTime() >= since24) {
      last24.visits++;
      last24.visitors.add(r.visitor);
      last24.test += isTest;
    }
  }

  const days = labels.map((date) => {
    const day = byDay.get(date);
    return {
      date,
      visits: day ? day.visits : 0,
      unique_browsers: day ? day.visitors.size : 0,
      load_test_visits: day ? day.test : 0,
    };
  });
  const today = days[0] || { date: cairoDay(new Date()), visits: 0, unique_browsers: 0, load_test_visits: 0 };

  const group = async (column, where, label) =>
    rowsOf(
      env,
      'SELECT ' + column + ' AS ' + label + ', COUNT(*) AS visits FROM hits' + (where ? ' WHERE ' + where : '') +
        ' GROUP BY 1 ORDER BY visits DESC LIMIT 15'
    );

  const countries = await group("COALESCE(country, 'unknown')", '', 'country');
  const pages = await group('path', '', 'path');
  const referrers = await group('ref_host', '', 'source');
  const realCountries = await group("COALESCE(country, 'unknown')", REAL_SQL, 'country');
  const realPages = await group('path', REAL_SQL, 'path');
  const realReferrers = await group('ref_host', REAL_SQL, 'source');
  const testCountries = await group("COALESCE(country, 'unknown')", TEST_SQL, 'country');
  const testPages = await group('path', TEST_SQL, 'path');
  const testReferrers = await group('ref_host', TEST_SQL, 'source');

  const totalVisits = total.visits || 0;
  const testVisits = testTotal.visits || 0;

  return json({
    site: 'Last Site Check',
    canonical: 'https://last-site-check.pages.dev/abdelrahmanyoussef610/',
    generated_at: new Date().toISOString(),
    counting_since: total.first_hit || null,
    last_hit: total.last_hit || null,
    total_visits: totalVisits,
    today,
    last_24h: { visits: last24.visits, unique_browsers: last24.visitors.size, load_test_visits: last24.test },
    days,
    countries,
    top_pages: pages,
    top_referrers: referrers,
    audience: {
      note: 'The same figures with the daily load test taken out. This is the site as people and crawlers actually reached it.',
      visits: realTotal.visits || 0,
      countries: realCountries,
      top_pages: realPages,
      top_referrers: realReferrers,
    },
    load_test: {
      note: 'A load test runs against this site daily and is not audience. Its visits are real rows in the same table, so they are included in total_visits, days, countries and top_referrers above; this block and the audience block name them.',
      matched_by: 'referrer host containing "loadtest" or ending in ".invalid"',
      visits: testVisits,
      share_of_total: totalVisits ? Math.round((testVisits / totalVisits) * 1000) / 10 : 0,
      first_seen: testTotal.first_hit || null,
      last_seen: testTotal.last_hit || null,
      countries: testCountries,
      top_pages: testPages,
      referrers: testReferrers,
    },
    truncated,
    notes: [
      'A visit is one browser per Cairo day; later page loads by the same browser on the same day do not add a row, so these are visits and not page loads.',
      'Automated visits are counted too: search engine crawlers and scripts are recorded like anyone else, so these are visits and not people.',
      'The daily load test is counted in the totals and broken out in load_test; audience is the same figures without it.',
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
