import { expect, test } from "vite-plus/test";
import { bySlot, cloneWorld, groundAt, stepWorld } from "#/sim/index.ts";
import { FOE, HERO, setting } from "#/sparring/index.ts";
import type { Obstacle } from "#/stage/index.ts";
import { CARDS, STAGES, machineIndex } from "#/tuning/index.ts";
import { beatOf, cueIn, edit } from "./edit.ts";
import { choose, follow, judge, onScreen, type Vec } from "./lens.ts";
import { placesOf } from "./place.ts";
import { chipsOf } from "./plates.ts";
import { roomFor, watchLast } from "./pose.ts";
import { castOf, screenplay } from "./script.ts";

const SUN = [-0.62, 0.55, 0.5] as const;
const SCORE = { start: 0.3, bar: 1.538462, hot: [43.376923, 67.992308] } as const;
const bare: Obstacle = () => false;
const SIZE = { tall: 19.5, wide: 8 };

const places = placesOf(STAGES[0]!, bare, SUN, 2);
const hero = machineIndex("skipjack");
const cast = castOf(hero, machineIndex("fresnel"), 0);
const cuts = screenplay(cast, [places[0]!, places[1]!]);
const clips = edit(cuts, SCORE);

test("機体の定義だけから、武装、変形、派生、コンボ、覚醒技の場面ができる", () => {
  expect([...new Set(cuts.map((c) => c.kind))]).toEqual([
    "arm",
    "craft",
    "branch",
    "combo",
    "super",
  ]);
  const shown = new Set(cuts.flatMap((c) => c.bout.moves.map((m) => m.id)));
  const hidden = [...CARDS.values()]
    .filter((c) => c.machine === hero && !shown.has(c.id))
    .map((c) => c.id);
  expect(hidden.length).toBeLessThan(4);
  for (const { kind, bout } of cuts)
    if (kind !== "arm") expect(bout.blows.length).toBeGreaterThan(kind === "combo" ? 3 : 0);
});

test("場面の入力を流し直すと、台本を作ったときと同じダメージになる", () => {
  for (const { bout } of cuts) {
    const w = cloneWorld(bout.start);
    let dealt = 0;
    for (let t = 0; t < bout.words[HERO]!.length; t++) {
      stepWorld(
        w,
        bout.words.map((list) => list[t]!),
      );
      dealt += w.events.reduce((n, e) => n + (e.t === "hit" && e.a === FOE ? e.v : 0), 0);
    }
    expect(dealt).toBeCloseTo(bout.dealt);
    expect(bySlot(w, FOE)!.x).toBeCloseTo(bout.foe.x);
  }
});

test("最初のコンボが、曲のいちばん盛り上がる所の頭に重なる", () => {
  const first = clips.find((s) => s.kind === "combo")!;
  expect(cueIn(clips, SCORE) + first.at / 60).toBeCloseTo(SCORE.hot[0], 1);
  for (const s of clips)
    expect(Math.abs(s.at / beatOf(SCORE) - Math.round(s.at / beatOf(SCORE)))).toBeLessThan(0.05);
});

test("続けて押す格闘の字は、B を足していくだけにする", () => {
  const presses = cuts.flatMap((c) => chipsOf(c).map((q) => q.press));
  expect(presses.some((p) => p.includes("BB"))).toBe(true);
  for (const p of presses) expect(p).not.toMatch(/B[←→↑↓]/);
});

test("カメラが、高く跳んでも吹き飛んでも、写す2機を画面に収める", () => {
  clips.forEach((s, i) => {
    if (!s.cut || s.cut.live) return;
    const { bout } = s.cut;
    const { verdict, views } = choose(
      follow(bout, s.from, s.frames, [SIZE, SIZE, SIZE], s.alone),
      places[i % 2]!,
      STAGES[0]!,
      bare,
      SUN,
      null,
      i,
    );
    expect(verdict.tall).toBeGreaterThan(0.2);
    const w = cloneWorld(bout.start);
    let lost = 0;
    for (let t = 0; t < s.from + s.frames; t++) {
      stepWorld(
        w,
        bout.words.map((list) => list[t] ?? list.at(-1)!),
      );
      const view = views[t - s.from];
      if (
        view &&
        (s.alone ? [HERO] : [HERO, FOE])
          .map((slot) => bySlot(w, slot)!)
          .some((f) => {
            const { x, y } = onScreen(view, f.x, f.y + SIZE.tall / 2, f.z);
            return Math.max(Math.abs(x), Math.abs(y)) > 1;
          })
      )
        lost++;
    }
    expect(lost / s.frames).toBeLessThan(0.1);
  });
});

