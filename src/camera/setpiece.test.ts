import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { NEUTRAL, ST, bySlot, groundAt, segmentHit, stepWorld, type Fighter } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, STAGES, type ActionDef } from "#/tuning/index.ts";
import { BOARDED, boardOf } from "./boards.ts";
import { Follow } from "./camera.ts";
import { AFTER, FIRED, HANDOVER, Setpiece } from "./setpiece.ts";

const SETTLE = 21;
const TALL = 17;
const CHEST = 11;

interface Shown {
  frame: number;
  on: "own" | "foe" | null;
  eye: Vector3;
  subject: { x: number; low: number; high: number };
  both: [own: number, foe: number];
  share: number;
  led: boolean;
  acting: boolean;
  reels: boolean;
  across: number;
  shaded: boolean;
  struck: boolean;
}

type Place = readonly [stage: number, x: number, z: number, toX: number, toZ: number];
interface Shoot {
  dist?: number;
  aspect?: number;
  superCam?: boolean;
  place?: Place;
  next?: string;
  dodges?: boolean;
}

function play(id: string, o: Shoot): Shown[] {
  const { dist = 75, aspect = 16 / 9, superCam = true, place, next = "", dodges } = o;
  const card = CARDS.get(id)!;
  const { w } = rig([card.machine, null, 0, null], { dist });
  const [me, , foe] = w.fighters as [Fighter, Fighter, Fighter];
  const mark = w.fighters.find((f) => f.slot === me.target) ?? foe;
  mark.hp = 9999;
  if (place) {
    const stage = STAGES[place[0]]!;
    w.stage = { ...stage, solids: stage.solids.slice() };
    for (const [f, x, z] of [
      [me, place[1], place[2]],
      [mark, place[3], place[4]],
    ] as const)
      Object.assign(f, { x, z, y: groundAt(stage, x, z, 60) });
    me.yaw = Math.atan2(mark.x - me.x, mark.z - me.z);
  }
  const [cam, piece] = [new Follow(), new Setpiece()];
  const seen: Shown[] = [];
  const at = new Vector3();
  const spot = (f: { x: number; y: number; z: number }, up: number): Vector3 =>
    at
      .set(f.x, f.y + up, f.z)
      .applyMatrix4(cam.camera.matrixWorldInverse)
      .applyMatrix4(cam.camera.projectionMatrix)
      .clone();
  const { total } = card.def as { total: number };
  const words = [
    ...parse(`5*${SETTLE} ${enter(me, card)} 5*${total}`),
    ...parse(`${next} 5*190`).slice(0, 190 - total),
  ];
  for (const word of words) {
    if (dodges && me.moveFrame > AFTER) mark.x += 4;
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    if (superCam) piece.tick(w, me, bySlot(w, me.moveTarget));
    cam.tick(w.stage, me, bySlot(w, me.target), [], piece.cue);
    const own = new Vector3(me.x, me.y, me.z);
    const take = piece.take(1, own, w.stage, aspect);
    cam.frame(1, own, w.stage, aspect, take);
    const shown = piece.subject(own);
    const eye = cam.camera.position.clone();
    const right = new Vector3().setFromMatrixColumn(cam.camera.matrixWorld, 0);
    const [dx, dz] = [mark.x - me.x, mark.z - me.z];
    seen.push({
      frame: me.action?.id === id ? me.moveFrame : 0,
      on: take && (shown === own ? "own" : "foe"),
      eye,
      subject: { x: spot(shown, 9.5).x, low: spot(shown, 0).y, high: spot(shown, TALL).y },
      both: [spot(me, 9.5).x, spot(mark, 9.5).x],
      share: (spot(mark, TALL).y - spot(mark, 0).y) / 2,
      acting: me.action !== null || me.meleeKey !== "",
      reels: [ST.stagger, ST.stun, ST.knock].some((s) => s === mark.state),
      led: take !== null || piece.cue !== undefined,
      across: (right.x * dx + right.z * dz) / Math.hypot(dx, dz),
      shaded: segmentHit(w.stage, shown.x, shown.y + CHEST, shown.z, eye.x, eye.y, eye.z) >= 0,
      struck: mark.hitstop > 0,
    });
  }
  return seen;
}

it("絵コンテは、実在する動けない技だけに付く", () => {
  expect(BOARDED.filter((id) => !CARDS.get(id)?.def.noDash)).toEqual([]);
});

