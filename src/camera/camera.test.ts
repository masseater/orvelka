import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { NEUTRAL, fixed, stepWorld } from "#/sim/index.ts";
import { enter, mirrored, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, type MoveCard } from "#/tuning/index.ts";
import { Follow, cueOf } from "./camera.ts";
import { CUED, cuesOf } from "./cues.ts";

const MASH = `5*9 ${"5B 5*9 ".repeat(12)}`;
const HOLD = 20;

const AWAY = 18;
type Change = "狙う敵を替える" | "敵を倒す";

interface Seen {
  cue: ReturnType<typeof cueOf>;
  busy: boolean;
  acting: boolean;
  foe: [number, number];
  crown: number;
  own: [number, number];
  feet: number;
  head: number;
  turn: number;
  moved: number;
}

interface Take {
  card: MoveCard;
  name: string;
  lever: (script: string) => string;
}

const takesOf = (card: MoveCard): Take[] => {
  const script = enter(rig([card.machine, null, 0, null]).w.fighters[0]!, card);
  const takes = [{ card, name: card.id, lever: (s: string) => s }];
  return mirrored(script) === script
    ? takes
    : [...takes, { card, name: `${card.id} 左へ`, lever: mirrored }];
};

function watch({ card: c, lever }: Take, dist: number, aspect: number, change?: Change): Seen[] {
  const { w } = rig([c.machine, null, c.machine ? 0 : 6, change ? 7 : null], { dist });
  const [me, foe, other] = w.fighters;
  foe!.hp = 9999;
  if (other) Object.assign(other, { hp: 9999, x: me!.x + 220, z: me!.z - 60 });
  const cam = new Follow();
  const eye = new Vector3();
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
  let acting = 0;
  for (let t = 0; t < words.length; t++) {
    if (t === HOLD)
      words = words
        .slice(0, HOLD)
        .concat(parse(`${lever(enter(me!, c))} ${isMelee(c.def) ? MASH : ""} 5*150`));
    if ((acting += me!.meleeKey || me!.action ? 1 : 0) === AWAY && change === "狙う敵を替える")
      words[t] = parse("5D")[0]!;
    if (acting === AWAY && change === "敵を倒す") foe!.hp = 1;
    stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
    cam.tick(
      w.stage,
      me!,
      w.fighters.find((f) => f.slot === me!.target),
      [],
    );
    cam.frame(1, new Vector3(me!.x, me!.y, me!.z), w.stage, aspect);
    const gap = cam.heading - last;
    last = cam.heading;
    const moved = eye.distanceTo(cam.camera.position);
    eye.copy(cam.camera.position);
    if (t < HOLD) continue;
    seen.push({
      cue: cueOf(me!),
      busy: fixed(me!),
      acting: me!.meleeKey !== "" || me!.action !== null,
      foe: spot(foe!.x, foe!.y + 9.5, foe!.z),
      crown: spot(foe!.x, foe!.y + 17, foe!.z)[1],
      own: spot(me!.x, me!.y + 9.5, me!.z),
      feet: spot(me!.x, me!.y + 2, me!.z)[1],
      head: spot(me!.x, me!.y + 17, me!.z)[1],
      turn: (Math.abs(gap - Math.round(gap / (Math.PI * 2)) * Math.PI * 2) * 180) / Math.PI,
      moved,
    });
  }
  return seen;
}

describe.each(MACHINES.map((m, i) => [m.name, i] as const))("%s のカメラ", (_, machine) => {
  const cards = [...CARDS.values()].filter((c) => c.machine === machine && c.weapon !== "counter");
  const takes = cards.flatMap(takesOf);

  it.each([[16 / 9], [8 / 9]])(
    "操作できるあいだ、敵と自機を画面から外さない（縦横比 %f）",
    (aspect) => {
      const lost = takes.flatMap((c) =>
        [28, 110].flatMap((dist) =>
          watch(c, dist, aspect).flatMap((s, i) => {
            if (s.busy && Math.abs(s.cue?.orbit ?? 0) > 85) return [];
            return Math.abs(s.foe[0]) > 0.86 ||
              s.crown > 0.94 ||
              s.foe[1] < -0.86 ||
              s.feet < -1.02 ||
              s.head > 1
              ? [
                  `${c.name} ${dist} ${i}F ${s.foe.map((v) => v.toFixed(2)).join(",")} ${s.feet.toFixed(2)} ${s.head.toFixed(2)}`,
                ]
              : [];
          }),
        ),
      );
      expect(lost).toEqual([]);
    },
  );

  it("切り替え以外では急に回らず、技が終われば真後ろへ戻る", () => {
    const bad: string[] = [];
    for (const c of takes) {
      const seen = watch(c, 60, 16 / 9);
      seen.forEach((s, i) => {
        const hop = s.busy && seen.slice(Math.max(0, i - 1), i + 1).some((q) => q.cue?.ease === 0);
        if (!hop && s.turn > 9.5) bad.push(`${c.name} ${i}F ${s.turn.toFixed(1)}`);
      });
      const end = seen.findLastIndex((s) => s.cue || s.acting);
      const rest = seen.slice(end + 70);
      if (end >= 0 && rest.length && Math.abs(rest[0]!.foe[0]) > 0.07)
        bad.push(`${c.name} 戻らない ${rest[0]!.foe[0].toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });

  it.each(["狙う敵を替える", "敵を倒す"] as const)(
    "技の途中で%sと、自機を写したまま滑らかに向きを変える",
    (change) => {
      const bad = takes.flatMap((c) => {
        const seen = watch(c, 34, 16 / 9, change);
        return seen.flatMap((s, i) => {
          const hop = seen.slice(Math.max(0, i - 1), i + 1).some((q) => q.cue?.ease === 0);
          const lost = Math.abs(s.own[0]) > 0.95 || s.feet < -1.02 || s.head > 1.02;
          return !hop && (lost || s.turn > 24 || s.moved > 20)
            ? [
                `${c.name} ${i}F ${s.own.map((v) => v.toFixed(2)).join(",")} 向き ${s.turn.toFixed(1)}度 移動 ${s.moved.toFixed(1)}m`,
              ]
            : [];
        });
      });
      expect(bad).toEqual([]);
    },
  );

  it("前から写すのは、動けない技だけ", () => {
    expect(
      cards
        .filter(
          (c) =>
            !c.def.noDash &&
            cuesOf(c.def)
              .flat()
              .some((q) => Math.abs(q.orbit ?? 0) > 85),
        )
        .map((c) => c.id),
    ).toEqual([]);
  });
});

it("カメラの表に、実在しない技の行がない", () => {
  expect(CUED.filter((id) => !CARDS.has(id))).toEqual([]);
});
