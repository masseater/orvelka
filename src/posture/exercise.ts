import { Actor } from "#/motion/index.ts";
import {
  ST,
  isBlowOnly,
  meleeOf,
  routeOpen,
  setState,
  type Fighter,
  type Hit,
  type World,
} from "#/sim/index.ts";
import {
  close,
  enter as reach,
  opensAt,
  press,
  ready,
  rig,
  runway,
  struck as strike,
  type Rig,
} from "#/trials/index.ts";
import {
  CARDS,
  HIT_KINDS,
  MACHINES,
  REACTIONS,
  collapses,
  derived,
  isMelee,
  trunk,
  type ActionDef,
  type HitKind,
  type MoveCard,
} from "#/tuning/index.ts";

export type Look = (w: World, f: Fighter, beat: string, n: number, actor: Actor) => void;

const AROUND = ["8", "9", "6", "3", "2", "1", "4", "7"];
const BRACE = 4;
const lasts = (hit: HitKind): number => {
  const r = REACTIONS[hit];
  return r.state === "knock" ? 50 : r.frames + (collapses(hit) ? 40 : 5);
};

const frameByFrame = (script: string): string[] =>
  script.split(" ").flatMap((token) => {
    const [keys, times] = token.split("*") as [string, string?];
    return Array<string>(Number(times ?? 1)).fill(keys);
  });

