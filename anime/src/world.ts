import * as THREE from "three";
import * as cards from "./cards.ts";
import { EYES, Hero } from "./cast/hero.ts";
import { Foe } from "./cast/foe.ts";
import { type Mien, type Person, clerk, inagaki, shouter, student } from "./cast/person.ts";
import { Rabbit } from "./cast/rabbit.ts";
import type { DollPose } from "./doll.ts";
import { fonts } from "./fonts.ts";
import { Fx } from "./fx.ts";
import { type V3, clamp } from "./kit.ts";
import { type Shout, shout } from "./letter.ts";
import type { Score } from "./match.ts";
import { MOODS, type Mood, setMood } from "./moods.ts";
import type { Pose } from "./rig.ts";
import { hex, light } from "./shade.ts";
import { Arena } from "./sets/arena.ts";
import { Cabin } from "./sets/cabin.ts";
import { Garage } from "./sets/garage.ts";
import { Room, Site, Street } from "./sets/places.ts";
import { sheet } from "./sets/prop.ts";
import { HEAVENS, Sky } from "./sets/sky.ts";
import { LOOK, type Look, Stage } from "./stage.ts";

export type SetName = "arena" | "garage" | "cabin" | "street" | "site" | "room";

export class World {
  readonly stage: Stage;
  hero!: Hero;
  fire!: Foe;
  guard!: Foe;
  rabbit!: Rabbit;
  ina!: Person;
  shouter!: Person;
  clerk!: Person;
  student!: Person;
  sky!: Sky;
  arena!: Arena;
  garage!: Garage;
  cabin!: Cabin;
  street!: Street;
  site!: Site;
  room!: Room;
  fx!: Fx;
  flyer!: THREE.Texture;
  ban!: THREE.Texture;
  notice!: THREE.Texture;
  readonly extra: Record<string, THREE.Object3D> = {};
  readonly g: CanvasRenderingContext2D;
  t = 0;
  frame = 0;
  crowd: number;
  private readonly wakes: (() => void)[] = [];
  private shown = "";
  warmth = 0;
  padded = true;

  constructor(canvas: HTMLCanvasElement, w: number, h: number, ss: number, crowd = 1) {
    this.stage = new Stage(canvas, w, h, ss);
    this.g = this.stage.overCanvas.getContext("2d")!;
    this.crowd = crowd;
  }

  async load(): Promise<void> {
    await fonts();
    [this.hero, this.fire, this.guard] = await Promise.all([Hero.load(), Foe.load("fire"), Foe.load("guard")]);
    this.flyer = sheet(900, 1260, cards.flyer);
    this.ban = sheet(1100, 640, cards.ban);
    this.notice = sheet(900, 1260, cards.notice);
    this.rabbit = new Rabbit();
    this.ina = inagaki();
    this.shouter = shouter();
    this.clerk = clerk();
    this.student = student();
    this.sky = new Sky();
    this.arena = new Arena(this.crowd);
    this.garage = new Garage(this.flyer);
    this.cabin = new Cabin();
    this.street = new Street(this.flyer);
    this.site = new Site();
    this.room = new Room();
    this.fx = new Fx();
    const s = this.stage;
    s.bg.add(this.sky.mesh, ...this.sets().map((x) => x.group));
    s.cel.add(this.hero.group, this.hero.fist.root, this.fire.group, this.guard.group, this.rabbit.group);
    s.fx.add(this.fx.group);
  }

  private sets(): { group: THREE.Group }[] {
    return [this.arena, this.garage, this.cabin, this.street, this.site, this.room];
  }
  people(): Person[] {
    return [this.ina, this.shouter, this.clerk, this.student];
  }

  prop<T extends THREE.Object3D>(name: string, layer: "bg" | "cel" | "fx", make: () => T): T {
    let o = this.extra[name] as T | undefined;
    if (!o) {
      o = make();
      this.extra[name] = o;
      this.stage[layer].add(o);
    }
    o.visible = true;
    return o;
  }

  begin(t: number, frame: number, score: Score): void {
    this.t = t;
    this.frame = frame;
    const { hero, stage } = this;
    for (const f of this.wakes.splice(0)) f();
    for (const s of this.sets()) s.group.visible = false;
    for (const p of [hero.group, hero.fist.root, this.fire.group, this.guard.group, this.rabbit.group, ...Object.values(this.extra)]) p.visible = false;
    for (const p of this.people()) {
      if (p.group.parent !== stage.cel) stage.cel.add(p.group);
      p.group.visible = false;
      p.group.scale.setScalar(1);
    }
    hero.rig.mesh.visible = true;
    hero.offHand(false);
    hero.mirror(null, 0);
    hero.glint(0);
    this.warmth = 0;
    hero.beaconOn(0, t);
    hero.lamps(0.02);
    hero.cushion.visible = this.cabin.cushion.visible = this.padded;
    hero.fanTurn = t * 9;
    this.fire.eye(1);
    this.guard.eye(1);
    for (let i = 0; i < 6; i++) {
      light.uLamps.value[i]!.set(0, 0, 0, 0);
      light.uLampColors.value[i]!.set(1, 1, 1, 0);
    }
    hero.cabin(0);
    light.uTime.value = t;
    light.uShadowOn.value = 1;
    this.arena.cheer(0.0, 0, 0);
    this.arena.lamps(0.05);
    this.arena.ground.uniforms.uScar!.value.set(0, 0, 0, 0);
    this.arena.props.visible = this.arena.towers.visible = this.arena.standsGroup.visible = true;
    this.cabin.front.visible = true;
    this.cabin.room.visible = true;
    this.cabin.group.position.set(0, 0, 0);
    this.cabin.group.quaternion.identity();
    this.cabin.group.scale.setScalar(1);
    this.cabin.cushion.position.set(0, 0.52, 0.02);
    this.cabin.cushion.rotation.set(0, 0, 0);
    this.cabin.bag.rotation.set(0, 0, 0);
    this.cabin.lamp.uniforms.uKind!.value[0].y = 1;
    this.street.flyers.visible = true;
    this.street.lead.visible = true;
    this.garage.open(0);
    this.garage.lit(0.05, 0.8);
    this.garage.chair.visible = this.garage.dates.visible = true;
    this.sky.drift(t * 0.004);
    this.versus("解体", "消防", score);
    this.fx.clear();
    stage.look = { ...LOOK };
    stage.seed = Math.floor(frame / 2);
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.globalAlpha = 1;
    this.g.clearRect(0, 0, stage.w, stage.h);
    stage.overOn = false;
  }

