import { weldIds, type Shaded } from "./finish.ts";

export interface Tree {
  tri: Float32Array;
  box: Float32Array;
  link: Int32Array;
}

export function plant(pos: Float32Array, idx: Uint32Array): Tree {
  const n = idx.length / 3;
  const order = new Uint32Array(n);
  const mid = new Float32Array(n * 3);
  for (let t = 0; t < n; t++) {
    order[t] = t;
    for (let k = 0; k < 3; k++)
      mid[t * 3 + k] =
        (pos[idx[t * 3]! * 3 + k]! +
          pos[idx[t * 3 + 1]! * 3 + k]! +
          pos[idx[t * 3 + 2]! * 3 + k]!) /
        3;
  }
  const box: number[] = [];
  const link: number[] = [];
  const build = (from: number, to: number): number => {
    const id = link.length / 2;
    link.push(0, 0);
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    const c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = from; i < to; i++) {
      const t = order[i]!;
      for (let k = 0; k < 3; k++) {
        for (let q = 0; q < 3; q++) {
          const v = pos[idx[t * 3 + q]! * 3 + k]!;
          if (v < b[k]!) b[k] = v;
          if (v > b[k + 3]!) b[k + 3] = v;
        }
        const m = mid[t * 3 + k]!;
        if (m < c[k]!) c[k] = m;
        if (m > c[k + 3]!) c[k + 3] = m;
      }
    }
    box.push(...b);
    if (to - from <= 4) {
      link[id * 2] = -(from + 1);
      link[id * 2 + 1] = to;
      return id;
    }
    const w = [c[3]! - c[0]!, c[4]! - c[1]!, c[5]! - c[2]!];
    const ax = w[0]! >= w[1]! && w[0]! >= w[2]! ? 0 : w[1]! >= w[2]! ? 1 : 2;
    const cutAt = (c[ax]! + c[ax + 3]!) / 2;
    let i = from,
      j = to - 1;
    while (i <= j) {
      if (mid[order[i]! * 3 + ax]! < cutAt) i++;
      else {
        const s = order[i]!;
        order[i] = order[j]!;
        order[j--] = s;
      }
    }
    if (i === from || i === to) i = (from + to) >> 1;
    const l = build(from, i);
    const r = build(i, to);
    link[id * 2] = l;
    link[id * 2 + 1] = r;
    return id;
  };
  if (n) build(0, n);
  const tri = new Float32Array(n * 9);
  order.forEach((t, i) => {
    const a = idx[t * 3]! * 3,
      b = idx[t * 3 + 1]! * 3,
      c = idx[t * 3 + 2]! * 3;
    for (let k = 0; k < 3; k++) {
      tri[i * 9 + k] = pos[a + k]!;
      tri[i * 9 + 3 + k] = pos[b + k]! - pos[a + k]!;
      tri[i * 9 + 6 + k] = pos[c + k]! - pos[a + k]!;
    }
  });
  return { tri, box: Float32Array.from(box), link: Int32Array.from(link) };
}

const stack = new Int32Array(128);
export let face = 0;
export function cast(
  tree: Tree,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  far: number,
): number {
  const { tri, box, link } = tree;
  if (!link.length) return far;
  const ix = 1 / (dx || 1e-12),
    iy = 1 / (dy || 1e-12),
    iz = 1 / (dz || 1e-12);
  let best = far,
    top = 0;
  stack[top++] = 0;
  while (top) {
    const n = stack[--top]!;
    const b = n * 6;
    const x0 = (box[b]! - ox) * ix,
      x1 = (box[b + 3]! - ox) * ix,
      y0 = (box[b + 1]! - oy) * iy,
      y1 = (box[b + 4]! - oy) * iy,
      z0 = (box[b + 2]! - oz) * iz,
      z1 = (box[b + 5]! - oz) * iz;
    const lo = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
    const hi = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), best);
    if (lo > hi) continue;
    const l = link[n * 2]!;
    if (l >= 0 && !(l === 0)) {
      stack[top++] = l;
      stack[top++] = link[n * 2 + 1]!;
      continue;
    }
    const end = link[n * 2 + 1]!;
    for (let i = -l - 1; i < end; i++) {
      const o = i * 9;
      const e1x = tri[o + 3]!,
        e1y = tri[o + 4]!,
        e1z = tri[o + 5]!,
        e2x = tri[o + 6]!,
        e2y = tri[o + 7]!,
        e2z = tri[o + 8]!;
      const px = dy * e2z - dz * e2y,
        py = dz * e2x - dx * e2z,
        pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-14 && det < 1e-14) continue;
      const inv = 1 / det;
      const sx = ox - tri[o]!,
        sy = oy - tri[o + 1]!,
        sz = oz - tri[o + 2]!;
      const u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y,
        qy = sz * e1x - sx * e1z,
        qz = sx * e1y - sy * e1x;
      const v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t > 1e-6 && t < best) {
        best = t;
        face = det;
      }
    }
  }
  return best;
}

