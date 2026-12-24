#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=${OUT:-docs/images}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
[ $# -gt 0 ] || set -- $(node -e 'import("./src/tuning.ts").then(({ MACHINES }) => console.log(MACHINES.filter((m) => !m.draft).map((m) => m.id).join(" ")))') stages
for m in "$@"; do
  if [ "$m" = stages ]; then
    scene="mode=stage&quality=high"
    node tools/shoot.mjs "$tmp" 1920 1080 1 "stage-1-saltpan@$scene&s=0&from=-70,30,130&to=60,18,-60&fov=50" "stage-2-drydock@$scene&s=1&from=30,28,146&to=5,23,0&fov=56" "stage-3-whalefall@$scene&s=2&from=100,36,-8&to=0,22,4&fov=60"
    for f in "$tmp"/stage-*.png; do convert "$f" -quality 88 "$out/$(basename "$f" .png).jpg"; done
    continue
  fi
  round="mode=model&live&m=$m&d=57&gap=17&at=0,8.4,0&el=8"
  pages=("$m-1@$round&a=0,45,90,135" "$m-2@$round&a=180,225,270,315")
  grep -q "^  morph:" "src/tuning/machines/$m/rules.ts" && pages+=("$m-3@mode=model&m=$m&d=57&gap=17&at=0,8.4,0&el=8&a=-40,-40,-40,-40&fold=0,0.35,0.7,1")
  pages+=("$m-4@mode=strip&m=$m&cols=6&row=27&in=5*8 5C*20 5*5 5C 8C 8*12 8A 8*8 5*70&t=9,16,20,30,38,44,50,58,72,84,100,115" "$m-5@mode=strip&m=$m&cols=6&move=n")
  node tools/shoot.mjs "$tmp" 1600 560 1.25 "${pages[@]}"
  convert "$tmp/$m"-[1-5].png -append -quality 84 "$out/$m.jpg"
done
