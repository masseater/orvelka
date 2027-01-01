import { gzipSync } from "node:zlib";

export class Chest<Head> {
  private readonly chunks: Uint8Array[] = [];
  private size = 0;

  put(b: Uint8Array): [from: number, length: number] {
    const from = this.size;
    this.chunks.push(b);
    this.size += b.length;
    return [from, b.length];
  }

  file(head: Head): Uint8Array {
    const text = new TextEncoder().encode(JSON.stringify(head));
    const size = new Uint8Array(4);
    new DataView(size.buffer).setUint32(0, text.length, true);
    return gzipSync(Buffer.concat([size, text, ...this.chunks]), { level: 9 });
  }
}
