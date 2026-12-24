import { WebSocketServer } from "ws";

const EXPIRED = 60;
const EARLY = 900;

export class Harbor {
  shut = false;
  #lanes = new Map();

  async moor(count) {
    const quays = await Promise.all(Array.from({ length: count }, () => new Promise((done) => {
      const quay = new WebSocketServer({ port: 0, host: "0.0.0.0" }, () => done(quay));
    })));
    for (const quay of quays) {
      const { port } = quay.address();
      quay.on("connection", (ws) => this.#dock({
        url: () => String(port), send: (text) => ws.send(text), close: () => ws.close(),
        onMessage: (f) => ws.on("message", (data) => f(String(data))), onClose: (f) => ws.on("close", f),
      }));
    }
    return { urls: quays.map((q) => `ws://localhost:${q.address().port}`), close: () => quays.forEach((q) => q.close()) };
  }

  async attach(ctx) {
    await ctx.routeWebSocket(/^wss:/, (ws) => this.#dock(ws));
  }

  #dock(ws) {
    if (this.shut) return ws.close();
    const lane = this.#lanes.get(ws.url()) ?? new Set();
    this.#lanes.set(ws.url(), lane);
    const ship = { ws, asks: new Map() };
    lane.add(ship);
    ws.onClose(() => lane.delete(ship));
    ws.onMessage((raw) => {
      const [kind, ...rest] = JSON.parse(raw);
      if (kind === "CLOSE") ship.asks.delete(rest[0]);
      if (kind === "REQ") {
        const [id, ...filters] = rest;
        ship.asks.set(id, filters);
        ws.send(JSON.stringify(["EOSE", id]));
      }
      if (kind !== "EVENT" || this.shut) return;
      const [event] = rest;
      const age = Date.now() / 1000 - event.created_at;
      const refused = age > EXPIRED ? "invalid: ephemeral event expired" : age < -EARLY ? "invalid: created_at too late" : "";
      ws.send(JSON.stringify(["OK", event.id, !refused, refused]));
      if (refused) return;
      const tags = new Set(event.tags.filter(([k]) => k === "x").map(([, v]) => v));
      for (const { ws: to, asks } of lane) for (const [id, filters] of asks) {
        if (filters.some((f) => (!f.kinds || f.kinds.includes(event.kind)) && (!f["#x"] || f["#x"].some((x) => tags.has(x))) && event.created_at >= (f.since ?? 0))) to.send(JSON.stringify(["EVENT", id, event]));
      }
    });
  }

  close() {
    this.shut = true;
    for (const lane of this.#lanes.values()) for (const { ws } of lane) ws.close();
  }
}
