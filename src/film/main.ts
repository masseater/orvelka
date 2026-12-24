import "@fontsource-variable/noto-sans-jp/index.css";
import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, getFirstEncodableAudioCodec } from "mediabunny";
import { decode, grab, slip } from "../audio/bank.ts";
import { SIDES } from "../audio/music.ts";
import { Sound } from "../audio/sound.ts";
import { fileOf } from "../files.ts";
import { STAGES } from "../sim/stage.ts";
import { MACHINES, machineIndex } from "../tuning.ts";
import { FPS, type Score, cueIn } from "./edit.ts";
import { blend } from "./mix.ts";
import { Reel } from "./reel.ts";
import { Sheet } from "./sheet.ts";
import { roll, tapeOf } from "./tape.ts";

const RATE = { video: 14e6, audio: 192e3 } as const;
const LOOK = 30;

const q = new URLSearchParams(location.search);
const seat = (key: string, spare: number): number => {
  const id = q.get(key);
  const i = id ? machineIndex(id) : spare;
  if (!MACHINES[i]) throw new Error(`機体 ${id ?? i} が無い`);
  return i;
};

function steady(): void {
  let s = 0x2f6e2b1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    const t = Math.imul(s ^ (s >>> 15), 1 | s);
    const u = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((u ^ (u >>> 14)) >>> 0) / 4294967296;
  };
}

function hand(blob: Blob, name: string): void {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  a.click();
}

async function shoot(): Promise<void> {
  steady();
  const hero = seat("machine", 0);
  const { id, character } = MACHINES[hero]!;
  const foe = seat("foe", machineIndex(character.beats[0]!));
  const stage = Math.max(0, q.has("stage") ? STAGES.findIndex((s) => s.id === q.get("stage")) : hero % STAGES.length);
  const name = q.get("tune") ?? SIDES[`battle${stage}` as keyof typeof SIDES]![Math.floor(hero / STAGES.length) % 2]!;
  const scores = await grab(fileOf("audio/music.json"), (r) => r.json() as Promise<Record<string, Score & { mark: number }>>);
  const score = scores[name]!;
  const mute = q.has("sheet");
  const reel = await Reel.open({ hero, foe, stage, score, quality: "high", gl: q.has("gl"), game: q.has("game"), only: q.get("only")?.split(",") ?? [], size: mute ? 0.5 : 1 });
  const { length, picture } = reel;
  const every = FPS / Number(q.get("fps") ?? FPS);
  const look = Number(q.get("sheet") || LOOK);
  const sheet = new Sheet(Math.ceil(length / look));
  const film = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const lens = new CanvasSource(picture, { codec: "avc", quality: new Quality({ bitrate: RATE.video, bitrateMode: "variable" }), keyFrameInterval: 2 });
  const codec = await getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: 2, sampleRate: 48000, quality: new Quality({ bitrate: RATE.audio }) });
  const voice = new AudioBufferSource({ codec: codec!, quality: new Quality({ bitrate: RATE.audio }) });
  film.addVideoTrack(lens, { frameRate: FPS / every });
  film.addAudioTrack(voice);
  if (!mute) await film.start();
  const sound = new Sound();
  const tape = tapeOf(sound, length);
  if (!mute) await sound.opened;
  const step = async (i: number): Promise<void> => {
    reel.advance(i, mute ? null : sound);
    const [shown, kept] = [!mute && i % every === 0, i % look === 0];
    if (!shown && !kept) return;
    await new Promise(requestAnimationFrame);
    reel.draw(i);
    if (kept) sheet.add(picture, `${(i / FPS).toFixed(1)} ${reel.shots[reel.shotAt(i)]!.kind}`);
    if (shown) await lens.add(i / FPS, every / FPS);
    document.title = `${id} ${Math.round((i / length) * 100)}%`;
  };
  if (mute) for (let i = 0; i < length; i++) await step(i);
  else {
    const [heard, tune] = await Promise.all([roll(tape, length, step), grab(fileOf(`audio/${name}.mp3`), (r) => r.arrayBuffer()).then(decode)]);
    lens.close();
    await voice.add(await blend(heard, tune, cueIn(reel.shots, score) + slip(tune, score.mark)));
    voice.close();
    await film.finalize();
    hand(new Blob([film.target.buffer!], { type: film.format.mimeType }), `${id}.mp4`);
  }
  hand(await sheet.print(), `${id}.jpg`);
  document.title = "done";
}

await shoot();
