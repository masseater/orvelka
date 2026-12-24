import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { expect, test } from "vitest";
import { FOE, HERO } from "../src/film/bout.ts";
import { beatOf, cueIn, edit } from "../src/film/edit.ts";
import { choose, follow } from "../src/film/lens.ts";
import { placesOf } from "../src/film/place.ts";
import { castOf, screenplay } from "../src/film/script.ts";
import { STAGES } from "../src/sim/stage.ts";
import { bySlot } from "../src/sim/state.ts";
import { cloneWorld, stepWorld } from "../src/sim/world.ts";
import { CARDS, machineIndex } from "../src/tuning.ts";

const SUN = [-0.62, 0.55, 0.5] as const;
const SCORE = { start: 0.3, bar: 1.538462, hot: [43.376923, 67.992308] } as const;
const BARE = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(0), 3));
const SIZE = { tall: 19.5, wide: 8 };

const places = placesOf(STAGES[0]!, BARE, SUN, 2);
const hero = machineIndex("skipjack");
const cuts = screenplay(castOf(hero, machineIndex("fresnel"), 0), [places[0]!, places[1]!]);
const clips = edit(cuts, SCORE);

test("機体の定義だけから、武装、変形、派生、コンボ、覚醒技の場面ができる", () => {
  expect([...new Set(cuts.map((c) => c.kind))]).toEqual(["arm", "craft", "branch", "combo", "super"]);
  const shown = new Set(cuts.flatMap((c) => c.bout.moves.map((m) => m.id)));
  const hidden = [...CARDS.values()].filter((c) => c.machine === hero && !shown.has(c.id)).map((c) => c.id);
  expect(hidden.length).toBeLessThan(4);
  for (const { kind, bout } of cuts) if (kind !== "arm") expect(bout.blows.length).toBeGreaterThan(kind === "combo" ? 3 : 0);
});

test("場面の入力を流し直すと、台本を作ったときと同じダメージになる", () => {
  for (const { bout } of cuts) {
    const w = cloneWorld(bout.start);
    let dealt = 0;
    for (let t = 0; t < bout.words[HERO]!.length; t++) {
      stepWorld(w, bout.words.map((list) => list[t]!));
      dealt += w.events.reduce((n, e) => n + (e.t === "hit" && e.a === FOE ? e.v : 0), 0);
    }
    expect(dealt).toBeCloseTo(bout.dealt);
    expect(bySlot(w, FOE)!.x).toBeCloseTo(bout.foe.x);
  }
});

test("最初のコンボが、曲のいちばん盛り上がる所の頭に重なる", () => {
  const first = clips.find((s) => s.kind === "combo")!;
  expect(cueIn(clips, SCORE) + first.at / 60).toBeCloseTo(SCORE.hot[0], 1);
  for (const s of clips) expect(Math.abs(s.at / beatOf(SCORE) - Math.round(s.at / beatOf(SCORE)))).toBeLessThan(0.05);
});

test("カメラが、写す2機をいつも画面に収める", () => {
  clips.forEach((s, i) => {
    if (!s.cut || s.cut.live) return;
    const { verdict } = choose(follow(s.cut.bout, s.from, s.frames, [SIZE, SIZE, SIZE], s.alone), places[i % 2]!, STAGES[0]!, SUN, null, i);
    expect(verdict.out).toBeLessThan(0.1);
    expect(verdict.tall).toBeGreaterThan(0.2);
  });
});
