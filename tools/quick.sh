#!/bin/sh
f=$(mktemp)
timeout 55 node tools/balance.mjs ${1:-3} ${2:-4} $f ${3:-1} >/dev/null
node -e 'const b=JSON.parse(require("fs").readFileSync(process.argv[1]));console.log(Object.entries(b.opens).slice(0,8).join(" "),"starts",b.startsPerMatch,"sec",b.seconds,"splice",b.splicePerMatch,"L",b.firstSide,"\n",b.mechs.map(m=>m.name+" "+m.win+"/"+m.dealtPerMatch).join("  "),"\n",b.teams.map(t=>t.team+" "+t.win).join("  "),"\n",b.actions.slice(0,+process.argv[2]).map(a=>a.id+" "+a.uses+"/"+a.damage).join("  "))' $f ${4:-10}
