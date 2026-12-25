import type { Scene } from "three/webgpu";
import {
  ST,
  createFighter,
  type Assist,
  type Fighter,
  type Shot,
  type World,
} from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, isMelee, unitsOf } from "#/tuning/index.ts";
import { Actor } from "./actor.ts";
import type { Heed } from "./motion.ts";

interface Helper {
  owner: number;
  team: number;
  body: Fighter;
  actor: Actor;
  lift: number;
}

function take(q: Assist, f: Fighter): void {
  Object.assign(f, {
    x: q.x,
    y: q.y,
    z: q.z,
    vx: q.vx,
    vy: q.vy,
    vz: q.vz,
    yaw: q.yaw,
    target: q.target,
    grounded: 0,
    action: null,
    meleeKey: "",
    meleePhase: 0,
    meleeStage: 0,
    stateFrame: q.stateFrame,
    hp: f.hpMax,
  });
  const card = q.state === "work" ? CARDS.get(q.motion) : undefined;
  f.state = card ? ST.act : q.state === "go" ? ST.rise : ST.fall;
  if (!card) return;
  f.moveFrame = q.motionFrame;
  if (isMelee(card.def)) {
    f.meleeKey = card.key.split(".")[1]!;
    f.meleePhase = q.phase;
  } else f.action = card.def;
}

export class Helpers {
  private list: Helper[] = [];

  constructor(scene: Scene, w: World) {
    for (const f of w.fighters) {
      for (const unit of unitsOf(f.machine)) {
        const machine = MACHINES.findIndex((m) => m.id === unit);
        if (machine < 0) continue;
        const body = createFighter(f.slot, { machine, burst: 0 }, w.stage);
        body.state = ST.dead;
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
    for (const h of this.list) if (h.body.state !== ST.dead) run(h.actor, h.team);
  }

  tick(
    w: World,
    other: (slot: number) => Actor["motion"] | undefined,
    heed: (a: Actor) => Heed,
  ): void {
    for (const h of this.list) {
      const q = w.assists.find((a) => a.owner === h.owner && a.machine === h.body.machine);
      const fresh = h.body.state === ST.dead;
      if (!q) {
        h.body.state = ST.dead;
        continue;
      }
      take(q, h.body);
      h.lift =
        q.state === "come"
          ? (1 - q.stateFrame / SYSTEM.assist.come) ** 2 * 40
          : q.state === "go"
            ? (q.stateFrame / SYSTEM.assist.go) ** 2 * 60
            : 0;
      h.body.y += h.lift;
      if (fresh) h.actor.snap(h.body);
      h.actor.motion.heed = heed(h.actor);
      h.actor.tick(w, h.body, other);
    }
  }

  frame(w: World, alpha: number): void {
    for (const h of this.list) {
      if (h.body.state === ST.dead) h.actor.rig.mesh.visible = false;
      else h.actor.place(w, h.body, alpha);
    }
  }
}

export const barges = (w: World): Shot[] =>
  w.assists
    .filter((q) => q.machine < 0)
    .map((q): Shot => ({
      id: q.id,
      spec: { ...q.spec.shot!, look: "drone", kind: "drone", radius: 2.4, life: 1000 },
      owner: q.owner,
      team: q.team,
      target: q.target,
      tracking: 0,
      x: q.x,
      y: q.y,
      z: q.z,
      prevX: q.x,
      prevY: q.y,
      prevZ: q.z,
      vx: q.vx,
      vy: q.vy,
      vz: q.vz,
      age:
        q.state === "come"
          ? q.stateFrame
          : q.state === "go"
            ? 992 + (q.stateFrame / SYSTEM.assist.go) * 8
            : 100,
      dead: 0,
      hitMask: 0,
      hits: 0,
      hp: q.hp,
      damageRate: 1,
      length: q.yaw,
      source: q.source,
      spawnIndex: 0,
      mirroredLength: 0,
      fuse: 0,
      bearer: -1,
    }));
