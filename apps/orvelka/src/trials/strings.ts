import { wrap } from "#/math.ts";
import {
  BTN,
  ST,
  isReacting,
  meleeOf,
  moveKey,
  packPad,
  stageTiming,
  type Fighter,
} from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  forkAt,
  forksOf,
  isMelee,
  machineIndex,
  meleeBy,
  turnsOf,
  type ActionDef,
  type Fork,
  type MeleeDef,
  type MeleeKey,
  type Solid,
} from "#/tuning/index.ts";
import { SOAR, parse, rig, type Rig } from "./drive.ts";

interface Leg {
  leave: number;
  lean: number;
  word: number;
  key: string;
  to: ActionDef | MeleeDef;
}
export interface Plan {
  name: string;
  machine: number;
  mode: number;
  root: string;
  legs: readonly Leg[];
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
  astray: number;
  fault: string;
}

const LEVER: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
  n: [0, 0],
  f: [0, 1],
  s: [1, 0],
  b: [0, -1],
  fore: [0, 1],
  side: [1, 0],
  back: [0, -1],
};
const PRESS: Record<string, number> = {
  main: BTN.shot,
  sub: BTN.sub,
  spShot: BTN.spShot,
  spMelee: BTN.spMelee,
  melee: BTN.melee,
};
const FROM: Record<string, string> = { d: "8C 8 8C 8*7 8B", fly: `${SOAR} 5B`, super: "E" };
const RUN = 27;
const gapOf = (d: MeleeDef, root: string): number =>
  root === "d" ? RUN + d.track * 0.8 : root === "fly" ? 110 : 20;
const LIMIT = 520;
const SLACK = 1;
const AIMED = 25;
const SIGHT = 16;
const MISS = "当たらない";

const word = (lever: string | undefined, btn: number): number => {
  const [x, y] = LEVER[lever ?? "n"]!;
  return packPad({ x, y, btn });
};
const tip = (id: string): string => id.split(".").slice(1).join(".");
const pressed = (lever: string | undefined, btn: number): Pick<Leg, "lean" | "word"> => ({
  lean: word(lever, 0),
  word: word(lever, btn),
});
const forked = (fork: Fork, leave: number): Leg => ({
  leave,
  ...pressed(fork.lever, PRESS[fork.press]!),
  key: isMelee(fork.to) ? tip(fork.to.id) : "",
  to: fork.to,
});
const turned = (machine: number, k: MeleeKey, leave: number): Leg => {
  const to = MACHINES[machine]!.melee[k];
  return { leave, ...pressed(k, BTN.melee), key: isMelee(to) ? k : "", to };
};

export function plansOf(machine: number): Plan[] {
  const m = MACHINES[machine]!;
  const roots = [
    ...Object.entries(m.melee),
    ...(m.morph?.arms.melee ? [["fly", m.morph.arms.melee] as const] : []),
    ["super", m.actions.super] as const,
  ].filter((e): e is [string, MeleeDef] => isMelee(e[1]));
  const plan = (mode: number, root: string, ...legs: Leg[]): Plan => ({
    name: [`${m.id}.${root}`, ...legs.map((l) => `${l.leave + 1}>${tip(l.to.id)}`)].join(""),
    machine,
    mode,
    root,
    legs,
  });
  const stagesOf = (d: MeleeDef): number[] => d.stages.map((_, i) => i);
  const turnsAt = (d: MeleeDef, key: string): [mode: number, leave: number, k: MeleeKey][] => {
    const all = m.modes.flatMap((_, mode) =>
      stagesOf(d).flatMap((leave) =>
        turnsOf(machine, mode, key, leave).map((k): [number, number, MeleeKey] => [mode, leave, k]),
      ),
    );
    return all.filter(
      ([mode, leave, k]) => all.find((q) => q[1] === leave && q[2] === k)![0] === mode,
    );
  };
  const strung = new Set<string>();
  return roots.flatMap(([root, d]) => {
    const { key } = CARDS.get(d.id)!;
    const out: Plan[] = [plan(0, root)];
    for (const fork of forksOf(machine, key)) {
      const from = stagesOf(d).filter((i) => forkAt(d, fork, i));
      for (const leave of from) out.push(plan(fork.mode ?? 0, root, forked(fork, leave)));
      if (!isMelee(fork.to) || strung.has(fork.key) || !from.length) continue;
      strung.add(fork.key);
      for (const [mode, leave, k] of turnsAt(fork.to, fork.key))
        out.push(plan(mode, root, forked(fork, from[0]!), turned(machine, k, leave)));
    }
    for (const [mode, leave, k] of turnsAt(d, key))
      out.push(plan(mode, root, turned(machine, k, leave)));
    return out;
  });
}

const wall = (x: number, z: number, hx: number, hz: number, y1 = 60): Solid => ({
  t: "box",
  tag: "hull",
  x,
  z,
  hx,
  hz,
  yaw: 0,
  y0: 0,
  y1,
});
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

export function place(r: Rig, s: Scene, gap: number): [Fighter, Fighter] {
  const [me, foe, more] = r.w.fighters as [Fighter, Fighter, Fighter];
  r.w.stage = { ...r.w.stage, solids: s.solids ?? [], half: s.half ? 400 : 900 };
  const shift = s.half ? -400 + s.half + 10 : 0;
  Object.assign(foe, { x: 0, z: -10 + shift });
  Object.assign(me, { x: 0, z: -10 + shift + gap });
  Object.assign(more, s.other ? { x: s.other[0], z: s.other[1] } : { x: 800, z: 800 });
  if (s.high)
    for (const f of [me, foe])
      Object.assign(f, { y: s.high, ...(s.solids ? {} : { grounded: 0, state: ST.fall }) });
  me.burstLeft = s.burst ? 900 : 0;
  me.superUsed = 1;
  me.ammo = me.ammo.map(() => 9);
  foe.hp = foe.hpMax = more.hp = more.hpMax = 9999;
  return [me, foe];
}

