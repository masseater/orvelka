import "@fontsource-variable/noto-sans-jp/index.css";
import { SIDES, Sound, decode, grab, slip } from "#/audio/index.ts";
import { fileOf } from "#/files.ts";
import { fatal } from "#/lettering/index.ts";
import type { Studio } from "#/screens/index.ts";
import { dice } from "#/stage/index.ts";
import { MACHINES, STAGES, machineIndex } from "#/tuning/index.ts";
import { FPS, cueIn, type Score } from "./edit.ts";
import { blend } from "./mix.ts";
import { openMp4 } from "./mp4.ts";
import { Reel } from "./reel.ts";
import { filmReplay } from "./replay.ts";
import { Sheet } from "./sheet.ts";
import { show } from "./show.ts";
import { roll, tapeOf } from "./tape.ts";

const LOOK = 30;

const asked = (): URLSearchParams => new URLSearchParams(location.search);
const pick = <T extends { id: string }>(key: string, list: readonly T[], spare: number): number => {
  const id = asked().get(key);
  const i = id ? list.findIndex((x) => x.id === id) : spare;
  if (!list[i])
    throw new RangeError(`${key}=${id} は無い。使えるのは ${list.map((x) => x.id).join("、")}`);
  return i;
};

export function hand(blob: Blob, name: string): string {
  const href = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href, download: name }).click();
  return href;
}

async function record(
  reel: Reel,
  tune: string,
  scores: Record<string, Score & { mark: number }>,
  each: (i: number) => void,
): Promise<Blob> {
  const every = FPS / Number(asked().get("fps") ?? FPS);
  const film = await openMp4(reel.picture, FPS / every);
  const sound = new Sound();
  const tape = tapeOf(sound, reel.length, { sfx: 0.8, music: 0 });
  const [music] = await Promise.all([
    grab(fileOf(`audio/${tune}.mp3`), (r) => r.arrayBuffer()).then(decode),
    sound.opened,
  ]);
  const heard = await roll(tape, reel.length, async (i) => {
    reel.advance(i, sound);
    if (i % every) return;
    reel.draw(i);
    each(i);
    await film.add(i / every);
  });
  const score = scores[tune]!;
  return film.finish(await blend(heard, music, cueIn(reel.clips, score) + slip(music, score.mark)));
}

async function shoot(): Promise<void> {
  Math.random = dice(5).rnd;
  const q = asked();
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
  window.frameElement
    ? filmReplay(window.frameElement as Studio)
    : shoot().catch((e: unknown) => {
        fatal(
          "トレナイ",
          e instanceof RangeError ? [] : ["新しい Chrome か Edge で開く"],
          e instanceof Error ? e.message : String(e),
        );
        throw e;
      });
