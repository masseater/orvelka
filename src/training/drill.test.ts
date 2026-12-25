import { describe, expect, test } from "vite-plus/test";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  packPad,
  stepWorld,
  type World,
} from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { DRILLS, Drill, flight, type DrillSpec } from "./drill.ts";
import { Steps } from "./goal.ts";
import { PLAYERS, Showing, awaken, cycle, flier, worldOf, type Player } from "./showing.ts";

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
const SOLO = DRILLS.filter((d) => d.id !== "spar");
const key = (): string => "K";

function run(
  id: string | DrillSpec,
  player: Player,
  limit: number,
): { d: Drill; w: World; frames: number; said: string[]; lit: number } {
  const spec = typeof id === "string" ? DRILLS.find((d) => d.id === id)! : id;
  const w = worldOf(spec);
  const d = new Drill(spec, key);
  d.place(w);
  const out = [0, 0, 0, 0];
  const said: string[] = [];
  const steps = new Steps(spec.goal);
  let lit = 0;
  let t = 0;
  for (let i = 0; i < limit && d.done === 0; i++) {
    out.fill(NEUTRAL);
    out[0] = player(w, bySlot(w, 0)!, t++);
    d.words(w, out);
    d.before(w);
    stepWorld(w, out);
    if (!d.count) {
      steps.read(bySlot(w, 0)!);
      lit = Math.max(lit, steps.at);
    }
    const r = d.after(w);
    if (r) said.push(`${w.frame}:${r}`);
  }
  return { d, w, frames: w.frame, said, lit };
}

describe("お手本", () => {
  test.each(SOLO.map((d) => [d.name, d.id] as const))(
    "%sは、キーの絵を順に光らせながら最後まで終え、初めから繰り返す",
    (_, id) => {
      const show = new Showing(id);
      const seen = new Set<number>();
      let placed = 0;
      for (let i = 0; i < 60 * 60 && show.rounds < 2; i++) {
        if (show.tick()) placed++;
        seen.add(show.lit);
      }
      expect(show.rounds).toBe(2);
      expect(placed).toBeGreaterThan(1);
      const { goal } = DRILLS.find((d) => d.id === id)!;
      expect([...seen].toSorted((a, b) => a - b)).toEqual(
        Array.from({ length: goal.length + 1 }, (_q, i) => i),
      );
    },
  );
  test("仕上げのお手本は、CPUが着地を取って見せる", () => {
    const show = new Showing("spar");
    let lit = 0;
    for (let i = 0; i < 60 * 60 && !lit; i++) {
      show.tick();
      lit = show.lit;
    }
    expect(lit).toBe(1);
  });
});

