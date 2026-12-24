import { MeshoptDecoder } from "meshoptimizer/decoder";
import * as THREE from "three";

interface Lump {
  verts: number;
  tris: number;
  at: [number, number, number, number];
}
interface Stamp {
  at: number[];
  right: number[];
  up: number[];
  spot: number;
}
export interface Head {
  id: string;
  height: number;
  bones: { name: string; parent: string | null; at: [number, number, number] }[];
  palette: Record<number, { color: number }>;
  stamps: Stamp[];
  stickers: string[];
  lo: number[];
  step: number[];
  levels: Lump[];
}

export async function open(url: string): Promise<{ head: Head; geometry: THREE.BufferGeometry }> {
  await MeshoptDecoder.ready;
  const file = await (await fetch(url)).arrayBuffer();
  const head0 = new Uint8Array(file, 0, 2);
  const raw = head0[0] === 0x1f && head0[1] === 0x8b ? new Uint8Array(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : new Uint8Array(file);
  const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as Head;
  const body = raw.subarray(4 + size);
  const l = head.levels[0]!;
  const S = 16, n = l.verts;
  const v = new Uint8Array(n * S);
  MeshoptDecoder.decodeVertexBuffer(v, n, S, body.subarray(l.at[0], l.at[0] + l.at[1]));
  const ib = new Uint8Array(l.tris * 12);
  MeshoptDecoder.decodeIndexBuffer(ib, l.tris * 3, 4, body.subarray(l.at[2], l.at[2] + l.at[3]));
  const d = new DataView(v.buffer);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = new Float32Array(n), look = new Float32Array(n * 4), decal = new Float32Array(n * 3), skin = new Uint8Array(n * 4), weight = new Float32Array(n * 4);
  const cols = Math.ceil(Math.sqrt(Math.max(1, head.stickers.length)));
  for (let i = 0; i < n; i++) {
    const o = i * S;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = head.lo[k]! + d.getUint16(o + k * 2, true) * head.step[k]!;
    let x = d.getInt16(o + 8, true) / 32736, y = d.getInt16(o + 10, true) / 32736;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = x;
      x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1);
      y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1);
    }
    const r = Math.hypot(x, y, z) || 1;
    nor.set([x / r, y / r, z / r], i * 3);
    mat[i] = v[o + 7]! & 31;
    look[i * 4] = v[o + 7]! & 32 ? Math.min(0.1, v[o + 12]! / 252) : v[o + 12]! / 252;
    look[i * 4 + 1] = v[o + 13]! / 255;
    look[i * 4 + 2] = v[o + 15]! / 240;
    const s = v[o + 14]!;
    if (s) {
      const m = head.stamps[s - 1]!;
      const q = [0, 1, 2].map((k) => pos[i * 3 + k]! - m.at[k]!);
      const side = (w: number[]): number => 0.5 + 0.5 * (q[0]! * w[0]! + q[1]! * w[1]! + q[2]! * w[2]!);
      const cx = m.spot % cols, cy = Math.floor(m.spot / cols);
      decal.set([(cx + Math.min(0.999, Math.max(0.001, side(m.right)))) / cols, 1 - (cy + 1 - Math.min(0.999, Math.max(0.001, side(m.up)))) / cols, 1], i * 3);
    }
    skin[i * 4] = v[o + 6]!;
    weight[i * 4] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute("aMat", new THREE.BufferAttribute(mat, 1));
  g.setAttribute("aLook", new THREE.BufferAttribute(look, 4));
  g.setAttribute("aDecal", new THREE.BufferAttribute(decal, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(skin, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(weight, 4));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(ib.buffer), 1));
  return { head, geometry: g };
}
