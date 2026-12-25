import type { Scene } from "three/webgpu";
import { CARDS, MACHINES, SYSTEM, isMelee, unitsOf } from "../tuning.ts";
import { ST, type Assist, type Fighter, type Shot, type World, createFighter } from "../sim/state.ts";
import { Actor } from "./actor.ts";
import type { Heed } from "./motion.ts";

const R = SYSTEM.assist;

interface Helper {
  owner: number;
  team: number;
  body: Fighter;
  actor: Actor;
  lift: number;
}

function take(q: Assist, f: Fighter): void {
  Object.assign(f, { x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, yaw: q.yaw, target: q.target, grounded: 0, act: null, mk: "", mPhase: 0, mStage: 0, sf: q.sf, hp: f.hpMax });
  const card = q.state === "work" ? CARDS.get(q.act) : undefined;
  f.st = card ? ST.act : q.state === "go" ? ST.rise : ST.fall;
  if (!card) return;
  f.af = q.af;
  if (isMelee(card.def)) {
    f.mk = card.key.split(".")[1]!;
    f.mPhase = q.phase;
  } else f.act = card.def;
}

export class Helpers {
  private list: Helper[] = [];

  constructor(scene: Scene, w: World) {
    for (const f of w.fighters) {
      for (const unit of unitsOf(f.machine)) {
        const machine = MACHINES.findIndex((m) => m.id === unit);
        if (machine < 0) continue;
        const body = createFighter(f.slot, { machine, burst: 0 }, w.stage);
        body.st = ST.dead;
        const actor = new Actor(-1, body);
        actor.rig.mesh.visible = false;
        actor.rig.mesh.freeze();
        scene.add(actor.rig.mesh);
        this.list.push({ owner: f.slot, team: f.team, body, actor, lift: 0 });
      }
    }
  }

  each(run: (a: Actor, team: number) => void): void {
    for (const h of this.list) run(h.actor, h.team);
  }

  present(run: (a: Actor, team: number) => void): void {
    for (const h of this.list) if (h.body.st !== ST.dead) run(h.actor, h.team);
  }

  tick(w: World, other: (slot: number) => Actor["motion"] | undefined, heed: (a: Actor) => Heed): void {
    for (const h of this.list) {
      const q = w.assists.find((a) => a.owner === h.owner && a.machine === h.body.machine);
      const fresh = h.body.st === ST.dead;
      if (!q) {
        h.body.st = ST.dead;
        continue;
      }
      take(q, h.body);
      h.lift = q.state === "come" ? (1 - q.sf / R.come) ** 2 * 40 : q.state === "go" ? (q.sf / R.go) ** 2 * 60 : 0;
      h.body.y += h.lift;
      if (fresh) h.actor.snap(h.body);
      h.actor.motion.heed = heed(h.actor);
      h.actor.tick(w, h.body, other);
    }
  }

  frame(w: World, alpha: number): void {
    for (const h of this.list) {
      if (h.body.st === ST.dead) h.actor.rig.mesh.visible = false;
      else h.actor.place(w, h.body, alpha);
    }
  }
}

export const barges = (w: World): Shot[] =>
  w.assists.filter((q) => q.machine < 0).map((q): Shot => ({
    id: q.id, spec: { ...q.spec.shot!, look: "drone", kind: "drone", radius: 2.4, life: 1000 }, owner: q.owner, team: q.team, target: q.target, track: 0, x: q.x, y: q.y, z: q.z, px: q.x, py: q.y, pz: q.z,
    vx: q.vx, vy: q.vy, vz: q.vz, age: q.state === "come" ? q.sf : q.state === "go" ? 992 + (q.sf / R.go) * 8 : 100, dead: 0, hitMask: 0, hits: 0, hp: q.hp, rate: 1, length: q.yaw, source: q.source, spot: 0, after: 0, fuse: 0, on: -1,
  }));
