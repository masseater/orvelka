import type { BufferGeometry } from "three/webgpu";
import type { V } from "#/render/index.ts";
import { POLISHED, solid, turned } from "./shapes.ts";

export const SHELL_LONG = 5.4;
const LATHE = [
  [0, 0],
  [0.86, 0],
  [1, 0.4],
  [1, 0.9],
  [1.05, 0.95],
  [1.05, 1.3],
  [1, 1.35],
  [1, 3.1],
  [0.86, 3.9],
  [0.55, 4.7],
  [0, SHELL_LONG],
] as const;

export const shell = (body: V, band: V, nose: V): BufferGeometry =>
  solid(
    turned(LATHE, 14),
    (_x, y) => (y > 0.93 && y < 1.33 ? band : y > 3.9 ? nose : body),
    POLISHED,
  );
