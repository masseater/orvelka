import { RATE, type Sound } from "#/audio/index.ts";
import { FPS } from "./edit.ts";

const NUDGE = 1e-4;

export function tapeOf(sound: Sound, frames: number, volume: Sound["volume"]): OfflineAudioContext {
  const tape = Object.defineProperties(
    new OfflineAudioContext(2, Math.ceil((frames / FPS) * RATE), RATE),
    {
      state: { get: () => "running" },
      resume: { value: () => Promise.resolve() },
    },
  );
  window.AudioContext = function () {
    return tape;
  } as unknown as typeof AudioContext;
  sound.volume = volume;
  sound.start();
  return tape;
}

export function roll(
  tape: OfflineAudioContext,
  frames: number,
  each: (i: number) => Promise<void>,
): Promise<AudioBuffer> {
  let clock = 0;
  performance.now = () => clock;
  return new Promise((done, fail) => {
    for (let i = 0; i < frames; i++) {
      tape
        .suspend(i / FPS + NUDGE)
        .then(() => {
          clock = (i * 1000) / FPS;
          return each(i);
        })
        .then(() => OfflineAudioContext.prototype.resume.call(tape))
        .catch(fail);
    }
    tape.startRendering().then(done, fail);
  });
}
