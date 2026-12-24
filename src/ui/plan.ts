import { type ActionDef, type Branch, CARDS, MACHINES, type MachineSpec, type Magazine, type MeleeDef, type MoveCard, type MoveKey, actionsOf, derived, formAfter, isMelee, trunk } from "../tuning.ts";
import { type Arm, type Exit, type Link, armsOf, cutBars, kinsOf, opensAt } from "./links.ts";
import { PUSH, WAY } from "./panels.ts";

export const PRESS: Record<string, string> = { ...PUSH, chargeShot: "溜A", chargeMelee: "溜B", step: "ステップ", jump: "ジャンプ", morph: "変形", super: "A+B+C" };
const LEAN: Record<string, string> = { ...WAY, f: WAY.fore, s: WAY.side, b: WAY.back, d: "ダッシュ" };
const COUNT = "一二三四五六七八九十";

export const GOALS: readonly { exit: Exit; name: string }[] = [{ exit: "leave", name: "ハナレル" }, { exit: "enter", name: "キリコム" }, { exit: "fall", name: "オチル" }];

export const SIZE = { wide: 1260, tall: 600, sign: 98, label: 136, fire: 540, edge: 862, port: 930, chip: 28, ceiling: 24, body: 30, name: 20, note: 16, code: 17 } as const;
const HEAD = 30;
const FRAME = 4.2;
const SHRINK = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];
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

export interface Mark {
  x: number;
  y: number;
  text: string;
}

export interface Track {
  arm: Arm;
  y: number;
  from: number;
  to: number;
  chips: readonly Chip[];
  marks: readonly Mark[];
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
  pitch: number;
  tracks: readonly Track[];
  blocks: readonly Block[];
}

export const wide = (s: string): number => [...s.replace(/<[^>]+>/g, "")].reduce((n, c) => n + (c === " " ? 0.36 : c < "\u2000" ? 0.64 : 1), 0);
export const strong = (text: string): string => `<tspan class="how">${text}</tspan>`;
const seconds = (frames: number): string => String(Math.round(frames / 6) / 10);
const forms = (m: MachineSpec, list: readonly number[]): string => list.map((i) => m.modes[i]!.name).join("・");
const hand = (b: Branch): string => `${b.lever ? WAY[b.lever] : ""}${PUSH[b.press]}`;
export const pressOf = (l: Link): string => (l.fork ? `${hand(l.fork)} ${l.fork.to.label}` : button(l.to));

function button(key: string): string {
  const [base, lever] = key.split(".") as [string, string?];
  return `${lever ? (LEAN[lever] ?? "") : ""}${PRESS[base]}`;
}
export const callOf = ({ fork, key }: Pick<Arm, "fork" | "key">): string => (fork ? hand(fork) : button(key));

function formsIn(m: MachineSpec, a: Arm, { modes, until }: Link): string {
  if (modes.length === a.modes.length) return "";
  const def = a.cards[0]!.def as ActionDef;
  const after = a.cards.length > 1 || until < def.start ? a.modes : a.modes.map((mode) => formAfter(def, mode));
  return forms(m, new Set(after).size < after.length ? modes : modes.map((mode) => after[a.modes.indexOf(mode)]!));
}

function hitsIn(machine: number, { stages, from }: Branch): string {
  const strings = [...CARDS.values()].filter((c) => c.machine === machine && from.includes(c.key as MoveKey)).map((c) => (isMelee(c.def) ? c.def.stages.length : 0));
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
  ].filter(Boolean).join(" ");
}

function chipOf(machine: number, a: Arm, link: Link): Chip {
  const [terms, text] = [termsOf(machine, a, link), pressOf(link)];
  return { link, terms, text, x: 0, y: 0, w: (wide(terms) + (terms ? 0.4 : 0) + wide(text)) * SIZE.code + 14, k: 1 };
}

const LAST: readonly (Exit | null)[] = [null, "fall", "leave", "enter"];
const byExit = (a: Chip, b: Chip): number => LAST.indexOf(a.link.exit) - LAST.indexOf(b.link.exit);
const span = (c: Chip): number => c.w + GAP + (c.link.exit === "enter" ? TIP : 0);
const total = (list: readonly Chip[]): number => list.reduce((n, c) => n + span(c), -GAP);
const fit = (room: number, size: (k: number) => number): number => SHRINK.find((k) => size(k) <= room) ?? SHRINK.at(-1)!;
const sized = (list: readonly Chip[], k: number): Chip[] => list.map((c) => ({ ...c, k, w: c.w * k }));
const late = (l: Link): string => (typeof l.when === "number" ? `${l.when}Fから` : l.when === "hit" ? "当てて" : "");
const shotAt = (l: Link): string => (l.when === "last" ? "撃ち切って" : late(l));
const swungAt = (l: Link): string => (l.when === "start" ? "出してすぐ" : l.when === "fire" ? "振ってから" : l.when === "last" ? "振り切って" : late(l));

