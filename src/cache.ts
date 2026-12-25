import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { deserialize, serialize } from "node:v8";

const DIR = new URL("../node_modules/.cache/forge/", import.meta.url).pathname;
mkdirSync(DIR, { recursive: true });
export const VERSION = "11";
export const FINISH = "2";
export const hash = (...parts: string[]): string =>
  createHash("sha1")
    .update([parts[0] === "carve" ? VERSION : `${VERSION}.${FINISH}`, ...parts].join("\u0000"))
    .digest("hex");
export async function kept<T>(key: string, make: () => T | Promise<T>): Promise<T> {
  const file = `${DIR}${key}`;
  if (existsSync(file)) return deserialize(readFileSync(file)) as T;
  const v = await make();
  const temp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
  writeFileSync(temp, serialize(v));
  renameSync(temp, file);
  return v;
}
