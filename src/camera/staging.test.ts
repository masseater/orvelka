import { Mesh, PerspectiveCamera, Vector3, type BufferGeometry } from "three/webgpu";
import { beforeAll, describe, expect, it } from "vite-plus/test";
import { load } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import {
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  hashWorld,
  segmentHit,
  spec,
  stepWorld,
  surfaceAt,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import type { Arena } from "#/stage/index.ts";
import { facesAround } from "#/stage/index.testing.ts";
import { parse } from "#/trials/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import type { V2 } from "#/vec.ts";
import type { Take } from "./camera.ts";
import { corners, veiled } from "./duo.ts";
import { placed, type Pane } from "./frame.ts";
import type { Mass } from "./sight.ts";
import { CLOSING, OPENING, Staging, VERDICT, WING } from "./staging.ts";

const arena = { stand: () => new Mesh() } as unknown as Arena;
const IDLE = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
const SHAPES = [
  [1.78, "横長"],
  [2.37, "幅広"],
  [0.89, "二画面"],
] as const;

beforeAll(() => Promise.all(MACHINES.map(({ id }) => load(id))));

const world = (stage: number, slots: (number | null)[] = [0, 1, 2, 3]): World =>
  createWorld({
    stage,
    seed: 3,
    slots: slots.map((machine) => (machine === null ? null : { machine, burst: 0 })),
  });

function finish(
  w: World,
  how: "melee" | "time" | "even",
  [x, z]: V2 = [130, 180],
  [mx, mz]: V2 = [130, 220],
): void {
  const [me, , foe] = w.fighters;
  Object.assign(foe!, { x, z, hp: 1, target: 0, stood: 1 });
  Object.assign(me!, { x: mx, z: mz, yaw: Math.atan2(x - mx, z - mz), target: 2 });
  w.gauge[1] = how === "even" ? w.gauge[0] : spec(foe!).cost;
  if (how !== "melee") {
    foe!.hp = 500;
    w.timeLeft = 40;
  }
}

function toEnd(w: World, s: Staging, by: "A" | "B" = "B"): void {
  const words = parse(`5*4 5${by} 5*300`);
  for (let t = 0; s.phase === "play" && t < 400; t++) {
    stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    s.watch(w);
  }
}

function close(
  w: World,
  s: Staging,
  struck: (t: number) => boolean = () => false,
  until = CLOSING,
): { beats: number; cues: string[] } {
  let flow = 0;
  const cues: string[] = [];
  for (let beats = 1; beats < 900; beats++) {
    s.beat(struck(beats));
    cues.push(...s.cues.map((c) => c.name));
    if (!s.holds && (flow += s.pace) >= 1) {
      flow -= 1;
      stepWorld(w, IDLE);
      s.watch(w);
    }
    if (s.done || s.t >= until) return { beats, cues };
  }
  throw new Error("決着の演出が終わらない");
}

const tips = (a: Actor): Vector3[] => {
  const { solid, parts, bones } = a.rig.model;
  const at = solid.getAttribute("position");
  const rest: Record<string, Vector3> = {};
  for (const b of bones)
    rest[b.name] = new Vector3(...b.at).add(b.parent ? rest[b.parent]! : new Vector3());
  return parts.flatMap(({ bone, from, to }) =>
    Array.from({ length: to - from }, (_x, n) =>
      new Vector3()
        .fromBufferAttribute(at, from + n)
        .sub(rest[bone]!)
        .applyMatrix4(a.rig.bones[bone]!.matrixWorld),
    ),
  );
};

const open = (
  s: Staging,
  struck: (t: number) => boolean = () => false,
): { beats: number; cues: string[] } => {
  const cues: string[] = [];
  for (let beats = 0; beats < 900; beats++) {
    if (s.phase === "play") return { beats, cues };
    s.beat(struck(beats));
    cues.push(...s.cues.map((c) => c.name));
  }
  throw new Error("開始の演出が終わらない");
};

describe("試合の開始の演出", () => {
  it.each(["full", "brief"] as const)(
    "%s は決まった長さで終わり、合図は一度ずつ鳴る",
    (opening) => {
      const w = world(0);
      const before = hashWorld(w);
      const s = new Staging(arena, w, [0], { opening, ends: true });
      const { beats, cues } = open(s);
      expect(beats).toBe(OPENING[opening] + 1);
      expect(cues.filter((c) => c === "ready")).toHaveLength(1);
      expect(cues.filter((c) => c === "go")).toHaveLength(1);
      expect(hashWorld(w)).toBe(before);
    },
  );

  it("飛ばすと、残るのは構えの合図と開始だけになる", () => {
    const s = new Staging(arena, world(0), [0], { opening: "full", ends: true });
    const { beats, cues } = open(s, (t) => t === 30);
    expect(beats).toBeLessThan(90);
    expect(cues.slice(-2)).toEqual(["ready", "go"]);
  });

  it("通信対戦では飛ばせない", () => {
    const s = new Staging(arena, world(0), [0], { opening: "full", ends: true, fixed: true });
    expect(open(s, () => true).beats).toBe(OPENING.full + 1);
  });

  it("敵の組、自分の組、向き合う両軍の順に見せ、映らない組は隠れている", () => {
    const s = new Staging(arena, world(0), [0], { opening: "full", ends: true });
    const seen = new Map<string, number[]>();
    for (s.beat(); s.phase === "open"; s.beat())
      seen.set(
        s.scene.cast,
        s.world.fighters.filter((f) => f.state !== ST.dead).map((f) => f.team),
      );
    expect([...seen]).toEqual([
      ["title", []],
      ["rival", [1, 1]],
      ["own", [0, 0]],
      ["duel", [0, 0, 1, 1]],
      ["front", [0, 0, 1, 1]],
    ]);
  });
});

describe("決着の演出", () => {
  it.each([
    ["melee", "win"],
    ["time", "win"],
    ["even", "draw"],
  ] as const)("%s の決着は決まった長さで終わる", (how, word) => {
    const w = world(0);
    const s = new Staging(arena, w, [0], { opening: null, ends: true });
    finish(w, how);
    toEnd(w, s);
    expect(s.phase).toBe("blow");
    expect(s.result(0)).toBe(word);
    const { beats, cues } = close(w, s);
    expect(beats).toBe(CLOSING);
    expect(cues.filter((c) => c === word)).toHaveLength(1);
  });

  it("負けた側には負けを、勝った側には勝ちを見せる", () => {
    const w = world(0);
    const s = new Staging(arena, w, [0, 2], { opening: null, ends: true });
    finish(w, "melee");
    toEnd(w, s);
    expect([s.result(0), s.result(1)]).toEqual(["win", "lose"]);
  });

  it.each([
    ["味方", [0, 1], [true, true, true, true, true]],
    ["敵", [0, 2], [true, false, false, true, false]],
  ] as const)(
    "2人で遊ぶとき、%s 同士なら同じ場面を1枚で見せ、操作が始まると分ける",
    (...[, slots, want]: readonly [string, readonly number[], readonly boolean[]]) => {
      const w = world(0);
      const s = new Staging(arena, w, [...slots], { opening: "full", ends: true });
      const seen = new Map<string, boolean>();
      while (s.phase === "open") {
        s.beat();
        if (s.phase === "open") seen.set(s.scene.cast, s.whole);
      }
      expect(s.whole).toBe(false);
      finish(w, "melee");
      toEnd(w, s);
      expect(s.whole).toBe(true);
      close(w, s);
      const casts = ["title", "rival", "own", "duel"];
      expect([...casts.map((c) => seen.get(c)), s.whole]).toEqual(want);
      expect(seen.get("front")).toBe(false);
    },
  );

  it.each([[[0]], [[2]], [[0, 1]], [[2, 3]]])(
    "席 %j の結果の画面では、自機が左右の面の間に立つ",
    (slots) => {
      for (const aspect of [1.78, 2.37])
        for (const [stage] of STAGES.entries()) {
          const w = world(stage);
          const s = new Staging(arena, w, slots, { opening: null, ends: true });
          finish(w, "melee");
          toEnd(w, s);
          close(w, s);
          for (let t = 0; t < 60; t++) s.beat();
          const take = s.take(0, 1, aspect)!;
          const cam = new PerspectiveCamera(take.fov, aspect);
          cam.position.copy(take.eye);
          cam.lookAt(take.look);
          cam.updateMatrixWorld();
          const own = s.world.fighters.find((f) => f.slot === slots[0])!;
          const { x } = new Vector3(own.x, own.y + 10, own.z).project(cam);
          expect(x, `${stage} ${aspect}`).toBeGreaterThan(-0.05);
          expect(x, `${stage} ${aspect}`).toBeLessThan(0.2);
        }
    },
  );

  it("止めの直後の連打では飛ばず、少し後の一押しで姿勢まで、次の一押しで終わりまで進む", () => {
    const w = world(0);
    const s = new Staging(arena, w, [0], { opening: null, ends: true });
    finish(w, "melee");
    toEnd(w, s);
    const seen: string[] = [];
    const { beats } = close(w, s, (t) => {
      seen.push(s.phase);
      return t < 60 || t === 100 || t === 130;
    });
    expect(seen.slice(0, 95)).not.toContain("tableau");
    expect(beats).toBe(130);
  });

  it("演出があっても試合の計算は変わらない", () => {
    const run = (staged: boolean): number => {
      const w = world(0);
      finish(w, "melee");
      const s = new Staging(arena, w, [0], { opening: null, ends: staged });
      const words = parse("5*4 5B 5*300");
      for (let t = 0; t < 150; t++) {
        stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
        s.watch(w);
        s.beat();
      }
      return hashWorld(w);
    };
    expect(run(true)).toBe(run(false));
  });
});

describe.each(STAGES.map((s, i) => [s.kana, i] as const))("%s の演出のカメラ", (_, stage) => {
  it.each(SHAPES)(
    "比 %f (%s) で、物の中にも地面の下にも入らず、映すものを画面に収める",
    (...[aspect]: readonly [number, string]) => {
      for (const slots of [[0], [2]]) {
        const w = world(stage);
        const s = new Staging(arena, w, slots, { opening: "full", ends: true });
        const cam = new PerspectiveCamera();
        const look = (): void => {
          const take = s.take(0, 1, aspect);
          if (!take) return;
          const { eye } = take;
          const at = `${s.phase} ${s.t} ${eye.toArray().map(Math.round)}`;
          expect(eye.y, at).toBeGreaterThan(surfaceAt(w.stage, eye.x, eye.z) + 1);
          const hit = segmentHit(
            w.stage,
            eye.x,
            eye.y,
            eye.z,
            take.look.x,
            take.look.y,
            take.look.z,
          );
          expect(hit < 0 || hit > 0.7, `${at} が物に遮られる ${hit}`).toBe(true);
          if (s.holds && s.world.fighters.some((f) => f.state === ST.ground)) {
            cam.position.copy(eye);
            cam.lookAt(take.look);
            cam.fov = take.fov;
            cam.aspect = aspect;
            cam.updateProjectionMatrix();
            cam.updateMatrixWorld();
            const own =
              s.phase === "open" && s.scene.cast === "rival"
                ? 1 - w.fighters.find((f) => f.slot === slots[0])!.team
                : w.fighters.find((f) => f.slot === slots[0])!.team;
            const f = s.world.fighters.find((q) => q.slot === s.lead(own))!;
            if (f.state !== ST.ground) return;
            const p = new Vector3(f.x, f.y + 10, f.z).project(cam);
            expect(Math.abs(p.x), `${at} 主役が横に外れる`).toBeLessThan(0.86);
            expect(Math.abs(p.y), `${at} 主役が縦に外れる`).toBeLessThan(0.6);
            if (s.phase !== "tableau" || s.t < VERDICT + 64) return;
            const right = new Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
            for (const q of s.world.fighters.filter((x) => x.team === own)) {
              for (const [side, y] of [
                [-9, 2],
                [WING, 2],
                [-9, 12],
                [WING, 12],
              ] as const) {
                const e = new Vector3(q.x, q.y + y, q.z).addScaledVector(right, side).project(cam);
                expect(
                  Math.max(Math.abs(e.x), Math.abs(e.y)),
                  `${at} ${q.slot} の端 ${side},${y} が切れる`,
                ).toBeLessThan(1);
              }
            }
          }
        };
        while (s.phase === "open") {
          s.beat();
          look();
        }
        finish(w, "melee");
        toEnd(w, s);
        expect(s.phase).toBe("blow");
        let flow = 0;
        for (let t = 1; !s.done; t++) {
          s.beat();
          look();
          if (!s.holds && (flow += s.pace) >= 1) {
            flow -= 1;
            stepWorld(w, IDLE);
            s.watch(w);
          }
        }
      }
    },
  );
});

describe.each(STAGES.map((s, i) => [s.kana, i] as const))("%s の登場", (_, stage) => {
  it.each(SHAPES)(
    "比 %f (%s) で、どの機体も、構え終えた武器の先まで画面に収まり、名札に重ならない",
    (...[aspect]: readonly [number, string]) => {
      for (let first = stage * 4; first < MACHINES.length; first += STAGES.length * 4) {
        const crew = [0, 1, 2, 3].map((n) => (first + n) % MACHINES.length);
        const w = world(stage, crew);
        const s = new Staging(arena, w, [0], { opening: "full", ends: true });
        const actors = s.world.fighters.map((f) => new Actor(f.slot, f));
        for (s.beat(); s.phase === "open"; s.beat()) {
          const { cast, u } = s.scene;
          const now = s.world.fighters.filter((f) => f.state !== ST.dead);
          for (const f of now) {
            const a = actors.find((q) => q.slot === f.slot)!;
            a.motion.show = s.show(f.slot);
            a.tick(s.world, f);
          }
          if (cast === "title" || cast === "front" || u < (cast === "duel" ? 24 : 56) || u % 5)
            continue;
          const take = s.take(0, 1, aspect)!;
          for (const f of now) {
            const a = actors.find((q) => q.slot === f.slot)!;
            a.place(s.world, f, 1);
            const { left, right, top, bottom } = placed(take, tips(a), aspect);
            const at = `${cast} ${u} ${a.rig.model.id}`;
            expect(Math.min(left, top, 1 - right), at).toBeGreaterThan(-0.01);
            expect(bottom, at).toBeLessThan(cast === "duel" ? 0.8 : 0.84);
          }
        }
      }
    },
  );

  it("両軍は、平らで見通しのよい場所で向き合う", () => {
    const w = world(stage);
    const s = new Staging(arena, w, [0], { opening: "brief", ends: true });
    for (let t = 0; t < 40; t++) s.beat();
    const crew = s.world.fighters;
    const heights = crew.map((f) => f.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(2);
    for (const f of crew)
      for (const q of crew.filter((x) => x.team !== f.team)) {
        expect(segmentHit(w.stage, f.x, f.y + 8, f.z, q.x, q.y + 8, q.z)).toBeLessThan(0);
        expect(Math.cos(Math.atan2(q.x - f.x, q.z - f.z) - f.yaw)).toBeGreaterThan(0.5);
      }
  });
});

describe("1機だけの登場", () => {
  it.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s は、構え終えた全身が、画面の高さの4割5分より大きく映る",
    (_, machine) => {
      for (const seat of [0, 2]) {
        const w = world(machine % STAGES.length, [machine, null, machine, null]);
        const s = new Staging(arena, w, [seat], { opening: "solo", ends: true });
        const actor = new Actor(seat, bySlot(s.world, seat)!);
        for (s.beat(); s.phase === "open"; s.beat()) {
          expect(s.world.fighters.filter((f) => f.state !== ST.dead)).toHaveLength(1);
          const f = bySlot(s.world, seat)!;
          actor.motion.show = s.show(seat);
          actor.tick(s.world, f);
          const { u } = s.scene;
          if (u < 56 || u % 5) continue;
          actor.place(s.world, f, 1);
          const { left, right, top, bottom } = placed(s.take(0, 1, 1.78)!, tips(actor), 1.78);
          expect(Math.min(left, top, 1 - right, 1 - bottom), `${u}`).toBeGreaterThan(-0.01);
          expect(bottom - top, `${u}`).toBeGreaterThan(0.45);
        }
      }
    },
  );

  it("始まりの号令を鳴らさない", () => {
    const s = new Staging(arena, world(0, [0, null, 0, null]), [0], {
      opening: "solo",
      ends: true,
    });
    expect(open(s).cues).not.toContain("ready");
  });
});

describe("決着の構図", () => {
  const body = (w: World, slot: number): readonly Vector3[] => {
    const f = w.fighters.find((q) => q.slot === slot)!;
    return corners({ at: new Vector3(f.x, f.y, f.z), tall: 18, half: 3 });
  };
  const inside = ({ left, right, top, bottom }: Pane, room: Pane): boolean =>
    left > room.left && right < room.right && top > room.top && bottom < room.bottom;

  it.each(STAGES.flatMap(({ kana }, i) => SHAPES.map(([aspect]) => [kana, aspect, i] as const)))(
    "%s、比 %f で、決めた機体と倒れる機体が同じ画面に入る",
    (_, aspect, stage) => {
      const w = world(stage);
      const s = new Staging(arena, w, [0], { opening: null, ends: true });
      finish(w, "melee");
      toEnd(w, s);
      const screen = { left: 0, right: 1, top: 0, bottom: 1 };
      let [shared, alone] = [0, 0];
      let flow = 0;
      while (s.phase === "blow") {
        s.beat();
        if (s.phase !== "blow") break;
        const take = s.take(0, 1, aspect)!;
        const both = [0, 2].every((slot) =>
          inside(placed(take, body(s.world, slot), aspect), screen),
        );
        if (both) shared++;
        else alone++;
        if ((flow += s.pace) >= 1) {
          flow -= 1;
          stepWorld(w, IDLE);
          s.watch(w);
        }
      }
      expect(shared, `${shared} / ${shared + alone}`).toBeGreaterThan(90);
    },
  );

  it.each(
    MACHINES.flatMap((m, i) =>
      (
        [
          ["横長の右側", 1.78, { left: 0.6, right: 0.98, top: 0.08, bottom: 0.95 }],
          ["縦長の上側", 0.745, { left: 0.04, right: 0.96, top: 0.03, bottom: 0.45 }],
        ] as const
      ).map(([where, aspect, room]) => [m.id, where, i, aspect, room] as const),
    ),
  )(
    "%s と相方の全身が、結果の画面が空けた場所（%s）に大きく収まる",
    (...[, , machine, aspect, room]: readonly [string, string, number, number, Pane]) => {
      const pair = [machine, (machine + 5) % MACHINES.length];
      {
        const seat = machine % 2 ? 2 : 0;
        const w = world(machine % STAGES.length, [...pair, ...pair]);
        const s = new Staging(arena, w, [seat], { opening: null, ends: true });
        s.vacant = () => room;
        finish(w, "time");
        toEnd(w, s);
        close(w, s);
        const actors = [seat, seat + 1].map((q) => new Actor(q, bySlot(s.world, q)!));
        for (let t = 0; t <= 120; t++) {
          s.beat();
          const points = actors.flatMap((actor) => {
            const f = bySlot(s.world, actor.slot)!;
            actor.motion.show = s.show(actor.slot);
            actor.tick(s.world, f);
            if (t < 60 || t % 60) return [];
            actor.place(s.world, f, 1);
            return tips(actor);
          });
          if (!points.length) continue;
          const at = placed(s.take(0, 1, aspect)!, points, aspect);
          const slips = [
            room.left - at.left,
            at.right - room.right,
            room.top - at.top,
            at.bottom - room.bottom,
          ];
          expect(Math.max(...slips), `${seat} ${t} ${JSON.stringify(at)}`).toBeLessThan(0.1);
          const filled = Math.max(
            (at.right - at.left) / (room.right - room.left),
            (at.bottom - at.top) / (room.bottom - room.top),
          );
          expect(filled, `${seat} ${t}`).toBeGreaterThan(0.85);
        }
      }
    },
  );
});

describe("爆発を映すカメラ", () => {
  const cut = (stage: number, change: (killer: Fighter) => void): { take: Take; blast: Mass }[] => {
    const w = world(stage);
    const s = new Staging(arena, w, [0], { opening: null, ends: true });
    finish(w, "melee");
    toEnd(w, s);
    const seen: { take: Take; blast: Mass }[] = [];
    let flow = 0;
    for (s.beat(); s.t < VERDICT; s.beat()) {
      if (s.t === 60) change(bySlot(w, 0)!);
      if ((flow += s.pace) >= 1) {
        flow -= 1;
        stepWorld(w, IDLE);
        s.watch(w);
      }
      const { x, y, z } = bySlot(s.world, 2)!;
      if (s.t > 97)
        seen.push({
          take: s.take(0, 1, 1.78)!,
          blast: { at: new Vector3(x, y, z), tall: 24, half: 10 },
        });
    }
    return seen;
  };
  const bearing = ({ eye, look }: Take): Vector3 => look.clone().sub(eye).normalize();

  it.each(STAGES.map((s, i) => [s.kana, i] as const))(
    "%s で、決めた機体が空から降りて来ても向きを変えず、爆発を画面に収める",
    (_, stage) => {
      const seen = cut(stage, (f) =>
        Object.assign(f, { y: f.y + 70, state: ST.fall, grounded: 0 }),
      );
      for (const { take, blast } of seen) {
        expect(bearing(take).angleTo(bearing(seen[0]!.take))).toBeLessThan(0.05);
        const { left, right, top, bottom } = placed(take, corners(blast), 1.78);
        expect(left).toBeGreaterThan(0);
        expect(right).toBeLessThan(1);
        expect(top).toBeGreaterThan(-0.05);
        expect(bottom).toBeLessThan(1);
      }
    },
  );

  it("決めた機体が先に倒されたら、爆発を画面の真ん中に大きく映す", () => {
    const seen = cut(0, (f) => Object.assign(f, { hp: 0, state: ST.dead }));
    const { left, right, top, bottom } = placed(seen.at(-1)!.take, corners(seen[0]!.blast), 1.78);
    expect((left + right) / 2).toBeCloseTo(0.5, 1);
    expect(bottom - top).toBeGreaterThan(0.5);
  });
});

describe("勝ち負けの字", () => {
  it.each(STAGES.map((s, i) => [s.kana, i] as const))(
    "%s で、下の端まで地面の上に立ち、画面からはみ出さない",
    (_, stage) => {
      for (const how of ["melee", "even"] as const)
        for (const slots of [[0], [2]]) {
          const stones: Mesh[] = [];
          const stand = (geometry: BufferGeometry): Mesh => {
            const mesh = new Mesh(geometry);
            stones.push(mesh);
            return mesh;
          };
          const w = world(stage);
          const s = new Staging({ stand } as unknown as Arena, w, slots, {
            opening: null,
            ends: true,
          });
          finish(w, how);
          toEnd(w, s);
          close(w, s, undefined, CLOSING - 1);
          const shown = stones.filter((m) => m.visible);
          expect(shown.length).toBeGreaterThan(2);
          for (const mesh of shown) {
            const box = mesh.geometry.boundingBox!;
            mesh.updateMatrixWorld();
            const foot = new Vector3((box.min.x + box.max.x) / 2, box.min.y, 0).applyMatrix4(
              mesh.matrixWorld,
            );
            const floor = surfaceAt(w.stage, foot.x, foot.z);
            expect(foot.y - floor).toBeGreaterThan(-1.2);
            for (const aspect of [1.78, 2.37]) {
              const { left } = placed(s.take(0, 1, aspect)!, [foot], aspect);
              expect(left, `${how} ${slots} ${aspect}`).toBeGreaterThan(0);
            }
          }
        }
    },
  );
});

describe("倒れる機体を映すカメラ", () => {
  const mass = ({ x, y, z }: Fighter, half: number): Mass => ({
    at: new Vector3(x, y, z),
    tall: 18,
    half,
  });

  it.each(STAGES.map((s, i) => [s.kana, i] as const))(
    "%s で、ほかの機体が横から割り込んで来ても、倒れる機体が隠れない",
    (_, stage) => {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        const w = world(stage);
        const s = new Staging(arena, w, [0], { opening: null, ends: true });
        finish(w, "melee");
        toEnd(w, s);
        const fallen = w.fighters.find((f) => f.hp <= 0)!;
        for (const [slot, way] of [
          [1, a],
          [3, a + 1.9],
        ] as const) {
          const [dx, dz] = [Math.sin(way), Math.cos(way)];
          const at = { x: fallen.x + dx * 34, y: fallen.y, z: fallen.z + dz * 34 };
          Object.assign(bySlot(w, slot)!, { ...at, vx: -dx * 0.7, vz: -dz * 0.7 });
        }
        let flow = 0;
        for (s.beat(); s.t < 96; s.beat()) {
          if ((flow += s.pace) >= 1) {
            flow -= 1;
            stepWorld(w, IDLE);
            s.watch(w);
          }
          if (s.t < 44) continue;
          const others = s.world.fighters.filter((f) => f.slot !== fallen.slot);
          const hidden = veiled(
            s.take(0, 1, 1.78)!,
            mass(bySlot(s.world, fallen.slot)!, 7),
            others.map((f) => mass(f, 4)),
            1.78,
          );
          expect(hidden, `${a.toFixed(1)} ${s.t}`).toBeLessThan(0.35);
        }
      }
    },
  );
});

