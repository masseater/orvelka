import { Blueprint } from "../blueprint.ts";
import { CUTWATER, sword } from "./cutwater.ts";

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
  return b;
}