const RAYS = 56;
const fan = new Float32Array(RAYS * 3);
for (let i = 0; i < RAYS; i++) {
  const u = (i + 0.5) / RAYS,
    a = i * 2.399963229728653;
  const r = Math.sqrt(u);
  fan[i * 3] = Math.cos(a) * r;
  fan[i * 3 + 1] = Math.sin(a) * r;
  fan[i * 3 + 2] = Math.sqrt(1 - u);
}

function open(
  tree: Tree,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  far: number,
  lift: number,
  skin = 0,
): number {
  const s = nz >= 0 ? 1 : -1;
  const a = -1 / (s + nz),
    b = nx * ny * a;
  const tx = 1 + s * nx * nx * a,
    ty = s * b,
    tz = -s * nx;
  const ux = b,
    uy = s + ny * ny * a,
    uz = -ny;
  const ox = x + nx * lift,
    oy = y + ny * lift,
    oz = z + nz * lift;
  let shut = 0;
  for (let i = 0; i < RAYS; i++) {
    const p = fan[i * 3]!,
      q = fan[i * 3 + 1]!,
      r = fan[i * 3 + 2]!;
    const dx = tx * p + ux * q + nx * r,
      dy = ty * p + uy * q + ny * r,
      dz = tz * p + uz * q + nz * r;
    let t = cast(tree, ox, oy, oz, dx, dy, dz, far);
    if (t < skin && face < 0) {
      const o = t + 1e-3;
      t = o + cast(tree, ox + dx * o, oy + dy * o, oz + dz * o, dx, dy, dz, far - o);
    }
    if (t < far) shut += 1 - (t / far) ** 1.5;
  }
  return 1 - shut / RAYS;
}

export interface Lit extends Shaded {
  ao: Uint8Array;
}

export interface RefineOptions {
  far: number;
  least: number;
  most: number;
  step: number;
  rounds: number;
  skin: number;
  still?: readonly number[];
}

