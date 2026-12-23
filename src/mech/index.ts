import { bollard } from "./bollard.ts";
import type { MechModel } from "./build.ts";
import { cutwater } from "./cutwater.ts";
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

const make: Record<string, () => MechModel> = { cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore };
const PACKED = ["halyard"];

async function read(name: string): Promise<Uint8Array> {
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
const fine: Record<string, Promise<void>> = {};

export async function load(id: string): Promise<void> {
  done[id] = await unpack(await read(`${id}.bin`));
  packed.add(id);
}
await Promise.all(PACKED.map(load));

export const mechOf = (id: string): MechModel => (done[id] ??= make[id]!());
export const hasMech = (id: string): boolean => packed.has(id) || id in make;

export function refine(id: string): Promise<void> {
  const m = mechOf(id);
  if (!packed.has(id)) return Promise.resolve();
  return (fine[id] ??= read(`${id}.fine.bin`).then(open).then(({ head, body }) => {
    m.levels.unshift(...head.levels.map((l) => geometryOf(head, body, l)));
  }));
}
