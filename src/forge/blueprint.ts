import { Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";
import {
  aspect,
  type BoneDef,
  type Craft,
  type Fold,
  type Nozzle,
  type Paint,
  type Shut,
} from "#/mech/index.server.ts";
import type { V3 } from "#/vec.ts";
import { compile, frameOf, gradient, label, paint, within, type Solid } from "./sdf.ts";

export interface PartSpec {
  bone: string;
  name: string;
  armor: boolean;
  mat: number;
  h: number;
  slack: number;
  solid: Solid;
  twin: string | null;
}

export interface Decal {
  bone: string;
  at: V3;
  right: V3;
  up: V3;
  w: number;
  h: number;
  key: string;
}

export interface Mark {
  key: string;
  at: V3;
  n: V3;
  w: number;
  h?: number;
  up?: V3;
  turn?: number;
  deep?: number;
  free?: boolean;
}

export interface PartOptions {
  mat?: number;
  h?: number;
  slack?: number;
  name?: string;
  marks?: readonly Mark[];
}

function settle(dist: (x: number, y: number, z: number) => number, at: V3, n: V3): V3 {
  const l = Math.hypot(...n);
  const u = n.map((v) => v / l) as unknown as V3;
  let t = 1.2;
  for (let i = 0; i < 160 && t > -1.6; i++) {
    const d = dist(at[0] + u[0] * t, at[1] + u[1] * t, at[2] + u[2] * t);
    if (d < 1e-3) return [at[0] + u[0] * t, at[1] + u[1] * t, at[2] + u[2] * t];
    t -= Math.max(0.004, d * 0.7);
  }
  const p = [...at] as [number, number, number],
    e = 1e-3;
  for (let i = 0; i < 80; i++) {
    const d = dist(...p);
    if (Math.abs(d) < 1e-3) return p;
    const g = gradient(dist, p, e).map((v) => v / 2 / e);
    const s = Math.max(0.2, g[0]! ** 2 + g[1]! ** 2 + g[2]! ** 2);
    for (let k = 0; k < 3; k++) p[k]! -= ((g[k]! * d) / s) * 0.8;
  }
  throw new Error("mark misses the surface");
}

export class Blueprint {
  readonly id: string;
  readonly height: number;
  readonly palette: Record<number, Paint>;
  readonly rival: Record<number, Paint>;
  bones: BoneDef[] = [{ name: "root", parent: null, at: [0, 0, 0] }];
  nozzles: Nozzle[] = [];
  muzzles: Record<string, { bone: string; at: V3 }> = {};
  parts: PartSpec[] = [];
  decals: Decal[] = [];
  loose: Record<string, { palette: Record<number, Paint>; level: number }> | null = null;
  ease: [number, number] = [1, 1];
  craft: Craft | null = null;
  shut: Shut | null = null;
  lone: ReadonlySet<string> = new Set();

  constructor(
    id: string,
    height: number,
    palette: Record<number, Paint>,
    rival: Record<number, Paint> = palette,
  ) {
    this.id = id;
    this.height = height;
    this.palette = palette;
    this.rival = rival;
  }

  joint(name: string, parent: string, at: V3): void {
    this.bones.push({ name, parent, at });
  }

  has(name: string): boolean {
    return this.bones.some((b) => b.name === name);
  }

  pair(name: string, parent: string, at: V3): void {
    const two = this.has(`${parent}L`);
    this.joint(`${name}L`, two ? `${parent}L` : parent, at);
    this.joint(`${name}R`, two ? `${parent}R` : parent, [-at[0], at[1], at[2]]);
  }

  chain(from: string, links: Record<string, V3>): void {
    for (const [name, at] of Object.entries(links)) {
      this.pair(name, from, at);
      from = name;
    }
  }

  private put(bone: string, s: Solid, armor: boolean, o: PartOptions): void {
    const two = !this.has(bone) && this.has(`${bone}L`);
    if (!two && !this.has(bone)) throw new Error(`bone ${bone}`);
    if (o.marks) {
      s = paint(s, o.mat ?? 0);
      const { dist } = compile(s, 0);
      for (const m of o.marks) {
        const { right, up, n } = frameOf(m.n, m.up, m.turn);
        const h = m.h ?? m.w / aspect(m.key);
        let at: V3;
        try {
          at = m.free ? m.at : settle(dist, m.at, m.n);
        } catch {
          throw new Error(`${this.id} ${bone} ${o.name ?? ""}: ${m.key} misses the surface`);
        }
        this.decals.push({ bone, at, right, up, w: m.w, h, key: m.key });
        s = label(s, within(at, right, up, n, m.w / 2, h / 2, m.deep ?? 0.3), this.decals.length);
      }
    }
    this.parts.push({
      bone: two ? `${bone}L` : bone,
      name: o.name ?? `${armor ? "a" : "f"}${this.parts.length}`,
      armor,
      mat: o.mat ?? 0,
      h: o.h ?? 0.025,
      slack: o.slack ?? 1,
      solid: s,
      twin: two ? `${bone}R` : null,
    });
  }

  armor(bone: string, s: Solid, o: PartOptions = {}): void {
    this.put(bone, s, true, o);
  }

  frame(bone: string, s: Solid, o: PartOptions = {}): void {
    this.put(bone, s, false, o);
  }

  nozzle(bone: string, at: V3, dir: V3, r: number, group: Nozzle["group"], craft = false): void {
    const more = craft ? ({ craft } as const) : {};
    if (!this.has(bone) && this.has(`${bone}L`)) {
      this.nozzles.push({ bone: `${bone}L`, at, dir, r, group, ...more });
      this.nozzles.push({
        bone: `${bone}R`,
        at: [-at[0], at[1], at[2]],
        dir: [-dir[0], dir[1], dir[2]],
        r,
        group,
        ...more,
      });
    } else this.nozzles.push({ bone, at, dir, r, group, ...more });
  }

  fold(bone: string, turn: V3, at: V3 = [0, 0, 0], when?: [number, number], settle = false): void {
    const q = new Quaternion().setFromEuler(
      new Euler(...(turn.map((d) => (d * Math.PI) / 180) as [number, number, number])),
    );
    const put = (name: string, s: number): void => {
      if (!this.has(name)) throw new Error(`bone ${name}`);
      const to: Fold = {
        turn: [q.x, q.y * s, q.z * s, q.w].map((v) => Math.round(v * 1e6) / 1e6) as [
          number,
          number,
          number,
          number,
        ],
        at: [at[0] * s, at[1], at[2]],
        ...(when ? { when } : {}),
        ...(settle ? { settle } : {}),
      };
      (this.craft ??= { pose: {} }).pose[name] = to;
    };
    if (this.has(bone)) put(bone, 1);
    else {
      put(`${bone}L`, 1);
      put(`${bone}R`, -1);
    }
  }

  close(pair: string, from: readonly [dir: V3, face: V3], to: readonly [dir: V3, face: V3]): void {
    const facing = ([dir, face]: readonly [V3, V3]): Quaternion => {
      const up = new Vector3(...dir).normalize(),
        out = new Vector3(...face),
        right = new Vector3().crossVectors(up, out).normalize();
      return new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(right, up, out.crossVectors(right, up)),
      );
    };
    const q = facing(to).multiply(facing(from).invert());
    for (const s of [1, -1])
      (this.shut ??= {})[`${pair}${s > 0 ? "L" : "R"}`] = [q.x, q.y * s, q.z * s, q.w].map(
        (v) => Math.round(v * 1e6) / 1e6,
      ) as [number, number, number, number];
  }

  rest(name: string): V3 {
    const out = [0, 0, 0];
    for (
      let b = this.bones.find((q) => q.name === name);
      b;
      b = this.bones.find((q) => q.name === b!.parent)
    )
      for (let k = 0; k < 3; k++) out[k]! += b.at[k]!;
    return out as unknown as V3;
  }
}