  later(f: () => void): void {
    this.wakes.push(f);
  }

  mood(name: string, over: Partial<Mood> = {}, look: Partial<Look> = {}): void {
    const m = { ...MOODS[name]!, ...over };
    setMood(m);
    this.sky.set(HEAVENS[m.sky]!);
    Object.assign(this.stage.look, MOODS[name]!.look, over.look, look);
  }

  show(...names: SetName[]): void {
    for (const n of names) this[n].group.visible = true;
  }

  cam(fov: number, p: V3, l: V3, roll = 0): void {
    const c = this.stage.camera;
    c.fov = fov;
    c.aspect = this.stage.w / this.stage.h;
    c.position.set(...p);
    c.up.set(0, 1, 0);
    c.lookAt(...l);
    if (roll) c.rotateZ((roll * Math.PI) / 180);
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    this.sky.follow(c);
  }

  shade(at: V3 | THREE.Vector3, r: number): void {
    if (at instanceof THREE.Vector3) this.stage.shadow.center.copy(at);
    else this.stage.shadow.center.set(...at);
    this.stage.shadow.radius = r;
  }

  lamp(i: number, at: V3 | THREE.Vector3, r: number, color: number, k: number): void {
    const p = at instanceof THREE.Vector3 ? at : new THREE.Vector3(...at);
    light.uLamps.value[i]!.set(p.x, p.y, p.z, r);
    const c = hex(color);
    light.uLampColors.value[i]!.set(c.x, c.y, c.z, k);
  }

  act(p: Pose, eyes: keyof typeof EYES | Pose["face"] = "plain", f: Pose["face"] = {}): void {
    this.hero.group.visible = true;
    this.hero.pose(p);
    this.hero.face({ ...(typeof eyes === "string" ? EYES[eyes]! : eyes), ...f });
  }

  foe(which: "fire" | "guard", p: Pose & { gun?: V3 }): Foe {
    const f = this[which];
    f.group.visible = true;
    f.pose(p);
    return f;
  }

  person(p: Person, pose: DollPose, m: Mien = {}): void {
    p.group.visible = true;
    p.pose(pose, m);
  }

  ride(p: Person, pose: DollPose, m: Mien = {}, k = 1): void {
    this.hero.seat.add(p.group);
    this.warmth = k;
    this.person(p, { footL: { at: [0.02, 0.35, 0.25] }, footR: { at: [-0.02, 0.35, 0.25] }, ...pose, at: [pose.at?.[0] ?? 0, -0.5 + (pose.at?.[1] ?? 0), -0.05 + (pose.at?.[2] ?? 0)] }, m);
    this.hero.cabin(k);
  }

  board(key: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void {
    if (key === this.shown) return;
    this.shown = key;
    this.arena.show(draw);
  }

  versus(a: string, b: string, { ours, theirs, clock }: Score): void {
    this.board(`vs${a}${b}${ours.toFixed(2)}${theirs.toFixed(2)}${clock}`, (g, w, h) => {
      g.fillStyle = "#111a33";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#e9a51c";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(w * 0.56, 0);
      g.lineTo(w * 0.44, h * 0.72);
      g.lineTo(0, h * 0.72);
      g.fill();
      g.fillStyle = "#c8352a";
      g.beginPath();
      g.moveTo(w * 0.57, 0);
      g.lineTo(w, 0);
      g.lineTo(w, h * 0.72);
      g.lineTo(w * 0.45, h * 0.72);
      g.fill();
      cards.text(g, a, "210px Dela", w * 0.24, h * 0.35, { fill: "#1d1a22", sx: 0.84 });
      cards.text(g, b, "210px Dela", w * 0.76, h * 0.35, { fill: "#fff4dc", sx: 0.84 });
      cards.gauge(g, w / 2, h * 0.88, 1.08, { ours, theirs, clock, bare: true });
    });
  }

  on2(t: number): number {
    return Math.floor(t * 12 + 1e-6) / 12;
  }

  over(): CanvasRenderingContext2D {
    this.stage.overOn = true;
    this.stage.over.needsUpdate = true;
    return this.g;
  }

  shout(t: string, o: Shout): void {
    shout(this.over(), this.stage.w, this.stage.h, t, { seed: Math.floor(this.frame / 3), ...o });
  }

  screen(p: THREE.Vector3): [number, number] {
    const q = p.clone().project(this.stage.camera);
    return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5];
  }

  end(): void {
    const { warmth: k } = this;
    this.hero.tint(k > 0.5 ? 0xfffbe8 : 0xf6fbff, new THREE.Color(0xa6d2ff).lerp(new THREE.Color(0xffd37a), k).getHex());
    this.fx.flush(this.stage.camera, light.uSun.value);
    this.stage.render();
  }
}
export { clamp };
