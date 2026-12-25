import { DUTY, ST, spec, type Fighter, type World } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  actionsOf,
  isMelee,
  variantsOf,
  type ActionDef,
  type Lever,
  type MachineSpec,
} from "#/tuning/index.ts";
import { UPRIGHT } from "./told.ts";

const KEYS = ["main", "sub", "spShot", "spMelee", "chargeShot", "chargeMelee"] as const;
export type Key = (typeof KEYS)[number];

export interface Tab {
  act: ActionDef;
  slot: number;
  lever?: Lever;
  mode?: number;
  fly?: boolean;
}
export interface Line {
  key: Key;
  act: ActionDef;
  slot: number;
  levers: readonly Lever[];
  tabs: readonly Tab[];
  kin: ReadonlySet<string>;
}
export interface Load {
  count: number;
  max: number;
  part: number;
  each: boolean;
  hand?: "asks" | "fills";
}
export interface Span {
  left: number;
  total: number;
  n: number;
}
export interface Item {
  line: Line;
  load: Load | null;
  tabs: readonly { tab: Tab; load: Load }[];
  hold: number;
  out: Span | null;
  ready: boolean;
}

const PLACED = new Set(["mine", "wall", "drone", "fog", "pool"]);
const STAYS = 60;
const WIDE_STYLES = new Set(["guard", "follow"]);

const held = (m: MachineSpec, key: Key): readonly (ActionDef | undefined)[] => {
  const a: ActionDef | readonly ActionDef[] | undefined = m.actions[key];
  return Array.isArray(a) ? (a as readonly ActionDef[]) : [a as ActionDef | undefined];
};

const slotOf = (a: ActionDef): number => (a.ammo || a.feed ? CARDS.get(a.id)!.slot : -1);

function build(machine: number, mode: number, fly: boolean): readonly Line[] {
  const m = MACHINES[machine]!;
  const lines = KEYS.flatMap((key) => {
    const forms = held(m, key);
    const wing = m.morph?.arms[key as keyof typeof m.morph.arms] as ActionDef | undefined;
    const base = forms[mode] ?? forms[0];
    const act = (fly && wing) || base;
    if (!act || !base) return [];
    const tabs: Tab[] = [];
    const levers: Lever[] = [];
    const add = (t: Tab): void => {
      if (t.act.ammo && t.slot !== slotOf(act) && !tabs.some((q) => q.slot === t.slot))
        tabs.push(t);
    };
    for (const [lever, v] of variantsOf(act)) {
      if (v.ammo) add({ act: v, slot: slotOf(v), lever });
      else levers.push(lever);
    }
    if (fly && wing)
      for (const v of [base, ...variantsOf(base).map(([, r]) => r)])
        add({ act: v, slot: slotOf(v), fly: false });
    forms.forEach((q, i) => {
      if (q && q !== base)
        for (const v of [q, ...variantsOf(q).map(([, r]) => r)])
          add({ act: v, slot: slotOf(v), mode: i });
    });
    if (!fly && wing) add({ act: wing, slot: slotOf(wing), fly: true });
    const own = new Set(forms.flatMap((q) => (q ? [q.id] : [])));
    const slots = new Set([slotOf(act), ...tabs.map((t) => t.slot)].filter((s) => s >= 0));
    const kin = new Set(
      [...CARDS.values()]
        .filter(
          (c) => c.machine === machine && !isMelee(c.def) && (own.has(c.base) || slots.has(c.slot)),
        )
        .map((c) => c.id),
    );
    return [{ key, act, slot: slotOf(act), levers, tabs, kin }];
  });
  for (const b of m.branches) {
    if (fly || isMelee(b.to) || !b.to.ammo) continue;
    const at = lines.find((l) => l.key === b.press) ?? lines[0]!;
    if (!lines.some((l) => l.tabs.some((t) => t.act === b.to)))
      at.tabs.push({ act: b.to, slot: slotOf(b.to) });
  }
  return lines;
}

