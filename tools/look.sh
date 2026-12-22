#!/bin/bash
m=$1; out=$2; mkdir -p "$out"
node tools/shoot.mjs "$out" 1400 900 1 "a@mode=model&live&m=$m&a=0,90&d=52&gap=16&at=0,9.5,0" "b@mode=model&live&m=$m&a=180,-35&d=52&gap=16&at=0,9.5,0" "head@mode=model&live&m=$m&a=-30,20&d=18&gap=6&at=0,${3:-16},0" "low@mode=model&live&m=$m&a=-35,145&d=26&gap=8&at=0,5,0"
cd "$out" && montage a.png b.png head.png low.png -tile 2x -geometry 1000x643+3+3 m.jpg
