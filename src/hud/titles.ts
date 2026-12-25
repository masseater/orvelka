import type { BattleView } from "#/battle/index.ts";
import {
  GOLD,
  INK,
  LEAN,
  SALT,
  SIDE,
  SKIP,
  SPACE,
  alpha,
  eased,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import { nameOf, placeOf } from "#/names.ts";
import { bySlot, spec, type Fighter, type World } from "#/sim/index.ts";
import { TOLD } from "./told.ts";

export interface Heading {
  leg: number;
  title: string;
}

export interface Billing {
  slot: number;
  index: number;
  heading: Heading | null;
  names: Record<number, string>;
  squads: readonly string[] | null;
  side(team: number): 0 | 1;
}

const PLATE = { tall: 84, chip: 146, least: 400 } as const;
const CLEAR = 15;

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

function caption(b: Brush, w: World, u: number, heading: Heading | null, vh: number): void {
  const come = eased((u - 12) / 13);
  if (come > 0) {
    const wide = b.sayLong(placeOf(w.setup.stage), 66) + 150;
    const y = vh - 190;
    const x = -120 - (1 - come) * (wide + 80);
    b.slab(x, y, wide + 120, 104, alpha(INK, 0.92));
    b.slab(x + wide + 128, y, 16, 104, SALT);
    b.say(placeOf(w.setup.stage), x + 192, y + 76, 66, SALT, { lean: true });
  }
  const led = eased((u - 4) / 12);
  if (!heading || led <= 0) return;
  const mark = b.figureLong(String(heading.leg), 128);
  const title = b.sayLong(heading.title, 38);
  const x = -120 - (1 - led) * (mark + title + 360);
  b.slab(x, 72, mark + title + 300, 104, alpha(INK, 0.92));
  b.slab(x, 72, mark + 214, 104, GOLD);
  b.figure(String(heading.leg), x + 178, 168, 128, INK);
  b.say(heading.title, x + mark + 246, 138, 38, SALT, { lean: true });
}

interface Card {
  f: Fighter;
  x: number;
  wide: number;
  from: number;
}

const tagOf = (f: Fighter, who: Billing): string => who.names[f.slot] || who.squads?.[f.team] || "";

const spanOf = (b: Brush, f: Fighter): number =>
  Math.max(PLATE.least, b.sayLong(nameOf(f.machine), 48) + PLATE.chip + 74);

function plate(b: Brush, f: Fighter, who: Billing, x: number, y: number, wide: number): void {
  const { tall, chip } = PLATE;
  b.slab(x, y, wide, tall, alpha(INK, 0.92));
  b.slab(x, y, chip, tall, f.slot === who.slot ? SALT : SIDE[who.side(f.team)]);
  b.figure(String(spec(f).cost), x + chip / 2 + 8, y + 67, 74, INK, { align: "center" });
  b.say(nameOf(f.machine), x + chip + 38, y + 60, 48, SALT, { lean: true });
}

function label(b: Brush, f: Fighter, who: Billing, x: number, y: number): void {
  const tag = tagOf(f, who);
  if (!tag) return;
  b.slab(x, y, b.sayLong(tag, 24) + 46, 42, SIDE[who.side(f.team)]);
  b.say(tag, x + 26, y + 30, 24, INK);
}

function names(b: Brush, w: World, view: BattleView, who: Billing, vw: number, vh: number): void {
  const s = view.staging;
  const { u, cast, down } = s.scene;
  const own = bySlot(w, who.slot)!.team;
  const team = cast === "own" ? own : 1 - own;
  const cards: Card[] = w.fighters
    .filter((f) => f.team === team)
    .map((f) => {
      const a = view.actors.find((q) => q.slot === f.slot)!.at;
      const p = view.project(who.index, a.x, a.y, a.z);
      return {
        f,
        x: (p.x * 0.5 + 0.5) * vw,
        wide: spanOf(b, f),
        from: (f.slot === s.lead(f.team) ? down[0] : down[1]) + 12,
      };
    })
    .sort((a, z) => a.x - z.x);
  const [a, z] = cards;
  if (a && z) {
    const lack = (a.wide + z.wide) / 2 + 44 - (z.x - a.x);
    if (lack > 0) {
      a.x -= lack / 2;
      z.x += lack / 2;
    }
  }
  for (const c of cards) {
    const come = eased((u - c.from) / 9);
    if (come <= 0) continue;
    const half = c.wide / 2;
    const x = Math.min(vw - half - 60, Math.max(half + 40, c.x)) - half - (1 - come) * 220;
    const y = vh * 0.79;
    b.g.globalAlpha = come;
    plate(b, c.f, who, x, y, c.wide);
    label(b, c.f, who, x - 11, y + PLATE.tall + 7);
    b.g.globalAlpha = 1;
  }
}

function versus(b: Brush, w: World, view: BattleView, who: Billing, vw: number, vh: number): void {
  const s = view.staging;
  const own = bySlot(w, who.slot)!.team;
  const step = PLATE.tall + SPACE.gap;
  for (const f of w.fighters) {
    const row = f.slot === s.lead(f.team) ? 0 : 1;
    const come = eased((s.scene.u - 6 - row * 4) / 9);
    if (come <= 0) continue;
    const wide = spanOf(b, f);
    const away = (1 - come) * (wide + SPACE.edge * 2);
    const y = vh - SPACE.edge - step * (2 - row);
    const slant = (1 - row) * step * LEAN;
    const left = f.team === own;
    const x = left
      ? SPACE.edge + slant - away
      : vw - SPACE.edge - (step + PLATE.tall) * LEAN + slant - wide + away;
    plate(b, f, who, x, y, wide);
    const long = b.sayLong(tagOf(f, who), 24) + 46;
    label(b, f, who, left ? x + wide + SPACE.gap : x - long - SPACE.gap, y + PLATE.tall - 42);
  }
}

function ready(b: Brush, n: number, long: number, vw: number, vh: number): void {
  if (n < 0) return;
  const come = eased(n / 9);
  const wide = 520;
  const x = vw / 2 - wide / 2 - (1 - come) * 700;
  const y = vh * 0.68;
  b.slab(x, y, wide, 118, alpha(INK, 0.9));
  b.figure(TOLD.ready, x + wide / 2 + 10, y + 98, 128, SALT, { align: "center" });
  b.slab(x - 5, y + 124, wide * (1 - clamp(n / long)), 12, GOLD);
}

function go(b: Brush, n: number, vw: number, vh: number): void {
  if (n > CLEAR + 10) return;
  const { g } = b;
  const leave = Math.max(0, n - 5) / CLEAR;
  const k = n < 4 ? 1.5 - 0.5 * eased(n / 4) : 1 + leave * 0.5;
  g.save();
  g.globalAlpha = 1 - clamp((n - CLEAR) / 10);
  g.translate(vw / 2 + leave * leave * vw * 0.5, vh * 0.6 + leave * leave * vh * 0.2);
  g.scale(k, k);
  b.slab(-300, -118, 560, 236, GOLD);
  b.figure(TOLD.go, 6, 112, 330, INK, { align: "center" });
  g.restore();
}

function halt(b: Brush, t: number, word: string, until: number, vw: number, vh: number): void {
  const n = t - 9;
  if (n < 0) return;
  const come = eased(n / 8);
  const away = clamp((t - until) / 10);
  const wide = b.figureLong(word, 178) + 150;
  const y = vh - 230;
  const x = vw - wide + (1 - come + away * away) * (wide + 200);
  b.slab(x, y, wide + 200, 152, alpha(INK, 0.92));
  b.slab(x - 26, y, 18, 152, GOLD);
  b.figure(word, x + 60, y + 133, 178, SALT);
}

function hint(b: Brush, vw: number): void {
  b.slab(vw - 136, 34, 92, 52, alpha(INK, 0.86));
  trace(b.g, SKIP, vw - 85, 60, 0.96, SALT);
}

export function titles(
  b: Brush,
  w: World,
  view: BattleView,
  who: Billing,
  vw: number,
  vh: number,
): void {
  const s = view.staging;
  if (s.phase === "open") {
    const { cast, u } = s.scene;
    if (cast === "title") caption(b, w, u, who.heading, vh);
    else if (cast === "duel") versus(b, w, view, who, vw, vh);
    else if (cast !== "front") names(b, w, view, who, vw, vh);
    ready(b, s.t - s.span + 60, 60, vw, vh);
  } else if (s.phase === "play") {
    if (s.span) go(b, s.since, vw, vh);
  } else if (s.phase === "blow")
    halt(b, s.t, s.idle ? TOLD.over : TOLD.finish, s.idle ? 130 : 88, vw, vh);
  if (s.skippable) hint(b, vw);
}
