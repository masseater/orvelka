#!/bin/bash
set -e
cd "$(dirname "$0")/.."
npx vite build
site=$(mktemp -d)
git worktree add --detach "$site" >/dev/null
cd "$site"
git fetch -q origin gh-pages && git checkout -q -B gh-pages origin/gh-pages || git checkout -q --orphan gh-pages
git rm -rfq . || true
cp -r "$OLDPWD/dist/." .
touch .nojekyll
git add -A
git commit -qm "Publish the production build

$1"
git push -q -u origin gh-pages
cd "$OLDPWD"
git worktree remove --force "$site"
