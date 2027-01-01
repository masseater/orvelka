import { STAGES } from "#/tuning/index.ts";
import { openRock } from "./rockfile.ts";
import { buffers, cut, slabsOf, type Slabs } from "./slabs.ts";

export interface Wanted {
  id: string;
  file: Uint8Array | null;
}

async function rockOf({ id, file }: Wanted): Promise<Slabs> {
  const stage = STAGES.find((s) => s.id === id)!;
  try {
    if (file) return await openRock(stage, file);
  } catch (e) {
    console.warn(e);
  }
  return slabsOf(cut(stage));
}

self.onmessage = ({ data }: MessageEvent<Wanted>) =>
  void rockOf(data)
    .then((s) => self.postMessage(s, { transfer: buffers(s) }))
    .catch(reportError);
