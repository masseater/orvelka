import { runnerImport } from "vite";

const [{ rerun }, { hashWorld }] = await Promise.all(["app/rerun", "sim/world"].map(async (f) => (await runnerImport(`${import.meta.dirname}/../src/${f}.ts`)).module));

export function differs(log) {
  let end;
  for (const w of rerun(log)) end = w;
  return hashWorld(end) !== log.hash;
}
