import { expect, test } from "vite-plus/test";
import { CARDS, isMelee } from "#/tuning/index.ts";
import { cuesOf, rooted } from "./cues.ts";

const beams = [...CARDS.values()].flatMap(({ def }) => (!isMelee(def) && rooted(def) ? [def] : []));

test("足が止まる照射は1つ以上ある", () => {
  expect(beams.length).toBeGreaterThan(0);
});

test.each(beams)("$id は撃っているあいだ、真後ろから少し引いて撮る", (def) => {
  const { at, shot } = def.spawns![0]!;
  const over = Math.min(def.total - 12, at + shot.life);
  for (let frame = at; frame < over; frame++) {
    const cue = cuesOf(def)[0]!.findLast((c) => frame >= c.from && frame < c.to);
    expect(cue).toMatchObject({ behind: true });
    expect([cue!.orbit ?? 0, cue!.focus ?? 0, cue!.slide ?? 0]).toEqual([0, 0, 0]);
    expect(cue!.dolly).toBeGreaterThan(1);
  }
});
