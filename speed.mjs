import { execFileSync } from "node:child_process";
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const [name, site, ...tricks] = process.argv.slice(2);
const { CHANNEL, ARGS = "--enable-unsafe-webgpu,--ignore-gpu-blocklist" } = process.env;
const { chromium } = createRequire("/")("playwright");
const KIND = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const server = createServer((q, r) => {
  const path = join(site, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try {
    const { size } = statSync(path);
    const [, a, b] = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? "") ?? [];
    const [from, to] = [a ? +a : 0, b ? +b : size - 1];
    r.writeHead(a ? 206 : 200, { "content-type": KIND[extname(path)] ?? "application/octet-stream", "content-length": to - from + 1, "accept-ranges": "bytes", ...(a ? { "content-range": `bytes ${from}-${to}/${size}` } : {}) });
    createReadStream(path, { start: from, end: to }).pipe(r);
  } catch {
    r.writeHead(404).end();
  }
});
const sh = (cmd) => {
  try {
    return execFileSync("bash", ["-c", cmd], { encoding: "utf8", timeout: 20_000 }).trim();
  } catch (e) {
    return String(e.message).slice(0, 80);
  }
};
const memory = () => sh(`vm_stat | awk '/free|inactive|wired|occupied|Swapouts|Swapins/{gsub("\\\\.","",$NF); printf "%s %s ", $2, ($0 ~ /Swap/ ? $NF : int($NF*16384/1048576) "MB")}'; sysctl -n vm.swapusage | awk '{print "swap", $6}'`);
const programs = () => sh(`ps -axo rss,pcpu,command | awk '/Chrome/ && !/awk/{k="本体"; if (match($0,/--type=[a-z-]+/)) k=substr($0,RSTART+7,RLENGTH-7); if ($0 ~ /audio/) k="audio"; m[k]+=$1; c[k]+=$2} END{for(k in m) if (m[k]>60000) printf "%s %dMB %d%% ", k, m[k]/1024, c[k]}'; ps -axo pcpu,comm | sort -rn | grep -v Chrome | head -3 | awk '{n=split($2,a,"/"); printf "%s %s%% ", a[n], $1}'`);
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const before = memory();
const browser = await chromium.launch({ channel: CHANNEL, args: ARGS.split(",") });
const page = await browser.newPage({ viewport: { width: 2560, height: 1440 } });
page.on("pageerror", (e) => console.log("例外", String(e).slice(0, 300)));
page.setDefaultTimeout(180_000);
if (tricks.includes("mute")) await page.route(/\.mp3/, (r) => r.abort());
await page.addInitScript(() => {
  const tape = (window.tape = []);
  let last = 0;
  const tick = (now) => {
    if (last) tape.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const row = page.getByText("ケイソク", { exact: true }).first();
for (let k = 0; k < 90 && !(await row.isVisible()); k++) {
  await page.waitForTimeout(2000);
  if (!(await row.isVisible())) await page.keyboard.press("Enter", { delay: 120 });
  await page.waitForTimeout(1500);
}
await row.click();
await page.waitForFunction(() => /1440p.*[1-9]\d?%/.test(document.body.innerText));
if (tricks.length) await page.evaluate((tricks) => {
  const o = window.orvelka;
  const { renderer } = o.shell ?? {};
  const v = o.match?.view;
  if (tricks.includes("noshadow")) v.scene.traverse((x) => x.isLight && (x.castShadow = false));
  if (tricks.includes("bare")) v.fx && (v.fx.group.visible = false);
  void renderer;
}, tricks);
const mid = [];
const watch = setInterval(() => mid.push(`${programs()} / ${memory()}`), 25_000);
const report = await page.waitForFunction(() => window.orvelkaBench, null, { timeout: 1_200_000, polling: 1000 }).then((h) => h.jsonValue());
clearInterval(watch);
const gaps = (await page.evaluate(() => window.tape)).slice(-report.frames - 40, -40);
const blocks = [];
for (let i = 0; i + 200 <= gaps.length; i += 200) blocks.push(Math.round(200_000 / gaps.slice(i, i + 200).reduce((a, b) => a + b, 0)));
const rows = Object.fromEntries(report.rows);
console.log(`■ ${name} ${tricks.join("+")} 平均 ${rows["平均"]} 下位1% ${rows["下位1%"]} GPU ${rows["GPU"]} CPU ${rows["CPU"]} 区間 ${blocks.join(" ")}`);
console.log(`   前 ${before}`);
for (const m of mid.slice(0, 1).concat(mid.slice(-1))) console.log(`   中 ${m}`);
await browser.close();
server.close();
process.exit(0);
