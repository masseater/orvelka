import { execFileSync, spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";

const engines = createRequire("/")("playwright");
const PAGE = "https://masseater.github.io/orvelka/";
const HOSTS = "127.0.0.1 localhost\n";
for (const h of ["a", "b"]) {
  mkdirSync(`/etc/netns/sixp${h}`, { recursive: true });
  writeFileSync(`/etc/netns/sixp${h}/hosts`, HOSTS);
  writeFileSync(`/etc/netns/sixp${h}/resolv.conf`, "nameserver 203.0.113.99\n");
  writeFileSync(`/etc/netns/sixp${h}/nsswitch.conf`, "hosts: files dns\n");
}

async function moor(name, home) {
  const run = `${mkdtempSync(`${tmpdir()}/ship`)}/run`;
  const binary = name === "chromium" ? "/opt/google/chrome/chrome" : engines[name].executablePath();
  writeFileSync(run, `#!/bin/sh\nexec ip netns exec sixp${home} ${binary} "$@"\n`);
  chmodSync(run, 0o755);
  const browser = await engines[name].launch({ executablePath: run, args: name === "chromium" ? ["--no-sandbox"] : [] });
  const page = await browser.newPage();
  await page.route("**/*", (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(PAGE);
  return { browser, page };
}

const start = (page) => page.evaluate(() => {
  const line = window.line = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.test:3478" }] });
  const lane = line.createDataChannel("x", { negotiated: true, id: 1 });
  window.opened = new Promise((done) => (lane.onopen = () => done(performance.now())));
  window.settle = () => new Promise((done) => {
    const see = () => line.iceGatheringState === "complete" && done(line.localDescription.sdp);
    line.onicegatheringstatechange = see;
    see();
    setTimeout(() => done(line.localDescription.sdp), 8000);
  });
});
const kinds = (sdp) => sdp.split("\r\n").filter((l) => l.startsWith("a=candidate:")).map((l) => l.split(" ")).map((f) => `${f[2]} ${f[7]} ${f[4]} ${f[5]}`);

for (const [net, ships] of [["v6", ["chromium", "chromium"]], ["v6", ["chromium", "firefox"]], ["v6", ["firefox", "firefox"]], ["v4", ["chromium", "chromium"]]]) {
  execFileSync("bash", [`${import.meta.dirname}/up.sh`, net], { stdio: "inherit" });
  const stun = spawn("ip", ["netns", "exec", "sixnet", "python3", `${import.meta.dirname}/stun.py`], { stdio: ["ignore", "inherit", "inherit"] });
  const names = spawn("ip", ["netns", "exec", "sixnet", "python3", `${import.meta.dirname}/names.py`], { stdio: ["ignore", "inherit", "inherit"] });
  await new Promise((done) => setTimeout(done, 1000));
  execFileSync("ip", ["netns", "exec", "sixpa", "python3", `${import.meta.dirname}/ask.py`], { stdio: "inherit" });
  const [a, b] = await Promise.all([moor(ships[0], "a"), moor(ships[1], "b")]);
  await Promise.all([start(a.page), start(b.page)]);
  const offer = await a.page.evaluate(async () => {
    await window.line.setLocalDescription();
    return window.settle();
  });
  const answer = await b.page.evaluate(async (sdp) => {
    await window.line.setRemoteDescription({ type: "offer", sdp });
    await window.line.setLocalDescription();
    return window.settle();
  }, offer);
  const took = await a.page.evaluate(async (sdp) => {
    const from = performance.now();
    await window.line.setRemoteDescription({ type: "answer", sdp });
    return Promise.race([window.opened.then((at) => Math.round(at - from)), new Promise((done) => setTimeout(() => done(null), 25000))]);
  }, answer);
  const pair = took === null ? "" : await a.page.evaluate(async () => {
    const stats = new Map(await window.line.getStats());
    const best = [...stats.values()].find((s) => s.type === "candidate-pair" && (s.nominated || s.selected) && s.state === "succeeded");
    return [best?.localCandidateId, best?.remoteCandidateId].map((id) => stats.get(id)).map((c) => `${c?.candidateType} ${c?.address ?? c?.ip}`).join(" - ");
  });
  console.log(`## ${net === "v6" ? "IPv6 あり" : "IPv4 だけ"} ${ships.join(" と ")}: ${took === null ? "つながらない" : `${took}ms でつながった（${pair}）`}`);
  console.log("  出した候補", kinds(offer).join(" | "), "//", kinds(answer).join(" | "));
  await Promise.all([a.browser.close(), b.browser.close()]);
  stun.kill();
  names.kill();
}
