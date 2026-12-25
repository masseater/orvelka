import { max, min, texture } from "three/tsl";
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapNearestFilter,
  type Texture,
} from "three/webgpu";
import { f2, type F2, type F4 } from "#/render/index.ts";
import { SITE } from "./site.ts";

export const PLANE = { shape: 0, lie: 1, heights: 2, hues: 3 } as const;

export class Chart extends DataArrayTexture {
  private sent = false;

  constructor(site: Uint8Array) {
    super(site as Uint8Array<ArrayBuffer>, SITE.cells, SITE.cells, SITE.layers);
    this.minFilter = LinearMipmapNearestFilter;
    this.magFilter = LinearFilter;
    this.generateMipmaps = true;
    this.anisotropy = 4;
    this.needsUpdate = true;
    this.onUpdate = () => void (this.sent = true);
  }

  resend(): void {
    if (this.sent) this.addLayerUpdate(PLANE.heights);
    this.needsUpdate = true;
  }
}

type Layered = { depth(n: number): F4 & { level(n: number): F4 } };

export const charted = (map: Texture, at: F2, plane: number): ReturnType<Layered["depth"]> =>
  (texture(map, f2(min(max(at.div(SITE.side).add(0.5), 0), 1))) as unknown as Layered).depth(plane);
