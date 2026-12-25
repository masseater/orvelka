import { crate, crateFine } from "./crate.ts";

export interface Order {
  file: Uint8Array;
  fine: boolean;
}

self.onmessage = ({ data: { file, fine } }: MessageEvent<Order>) =>
  void (fine ? crateFine(file) : crate(file))
    .then(({ sent, transfer }) => self.postMessage(sent, { transfer }))
    .catch(reportError);
