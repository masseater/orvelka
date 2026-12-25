import type { BufferGeometry } from "three/webgpu";
import { Errands } from "../errand.ts";
import type { MechModel } from "./build.ts";
import { type Crate, uncrate, uncrateFine } from "./crate.ts";
import { levelsOf, unpack } from "./pack.ts";
import type { Slab } from "./slab.ts";

export interface Order {
  file: Uint8Array;
  fine: boolean;
}

const errands = new Errands(() => new Worker(new URL("./hull.worker.ts", import.meta.url), { type: "module" }));

export const hull = (file: Uint8Array): Promise<MechModel> => errands.run<Crate, MechModel>({ file, fine: false } satisfies Order, uncrate, () => unpack(file));
export const fineHull = (file: Uint8Array): Promise<BufferGeometry[]> => errands.run<Slab[], BufferGeometry[]>({ file, fine: true } satisfies Order, uncrateFine, () => levelsOf(file));
