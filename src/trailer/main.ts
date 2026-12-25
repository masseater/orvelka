import { Sound, decode, grab, slip } from "#/audio/index.ts";
import { VERDICT } from "#/camera/index.ts";
import {
  FPS,
  Sheet,
  TALL,
  WIDE,
  hand,
  lay,
  openMp4,
  play,
  render,
  roll,
  show,
  tapeOf,
} from "#/film/index.ts";
import { fileOf } from "#/files.ts";
import { Brush, fatal } from "#/lettering/index.ts";
import { saveOf } from "#/save/index.ts";
import { createRenderer, dice } from "#/stage/index.ts";
import type { Crew } from "./bout.ts";
import { HERO } from "./campaigns.ts";
import { Debut } from "./debut.ts";
import { Porch } from "./porch.ts";
import { Roster } from "./roster.ts";
import { Scene } from "./scene.ts";
import { Signs } from "./signs.ts";
import { Stick } from "./stick.ts";
import {
  arrange,
  beatOf,
  musicFrom,
  storyboard,
  type Cut,
  type Passage,
  type Score,
  type Tempo,
} from "./story.ts";
import type { Take } from "./take.ts";

const TUNE = "saltpan";
const FANFARE = 1.4;
const HUSH = 0.12;
const TAIL = 2;
const SEAM = 0.012;
const MASTER = 40e6;
const FRIENDS = { 0: "アナタ", 1: "トモダチ", 2: "トモダチ", 3: "トモダチ" };
const STICK = { x: 1398, y: 562 };
const NOBODY = { since: [-1, -1], gauge: [0, 0] } as const;

declare global {
  interface Window {
    takes?: Record<string, Take>;
  }
}

type Scores = Record<string, Score & { mark: number }>;

class Projector {
  readonly picture = document.createElement("canvas");
  private readonly pen: CanvasRenderingContext2D;
  private readonly signs: Signs;
  private readonly brush: Brush;
  private readonly crew: Crew;
  private readonly takes: Record<string, Take>;
  private readonly size: number;
  private readonly beat: number;
  private scene: Scene | Debut | Roster | Porch | null = null;
  private stick = new Stick();

  constructor(crew: Crew, takes: Record<string, Take>, size: number, beat: number) {
    this.crew = crew;
    this.beat = beat;
    this.takes = takes;
    this.size = size;
    Object.assign(this.picture, { width: innerWidth, height: innerHeight });
    this.pen = this.picture.getContext("2d", { alpha: false })!;
    this.signs = new Signs(this.pen);
    this.brush = new Brush(this.pen);
  }

  async enter({ role, act, from, go, near }: Cut): Promise<void> {
    const { crew } = this;
    crew.sound.quiet();
    this.scene?.close();
    this.stick = new Stick();
    if (act === "card") this.scene = await Porch.open(crew.renderer, crew.save, HERO);
    else if (act === "roster") this.scene = await Roster.open(crew, this.beat);
    else if (act === "debut") this.scene = await Debut.open(crew, role);
    else
      this.scene = await Scene.open(crew, {
        take: this.takes[role]!,
        act,
        from,
        go,
        near,
        pair: role === "pair",
        names: role === "rescue" ? FRIENDS : null,
      });
  }

  step(cut: Cut, k: number, drawn: boolean): void {
    const { scene, crew, pen, picture, size, stick } = this;
    if (!scene) return;
    crew.renderer.updateFrame(1 / FPS);
    scene.tick(!drawn);
    if (scene instanceof Scene) stick.tick(scene.word);
    if (!drawn) return;
    scene.paint(pen, picture.width, picture.height);
    pen.save();
    pen.scale(size, size);
    const { since, gauge } = scene instanceof Scene ? scene : NOBODY;
    for (const sign of cut.signs) {
      const now = sign.kind === "gauge" ? since[sign.side] : k;
      if (now >= sign.from && now < sign.until) this.signs.draw(sign, now - sign.from, gauge);
    }
    if (cut.stick) stick.draw(this.brush, STICK.x, STICK.y);
    pen.restore();
  }
}

