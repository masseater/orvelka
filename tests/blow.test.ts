import { describe, expect, it } from "vitest";
import { type Blow, weigh } from "../src/sim/blow.ts";
import { MACHINES, isMelee, machineIndex } from "../src/tuning.ts";
import { rig } from "./drive.ts";

const strung = (machine: number, first: string): Blow[] => {
  const r = rig([machine, null, 0, null], { dist: 24 });
  const felt: Blow[] = [];
  r.play([`${first}*2 5*4 ${"5B*2 5*4 ".repeat(40)}`], 0, (w) => felt.push(...w.events.filter((e) => e.t === "hit" && e.b === 0).map((e) => weigh(w, e))));
  return felt.slice(0, felt.findIndex((b) => b.heft === "heavy") + 1);
};
const landed = (source: string, v: number, corr: number): Blow => {
  const { w } = rig([0, null, 0, null]);
  const foe = w.fighters[1]!;
  foe.corr = corr;
  return weigh(w, { t: "hit", a: foe.slot, b: 0, x: 0, y: 0, z: 0, v, s: source });
};

describe("当たりの重さ", () => {
  it.each(MACHINES.map((m, i) => [m.id, i] as const))("%s の連続格闘は、補正で減っても、途中が軽く、締めの一撃がいちばん重い", (_, machine) => {
    const { n } = MACHINES[machine]!.melee;
    const felt = strung(machine, "5B").filter((b) => !b.shot);
    expect(isMelee(n) && felt.length).toBe(isMelee(n) && n.stages.length);
    expect(felt.map((b) => b.heft)).toEqual(felt.map((_b, i) => (i === felt.length - 1 ? "heavy" : i ? "light" : "plain")));
    expect(felt.at(-1)!.might).toBe(Math.max(...felt.map((b) => b.might)));
    expect(felt.map((b) => b.climb)).toEqual(felt.map((_b, i) => i));
  });
  it("何度も当たる段は、最後に当たった分だけを重く数える", () => {
    const felt = strung(machineIndex("kedge"), "6B");
    expect(felt.map((b) => b.heft)).toEqual(["plain", "light", "light", "heavy"]);
  });
  it("格闘の途中に出す弾は、格闘の一撃ではなく、弾の威力で数える", () => {
    const shots = strung(machineIndex("semaphore"), "5B").filter((b) => b.shot);
    expect(new Set(shots.map((b) => b.heft))).toEqual(new Set(["light"]));
    expect(landed("foghorn.rush", 60, 0.6)).toMatchObject({ might: 118, heft: "heavy", shot: { look: "wave" } });
  });
  it("連続技の途中に当てた射撃を、補正で小さく数えない", () => {
    expect(landed("halyard.shot", 42, 0.9)).toMatchObject({ might: 105, climb: 0, heft: "heavy" });
    expect(landed("halyard.spmelee", 22, 0.15).heft).toBe("light");
  });
});
