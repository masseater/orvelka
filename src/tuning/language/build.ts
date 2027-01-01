import { DEG } from "#/math.ts";
import { KIND, type Kind } from "#/tuning/kinds.ts";
import {
  LEVERS,
  SHAPED,
  leaveOf,
  shapesOf,
  spentAt,
  namesOf,
  type ActionDef,
  type AssistSpec,
  type Branch,
  type Fells,
  type MachineSpec,
  type MeleeDef,
  type MeleeStage,
  type MoveKey,
  type Path,
  type PathKind,
  type Phase,
  type Route,
  type ShotSpec,
  type Spawn,
} from "#/tuning/moves.ts";
import { REACTIONS, type HitKind } from "#/tuning/reactions.ts";
import { SYSTEM } from "#/tuning/rules.ts";
import { stopFor, type Beat } from "#/tuning/stops.ts";
import { movesOf } from "./check.ts";
import {
  BLOW,
  BULLET,
  EXTRA_BULLET,
  FORK_BULLET,
  LEAP_BLOW,
  LINKS_FOR,
  MOVING_STAGE,
  PARTS_AFTER,
  RAM_BLOW,
  MAIN_HOLD,
  MAIN_REST,
  ROUTES_BY_KIND,
  ROUTES_FOR_ALL,
  ROUTE_AFTER_ONE_HIT,
  RUN_IN,
  SLOT,
  STAGES_OF,
  STAGE_SPEED,
  STANDING_STAGE,
  STRING_TOTAL,
  SUPER_HIT,
  WORD,
} from "./defaults.ts";
import { AIM_KEYS, BULLET_KEYS, VOLLEY_KEYS } from "./keys.ts";
import type { Rules, Strings, Words } from "./schema.ts";

type V3 = [number, number, number];
type Bag = Readonly<Record<string, any>>;
type Said = readonly [label: string, help?: string];
interface Told {
  id: string;
  gun: V3;
  said: Readonly<Record<string, Said>>;
  forms: readonly string[];
  heft: number;
  kind: Record<"speed" | "stretch" | "track", Readonly<Record<string, number>>>;
  dash: (name: string) => number;
  keyOf: (name: string) => MoveKey;
  callOf: (name: string) => Bag;
}

const IDS: Readonly<Record<string, string>> = {
  spShot: "spshot",
  spMelee: "spmelee",
  chargeShot: "cs",
  chargeMelee: "cm",
  counterBack: "back",
  counterShot: "bound",
};
const FROM = ["n", "s"];
const SWINGS = ["n", "f", "s", "b"],
  STRINGS = new Set([...SWINGS, "d", "fly"]);
const NEAR = 8;
const ONWARD: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over"]);
const idOf = (machine: string, name: string): string =>
  [machine, ...(name === "fly" ? ["fly", "melee"] : name.split(".").map((k) => IDS[k] ?? k))].join(
    ".",
  );
const poseOf = (act: string): string =>
  idOf(act.slice(0, act.indexOf(".")), act.slice(act.indexOf(".") + 1));
const formOf = (m: Told, name: string): number => m.forms.indexOf(name);
const over = (...list: (Bag | undefined)[]): Record<string, any> => {
  const out: Record<string, any> = {};
  for (const o of list) {
    for (const k of o?.["without"] ?? []) delete out[k];
    for (const [k, v] of Object.entries(o ?? {})) if (k !== "without") out[k] = v;
  }
  return out;
};
const pick = (o: Bag, keys: ReadonlySet<string>): [Bag, Bag] => [
  Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k))),
  Object.fromEntries(Object.entries(o).filter(([k]) => !keys.has(k))),
];
const swapped = (o: Bag, keys: readonly string[], make: (v: any) => unknown): Bag => ({
  ...o,
  ...Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, make(o[k])])),
});
const turned = <T extends { bend?: number }>(o: T | undefined): T | undefined =>
  o?.bend === undefined ? o : { ...o, bend: o.bend * DEG };

const paced = (legs: Bag): Bag => swapped(legs, ["veer", "turn"], (v: number) => v * DEG);

const SHOT: ReadonlySet<string> = new Set([...BULLET_KEYS, "child", "leave"]);
const FIRED: ReadonlySet<string> = new Set([...AIM_KEYS, ...VOLLEY_KEYS, ...SHOT]);
const MUTE = { without: ["every"], delay: 9999 };

