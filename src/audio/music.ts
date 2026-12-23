import { decode, slip } from "./bank.ts";

export type Mood = "menu" | "battle0" | "battle1" | "battle2" | "off";

interface Track {
  stems: string[];
  mark: number;
  from: number;
  to: number;
  bar: number;
  loop: boolean;
}

interface Playing {
  name: string;
  nodes: AudioBufferSourceNode[];
  gains: GainNode[];
  out: GainNode;
  since: number;
  track: Track;
}

const LOUD = 0.9;

export class Music {
  private ctx: BaseAudioContext | null = null;
  private master!: GainNode;
  private duck!: GainNode;
  private tapes = new Map<string, Promise<AudioBuffer>>();
  private score: Promise<Record<string, Track>>;
  private now: Playing | null = null;
  private mood: Mood = "off";
  private turn = 0;
  private wanted = 0.55;
  private hot = false;

  constructor(private base: string) {
    this.score = fetch(`${base}music.json`).then((r) => r.json() as Promise<Record<string, Track>>);
    this.score.catch(() => undefined);
  }

  get opened(): Promise<unknown> {
    return this.score.then((s) => Promise.all(Object.keys(s).map((k) => this.fetch(k))));
  }

  join(c: BaseAudioContext, out: AudioNode): void {
    this.ctx = c;
    this.master = c.createGain();
    this.master.gain.value = this.wanted * LOUD;
    this.duck = c.createGain();
    this.duck.connect(this.master).connect(out);
  }

  set level(v: number) {
    this.wanted = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v * LOUD, this.ctx.currentTime, 0.1);
  }

  private async fetch(name: string): Promise<AudioBuffer[]> {
    const t = (await this.score)[name];
    if (!t) return [];
    return Promise.all(t.stems.map((file) => {
      let tape = this.tapes.get(file);
      if (!tape) {
        tape = fetch(this.base + file).then((r) => r.arrayBuffer()).then(decode);
        this.tapes.set(file, tape);
      }
      return tape;
    }));
  }

  prepare(mood: Mood): void {
    void this.fetch(mood).catch(() => undefined);
  }

  private fade(p: Playing, seconds: number): void {
    const t = this.ctx!.currentTime;
    p.out.gain.setTargetAtTime(0, t, seconds / 3);
    for (const n of p.nodes) n.stop(t + seconds * 1.6);
  }

  play(mood: Mood): void {
    if (mood === this.mood && this.now) return;
    this.mood = mood;
    const turn = ++this.turn;
    if (!this.ctx) return;
    if (this.now) this.fade(this.now, 0.7);
    this.now = null;
    if (mood !== "off") void this.begin(mood, turn, 0.05);
  }

  private async begin(name: string, turn: number, lead: number): Promise<void> {
    const [score, tapes] = await Promise.all([this.score, this.fetch(name)]).catch(() => [null, []] as [null, AudioBuffer[]]);
    const c = this.ctx;
    const track = score?.[name];
    if (!c || !track || !tapes.length || turn !== this.turn) return;
    const out = c.createGain();
    out.connect(this.duck);
    const since = c.currentTime + lead;
    const gains: GainNode[] = [];
    const nodes = tapes.map((tape, k) => {
      const late = slip(tape, track.mark);
      const n = c.createBufferSource();
      n.buffer = tape;
      const g = c.createGain();
      g.gain.value = k === 0 || this.hot ? 1 : 0;
      n.connect(g).connect(out);
      if (track.loop) {
        n.loop = true;
        n.loopStart = track.from + late;
        n.loopEnd = track.to + late;
      }
      n.start(since, Math.max(0, track.from + late));
      gains.push(g);
      return n;
    });
    this.now = { name, nodes, gains, out, since, track };
  }

  set heat(v: number) {
    const next = this.hot ? v > 0.3 : v >= 0.5;
    if (next === this.hot) return;
    this.hot = next;
    const p = this.now;
    if (!p || !this.ctx || p.gains.length < 2) return;
    const t = this.ctx.currentTime;
    const bars = Math.ceil((t - p.since) / p.track.bar);
    const at = Math.max(t, p.since + bars * p.track.bar);
    p.gains[1]!.gain.cancelScheduledValues(t);
    p.gains[1]!.gain.setTargetAtTime(next ? 1 : 0, at - (next ? 0.012 : 0), next ? 0.01 : 0.5);
  }

  dip(to: number, hold: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(to, t, 0.012);
    g.setTargetAtTime(1, t + hold, 0.22);
  }

  close(result: number): void {
    if (!this.ctx) return;
    const turn = ++this.turn;
    this.mood = "off";
    if (this.now) this.fade(this.now, 0.25);
    this.now = null;
    void this.begin(result > 0 ? "win" : result < 0 ? "lose" : "draw", turn, 0.35);
  }
}
