import { CUT } from "#/lettering/index.ts";
import { clamp } from "#/math.ts";
import { bySlot, shotsOf, type Fighter } from "#/sim/index.ts";
import type { ShotSpec } from "#/tuning/index.ts";
import { giant } from "./guns.ts";
import type { Hearing, Told } from "./hearing.ts";
import type { SoundName } from "./names.ts";

const OMENS = [
  { name: "gather", frames: 34, of: (s) => s.look === "pulse" },
  { name: "brim", frames: 42, of: (s) => giant(s) === "unleash" },
] as const satisfies { name: SoundName; frames: number; of: (s: ShotSpec) => boolean }[];
const SWELL = { least: 0.6, most: 1.6 };
const LOOM = 70;
const LEAP = 1;
const AIM = 16;

const looms = ({ w, ears }: Hearing, by: Fighter): boolean =>
  ears.some(({ slot }) => {
    const f = bySlot(w, slot)!;
    return f.team !== by.team && Math.hypot(f.x - by.x, f.y - by.y, f.z - by.z) < LOOM;
  });

function brew(h: Hearing, { e, actor, own }: Told, aimed: boolean): boolean {
  const action = actor?.action;
  const omen = action && OMENS.find(({ of }) => shotsOf(action).some(of));
  if (!omen) return false;
  h.tie(
    actor,
    h.say(omen.name, e, own ? "own" : aimed ? "aimed" : "far", {
      rate: clamp(omen.frames / action.start, SWELL.least, SWELL.most),
    }),
  );
  return true;
}

export function charge(h: Hearing, it: Told): void {
  const { e, actor, own, toMe, act, heft } = it;
  if (!e.v && brew(h, it, toMe || (actor !== undefined && looms(h, actor)))) return;
  if (!e.v && (actor?.action?.glide?.lift ?? 0) >= LEAP)
    h.say("vault", e, act, { rate: heft, gain: 0.95 });
  else if (!own) return;
  else if (e.v) h.say("dash", e, "own", { rate: heft * 1.14, gain: 0.6 });
  else if ((actor?.action?.start ?? 0) >= AIM) h.say("aim", e, "own", { gain: 0.8 });
}

export function rouse(h: Hearing, { e, own }: Told): void {
  const { w, desk } = h;
  const held = w.halt / 60;
  const pick = desk.tonic(w);
  if (held) {
    desk.hush(held);
    h.say("hoist", e, "key");
    h.say("burst", e, "key", { gain: own ? 1 : 0.85, pick, at: CUT.click / 60 }, 1.4);
    h.say("erupt", e, own ? "key" : "aimed", { at: held });
    return;
  }
  if (own) desk.makeWay(0.45, 0.5);
  h.say("burst", e, own ? "key" : "near", { gain: own ? 1 : 1.5, pick }, 1.4);
  desk.music.dip(0.45, 1.1);
}

export function holdOut(h: Hearing, { e, own }: Told): void {
  const { desk } = h;
  if (own) desk.makeWay(0.4, 0.4);
  h.say("brace", e, own ? "key" : "near", { gain: 1.3, rate: 0.86 });
  h.say("kindle", e, own ? "key" : "near", { gain: 1.2, at: 0.1 });
  h.say("heave", e, own ? "key" : "near", { gain: 0.9, rate: 0.8, at: 0.5 });
  desk.music.dip(0.5, 0.8);
}

export function erupt(h: Hearing, { e, own }: Told): void {
  const { desk } = h;
  if (own) desk.makeWay(0.4, 0.3);
  h.say("surge", e, own ? "key" : "near", { gain: 1.4, rate: 0.76 });
  h.say("erupt", e, own ? "key" : "near", { gain: 0.6 });
  desk.music.dip(0.6, 0.7);
}

export function finish(h: Hearing, it: Told): void {
  const { e, own, toMe } = it;
  brew(h, it, toMe);
  h.say("finisher", e, own ? "key" : "near", { gain: own ? 1 : 1.3 }, 1.4);
  h.desk.music.dip(0.5, 0.7);
}