const roundOf = (m: Told, { shot, ...o }: Bag): ShotSpec => bulletOf(m, shot, o, true);
const childOf = (m: Told, { last, ...o }: Bag): ShotSpec => ({
  ...roundOf(m, o),
  ...(last ? { last: roundOf(m, { ...o, ...last }) } : {}),
});
const phased = (list: readonly Bag[], home: number, speed: number): Phase[] => {
  let from = 1;
  return list.map((p) => {
    const at = from;
    from += p["for"] ?? 0;
    return {
      from: at,
      home: (p["home"] ?? home) * DEG,
      speed: p["speed"] ?? speed,
      ...(p["seek"] ? { seek: true } : {}),
    };
  });
};
function bulletOf(m: Told, word: string, o: Bag, minor: boolean): ShotSpec {
  const [f] = pick(
    over(
      (BULLET as Bag)[word],
      minor ? (EXTRA_BULLET as Bag)[word] : undefined,
      o["relay"] ? MUTE : undefined,
      o,
    ),
    SHOT,
  );
  const { home, tilt, dial, speed, child, leave, relay, phases } = f;
  return {
    ...turned(f),
    home: home * DEG,
    ...(tilt === undefined ? {} : { tilt: tilt * DEG }),
    ...(dial === undefined ? {} : { dial: dial * DEG }),
    ...(relay ? { relay: relay.map((k: string) => idOf(m.id, k)) } : {}),
    ...(child ? { child: childOf(m, child) } : {}),
    ...(leave ? { leave: roundOf(m, leave) } : {}),
    ...(phases ? { phases: phased(phases, home, speed) } : {}),
  } as ShotSpec;
}
function volleyOf(m: Told, word: string, o: Bag, start: number, minor = true): Spawn[] {
  const {
    n = 1,
    gap = 0,
    ways = 1,
    fan = 0,
    row = 0,
    twin,
    swap,
    step = {},
    each = {},
    last,
    ...one
  } = o;
  const {
      from: walk = [0, 0, 0],
      yaw: turn,
      ...grow
    } = step as { from?: V3; yaw?: number } & Record<string, number>,
    hands = twin ? [true, false] : [false],
    all = n * ways * hands.length;
  const out: Spawn[] = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < ways; k++) {
      for (const hand of hands) {
        const own: Bag = Object.fromEntries(
          Object.entries(each as Record<string, unknown[]>).map(([q, v]) => [
            q,
            v[(v.length === all ? out.length : i) % v.length],
          ]),
        );
        const side = hand || (swap && i % 2 === 0) ? -1 : 1,
          mid = ways > 1 ? k - (ways - 1) / 2 : i - (n - 1) / 2;
        const [x, y, z] =
            own["from"] ?? (one["from"] ?? m.gun).map((v: number, a: number) => v + i * walk[a]!),
          yaw = own["yaw"] ?? one["yaw"];
        const f: Bag = {
          ...one,
          ...Object.fromEntries(Object.entries(grow).map(([q, v]) => [q, (one[q] ?? 0) + i * v])),
          ...own,
          from: own["from"] ? [x + mid * row, y, z] : [side * (x + mid * row), y, z],
          ...(own["yaw"] !== undefined
            ? { yaw: yaw + mid * fan }
            : fan || turn || yaw !== undefined
              ? { yaw: side * ((yaw ?? 0) + i * (turn ?? 0) + mid * fan) }
              : {}),
          ...(out.length === all - 1 ? last : undefined),
        };
        const angles = Object.fromEntries(
          ["yaw", "pitch", "nose"].filter((q) => f[q] !== undefined).map((q) => [q, f[q] * DEG]),
        );
        out.push({
          ...(f["over"] === undefined ? {} : { over: f["over"] }),
          at: (f["at"] ?? start) + i * gap,
          from: f["from"],
          ...angles,
          ...(f["place"] ? { place: f["place"] } : {}),
          shot: bulletOf(m, word, f, minor),
        });
      }
    }
  }
  return out;
}
const roundsOf = (m: Told, list: readonly Bag[], start: number): Spawn[] =>
  list.flatMap(({ shot, ...o }) => volleyOf(m, shot, o, start));

