import {
  BTN,
  ST,
  applyHit,
  cloneWorld,
  createWorld,
  packPad,
  setState,
  stepWorld,
  type Fighter,
  type Hit,
  type MatchSetup,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  REACTIONS,
  SYSTEM,
  derived,
  isMelee,
  trunk,
  type ActionDef,
  type BurstId,
  type HitKind,
  type MoveCard,
  type When,
} from "#/tuning/index.ts";

const DIRS: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
  "1": [-1, -1],
  "2": [0, -1],
  "3": [1, -1],
  "4": [-1, 0],
  "5": [0, 0],
  "6": [1, 0],
  "7": [-1, 1],
  "8": [0, 1],
  "9": [1, 1],
};
const KEYS: Record<string, number> = {
  A: BTN.shot,
  B: BTN.melee,
  C: BTN.jump,
  D: BTN.search,
  S: BTN.sub,
  X: BTN.spShot,
  Z: BTN.spMelee,
  E: BTN.burst,
  O: BTN.order,
};

export function parse(script: string): number[] {
  const out: number[] = [];
  for (const token of script.trim().split(/\s+/)) {
    const [head, count] = token.split("*");
    let dir: [-1 | 0 | 1, -1 | 0 | 1] = [0, 0];
    let btn = 0;
    for (const c of head!) {
      if (DIRS[c]) dir = DIRS[c]!;
      else btn |= KEYS[c] ?? 0;
    }
    const word = packPad({ x: dir[0], y: dir[1], btn });
    for (let i = 0; i < Number(count ?? 1); i++) out.push(word);
  }
  return out;
}

const BUTTON: Record<string, string> = {
  main: "A",
  sub: "S",
  spShot: "X",
  spMelee: "Z",
  melee: "B",
  super: "E",
};
export const LEAN: Record<string, string> = {
  fore: "8",
  side: "6",
  back: "2",
  n: "5",
  f: "8",
  s: "6",
  b: "2",
  fly: "8",
};
export const SOAR = "5C*3 8C 5C 8C*9 8*5";

export const press = (key: string): string => {
  const [head, lean] = key.split(".");
  return `${lean ? LEAN[lean] : "5"}${BUTTON[head!]}`;
};

export const sourceOf = (c: MoveCard): MoveCard | undefined => {
  const b = derived(c) ? c.forks[0]! : undefined;
  return (
    b &&
    [...CARDS.values()].find(
      (q) =>
        q.machine === c.machine &&
        q.key === b.from[0] &&
        (q.mode < 0 || b.mode === undefined || q.mode === b.mode),
    )
  );
};
export const close = (c: MoveCard): boolean =>
  trunk(c.key) === "melee" || isMelee(c.def) || (derived(c) && close(sourceOf(c)!));

export function ready(f: Fighter, c: MoveCard): string {
  const need = MACHINES[c.machine]!.charge;
  f.ammo = f.ammo.map(() => 9);
  if (c.mode >= 0) f.mode = c.mode;
  if (!isMelee(c.def) && c.def.mode?.release) f.mode = c.def.mode.release - 1;
  const source = sourceOf(c);
  if (source)
    return `${ready(f, source)} 5*5 ${LEAN[c.forks[0]!.lever ?? "n"]}${BUTTON[c.forks[0]!.press]}`;
  if (c.fly) return `${SOAR} ${press(c.key)}`;
  if (c.key === "melee.d") return "8C 8 8C 8*8 8B";
  if (c.weapon === "super") {
    f.burstLeft = 900;
    f.superUsed = 0;
  }
  if (c.weapon === "chargeShot") f.input.shotHold = need.shot;
  if (c.weapon === "chargeMelee") f.input.meleeHold = need.melee;
  return c.weapon === "chargeShot" ? "A 5" : c.weapon === "chargeMelee" ? "B 5" : press(c.key);
}

export function enter(f: Fighter, c: MoveCard): string {
  const words = ready(f, c);
  const last = words.split(" ").at(-1)!;
  const held = /^\d/.exec(last)?.[0] ?? "5";
  return derived(c) ? `${words}${` ${held}*6 ${last}`.repeat(5)}` : words;
}

