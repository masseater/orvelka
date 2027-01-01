export class Bubbles {
  private readonly half: number;
  private readonly cell: number;
  private readonly rim: number;
  private readonly wide: number;
  private readonly tall: number;
  private readonly balls: number[] = [];
  private first = new Int32Array(0);
  private held = new Int32Array(0);
  private packed = new Float32Array(0);

  constructor(half: number, deep: number, cell: number, rim: number) {
    this.half = half;
    this.cell = cell;
    this.rim = rim;
    this.wide = Math.ceil((2 * half) / cell);
    this.tall = Math.ceil(deep / cell) + 1;
  }

  add(x: number, y: number, z: number, r: number): void {
    this.balls.push(x, y, z, r);
  }

  settle(): this {
    const { wide, tall, balls } = this;
    this.packed = Float32Array.from(balls);
    const count = new Int32Array(wide * wide * tall + 1);
    this.each((c) => count[c + 1]!++);
    for (let c = 1; c < count.length; c++) count[c]! += count[c - 1]!;
    this.first = count.slice();
    this.held = new Int32Array(count[count.length - 1]!);
    this.each((c, k) => {
      this.held[count[c]!++] = k;
    });
    return this;
  }

  private each(act: (cell: number, ball: number) => void): void {
    const { half, cell, rim, wide, tall, balls } = this;
    for (let k = 0; k < balls.length; k += 4) {
      const [x, y, z, r] = [balls[k]! + half, balls[k + 1]!, balls[k + 2]! + half, balls[k + 3]!];
      const far = r + rim;
      const low = (v: number): number => Math.max(0, Math.floor((v - far) / cell));
      const high = (v: number, most: number): number =>
        Math.min(most - 1, Math.floor((v + far) / cell));
      for (let j = low(y); j <= high(y, tall); j++)
        for (let q = low(z); q <= high(z, wide); q++)
          for (let i = low(x); i <= high(x, wide); i++) act(i + wide * (q + wide * j), k);
    }
  }

  at(x: number, y: number, z: number): number {
    const { half, cell, wide, tall, first, held, packed } = this;
    const i = Math.floor((x + half) / cell);
    const j = Math.max(0, Math.floor(y / cell));
    const q = Math.floor((z + half) / cell);
    let best = -this.rim;
    if (i < 0 || q < 0 || i >= wide || q >= wide || j >= tall) return best;
    const c = i + wide * (q + wide * j);
    for (let o = first[c]!; o < first[c + 1]!; o++) {
      const k = held[o]!;
      const r = packed[k + 3]!;
      const dx = packed[k]! - x;
      const dy = packed[k + 1]! - y;
      const dz = packed[k + 2]! - z;
      const near = dx * dx + dy * dy + dz * dz;
      const need = r - best;
      if (near < need * need) best = r - Math.sqrt(near);
    }
    return best;
  }
}
