import { describe, expect, test } from "vite-plus/test";
import {
  cloneWorld,
  createWorld,
  hashWorld,
  segmentHit,
  type Brittle,
  type World,
} from "#/sim/index.ts";
import { enter, rig, struck, type Rig } from "#/trials/index.ts";
import {
  CARDS,
  STAGES,
  SYSTEM,
  isMelee,
  machineIndex,
  type ActionDef,
  type Solid,
} from "#/tuning/index.ts";
import { restart } from "./rerun.ts";

const brittle = (s: Solid): s is Brittle => "hp" in s && s.hp !== undefined;
const FRAGILE = STAGES.flatMap((stage, index) =>
  stage.solids.flatMap((s, i) => (brittle(s) ? [{ stage, index, i, s }] : [])),
);
const TAGS = [...new Map(FRAGILE.map((q) => [q.s.tag, q])).entries()];
const HALYARD = machineIndex("halyard");
const wide = (s: Brittle): number => (s.t === "cyl" ? s.r : Math.hypot(s.hx, s.hz));

function behind(
  { stage, index, s }: (typeof FRAGILE)[number],
  machine: number,
  gap = 30,
  solids: Solid[] = [s],
): Rig {
  const r = rig([machine, null, HALYARD, null], { stage: index });
  r.w.stage = { ...r.w.stage, solids };
  const [me, foe] = r.w.fighters;
  Object.assign(me!, { x: s.x, z: s.z + wide(s) + gap, y: s.y0, grounded: s.y0 ? 0 : 1 });
  Object.assign(foe!, { x: s.x, z: s.z - wide(s) - gap, y: s.y0 });
  expect(stage.solids).toContain(s);
  return r;
}
const seen = (w: World, s: Brittle): boolean =>
  segmentHit(w.stage, s.x, s.y0 + 9, s.z + 60, s.x, s.y0 + 9, s.z - 60) < 0;
const broken = (r: Rig): number => r.log.filter((e) => e.t === "crumble").length;

