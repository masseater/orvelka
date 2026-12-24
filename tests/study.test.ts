import { describe, expect, test } from "vitest";
import { NEUTRAL } from "../src/sim/input.ts";
import { ST, type MatchSetup } from "../src/sim/state.ts";
import { MACHINES, SYSTEM } from "../src/tuning.ts";
import type { Edit } from "../tools/study/bend.ts";
import { report } from "../tools/study/report.ts";
import { study } from "../tools/study/sheet.ts";
import { parse, rig, setupOf } from "./drive.ts";
import { played } from "./logs.ts";
import { Masher } from "./masher.ts";

const DUEL: MatchSetup = { stage: 0, seed: 1, slots: [{ machine: 0, burst: 0 }, null, { machine: 2, burst: 0 }, null] };
const HOP = "5*60 8C 8 8C 8*20 5 5C*9";
const airborne = (): number => {
  const r = rig([0, null, 2, null]);
  r.play([HOP]);
  let n = 0;
  while (r.w.fighters[0]!.st !== ST.land) r.play(["5"], 0, () => n++);
  return n;
};
const SCRIPT = parse(`${HOP} 5*${airborne() + 2} 6 5 6 5*90 5A 5*60`);
const trail: { st: number; x: number; y: number; z: number }[] = [];
const flight = played(DUEL, SCRIPT.length, (i) => [SCRIPT[i]!, NEUTRAL, NEUTRAL, NEUTRAL], { mode: "solo", own: [0] }, (w) => {
  const { st, x, y, z } = w.fighters[0]!;
  trail.push({ st, x, y, z });
});

describe("対戦ログの解析", () => {
  test("移動の1区間は、その間に実際に続いた長さと、進んだ距離になる", () => {
    const dash = study(flight).seats[0]!.legs.find((l) => l.way === "dash")!;
    const during = trail.slice(dash.at - 1, dash.at - 1 + dash.n);
    const [from, to] = [trail[dash.at - 2]!, during.at(-1)!];
    expect(new Set(during.map((q) => q.st))).toEqual(new Set([ST.dash]));
    expect([from.st, trail[dash.at - 1 + dash.n]!.st]).not.toContain(ST.dash);
    expect(dash.far).toBeCloseTo(Math.hypot(to.x - from.x, to.z - from.z), 9);
  });
  test("着地の硬直に入れて消えたステップを、出なかった操作に数える", () => {
    const { asks, lands } = study(flight).seats[0]!;
    expect(lands).toHaveLength(1);
    expect(asks["land>step"]).toMatchObject({ n: 1, lost: 1 });
    expect(asks["rise>dash"]).toMatchObject({ n: 1, lost: 0 });
    expect(asks["ground>main"]).toMatchObject({ n: 1, lost: 0 });
  });
  test("値を変えた試算は、同じ操作で進む距離の差になり、元の値は残る", () => {
    const { glide } = SYSTEM.inertia;
    const swift = (o: { to?: number; times?: number }): Edit[] => [{ path: "inertia.glide", ...o }];
    const sheet = study(flight, [swift({ to: glide }), swift({ times: 0.8 }), swift({ times: 0.5 }), [{ path: "inertia.none", to: 1 }]]);
    const { legs } = sheet.seats[0]!;
    const { far, tried } = legs.find((l) => l.way === "hop")!;
    const [same, less, least, none] = tried.map((q) => q.far) as [number, number, number, number];
    expect(sheet.ok).toBe(true);
    expect(legs.map((l) => l.tried[0])).toEqual(legs.map((l) => ({ far: l.far, up: l.up })));
    expect(same).toBe(far);
    expect(less).toBeLessThan(far - 1);
    expect(least).toBeLessThan(less - 1);
    expect(none).toBeNaN();
    expect(SYSTEM.inertia.glide).toBe(glide);
  });
  test("上がった高さと上昇の長さを区間ごとに測り、乗っている機体の値だけを変えて試せる", () => {
    const { id, lift: { light } } = MACHINES[0]!;
    const slow = (whose: string): Edit[] => [{ path: `${whose}.lift.light`, times: 0.5 }];
    const { at, n, rise, up, down, far, tried } = study(flight, [slow("own"), slow(id), slow(MACHINES[2]!.id)]).seats[0]!.legs.find((l) => l.way === "hop")!;
    const during = trail.slice(at - 1, at - 1 + n);
    const from = trail[at - 2]!.y;
    const peak = Math.max(...during.map((q) => q.y));
    expect(rise).toBe(during.filter((q) => q.st === ST.rise).length);
    expect([up, down]).toEqual([peak - from, peak - during.at(-1)!.y].map((v) => expect.closeTo(v, 9)));
    expect(tried[0]!.up).toBeLessThan(up - 1);
    expect(tried[1]).toEqual(tried[0]);
    expect(tried[2]).toEqual({ far, up });
    expect(MACHINES[0]!.lift.light).toBe(light);
  });
  test("与えたダメージは、連続技へは全て、武装へもほぼ全て分かれる", () => {
    const hands = [1, 2, 3, 4].map((s) => new Masher(s));
    const log = played(setupOf(3), 3600, () => hands.map((h) => h.next()), { mode: "tag", own: [0] });
    const sheet = study(log);
    const total = (list: readonly number[]): number => list.reduce((n, v) => n + v, 0);
    const dealt = total(sheet.seats.map((s) => s.dealt));
    expect(sheet.ok).toBe(true);
    expect(study({ ...log, hash: log.hash + 1 }).ok).toBe(false);
    expect(dealt).toBeGreaterThan(500);
    expect(total(sheet.chains.map((c) => c.dmg))).toBeCloseTo(dealt, 6);
    expect(total(sheet.seats.flatMap((s) => s.uses.map((u) => u.dmg)))).toBeGreaterThan(dealt * 0.95);
    const text = report([sheet, study(flight)], [], new Map([[0, "この版"]]));
    for (const name of ["慣性で進む区間", "着地", "射撃と特殊(自分)", "被弾(自分)"]) expect(text).toContain(`## ${name}\n`);
    expect(text).not.toMatch(/NaN|undefined|Infinity/);
  });
});
