const LAST_FRAME = 100000;
const MOST_FRAMES_AT_ONCE = 1000;

export class Writer {
  private bytes = new Uint8Array(512);
  private view = new DataView(this.bytes.buffer);
  at = 0;

  private reserve(n: number): number {
    const at = this.at;
    this.at += n;
    if (this.at > this.bytes.length) {
      const wider = new Uint8Array(Math.max(this.bytes.length * 2, this.at));
      wider.set(this.bytes);
      this.bytes = wider;
      this.view = new DataView(wider.buffer);
    }
    return at;
  }

  byte(v: number): void {
    const at = this.reserve(1);
    this.bytes[at] = v;
  }

  hash(v: number): void {
    const at = this.reserve(4);
    this.view.setUint32(at, v);
  }

  time(v: number): void {
    const at = this.reserve(8);
    this.view.setFloat64(at, v);
  }

  count(v: number): void {
    while (v > 127) {
      this.byte((v & 127) | 128);
      v >>>= 7;
    }
    this.byte(v);
  }

  runs(from: number, until: number, word: (frame: number) => number): void {
    for (let f = from; f < until;) {
      const w = word(f);
      let end = f + 1;
      while (end < until && word(end) === w) end++;
      this.count(w);
      this.count(end - f);
      f = end;
    }
  }

  done(): Uint8Array<ArrayBuffer> {
    return this.bytes.slice(0, this.at);
  }
}

export class Reader {
  private readonly view: DataView;
  private at = 0;

  constructor(bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  get left(): number {
    return this.view.byteLength - this.at;
  }

  byte(): number {
    return this.view.getUint8(this.at++);
  }

  hash(): number {
    this.at += 4;
    return this.view.getUint32(this.at - 4);
  }

  time(): number {
    this.at += 8;
    return this.view.getFloat64(this.at - 8);
  }

  count(): number {
    let v = 0;
    for (let k = 0; k < 35; k += 7) {
      const b = this.byte();
      v += (b & 127) * 2 ** k;
      if (b < 128) return v;
    }
    throw new RangeError("長すぎる数");
  }

  runs(from: number, until: number, put: (frame: number, word: number) => void): void {
    if (until > LAST_FRAME || until - from > MOST_FRAMES_AT_ONCE)
      throw new RangeError("広すぎる範囲");
    for (let f = from; f < until;) {
      const w = this.count();
      const end = f + this.count();
      if (end <= f || end > until) throw new RangeError("範囲の外の入力");
      for (; f < end; f++) put(f, w);
    }
  }
}
