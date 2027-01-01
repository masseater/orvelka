import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { bytesOf } from "#/base64.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { runGallery } from "./gallery.ts";

const PAGES = 2;
const BROWS = new URL("../faces/brows.json", import.meta.url);

export async function drawFaces(asked: readonly string[], out: string): Promise<void> {
  const machines = MACHINES.map((m) => m.id);
  const known = [...machines, ...STAGES.map((_, i) => `stage${i}`)];
  const strange = asked.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const items = (asked.length ? asked : known).flatMap((name) =>
    machines.includes(name) ? [name, `${name}.turned`, `${name}.bust`] : [name],
  );
  const brows = JSON.parse(readFileSync(BROWS, "utf8")) as Record<string, readonly number[]>;
  mkdirSync(out, { recursive: true });
  await runGallery({
    mode: "portrait",
    items,
    pages: PAGES,
    onPicture: (name, { file, brow }) => {
      const picture = bytesOf(file);
      writeFileSync(`${out}${name}.webp`, picture);
      if (machines.includes(name) && brow)
        brows[name] = brow.map((part) => Math.round(part * 1000) / 1000);
      console.log(name, `${Math.round(picture.length / 1000)} KB`);
    },
  });
  writeFileSync(BROWS, `${JSON.stringify(brows, null, 2)}\n`);
}