describe.each(BOARDED.map((id) => [id]))("%s の絵コンテ", (id) => {
  const total = (CARDS.get(id)!.def as { total: number }).total;

  it.each([
    [40, 16 / 9],
    [75, 16 / 9],
    [120, 16 / 9],
    [75, 8 / 9],
  ])("主役を大きく写し、切り替え以外では飛ばない（距離%f、縦横比%f）", (dist, aspect) => {
    const seen = play(id, { dist, aspect }).filter((s) => s.on);
    expect(seen.length).toBeGreaterThan(total * 0.6);
    expect(
      seen
        .filter(({ subject: { x, low, high } }) => Math.abs(x) > 0.8 || high - low < 0.36)
        .map((s) => `${s.frame}F ${JSON.stringify(s.subject)}`),
    ).toEqual([]);
    const hops = seen.filter((s, i) => i && s.eye.distanceTo(seen[i - 1]!.eye) > 4);
    expect(hops.length).toBeLessThanOrEqual(3);
  });

  it("動けるようになる前に、自機と敵が入るいつものカメラへ戻る", () => {
    const seen = play(id, {});
    const end = seen.findLastIndex((s) => s.frame > 0);
    const rest = seen.slice(end - HANDOVER + 3, end + 30);
    expect(rest.filter((s) => s.on)).toEqual([]);
    expect(rest.filter((s) => s.both.some((x) => Math.abs(x) > 0.86))).toEqual([]);
    const plain = play(id, { superCam: false });
    expect(seen[end + 1]!.eye.distanceTo(plain[end + 1]!.eye)).toBeLessThan(9);
    const settled = seen.findLastIndex((s) => s.led) + 50;
    expect(seen[settled]!.eye.distanceTo(plain[settled]!.eye)).toBeLessThan(1);
  });
});

const CROWDED: readonly Place[] = [
  [0, 60, -20, 60, -100],
  [0, 15, -313, -27, -244],
  [0, 190, 121, 112, 103],
  [1, -86, -251, -7, -241],
  [1, 71, -238, 33, -168],
  [2, -106, -60, -183, -81],
  [2, -255, -74, -276, -151],
  [2, -258, 142, -242, 64],
];
const TURNED = 0.08;

describe.each(BOARDED.map((id) => [id]))("%s を、物の多い所で撃つとき", (id) => {
  const shows = CROWDED.map((place) => play(id, { place }));

  it("撃った向きは、技の始めから終わりまで、画面の左右で入れ替わらない", () => {
    const sides = shows.map((seen) => {
      const ways = seen.filter((s) => s.led && Math.abs(s.across) > TURNED);
      return new Set(ways.map((s) => Math.sign(s.across))).size;
    });
    expect(sides).toEqual(CROWDED.map(() => 1));
  });

  it("小屋や岩は、主役の胸をほとんど隠さない", () => {
    const taken = shows.flat().filter((s) => s.on);
    expect(taken.filter((s) => s.shaded).length).toBeLessThan(taken.length * 0.03);
  });
});

const closerOf = (id: string) =>
  (CARDS.get(id)!.def as ActionDef).spawns!.find((q) => q.shot.freeze)!;
const [ENDED, LATE] = [false, true].map((late) =>
  BOARDED.filter(
    (id) => closerOf(id) && late === (boardOf(CARDS.get(id)!.def as ActionDef)!.back !== undefined),
  ),
) as [string[], string[]];

describe.each(ENDED.map((id) => [id]))("%s の締めの一撃", (id) => {
  const fired = closerOf(id).at;

  it.each([30, 80, 125, 170])(
    "撃ったあとに受ける側へ切り替え、当たる所を見せる（距離%f）",
    (dist) => {
      const seen = play(id, { dist });
      const taken = seen.filter((s) => s.on === "foe").map((s) => s.frame);
      const hit = seen.find((s) => s.struck);
      if (dist <= 80) expect(taken.length).toBeGreaterThan(0);
      if (taken.length) {
        expect(taken[0]).toBeGreaterThanOrEqual(fired + FIRED);
        expect(taken.at(-1)).toBeGreaterThanOrEqual(hit!.frame + AFTER - 1);
      } else if (hit) {
        expect(Math.max(...hit.both.map(Math.abs))).toBeLessThan(0.86);
      }
    },
  );
});

describe.each(LATE.map((id) => [id]))("%s の、動けるようになってから届く締めの一撃", (id) => {
  const after = (o: Shoot): Shown[] => {
    const seen = play(id, o);
    return seen.slice(seen.findLastIndex((s) => s.frame > 0) + 1);
  };

  it.each([30, 80, 125, 170])(
    "敵がよろけてから寄り、当たるとき敵を画面の3割以上に写して、自機も残す（距離%f）",
    (dist) => {
      const seen = after({ dist });
      const hit = seen.findIndex((s) => s.struck);
      expect(seen.slice(0, hit).filter((s) => s.led && !s.reels)).toEqual([]);
      expect(seen[hit]!.share).toBeGreaterThanOrEqual(0.3);
      expect(seen[hit]!.share).toBeGreaterThan(seen[0]!.share * 1.5);
      const near = seen.slice(0, hit + AFTER);
      expect(near.filter((s) => s.both.some((x) => Math.abs(x) > 0.86))).toEqual([]);
      expect(near.filter((s, i) => i && s.eye.distanceTo(near[i - 1]!.eye) > 9)).toEqual([]);
    },
  );

  it("敵がよけたとき、または自機が次の技を出したら、寄らない", () => {
    expect(after({ dodges: true }).filter((s) => s.led)).toEqual([]);
    const busy = after({ next: "5*8 5A*2" });
    expect(busy.some((s) => s.acting)).toBe(true);
    expect(busy.slice(busy.findIndex((s) => s.acting) + 1).filter((s) => s.led)).toEqual([]);
  });
});
