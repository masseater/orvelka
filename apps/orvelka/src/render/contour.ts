import {
  Fn,
  If,
  abs,
  bool,
  clamp,
  float,
  fract,
  int,
  ivec2,
  mix,
  mrt,
  normalView,
  packNormalToRGB,
  screenCoordinate,
  screenSize,
  screenUV,
  smoothstep,
  step,
  uniform,
  uniformArray,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  Color,
  GreaterDepth,
  MeshBasicNodeMaterial,
  Vector3,
  Vector4,
  type Node,
  type NodeMaterial,
  type PerspectiveCamera,
  type TextureNode,
} from "three/webgpu";
import { f3, f4, type F1, type F3, type F4 } from "./node.ts";
import { GHOST } from "./teams.ts";

type I1 = Node<"int">;

const CODES = 8;
export const GUEST = 4;
export const HIDDEN = 7;
const share = (code: number): number => code / CODES;

export const plainNormal = (): Node => vec4(packNormalToRGB(normalView), 1);
export const isMachine = (alpha: F1): F1 =>
  step(share(0.5), alpha).mul(step(alpha, share(HIDDEN - 0.5))) as unknown as F1;
export const stamped = (code: F1): ReturnType<typeof mrt> =>
  mrt({ normal: vec4(packNormalToRGB(normalView), code) });

export interface Pen {
  color: number;
  width: number;
  alpha: number;
  dark: number;
}

const DISC = [-3, -2, -1, 0, 1, 2, 3]
  .flatMap((y) => [-3, -2, -1, 0, 1, 2, 3].map((x) => [x, y, Math.hypot(x, y)] as const))
  .filter(([, , r]) => r > 0 && r < 3.2)
  .toSorted((a, b) => b[2] - a[2]);
