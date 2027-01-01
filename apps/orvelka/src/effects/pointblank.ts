import { clamp } from "#/math.ts";
import { actOf, strikeOn, type Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { bySlot, groundAt, weigh, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { SHAFT } from "./beams.ts";
import { WEAVE } from "./columns.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { along } from "./lines.ts";

const TAIL = 5;
const LEAST = 3;
const KEPT = 0.7;
const PIERCING = { far: 64, wide: 2.5, bore: 1 };
const PUSHING = { far: 24, wide: 3.4, bore: 1.35 };
const VENT = { life: 9, far: 24, wide: 3.6, bright: 1.15 };
const CORE = 0.42;
const THICK = 5.6;
const SPIN = 0.137;
const RINGS = [
  [0, 2.4, 1.9, 11],
  [7, 1.7, 1.25, 14],
  [15, 1.2, 0.8, 17],
] as const;

interface Lance {
  from: V;
  way: V;
  team: number;
  far: number;
  wide: number;
  held: number;
  t: number;
}

const laid = ({ action: a, moveFrame }: Fighter): boolean =>
  !!a && moveFrame <= a.start + 1 && !!actOf(a.id, a.weapon).pierce;

export function muzzled(
  kit: Kit,
  stage: Stage,
  { p, way, big, team }: { p: V; way: V; big: number; team: number },
  hot: boolean,
): void {
  const k = clamp(big, 0.6, 1.8);
  const tone: V = hot ? [8, 5.4, 2.6] : kit.sides.tone(team, 5, 0.5);
  kit.glows.add(GLOW.star, { at: p, size: 6.8 * k, color: tone, life: 5, hold: 0.55, front: 5 });
  kit.glows.add(GLOW.disc, {
    at: p,
    normal: way,
    size: 2 * k,
    grow: 1.5 * k,
    color: hot ? [2.4, 1.9, 1.25] : kit.sides.tone(team, 1.6, 0.4),
    alpha: 0.8,
    life: 9,
    spin: 0,
    hold: 0.6,
  });
  for (const s of [-1, 1])
    for (let i = 0; i < Math.round(3 * k); i++) {
      const v = kit.r(1.5, 0.7) * s;
      kit.clouds.add({
        at: p,
        vel: [way[2] * v - way[0] * 0.25, kit.r(0.26, 0), -way[0] * v - way[2] * 0.25],
        size: kit.r(1.5, 0.9) * k,
        grow: 0.07,
        life: kit.r(32, 22),
        tint: [0.64, 0.58, 0.5],
        alpha: 0.5,
        drag: 0.84,
        from: 3,
      });
    }
  kit.sparks(p, Math.round(13 * k), 2.5, {
    way,
    spread: 0.32,
    life: 17,
    size: 0.16,
    stretch: 3.2,
    ...(hot ? {} : { color: tone }),
  });
  kit.lamps.flash(
    [p[0] - way[0] * 4, p[1] + 5, p[2] - way[2] * 4],
    hot ? [1, 0.66, 0.36] : kit.sides.rgb(team),
    (hot ? 520 : 170) * k ** 0.5,
    8,
  );
  const g = groundAt(stage, p[0], p[2], p[1]);
  if (p[1] - g < 14)
    kit.skirt([p[0], g, p[2]], 13 * k, { stage, tall: 2.6 * k, alpha: 0.55, life: 34 });
  kit.quake(p[0], p[1], p[2], 0.7 * k);
}

export class Pointblank {
  private readonly kit: Kit;
  private list: Lance[] = [];
  private vents: { slot: number; team: number; t: number }[] = [];

  constructor(kit: Kit) {
    this.kit = kit;
  }

  hear(w: World, e: SimEvent, actors: readonly Actor[]): V | undefined {
    const f = bySlot(w, e.b);
    const actor = actors.find((a) => a.slot === e.b);
    const { shot } = weigh(w, e);
    if (!f || !actor || !(shot ? laid(f) : strikeOn(e.s, f.meleeStage)?.pointblank))
      return undefined;
    return this.flare(w, f, actor, PIERCING, !shot);
  }

  backfire(w: World, f: Fighter, actor: Actor): void {
    this.flare(w, f, actor, PUSHING, true);
    this.vents.push({ slot: f.slot, team: f.team, t: 0 });
  }

  vent({ slot }: Fighter, actor: Actor, alpha: number): void {
    const { beams, sides } = this.kit;
    for (const o of this.vents) {
      if (o.slot !== slot) continue;
      const left = clamp(1 - (o.t + alpha) / VENT.life, 0, 1) ** 0.6;
      const mouth = actor.point("gun");
      const way = mouth
        .clone()
        .sub(actor.point("gun", [0, 1, 0]))
        .normalize();
      beams.jet(
        mouth,
        way,
        VENT.wide * left,
        VENT.far * left,
        sides.tone(o.team, VENT.bright),
        o.t,
        slot,
      );
    }
  }

  private flare(
    w: World,
    f: Fighter,
    actor: Actor,
    { far, wide, bore }: typeof PIERCING,
    loud: boolean,
  ): V {
    const { kit } = this;
    const { team } = f;
    actor.place(w, f, 1);
    const mouth = actor.point("gun");
    const way = xyz(
      mouth
        .clone()
        .sub(actor.point("gun", [0, 1, 0]))
        .normalize(),
    );
    const from = xyz(mouth);
    this.list.push({ from, way, team, far, wide, held: Math.max(LEAST, f.hitstop), t: 0 });
    const out = along(from, way, THICK);
    if (loud) muzzled(kit, w.stage, { p: from, way, big: 1.6, team }, false);
    for (const [ahead, size, grow, life] of RINGS)
      kit.glows.add(GLOW.disc, {
        at: along(out, way, ahead),
        normal: way,
        size: size * bore,
        grow: grow * bore,
        color: kit.sides.tone(team, 1.9, 0.25),
        alpha: 0.95,
        life,
        spin: 0,
        hold: 0.7,
      });
    kit.glows.add(GLOW.star, {
      at: out,
      size: 11,
      color: kit.sides.tone(team, 5, 0.45),
      life: 7,
      hold: 0.5,
    });
    kit.sparks(out, 30, 3.6, {
      way,
      spread: 0.34,
      life: 26,
      size: 0.2,
      stretch: 3.4,
      color: kit.sides.tone(team, 5, 0.5),
      floor: groundAt(w.stage, out[0], out[2], out[1]),
    });
    kit.lamps.flash(along(out, way, 4), kit.sides.rgb(team), 900, 10);
    return from;
  }

  tick(): void {
    this.list = this.list.filter((o) => ++o.t < o.held + TAIL);
    this.vents = this.vents.filter((o) => ++o.t < VENT.life);
  }

  draw(alpha: number): void {
    const { columns, beams, sides } = this.kit;
    for (const { from, way, team, far, wide: girth, held, t } of this.list) {
      const age = t + alpha;
      const left =
        1 - (1 - KEPT) * Math.min(1, age / held) - KEPT * clamp((age - held) / TAIL, 0, 1);
      const to = along(from, way, far * Math.min(1, (age + 1) / 2.5));
      const wide = girth * (1 + 0.55 * Math.exp(-age / 2.5)) * left ** 0.8;
      columns.put(from, to, wide, sides.tone(team, 1.45, 0.12), 0.25 + left, WEAVE.straight, SPIN);
      beams.put(
        from,
        to,
        wide * CORE,
        gain(sides.tone(team, 1, 0.45), 2),
        SHAFT.blade,
        Math.min(1, left * 1.7),
        SPIN,
      );
    }
  }

  clear(): void {
    this.list = [];
    this.vents = [];
  }
}
