import { drawShareCard } from "#/playtest/index.ts";

const [out = "public/card.jpg", ...lines] = process.argv.slice(2);
await drawShareCard(
  out,
  lines.length ? lines : ["2対2の3D対戦アクション", "2 ON 2 3D ARENA ACTION"],
);