const dealt = (b: Bag | undefined): Bag | undefined => {
  const hit: HitKind | undefined = b?.["grip"] ? "hold" : b?.["hit"];
  return hit ? { launch: REACTIONS[hit].launch, ...b, hit } : b;
};
const blowOf = (
  m: Told,
  b: Bag,
  base: Bag,
  fells: Fells = "always",
  beat: Beat = "last",
): MeleeStage => {
  const { arc, end: told, ...rest } = over(dealt(base), dealt(b)),
    several = rest["hits"] > 1,
    many = several && fells !== "never" && fells !== "late",
    end = told && {
      ...(told.dmg ? { stop: stopFor(told.dmg, beat, m.heft) } : {}),
      ...dealt(told),
    };
  return {
    stop: stopFor(rest["dmg"], several ? "many" : beat, m.heft),
    ...rest,
    arc: arc * DEG,
    ...(many
      ? { fells: "never", end: { ...end, fells } }
      : { ...(end ? { end } : {}), ...(fells === "always" ? {} : { fells }) }),
  } as MeleeStage;
};
const FIELD: readonly string[] = ["mine", "fog", "pool"];
const closed = (list: readonly Spawn[]): Spawn[] =>
  list.map(({ shot, ...q }) => {
    const share = { ...SUPER_HIT, fells: FIELD.includes(shot.kind) ? "never" : "must" } as const;
    const { child } = shot;
    const last = child?.last && { last: { ...child.last, ...share } };
    return {
      ...q,
      shot: child ? { ...shot, child: { ...child, ...share, ...last } } : { ...shot, ...share },
    };
  });
