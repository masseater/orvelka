import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { NEUTRAL, bySlot, stepWorld, type Fighter } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS } from "#/tuning/index.ts";
import { BOARDED } from "./boards.ts";
import { Follow } from "./camera.ts";
import { HANDOVER, Setpiece } from "./setpiece.ts";

const SETTLE = 21;
const TALL = 17;

interface Shown {
  frame: number;
  on: boolean;
  eye: Vector3;
  subject: { x: number; low: number; high: number };
  both: [own: number, foe: number];
}

function play(id: string, dist: number, aspect: number, superCam = true): Shown[] {
  const card = CARDS.get(id)!;
  const { w } = rig([card.machine, null, 0, null], { dist });
  const [me, , foe] = w.fighters as [Fighter, Fighter, Fighter];
  const mark = w.fighters.find((f) => f.slot === me.target) ?? foe;
  mark.hp = 9999;
  const [cam, piece] = [new Follow(), new Setpiece()];
  const seen: Shown[] = [];
  const at = new Vector3();
  const spot = (f: { x: number; y: number; z: number }, up: number): Vector3 =>
    at
      .set(f.x, f.y + up, f.z)
      .applyMatrix4(cam.camera.matrixWorldInverse)
      .applyMatrix4(cam.camera.projectionMatrix)
      .clone();
  const words = [...parse(`5*${SETTLE}`), ...parse(`${enter(me, card)} 5*190`)];
  for (const word of words) {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    if (superCam) piece.tick(w.stage, me, bySlot(w, me.moveTarget));
    cam.tick(w.stage, me, bySlot(w, me.target), [], piece.cue);
    const own = new Vector3(me.x, me.y, me.z);
    const take = piece.take(1, own, w.stage, aspect);
    cam.frame(1, own, w.stage, aspect, take);
    const shown = piece.subject(own);
    seen.push({
      frame: me.action?.id === id ? me.moveFrame : 0,
      on: take !== null,
      eye: cam.camera.position.clone(),
      subject: { x: spot(shown, 9.5).x, low: spot(shown, 0).y, high: spot(shown, TALL).y },
      both: [spot(me, 9.5).x, spot(mark, 9.5).x],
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
    const seen = play(id, dist, aspect).filter((s) => s.on);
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
    const seen = play(id, 75, 16 / 9);
    const end = seen.findLastIndex((s) => s.frame > 0);
    const rest = seen.slice(end - HANDOVER + 3, end + 30);
    expect(rest.filter((s) => s.on)).toEqual([]);
    expect(rest.filter((s) => s.both.some((x) => Math.abs(x) > 0.86))).toEqual([]);
    const plain = play(id, 75, 16 / 9, false);
    expect(seen[end + 1]!.eye.distanceTo(plain[end + 1]!.eye)).toBeLessThan(9);
    expect(seen[end + 40]!.eye.distanceTo(plain[end + 40]!.eye)).toBeLessThan(1);
  });
});
