import { clamp } from "#/math.ts";
import type { Shot, SimEvent, World } from "#/sim/index.ts";
import type { Look, ShotSpec } from "#/tuning/index.ts";
import { LOAD, barrel, giant, pitchInRow, sprung } from "./guns.ts";
import type { Hearing, Rank, Told } from "./hearing.ts";
import type { SoundName } from "./names.ts";

const LOOSE = 20;
const HOLD: Partial<Record<Look, number>> = { tracer: 0.028, missile: 0.07, fin: 0.05, claw: 0.1 };
const GAP = 0.045;
const HUGE: Partial<Record<Look, { from: number; rate: number }>> = {
  claw: { from: 4, rate: 0.76 },
  beam: { from: 2, rate: 0.84 },
  bolt: { from: 2, rate: 0.84 },
  wave: { from: 5, rate: 0.74 },
};
const VAST = { from: 16, rate: 0.76 };
const TURN = { frames: 22, least: 0.75, most: 1.35, launch: 0.7 };
const LANDING: Partial<Record<Look, SoundName>> = { hook: "moor" };
const HEAVY: ReadonlySet<string> = new Set<Look>(["lob", "claw"]);
const PLANT: Partial<Record<Look, { rate: number; gain: number }>> = {
  spear: { rate: 1, gain: 1.3 },
  needle: { rate: 1.5, gain: 0.8 },
};

const bulk = (s: ShotSpec | undefined): number => {
  const h = s && HUGE[s.look];
  return h && s.radius >= h.from ? h.rate : 1;
};
const thrown = (w: World, e: SimEvent): Shot | undefined =>
  w.shots
    .filter((s) => s.owner === e.b && s.spec.look === e.s)
    .toSorted((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];

export function shoot(h: Hearing, { e, actor, own, deed, heft }: Told): void {
  const [source, look] = e.s.split("|") as [string, Look];
  const shot = h.w.shots.find((s) => s.id === e.b);
  const vast = giant(shot?.spec);
  const loose =
    shot && shot.bearer < 0 && actor && Math.hypot(e.x - actor.x, e.z - actor.z) > LOOSE;
  const rank: Rank = !loose
    ? deed
    : own
      ? "afar"
      : sprung(shot.spec) && h.mine(shot.target)
        ? "aimed"
        : deed;
  const size = bulk(shot?.spec);
  if (vast) h.say(vast, e, own ? "own" : "near");
  else if (look === "laser")
    h.tie(actor, h.say(barrel(source, look), e, rank), (shot?.spec.life ?? 0) / 60);
  else if (h.desk.once(`sh${look}${size}${e.a}`, HOLD[look] ?? GAP))
    h.say(barrel(source, look, shot?.spec), e, rank, {
      rate: heft * (LOAD[source] ?? 1) * size * pitchInRow(actor, source),
    });
}

export function seek(h: Hearing, { e, own, deed, heft }: Told): void {
  const [source, look] = e.s.split("|") as [string, Look];
  if (!h.desk.once(`seek${e.a}`, HOLD[look] ?? GAP)) return;
  const shot = h.w.shots.find((s) => s.id === e.b);
  const wait = shot
    ? (shot.spec.phases?.find((p) => p.from > shot.age)?.from ?? shot.age) - shot.age
    : 0;
  h.say("seek", e, own ? "own" : shot && h.mine(shot.target) ? "aimed" : "far", {
    rate: wait ? clamp(TURN.frames / wait, TURN.least, TURN.most) : 1,
  });
  if (wait) h.say(barrel(source, look), e, deed, { rate: heft, gain: TURN.launch, at: wait / 60 });
}

export function blast(h: Hearing, { e }: Told): void {
  const heap =
    LANDING[e.s as Look] ??
    h.w.shots
      .filter((s) => s.owner === e.b && !s.age && s.spec.kind === "drone")
      .map((s) => LANDING[s.spec.look])[0];
  if (heap) h.say(heap, e, "near", { gain: 1.2 });
  h.say(e.v >= 9 ? "boom" : "blast", e, "near", {
    gain: clamp(0.7 + e.v / 24, 0.7, 1.2),
    rate: e.v >= VAST.from ? VAST.rate : 1,
  });
}

export function strikeWall(h: Hearing, { e }: Told): void {
  const plant = PLANT[e.s as Look];
  if (HEAVY.has(e.s)) h.say("thud", e, "near", { gain: 1.5 });
  else if (!h.desk.once(e.v ? "hop" : "wall", 0.035)) return;
  else if (e.v) h.say(giant(thrown(h.w, e)?.spec) ? "plunge" : "hop", e, "near");
  else if (plant) h.say("stick", e, "near", plant);
  else h.say("tick", e, "far");
}

export function fizzle(h: Hearing, { e, ours }: Told): void {
  const rank = ours ? "near" : "far";
  if (e.s === "lens") h.say("shatter", e, rank, { gain: 1.1 });
  else h.say("wreck", e, rank, e.s === "wall" ? { gain: 1.1 } : { rate: 1.32, gain: 0.75 });
}
