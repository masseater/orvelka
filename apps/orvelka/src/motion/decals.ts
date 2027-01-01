import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
} from "three/webgpu";
import { draw, type Sheet } from "#/mech/index.ts";

const PLAIN: Sheet = { size: 4, spots: [] };
const made = new WeakMap<Sheet, Texture>();
let blank: Texture | null = null;

const pen = (c: OffscreenCanvas): OffscreenCanvasRenderingContext2D =>
  c.getContext("2d", { willReadFrequently: true })!;

export function turnLetters(sheet: Sheet, turned: boolean): void {
  const t = decalTexture(sheet) as CanvasTexture<OffscreenCanvas>;
  const g = pen(t.image);
  g.clearRect(0, 0, sheet.size, sheet.size);
  draw(sheet, g, turned);
  t.needsUpdate = true;
}

export function decalTexture(wanted: Sheet | null): Texture {
  if (typeof OffscreenCanvas === "undefined") {
    if (!blank) {
      blank = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat);
      blank.needsUpdate = true;
    }
    return blank;
  }
  const sheet = wanted ?? PLAIN;
  let t = made.get(sheet);
  if (!t) {
    const c = new OffscreenCanvas(sheet.size, sheet.size);
    draw(sheet, pen(c));
    t = new CanvasTexture(c);
    t.flipY = false;
    t.premultiplyAlpha = true;
    t.colorSpace = SRGBColorSpace;
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    made.set(sheet, t);
  }
  return t;
}