const assistOf = (
  m: Told,
  { fire, shot, blow, with: led, act, draw, twin, from, ...c }: Bag,
  start: number,
): AssistSpec[] => {
  const spawns = roundsOf(m, fire ?? [], start),
    opens =
      c["style"] === "rush" && fire
        ? Math.max(...spawns.map((s) => s.at)) + SYSTEM.assist.lower
        : 0;
  return (twin ? [[-from[0], from[1], from[2]], from] : [from]).map(
    (at) =>
      ({
        ...turned(c),
        from: at,
        act: poseOf(act),
        ...(draw ? { draw: poseOf(draw) } : {}),
        ...(opens ? { opens } : {}),
        ...(led ? { with: led.map((k: string) => idOf(m.id, k)) } : {}),
        ...(fire ? { spawns } : {}),
        ...(shot ? { shot: roundOf(m, shot) } : {}),
        ...(blow ? { blow: blowOf(m, blow, BLOW, "always", "first") } : {}),
      }) as AssistSpec,
  );
};
const leapOf = ({
  rise,
  up,
  hold = 0,
  fall,
  gather = fall,
  along: [off, top, down],
  toward = "enemy",
  gap,
  bounce,
  blow,
  ...o
}: Bag): Bag => {
  const high = rise * SYSTEM.body.height,
    start = up + hold + 1;
  const far =
    (up * (off + top)) / 2 +
    hold * top +
    (gather * top + ((down - top) * (gather + 1)) / 2) +
    (fall - gather) * down;
  return {
    start,
    total: start + 2 + SYSTEM.landing.overheat,
    ...over(
      { use: { for: "enter", at: [0, Math.round(far + (gap ?? SYSTEM.dive.gap))], weight: 1 } },
      o,
    ),
    without: o["without"],
    glide: { from: 1, to: up, speed: off, toward, lift: (2 * high) / up },
    dive: {
      from: start,
      over: top,
      speed: down,
      sink: high / (fall - (gather - 1) / 2),
      gather,
      ...(gap === undefined ? {} : { gap }),
      ...(bounce === undefined ? {} : { bounce }),
    },
    blow: { ...LEAP_BLOW, ...blow },
  };
};
export function actionOf(
  m: Told,
  { _tag, ...written }: Bag,
  name: string,
  slot: string,
  feed?: string,
): ActionDef {
  const own = _tag === "pounce" ? leapOf(written) : written,
    group = slot.split(".")[0]!,
    fires = _tag in BULLET;
  const [shot, { start, total, ...deed }] = pick(own, fires ? FIRED : new Set());
  const {
    ammo,
    glide,
    dive,
    arc,
    aimUp,
    aimDown,
    aimTurn,
    blow,
    join,
    assist = join && m.callOf(join),
    fire = [],
    fore,
    side,
    back,
    barrier,
    mode,
    feed: from,
    ...rest
  } = over((SLOT as Bag)[group], (WORD as Bag)[_tag], { ...deed, without: own["without"] });
  const spawns = [
    ...(fires
      ? volleyOf(
          m,
          _tag,
          { ...(group === "fork" ? FORK_BULLET : {}), ...shot, without: own["without"] },
          start,
          false,
        )
      : []),
    ...roundsOf(m, fire, start),
  ];
  const main = group === "main" || name === "fly.main",
    spent = spentAt({ start, spawns } as ActionDef),
    long = main ? Math.max(total, spent + MAIN_HOLD) : total;
  const lever = Object.fromEntries(
    Object.entries({ fore, side, back })
      .filter(([, v]) => v)
      .map(([k, v]) => [k, actionOf(m, v, `${name}.${k}`, `${slot}.${k}`)]),
  );
  const [label, help = ""] = m.said[name]!,
    crown = slot === "super",
    struck = _tag === "ram" ? RAM_BLOW : BLOW,
    charging = dive || glide?.toward === "enemy";
  return {
    id: idOf(m.id, name),
    label,
    help,
    green: charging ? "keep" : "turn",
    ...rest,
    start,
    total: long,
    ...(main ? { rest: Math.max(0, spent + MAIN_REST - long) } : {}),
    ...(ammo
      ? {
          ammo: {
            mode: slot === "main" ? "each" : "all",
            ...ammo,
            ...(ammo.regain
              ? {
                  regain: Object.fromEntries(
                    Object.entries(ammo.regain).map(([k, n]) => [m.keyOf(k), n]),
                  ),
                }
              : {}),
          },
        }
      : {}),
    ...(from ? { feed: idOf(m.id, from) } : !ammo && feed ? { feed } : {}),
    ...(glide ? { glide: turned(glide) } : {}),
    ...(dive ? { dive: { over: dive.speed, gather: 1, ...dive } } : {}),
    ...(arc === undefined ? {} : { arc: arc * DEG }),
    ...(aimUp === undefined ? {} : { aimUp: aimUp * DEG }),
    ...(aimDown === undefined ? {} : { aimDown: aimDown * DEG }),
    ...(aimTurn === undefined ? {} : { aimTurn: aimTurn * DEG }),
    ...(mode ? { mode: swapped(mode, ["set", "wind", "release"], (v) => formOf(m, v)) } : {}),
    ...(barrier
      ? { barrier: { ...barrier, ...(barrier.split ? { split: roundOf(m, barrier.split) } : {}) } }
      : {}),
    ...(blow
      ? {
          blow: crown
            ? blowOf(m, { ...blow, ...SUPER_HIT }, { ...struck, start }, "must")
            : blowOf(m, blow, { ...struck, start }),
        }
      : {}),
    ...(join ? { join: true } : {}),
    ...(assist ? { assist: assistOf(m, assist, start) } : {}),
    ...(spawns.length ? { spawns: crown ? closed(spawns) : spawns } : {}),
    ...(crown && spawns.length
      ? { armor: { from: 1, to: Math.max(...spawns.map(({ at }) => at)) } }
      : {}),
    ...(Object.keys(lever).length ? { lever } : {}),
  } as ActionDef;
}

const pathOf = ({
  way,
  spot = [0, NEAR, 0],
  leave,
  exit,
  by = leave,
  speed,
  via = [],
  spin,
}: Bag): Path => {
  const [turn, out, up] = spot;
  const glide =
    speed === undefined
      ? []
      : [
          [9, turn, out - 9 * speed, up],
          [24, turn, out - 14 * speed, up],
        ];
  return {
    way,
    keys: [[0, ...spot], ...glide, ...via, ...(exit ? [[by, ...exit]] : [])].sort(
      (a, b) => a[0] - b[0],
    ) as Path["keys"][number][],
    ...(spin ? { spin } : {}),
  };
};
const stageOf = (
  m: Told,
  { way, spot, exit, by, speed, via, spin, fire, ...s }: Bag,
  base: Bag,
  beat: Beat,
  fells?: Fells,
): MeleeStage => {
  const blow = blowOf(m, s, base, fells, beat);
  return {
    ...blow,
    ...(way
      ? {
          path: pathOf({ way, spot, exit, by, speed, via, spin, leave: blow.leave ?? blow.active }),
        }
      : {}),
    ...(fire ? { spawns: roundsOf(m, fire, 0) } : {}),
  };
};
const linking = (s: MeleeStage): MeleeStage => ({
  ...s,
  total: Math.max(s.total, s.start + leaveOf(s) + LINKS_FOR),
});
const parting = (s: MeleeStage): MeleeStage =>
  s.path && ONWARD.has(s.path.way) ? { ...s, leave: Math.max(leaveOf(s), PARTS_AFTER) } : s;
