import { uniform } from "three/tsl";
import { InstancedMesh, Matrix4, Quaternion, Vector3, type Group } from "three/webgpu";
import { ROUNDS, munition } from "#/mech/index.ts";
import { barges, mechMaterial, type Actor } from "#/motion/index.ts";
import { GUEST, HAZY, Marks, pierce, stamped, type F1 } from "#/render/index.ts";
import { radiusOf, type Shot, type World } from "#/sim/index.ts";
import { MOVES } from "#/stage/index.ts";
import { CARDS, isMelee, type Look } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";
import { bell, blares } from "./blare.ts";
import { eager, guard, halo, loose, plates, strain } from "./cling.ts";
import { bonfire } from "./fire.ts";
import type { Kit } from "./kit.ts";
import { Mirage } from "./mirage.ts";
import { orrery } from "./orrery.ts";
import { Pools, brim } from "./pools.ts";
import { Shells } from "./pulse.ts";
import { lingers, reach, thread } from "./ray.ts";
import {
  STILL,
  burning,
  cladding,
  flightOf,
  gearOf,
  kindle,
  leastAt,
  pose,
  rim,
  shaft,
  shed,
  shone,
  sideOf,
  signOf,
  smoulders,
  stand,
  steam,
  swell,
  swelling,
  thump,
  trackOf,
  trod,
  upright,
  web,
  type Course,
  type Track,
} from "./shots/index.ts";
import { peal } from "./torrent.ts";
import { breaker } from "./wave.ts";

const MOST = 96;
const SHORT = 11;
const KEEP: Partial<Record<Look, number>> = {
  missile: 26,
  claw: 18,
  flare: 30,
  torpedo: 26,
  lob: 20,
  lamp: 34,
  star: 16,
};
type Trace = readonly [root: number, tip: number, floor: number, alpha: number];
const TRACE: Partial<Record<Look, Trace>> = {
  missile: [0.18, 0.5, 0, 0.4],
  claw: [0.3, 0.7, 0, 0.5],
  flare: [0, 0.6, 0.7, 0.8],
  torpedo: [0.18, 0.5, 0, 0.4],
  stone: [0, 0.7, 0.7, 0.6],
  fin: [0.1, 0.55, 0.8, 0.75],
  lob: [0.1, 0.6, 0.8, 0.75],
  lamp: [0.15, 1.5, 0.7, 0.62],
  star: [0, 2.3, 0.7, 0.6],
};
const RUSH = { trace: [0.12, 1.15, 1, 0.92] as Trace, keep: 13 };
const LANDED = new Set(["weight", "hook"]);

const lures = (id: string): boolean =>
  [...CARDS.values()].some(
    ({ id: card, def }) =>
      card.startsWith(`${id}.`) && !isMelee(def) && def.spawns?.some((s) => s.shot.lure),
  );
const keepOf = ({ gear, source, look }: Track): number =>
  gear?.name === "rush" ? RUSH.keep : (signOf(source, look)?.keep ?? KEEP[look] ?? SHORT);
const spinOf = ({ look, spec }: Track): number => {
  if (look === "blade") return 0.52;
  if (spec.kind === "lob") return 0.16;
  return look === "buoy" ? 0.12 : look === "stone" ? 0.42 : 0.03;
};

