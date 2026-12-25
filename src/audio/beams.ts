import type { Lane, Voice } from "./bank.ts";
import { CLOSE, type Desk } from "./desk.ts";
import { giant, isFlash } from "./guns.ts";
import type { Hearing } from "./hearing.ts";

const LINGER = 0.05;

export class Beams {
  private readonly desk: Desk;
  private readonly lit = new Map<
    number,
    { voices: Voice[]; vast: boolean; born: number; seen: number }
  >();

  constructor(desk: Desk) {
    this.desk = desk;
  }

  tick(h: Hearing): void {
    const { desk, lit } = this;
    const t = desk.now;
    for (const s of h.w.shots) {
      if (s.spec.kind !== "laser" || s.dead || isFlash(s.source, s.spec)) continue;
      const was = lit.get(s.id);
      if (was) {
        was.seen = t;
        continue;
      }
      const own = h.mine(s.owner);
      const p = h.place(s.x, s.y, s.z);
      const vast = giant(s.spec) !== null;
      const lane = (): Lane => desk.bus(own ? CLOSE : p, own ? desk.own : desk.field);
      const voices = [
        desk.play("beamLoop", lane(), { gain: 0, loop: true, pick: desk.tonic(h.w) }),
        vast ? desk.play("torrent", lane(), { gain: 0, loop: true }) : null,
      ].filter((v) => v !== null);
      if (!voices.length) continue;
      for (const v of voices) v.gain.gain.setTargetAtTime(0.85 * (own ? 1 : p.vol), t + 0.05, 0.05);
      lit.set(s.id, { voices, vast, born: t, seen: t });
    }
    for (const [id, v] of lit)
      if (t - v.seen > LINGER) {
        if (v.seen - v.born > 0.12)
          desk.play("laserOff", desk.field, {
            gain: v.voices[0]!.gain.gain.value * (v.vast ? 1.3 : 1),
            ...(v.vast ? { rate: 0.72 } : {}),
          });
        for (const voice of v.voices) desk.end(voice, LINGER);
        lit.delete(id);
      }
  }

  clear(): void {
    for (const { voices } of this.lit.values()) for (const v of voices) this.desk.end(v, 0.05);
    this.lit.clear();
  }
}
