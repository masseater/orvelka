export function dice(seed: number) {
  let s = seed;
  const rnd = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  const span = (a: number, b: number): number => a + (b - a) * rnd();
  const reseed = (n: number): void => {
    s = n;
  };
  return { rnd, span, reseed };
}