async function score(cuts: readonly Cut[], scores: Scores, tempo: Tempo): Promise<AudioBuffer> {
  const [tune, win] = await Promise.all(
    [TUNE, "win"].map((n) => grab(fileOf(`audio/${n}.mp3`), (r) => r.arrayBuffer()).then(decode)),
  );
  const finale = cuts.find((c) => c.act === "finale")!;
  const verdict = (finale.at + finale.frames) / FPS - tempo.chord;
  const last = cuts.at(-1)!;
  const whole = (last.at + last.frames) / FPS;
  const [song, fanfare] = [scores[TUNE]!, scores["win"]!];
  return render(whole, (c) => {
    const duck = c.createGain();
    duck.connect(c.destination);
    duck.gain.setTargetAtTime(HUSH, verdict - VERDICT / FPS, 0.012);
    const spin = (
      tape: AudioBuffer,
      mark: number,
      { from, at, until }: Passage,
      out: AudioNode,
    ) => {
      const src = play(c, tape);
      const fade = c.createGain();
      fade.gain.setValueAtTime(0, at - SEAM);
      fade.gain.linearRampToValueAtTime(1, at + SEAM);
      fade.gain.setValueAtTime(1, until - SEAM);
      fade.gain.linearRampToValueAtTime(0, until + SEAM);
      src.connect(fade).connect(out);
      src.start(at - SEAM, from + slip(tape, mark) - SEAM);
      src.stop(until + SEAM);
    };
    for (const passage of arrange(song, musicFrom(tempo) / FPS, verdict))
      spin(tune!, song.mark, passage, duck);
    const loud = c.createGain();
    loud.gain.value = FANFARE;
    loud.connect(c.destination);
    spin(win!, fanfare.mark, { from: fanfare.start, at: verdict, until: whole }, loud);
  });
}

async function shoot(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const { takes } = window;
  if (!takes) throw new RangeError("node bin/film.ts pv で録る");
  Math.random = dice(5).rnd;
  const brief = q.has("sheet");
  const size = Number(q.get("size") ?? (brief ? 0.5 : 1));
  Object.defineProperties(window, {
    innerWidth: { value: WIDE * size },
    innerHeight: { value: TALL * size },
    devicePixelRatio: { value: 1 },
  });
  const scores = await grab(fileOf("audio/music.json"), (r) => r.json() as Promise<Scores>);
  const tempo = { bar: scores[TUNE]!.bar, chord: scores["win"]!.bar * 2 };
  const only = q.get("only")?.split(",") ?? [];
  const cuts = storyboard(takes, tempo);
  const save = saveOf({ settings: { ...saveOf(null).settings, quality: "high", scale: 1 } });
  const sound = new Sound();
  const [renderer] = await Promise.all([createRenderer(false, q.has("gl")), sound.opened]);
  renderer.frameAutoUpdate = false;
  const projector = new Projector({ renderer, sound, save }, takes, size, beatOf(tempo));
  show(projector.picture);
  const last = cuts.at(-1)!;
  const whole = last.at + last.frames;
  const look = Number(q.get("sheet") || 30);
  const sheet = new Sheet(
    cuts
      .filter((c) => !only.length || only.includes(c.role))
      .reduce((n, c) => n + Math.ceil(c.frames / look), 0),
  );
  let seen = "";
  const keep = (cut: Cut, k: number): void => {
    document.title = `pv ${Math.round(((cut.at + k) / whole) * 100)}%`;
    const cell = `${cut.at} ${Math.floor(k / look)}`;
    if (cell === seen) return;
    seen = cell;
    sheet.add(projector.picture, `${((cut.at + k) / FPS).toFixed(1)} ${cut.role} ${k}`);
  };
  if (brief) {
    for (const cut of cuts.filter((c) => !only.length || only.includes(c.role))) {
      await projector.enter(cut);
      for (let k = 0; k < cut.frames; k++) {
        const drawn = k % look === 0;
        if (drawn) await new Promise(requestAnimationFrame);
        projector.step(cut, k, drawn);
        if (drawn) keep(cut, k);
      }
    }
    hand(await sheet.print(), "pv.jpg");
    return;
  }
  const every = FPS / Number(q.get("fps") ?? FPS);
  const film = await openMp4(projector.picture, FPS / every, Math.round(MASTER * size ** 2));
  const tape = tapeOf(sound, whole + TAIL * FPS, { sfx: 0.8, music: 0 });
  const heard = await roll(tape, whole, async (i) => {
    const cut = cuts.findLast((c) => c.at <= i)!;
    const k = i - cut.at;
    if (!k) await projector.enter(cut);
    projector.step(cut, k, i % every === 0);
    if (i % every) return;
    keep(cut, k);
    await film.add(i / every);
  });
  const mixed = await lay(heard, await score(cuts, scores, tempo));
  hand(await film.finish(mixed), "pv.mp4");
  document.title = "pv";
  if (q.has("strip")) hand(await sheet.print(), "pv.jpg");
}

export const trailer = (): Promise<void> =>
  shoot().catch((e: unknown) => {
    fatal("トレナイ", [], e instanceof Error ? e.message : String(e));
    throw e;
  });
