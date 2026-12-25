import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RGBAFormat,
  UnsignedByteType,
  type WebGPURenderer,
} from "three/webgpu";
import { Errands } from "#/errand.ts";
import { fileOf } from "#/files.ts";
import { FRAMES, RES, unroll } from "./unroll.ts";

export const BOOK = { blast: 0, puff: 1, skirt: 2 } as const;
const NAMES = ["blast", "puff", "skirt"] as const;
const PAGES = FRAMES * NAMES.length;
const SIP = 16;

type Levels = Uint8Array<ArrayBuffer>[];
interface Backend {
  device?: GPUDevice;
  get(t: DataArrayTexture): { texture: GPUTexture };
}

async function fetched(name: string): Promise<Blob> {
  const r = await fetch(fileOf(`fx/${name}.webp`));
  if (!r.ok) throw new Error(`fx ${name}: ${r.status}`);
  return r.blob();
}

function sheet(): DataArrayTexture {
  const t = new DataArrayTexture(null, RES, RES, PAGES);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = NoColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 1;
  t.source.dataReady = t.mipmapsAutoUpdate = false;
  t.needsUpdate = true;
  return t;
}

function printed(renderer: WebGPURenderer, t: DataArrayTexture, drawn: Uint8Array): void {
  t.image.data = drawn;
  t.source.dataReady = t.mipmapsAutoUpdate = true;
  t.needsUpdate = true;
  renderer.initTexture(t);
}

async function poured({ queue }: GPUDevice, texture: GPUTexture, levels: Levels): Promise<void> {
  const pour = (mipLevel: number, from: number, pages: number): Promise<void> => {
    const size = RES >> mipLevel;
    queue.writeTexture(
      { texture, mipLevel, origin: [0, 0, from] },
      levels[mipLevel]!,
      { offset: from * size * size * 4, bytesPerRow: size * 4, rowsPerImage: size },
      [size, size, pages],
    );
    return new Promise((r) => setTimeout(r, SIP));
  };
  for (let from = 0; from < PAGES; from += FRAMES) await pour(0, from, FRAMES);
  await Promise.all(levels.slice(1).map((_, i) => pour(i + 1, 0, PAGES)));
}

const errands = new Errands(
  () => new Worker(new URL("./plume.worker.ts", import.meta.url), { type: "module" }),
);
let sheets: [DataArrayTexture, DataArrayTexture] | null = null;
let coming: Promise<void> | null = null;

async function draw(renderer: WebGPURenderer): Promise<void> {
  const books = await Promise.all(NAMES.map(fetched));
  const drawn = await errands.run<Levels[], Levels[]>(
    books,
    (sent) => sent,
    () => unroll(books),
  );
  const backend = renderer.backend as unknown as Backend;
  for (const [i, t] of plumeSheets().entries()) {
    renderer.initTexture(t);
    if (backend.device) await poured(backend.device, backend.get(t).texture, drawn[i]!);
    else printed(renderer, t, drawn[i]![0]!);
  }
}

export function plumes(renderer: WebGPURenderer): Promise<void> {
  return (coming ??= draw(renderer).catch((e: unknown) => {
    console.warn(e);
    coming = null;
  }));
}

export function plumeSheets(): [DataArrayTexture, DataArrayTexture] {
  return (sheets ??= [sheet(), sheet()]);
}
