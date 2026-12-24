import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: o } = parseArgs({ options: { cuts: { type: "string" }, score: { type: "string" }, sound: { type: "string" }, out: { type: "string", default: "film.mp4" }, crf: { type: "string", default: "22" }, preset: { type: "string", default: "slower" } } });
const run = (cmd, args, stdio) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", stdio });
  if (r.status) throw new Error(`${cmd} ${r.status} ${r.stderr ?? ""}`);
  return r.stdout;
};
const score = JSON.parse(readFileSync(o.score, "utf8"));
const list = [], starts = [];
let total = 0;
for (const c of score.cuts) {
  const file = resolve(o.cuts, `${c.id}.mkv`), want = Math.round(c.len * score.fps);
  const n = Number(run("ffprobe", ["-v", "error", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", file]).trim().replace(",", ""));
  if (n !== want || Math.round(c.from * score.fps) !== total) throw new Error(`${c.id}: ${n} frames, wanted ${want} from ${Math.round(c.from * score.fps)}, not ${total}`);
  starts.push(Math.max(0, total / score.fps - 0.002).toFixed(4));
  list.push(`file '${file}'`);
  total += n;
}
if (total !== score.total) throw new Error(`${total} frames, wanted ${score.total}`);
const names = join(mkdtempSync(join(tmpdir(), "join-")), "cuts.txt");
writeFileSync(names, list.join("\n"));
run("ffmpeg", [
  ..."-nostdin -y -v error -stats -f concat -safe 0 -r 24 -i".split(" "), names, "-i", o.sound, ..."-map 0:v:0 -map 1:a:0 -c:v libx264 -profile:v high -level 4.1".split(" "),
  "-preset", o.preset, "-crf", o.crf, ..."-tune animation -aq-mode 3 -refs 4 -maxrate 20M -bufsize 40M -pix_fmt yuv420p -r 24 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv".split(" "),
  "-force_key_frames", starts.join(","), ..."-c:a aac -b:a 320k -ar 48000 -movflags +faststart -metadata".split(" "), "title=中の人、急募", o.out,
], "inherit");
console.log(o.out, total, "frames");
