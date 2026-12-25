import { PLAYS, act, armsOf, openings, slackOf, suits, type Play } from "#/trials/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";

const [id = "all", late = "12"] = process.argv.slice(2);
const list = id === "all" ? MACHINES.map((_, i) => i) : id.split(",").map(machineIndex);
function told(m: number, p: Play): string {
  const { parts, end, dmg, held } = act(m, Number(late), p);
  const slack = slackOf(m, p);
  return parts.length
    ? `${slack < 0 ? "すぐ押すと切れる" : `遅れ${String(slack).padStart(2)}Fまで`} 威力${String(dmg).padStart(4)} ${(held / 60).toFixed(1)}秒 ${end} ${parts.join(" ")}`
    : "動かない相手には当たらない";
}
for (const p of PLAYS) {
  console.log(`\n${p.name}`);
  for (const m of list.filter((i) => suits(i, p)))
    console.log(`  ${MACHINES[m]!.name.padEnd(10)}${told(m, p)}`);
}
for (const m of list) {
  console.log(`\n${MACHINES[m]!.name} の武装を当てて、落ちるまで主射`);
  for (const card of armsOf(m))
    for (const p of openings(card))
      console.log(`  ${card.id.padEnd(24)}${String(p.from).padStart(4)}m ${told(m, p)}`);
}
