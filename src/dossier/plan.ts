import {
  armsOf,
  cutBars,
  kinsOf,
  opensAt,
  strikesAt,
  type Arm,
  type Exit,
  type Link,
} from "#/links.ts";
import { PUSH, WAY } from "#/menu/index.ts";
import {
  CARDS,
  MACHINES,
  actionsOf,
  derived,
  formAfter,
  isMelee,
  trunk,
  type ActionDef,
  type Branch,
  type MachineSpec,
  type Magazine,
  type MeleeDef,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";

export const PRESS: Record<string, string> = {
  ...PUSH,
  chargeShot: "溜A",
  chargeMelee: "溜B",
  step: "ステップ",
  jump: "ジャンプ",
  morph: "変形",
  super: "A+B+C",
};
const LEAN: Record<string, string> = {
  ...WAY,
  f: WAY.fore,
  s: WAY.side,
  b: WAY.back,
  d: "ダッシュ",
};
const COUNT = "一二三四五六七八九十";

export const GOALS: readonly { exit: Exit; name: string }[] = [
  { exit: "leave", name: "ハナレル" },
  { exit: "enter", name: "キリコム" },
  { exit: "fall", name: "オチル" },
];

export const SIZE = {
  wide: 1260,
  tall: 600,
  sign: 98,
  label: 136,
  fire: 540,
  edge: 862,
  port: 930,
  chip: 28,
  ceiling: 24,
  body: 30,
  name: 20,
  note: 16,
  code: 17,
} as const;
const HEAD = 30;
const FRAME = 4.2;
const SHRINK = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];
const LEAST = 0.85;
const GAP = 6;
const SPACE = 16;
const APART = 9;
export const TIP = 7;

export interface Chip {
  link: Link;
  terms: string;
  text: string;
  x: number;
  y: number;
  w: number;
  k: number;
}

export interface Word {
  text: string;
  big: boolean;
  x: number;
  y: number;
  w: number;
}

interface Timing {
  x: number;
  y: number;
  text: string;
  of: readonly Chip[];
}

export interface Track {
  arm: Arm;
  top: number;
  y: number;
  tall: number;
  bend: number;
  from: number;
  to: number;
  chips: readonly Chip[];
  timings: readonly Timing[];
  only: string;
  notes: readonly string[];
  name: number;
}

interface Body {
  tall: number;
  words: readonly Word[];
  chips: readonly Chip[];
}

export interface Block extends Body {
  exit: Exit;
  name: string;
  y: number;
  k: number;
}

export interface Plan {
  k: number;
  fire: number;
  tracks: readonly Track[];
  blocks: readonly Block[];
}

export const wide = (s: string): number =>
  Array.from(s.replace(/<[^>]+>/g, "")).reduce(
    (n, c) => n + (c === " " ? 0.36 : c < "\u2000" ? 0.64 : 1),
    0,
  );
const DUE = wide("00F") * SIZE.note + GAP * 2;
export const strong = (text: string): string => `<tspan class="how">${text}</tspan>`;
const seconds = (frames: number): string => String(Math.round(frames / 6) / 10);
const forms = (m: MachineSpec, list: readonly number[]): string =>
  list.map((i) => m.modes[i]!.name).join("・");
const hand = (b: Branch): string => `${b.lever ? WAY[b.lever] : ""}${PUSH[b.press]}`;
export const pressOf = (l: Link): string =>
  l.fork ? `${hand(l.fork)} ${l.fork.to.label}` : button(l.to);

function button(key: string): string {
  const [base, lever] = key.split(".") as [string, string?];
  return `${lever ? (LEAN[lever] ?? "") : ""}${PRESS[base]}`;
}
export const callOf = ({ fork, key }: Pick<Arm, "fork" | "key">): string =>
  fork ? hand(fork) : button(key);

function formsIn(m: MachineSpec, a: Arm, { modes, until }: Link): string {
  if (modes.length === a.modes.length) return "";
  const def = a.cards[0]!.def as ActionDef;
  const after =
    a.cards.length > 1 || until < def.start ? a.modes : a.modes.map((mode) => formAfter(def, mode));
  return forms(
    m,
    new Set(after).size < after.length ? modes : modes.map((mode) => after[a.modes.indexOf(mode)]!),
  );
}

