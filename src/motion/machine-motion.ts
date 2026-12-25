import type { Act } from "./action-kit.ts";
import type { Key } from "./keyframes.ts";
import type { Strike } from "./melee-kit.ts";
import type { Style } from "./pose.ts";
import type { Rousing, Shows } from "./show-kit.ts";

type PerMove<T> = Readonly<Record<string, T>>;

export interface MachineMotion {
  style: Style;
  acts: PerMove<Act>;
  refills?: PerMove<readonly Key[]>;
  strikes: PerMove<readonly Strike[]>;
  might?: PerMove<{ strike: Strike }>;
  shows: Shows;
  rouse?: Rousing;
  click: number;
}
