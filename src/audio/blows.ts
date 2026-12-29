import { clamp } from "#/math.ts";
import { armored, bySlot, groundAt, isReacting, weigh, type Fighter } from "#/sim/index.ts";
import type { Grip } from "#/tuning/index.ts";
import type { Voice } from "./bank.ts";
import { weight } from "./fighters.ts";
import { barrel } from "./guns.ts";
import type { Hearing, Told } from "./hearing.ts";
import { clutches, impactOf, moored, pressed } from "./impact.ts";
import type { SoundName } from "./names.ts";

const PLATE = { rate: 1.32, gain: 0.72 };
const BLOW = {
  accent: 0.6,
  climb: 0.025,
  deep: 0.12,
  body: 0.65,
  solid: 60,
  most: 110,
  plain: 0.6,
  least: 0.15,
};
const BRACED = { gap: 0.12, dull: 0.62 };
const GRASP = {
  lift: "clinch",
  grab: "clinch",
  drag: "clinch",
  skewer: "skewer",
} as const satisfies Record<Exclude<Grip["how"], "swing">, SoundName>;
const HOLD = { after: 0.05, drag: 0.1, gap: 0.5 };
const SWUNG = 0.4;
const TETHER = 0.8;
const SCRAPE = 3;

const scrapes = ({ w }: Hearing, { x, y, z }: Fighter): boolean =>
  y - groundAt(w.stage, x, z, y) < SCRAPE;

export class Blows {
  private readonly clasps = new Map<number, number>();

  tick(f: Fighter): void {
    this.clasps.set(f.slot, f.grippedBy);
  }

  land(h: Hearing, it: Told): void {
    const { w, desk } = h;
    const { e, actor, own, ours, blow } = it;
    const { might, climb, heft: size, shot } = weigh(w, e);
    const heavy = size === "heavy";
    const light = size === "light";
    const [fresh, louder] = [desk.once(`hit${e.a}`, 0.03), heavy && desk.once(`deep${e.a}`, 0.03)];
    if (!fresh && !louder) return;
    const stage = bySlot(w, e.b)?.meleeStage ?? 0;
    const kind = impactOf(e.s, stage, shot);
    if (!shot && pressed(e.s, stage)) h.say(barrel(e.s, "beam"), e, ours ? "key" : "far");
    const burnt =
      shot?.kind === "laser" && kind === "scorch" && desk.lasts(`burn${e.a}`, 0.15) && !heavy;
    const edge = !shot && (kind === "cut" || kind === "bash");
    const mass = heavy ? 1 : clamp((might - BLOW.solid) / (BLOW.most - BLOW.solid), 0, BLOW.plain);
    const rate = edge ? 1 + BLOW.climb * climb * (1 - mass) - BLOW.deep * mass : 1;
    const firm = actor !== undefined && actor.hp > 0 && !isReacting(actor) && armored(actor);
    const dull = firm ? BRACED.dull : 1;
    if (firm && desk.once(`brace${e.a}`, BRACED.gap)) h.say("brace", e, blow);
    if (own) {
      desk.makeWay(heavy ? 0.3 : light ? 0.62 : 0.45, light ? 0.06 : 0.12);
      if (heavy) desk.muffle(900, 0.2, 0.18);
      desk.music.dip(heavy ? 0.4 : light ? 0.8 : 0.65, light ? 0.1 : 0.18);
      if (!burnt)
        h.say(heavy ? "maul" : "hurt", e, "key", {
          gain: dull * (light ? 0.55 : clamp(0.7 + might / 150, 0.75, 1.15)),
        });
      if (kind !== "hit" && kind !== "bash")
        h.say(burnt ? "singe" : kind, e, "key", {
          rate,
          gain: dull * (kind === "snare" ? 1 : light ? 0.8 : BLOW.accent),
        });
    } else {
      const deep = heavy && (kind === "hit" || kind === "scorch");
      if (ours) {
        desk.makeWay(heavy ? 0.35 : 0.5, heavy ? 0.12 : 0.07);
        desk.music.dip(heavy ? 0.6 : 0.8, 0.1);
      }
      const swung = actor?.grip?.how === "swing" ? SWUNG : 1;
      h.say(deep ? (kind === "scorch" ? "melt" : "crush") : burnt ? "singe" : kind, e, blow, {
        rate,
        gain: dull * swung * clamp(0.72 + might / 200, 0.72, 1.15),
      });
      if (ours && edge && mass > BLOW.least)
        h.say("crush", e, blow, { gain: dull * BLOW.body * mass });
    }
    if (!shot && moored(e.s, stage) && desk.once(`links${e.b}`, HOLD.gap))
      h.say("links", e, blow, { rate: weight(bySlot(w, e.b)), gain: TETHER });
    this.grasp(h, it);
  }

  private grasp(h: Hearing, { e, actor, blow }: Told): void {
    const how = actor?.grip?.how;
    if (
      (how && this.clasps.get(e.a) === actor!.grippedBy) ||
      how === "swing" ||
      !(how || clutches(e.s)) ||
      !h.desk.once(`grasp${e.a}`, HOLD.gap)
    )
      return;
    h.say(how ? GRASP[how] : "clinch", e, blow, { at: HOLD.after });
    if (how === "drag" && scrapes(h, actor!))
      h.say("skid", e, blow, { rate: weight(bySlot(h.w, actor!.grippedBy)), at: HOLD.drag });
  }
}

export function parry(h: Hearing, { e, actor, ours, blow }: Told): void {
  if (!h.desk.once(`gd${e.a}`, 0.05)) return;
  if (ours) h.desk.makeWay(0.55, 0.06);
  if (e.t === "deflect" && !actor?.action?.barrier) h.say("guard", e, blow, PLATE);
  else h.say(e.t === "deflect" ? "deflect" : "guard", e, blow);
}

export function clash(h: Hearing, { e, ours, news }: Told): void {
  if (ours) h.desk.makeWay(0.4, 0.14);
  h.say(e.t === "clash" ? "clash" : "counter", e, news);
}

export function kill(h: Hearing, { e, own, ours, news }: Told): Voice | null {
  if (ours) h.desk.makeWay(0.25, 0.3);
  const voice = h.say("kill", e, news, { gain: ours ? 1 : 1.5 });
  h.desk.music.dip(0.3, 0.7);
  if (own) h.desk.muffle(700, 0.5, 0.4);
  return voice;
}
