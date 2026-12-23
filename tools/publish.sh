#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
port=${PORT:-5230}
home=https://masseater.github.io/orvelka/
note=$(mktemp -d)
git diff --quiet HEAD || { echo "コミットしていない変更がある"; exit 1; }
pnpm check
pnpm test
node_modules/.bin/vite build
node_modules/.bin/vite preview --port "$port" --strictPort > "$note/preview.log" 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
until curl -sf -o /dev/null "http://localhost:$port/"; do sleep 0.3; done
export URL="http://localhost:$port/"
node tools/e2e.mjs "$note"
node tools/menus.mjs
node tools/soak.mjs 60
site=$(mktemp -d)
git worktree add --detach "$site" > /dev/null
cd "$site"
if git fetch -q origin gh-pages; then git checkout -q -B gh-pages origin/gh-pages; else git checkout -q --orphan gh-pages; fi
git rm -rfq . || true
cp -r "$root/dist/." .
touch .nojekyll
git add -A
git commit -qm "Publish the production build

$1"
git push -q -u origin gh-pages
cd "$root"
git worktree remove --force "$site"
want=$(cd dist/assets && ls index-*.js)
for _ in $(seq 60); do
  curl -sf "$home" | grep -q "$want" && break
  sleep 10
done
curl -sf "$home" | grep -q "$want"
URL=$home node tools/soak.mjs 40
echo "公開した: $home $want"
