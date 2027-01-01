import { sub, unit, type V3 } from "#/vec.ts";
import { along, core, inset, tower, twin, vent } from "./armour.ts";
import type { Blueprint } from "./blueprint.ts";
import { carve, chamfered, dent, dye, plated, shave, type Cage } from "./cage.ts";
import { M, hub, piston } from "./kit.ts";
import { add, ball, cyl, limb, move, paint, ring, scale, sym, type Solid } from "./sdf.ts";

const { frame, gun, trim } = M;
const shaft = (k: number, y0: number, y1: number, r: number, x = 0): Solid =>
  paint(
    limb([
      { y: y0, w: r * 0.87 * k, f: r * k, b: -r * k, c: 0.09 * k, x },
      { y: y1, w: r * k, f: r * 1.1 * k, b: -r * 1.1 * k, c: 0.1 * k },
    ]),
    frame,
  );

const pelvisFrame = (k: number, [x, y]: V3): Solid =>
  add(
    scale(
      plated(
        tower(frame, [
          [-0.78, 0.46, 0.5, 0.46, 0.16],
          [-0.2, 0.7, 0.6, 0.58, 0.2],
          [0.35, 0.64, 0.54, 0.54, 0.2],
          [0.72, 0.46, 0.42, 0.42, 0.15],
        ]),
        0.03,
      ),
      k,
    ),
    paint(move(cyl(0.3 * k, -x - 0.42 * k, x + 0.42 * k, "x", 0.03), 0, y, 0), gun),
    sym(move(hub(0.52 * k, 0.34 * k, { mat: frame, cap: trim, n: 8 }), x - 0.22 * k, y, 0)),
  );
const spineFrame = (k: number, rise: number): Solid =>
  add(
    ...[0.08, 0.46, 0.84].map((y, i) =>
      move(
        scale(
          plated(
            tower(i % 2 ? gun : frame, [
              [-0.16, 0.5, 0.42, 0.42, 0.16],
              [0, 0.62, 0.52, 0.52, 0.18],
              [0.16, 0.54, 0.46, 0.46, 0.16],
            ]),
            0.02,
          ),
          k,
        ),
        0,
        y * rise,
        0,
      ),
    ),
    sym(piston([0.56 * k, -0.05, -0.36 * k], [0.66 * k, rise * 1.06, -0.46 * k], 0.09 * k)),
  );
const chestFrame = (k: number, [x, y, z]: V3, top: number): Solid =>
  add(
    scale(
      plated(
        tower(frame, [
          [-0.02, 0.5, 0.46, 0.5, 0.16],
          [0.6, 0.9, 0.7, 0.8, 0.24],
          [Math.min(1.5, top - 0.3), 1.24, 0.6, 0.95, 0.26],
          [top, 1.06, 0.5, 0.86, 0.26],
        ]),
        0.03,
      ),
      k,
    ),
    paint(move(cyl(0.5 * k, 0.29 * k - x, x - 0.29 * k, "x", 0.04), 0, y, z), gun),
    sym(
      add(
        ...[0.79, 0.65, 0.51].map((d) =>
          paint(move(ring(0.46 * k, 0.05 * k, "x"), x - d * k, y, z), frame),
        ),
      ),
    ),
  );
const neckFrame = (k: number): Solid =>
  scale(
    add(
      ...[0, 1, 2].map((i) =>
        plated(
          tower(i % 2 ? gun : frame, [
            [-0.34 + i * 0.26, 0.42, 0.42, 0.42, 0.16],
            [-0.12 + i * 0.26, 0.48, 0.48, 0.48, 0.18],
          ]),
          0.02,
        ),
      ),
    ),
    k,
  );
const upperArmFrame = (k: number, [x, y]: V3): Solid =>
  add(paint(ball(0.44 * k), frame), shaft(k, y + 0.07, -0.2, 0.27, x));
const foreArmFrame = (k: number, [, y]: V3): Solid =>
  add(hub(0.38 * k, 0.82 * k, { mat: frame, cap: trim, n: 6 }), shaft(k, y + 0.07, 0, 0.26));
