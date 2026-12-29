import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { CARDS } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";

const MUZZLES: Record<string, string[]> = {
  "halyard.main": ["gun"],
  "halyard.main.sail": ["gun"],
  "halyard.spshot": ["gun"],
  "halyard.cs": ["gun"],
  "halyard.super": ["gun"],
  "cutwater.main": ["palm"],
  "cutwater.sub": ["palm"],
  "cutwater.cs": ["palm"],
  "bollard.main": ["cannonL", "cannonR"],
  "bollard.super": ["cannonL", "cannonR"],
  "bollard.cs": ["cannonL", "cannonR"],
  "bollard.sub": ["podL", "podR"],
  "bollard.spshot": ["cannonL", "cannonR"],
  "bollard.spshot.side": ["mortar"],
  "bollard.spshot.back": ["mortar"],
  "bollard.brace": ["cannonL", "cannonR"],
  "kedge.main.a": ["gun"],
  "kedge.main.b": ["gunLong"],
  "kedge.sub.b": ["gunLong"],
  "kedge.sub.a": ["packL", "packR"],
  "fresnel.main": ["gun"],
  "fresnel.spshot": ["gun"],
  "fresnel.cs": ["gun"],
  "fresnel.super": ["lens"],
  "fid.main": ["palm"],
  "fid.sub": ["palm"],
  "fid.spshot": ["packL", "packR"],
  "fid.cs": ["blade"],
  "sextant.main": ["gun"],
  "sextant.spshot": ["gun"],
  "sextant.cs": ["gun"],
  "sextant.sub": ["packL", "packR"],
  "sextant.super": ["packL", "packR"],
  "harpoon.main.a": ["palm"],
  "harpoon.main.b": ["hand"],
  "harpoon.spshot": ["blade"],
  "harpoon.cs": ["lance1", "lance2", "lance3", "lance4", "lance5"],
  "fender.main": ["palm"],
  "fender.super": ["palm", "fistR"],
  "fender.sub": ["palm", "fistR"],
  "foghorn.main": ["gun"],
  "foghorn.spshot": ["bugle"],
  "foghorn.cs": ["bugle"],
  "foghorn.super": ["bugle"],
  "limpet.main": ["gunR", "gunL"],
  "limpet.mouth": ["mouth"],
  "limpet.spshot": ["top"],
  "limpet.sub": ["packL", "packR"],
  "semaphore.main": ["gun"],
  "semaphore.spshot": ["palm"],
  "ballast.main": ["gunR", "gunL"],
  "ballast.sub": ["gunR", "gunL"],
  "ballast.fly.main": ["gunR", "gunL"],
  "skipjack.main": ["lamp"],
  "skipjack.cs": ["lamp"],
  "skipjack.spshot.side": ["lamp"],
  "skipjack.fly.main": ["lamp"],
  "outrigger.main": ["gunR", "gunL"],
  "outrigger.main.away": ["chest"],
  "outrigger.spshot": ["gunR", "gunL"],
  "outrigger.spmelee": ["gunR", "gunL"],
  "outrigger.sub": ["tubeR", "tubeL"],
  "outrigger.spshot.fore": ["gunR", "gunL"],
  "outrigger.cs": ["gunR", "gunL"],
  "outrigger.super": ["gunR", "gunL", "chest"],
  "outrigger.fly.main": ["gunR", "gunL"],
  "outrigger.fly.sub": ["tubeR", "tubeL"],
  "davit.main": ["clawR", "clawL"],
  "davit.sub": ["clawR", "clawL"],
  "davit.spshot": ["clawR", "clawL"],
  "davit.spshot.back": ["clawR"],
  "davit.cs": ["clawL", "clawR", "palmL", "palmR"],
  "davit.shot": ["clawR", "clawL"],
  "capstan.main": ["gun"],
  "capstan.cs": ["gun"],
  "capstan.super": ["gun"],
  "capstan.fly.main": ["gun"],
  "capstan.spshot": ["@grapple"],
};

export const holed = (a: Actor, name: string): boolean =>
  name.startsWith("@") || !!a.rig.model.muzzles[name];

export const muzzlesOf = (source: string): readonly string[] | undefined => {
  for (let id = source; id.includes("."); id = id.slice(0, id.lastIndexOf(".")))
    if (MUZZLES[id]) return MUZZLES[id];
  return MUZZLES[CARDS.get(source)?.base ?? ""];
};

export function holes(a: Actor, id: string): V[] {
  const names = (muzzlesOf(id) ?? []).filter((q) => holed(a, q));
  return names.length ? names.map((q) => xyz(a.point(q))) : [xyz(a.point("@chest"))];
}

export function breeches(w: World, f: Fighter, a: Actor, id: string): { at: V; way: V }[] {
  a.place(w, f, 1);
  return (muzzlesOf(id) ?? ["gun"]).map((name) => {
    const root = a.point(`@${a.rig.model.muzzles[name]!.bone}`);
    return { at: xyz(root), way: xyz(a.point(name).sub(root).normalize()) };
  });
}
