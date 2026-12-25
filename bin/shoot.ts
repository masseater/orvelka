import { shootBench } from "#/playtest/index.ts";

const [out, width, height, ratio, ...items] = process.argv.slice(2);
if (!out || !width || !height || !ratio)
  throw new Error("node bin/shoot.ts <出力先> <幅> <高さ> <画素の比> <名前@bench.html の指定>...");
await shootBench({
  out,
  width: Number(width),
  height: Number(height),
  ratio: Number(ratio),
  items,
  pages: Number(process.env.PAGES ?? 2),
});
process.exit();
