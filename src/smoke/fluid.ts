export type Field = Float32Array;

export interface Tuning {
  lift: number;
  weigh: number;
  curl: number;
  cool: number;
  chill: number;
  thin: number;
  fade: number;
  drag: number;
  bleed: number;
  floor: boolean;
}

type Trio = [Field, Field, Field];

function blend(f: Field, o: number, n: number, a: number, b: number, c: number): number {
  const nn = n * n;
  const p0 = f[o]! + a * (f[o + 1]! - f[o]!);
  const p1 = f[o + n]! + a * (f[o + n + 1]! - f[o + n]!);
  const q0 = f[o + nn]! + a * (f[o + nn + 1]! - f[o + nn]!);
  const q1 = f[o + nn + n]! + a * (f[o + nn + n + 1]! - f[o + nn + n]!);
  const p = p0 + b * (p1 - p0);
  return p + c * (q0 + b * (q1 - q0) - p);
}

export class Fluid {
  readonly n: number;
  readonly size: number;
  u: Field;
  v: Field;
  w: Field;
  dust: Field;
  heat: Field;
  readonly push: Field;
  private readonly set: Tuning;
  private readonly from: Trio;
  private readonly back: Trio;
  private readonly temp: Trio;
  private next: Trio;
  private spare: Field;
  private readonly spin: [Field, Field, Field, Field];
  private readonly wave: {
    side: Float32Array;
    high: Float32Array;
    ls: Float64Array;
    lh: Float64Array;
  };

  constructor(n: number, set: Tuning) {
    this.n = n;
    this.size = n * n * n;
    this.set = set;
    const make = (): Field => new Float32Array(this.size);
    [this.u, this.v, this.w, this.dust, this.heat, this.push, this.spare] = [
      make(),
      make(),
      make(),
      make(),
      make(),
      make(),
      make(),
    ];
    this.from = [make(), make(), make()];
    this.back = [make(), make(), make()];
    this.temp = [make(), make(), make()];
    this.next = [make(), make(), make()];
    this.spin = [make(), make(), make(), make()];
    const side = this.basis(false);
    const high = this.basis(set.floor);
    this.wave = { side: side.q, high: high.q, ls: side.l, lh: high.l };
  }

  private basis(shut: boolean): { q: Float32Array; l: Float64Array } {
    const m = this.n - 2;
    const q = new Float32Array(m * m);
    const l = new Float64Array(m);
    for (let k = 0; k < m; k++) {
      const a = shut ? ((2 * k + 1) * Math.PI) / (2 * m + 1) : ((k + 1) * Math.PI) / (m + 1);
      l[k] = 2 - 2 * Math.cos(a);
      for (let j = 0; j < m; j++)
        q[k * m + j] = shut
          ? (2 / Math.sqrt(2 * m + 1)) * Math.cos((j + 0.5) * a)
          : Math.sqrt(2 / (m + 1)) * Math.sin((j + 1) * a);
    }
    return { q, l };
  }

