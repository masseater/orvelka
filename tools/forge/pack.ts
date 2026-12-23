import { gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer";
import { type Head, type Loose, type Lump, STRIDE } from "../../src/mech/pack.ts";

export interface Bulk {
  pos: Float32Array;
  nor: Float32Array;
  bone: Uint8Array;
  mat: Uint8Array;
  ao: Uint8Array;
  tone: Uint8Array;
  ridge: Uint8Array;
  stamp: Uint8Array;
  idx: Uint32Array;
}

export class Packer {
  private chunks: Uint8Array[] = [];
  private size = 0;

  private put(b: Uint8Array): [number, number] {
    const at = this.size;
    this.chunks.push(b);
    this.size += b.length;
    return [at, b.length];
  }

  lump(m: Bulk, lo: readonly number[], step: readonly number[], keep: boolean): Lump {
    const n = m.pos.length / 3;
    const data = new Uint8Array(n * STRIDE);
    const d = new DataView(data.buffer);
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      for (let k = 0; k < 3; k++) d.setUint16(o + k * 2, Math.max(0, Math.min(65535, Math.round((m.pos[i * 3 + k]! - lo[k]!) / step[k]!))), true);
      data[o + 6] = m.bone[i]!;
      data[o + 7] = m.mat[i]!;
      const x = m.nor[i * 3]!, y = m.nor[i * 3 + 1]!, z = m.nor[i * 3 + 2]!;
      const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
      let u = x / s, v = y / s;
      if (z < 0) {
        const t = u;
        u = (1 - Math.abs(v)) * (t < 0 ? -1 : 1);
        v = (1 - Math.abs(t)) * (v < 0 ? -1 : 1);
      }
      d.setInt16(o + 8, Math.round(u * 1023) * 32, true);
      d.setInt16(o + 10, Math.round(v * 1023) * 32, true);
      data[o + 12] = Math.round((m.ao[i]! / 255) * 63) * 4;
      data[o + 13] = m.tone[i]!;
      data[o + 14] = m.stamp[i]!;
      data[o + 15] = m.ridge[i]! & 0xf0;
    }
    let idx = Uint32Array.from(m.idx);
    let out = data;
    if (!keep) {
      const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true);
      out = new Uint8Array(unique * STRIDE);
      for (let i = 0; i < n; i++) if (remap[i]! < unique) out.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), remap[i]! * STRIDE);
      idx = idx.slice();
    }
    const verts = out.length / STRIDE;
    const a = this.put(MeshoptEncoder.encodeVertexBuffer(out, verts, STRIDE));
    const b = this.put(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4));
    return { verts, tris: idx.length / 3, at: [...a, ...b] };
  }

  file(head: Head | Loose): Uint8Array {
    const text = new TextEncoder().encode(JSON.stringify(head));
    const out = new Uint8Array(4 + text.length + this.size);
    new DataView(out.buffer).setUint32(0, text.length, true);
    out.set(text, 4);
    let at = 4 + text.length;
    for (const c of this.chunks) {
      out.set(c, at);
      at += c.length;
    }
    return gzipSync(out, { level: 9 });
  }
}
