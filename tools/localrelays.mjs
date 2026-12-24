import { WebSocketServer } from "ws";

const REFUSES_OLDER_THAN_S = 60;
const REFUSES_EARLIER_THAN_S = 900;

export class LocalRelays {
  #isClosed = false;
  #clientsByRelay = new Map();

  async listen(count) {
    const servers = await Promise.all(Array.from({ length: count }, () => new Promise((done) => {
      const server = new WebSocketServer({ port: 0, host: "0.0.0.0" }, () => done(server));
    })));
    for (const server of servers) {
      const { port } = server.address();
      server.on("connection", (ws) => this.#accept({
        url: () => String(port), send: (text) => ws.send(text), close: () => ws.close(),
        onMessage: (f) => ws.on("message", (data) => f(String(data))), onClose: (f) => ws.on("close", f),
      }));
    }
    return { urls: servers.map((s) => `ws://localhost:${s.address().port}`), close: () => servers.forEach((s) => s.close()) };
  }

  async standInForPublicRelays(ctx) {
    await ctx.routeWebSocket(/^wss:/, (ws) => this.#accept(ws));
  }

  #accept(ws) {
    if (this.#isClosed) return ws.close();
    const clients = this.#clientsByRelay.get(ws.url()) ?? new Set();
    this.#clientsByRelay.set(ws.url(), clients);
    const client = { ws, subscriptions: new Map() };
    clients.add(client);
    ws.onClose(() => clients.delete(client));
    ws.onMessage((raw) => {
      const [kind, ...rest] = JSON.parse(raw);
      if (kind === "CLOSE") client.subscriptions.delete(rest[0]);
      if (kind === "REQ") {
        const [id, ...filters] = rest;
        client.subscriptions.set(id, filters);
        ws.send(JSON.stringify(["EOSE", id]));
      }
      if (kind !== "EVENT" || this.#isClosed) return;
      const [event] = rest;
      const age = Date.now() / 1000 - event.created_at;
      const refusal = age > REFUSES_OLDER_THAN_S ? "invalid: ephemeral event expired" : age < -REFUSES_EARLIER_THAN_S ? "invalid: created_at too late" : "";
      ws.send(JSON.stringify(["OK", event.id, !refusal, refusal]));
      if (refusal) return;
      const topics = new Set(event.tags.filter(([k]) => k === "x").map(([, topic]) => topic));
      const matches = (f) => (!f.kinds || f.kinds.includes(event.kind)) && (!f["#x"] || f["#x"].some((topic) => topics.has(topic))) && event.created_at >= (f.since ?? 0);
      for (const { ws: to, subscriptions } of clients) for (const [id, filters] of subscriptions) {
        if (filters.some(matches)) to.send(JSON.stringify(["EVENT", id, event]));
      }
    });
  }

  close() {
    this.#isClosed = true;
    for (const clients of this.#clientsByRelay.values()) for (const { ws } of clients) ws.close();
  }
}
