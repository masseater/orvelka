import { runnerImport } from "vite-plus";

const UNKNOWN = "0";
const kept = new Map<string, Promise<unknown>>();

export function throughVite<T>(file: string): Promise<T> {
  const had = kept.get(file) ?? runnerImport<T>(file, { define: { __REV__: UNKNOWN, __ROOM_REV__: UNKNOWN } }).then((r) => r.module);
  kept.set(file, had);
  return had as Promise<T>;
}
