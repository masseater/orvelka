import { crate, crateFine } from "./crate.ts";
import type { Order } from "./hull.ts";

self.onmessage = ({ data: { file, fine } }: MessageEvent<Order>) => void (fine ? crateFine(file) : crate(file)).then(({ sent, transfer }) => self.postMessage(sent, { transfer })).catch(reportError);
