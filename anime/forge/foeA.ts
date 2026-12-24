import { Blueprint } from "../../tools/forge/blueprint.ts";
import { HARD, M, above, bellows, below, bolts, fromFront, hose } from "../../tools/forge/kit.ts";
import { type Solid, add, ball, box, cut, cyl, groove, half, lathe, mirrored, move, only, paint, plate, poly, prism, ring, sink, sym, tint, tube, turn, views } from "../../tools/forge/sdf.ts";
import { arms, bones, feet, hips, legs, neck, shoulders } from "./suit.ts";

const { main, second, accent, steel, dark, gun, extra, lamp, heat } = M;

export default function foe(): Blueprint {
  const b = new Blueprint("foeA", 16, { ...HARD, [main]: { color: 0xc8322b, rough: 0.4, metal: 0 }, [second]: { color: 0x3a3d46, rough: 0.5, metal: 0 }, [accent]: { color: 0xeeeade, rough: 0.5, metal: 0 }, [extra]: { color: 0xc8322b, rough: 0.4, metal: 0 } });
  bones(b, true);
  let s: Solid = views({
    front: mirrored([[0, -0.95], [1.5, -0.95, 0.3], [2.3, 0.3, 0.4], [3.1, 3.4, 0.5], [2.9, 5.2, 0.6], [1.5, 5.7, 0.4], [0, 5.7]]),
    side: poly([[-1.9, -0.95, 0.3], [1.5, -0.95, 0.4], [2.2, 0.6, 0.6], [2.5, 3.4, 0.8], [1.7, 5.7, 0.6], [-1.5, 5.7, 0.4], [-2.3, 4.4, 0.5]]),
    top: mirrored([[0, 2.5], [2.0, 2.2, 0.6], [3.1, 1.1, 0.7], [3.1, -1.6, 0.6], [1.8, -2.3, 0.5], [0, -2.3]]),
  }, 0.12);
  s = tint(s, below(0.5), second);
  s = groove(s, half(0, 1, 0, 0.5), { w: 0.09, deep: 0.06 });
  s = tint(s, only(above(1.45), below(2.25)), accent);
  s = plate(s, fromFront([[-1.15, 2.7, 0.2], [1.15, 2.7, 0.2], [1.3, 4.5, 0.2], [-1.3, 4.5, 0.2]], 0, 9), 0.12, { c: 0.05 });
  s = sink(s, fromFront([[-0.85, 3.2, 0.15], [0.85, 3.2, 0.15], [0.92, 4.1, 0.15], [-0.92, 4.1, 0.15]], 0, 9), 0.18, { c: 0.05, mat: dark });
  b.armor("chest", s, { mat: main, name: "hull" });
  b.frame("chest", add(
    paint(sym(add(move(cyl(0.95, 0.4, 4.9, "y", 0.35), 1.1, 0, -2.7), move(cyl(1.0, 1.0, 1.25, "y", 0.03), 1.1, 0, -2.7), move(cyl(1.0, 3.9, 4.15, "y", 0.03), 1.1, 0, -2.7))), steel),
    paint(sym(tube([[0.55, 0.6, -3.75], [0.55, 9.6, -3.75]], 0.13)), steel),
    paint(add(...Array.from({ length: 9 }, (_, i) => move(cyl(0.09, -0.6, 0.6, "x"), 0, 1.0 + i, -3.75))), steel),
    paint(sym(tube([[0.95, 1.2, -3.95], [0.95, 11.2, -3.95]], 0.1)), gun),
    paint(add(...Array.from({ length: 10 }, (_, i) => move(cyl(0.07, -0.95, 0.95, "x"), 0, 1.6 + i, -3.95))), gun),
    hose([[-1.6, 1.0, -2.2], [-2.9, 0.4, -0.6], [-2.6, 1.1, 1.6], [-1.9, 1.2, 2.1]], 0.2),
  ), { name: "ladder" });
  neck(b);
  let h: Solid = views({
    front: mirrored([[0, -0.1], [1.2, -0.1, 0.3], [1.55, 0.7, 0.3], [1.45, 1.5, 0.5], [0, 1.6]]),
    side: poly([[-1.3, -0.1, 0.3], [1.1, -0.1, 0.3], [1.5, 0.6, 0.3], [1.35, 1.5, 0.4], [-1.3, 1.5, 0.5]]),
  }, 0.1);
  h = cut(h, prism(mirrored([[0, 0.5], [1.15, 0.5, 0.15], [1.25, 1.05, 0.12], [0, 1.1]]), "z", 0.7, 9), { c: 0.05, mat: dark });
  b.armor("head", h, { mat: second, h: 0.02, name: "face" });
  const dome = lathe(poly([[0, 1.0], [2.15, 1.0, 0.05], [2.15, 1.18, 0.05], [1.72, 1.32, 0.1], [1.5, 2.2, 0.5], [0.7, 2.85, 0.4], [0, 2.95]]), "y");
  b.armor("head", add(dome, move(turn(box(1.7, 0.85, 0.08, 0.1), -0.25, 0, 0), 0, 0.35, -1.6), paint(move(box(0.09, 0.42, 1.5, 0.05), 0, 2.6, -0.1), accent)), { mat: main, h: 0.025, name: "helmet" });
  b.frame("head", add(
    paint(move(cyl(0.55, -0.1, 0.12, "z", 0.04), 0, 1.95, 1.42), heat),
    paint(move(box(0.95, 0.1, 0.05, 0.02), 0, 0.8, 0.86), lamp),
  ), { h: 0.02, name: "badge" });
  shoulders(b, true);
  arms(b, true);
  hips(b);
  legs(b);
  feet(b);
  return b;
}
void [ball, bellows, bolts, ring];
