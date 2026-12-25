import { expect, test } from "vite-plus/test";
import { dossierPanel, entriesOf } from "#/dossier/index.ts";
import { ST, applyHit, type Fighter } from "#/sim/index.ts";
import { rig } from "#/trials/index.ts";
import { MACHINES, REACTIONS, collapses, type HitKind, type ReactionKind } from "#/tuning/index.ts";
import { guidePages } from "./guide-pages.ts";

const KINDS = Object.keys(REACTIONS) as ReactionKind[];
const HELD = KINDS.flatMap((k) =>
  REACTIONS[k].state === "knock" ? [] : [[k, REACTIONS[k].frames] as const],
);

function* kindsIn(v: unknown): Generator<HitKind> {
  if (typeof v !== "object" || v === null) return;
  for (const [k, q] of Object.entries(v)) {
    if (k === "hit" && typeof q === "string" && q in REACTIONS) yield q as HitKind;
    else yield* kindsIn(q);
  }
}

function struck(
  hit: HitKind,
  y = 0,
): { me: Fighter; run: (frames: number, watch?: () => void) => void } {
  const r = rig([0, null, 0, null], { dist: 90 });
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  if (y) Object.assign(me, { y, grounded: 0, state: ST.fall });
  applyHit(r.w, {
    victim: me,
    attacker: foe,
    dmg: 1,
    corr: 0,
    down: 0,
    hit,
    flinch: 1,
    slow: 0,
    fromX: foe.x,
    fromZ: foe.z,
    above: false,
    dirX: 0,
    dirZ: 1,
    push: 0,
    lift: 0,
    melee: false,
    stop: 0,
    rate: 1,
    heavy: false,
    remote: false,
    source: "",
    shot: 0,
    x: me.x,
    y: 9,
    z: me.z,
  });
  return { me, run: (frames, watch) => r.play([`5*${frames}`], 0, watch) };
}

test("どの種類にも、当てるとそうなる武装か格闘がある", () => {
  const used = new Set(MACHINES.flatMap((m) => [...kindsIn(m)]));
  expect(KINDS.filter((k) => k !== "forced" && !used.has(k as HitKind))).toEqual([]);
});

test("種類の名前は重ならず、操作説明に全て載る", () => {
  const names = KINDS.map((k) => REACTIONS[k].name);
  expect(new Set(names).size).toBe(names.length);
  const page = guidePages((a) => a, "keys").find((p) => p.name === "当たったとき")!.html;
  for (const name of names) expect(page).toContain(name);
});

test.each(HELD)("%s は、表のコマ数だけ動けない。強スタンだけは、そのまま倒れる", (kind, frames) => {
  for (const y of [0, 25]) {
    const { me, run } = struck(kind as HitKind, y);
    let [now, freed] = [0, 0];
    run(frames + 40, () => {
      now++;
      if (!freed && me.state !== ST[REACTIONS[kind].state]) freed = now;
    });
    expect([y, freed]).toEqual([y, frames]);
    if (!collapses(kind)) expect([y, me.reaction]).toEqual([y, ""]);
    run(60);
    expect([y, me.state === ST.down]).toEqual([y, collapses(kind)]);
  }
});

test("機体の紹介に、当たった敵がどうなるかが載る", () => {
  const said = (id: string, key: string): string => {
    const i = MACHINES.findIndex((m) => m.id === id);
    return (
      /当たると<\/dt><dd class="word">([^<]*)/.exec(
        dossierPanel(
          i,
          entriesOf(i).findIndex((e) => e.id === key),
        ).html,
      )?.[1] ?? ""
    );
  };
  expect([
    said("halyard", "main"),
    said("halyard", "spShot"),
    said("halyard", "chargeShot"),
    said("limpet", "spShot"),
    said("cutwater", "sub"),
    said("kedge", "spMelee"),
  ]).toEqual(["よろけ", "強制ダウン", "強制ダウン", "打ち上げ、炎上スタン", "膝つきよろけ", ""]);
});
