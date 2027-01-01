import { fileOf } from "#/files.ts";
import { words } from "#/words.ts";
import { decode, grab, slip } from "./bank.ts";

export type Mood = "menu" | "battle0" | "battle1" | "battle2" | "off";

interface Track {
  mark: number;
  start: number;
  bar: number;
  loop: [number, number] | null;
  hot: [number, number] | null;
  enter: number | null;
}

interface Deck {
  track: Track;
  tape: AudioBuffer;
  late: number;
  node: AudioBufferSourceNode;
  gain: GainNode;
  level: number;
  begun: number;
  from: number;
  turning: number;
}

const LOUD = 0.9;
const SEAM = 0.012;
const AHEAD = 0.12;
const ENCORES = 2;
const REST = 24;
const FANFARE = 1.4;
const PATIENCE = 5000;
const PAUSE = 260;
const VERDICT = ["draw", "win", "lose"] as const;
export const TUNES = words(
  {
    saltpan: "塩の原",
    mirage: "逃げ水",
    drydock: "船渠",
    rivet: "鋲打ち",
    whalefall: "鯨の丘",
    undertow: "引き潮",
  },
  {
    saltpan: "Saltpan",
    mirage: "Mirage",
    drydock: "Drydock",
    rivet: "Riveting",
    whalefall: "Whalefall",
    undertow: "Undertow",
  },
);
export type Tune = keyof typeof TUNES;
export const SIDES: Partial<Record<Mood, readonly [Tune, Tune]>> = {
  battle0: ["saltpan", "mirage"],
  battle1: ["drydock", "rivet"],
  battle2: ["whalefall", "undertow"],
};
const PAIRS = Object.values(SIDES);
const SCORES: ReadonlySet<string> = new Set(PAIRS.flat());

export class Music {
  private ctx: BaseAudioContext | null = null;
  master!: GainNode;
  private duck!: GainNode;
  private veil!: BiquadFilterNode;
  private tapes = new Map<string, Promise<AudioBuffer>>();
  private score: Promise<Record<string, Track>>;
  deck: Deck | null = null;
  private mood: Mood = "off";
  name = "";
  private side = new Map<Mood, number>();
  private turn = 0;
  private wanted = 0.55;
  private encores = 0;
  private cooled = -REST;
  private verdict = "";
  private calling = 0;
  choice: Tune | "" = "";

  constructor(turn: Promise<unknown> = Promise.resolve()) {
    this.score = turn.then(() =>
      grab(fileOf("audio/music.json"), (r) => r.json() as Promise<Record<string, Track>>),
    );
    this.score.catch(() => undefined);
  }

  join(c: BaseAudioContext, out: AudioNode): void {
    this.ctx = c;
    this.master = c.createGain();
    this.master.gain.value = this.wanted * LOUD;
    this.duck = c.createGain();
    this.veil = c.createBiquadFilter();
    this.veil.type = "lowpass";
    this.veil.frequency.value = 20000;
    this.duck.connect(this.veil).connect(this.master).connect(out);
    const waiting = this.mood;
    this.mood = "off";
    this.play(waiting);
  }

