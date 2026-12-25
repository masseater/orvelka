import type { BufferGeometry } from "three/webgpu";
import type { Look } from "#/tuning/index.ts";
import { read } from "./library.ts";
import { scatter } from "./pack.ts";

type Rounds = Partial<Record<Look, string>>;

const COMMON: Rounds = {
  shell: "shell",
  bolt: "bolt",
  missile: "missile",
  lob: "lob",
  mine: "mine",
  hook: "hook",
  blade: "blade",
  fin: "fin",
  wall: "wall",
  drone: "drone",
  lens: "lens",
  dart: "dart",
  needle: "needle",
  spear: "spear",
  buoy: "buoy",
  barnacle: "barnacle",
  stone: "stone",
  flare: "flare",
  torpedo: "torpedo",
  lamp: "lamp",
  boat: "boat",
  claw: "claw",
};
const OWN: Record<string, Rounds> = {
  bollard: { lance: "bolt" },
  kedge: { shell: "fluke" },
  harpoon: { missile: "rocket" },
  limpet: { shell: "whelk", lob: "urchin" },
  semaphore: { bolt: "salvo" },
  ballast: { lob: "weight" },
  outrigger: { bolt: "cane", shell: "cane", lance: "cane", mine: "trap" },
  capstan: { hook: "grapnel" },
};
export const ROUNDS: readonly string[] = [
  ...new Set([COMMON, ...Object.values(OWN)].flatMap((r) => Object.values(r))),
];
export const roundOf = (source: string, look: Look): string | undefined =>
  OWN[source.split(".", 1)[0]!]?.[look] ?? COMMON[look];

const done: Record<string, BufferGeometry> = {};
let coming: Promise<void> | null = null;
export const stock = (): Promise<void> =>
  (coming ??= read("munition.bin")
    .then(scatter)
    .then((all) => void Object.assign(done, all))
    .catch((e: unknown) => {
      coming = null;
      throw e;
    }));
export const munition = (name: string): BufferGeometry => {
  const g = done[name];
  if (!g) throw new Error(`munition ${name} is not loaded`);
  return g;
};
export const isStock = (g: BufferGeometry): boolean => Object.values(done).includes(g);