export class Volleys {
  private readonly kit: Kit;
  private readonly tracks = new Map<number, Track>();
  private readonly fired = new Map<number, number>();
  private readonly solids: Record<string, InstancedMesh> = {};
  private readonly codes = [uniform(1), uniform(1)];
  private readonly pools: Pools;
  private readonly shells: Shells;
  private readonly mirages = new Map<number, Mirage>();
  fresh = false;
  private readonly props: { name: string; at: Vector3; q: Quaternion; size: number }[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly turn = new Quaternion();
  private readonly s = new Vector3();

  constructor(group: Group, kit: Kit, actors: readonly Actor[]) {
    this.kit = kit;
    this.pools = new Pools(kit.air, kit.sides, 3);
    this.shells = new Shells(kit.air, kit.sides, 5);
    group.add(this.pools.mesh, this.shells.mesh);
    for (const a of actors)
      if (lures(a.rig.model.id)) {
        const m = new Mirage(a.rig, kit.sides);
        this.mirages.set(a.slot, m);
        group.add(m.mesh);
      }
    this.codes.forEach((code, team) => {
      const { material, uniforms } = mechMaterial(null, 1, true);
      material.mrtNode = stamped(code as unknown as F1);
      pierce(material, HAZY);
      uniforms.dust.value = 0;
      uniforms.heat.value = 1;
      for (const name of ROUNDS) {
        const mesh = new InstancedMesh(munition(name), material, MOST);
        mesh.count = 0;
        mesh.visible = false;
        mesh.castShadow = true;
        mesh.layers.enable(MOVES);
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.solids[`${name}${team}`] = mesh;
        group.add(mesh);
      }
    });
  }

  face(team: number): void {
    this.codes.forEach((code, t) => (code.value = Marks.code(GUEST + (t === team ? 0 : 1))));
  }

  present(run: (at: Vector3, r: number, team: number) => void): void {
    for (const t of this.tracks.values())
      if (t.live && t.body) run(t.now, t.look === "wall" ? 16 : t.look === "drone" ? 9 : 4, t.team);
  }

  clad(slot: number): boolean {
    return [...this.tracks.values()].some((t) => t.live && t.on === slot && cladding(t));
  }

  launch(s: Shot, off = new Vector3()): Track {
    const nth = this.fired.get(s.owner) ?? 0;
    this.fired.set(s.owner, nth + 1);
    const t = trackOf(s, off, nth);
    this.tracks.set(s.id, t);
    return t;
  }

  stage(id: number, staged: boolean): Course | undefined {
    const t = this.tracks.get(id);
    if (t) t.staged = staged;
    return t;
  }

  hold(id: number, off: Vector3): void {
    this.tracks.get(id)?.off.copy(off);
  }

  clear(): void {
    this.tracks.clear();
    this.fired.clear();
    this.pools.clear();
  }

  tick(w: World): void {
    const { kit } = this;
    this.fresh = true;
    this.pools.tick(w);
    const live = new Set<number>();
    for (const s of [...w.shots, ...barges(w)]) {
      live.add(s.id);
      const t = this.tracks.get(s.id) ?? this.met(w, s);
      this.follow(w, s, t);
      const gear = gearOf(s.spec, s.age);
      if (gear?.name === "rush" && t.gear?.name !== "rush") kindle(kit, t);
      t.gear = gear;
      trod(t, keepOf(t));
      if (t.staged) continue;
      shed(kit, w, s, t);
      if (t.v.lengthSq() > STILL * STILL) signOf(t.source, t.look)?.leave?.(kit, t);
    }
    for (const t of this.tracks.values()) if (!live.has(t.id)) this.lapse(w, t);
  }

  private met(w: World, s: Shot): Track {
    const t = this.launch(s);
    if (t.body && LANDED.has(t.body) && s.spec.kind === "drone" && s.age < 12)
      thump(this.kit, w, s);
    for (const q of this.tracks.values())
      if (
        q.keen > 0 &&
        [q.spec.child, q.spec.child?.last].includes(s.spec) &&
        q.now.distanceTo(t.now) < 12
      ) {
        loose(this.kit, w, s);
        break;
      }
    return t;
  }

  private follow(w: World, s: Shot, t: Track): void {
    const { kit } = this;
    t.prev.copy(t.now);
    t.now.set(s.x, s.y, s.z);
    t.step.subVectors(t.now, t.prev);
    if (cladding(t))
      guard(
        kit,
        w,
        t,
        s.hp,
        w.events.find((e) => e.t === "deflect" && e.a === s.bearer),
      );
    if (s.spec.relay || s.spec.wary) {
      t.keen = eager(w, s);
      if (t.keen > 0) strain(kit, w, s, t.keen);
    }
    t.v.set(s.vx, s.vy, s.vz);
    Object.assign(t, {
      spec: s.spec,
      age: s.age,
      hp: s.hp,
      length: s.length,
      after: s.mirroredLength,
      target: s.target,
      live: true,
      dying: 0,
    });
    t.turn.set(s.prevX, s.prevY, s.prevZ);
    if (s.spec.kind !== "laser") t.off.multiplyScalar(0.8);
    if (t.v.lengthSq() > 0) t.dir.copy(t.v).normalize();
    t.roll += spinOf(t);
    t.homing += ((s.tracking ? 1 : 0) - t.homing) * 0.3;
  }

  private lapse(w: World, t: Track): void {
    if (t.live && cladding(t) && t.age < t.spec.life - 1)
      guard(
        this.kit,
        w,
        t,
        0,
        w.events.find((e) => e.t === "deflect" && e.a === t.on),
      );
    if (t.live && t.look === "ray") reach(w, t);
    t.live = false;
    t.dying++;
    steam(this.kit, w.stage, t);
    t.pts.shift();
    const spent =
      t.look === "ray"
        ? !lingers(t)
        : t.look === "pulse"
          ? !swelling(t)
          : t.dying > 6 && t.pts.length < 2 && !smoulders(t);
    if (spent) this.tracks.delete(t.id);
  }

  frame(w: World, actors: readonly Actor[], alpha: number, eye: Vector3): void {
    const counts: Record<string, number> = {};
    this.pools.frame(w.frame + alpha);
    this.shells.begin();
    for (const t of this.tracks.values())
      if (!t.staged) this.draw(w, actors, t, alpha, eye, counts);
    for (const { name, at, q, size } of this.props) this.put(counts, name, at, q, size);
    this.props.length = 0;
    this.shells.end();
    this.fresh = false;
    for (const m of this.mirages.values()) if (!this.tracks.get(m.id)?.live) m.snuff();
    for (const [name, mesh] of Object.entries(this.solids)) {
      mesh.count = counts[name] ?? 0;
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private draw(
    w: World,
    actors: readonly Actor[],
    t: Track,
    alpha: number,
    eye: Vector3,
    counts: Record<string, number>,
  ): void {
    const { kit, fresh } = this;
    const { look, spec, dir } = t;
    const p = new Vector3().lerpVectors(t.prev, t.now, alpha).add(t.off);
    const floor = leastAt(p, eye);
    const moving = t.v.lengthSq() > STILL * STILL;
    const sign = moving ? signOf(t.source, look) : undefined;
    if (sign && t.pts.length > 1) sign.draw(flightOf(kit, t, p, alpha, eye, sign.keep, fresh));
    if (moving) this.trace(t, p, floor);
    if (look === "pulse") return swell(kit, this.shells, w, t, floor, alpha);
    if (look === "ray") return thread(kit, t, p, eye, fresh);
    if (look === "wave")
      return (blares(t.source) ? bell : peal)(
        kit,
        t,
        xyz(p),
        xyz(dir),
        radiusOf({ spec, age: t.age + alpha }),
        (t.live ? 1 : Math.max(0, 1 - t.dying / 7)) * Math.min(1, (spec.life - t.age) / 10),
        floor,
      );
    if (look === "laser") return shaft(kit, w.stage, t, p, alpha, eye);
    if (!t.live) return;
    if (look === "surf") return breaker(kit, w.stage, t, p, alpha, eye);
    if (look === "star")
      return orrery(kit, t.team, p, spec.radius, shone(t), w.frame + alpha + t.id, eye, fresh);
    if (cladding(t)) return this.board(w, t, p, alpha, counts);
    if (look === "net") return web(kit, t, p, floor, alpha);
    if (look === "fog")
      rim(kit, w, t, floor, 0.3 + 0.7 * Math.min(1, t.age / 30, (spec.life - t.age) / 60), 0.8);
    if (look === "pool") rim(kit, w, t, floor, brim(t), 1);
    if (look === "blaze") {
      rim(kit, w, t, floor, Math.min(1, 0.4 + t.age / 10, (spec.life - t.age) / 20), 1);
      bonfire(kit, w.stage, xyz(t.now), spec.radius, burning(t), w.frame + alpha, t.id % 7);
    }
    const mirage = spec.lure && this.mirages.get(t.owner);
    if (mirage) return stand(kit, mirage, t, p, alpha, w.frame, fresh);
    if (!t.body) return;
    const from = (): Vector3 | undefined => this.lead(t, actors, alpha);
    const size = pose(kit, this.q, { w, actors, t, alpha, p, floor, fresh, from });
    this.put(counts, `${t.body}${t.team}`, p, this.q, size);
  }

  private trace(t: Track, p: Vector3, floor: number): void {
    const trace = t.gear?.name === "rush" ? RUSH.trace : TRACE[t.look];
    if (!trace || t.pts.length < 2) return;
    const [root, tip, least, alpha] = trace;
    const wide = Math.max(tip, floor * least);
    const fade = t.live ? 1 : Math.max(0, 1 - t.dying / 7);
    this.kit.trails.add(
      t.live ? [...t.pts.slice(0, -1), p] : t.pts,
      (k) => root + k * wide,
      sideOf(this.kit, t),
      (k) => k * alpha * fade,
    );
  }

  prop(name: string, team: number, at: Vector3, q: Quaternion, size: number): void {
    this.props.push({ name: `${name}${team}`, at, q, size });
  }

  private put(
    counts: Record<string, number>,
    name: string,
    at: Vector3,
    q: Quaternion,
    size: number,
  ): void {
    const i = counts[name] ?? 0;
    if (i >= MOST) return;
    counts[name] = i + 1;
    this.solids[name]!.setMatrixAt(i, this.m.compose(at, q, this.s.setScalar(size)));
  }

  private board(
    w: World,
    t: Track,
    p: Vector3,
    alpha: number,
    counts: Record<string, number>,
  ): void {
    halo(this.kit, t, alpha, p);
    for (const { at, yaw, lean, size } of plates(t, w.frame, alpha, p)) {
      upright(this.q, yaw).multiply(this.turn.setFromAxisAngle(this.s.set(1, 0, 0), lean));
      this.put(counts, `${t.body}${t.team}`, at, this.q, size);
    }
  }

  private lead(t: Track, actors: readonly Actor[], alpha: number): Vector3 | undefined {
    let best: Track | undefined;
    for (const q of this.tracks.values())
      if (q.live && q.spec.rope && q.owner === t.owner && q.id < t.id && (!best || q.id > best.id))
        best = q;
    return best
      ? new Vector3().lerpVectors(best.prev, best.now, alpha)
      : actors.find((a) => a.slot === t.owner)?.point("@pelvis");
  }
}
