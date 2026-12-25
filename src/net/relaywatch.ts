const CHECK_EVERY_MS = 500;
const PAGE_WAS_FROZEN_MS = 2000;
const ANSWER_WITHIN_MS = 4000;
const SLOWER_EACH_RETRY = 1.25;
const SILENT_TOO_LONG_MS = 130000;

type RelayControls = Pick<
  typeof import("@trystero-p2p/nostr"),
  "getRelaySockets" | "setRelayConnectivity"
>;

export class RelayWatch {
  private readonly relays: RelayControls;
  private readonly listenedTo = new WeakSet<WebSocket>();
  private heardAt = Number.NEGATIVE_INFINITY;
  private askedAt = performance.now();
  private checkedAt = this.askedAt;
  private answerWithin = ANSWER_WITHIN_MS;

  constructor(relays: RelayControls) {
    this.relays = relays;
    this.listen();
  }

  private get sockets(): WebSocket[] {
    return Object.values(this.relays.getRelaySockets());
  }

  get connected(): { open: number; all: number } {
    const all = this.sockets;
    return { open: all.filter((s) => s.readyState === WebSocket.OPEN).length, all: all.length };
  }

  private listen(): void {
    const heard = (): void => {
      this.heardAt = performance.now();
      this.answerWithin = ANSWER_WITHIN_MS;
    };
    for (const s of this.sockets) {
      if (this.listenedTo.has(s)) continue;
      this.listenedTo.add(s);
      if (s.readyState === WebSocket.OPEN) heard();
      s.addEventListener("open", heard);
      s.addEventListener("message", heard);
    }
  }

  private get awaitsAnswer(): boolean {
    return this.heardAt < this.askedAt;
  }

  expectAnswer(): void {
    this.askedAt = performance.now();
  }

  reopenSilentRelays(): void {
    const now = performance.now();
    const sinceCheck = now - this.checkedAt;
    if (sinceCheck < CHECK_EVERY_MS) return;
    this.checkedAt = now;
    this.listen();
    const answerCouldNotArrive =
      !navigator.onLine || (this.awaitsAnswer && sinceCheck > PAGE_WAS_FROZEN_MS);
    if (answerCouldNotArrive) this.askedAt = now;
    const reopenAt = this.awaitsAnswer
      ? this.askedAt + this.answerWithin
      : this.heardAt + SILENT_TOO_LONG_MS;
    if (now < reopenAt) return;
    this.askedAt = now;
    this.answerWithin *= SLOWER_EACH_RETRY;
    this.relays.setRelayConnectivity("offline");
    this.relays.setRelayConnectivity("auto");
    this.listen();
  }
}