describe("決着のカメラと、実際に描く景色", () => {
  it.each([
    ["塩の原の船の切り口", 0, [-245, -54]],
    ["塩の原の結晶", 0, [-193, -154]],
    ["船渠の岸壁ぎわ", 1, [-128, 150]],
    ["鯨の丘の筒虫", 2, [250, -326]],
    ["鯨の頭骨の中", 2, [170, 3]],
  ] as const)("%s で、どこから撃たれても、倒れる機体が景色の裏に回らない", (_, stage, at) => {
    const pierced = facesAround(world(stage), new Vector3(at[0], 10, at[1]), 130);
    let ends = 0;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
      const w = world(stage);
      const s = new Staging(arena, w, [0], { opening: null, ends: true });
      finish(w, "melee", at, [at[0] + Math.sin(a) * 40, at[1] + Math.cos(a) * 40]);
      toEnd(w, s, "A");
      if (s.phase !== "blow") continue;
      ends++;
      let [shown, hidden, flow] = [0, 0, 0];
      for (s.beat(); s.t < 96; s.beat()) {
        if ((flow += s.pace) >= 1) {
          flow -= 1;
          stepWorld(w, IDLE);
          s.watch(w);
        }
        if (s.t % 24 !== 8) continue;
        const { eye } = s.take(0, 1, 1.78)!;
        const f = bySlot(s.world, 2)!;
        for (const y of [3, 9, 15])
          if (pierced(eye, new Vector3(f.x, f.y + y, f.z))) hidden++;
          else shown++;
      }
      expect.soft(hidden / (shown + hidden), a.toFixed(1)).toBeLessThan(0.35);
    }
    expect(ends).toBeGreaterThan(2);
  });
});

