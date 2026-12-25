import { expect, test } from "vite-plus/test";
import { MACHINES } from "#/tuning/index.ts";
import { crate, crateFine, uncrate, uncrateFine } from "./crate.ts";
import { hasMech, mechOf, read } from "./library.ts";
import { levelsOf, unpack } from "./pack.ts";
import { shellsOf } from "./shells.ts";

const built = MACHINES.filter((m) => hasMech(m.id));

test.each(built.map((m) => [m.name, m.id] as const))(
  "%s の形は、描くときに数値の型が変わらない。変わると、細かさが替わるたびに材質を組み立て直し、画面が一瞬止まる",
  (_, id) => {
    for (const [rank, g] of mechOf(id).levels.entries()) {
      for (const [name, a] of Object.entries(g.attributes))
        expect(a.normalized || a.array.BYTES_PER_ELEMENT === 4, `${rank} ${name}`).toBe(true);
    }
  },
);

test.each(["halyard", "skipjack"])(
  "別の処理から受け取った %s は、その場で開いたものと同じ",
  async (id) => {
    const { geometry, levels, solid, ...want } = await unpack(await read(`${id}.bin`));
    const near = await crate(await read(`${id}.bin`));
    const got = uncrate(structuredClone(near.sent, { transfer: near.transfer }));
    expect(got).toMatchObject({
      ...want,
      shells: structuredClone(shellsOf({ ...want, geometry, levels, solid })),
    });
    expect(got.geometry).toBe(got.levels[0]);
    const fine = await crateFine(await read(`${id}.fine.bin`));
    const sharp = uncrateFine(structuredClone(fine.sent, { transfer: fine.transfer }));
    const pairs = [
      [got.solid, solid],
      ...got.levels.map((g, i) => [g, levels[i]!]),
      ...(await levelsOf(await read(`${id}.fine.bin`))).map((g, i) => [sharp[i]!, g]),
    ] as const;
    for (const [a, b] of pairs) {
      expect(a.index!.array).toEqual(b.index!.array);
      expect(Object.keys(a.attributes)).toEqual(Object.keys(b.attributes));
      for (const [name, x] of Object.entries(b.attributes)) {
        const y = a.getAttribute(name);
        expect([y.itemSize, y.normalized]).toEqual([x.itemSize, x.normalized]);
        expect(y.array).toEqual(x.array);
      }
    }
  },
);
