import type { Object3D } from "three/webgpu";
import { muzzle, type Assist, type Shot, type World } from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, isMelee, unitsOf } from "#/tuning/index.ts";
import { Actor } from "./actor.ts";
import { Errand } from "./errand.ts";
import type { Heed } from "./motion.ts";

const FIRST = 4;
const TWICE = 2;
const STUNG = 0.5;
const HEART = 9;

interface Helper {
  team: number;
  errand: Errand;
  actor: Actor;
  hp: number;
}

const bodiesOf = (machine: number, unit: string): number =>
  Math.min(
    TWICE,
    [...CARDS.values()].reduce(
      (n, { machine: caller, def }) =>
        caller === machine && !isMelee(def) && def.assist?.some((q) => q.unit === unit)
          ? n + (def.ammo?.max ?? 1)
          : n,
      0,
    ),
  );

export class Helpers {
  private readonly list: Helper[] = [];

  constructor(scene: Object3D, w: World) {
    for (const f of w.fighters)
      for (const unit of unitsOf(f.machine)) {
        const machine = MACHINES.findIndex((m) => m.id === unit);
        if (machine < 0) continue;
        for (let n = bodiesOf(f.machine, unit); n > 0; n--) {
          const errand = new Errand(FIRST + this.list.length, f, machine, w);
          const actor = new Actor(errand.body.slot, errand.body);
          actor.rig.mesh.visible = false;
          actor.rig.mesh.freeze();
          scene.add(actor.rig.mesh);
          this.list.push({ team: f.team, errand, actor, hp: 0 });
        }
      }
  }

  private get busy(): Helper[] {
    return this.list.filter((h) => h.errand.on);
  }

  get all(): Actor[] {
    return this.list.map((h) => h.actor);
  }

  get out(): Actor[] {
    return this.busy.map((h) => h.actor);
  }

  each(run: (a: Actor, team: number) => void): void {
    for (const h of this.list) run(h.actor, h.team);
  }

  present(run: (a: Actor, team: number) => void): void {
    for (const h of this.busy) run(h.actor, h.team);
  }

  faded(slot: number): number {
    return this.busy.find((h) => h.actor.slot === slot)?.errand.faded ?? 0;
  }

  join(w: World): World {
    const bodies = this.busy.map((h) => h.errand.body);
    return bodies.length ? { ...w, fighters: [...w.fighters, ...bodies] } : w;
  }

  follow(w: World): World {
    for (const h of this.list) h.errand.tick(w);
    for (const q of w.assists) this.hail(w, q);
    const errands = this.busy.map((h) => h.errand);
    if (!errands.length) return w;
    const events = [
      ...w.events.map((e) => errands.reduce((told, one) => one.claims(told), e)),
      ...errands.flatMap((one) => one.told),
    ];
    return { ...this.join(w), events };
  }

  private hail(w: World, q: Assist): void {
    if (q.machine < 0 || q.state === "go" || this.list.some((h) => h.errand.id === q.id)) return;
    const [h] = this.list
      .filter(
        ({ errand: { owner, unit, spare } }) => owner === q.owner && unit === q.machine && spare,
      )
      .toSorted((a, b) => b.errand.spare - a.errand.spare);
    if (!h) return;
    h.errand.take(w, q);
    h.actor.snap(h.errand.body);
    h.hp = q.hp;
  }

  tick(
    w: World,
    other: (slot: number) => Actor["motion"] | undefined,
    heed: (a: Actor) => Heed,
  ): void {
    for (const h of this.list) {
      const { actor, errand } = h;
      const { body } = errand;
      actor.motion.heed = heed(actor);
      actor.tick(w, body, other);
      const left = w.assists.find((q) => q.id === errand.id)?.hp ?? h.hp;
      if (errand.on && left < h.hp)
        actor.hit(-Math.sin(body.yaw), -Math.cos(body.yaw), STUNG, [
          body.x,
          body.y + HEART,
          body.z,
        ]);
      h.hp = left;
    }
  }

  frame(w: World, alpha: number): void {
    for (const { actor, errand } of this.list)
      if (errand.on) actor.place(w, errand.body, alpha);
      else actor.rig.mesh.visible = false;
  }

  clear(): void {
    for (const { errand } of this.list) errand.release();
  }
}

const BARGE = { back: 38, up: 15, out: 12, over: 992, dim: 8 };

function barge(q: Assist): Shot {
  const { come, go } = SYSTEM.assist;
  const [k, way] =
    q.state === "come"
      ? [1 - q.stateFrame / come, 1]
      : q.state === "go"
        ? [q.stateFrame / go, -1]
        : [0, 0];
  const aside = Math.sign(q.spec.from[0]) * q.side * BARGE.out;
  const off = muzzle({ x: 0, y: 0, z: 0, yaw: q.yaw }, [aside, BARGE.up, -BARGE.back]);
  const [x, y, z] = off.map((n) => n * k * k) as [number, number, number];
  const [vx, vy, vz] = off.map((n) => (-2 * way * n * k) / come) as [number, number, number];
  return {
    id: q.id,
    spec: { ...q.spec.shot!, look: "drone", kind: "drone", radius: 2.4, life: 1000 },
    owner: q.owner,
    team: q.team,
    target: q.target,
    tracking: 0,
    lostFor: 0,
    x: q.x + x,
    y: q.y + y,
    z: q.z + z,
    prevX: q.x + x - vx,
    prevY: q.y + y - vy,
    prevZ: q.z + z - vz,
    vx: q.vx + vx,
    vy: q.vy + vy,
    vz: q.vz + vz,
    age:
      q.state === "come"
        ? q.stateFrame * 2
        : q.state === "go"
          ? BARGE.over + Math.max(0, (2 * k - 1) * BARGE.dim)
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
  };
}

export const barges = (w: World): Shot[] => w.assists.filter((q) => q.machine < 0).map(barge);
