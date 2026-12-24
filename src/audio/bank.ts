import { fileOf } from "../files.ts";
import type { SoundName } from "./names.ts";

interface Sheet {
  mark: number;
  sounds: Record<SoundName, [number, number][]>;
  loops: string[];
  halls: [number, number, number][];
}

export interface Cue {
  gain?: number;
  rate?: number;
  tune?: number;
  at?: number;
  pick?: number;
  loop?: boolean;
}

export interface Lane {
  head: AudioNode;
  nodes: AudioNode[];
}

export interface Voice {
  node: AudioBufferSourceNode;
  gain: GainNode;
  worth: number;
  ends: number;
}

const HEAD = 0.2;
const MOST = 44;
const TRIES = 8;
export const RATE = 48000;

export async function grab<T>(url: string, read: (r: Response) => Promise<T>, priority: RequestPriority = "auto"): Promise<T> {
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, k > 1 ? { cache: "reload", priority } : { priority });
      if (!r.ok) throw new Error(`${url} ${r.status}`);
      return await read(r);
    } catch (e) {
      if (k >= TRIES) throw e;
      await new Promise((go) => setTimeout(go, Math.min(15000, 160 * 2.5 ** k)));
    }
  }
}

export function decode(bytes: ArrayBuffer): Promise<AudioBuffer> {
  return new OfflineAudioContext(2, 1, RATE).decodeAudioData(bytes);
}

export function slip(tape: AudioBuffer, mark: number): number {
  const d = tape.getChannelData(0);
  const n = Math.min(d.length, Math.round(HEAD * tape.sampleRate));
  let top = 0;
  let at = Math.round(mark * tape.sampleRate);
  for (let i = 0; i < n; i++) if (Math.abs(d[i]!) > top) {
    top = Math.abs(d[i]!);
    at = i;
  }
  return at / tape.sampleRate - mark;
}

export class Bank {
  readonly opened: Promise<void>;
  private sheet: Sheet | null = null;
  private tape: AudioBuffer | null = null;
  private late = 0;
  private last = new Map<SoundName, number>();
  private voices: Voice[] = [];

  constructor(name: "cues" | "sfx", turn?: Promise<unknown>) {
    this.opened = turn ? turn.then(() => this.open(name, "low")) : this.open(name, "high");
    this.opened.catch(() => undefined);
  }

  private async open(name: string, priority: RequestPriority): Promise<void> {
    const [sheet, tape] = await Promise.all([
      grab(fileOf(`audio/${name}.json`), (r) => r.json() as Promise<Sheet>, priority),
      grab(fileOf(`audio/${name}.mp3`), (r) => r.arrayBuffer().then(decode), priority),
    ]);
    this.sheet = sheet;
    this.late = slip(tape, sheet.mark);
    this.tape = tape;
  }

  get ready(): boolean {
    return this.tape !== null;
  }

  hall(c: BaseAudioContext, k: number): AudioBuffer {
    const [at, dur, scale] = this.sheet!.halls[k]!;
    const tape = this.tape!;
    const from = Math.round((at + this.late) * tape.sampleRate);
    const n = Math.round(dur * tape.sampleRate);
    const b = c.createBuffer(2, n, tape.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = tape.getChannelData(Math.min(ch, tape.numberOfChannels - 1)).slice(from, from + n);
      for (let i = 0; i < d.length; i++) d[i] = d[i]! * scale;
      b.copyToChannel(d, ch);
    }
    return b;
  }

  play(c: BaseAudioContext, name: SoundName, lane: AudioNode | Lane, cue: Cue = {}): Voice | null {
    const to = "head" in lane ? lane.head : lane;
    const after = "head" in lane ? lane.nodes : [];
    const free = (): void => after.forEach((n) => n.disconnect());
    const rows = this.sheet?.sounds[name];
    if (!rows || !this.tape) {
      free();
      return null;
    }
    const now = c.currentTime;
    const worth = cue.loop ? 9 : cue.gain ?? 1;
    this.voices = this.voices.filter((v) => v.ends > now);
    if (this.voices.length >= MOST) {
      const least = this.voices.reduce((a, b) => (b.worth < a.worth ? b : a));
      if (least.worth >= worth) {
        free();
        return null;
      }
      least.gain.gain.setTargetAtTime(0, now, 0.012);
      least.node.stop(now + 0.08);
      least.ends = now;
    }
    const before = this.last.get(name) ?? -1;
    let k = cue.pick ?? Math.floor(Math.random() * rows.length);
    if (cue.pick === undefined && rows.length > 1 && k === before) k = (k + 1) % rows.length;
    this.last.set(name, k);
    const [at, dur] = rows[k % rows.length]!;
    const node = c.createBufferSource();
    node.buffer = this.tape;
    const rate = (cue.rate ?? 1) * (cue.tune ?? (cue.loop || cue.pick !== undefined ? 1 : 0.972 + Math.random() * 0.056));
    node.playbackRate.value = rate;
    const gain = c.createGain();
    gain.gain.value = (cue.gain ?? 1) * (cue.loop ? 1 : 0.92 + Math.random() * 0.16);
    node.connect(gain).connect(to);
    const from = at + this.late;
    const t = now + (cue.at ?? 0);
    if (cue.loop) {
      node.loop = true;
      node.loopStart = from;
      node.loopEnd = from + dur;
      node.start(t, from + Math.random() * dur);
    } else node.start(t, Math.max(0, from), dur + 0.02);
    node.onended = () => {
      node.disconnect();
      gain.disconnect();
      free();
    };
    const voice: Voice = { node, gain, worth, ends: cue.loop ? Infinity : t + dur / rate };
    this.voices.push(voice);
    return voice;
  }

  end(v: Voice, c: BaseAudioContext, tail = 0.08): void {
    v.gain.gain.setTargetAtTime(0, c.currentTime, tail);
    v.node.stop(c.currentTime + tail * 6);
    v.ends = c.currentTime;
  }
}
