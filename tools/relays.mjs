import { realpathSync } from "node:fs";
import { setTimeout as rest } from "node:timers/promises";
import { defaultRelayUrls } from "@trystero-p2p/nostr";
import { RELAYS } from "../src/net/relays.ts";

const { createEvent, createSigner, subscribeSince, topicToKind } = await import(`${realpathSync(`${import.meta.dirname}/../node_modules/@trystero-p2p/nostr`)}/dist/protocol.mjs`);
const urls = [...new Set([...RELAYS, ...defaultRelayUrls])];
const LIMIT = 10000;
const RUSH = [...Array(12).fill(400), 3000, 3000, 3000, 9000];
const QUIET = 75000;

const within = (ms, why, f) => Promise.race([new Promise(f), rest(ms).then(() => Promise.reject(new Error(why)))]);

async function dock(url) {
  const from = performance.now();
  const socket = new WebSocket(url);
  const line = { socket, heard: [], hear: () => undefined };
  socket.onmessage = ({ data }) => {
    const said = JSON.parse(data);
    line.heard.push([performance.now(), said]);
    line.hear(said);
  };
  await within(LIMIT, "開かない", (done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(new Error("開かない"));
  });
  return Object.assign(line, { ms: performance.now() - from });
}

async function probe(url) {
  const lines = [];
  try {
    const [ear, mouth] = await Promise.all([dock(url), dock(url)]);
    lines.push(ear, mouth);
    const topic = crypto.randomUUID();
    const signer = createSigner();
    await within(LIMIT, "購読に返事がない", (done, fail) => {
      ear.hear = ([kind, , why]) => (kind === "EOSE" ? done() : kind === "CLOSED" && fail(new Error(why)));
      ear.socket.send(JSON.stringify(["REQ", "probe", { kinds: [topicToKind(topic)], since: subscribeSince(), "#x": [topic] }]));
    });
    const sent = new Map();
    const say = async (size) => {
      const event = await createEvent(topic, crypto.randomUUID().padEnd(size, "x"), signer);
      sent.set(JSON.parse(event)[1].id, performance.now());
      mouth.socket.send(event);
    };
    const got = () => new Map(ear.heard.flatMap(([at, [kind, , event]]) => (kind === "EVENT" && sent.has(event.id) ? [[event.id, at - sent.get(event.id)]] : [])));
    for (const size of RUSH) await say(size);
    for (let k = 0; k < 50 && got().size < RUSH.length; k++) await rest(100);
    const rush = [...got().values()].sort((a, b) => a - b);
    await rest(QUIET);
    const open = [ear, mouth].every((l) => l.socket.readyState === WebSocket.OPEN);
    if (open) await say(400);
    await rest(2000);
    const why = [...new Set(mouth.heard.flatMap(([, [kind, a, ok, text]]) => (kind === "NOTICE" ? [a] : kind === "OK" && !ok ? [text] : [])))];
    return { url, open: Math.round(ear.ms), got: rush.length, ms: Math.round(rush[rush.length >> 1] ?? Number.NaN), last: Math.round(rush.at(-1) ?? Number.NaN), kept: got().size > rush.length, why: why.join(" / ").slice(0, 120) };
  } catch (e) {
    return { url, open: 0, got: 0, ms: Number.NaN, last: Number.NaN, kept: false, why: String(e.message ?? e).slice(0, 120) };
  } finally {
    for (const l of lines) l.socket.close();
  }
}

const all = (await Promise.all(urls.map(probe))).sort((a, b) => b.got - a.got || a.ms - b.ms);
for (const r of all) console.log(`${RELAYS.includes(r.url) ? "使用" : "　　"} ${r.url.padEnd(38)} 開く${String(r.open).padStart(5)}ms  届いた ${String(r.got).padStart(2)}/${RUSH.length}  中央${String(r.ms).padStart(5)}ms  最大${String(r.last).padStart(5)}ms  ${r.kept ? "75秒後も届く" : "75秒後は届かない"}  ${r.why}`);
const sound = all.filter((r) => RELAYS.includes(r.url) && r.got === RUSH.length && r.kept).length;
console.log(`${sound * 2 > RELAYS.length ? "OK" : "NG"} 使っている${RELAYS.length}か所のうち${sound}か所が届く`);
process.exit(sound * 2 > RELAYS.length ? 0 : 1);
