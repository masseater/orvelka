import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vitest";
import { NEUTRAL } from "../src/sim/input.ts";
import { stepWorld } from "../src/sim/world.ts";
import { type ActionDef, CARDS, MACHINES, type MoveCard } from "../src/tuning.ts";
import { Follow, cueOf } from "../src/view/camera.ts";
import { parse, ready, rig } from "./drive.ts";

const LEAN: Record<string, string> = { n: "5", f: "8", s: "6", b: "2" };
const MASH = `5*9 ${"5B 5*9 ".repeat(5)}`;
const HOLD = 20;

interface Seen {
  cue: ReturnType<typeof cueOf>;
  busy: boolean;
  foe: [number, number];
  crown: number;
  feet: number;
  turn: number;
}

const script = (c: MoveCard, start: () => string): string => {
  if (c.weapon !== "melee") return start();
  const key = c.id.split(".")[1]!;
  return key === "d" ? `8C 8 8C 8*8 8B ${MASH}` : `${LEAN[key]}B ${MASH}`;
};

function watch(c: MoveCard, dist: number, aspect: number): Seen[] {
  const { w } = rig([c.machine, null, c.machine ? 0 : 6, null], { dist });
  const [me, foe] = w.fighters;
  foe!.hp = 9999;
  const cam = new Follow();
  const at = new Vector3();
  const seen: Seen[] = [];
  const spot = (x: number, y: number, z: number): [number, number] => {
    const p = at.set(x, y, z).applyMatrix4(cam.camera.matrixWorldInverse);
    if (p.z > -0.5) return [9, 9];
    p.applyMatrix4(cam.camera.projectionMatrix);
    return [p.x, p.y];
  };
  let words = parse(`5*${HOLD + 1}`);
  let last = 0;
  for (let t = 0; t < words.length; t++) {
    if (t === HOLD) words = words.slice(0, HOLD).concat(parse(`${script(c, () => ready(me!, c))} 5*150`));
    stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
    cam.tick(w.stage, me!, w.fighters.find((f) => f.slot === me!.target), []);
    cam.frame(1, new Vector3(me!.x, me!.y, me!.z), w.stage, aspect);
    const gap = cam.heading - last;
    last = cam.heading;
    if (t < HOLD) continue;
    seen.push({
      cue: cueOf(me!), busy: !!me!.act?.noDash, foe: spot(foe!.x, foe!.y + 9.5, foe!.z), crown: spot(foe!.x, foe!.y + 17, foe!.z)[1], feet: spot(me!.x, me!.y + 2, me!.z)[1],
      turn: (Math.abs(gap - Math.round(gap / (Math.PI * 2)) * Math.PI * 2) * 180) / Math.PI,
    });
  }
  return seen;
}

describe.each(MACHINES.map((m, i) => [m.name, i] as const))("%s のカメラ", (_, machine) => {
  const cards = [...CARDS.values()].filter((c) => c.machine === machine && c.weapon !== "counter");

  it.each([[16 / 9], [8 / 9]])("操作できるあいだ、敵と自機を画面から外さない（縦横比 %f）", (aspect) => {
    const lost = cards.flatMap((c) => [28, 110].flatMap((dist) => watch(c, dist, aspect).flatMap((s, i) => {
      if (s.busy && Math.abs(s.cue?.orbit ?? 0) > 85) return [];
      return Math.abs(s.foe[0]) > 0.86 || s.crown > 0.94 || s.foe[1] < -0.86 || s.feet < -1.02 ? [`${c.id} ${dist} ${i}F ${s.foe.map((v) => v.toFixed(2)).join(",")} ${s.feet.toFixed(2)}`] : [];
    })));
    expect(lost).toEqual([]);
  });

  it("切り替え以外では急に回らず、技が終われば真後ろへ戻る", () => {
    const bad: string[] = [];
    for (const c of cards) {
      const seen = watch(c, 60, 16 / 9);
      seen.forEach((s, i) => {
        const hop = s.busy && seen.slice(Math.max(0, i - 1), i + 1).some((q) => q.cue?.ease === 0);
        if (!hop && s.turn > 9.5) bad.push(`${c.id} ${i}F ${s.turn.toFixed(1)}`);
      });
      const end = seen.findLastIndex((s) => s.cue);
      const rest = seen.slice(end + 70);
      if (end >= 0 && rest.length && Math.abs(rest[0]!.foe[0]) > 0.06) bad.push(`${c.id} 戻らない ${rest[0]!.foe[0].toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });

  it("前から写すのは、動けない技だけ", () => {
    expect(cards.filter((c) => (c.def as ActionDef).camera?.some((q) => Math.abs(q.orbit ?? 0) > 85) && !(c.def as ActionDef).noDash).map((c) => c.id)).toEqual([]);
  });
});