function lay(list: readonly Chip[], left: number, y: number): Chip[] {
  let x = left;
  return list.map((c) => {
    const at = { ...c, x, y };
    x += span(c);
    return at;
  });
}

function barred(machine: number, bars: readonly MoveCard[]): string[] {
  const open = [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && !c.def.noDash && !bars.includes(c));
  const whole = (c: MoveCard): boolean => !open.some((k) => trunk(k.key) === trunk(c.key));
  return [...new Set(bars.map((c) => (whole(c) ? PRESS[trunk(c.key)]! : derived(c) ? c.def.label : button(c.key))))];
}

function anywhere(machine: number, c: MoveCard): string {
  const bars = cutBars(c);
  return bars ? `${bars.length ? `${barred(machine, bars).join("、")}以外の` : ""}どの技からも` : "";
}

const returns = ({ mode, reload }: Magazine): string => (mode === "land" ? "着地で全部" : `${mode === "hand" ? "押すと" : ""}${seconds(reload)}秒で${mode === "each" ? "1発" : "全部"}`);

function supply(machine: number, a: Arm, arms: readonly Arm[]): string {
  const c = a.cards[0]!;
  const { ammo } = c.def as ActionDef;
  const lender = actionsOf(MACHINES[machine]!)[c.slot];
  const owner = lender?.ammo && lender.id !== c.id && arms.find((x) => x.cards.some((k) => k.id === lender.id));
  const stock = ammo ? `${ammo.max}発 ${returns(ammo)}` : owner ? `${button(owner.key)}と共用` : "";
  return [stock, anywhere(machine, c)].filter(Boolean).join("　");
}

function shift(m: MachineSpec, { cards }: Arm): string {
  if (cards.length < 2) return "";
  return cards.length > 2 ? cards.slice(1).map((c) => m.modes[c.mode]!.name).join(" ") : `${m.modes[cards[1]!.mode]!.name} ${strong(cards[1]!.def.label)}`;
}

function paceOf(arms: readonly Arm[]): number {
  return Math.min(FRAME, ...arms.flatMap(({ cards }) => {
    const def = cards[0]!.def as ActionDef;
    const fire = opensAt(def, "fire");
    return [(SIZE.fire - SIZE.label - 200) / fire, (SIZE.edge - 6 - SIZE.fire) / (def.total - fire)];
  }));
}

function trackOf(machine: number, a: Arm, arms: readonly Arm[], y: number, pace: number): Track {
  const m = MACHINES[machine]!;
  const def = a.cards[0]!.def as ActionDef;
  const fire = opensAt(def, "fire");
  const from = SIZE.fire - fire * pace;
  const only = a.modes.length < m.modes.length ? forms(m, a.modes) : "";
  const notes = [supply(machine, a, arms), shift(m, a)].filter(Boolean);
  const name = wide(def.label) * SIZE.name + (only ? wide(only) * SIZE.note + 24 : 0);
  const all = a.links.map((l) => chipOf(machine, a, l)).sort(byExit);
  const early = all.filter((c) => c.link.when === "start");
  const near = sized(early, fit(from - 22 - SIZE.label - Math.max(name, ...notes.map((t) => wide(t) * SIZE.note)), (k) => total(sized(early, k))));
  const chips = lay(near, from - total(near) - 10, y);
  const marks: Mark[] = [];
  const rest = [...Map.groupBy(all.filter((c) => !early.includes(c)), (c) => shotAt(c.link))].sort((p, q) => opensAt(def, p[1][0]!.link.when) - opensAt(def, q[1][0]!.link.when));
  const widthOf = (text: string, group: readonly Chip[], k: number): number => Math.max(total(sized(group, k)), wide(text) * SIZE.note) + GAP;
  const far = fit(SIZE.edge - SIZE.fire - 10, (k) => rest.reduce((n, [text, group]) => n + widthOf(text, group, k), -GAP));
  let x = SIZE.fire + 10;
  for (const [text, group] of rest) {
    if (text) marks.push({ x, y: y - (group.some((c) => c.link.exit === "leave") ? 20 + TIP : 20), text });
    chips.push(...lay(sized(group, far), x, y));
    x += widthOf(text, group, far);
  }
  const one = notes.join("　");
  const room = Math.min(from, chips[0]?.x ?? from) - SIZE.label - 12;
  return { arm: a, y, from, to: SIZE.fire + (def.total - fire) * pace, chips, marks, only, notes: one && wide(one) * SIZE.note <= room ? [one] : notes, name };
}

