export class Harbor {
  shut = false;
  #lanes = new Map();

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
      ws.send(JSON.stringify(["OK", event.id, true, ""]));
      const tags = new Set(event.tags.filter(([k]) => k === "x").map(([, v]) => v));
      for (const { ws: to, asks } of lane) for (const [id, filters] of asks) {
        if (filters.some((f) => (!f.kinds || f.kinds.includes(event.kind)) && (!f["#x"] || f["#x"].some((x) => tags.has(x))))) to.send(JSON.stringify(["EVENT", id, event]));
      }
    });
  }

  close() {
    this.shut = true;
    for (const lane of this.#lanes.values()) for (const { ws } of lane) ws.close();
  }

  open() {
    this.shut = false;
  }
}