const FACING: Record<string, string> = {
  "1": "3",
  "3": "1",
  "4": "6",
  "6": "4",
  "7": "9",
  "9": "7",
};
export const mirrored = (script: string): string =>
  script.replace(/(?<=^|\s)[1-9]/g, (key) => FACING[key] ?? key);

export function opensAt(when: When, c: MoveCard): number {
  const a = c.def as ActionDef;
  if (typeof when === "number") return when;
  if (when === "start") return 1;
  return when === "last"
    ? Math.max(a.start, ...(a.spawns ?? []).map((s) => s.at))
    : (a.spawns?.[0]?.at ?? a.start);
}

export const setupOf = (seed: number): MatchSetup => ({
  stage: seed % 3,
  seed,
  slots: [0, 1, 2, 3].map((i) => ({
    machine: (seed * 7 + i * 3 + (seed >> i)) % MACHINES.length,
    burst: ((seed + i) % 4) as BurstId,
  })),
});

export function struck(
  w: World,
  me: Fighter,
  foe: Fighter,
  hit: HitKind,
  dx: number,
  dz: number,
  melee: boolean,
  y = 0,
  more: Partial<Hit> = {},
): void {
  const [push, lift] = REACTIONS[hit].launch;
  if (y) {
    Object.assign(me, { y, grounded: 0 });
    setState(me, ST.fall);
  }
  applyHit(w, {
    victim: me,
    attacker: foe,
    dmg: 1,
    corr: 0,
    down: 0,
    hit,
    stop: SYSTEM.react.stop.base,
    flinch: 1,
    slow: 0,
    fromX: me.x - dx * 20,
    fromZ: me.z - dz * 20,
    above: false,
    dirX: dx,
    dirZ: dz,
    push,
    lift,
    melee,
    rate: 1,
    remote: false,
    source: "",
    shot: 0,
    x: me.x,
    y: 9,
    z: me.z,
    ...more,
  });
}

export interface Rig {
  w: World;
  log: (SimEvent & { f: number })[];
  step: (words: readonly number[]) => void;
  play: (scripts: (string | undefined)[], extra?: number, watch?: (w: World) => void) => void;
}

function wrapRig(w: World, log: Rig["log"] = []): Rig {
  const step = (words: readonly number[]): void => {
    if (w.over) throw new Error("試合が終わったあとも動かし続けている");
    stepWorld(w, words);
    for (const e of w.events) log.push({ ...e, f: w.frame });
  };
  return {
    w,
    log,
    step,
    play(scripts, extra = 0, watch) {
      const words = scripts.map((s) => (s ? parse(s) : []));
      const n = Math.max(0, ...words.map((x) => x.length)) + extra;
      for (let i = 0; i < n; i++) {
        step(words.map((x) => x[i] ?? packPad({ x: 0, y: 0, btn: 0 })));
        watch?.(w);
      }
    },
  };
}

export function cloneRig(r: Rig): Rig {
  return wrapRig(cloneWorld(r.w), r.log.slice());
}

export function rig(
  machines: (number | null)[],
  o: { stage?: number; dist?: number; burst?: BurstId; training?: boolean } = {},
): Rig {
  const w = createWorld({
    stage: o.stage ?? 0,
    seed: 1,
    training: o.training ?? false,
    slots: machines.map((m) => (m === null ? null : { machine: m, burst: o.burst ?? 0 })),
  });
  w.stage = { ...w.stage, solids: [], half: 900 };
  const d = o.dist ?? 100;
  for (const f of w.fighters) {
    f.x = f.slot % 2 ? 60 : 0;
    f.z = f.team === 0 ? d / 2 : -d / 2;
    f.y = 0;
    f.yaw = f.team === 0 ? Math.PI : 0;
  }
  return wrapRig(w);
}

export function until(r: Rig, done: () => boolean): void {
  for (let i = 0; i < 300 && !done(); i++) r.play([], 1);
  if (!done()) throw new Error("300コマ待っても起きない");
}

export function runway(c: MoveCard): number {
  if (!c.fly) return 0;
  const r = rig([c.machine, null, 0, null], { dist: 400 });
  r.play([SOAR]);
  return 200 - r.w.fighters[0]!.z;
}
