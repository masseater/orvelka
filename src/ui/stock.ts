import { ST, type Fighter, type World, actionsOf, spec } from "../sim/state.ts";
import { type ActionDef, CARDS, type Lever, MACHINES, type MachineSpec, isMelee, variantsOf } from "../tuning.ts";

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
  need: number;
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

const PLACED = new Set(["mine", "wall", "drone", "fog"]);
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
      if (t.act.ammo && t.slot !== slotOf(act) && !tabs.some((q) => q.slot === t.slot)) tabs.push(t);
    };
    for (const [lever, v] of variantsOf(act)) {
      if (v.ammo) add({ act: v, slot: slotOf(v), lever });
      else levers.push(lever);
    }
    if (fly && wing) for (const v of [base, ...variantsOf(base).map(([, r]) => r)]) add({ act: v, slot: slotOf(v), fly: false });
    forms.forEach((q, i) => {
      if (q && q !== base) for (const v of [q, ...variantsOf(q).map(([, r]) => r)]) add({ act: v, slot: slotOf(v), mode: i });
    });
    if (!fly && wing) add({ act: wing, slot: slotOf(wing), fly: true });
    const own = new Set(forms.flatMap((q) => (q ? [q.id] : [])));
    const slots = new Set([slotOf(act), ...tabs.map((t) => t.slot)].filter((s) => s >= 0));
    const kin = new Set([...CARDS.values()].filter((c) => c.machine === machine && !isMelee(c.def) && (own.has(c.base) || slots.has(c.slot))).map((c) => c.id));
    return [{ key, act, slot: slotOf(act), levers, tabs, kin }];
  });
  for (const b of m.branches) {
    if (fly || isMelee(b.to) || !b.to.ammo) continue;
    const at = lines.find((l) => l.key === b.press) ?? lines[0]!;
    if (!lines.some((l) => l.tabs.some((t) => t.act === b.to))) at.tabs.push({ act: b.to, slot: slotOf(b.to) });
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

const loadOf = (f: Fighter, a: ActionDef, slot: number): Load => {
  const { max, reload, mode } = actionsOf(spec(f))[slot]!.ammo!;
  const count = f.ammo[slot] ?? 0;
  return { count, max, part: count >= max ? 1 : Math.min(1, (f.reload[slot] ?? 0) / reload), each: mode !== "all", need: a.ammo?.use ?? 1 };
};

function outside(w: World, f: Fighter, kin: ReadonlySet<string>): Span | null {
  const spans: [number, number][] = [];
  for (const q of w.assists) {
    if (q.owner !== f.slot || q.state === "go" || !kin.has(q.source)) continue;
    const spent = q.state === "come" ? 0 : WIDE_STYLES.has(q.spec.style) ? q.sf : q.phase ? q.spec.stay : q.af;
    spans.push([Math.max(0, q.spec.stay - spent), q.spec.stay]);
  }
  if (!spans.length) for (const s of w.shots) if (s.owner === f.slot && !s.dead && s.spec.life >= STAYS && PLACED.has(s.spec.kind) && kin.has(s.source)) spans.push([Math.max(0, s.spec.life - s.age), s.spec.life]);
  if (!spans.length) return null;
  const [left, total] = spans.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { left, total, n: spans.length };
}

const timed = (f: Fighter, act: ActionDef): Span | null => {
  const all = [act, ...variantsOf(act).map(([, v]) => v)];
  const shell = all.find((q) => q.shell)?.shell;
  if (shell && f.shellLeft > 0) return { left: f.shellLeft, total: shell.frames, n: 1 };
  const a = all.find((q) => q.mode?.frames && f.mode === (q.mode.set ?? f.mode));
  return a && f.modeLeft > 0 ? { left: f.modeLeft, total: a.mode!.frames!, n: 1 } : null;
};

export function stockOf(w: World, f: Fighter): Item[] {
  const need = spec(f).charge;
  return linesOf(f.machine, f.mode, f.st === ST.morph).map((line) => {
    const { key, act, slot } = line;
    const load = slot >= 0 ? loadOf(f, act, slot) : null;
    const hold = key === "chargeShot" ? f.input.shotHold / need.shot : key === "chargeMelee" ? f.input.meleeHold / need.melee : 0;
    const ready = load ? load.count >= load.need : !act.loop?.cost || f.boost > 0;
    return { line, load, tabs: line.tabs.map((tab) => ({ tab, load: loadOf(f, tab.act, tab.slot) })), hold: Math.min(1, hold), out: timed(f, act) ?? outside(w, f, line.kin), ready };
  });
}

export interface Form {
  name: string;
  on: boolean;
}
export const formsOf = (f: Fighter): Form[] => {
  const { modes } = spec(f);
  return modes.length > 1 ? modes.map((q, i) => ({ name: q.name, on: i === f.mode })) : [];
};
