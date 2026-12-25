export const numbers =
  (q: URLSearchParams) =>
  (key: string, otherwise: number): number =>
    Number(q.get(key) ?? otherwise);

export const lists =
  (q: URLSearchParams) =>
  (key: string, otherwise: string): number[] =>
    (q.get(key) ?? otherwise).split(",").map(Number);

export const seats = (text: string): (number | null)[] =>
  text.split(",").map((v) => (v === "-" ? null : Number(v)));
