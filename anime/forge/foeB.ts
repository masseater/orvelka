import { Blueprint } from "../../tools/forge/blueprint.ts";
import { HARD, M, above, below, fromFront, hose } from "../../tools/forge/kit.ts";
import { type Solid, add, box, cut, cyl, groove, half, lathe, limb, mirrored, move, only, paint, plate, poly, prism, sym, tint, turn, views } from "../../tools/forge/sdf.ts";
import { arms, bones, feet, hips, legs, neck } from "./suit.ts";

const { main, second, accent, steel, dark, gun, extra, lamp } = M;

export default function foe(): Blueprint {
  const b = new Blueprint("foeB", 16, { ...HARD, [main]: { color: 0x2c3f74, rough: 0.4, metal: 0 }, [second]: { color: 0x23262f, rough: 0.5, metal: 0 }, [accent]: { color: 0xd8f04a, rough: 0.5, metal: 0 }, [extra]: { color: 0x2c3f74, rough: 0.4, metal: 0 } });
  bones(b, true);
  let s: Solid = views({
    front: mirrored([[0, -0.95], [1.35, -0.95, 0.3], [1.75, 0.5, 0.4], [2.75, 3.6, 0.6], [2.6, 5.1, 0.6], [1.2, 5.6, 0.4], [0, 5.6]]),
    side: poly([[-1.5, -0.95, 0.3], [1.2, -0.95, 0.4], [1.7, 0.6, 0.6], [2.35, 3.2, 0.9], [1.5, 5.6, 0.6], [-1.4, 5.6, 0.4], [-2.1, 4.2, 0.5]]),
    top: mirrored([[0, 2.35], [1.8, 1.9, 0.7], [2.75, 0.7, 0.6], [2.6, -1.6, 0.6], [0, -2.1]]),
  }, 0.12);
  s = tint(s, below(0.3), second);
  s = groove(s, half(0, 1, 0, 0.3), { w: 0.09, deep: 0.06 });
  const belt = (k: number): Solid => fromFront([[k * -2.9, 5.0], [k * -2.0, 5.6], [k * 2.4, 0.9], [k * 1.6, 0.35]] as [number, number][], 0, 9);
  s = tint(s, add(sym(belt(1)), only(above(0.55), below(1.15))), accent);
  s = plate(s, fromFront([[-0.7, 2.6, 0.15], [0.7, 2.6, 0.15], [0.7, 3.7, 0.15], [-0.7, 3.7, 0.15]], 0, 9), 0.16, { c: 0.05, mat: second });
  b.armor("chest", s, { mat: main, name: "hull" });
  b.frame("chest", add(
    paint(move(box(1.7, 2.0, 0.8, 0.25), 0, 2.9, -2.4), second),
    paint(sym(move(turn(cyl(0.5, -0.2, 1.4, "y", 0.06), 0.35, 0, 0), 1.0, 0.6, -2.9)), gun),
    paint(sym(move(cyl(0.12, 3.0, 8.4, "y"), 1.35, 0, -2.6)), gun),
  ), { name: "pack" });
  neck(b);
  let h: Solid = views({
    front: mirrored([[0, -0.15], [1.05, -0.15, 0.3], [1.4, 0.7, 0.3], [1.35, 1.6, 0.5], [0, 1.7]]),
    side: poly([[-1.2, -0.15, 0.3], [1.0, -0.15, 0.3], [1.45, 0.5, 0.3], [1.3, 1.5, 0.4], [-1.3, 1.5, 0.5]]),
  }, 0.1);
  h = cut(h, prism(mirrored([[0, 0.62], [1.2, 0.72, 0.05], [1.2, 1.12, 0.05], [0, 1.02]]), "z", 0.7, 9), { c: 0.05, mat: dark });
  b.armor("head", h, { mat: second, h: 0.02, name: "face" });
  const dome = lathe(poly([[0, 1.1], [1.72, 1.1, 0.05], [1.78, 1.3, 0.05], [1.62, 1.4, 0.05], [1.5, 2.1, 0.6], [0.8, 2.62, 0.4], [0, 2.7]]), "y");
  const brim = views({ side: poly([[0.8, 1.2, 0.03], [2.35, 1.02, 0.04], [2.35, 1.12, 0.04], [0.8, 1.42, 0.03]]), top: mirrored([[0, 2.35], [0.9, 2.1, 0.5], [1.4, 1.1, 0.4], [1.4, 0.6], [0, 0.6]]) }, 0.03);
  b.armor("head", add(dome, brim), { mat: 26, h: 0.025, name: "helmet" });
  b.frame("head", add(paint(move(box(1.0, 0.1, 0.05, 0.02), 0, 0.88, 0.9), lamp), paint(move(cyl(0.3, 0, 0.1, "z", 0.03), 0, 1.9, 1.44), steel)), { h: 0.02, name: "eye" });
  let p: Solid = views({
    front: mirrored([[0, -1.2], [0.95, -1.2, 0.25], [1.2, 0.2, 0.4], [0.9, 1.3, 0.5], [0, 1.4]]),
    side: poly([[-1.35, -1.2, 0.3], [1.35, -1.2, 0.3], [1.5, 0.3, 0.6], [0.9, 1.4, 0.5], [-0.9, 1.4, 0.5], [-1.5, 0.3, 0.6]]),
  }, 0.12);
  p = move(turn(p, 0, 0, -0.18), 0.85, -0.05, 0);
  p = cut(p, move(cyl(1.05, -9, 0.2, "x"), 0, -0.6, 0), { c: 0.05, mat: dark });
  p = tint(p, below(-0.55), accent);
  b.armor("pauldron", p, { mat: main, name: "pauldron" });
  arms(b, true);
  hips(b);
  legs(b);
  feet(b);
  return b;
}
void [limb, hose];
