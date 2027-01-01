import { fileOf } from "#/files.ts";
import type { SoundName } from "./names.ts";

type Take = [from: number, dur: number, crest?: number];

interface Sheet {
  mark: number;
  sounds: Partial<Record<SoundName, Take[]>>;
  loops: string[];
  halls: [number, number, number][];
}

interface Reel {
  tape: AudioBuffer;
  late: number;
  sheet: Sheet;
}

export interface Cue {
  gain?: number;
  rate?: number;
  tune?: number;
  at?: number;
  crest?: number;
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
const SOFT = 0.01;
const MOST = 44;
const TRIES = 8;
export const RATE = 48000;

export async function grab<T>(
  url: string,
  read: (r: Response) => Promise<T>,
  priority: RequestPriority = "auto",
): Promise<T> {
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
  for (let i = 0; i < n; i++)
    if (Math.abs(d[i]!) > top) {
      top = Math.abs(d[i]!);
      at = i;
    }
  return at / tape.sampleRate - mark;
}

async function wind(name: string, priority: RequestPriority): Promise<Reel> {
  const [sheet, tape] = await Promise.all([
    grab(fileOf(`audio/${name}.json`), (r) => r.json() as Promise<Sheet>, priority),
    grab(fileOf(`audio/${name}.mp3`), (r) => r.arrayBuffer().then(decode), priority),
  ]);
  return { sheet, tape, late: slip(tape, sheet.mark) };
}

export class Bank {
  readonly opened: Promise<void>;
  private reels: Reel[] = [];
  private last = new Map<SoundName, number>();
  private voices: Voice[] = [];

  constructor(names: readonly string[], turn?: Promise<unknown>) {
    this.opened = turn ? turn.then(() => this.open(names, "low")) : this.open(names, "high");
    this.opened.catch(() => undefined);
  }

  private async open(names: readonly string[], priority: RequestPriority): Promise<void> {
    this.reels = await Promise.all(names.map((n) => wind(n, priority)));
  }

  get ready(): boolean {
    return this.reels.length > 0;
  }

  hall(c: BaseAudioContext, k: number): AudioBuffer {
    const { sheet, tape, late } = this.reels.find((r) => r.sheet.halls.length)!;
    const [at, dur, scale] = sheet.halls[k]!;
    const from = Math.round((at + late) * tape.sampleRate);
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
    const reel = this.reels.find((r) => r.sheet.sounds[name]);
    if (!reel) {
      free();
      return null;
    }
    const rows = reel.sheet.sounds[name]!;
    const now = c.currentTime;
    const worth = cue.loop ? 9 : (cue.gain ?? 1);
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
    const [at, dur, top = 0] = rows[k % rows.length]!;
    const node = c.createBufferSource();
    node.buffer = reel.tape;
    const rate =
      (cue.rate ?? 1) *
      (cue.tune ?? (cue.loop || cue.pick !== undefined ? 1 : 0.972 + Math.random() * 0.056));
    node.playbackRate.value = rate;
    const gain = c.createGain();
    const loud = (cue.gain ?? 1) * (cue.loop ? 1 : 0.92 + Math.random() * 0.16);
    gain.gain.value = loud;
    gain.connect(to);
    const lag = cue.crest === undefined ? 0 : top - cue.crest * rate;
    const skip = Math.max(0, lag);
    const from = at + reel.late + skip;
    const t = now + (cue.at ?? 0) + Math.max(0, -lag) / rate;
    if (cue.loop) {
      node.loop = true;
      node.loopStart = from;
      node.loopEnd = from + dur;
      node.start(t, from + Math.random() * dur);
    } else node.start(t, Math.max(0, from), dur - skip + 0.02);
    if (skip) {
      const swell = c.createGain();
      swell.gain.setValueAtTime(0, t).linearRampToValueAtTime(1, t + Math.max(SOFT, cue.crest!));
      node.connect(swell).connect(gain);
    } else node.connect(gain);
    node.onended = () => {
      node.disconnect();
      gain.disconnect();
      free();
    };
    const voice: Voice = { node, gain, worth, ends: cue.loop ? Infinity : t + (dur - skip) / rate };
    this.voices.push(voice);
    return voice;
  }

  end(v: Voice, c: BaseAudioContext, tail = 0.08): void {
    v.gain.gain.setTargetAtTime(0, c.currentTime, tail);
    v.node.stop(c.currentTime + tail * 6);
    v.ends = c.currentTime;
  }
}
