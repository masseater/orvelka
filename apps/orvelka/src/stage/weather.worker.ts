import { parted } from "./parted.ts";

self.onmessage = ({ data }: MessageEvent<Blob>) =>
  void parted(data)
    .then((both) => self.postMessage(both, { transfer: [both.buffer] }))
    .catch(reportError);