describe("壊れる障害物", () => {
  test("どのステージにも壊れるものと壊れないものがあり、番号は機体の番号と重ならない", () => {
    for (const { solids } of STAGES) {
      expect(solids.filter(brittle).length).toBeGreaterThan(10);
      expect(
        solids.filter((s) => s.t === "box" && !brittle(s) && s.y1 >= SYSTEM.body.height).length,
      ).toBeGreaterThan(2);
    }
    expect(Math.min(...FRAGILE.map((q) => q.i))).toBeGreaterThan(3);
  });
  test("壊れるものの上には、何も載っていない", () => {
    for (const { stage, s } of FRAGILE) {
      const above = stage.solids.filter(
        (o) =>
          (o.t === "box" || o.t === "cyl") &&
          o !== s &&
          Math.abs(o.y0 - s.y1) < 3 &&
          Math.hypot(o.x - s.x, o.z - s.z) < wide(s) + ("r" in o ? o.r : Math.hypot(o.hx, o.hz)),
      );
      expect(
        above.map((o) => o.tag),
        `${s.tag} (${s.x},${s.z})`,
      ).toEqual([]);
    }
  });
  test.each(TAGS)("%s は主射1〜4発で崩れ、崩れたら射線も当たりも消える", (_, spot) => {
    const { s, i } = spot;
    const r = behind(spot, HALYARD);
    const other = spot.stage.solids.findIndex((o, k) => k !== i && brittle(o));
    r.w.stage = { ...r.w.stage, solids: [s, spot.stage.solids[other]!] };
    let shots = 0;
    for (; !broken(r) && shots < 6; shots++) {
      Object.assign(r.w.fighters[0]!, {
        x: s.x,
        z: s.z + wide(s) + 30,
        y: s.y0,
        vx: 0,
        vy: 0,
        vz: 0,
        ammo: r.w.fighters[0]!.ammo.map(() => 9),
      });
      expect(seen(r.w, s)).toBe(false);
      r.play(["5A 5*59"]);
    }
    expect(shots).toBeGreaterThanOrEqual(1);
    expect(shots).toBeLessThanOrEqual(4);
    expect(r.w.walls[i]).toBe(0);
    expect(r.w.walls[other]).toBe(1);
    expect(seen(r.w, s)).toBe(true);
    expect(
      r.log.filter((e) => e.t === "chip" || e.t === "crumble").map((e) => [e.t, e.a, e.b, e.s]),
    ).toEqual([
      ...Array.from({ length: shots - 1 }, () => ["chip", i, 0, "halyard.main"]),
      ["crumble", i, 0, "halyard.main"],
    ]);
    expect(spot.stage.solids).toContain(s);
  });
  test("足を止めて撃つ照射は1本を1秒以内に抜き、太い照射は、真ん中が外れても幅が触れた柱を削る", () => {
    const beams = [...CARDS.values()].flatMap((c) => {
      const q =
        isMelee(c.def) || c.def.glide || c.weapon !== "spShot"
          ? undefined
          : c.def.spawns?.find((sp) => sp.shot.kind === "laser");
      return q ? [{ c, radius: q.shot.radius }] : [];
    });
    expect(beams.filter((q) => q.radius > 6).length).toBeGreaterThan(0);
    const spot = TAGS.find(([tag]) => tag === "saltstack")![1];
    for (const { c, radius } of beams)
      for (const aside of radius > 6 ? [0, wide(spot.s) + radius * 0.6] : [0]) {
        const r = behind(spot, c.machine);
        for (const f of r.w.fighters) f.x += aside;
        r.play([`${enter(r.w.fighters[0]!, c)} 5*150`]);
        const [first, last] = [
          r.log.find((e) => e.t === "chip"),
          r.log.find((e) => e.t === "crumble"),
        ];
        expect(first, c.id).toBeDefined();
        expect(last?.f ?? Infinity, c.id).toBeLessThan(first!.f + 60);
      }
  });
  test("爆風は、届く範囲の壊れるものをまとめて壊す", () => {
    const grove = FRAGILE.filter((q) => q.s.tag === "coral" && q.s.x < 0 && q.s.z > 0);
    expect(grove).toHaveLength(3);
    const c = CARDS.get("kedge.spshot")!;
    const { dmg } = (c.def as ActionDef).spawns![0]!.shot;
    const r = behind(
      grove[0]!,
      c.machine,
      30,
      grove.map((q) => q.s),
    );
    const mid = {
      x: grove.reduce((n, q) => n + q.s.x / 3, 0),
      z: grove.reduce((n, q) => n + q.s.z / 3, 0),
    };
    Object.assign(r.w.fighters[1]!, mid);
    Object.assign(r.w.fighters[0]!, { x: mid.x + 100, z: mid.z });
    r.play([`${enter(r.w.fighters[0]!, c)} 5*120`]);
    const told = r.log.filter((e) => e.t === "crumble");
    expect(told.map((e) => e.a).toSorted((a, b) => a - b)).toEqual(
      grove.map((q) => q.i).toSorted((a, b) => a - b),
    );
    expect(told.map((e) => [e.f, e.v])).toEqual(told.map(() => [told[0]!.f, dmg]));
  });
  test.each([
    ["転がって進む波", "cutwater.spshot", 40, 40, 1],
    ["飛んで戻る輪", "fender.spshot", 40, 40, 1],
    ["地面で跳ね返った照射", "sextant.cs", 120, 6, 15],
    ["溜めて振る刃", "harpoon.super", 4, 20, 1],
    ["跳んで突き下ろす刃", "harpoon.b", 6, 6, 1],
  ])("%sでも削れる", (_, id, near, far, most) => {
    const c = CARDS.get(id)!;
    const spot = TAGS.find(([tag]) => tag === "saltstack")![1];
    const r = behind(spot, c.machine, near);
    r.w.walls[spot.i] = 100;
    r.w.fighters[1]!.z = spot.s.z - wide(spot.s) - far;
    r.play([`${enter(r.w.fighters[0]!, c)} 5*150`]);
    const chips = r.log.filter((e) => e.t === "chip");
    expect(chips.length).toBeGreaterThan(0);
    expect(chips.length).toBeLessThanOrEqual(most);
    expect(new Set(chips.map((e) => `${e.a} ${e.b} ${e.s}`))).toEqual(
      new Set([`${spot.i} 0 ${id}`]),
    );
  });
  test("呼んだ助っ人の刃でも削れる", () => {
    const c = CARDS.get("foghorn.spshot.side")!;
    const { blow, stay } = (c.def as ActionDef).assist![0]!;
    const spot = TAGS.find(([tag]) => tag === "saltstack")![1];
    const r = behind(spot, c.machine, 60);
    r.w.walls[spot.i] = 100;
    r.w.fighters[1]!.z = spot.s.z - wide(spot.s) - 4;
    r.play([enter(r.w.fighters[0]!, c)], stay + 90);
    expect(r.log.filter((e) => e.t === "chip" && e.v === blow!.dmg && e.b === 0)).toHaveLength(1);
  });
  test("刃は届いた前のものだけを1段に1回だけ削り、後ろのものと、足場にしている箱は削らない", () => {
    const spot = TAGS.find(([tag]) => tag === "container")![1];
    const r = behind(spot, machineIndex("fid"), 3);
    r.play(["5B 5*60"]);
    const chips = r.log.filter((e) => e.t === "chip");
    expect(chips.length).toBeGreaterThan(0);
    expect(new Set(chips.map((e) => e.f)).size).toBe(chips.length);
    expect(chips.length).toBeLessThanOrEqual(r.log.filter((e) => e.t === "swing").length);
    const turned = behind(spot, machineIndex("harpoon"), 5);
    turned.w.fighters[1]!.z = turned.w.fighters[0]!.z + 16;
    turned.play(["8B 5*40"]);
    expect(turned.log.filter((e) => e.t === "hit").length).toBeGreaterThan(0);
    expect(turned.log.filter((e) => e.t === "chip")).toEqual([]);
    const top = behind(spot, machineIndex("harpoon"));
    Object.assign(top.w.fighters[0]!, { x: spot.s.x, z: spot.s.z, y: spot.s.y1, grounded: 1 });
    Object.assign(top.w.fighters[1]!, { x: spot.s.x, z: spot.s.z - 16, y: spot.s.y1 });
    top.play(["8B 5*40"]);
    expect(top.log.filter((e) => e.t === "hit").length).toBeGreaterThan(0);
    expect(top.log.filter((e) => e.t === "chip")).toEqual([]);
  });
  test("吹き飛んだ機体は、行く手の壊れるものを突き破り、少し遅くなって飛び続ける。壊れない箱には止められる", () => {
    const spot = TAGS.find(([tag]) => tag === "saltstack")![1];
    const flown = (solids: Solid[], away = -1): { z: number; r: Rig } => {
      const r = behind(spot, HALYARD, SYSTEM.body.radius + 0.1, solids);
      const [me, foe] = r.w.fighters;
      struck(r.w, me!, foe!, "knock", 0, away, true, 0, { push: 2.4, lift: 1 });
      r.play([], 40);
      return { z: me!.z, r };
    };
    const through = flown([spot.s]);
    expect(broken(through.r)).toBe(1);
    expect(through.r.log.find((e) => e.t === "crumble")).toMatchObject({ b: 2, s: "" });
    expect(through.z).toBeLessThan(spot.s.z - wide(spot.s));
    expect(through.z).toBeGreaterThan(flown([]).z);
    const { hp: _, ...firm } = spot.s;
    const stopped = flown([firm as Solid]);
    expect(broken(stopped.r)).toBe(0);
    expect(stopped.z).toBeGreaterThan(spot.s.z);
    expect(broken(flown([spot.s], 1).r)).toBe(0);
  });
  test("掴んで運ばれる機体も、行く手の壊れるものを突き破る", () => {
    const c = CARDS.get("cutwater.rush")!;
    const spot = TAGS.find(([tag]) => tag === "saltstack")![1];
    const r = behind(spot, c.machine, 60);
    const [me, foe] = r.w.fighters;
    foe!.z = me!.z - 14;
    let carried = false;
    r.play([`${enter(me!, c)} 5*150`], 0, (w) => {
      if (w.events.some((e) => e.t === "crumble" && e.b === 0 && e.s === ""))
        carried = foe!.grip !== null;
    });
    expect(broken(r)).toBe(1);
    expect(carried).toBe(true);
  });
  test("足場が崩れたら、上の機体と油だまりは落ちる", () => {
    const spot = TAGS.find(([tag]) => tag === "container")![1];
    const { s, i } = spot;
    const r = rig([HALYARD, HALYARD, HALYARD, null], { stage: spot.index });
    r.w.stage = { ...r.w.stage, solids: [s] };
    const [me, mate, foe] = r.w.fighters;
    const pool = (CARDS.get("skipjack.spshot.back")!.def as ActionDef).spawns![0]!.shot;
    Object.assign(me!, { x: s.x, z: s.z + wide(s) + 30, y: s.y0 });
    Object.assign(foe!, { x: s.x, z: s.z - wide(s) - 30, y: s.y0 });
    Object.assign(mate!, { x: s.x, z: s.z, y: s.y1, grounded: 1 });
    r.play(["5A 5*2"]);
    while (!r.w.shots.length) r.play([], 1);
    r.w.shots.push({ ...r.w.shots[0]!, id: 999, spec: pool, x: s.x, y: s.y1, z: s.z });
    r.w.walls[i] = 0.1;
    r.play([], 40);
    expect(broken(r)).toBe(1);
    expect(mate!.y).toBeLessThan(s.y1 - 3);
    expect(r.w.shots.find((q) => q.id === 999)!.y).toBe(0);
    r.play([], 90);
    expect(mate!.y).toBe(0);
  });
  test("壊れ方は写しへ移り、照合の値を変え、位置を戻すと元に戻る", () => {
    const w = createWorld({
      stage: 0,
      seed: 1,
      slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
    });
    const copy = cloneWorld(w);
    copy.walls[9] = 0.5;
    expect(w.walls[9]).toBe(1);
    expect(hashWorld(copy)).not.toBe(hashWorld(w));
    restart(copy);
    expect(copy.walls).toEqual(STAGES[0]!.solids.map(() => 1));
    expect(copy.stage).toBe(STAGES[0]);
  });
});
