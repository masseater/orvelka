import { RATE } from "#/audio/index.ts";

const LEVEL = { music: -19, voice: -17, whole: -15 } as const;
const MOST = 2.2;
const ROOF = 0.8;
const STEP = 64;
const RELEASE = 0.985;
const FADE = { head: 0.04, tail: 0.6 } as const;
const gainFor = (want: number, have: number): number => 10 ** ((want - have) / 20);

export async function render(
  seconds: number,
  wire: (c: OfflineAudioContext) => void,
): Promise<AudioBuffer> {
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  wire(c);
  return c.startRendering();
}

export const play = (c: OfflineAudioContext, buffer: AudioBuffer): AudioBufferSourceNode =>
  Object.assign(c.createBufferSource(), { buffer });

async function loudness(b: AudioBuffer): Promise<number> {
  const heard = await render(b.duration, (c) => {
    const shelf = Object.assign(c.createBiquadFilter(), { type: "highshelf" });
    shelf.frequency.value = 1682;
    shelf.gain.value = 4;
    const floor = Object.assign(c.createBiquadFilter(), { type: "highpass" });
    floor.frequency.value = 38;
    const src = play(c, b);
    src.connect(shelf).connect(floor).connect(c.destination);
    src.start();
  });
  const hop = Math.round(RATE * 0.1);
  const list = [0, 1].map((n) => heard.getChannelData(n));
  const power = Array.from({ length: Math.floor(heard.length / hop) }, (_, i) =>
    list.reduce(
      (n, d) => n + d.subarray(i * hop, (i + 1) * hop).reduce((q, v) => q + v * v, 0) / hop,
      0,
    ),
  );
  const blocks = power
    .slice(3)
    .map((_, i) => (power[i]! + power[i + 1]! + power[i + 2]! + power[i + 3]!) / 4);
  const mean = (l: readonly number[]): number =>
    l.reduce((n, v) => n + v, 0) / Math.max(1, l.length);
  const loud = (v: number): number => -0.691 + 10 * Math.log10(Math.max(1e-12, v));
  const open = blocks.filter((v) => loud(v) > -70);
  const gate = loud(mean(open)) - 10;
  return loud(mean(open.filter((v) => loud(v) > gate)));
}

function tame(b: AudioBuffer): AudioBuffer {
  const data = [0, 1].map((n) => b.getChannelData(n));
  const n = Math.ceil(b.length / STEP);
  const need = Array.from({ length: n }, (_, i) => {
    let top = 0;
    for (const d of data)
      for (let k = i * STEP; k < Math.min(b.length, (i + 1) * STEP); k++)
        top = Math.max(top, Math.abs(d[k]!));
    return Math.min(1, ROOF / Math.max(top, 1e-6));
  });
  const ahead = need.map((_, i) => Math.min(...need.slice(Math.max(0, i - 2), i + 5)));
  let held = 1;
  const gain = ahead.map((v) => (held = Math.min(v, 1 - (1 - held) * RELEASE)));
  for (const d of data)
    for (let k = 0; k < b.length; k++) {
      const i = Math.floor(k / STEP);
      const f = (k % STEP) / STEP;
      d[k]! *= Math.min(gain[i]!, gain[i]! + ((gain[i + 1] ?? gain[i]!) - gain[i]!) * f);
    }
  return b;
}

async function master(
  duration: number,
  wire: (c: OfflineAudioContext, out: AudioNode) => void,
): Promise<AudioBuffer> {
  const mix = (k: number): Promise<AudioBuffer> =>
    render(duration, (c) => {
      const out = c.createGain();
      out.gain.setValueAtTime(0, 0);
      out.gain.linearRampToValueAtTime(k, FADE.head);
      out.gain.setValueAtTime(k, duration - FADE.tail);
      out.gain.linearRampToValueAtTime(0, duration);
      out.connect(c.destination);
      wire(c, out);
    });
  return tame(await mix(gainFor(LEVEL.whole, await loudness(await mix(1)))));
}

export const trim = (voice: AudioBuffer, seconds: number): Promise<AudioBuffer> =>
  master(seconds, (c, out) => {
    const src = play(c, voice);
    src.connect(out);
    src.start();
  });

export async function lay(voice: AudioBuffer, tune: AudioBuffer): Promise<AudioBuffer> {
  const [music, shots] = [await loudness(tune), await loudness(voice)];
  return master(voice.duration, (c, out) => {
    for (const [b, g] of [
      [tune, gainFor(LEVEL.music, music)],
      [voice, Math.min(MOST, gainFor(LEVEL.voice, shots))],
    ] as const) {
      const src = play(c, b);
      const gain = c.createGain();
      gain.gain.value = g;
      src.connect(gain).connect(out);
      src.start();
    }
  });
}

export const blend = async (
  voice: AudioBuffer,
  tune: AudioBuffer,
  from: number,
): Promise<AudioBuffer> =>
  lay(
    voice,
    await render(voice.duration, (c) => {
      const src = play(c, tune);
      src.connect(c.destination);
      src.start(0, from);
    }),
  );
