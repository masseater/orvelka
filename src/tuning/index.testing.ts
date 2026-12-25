import { vi } from "vite-plus/test";
import type { MachineSpec } from "./moves.ts";

export function enlist(machine: MachineSpec): void {
  vi.resetModules();
  vi.doMock("./machines/capstan/index.ts", () => ({ capstan: machine }));
}
