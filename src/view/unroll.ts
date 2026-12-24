export const FRAMES = 64;
export const RES = 144;
const COLS = 8;
const PLANES = 8;
const TEXEL = 4;

export async function unroll(books: readonly Blob[]): Promise<Uint8Array[]> {
  const page = RES * RES * TEXEL;
  const out = [0, 1].map(() => new Uint8Array(page * FRAMES * books.length));
  await Promise.all(books.map(async (blob, book) => {
    const image = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const [w, h] = [image.width, image.height / PLANES];
    const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
    for (let plane = 0; plane < PLANES; plane++) {
      c.drawImage(image, 0, plane * h, w, h, 0, 0, w, h);
      const from = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
      const to = out[plane >> 2]!;
      for (let k = 0; k < FRAMES; k++) {
        const [ox, oy] = [(k % COLS) * RES, Math.floor(k / COLS) * RES];
        let at = (book * FRAMES + k) * page + (plane & 3);
        for (let y = 0; y < RES; y++) for (let x = 0, o = (oy + y) * w + ox; x < RES; x++, o++, at += TEXEL) to[at] = from[o]!;
      }
    }
    image.close();
  }));
  return out;
}