  private trace(axis: number, sign: number, out: Trio): void {
    const { n, u, v, w } = this;
    const nn = n * n;
    const top = n - 1.002;
    const [px, py, pz] = out;
    const [ox, oy, oz] = [axis === 0 ? -0.5 : 0, axis === 1 ? -0.5 : 0, axis === 2 ? -0.5 : 0];
    const read = (f: Field, x: number, y: number, z: number): number => {
      x = x < 0 ? 0 : x > top ? top : x;
      y = y < 0 ? 0 : y > top ? top : y;
      z = z < 0 ? 0 : z > top ? top : z;
      const i = x | 0;
      const j = y | 0;
      const k = z | 0;
      const a = x - i;
      const b = y - j;
      return blend(f, i + n * j + nn * k, n, a, b, z - k);
    };
    let o = 0;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++, o++) {
          const x = i + ox;
          const y = j + oy;
          const z = k + oz;
          const h = 0.5 * sign;
          const mx = x - h * read(u, x + 0.5, y, z);
          const my = y - h * read(v, x, y + 0.5, z);
          const mz = z - h * read(w, x, y, z + 0.5);
          const ex = x - sign * read(u, mx + 0.5, my, mz) - ox;
          const ey = y - sign * read(v, mx, my + 0.5, mz) - oy;
          const ez = z - sign * read(w, mx, my, mz + 0.5) - oz;
          px[o] = ex < 0 ? 0 : ex > top ? top : ex;
          py[o] = ey < 0 ? 0 : ey > top ? top : ey;
          pz[o] = ez < 0 ? 0 : ez > top ? top : ez;
        }
  }

  private lookup(f: Field, at: Trio, out: Field): void {
    const { n, size } = this;
    const nn = n * n;
    const [px, py, pz] = at;
    for (let s = 0; s < size; s++) {
      const x = px[s]!;
      const y = py[s]!;
      const z = pz[s]!;
      const i = x | 0;
      const j = y | 0;
      const k = z | 0;
      const a = x - i;
      const b = y - j;
      out[s] = blend(f, i + n * j + nn * k, n, a, b, z - k);
    }
  }

  private carry(f: Field, out: Field): void {
    const { n, size } = this;
    const nn = n * n;
    const [px, py, pz] = this.from;
    const [a, b] = this.temp;
    this.lookup(f, this.from, a);
    this.lookup(a, this.back, b);
    for (let s = 0; s < size; s++) {
      const o = (px[s]! | 0) + n * (py[s]! | 0) + nn * (pz[s]! | 0);
      const f0 = f[o]!;
      const f1 = f[o + 1]!;
      const f2 = f[o + n]!;
      const f3 = f[o + n + 1]!;
      const f4 = f[o + nn]!;
      const f5 = f[o + nn + 1]!;
      const f6 = f[o + nn + n]!;
      const f7 = f[o + nn + n + 1]!;
      const low = Math.min(f0, f1, f2, f3, f4, f5, f6, f7);
      const high = Math.max(f0, f1, f2, f3, f4, f5, f6, f7);
      const x = a[s]! + 0.5 * (f[s]! - b[s]!);
      out[s] = x < low || x > high ? a[s]! : x;
    }
  }

  private swirl(): void {
    const { n, u, v, w, set } = this;
    const nn = n * n;
    const [cx, cy, cz, m] = this.spin;
    const mx = (o: number): number => 0.5 * (u[o]! + u[o + 1]!);
    const my = (o: number): number => 0.5 * (v[o]! + v[o + n]!);
    const mz = (o: number): number => 0.5 * (w[o]! + w[o + nn]!);
    for (let k = 1; k < n - 2; k++)
      for (let j = 1; j < n - 2; j++)
        for (let i = 1; i < n - 2; i++) {
          const o = i + n * j + nn * k;
          const x = 0.5 * (mz(o + n) - mz(o - n) - my(o + nn) + my(o - nn));
          const y = 0.5 * (mx(o + nn) - mx(o - nn) - mz(o + 1) + mz(o - 1));
          const z = 0.5 * (my(o + 1) - my(o - 1) - mx(o + n) + mx(o - n));
          cx[o] = x;
          cy[o] = y;
          cz[o] = z;
          m[o] = Math.sqrt(x * x + y * y + z * z);
        }
    for (let k = 2; k < n - 3; k++)
      for (let j = 2; j < n - 3; j++)
        for (let i = 2; i < n - 3; i++) {
          const o = i + n * j + nn * k;
          if (m[o]! < 1e-4) continue;
          const gx = m[o + 1]! - m[o - 1]!;
          const gy = m[o + n]! - m[o - n]!;
          const gz = m[o + nn]! - m[o - nn]!;
          const l = (0.5 * set.curl) / (Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-5);
          const x = l * (gy * cz[o]! - gz * cy[o]!);
          const y = l * (gz * cx[o]! - gx * cz[o]!);
          const z = l * (gx * cy[o]! - gy * cx[o]!);
          u[o]! += x;
          u[o + 1]! += x;
          v[o]! += y;
          v[o + n]! += y;
          w[o]! += z;
          w[o + nn]! += z;
        }
  }

  private turn(src: Field, dst: Field, q: Float32Array, axis: number, back: boolean): void {
    const m = this.n - 2;
    const mm = m * m;
    dst.fill(0, 0, mm * m);
    if (axis === 0) {
      for (let r = 0; r < mm; r++) {
        const base = r * m;
        for (let j = 0; j < m; j++) {
          const s = src[base + j]!;
          if (s === 0) continue;
          for (let k = 0; k < m; k++) dst[base + k]! += s * (back ? q[j * m + k]! : q[k * m + j]!);
        }
      }
      return;
    }
    const step = axis === 1 ? m : mm;
    const outer = axis === 1 ? mm : m;
    const slabs = axis === 1 ? m : m;
    for (let s = 0; s < slabs; s++)
      for (let k = 0; k < m; k++) {
        const to = s * outer + k * step;
        for (let j = 0; j < m; j++) {
          const c = back ? q[j * m + k]! : q[k * m + j]!;
          const at = s * outer + j * step;
          for (let i = 0; i < m; i++) dst[to + i]! += c * src[at + i]!;
        }
      }
  }

  private solve(): void {
    const { n, u, v, w, push, set } = this;
    const nn = n * n;
    const m = n - 2;
    const mm = m * m;
    const [a, b, p] = this.temp;
    if (set.floor)
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) v[i + n + nn * k] = v[i + nn * k] = 0;
    for (let k = 0; k < m; k++)
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) {
          const o = i + 1 + n * (j + 1) + nn * (k + 1);
          a[i + m * j + mm * k] = -(
            u[o + 1]! -
            u[o]! +
            v[o + n]! -
            v[o]! +
            w[o + nn]! -
            w[o]! -
            push[o]!
          );
        }
    const { side, high, ls, lh } = this.wave;
    this.turn(a, b, side, 0, false);
    this.turn(b, a, high, 1, false);
    this.turn(a, b, side, 2, false);
    for (let k = 0; k < m; k++)
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) b[i + m * j + mm * k]! /= ls[i]! + lh[j]! + ls[k]!;
    this.turn(b, a, side, 2, true);
    this.turn(a, b, high, 1, true);
    this.turn(b, a, side, 0, true);
    p.fill(0);
    for (let k = 0; k < m; k++)
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) p[i + 1 + n * (j + 1) + nn * (k + 1)] = a[i + m * j + mm * k]!;
    if (set.floor)
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) p[i + nn * k] = p[i + n + nn * k]!;
    for (let k = 1; k < n; k++)
      for (let j = 1; j < n; j++)
        for (let i = 1; i < n; i++) {
          const o = i + n * j + nn * k;
          const c = p[o]!;
          u[o]! -= c - p[o - 1]!;
          v[o]! -= c - p[o - n]!;
          w[o]! -= c - p[o - nn]!;
        }
  }

  private soak(k: number): void {
    const { n, heat, spare } = this;
    const nn = n * n;
    spare.fill(0);
    for (let z = 1; z < n - 1; z++)
      for (let y = 1; y < n - 1; y++)
        for (let x = 1; x < n - 1; x++) {
          const o = x + n * y + nn * z;
          spare[o] =
            heat[o]! +
            k *
              (heat[o - 1]! +
                heat[o + 1]! +
                heat[o - n]! +
                heat[o + n]! +
                heat[o - nn]! +
                heat[o + nn]! -
                6 * heat[o]!);
        }
    this.spare = heat;
    this.heat = spare;
  }

  private drift(f: Field): Field {
    const out = this.spare;
    this.carry(f, out);
    this.spare = f;
    return out;
  }

  step(): void {
    const { n, size, set } = this;
    const old: Trio = [this.u, this.v, this.w];
    old.forEach((f, axis) => {
      this.trace(axis, 1, this.from);
      this.trace(axis, -1, this.back);
      this.carry(f, this.next[axis]!);
    });
    this.trace(3, 1, this.from);
    this.trace(3, -1, this.back);
    this.dust = this.drift(this.dust);
    this.heat = this.drift(this.heat);
    if (set.bleed) this.soak(set.bleed);
    [this.u, this.v, this.w] = this.next;
    this.next = old;
    const { u, v, w, dust, heat } = this;
    const keep = 1 - set.drag;
    for (let o = size - 1; o >= 0; o--) {
      u[o]! *= keep;
      w[o]! *= keep;
      v[o] =
        v[o]! * keep +
        (o >= n
          ? 0.5 * (set.lift * (heat[o]! + heat[o - n]!) - set.weigh * (dust[o]! + dust[o - n]!))
          : 0);
    }
    for (let o = 0; o < size; o++) {
      const t = heat[o]!;
      heat[o] = Math.max(0, t - set.cool * t * t * t - set.chill);
      dust[o] = Math.max(0, dust[o]! * set.fade - set.thin);
    }
    if (set.curl) this.swirl();
    this.solve();
  }
}
