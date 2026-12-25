import { describe, expect, it } from "vite-plus/test";
import { bySlot, isReacting } from "#/sim/index.ts";
import { Lookout, type Threat } from "#/threats/index.ts";
import { ready, rig, type Rig } from "#/trials/index.ts";
import { CARDS, machineIndex } from "#/tuning/index.ts";
import { DODGE, Siren } from "./siren.ts";

const of = (
  kind: Threat["kind"],
  due: number,
  more: Partial<Omit<Threat, "turn">> & { turn?: number } = {},
): Threat => ({ kind, due, key: `${kind}2`, by: 2, near: 0, x: 0, y: 0, z: 0, turn: 0, ...more });
const film = (frames: (Threat[] | Threat)[]): string[] => {
  const siren = new Siren();
  return frames.flatMap((list, f) =>
    siren
      .watch([list].flat(), f / 60)
      .map(({ threat, now }) => `${f} ${threat.kind}${now ? " 今" : ""}`),
  );
};
const nears = (kind: Threat["kind"], from: number, turn = 0): Threat[] =>
  Array.from({ length: from }, (_, f) => of(kind, from - f, { turn }));
const quiet = (n: number): Threat[][] => Array.from({ length: n }, () => []);
const heard = (r: Rig, slot: number, scripts: (string | undefined)[], extra = 0): string[] => {
  const [eye, siren] = [new Lookout(), new Siren()];
  const rung: string[] = [];
  r.play(scripts, extra, (w) => {
    const me = bySlot(w, slot)!;
    for (const { threat, now } of siren.watch(isReacting(me) ? [] : eye.list(w, me), w.frame / 60))
      rung.push(`${threat.kind}${now ? " 今" : ""}`);
  });
  return rung;
};

describe("警告音を鳴らす時", () => {
  it("遠くから来る攻撃は、当たる道に入った時と、避けるなら今の時の2回だけ鳴る", () => {
    expect(film(nears("missile", 60))).toEqual(["0 missile", `${60 - DODGE.missile} missile 今`]);
  });
  it("すぐに当たる攻撃は、避けるなら今の音だけが1回鳴る", () => {
    expect(film(nears("shot", 32))).toEqual(["0 shot 今"]);
    expect(film(nears("shot", 9))).toEqual(["0 shot 今"]);
  });
  it("動いていれば当たらない攻撃も、自分へ出された時に1回だけ鳴る", () => {
    const poised = (kind: Threat["kind"]): Threat[] =>
      Array.from({ length: 30 }, () => of(kind, 24, { wait: true }));
    for (const kind of ["shot", "missile", "laser", "melee"] as const) {
      expect(film(poised(kind))).toEqual([`0 ${kind}`]);
      expect(film([...poised(kind), ...nears(kind, 20)])).toEqual([`0 ${kind}`, `30 ${kind} 今`]);
    }
  });
  it("自分を狙っていない攻撃と、狙われているだけの時は鳴らない", () => {
    expect(film(nears("shot", 60).map((t) => ({ ...t, mute: true })))).toEqual([]);
    expect(
      film(
        Array.from({ length: 60 }, () => [
          of("lock", Infinity),
          of("lock", Infinity, { by: 3, key: "k3" }),
          of("mine", 20),
        ]),
      ),
    ).toEqual([]);
  });
  it("撃たれるたびに鳴る", () => {
    expect(film([...nears("shot", 50), ...nears("shot", 50, 50)])).toEqual([
      "0 shot",
      "30 shot 今",
      "50 shot",
      "80 shot 今",
    ]);
  });
  it("同じ敵の弾が続けて出ても、音は重ならない。別の敵の弾は鳴る", () => {
    expect(
      film([
        [
          of("shot", 60, { key: "a" }),
          of("shot", 62, { key: "b" }),
          of("shot", 60, { key: "c", by: 3 }),
        ],
      ]),
    ).toEqual(["0 shot", "0 shot"]);
  });
  it("狙い直すミサイルは、1度目をかわしたあと、避けるなら今の音がもう一度鳴る", () => {
    const r = rig([machineIndex("bollard"), null, machineIndex("halyard"), null], { dist: 150 });
    expect(
      heard(r, 2, [
        `${ready(r.w.fighters[0]!, CARDS.get("bollard.sub")!)} 5*200`,
        undefined,
        "5*50 6 5 6 5*150",
      ]),
    ).toEqual(["missile", "missile 今", "missile 今"]);
    expect(r.log.filter((e) => e.t === "hit" && e.a === 2).length).toBeGreaterThan(0);
  });
  it("ステップでかわし続けても、撃たれるたびに鳴る。続けて撃つ弾は1回だけ鳴る", () => {
    const rounds = (id: string, script: string, dodge?: string): string[] =>
      heard(
        rig([machineIndex(id), null, machineIndex("bollard"), null], { dist: 150, training: true }),
        2,
        [script, undefined, dodge],
      );
    expect(rounds("halyard", "A 5*59 ".repeat(4), "5*24 6 5 6 5*57 4 5 4 5*33 ".repeat(2))).toEqual(
      Array.from({ length: 4 }, () => ["shot", "shot 今"]).flat(),
    );
    expect(rounds("ballast", "5A*40 5*20")).toEqual(["shot 今"]);
  });
  it("後ろにいる相方へ撃たれた弾は、画面の印だけを出して鳴らさない", () => {
    const r = rig(
      [machineIndex("halyard"), null, machineIndex("bollard"), machineIndex("bollard")],
      { dist: 150, training: true },
    );
    const [, mate, me] = r.w.fighters;
    Object.assign(me!, { x: mate!.x, z: mate!.z + 30 });
    const eye = new Lookout();
    const seen: Threat[] = [];
    r.play(["A 5*40"], 0, (w) => seen.push(...eye.list(w, me!).filter((t) => t.kind === "shot")));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((t) => t.mute)).toBe(true);
  });
  it("誘導を切った弾が、また当たる道に戻った時は、もう一度鳴る", () => {
    expect(film([of("missile", 60), ...quiet(40), of("missile", 60)])).toEqual([
      "0 missile",
      "41 missile",
    ]);
  });
});
