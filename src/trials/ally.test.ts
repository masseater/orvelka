import { describe, expect, test } from "vite-plus/test";
import { look } from "#/ai/index.ts";
import { ST, hurtShot, type Fighter } from "#/sim/index.ts";
import { CARDS, SYSTEM, machineIndex, type ActionDef } from "#/tuning/index.ts";
import { rig, type Rig } from "./drive.ts";

const spawn = (id: string): ActionDef["spawns"] => (CARDS.get(id)!.def as ActionDef).spawns;
function lined(
  machine: string,
  o: Partial<Fighter> = {},
  ally = "fender",
): Rig & { me: Fighter; ally: Fighter; foe: Fighter } {
  const r = rig([machineIndex(machine), machineIndex(ally), machineIndex("halyard"), null], {
    dist: 160,
  });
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
    expect(r.ally.state).toBe(ST.stagger);
    expect([r.ally.downValue, r.ally.correction]).toEqual([down, corr]);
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
  test("味方が着けた鋼板バリアは、味方の弾も受け止める。鋼板は減らない", () => {
    const r = lined("bollard");
    r.play(["2Z 5*60 5A 5*60"]);
    const wall = r.w.shots.find((s) => s.spec.kind === "wall")!;
    expect([wall.bearer, wall.hp]).toEqual([1, wall.spec.hp]);
    expect(struck(r, 1)).toEqual([]);
    hurtShot(r.w, wall, wall.hp);
    r.play(["5A 5*60"]);
    expect(struck(r, 1).length).toBeGreaterThan(0);
  });
});

describe("CPUの相方", () => {
  const drones = [...CARDS.values()].filter(
    ({ weapon, def }) => weapon === "super" && (def as ActionDef).spawns?.[0]!.shot.child,
  );
  test.each(drones.map((c) => [c.id, c.machine] as const))(
    "%s が終わって動けるようになったあとも、弾が狙っているあいだは、その敵を任せる",
    (id, machine) => {
      const r = rig([machine, machineIndex("fender"), machineIndex("halyard"), null], {
        dist: 100,
      });
      const [me, mate, foe] = r.w.fighters as [Fighter, Fighter, Fighter];
      Object.assign(me, { target: foe.slot, burstLeft: 900, superUsed: 0 });
      Object.assign(foe, { hp: 9999, hpMax: 9999 });
      const left = (): number => look(r.w, mate).mate!.cutting;
      const before = left();
      r.play(["5E*4"]);
      for (let n = 0; n < 200 && me.action; n++) r.play(["5"]);
      const flying = r.w.shots.some((s) => s.source === id);
      const during = left();
      for (let n = 0; n < 400 && r.w.shots.length; n++) r.play(["5"]);
      expect([before, flying, during, left()]).toEqual([-1, true, foe.slot, -1]);
    },
  );
});
