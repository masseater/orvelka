import { ST, type World, bySlot } from "../sim/state.ts";
import type { Look } from "../tuning.ts";
import type { Threat } from "../ui/hud.ts";
import { Music } from "./music.ts";

export interface Ear {
  slot: number;
  heading: number;
  bias: number;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private sfx!: GainNode;
  private ui!: GainNode;
  private hall!: ConvolverNode;
  private noise!: AudioBuffer;
  private brown!: AudioBuffer;
  music: Music | null = null;
  private engines = new Map<number, { gain: GainNode; filter: BiquadFilterNode; tone: OscillatorNode; pan: StereoPannerNode }>();
  private lasers = new Map<number, { gain: GainNode; stop: () => void }>();
  private alarmAt = new Map<string, number>();
  volume = { sfx: 0.8, music: 0.45 };
  private recent = new Map<string, number>();

  get state(): string {
    return this.ctx?.state ?? "none";
  }

  start(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const c = new AudioContext({ latencyHint: "interactive" });
    this.ctx = c;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -11;
    limiter.ratio.value = 7;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.16;
    limiter.connect(c.destination);
    this.out = c.createGain();
    this.out.gain.value = 0.9;
    this.out.connect(limiter);
    this.sfx = c.createGain();
    this.ui = c.createGain();
    this.sfx.connect(this.out);
    this.ui.connect(this.out);
    this.noise = this.fill(2, () => Math.random() * 2 - 1);
    let b = 0;
    this.brown = this.fill(3, () => {
      b = (b + (Math.random() * 2 - 1) * 0.06) / 1.02;
      return b * 5;
    });
    this.hall = c.createConvolver();
    const len = Math.round(c.sampleRate * 1.5);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        lp += ((Math.random() * 2 - 1) - lp) * (0.5 - t * 0.42);
        d[i] = lp * (1 - t) ** 3.2 * (i < 300 ? i / 300 : 1);
      }
    }
    this.hall.buffer = ir;
    const wet = c.createGain();
    wet.gain.value = 0.34;
    this.hall.connect(wet).connect(this.sfx);
    this.music = new Music(c, this.out, this.noise);
    this.apply();
  }

  apply(): void {
    if (!this.ctx) return;
    this.sfx.gain.value = this.volume.sfx;
    this.ui.gain.value = this.volume.sfx * 0.7;
    if (this.music) this.music.level = this.volume.music;
  }

  private fill(sec: number, f: (p: number) => number): AudioBuffer {
    const c = this.ctx!;
    const b = c.createBuffer(1, Math.round(sec * c.sampleRate), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = f(d[i - 1] ?? 0);
    return b;
  }

  private bus(gain: number, pan: number, far = 0, wet = 0.4, to?: AudioNode): AudioNode {
    const c = this.ctx!;
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    let head: AudioNode = g;
    if (far > 0.05) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 9000 * (1 - far) ** 1.6 + 700;
      f.connect(g);
      head = f;
    }
    g.connect(p);
    p.connect(to ?? this.sfx);
    if (wet > 0) {
      const s = c.createGain();
      s.gain.value = wet;
      p.connect(s).connect(this.hall);
    }
    return head;
  }

  private tone(to: AudioNode, type: OscillatorType, f0: number, f1: number, dur: number, gain: number, at = 0, attack = 0.002): void {
    const c = this.ctx!;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private hiss(to: AudioNode, type: BiquadFilterType, f0: number, f1: number, q: number, dur: number, gain: number, at = 0, attack = 0.002, brown = false): void {
    const c = this.ctx!;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = brown ? this.brown : this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.02);
  }

  private clang(to: AudioNode, base: number, dur: number, gain: number, at = 0): void {
    for (const [r, k] of [[1, 1], [1.47, 0.7], [2.09, 0.55], [2.83, 0.4], [3.97, 0.28], [5.43, 0.2]] as const) this.tone(to, "sine", base * r, base * r * 0.985, dur * (1.1 - r * 0.12), gain * k, at, 0.001);
  }

  private once(key: string, gap: number): boolean {
    const t = this.ctx!.currentTime;
    if (t - (this.recent.get(key) ?? -9) < gap) return false;
    this.recent.set(key, t);
    return true;
  }

  private shot(look: Look, to: AudioNode): void {
    switch (look) {
      case "beam":
        this.tone(to, "sawtooth", 1500, 170, 0.19, 0.2);
        this.tone(to, "square", 420, 90, 0.13, 0.14);
        this.hiss(to, "bandpass", 4200, 700, 1.1, 0.2, 0.4);
        this.tone(to, "sine", 130, 46, 0.18, 0.5);
        break;
      case "lance":
        this.hiss(to, "highpass", 1800, 500, 0.6, 0.3, 0.6);
        this.tone(to, "sawtooth", 2600, 110, 0.36, 0.26);
        this.tone(to, "sine", 170, 34, 0.42, 0.95);
        this.clang(to, 640, 0.5, 0.06, 0.02);
        break;
      case "shell":
      case "bolt":
      case "lob":
        this.hiss(to, "lowpass", 3400, 240, 0.5, 0.26, 0.85);
        this.tone(to, "triangle", 190, 40, 0.26, 0.95);
        if (look !== "shell") this.tone(to, "sine", 80, 30, 0.4, 0.7);
        break;
      case "wave":
        this.tone(to, "sawtooth", 116, 104, 0.62, 0.34, 0, 0.03);
        this.tone(to, "sawtooth", 174, 155, 0.62, 0.2, 0, 0.03);
        this.tone(to, "square", 58, 52, 0.7, 0.26, 0, 0.03);
        this.hiss(to, "bandpass", 520, 300, 1.4, 0.5, 0.3, 0, 0.03);
        break;
      case "fog":
        this.hiss(to, "lowpass", 1400, 260, 0.4, 1.1, 0.7, 0, 0.12);
        break;
      case "needle":
        this.hiss(to, "highpass", 5200, 2600, 0.9, 0.1, 0.5);
        this.clang(to, 2100, 0.22, 0.1);
        break;
      case "spear":
        this.hiss(to, "bandpass", 1500, 420, 0.8, 0.26, 0.8);
        this.tone(to, "triangle", 230, 60, 0.2, 0.6);
        this.clang(to, 820, 0.34, 0.1);
        break;
      case "buoy":
        this.tone(to, "sine", 210, 78, 0.26, 0.9);
        this.hiss(to, "lowpass", 900, 200, 0.6, 0.18, 0.5);
        break;
      case "lens":
      case "dart":
        this.clang(to, 1760, 0.6, 0.12);
        this.tone(to, "sine", 880, 1320, 0.18, 0.2);
        break;
      case "barnacle":
        this.clang(to, 340, 0.2, 0.16);
        this.tone(to, "triangle", 150, 70, 0.14, 0.4);
        break;
      case "tracer":
        this.hiss(to, "bandpass", 2600, 1100, 1.4, 0.06, 0.6);
        this.tone(to, "triangle", 330, 120, 0.06, 0.4);
        break;
      case "missile":
        this.hiss(to, "bandpass", 700, 2600, 0.8, 0.42, 0.34, 0, 0.03);
        this.tone(to, "triangle", 160, 70, 0.12, 0.3);
        break;
      case "hook":
        for (let i = 0; i < 6; i++) this.clang(to, 1500 + i * 90, 0.05, 0.07, i * 0.035);
        this.hiss(to, "bandpass", 900, 2400, 1.2, 0.24, 0.4);
        break;
      case "blade":
        for (let i = 0; i < 5; i++) this.hiss(to, "bandpass", 420, 1100, 2, 0.12, 0.5, i * 0.1, 0.04);
        break;
      case "fin":
        this.hiss(to, "bandpass", 1300, 3400, 2.4, 0.3, 0.3, 0, 0.04);
        this.clang(to, 980, 0.18, 0.05);
        break;
      case "mine":
        this.tone(to, "sine", 420, 260, 0.12, 0.35);
        this.hiss(to, "lowpass", 900, 200, 0.7, 0.15, 0.3);
        break;
      case "wall":
        this.tone(to, "sine", 90, 30, 0.6, 1);
        this.clang(to, 210, 0.9, 0.22);
        this.hiss(to, "lowpass", 1200, 140, 0.6, 0.5, 0.7);
        break;
      case "drone":
        this.tone(to, "triangle", 240, 520, 0.2, 0.25);
        break;
      default:
    }
  }

  private explosion(to: AudioNode, k: number): void {
    this.hiss(to, "lowpass", 2600, 70, 0.4, 0.55 * k + 0.25, 1.1, 0, 0.003);
    this.hiss(to, "lowpass", 420, 50, 0.6, 0.9 * k + 0.2, 1.5, 0.01, 0.01, true);
    this.tone(to, "sine", 110, 26, 0.5 * k + 0.2, 1);
    for (let i = 0; i < 4; i++) this.clang(to, 500 + Math.random() * 900, 0.12, 0.04, 0.12 + Math.random() * 0.3);
  }

  battle(w: World, ears: Ear[], threats: Threat[][], heats: { slot: number; heat: number; x: number; y: number; z: number }[]): void {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const main = bySlot(w, ears[0]!.slot)!;
    const place = (x: number, y: number, z: number): { pan: number; far: number; vol: number } => {
      let best = { pan: 0, far: 1, vol: 0 };
      for (const e of ears) {
        const f = bySlot(w, e.slot)!;
        const d = Math.hypot(x - f.x, y - f.y, z - f.z);
        const b = Math.atan2(x - f.x, z - f.z) - e.heading;
        const vol = 1 / (1 + (d / 62) ** 1.5);
        if (vol > best.vol) best = { pan: d < 8 ? e.bias : clamp(-Math.sin(b) * Math.min(1, d / 40) * 0.85 + e.bias, -1, 1), far: clamp(d / 260, 0, 0.85), vol };
      }
      return best;
    };
    const mine = (s: number): boolean => ears.some((e) => e.slot === s);
    for (const e of w.events) {
      const p = place(e.x, e.y, e.z);
      const own = mine(e.a);
      const v = own ? 1 : p.vol;
      if (v < 0.03) continue;
      const at = (g: number, wet = 0.4): AudioNode => this.bus(g * v, p.pan, own ? 0 : p.far, wet);
      switch (e.t) {
        case "shoot": {
          const look = e.s.split("|")[1] as Look;
          if (look !== "laser" && this.once(`sh${look}${e.a}`, look === "tracer" ? 0.03 : 0.045)) this.shot(look, at(0.42));
          break;
        }
        case "hit": {
          const got = mine(e.a);
          const gave = mine(e.b);
          if (!this.once(`hit${e.a}`, 0.03)) break;
          const heavy = clamp(e.v / 90, 0.4, 1.4);
          const b = at(got ? 0.95 : gave ? 0.7 : 0.4);
          if (got) {
            this.tone(b, "sine", 96, 28, 0.34 * heavy + 0.1, 1.1);
            this.hiss(b, "lowpass", 1900, 120, 0.6, 0.24, 1.1);
            this.clang(b, 172, 0.55, 0.32 * heavy);
            this.hiss(b, "bandpass", 3200, 900, 1.6, 0.09, 0.7);
          } else {
            this.clang(b, 520, 0.24, 0.2 * heavy);
            this.hiss(b, "bandpass", 2600, 800, 0.9, 0.12, 0.8);
            this.tone(b, "triangle", 210, 60, 0.16, 0.7 * heavy);
          }
          break;
        }
        case "guard":
        case "deflect":
          if (this.once(`gd${e.a}`, 0.05)) {
            this.clang(at(0.6), 900, 0.5, 0.22);
            this.hiss(at(0.4), "highpass", 3000, 5000, 0.7, 0.12, 0.5);
          }
          break;
        case "blast":
          this.explosion(at(0.55, 0.7), clamp(e.v / 9, 0.35, 1));
          break;
        case "wall":
          if (this.once("wall", 0.04)) this.hiss(at(0.4), "lowpass", 2400, 200, 0.6, 0.16, 0.8);
          break;
        case "kill":
          this.explosion(at(1.1, 1), 1.6);
          this.clang(at(0.6), 96, 1.6, 0.5);
          break;
        case "dash": {
          const b = at(own ? 0.42 : 0.3);
          this.hiss(b, "bandpass", 480, 1900, 0.8, 0.26, 0.9, 0, 0.012);
          this.tone(b, "sine", 120, 44, 0.2, 0.9);
          break;
        }
        case "step": {
          const b = at(own ? 0.4 : 0.26);
          this.hiss(b, "bandpass", 2400, 900, 1.2, 0.13, 0.9, 0, 0.004);
          this.tone(b, "triangle", 260, 110, 0.09, 0.5);
          if (e.v) this.clang(b, 1320, 0.32, 0.14);
          break;
        }
        case "jump":
          this.hiss(at(0.3), "bandpass", 300, 1200, 0.7, 0.3, 0.9, 0, 0.02);
          break;
        case "land": {
          const b = at(own ? 0.62 : 0.34, 0.3);
          this.tone(b, "sine", 84, 30, e.v ? 0.36 : 0.22, 1);
          this.hiss(b, "lowpass", 900, 110, 0.5, e.v ? 0.36 : 0.2, 0.9);
          this.clang(b, e.v ? 150 : 230, 0.16, 0.14);
          this.hiss(b, "highpass", 5200, 3000, 0.8, e.v ? 0.5 : 0.18, 0.12, 0.1, 0.03);
          break;
        }
        case "down":
          this.tone(at(0.7), "sine", 74, 24, 0.5, 1.1);
          this.hiss(at(0.6), "lowpass", 800, 90, 0.6, 0.5, 1);
          this.clang(at(0.4), 130, 0.5, 0.24);
          break;
        case "swing":
          this.hiss(at(own ? 0.42 : 0.3), "bandpass", e.v >= 2 ? 420 : 700, e.v >= 2 ? 1700 : 2600, 1.6, e.v >= 2 ? 0.3 : 0.2, 0.9, 0, 0.05);
          break;
        case "empty":
          if (own) {
            const b = this.bus(0.22, 0, 0, 0, this.ui);
            for (let i = 0; i < 3; i++) this.tone(b, "square", 310 - i * 40, 280 - i * 40, 0.09, 0.4, i * 0.1);
          }
          break;
        case "charge":
          if (own) this.tone(this.bus(0.2, 0, 0, 0.2), "triangle", 220, 880, 0.32, 0.4, 0, 0.12);
          break;
        case "burst":
        case "super": {
          const b = at(own ? 0.6 : 0.4, 0.9);
          for (const f of [110, 165, 220, 330, 494]) this.tone(b, "sawtooth", f, f * 1.012, 0.95, 0.12, 0, 0.05);
          this.hiss(b, "bandpass", 300, 4200, 0.6, 0.7, 0.6, 0, 0.12);
          this.tone(b, "sine", 60, 34, 0.8, 1);
          break;
        }
        case "splice":
          this.clang(at(0.5), 1175, 0.7, 0.16);
          this.clang(at(0.5), 1568, 0.8, 0.14, 0.09);
          break;
        case "haul": {
          const near = own || mine(e.b);
          const b = this.bus(near ? 0.75 : 0.5 * v, p.pan, near ? 0 : p.far, 0.5);
          for (let i = 0; i < 7; i++) this.clang(b, 620 + i * 85, 0.07, 0.13, i * 0.028);
          this.tone(b, "sawtooth", 92, 310, 0.34, 0.34, 0, 0.02);
          this.hiss(b, "bandpass", 500, 3200, 1.1, 0.34, 0.6, 0.02, 0.03);
          this.clang(b, 1480, 0.6, 0.12, 0.2);
          break;
        }
        case "snap":
          this.tone(at(0.8), "sawtooth", 900, 70, 0.22, 0.4);
          this.clang(at(0.8), 310, 0.7, 0.34);
          this.hiss(at(0.7), "highpass", 1800, 5200, 0.7, 0.16, 0.9);
          break;
        case "taut":
          this.tone(at(0.7), "triangle", 98, 131, 0.7, 0.8, 0, 0.004);
          this.tone(at(0.5), "sawtooth", 196, 262, 0.5, 0.18, 0, 0.004);
          break;
        case "trip":
          this.clang(at(0.9), 392, 0.8, 0.3);
          this.tone(at(0.9), "triangle", 131, 44, 0.4, 1);
          break;
        case "lineReady":
          if (ears.some((q) => bySlot(w, q.slot)!.team === bySlot(w, e.a)?.team)) {
            const b = this.bus(0.16, 0, 0, 0.2, this.ui);
            this.tone(b, "triangle", 587, 587, 0.08, 0.5);
            this.tone(b, "triangle", 880, 880, 0.14, 0.5, 0.08);
          }
          break;
        case "search":
          if (own) this.tone(this.bus(0.2, 0, 0, 0, this.ui), "triangle", 1320, 1760, 0.07, 0.5);
          break;
        case "order":
          if (own) for (const i of [0, 1]) this.tone(this.bus(0.2, 0, 0, 0, this.ui), "triangle", 660 + i * 330, 660 + i * 330, 0.07, 0.5, i * 0.08);
          break;
        case "mode":
        case "tow":
          this.clang(at(0.4), 740, 0.3, 0.2);
          this.hiss(at(0.3), "bandpass", 500, 2600, 1.4, 0.3, 0.5, 0, 0.06);
          break;
        case "spawn":
          if (own) this.tone(this.bus(0.3, 0, 0, 0.4), "triangle", 220, 440, 0.5, 0.5, 0, 0.1);
          break;
        case "over":
          this.end(w.winner === 2 ? 0 : ears.some((q) => bySlot(w, q.slot)!.team === w.winner) ? 1 : -1);
          break;
        default:
      }
    }
    for (const h of heats) {
      let e = this.engines.get(h.slot);
      if (!e) {
        const s = c.createBufferSource();
        s.buffer = this.brown;
        s.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 0.5;
        const gain = c.createGain();
        gain.gain.value = 0;
        const pan = c.createStereoPanner();
        const tone = c.createOscillator();
        tone.type = "sawtooth";
        tone.frequency.value = 52;
        const tg = c.createGain();
        tg.gain.value = 0.12;
        tone.connect(tg).connect(filter);
        s.connect(filter).connect(gain).connect(pan).connect(this.sfx);
        s.start();
        tone.start();
        e = { gain, filter, tone, pan };
        this.engines.set(h.slot, e);
      }
      const p = place(h.x, h.y, h.z);
      const own = mine(h.slot);
      const t = c.currentTime;
      e.gain.gain.setTargetAtTime(clamp(h.heat, 0, 1.2) * (own ? 0.42 : 0.36 * p.vol), t, 0.05);
      e.filter.frequency.setTargetAtTime(170 + h.heat * 620, t, 0.05);
      e.tone.frequency.setTargetAtTime(46 + h.heat * 46, t, 0.06);
      e.pan.pan.setTargetAtTime(p.pan, t, 0.05);
    }
    const lit = new Set<number>();
    for (const s of w.shots) {
      if (s.spec.kind !== "laser") continue;
      lit.add(s.id);
      if (this.lasers.has(s.id)) continue;
      const p = place(s.x, s.y, s.z);
      const b = this.bus(0.55 * (mine(s.owner) ? 1 : p.vol), p.pan, p.far, 0.6);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(1, c.currentTime + 0.05);
      const nodes: (OscillatorNode | AudioBufferSourceNode)[] = [];
      for (const [f, k] of [[78, 0.35], [156.8, 0.2], [233, 0.12], [468, 0.06]] as const) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        const og = c.createGain();
        og.gain.value = k;
        o.connect(og).connect(g);
        o.start();
        nodes.push(o);
      }
      const n = c.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      const nf = c.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = 1500;
      nf.Q.value = 0.7;
      const ng = c.createGain();
      ng.gain.value = 0.4;
      n.connect(nf).connect(ng).connect(g);
      n.start();
      nodes.push(n);
      g.connect(b);
      this.hiss(b, "highpass", 900, 3600, 0.6, 0.3, 0.8);
      this.lasers.set(s.id, {
        gain: g,
        stop: () => {
          g.gain.setTargetAtTime(0.0001, c.currentTime, 0.06);
          for (const q of nodes) q.stop(c.currentTime + 0.4);
        },
      });
    }
    for (const [id, l] of this.lasers) if (!lit.has(id)) {
      l.stop();
      this.lasers.delete(id);
    }
    threats.forEach((list, i) => {
      const ear = ears[i]!;
      const me = bySlot(w, ear.slot)!;
      const seen = new Set<string>();
      for (const t of list) {
        const key = `${i}${t.kind}${t.kind === "lock" ? t.key : ""}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const bearing = Math.atan2(t.x - me.x, t.z - me.z) - ear.heading;
        const pan = ears.length > 1 ? ear.bias : -Math.sin(bearing) * 0.9;
        const behind = Math.cos(bearing) < -0.2;
        const last = this.alarmAt.get(key) ?? -9;
        const gap = t.kind === "lock" ? 1.6 : t.kind === "melee" ? 0.16 : t.kind === "laser" ? 0.2 : 0.3 - t.near * 0.19;
        if (c.currentTime - last < gap) continue;
        this.alarmAt.set(key, c.currentTime);
        const b = this.bus(t.kind === "lock" ? 0.12 : 0.26, pan, 0, 0, this.ui);
        const drop = behind ? 0.75 : 1;
        if (t.kind === "lock") {
          this.tone(b, "sine", 1180 * drop, 1180 * drop, 0.05, 0.6);
          this.tone(b, "sine", 885 * drop, 885 * drop, 0.07, 0.6, 0.075);
        } else if (t.kind === "melee") {
          this.tone(b, "sawtooth", 196 * drop, 330 * drop, 0.13, 0.5);
        } else if (t.kind === "laser") {
          this.tone(b, "square", 990 * drop, 1040 * drop, 0.1, 0.32);
          this.tone(b, "square", 1485 * drop, 1560 * drop, 0.1, 0.2);
        } else if (t.kind === "missile") {
          this.tone(b, "triangle", 760 * drop, 1140 * drop, 0.1, 0.55);
        } else this.tone(b, "square", (720 + t.near * 260) * drop, (720 + t.near * 260) * drop, 0.055, 0.34);
      }
    });
    if (main.st === ST.dead) for (const e of this.engines.values()) e.gain.gain.setTargetAtTime(0, c.currentTime, 0.1);
  }

  private end(k: number): void {
    const b = this.bus(0.5, 0, 0, 0.8);
    const notes = k > 0 ? [220, 330, 440, 660] : k < 0 ? [220, 196, 165, 110] : [220, 220, 220, 220];
    notes.forEach((f, i) => {
      this.tone(b, "sawtooth", f, f, 0.9, 0.14, i * 0.16, 0.02);
      this.tone(b, "triangle", f / 2, f / 2, 0.9, 0.3, i * 0.16, 0.02);
    });
  }

  blip(kind: "move" | "ok" | "back" | "go"): void {
    if (!this.ctx) return;
    const b = this.bus(0.3, 0, 0, 0.1, this.ui);
    if (kind === "move") {
      this.tone(b, "triangle", 880, 700, 0.045, 0.5);
      this.hiss(b, "highpass", 3000, 4000, 0.7, 0.02, 0.2);
    } else if (kind === "ok") {
      this.clang(b, 660, 0.18, 0.24);
      this.tone(b, "triangle", 330, 330, 0.1, 0.4);
    } else if (kind === "back") this.tone(b, "triangle", 440, 220, 0.12, 0.5);
    else {
      this.tone(b, "sine", 90, 34, 0.6, 1);
      this.clang(b, 196, 1.1, 0.5);
    }
  }

  quiet(): void {
    if (!this.ctx) return;
    for (const e of this.engines.values()) e.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    for (const l of this.lasers.values()) l.stop();
    this.lasers.clear();
  }
}
