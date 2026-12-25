import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType } from "three/webgpu";
import { Errands } from "../errand.ts";
import { fileOf } from "../files.ts";
import { FRAMES, RES, unroll } from "./unroll.ts";

export const BOOK = { blast: 0, puff: 1, skirt: 2 } as const;
const NAMES = ["blast", "puff", "skirt"] as const;

async function fetched(name: string): Promise<Blob> {
  const r = await fetch(fileOf(`fx/${name}.webp`));
  if (!r.ok) throw new Error(`fx ${name}: ${r.status}`);
  return r.blob();
}

function sheet(): DataArrayTexture {
  const t = new DataArrayTexture(null, RES, RES, FRAMES * NAMES.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = NoColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 1;
  print(t, null);
  return t;
}

function print(t: DataArrayTexture, drawn: Uint8Array | null): void {
  t.image.data = drawn;
  t.source.dataReady = t.mipmapsAutoUpdate = !!drawn;
  t.needsUpdate = true;
}

const errands = new Errands(() => new Worker(new URL("./plume.worker.ts", import.meta.url), { type: "module" }));
let sheets: [DataArrayTexture, DataArrayTexture] | null = null;
let coming: Promise<void> | null = null;

export function plumes(): Promise<void> {
  const into = plumeSheets();
  coming ??= Promise.all(NAMES.map(fetched)).then(async (books) => {
    const drawn = await errands.run<Uint8Array[], Uint8Array[]>(books, (sent) => sent, () => unroll(books));
    for (const [i, t] of into.entries()) print(t, drawn[i]!);
  });
  return coming;
}

export function plumeSheets(): [DataArrayTexture, DataArrayTexture] {
  return (sheets ??= [sheet(), sheet()]);
}
