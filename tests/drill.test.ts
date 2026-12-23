import { describe, expect, test } from "vitest";
import { DRILLS, Drill } from "../src/app/drill.ts";
import { BTN, NEUTRAL, packPad } from "../src/sim/input.ts";
import { canHaul, savable } from "../src/sim/line.ts";
import { ST, type Fighter, type World, bySlot, createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { parse } from "./drive.ts";

type Player = (w: World, me: Fighter, t: number) => number;
const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
const cycle = (script: string, rest: number): Player => {
  const words = parse(script);
  return (_w, _me, t) => words[t % (words.length + rest)] ?? NEUTRAL;
};
const near = (w: World): number => Math.min(999, ...w.shots.filter((s) => s.target === 0).map((s) => Math.sqrt((s.x - bySlot(w, 0)!.x) ** 2 + (s.z - bySlot(w, 0)!.z) ** 2) / Math.max(0.1, Math.sqrt(s.vx ** 2 + s.vz ** 2))));
const chaser = (): Player => {
  let at = -999;
  return (w, me, t) => {
    if (w.events.some((e) => e.t === "hit" && e.b === 0)) at = t;
    const k = t - at;
    if (k < 60) return k === 2 || k === 3 || k === 6 || k === 7 ? pad(1, 0) : k === 14 || k === 15 ? pad(0, 1, BTN.melee) : NEUTRAL;
    return me.st === ST.ground && t % 60 === 0 ? pad(0, 1, BTN.melee) : NEUTRAL;
  };
};
const PLAYERS: Record<string, Player> = {
  dash: cycle("8C*3 8*3 8C*20", 60),
  land: cycle("6C*3 6*3 6C*16", 90),
  glide: cycle("6C*3 6*3 6C*8 5 C*2 6C*12 6*30", 120),
  punish: (w, me) => {
    const v = bySlot(w, 2)!;
    return me.st === ST.ground && v.st === ST.fall && v.y < 12 ? pad(0, 0, BTN.shot) : NEUTRAL;
  },
  step: (w, me, t) => (near(w) < 16 && me.st === ST.ground ? (t % 4 < 2 ? pad(1, 0) : NEUTRAL) : NEUTRAL),
  guard: (() => {
    let at = -99;
    return (w: World, _me: Fighter, t: number) => {
      if (near(w) < 14 && t - at > 70) at = t;
      const k = t - at;
      return k < 3 ? pad(0, -1) : k < 40 ? pad(0, 1) : NEUTRAL;
    };
  })(),
  triple: cycle("A*2 5*8 8C*3 8*3 8C*5 5*2 A*2 5*8 8C*3 8*3 8C*5 5*2 A*2", 330),
  drop: cycle("C*3 C*22 5*2 S*2 5*9 A*2", 110),
  call: cycle("C*3 C*22 5*2 6X*2 5*12 A*2", 110),
  charge: cycle("A*95 AS*3 A*14 5*2", 60),
  rainbow: chaser(),
  haul: (w, me) => (savable(bySlot(w, 1)!) && canHaul(w, me) && w.frame % 2 ? pad(0, 0, BTN.line) : NEUTRAL),
  hauled: (() => {
    let up = -99;
    return (_w: World, me: Fighter, t: number) => {
      if (me.st === ST.haul && t - up > 60) up = t;
      const k = t - up;
      if (k < 40) return k < 12 ? NEUTRAL : pad(1, 0, k < 15 || k > 17 ? BTN.jump : 0);
      const c = t % 260;
      return c < 200 && me.boost > 0 ? pad(0, 0, BTN.jump) : NEUTRAL;
    };
  })(),
  trip: (w, me) => (w.lines[0].cool === 0 && me.boost > 1000 ? pad(0, 0, BTN.line) : NEUTRAL),
  splice: (() => {
    let at = -99;
    return (w: World, _me: Fighter, t: number) => {
      if (w.events.some((e) => e.t === "shoot" && e.a === 1)) at = t;
      return t - at > 12 && t - at < 15 ? pad(0, 0, BTN.shot) : NEUTRAL;
    };
  })(),
  burst: (_w, me, t) => (t % 40 < 3 ? pad(0, 0, BTN.shot | BTN.melee | BTN.jump) : me.burstLeft > 0 && t % 40 > 20 && t % 40 < 24 ? pad(0, 0, BTN.shot | BTN.melee | BTN.jump) : NEUTRAL),
};

const key = (): string => "K";

function run(id: string, player: Player, limit: number): { d: Drill; w: World; frames: number; said: string[] } {
  const spec = DRILLS.find((d) => d.id === id)!;
  const w = createWorld({ stage: 0, seed: 11, training: true, slots: spec.slots.map((m) => (m === null ? null : { machine: m, burst: 0 })) });
  const d = new Drill(spec, key);
  d.place(w);
  const out = [0, 0, 0, 0];
  const said: string[] = [];
  let t = 0;
  for (let i = 0; i < limit && d.done === 0; i++) {
    out.fill(NEUTRAL);
    out[0] = player(w, bySlot(w, 0)!, t++);
    d.words(w, out);
    d.before(w);
    stepWorld(w, out);
    const r = d.after(w);
    if (r) said.push(`${w.frame}:${r}`);
  }
  return { d, w, frames: w.frame, said };
}

describe("ケイコ", () => {
  for (const spec of DRILLS.filter((x) => x.id !== "spar"))
    test(`${spec.name}は条件を満たすと終わる`, () => {
      const r = run(spec.id, PLAYERS[spec.id]!, 60 * 60);
      expect(r.d.count, r.said.slice(0, 12).join(" ")).toBe(spec.need);
    });
  test("慣性ジャンプは、レバーを入れたまま跳ぶと数えない", () => {
    const r = run("glide", cycle("6C*3 6*3 6C*8 6 6C*14 6*30", 120), 900);
    expect(r.d.count).toBe(0);
    expect(r.said.some((s) => s.endsWith("bad"))).toBe(true);
  });
  test("溜め撃ちは、立ったまま離しても数えない", () => {
    expect(run("charge", cycle("A*110 5*2", 60), 900).d.count).toBe(0);
  });
  test("地面で呼んで撃っても、落ちたことにならない", () => {
    expect(run("call", cycle("6X*2 5*12 A*2", 110), 900).d.count).toBe(0);
  });
  test("弾を撃ち尽くしても、技が終われば1秒とかからず戻る", () => {
    let empty = 0;
    let longest = 0;
    run("drop", (_w, me, t) => {
      empty = me.act === null && me.ammo.some((n, k) => n === 0 && (me.reload[k] ?? 0) > 0) ? empty + 1 : 0;
      longest = Math.max(longest, empty);
      return t % 52 < 2 ? pad(0, 0, BTN.sub) : NEUTRAL;
    }, 1200);
    expect(longest).toBeGreaterThan(20);
    expect(longest).toBeLessThan(60);
  });
  test("何もしなければ終わらない", () => {
    for (const spec of DRILLS.filter((x) => x.id !== "spar")) expect(run(spec.id, () => NEUTRAL, 900).d.count, spec.id).toBe(0);
  });
});
