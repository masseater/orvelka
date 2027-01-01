import { Group, type Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import { hidden, type V } from "#/render/index.ts";
import {
  ST,
  alive,
  armored,
  bySlot,
  legsOf,
  spec,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import type { Arena, StageLook, Thud } from "#/stage/index.ts";
import { afflict, ails } from "./ails.ts";
import { barriers } from "./barriers.ts";
import { engulf } from "./bite.ts";
import { Blades } from "./blades.ts";
import { refit } from "./boat.ts";
import { Echoes } from "./echoes.ts";
import { under } from "./fighters.ts";
import { thrown } from "./flung.ts";
import { Footwork } from "./footwork.ts";
import { Gunfire } from "./gunfire.ts";
import { halo } from "./halo.ts";
import { clash, fizzle, hurt, parry, strikeWall } from "./hits.ts";
import { recall, seek } from "./homing.ts";
import { jets, tintOf } from "./jets.ts";
import { Kit, type Ground, type Shake } from "./kit.ts";
import { Mantle } from "./mirage.ts";
import { glint, shift, tow } from "./modes.ts";
import { part } from "./parting.ts";
import { Pillars } from "./pillars.ts";
import { Pointblank } from "./pointblank.ts";
import { holdOut } from "./rally.ts";
import { aura, rouse } from "./roused.ts";
import { Rubble, thud } from "./rubble.ts";
import { crumble, demise, smolder, wreckage } from "./ruin.ts";
import { Sand, keel } from "./sand.ts";
import { HUES, Seams, mark } from "./seams.ts";
import { brim, drench, erupt, waterline } from "./stand.ts";
import { Supers } from "./supers/index.ts";
import { gather, telegraph } from "./telegraph.ts";
import { moor } from "./tethers.ts";
import { Volleys } from "./volleys.ts";
import { Wakes } from "./wakes.ts";
import { coil, wound } from "./winding.ts";

export class Effects {
  readonly group = new Group();
  readonly kit: Kit;
  private readonly volleys: Volleys;
  private readonly gunfire: Gunfire;
  private readonly supers: Supers;
  private readonly footwork: Footwork;
  private readonly blades: Blades;
  private readonly wakes: Wakes;
  private readonly pillars: Pillars;
  private readonly pointblank: Pointblank;
  private readonly sand: Sand;
  private readonly rubble: Rubble;
  private readonly echoes: Echoes;
  private readonly mantles: ReadonlyMap<number, Mantle>;
  private readonly seams = new Seams();
  private readonly field: Arena["field"];

  constructor(
    { scene, mirror, ...ground }: Ground & Pick<Arena, "scene" | "mirror">,
    look: StageLook,
    actors: readonly Actor[] = [],
  ) {
    const { field } = ground;
    const kit = new Kit(this.group, look, ground);
    this.kit = kit;
    this.field = field;
    this.sand = new Sand(kit);
    this.rubble = new Rubble(kit, field);
    this.volleys = new Volleys(this.group, kit, actors);
    this.gunfire = new Gunfire(kit, this.volleys);
    this.supers = new Supers({ group: this.group, kit, volleys: this.volleys, mirror }, actors);
    this.echoes = new Echoes(this.group, kit.sides, actors);
    this.footwork = new Footwork(this.group, kit, this.echoes);
    this.blades = new Blades(kit);
    this.wakes = new Wakes(kit);
    this.pillars = new Pillars(kit);
    this.pointblank = new Pointblank(kit);
    this.mantles = new Map(actors.map((a) => [a.slot, new Mantle(a.rig)]));
    mirror.asides.push(hidden(kit.marks.mesh), hidden(this.footwork.prints.mesh), () =>
      kit.peek.whole(),
    );
    scene.add(this.group);
  }

  get shakes(): Shake[] {
    return this.kit.shakes;
  }

  face(team: number): void {
    this.kit.sides.face(team);
    this.volleys.face(team);
  }

  peek(mark: Vector3 | null, self: Vector3 | null, staged: boolean): void {
    this.kit.peek.at(mark, self, staged);
  }

  veil(slot: number, k: number): void {
    this.kit.peek.veil(slot, k);
  }

  dim(k: number): void {
    this.kit.dim = k;
  }

  solid(x: number, y: number, z: number): boolean {
    return this.supers.solid(x, y, z);
  }

  present(run: (at: Vector3, r: number, team: number) => void): void {
    this.volleys.present(run);
  }

  thud(w: World, at: { x: number; y: number; z: number }): void {
    thud(this.kit, w, at);
  }

  graze(at: V, way: V, speed: number): void {
    const k = clamp(speed / 3, 0, 1);
    if (k > 0.25)
      this.kit.spume(at, Math.round(5 + 9 * k), {
        stage: this.field,
        way: [way[0], 1, way[2]],
        speed: 0.7 + 0.8 * k,
        size: 1.5 + 1.3 * k,
        spread: 0.9,
        life: 30,
      });
  }

  clear(): void {
    this.kit.clear();
    this.volleys.clear();
    this.supers.clear();
    this.footwork.clear();
    this.blades.clear();
    this.wakes.clear();
    this.pillars.clear();
    this.pointblank.clear();
    this.sand.clear();
    this.echoes.clear();
    for (const m of this.mantles.values()) m.clear();
    this.seams.clear();
    this.rubble.clear();
  }

  tick(w: World, actors: readonly Actor[], thuds: readonly Thud[] = []): void {
    this.kit.tick();
    for (const e of w.events) {
      if (e.t === "chip" || e.t === "crumble") {
        this.rubble.struck(w, e);
        continue;
      }
      if (!this.supers.shows(w, e, actors)) this.hear(w, e, actors);
      this.supers.hear(w, e, actors);
      this.join(w, e);
    }
    this.rubble.landed(w, thuds);
    this.seams.tick(w);
    this.volleys.tick(w);
    this.supers.tick(w, actors);
    this.gunfire.holdBeams(w, actors);
    this.echoes.tick();
    this.pillars.tick();
    this.pointblank.tick();
    this.footwork.fade();
    for (const a of actors) this.follow(w, bySlot(w, a.slot)!, a);
  }

  frame(w: World, actors: readonly Actor[], alpha: number, eye: Vector3): void {
    const { kit } = this;
    kit.open(alpha);
    for (const a of actors) moor(kit, this.volleys, bySlot(w, a.slot)!, a, actors, alpha);
    this.supers.draw(w, actors, alpha, eye);
    this.volleys.frame(w, actors, alpha, eye);
    for (const a of actors) {
      const f = bySlot(w, a.slot)!;
      telegraph(kit, w, f, a, actors, eye);
      if (f.state !== ST.dead) this.dress(w, f, a, eye);
      this.pointblank.vent(f, a, alpha);
      this.sand.draw(a.slot, alpha);
    }
    this.pillars.draw(alpha);
    this.pointblank.draw(alpha);
    this.footwork.draw(alpha);
    kit.close();
    kit.eye(alpha, eye);
  }

  eye(alpha: number, eye: Vector3): void {
    this.kit.eye(alpha, eye);
  }

  private hear(w: World, e: SimEvent, actors: readonly Actor[]): void {
    const { kit, footwork } = this;
    const f = e.a >= 0 ? bySlot(w, e.a) : undefined;
    const actor = actors.find((a) => a.slot === e.a);
    switch (e.t) {
      case "shoot":
        return this.gunfire.fire(w, e, f, actor);
      case "load":
        if (f && actor && e.v) this.gunfire.rammed(w, f, actor, e.s);
        return;
      case "backfire":
        if (f && actor) this.pointblank.backfire(w, f, actor);
        return;
      case "seek":
        return seek(kit, w, e);
      case "recall":
        return recall(kit, w, e);
      case "hit":
        this.pillars.hear(w, e);
        if (f && armored(f)) this.mantles.get(f.slot)?.strike();
        engulf(kit, w, e);
        return hurt(kit, w, e, { actors, mouth: this.pointblank.hear(w, e, actors) });
      case "guard":
      case "deflect":
        return parry(kit, e, f?.team ?? 0, this.volleys.clad(e.a), actor);
      case "counter":
      case "clash":
        return clash(kit, e);
      case "blast":
        kit.boom([e.x, e.y, e.z], Math.max(3.4, e.v * 0.92), { stage: w.stage });
        return kit.quake(e.x, e.y, e.z, 0.6);
      case "wall":
        return strikeWall(kit, w, e);
      case "fizzle":
        return fizzle(kit, w, e);
      case "kill":
        if (f && actor && f.state === ST.dead) actor.perish(w, f, w.frame + e.a);
        return demise(kit, w, [e.x, e.y, e.z], actor?.rig.model.id, f?.team ?? 0);
      case "burst":
        return rouse(kit, w, e, f);
      case "soak":
        return drench(kit, w, e, f?.team ?? 0);
      case "mode":
        if (f && actor?.motion.winch) return wound(kit, w, f, actor, e.v);
        return shift(kit, e);
      case "tow":
        return tow(kit, w, e);
      default:
    }
    if (!f) return;
    switch (e.t) {
      case "dash":
        return footwork.kickoff(w, f, legsOf(spec(f), f.mode).dash / 3.6);
      case "step":
        return footwork.sidestep(w, f, e.v > 0);
      case "jump":
        return footwork.jump(w, f, e.v);
      case "ukemi":
        return footwork.recover(w, f);
      case "charge":
        if (f.action?.dive && f.action.glide?.lift) footwork.vault(w, f);
        return;
      case "skip":
        return footwork.skip(w, f);
      case "land":
        return footwork.land(w, f, !!e.v);
      case "down":
        return footwork.fall(w, f);
      case "morph":
        return refit(kit, w, f, e.v > 0);
      case "rally":
        return holdOut(kit, e, f);
      case "stand":
        return erupt(kit, w, e, f);
      case "spawn":
        actor?.snap(f);
        return this.wakes.forget(f.slot);
      default:
    }
  }

  private join(w: World, e: SimEvent): void {
    const tie = this.seams.hear(w, e);
    const f = tie && bySlot(w, e.a);
    if (!f) return;
    this.mantles.get(f.slot)?.flare(HUES[tie], tie === "on" ? 0.7 : 1);
    if (tie === "on" || e.t === "step") return;
    if (tie !== "fall") this.echoes.cast(w, f, HUES[tie]);
    mark(this.kit, w, f, tie);
  }

  private follow(w: World, f: Fighter, a: Actor): void {
    const { kit, footwork } = this;
    const { show, flight, floats, davits } = a.motion;
    this.mantles.get(a.slot)?.tick(alive(f) && armored(f));
    if (a.wreck.on) wreckage(kit, w, a);
    else if (show?.name === "fall" && f.state === ST.dead) crumble(kit, w, a, show.t);
    if (f.state === ST.dead) {
      this.sand.tick(w.stage, a.slot, null);
      return this.wakes.forget(a.slot);
    }
    const g = under(w, f);
    footwork.tick(w, f, a);
    this.gunfire.refill(w, f, a);
    this.blades.tick(f, a);
    gather(kit, w, f, a);
    if (flight.kick.lengthSq()) footwork.launch(w, f, flight.kick);
    if (floats) part(kit, w, f, a, floats);
    if (davits)
      part(kit, w, f, a, { left: davits.left, docked: davits.docked, away: 0 }, ["davit", "crane"]);
    footwork.hover(w, f, g);
    if (f.state === ST.knock) thrown(kit, w, f, a, g);
    if (f.state === ST.stun) afflict(kit, w, f, a, g);
    smolder(kit, w, f, g);
    glint(kit, w, f);
    aura(kit, w, f);
    brim(kit, w, f);
    this.sand.tick(w.stage, a.slot, keel(f, a, g));
    this.wakes.tick(w, f, a, tintOf(f));
  }

  private dress(w: World, f: Fighter, a: Actor, eye: Vector3): void {
    const { kit } = this;
    const tint = tintOf(f);
    jets(kit, f, a, tint);
    this.wakes.draw(f, a, tint, eye);
    this.blades.draw(f, a);
    barriers(kit, w, f, a);
    ails(kit, w, f, a);
    waterline(kit, w, f, a);
    if (a.motion.winch) coil(kit, w, f, a, a.motion.winch.load);
    if (a.rig.bones["lens"]) halo(kit, w, f, a);
  }
}
