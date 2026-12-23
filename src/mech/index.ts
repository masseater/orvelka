import { bollard } from "./bollard.ts";
import type { MechModel } from "./build.ts";
import { fender } from "./fender.ts";
import { fid } from "./fid.ts";
import { foghorn } from "./foghorn.ts";
import { fresnel } from "./fresnel.ts";
import { harpoon } from "./harpoon.ts";
import { kedge } from "./kedge.ts";
import { limpet } from "./limpet.ts";
import { geometryOf, open, unpack } from "./pack.ts";
import { semaphore } from "./semaphore.ts";
import { sextant } from "./sextant.ts";

const make: Record<string, () => MechModel> = { bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore };
const PACKED = ["halyard", "cutwater"];

export async function read(name: string): Promise<Uint8Array> {
  if (import.meta.env.SSR) {
    const { readFile } = await import("node:fs/promises");
    const here = import.meta.url;
    return readFile(new URL(`../../public/mech/${name}`, here));
  }
  const r = await fetch(`${import.meta.env.BASE_URL}mech/${name}`);
  if (!r.ok) throw new Error(`mech/${name} ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

const done: Record<string, MechModel> = {};
const packed = new Set<string>();
const near: Record<string, Promise<void>> = {};
const fine: Record<string, Promise<void>> = {};

const once = (list: Record<string, Promise<void>>, id: string, run: () => Promise<void>): Promise<void> => (list[id] ??= run().catch((e: unknown) => {
  delete list[id];
  throw e;
}));

export const load = (id: string, force = false): Promise<void> => (!force && !PACKED.includes(id) ? Promise.resolve() : once(near, id, async () => {
  done[id] = await unpack(await read(`${id}.bin`));
  packed.add(id);
}));

export const mechOf = (id: string): MechModel => {
  const m = done[id] ?? make[id]?.();
  if (!m) throw new Error(`mech ${id} is not loaded`);
  return (done[id] = m);
};
export const hasMech = (id: string): boolean => PACKED.includes(id) || id in make;

export async function refine(id: string): Promise<void> {
  await load(id);
  const m = mechOf(id);
  if (packed.has(id)) await once(fine, id, async () => {
    const { head, body } = await open(await read(`${id}.fine.bin`));
    m.levels.unshift(...head.levels.map((l) => geometryOf(head, body, l)));
  });
}

if (import.meta.env.SSR) await Promise.all(PACKED.map((id) => load(id)));