const per = (total: number, hits = 1): number => Math.ceil((total / hits) * 100 - 1e-6) / 100;
function stagesOf(
  m: Told,
  type: Bag,
  rows: readonly Bag[],
  auto: boolean,
  name: string,
): MeleeStage[] {
  const end = rows.length - 1,
    mids = Math.max(1, end - 1),
    close = end ? type["last"] : over(type["last"], type["only"]);
  let left: number = STRING_TOTAL.down;
  return rows.map((s, i) => {
    const last = i === end,
      mid = i > 0 && !last,
      part = (last ? undefined : mid ? type["mid"] : type["first"]) ?? close,
      beat = last ? "last" : auto ? "rapid" : mid ? "middle" : "first",
      base = over(dealt(STANDING_STAGE), s["way"] && !last ? MOVING_STAGE : dealt(part));
    if (name === "super")
      return stageOf(m, s, { ...base, ...SUPER_HIT }, beat, last ? "must" : "never");
    const down = mid
        ? Math.min(part.down, STRING_TOTAL.middle.down / mids)
        : last && i
          ? Math.max(STRING_TOTAL.lastDownAtLeast, left)
          : part.down,
      corr = mid ? Math.min(part.corr, STRING_TOTAL.middle.corr / mids) : part.corr;
    const hits = s["hits"] ?? base["hits"],
      made = stageOf(
        m,
        s,
        auto ? base : { ...base, down: per(down, hits), corr: per(corr, hits) },
        beat,
        last ? undefined : STRINGS.has(name) && !i ? "late" : "never",
      );
    left -= made.down * ((made.hits ?? 1) - 1) + (made.end?.down ?? made.down);
    return last ? parting(made) : linking(made);
  });
}
function swingOf(m: Told, { _tag, stages, ...own }: Bag, name: string): MeleeDef {
  const type = (STAGES_OF as Bag)[_tag],
    [label, help] = m.said[name]!;
  const rows = (stages as Bag[]).flatMap(({ times = 1, ...s }) =>
    Array.from({ length: times }, () => s),
  );
  const {
    bend,
    around: [aside, fade],
    stretch = m.kind.stretch[name] ?? 0,
    track = Math.min(stretch, m.kind.track[name] ?? stretch),
    ...o
  } = over(
    RUN_IN,
    { speed: m.kind.speed[name] ?? m.kind.speed["n"] },
    type.swing,
    name === "super" ? { green: SLOT.super.green } : undefined,
    own,
  );
  const made = stagesOf(m, type, rows, o["auto"] === true, name);
  const { start, path } = made[0]!,
    [at, , far] = path?.keys[0] ?? [];
  const [strike, coast] =
    path?.way === "through" && at === 0 ? [far, start + 0.5] : [o["hold"], start / 2 + 1];
  return {
    id: idOf(m.id, name),
    label,
    ...(help ? { help } : {}),
    ...o,
    stretch,
    track,
    strike,
    coast,
    pace: Math.max(STAGE_SPEED.atLeast, STAGE_SPEED.timesDash * m.dash(name)),
    bend: bend * DEG,
    around: [aside * DEG, fade],
    stages: made,
  } as unknown as MeleeDef;
}
const moveOf = (m: Told, o: Bag, name: string, slot: string): ActionDef | MeleeDef =>
  o["stages"] ? swingOf(m, o, name) : actionOf(m, o, name, slot);

type Row = NonNullable<Rules["routes"]>[number];
const once = (o: Bag = {}): boolean =>
  o["stages"]
    ? (o["stages"] as Bag[]).reduce((n, { times = 1 }) => n + times, 0) === 1
    : o["_tag"] === "pounce" || o["blow"] !== undefined;
