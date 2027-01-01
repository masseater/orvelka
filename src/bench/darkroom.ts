import { NoColorSpace, RenderTarget, type WebGPURenderer } from "three/webgpu";
import { bytesOf, textOf } from "#/base64.ts";
import { loadTypeface } from "#/lettering/index.ts";
import { finishDraws } from "#/render/index.ts";

export interface GridItem {
  label: string;
  file: string;
}

export interface GridOptions {
  cols: number;
  cellW: number;
  cellH: number;
  paper: string;
  ink: string;
  rule: string;
  pad?: number;
  font?: string;
  quality?: number;
  chip?: string;
}

export interface Plate {
  wide: number;
  tall: number;
  paint: Float32Array;
  cover: Float32Array;
}

const SEEN = 2 / 255;
const FINER = 0.02;
const CYCLE = 12;

const blank = (wide: number, tall: number): Plate => ({
  wide,
  tall,
  paint: new Float32Array(wide * tall * 3),
  cover: new Float32Array(wide * tall),
});

export function spread(i: number, base: number): number {
  let [at, share] = [0, 1 / base];
  for (let k = i + 1; k > 0; k = Math.floor(k / base)) {
    at += share * (k % base);
    share /= base;
  }
  return at;
}

export async function expose(
  renderer: WebGPURenderer,
  wide: number,
  tall: number,
  times: number,
  draw: (i: number) => void,
): Promise<Plate> {
  renderer.setSize(wide, tall, false);
  const film = new RenderTarget(wide, tall, { depthBuffer: false, colorSpace: NoColorSpace });
  const plate = blank(wide, tall);
  const { paint, cover } = plate;
  while (renderer.info.frame % CYCLE) renderer.updateFrame();
  for (let i = 0; i < times; i++) {
    renderer.updateFrame();
    renderer.setRenderTarget(film);
    draw(i);
    renderer.setRenderTarget(null);
    const seen = await renderer.readRenderTargetPixelsAsync(film, 0, 0, wide, tall);
    for (let k = 0; k < cover.length; k++) {
      const a = seen[k * 4 + 3]!;
      cover[k]! += a;
      for (let c = 0; c < 3; c++) paint[k * 3 + c]! += seen[k * 4 + c]! * a;
    }
  }
  film.dispose();
  for (let k = 0; k < cover.length; k++) {
    for (let c = 0; c < 3; c++) paint[k * 3 + c]! /= cover[k] || 1;
    cover[k]! /= 255 * times;
  }
  return plate;
}

export function halve(from: Plate): Plate {
  const to = blank(from.wide / 2, from.tall / 2);
  for (let k = 0; k < to.cover.length; k++) {
    const at = 2 * (k % to.wide) + 2 * Math.floor(k / to.wide) * from.wide;
    for (const near of [at, at + 1, at + from.wide, at + from.wide + 1]) {
      to.cover[k]! += from.cover[near]! / 4;
      for (let c = 0; c < 3; c++) to.paint[k * 3 + c]! += from.paint[near * 3 + c]! / 4;
    }
  }
  return to;
}

export function whet({ wide, tall, paint, cover }: Plate, by: number): Plate {
  const keen = paint.slice();
  for (let y = 1; y < tall - 1; y++)
    for (let x = 1; x < wide - 1; x++) {
      const k = y * wide + x;
      const near = [k - 1, k + 1, k - wide, k + wide];
      const heft = near.reduce((sum, n) => sum + cover[n]!, 0);
      if (!heft) continue;
      for (let c = 0; c < 3; c++) {
        const soft = near.reduce((sum, n) => sum + paint[n * 3 + c]! * cover[n]!, 0) / heft;
        keen[k * 3 + c]! += (paint[k * 3 + c]! - soft) * by;
      }
    }
  return { wide, tall, paint: keen, cover };
}

