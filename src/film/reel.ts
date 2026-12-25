import { Vector3 } from "three/webgpu";
import type { Sound } from "#/audio/index.ts";
import { BattleView } from "#/battle/index.ts";
import { crestOf, type Take } from "#/camera/index.ts";
import { Hud, proclaim } from "#/hud/index.ts";
import { Brush, loadTypeface } from "#/lettering/index.ts";
import { crew, load, refine, stock } from "#/mech/index.ts";
import type { Actor, Playing } from "#/motion/index.ts";
import type { Quality } from "#/render/index.ts";
import { NEUTRAL, ST, bySlot, cloneWorld, setState, stepWorld, type World } from "#/sim/index.ts";
import { FOE, HERO, MATE, setting, type Casting, type Spot } from "#/sparring/index.ts";
import { LOOKS, createRenderer, quarry, rockOf } from "#/stage/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { FPS, beatOf, edit, type Clip, type Score } from "./edit.ts";
import { choose, follow, type Choice, type Size, type View } from "./lens.ts";
import { obstaclesOf, type Obstacle } from "./obstacle.ts";
import { placesOf, type Place } from "./place.ts";
import { Plates, TALL, WIDE, loadFaces } from "./plates.ts";
import {
  arrive,
  clickAt,
  outlineOf,
  roomFor,
  stay,
  watchFace,
  watchFall,
  watchLast,
  type Act,
} from "./pose.ts";
import { castOf, screenplay } from "./script.ts";

export interface Order {
  hero: number;
  foe: number;
  stage: number;
  score: Score;
  quality: Quality;
  gl: boolean;
  game: boolean;
  only: readonly string[];
  size: number;
}

const BROAD = 8;
const WIPE = 34;
const ALONE = 0.42;
const MIDST = 36;
const GONE = 1e9;
const COOL = 60;

const canvas = (): HTMLCanvasElement =>
  Object.assign(document.createElement("canvas"), { width: WIDE, height: TALL });
const takeOf = ({ eye, look, fov }: View): Take => ({
  eye: new Vector3(...eye),
  look: new Vector3(...look),
  fov,
  roll: 0,
});

export class Reel {
  private readonly cast: Casting;
  readonly world: World;
  private readonly screen: HTMLCanvasElement;
  private readonly places: readonly [Place, Place];
  readonly picture = canvas();
  readonly clips: readonly Clip[];
  readonly length: number;
  private readonly glass = canvas();
  private readonly pen = this.picture.getContext("2d", { alpha: false })!;
  private readonly brush = new Brush(this.pen);
  private readonly hud: Hud;
  private readonly plates: Plates;
  private readonly views: readonly (readonly View[] | null)[];
  private readonly stand: Spot;
  private readonly side: number;
  private readonly beat: number;
  private play: Playing | null = null;
  private take: Take | null = null;
  private room = 1;
  private words: readonly (readonly number[])[] = [];
  private now = -1;

  static async open(order: Order): Promise<Reel> {
    const { hero, foe, stage, quality, gl, game, size } = order;
    const cast = castOf(hero, foe, stage, game);
    const list = crew(cast.machines);
    await Promise.all([
      loadTypeface(),
      loadFaces(hero),
      stock(),
      quarry(STAGES[stage]!),
      ...list.map((i) => load(MACHINES[i]!.id, true)),
    ]);
    await Promise.all(list.map((i) => refine(MACHINES[i]!.id)));
    const renderer = await createRenderer(false, gl);
    renderer.setPixelRatio(1);
    renderer.setSize(WIDE * size, TALL * size, false);
    const { sunDir } = LOOKS[STAGES[stage]!.id]!.sky;
    const { near, brittle } = rockOf(STAGES[stage]!);
    const solid = obstaclesOf(STAGES[stage]!, [near, brittle.shape]);
    const [here, there] = placesOf(STAGES[stage]!, solid, sunDir, 2);
    const reel = new Reel(
      order,
      cast,
      setting(cast, here!, 60),
      renderer.domElement,
      (w) => new BattleView(renderer, w, [{ slot: HERO, target: null }], quality),
      [here!, there ?? here!],
      solid,
      sunDir,
    );
    await reel.view.rehearse();
    renderer.frameAutoUpdate = false;
    return reel;
  }

  readonly view: BattleView;

  private constructor(
    order: Order,
    cast: Casting,
    world: World,
    screen: HTMLCanvasElement,
    show: (w: World) => BattleView,
    places: readonly [Place, Place],
    solid: Obstacle,
    sun: readonly [number, number, number],
  ) {
    this.cast = cast;
    this.world = world;
    this.screen = screen;
    this.places = places;
    const { hero, score, only } = order;
    this.beat = beatOf(score);
    this.view = show(world);
    this.hud = new Hud(this.glass, HERO, 0);
    this.plates = new Plates(this.pen, MACHINES[hero]!);
    this.clips = edit(screenplay(cast, places), score, only);
    this.length = this.clips.at(-1)!.at + this.clips.at(-1)!.frames;
    const lit = Math.atan2(sun[0], sun[2]);
    const { x, z, yaw, side } = places[0];
    this.side = side;
    this.stand = {
      x: x + Math.sin(yaw) * MIDST,
      z: z + Math.cos(yaw) * MIDST,
      yaw: lit - side * ALONE,
    };
    const sizes = [HERO, FOE, MATE].map((slot) => this.sizeOf(slot)) as [Size, Size, Size];
    let past: Choice | null = null;
    this.views = this.clips.map(({ cut, from, frames, alone }, i) => {
      if (!cut || cut.live || order.game) return null;
      past = choose(
        follow(cut.bout, from, frames, sizes, alone),
        this.placeOf(this.clips[i]!),
        world.stage,
        solid,
        sun,
        past,
        i,
      );
      return past.views;
    });
    const { staging } = this.view;
    staging.show = (slot) => (slot === HERO ? this.play : null);
    staging.take = () => this.take;
    staging.focus = () => this.take?.look ?? null;
  }

