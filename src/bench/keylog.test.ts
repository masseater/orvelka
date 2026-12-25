import { describe, expect, it } from "vite-plus/test";
import { KeyLog } from "#/hud/index.ts";
import type { World } from "#/sim/index.ts";
import { SOAR, close, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, machineIndex } from "#/tuning/index.ts";
import { open } from "./pick.ts";

function told(
  machine: number,
  script: (w: World) => string,
  dist: number,
  rest: number,
): { log: KeyLog; names: string[] } {
  const { w, step } = rig([machine, null, machine === 1 ? 0 : 1], { dist });
  const log = new KeyLog();
  const names = new Map<object, string>();
  for (const word of parse(`${script(w)} 5*${rest}`)) {
    log.feed(word);
    step([word]);
    log.watch(w, 0);
    for (const { feats } of log.rungs)
      for (const f of feats) names.set(f, f.tie ? `${f.tie} ${f.text}` : f.text);
  }
  return { log, names: [...names.values()] };
}
const label = (id: string): string => CARDS.get(id)!.def.label;

describe("入力の記録", () => {
  it("同じ入力は1行にまとめて数え、新しい行を上に足す", () => {
    const { rungs } = told(0, () => "6*7 6A*3", 90, 12).log;
    expect(rungs.map((r) => [r.x, r.y, r.btn, r.held])).toEqual([
      [0, 0, 0, 12],
      [1, 0, 1, 3],
      [1, 0, 0, 7],
    ]);
  });

  it("技の名前は、その技を出した入力の行に付く", () => {
    const { rungs } = told(0, () => "5*8 5A*3", 90, 20).log;
    expect(rungs.map((r) => r.feats.map((f) => f.text))).toEqual([[], [label("halyard.main")], []]);
  });
});

describe("成立した技", () => {
  it.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s のどの技も、出せば名前が出る",
    (_, machine) => {
      const shown = (id: string, dist: number): boolean =>
        told(machine, (w) => open(w.fighters[0]!, CARDS.get(id)!), dist, 160).names.some((t) =>
          t.endsWith(label(id)),
        );
      const missed = [...CARDS.values()].filter(
        (c) =>
          c.machine === machine &&
          c.weapon !== "counter" &&
          !(close(c) ? [24, 40] : [90]).some((dist) => shown(c.id, dist)),
      );
      expect(missed.map((c) => c.id)).toEqual([]);
    },
  );

  it("つないだ技と、途中で抜けた移動には、つなぎの種類が付く", () => {
    expect(told(0, () => "5A*3 5*22 5AB*3 5*18 6C 6 6C 6*13", 90, 20).names).toEqual([
      label("halyard.main"),
      `on ${label("halyard.sub")}`,
      "leave ダッシュ",
    ]);
    expect(told(0, () => "5A*3 5*20 2B*3", 60, 30).names).toEqual([
      label("halyard.main"),
      `enter ${label("halyard.b")}`,
    ]);
  });

  it("連続の格闘は段を数え、派生はつながった技として出る", () => {
    expect(
      told(machineIndex("fender"), () => "5B*3 5*12 5B*3 5*12 5B*3 5*10 8Z*3", 30, 60).names,
    ).toEqual([label("fender.n"), "on 2段目", expect.stringMatching(/^on /)]);
  });

  it("移動の技も、成立したときだけ出る", () => {
    expect(told(0, () => "5*4 6 5 6*2", 90, 40).names).toEqual(["ステップ"]);
    expect(told(0, () => "5*4 6*3 5*20 6*3", 90, 40).names).toEqual([]);
    expect(told(0, () => "2*3 8*30", 90, 20).names).toEqual(["盾"]);
    expect(told(machineIndex("ballast"), () => SOAR, 90, 20).names).toContain("変形");
  });
});
