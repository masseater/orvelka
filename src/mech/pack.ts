import { MeshoptDecoder } from "meshoptimizer/decoder";
import { BufferAttribute, BufferGeometry, Color } from "three/webgpu";
import type { BoneDef, Craft, MechModel, Nozzle, Paint, PartInfo, Shut } from "./build.ts";
import { layout, type Sheet } from "./sheet.ts";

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

export async function open<T = Head>(file: Uint8Array): Promise<{ head: T; body: Uint8Array }> {
  await MeshoptDecoder.ready;
  const raw = await inflate(file);
  const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  return {
    head: JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as T,
    body: raw.subarray(4 + size),
  };
}

const vertices = (body: Uint8Array, l: Lump): Uint8Array => {
  const out = new Uint8Array(l.verts * STRIDE);
  MeshoptDecoder.decodeVertexBuffer(
    out,
    l.verts,
    STRIDE,
    body.subarray(l.at[0], l.at[0] + l.at[1]),
  );
  return out;
};
const indices = (body: Uint8Array, l: Lump): Uint32Array => {
  const out = new Uint8Array(l.tris * 12);
  MeshoptDecoder.decodeIndexBuffer(out, l.tris * 3, 4, body.subarray(l.at[2], l.at[2] + l.at[3]));
  return new Uint32Array(out.buffer);
};

const PAINTS = 32;
const SHADED = 32;
const unit = Float64Array.from({ length: 256 }, (_, v) => v / 252);
const shadeOf = [
  Uint16Array.from(unit, (v) => Math.round(v * 65535)),
  Uint16Array.from(unit, (v) => Math.round(Math.min(0.1, v) * 65535)),
] as const;
const ridgeOf = Uint16Array.from({ length: 256 }, (_, v) => Math.round((v / 240) * 65535));

function paintsOf(palette: Head["palette"]): { colors: Uint16Array; surfs: Uint8Array } {
  const [colors, surfs] = [new Uint16Array(PAINTS * 4), new Uint8Array(PAINTS * 4)];
  for (let k = 0; k < PAINTS; k++) {
    const { color, kind = 0, rough, metal, glow = 0 } = palette[k] ?? palette[0]!;
    const c = new Color(color);
    colors.set(
      [c.r, c.g, c.b, kind / 32].map((v) => Math.round(v * 65535)),
      k * 4,
    );
    surfs.set(
      [rough, metal, glow / 2].map((v) => Math.round(v * 255)),
      k * 4,
    );
  }
  return { colors, surfs };
}

function geometryOf(head: Head, body: Uint8Array, l: Lump, sheet: Sheet): BufferGeometry {
  const v = vertices(body, l);
  const [words, signed] = [new Uint16Array(v.buffer), new Int16Array(v.buffer)];
  const n = l.verts;
  const position = new Float32Array(n * 3),
    normal = new Int16Array(n * 4),
    color = new Uint16Array(n * 4),
    surf = new Uint8Array(n * 4),
    look = new Uint16Array(n * 4);
  const skin = new Uint32Array(n);
  const { colors, surfs } = paintsOf(head.palette);
  const [x0, y0, z0] = head.lo,
    [dx, dy, dz] = head.step;
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE,
      h = i * (STRIDE / 2),
      p = i * 3,
      q = i * 4;
    position[p] = x0 + words[h]! * dx;
    position[p + 1] = y0 + words[h + 1]! * dy;
    position[p + 2] = z0 + words[h + 2]! * dz;
    let x = signed[h + 4]! / 32736,
      y = signed[h + 5]! / 32736;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = x;
      x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1);
      y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1);
    }
    const long = 32767 / Math.sqrt(x * x + y * y + z * z);
    normal[q] = Math.round(x * long);
    normal[q + 1] = Math.round(y * long);
    normal[q + 2] = Math.round(z * long);
    const mark = v[o + 7]!,
      k = (mark % PAINTS) * 4;
    for (let c = 0; c < 4; c++) color[q + c] = colors[k + c]!;
    for (let c = 0; c < 3; c++) surf[q + c] = surfs[k + c]!;
    surf[q + 3] = v[o + 13]!;
    look[q] = shadeOf[mark & SHADED ? 1 : 0][v[o + 12]!]!;
    look[q + 1] = ridgeOf[v[o + 15]!]!;
    skin[i] = v[o + 6]!;
    if (v[o + 14]) stick(head.stamps[v[o + 14]! - 1]!, sheet, position, look, i);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("normal", new BufferAttribute(normal, 4, true));
  g.setAttribute("aColor", new BufferAttribute(color, 4, true));
  g.setAttribute("aSurf", new BufferAttribute(surf, 4, true));
  g.setAttribute("aLook", new BufferAttribute(look, 4, true));
  g.setAttribute("skinIndex", new BufferAttribute(skin, 1));
  g.setIndex(new BufferAttribute(indices(body, l), 1));
  return g;
}

function stick(
  { at, right, up, spot }: Stamp,
  { spots, size }: Sheet,
  position: Float32Array,
  look: Uint16Array,
  i: number,
): void {
  const [x, y, z] = [
    position[i * 3]! - at[0],
    position[i * 3 + 1]! - at[1],
    position[i * 3 + 2]! - at[2],
  ];
  const side = (w: V3): number =>
    0.5 + 0.5 * Math.max(-1, Math.min(1, x * w[0] + y * w[1] + z * w[2]));
  const { x: left, y: top, w, h } = spots[spot]!;
  look[i * 4 + 2] = Math.round(((left + w * side(right)) / size) * 65535);
  look[i * 4 + 3] = Math.round(((top + h * (1 - side(up))) / size) * 65535);
}

export function solidOf(head: Head, body: Uint8Array): BufferGeometry {
  const l = head.solid!;
  const v = vertices(body, l);
  const d = new DataView(v.buffer);
  const position = new Float32Array(l.verts * 3);
  for (let i = 0; i < l.verts; i++)
    for (let k = 0; k < 3; k++)
      position[i * 3 + k] = head.lo[k]! + d.getUint16(i * STRIDE + k * 2, true) * head.step[k]!;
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
  return {
    id: head.id,
    geometry: levels[0]!,
    levels,
    solid: solidOf(head, body),
    bones: head.bones,
    nozzles: head.nozzles,
    muzzles: head.muzzles,
    parts: head.parts,
    sheet: head.stickers.length ? sheet : null,
    props: {},
    height: head.height,
    ...(head.craft ? { craft: head.craft } : {}),
    ...(head.shut ? { shut: head.shut } : {}),
  };
}

export interface Loose {
  items: { name: string; palette: Record<number, Paint>; lo: V3; step: V3; lump: Lump }[];
}

export async function scatter(file: Uint8Array): Promise<Record<string, BufferGeometry>> {
  const { head, body } = (await open(file)) as unknown as { head: Loose; body: Uint8Array };
  return Object.fromEntries(
    head.items.map(({ name, palette, lo, step, lump }) => {
      const g = geometryOf(
        { palette, lo, step, stamps: [], stickers: [] } as unknown as Head,
        body,
        lump,
        { size: 1, spots: [] },
      );
      const surf = g.getAttribute("aSurf").array;
      g.setAttribute(
        "aSurf",
        new BufferAttribute(
          Float32Array.from(surf, (v, i) => (v / 255) * (i % 4 === 2 ? 2 : 1)),
          4,
        ),
      );
      g.deleteAttribute("skinIndex");
      return [name, g];
    }),
  );
}
