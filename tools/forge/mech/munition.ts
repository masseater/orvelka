import { Blueprint } from "../blueprint.ts";
import { CUTWATER, sword } from "./cutwater.ts";
import { FENDER, thrown } from "./fender.ts";
import { FID, stitch } from "./fid.ts";
import { FRESNEL, relay } from "./fresnel.ts";
import { HARPOON, dartHead } from "./harpoon.ts";
import { KEDGE, barge } from "./kedge.ts";
import { LIMPET, limpetRound } from "./limpet.ts";
import { SEXTANT, wander } from "./sextant.ts";

export default function munition(): Blueprint {
  const b = new Blueprint("munition", 1, CUTWATER);
  b.joint("root", null, [0, 0, 0]);
  b.loose = {};
  const item = (name: string, palette: Blueprint["palette"], make: () => void): void => {
    b.joint(name, "root", [0, 0, 0]);
    b.loose![name] = palette;
    make();
  };
  item("blade", CUTWATER, () => sword(b, -5));
  item("drone", KEDGE, () => barge(b));
  item("lens", FRESNEL, () => relay(b));
  item("needle", FID, () => stitch(b));
  item("dart", SEXTANT, () => wander(b));
  item("spear", HARPOON, () => dartHead(b));
  item("buoy", FENDER, () => thrown(b));
  item("barnacle", LIMPET, () => limpetRound(b));
  return b;
}
