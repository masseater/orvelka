import { describe, expect, test } from "vite-plus/test";
import { hurtShot } from "../src/sim/hit.ts";
import { ST, type Fighter } from "../src/sim/state.ts";
import { CARDS, SYSTEM, machineIndex, type ActionDef } from "../src/tuning.ts";
import { type Rig, rig } from "./drive.ts";

const spawn = (id: string): ActionDef["spawns"] => (CARDS.get(id)!.def as ActionDef).spawns;
function lined(machine: string, o: Partial<Fighter> = {}, ally = "fender"): Rig & { me: Fighter; ally: Fighter; foe: Fighter } {
  const r = rig([machineIndex(machine), machineIndex(ally), machineIndex("halyard"), null], { dist: 160 });
  const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
  Object.assign(mate, { x: 0, z: 20, yaw: Math.PI, ...o });
  return { ...r, me, ally: mate, foe };
}
const struck = (r: Rig, slot: number) => r.log.filter((e) => e.t === "hit" && e.a === slot);

describe("味方の弾", () => {
  test("間にいる味方に当たって止まり、威力は10分の1。よろけは敵に当てたときと同じ", () => {
    const r = lined("halyard");
    r.play(["5A 5*40"]);
    const { dmg, down, corr } = spawn("halyard.main")![0]!.shot;
    expect(struck(r, 1).map((e) => e.v)).toEqual([Math.ceil(dmg * SYSTEM.damage.onAlly)]);
    expect(struck(r, 2)).toEqual([]);
    expect(r.ally.st).toBe(ST.stagger);
    expect([r.ally.downValue, r.ally.corr]).toEqual([down, corr]);
  });
  test("味方は、味方の弾では撃破されない", () => {
    const r = lined("halyard", { hp: 2 });
    r.play(["5A 5*40"]);
    expect(struck(r, 1)).toHaveLength(1);
    expect([r.ally.hp, r.ally.deaths]).toEqual([1, 0]);
  });
  test("撃った側の与ダメージにも覚醒ゲージにもならない", () => {
    const r = lined("halyard");
    r.play(["5A 5*40"]);
    expect([r.me.dealt, r.me.ex, r.ally.lastHitBy]).toEqual([0, 0, -1]);
  });
  test("照射と爆風も味方に当たり、撃った本人には当たらない", () => {
    const beam = lined("halyard");
    beam.play(["5X 5*70"]);
    expect(struck(beam, 1).length).toBeGreaterThan(3);
    const blast = lined("bollard", { z: 78 });
    blast.play(["2X 5*40"]);
    expect(struck(blast, 1).length).toBeGreaterThan(0);
    expect(struck(blast, 0)).toEqual([]);
  });
  test("格闘は味方に当たらない", () => {
    const r = lined("fid", { z: 74 });
    r.play(["5B 5*40"]);
    expect(struck(r, 1)).toEqual([]);
  });
  test("味方が着けた防材は、味方の弾も受け止める。防材は減らない", () => {
    const r = lined("bollard");
    r.play(["2Z 5*60 5A 5*60"]);
    const wall = r.w.shots.find((s) => s.spec.kind === "wall")!;
    expect([wall.on, wall.hp]).toEqual([1, wall.spec.hp]);
    expect(struck(r, 1)).toEqual([]);
    hurtShot(r.w, wall, wall.hp);
    r.play(["5A 5*60"]);
    expect(struck(r, 1).length).toBeGreaterThan(0);
  });
});