const SCOUT = [
  [3, 0],
  [-3, 0],
  [0, 3],
  [0, -3],
  [2, 2],
  [-2, 2],
  [2, -2],
  [-2, -2],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const OFF = 9e5;
const GILT = vec3(1, 0.76, 0.24);
const HEM = 2.6;
const VEILED = 0.3;
const SHEER = 0.25;
const CELL = [-1, 0, 1, 2] as const;

const list = (n = CODES): Vector4[] => Array.from({ length: n }, () => new Vector4());
const sheer = (ids: TextureNode, at: Node<"ivec2">): Node<"bool"> =>
  abs(fract((ids.load(at) as unknown as F4).w.mul(CODES)).sub(SHEER)).lessThan(SHEER / 2);

export class Marks {
  private readonly box = list();
  private readonly ink = list();
  private readonly pen = list();
  private readonly own = uniform(0, "int");
  private readonly thinned = uniform(0);
  private readonly boxes = uniformArray(this.box, "vec4");
  private readonly inks = uniformArray(this.ink, "vec4");
  private readonly pens = uniformArray(this.pen, "vec4");
  private readonly c = new Color();
  private readonly p = new Vector3();

  static code(slot: number): number {
    return share(slot + 1);
  }

  begin(slot: number): void {
    this.own.value = slot + 1;
    this.thinned.value = 0;
    for (const v of this.box) v.set(2, 2, 2, 2);
  }

  put(
    code: number,
    pen: Pen,
    at: Vector3,
    r: number,
    camera: PerspectiveCamera,
    veil = 0,
    gilt = 0,
  ): void {
    if (veil) this.thinned.value = 1;
    this.c.set(pen.color).convertLinearToSRGB();
    this.p.copy(at).applyMatrix4(camera.matrixWorldInverse);
    const far = -this.p.z;
    if (far < -r) return;
    const box = this.box[code]!;
    const fresh = box.x > box.z || box.x === 2;
    const firm = Math.max(0, 1 - veil / VEILED);
    this.ink[code]!.set(this.c.r, this.c.g, this.c.b, pen.alpha * firm);
    this.pen[code]!.set(
      pen.width,
      pen.dark * firm,
      code === HIDDEN ? -OFF : fresh ? far : Math.min(far, this.pen[code]!.z),
      gilt * firm,
    );
    if (far < r * 1.5) {
      box.set(0, 0, 1, 1);
      return;
    }
    const e = camera.projectionMatrix.elements;
    const [w, h] = [e[0]! / 2, e[5]! / 2];
    const [x, y] = [0.5 + (this.p.x / far) * w - e[8]! / 2, 0.5 - (this.p.y / far) * h + e[9]! / 2];
    const s = r / (far - r);
    if (fresh) box.set(x - s * w, y - s * h, x + s * w, y + s * h);
    else
      box.set(
        Math.min(box.x, x - s * w),
        Math.min(box.y, y - s * h),
        Math.max(box.z, x + s * w),
        Math.max(box.w, y + s * h),
      );
  }

  blend(seen: TextureNode, ids: TextureNode): F4 {
    const near = CELL.flatMap((y) => CELL.map((x) => ivec2(screenCoordinate.xy.add(vec2(x, y)))));
    return f4(
      Fn(() => {
        const out = vec4((seen as unknown as F4).rgb, 0).toVar();
        If(this.thinned.greaterThan(0), () => {
          const some = bool(false).toVar();
          for (const at of near) some.assign(some.or(sheer(ids, at)));
          If(some, () => {
            const sum = vec3(0).toVar();
            for (const at of near) sum.addAssign((seen.load(at) as unknown as F4).rgb);
            out.assign(vec4(sum.div(near.length), 1));
          });
        });
        return out;
      })(),
    );
  }

  draw(base: F3, ids: TextureNode, away: F1): F3 {
    const read = (x: number, y: number, k: F1): I1 =>
      int(
        (ids.load(ivec2(screenCoordinate.xy.add(vec2(x, y).mul(k)))) as unknown as F4).w
          .mul(CODES)
          .add(0.5),
      ) as unknown as I1;
    return f3(
      Fn(() => {
        const out = vec3(base).toVar();
        const inside = bool(false).toVar();
        for (let i = 1; i < CODES; i++) {
          const b = this.boxes.element(i) as unknown as F4;
          inside.assign(
            inside.or(
              screenUV.x
                .greaterThan(b.x)
                .and(screenUV.y.greaterThan(b.y))
                .and(screenUV.x.lessThan(b.z))
                .and(screenUV.y.lessThan(b.w)),
            ),
          );
        }
        If(inside, () => {
          const k = clamp((screenSize as unknown as F4).y.div(1080), 0.7, 3) as unknown as F1;
          const here = read(0, 0, k).toVar();
          const mine = here.greaterThan(0).and(here.lessThan(HIDDEN));
          const body = (this.pens.element(here) as unknown as F4).toVar();
          const gilt = mine.select(body.w, 0) as unknown as F1;
          const gilded = gilt.greaterThan(0);
          const other = (q: I1): Node<"bool"> =>
            q
              .greaterThan(0)
              .and(q.lessThan(CODES))
              .and(q.notEqual(here)) as unknown as Node<"bool">;
          const some = bool(false).toVar();
          const bare = sheer(ids, ivec2(screenCoordinate.xy)).not();
          If(here.notEqual(this.own).and(bare).or(gilded), () => {
            for (const [x, y] of SCOUT) {
              const q = read(x, y, k).toVar();
              some.assign(some.or(other(q as unknown as I1)).or(gilded.and(q.notEqual(here))));
            }
          });
          If(some, () => {
            const who = int(0).toVar();
            const near = float(9).toVar();
            const hem = float(9).toVar();
            for (const [x, y, r] of DISC) {
              const q = read(x, y, k).toVar();
              const on = other(q as unknown as I1);
              who.assign(on.select(q, who));
              near.assign(on.select(float(r), near));
              hem.assign(q.notEqual(here).select(float(r), hem));
            }
            out.assign(mix(out, GILT, smoothstep(HEM, HEM - 1.4, hem).mul(gilt)));
            const pen = (this.pens.element(who) as unknown as F4).toVar();
            const ink = (this.inks.element(who) as unknown as F4).toVar();
            const depth = mine.select(body.z.sub(3), away.add(14));
            If(
              who.greaterThan(0).and(here.notEqual(this.own)).and(depth.greaterThan(pen.z)),
              () => {
                const edge = (w: Node<"float">): F1 =>
                  smoothstep(w.add(0.55), w.sub(0.45), near) as unknown as F1;
                out.assign(
                  mix(
                    out,
                    vec3(0.07, 0.02, 0.06),
                    edge(pen.x.add(1.1) as unknown as F1).mul(pen.y),
                  ),
                );
                out.assign(mix(out, ink.xyz, edge(pen.x as unknown as F1).mul(ink.w)));
              },
            );
          });
        });
        return out;
      })(),
    );
  }
}

function rank(): F1 {
  const spot = ivec2(screenCoordinate.xy);
  const order = (bit: number): I1 => {
    const [x, y] = [spot.x, spot.y].map((v) => v.shiftRight(bit).bitAnd(1)) as [I1, I1];
    return x.bitXor(y).mul(2).add(y) as unknown as I1;
  };
  return float(order(0).mul(4).add(order(1)))
    .add(0.5)
    .div(16) as unknown as F1;
}

export function thin(m: NodeMaterial, veil: F1): void {
  m.maskNode = rank().greaterThan(veil) as unknown as Node<"bool">;
}

export function sift(m: NodeMaterial, code: F1): { value: number } {
  const veil = uniform(0);
  thin(m, veil as unknown as F1);
  m.mrtNode = stamped(
    code.mul(step(veil, VEILED)).add(step(1e-3, veil).mul(share(SHEER))) as unknown as F1,
  );
  return veil as unknown as { value: number };
}

export function ghostMaterial(): MeshBasicNodeMaterial {
  const m = new MeshBasicNodeMaterial({
    fog: false,
    depthWrite: false,
    depthFunc: GreaterDepth,
  });
  m.colorNode = GHOST;
  const grid = screenCoordinate.xy.floor();
  m.maskNode = grid.x.add(grid.y).mod(2).lessThan(1) as unknown as Node<"bool">;
  m.mrtNode = stamped(float(share(HIDDEN)) as unknown as F1);
  return m;
}
