import { fileOf } from "#/files.ts";
import type { MechModel } from "./build.ts";
import { fineHull, hull } from "./hull.ts";

const PACKED = [
  "halyard",
  "cutwater",
  "bollard",
  "kedge",
  "fresnel",
  "fid",
  "sextant",
  "harpoon",
  "fender",
  "foghorn",
  "limpet",
  "semaphore",
  "ballast",
  "skipjack",
  "outrigger",
  "capstan",
  "davit",
];

export async function read(name: string): Promise<Uint8Array> {
  if (import.meta.env.SSR) {
    const { readFile } = await import("node:fs/promises");
    const here = import.meta.url;
    return readFile(new URL(`../../public/mech/${name}`, here));
  }
  const r = await fetch(fileOf(`mech/${name}`));
  if (!r.ok) throw new Error(`mech/${name} ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

const done: Record<string, MechModel> = {};
const packed = new Set<string>();
const near: Record<string, Promise<void>> = {};
const fine: Record<string, Promise<void>> = {};

const once = (
  list: Record<string, Promise<void>>,
  id: string,
  run: () => Promise<void>,
): Promise<void> =>
  (list[id] ??= run().catch((e: unknown) => {
    delete list[id];
    throw e;
  }));

export const load = (id: string, force = false): Promise<void> =>
  !force && !PACKED.includes(id)
    ? Promise.resolve()
    : once(near, id, async () => {
        done[id] = await hull(await read(`${id}.bin`));
        packed.add(id);
      });

export const mechOf = (id: string): MechModel => {
  const m = done[id];
  if (!m) throw new Error(`mech ${id} is not loaded`);
  return m;
};
export const hasMech = (id: string): boolean => PACKED.includes(id);

export async function refine(id: string): Promise<void> {
  await load(id);
  const m = mechOf(id);
  if (packed.has(id))
    await once(fine, id, async () => {
      m.levels.unshift(...(await fineHull(await read(`${id}.fine.bin`))));
    });
}

if (import.meta.env.SSR) await Promise.all(PACKED.map((id) => load(id)));