describe("決めた瞬間の光と、技が残した物", () => {
  const REST = 44;
  const play = (beats: number, piled?: Staging["piled"]) => {
    const w = world(0);
    const s = new Staging(arena, w, [0], { opening: null, ends: true });
    if (piled) s.piled = piled;
    finish(w, "melee");
    toEnd(w, s);
    close(w, s, undefined, beats);
    return { s, body: bySlot(s.world, 2)! };
  };

  it("光は、止まっているあいだに弱まり、倒れる場面で元に戻る", () => {
    const dims = [1, 6, 12, REST - 1, REST].map((t) => play(t).s.dim);
    expect(dims[0]).toBeLessThan(0.1);
    expect(dims[1]).toBeCloseTo(0.5);
    expect(dims.slice(2)).toEqual([1, 1, 0]);
  });

  it.each([
    ["決めた一撃", 4],
    ["倒れる場面", REST + 16],
    ["爆発", 100],
  ] as const)("%s のカメラは、覚醒技が残した大きな物を避ける", (_, beats) => {
    const line = (piled?: Staging["piled"]) => {
      const { s, body } = play(beats, piled);
      const { eye } = s.take(0, 1, 1.78)!;
      const chest = new Vector3(body.x, body.y + 8, body.z);
      return Array.from({ length: 40 }, (__, i) => eye.clone().lerp(chest, i / 48));
    };
    const { x, z } = line()[24]!;
    const pillar: Staging["piled"] = (px, py, pz) => py < 50 && Math.hypot(px - x, pz - z) < 7;
    expect(line().some((p) => pillar(...p.toArray()))).toBe(true);
    expect(line(pillar).some((p) => pillar(...p.toArray()))).toBe(false);
  });
});

