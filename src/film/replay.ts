import { Sound, type Mood } from "#/audio/index.ts";
import { CLOSING, OPENING } from "#/camera/index.ts";
import { Devices } from "#/controls/index.ts";
import { Fit } from "#/frames/index.ts";
import { Match } from "#/match/index.ts";
import { saveOf } from "#/save/index.ts";
import { toReplay, type Order, type Studio } from "#/screens/index.ts";
import { createRenderer } from "#/stage/index.ts";
import { assemble } from "./assemble.ts";
import { FPS } from "./edit.ts";
import { trim } from "./mix.ts";
import { openMp4 } from "./mp4.ts";
import { TALL, WIDE } from "./plates.ts";
import { show } from "./show.ts";
import { roll, tapeOf } from "./tape.ts";

const LINGER = 90;
const DUSK = 36;
const SPARE = 60;

async function shoot({ replay, seat, settings, drawn, failed }: Order): Promise<Blob> {
  Object.defineProperties(window, {
    innerWidth: { value: WIDE },
    innerHeight: { value: TALL },
    devicePixelRatio: { value: 1 },
  });
  const { setup, frames, hash } = replay;
  const { sfx, music } = settings.sfx || settings.music ? settings : saveOf(null).settings;
  const save = saveOf({ settings: { ...settings, quality: "high", scale: 1 } });
  const mood = `battle${setup.stage}` as Mood;
  const sound = new Sound();
  sound.music.choice = settings.tune;
  const [renderer] = await Promise.all([
    createRenderer(false, new URLSearchParams(location.search).has("gl")),
    assemble(
      setup.slots.flatMap((s) => (s ? [s.machine] : [])),
      setup.stage,
    ),
    sound.opened,
    sound.music.prepare(mood),
  ]);
  const match = new Match(
    renderer,
    toReplay({ ...replay, seat: seat ?? replay.seat }),
    new Devices(save.bindings, { listen: () => undefined, pads: () => [] }),
    sound,
    save,
    new Fit(0),
    document.createElement("div"),
  );
  while (seat === null && !match.auto) match.look(-1);
  await match.rehearse();
  renderer.frameAutoUpdate = false;
  renderer.onDeviceLost = () => failed(new Error("GPU との接続が切れた"));
  const { staging } = match.view;
  Object.defineProperty(staging, "skippable", { value: false });
  staging.drawsNear = false;

  const picture = Object.assign(document.createElement("canvas"), { width: WIDE, height: TALL });
  const pen = picture.getContext("2d", { alpha: false })!;
  show(picture);
  const film = await openMp4(picture, FPS);
  const whole = OPENING.brief + frames + CLOSING + LINGER;
  let shown = 0;
  let left = LINGER;
  const heard = await roll(
    tapeOf(sound, whole + SPARE, { sfx, music }),
    whole + SPARE,
    async (i) => {
      if (!left) return;
      if (!i) sound.music.play(mood);
      renderer.updateFrame(1 / FPS);
      if (match.ended) {
        match.idle((i * 1000) / FPS);
        left--;
      } else {
        match.frame((i * 1000) / FPS);
        if (match.ended) sound.quiet();
      }
      for (const layer of [renderer.domElement, match.huds[0]!.canvas])
        pen.drawImage(layer, 0, 0, WIDE, TALL);
      pen.fillStyle = `rgb(0 0 0 / ${Math.max(0, 1 - left / DUSK)})`;
      pen.fillRect(0, 0, WIDE, TALL);
      await film.add(shown++);
      drawn(Math.min(1, shown / whole));
    },
  );
  if (match.ended?.hash !== hash) throw new Error("記録した試合と違う結果になった");
  return film.finish(await trim(heard, shown / FPS));
}

export const filmReplay = ({ order }: Studio): Promise<void> =>
  shoot(order).then(order.finished, order.failed);