function hitsIn(machine: number, { stages, from }: Branch): string {
  const strings = [...CARDS.values()]
    .filter((c) => c.machine === machine && from.includes(c.key as MoveKey))
    .map((c) => (isMelee(c.def) ? c.def.stages.length : 0));
  const early = Array.from({ length: Math.max(...strings) - 1 }, (_, i) => i + 1);
  return stages && early.some((n) => !stages.includes(n)) ? `${stages.join("・")}段目` : "";
}

export function termsOf(machine: number, a: Arm, link: Link): string {
  const { fork, until } = link;
  return [
    formsIn(MACHINES[machine]!, a, link),
    fork?.burst ? "覚醒中" : "",
    fork ? hitsIn(machine, fork) : "",
    until === Infinity ? "" : `${until}Fまで`,
  ]
    .filter(Boolean)
    .join(" ");
}

const callsOf = (a: Arm, link: Link): string =>
  !link.fork && link.to === "melee" && link.when !== "last" && a.cards[0]!.weapon === "melee"
    ? "別の格闘"
    : pressOf(link);
function chipOf(machine: number, a: Arm, link: Link, text = callsOf(a, link)): Chip {
  const terms = termsOf(machine, a, link);
  return {
    link,
    terms,
    text,
    x: 0,
    y: 0,
    w: (wide(terms) + (terms ? 0.4 : 0) + wide(text)) * SIZE.code + 14,
    k: 1,
  };
}

const LAST: readonly (Exit | null)[] = [null, "fall", "leave", "enter"];
const byExit = (a: Chip, b: Chip): number => LAST.indexOf(a.link.exit) - LAST.indexOf(b.link.exit);
const span = (c: Chip): number => c.w + GAP + (c.link.exit === "enter" ? TIP : 0);
const total = (list: readonly Chip[]): number => list.reduce((n, c) => n + span(c), -GAP);
const fit = (room: number, size: (k: number) => number): number =>
  SHRINK.find((k) => size(k) <= room) ?? SHRINK.at(-1)!;
const sized = (list: readonly Chip[], k: number): Chip[] =>
  list.map((c) => ({ ...c, k, w: c.w * k }));
const late = (l: Link): string =>
  typeof l.when === "number" ? `${l.when}Fから` : l.when === "hit" ? "当てて" : "";
const shotAt = (def: ActionDef, l: Link): string =>
  l.when === "last"
    ? "撃ち切って"
    : l.when === "fire" && def.opens !== undefined
      ? `${def.opens}Fから`
      : late(l);
const swungAt = (l: Link): string =>
  l.when === "start"
    ? "出してすぐ"
    : l.when === "fire"
      ? "振ってから"
      : l.when === "last"
        ? "締めで"
        : late(l);

function lay(list: readonly Chip[], left: number, y: number): Chip[] {
  let x = left;
  return list.map((c) => {
    const at = { ...c, x, y };
    x += span(c);
    return at;
  });
}

function barred(machine: number, bars: readonly MoveCard[]): string[] {
  const open = [...CARDS.values()].filter(
    (c) => c.machine === machine && !c.fly && !c.def.noDash && !bars.includes(c),
  );
  const whole = (c: MoveCard): boolean => !open.some((k) => trunk(k.key) === trunk(c.key));
  return [
    ...new Set(
      bars.map((c) => (whole(c) ? PRESS[trunk(c.key)]! : derived(c) ? c.def.label : button(c.key))),
    ),
  ];
}

function anywhere(machine: number, c: MoveCard): string {
  const bars = cutBars(c);
  return bars
    ? `${bars.length ? `${barred(machine, bars).join("、")}以外の` : ""}どの技からも`
    : "";
}

const returns = ({ mode, reload }: Magazine): string =>
  mode === "land"
    ? "着地で全部"
    : `${mode === "hand" ? "押すと" : ""}${seconds(reload)}秒で${mode === "each" ? "1発" : "全部"}`;

