import type { WebGPURenderer } from "three/webgpu";
import type { Sound } from "#/audio/index.ts";
import { OPENING, crestOf, type Take as Look } from "#/camera/index.ts";
import { Devices } from "#/controls/index.ts";
import { FPS, assemble } from "#/film/index.ts";
import { Fit } from "#/frames/index.ts";
import { INK, typeset } from "#/lettering/index.ts";
import { Match } from "#/match/index.ts";
import { REV, packWords } from "#/replay/index.ts";
import type { SaveData } from "#/save/index.ts";
import { NEUTRAL } from "#/sim/index.ts";
import { SETS, type StageSet } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { closeup } from "./closeup.ts";
import { playTake, setupOf, type Take } from "./take.ts";

const LEAD = 90;
const LOGO = "ORVELKA";

export interface Crew {
  renderer: WebGPURenderer;
  sound: Sound;
  save: SaveData;
}

export interface Casting {
  take: Take;
  act: "opening" | "clip" | "finale";
  from: number;
  go: number;
  near: number;
  duel: boolean;
  order: number;
  pair: boolean;
  names: Record<number, string> | null;
}

function titled({ word, plate, at }: StageSet): Partial<StageSet> {
  const tall = plate.tall * Math.min(1, typeset(word).width / typeset(LOGO).width);
  return {
    word: LOGO,
    plate: { ...plate, tall },
    at: [at[0], at[1] + (plate.tall - tall) / 2, at[2]],
  };
}

export class Scene {
  private readonly match: Match;
  private readonly take: Take;
  private readonly words: readonly (readonly number[])[];
  private readonly end: number;
  private readonly leave: () => void;
  private readonly near: readonly Look[];
  private clock = 0;
  private shown = -1;
  readonly since: [number, number] = [-1, -1];

  private constructor(
    match: Match,
    take: Take,
    { words, gauge }: ReturnType<typeof playTake>,
    near: readonly Look[],
    leave: () => void,
  ) {
    this.match = match;
    this.take = take;
    this.words = words;
    this.end = gauge[0];
    this.near = near;
    this.leave = leave;
  }

  static async open(
    { renderer, save, sound: speaker }: Crew,
    { take, act, from, go, near, duel, order, pair, names }: Casting,
  ): Promise<Scene> {
    const setup = setupOf(take);
    const played = playTake(take);
    const { words, hash, winner } = played;
    if (hash !== take.hash) throw new Error("記録した試合と違う結果になった");
    await assemble(
      setup.slots.map((s) => s!.machine),
      setup.stage,
    );
    const home = renderer.getCanvasTarget();
    const gate = { open: false };
    const sound = {
      battle: (...a: Parameters<Sound["battle"]>) => gate.open && speaker.battle(...a),
      stage: (...a: Parameters<Sound["stage"]>) => gate.open && speaker.stage(...a),
    } as unknown as Sound;
    const set = SETS[take.stage]!;
    const usual = { ...set };
    if (act === "opening") Object.assign(set, titled(usual));
    const match = new Match(
      renderer,
      {
        setup,
        humans: pair ? [0, 1].map((slot) => ({ slot, devices: [] })) : [],
        levels: [],
        mode: act === "opening" ? "battle" : "replay",
        replay: {
          name: "",
          at: 0,
          setup,
          words: packWords(words),
          frames: take.frames,
          hash,
          winner,
          seat: take.seat,
          rev: REV,
          kept: false,
        },
        ...(act === "clip"
          ? { clip: { from: from - LEAD, until: Infinity, slot: take.seat } }
          : {}),
        ...(names ? { names } : {}),
      },
      new Devices(save.bindings, { listen: () => undefined, pads: () => [] }),
      sound,
      save,
      new Fit(0),
      document.createElement("div"),
    );
    Object.assign(set, usual);
    await match.rehearse();
    const { staging } = match.view;
    Object.defineProperty(staging, "skippable", { value: false });
    staging.drawsNear = false;
    const { seat, at } = take;
    const { steps } = played;
    const looks = near
      ? closeup(
          {
            steps: steps.slice(from, from + near),
            seat,
            rival: duel ? steps[at - 1]![seat]!.target : null,
            order,
          },
          (slot) => crestOf(match.view.actors.find((a) => a.slot === slot)!.rig.model),
          STAGES[setup.stage]!,
        )
      : [];
    const scene = new Scene(match, take, played, looks, () => {
      gate.open = false;
      match.dispose();
      renderer.setCanvasTarget(home);
    });
    if (act === "opening") match.speed = (OPENING.full + 1) / (go + 1);
    else {
      while (match.world.frame < from - LEAD) match.step(false);
      while (match.world.frame < from - 1) scene.tick(true);
    }
    gate.open = true;
    scene.shown = 0;
    return scene;
  }

  private get closeup(): Look | null {
    return this.near[this.shown - 1] ?? null;
  }

  private aim(): void {
    if (this.shown < 0 || this.shown > this.near.length) return;
    this.shown++;
    const { staging } = this.match.view;
    const look = this.closeup;
    if (look) Object.assign(staging, { take: () => look, focus: () => look.look });
    else for (const own of ["take", "focus"]) Reflect.deleteProperty(staging, own);
  }

  tick(mute: boolean): void {
    this.aim();
    const { match, since } = this;
    const now = (++this.clock * 1000) / FPS;
    const [own, foe] = this.gauge;
    if (match.speed !== 1 && match.view.staging.phase === "play") match.speed = 1;
    if (match.ended) match.idle(now, mute);
    else match.frame(now, mute);
    if (this.gauge[0] !== this.end) return;
    since[0]++;
    if (this.gauge[1] !== foe && own === this.end) since[1] = 0;
    else if (since[1] >= 0) since[1]++;
  }

  get gauge(): readonly [number, number] {
    return this.match.world.gauge;
  }

  paint(pen: CanvasRenderingContext2D, wide: number, tall: number): void {
    const { huds, view } = this.match;
    pen.fillStyle = INK;
    pen.fillRect(0, 0, wide, tall);
    huds.forEach(({ canvas }, i) => {
      const world = view.viewers[i]!.target!.domElement as HTMLCanvasElement;
      if (world.style.display === "none") return;
      const w = Number.parseInt(world.style.width);
      const x = Number.parseInt(world.style.left);
      for (const layer of view.staging.wide || this.closeup ? [world] : [world, canvas])
        pen.drawImage(layer, x, 0, w, tall);
    });
  }

  get word(): number {
    return this.words[this.take.seat]![this.match.world.frame - 1] ?? NEUTRAL;
  }

  close(): void {
    this.leave();
  }
}
