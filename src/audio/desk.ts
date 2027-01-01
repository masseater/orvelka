import { clamp } from "#/math.ts";
import type { World } from "#/sim/index.ts";
import { Bank, RATE, type Cue, type Lane, type Voice } from "./bank.ts";
import { BLIPS, type Blip } from "./blips.ts";
import { Music } from "./music.ts";
import type { SoundName } from "./names.ts";

export interface Place {
  pan: number;
  far: number;
  vol: number;
}

export interface Stream {
  voice: Voice;
  tone: BiquadFilterNode;
  pan: StereoPannerNode;
}

export const CLOSE: Readonly<Place> = { pan: 0, far: 0, vol: 1 };
const REAR = 0.7;
const SELF = 0.85;
const FRONT = 1.2;
const GLARE = { frequency: 3200, gain: -6, q: 0.6 };
const TRIM = 0.94;
const CLEAR = 20000;
const HUSH = { rest: 0.1, muffle: 500, back: 0.05 };
const HALL_WET = [0.2, 0.42, 0.4];
const AIR = ["air0", "air1", "air2"] as const;
const HOME = [0, -3, 2] as const;

export class Desk {
  private made: AudioContext | null = null;
  private ctx: AudioContext | null = null;
  readonly music: Music;
  private readonly cues: Bank;
  readonly bank: Bank;
  private out!: GainNode;
  key!: GainNode;
  own!: GainNode;
  hum!: GainNode;
  field!: GainNode;
  private veil!: BiquadFilterNode;
  private sfx!: GainNode;
  ui!: GainNode;
  private hall!: ConvolverNode;
  private wet!: GainNode;
  private berth = -1;
  private air: Voice | null = null;
  private readonly recent = new Map<string, number>();
  struck = -9;
  volume = { sfx: 0.8, music: 0.55 };

  constructor(tunes = true, turn?: Promise<unknown>) {
    this.music = new Music(turn);
    this.cues = new Bank(["cues"], turn);
    this.bank = new Bank(
      ["sfx", "more"],
      this.cues.opened
        .catch(() => undefined)
        .then(() => (tunes ? this.music.prime("menu") : undefined)),
    );
  }

  get state(): string {
    return this.ctx?.state ?? "none";
  }

  get opened(): Promise<unknown> {
    return Promise.all([this.cues.opened, this.bank.opened]);
  }

  get playing(): boolean {
    return this.ctx?.state === "running" && this.bank.ready;
  }

  get now(): number {
    return this.ctx!.currentTime;
  }

  prepare(): AudioContext {
    return (this.made ??= new AudioContext({ latencyHint: "interactive", sampleRate: RATE }));
  }

  start(): void {
    const c = this.prepare();
    if (c.state !== "running") void c.resume();
    if (this.ctx) return;
    this.ctx = c;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.11;
    const trim = c.createGain();
    trim.gain.value = TRIM;
    limiter.connect(trim).connect(c.destination);
    this.out = c.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(limiter);
    this.sfx = c.createGain();
    this.ui = c.createGain();
    this.key = c.createGain();
    this.key.gain.value = FRONT;
    this.own = c.createGain();
    this.hum = c.createGain();
    this.field = c.createGain();
    this.veil = c.createBiquadFilter();
    this.veil.type = "lowpass";
    this.veil.frequency.value = CLEAR;
    this.key.connect(this.sfx);
    const self = c.createGain();
    self.gain.value = SELF;
    this.own.connect(self).connect(this.sfx);
    this.hum.connect(this.veil);
    const rear = c.createGain();
    rear.gain.value = REAR;
    this.field.connect(rear).connect(this.veil).connect(this.sfx);
    const glare = c.createBiquadFilter();
    glare.type = "peaking";
    glare.frequency.value = GLARE.frequency;
    glare.gain.value = GLARE.gain;
    glare.Q.value = GLARE.q;
    this.sfx.connect(glare).connect(this.out);
    this.ui.connect(this.out);
    this.hall = c.createConvolver();
    this.hall.normalize = false;
    this.wet = c.createGain();
    this.wet.gain.value = 0;
    this.hall.connect(this.wet).connect(this.sfx);
    this.music.join(c, this.out);
    this.apply();
  }

