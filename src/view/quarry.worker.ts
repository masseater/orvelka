import { STAGES } from "../sim/stage.ts";
import type { Wanted } from "./quarry.ts";
import { openRock } from "./rockfile.ts";
import { type Slabs, buffers, cut, slabsOf } from "./slabs.ts";

async function rockOf({ id, file }: Wanted): Promise<Slabs> {
  const stage = STAGES.find((s) => s.id === id)!;
  try {
    if (file) return await openRock(stage, file);
  } catch (e) {
    console.warn(e);
  }
  return slabsOf(cut(stage));
}

self.onmessage = ({ data }: MessageEvent<Wanted>) => void rockOf(data).then((s) => self.postMessage(s, { transfer: buffers(s) })).catch(reportError);