const BUILT = new Map<string, readonly Line[]>();
export function linesOf(machine: number, mode: number, fly = false): readonly Line[] {
  const id = `${machine}:${mode}:${fly}`;
  const had = BUILT.get(id);
  if (had) return had;
  const lines = build(machine, mode, fly);
  BUILT.set(id, lines);
  return lines;
}

const loadOf = (f: Fighter, slot: number): Load => {
  const { max, reload, mode } = actionsOf(spec(f))[slot]!.ammo!;
  const count = f.ammo[slot] ?? 0;
  const load: Load = {
    count,
    max,
    part: count >= max ? 1 : Math.min(1, (f.reload[slot] ?? 0) / reload),
    each: mode === "each" || mode === "land",
  };
  return mode === "hand" && count < 1
    ? { ...load, hand: f.loading === slot + 1 ? "fills" : "asks" }
    : load;
};

function outside(w: World, f: Fighter, kin: ReadonlySet<string>): Span | null {
  const spans: [number, number][] = [];
  for (const q of w.assists) {
    if (q.owner !== f.slot || q.state === "go" || !kin.has(q.source)) continue;
    const spent =
      q.state === "come"
        ? 0
        : WIDE_STYLES.has(q.spec.style)
          ? q.stateFrame
          : q.phase === DUTY.blow
            ? q.spec.stay
            : q.phase === DUTY.open
              ? 0
              : q.motionFrame;
    spans.push([Math.max(0, q.spec.stay - spent), q.spec.stay]);
  }
  if (!spans.length)
    for (const s of w.shots)
      if (
        s.owner === f.slot &&
        !s.dead &&
        s.spec.life >= STAYS &&
        PLACED.has(s.spec.kind) &&
        kin.has(s.source)
      )
        spans.push([Math.max(0, s.spec.life - s.age), s.spec.life]);
  if (!spans.length) return null;
  const [left, total] = spans.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { left, total, n: spans.length };
}

const timed = (f: Fighter, { kin }: Line): Span | null => {
  const q = [...kin]
    .map((id) => (CARDS.get(id)!.def as ActionDef).mode)
    .find((mode) => mode?.frames && f.mode === (mode.set ?? mode.release));
  return q && f.modeLeft > 0
    ? { left: f.modeLeft, total: q.frames! * (q.release ? q.release - 1 : 1), n: 1 }
    : null;
};

export function stockOf(w: World, f: Fighter): Item[] {
  const need = spec(f).charge;
  return linesOf(f.machine, f.mode, f.state === ST.morph).map((line) => {
    const { key, act, slot } = line;
    const load = slot >= 0 ? loadOf(f, slot) : null;
    const hold =
      key === "chargeShot"
        ? f.input.shotHold / need.shot
        : key === "chargeMelee"
          ? f.input.meleeHold / need.melee
          : 0;
    const ready = load
      ? load.count > 0
      : !act.mode?.release || (f.mode > 0 && f.mode !== act.mode.release);
    return {
      line,
      load,
      tabs: line.tabs.map((tab) => ({ tab, load: loadOf(f, tab.slot) })),
      hold: Math.min(1, hold),
      out: timed(f, line) ?? outside(w, f, line.kin),
      ready,
    };
  });
}

export interface Form {
  name: string;
  on: boolean;
  boat?: true;
}
const wound = (m: MachineSpec): number =>
  Math.max(0, ...KEYS.flatMap((key) => held(m, key).map((a) => a?.mode?.wind ?? 0)));

export const formsOf = (f: Fighter): Form[] => {
  const m = spec(f);
  const top = wound(m);
  const modes = m.modes
    .map((q, i): Form => ({
      name: q.name,
      on: i === f.mode || (i > 0 && i < f.mode && f.mode <= top),
    }))
    .slice(top ? 1 : 0);
  if (!m.morph) return modes.length > 1 ? modes : [];
  const fly = f.state === ST.morph;
  return [
    ...(modes.length > 1 ? modes : [{ name: UPRIGHT, on: !fly }]),
    { name: m.morph.name, on: fly, boat: true },
  ];
};
