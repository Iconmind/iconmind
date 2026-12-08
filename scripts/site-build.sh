#!/bin/sh
# The site's build, run from apps/web: by Vercel (apps/web/vercel.json) and by the
# Cloudflare deploy workflow (.github/workflows/deploy-cloudflare.yml). It lives here
# because vercel.json caps `buildCommand` at 256 characters.
#
# Vercel clones shallow and without tags. The generator reads which release added and
# last changed each icon from git tags, and without them every icon said "Added" in the
# current version and the sitemap had no lastmod for 5,287 pages. So the history and
# the tags come first; if the fetch fails the build still runs, with the old fallback.
set -e
cd ../..
git fetch --quiet --unshallow --tags https://github.com/Iconmind/iconmind.git 2>/dev/null \
  || git fetch --quiet --tags https://github.com/Iconmind/iconmind.git \
  || echo "git fetch failed: building without release tags"
echo "release tags: $(git tag | wc -l | tr -d ' ')"
pnpm icons:generate
pnpm --filter web run build
node scripts/generate/zips.mjs

# Next writes a prefetch payload per route segment (__next.*.txt, four per page). Every
# link has prefetch off since components/link.tsx, and a click fetches only the page's
# index.txt, so these 28,000 files were never requested. Cloudflare caps a deploy at
# 100,000 files; removing them is what leaves room for the set to grow.
find apps/web/out -name '__next.*.txt' -delete

# Cloudflare serves no file over 25 MiB. The PNG zip is ~46 MB and is attached to every
# GitHub Release, which is where the docs link it; the site keeps the SVG zip.
rm -f apps/web/out/download/iconmind-png.zip
echo "files in out/: $(find apps/web/out -type f | wc -l | tr -d ' ')"