const linked = (own: readonly Row[], kind: Kind): Row[] => {
  const pairs = (rows: readonly Row[]): Set<string> =>
    new Set(rows.flatMap(([from, , to]) => to.map((k) => `${from} ${k}`)));
  const whole = (from: string, when: unknown): boolean =>
    own.some(
      ([f, w, to, form]) => f === from && w === when && form === undefined && to.includes("melee"),
    );
  const shared = [...ROUTES_FOR_ALL, ...ROUTES_BY_KIND[kind]].map(([from, when, to]): Row => [
      from,
      when,
      to.filter((k) => k !== "b" || !whole(from, when)),
    ]),
    common = pairs(shared),
    told = pairs(own),
    always = pairs(own.filter(([, , , form]) => form === undefined));
  const less = ([from, when, to, ...form]: Row, but: ReadonlySet<string>): Row => [
    from,
    when,
    to.filter((k) => !but.has(`${from} ${k}`)),
    ...form,
  ];
  const shut = ([from, when, to, ...form]: Row): Row => [
    from,
    when,
    to.filter(
      (k) => !common.has(`${from} ${k}`) || (SWINGS.includes(k) && common.has(`${from} melee`)),
    ),
    ...form,
  ];
  return [
    ...shared.map((r) => less(r, r[1] === "last" ? always : told)),
    ...own.map((r) => (r[1] === "never" ? shut(r) : r)),
  ].filter(([, , to]) => to.length);
};

