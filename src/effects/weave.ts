import { attribute } from "three/tsl";
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Mesh,
  type MeshBasicNodeMaterial,
} from "three/webgpu";
import { f4, shining, type F4, type V } from "#/render/index.ts";

export interface Spot {
  x: number;
  y: number;
  z: number;
}

export function bearing(pts: readonly Spot[], i: number): V {
  const [from, to] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
  return [to.x - from.x, to.y - from.y, to.z - from.z];
}

interface Rows {
  3: [Float32Array, Float32Array, Float32Array];
  4: [Float32Array, Float32Array, Float32Array, Float32Array];
}

export class Weave<Width extends keyof Rows> {
  readonly limit: number;
  readonly material: MeshBasicNodeMaterial = shining();
  readonly mesh: Mesh;
  readonly rows: Rows[Width];
  private readonly attrs: BufferAttribute[];
  private readonly links: Uint32Array;
  private readonly index: BufferAttribute;
  private readonly geometry = new BufferGeometry();
  verts = 0;
  private corners = 0;

  constructor(limit: number, width: Width, order: number) {
    this.limit = limit;
    const rows = Array.from({ length: width }, () => new Float32Array(limit * 4));
    this.rows = rows as Rows[Width];
    this.links = new Uint32Array(limit * 5);
    this.attrs = rows.map((r, i) => {
      const a = new BufferAttribute(r, 4);
      a.setUsage(DynamicDrawUsage);
      this.geometry.setAttribute(`r${i}`, a);
      return a;
    });
    this.geometry.setAttribute("position", new BufferAttribute(new Float32Array(limit * 3), 3));
    this.index = new BufferAttribute(this.links, 1);
    this.index.setUsage(DynamicDrawUsage);
    this.geometry.setIndex(this.index);
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.visible = this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }

  row(i: number): F4 {
    return f4(attribute(`r${i}`, "vec4"));
  }

  begin(): void {
    this.verts = 0;
    this.corners = 0;
  }

  strip(rows: number, lanes: number): number {
    const { links, verts } = this;
    let j = this.corners;
    if (
      rows < 2 ||
      verts + rows * lanes > this.limit ||
      j + (rows - 1) * (lanes - 1) * 6 > links.length
    )
      return -1;
    for (let i = 1; i < rows; i++)
      for (let k = 1; k < lanes; k++) {
        const d = verts + i * lanes + k,
          c = d - 1,
          b = d - lanes,
          a = b - 1;
        links[j++] = a;
        links[j++] = b;
        links[j++] = c;
        links[j++] = b;
        links[j++] = d;
        links[j++] = c;
      }
    this.corners = j;
    this.verts += rows * lanes;
    return verts * 4;
  }

  rung(
    start: number,
    { x, y, z }: Spot,
    wide: number,
    [dx, dy, dz]: V,
    [r, g, b]: V,
    alpha: number,
  ): void {
    const [at, way, hue] = this.rows;
    for (let edge = 1, j = start; edge >= -1; edge -= 2, j += 4) {
      at[j] = x;
      at[j + 1] = y;
      at[j + 2] = z;
      at[j + 3] = wide;
      way[j] = dx;
      way[j + 1] = dy;
      way[j + 2] = dz;
      way[j + 3] = edge;
      hue[j] = r;
      hue[j + 1] = g;
      hue[j + 2] = b;
      hue[j + 3] = alpha;
    }
  }

  end(): void {
    this.mesh.visible = this.corners > 0;
    this.geometry.setDrawRange(0, this.corners);
    if (!this.corners) return;
    for (const a of this.attrs) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.verts * 4);
      a.needsUpdate = true;
    }
    this.index.clearUpdateRanges();
    this.index.addUpdateRange(0, this.corners);
    this.index.needsUpdate = true;
  }
}
