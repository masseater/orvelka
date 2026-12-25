import { MACHINES } from "#/tuning/index.ts";
import type { Player } from "./player.ts";
import type { Row } from "./record.ts";
import type { Block, Roll } from "./roll.ts";
import type { Plot } from "./curve.ts";
import { Script, type Act } from "./script.ts";
import { sheet, type Group, type Knob, type Sheet, type Values } from "./sheet.ts";

export { dial } from "./sheet.ts";

export interface Study {
  rows: readonly Row[];
  plot: (was: Study) => Plot;
  lines: Readonly<Record<string, readonly (readonly [number, number])[]>>;
}
export interface Scene {
  id: string;
  name: string;
  group?: string;
}
export interface Entry {
  group: string;
  name: string;
  blocks: () => readonly Block[];
}

export interface Screen {
  title: string;
  about: string;
  form: number;
  store?: string;
  sheet: Sheet;
  names: readonly string[];
  offered: readonly number[];
  scenes: readonly Scene[];
  first: { tab: string; scene: string };
  player: (target: number) => Player;
  study?: (tab: string, target: number, now: Values) => Study;
  ranks?: true;
  roll?: (target: number) => Roll;
  shelf?: (target: number) => Entry;
  follow?: (mine: Values, id: string, v: number) => void;
  raw: () => object;
  sound?: true;
}

type Whole = Partial<Omit<Screen, "sheet" | "scenes" | "player">> & Pick<Screen, "title" | "about">;
interface Plan extends Whole {
  dials: readonly Knob[] | readonly Group[];
  scenes: readonly Act[];
  foe?: number;
}
interface Built extends Whole, Pick<Screen, "sheet" | "player"> {
  scenes: readonly Scene[];
}

const NAMES = MACHINES.map((m) => m.name);
const READY = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));
const grouped = (dials: Plan["dials"]): readonly Group[] =>
  dials.every((d) => "knobs" in d) ? dials : [{ id: "main", name: "値", knobs: dials as Knob[] }];

export function screen(o: Plan | Built): Screen {
  if ("sheet" in o) return finished(o);
  const { dials, scenes, foe = 0, ...rest } = o;
  return finished({
    ...rest,
    sheet: sheet(
      grouped(dials),
      MACHINES.map((m) => m.id),
    ),
    scenes: scenes.map(({ name, group }, i) => ({ id: String(i), name, ...(group && { group }) })),
    player: (machine) => new Script(scenes, machine, foe),
  });
}

const finished = (o: Built): Screen => ({
  form: 1,
  names: NAMES,
  offered: READY,
  first: { tab: o.sheet.groups[0]!.id, scene: o.scenes[0]!.id },
  raw: () => o.sheet.read(),
  ...o,
});