export function machine(
  id: string,
  rules: Rules,
  s: Strings,
  { _tag: _w, moves: said, modes: called, morph: craft, rally: again, ...text }: Words,
): MachineSpec {
  const {
    _tag: _r,
    kind,
    lock = KIND[kind].lock,
    gun,
    legs,
    cpu,
    modes,
    main,
    sub,
    spShot,
    spMelee,
    chargeShot,
    chargeMelee,
    super: last,
    counterBack,
    counterShot,
    morph,
    routes = [],
    rates,
    branches,
    rally,
    ...rest
  } = rules;
  const arms = { main, sub, spShot, spMelee };
  const formed = (slot: string, told: Bag): ActionDef[] => {
    const list = shapesOf<Bag>(told),
      names = Object.keys(list).map((form) => (form === "base" ? slot : `${slot}.${form}`));
    return Object.values(list).map((o, i) =>
      actionOf(m, o, names[i]!, slot, i ? idOf(id, names[0]!) : undefined),
    );
  };
  const forks: Readonly<Record<string, Bag>> = { ...s.branches, ...branches };
  const keyOf = (name: string): MoveKey => {
    const b = forks[name];
    if (b)
      return `${b["to"].stages ? "melee" : keyOf(b["from"]?.[0] ?? FROM[0]).split(".")[0]}.${name}` as MoveKey;
    return (STRINGS.has(name) ? `melee.${name}` : name) as MoveKey;
  };
  const callOf = (name: string): Bag => {
    const {
      from: [right, up, ahead],
      ...call
    } = movesOf({ rules, strings: s }).find((k) => k.name === name)!.word["assist"];
    return { ...call, from: [-right, up, ahead] };
  };
  const m: Told = {
      id,
      gun: [...gun],
      said,
      forms: Object.keys(modes),
      heft: s.heft ?? 1,
      kind: KIND[kind],
      keyOf,
      callOf,
      dash: (name) => (name === "fly" ? morph!.burst : legs.dash),
    },
    made = (o: Bag, name: string, slot = name): ActionDef => actionOf(m, o, name, slot);
  const branch = ([name, { to, also = [], ...row }]: [string, Bag]): Branch[] => {
    const move = moveOf(m, to, name, "fork");
    return [row, ...also.map((q: Bag) => ({ ...row, ...q }))].map(
      ({ from = FROM, ...q }) =>
        ({
          from: from.map(keyOf),
          ...swapped(q, ["mode"], (v) => formOf(m, v)),
          to: move,
        }) as unknown as Branch,
    );
  };
  const flown = ({
    main: a,
    sub: b,
    spShot: c,
    spMelee: d,
    turn,
    ...own
  }: Bag): MachineSpec["morph"] => {
    const arms = Object.fromEntries(
      Object.entries({ main: a, sub: b, spShot: c, spMelee: d })
        .filter(([, o]) => o)
        .map(([k, o]) => [k, made(o, `fly.${k}`, "fly")]),
    );
    return {
      name: craft!,
      ...own,
      turn: turn * DEG,
      arms: { ...arms, ...(s.fly ? { melee: moveOf(m, s.fly, "fly", "fly") } : {}) },
    } as MachineSpec["morph"];
  };
  const inRowRoutes = Object.entries(arms).flatMap(([slot, told]) =>
    Object.entries(shapesOf<Bag>(told)).flatMap(([form, o], _i, all) =>
      o["inRow"]
        ? [[slot, "fire", [slot], ...(all.length > 1 ? [form] : [])] as unknown as Row]
        : [],
    ),
  );
  const table = linked([...routes, ...inRowRoutes], kind).map(
    ([from, when, to, form]) =>
      [
        keyOf(from),
        when,
        to.map(keyOf),
        ...(form === undefined ? [] : [formOf(m, form)]),
      ] as unknown as Route,
  );
  const blows = [
    ...Object.entries({ f: s.f, b: s.b, d: s.d, fly: s.fly, counter: counterBack }),
    ...Object.entries(forks).map(([k, b]) => [k, b["to"]] as const),
    ...Object.entries(arms).flatMap(([k, told]) =>
      Object.values(shapesOf<Bag>(told)).flatMap((o) => [
        [k, o] as const,
        ...LEVERS.map((way) => [`${k}.${way}`, o[way]] as const),
      ]),
    ),
  ].flatMap(([k, o]) => (once(o) ? [k] : []));
  const lone = [...new Set(blows)].flatMap((k): Route[] => {
    const key = keyOf(k),
      known = (to: string): boolean =>
        table.some(
          ([from, when, list, form]) =>
            form === undefined &&
            when !== "last" &&
            namesOf(key).includes(from) &&
            (list as readonly string[]).includes(to),
        ) ||
        Object.values(forks).some(
          (b) =>
            b["press"] === to && [b, ...(b["also"] ?? [])].some((q: Bag) => q["from"]?.includes(k)),
        );
    const barred = routes.flatMap(([from, when, to]) =>
        when === "never" && [k, ...namesOf(key)].includes(from) ? to.map(keyOf) : [],
      ),
      open = SWINGS.map(keyOf).filter((q) => !barred.includes(q));
    const to = ROUTE_AFTER_ONE_HIT[1]
      .filter((q) => !known(q))
      .flatMap((q) => (q === "melee" && open.length < SWINGS.length ? open : [q]));
    return to.length ? [[key, ROUTE_AFTER_ONE_HIT[0], to]] : [];
  });
  const { range, ...style } = cpu,
    { crawler = false, treads = false, ...feet } = legs;
  const shapes = Object.entries(modes).map(([k, { legs: own, ...q }]) => ({
    name: called[k]!,
    ...q,
    ...(own ? { legs: paced(own) } : {}),
  }));
  return {
    id,
    kind,
    lock,
    ...rest,
    ...text,
    character: { ...text.character, range, style },
    dashes: shapes[0]!.dashes,
    modes: shapes,
    legs: paced(feet),
    crawler,
    treads,
    routes: [...table, ...lone],
    ...(rates ? { rates: rates.map(([a, b, rate]) => [keyOf(a), keyOf(b), rate]) } : {}),
    branches: Object.entries(forks).flatMap(branch),
    actions: {
      ...Object.fromEntries(SHAPED.map((slot) => [slot, formed(slot, arms[slot])])),
      chargeShot: made(chargeShot, "chargeShot"),
      ...(chargeMelee ? { chargeMelee: made(chargeMelee, "chargeMelee") } : {}),
      super: moveOf(m, last, "super", "super"),
    },
    melee: {
      n: swingOf(m, s.n, "n"),
      f: swingOf(m, s.f, "f"),
      s: swingOf(m, s.s, "s"),
      b: moveOf(m, s.b, "b", "b"),
      d: swingOf(m, s.d, "d"),
    },
    ...(rally ? { rally: { hp: rally, label: again![0], text: again![1] } } : {}),
    ...(morph ? { morph: flown(morph) } : {}),
    ...(counterBack ? { counterBack: made(counterBack, "counterBack", "counter") } : {}),
    ...(counterShot ? { counterShot: made(counterShot, "counterShot", "counter") } : {}),
  } as unknown as MachineSpec;
}
