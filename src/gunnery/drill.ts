import { Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { muzzlesOf } from "#/effects/index.muzzles.ts";
import { DEG } from "#/math.ts";
import { Actor, actOf } from "#/motion/index.ts";
import { NEUTRAL, type Fighter, type World } from "#/sim/index.ts";
import { enter, parse, rig, type Rig } from "#/trials/index.ts";
import { CARDS, isMelee, trained, type ActionDef, type MoveCard } from "#/tuning/index.ts";
import { FAR, ROUTES, flee, hover, type RouteName } from "./routes.ts";

const LONG = 260;
const WARM = 16;
const STILL: RouteName = "止まる";
const MOVING = (Object.keys(ROUTES) as RouteName[]).filter((s) => s !== STILL);

export interface Seen {
  card: string;
  scene: RouteName;
  shots: number;
  gap: number;
  off: number;
  rise: number;
  dip: number;
  twist: number;
  inward: number;
  outward: number;
  jerk: number;
}
type Zero = Map<string, Vector3>;

const turnOf = (a: Actor, bone: string): Quaternion =>
  new Quaternion().setFromRotationMatrix(
    new Matrix4().extractRotation(a.rig.bones[bone]!.matrixWorld),
  );
const boneOf = (a: Actor, muzzle: string): string =>
  muzzle.startsWith("@") ? muzzle.slice(1) : a.rig.model.muzzles[muzzle]!.bone;

const defOf = (c: MoveCard): ActionDef => c.def as ActionDef;
export const aims = (c: MoveCard): boolean =>
  !isMelee(c.def) &&
  !!c.def.spawns?.some(trained) &&
  !!muzzlesOf(c.id) &&
  !!actOf(c.id, c.def.weapon).aim;

function look(w: World, f: Fighter, a: Actor, zero: Zero, seen: Seen, known: Set<number>): void {
  const still = seen.scene === STILL;
  for (const s of w.shots) {
    const beam = s.spec.kind === "laser";
    if (s.owner !== f.slot || s.source !== seen.card || (known.has(s.id) && !beam)) continue;
    const { yaw = 0, pitch = 0 } = defOf(CARDS.get(seen.card)!).spawns![s.spawnIndex]!;
    if (!known.has(s.id)) seen.shots++;
    known.add(s.id);
    const way = new Vector3(s.vx, s.vy, s.vz).normalize();
    const from = beam ? new Vector3(s.x, s.y, s.z) : new Vector3(s.prevX, s.prevY, s.prevZ);
    let [gap, off] = [Infinity, Infinity];
    for (const name of muzzlesOf(seen.card)!) {
      const turn = turnOf(a, boneOf(a, name));
      if (still && !zero.has(name))
        zero.set(name, way.clone().applyQuaternion(turn.clone().invert()));
      const axis = zero.get(name);
      const at = a.point(name).sub(from);
      const wide = at.addScaledVector(way, -at.dot(way)).length();
      if (wide >= gap) continue;
      gap = wide;
      off = axis ? axis.clone().applyQuaternion(turn).angleTo(way) / DEG : 0;
    }
    seen.gap = Math.max(seen.gap, gap);
    if (yaw || pitch) continue;
    seen.off = Math.max(seen.off, off);
    seen.rise = Math.max(seen.rise, Math.asin(way.y) / DEG);
    seen.dip = Math.max(seen.dip, -Math.asin(way.y) / DEG);
  }
}

function strain(a: Actor, seen: Seen, was: Map<string, Quaternion>): void {
  const [pelvis, chest] = [turnOf(a, "pelvis"), turnOf(a, "chest")];
  const front = new Vector3(0, 0, 1).applyQuaternion(chest).applyQuaternion(pelvis.invert());
  seen.twist = Math.max(seen.twist, Math.abs(Math.atan2(front.x, front.z)) / DEG);
  const inv = chest.clone().invert();
  const { aim } = a.motion.deed ?? {};
  for (const m of ["R", "L"] as const) {
    if (aim !== m && aim !== "both") continue;
    const now = inv.clone().multiply(turnOf(a, `shoulder${m}`));
    const before = was.get(m);
    if (before) seen.jerk = Math.max(seen.jerk, before.angleTo(now) / DEG);
    was.set(m, now);
    const arm = a
      .point(`@wrist${m}`)
      .sub(a.point(`@shoulder${m}`))
      .normalize();
    arm.applyQuaternion(inv);
    if (Math.hypot(arm.x, arm.z) < 0.5) continue;
    const out = Math.atan2(m === "R" ? -arm.x : arm.x, arm.z) / DEG;
    seen.outward = Math.max(seen.outward, out);
    seen.inward = Math.max(seen.inward, -out);
  }
}

function setUp(c: MoveCard, scene: RouteName): Rig {
  const r = rig([c.machine, null, c.machine === 1 ? 0 : 1, null], { dist: FAR });
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  Object.assign(me, { x: 0, z: 0, yaw: 0 });
  Object.assign(foe, { x: 0, z: FAR, yaw: Math.PI, hp: 9999, hpMax: 9999 });
  hover(me, scene);
  return r;
}

export function shoot(c: MoveCard, scene: RouteName, zero: Zero): Seen {
  const def = defOf(c);
  const r = setUp(c, scene);
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  const actor = new Actor(me.slot, me);
  r.play(["5*2"]);
  const words = parse(enter(me, c));
  const seen: Seen = {
    card: c.id,
    scene,
    shots: 0,
    gap: 0,
    off: 0,
    rise: 0,
    dip: 0,
    twist: 0,
    inward: 0,
    outward: 0,
    jerk: 0,
  };
  const known = new Set<number>();
  const turns = new Map<string, Quaternion>();
  const end = Math.max(...def.spawns!.map((s) => s.at + (s.shot.kind === "laser" ? 24 : 2)));
  for (let [t, n] = [0, 0]; t < LONG; t++) {
    const on = me.action === def;
    if (n && (!on || me.moveFrame > end)) break;
    if (on) n++;
    else hover(me, scene);
    flee(foe, scene, n, () => r.step([words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]));
    if (on || me.action || t > words.length - WARM) actor.tick(r.w, me);
    if (me.action !== def) continue;
    actor.place(r.w, me, 1);
    look(r.w, me, actor, zero, seen, known);
    if (me.moveFrame > def.start * 0.75) strain(actor, seen, turns);
  }
  return seen;
}

export function drill(machine: number, routes: readonly RouteName[] = MOVING): Seen[] {
  const zero: Zero = new Map();
  return [...CARDS.values()]
    .filter((c) => c.machine === machine && aims(c))
    .flatMap((c) => [STILL, ...routes].map((s) => shoot(c, s, zero)));
}