function supply(machine: number, a: Arm, arms: readonly Arm[]): string {
  const c = a.cards[0]!;
  const { ammo, inRow } = c.def as ActionDef;
  const lender = actionsOf(MACHINES[machine]!)[c.slot];
  const owner =
    lender?.ammo && lender.id !== c.id && arms.find((x) => x.cards.some((k) => k.id === lender.id));
  const stock = ammo ? `${ammo.max}発 ${returns(ammo)}` : owner ? `${button(owner.key)}と共用` : "";
  return [stock, inRow ? `${inRow}連射` : "", anywhere(machine, c)].filter(Boolean).join("　");
}

function shift(m: MachineSpec, { cards }: Arm): string {
  if (cards.length < 2) return "";
  return cards.length > 2
    ? cards
        .slice(1)
        .map((c) => m.modes[c.mode]!.name)
        .join(" ")
    : `${m.modes[cards[1]!.mode]!.name} ${strong(cards[1]!.def.label)}`;
}

const CLEAR = 22;
const SLOWEST = 1;
const startsIn = (machine: number, a: Arm): Chip[] =>
  a.links
    .filter((l) => l.when === "start")
    .map((l) => chipOf(machine, a, l))
    .sort(byExit);

function headOf(
  machine: number,
  a: Arm,
  arms: readonly Arm[],
): Pick<Track, "only" | "notes" | "name"> & { until: number } {
  const m = MACHINES[machine]!;
  const only = a.modes.length < m.modes.length ? forms(m, a.modes) : "";
  const notes = [supply(machine, a, arms), shift(m, a)].filter(Boolean);
  const name = wide(a.cards[0]!.def.label) * SIZE.name + (only ? wide(only) * SIZE.note + 24 : 0);
  return {
    only,
    notes,
    name,
    until: SIZE.label + Math.max(name, ...notes.map((t) => wide(t) * SIZE.note)) + CLEAR,
  };
}

interface Frame {
  fire: number;
  edge: number;
}

function paceOf(machine: number, arms: readonly Arm[], { fire, edge }: Frame): number {
  return Math.max(
    SLOWEST,
    Math.min(
      FRAME,
      ...arms.flatMap((a) => {
        const def = a.cards[0]!.def as ActionDef;
        const wind = strikesAt(def);
        const early = startsIn(machine, a);
        const { name, until } = headOf(machine, a, arms);
        const taken = early.length ? until + total(sized(early, LEAST)) : SIZE.label + name + CLEAR;
        return [
          (fire - Math.max(SIZE.label + 200, taken)) / wind,
          (edge - 6 - fire) / (def.total - wind),
        ];
      }),
    ),
  );
}

function trackOf(
  machine: number,
  a: Arm,
  arms: readonly Arm[],
  pace: number,
  { fire, edge }: Frame,
): Track {
  const def = a.cards[0]!.def as ActionDef;
  const wind = strikesAt(def);
  const from = fire - wind * pace;
  const { until, ...head } = headOf(machine, a, arms);
  const early = startsIn(machine, a);
  const near = sized(
    early,
    fit(from - until, (k) => total(sized(early, k))),
  );
  const chips = lay(near, from - total(near) - 10, 0);
  const timings: Timing[] = [];
  const all = a.links
    .filter((l) => l.when !== "start")
    .map((l) => chipOf(machine, a, l))
    .sort(byExit);
  const rest = [...Map.groupBy(all, (c) => shotAt(def, c.link))].sort(
    (p, q) => opensAt(def, p[1][0]!.link.when) - opensAt(def, q[1][0]!.link.when),
  );
  const lead = (text: string): number => (text ? wide(text) * SIZE.note + GAP : 0);
  const above = (text: string, group: readonly Chip[], k: number): number =>
    Math.max(total(sized(group, k)) + GAP, lead(text));
  const inline = (text: string, group: readonly Chip[], k: number): number =>
    lead(text) + total(sized(group, k)) + GAP * 2;
  const scaleOf = (size: typeof above): number =>
    fit(edge - DUE - fire - 10, (k) =>
      rest.reduce((n, [text, group]) => n + size(text, group, k), -GAP),
    );
  const beside = scaleOf(inline) * SIZE.edge >= LEAST * edge;
  const widthOf = beside ? inline : above;
  const far = scaleOf(widthOf);
  const leaves = (list: readonly Chip[]): boolean => list.some((c) => c.link.exit === "leave");
  let x = fire + 10;
  for (const [text, group] of rest) {
    if (text)
      timings.push({
        x,
        y: beside ? 6 : leaves([...chips, ...group]) ? -22 - TIP : -20,
        text,
        of: group,
      });
    chips.push(...lay(sized(group, far), beside ? x + lead(text) : x, 0));
    x += widthOf(text, group, far);
  }
  const one = head.notes.join("　");
  const room = Math.min(from, chips[0]?.x ?? from) - SIZE.label - 12;
  return {
    arm: a,
    top: 0,
    y: 0,
    tall: 0,
    bend: 0,
    from,
    to: fire + (def.total - wind) * pace,
    chips,
    timings,
    ...head,
    notes: one && wide(one) * SIZE.note <= room ? [one] : head.notes,
  };
}

