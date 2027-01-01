import { realpathSync } from "node:fs";
import { setTimeout as rest } from "node:timers/promises";
import { defaultRelayUrls } from "@trystero-p2p/nostr";
import { RELAYS } from "#/net/index.ts";

interface Protocol {
  createSigner: () => unknown;
  createEvent: (topic: string, content: string, signer: unknown) => Promise<string>;
  topicToKind: (topic: string) => number;
  subscribeSince: () => number;
}

type Reply =
  | ["EOSE" | "CLOSED", string, string]
  | ["EVENT", string, { id: string }]
  | ["OK", string, boolean, string]
  | ["NOTICE", string];

interface Client {
  socket: WebSocket;
  received: [at: number, reply: Reply][];
  onReceive: (reply: Reply) => void;
  openedInMs: number;
}

const { createEvent, createSigner, subscribeSince, topicToKind } = (await import(
  `${realpathSync(`${import.meta.dirname}/../../node_modules/@trystero-p2p/nostr`)}/dist/protocol.mjs`
)) as Protocol;
const ANSWERS_WITHIN_MS = 10000;
const SIZES_SENT_WHILE_CONNECTING = [...Array<number>(12).fill(400), 3000, 3000, 3000, 9000];
const QUIET_IN_ROOM_MS = 75000;

const within = (
  ms: number,
  why: string,
  f: (done: () => void, fail: (e: Error) => void) => void,
): Promise<void> =>
  Promise.race([new Promise<void>(f), rest(ms).then(() => Promise.reject(new Error(why)))]);

async function connect(url: string): Promise<Client> {
  const from = performance.now();
  const socket = new WebSocket(url);
  const client: Client = { socket, received: [], onReceive: () => undefined, openedInMs: 0 };
  socket.onmessage = ({ data }) => {
    const reply = JSON.parse(String(data)) as Reply;
    client.received.push([performance.now(), reply]);
    client.onReceive(reply);
  };
  await within(ANSWERS_WITHIN_MS, "開かない", (done, fail) => {
    socket.onopen = () => done();
    socket.onerror = () => fail(new Error("開かない"));
  });
  client.openedInMs = performance.now() - from;
  return client;
}

async function measure(url: string) {
  const clients: Client[] = [];
  try {
    const [receiver, sender] = await Promise.all([connect(url), connect(url)]);
    clients.push(receiver, sender);
    const topic = crypto.randomUUID();
    const signer = createSigner();
    await within(ANSWERS_WITHIN_MS, "購読に返事がない", (done, fail) => {
      receiver.onReceive = (reply) => {
        if (reply[0] === "EOSE") done();
        else if (reply[0] === "CLOSED") fail(new Error(reply[2]));
      };
      receiver.socket.send(
        JSON.stringify([
          "REQ",
          "probe",
          { kinds: [topicToKind(topic)], since: subscribeSince(), "#x": [topic] },
        ]),
      );
    });
    const sentAt = new Map<string, number>();
    const send = async (size: number): Promise<void> => {
      const event = await createEvent(topic, crypto.randomUUID().padEnd(size, "x"), signer);
      sentAt.set((JSON.parse(event) as [string, { id: string }])[1].id, performance.now());
      sender.socket.send(event);
    };
    const delays = (): Map<string, number> =>
      new Map(
        receiver.received.flatMap(([at, reply]) => {
          const sent = reply[0] === "EVENT" ? sentAt.get(reply[2].id) : undefined;
          return sent === undefined ? [] : [[(reply[2] as { id: string }).id, at - sent] as const];
        }),
      );
    for (const size of SIZES_SENT_WHILE_CONNECTING) await send(size);
    for (let k = 0; k < 50 && delays().size < SIZES_SENT_WHILE_CONNECTING.length; k++)
      await rest(100);
    const whileConnecting = [...delays().values()].sort((a, b) => a - b);
    await rest(QUIET_IN_ROOM_MS);
    if ([receiver, sender].every(({ socket }) => socket.readyState === WebSocket.OPEN))
      await send(400);
    await rest(2000);
    const refusals = new Set(
      sender.received.flatMap(([, reply]) =>
        reply[0] === "NOTICE" ? [reply[1]] : reply[0] === "OK" && !reply[2] ? [reply[3]] : [],
      ),
    );
    return {
      url,
      openedInMs: Math.round(receiver.openedInMs),
      arrived: whileConnecting.length,
      medianMs: Math.round(whileConnecting[whileConnecting.length >> 1] ?? Number.NaN),
      slowestMs: Math.round(whileConnecting.at(-1) ?? Number.NaN),
      arrivesAfterQuiet: delays().size > whileConnecting.length,
      trouble: [...refusals].join(" / ").slice(0, 120),
    };
  } catch (e) {
    return {
      url,
      openedInMs: 0,
      arrived: 0,
      medianMs: Number.NaN,
      slowestMs: Number.NaN,
      arrivesAfterQuiet: false,
      trouble: (e instanceof Error ? e.message : String(e)).slice(0, 120),
    };
  } finally {
    for (const { socket } of clients) socket.close();
  }
}

export async function checkRelays(): Promise<boolean> {
  const all = (await Promise.all([...new Set([...RELAYS, ...defaultRelayUrls])].map(measure))).sort(
    (a, b) => b.arrived - a.arrived || a.medianMs - b.medianMs,
  );
  const inUse = ({ url }: { url: string }): boolean => RELAYS.includes(url);
  for (const r of all)
    console.log(
      `${inUse(r) ? "使用" : "　　"} ${r.url.padEnd(38)} 開く${String(r.openedInMs).padStart(5)}ms  届いた ${String(r.arrived).padStart(2)}/${SIZES_SENT_WHILE_CONNECTING.length}  中央${String(r.medianMs).padStart(5)}ms  最大${String(r.slowestMs).padStart(5)}ms  ${r.arrivesAfterQuiet ? "75秒後も届く" : "75秒後は届かない"}  ${r.trouble}`,
    );
  const working = all.filter(
    (r) => inUse(r) && r.arrived === SIZES_SENT_WHILE_CONNECTING.length && r.arrivesAfterQuiet,
  ).length;
  const enough = working * 2 > RELAYS.length;
  console.log(`${enough ? "OK" : "NG"} 使っている${RELAYS.length}か所のうち${working}か所が届く`);
  return enough;
}
