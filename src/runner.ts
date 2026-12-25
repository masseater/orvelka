import { runnerImport, type Plugin } from "vite-plus";

const UNKNOWN = "0";
const NO_STYLE = "\0no-style";
const kept = new Map<string, Promise<unknown>>();
const withoutStyles: Plugin = {
  name: "without-styles",
  enforce: "pre",
  resolveId: (id) => (id.endsWith(".css") ? NO_STYLE : null),
  load: (id) => (id === NO_STYLE ? "" : null),
};

export function throughVite<T>(file: string): Promise<T> {
  const had =
    kept.get(file) ??
    runnerImport<T>(file, {
      define: { __REV__: UNKNOWN, __ROOM_REV__: UNKNOWN },
      plugins: [withoutStyles],
    }).then((r) => r.module);
  kept.set(file, had);
  return had as Promise<T>;
}
