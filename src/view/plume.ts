import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType } from "three/webgpu";
import { fileOf } from "../files.ts";

export const BOOK = { blast: 0, puff: 1, skirt: 2 } as const;
export const FRAMES = 64;
const NAMES = ["blast", "puff", "skirt"] as const;
const COLS = 8;
const RES = 144;
const PLANES = 8;

function sheet(): DataArrayTexture {
  const t = new DataArrayTexture(new Uint8Array(RES * RES * 4 * FRAMES * NAMES.length), RES, RES, FRAMES * NAMES.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = NoColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 1;
  t.needsUpdate = true;
  return t;
}

let sheets: [DataArrayTexture, DataArrayTexture] | null = null;
let coming: Promise<void> | null = null;

async function unroll(name: string, book: number, into: readonly DataArrayTexture[]): Promise<void> {
  const r = await fetch(fileOf(`fx/${name}.webp`));
  if (!r.ok) throw new Error(`fx ${name}: ${r.status}`);
  const image = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const [w, h] = [image.width, image.height / PLANES];
  const canvas = new OffscreenCanvas(w, h);
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  for (let plane = 0; plane < PLANES; plane++) {
    c.drawImage(image, 0, plane * h, w, h, 0, 0, w, h);
    const from = c.getImageData(0, 0, w, h).data;
    const to = into[plane >> 2]!.image.data as Uint8Array;
    for (let k = 0; k < FRAMES; k++) {
      const [ox, oy] = [(k % COLS) * RES, Math.floor(k / COLS) * RES];
      const base = (book * FRAMES + k) * RES * RES * 4 + (plane & 3);
      for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++) to[base + (y * RES + x) * 4] = from[((oy + y) * w + ox + x) * 4]!;
    }
  }
  image.close();
}

export function plumes(): Promise<void> {
  const into = plumeSheets();
  coming ??= Promise.all(NAMES.map((n, i) => unroll(n, i, into))).then(() => {
    for (const t of into) t.needsUpdate = true;
  });
  return coming;
}

export function plumeSheets(): [DataArrayTexture, DataArrayTexture] {
  return (sheets ??= [sheet(), sheet()]);
}