describe("決着の姿勢の幅", () => {
  it.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))(
    "%s は、カメラが見込む幅から外側へはみ出さない",
    (_, machine) => {
      const w = world(0, [machine, null, 2, null]);
      const f = w.fighters[0]!;
      Object.assign(f, { x: 130, y: 0, z: 180, yaw: 0, state: ST.ground, grounded: 1 });
      const a = new Actor(0, f);
      const { solid, parts, bones } = a.rig.model;
      const pos = solid.getAttribute("position");
      const rest: Record<string, Vector3> = {};
      for (const b of bones)
        rest[b.name] = new Vector3(...b.at).add(b.parent ? rest[b.parent]! : new Vector3());
      const v = new Vector3();
      for (const name of ["win", "lose", "enter"] as const) {
        a.snap(f);
        let out = 0;
        for (let t = 0; t <= 130; t++) {
          a.motion.show = { name, t };
          a.tick(w, f);
          if (t < 64 || t % 11) continue;
          a.place(w, f, 1);
          for (const p of parts)
            for (let i = p.from; i < p.to; i += 3)
              out = Math.max(
                out,
                v
                  .fromBufferAttribute(pos, i)
                  .sub(rest[p.bone]!)
                  .applyMatrix4(a.rig.bones[p.bone]!.matrixWorld).x - a.at.x,
              );
        }
        expect(out, name).toBeGreaterThan(3);
        expect(out, name).toBeLessThan(WING);
      }
    },
  );
});
