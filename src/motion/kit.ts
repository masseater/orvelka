import type { Body } from "./body.ts";
import type { Reacher } from "./lead.ts";
import type { Pose, Style } from "./pose.ts";
import type { MechRig } from "./rig.ts";

export interface Kit {
  rig: MechRig;
  style: Style;
  body: Body;
  grown: Reacher | null;
  p: Pose;
}
