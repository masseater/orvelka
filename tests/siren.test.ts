import { describe, expect, it } from "vitest";
import { DODGE, Siren } from "../src/audio/siren.ts";
import { isReacting } from "../src/sim/state.ts";
import { CARDS, machineIndex } from "../src/tuning.ts";
import { Lookout, type Threat } from "../src/ui/threats.ts";
import { ready, rig } from "./drive.ts";

const of = (kind: Threat["kind"], due: number, more: Partial<Threat> = {}): Threat => ({ kind, due, key: `${kind}2`, by: 2, near: 0, x: 0, y: 0, z: 0, ...more });
const film = (frames: (Threat[] | Threat)[]): string[] => {
  const siren = new Siren();
  return frames.flatMap((list, f) => siren.watch([list].flat(), f / 60).map(({ threat, now }) => `${f} ${threat.kind}${now ? " 今" : ""}`));
};
const nears = (kind: Threat["kind"], from: number): Threat[] => Array.from({ length: from }, (_, f) => of(kind, from - f));
const quiet = (n: number): Threat[][] => Array.from({ length: n }, () => []);
const stare = (...by: number[]): Threat[] => by.map((k) => of("lock", Infinity, { by: k, key: `k${k}` }));

describe("警告音を鳴らす時", () => {
  it("遠くから来る攻撃は、当たる道に入った時と、避けるなら今の時の2回だけ鳴る", () => {
    expect(film(nears("missile", 60))).toEqual(["0 missile", `${60 - DODGE.missile} missile 今`]);
  });
  it("すぐに当たる攻撃は、避けるなら今の音だけが1回鳴る", () => {
    expect(film(nears("shot", 32))).toEqual(["0 shot 今"]);
    expect(film(nears("shot", 9))).toEqual(["0 shot 今"]);
  });
  it("動いていれば当たらない弾では鳴らず、照射と格闘の構えでは1回鳴る", () => {
    const poised = (kind: Threat["kind"]): Threat[] => Array.from({ length: 30 }, () => of(kind, 24, { wait: true }));
    expect(film(poised("shot"))).toEqual([]);
    expect(film(poised("missile"))).toEqual([]);
    expect(film(poised("laser"))).toEqual(["0 laser"]);
    expect(film([...poised("laser"), ...nears("laser", 20)])).toEqual(["0 laser", "30 laser 今"]);
  });
  it("敵の2機に同時に狙われた時だけ鳴り、続く間は鳴らない", () => {
    const one = Array.from({ length: 300 }, () => stare(2));
    const both = Array.from({ length: 300 }, () => stare(2, 3));
    expect(film(one)).toEqual([]);
    expect(film([...one, ...both])).toEqual(["300 lock"]);
    expect(film([...both, ...quiet(30), stare(2, 3)])).toEqual(["0 lock"]);
    expect(film([...both, ...quiet(120), stare(2, 3)])).toEqual(["0 lock", "420 lock"]);
  });
  it("片方に斬りかかられながら、もう片方に狙われた時も鳴る", () => {
    expect(film([[of("melee", 60, { key: "b2" }), ...stare(3)]])).toEqual(["0 melee", "0 lock"]);
  });
  it("同じ敵の弾が続けて出ても、音は重ならない。別の敵の弾は鳴る", () => {
    expect(film([[of("shot", 60, { key: "a" }), of("shot", 62, { key: "b" }), of("shot", 60, { key: "c", by: 3 })]])).toEqual(["0 shot", "0 shot"]);
  });
  it("狙い直すミサイルは、1度目をかわしたあと、避けるなら今の音がもう一度鳴る", () => {
    const r = rig([machineIndex("bollard"), null, machineIndex("halyard"), null], { dist: 150 });
    const [eye, siren] = [new Lookout(), new Siren()];
    const rung: string[] = [];
    r.play([`${ready(r.w.fighters[0]!, CARDS.get("bollard.sub")!)} 5*200`, undefined, "5*50 6 5 6 5*150"], 0, (w) => {
      const me = w.fighters[1]!;
      for (const { threat, now } of siren.watch(isReacting(me) ? [] : eye.list(w, me), w.frame / 60)) rung.push(`${threat.kind}${now ? " 今" : ""}`);
    });
    expect(rung).toEqual(["missile", "missile 今", "missile 今"]);
    expect(r.log.filter((e) => e.t === "hit" && e.a === 2).length).toBeGreaterThan(0);
  });
  it("誘導を切った弾が、また当たる道に戻った時は、もう一度鳴る", () => {
    expect(film([of("missile", 60), ...quiet(40), of("missile", 60)])).toEqual(["0 missile", "41 missile"]);
  });
});
