import { mkdirSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";
import { hash } from "#/cache.ts";
import type { Head } from "#/mech/index.ts";
import { Pool } from "#/pool.ts";
import type { Blueprint } from "./blueprint.ts";
import { carve, light } from "./carve.ts";
import { Casting } from "./casting.ts";
import { blueprintOf } from "./drafts.ts";
import type { Lit, RefineOptions } from "./occlude.ts";
import { Packer, type Bulk } from "./pack.ts";

type Triple = [number, number, number];

interface Forging {
  coarse: number;
  heavy?: number;
  out: string;
}

const CARVE = new URL("./carve.ts", import.meta.url).href;
const ERRORS = [0.005, 0.02, 0.06];
const REFINE: RefineOptions[] = [
  { far: 1.7, least: 0.2, most: 2, step: 0.1, rounds: 4, skin: 0.01 },
  { far: 1.7, least: 0.5, most: 4, step: 0.16, rounds: 3, skin: 0.03 },
  { far: 1.7, least: 1.4, most: 9, step: 0.3, rounds: 1, skin: 0.09 },
];
const HEAVIEST = 48;

function frameOf(bulks: readonly Bulk[]): { lo: Triple; step: Triple } {
  const lo: Triple = [1e9, 1e9, 1e9];
  const hi: Triple = [-1e9, -1e9, -1e9];
  for (const m of bulks)
    for (let q = 0; q < m.pos.length; q++) {
      lo[q % 3] = Math.min(lo[q % 3]!, m.pos[q]!);
      hi[q % 3] = Math.max(hi[q % 3]!, m.pos[q]!);
    }
  return { lo, step: lo.map((v, k) => Math.max(1 / 512, (hi[k]! - v) / 65535)) as Triple };
}

function refineAs(b: Blueprint, level: number, coarse: number, still: number[]): RefineOptions {
  const refine = REFINE[level]!;
  const rough = b.loose
    ? { rounds: 1, step: 0.16, least: 0.4 }
    : coarse > 1
      ? { rounds: Math.min(2, refine.rounds) }
      : {};
  return { ...refine, ...rough, ...(still.length ? { still } : {}) };
}

async function cast(pool: Pool, id: string, b: Blueprint, coarse: number): Promise<Casting> {
  const carved = await Promise.all(
    b.parts.map((_, part) =>
      pool.run(CARVE, carve, {
        mech: id,
        part,
        errors: ERRORS.map((e, k) => (k ? e : e * coarse ** 2)),
        coarse,
      }),
    ),
  );
  const casting = new Casting(b, carved);
  const lit: Lit[][] = b.parts.map(() => []);
  const groups = Map.groupBy(b.parts.keys(), (i) => {
    const { bone, twin } = b.parts[i]!;
    return `${bone}|${twin ? 1 : 0}`;
  });
  await Promise.all(
    [...groups].flatMap(([key, list]) => {
      const [bone, twin] = key.split("|") as [string, string];
      const wall = casting.wallOf(bone, twin === "1");
      return ERRORS.map(async (_, level) => {
        const options = refineAs(b, level, coarse, casting.prisms(bone));
        const done = await pool.run(CARVE, light, {
          key: hash(
            "light",
            wall.key,
            list.map((i) => carved[i]!.key + i).join(),
            String(level),
            JSON.stringify(options),
            bone,
          ),
          parts: list.map((i) => ({ skin: carved[i]!.levels[level]!, seed: i })),
          wall: { pos: wall.pos, idx: wall.idx },
          options,
        });
        done.forEach((l, k) => (lit[list[k]!]![level] = l));
      });
    }),
  );
  casting.light(lit);
  return casting;
}

const sizeOf = (file: Uint8Array): number => Math.round(file.length / 1024);

function saveLoose(
  id: string,
  loose: NonNullable<Blueprint["loose"]>,
  casting: Casting,
  out: string,
) {
  const pack = new Packer();
  const items = Object.entries(loose).map(([name, { palette, level }]) => {
    const bulk = casting.gather(
      level,
      casting.pieces.filter((p) => p.bone === name),
    );
    const { lo, step } = frameOf([bulk]);
    return { name, palette, lo, step, lump: pack.lump(bulk, lo, step, false) };
  });
  const file = pack.file({ items });
  writeFileSync(`${out}${id}.bin`, file);
  return `${items.map((i) => `${i.name} ${i.lump.tris}`).join(", ")} size ${sizeOf(file)}KB`;
}

function saveMachine(id: string, b: Blueprint, casting: Casting, out: string): string {
  const bulks = ERRORS.map((_, level) => casting.gather(level));
  const { lo, step } = frameOf(bulks);
  const hull = casting.hull();
  const head = (levels: Head["levels"], solid: Head["solid"]): Head => ({
    id: b.id,
    height: b.height,
    bones: b.bones,
    nozzles: b.nozzles,
    muzzles: b.muzzles as Head["muzzles"],
    parts: hull.parts,
    palette: b.palette,
    rival: b.rival,
    stamps: casting.stamps,
    stickers: [...casting.stickers],
    lo,
    step,
    levels,
    solid,
    ...(b.craft ? { craft: b.craft } : {}),
    ...(b.shut ? { shut: b.shut } : {}),
  });
  const base = new Packer();
  const far = base.lump(bulks[2]!, lo, step, false);
  const solid = base.lump(hull.bulk, lo, step, true);
  const file = base.file(head([far], solid));
  writeFileSync(`${out}${id}.bin`, file);
  const top = new Packer();
  const fine = [top.lump(bulks[0]!, lo, step, false), top.lump(bulks[1]!, lo, step, false)];
  const best = top.file(head(fine, null));
  writeFileSync(`${out}${id}.fine.bin`, best);
  const lumps = [...fine, far, solid];
  return `parts ${b.parts.length} tris ${lumps.map((l) => l.tris).join("/")} verts ${lumps.map((l) => l.verts).join("/")} size ${sizeOf(best)}+${sizeOf(file)}KB`;
}

function tellWeight(casting: Casting, by: number): void {
  const rows = casting.heaviest(by);
  const sums = ERRORS.map((_, l) => rows.reduce((n, r) => n + r.tris[l]!, 0));
  console.log(`  lit ${sums.join("/")}`);
  for (const r of rows.slice(0, HEAVIEST)) console.log(`  ${r.name} ${r.tris.join("/")}`);
}

export async function forge(ids: readonly string[], o: Forging): Promise<void> {
  mkdirSync(o.out, { recursive: true });
  await MeshoptEncoder.ready;
  await using pool = new Pool();
  for (const id of ids) {
    const from = performance.now();
    const b = await blueprintOf(id);
    const casting = await cast(pool, id, b, b.loose ? Math.max(1.6, o.coarse) : o.coarse);
    if (o.heavy !== undefined) tellWeight(casting, o.heavy);
    const saved = b.loose
      ? saveLoose(id, b.loose, casting, o.out)
      : saveMachine(id, b, casting, o.out);
    console.log(`${id} ${saved} total ${Math.round(performance.now() - from)}ms`);
  }
}
