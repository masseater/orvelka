import { unpackWords, type SavedReplay } from "#/replay/index.ts";
import { NEUTRAL, bySlot, createWorld, stepWorld, type World } from "#/sim/index.ts";
import { DRILLS, Drill, Training } from "#/training/index.ts";
import type { LogEntry } from "./logbook.ts";

export type Log = SavedReplay & Partial<LogEntry>;

export function restart(w: World): void {
  const { fighters, ...fresh } = createWorld(w.setup);
  Object.assign(w, fresh);
  for (const f of fighters) {
    const now = bySlot(w, f.slot)!;
    Object.assign(now, f, { input: now.input });
  }
}

export function* rerun({ setup, words, frames, mode, drill, turns = [] }: Log): Generator<World> {
  const w = createWorld(setup);
  const tracks = unpackWords(words, frames);
  const lesson = drill
    ? new Drill(
        DRILLS.find((d) => d.id === drill)!,
        () => "",
      )
    : null;
  const training = mode === "training" ? new Training(0, 2) : null;
  lesson?.place(w);
  for (let i = 0; i <= frames; i++) {
    for (const { at, reset, options } of turns) {
      if (at !== i) continue;
      if (reset) {
        restart(w);
        training?.rewind();
        lesson?.place(w);
      }
      if (options) Object.assign(training!.options, options);
    }
    if (i === frames) return;
    lesson?.before(w);
    stepWorld(
      w,
      tracks.map((t) => t[i] ?? NEUTRAL),
    );
    lesson?.after(w);
    training?.after(w);
    yield w;
  }
}