  set level(v: number) {
    this.wanted = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v * LOUD, this.ctx.currentTime, 0.1);
  }

  private async load(name: string): Promise<{ track: Track; tape: AudioBuffer } | null> {
    const track = (await this.score)[name];
    if (!track) return null;
    let tape = this.tapes.get(name);
    if (!tape) {
      tape = grab(fileOf(`audio/${name}.mp3`), (r) => r.arrayBuffer().then(decode));
      this.tapes.set(name, tape);
      tape.catch(() => this.tapes.delete(name));
    }
    return { track, tape: await tape };
  }

  prime(mood: Mood): Promise<unknown> {
    return Promise.race([this.load(mood), new Promise((go) => setTimeout(go, PATIENCE))]).catch(
      () => undefined,
    );
  }

  private tune(mood: Mood): string {
    const pair = SIDES[mood];
    if (!pair) return mood;
    if (this.choice) return this.choice;
    if (mood === this.mood && pair.some((k) => k === this.name)) return this.name;
    if (!this.side.has(mood)) this.side.set(mood, Math.random() < 0.5 ? 0 : 1);
    return pair[this.side.get(mood)!]!;
  }

  prepare(mood: Mood): Promise<unknown> {
    if (mood === "off") return Promise.resolve();
    const name = this.tune(mood);
    for (const k of this.tapes.keys())
      if (SCORES.has(k) && k !== name && k !== this.name) this.tapes.delete(k);
    return Promise.all([name, "win", "lose", "draw"].map((k) => this.load(k))).catch(
      () => undefined,
    );
  }

  private spin(track: Track, tape: AudioBuffer, from: number, at: number, rise: number): Deck {
    const c = this.ctx!;
    const late = slip(tape, track.mark);
    const node = c.createBufferSource();
    node.buffer = tape;
    const gain = c.createGain();
    node.connect(gain).connect(this.duck);
    if (track.loop) {
      node.loop = true;
      node.loopStart = track.loop[0] + late;
      node.loopEnd = track.loop[1] + late;
    }
    const level = track.loop ? 1 : FANFARE;
    gain.gain.setValueAtTime(rise ? 0 : level, at);
    if (rise) gain.gain.linearRampToValueAtTime(level, at + rise);
    node.start(at, Math.max(0, from + late));
    node.onended = () => {
      node.disconnect();
      gain.disconnect();
    };
    return { track, tape, late, node, gain, level, begun: at, from, turning: 0 };
  }

  private drop(d: Deck, at: number, fall: number): void {
    d.gain.gain.cancelScheduledValues(at);
    d.gain.gain.setValueAtTime(d.level, at);
    d.gain.gain.linearRampToValueAtTime(0, at + fall);
    d.node.stop(at + fall + 0.05);
  }

  private where(d: Deck, t: number): number {
    const p = d.from + Math.max(0, t - d.begun);
    const l = d.track.loop;
    return l && p >= l[1] ? l[0] + ((p - l[0]) % (l[1] - l[0])) : p;
  }

  play(mood: Mood): void {
    if (mood === this.mood) return;
    const name = this.tune(mood);
    this.mood = mood;
    this.verdict = "";
    if (this.ctx && this.side.has(mood)) this.side.set(mood, 1 - this.side.get(mood)!);
    this.change(mood === "off" ? "" : name, 0.7);
  }

  private change(name: string, fall: number, skip = false): void {
    clearTimeout(this.calling);
    this.name = name;
    const turn = ++this.turn;
    if (!this.ctx) return;
    this.clear();
    if (this.deck) this.drop(this.deck, this.ctx.currentTime, fall);
    this.deck = null;
    this.encores = 0;
    this.cooled = -REST;
    if (!name) return;
    void this.prepare(this.mood);
    void this.begin(name, turn, 0.05, skip);
  }

  sample(): void {
    if (this.mood === "off") return;
    const name = this.tune(this.mood);
    this.call(SIDES[this.mood] ? name : this.choice || name);
  }

  settle(): void {
    if (!SIDES[this.mood] && this.mood !== "off") this.call(this.mood);
  }

  private call(name: string): void {
    clearTimeout(this.calling);
    if (name !== this.name)
      this.calling = window.setTimeout(() => this.change(name, 0.3, true), PAUSE);
  }

  get key(): number {
    return PAIRS.findIndex((pair) => pair.some((k) => k === this.name));
  }

  private async begin(name: string, turn: number, lead: number, skip = false): Promise<void> {
    const got = await this.load(name).catch(() => null);
    const c = this.ctx;
    if (!c || !got || turn !== this.turn) return;
    const { track, tape } = got;
    this.deck = this.spin(
      track,
      tape,
      (skip && track.enter) || track.start,
      c.currentTime + lead,
      0,
    );
    if (track.loop) return;
    this.deck.node.addEventListener("ended", () => {
      if (turn === this.turn) this.play("menu");
    });
  }

  set heat(v: number) {
    const c = this.ctx;
    const d = this.deck;
    const h = d?.track.hot;
    if (!c || !d || !h) return;
    const t = c.currentTime;
    if (t < d.turning) return;
    const p = this.where(d, t);
    if (p >= h[0] && p < h[1]) {
      if (h[1] - p > AHEAD * 2) return;
      if (v >= 0.3 && this.encores < ENCORES) this.jump(d, t + (h[1] - p));
      else {
        this.encores = 0;
        this.cooled = t;
      }
      return;
    }
    if (v < 0.5 || t - this.cooled < REST) return;
    const bars = Math.ceil((p + AHEAD - d.track.start) / d.track.bar);
    this.jump(d, t + d.track.start + bars * d.track.bar - p);
  }

  private jump(d: Deck, at: number): void {
    this.encores++;
    this.leap(d, d.track.hot![0], at);
  }

  private leap(d: Deck, to: number, at: number): void {
    this.drop(d, at - SEAM, SEAM * 2);
    this.deck = this.spin(d.track, d.tape, to - SEAM, at - SEAM, SEAM);
    this.deck.turning = at + d.track.bar;
  }

  enter(): void {
    const c = this.ctx;
    const d = this.deck;
    const e = d?.track.enter;
    if (!c || !d || !e) return;
    if (this.where(d, c.currentTime) < e - 0.05) this.leap(d, e, c.currentTime + SEAM * 2);
  }

  rewind(): void {
    const c = this.ctx;
    const d = this.deck;
    if (!c || !d?.track.enter) return;
    if (this.where(d, c.currentTime) - d.track.start > 0.4)
      this.leap(d, d.track.start, c.currentTime + SEAM * 2);
  }

  dip(to: number, hold: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(to, t, 0.012);
    g.setTargetAtTime(1, t + hold, 0.22);
  }

  hush(): void {
    if (!this.ctx || !this.mood.startsWith("battle")) return;
    this.veil.frequency.setTargetAtTime(620, this.ctx.currentTime, 0.05);
  }

  clear(): void {
    if (this.ctx && this.veil.frequency.value < 19000)
      this.veil.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.06);
  }

  close(result: number, wait = 0.4): void {
    const c = this.ctx;
    if (!c) return;
    const name = VERDICT.at(Math.sign(result))!;
    if (this.verdict === name && this.deck && this.deck.begun < c.currentTime + wait) return;
    this.verdict = name;
    clearTimeout(this.calling);
    const turn = ++this.turn;
    const { mood } = this;
    this.mood = "off";
    if (SIDES[mood]) void this.prepare(mood);
    const d = this.deck;
    if (d) {
      if (d.begun > c.currentTime) d.node.stop();
      else this.drop(d, c.currentTime, Math.min(1.2, 0.35 + wait * 0.3));
    }
    this.deck = null;
    void this.begin(name, turn, wait);
  }
}
