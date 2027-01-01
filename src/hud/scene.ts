import type { Cutin, Staging } from "#/camera/index.ts";

export interface Scene {
  readonly staging: Staging;
  readonly cutin: Pick<Cutin, "now">;
  readonly viewers: readonly { readonly follow: { readonly heading: number } }[];
  readonly actors: readonly {
    readonly slot: number;
    readonly at: { readonly x: number; readonly y: number; readonly z: number };
  }[];
  project(index: number, x: number, y: number, z: number): { x: number; y: number; front: boolean };
}
