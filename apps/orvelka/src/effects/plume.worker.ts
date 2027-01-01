import { unroll } from "./unroll.ts";

self.onmessage = ({ data }: MessageEvent<Blob[]>) =>
  void unroll(data)
    .then((sent) => self.postMessage(sent, { transfer: sent.flat().map((a) => a.buffer) }))
    .catch(reportError);
