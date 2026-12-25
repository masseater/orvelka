import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGFormat,
  UnsignedByteType,
} from "three/webgpu";
import { Errands } from "#/errand.ts";
import { fileOf } from "#/files.ts";
import { parted } from "./parted.ts";

const PATIENCE = 5000;

const errands = new Errands(
  () => new Worker(new URL("./weather.worker.ts", import.meta.url), { type: "module" }),
);
const skies = new Map<string, DataTexture>();
const coming = new Map<string, Promise<void>>();

function sheet(both: Uint8Array<ArrayBuffer>): DataTexture {
  const n = Math.sqrt(both.length / 2);
  const t = new DataTexture(both, n, n, RGFormat, UnsignedByteType);
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

async function fetched(id: string): Promise<Blob> {
  const r = await fetch(fileOf(`sky/${id}.webp`));
  if (!r.ok) throw new Error(`sky ${id}: ${r.status}`);
  return r.blob();
}

async function draw(id: string): Promise<void> {
  const file = await fetched(id);
  skies.set(
    id,
    await errands.run<Uint8Array<ArrayBuffer>, DataTexture>(file, sheet, () =>
      parted(file).then(sheet),
    ),
  );
}

export const weatherOf = (id: string): DataTexture | undefined => skies.get(id);

export async function gather(id: string): Promise<void> {
  if (skies.has(id)) return;
  let p = coming.get(id);
  if (!p) {
    p = draw(id)
      .catch((e: unknown) => console.warn(e))
      .finally(() => coming.delete(id));
    coming.set(id, p);
  }
  return Promise.race([p, new Promise<void>((go) => setTimeout(go, PATIENCE))]);
}
