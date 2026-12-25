export const LONGEST = 60 * 60 * 10;

export function textOf(bytes: Iterable<number>): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export const bytesOf = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export function packWords(tracks: readonly (readonly number[])[]): string {
  const bytes: number[] = [];
  const n = (v: number): void => {
    while (v > 127) {
      bytes.push((v & 127) | 128);
      v >>>= 7;
    }
    bytes.push(v);
  };
  for (const t of tracks) {
    const runs: number[] = [];
    for (let i = 0; i < t.length;) {
      let j = i;
      while (j < t.length && t[j] === t[i]) j++;
      runs.push(j - i, t[i]!);
      i = j;
    }
    n(runs.length);
    for (const v of runs) n(v);
  }
  return textOf(bytes);
}

export function unpackWords(s: string, longest = LONGEST): number[][] {
  const raw = bytesOf(s);
  let at = 0;
  const n = (): number => {
    let v = 0;
    for (let k = 0; k < 35; k += 7) {
      if (at >= raw.length) break;
      const b = raw[at++]!;
      v |= (b & 127) << k;
      if (b < 128) return v;
    }
    throw new Error("入力の記録が途中で切れている");
  };
  return [0, 1, 2, 3].map(() => {
    const out: number[] = [];
    const len = n();
    for (let i = 0; i < len; i += 2) {
      const c = n();
      const v = n();
      if (c < 0 || out.length + c > longest) throw new Error("入力の記録が長すぎる");
      for (let k = 0; k < c; k++) out.push(v);
    }
    return out;
  });
}