  private placeOf({ kind }: Clip): Place {
    return this.places[kind === "arm" || kind === "craft" ? 0 : 1];
  }

  private sizeOf(slot: number): Size {
    return { tall: crestOf(this.view.actors.find((a) => a.slot === slot)!.rig.model), wide: BROAD };
  }

  clipAt(i: number): number {
    return this.clips.findLastIndex((s) => s.at <= i);
  }

  begin(n: number, sound: Sound | null): void {
    const { view, world } = this;
    const clip = this.clips[n]!;
    const { cut, from, frames, kind } = clip;
    this.now = n;
    if (n > 0 && (kind === "face" || (cut && this.clips[n - 1]!.cut === cut))) return;
    sound?.quiet();
    const start = cut ? cut.bout.start : setting({ ...this.cast, whole: false }, this.stand, 60);
    if (!cut) setState(bySlot(start, FOE)!, ST.dead, GONE);
    this.words = cut?.bout.words ?? [];
    this.play = null;
    this.take = null;
    const rewind = (): void => {
      Object.assign(world, cloneWorld(start));
      view.effects.clear();
      for (const a of view.actors) a.snap(bySlot(world, a.slot)!);
      view.viewers[0]!.follow.reset();
    };
    rewind();
    if (cut) {
      for (let t = 0; t < from; t++) this.step(t, null, false);
      return;
    }
    for (let t = 0; t < frames; t++) this.pose(t, null);
    this.hero.place(world, bySlot(world, HERO)!, 1);
    this.room = roomFor(outlineOf(this.hero.rig), (room) => this.still(clip, frames, room));
    rewind();
    for (let t = 0; t < COOL; t++) this.pose(0, null);
  }

  private get hero(): Actor {
    return this.view.actors.find((a) => a.slot === HERO)!;
  }

  private still({ kind, frames }: Clip, t: number, room: number): View {
    const { world, stand, beat, side } = this;
    const size = this.sizeOf(HERO);
    return kind === "win"
      ? watchLast(world, stand, t, frames, side, size, room)
      : watchFall(world, stand, t, beat, side, size, room);
  }

  private step(t: number, sound: Sound | null, heard = true): void {
    stepWorld(
      this.world,
      [0, 1, 2, 3].map((slot) => this.words[slot]?.[t] ?? NEUTRAL),
    );
    this.view.tick();
    this.hud.tick(this.world);
    if (heard) this.hear(sound);
  }

  private hear(sound: Sound | null, act: Act | null = null): void {
    const { view, world } = this;
    if (!sound) return;
    const ears = [{ slot: HERO, heading: view.viewers[0]!.follow.heading, bias: 0 }];
    if (act?.cue) sound.stage([{ name: act.cue, slot: HERO, k: 1 }], world, ears);
    sound.battle(act ? { ...world, events: [] } : world, ears, [[]], view.bodies());
  }

  private pose(t: number, sound: Sound | null): void {
    const last = this.clips[this.now]!.kind === "win";
    const act = last
      ? stay(this.world, this.stand, t)
      : arrive(this.world, this.stand, t, this.beat);
    this.play = act.play;
    this.view.tick();
    this.hear(sound, act);
  }

  advance(i: number, sound: Sound | null): void {
    const n = this.clipAt(i);
    if (n !== this.now) this.begin(n, sound);
    const clip = this.clips[n]!;
    const t = i - clip.at;
    if (clip.cut) this.step(clip.from + t, sound);
    else this.pose(clip.from + t, sound);
    this.take = this.aim(clip, n, t);
  }

  private aim(clip: Clip, n: number, t: number): Take | null {
    if (clip.cut) return this.views[n] ? takeOf(this.views[n][t]!) : null;
    if (clip.kind !== "face") return takeOf(this.still(clip, t, this.room));
    return takeOf(
      watchFace(
        this.world,
        this.stand,
        t,
        clip.frames,
        this.clips.slice(0, n).filter((s) => s.kind === "face").length,
        this.side,
        this.sizeOf(HERO),
        this.hero.point("@head").toArray(),
      ),
    );
  }

  draw(i: number): void {
    const { view, world, pen, brush, hud, glass, plates } = this;
    const now = this.clips[this.clipAt(i)]!;
    const clip = this.clips.find((s) => s.cut && s.cut === now.cut) ?? now;
    const t = i - clip.at;
    view.renderer.updateFrame(1 / FPS);
    view.frame(1, () => WIDE / TALL);
    pen.drawImage(this.screen, 0, 0, WIDE, TALL);
    if (clip.cut && !this.take) {
      hud.draw(world, view);
      pen.drawImage(glass, 0, 0);
    } else proclaim(brush, world, view, bySlot(world, HERO)!.team, {}, WIDE, TALL);
    const late =
      clip.kind === "enter"
        ? clickAt(world, this.beat)
        : clip.kind === "win"
          ? Math.round(2 * this.beat)
          : 0;
    plates.paint(
      clip,
      t - late,
      clip.kind === "combo" ? this.clips.filter((s) => s.kind === "combo").indexOf(clip) + 1 : 0,
    );
    if (i < WIPE) plates.wipe(1 + (i + 1) / WIPE);
    else if (i >= this.length - WIPE) plates.wipe((i - this.length + WIPE + 1) / WIPE);
  }
}
