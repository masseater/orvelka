import type { BufferGeometry } from "three/webgpu";
import { errand } from "../errand.ts";
import type { MechModel } from "./build.ts";
import { type Crate, uncrate, uncrateFine } from "./crate.ts";
import { levelsOf, unpack } from "./pack.ts";
import type { Slab } from "./slab.ts";

export interface Order {
  file: Uint8Array;
  fine: boolean;
}

const hire = (): Worker => new Worker(new URL("./hull.worker.ts", import.meta.url), { type: "module" });

export const hull = (file: Uint8Array): Promise<MechModel> => errand<Crate, MechModel>(hire, { file, fine: false } satisfies Order, uncrate, () => unpack(file));
export const fineHull = (file: Uint8Array): Promise<BufferGeometry[]> => errand<Slab[], BufferGeometry[]>(hire, { file, fine: true } satisfies Order, uncrateFine, () => levelsOf(file));
