import { Quaternion, Vector3 } from "three/webgpu";
import { Actor } from "#/motion/index.ts";
import { NEUTRAL, ST, stepWorld, type Fighter } from "#/sim/index.ts";
import { parse, rig } from "#/trials/index.ts";

export interface Jump {
  bone: string;
  frame: number;
  turn: number;
  slip: number;
  was: string;
  now: string;
}

const NAME: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

interface Track {
  q: Quaternion[];
  p: Vector3[];
}

export class Watch {
  readonly actor: Actor;
  private tracks = new Map<string, Track>();
  private notes: string[] = [];
  private stops: boolean[] = [];
  private inv = new Quaternion();
  constructor(actor: Actor) {
    this.actor = actor;
  }

  take(state: string, still: boolean): void {
    const m = this.actor.rig.mesh;
    this.inv.copy(m.quaternion).invert();
    for (const [n, b] of Object.entries(this.actor.rig.bones)) {
      const t = this.tracks.get(n) ?? { q: [], p: [] };
      t.q.push(b.getWorldQuaternion(new Quaternion()).premultiply(this.inv));
      t.p.push(b.getWorldPosition(new Vector3()).sub(m.position).applyQuaternion(this.inv));
      this.tracks.set(n, t);
    }
    this.notes.push(state);
    this.stops.push(still);
  }

  jumps(turn: number, slip: number): Jump[] {
    const out: Jump[] = [];
    for (const [bone, t] of this.tracks) {
      const { q, p } = t;
      for (let i = 2; i < q.length - 1; i++) {
        if (this.stops[i] || this.stops[i - 1] || this.stops[i + 1]) continue;
        const step = (k: number): Quaternion => q[k]!.clone().multiply(q[k - 1]!.clone().invert());
        const a = step(i);
        const before = step(i - 1);
        const after = step(i + 1);
        const jerk = Math.min(a.angleTo(before), a.angleTo(after));
        const d = p[i]!.clone().sub(p[i - 1]!);
        const e = Math.min(
          d.distanceTo(p[i - 1]!.clone().sub(p[i - 2]!)),
          d.distanceTo(p[i + 1]!.clone().sub(p[i]!)),
        );
        if (jerk > turn || e > slip)
          out.push({
            bone,
            frame: i,
            turn: +jerk.toFixed(2),
            slip: +e.toFixed(2),
            was: this.notes[i - 1]!,
            now: this.notes[i]!,
          });
      }
    }
    return out;
  }
}

export const sceneOf = (f: Fighter): string =>
  `${NAME[f.state]}${f.grounded ? "" : "^"}${f.meleeKey ? `:${f.meleeKey}${f.meleeStage}.${f.meleePhase}@${f.moveFrame}` : f.action ? `:${f.action.id}@${f.moveFrame}` : `@${f.stateFrame}`}`;

export function scripted(
  machine: number,
  script: string,
  o: { dist?: number; extra?: number; foe?: string; rival?: number } = {},
): Watch {
  const { w } = rig([machine, null, o.rival ?? (machine === 1 ? 0 : 1)], { dist: o.dist ?? 90 });
  const words = parse(script);
  const other = parse(o.foe ?? "5*1");
  const f = w.fighters[0]!;
  const actor = new Actor(0, f);
  const watch = new Watch(actor);
  for (let i = 0; i < words.length + (o.extra ?? 40); i++) {
    stepWorld(w, [words[i] ?? NEUTRAL, NEUTRAL, other[i] ?? NEUTRAL, NEUTRAL]);
    actor.tick(w, f);
    actor.place(w, f, 1);
    watch.take(sceneOf(f), f.hitstop > 0);
  }
  return watch;
}