test("決めポーズのカメラが、掲げた武器の先まで画面に入る所へ下がる", () => {
  const w = setting(cast, places[0]!, 60);
  const { x, z } = places[0]!;
  const from = (room: number) => watchLast(w, places[0]!, 200, 200, 1, SIZE, room);
  const tip = (high: number): Vec => [x, groundAt(w.stage, x, z, 60) + high, z];
  expect(roomFor([tip(SIZE.tall)], from)).toBe(1);
  const room = roomFor([tip(SIZE.tall * 1.5)], from);
  expect(room).toBeGreaterThan(1);
  expect(onScreen(from(room), ...tip(SIZE.tall * 1.5)).y).toBeLessThan(1);
});

test("カメラが、機体を隠す物も、画面の隅へ入り込む手前の物も避ける", () => {
  const w = setting(cast, places[1]!, 60);
  const track = Array.from({ length: 120 }, () =>
    [HERO, FOE].map((slot) => ({ ...bySlot(w, slot)!, size: SIZE })),
  );
  const plain = { ...STAGES[0]!, solids: [] };
  const pick = (solid: Obstacle) => choose(track, places[1]!, plain, solid, SUN, null, 0);
  const open = pick(bare);
  const half = Math.floor(track.length / 2);
  const mid = open.views[half]!;
  const [x, z] = [(mid.eye[0] + mid.look[0]) / 2, (mid.eye[2] + mid.look[2]) / 2];
  const pillar: Obstacle = (px, py, pz) => py < 40 && Math.hypot(px - x, pz - z) < 12;
  const corner: Obstacle = (...at) => {
    const p = onScreen(mid, ...at);
    return p.far > 10 && p.far < 50 && p.x > 0.8 && p.y < -0.5;
  };
  expect(judge(track, open.views, plain, pillar, SUN).hidden).toBeGreaterThan(0.1);
  const nicked = judge([track[half]!], [mid], plain, corner, SUN);
  expect(nicked.hidden).toBe(0);
  expect(nicked.worst).toBeGreaterThan(0);
  expect(nicked.worst).toBeLessThan(0.1);
  expect(pick(pillar).verdict.hidden).toBeLessThan(0.05);
  for (const solid of [pillar, corner])
    expect(pick(solid).verdict.worst).toBeLessThan(
      judge(track, open.views, plain, solid, SUN).worst,
    );
});

test("カメラが1コマだけ通り抜ける小さな物も、見落とさない", () => {
  const s = clips.find((q) => q.kind === "combo")!;
  const track = follow(s.cut!.bout, s.from, s.frames, [SIZE, SIZE, SIZE]);
  const { views } = choose(track, places[1]!, STAGES[0]!, bare, SUN, null, 0);
  for (const { eye } of views) {
    const pebble: Obstacle = (...at) => Math.hypot(...at.map((v, i) => v - eye[i]!)) < 1;
    expect(judge(track, views, STAGES[0]!, pebble, SUN).worst).toBe(1);
  }
});

test("隠れる長さの合計が同じなら、続けて見えなくなるカメラのほうを避ける", () => {
  const high = 200;
  const body = (x: number) => ({ x, y: high, z: 0, yaw: 0, size: SIZE });
  const track = Array.from({ length: 240 }, (_, t) => [body(t / 4 - 30), body(60)]);
  const view = { eye: [0, high + 10, 200], look: [0, high + 10, 0], fov: 34 } as const;
  const behind = (...walls: readonly (readonly [number, number])[]) =>
    judge(
      track,
      track.map(() => view),
      STAGES[0]!,
      (x, _, z) => Math.abs(z - 100) < 3 && walls.some(([a, b]) => x > a && x < b),
      SUN,
    );
  const [once, twice] = [behind([-10, -5]), behind([-10, -7.5], [0, 2.5])];
  expect(once.hidden).toBeCloseTo(twice.hidden);
  expect(once.score).toBeLessThan(twice.score - 0.5);
});

test("機体が画面に残るかは、実際に飛んだ高さで測る", () => {
  const { cut, from, frames } = clips.filter((q) => q.kind === "super").at(-1)!;
  const w = cloneWorld(cut!.bout.start);
  const track = follow(cut!.bout, from, frames, [SIZE, SIZE, SIZE]);
  for (let t = 0; t < from + frames; t++) {
    stepWorld(
      w,
      cut!.bout.words.map((list) => list[t] ?? list.at(-1)!),
    );
    if (t >= from)
      expect(track[t - from]!.slice(0, 2).map((b) => b.y)).toEqual(
        [HERO, FOE].map((slot) => bySlot(w, slot)!.y),
      );
  }
});
