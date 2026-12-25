import type { AddressInfo } from "node:net";
import type { BrowserContext } from "playwright-core";
import { WebSocketServer } from "ws";

const REFUSES_OLDER_THAN_S = 60;
const REFUSES_EARLIER_THAN_S = 900;

interface Line {
  url(): string;
  send(text: string): void;
  close(): unknown;
  onMessage(hear: (text: string | Buffer) => void): void;
  onClose(end: () => void): void;
}

interface Filter {
  readonly kinds?: readonly number[];
  readonly "#x"?: readonly string[];
  readonly since?: number;
}

interface NostrEvent {
  readonly id: string;
  readonly kind: number;
  readonly created_at: number;
  readonly tags: readonly (readonly string[])[];
}

type Said = ["REQ", string, ...Filter[]] | ["CLOSE", string] | ["EVENT", NostrEvent];

interface Client {
  readonly line: Line;
  readonly subscriptions: Map<string, readonly Filter[]>;
}

const portOf = (server: WebSocketServer): number => (server.address() as AddressInfo).port;

export class LocalRelays {
  #isClosed = false;
  #clientsByRelay = new Map<string, Set<Client>>();

  async listen(count: number): Promise<{ urls: string[]; close: () => void }> {
    const servers = await Promise.all(
      Array.from(
        { length: count },
        () =>
          new Promise<WebSocketServer>((done) => {
            const server: WebSocketServer = new WebSocketServer({ port: 0, host: "0.0.0.0" }, () =>
              done(server),
            );
          }),
      ),
    );
    for (const server of servers) {
      const port = String(portOf(server));
      server.on("connection", (ws) =>
        this.#accept({
          url: () => port,
          send: (text) => ws.send(text),
          close: () => ws.close(),
          onMessage: (hear) => ws.on("message", (data: Buffer) => hear(data.toString())),
          onClose: (end) => ws.on("close", end),
        }),
      );
    }
    return {
      urls: servers.map((s) => `ws://localhost:${portOf(s)}`),
      close: () => servers.forEach((s) => s.close()),
    };
  }

  async standInForPublicRelays(ctx: BrowserContext): Promise<void> {
    await ctx.routeWebSocket(/^wss:/, (ws) => this.#accept(ws));
  }

  #accept(line: Line): void {
    if (this.#isClosed) return void line.close();
    const clients = this.#clientsByRelay.get(line.url()) ?? new Set();
    this.#clientsByRelay.set(line.url(), clients);
    const client: Client = { line, subscriptions: new Map() };
    clients.add(client);
    line.onClose(() => clients.delete(client));
    line.onMessage((raw) => {
      const said = JSON.parse(String(raw)) as Said;
      if (said[0] === "CLOSE") client.subscriptions.delete(said[1]);
      if (said[0] === "REQ") {
        const [, id, ...filters] = said;
        client.subscriptions.set(id, filters);
        line.send(JSON.stringify(["EOSE", id]));
      }
      if (said[0] !== "EVENT" || this.#isClosed) return;
      const [, event] = said;
      const age = Date.now() / 1000 - event.created_at;
      const refusal =
        age > REFUSES_OLDER_THAN_S
          ? "invalid: ephemeral event expired"
          : age < -REFUSES_EARLIER_THAN_S
            ? "invalid: created_at too late"
            : "";
      line.send(JSON.stringify(["OK", event.id, !refusal, refusal]));
      if (refusal) return;
      const topics = new Set(event.tags.filter(([k]) => k === "x").map(([, topic]) => topic));
      const matches = (f: Filter): boolean =>
        (!f.kinds || f.kinds.includes(event.kind)) &&
        (!f["#x"] || f["#x"].some((topic) => topics.has(topic))) &&
        event.created_at >= (f.since ?? 0);
      for (const { line: to, subscriptions } of clients)
        for (const [id, filters] of subscriptions) {
          if (filters.some(matches)) to.send(JSON.stringify(["EVENT", id, event]));
        }
    });
  }

  close(): void {
    this.#isClosed = true;
    for (const clients of this.#clientsByRelay.values())
      for (const { line } of clients) line.close();
  }
}
