#!/bin/sh
# Point every canonical, og:url, twitter/sitemap and config URL at a new host.
# usage: sh /tmp/switch-domain.sh https://last-site-check.pages.dev
set -e
NEW="$1"; cd /downloads/checkmysite-netlify
OLD="https://lastsitecheck.netlify.app"
for f in *.html sitemap.xml robots.txt config.js security.txt llms.txt ai.txt _redirects; do
  [ -f "$f" ] && sed -i "s|$OLD|$NEW|g" "$f"
done
grep -rl "$OLD" . || echo "no old host left"
