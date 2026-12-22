#!/bin/bash
cd /home/user/orvelka
out=$1; shift
i=0
for spec in "$@"; do
  IFS='@' read -r name q from every count keys <<< "$spec"
  timeout 100 node tools/film.mjs "$out/$name" 1280 720 "$q" "$from" "$every" "$count" "$keys" &
done
wait
for spec in "$@"; do name=${spec%%@*}; (cd "$out/$name" && montage 00*.jpg -tile 4x -geometry 640x360+3+3 sheet.jpg); done