export function timingsOn(
  { arm, y, bend, chips, timings }: Track,
  exit: Exit | null,
  edge: number,
): readonly Timing[] {
  if (!exit) return timings;
  const def = arm.cards[0]!.def as ActionDef;
  const of = chips.filter((c) => c.link.exit === exit);
  const at = Math.min(...of.map((c) => opensAt(def, c.link.when)));
  const text = `${at}F`;
  return at && at < Infinity
    ? [
        ...timings,
        {
          x: edge - wide(text) * SIZE.note - GAP,
          y: y + 6 + (exit === "leave" ? -bend : exit === "fall" ? bend : 0),
          text,
          of,
        },
      ]
    : timings;
}

type Piece = Chip | Word;
interface Line {
  left: number;
  apart: number;
  list: Piece[];
}
const isChip = (p: Piece | undefined): p is Chip => p !== undefined && "link" in p;
const word = (text: string, big = false, least = 0): Word => ({
  text,
  big,
  x: 0,
  y: 0,
  w: Math.max(least, wide(text) * (big ? SIZE.name : SIZE.note)),
});
const step = (p: Piece, next?: Piece): number => p.w + (isChip(p) && isChip(next) ? GAP : SPACE);

function wrap(list: readonly Piece[], room: number, hang = 0): Line[] {
  const lines: Line[] = [];
  let x = Infinity;
  list.forEach((p, i) => {
    const next = list[i + 1];
    if (x + (!isChip(p) && isChip(next) ? step(p) + next.w : p.w) > room) {
      x = lines.length ? hang : 0;
      lines.push({ left: x, apart: 0, list: [] });
    }
    lines.at(-1)!.list.push(p);
    x += step(p, next);
  });
  return lines;
}

function set(lines: readonly Line[]): Body {
  const words: Word[] = [];
  const chips: Chip[] = [];
  let [y, half] = [0, 0];
  for (const { left, apart, list } of lines) {
    const own = list.some(isChip) ? 17 : 12;
    y += half + own + apart;
    half = own;
    let x = left;
    list.forEach((p, i) => {
      if (isChip(p)) chips.push({ ...p, x, y });
      else words.push({ ...p, x, y: y + (p.big ? 7 : 6) });
      x += step(p, list[i + 1]);
    });
  }
  return { tall: y + half, words, chips };
}

function leaveOf({ morph }: MachineSpec, room: number): Line[] {
  if (!morph) return [];
  return [
    ...wrap([word(morph.name, true)], room),
    ...wrap(
      Object.entries(morph.arms).map(([k, d]) =>
        word(`${strong(PRESS[k]!)} ${d.label}`, false, 152),
      ),
      room,
    ),
  ];
}

function named({
  def,
  key,
  fork,
}: Pick<Arm, "key" | "fork"> & { def: ActionDef | MeleeDef }): string {
  const count = isMelee(def) ? def.stages.length : 1;
  const label =
    count < 2 || def.label.endsWith("段") ? def.label : `${def.label} ${COUNT[count - 1]}段`;
  const lean = fork ? "" : LEAN[key.split(".")[1]!];
  return lean ? `${strong(lean)} ${label}` : label;
}

