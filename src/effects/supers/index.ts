import { Vector3 } from "three/webgpu";
import type { Volleys } from "#/effects/volleys.ts";
import type { Actor } from "#/motion/index.ts";
import { SYSTEM, type ShotSpec } from "#/tuning/index.ts";
import { bySlot, type SimEvent, type World } from "#/sim/index.ts";
import { Ballast } from "./ballast.ts";
import { Bollard } from "./bollard.ts";
import { Capstan } from "./capstan.ts";
import { Davit } from "./davit.ts";
import { Fender } from "./fender.ts";
import { Foghorn } from "./foghorn.ts";
import { Fresnel } from "./fresnel.ts";
import { Halyard } from "./halyard.ts";
import { Kedge } from "./kedge.ts";
import { Limpet } from "./limpet.ts";
import { Outrigger } from "./outrigger.ts";
import { Semaphore } from "./semaphore.ts";
import { Sextant } from "./sextant.ts";
import { Skipjack } from "./skipjack.ts";
import type { Backstage, Round, Scene, Showpiece } from "./showpiece.ts";

const CASTS: Readonly<Record<string, new (b: Backstage, tag: string) => Showpiece>> = {
  ballast: Ballast,
  bollard: Bollard,
  capstan: Capstan,
  davit: Davit,
  fender: Fender,
  foghorn: Foghorn,
  fresnel: Fresnel,
  halyard: Halyard,
  kedge: Kedge,
  limpet: Limpet,
  outrigger: Outrigger,
  semaphore: Semaphore,
  sextant: Sextant,
  skipjack: Skipjack,
};

const SLACK = 6;

interface Act {
  slot: number;
  piece: Showpiece;
  sent: number;
}

export class Supers {
  private readonly volleys: Volleys;
  private readonly acts: Act[] = [];

  constructor(backstage: Omit<Backstage, "model">, actors: readonly Actor[]) {
    this.volleys = backstage.volleys;
    for (const { slot, rig } of actors) {
      const Cast = CASTS[rig.model.id];
      if (Cast)
        this.acts.push({
          slot,
          piece: new Cast({ ...backstage, model: rig.model }, `${rig.model.id}.super`),
          sent: 0,
        });
    }
  }

  private scene(w: World, actors: readonly Actor[], slot: number): Scene {
    const f = bySlot(w, slot)!;
    const foe = bySlot(w, f.moveTarget < 0 ? f.target : f.moveTarget);
    return {
      w,
      f,
      actor: actors.find((a) => a.slot === slot)!,
      foe,
      mark: actors.find((a) => a.slot === foe?.slot),
    };
  }

  shows(w: World, e: SimEvent, actors: readonly Actor[]): boolean {
    if (e.t !== "wall" && e.t !== "blast") return false;
    return this.acts.some(({ slot, piece }) => {
      const r = e.b === slot ? nearest(piece.rounds, e) : undefined;
      return (
        !!r &&
        r.look === e.s &&
        gap(r, e) < r.flight.v.length() + SLACK &&
        piece.grounded(this.scene(w, actors, slot), e, r)
      );
    });
  }

  hear(w: World, e: SimEvent, actors: readonly Actor[]): void {
    for (const act of this.acts) {
      const { slot, piece } = act;
      if (e.t === "super" && e.a === slot) {
        act.sent = 0;
        piece.rounds = [];
        piece.open(this.scene(w, actors, slot));
      } else if (e.t === "shoot" && e.a === slot && e.s.split("|", 1)[0] === piece.tag)
        this.fire(w, e, act, actors);
      else if (e.t === "hit" && e.b === slot && e.s === piece.tag)
        piece.struck(this.scene(w, actors, slot), e, nearest(piece.rounds, e));
    }
  }

  private fire(w: World, e: SimEvent, act: Act, actors: readonly Actor[]): void {
    const { piece } = act;
    const s = this.scene(w, actors, act.slot);
    const look = e.s.split("|")[1]!;
    const spawns = (s.f.action?.id === piece.tag && s.f.action.spawns) || [];
    const n = spawns.some((q) => q.shot.look === look) ? act.sent++ : -1;
    const shot = w.shots.find((q) => q.id === e.b);
    const spec = spawns[n]?.shot;
    const flight = shot
      ? this.volleys.stage(shot.id, piece.takes(shot))
      : spec && spentAtOnce(s, e, spec);
    if (!flight) return;
    const round = {
      n,
      last: n === spawns.length - 1,
      look,
      from: new Vector3(e.x, e.y, e.z).add(flight.off),
      flight,
    };
    piece.rounds.push(round);
    piece.fired(s, round);
  }

  tick(w: World, actors: readonly Actor[]): void {
    for (const { slot, piece } of this.acts) {
      const s = this.scene(w, actors, slot);
      for (const r of piece.rounds) if (!r.flight.live) piece.spent(s, r);
      piece.rounds = piece.rounds.filter((r) => r.flight.live);
      piece.tick(s);
    }
  }

  draw(w: World, actors: readonly Actor[], alpha: number, eye: Vector3): void {
    for (const { slot, piece } of this.acts) piece.draw(this.scene(w, actors, slot), alpha, eye);
  }

  solid(x: number, y: number, z: number): boolean {
    return this.acts.some(({ piece }) => piece.solid(x, y, z));
  }

  clear(): void {
    for (const { piece } of this.acts) {
      piece.rounds = [];
      piece.clear();
    }
  }
}

function spentAtOnce({ f, foe }: Scene, e: SimEvent, spec: ShotSpec): Round["flight"] {
  const now = new Vector3(e.x, e.y, e.z);
  const dir = foe
    ? new Vector3(foe.x, foe.y + SYSTEM.body.center, foe.z).sub(now).normalize()
    : new Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
  return {
    id: e.b,
    spec,
    prev: now.clone(),
    now,
    off: new Vector3(),
    dir,
    v: dir.clone().multiplyScalar(spec.speed),
    age: 0,
    live: false,
    team: f.team,
  };
}

const gap = ({ flight: { now } }: Round, e: SimEvent): number =>
  Math.hypot(now.x - e.x, now.y - e.y, now.z - e.z);
const nearest = (rounds: readonly Round[], e: SimEvent): Round | undefined =>
  rounds.reduce<Round | undefined>((q, r) => (q && gap(q, e) <= gap(r, e) ? q : r), undefined);
