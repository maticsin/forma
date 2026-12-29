#!/bin/sh
# Preizkusi, zgradi in objavi aplikacijo na GitHub Pages (veja gh-pages, samo vsebina mape dist).
set -eu
cd "$(dirname "$0")/.."
npm test
npm run build
touch dist/.nojekyll
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/index-objava"
rm -f "$GIT_INDEX_FILE"
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git --work-tree=dist add -A -f .
tree=$(git write-tree)
git fetch -q origin gh-pages 2>/dev/null && parent="-p $(git rev-parse FETCH_HEAD)" || parent=""
commit=$(git commit-tree "$tree" $parent -m "Objava $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
