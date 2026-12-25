export async function parted(file: Blob): Promise<Uint8Array<ArrayBuffer>> {
  const image = await createImageBitmap(file, {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  const n = image.height;
  const pen = new OffscreenCanvas(n, n).getContext("2d", { willReadFrequently: true })!;
  const both = new Uint8Array(2 * n * n);
  for (const side of [0, 1]) {
    pen.drawImage(image, -side * n, 0);
    const { data } = pen.getImageData(0, 0, n, n);
    for (let o = 0; o < n * n; o++) both[2 * o + side] = data[4 * o]!;
  }
  image.close();
  return both;
}
