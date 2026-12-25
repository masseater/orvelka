import { bySlot, isReacting } from "#/sim/index.ts";
import type { Threat } from "#/threats/index.ts";
import type { Hearing } from "./hearing.ts";
import type { SoundName } from "./names.ts";
import { Siren, type Attack } from "./siren.ts";

const ALARM = {
  shot: { name: "alertShot", gain: 1.1, again: 0.075 },
  missile: { name: "alertMissile", gain: 1.5, again: 0.19 },
  laser: { name: "warnLaser", gain: 1.8, again: 0.12 },
  melee: { name: "warnMelee", gain: 1.5, again: 0 },
} as const satisfies Record<Attack, { name: SoundName; gain: number; again: number }>;
const RAISE = { far: 0.8, now: 1.05 };
const BEHIND = 0.75;
const NEAR = 1.2;
const APART = 0.22;

export class Alarms {
  private readonly sirens: Siren[] = [];

  tick({ w, desk, ears }: Hearing, threats: readonly Threat[][]): void {
    const tune = desk.tune(w);
    for (const [i, list] of threats.entries()) {
      const ear = ears[i]!;
      const me = bySlot(w, ear.slot)!;
      const siren = (this.sirens[i] ??= new Siren());
      for (const { threat, now } of siren.watch(isReacting(me) ? [] : list, desk.now)) {
        const { x, z } = threat;
        const { name, gain, again } = ALARM[threat.kind];
        const bearing = Math.atan2(x - me.x, z - me.z) - ear.heading;
        const behind = Math.cos(bearing) < -0.2;
        const at = {
          pan: ears.length > 1 ? ear.bias : -Math.sin(bearing) * 0.9,
          far: behind ? 0.3 : 0,
          vol: 1,
        };
        const cue = {
          tune,
          gain: gain * (now ? RAISE.now : RAISE.far),
          rate: (behind ? BEHIND : 1) * (now ? NEAR : 1),
        };
        desk.play(name, desk.bus(at, desk.ui, 0), cue);
        if (!now) continue;
        desk.music.dip(0.8, 0.2);
        if (desk.once("again", APART) && again)
          desk.play(name, desk.bus(at, desk.ui, 0), { ...cue, at: again });
      }
    }
  }
}