const SANDBAG = machineIndex("cutwater");
const NONE = word(undefined, 0);
const JUMP = word(undefined, BTN.jump);

export function perform(p: Plan, s: Scene, late: boolean): Run {
  const root = meleeBy(p.machine, p.root);
  const r = rig([p.machine, null, SANDBAG, SANDBAG], { burst: 0 });
  const [me, foe] = place(r, s, gapOf(root, p.root));
  me.mode = p.mode;
  if (p.root === "super") Object.assign(me, { burstLeft: 900, superUsed: 0 });
  const head = parse(FROM[p.root] ?? "5");
  const evade = parse(s.foe ?? "5");
  const run: Run = { frames: 0, hits: 0, dmg: 0, walked: 0, top: 0, astray: 0, fault: "" };
  const parts = [{ key: p.root, to: root as ActionDef | MeleeDef }, ...p.legs];
  const target = parts.at(-1)!.to;
  const act = isMelee(target) ? undefined : (target as ActionDef);
  const end = isMelee(target) ? target.stages.length - 1 : 0;
  const need = isMelee(target) ? (target.stages[end]!.hits ?? 1) : 1;
  let first = 0;
  let last = 0;
  let still = 0;
  let part = 0;
  let strung = false;
  for (let i = 0; i < LIMIT; i++) {
    let mine = i < head.length ? head[i]! : NONE;
    const { key, to: now } = parts[part]!;
    const leg = p.legs[part];
    if (i === 0 && !FROM[p.root]) mine = word(p.root, BTN.melee);
    else if (isMelee(now) && me.meleeKey === key && me.meleePhase === 1 && !me.planned.cmd) {
      const closed = me.meleeStage > 0 && me.meleeStage === now.stages.length - 1;
      const whole = me.hitsLanded >= (now.stages[me.meleeStage]!.hits ?? 1);
      const ripe =
        !late || (whole && (closed ? i - last >= SIGHT : me.moveFrame >= stageTiming(me).end - 6));
      strung ||= closed && whole;
      if (me.meleeStage < (leg?.leave ?? now.stages.length - 1) && ripe && !now.auto)
        mine = i % 2 ? word(undefined, BTN.melee) : NONE;
      else if (leg && me.meleeStage === leg.leave && ripe)
        mine = i % 2 ? leg.word : closed ? leg.lean : NONE;
    }
    const [x, z] = [me.x, me.z];
    const [was, stage] = [moveKey(me), me.meleeStage];
    const seen = r.log.length;
    r.step([mine, NONE, first ? (i % 2 ? JUMP : NONE) : (evade[i] ?? NONE), NONE]);
    if (leg && (leg.key ? me.meleeKey === leg.key : me.action === leg.to)) part++;
    const blows = r.log.slice(seen).filter((e) => e.t === "hit" && e.a === foe.slot);
    if (
      me.meleePhase === 1 &&
      Math.hypot(foe.x - x, foe.z - z) > SYSTEM.body.radius &&
      r.log
        .slice(seen)
        .some((e) => e.t === "shoot" && e.a === me.slot && e.s.startsWith(`${meleeOf(me)!.id}|`))
    ) {
      run.astray = Math.max(
        run.astray,
        (Math.abs(wrap(Math.atan2(foe.x - x, foe.z - z) - me.yaw)) * 180) / Math.PI,
      );
    }
    run.dmg += blows.reduce((n, e) => n + e.v, 0);
    run.hits += blows.length;
    if (blows.length) last = i;
    if (blows.length && !first) first = r.w.frame;
    if (!first) {
      if (i > 60 + head.length && !me.meleeKey && !me.action) break;
      continue;
    }
    run.frames = r.w.frame - first;
    const v = Math.hypot(me.x - x, me.z - z);
    run.walked += v;
    if (me.meleePhase)
      run.top = Math.max(run.top, v - meleeOf(me)!.pace * SYSTEM.melee.path.overspeed);
    const done = act
      ? me.action === act && me.hitsLanded > 0
      : meleeOf(me) === target && me.meleeStage === end && me.hitsLanded >= need;
    const over = blows.some((e) => e.s === target.id) && (done || act !== undefined);
    if (done || over) return run;
    const where = `${was}#${stage + 1}`;
    if (foe.yellowLock) return { ...run, fault: `${where} 締める前に強制ダウン` };
    if (!isReacting(foe)) return { ...run, fault: `${where} 抜けられた` };
    if (foe.state === ST.down) return { ...run, fault: strung ? "" : `${where} 倒れた` };
    if (!me.meleeKey && !me.action && ++still > 40)
      return { ...run, fault: `${where} つながらない` };
  }
  return { ...run, fault: first ? "終わらない" : MISS };
}

export const faultsOf = (p: Plan): string[] =>
  SCENES.flatMap((s) =>
    [false, true].flatMap((late) => {
      const { fault, top, astray } = perform(p, s, late);
      const wrong = [
        ...(!fault || (s.foe && fault === MISS) ? [] : [fault]),
        ...(top > SLACK ? [`上限より1コマに${top.toFixed(1)}m速く動いた`] : []),
        ...(astray > AIMED ? [`敵から${astray.toFixed(0)}度それた向きのまま撃った`] : []),
      ];
      return wrong.map((q) => `${s.name}${late ? "(遅)" : ""}: ${q}`);
    }),
  );