const GUNS: readonly string[] = ["main", "sub", "spShot", "spMelee"];
const ripens = ({ when }: Link): number =>
  when === "start" ? 0 : when === "hit" ? 2 : when === "last" ? 3 : 1;

function enterOf(machine: number, room: number): Line[] {
  const { kins, shared } = kinsOf(machine);
  let said = "";
  const follow = (names: readonly Word[], a: Arm, links: readonly Link[]): Line[] => {
    const chips: Piece[] = [];
    const open = new Set<string>();
    for (const [text, group] of Map.groupBy(
      links.toSorted((p, q) => ripens(p) - ripens(q)),
      swungAt,
    )) {
      if (text !== said) chips.push(word(text));
      said = text;
      const guns = group.filter((l) => GUNS.includes(l.to));
      guns.forEach((l) => open.add(l.to));
      const all = guns.length > 1 && open.size === GUNS.length;
      if (all)
        chips.push(
          chipOf(machine, a, { ...guns[0]!, into: guns.flatMap((l) => l.into) }, "全武装"),
        );
      chips.push(
        ...(all ? group.filter((l) => !guns.includes(l)) : group).map((l) =>
          chipOf(machine, a, l.exit === "enter" ? { ...l, exit: null } : l),
        ),
      );
    }
    const one = wrap([...names, ...chips], room);
    return one.length < 2
      ? one
      : [
          ...wrap(names, room),
          ...wrap(chips, room, isChip(chips[0]) || !chips[0] ? 0 : step(chips[0])),
        ];
  };
  const groups = kins.map(({ strings, links }, k) =>
    follow(
      strings.map((a, i) => word(named({ ...a, def: a.cards[0]!.def }), !k && !i)),
      strings[0]!,
      links,
    ),
  );
  if (shared.length) groups.push(follow([word("どの格闘からも")], kins[0]!.strings[0]!, shared));
  return groups.flatMap(([first, ...rest], i) => [{ ...first!, apart: i ? APART : 0 }, ...rest]);
}

function fallOf(machine: number, room: number): Line[] {
  const { move, id } = MACHINES[machine]!.actions.chargeShot;
  if (move !== "free") return [];
  const [text, link] = [
    PRESS["chargeShot"]!,
    {
      to: "chargeShot",
      when: "start",
      until: Infinity,
      modes: [],
      exit: "fall",
      into: [],
      fork: null,
    } as const,
  ];
  return wrap(
    [
      word(anywhere(machine, CARDS.get(id)!)),
      { link, terms: "", text, x: 0, y: 0, w: wide(text) * SIZE.code + 14, k: 1 },
    ],
    room,
  );
}

function blocksOf(machine: number): Block[] {
  const drawn = (k: number): Block[] => {
    const room = (SIZE.wide - SIZE.port) / k;
    const lines = {
      leave: () => leaveOf(MACHINES[machine]!, room),
      enter: () => enterOf(machine, room),
      fall: () => fallOf(machine, room),
    };
    return GOALS.map((g) => {
      const body = set(lines[g.exit]());
      return { ...g, ...body, y: 0, k, tall: body.tall ? SIZE.body + body.tall * k : SIZE.ceiling };
    });
  };
  const used = (list: readonly Block[]): number =>
    list.reduce((n, b) => n + b.tall + SIZE.ceiling, 0);
  const list = drawn(fit(SIZE.tall - HEAD - 2 * APART, (k) => used(drawn(k))));
  const spare = (SIZE.tall - HEAD - used(list)) / (list.length - 1);
  let top = HEAD;
  return list.map((b) => {
    const at = { ...b, y: top + SIZE.ceiling };
    top += b.tall + SIZE.ceiling + spare;
    return at;
  });
}

const AIR = 5;
const LOW = 6;
const CURL = SIZE.chip / 2 + TIP + 1;
interface Part {
  x: number;
  r: number;
  up: number;
  down: number;
}
const endOf = ({ x, text }: Timing): number => x + wide(text) * SIZE.note;
const leavesAt = ({ chips }: Track): number =>
  Math.min(...chips.filter((c) => c.link.exit === "leave").map((c) => c.x + c.w / 2));
