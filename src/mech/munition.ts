import type { BufferGeometry } from "three/webgpu";
import { read } from "./library.ts";
import { scatter } from "./pack.ts";

export { ROUNDS, roundOf } from "./rounds.ts";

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