export function exercise(machine: number, look: Look): void {
  let r: Rig;
  let me: Fighter;
  let foe: Fighter;
  let actor: Actor;
  let n = 0;
  let drill = "";
  let unseen = false;
  const show = (name: string, at: number): void => {
    actor.tick(r.w, me);
    look(r.w, me, name, at, actor);
  };
  const struck = (
    hit: HitKind,
    dx: number,
    dz: number,
    melee: boolean,
    y = 0,
    more?: Partial<Hit>,
  ): void => {
    if (!n) run(drill, [`5*${BRACE}`]);
    strike(r.w, me, foe, hit, dx, dz, melee, y, more);
    show(drill, n++);
  };
  const run = (name: string, scripts: (string | undefined)[], rest = 0): void =>
    r.play(scripts, rest, () => show(name, unseen ? -1 : n++));
  const beat = (
    name: string,
    dist: number,
    script: string | (() => string),
    rest = 24,
    reply?: string,
  ): void => {
    n = 0;
    drill = name;
    r = rig([machine, null, machine === 1 ? 0 : 1, null], { dist });
    [me, foe] = r.w.fighters as [Fighter, Fighter];
    actor = new Actor(me.slot, me);
    foe.hp = 9999;
    run(name, [typeof script === "string" ? script : script(), undefined, reply], rest);
  };
  const until = (
    name: string,
    met: (n: number) => boolean,
    script: (n: number) => string,
  ): void => {
    for (let i = 0; !met(i); i++) {
      if (i > 240) throw new Error(`${name} にならない`);
      run(name, [script(i)]);
    }
  };
  const enter = (
    name: string,
    dist: number,
    c: MoveCard,
    mode: number | undefined,
    met: (n: number) => boolean,
    script: () => string = () => "5",
  ): void => {
    let words: string[] = [];
    unseen = true;
    beat(
      name,
      dist,
      () => {
        words = frameByFrame(reach(me, c));
        return words.shift()!;
      },
      0,
    );
    until(
      name,
      () => me.action === c.def || meleeOf(me) === c.def,
      () => words.shift() ?? "5",
    );
    me.mode = mode ?? me.mode;
    until(name, met, script);
    unseen = false;
  };

  beat("stand", 70, "5*40");
  for (const d of AROUND) beat(`walk ${d}`, 70, `${d}*26`, 14);
  beat("turn", 70, "6*24 4*24 8*20 2*20", 10);
  beat("jump", 70, "C*10", 60);
  beat("rise", 70, "6C*40 6*50", 20);
  for (const d of AROUND) beat(`dash ${d}`, 70, `${d}C ${d} ${d}C ${d}*20`, 34);
  beat("dash turn", 70, "6C 6 6C 6*12 8*14 4*14", 34);
  for (const d of ["8", "6", "2", "4"])
    beat(`step ${d}`, 70, `${d} 5 ${d}*12 5 ${d} 5 ${d}*10`, 40);
  beat("inertia", 70, "8C 8 8C 8*11 5*2 C 8C*8 8*50", 24);
  beat("inertia low", 70, "6C 6 6C 6*13 6C*8 6*40", 24);
  beat("overheat", 70, "6C 6 6C 6C*240", 50);
  beat("guard", 70, "2 8*50", 20);

  const all = [...CARDS.values()].filter((c) => c.machine === machine && c.weapon !== "counter");
  const cards = all.filter((c) => !isMelee(c.def));
  for (const c of cards) {
    const { total, use, blow } = c.def as {
      total: number;
      use?: { at: [number, number] };
      blow?: unknown;
    };
    const near = close(c)
      ? 20
      : blow
        ? 26
        : Math.max(24, Math.min(110, ((use?.at[0] ?? 60) + (use?.at[1] ?? 120)) / 2));
    beat(c.id, near, () => ready(me, c), total + 14);
    if (c.key.endsWith(".side"))
      beat(`${c.id} left`, near, () => ready(me, c).replace("6", "4"), total + 14);
    beat(
      `${c.id} air`,
      near,
      () => {
        for (const f of close(c) ? [me, foe] : [me]) {
          f.y = 40;
          f.grounded = 0;
          setState(f, ST.fall);
        }
        return ready(me, c);
      },
      total + 40,
    );
    if (c.def && "move" in c.def && c.def.move === "free") {
      beat(`${c.id} walk`, near, () => `${ready(me, c).replace("5", "6")} 6*${total}`, 10);
      beat(
        `${c.id} dash`,
        near,
        () => {
          const first = ready(me, c);
          return `6C 6 6C 6*6 ${first} 6*${total}`;
        },
        20,
      );
    }
  }
  for (const c of cards.filter(
    (q) => (q.def as ActionDef).move === "stop" && q.weapon !== "super",
  )) {
    enter(
      `${c.id} struck`,
      close(c) ? 20 : 60,
      c,
      undefined,
      (i) => i >= opensAt("fire", c) - BRACE,
    );
    struck("stagger", 0.6, 0.8, false);
    run(`${c.id} struck`, [`5*${lasts("stagger")}`]);
  }
  for (const [from, when, to, mode] of MACHINES[machine]!.routes) {
    for (const c of cards.filter(
      (q) =>
        (q.key === from || trunk(q.key) === from) &&
        (mode === undefined || q.mode < 0 || q.mode === mode),
    )) {
      for (const key of to.filter((k) => k !== "jump")) {
        const name = `${c.id} > ${key}`;
        enter(name, close(c) ? 20 : 40, c, mode, (i) => i > opensAt(when, c));
        run(name, [key === "step" ? "6 5 6*12" : press(key)], 24);
      }
    }
  }
  beat("melee guarded", 20, "B", 60, "2 8*50");
  if (MACHINES[machine]!.counterBack) beat("counter", 22, "Z", 90, "5*6 B");
  if (MACHINES[machine]!.counterShot)
    for (const d of ["5", "6", "2"]) beat(`bound ${d}`, 60, `Z ${d}*20`, 90, "5 A");
  for (const [k, d] of [
    ["n", "5"],
    ["f", "8"],
    ["s", "6"],
    ["s", "4"],
    ["b", "2"],
  ] as const) {
    beat(`melee ${k}${d}`, 20, `${d}B ${"5*7 B ".repeat(12)}`, 50);
    beat(`melee ${k}${d} miss`, 200, `${d}B`, 90);
  }
  beat("melee d", 60, `8C 8 8C 8*8 8B ${"5*7 B ".repeat(4)}`, 90);
  for (const c of all.filter((q) => derived(q) && isMelee(q.def)))
    beat(c.id, 20, () => `${reach(me, c)} ${"5*7 B ".repeat(12)}`, 60);
  for (const c of all.filter((q) => q.fly && isMelee(q.def)))
    for (const d of [90, 220]) beat(`${c.id} ${d}`, d, () => ready(me, c), 90);

  for (const hit of HIT_KINDS)
    for (const [side, dx, dz] of [
      ["front", 0, 1],
      ["back", 0, -1],
      ["left", 1, 0],
      ["right", -1, 0],
    ] as const) {
      beat(
        `${hit} ${side}`,
        60,
        () => {
          struck(hit, dx, dz, hit !== "kneel");
          return side === "left"
            ? "5*100 C*3"
            : side === "front"
              ? "5*30 6C*4"
              : side === "back"
                ? "5*100 6*3"
                : "5";
        },
        Math.max(lasts(hit), side === "right" ? 90 : 50),
      );
    }
  for (const dz of [1, -1])
    beat(
      `forced ${dz > 0 ? "front" : "back"}`,
      60,
      () => {
        struck("spin", 0, dz, true, 0, { down: 5 });
        return "5";
      },
      110,
    );
  for (const [name, y] of [
    ["low", 0],
    ["high", 20],
  ] as const)
    for (const d of ["5", "8", "6"]) {
      beat(`recover ${name} ${d}`, 60, "5*8", 0);
      struck("knock", 0, 1, false, y);
      run(`recover ${name} ${d}`, [`${d}C ${d}*${y ? 90 : 82}`]);
    }
  for (const d of ["8", "6"])
    beat(
      `wake ${d}`,
      60,
      () => {
        struck("knock", 0, 1, false);
        return `5*96 ${d}*44`;
      },
      0,
    );
  beat("struck guard", 24, "5*4 2 8*46", 30, "5*10 B");
  beat(
    "burst",
    70,
    () => {
      me.ex = 100;
      return "E 5*30 6*20";
    },
    20,
  );
  for (const [from, when, to, mode] of MACHINES[machine]!.routes.filter(
    (q) => q[0].startsWith("melee") && (q[1] === "hit" || q[1] === "last"),
  )) {
    const c = all.find((q) => q.key === (from === "melee" ? "melee.n" : from))!;
    if (!isMelee(c.def) && !isBlowOnly(c.def)) continue;
    const last = when === "last" && isMelee(c.def) ? c.def.stages.length - 1 : 0;
    const near = isMelee(c.def) || c.def.dive ? 20 : 12;
    for (const key of to) {
      const name = `${from} ${when} > ${key}`;
      let blows = 0;
      enter(
        name,
        from === "melee.d" ? 60 : near + runway(c),
        c,
        mode,
        () => me.meleeStage >= last && routeOpen(me, key),
        () => (me.meleeStage < last && ++blows % 8 === 0 ? "5B" : "5"),
      );
      run(name, [key === "jump" ? "C*4" : press(key)], 40);
    }
  }
}
