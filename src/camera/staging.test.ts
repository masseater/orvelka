import { Mesh, PerspectiveCamera, Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { load } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import {
  NEUTRAL,
  ST,
  createWorld,
  hashWorld,
  segmentHit,
  spec,
  stepWorld,
  surfaceAt,
  type World,
} from "#/sim/index.ts";
import type { Arena } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { CLOSING, OPENING, Staging, WING } from "./staging.ts";

const arena = { stand: () => new Mesh() } as unknown as Arena;
const IDLE = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
const world = (stage: number, slots: (number | null)[] = [0, 1, 2, 3]): World =>
  createWorld({
    stage,
    seed: 3,
    slots: slots.map((machine) => (machine === null ? null : { machine, burst: 0 })),
  });

function finish(w: World, how: "melee" | "time" | "even"): void {
  const [me, , foe] = w.fighters;
  Object.assign(foe!, { x: 130, z: 180, hp: 1, target: 0, stood: 1 });
  Object.assign(me!, { x: 130, z: 220, yaw: Math.PI, target: 2 });
  w.gauge[1] = how === "even" ? w.gauge[0] : spec(foe!).cost;
  if (how !== "melee") {
    foe!.hp = 500;
    w.timeLeft = 40;
  }
}

function toEnd(w: World, s: Staging): void {
  const words = parse("5*4 5B 5*300");
  for (let t = 0; s.phase === "play" && t < 400; t++) {
    stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    s.watch(w);
  }
}

function close(
  w: World,
  s: Staging,
  struck: (t: number) => boolean = () => false,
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
    if (s.done) return { beats, cues };
  }
  throw new Error("決着の演出が終わらない");
}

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

  it("見る人のいない組は、映らない場面で隠れている", () => {
    const s = new Staging(arena, world(0), [0], { opening: "full", ends: true });
    for (let t = 0; t <= 180; t++) s.beat();
    expect(s.world.fighters.filter((f) => f.state !== ST.dead).map((f) => f.team)).toEqual([1, 1]);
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
    ["味方", [0, 1], [true, true, true, true]],
    ["敵", [0, 2], [true, false, false, false]],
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
      expect([seen.get("title"), seen.get("rival"), seen.get("own"), s.whole]).toEqual(want);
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
  it.each([
    [1.78, "横長"],
    [2.37, "幅広"],
    [0.89, "二画面"],
  ] as const)(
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
            if (s.phase !== "tableau" || s.t < 234) return;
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

describe("決着の姿勢の幅", () => {
  it.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))(
    "%s は、カメラが見込む幅から外側へはみ出さない",
    async (id, machine) => {
      await load(id);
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
