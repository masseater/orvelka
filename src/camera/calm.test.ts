import { Vector3 } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { mechOf } from "#/mech/index.ts";
import { meleeOf, type Fighter } from "#/sim/index.ts";
import { enter, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, type MoveCard } from "#/tuning/index.ts";
import { Follow, crestOf, cueOf, deckOf } from "./camera.ts";
import { CUE_SHEETS } from "./cue-sheets.ts";
import { hops, rooted } from "./cues.ts";

const MASH = " 5*6 5B".repeat(10);
const NEAR = 45;
const DEG = 180 / Math.PI;
const cards = [...CARDS.values()];
const idOf = (f: Fighter): string => (meleeOf(f) ?? f.action)?.id ?? "";
const crosses = ({ def, fly }: MoveCard): boolean =>
  fly || (isMelee(def) && def.stages.some(({ path }) => /over|through/.test(path?.way ?? "")));

function perform(c: MoveCard, lands: boolean, watch: (f: Fighter, t: Fighter) => void): void {
  const r = rig([c.machine, null, c.machine ? 0 : 1, null], { dist: NEAR, training: true });
  const [f, t] = [r.w.fighters[0]!, r.w.fighters[1]!];
  const guard = (): void => {
    if (!lands) t.invincibleLeft = 2;
  };
  guard();
  r.play([`${enter(f, c)}${isMelee(c.def) ? MASH : ""} 5*40`], 0, () => {
    guard();
    watch(f, t);
  });
}

function staged(c: MoveCard, lands: boolean): string[] {
  const ids = new Set<string>();
  perform(c, lands, (f) => cueOf(f) && ids.add(idOf(f)));
  return [...ids];
}

function aside(c: MoveCard, lands: boolean): { before: number; after: number } {
  const { stage } = rig([0, null, 1, null]).w;
  const model = mechOf(MACHINES[c.machine]!.id);
  const follow = Object.assign(new Follow(), { crest: crestOf(model), deck: deckOf(model) });
  const { position } = follow.camera;
  const most = { before: 0, after: 0 };
  let part: keyof typeof most = "before";
  perform(c, lands, (f, t) => {
    follow.tick(stage, f, t, []);
    follow.frame(1, new Vector3(f.x, f.y, f.z), stage, 16 / 9);
    if (idOf(f) !== c.id) return;
    if (f.hitsLanded > 0) part = "after";
    const ahead = new Vector3(f.x - position.x, 0, f.z - position.z);
    const angle = ahead.angleTo(new Vector3(t.x - f.x, 0, t.z - f.z)) * DEG;
    most[part] = Math.max(most[part], angle);
  });
  return most;
}

describe.each(MACHINES.map((m, i) => [m.id, i] as const))("%s のカメラ", (_, id) => {
  const own = cards.filter((c) => c.machine === id && c.weapon !== "super");

  test("射撃と、空振りした格闘では、演出が入らない", () => {
    for (const c of own.filter(({ def }) => isMelee(def) || !rooted(def)))
      expect({ [c.id]: staged(c, false) }).toEqual({ [c.id]: [] });
  });

  test("ぴょん格は、当たっても真後ろから撮る", () => {
    for (const c of own.filter(({ def }) => hops(def))) {
      expect(staged(c, true)).not.toContain(c.id);
      if (!crosses(c)) expect(aside(c, true).after).toBeLessThan(1);
    }
  });

  test("N格闘は、当たるまで真後ろから撮り、当たったら横へ回り込む", () => {
    const n = own.find((c) => c.key === "melee.n")!;
    expect(aside(n, false).before).toBeLessThan(1);
    const { before, after } = aside(n, true);
    expect(before).toBeLessThan(1);
    expect(after).toBeGreaterThan(30);
  });
});

test("機体ごとの演出は、覚醒技と、当てる格闘にだけ書いてある", () => {
  const idle = Object.entries(CUE_SHEETS).flatMap(([machine, { shots = {}, bouts = {} }]) =>
    Object.keys({ ...shots, ...bouts })
      .map((key) => `${machine}.${key}`)
      .filter((key) => {
        const { def, weapon } = CARDS.get(key)!;
        return hops(def) || (weapon !== "super" && !isMelee(def) && !def.blow);
      }),
  );
  expect(idle).toEqual([]);
});
