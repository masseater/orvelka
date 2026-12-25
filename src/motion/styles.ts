import { MOTIONS } from "./motions.ts";
import type { Hold, Part, Style } from "./pose.ts";
import type { Scenes } from "./scenes.ts";

const DEPTH: ReadonlySet<string> = new Set(["py", "Lz", "Rz"]);
const longer = (o: Part, k: number): Part =>
  Object.fromEntries(Object.entries(o).map(([c, v]) => [c, DEPTH.has(c) ? v * k : v]));

export const styleOf = (
  id: string,
  bones: readonly { readonly name: string; readonly at: Hold["h"] }[],
): Style => {
  const s = MOTIONS[id]!.style;
  const sum = (...names: string[]): number =>
    bones.reduce((far, b) => (names.includes(b.name) ? far + Math.hypot(...b.at) : far), 0);
  const [tall, long] = [sum("kneeL", "ankleL") / s.leg, sum("elbowL", "wristL") / s.arm];
  const near = ([x, y, z]: Hold["h"]): Hold["h"] => [x * long, y * long, z * long];
  const keel = Object.fromEntries(
    Object.entries(s.wield?.keel ?? {}).map(([k, o]) => [k, { ...o, h: near(o.h) }]),
  );
  return {
    ...s,
    stride: s.stride * tall,
    poses: Object.fromEntries(
      Object.entries(s.poses).map(([k, o]) => [k, longer(o, tall)]),
    ) as Scenes,
    ...(s.grasp === undefined ? {} : { grasp: s.grasp * long }),
    ...(s.wield ? { wield: { ...s.wield, reach: s.wield.reach * long, keel } } : {}),
  };
};
