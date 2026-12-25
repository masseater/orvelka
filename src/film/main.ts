import "@fontsource-variable/noto-sans-jp/index.css";
import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  getFirstEncodableAudioCodec,
} from "mediabunny";
import { SIDES, Sound, decode, grab, slip } from "#/audio/index.ts";
import { fileOf } from "#/files.ts";
import { fatal } from "#/lettering/index.ts";
import { dice } from "#/stage/index.ts";
import { MACHINES, STAGES, machineIndex } from "#/tuning/index.ts";
import { FPS, cueIn, type Score } from "./edit.ts";
import { blend } from "./mix.ts";
import { Reel } from "./reel.ts";
import { Sheet } from "./sheet.ts";
import { roll, tapeOf } from "./tape.ts";

const PICTURE = new Quality({ bitrate: 14e6, bitrateMode: "variable" });
const VOICE = new Quality({ bitrate: 192e3 });
const LOOK = 30;

const q = new URLSearchParams(location.search);
const pick = <T extends { id: string }>(key: string, list: readonly T[], spare: number): number => {
  const id = q.get(key);
  const i = id ? list.findIndex((x) => x.id === id) : spare;
  if (!list[i])
    throw new RangeError(`${key}=${id} は無い。使えるのは ${list.map((x) => x.id).join("、")}`);
  return i;
};

function hand(blob: Blob, name: string): string {
  const href = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href, download: name }).click();
  return href;
}

function show(it: HTMLElement): void {
  document.querySelector("#boot")?.remove();
  Object.assign(it.style, { width: "100%", height: "100%", objectFit: "contain" });
  document.querySelector("#stage")!.replaceChildren(it);
}

async function record(
  reel: Reel,
  tune: string,
  scores: Record<string, Score & { mark: number }>,
  each: (i: number) => void,
): Promise<Blob> {
  const every = FPS / Number(q.get("fps") ?? FPS);
  const film = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });
  const lens = new CanvasSource(reel.picture, {
    codec: "avc",
    quality: PICTURE,
    keyFrameInterval: 2,
  });
  const codec = await getFirstEncodableAudioCodec(["aac", "opus"], { quality: VOICE });
  const voice = new AudioBufferSource({ codec: codec!, quality: VOICE });
  film.addVideoTrack(lens, { frameRate: FPS / every });
  film.addAudioTrack(voice);
  await film.start();
  const sound = new Sound();
  const tape = tapeOf(sound, reel.length);
  const [music] = await Promise.all([
    grab(fileOf(`audio/${tune}.mp3`), (r) => r.arrayBuffer()).then(decode),
    sound.opened,
  ]);
  const heard = await roll(tape, reel.length, async (i) => {
    reel.advance(i, sound);
    if (i % every) return;
    reel.draw(i);
    each(i);
    await lens.add(i / FPS, every / FPS);
  });
  lens.close();
  const score = scores[tune]!;
  await voice.add(await blend(heard, music, cueIn(reel.clips, score) + slip(music, score.mark)));
  voice.close();
  await film.finalize();
  return new Blob([film.target.buffer!], { type: film.format.mimeType });
}

async function shoot(): Promise<void> {
  Math.random = dice(5).rnd;
  const hero = pick("film", MACHINES, 0);
  const { id, character } = MACHINES[hero]!;
  const foe = pick("foe", MACHINES, machineIndex(character.beats[0]!));
  const stage = pick("stage", STAGES, hero % STAGES.length);
  const tune =
    q.get("tune") ??
    SIDES[`battle${stage}` as keyof typeof SIDES]![Math.floor(hero / STAGES.length) % 2]!;
  const scores = await grab(
    fileOf("audio/music.json"),
    (r) => r.json() as Promise<Record<string, Score & { mark: number }>>,
  );
  const brief = q.has("sheet");
  const reel = await Reel.open({
    hero,
    foe,
    stage,
    score: scores[tune]!,
    quality: "high",
    gl: q.has("gl"),
    game: q.has("game"),
    only: q.get("only")?.split(",") ?? [],
    size: brief ? 0.5 : 1,
  });
  show(reel.picture);
  const look = Number(q.get("sheet") || LOOK);
  const sheet = new Sheet(Math.ceil(reel.length / look));
  const keep = (i: number): void => {
    document.title = `${id} ${Math.round((i / reel.length) * 100)}%`;
    if (i % look === 0)
      sheet.add(reel.picture, `${(i / FPS).toFixed(1)} ${reel.clips[reel.clipAt(i)]!.kind}`);
  };
  if (brief)
    for (let i = 0; i < reel.length; i++) {
      reel.advance(i, null);
      if (i % look) continue;
      await new Promise(requestAnimationFrame);
      reel.draw(i);
      if (reel.view.cutin.on) reel.draw(i);
      keep(i);
    }
  else
    show(
      Object.assign(document.createElement("video"), {
        src: hand(await record(reel, tune, scores, keep), `${id}.mp4`),
        controls: true,
        muted: true,
        autoplay: true,
        loop: true,
      }),
    );
  document.title = id;
  if (brief || q.has("strip")) hand(await sheet.print(), `${id}.jpg`);
}

export const film = (): Promise<void> =>
  shoot().catch((e: unknown) => {
    fatal(
      "トレナイ",
      e instanceof RangeError ? [] : ["新しい Chrome か Edge で開く"],
      e instanceof Error ? e.message : String(e),
    );
    throw e;
  });
