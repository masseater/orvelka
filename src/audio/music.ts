type Mood = "menu" | "battle" | "off";

const ROOT = 73.42;
const semi = (n: number): number => ROOT * 2 ** (n / 12);
const BATTLE_BASS = [0, 0, 12, 0, 10, 0, 7, 0, 0, 12, 5, 3];
const CHORDS = [[0, 7, 12, 15], [-4, 8, 12, 15], [3, 10, 15, 19], [-2, 5, 10, 14]];
const TUNE = [24, -1, 22, 19, -1, 17, 19, -1, -1, 15, 17, -1, 24, -1, 27, 26, -1, 22, 24, -1, -1, -1, -1, -1];

export class Music {
  private gain: GainNode;
  private next = 0;
  private step = 0;
  private timer = 0;
  private mood: Mood = "off";
  heat = 0;

  constructor(private ctx: AudioContext, out: AudioNode, private noise: AudioBuffer) {
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    const tame = ctx.createBiquadFilter();
    tame.type = "lowpass";
    tame.frequency.value = 5200;
    this.gain.connect(tame).connect(out);
  }

  private wanted = 0.45;
  set level(v: number) {
    this.wanted = v;
    if (this.mood !== "off") this.gain.gain.setTargetAtTime(v * 0.55, this.ctx.currentTime, 0.2);
  }

  play(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.step = 0;
    this.gain.gain.setTargetAtTime(mood === "off" ? 0 : this.wanted * 0.55, this.ctx.currentTime, 0.4);
    clearInterval(this.timer);
    if (mood === "off") return;
    this.next = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.pump(), 40);
  }

  private pump(): void {
    if (this.ctx.state !== "running") return;
    if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05;
    const dur = this.mood === "battle" ? 60 / 138 / 3 : 60 / 72 / 3;
    while (this.next < this.ctx.currentTime + 0.18) {
      this.beat(this.next, dur);
      this.next += dur;
      this.step++;
    }
  }

  private beat(t: number, dur: number): void {
    const s = this.step;
    const bar = Math.floor(s / 12);
    const k = s % 12;
    const chord = CHORDS[Math.floor(bar / 2) % 4]!;
    if (this.mood === "battle") {
      const b = BATTLE_BASS[k]!;
      this.pluck(t, semi(b + chord[0]!) / 1, dur * 1.7, k % 3 === 0 ? 0.32 : 0.18, "sawtooth", 420);
      if (k === 0 || k === 5 || k === 6 || (bar % 4 === 3 && k > 8)) this.drum(t, 0.85, 58);
      if (k === 3 || k === 9) this.snap(t, 0.3);
      if (k % 3 === 2) this.snap(t, 0.07, 6500);
      const n = TUNE[(bar % 8 >= 4 ? k + 12 * (bar % 2) : 99)] ?? -1;
      if (n >= 0) this.pluck(t, semi(n), dur * 3.2, 0.13, "square", 1900);
      if (k === 0) for (const c of chord) this.pad(t, semi(c + 12), dur * 12, 0.032);
    } else {
      if (k === 0) for (const c of chord) this.pad(t, semi(c + 12), dur * 13, 0.05);
      if (k % 2 === 0) this.pluck(t, semi(chord[(k / 2 + bar) % 4]! + 24), dur * 4, 0.09, "triangle", 2400);
      if (k === 0 && bar % 2 === 0) this.drum(t, 0.5, 46);
    }
  }

  private env(t: number, a: number, d: number, g: number): GainNode {
    const n = this.ctx.createGain();
    n.gain.setValueAtTime(0.0001, t);
    n.gain.exponentialRampToValueAtTime(g, t + a);
    n.gain.exponentialRampToValueAtTime(0.0001, t + d);
    n.connect(this.gain);
    return n;
  }

  private pluck(t: number, f: number, d: number, g: number, type: OscillatorType, cut: number): void {
    const e = this.env(t, 0.004, d, g);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(cut * 3, t);
    lp.frequency.exponentialRampToValueAtTime(cut * 0.5, t + d);
    lp.connect(e);
    for (const x of [0.997, 1.003]) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * x;
      o.connect(lp);
      o.start(t);
      o.stop(t + d + 0.02);
    }
  }

  private pad(t: number, f: number, d: number, g: number): void {
    const e = this.env(t, d * 0.35, d, g);
    for (const x of [0.995, 1, 1.006]) {
      const o = this.ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = f * x;
      o.connect(e);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  private drum(t: number, g: number, f: number): void {
    const e = this.env(t, 0.002, 0.34, g);
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(f * 3, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    o.connect(e);
    o.start(t);
    o.stop(t + 0.36);
    this.snap(t, g * 0.12, 900);
  }

  private snap(t: number, g: number, f = 2100): void {
    const e = this.env(t, 0.001, 0.11, g);
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const b = this.ctx.createBiquadFilter();
    b.type = "bandpass";
    b.frequency.value = f;
    b.Q.value = 0.8;
    s.connect(b).connect(e);
    s.start(t, (this.step * 0.13) % 1.6);
    s.stop(t + 0.13);
  }
}
