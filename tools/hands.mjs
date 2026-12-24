import { PLAYS, act, slackOf, suits } from "../tests/hands.ts";
import { MACHINES, machineIndex } from "../src/tuning.ts";

const [id = "all", late = "12"] = process.argv.slice(2);
const list = id === "all" ? MACHINES.map((_, i) => i) : id.split(",").map(machineIndex);
for (const p of PLAYS) {
  console.log(`\n${p.name}`);
  for (const m of list.filter((i) => suits(i, p))) {
    const { parts, end, dmg, held } = act(m, Number(late), p);
    console.log(`  ${MACHINES[m].name.padEnd(10)}遅れ${String(slackOf(m, p)).padStart(2)}Fまで 威力${String(dmg).padStart(4)} ${(held / 60).toFixed(1)}秒 ${end} ${parts.join(" ")}`);
  }
}
