import { panel } from "./guns.ts";

export default { ...panel, stage: () => import("./stage.ts") };
