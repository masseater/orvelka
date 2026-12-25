import {
  attribute,
  cross,
  dot,
  int,
  ivec2,
  normalGeometry,
  normalize,
  positionGeometry,
  textureLoad,
  vec3,
  vec4,
} from "three/tsl";
import { DataTexture, FloatType, RGBAFormat, type Matrix4 } from "three/webgpu";
import { f1, f3, f4, type F1, type F3, type F4 } from "#/render/index.ts";

const ACROSS = 64;
const CELLS = 4;
const CELL = 4;
const LAST = 3;
const STILL = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] as const;

export class Poses {
  readonly map: DataTexture;
  private readonly data: Float32Array<ArrayBuffer>;

  constructor(hosts: readonly number[]) {
    const down = Math.max(1, Math.ceil(hosts.length / ACROSS));
    this.data = new Float32Array(ACROSS * CELLS * CELL * down);
    this.map = new DataTexture(this.data, ACROSS * CELLS, down, RGBAFormat, FloatType);
    hosts.forEach((host, i) => {
      this.data[this.cell(i, LAST)] = host;
      this.lay(i);
    });
  }

  private cell(i: number, k: number): number {
    return (i * CELLS + k) * CELL;
  }

  lay(i: number, pose?: Matrix4): void {
    const at = this.cell(i, 0);
    for (let k = 0; k < STILL.length; k++)
      this.data[at + k] = pose ? pose.elements[(k >> 2) + (k & 3) * 4]! : STILL[k]!;
    this.map.needsUpdate = true;
  }

  loosen(i: number, on: boolean): void {
    this.data[this.cell(i, LAST) + 1] = on ? 1 : 0;
    this.map.needsUpdate = true;
  }

  private read(k: number): F4 {
    const id = int(attribute("aHost", "float"));
    return f4(textureLoad(this.map, ivec2(id.mod(ACROSS).mul(CELLS).add(k), id.div(ACROSS))));
  }

  get host(): F1 {
    return f1(this.read(LAST).x);
  }

  get loose(): F1 {
    return f1(this.read(LAST).y);
  }

  private get rows(): [F4, F4, F4] {
    return [0, 1, 2].map((k) => f4(this.read(k).toVar())) as [F4, F4, F4];
  }

  swing<T extends F3[]>(...ways: T): T {
    const [x, y, z] = this.rows;
    return ways.map((v) => f3(normalize(vec3(dot(x.xyz, v), dot(y.xyz, v), dot(z.xyz, v))))) as T;
  }

  place(): { at: F3; normal: F3 } {
    const [x, y, z] = this.rows;
    const from = vec4(positionGeometry, 1);
    const n = normalGeometry;
    return {
      at: f3(vec3(dot(x, from), dot(y, from), dot(z, from))),
      normal: f3(
        normalize(
          vec3(
            dot(cross(y.xyz, z.xyz), n),
            dot(cross(z.xyz, x.xyz), n),
            dot(cross(x.xyz, y.xyz), n),
          ),
        ),
      ),
    };
  }
}