type Piece = Chip | Word;
interface Line {
  left: number;
  apart: number;
  list: Piece[];
}
const isChip = (p: Piece | undefined): p is Chip => p !== undefined && "link" in p;
const word = (text: string, big = false, least = 0): Word => ({ text, big, x: 0, y: 0, w: Math.max(least, wide(text) * (big ? SIZE.name : SIZE.note)) });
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
  return [...wrap([word(morph.name, true)], room), ...wrap(Object.entries(morph.arms).map(([k, d]) => word(`${strong(PRESS[k]!)} ${d.label}`, false, 152)), room)];
}

function named({ def, key, fork }: Pick<Arm, "key" | "fork"> & { def: ActionDef | MeleeDef }): string {
  const count = isMelee(def) ? def.stages.length : 1;
  const label = count < 2 || def.label.endsWith("段") ? def.label : `${def.label} ${COUNT[count - 1]}段`;
  const lean = fork ? "" : LEAN[key.split(".")[1]!];
  return lean ? `${strong(lean)} ${label}` : label;
}

function enterOf(machine: number, room: number): Line[] {
  const { kins, shared } = kinsOf(machine);
  let said = "";
  const follow = (names: readonly Word[], a: Arm, links: readonly Link[]): Line[] => {
    const chips: Piece[] = [];
    for (const [text, group] of Map.groupBy(links, swungAt)) {
      if (text !== said) chips.push(word(text));
      said = text;
      chips.push(...group.map((l) => chipOf(machine, a, l.exit === "enter" ? { ...l, exit: null } : l)));
    }
    const one = wrap([...names, ...chips], room);
    return one.length < 2 ? one : [...wrap(names, room), ...wrap(chips, room, isChip(chips[0]) || !chips[0] ? 0 : step(chips[0]))];
  };
  const groups = kins.map(({ strings, links }, k) => follow(strings.map((a, i) => word(named({ ...a, def: a.cards[0]!.def }), !k && !i)), strings[0]!, links));
  if (shared.length) groups.push(follow([word("どの格闘からも")], kins[0]!.strings[0]!, shared));
  return groups.flatMap(([first, ...rest], i) => [{ ...first!, apart: i ? APART : 0 }, ...rest]);
}

function fallOf(machine: number, room: number): Line[] {
  const { move, id } = MACHINES[machine]!.actions.chargeShot;
  if (move !== "free") return [];
  const [text, link] = [PRESS["chargeShot"]!, { to: "chargeShot", when: "start", until: Infinity, modes: [], exit: "fall", into: [], fork: null } as const];
  return wrap([word(anywhere(machine, CARDS.get(id)!)), { link, terms: "", text, x: 0, y: 0, w: wide(text) * SIZE.code + 14, k: 1 }], room);
}

function blocksOf(machine: number): Block[] {
  const drawn = (k: number): Block[] => {
    const room = (SIZE.wide - SIZE.port) / k;
    const lines = { leave: () => leaveOf(MACHINES[machine]!, room), enter: () => enterOf(machine, room), fall: () => fallOf(machine, room) };
    return GOALS.map((g) => {
      const body = set(lines[g.exit]());
      return { ...g, ...body, y: 0, k, tall: body.tall ? SIZE.body + body.tall * k : SIZE.ceiling };
    });
  };
  const used = (list: readonly Block[]): number => list.reduce((n, b) => n + b.tall + SIZE.ceiling, 0);
  const list = drawn(fit(SIZE.tall - HEAD - 2 * APART, (k) => used(drawn(k))));
  const spare = (SIZE.tall - HEAD - used(list)) / (list.length - 1);
  let top = HEAD;
  return list.map((b) => {
    const at = { ...b, y: top + SIZE.ceiling };
    top += b.tall + SIZE.ceiling + spare;
    return at;
  });
}

export function planOf(machine: number): Plan {
  const arms = armsOf(machine);
  const pitch = (SIZE.tall - HEAD) / arms.length;
  const pace = paceOf(arms);
  return { pitch, tracks: arms.map((a, i) => trackOf(machine, a, arms, HEAD + pitch * (i + 0.5), pace)), blocks: blocksOf(machine) };
}
