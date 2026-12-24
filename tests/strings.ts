import { BTN, packPad } from "../src/sim/input.ts";
import { beat, moveKey } from "../src/sim/cancel.ts";
import { ST, type Fighter, isReacting, meleeOf } from "../src/sim/state.ts";
import type { Solid } from "../src/sim/stage.ts";
import { MACHINES, forksOf, isMelee, machineIndex, meleeBy, stretchOf, type ActionDef, type Fork, type MeleeDef } from "../src/tuning.ts";
import { type Rig, SOAR, parse, rig } from "./drive.ts";

export interface Plan {
  name: string;
  machine: number;
  root: string;
  leave: number;
  fork?: Fork;
}

export interface Scene {
  name: string;
  solids?: Solid[];
  half?: number;
  high?: number;
  burst?: boolean;
  foe?: string;
  other?: [number, number];
}

export interface Run {
  frames: number;
  hits: number;
  dmg: number;
  walked: number;
  top: number;
  fault: string;
}

const LEVER: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = { n: [0, 0], f: [0, 1], s: [1, 0], b: [0, -1], fore: [0, 1], side: [1, 0], back: [0, -1] };
const PRESS: Record<string, number> = { main: BTN.shot, sub: BTN.sub, spShot: BTN.spShot, spMelee: BTN.spMelee, melee: BTN.melee };
const FROM: Record<string, string> = { d: "8C 8 8C 8*7 8B", fly: `${SOAR} 5B` };
const RUN = 27;
const gapOf = (d: MeleeDef, root: string): number => (root === "d" ? RUN + stretchOf(d) * 0.8 : root === "fly" ? 110 : 20);
const LIMIT = 520;
const MISS = "当たらない";

export function plansOf(machine: number): Plan[] {
  const m = MACHINES[machine]!;
  const roots = [...Object.entries(m.melee), ...(m.morph?.arms.melee ? [["fly", m.morph.arms.melee] as const] : [])].filter((e): e is [string, MeleeDef] => isMelee(e[1]));
  return roots.flatMap(([root, d]) => {
    const last = d.stages.length - 1;
    const out: Plan[] = [{ name: `${m.id}.${root}`, machine, root, leave: last }];
    for (const fork of forksOf(machine, `melee.${root}`)) {
      const from = d.stages.map((_, i) => i).filter((i) => (fork.stages ? fork.stages.includes(i + 1) : i < last));
      for (const leave of from) out.push({ name: `${m.id}.${root}${leave + 1}>${fork.to.id.split(".").slice(1).join(".")}`, machine, root, leave, fork });
    }
    return out;
  });
}

const wall = (x: number, z: number, hx: number, hz: number, y1 = 60): Solid => ({ t: "box", tag: "hull", x, z, hx, hz, yaw: 0, y0: 0, y1 });
export const SCENES: readonly Scene[] = [
  { name: "平地" },
  { name: "空中", high: 60 },
  { name: "覚醒", burst: true },
  { name: "背が壁", solids: [wall(0, -36, 80, 20)] },
  { name: "右が壁", solids: [wall(-27, 0, 20, 90)] },
  { name: "左が壁", solids: [wall(27, 0, 20, 90)] },
  { name: "角", solids: [wall(0, -36, 80, 20), wall(-27, 0, 20, 90)] },
  { name: "場の端", half: 15 },
  { name: "登り坂", solids: [{ t: "hill", tag: "dune", x: 0, z: -70, r: 90, h: 40 }] },
  { name: "下り坂", solids: [{ t: "hill", tag: "dune", x: 0, z: 50, r: 90, h: 40 }] },
  { name: "屋上の縁", solids: [wall(0, 10, 30, 24, 30)], high: 30 },
  { name: "低い台", solids: [wall(0, -30, 30, 14, 7.5)] },
  { name: "横へ逃げる", foe: "6C 6 6C 6*30" },
  { name: "もう一人", other: [12, -14] },
];

