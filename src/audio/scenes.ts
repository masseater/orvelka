import { bySlot } from "#/sim/index.ts";
import type { Voice } from "./bank.ts";
import { CLOSE, type Desk } from "./desk.ts";
import { weight } from "./fighters.ts";
import type { Hearing } from "./hearing.ts";
import type { SoundName } from "./names.ts";

export interface StageCue {
  name: string;
  slot?: number;
  k: number;
}

const OPENING = ["sweep", "drop", "pose"] as const;

export class Scenes {
  private readonly desk: Desk;
  private opening: Voice[] = [];
  fatal: Voice | null = null;

  constructor(desk: Desk) {
    this.desk = desk;
  }

  play(h: Hearing, { name, slot, k }: StageCue): void {
    const { desk } = this;
    const { w } = h;
    const f = slot === undefined ? undefined : bySlot(w, slot);
    const own = !f || h.mine(f.slot);
    const p = own ? CLOSE : h.place(f.x, f.y, f.z);
    const near = own ? 1 : Math.max(0.45, p.vol);
    const say = (sound: SoundName, gain: number, rate = 1, wet = 1): Voice | null =>
      desk.play(sound, desk.bus({ ...p, far: p.far * 0.5 }, desk.key, wet), {
        gain: gain * near,
        rate,
      });
    const heft = f ? weight(f) : 1;
    const opening = OPENING.find((n) => n === name);
    if (opening) {
      if (opening === "sweep") desk.music.rewind();
      const v = say(opening, 0.55 + k * 0.45, opening === "sweep" ? 1 : heft, 1.4);
      if (v) this.opening.push(v);
    } else if (name === "ready") {
      for (const v of this.opening) if (v.ends > desk.now + 0.7) desk.end(v, 0.12);
      this.opening = [];
      desk.play("yoi", desk.ui, { tune: desk.tune(w) });
    } else if (name === "go") {
      desk.play("kakare", desk.ui, { pick: desk.tonic(w) });
      desk.music.enter();
    } else if (name === "final") {
      if (this.fatal) desk.end(this.fatal, 0.03);
      this.fatal = null;
      say("final", 1, 1, 1.4);
      desk.music.dip(0.12, 1.5);
      desk.makeWay(0.4, 1.1);
    } else if (name === "fall") say("fall", 0.6 + k * 0.4, heft, 1.4);
    else if (name === "win" || name === "lose" || name === "draw")
      desk.music.close(name === "win" ? 1 : name === "lose" ? -1 : 0, 0.03);
  }
}
