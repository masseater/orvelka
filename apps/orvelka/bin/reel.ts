import { shootReel } from "#/playtest/index.ts";

const [out, width, height, query, from, to, every = "2"] = process.argv.slice(2);
const { URL: base = "http://localhost:5199/", MIX = "0.8,0.55" } = process.env;
if (!out || !width || !height || !query || !from || !to)
  throw new Error(
    "node bin/reel.ts <出力先> <幅> <高さ> <ページの指定> <始めのコマ、または sound> <終わりのコマ> [何コマおき]",
  );
await shootReel({
  out,
  size: [Number(width), Number(height)],
  base,
  query,
  from: from === "sound" ? from : Number(from),
  to: Number(to),
  every: Number(every),
  mix: MIX.split(",").map(Number) as [number, number],
});
