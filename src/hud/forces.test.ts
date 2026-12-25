import { describe, expect, it } from "vite-plus/test";
import { Brush, INK, SIDE, alpha } from "#/lettering/index.ts";
import { createWorld, spec, type World } from "#/sim/index.ts";
import { BURSTS, machineIndex } from "#/tuning/index.ts";
import { BOT } from "#/words.ts";
import { Forces } from "./forces.ts";
import { TOLD } from "./told.ts";

const slots = [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 as const }));

interface Seen {
  fills: string[];
  words: string[];
  inks: Map<string, string>;
  marks: number;
}

function look(names: Record<number, string>, change: (w: World) => void): Seen {
  const seen: Seen = { fills: [], words: [], inks: new Map(), marks: 0 };
  const kept: Record<string, unknown> = {
    measureText: (s: string) => ({ width: s.length * 20 }),
  };
  const g = new Proxy(kept, {
    set: (_, key: string, v) => {
      if (key === "fillStyle") seen.fills.push(String(v));
      kept[key] = v;
      return true;
    },
    get: (_, key: string) =>
      kept[key] ??
      ((...a: unknown[]) => {
        if (key === "fillText") {
          seen.words.push(String(a[0]));
          seen.inks.set(String(a[0]), String(kept.fillStyle));
        }
        if (key === "rotate") seen.marks++;
      }),
  });
  globalThis.Path2D ??= class {} as unknown as typeof Path2D;
  const w = createWorld({ stage: 0, seed: 1, slots });
  const me = w.fighters.find((f) => f.slot === 0)!;
  const forces = new Forces(new Brush(g as unknown as CanvasRenderingContext2D));
  change(w);
  forces.tick(w, me);
  w.events = [];
  for (let i = 0; i < 12; i++) forces.tick(w, me);
  const paint = (team: number): string => SIDE[team as 0 | 1];
  forces.draw(w, me, 0, paint, names, 1920);
  forces.mate(w, me, paint, names, 1080);
  return seen;
}

const order =
  (by: number) =>
  (w: World): void => {
    w.fighters.find((f) => f.slot === by)!.order = 2;
    w.events = [{ t: "order", a: by, b: -1, x: 0, y: 0, z: 0, v: 2, s: "" }];
  };

describe("相方への指示", () => {
  it("自分がCPUの相方に出した指示だけが、絵で出る", () => {
    const none = look({}, () => undefined).marks;
    expect(look({}, order(0)).marks).toBe(none + 1);
    expect(look({ 0: "カワセミ", 1: BOT }, order(0)).marks).toBe(none + 1);
    expect(look({}, order(1)).marks).toBe(none);
    expect(look({}, order(2)).marks).toBe(none);
  });

  it("相方が人のときは、指示を出しても何も出ない", () => {
    const names = { 0: "カワセミ", 1: "モズ" };
    const none = look(names, () => undefined).marks;
    expect(look(names, order(0)).marks).toBe(none);
    expect(look(names, order(1)).marks).toBe(none);
  });
});

describe("名札", () => {
  it("狙っている敵の札だけが、敵の色で塗られる", () => {
    const paper = (aimed: number): string[] =>
      look({}, (w) => {
        for (const f of w.fighters) f.target = f.slot === 0 ? aimed : f.target;
      }).fills;
    const dark = alpha(INK, 0.82);
    const count = (fills: string[], color: string): number =>
      fills.filter((c) => c === color).length;
    expect(count(paper(2), dark)).toBe(count(paper(-1), dark) - 1);
    expect(count(paper(2), SIDE[1])).toBeGreaterThan(count(paper(-1), SIDE[1]) - 1);
  });

  it("相方は機体名とユーザー名、敵も機体名とユーザー名が出る", () => {
    const { words } = look({ 1: "カワセミ", 2: "モズ", 3: "ヨダカ" }, () => undefined);
    for (const name of ["カワセミ", "モズ", "ヨダカ"]) expect(words).toContain(name);
  });

  it("落ちると負けが決まる機体だけに、残り1機と出る", () => {
    const last = (gauge: World["gauge"]): number =>
      look({}, (w) => (w.gauge = gauge)).words.filter((s) => s === TOLD.last).length;
    const [, mate, ...foes] = createWorld({ stage: 0, seed: 1, slots }).fighters.map(
      (f) => spec(f).cost,
    );
    expect(last([6000, 6000])).toBe(0);
    expect(last([mate!, 6000])).toBe(1);
    expect(last([6000, Math.min(...foes)])).toBe(2);
    expect(last([6000, Math.min(...foes) + 1])).toBe(1);
  });

  it("持ち直しが残っている機体だけに、印が付く", () => {
    const marks = (rallied: number): number =>
      look({}, (w) => {
        w.gauge = [1, 1];
        for (const f of w.fighters) Object.assign(f, { machine: machineIndex("fid"), rallied });
      }).marks;
    expect(marks(0)).toBe(marks(1) + 3);
  });
});

describe("覚醒の印", () => {
  const kind = BURSTS[0]!.name;
  const count = (ex: number): number =>
    look({}, (w) => {
      for (const f of w.fighters) f.ex = ex;
    }).words.filter((s) => s === kind).length;

  it("相方の種類はいつも出て、敵の種類は使えるようになってから出る", () => {
    expect(count(49)).toBe(1);
    expect(count(50)).toBe(3);
  });
});

describe("戦力ゲージ", () => {
  it("撃破された側の数字の下に、減った分がその側の色で出る", () => {
    const fallen = look({}, (w) => {
      w.events = [{ t: "kill", a: 2, b: 0, x: 0, y: 0, z: 0, v: 2000, s: "" }];
    });
    expect(fallen.words).toContain("-2000");
    expect(fallen.inks.get("-2000")).toBe(SIDE[1]);
    expect(look({}, () => undefined).words).not.toContain("-2000");
  });
});