export function trim(from: Plate, margin: number): Plate & { left: number; top: number } {
  const { wide, tall, cover } = from;
  let [left, right, top, bottom] = [wide, 0, tall, 0];
  for (let k = 0; k < cover.length; k++) {
    if (cover[k]! < SEEN) continue;
    const [x, y] = [k % wide, Math.floor(k / wide)];
    [left, right] = [Math.min(left, x), Math.max(right, x)];
    [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
  }
  const to = blank(right - left + 1 + 2 * margin, bottom - top + 1 + 2 * margin);
  for (let y = top; y <= bottom; y++) {
    const [row, at] = [y * wide + left, (y - top + margin) * to.wide + margin];
    const long = right - left + 1;
    to.cover.set(cover.subarray(row, row + long), at);
    to.paint.set(from.paint.subarray(row * 3, (row + long) * 3), at * 3);
  }
  return { ...to, left: left - margin, top: top - margin };
}

export function canvasOf({ wide, tall, paint, cover }: Plate): OffscreenCanvas {
  const sheet = new OffscreenCanvas(wide, tall);
  const image = new ImageData(wide, tall);
  for (let k = 0; k < cover.length; k++) {
    for (let c = 0; c < 3; c++) image.data[k * 4 + c] = paint[k * 3 + c]!;
    image.data[k * 4 + 3] = cover[k]! * 255;
  }
  sheet.getContext("2d")!.putImageData(image, 0, 0);
  return sheet;
}

export async function encodeWebp(canvas: OffscreenCanvas, quality: number): Promise<string> {
  const file = await canvas.convertToBlob({ type: "image/webp", quality });
  return textOf(new Uint8Array(await file.arrayBuffer()));
}

export async function print(plate: Plate, bytes: number): Promise<string> {
  const sheet = canvasOf(plate);
  for (let quality = 0.9; quality > 0; quality -= FINER) {
    const file = await sheet.convertToBlob({ type: "image/webp", quality });
    if (file.size <= bytes) return textOf(new Uint8Array(await file.arrayBuffer()));
  }
  throw new Error(`${plate.wide}x${plate.tall} が ${bytes} バイトに収まらない`);
}

export async function mergeGrid(
  items: readonly GridItem[],
  {
    cols,
    cellW,
    cellH,
    paper,
    ink,
    rule,
    pad = 12,
    font = '700 20px "Orvelka", sans-serif',
    quality = 0.92,
    chip,
  }: GridOptions,
): Promise<string> {
  await loadTypeface();
  const rows = Math.ceil(items.length / cols);
  const wide = cols * cellW;
  const tall = rows * cellH;
  const board = new OffscreenCanvas(wide, tall);
  const ctx = board.getContext("2d")!;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, wide, tall);
  ctx.font = font;
  ctx.textBaseline = "top";
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const x = (i % cols) * cellW;
    const y = Math.floor(i / cols) * cellH;
    const copy = bytesOf(item.file);
    const bitmap = await createImageBitmap(new Blob([copy as BlobPart], { type: "image/webp" }));
    ctx.drawImage(bitmap, x, y, cellW, cellH);
    bitmap.close();
    if (item.label) {
      if (chip) {
        const w = ctx.measureText(item.label).width;
        ctx.fillStyle = chip;
        ctx.fillRect(x + pad - 6, y + pad - 4, w + 12, 28);
      }
      ctx.fillStyle = ink;
      ctx.fillText(item.label, x + pad, y + pad);
    }
  }
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  for (let col = 1; col < cols; col++) {
    const x = col * cellW + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, tall);
    ctx.stroke();
  }
  for (let row = 1; row < rows; row++) {
    const y = row * cellH + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(wide, y);
    ctx.stroke();
  }
  return encodeWebp(board, quality);
}

export async function grabFrame(
  renderer: WebGPURenderer,
  width: number,
  height: number,
  draw: () => void,
  { overlay, quality = 0.9 }: { overlay?: () => HTMLCanvasElement; quality?: number } = {},
): Promise<string> {
  await finishDraws(renderer);
  renderer.setSize(width, height, false);
  renderer.updateFrame();
  draw();
  const plate = await expose(renderer, width, height, 1, () => draw());
  const out = new OffscreenCanvas(width, height);
  const ctx = out.getContext("2d")!;
  ctx.drawImage(canvasOf(plate), 0, 0, width, height);
  if (overlay) ctx.drawImage(overlay(), 0, 0, width, height);
  return encodeWebp(out, quality);
}
