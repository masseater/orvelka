import { f1, f2, f3, f4, type F1, type F2, type F3, type F4 } from "#/render/index.ts";

export const held = {
  one: (n: unknown): F1 => f1((n as F1).toVar()),
  two: (n: unknown): F2 => f2((n as F2).toVar()),
  three: (n: unknown): F3 => f3((n as F3).toVar()),
  four: (n: unknown): F4 => f4((n as F4).toVar()),
};
