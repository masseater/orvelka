import { Blueprint } from "#/forge/blueprint.ts";
import { BALLAST, castLead } from "./ballast.ts";
import { BOLLARD, boom, breaker, keg, roamer } from "./bollard.ts";
import { CAPSTAN, throwGrapnel } from "./capstan.ts";
import { CUTWATER, dragAnchor, ramShot, sword } from "./cutwater.ts";
import { DAVIT, flyingFist } from "./davit.ts";
import { FENDER, thrown } from "./fender.ts";
import { FID, stitch } from "./fid.ts";
import { FRESNEL, relay } from "./fresnel.ts";
import { HALYARD, fireship, wingSail } from "./halyard.ts";
import { HARPOON, dartHead, skyIron } from "./harpoon.ts";
import { KEDGE, barge, buoyMine, flukeShot } from "./kedge.ts";
import { LIMPET, limpetRound, urchin, whelk } from "./limpet.ts";
import { OUTRIGGER, caneShot, dropMine, swimmer } from "./outrigger.ts";
import { SEMAPHORE, broadside, signal } from "./semaphore.ts";
import { SEXTANT, wander } from "./sextant.ts";
import { SKIPJACK, drifter, skimmer } from "./skipjack.ts";

type Item = readonly [palette: Blueprint["palette"], make: (b: Blueprint) => void, level: 0 | 1];

const ITEMS: Record<string, Item> = {
  fin: [HALYARD, wingSail, 0],
  boat: [HALYARD, fireship, 1],
  shell: [CUTWATER, ramShot, 1],
  hook: [CUTWATER, dragAnchor, 0],
  blade: [CUTWATER, (b) => sword(b, -5), 0],
  bolt: [BOLLARD, breaker, 1],
  missile: [BOLLARD, roamer, 1],
  lob: [BOLLARD, keg, 1],
  wall: [BOLLARD, boom, 0],
  fluke: [KEDGE, flukeShot, 1],
  mine: [KEDGE, buoyMine, 1],
  drone: [KEDGE, barge, 1],
  lens: [FRESNEL, relay, 0],
  needle: [FID, stitch, 1],
  dart: [SEXTANT, wander, 1],
  spear: [HARPOON, dartHead, 1],
  rocket: [HARPOON, skyIron, 1],
  buoy: [FENDER, thrown, 1],
  whelk: [LIMPET, whelk, 1],
  urchin: [LIMPET, urchin, 1],
  barnacle: [LIMPET, limpetRound, 1],
  salvo: [SEMAPHORE, broadside, 1],
  flare: [SEMAPHORE, signal, 1],
  weight: [BALLAST, castLead, 1],
  stone: [SKIPJACK, skimmer, 1],
  lamp: [SKIPJACK, drifter, 1],
  cane: [OUTRIGGER, caneShot, 1],
  torpedo: [OUTRIGGER, swimmer, 1],
  trap: [OUTRIGGER, dropMine, 1],
  grapnel: [CAPSTAN, throwGrapnel, 1],
  claw: [DAVIT, flyingFist, 1],
};

export default function munition(): Blueprint {
  const b = new Blueprint("munition", 1, CUTWATER);
  b.loose = {};
  b.ease = [1, 0.35];
  for (const [name, [palette, make, level]] of Object.entries(ITEMS)) {
    b.joint(name, "root", [0, 0, 0]);
    b.loose[name] = { palette, level };
    make(b);
  }
  return b;
}