  rest(on: boolean): void {
    void (on ? this.ctx?.suspend() : this.ctx?.resume());
  }

  apply(): void {
    if (!this.ctx) return;
    this.sfx.gain.value = this.volume.sfx * 1.2;
    this.ui.gain.value = this.volume.sfx * 1.1;
    this.music.level = this.volume.music;
  }

  play(name: SoundName, to: AudioNode | Lane, cue?: Cue): Voice | null {
    return this.bank.play(this.ctx!, name, to, cue);
  }

  end(voice: Voice, tail: number): void {
    this.bank.end(voice, this.ctx!, tail);
  }

  blip(kind: Blip): void {
    const c = this.ctx;
    if (!c) return;
    void this.cues.opened.then(() =>
      this.cues.play(
        c,
        BLIPS[kind],
        this.ui,
        kind === "count" || kind === "done" ? { pick: 0 } : kind === "last" ? { pick: 1 } : {},
      ),
    );
  }

  bus(p: Place, to: AudioNode, wet = 1): Lane {
    const c = this.ctx!;
    const pan = c.createStereoPanner();
    pan.pan.value = clamp(p.pan, -1, 1);
    const nodes: AudioNode[] = [pan];
    let head: AudioNode = pan;
    if (p.far > 0.04) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900 + 15000 * (1 - p.far) ** 2.2;
      f.connect(pan);
      nodes.push(f);
      head = f;
    }
    pan.connect(to);
    if (wet > 0) {
      const s = c.createGain();
      s.gain.value = wet * (0.6 + p.far * 1.6);
      pan.connect(s).connect(this.hall);
      nodes.push(s);
    }
    return { head, nodes };
  }

  flow(name: SoundName, to: AudioNode): Stream | null {
    const c = this.ctx!;
    const tone = c.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 400;
    const pan = c.createStereoPanner();
    tone.connect(pan).connect(to);
    const voice = this.play(name, { head: tone, nodes: [tone, pan] }, { gain: 0, loop: true });
    return voice && { voice, tone, pan };
  }

  room(k: number): void {
    if (this.berth === k || !this.bank.ready || !this.ctx) return;
    this.berth = k;
    this.hall.buffer = this.bank.hall(this.ctx, k % HALL_WET.length);
    this.wet.gain.value = HALL_WET[k % HALL_WET.length]! * 0.36;
    if (this.air) this.end(this.air, 0.3);
    this.air = this.play(AIR[k % AIR.length]!, this.sfx, { gain: 0.5, loop: true });
  }

  once(key: string, gap: number): boolean {
    const t = this.now;
    if (t - (this.recent.get(key) ?? -9) < gap) return false;
    this.recent.set(key, t);
    return true;
  }

  lasts(key: string, gap: number): boolean {
    const t = this.now;
    const since = t - (this.recent.get(key) ?? -9);
    this.recent.set(key, t);
    return since < gap;
  }

  private dip(node: AudioParam, to: number, hold: number, back: number, rest = 1): void {
    const t = this.now;
    node.cancelScheduledValues(t);
    node.setTargetAtTime(to, t, 0.008);
    node.setTargetAtTime(rest, t + hold, back);
  }

  muffle(to: number, hold: number, back: number): void {
    this.dip(this.veil.frequency, to, hold, back, CLEAR);
  }

  makeWay(depth: number, hold: number): void {
    this.dip(this.field.gain, depth, hold, 0.12);
    this.dip(this.hum.gain, depth, hold, 0.16);
    this.dip(this.own.gain, Math.sqrt(depth), hold, 0.1);
  }

  hush(seconds: number): void {
    for (const { gain } of [this.field, this.hum, this.own])
      this.dip(gain, HUSH.rest, seconds, HUSH.back);
    this.muffle(HUSH.muffle, seconds, HUSH.back);
    this.music.dip(HUSH.rest * 3, seconds);
  }

  tonic(w: World): number {
    return this.music.key < 0 ? w.setup.stage : this.music.key;
  }

  tune(w: World): number {
    return 2 ** (HOME[this.tonic(w) % HOME.length]! / 12);
  }

  protected leave(): void {
    if (this.air) this.end(this.air, 0.3);
    this.music.hush();
    this.air = null;
    this.berth = -1;
  }
}
