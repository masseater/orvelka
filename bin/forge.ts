import { mkdirSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";
import { hash } from "#/cache.ts";
import {
  KIND,
  Packer,
  blueprintOf,
  type Blueprint,
  type Bulk,
  type Carved,
  type Decal,
  type Lit,
  type PartSpec,
  type RefineOptions,
  type Skin,
} from "#/forge/index.ts";
import type { Head, PartInfo, Stamp } from "#/mech/index.ts";
import { Pool } from "#/pool.ts";
import type { V3 } from "#/vec.ts";

const args = process.argv.slice(2);
const flag = (name: string): string | undefined =>
  args.find((a) => a.startsWith(`--${name}`))?.split("=")[1] ??
  (args.includes(`--${name}`) ? "1" : undefined);
const ids = args.filter((a) => !a.startsWith("--"));
const asked = Number(flag("coarse") ?? 1);
const OUT = flag("out") ?? new URL("../public/mech/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ERRORS = [0.005, 0.02, 0.06];
const REFINE: RefineOptions[] = [
  { far: 1.7, least: 0.2, most: 2, step: 0.1, rounds: 4, skin: 0.01 },
  { far: 1.7, least: 0.5, most: 4, step: 0.16, rounds: 3, skin: 0.03 },
  { far: 1.7, least: 1.4, most: 9, step: 0.3, rounds: 1, skin: 0.09 },
];
await MeshoptEncoder.ready;
const pool = new Pool(new URL("../src/forge/worker.ts", import.meta.url));

interface Piece {
  spec: PartSpec;
  part: number;
  bone: string;
  mirror: boolean;
}

function kin(b: Blueprint, bone: string): Set<string> {
  const me = b.bones.find((q) => q.name === bone)!;
  const side = /[LR]$/.exec(bone)?.[0];
  const out = new Set([bone]);
  if (b.lone.has(bone)) return out;
  for (const q of b.bones) {
    if (b.lone.has(q.name)) continue;
    const hand = /[LR]$/.exec(q.name)?.[0];
    if (side && hand && hand !== side) continue;
    if (
      q.name === me.parent ||
      q.parent === bone ||
      (q.parent && q.parent === me.parent && q.parent !== "root")
    )
      out.add(q.name);
  }
  return out;
}

const facing = ({ right: r, up: u }: Decal, nor: Float32Array, q: number): boolean =>
  nor[q * 3]! * (r[1] * u[2] - r[2] * u[1]) +
    nor[q * 3 + 1]! * (r[2] * u[0] - r[0] * u[2]) +
    nor[q * 3 + 2]! * (r[0] * u[1] - r[1] * u[0]) >
  0.15;

function kindle(s: Lit, panes: ReadonlySet<number>, flames: ReadonlySet<number>): void {
  const fire: number[] = [],
    glass: number[] = [];
  s.mat.forEach((m, v) => {
    if (flames.has(m & 31)) fire.push(v);
    else if (panes.has(m & 31)) glass.push(v);
  });
  const step = Math.max(1, Math.floor(fire.length / 260));
  const lamps = fire.filter((_, i) => i % step === 0);
  for (const v of glass) {
    let best = 0;
    for (const f of lamps) {
      const x = s.pos[f * 3]! - s.pos[v * 3]!,
        y = s.pos[f * 3 + 1]! - s.pos[v * 3 + 1]!,
        z = s.pos[f * 3 + 2]! - s.pos[v * 3 + 2]!;
      const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const face = (x * s.nor[v * 3]! + y * s.nor[v * 3 + 1]! + z * s.nor[v * 3 + 2]!) / d;
      best = Math.max(best, Math.max(0, face * 1.25 - 0.25) / (1 + (d / 0.8) ** 1.5));
    }
    s.ao[v] = Math.round(Math.min(1, best) * 255);
  }
}

async function forge(id: string): Promise<void> {
  const t0 = performance.now();
  const b = await blueprintOf(id);
  const coarse = b.loose ? Math.max(1.6, asked) : asked;
  const carved = await Promise.all(
    b.parts.map((_, part) =>
      pool.run<Carved>({
        kind: "carve",
        mech: id,
        part,
        errors: ERRORS.map((e, k) => (k ? e : e * coarse ** 2)),
        coarse,
      }),
    ),
  );
  const t1 = performance.now();
  const prisms = (bone: string, lit?: boolean): number[] =>
    Object.entries(b.loose?.[bone]?.palette ?? b.palette)
      .filter(([, v]) => v.kind === KIND.prism && (lit === undefined || lit === !!v.glow))
      .map(([k]) => Number(k));
  const pieces: Piece[] = b.parts.flatMap((spec, part) => [
    { spec, part, bone: spec.bone, mirror: false },
    ...(spec.twin ? [{ spec, part, bone: spec.twin, mirror: true }] : []),
  ]);
  const bones = b.bones.map((q) => q.name);
  const rest = Object.fromEntries(bones.map((n) => [n, b.rest(n)])) as Record<string, V3>;
  const wallOf = (
    bone: string,
    twin: boolean,
  ): { pos: Float32Array; idx: Uint32Array; key: string } => {
    const near = kin(b, bone);
    const list = pieces.filter(
      (p) => near.has(p.bone) && (!twin || p.spec.twin !== null || !/[LR]$/.test(p.bone)),
    );
    let nv = 0,
      ni = 0;
    for (const p of list) {
      nv += carved[p.part]!.levels[0]!.pos.length;
      ni += carved[p.part]!.levels[0]!.idx.length;
    }
    const pos = new Float32Array(nv),
      idx = new Uint32Array(ni);
    let v = 0,
      i = 0;
    for (const p of list) {
      const s = carved[p.part]!.levels[0]!;
      const o = [0, 1, 2].map((k) => rest[p.bone]![k]! - rest[bone]![k]!);
      const base = v / 3;
      for (let q = 0; q < s.pos.length; q += 3) {
        pos[v++] = (p.mirror ? -1 : 1) * s.pos[q]! + o[0]!;
        pos[v++] = s.pos[q + 1]! + o[1]!;
        pos[v++] = s.pos[q + 2]! + o[2]!;
      }
      for (const q of s.idx) idx[i++] = q + base;
    }
    return {
      pos,
      idx,
      key: list
        .map((p) => `${carved[p.part]!.key}${p.mirror}${p.bone}${rest[p.bone]!.join()}`)
        .join(),
    };
  };
  const groups = new Map<string, number[]>();
  b.parts.forEach((p, i) => {
    const key = `${p.bone}|${p.twin ? 1 : 0}`;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  const lit: Lit[][] = b.parts.map(() => []);
  await Promise.all(
    [...groups].flatMap(([key, list]) => {
      const [bone, twin] = key.split("|") as [string, string];
      const wall = wallOf(bone, twin === "1");
      return ERRORS.map(async (_, level) => {
        const still = prisms(bone);
        const options = {
          ...REFINE[level]!,
          ...(b.loose
            ? { rounds: 1, step: 0.16, least: 0.4 }
            : coarse > 1
              ? { rounds: Math.min(2, REFINE[level]!.rounds) }
              : {}),
          ...(still.length ? { still } : {}),
        };
        const parts = list.map((i) => ({ skin: carved[i]!.levels[level]! as Skin, seed: i }));
        const out = await pool.run<Lit[]>({
          kind: "light",
          key: hash(
            "light",
            wall.key,
            list.map((i) => carved[i]!.key + i).join(),
            String(level),
            JSON.stringify(options),
            bone,
          ),
          parts,
          wall: { pos: wall.pos, idx: wall.idx },
          options,
        });
        out.forEach((l, k) => (lit[list[k]!]![level] = l));
      });
    }),
  );
  const t2 = performance.now();

  if (flag("heavy")) {
    const tris = (k: number, l: number): number =>
      (lit[k]![l]!.idx.length / 3) * (b.parts[k]!.twin ? 2 : 1);
    const sum = (l: number): number => b.parts.reduce((a, _, k) => a + tris(k, l), 0);
    const by = flag("heavy") === "" ? 0 : Number(flag("heavy"));
    console.log(`  lit ${ERRORS.map((_, l) => sum(l)).join("/")}`);
    const rows = b.parts
      .map((p, k) => ({
        name: `${p.bone}.${p.name}${p.twin ? " x2" : ""}`,
        n: ERRORS.map((_, l) => tris(k, l)),
      }))
      .sort((p, q) => q.n[by]! - p.n[by]!);
    for (const r of rows.slice(0, 48)) console.log(`  ${r.name} ${r.n.join("/")}`);
  }

  const stamps: Stamp[] = [];
  const stickers = [...new Set(b.decals.map((d) => d.key))];
  const stampOf = new Map<string, number>();
  const stamp = (n: number, bone: string, mirror: boolean): number => {
    const key = `${n}${bone}`;
    const old = stampOf.get(key);
    if (old) return old;
    const d = b.decals[n - 1]!;
    const o = rest[bone]!,
      s = mirror ? -1 : 1;
    stamps.push({
      at: [o[0] + d.at[0] * s, o[1] + d.at[1], o[2] + d.at[2]],
      right: [(d.right[0] * 2) / d.w, (d.right[1] * 2 * s) / d.w, (d.right[2] * 2 * s) / d.w],
      up: [(d.up[0] * 2 * s) / d.h, (d.up[1] * 2) / d.h, (d.up[2] * 2) / d.h],
      spot: stickers.indexOf(d.key),
    });
    if (stamps.length > 255) throw new Error(`${id}: too many stamps`);
    stampOf.set(key, stamps.length);
    return stamps.length;
  };
  b.parts.forEach((p, i) => {
    const panes = new Set(prisms(p.bone, false)),
      flames = new Set(prisms(p.bone, true));
    if (panes.size) for (const s of lit[i]!) kindle(s, panes, flames);
  });
  const gather = (level: number, list: readonly Piece[] = pieces): Bulk => {
    const use = list.map((p) => ({ p, s: lit[p.part]![level]! }));
    const n = use.reduce((a, u) => a + u.s.mat.length, 0);
    const out: Bulk = {
      pos: new Float32Array(n * 3),
      nor: new Float32Array(n * 3),
      bone: new Uint8Array(n),
      mat: new Uint8Array(n),
      ao: new Uint8Array(n),
      tone: new Uint8Array(n),
      ridge: new Uint8Array(n),
      stamp: new Uint8Array(n),
      idx: new Uint32Array(use.reduce((a, u) => a + u.s.idx.length, 0)),
    };
    let v = 0,
      i = 0;
    for (const { p, s } of use) {
      const o = rest[p.bone]!,
        k = p.mirror ? -1 : 1,
        bone = bones.indexOf(p.bone);
      for (let q = 0; q < s.idx.length; q += 3) {
        out.idx[i++] = s.idx[q]! + v;
        out.idx[i++] = s.idx[q + (p.mirror ? 2 : 1)]! + v;
        out.idx[i++] = s.idx[q + (p.mirror ? 1 : 2)]! + v;
      }
      for (let q = 0; q < s.mat.length; q++, v++) {
        out.pos[v * 3] = s.pos[q * 3]! * k + o[0];
        out.pos[v * 3 + 1] = s.pos[q * 3 + 1]! + o[1];
        out.pos[v * 3 + 2] = s.pos[q * 3 + 2]! + o[2];
        out.nor[v * 3] = s.nor[q * 3]! * k;
        out.nor[v * 3 + 1] = s.nor[q * 3 + 1]!;
        out.nor[v * 3 + 2] = s.nor[q * 3 + 2]!;
        out.bone[v] = bone;
        out.mat[v] = s.mat[q]! & 63;
        out.ao[v] = s.ao[q]!;
        out.tone[v] = s.tone[q]!;
        out.ridge[v] = s.ridge[q]!;
        const mark = s.mat[q]! >> 6;
        if (mark && facing(b.decals[mark - 1]!, s.nor, q))
          out.stamp[v] = stamp(mark, p.bone, p.mirror);
      }
    }
    return out;
  };
  const frameOf = (
    bulks: readonly Bulk[],
  ): { lo: [number, number, number]; step: [number, number, number] } => {
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const m of bulks)
      for (let q = 0; q < m.pos.length; q++) {
        lo[q % 3] = Math.min(lo[q % 3]!, m.pos[q]!);
        hi[q % 3] = Math.max(hi[q % 3]!, m.pos[q]!);
      }
    return {
      lo: lo as [number, number, number],
      step: lo.map((v, k) => Math.max(1 / 512, (hi[k]! - v) / 65535)) as [number, number, number],
    };
  };
  if (b.loose) {
    const pack = new Packer();
    const items = Object.entries(b.loose).map(([name, { palette, level }]) => {
      const bulk = gather(
        level,
        pieces.filter((p) => p.bone === name),
      );
      const { lo, step } = frameOf([bulk]);
      return { name, palette, lo, step, lump: pack.lump(bulk, lo, step, false) };
    });
    const file = pack.file({ items });
    writeFileSync(`${OUT}${id}.bin`, file);
    console.log(
      `${id} ${items.map((i) => `${i.name} ${i.lump.tris}`).join(", ")} size ${Math.round(file.length / 1024)}KB total ${Math.round(performance.now() - t0)}ms`,
    );
    return;
  }
  const bulks = ERRORS.map((_, level) => gather(level));
  const { lo, step } = frameOf(bulks);

  const infos: PartInfo[] = [];
  const walls = pieces.filter((p) => p.spec.armor);
  const count = walls.reduce((a, p) => a + carved[p.part]!.solid.pos.length / 3, 0);
  const hull: Bulk = {
    pos: new Float32Array(count * 3),
    nor: new Float32Array(count * 3),
    bone: new Uint8Array(count),
    mat: new Uint8Array(count),
    ao: new Uint8Array(count),
    tone: new Uint8Array(count),
    ridge: new Uint8Array(count),
    stamp: new Uint8Array(count),
    idx: new Uint32Array(walls.reduce((a, p) => a + carved[p.part]!.solid.idx.length, 0)),
  };
  let v = 0,
    i = 0;
  for (const p of walls) {
    const s = carved[p.part]!.solid,
      o = rest[p.bone]!,
      k = p.mirror ? -1 : 1;
    infos.push({ bone: p.bone, name: p.spec.name, armor: true, from: v, to: v + s.pos.length / 3 });
    for (let q = 0; q < s.idx.length; q += 3) {
      hull.idx[i++] = s.idx[q]! + v;
      hull.idx[i++] = s.idx[q + (p.mirror ? 2 : 1)]! + v;
      hull.idx[i++] = s.idx[q + (p.mirror ? 1 : 2)]! + v;
    }
    for (let q = 0; q < s.pos.length; q += 3, v++) {
      hull.pos[v * 3] = s.pos[q]! * k + o[0];
      hull.pos[v * 3 + 1] = s.pos[q + 1]! + o[1];
      hull.pos[v * 3 + 2] = s.pos[q + 2]! + o[2];
    }
  }

  const head = (levels: Head["levels"], solid: Head["solid"]): Head => ({
    id: b.id,
    height: b.height,
    bones: b.bones,
    nozzles: b.nozzles,
    muzzles: b.muzzles as Head["muzzles"],
    parts: infos,
    palette: b.palette,
    rival: b.rival,
    stamps,
    stickers,
    lo,
    step,
    levels,
    solid,
    ...(b.craft ? { craft: b.craft } : {}),
    ...(b.shut ? { shut: b.shut } : {}),
  });
  const base = new Packer();
  const far = base.lump(bulks[2]!, lo, step, false);
  const solid = base.lump(hull, lo, step, true);
  const file = base.file(head([far], solid));
  writeFileSync(`${OUT}${id}.bin`, file);
  const top = new Packer();
  const fine = [top.lump(bulks[0]!, lo, step, false), top.lump(bulks[1]!, lo, step, false)];
  const best = top.file(head(fine, null));
  writeFileSync(`${OUT}${id}.fine.bin`, best);
  const tris = [...fine, far, solid].map((l) => l.tris).join("/");
  const verts = [...fine, far, solid].map((l) => l.verts).join("/");
  console.log(
    `${id} parts ${b.parts.length} tris ${tris} verts ${verts} size ${Math.round(best.length / 1024)}+${Math.round(file.length / 1024)}KB carve ${Math.round(t1 - t0)}ms light ${Math.round(t2 - t1)}ms total ${Math.round(performance.now() - t0)}ms`,
  );
}

try {
  for (const id of ids) await forge(id);
} finally {
  await pool.close();
}
