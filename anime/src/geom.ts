import * as THREE from "three";
import { dress } from "./shade.ts";

export type V3 = [number, number, number];

export function merge(list: { g: THREE.BufferGeometry; m: number; at?: V3; rot?: V3; scale?: V3 | number; ao?: number }[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], mat: number[] = [], look: number[] = [], idx: number[] = [];
  const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (const o of list) {
    e.set(...(o.rot ?? [0, 0, 0]));
    q.setFromEuler(e);
    p.set(...(o.at ?? [0, 0, 0]));
    if (typeof o.scale === "number") s.setScalar(o.scale);
    else s.set(...(o.scale ?? [1, 1, 1]));
    M.compose(p, q, s);
    N.getNormalMatrix(M);
    const flip = M.determinant() < 0;
    const P = o.g.getAttribute("position"), Q = o.g.getAttribute("normal"), U = o.g.getAttribute("uv");
    const base = pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize();
      nor.push(v.x, v.y, v.z);
      uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      mat.push(o.m);
      look.push(o.ao ?? 1, 0.5, 0, 0);
    }
    const I = o.g.index;
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      idx.push(base + a, base + (flip ? c : b), base + (flip ? b : c));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aMat", new THREE.Float32BufferAttribute(mat, 1));
  g.setAttribute("aLook", new THREE.Float32BufferAttribute(look, 4));
  g.setAttribute("aDecal", new THREE.Float32BufferAttribute(new Float32Array(mat.length * 3), 3));
  g.setIndex(idx);
  return g;
}

export function box(w: number, h: number, d: number, c = 0): THREE.BufferGeometry {
  if (!c) return new THREE.BoxGeometry(w, h, d);
  const x = w / 2, y = h / 2, z = d / 2;
  const pos: number[] = [], nor: number[] = [];
  const tri = (a: V3, b: V3, k: V3): void => {
    const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...k).sub(new THREE.Vector3(...a));
    const n = u.cross(v).normalize();
    pos.push(...a, ...b, ...k);
    for (let i = 0; i < 3; i++) nor.push(n.x, n.y, n.z);
  };
  const quad = (a: V3, b: V3, k: V3, l: V3): void => {
    tri(a, b, k);
    tri(a, k, l);
  };
  const S = [1, -1];
  for (const s of S) {
    const f = (list: V3[]): void => (s > 0 ? quad(list[0]!, list[1]!, list[2]!, list[3]!) : quad(list[3]!, list[2]!, list[1]!, list[0]!));
    f([[s * x, -y + c, z - c], [s * x, -y + c, -z + c], [s * x, y - c, -z + c], [s * x, y - c, z - c]]);
    f([[-x + c, s * y, z - c], [x - c, s * y, z - c], [x - c, s * y, -z + c], [-x + c, s * y, -z + c]]);
    f([[-x + c, -y + c, s * z], [x - c, -y + c, s * z], [x - c, y - c, s * z], [-x + c, y - c, s * z]]);
  }
  for (const a of S) for (const b of S) {
    const f = (list: V3[]): void => (a * b > 0 ? quad(list[0]!, list[1]!, list[2]!, list[3]!) : quad(list[3]!, list[2]!, list[1]!, list[0]!));
    f([[a * x, b * (y - c), z - c], [a * x, b * (y - c), -z + c], [a * (x - c), b * y, -z + c], [a * (x - c), b * y, z - c]]);
    f([[x - c, a * y, b * (z - c)], [-x + c, a * y, b * (z - c)], [-x + c, a * (y - c), b * z], [x - c, a * (y - c), b * z]]);
    f([[a * (x - c), y - c, b * z], [a * x, y - c, b * (z - c)], [a * x, -y + c, b * (z - c)], [a * (x - c), -y + c, b * z]].reverse() as V3[]);
  }
  for (const a of S) for (const b of S) for (const k of S) {
    const l: V3[] = [[a * x, b * (y - c), k * (z - c)], [a * (x - c), b * y, k * (z - c)], [a * (x - c), b * (y - c), k * z]];
    if (a * b * k > 0) tri(l[0]!, l[1]!, l[2]!);
    else tri(l[0]!, l[2]!, l[1]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

export const cyl = (r: number, h: number, n = 24, r2 = r, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(r2, r, h, n, 1, open);
export const ball = (r: number, n = 24): THREE.BufferGeometry => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
export const lathe = (p: [number, number][], n = 32): THREE.BufferGeometry => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const tube = (p: V3[], r: number, n = 24, k = 8): THREE.BufferGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, k);
export const plane = (w: number, h: number, a = 1, b = 1): THREE.BufferGeometry => new THREE.PlaneGeometry(w, h, a, b);

export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true): THREE.Mesh => {
  const o = new THREE.Mesh(g.getAttribute("aMat") ? g : dress(g, 0), m);
  if (shadow) o.layers.enable(1);
  o.frustumCulled = false;
  return o;
};

export function pillow(a: number, b: number, up: number, down: number): THREE.BufferGeometry {
  const n = 26, pos: number[] = [], idx: number[] = [], rim: THREE.Vector3[] = [];
  const at = (u: number, v: number): [number, number] => [a * u * (1 - 0.07 * (1 - v * v)), b * v * (1 - 0.07 * (1 - u * u))];
  for (const s of [1, -1]) {
    const o = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = Math.sin(((i / n) * 2 - 1) * (Math.PI / 2)), v = Math.sin(((j / n) * 2 - 1) * (Math.PI / 2)), [x, z] = at(u, v);
      pos.push(x, (s > 0 ? up : -down) * Math.max(0, (1 - u ** 4) * (1 - v ** 4)) ** 0.36, z);
      if (i < n && j < n) {
        const k = o + i * (n + 1) + j, q = [k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1];
        idx.push(...(s > 0 ? q : q.reverse()));
      }
    }
  }
  for (const [i, j, k, l] of [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]] as const) for (let q = 0; q < 14; q++) {
    const [x, z] = at(i + (k * q) / 7, j + (l * q) / 7);
    rim.push(new THREE.Vector3(x, 0, z));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return merge([{ g, m: 0 }, { g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 112, 0.0062, 8, true), m: 2 }]);
}
