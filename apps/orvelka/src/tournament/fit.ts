export const logistic = (v: number): number => 1 / (1 + Math.exp(-v));

function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r]![i]!) > Math.abs(a[p]![i]!)) p = r;
    [a[i], a[p]] = [a[p]!, a[i]!];
    [b[i], b[p]] = [b[p]!, b[i]!];
    for (let r = i + 1; r < n; r++) {
      const k = a[r]![i]! / a[i]![i]!;
      for (let c = i; c < n; c++) a[r]![c]! -= k * a[i]![c]!;
      b[r]! -= k * b[i]!;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let c = i + 1; c < n; c++) b[i]! -= a[i]![c]! * b[c]!;
    b[i]! /= a[i]![i]!;
  }
  return b;
}

export interface Sample {
  features: readonly number[];
  won: boolean;
}

export function fit(samples: readonly Sample[]): number[] {
  const n = samples[0]!.features.length;
  let w = Array<number>(n).fill(0);
  for (let turn = 0; turn < 12; turn++) {
    const h = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0.5 : 0)),
    );
    const g = w.map((v) => -0.5 * v);
    for (const { features: f, won } of samples) {
      const p = logistic(f.reduce((s, v, i) => s + v * w[i]!, 0));
      const e = (won ? 1 : 0) - p;
      for (let i = 0; i < n; i++)
        if (f[i]) {
          g[i]! += f[i]! * e;
          for (let j = 0; j < n; j++) if (f[j]) h[i]![j]! += f[i]! * f[j]! * p * (1 - p);
        }
    }
    const d = solve(h, g);
    w = w.map((v, i) => v + d[i]!);
  }
  return w;
}
