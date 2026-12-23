const LOOK = 500;
const STALL = 2000;
const ANSWER = 4000;
const SLOWER = 1.25;
const SILENCE = 130000;

type Relays = Pick<typeof import("@trystero-p2p/nostr"), "getRelaySockets" | "setRelayConnectivity">;

export class Beacons {
  private readonly relays: Relays;
  private readonly known = new WeakSet<WebSocket>();
  private heard = Number.NEGATIVE_INFINITY;
  private asked = performance.now();
  private looked = this.asked;
  private patience = ANSWER;

  constructor(relays: Relays) {
    this.relays = relays;
    this.listen();
  }

  private get sockets(): WebSocket[] {
    return Object.values(this.relays.getRelaySockets());
  }

  get lit(): { open: number; all: number } {
    const all = this.sockets;
    return { open: all.filter((s) => s.readyState === WebSocket.OPEN).length, all: all.length };
  }

  private listen(): void {
    const hear = (): void => {
      this.heard = performance.now();
      this.patience = ANSWER;
    };
    for (const s of this.sockets) {
      if (this.known.has(s)) continue;
      this.known.add(s);
      if (s.readyState === WebSocket.OPEN) hear();
      s.addEventListener("open", hear);
      s.addEventListener("message", hear);
    }
  }

  ask(): void {
    this.asked = performance.now();
  }

  tend(): void {
    const now = performance.now();
    const gap = now - this.looked;
    if (gap < LOOK) return;
    this.looked = now;
    this.listen();
    const waiting = this.heard < this.asked;
    if (!navigator.onLine || (waiting && gap > STALL)) this.asked = now;
    if (now < (this.heard < this.asked ? this.asked + this.patience : this.heard + SILENCE)) return;
    this.asked = now;
    this.patience *= SLOWER;
    this.relays.setRelayConnectivity("offline");
    this.relays.setRelayConnectivity("auto");
    this.listen();
  }
}
