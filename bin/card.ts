import { drawShareCard } from "#/playtest/index.ts";

const [out = "public/card.jpg", line = "2対2の3D対戦アクション"] = process.argv.slice(2);
await drawShareCard(out, line);
