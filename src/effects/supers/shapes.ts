import { BufferAttribute, BufferGeometry, Matrix4, Vector3, type Quaternion } from "three/webgpu";
import type { MechModel } from "#/mech/index.ts";
import type { V } from "#/render/index.ts";

const PARTS = [
  ["position", 3],
  ["normal", 3],
  ["aColor", 4],
  ["aSurf", 4],
  ["aLook", 4],
] as const;
type Finish = readonly [rough: number, metal: number, glow: number, tone: number];
const MATTE: Finish = [0.55, 0, 0, 0.5];
export const POLISHED: Finish = [0.34, 0.85, 0, 0.5];

function pick(g: BufferGeometry, kept: readonly number[]): BufferGeometry {
  const out = new BufferGeometry();
  for (const [name, size] of PARTS) {
    const a = g.getAttribute(name);
    const to = new Float32Array(kept.length * size);
    kept.forEach((i, k) => {
      for (let c = 0; c < size; c++) to[k * size + c] = a.getComponent(i, c);
    });
    out.setAttribute(name, new BufferAttribute(to, size));
  }
  return out;
}

const loose = (g: BufferGeometry): BufferGeometry => (g.index ? g.toNonIndexed() : g.clone());

export function solid(
  faces: readonly (readonly V[])[],
  paint: (...mid: V) => V,
  finish = MATTE,
): BufferGeometry {
  const rows: Record<string, number[]> = Object.fromEntries(PARTS.map(([name]) => [name, []]));
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (const face of faces)
    for (let i = 1; i < face.length - 1; i++) {
      const tri = [face[0]!, face[i]!, face[i + 1]!];
      a.set(...tri[0]!);
      b.set(...tri[1]!).sub(a);
      c.set(...tri[2]!).sub(a);
      const n = b.cross(c).normalize();
      const mid = [0, 1, 2].map((k) => tri.reduce((sum, p) => sum + p[k]!, 0) / 3) as V;
      const tone = paint(...mid);
      for (const p of tri) {
        rows["position"]!.push(...p);
        rows["normal"]!.push(n.x, n.y, n.z);
        rows["aColor"]!.push(...tone, 0);
        rows["aSurf"]!.push(...finish);
        rows["aLook"]!.push(1, 0, 0, 0);
      }
    }
  const g = new BufferGeometry();
  for (const [name, size] of PARTS)
    g.setAttribute(name, new BufferAttribute(new Float32Array(rows[name]!), size));
  return g;
}

export function box([a, b, c]: V, [d, e, f]: V): V[][] {
  const at = (x: number, z: number): V[] => [
    [x, b, z],
    [x, e, z],
  ];
  const [p, q, r, s] = [at(a, c), at(d, c), at(d, f), at(a, f)];
  const wall = ([k, l]: V[], [m, n]: V[]): V[] => [k!, l!, n!, m!];
  return [
    wall(p, q),
    wall(q, r),
    wall(r, s),
    wall(s, p),
    [p[1]!, s[1]!, r[1]!, q[1]!],
    [p[0]!, q[0]!, r[0]!, s[0]!],
  ];
}

export const turned = (
  profile: readonly (readonly [r: number, y: number])[],
  sides: number,
): V[][] =>
  profile.slice(1).flatMap(([r, y], i) => {
    const [s, z] = profile[i]!;
    const at = (n: number, far: number, high: number): V => {
      const a = (n / sides) * Math.PI * 2;
      return [Math.cos(a) * far, high, -Math.sin(a) * far];
    };
    return Array.from({ length: sides }, (_, n) => [
      at(n, s, z),
      at(n + 1, s, z),
      at(n + 1, r, y),
      at(n, r, y),
    ]);
  });

export function joined(all: readonly BufferGeometry[]): BufferGeometry {
  const list = all.map(loose);
  const g = new BufferGeometry();
  for (const [name, size] of PARTS) {
    const parts = list.map((q) => q.getAttribute(name).array as Float32Array);
    const to = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      to.set(p, at);
      at += p.length;
    }
    g.setAttribute(name, new BufferAttribute(to, size));
  }
  return g;
}

export function limb(
  { bones, levels }: MechModel,
  root: string,
  bend: Readonly<Record<string, Quaternion>>,
): BufferGeometry {
  const spots = new Map<string, { bound: Vector3; pose: Matrix4 }>();
  for (const { name, parent, at } of bones) {
    const from = parent ? spots.get(parent) : undefined;
    const bound = new Vector3(...at).add(from?.bound ?? new Vector3());
    const pose = new Matrix4();
    if (from && name !== root)
      pose.copy(from.pose).multiply(new Matrix4().makeTranslation(new Vector3(...at)));
    const turn = bend[name];
    if (turn) pose.multiply(new Matrix4().makeRotationFromQuaternion(turn));
    spots.set(name, { bound, pose });
  }
  const mine = new Set([root]);
  for (const { name, parent } of bones) if (parent && mine.has(parent)) mine.add(name);
  const skin = levels.at(-1)!;
  const [index, bone] = [skin.index!, skin.getAttribute("skinIndex")];
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3)
    if (mine.has(bones[bone.getX(index.getX(i))]!.name))
      kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  const out = pick(skin, kept);
  const [at, normal, surf] = [
    out.getAttribute("position"),
    out.getAttribute("normal"),
    out.getAttribute("aSurf"),
  ];
  const v = new Vector3();
  kept.forEach((i, k) => {
    const { bound, pose } = spots.get(bones[bone.getX(i)]!.name)!;
    at.setXYZ(k, ...v.fromBufferAttribute(at, k).sub(bound).applyMatrix4(pose).toArray());
    normal.setXYZ(k, ...v.fromBufferAttribute(normal, k).transformDirection(pose).toArray());
    surf.setZ(k, surf.getZ(k) * 2);
  });
  return out;
}
