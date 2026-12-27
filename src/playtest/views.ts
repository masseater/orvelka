import { mkdirSync, writeFileSync } from "node:fs";
import { bytesOf } from "#/base64.ts";
import { MACHINES } from "#/tuning/index.ts";
import { runGallery } from "./gallery.ts";

export async function drawViews(asked: readonly string[], out: string): Promise<void> {
  const known = [...MACHINES].sort((a, b) => b.cost - a.cost).map((m) => m.id);
  const strange = asked.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const items = asked.length ? asked : known;
  const saved = new Map<string, string>();
  mkdirSync(out, { recursive: true });
  await runGallery({
    mode: "views",
    items,
    pages: Number(process.env.PAGES ?? 2),
    onPicture: (name, { file }) => {
      const picture = bytesOf(file);
      writeFileSync(`${out}${name}.webp`, picture);
      saved.set(name, file);
      console.log(name, `${Math.round(picture.length / 1000)} KB`);
    },
    after: async (page) => {
      if (items.length <= 1) return;
      const ordered = items.map((id) => {
        const spec = MACHINES.find((m) => m.id === id)!;
        return { label: `${spec.name}  ${spec.cost}`, file: saved.get(id)! };
      });
      const merged = await page.evaluate((list) => window.benchMerge!(list), ordered);
      const picture = bytesOf(merged);
      writeFileSync(`${out}all.webp`, picture);
      console.log("all", `${Math.round(picture.length / 1000)} KB`);
    },
  });
}
