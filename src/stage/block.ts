import type { Poly } from "#/mech/index.ts";
import type { V3 } from "#/vec.ts";
import type { Split } from "./shatter.ts";

export interface Part {
  poly: Poly;
  bevel: number;
  body?: boolean;
}
export interface Block {
  stem: number;
  parts: Part[];
  yaw?: number;
  core?: number;
  plan?: Split | undefined;
  turns?: V3;
}
