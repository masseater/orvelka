import { MeshoptDecoder } from "meshoptimizer/decoder";
import { BufferAttribute, BufferGeometry, Color } from "three/webgpu";
import type { BoneDef, Craft, MechModel, Nozzle, Paint, PartInfo, Shut } from "./build.ts";
import { type Sheet, layout } from "./sheet.ts";

type V3 = [number, number, number];

export interface Stamp {
  at: V3;
  right: V3;
  up: V3;
  spot: number;
}

export interface Lump {
  verts: number;
  tris: number;
  at: [number, number, number, number];
}

export interface Head {
  id: string;
  height: number;
  bones: BoneDef[];
  nozzles: Nozzle[];
  muzzles: Record<string, { bone: string; at: V3 }>;
  parts: PartInfo[];
  palette: Record<number, Paint>;
  rival: Record<number, Paint>;
  stamps: Stamp[];
  stickers: string[];
  lo: V3;
  step: V3;
  levels: Lump[];
  solid: Lump | null;
  craft?: Craft;
  shut?: Shut;
}

export const STRIDE = 16;

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

async function open(file: Uint8Array): Promise<{ head: Head; body: Uint8Array }> {
  await MeshoptDecoder.ready;
  const raw = await inflate(file);
  const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as Head, body: raw.subarray(4 + size) };
}

const vertices = (body: Uint8Array, l: Lump): Uint8Array => {
  const out = new Uint8Array(l.verts * STRIDE);
  MeshoptDecoder.decodeVertexBuffer(out, l.verts, STRIDE, body.subarray(l.at[0], l.at[0] + l.at[1]));
  return out;
};
const indices = (body: Uint8Array, l: Lump): Uint32Array => {
  const out = new Uint8Array(l.tris * 12);
  MeshoptDecoder.decodeIndexBuffer(out, l.tris * 3, 4, body.subarray(l.at[2], l.at[2] + l.at[3]));
  return new Uint32Array(out.buffer);
};

function geometryOf(head: Head, body: Uint8Array, l: Lump, sheet: Sheet): BufferGeometry {
  const v = vertices(body, l);
  const d = new DataView(v.buffer);
  const n = l.verts;
  const position = new Float32Array(n * 3), normal = new Int16Array(n * 4), color = new Uint16Array(n * 4), surf = new Uint8Array(n * 4), look = new Uint16Array(n * 4);
  const skin = new Uint32Array(n * 4), weight = new Uint8Array(n * 4);
  const paints = Object.fromEntries(Object.entries(head.palette).map(([k, p]) => {
    const c = new Color(p.color);
    return [k, { c: [c.r, c.g, c.b, (p.kind ?? 0) / 32].map((v) => Math.round(v * 65535)), s: [p.rough, p.metal, (p.glow ?? 0) / 2].map((v) => Math.round(v * 255)) }];
  }));
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE;
    for (let k = 0; k < 3; k++) position[i * 3 + k] = head.lo[k]! + d.getUint16(o + k * 2, true) * head.step[k]!;
    let x = d.getInt16(o + 8, true) / 32736, y = d.getInt16(o + 10, true) / 32736;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = x;
      x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1);
      y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1);
    }
    const r = Math.hypot(x, y, z) || 1;
    normal[i * 4] = Math.round((x / r) * 32767);
    normal[i * 4 + 1] = Math.round((y / r) * 32767);
    normal[i * 4 + 2] = Math.round((z / r) * 32767);
    const p = paints[v[o + 7]! & 31] ?? paints[0]!;
    color.set(p.c, i * 4);
    surf.set(p.s, i * 4);
    surf[i * 4 + 3] = v[o + 13]!;
    look[i * 4] = Math.round((v[o + 7]! & 32 ? Math.min(0.1, v[o + 12]! / 252) : v[o + 12]! / 252) * 65535);
    look[i * 4 + 1] = Math.round((v[o + 15]! / 240) * 65535);
    const s = v[o + 14]!;
    if (s) {
      const m = head.stamps[s - 1]!, spot = sheet.spots[m.spot]!;
      const q = [0, 1, 2].map((k) => position[i * 3 + k]! - m.at[k]!);
      const side = (w: V3): number => 0.5 + 0.5 * Math.max(-1, Math.min(1, q[0]! * w[0] + q[1]! * w[1] + q[2]! * w[2]));
      look[i * 4 + 2] = Math.round(((spot.x + spot.w * side(m.right)) / sheet.size) * 65535);
      look[i * 4 + 3] = Math.round(((spot.y + spot.h * (1 - side(m.up))) / sheet.size) * 65535);
    }
    skin[i * 4] = v[o + 6]!;
    weight[i * 4] = 255;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("normal", new BufferAttribute(normal, 4, true));
  g.setAttribute("aColor", new BufferAttribute(color, 4, true));
  g.setAttribute("aSurf", new BufferAttribute(surf, 4, true));
  g.setAttribute("aLook", new BufferAttribute(look, 4, true));
  g.setAttribute("skinIndex", new BufferAttribute(skin, 4));
  g.setAttribute("skinWeight", new BufferAttribute(weight, 4, true));
  g.setIndex(new BufferAttribute(indices(body, l), 1));
  return g;
}

export function solidOf(head: Head, body: Uint8Array): BufferGeometry {
  const l = head.solid!;
  const v = vertices(body, l);
  const d = new DataView(v.buffer);
  const position = new Float32Array(l.verts * 3);
  for (let i = 0; i < l.verts; i++) for (let k = 0; k < 3; k++) position[i * 3 + k] = head.lo[k]! + d.getUint16(i * STRIDE + k * 2, true) * head.step[k]!;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setIndex(new BufferAttribute(indices(body, l), 1));
  return g;
}

export async function levelsOf(file: Uint8Array): Promise<BufferGeometry[]> {
  const { head, body } = await open(file);
  const sheet = layout(head.stickers);
  return head.levels.map((l) => geometryOf(head, body, l, sheet));
}

export async function unpack(file: Uint8Array): Promise<MechModel> {
  const { head, body } = await open(file);
  const sheet = layout(head.stickers);
  const levels = head.levels.map((l) => geometryOf(head, body, l, sheet));
  return { id: head.id, geometry: levels[0]!, levels, solid: solidOf(head, body), bones: head.bones, nozzles: head.nozzles, muzzles: head.muzzles, parts: head.parts, sheet: head.stickers.length ? sheet : null, props: {}, height: head.height, ...(head.craft ? { craft: head.craft } : {}), ...(head.shut ? { shut: head.shut } : {}) };
}

export interface Loose {
  items: { name: string; palette: Record<number, Paint>; lo: V3; step: V3; lump: Lump }[];
}

export async function scatter(file: Uint8Array): Promise<Record<string, BufferGeometry>> {
  const { head, body } = (await open(file)) as unknown as { head: Loose; body: Uint8Array };
  return Object.fromEntries(head.items.map(({ name, palette, lo, step, lump }) => {
    const g = geometryOf({ palette, lo, step, stamps: [], stickers: [] } as unknown as Head, body, lump, { size: 1, spots: [] });
    const surf = g.getAttribute("aSurf").array;
    g.setAttribute("aSurf", new BufferAttribute(Float32Array.from(surf, (v, i) => (v / 255) * (i % 4 === 2 ? 2 : 1)), 4));
    g.deleteAttribute("skinIndex");
    g.deleteAttribute("skinWeight");
    return [name, g];
  }));
}