function partsOf({ notes, name, chips, timings, from }: Track): Part[] {
  const curls = (exit: Exit): number =>
    chips.some((c) => c.link.exit === exit) ? CURL : SIZE.chip / 2;
  return [
    {
      x: SIZE.label,
      r: SIZE.label + Math.max(name, ...notes.map((t) => wide(t) * SIZE.note)),
      up: 10 + notes.length * 12,
      down: 10 + notes.length * 9,
    },
    {
      x: Math.min(from, ...chips.map((c) => c.x)),
      r: Infinity,
      up: Math.max(curls("leave"), ...timings.map((q) => 12 - q.y)),
      down: curls("fall"),
    },
  ];
}
const apart = (a: readonly Part[], b: readonly Part[]): number =>
  AIR + Math.max(...a.flatMap((p) => b.map((q) => (p.r > q.x && q.r > p.x ? p.down + q.up : 0))));
const rise = (list: readonly Part[]): number => Math.max(...list.map((p) => p.up));
const sink = (list: readonly Part[]): number => LOW + Math.max(...list.map((p) => p.down));
const needOf = (list: readonly Part[][]): number =>
  list
    .slice(1)
    .reduce((n, p, i) => n + apart(list[i]!, p), AIR + rise(list[0]!) + sink(list.at(-1)!));

function rowsOf(list: readonly Track[], head: number, room: number): Track[] {
  const parts = list.map(partsOf);
  const even = room / list.length;
  const loose =
    Math.max(rise(parts[0]!), sink(parts.at(-1)!)) <= even / 2 &&
    parts.every((p, i) => !i || apart(parts[i - 1]!, p) <= even);
  const clear = Math.min(
    ...parts.slice(1).flatMap((p, i) => [even - p[1]!.up, even - parts[i]![1]!.down]),
  );
  const bend = loose ? Math.max(CURL, Math.min(even / 2 - 7, clear - LOW, 34)) : CURL;
  const spare = (room - needOf(parts)) / list.length;
  let y = head + (loose ? even / 2 : rise(parts[0]!) + (AIR + spare) / 2);
  const ys = list.map(
    (_, i) => (y += i ? (loose ? even : apart(parts[i - 1]!, parts[i]!) + spare) : 0),
  );
  const cut = (i: number): number =>
    i < 0 ? head : i + 1 < ys.length ? (ys[i]! + ys[i + 1]!) / 2 : head + room;
  return list.map((t, i) => ({
    ...t,
    top: cut(i - 1),
    y: ys[i]!,
    tall: cut(i) - cut(i - 1),
    bend: t.timings.some((q) => q.y < 0 && leavesAt(t) < endOf(q)) ? CURL : bend,
    chips: t.chips.map((c) => ({ ...c, y: ys[i]! })),
    timings: t.timings.map((q) => ({ ...q, y: ys[i]! + q.y })),
  }));
}

const AXES = [SIZE.fire, 560, 580, 520, 500, 480, 460];
const SCALES = Array.from({ length: 31 }, (_, i) => 1 - i / 100);

export function planOf(machine: number): Plan {
  const arms = armsOf(machine);
  const room = SIZE.tall - HEAD;
  const draw = (axis: number, k: number) => {
    const frame = { fire: axis / k, edge: SIZE.edge / k };
    const pace = paceOf(machine, arms, frame);
    const list = arms.map((a) => trackOf(machine, a, arms, pace, frame));
    return {
      k,
      fire: frame.fire,
      list,
      high: needOf(list.map(partsOf)) * k,
      chip: Math.min(1, ...list.flatMap((t) => t.chips.map((c) => c.k))) * k,
    };
  };
  const drafts = AXES.map((axis) =>
    draw(axis, SCALES.find((k) => draw(axis, k).high <= room) ?? SCALES.at(-1)!),
  );
  const clear = drafts.filter((d) => d.chip >= LEAST);
  const best =
    clear.find((d) => d.list.every((t) => t.timings.every((q) => q.y > 0))) ??
    clear[0] ??
    drafts.reduce((p, q) => (q.chip > p.chip ? q : p));
  const { k, fire, list } = best;
  return { k, fire, tracks: rowsOf(list, HEAD / k, room / k), blocks: blocksOf(machine) };
}
