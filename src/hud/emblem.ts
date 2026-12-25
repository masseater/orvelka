import { linesOf } from "#/lettering/index.ts";

type Line = readonly (readonly [number, number])[];
interface Emblem {
  thick: number;
  lines: readonly Line[];
}

const read = (thick: number, s: string): Emblem => ({ thick, lines: linesOf(s) });

const EMBLEM: Record<string, Emblem> = {
  襲: read(
    5.4,
    `26,1 26,9 / 4,10 49,10 / 15,14 17,22 / 37,14 35,22 / 2,25 51,25 / 10,63 10,33 42,33 42,63 36,63 / 10,43 42,43 / 10,53 42,53
    / 58,1 58,17 93,17 93,31 58,31 58,62 96,62 96,54 / 58,8 90,8 / 63,38 89,38 / 63,46 89,46 / 63,54 89,54
    / 50,66 50,73 / 3,74 97,74 / 44,75 28,86 4,95 / 31,85 31,99 50,95 / 80,77 66,86 / 52,75 68,90 97,99`,
  ),
  連: read(
    8.4,
    `7,8 19,21 / 4,39 19,39 19,75 4,92 / 19,75 34,89 97,93 / 35,14 95,14 / 43,30 87,30 87,58 43,58 43,30 / 43,44 87,44 / 33,71 97,71 / 65,2 65,84`,
  ),
  走: read(
    10.4,
    `20,20 80,20 / 50,2 50,42 / 4,42 96,42 / 53,42 53,88 / 53,63 87,63 / 29,54 25,74 5,96 / 25,74 44,90 97,93`,
  ),
  凌: read(
    8.4,
    `5,13 19,28 / 4,92 21,58 / 38,17 88,17 / 63,2 63,34 / 28,35 97,35 / 51,36 47,47 32,56 / 74,36 74,50 95,50 / 57,50 34,76 / 45,63 84,63 66,82 32,97 / 45,69 66,83 97,97`,
  ),
};

export function emblem(
  g: CanvasRenderingContext2D,
  name: string,
  size: number,
  color: string,
): void {
  const { thick, lines } = EMBLEM[name]!;
  g.save();
  g.scale(size / 100, size / 100);
  g.translate(-50, -50);
  g.strokeStyle = color;
  g.lineWidth = thick;
  g.lineCap = "butt";
  g.lineJoin = "miter";
  for (const line of lines) {
    g.beginPath();
    line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (line.length > 3 && line[0]!.join() === line.at(-1)!.join()) g.closePath();
    g.stroke();
  }
  g.restore();
}