describe("レッスン", () => {
  for (const spec of SOLO)
    test(`${spec.name}は条件を満たすと終わる`, () => {
      const r = run(spec.id, PLAYERS[spec.id]!(), 60 * 60);
      expect(r.d.count, r.said.slice(0, 12).join(" ")).toBe(spec.need);
    });
  test.each(MACHINES.flatMap((m, i) => (m.morph ? [[m.id, i] as const] : [])))(
    "変形して撃つ課題は、%s でも終わる。当てずに解くと数えず、直し方が出る",
    (_, i) => {
      const r = run(flight(i), flier, 60 * 40);
      expect(r.d.count, r.said.join(" ")).toBe(3);
      const off = run(flight(i), cycle("C*3 8C*3 C*3 8C*3 8*40", 150), 900);
      expect(off.d.count).toBe(0);
      expect(off.said.some((s) => s.endsWith("bad"))).toBe(true);
      const walking = run(flight(i), cycle("A*2", 60), 900);
      expect(walking.said).toEqual([]);
    },
  );
  test("格闘からの派生は、前格闘から始めるか最後の段まで出すと数えず、直し方が出る", () => {
    for (const [id, script] of [
      ["rush", "8B*2 5*20 8B*2"],
      ["muzzle", "8B*2 5*20 A*2"],
      ["muzzle", "B*2 5*20 B*2 5*20 B*2 5*50 A*2"],
    ] as const) {
      const r = run(id, cycle(script, 300), 900);
      expect(r.d.count, script).toBe(0);
      expect(
        r.said.some((s) => s.endsWith("bad")),
        script,
      ).toBe(true);
    }
  });
  test("慣性ジャンプは、レバーを入れたまま跳ぶか、短く押すか、逆へ入れると数えない", () => {
    for (const script of [
      "6C*3 6*3 6C*8 6 6C*14 6*30",
      "6C*3 6*3 6C*8 5 C*3 5*60",
      "6C*3 6*3 6C*8 5 C*4 4C*16 4*60",
    ]) {
      const r = run("glide", cycle(script, 120), 900);
      expect(r.d.count, script).toBe(0);
      expect(
        r.said.some((s) => s.endsWith("bad")),
        script,
      ).toBe(true);
    }
  });
  test("受け身は、早く押してすぐ離すか、押さずに倒れると数えず、直し方が出る。レバーなしなら、向きの入れ方を教える", () => {
    const tapped = run(
      "ukemi",
      (_w, me) => (me.state === ST.knock && me.stateFrame < 4 ? pad(0, 0, BTN.jump) : NEUTRAL),
      900,
    );
    expect([tapped.d.count, tapped.said.some((s) => s.endsWith("bad"))]).toEqual([0, true]);
    const idle = run("ukemi", () => NEUTRAL, 900);
    expect([idle.d.count, idle.said.some((s) => s.endsWith("bad"))]).toEqual([0, true]);
    expect(
      run("ukemi", (_w, me) => (me.state === ST.knock ? pad(0, 0, BTN.jump) : NEUTRAL), 60 * 40).d
        .count,
    ).toBe(3);
  });
  test("格闘の切り替えは、後ろの格闘だけ、横の格闘だけでは数えない", () => {
    for (const script of ["2B*2", "6B*2", "6B*2 5*20 B*2 5*20 B*2"])
      expect(run("turn", cycle(script, 260), 1200).d.count, script).toBe(0);
  });
  test.each(SOLO.map((d) => [d.name, d] as const))(
    "%sは、絵の順に押すと光り、全部光るころに数える",
    (_, d) => {
      const pressed = d.goal.filter((b) => b.keys || b.stick).length;
      expect(run(d.id, PLAYERS[d.id]!(), 60 * 60).lit).toBe(pressed);
    },
  );
  test("覚醒を1つのキーで押しても、3つのキーの絵が光って数える", () => {
    const r = run("burst", awaken(BTN.burst), 60 * 60);
    expect([r.lit, r.d.count]).toEqual([2, 1]);
  });
  test("順番が違うと光らず、初めのキーを押すと初めに戻る", () => {
    const steps = new Steps(DRILLS.find((d) => d.id === "triple")!.goal);
    const w = createWorld({
      stage: 0,
      seed: 1,
      slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
    });
    const lit = (script: string): number[] =>
      parse(script).map((v) => {
        stepWorld(w, [v, NEUTRAL, NEUTRAL, NEUTRAL]);
        steps.read(bySlot(w, 0)!);
        return steps.at;
      });
    expect(lit("8C*2 8*2").at(-1)).toBe(0);
    expect(lit("A*2 5*8 8C*3 8*3 8C*5 5*2").at(-1)).toBe(2);
    expect(lit("8C*3 8*3 8C*5 5*2").at(-1)).toBe(2);
    expect(lit("A*2 5*2").at(-1)).toBe(3);
    expect(lit("A*2 5*2").at(-1)).toBe(1);
    expect(lit("5*200").at(-1)).toBe(0);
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
    run(
      "drop",
      (_w, me, t) => {
        empty =
          me.action === null && me.ammo.some((n, k) => n === 0 && (me.reload[k] ?? 0) > 0)
            ? empty + 1
            : 0;
        longest = Math.max(longest, empty);
        return t % 52 < 2 ? pad(0, 0, BTN.sub) : NEUTRAL;
      },
      1200,
    );
    expect(longest).toBeGreaterThan(20);
    expect(longest).toBeLessThan(60);
  });
  test("何もしなければ終わらない", () => {
    for (const spec of SOLO) expect(run(spec.id, () => NEUTRAL, 900).d.count, spec.id).toBe(0);
  });
});
