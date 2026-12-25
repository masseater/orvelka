import { recordBout } from "#/playtest/index.ts";

const [out, machines, stage = "0", seed = "7", frames = "5400"] = process.argv.slice(2);
const { URL: base = "http://localhost:5199/", DROP = "", MIX = "0.8,0.55" } = process.env;
if (!out || !machines)
  throw new Error(
    "node bin/bout.ts <出力先> <機体の番号4つ> <ステージ> <種> <コマ数>。DROP=land,stomp で音を抜き、MIX=0.8,0 で曲を消す。開発サーバーを URL に書く",
  );
const [sfx, music] = MIX.split(",").map(Number) as [number, number];
await recordBout({
  out,
  crew: machines.split(",").map(Number),
  stage: Number(stage),
  seed: Number(seed),
  frames: Number(frames),
  base,
  drop: DROP.split(",").filter(Boolean),
  sfx,
  music,
});
