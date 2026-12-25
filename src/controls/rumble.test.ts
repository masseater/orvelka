import { describe, expect, it } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import {
  BTN,
  createWorld,
  packPad,
  spec,
  stepWorld,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { Rumble, heft, knockOf } from "./rumble.ts";

const event = (t: SimEvent["t"], a: number, b: number, v = 0, s = ""): SimEvent => ({
  t,
  a,
  b,
  v,
  s,
  x: 0,
  y: 0,
  z: 0,
});
const fight = (seed = 1): World =>
  createWorld({
    stage: 0,
    seed,
    slots: [
      { machine: 0, burst: 0 },
      { machine: 1, burst: 1 },
      { machine: 2, burst: 0 },
      { machine: 3, burst: 1 },
    ],
  });

describe("パッドの震え方", () => {
  it("自分が当てたか受けた出来事だけで震える", () => {
    expect(knockOf(event("hit", 1, 2, 80), 0)).toBeNull();
    expect(knockOf(event("kill", 3, 1), 0)).toBeNull();
    expect(knockOf(event("hit", 0, 2, 80), 0)).not.toBeNull();
    expect(knockOf(event("hit", 2, 0, 80), 0)).not.toBeNull();
  });
  it("ダメージが大きいほど強く長く震え、同じダメージなら、受けたときのほうが当てたときより強い", () => {
    const [light, heavy] = [20, 130].map((v) => knockOf(event("hit", 0, 2, v), 0)!);
    expect(heft(heavy!)).toBeGreaterThan(heft(light!) * 2);
    expect(heavy!.ms).toBeGreaterThan(light!.ms * 2);
    for (const v of [20, 70, 130])
      expect(heft(knockOf(event("hit", 0, 2, v), 0)!)).toBeGreaterThan(
        heft(knockOf(event("hit", 2, 0, v), 0)!),
      );
  });
  it("障害物を崩した人だけが震える", () => {
    expect(
      [event("crumble", 5, 0, 120), event("crumble", 0, 1, 120), event("chip", 5, 0, 120)].map(
        (e) => knockOf(e, 0) !== null,
      ),
    ).toEqual([true, false, false]);
  });
  it("反動で震えるのは、重い一発かチャージ射撃を撃ったときだけ", () => {
    for (const [source, felt] of [
      ["halyard.shot|beam", true],
      ["kedge.cs|beam", true],
      ["halyard.main|beam", false],
      ["ballast.main|tracer", false],
      ["halyard.spshot|laser", false],
    ] as const) {
      expect(knockOf(event("shoot", 0, 9, 0, source), 0) !== null, source).toBe(felt);
    }
    expect(knockOf(event("shoot", 1, 9, 0, "halyard.shot|beam"), 0)).toBeNull();
  });
  it("強い震えの途中に来た弱い震えは割り込まず、終わったあとは震える", () => {
    const w = fight();
    const r = new Rumble(0);
    w.events = [event("kill", 0, 2)];
    const death = r.feel(w, 1000)!;
    w.events = [event("hit", 2, 0, 20)];
    expect(r.feel(w, 1000 + death.ms * 0.3)).toBeNull();
    expect(r.feel(w, 1000 + death.ms + 1)).not.toBeNull();
  });
  it("溜めが満ちた瞬間に、1回だけ知らせる", () => {
    const w = fight();
    const r = new Rumble(0);
    const word = packPad({ x: 0, y: 0, btn: BTN.shot });
    const idle = packPad({ x: 0, y: 0, btn: 0 });
    const at: number[] = [];
    for (let i = 0; i < 400; i++) {
      stepWorld(w, [word, idle, idle, idle]);
      w.events = [];
      w.shots = [];
      if (r.feel(w, i * (1000 / 60))) at.push(w.fighters[0]!.input.shotHold);
    }
    expect(at).toEqual([spec(w.fighters[0]!).charge.shot]);
  });
  it("試合のあいだ、震えている時間は3割に届かない", () => {
    const w = fight(5);
    const minds = [0, 1, 2, 3].map((slot) => new Cpu(slot, 3, 5));
    const r = new Rumble(0);
    let until = 0;
    let felt = 0;
    while (!w.over) {
      stepWorld(
        w,
        minds.map((m) => m.think(w)),
      );
      const at = w.frame * (1000 / 60);
      until = Math.max(until, at + (r.feel(w, at)?.ms ?? 0));
      if (until > at) felt++;
    }
    expect(felt / w.frame).toBeGreaterThan(0.03);
    expect(felt / w.frame).toBeLessThan(0.3);
  });
});
