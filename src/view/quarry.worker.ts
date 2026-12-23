import { STAGES } from "../sim/stage.ts";
import { buffers, cut, pack } from "./slabs.ts";

self.onmessage = ({ data }: MessageEvent<string>) => {
  const s = pack(cut(STAGES.find((x) => x.id === data)!));
  self.postMessage(s, { transfer: buffers(s) });
};
