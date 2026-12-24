import { NEUTRAL } from "../sim/input.ts";
import { type World, bySlot, createWorld } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { DRILLS, Drill } from "./drill.ts";
import type { LogEntry } from "./logbook.ts";
import type { SavedReplay } from "./save.ts";
import { Training } from "./training.ts";
import { unpackWords } from "./words.ts";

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
  const lesson = drill ? new Drill(DRILLS.find((d) => d.id === drill)!, () => "") : null;
  const training = mode === "training" ? new Training(0, 2) : null;
  lesson?.place(w);
  for (let i = 0; i <= frames; i++) {
    for (const { at, reset, options } of turns) {
      if (at !== i) continue;
      if (reset) restart(w);
      if (reset) lesson?.place(w);
      if (options) Object.assign(training!.options, options);
    }
    if (i === frames) return;
    lesson?.before(w);
    stepWorld(w, tracks.map((t) => t[i] ?? NEUTRAL));
    lesson?.after(w);
    training?.after(w);
    yield w;
  }
}