const thighFrame = (k: number, [x, y]: V3): Solid =>
  add(
    paint(ball(0.46 * k), frame),
    shaft(k, y + 0.12, -0.2, 0.34, x),
    sym(piston([0.3 * k, y * 0.62, -0.36 * k], [0.28 * k, y * 0.93, -0.3 * k], 0.08 * k)),
  );
const shinFrame = (k: number, [x, y]: V3): Solid =>
  add(hub(0.48 * k, 1.06 * k, { mat: frame, cap: trim, n: 8 }), shaft(k, y + 0.08, 0.1, 0.3, x));
const strut = (k: number, from: V3, to: V3, r: number): Solid => {
  const reach = sub(from, to);
  return along(shaft(k, -Math.hypot(...reach), 0, r), unit(reach), [0, 0, 1], from);
};
const hockFrame = (k: number, ankle: V3, hock: V3): Solid =>
  add(
    hub(0.48 * k, 1.06 * k, { mat: frame, cap: trim, n: 8 }),
    strut(k, [0, 0, 0], hock, 0.3),
    move(hub(0.4 * k, 0.8 * k, { mat: frame, cap: trim, n: 6 }), ...hock),
    strut(k, hock, ankle, 0.26),
  );
const footFrame = (k: number, heel: number): Solid =>
  add(
    hub(0.36 * k, 0.96 * k, { mat: frame, cap: trim, n: 6 }),
    shaft(k, -0.6 * k, 0.24 * k, 0.32),
    scale(
      plated(
        chamfered(
          carve(
            {
              front: twin([
                [0.36, -0.3],
                [0.44, -0.86],
              ]),
              side: [
                [-0.7 * heel, -0.4],
                [0.9, -0.3],
                [1.1, -0.86],
                [-0.9 * heel, -0.86],
              ],
            },
            gun,
          ),
          0.05,
        ),
        0.02,
      ),
      k,
    ),
  );

export function skeleton(b: Blueprint, k: number, top = 2.5, hock?: V3): void {
  const to = (bone: string): V3 => b.bones.find((q) => q.name === bone)!.at;
  const list: readonly (readonly [string, Solid])[] = [
    ["pelvis", pelvisFrame(k, to("hipL"))],
    ["waist", spineFrame(k, to("chest")[1])],
    ["chest", chestFrame(k, to("shoulderL"), top)],
    ["neck", neckFrame(k)],
    ["shoulder", upperArmFrame(k, to("elbowL"))],
    ["elbow", foreArmFrame(k, to("wristL"))],
    ["hip", thighFrame(k, to("kneeL"))],
    ["knee", hock ? hockFrame(k, to("ankleL"), hock) : shinFrame(k, to("ankleL"))],
    ["ankle", footFrame(k, hock ? -0.2 : 1)],
  ];
  for (const [bone, s] of list) b.frame(bone, s, { name: "bone" });
}
export const hinge = (b: Blueprint, bone: string, w: number, z: number, r = 0.11): void =>
  b.frame(bone, paint(move(cyl(r, -w, w, "x", 0.02), 0, 0.08, z), gun), { name: "hinge" });
export function flanks(
  b: Blueprint,
  front: Parameters<typeof carve>[0]["front"],
  side: Parameters<typeof carve>[0]["side"],
  slot: Parameters<typeof vent>[0],
): void {
  const c = carve({ front: front!, side: side! }, gun);
  b.armor("chest", sym(add(plated(c, 0.03), vent(slot, c, [0.8, -0.5, 0]))), {
    mat: gun,
    name: "flank",
  });
}
export function abdomen(b: Blueprint, wrap: Cage, ink: number, lean = 0): void {
  const middle = shave(shave(wrap, [1, lean, 0, 0.2]), [-1, lean, 0, 0.2]),
    side = shave(shave(wrap, [-1, -lean, 0, -0.245]), [0, 0, -1, -0.08]);
  b.armor(
    "waist",
    add(
      plated(
        dye(middle, () => true, ink),
        0.02,
      ),
      sym(plated(dent(side, [0.5, 0, 0.8], inset(0.06, 0.03)), 0.022)),
      core(wrap, 0.07),
    ),
    { mat: wrap.f[0]!.ink, name: "abdomen" },
  );
}