export function refine(s: Shaded, tree: Tree, o: RefineOptions): Lit {
  const pos = Array.from(s.pos),
    nor = Array.from(s.nor),
    mat = Array.from(s.mat),
    tone = Array.from(s.tone),
    ridge = Array.from(s.ridge);
  let idx = Array.from(s.idx);
  const ids = Array.from(weldIds(s.pos));
  let spots = ids.reduce((a, b) => Math.max(a, b), 0) + 1;
  const lift = 0.02 + o.skin / 2;
  const look = (v: number): number =>
    open(
      tree,
      pos[v * 3]!,
      pos[v * 3 + 1]!,
      pos[v * 3 + 2]!,
      nor[v * 3]!,
      nor[v * 3 + 1]!,
      nor[v * 3 + 2]!,
      o.far,
      lift,
      o.skin * 3,
    );
  const ao = mat.map((_, v) => look(v));
  const still = new Set(o.still ?? []);
  const settled = new Set<number>();
  const K = 67108864;
  for (let round = 0; round < o.rounds; round++) {
    const cutAt = new Map<number, number>();
    const mids = new Map<number, [number, number, number, number]>();
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i]!,
        b = idx[i - (i % 3) + ((i + 1) % 3)]!;
      const key = Math.min(a, b) * K + Math.max(a, b);
      if (settled.has(key) || mids.has(key) || still.has(mat[a]! & 31)) continue;
      const dx = pos[a * 3]! - pos[b * 3]!,
        dy = pos[a * 3 + 1]! - pos[b * 3 + 1]!,
        dz = pos[a * 3 + 2]! - pos[b * 3 + 2]!;
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (l < o.least) {
        settled.add(key);
        continue;
      }
      let nx = nor[a * 3]! + nor[b * 3]!,
        ny = nor[a * 3 + 1]! + nor[b * 3 + 1]!,
        nz = nor[a * 3 + 2]! + nor[b * 3 + 2]!;
      const m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= m;
      ny /= m;
      nz /= m;
      const v = open(
        tree,
        (pos[a * 3]! + pos[b * 3]!) / 2,
        (pos[a * 3 + 1]! + pos[b * 3 + 1]!) / 2,
        (pos[a * 3 + 2]! + pos[b * 3 + 2]!) / 2,
        nx,
        ny,
        nz,
        o.far,
        lift,
        o.skin * 3,
      );
      mids.set(key, [v, nx, ny, nz]);
      if (l > o.most || Math.abs(v - (ao[a]! + ao[b]!) / 2) > o.step) {
        const p = ids[a]!,
          q = ids[b]!;
        cutAt.set(Math.min(p, q) * K + Math.max(p, q), -1);
      } else settled.add(key);
    }
    if (!cutAt.size) break;
    const made = new Map<number, number>();
    const mid = (a: number, b: number): number => {
      const p = ids[a]!,
        q = ids[b]!;
      const spot = Math.min(p, q) * K + Math.max(p, q);
      const at = cutAt.get(spot);
      if (at === undefined) return -1;
      const key = Math.min(a, b) * K + Math.max(a, b);
      let v = made.get(key);
      if (v !== undefined) return v;
      v = mat.length;
      made.set(key, v);
      let id = at;
      if (id < 0) {
        id = spots++;
        cutAt.set(spot, id);
      }
      ids.push(id);
      for (let k = 0; k < 3; k++) pos.push((pos[a * 3 + k]! + pos[b * 3 + k]!) / 2);
      const known = mids.get(key);
      if (known) nor.push(known[1], known[2], known[3]);
      else {
        const n = [0, 1, 2].map((k) => nor[a * 3 + k]! + nor[b * 3 + k]!);
        const m = Math.hypot(...n) || 1;
        nor.push(n[0]! / m, n[1]! / m, n[2]! / m);
      }
      mat.push(mat[a]!);
      tone.push(tone[a]!);
      ridge.push(Math.min(ridge[a]!, ridge[b]!));
      ao.push(known ? known[0] : look(v));
      return v;
    };
    const next: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]!,
        b = idx[i + 1]!,
        c = idx[i + 2]!;
      const ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a);
      const n = (ab >= 0 ? 1 : 0) + (bc >= 0 ? 1 : 0) + (ca >= 0 ? 1 : 0);
      if (!n) next.push(a, b, c);
      else if (n === 3) next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else if (n === 1) {
        if (ab >= 0) next.push(a, ab, c, ab, b, c);
        else if (bc >= 0) next.push(b, bc, a, bc, c, a);
        else next.push(c, ca, b, ca, a, b);
      } else {
        const [p, q, r, m, w] =
          ab < 0 ? [c, a, b, ca, bc] : bc < 0 ? [a, b, c, ab, ca] : [b, c, a, bc, ab];
        next.push(p, m, w);
        const d1 =
          (pos[m * 3]! - pos[r * 3]!) ** 2 +
          (pos[m * 3 + 1]! - pos[r * 3 + 1]!) ** 2 +
          (pos[m * 3 + 2]! - pos[r * 3 + 2]!) ** 2;
        const d2 =
          (pos[w * 3]! - pos[q * 3]!) ** 2 +
          (pos[w * 3 + 1]! - pos[q * 3 + 1]!) ** 2 +
          (pos[w * 3 + 2]! - pos[q * 3 + 2]!) ** 2;
        if (d1 < d2) next.push(m, q, r, m, r, w);
        else next.push(m, q, w, q, r, w);
      }
    }
    idx = next;
  }
  return {
    pos: Float32Array.from(pos),
    nor: Float32Array.from(nor),
    mat: Uint16Array.from(mat),
    tone: Uint8Array.from(tone),
    ridge: Uint8Array.from(ridge),
    idx: Uint32Array.from(idx),
    ao: Uint8Array.from(ao.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255))),
  };
}
