#!/bin/bash
set -euo pipefail
cd "${SHIP:-$(dirname "$0")/..}"
repo=masseater/orvelka
home=https://masseater.github.io/orvelka/
git diff --quiet HEAD || { echo "コミットしていない変更がある"; exit 1; }
commit=$(git rev-parse HEAD)
passed=$(gh api "repos/$repo/actions/workflows/check.yml/runs?head_sha=$commit" --jq '[.workflow_runs[] | select(.conclusion == "success")] | length')
[ "$passed" -gt 0 ] || { echo "Actions の check に合格していない: $commit"; exit 1; }
node_modules/.bin/vite build
built=$PWD/dist
site=$(mktemp -d)
old=$(mktemp -d)
git fetch -q origin gh-pages
git worktree add -q --detach "$site" origin/gh-pages
trap 'git worktree remove --force "$site"; rm -rf "$old" "$old.txt"' EXIT
now=$(date +%s)
(cd "$site/assets" && { sed "s/^/$now /" own.txt; cat kept.txt 2> /dev/null || true; } | awk -v after=$((now - 86400)) '$1 > after && !seen[$2]++' | while read -r at name; do if [ -f "$name" ]; then cp "$name" "$old/"; echo "$at $name"; fi; done) > "$old.txt"
(cd "$site" && git rm -rfq . && cp -r "$built/." . && touch .nojekyll)
(cd "$built/assets" && ls) > "$site/assets/own.txt"
cp -n "$old"/* "$site/assets/" 2> /dev/null || true
awk 'NR == FNR { own[$1]; next } !($2 in own)' "$site/assets/own.txt" "$old.txt" > "$site/assets/kept.txt"
cd "$site"
git add -A
git commit -qm "Publish the production build

元のコミット: $(git log --format='%h %s' -1 "$commit")${1:+

$1}"
git push -q origin HEAD:gh-pages
cd - > /dev/null
want=$(cd "$built/assets" && ls index-*.js)
for _ in $(seq 60); do
  curl -sf "$home" | grep -q "$want" && break
  sleep 10
done
curl -sf "$home" | grep -q "$want"
URL=$home node tools/soak.mjs 40
echo "公開した: $home $want"
