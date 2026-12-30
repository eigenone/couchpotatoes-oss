#!/usr/bin/env bash
# Assembles the published website in _site/: the root site files plus the built
# Crazy Eights demo at _site/play/. Used by the Pages workflow to deploy and by CI
# to catch a broken demo build or a missing site file before it reaches main.
# Run `npm run build -w @couchpotatoes/example-crazy-eights-web` first.
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf _site
mkdir _site
cp index.html 404.html CNAME favicon.svg og-image.png robots.txt sitemap.xml _site/
cp -R packages/example-crazy-eights-web/dist _site/play

fail=0
for f in index.html 404.html play/index.html; do
  [ -f "_site/$f" ] || { echo "Missing _site/$f"; fail=1; }
done

# Every local script and stylesheet the demo page loads must exist next to it.
if [ -f _site/play/index.html ]; then
  refs=$(grep -oE '(src|href)="[^"]+\.(js|css)"' _site/play/index.html | sed -E 's/^[a-z]+="//; s/"$//' || true)
  [ -n "$refs" ] || { echo "_site/play/index.html loads no scripts or stylesheets"; fail=1; }
  for ref in $refs; do
    case "$ref" in http*|//*) continue ;; esac
    path="_site/play/${ref#./}"
    [ -f "$path" ] || { echo "play/index.html references $ref, which is not in _site/play/"; fail=1; }
  done
fi

[ "$fail" -eq 0 ] && echo "Site assembled in _site/"
exit "$fail"