function place(r: Rig, s: Scene, gap: number): [Fighter, Fighter] {
  const [me, foe, more] = r.w.fighters as [Fighter, Fighter, Fighter];
  r.w.stage = { ...r.w.stage, solids: s.solids ?? [], half: s.half ? 400 : 900 };
  const shift = s.half ? -400 + s.half + 10 : 0;
  Object.assign(foe, { x: 0, z: -10 + shift });
  Object.assign(me, { x: 0, z: -10 + shift + gap });
  Object.assign(more, s.other ? { x: s.other[0], z: s.other[1] } : { x: 800, z: 800 });
  if (s.high) for (const f of [me, foe]) Object.assign(f, { y: s.high, ...(s.solids ? {} : { grounded: 0, st: ST.fall }) });
  me.burstLeft = s.burst ? 900 : 0;
  me.superUsed = 1;
  me.ammo = me.ammo.map(() => 9);
  foe.hp = foe.hpMax = more.hp = more.hpMax = 9999;
  return [me, foe];
}

const word = (lever: string | undefined, btn: number): number => {
  const [x, y] = LEVER[lever ?? "n"]!;
  return packPad({ x, y, btn });
};
const FID = machineIndex("fid");
const NONE = word(undefined, 0);
const JUMP = word(undefined, BTN.jump);

export function perform(p: Plan, s: Scene, late: boolean): Run {
  const root = meleeBy(p.machine, p.root);
  const r = rig([p.machine, null, FID, FID], { burst: 0 });
  const [me, foe] = place(r, s, gapOf(root, p.root));
  me.mode = p.fork?.mode ?? 0;
  const head = parse(FROM[p.root] ?? "5");
  const evade = parse(s.foe ?? "5");
  const run: Run = { frames: 0, hits: 0, dmg: 0, walked: 0, top: 0, fault: "" };
  const target = p.fork?.to ?? root;
  const act = isMelee(target) ? undefined : (target as ActionDef);
  const end = isMelee(target) ? target.stages.length - 1 : 0;
  const need = isMelee(target) ? (target.stages[end]!.hits ?? 1) : 1;
  let first = 0;
  let still = 0;
  for (let i = 0; i < LIMIT; i++) {
    let mine = i < head.length ? head[i]! : NONE;
    const inRoot = me.mk === p.root && me.mPhase === 1;
    if (i === 0 && !FROM[p.root]) mine = word(p.root, BTN.melee);
    else if (inRoot && !me.next && i % 2) {
      const ripe = !late || (me.mHits >= (root.stages[me.mStage]!.hits ?? 1) && me.af >= beat(me).end - 6);
      if (me.mStage < p.leave && ripe && !root.auto) mine = word(undefined, BTN.melee);
      else if (me.mStage === p.leave && p.fork && ripe) mine = word(p.fork.lever, PRESS[p.fork.press]!);
    }
    const [x, z] = [me.x, me.z];
    const [was, stage] = [moveKey(me), me.mStage];
    const seen = r.log.length;
    r.step([mine, NONE, first ? (i % 2 ? JUMP : NONE) : (evade[i] ?? NONE), NONE]);
    const blows = r.log.slice(seen).filter((e) => e.t === "hit" && e.a === foe.slot);
    run.dmg += blows.reduce((n, e) => n + e.v, 0);
    run.hits += blows.length;
    if (blows.length && !first) first = r.w.frame;
    if (!first) {
      if (i > 60 + head.length && !me.mk && !me.act) break;
      continue;
    }
    run.frames = r.w.frame - first;
    const v = Math.hypot(me.x - x, me.z - z);
    run.walked += v;
    if (me.mPhase) run.top = Math.max(run.top, v);
    const done = act ? me.act === act && me.mHits > 0 : meleeOf(me) === target && me.mStage === end && me.mHits >= need;
    const over = blows.some((e) => e.s === target.id) && (done || (act !== undefined && was !== ""));
    if (done || over) return run;
    const where = `${was}#${stage + 1}`;
    if (foe.yellow) return { ...run, fault: `${where} 締める前に強制ダウン` };
    if (!isReacting(foe)) return { ...run, fault: `${where} 抜けられた` };
    if (foe.st === ST.down) return { ...run, fault: `${where} 倒れた` };
    if (!me.mk && !me.act && ++still > 40) return { ...run, fault: `${where} つながらない` };
  }
  return { ...run, fault: first ? "終わらない" : MISS };
}

export const faultsOf = (p: Plan): string[] => SCENES.flatMap((s) => [false, true].flatMap((late) => {
  const { fault } = perform(p, s, late);
  return !fault || (s.foe && fault === MISS) ? [] : [`${s.name}${late ? "(遅)" : ""}: ${fault}`];
}));
