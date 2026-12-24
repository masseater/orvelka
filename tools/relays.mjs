import { realpathSync } from "node:fs";
import { setTimeout as rest } from "node:timers/promises";
import { defaultRelayUrls } from "@trystero-p2p/nostr";
import { RELAYS } from "../src/net/relays.ts";

const { createEvent, createSigner, subscribeSince, topicToKind } = await import(`${realpathSync(`${import.meta.dirname}/../node_modules/@trystero-p2p/nostr`)}/dist/protocol.mjs`);
const urls = [...new Set([...RELAYS, ...defaultRelayUrls])];
const ANSWERS_WITHIN_MS = 10000;
const SIZES_SENT_WHILE_CONNECTING = [...Array(12).fill(400), 3000, 3000, 3000, 9000];
const QUIET_IN_ROOM_MS = 75000;

const within = (ms, why, f) => Promise.race([new Promise(f), rest(ms).then(() => Promise.reject(new Error(why)))]);

async function connect(url) {
  const from = performance.now();
  const socket = new WebSocket(url);
  const client = { socket, received: [], onReceive: () => undefined };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    client.received.push([performance.now(), message]);
    client.onReceive(message);
  };
  await within(ANSWERS_WITHIN_MS, "開かない", (done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(new Error("開かない"));
  });
  return Object.assign(client, { openedInMs: performance.now() - from });
}

async function measure(url) {
  const clients = [];
  try {
    const [receiver, sender] = await Promise.all([connect(url), connect(url)]);
    clients.push(receiver, sender);
    const topic = crypto.randomUUID();
    const signer = createSigner();
    await within(ANSWERS_WITHIN_MS, "購読に返事がない", (done, fail) => {
      receiver.onReceive = ([kind, , why]) => (kind === "EOSE" ? done() : kind === "CLOSED" && fail(new Error(why)));
      receiver.socket.send(JSON.stringify(["REQ", "probe", { kinds: [topicToKind(topic)], since: subscribeSince(), "#x": [topic] }]));
    });
    const sentAt = new Map();
    const send = async (size) => {
      const event = await createEvent(topic, crypto.randomUUID().padEnd(size, "x"), signer);
      sentAt.set(JSON.parse(event)[1].id, performance.now());
      sender.socket.send(event);
    };
    const delays = () => new Map(receiver.received.flatMap(([at, [kind, , event]]) => (kind === "EVENT" && sentAt.has(event.id) ? [[event.id, at - sentAt.get(event.id)]] : [])));
    for (const size of SIZES_SENT_WHILE_CONNECTING) await send(size);
    for (let k = 0; k < 50 && delays().size < SIZES_SENT_WHILE_CONNECTING.length; k++) await rest(100);
    const whileConnecting = [...delays().values()].sort((a, b) => a - b);
    await rest(QUIET_IN_ROOM_MS);
    if ([receiver, sender].every(({ socket }) => socket.readyState === WebSocket.OPEN)) await send(400);
    await rest(2000);
    const refusals = new Set(sender.received.flatMap(([, [kind, a, ok, text]]) => (kind === "NOTICE" ? [a] : kind === "OK" && !ok ? [text] : [])));
    return { url, openedInMs: Math.round(receiver.openedInMs), arrived: whileConnecting.length, medianMs: Math.round(whileConnecting[whileConnecting.length >> 1] ?? Number.NaN), slowestMs: Math.round(whileConnecting.at(-1) ?? Number.NaN), arrivesAfterQuiet: delays().size > whileConnecting.length, trouble: [...refusals].join(" / ").slice(0, 120) };
  } catch (e) {
    return { url, openedInMs: 0, arrived: 0, medianMs: Number.NaN, slowestMs: Number.NaN, arrivesAfterQuiet: false, trouble: String(e.message ?? e).slice(0, 120) };
  } finally {
    for (const { socket } of clients) socket.close();
  }
}

const all = (await Promise.all(urls.map(measure))).sort((a, b) => b.arrived - a.arrived || a.medianMs - b.medianMs);
const inUse = ({ url }) => RELAYS.includes(url);
for (const r of all) console.log(`${inUse(r) ? "使用" : "　　"} ${r.url.padEnd(38)} 開く${String(r.openedInMs).padStart(5)}ms  届いた ${String(r.arrived).padStart(2)}/${SIZES_SENT_WHILE_CONNECTING.length}  中央${String(r.medianMs).padStart(5)}ms  最大${String(r.slowestMs).padStart(5)}ms  ${r.arrivesAfterQuiet ? "75秒後も届く" : "75秒後は届かない"}  ${r.trouble}`);
const working = all.filter((r) => inUse(r) && r.arrived === SIZES_SENT_WHILE_CONNECTING.length && r.arrivesAfterQuiet).length;
const enough = working * 2 > RELAYS.length;
console.log(`${enough ? "OK" : "NG"} 使っている${RELAYS.length}か所のうち${working}か所が届く`);
process.exit(enough ? 0 : 1);
