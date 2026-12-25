import { nextRandom } from "#/math.ts";
import type { Listener, RefusingSide, SiteProbe, Transport } from "#/net/index.ts";

export interface Quality {
  delay: number;
  jitter: number;
  loss: number;
  duplicated: number;
  burst?: { every: number; last: number; delay: number };
}

interface Delivery {
  at: number;
  n: number;
  run: () => void;
}

interface ReliableQueue {
  waiting: { due: number; text: string }[];
  retryAfter: number;
}

interface Port {
  listener: Listener;
  connectedTo: Set<string>;
  life: number;
}

const RELIABLE_RETRY_MS = { first: 400, most: 3000 };
const SITE_ANSWERS_AFTER_MS = 100;
const SITE_GIVES_UP_AFTER_MS = 1500;
const FAREWELL_TAKES_MS = 40;
const VANISHING_NOTICED_AFTER_MS = 5000;

const comesFirst = (a: Delivery, b: Delivery): boolean =>
  a.at < b.at || (a.at === b.at && a.n < b.n);

export class Network {
  now = 0;
  sent = 0;
  bytes = 0;
  largest = 0;
  siteUnreachable = false;
  readonly addressees: string[] = [];
  readonly base: Quality;
  private n = 0;
  private readonly dice: { seed: number };
  private readonly heap: Delivery[] = [];
  private readonly ports = new Map<string, Port>();
  private readonly quality = new Map<string, Quality>();
  private readonly blockedUntil = new Map<string, number>();
  private readonly siteDownUntil = new Map<string, number>();
  private readonly queues = new Map<string, ReliableQueue>();
  private readonly connectionCounts = new Map<string, number>();

  constructor(seed: number, base: Quality) {
    this.dice = { seed: seed || 1 };
    this.base = base;
  }

  random(): number {
    return nextRandom(this.dice);
  }

  at(time: number, run: () => void): void {
    const added = { at: time, n: this.n++, run };
    let i = this.heap.length;
    this.heap.push(added);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (comesFirst(this.heap[parent]!, added)) break;
      this.heap[i] = this.heap[parent]!;
      i = parent;
    }
    this.heap[i] = added;
  }

  private takeFirst(): Delivery {
    const first = this.heap[0]!;
    const last = this.heap.pop()!;
    if (!this.heap.length) return first;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= this.heap.length) break;
      const right = this.heap[child + 1];
      if (right && comesFirst(right, this.heap[child]!)) child++;
      if (comesFirst(last, this.heap[child]!)) break;
      this.heap[i] = this.heap[child]!;
      i = child;
    }
    this.heap[i] = last;
    return first;
  }

  run(until: number, stop: () => boolean = () => false): boolean {
    while (this.heap.length && this.heap[0]!.at <= until) {
      const { at, run } = this.takeFirst();
      this.now = at;
      run();
      if (stop()) return true;
    }
    this.now = until;
    return false;
  }

  setQuality(from: string, to: string, quality: Partial<Quality>): void {
    this.quality.set(`${from}>${to}`, { ...this.base, ...quality });
  }

  private qualityOf(from: string, to: string): Quality {
    return this.quality.get(`${from}>${to}`) ?? this.base;
  }

  cut(a: string, b: string, until: number): void {
    this.block(a, b, until);
    this.block(b, a, until);
  }

  block(from: string, to: string, until: number): void {
    this.blockedUntil.set(`${from}>${to}`, Math.max(this.endOfBlock(from, to), until));
  }

  private endOfBlock(from: string, to: string): number {
    return this.blockedUntil.get(`${from}>${to}`) ?? 0;
  }

  isolate(a: string, until: number): void {
    this.cutFromSite(a, until);
    for (const b of this.ports.keys()) if (b !== a) this.cut(a, b, until);
  }

  cutFromSite(a: string, until: number): void {
    this.siteDownUntil.set(a, Math.max(this.siteDownUntil.get(a) ?? 0, until));
  }

  heal(a: string): void {
    this.siteDownUntil.delete(a);
    for (const way of this.blockedUntil.keys())
      if (way.split(">").includes(a)) this.blockedUntil.delete(way);
  }

  connect(a: string, b: string): void {
    const [x, y] = [this.ports.get(a), this.ports.get(b)];
    if (!x || !y) return;
    x.connectedTo.add(b);
    y.connectedTo.add(a);
    x.listener.connected(b);
    y.listener.connected(a);
  }

  dropConnection(a: string, b: string): void {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      this.queues.delete(`${from}>${to}`);
      this.connectionCounts.set(`${from}>${to}`, this.connectionCount(from, to) + 1);
      this.disconnect(from, to);
    }
  }

  vanish(a: string): void {
    const port = this.ports.get(a);
    if (!port) return;
    this.ports.delete(a);
    for (const b of port.connectedTo) {
      this.at(this.now + VANISHING_NOTICED_AFTER_MS, () => {
        const cameBack = this.ports.get(a)?.connectedTo.has(b);
        if (!cameBack) this.disconnect(b, a);
      });
    }
  }

  private disconnect(from: string, to: string): void {
    const port = this.ports.get(from);
    if (port?.connectedTo.delete(to)) port.listener.disconnected(to);
  }

  private connectionCount(from: string, to: string): number {
    return this.connectionCounts.get(`${from}>${to}`) ?? 0;
  }

  private travelTime(from: string, to: string): number {
    const { delay, jitter, burst } = this.qualityOf(from, to);
    let ms = delay + jitter * -Math.log(1 - this.random() * 0.999) * 0.5;
    if (burst && this.now % burst.every < burst.last)
      ms += burst.delay * (0.5 + this.random() * 0.5);
    return ms;
  }

  private sendLossy(from: string, to: string, bytes: Uint8Array): void {
    this.sent++;
    this.bytes += bytes.length;
    this.largest = Math.max(this.largest, bytes.length);
    if (this.now < this.endOfBlock(from, to)) return;
    const { duplicated, loss } = this.qualityOf(from, to);
    const connection = this.connectionCount(from, to);
    for (let copies = this.random() < duplicated ? 2 : 1; copies > 0; copies--) {
      if (this.random() < loss) continue;
      this.at(this.now + this.travelTime(from, to), () => {
        const port = this.ports.get(to);
        const isSameConnection =
          port?.connectedTo.has(from) && this.connectionCount(from, to) === connection;
        if (isSameConnection) port!.listener.receiveLossy(from, bytes);
      });
    }
  }

  private sendReliable(from: string, to: string, text: string): void {
    this.addressees.push(to);
    const { loss } = this.qualityOf(from, to);
    let due = this.now + this.travelTime(from, to);
    while (this.random() < loss) due += RELIABLE_RETRY_MS.first;
    const queue = this.queues.get(`${from}>${to}`) ?? {
      waiting: [],
      retryAfter: RELIABLE_RETRY_MS.first,
    };
    this.queues.set(`${from}>${to}`, queue);
    due = Math.max(due, queue.waiting.at(-1)?.due ?? 0);
    queue.waiting.push({ due, text });
    if (queue.waiting.length === 1) this.at(due, () => this.deliverNext(from, to, queue));
  }

  private deliverNext(from: string, to: string, queue: ReliableQueue): void {
    if (this.queues.get(`${from}>${to}`) !== queue) return;
    if (this.now < this.endOfBlock(from, to)) {
      this.at(this.now + queue.retryAfter, () => this.deliverNext(from, to, queue));
      queue.retryAfter = Math.min(RELIABLE_RETRY_MS.most, queue.retryAfter * 2);
      return;
    }
    queue.retryAfter = RELIABLE_RETRY_MS.first;
    const { text } = queue.waiting.shift()!;
    const next = queue.waiting[0];
    if (next) this.at(Math.max(this.now, next.due), () => this.deliverNext(from, to, queue));
    const port = this.ports.get(to);
    if (port?.connectedTo.has(from)) port.listener.receiveReliable(from, text);
  }

  private probeSite(from: string): SiteProbe {
    const probe: SiteProbe = { reached: null };
    const answersAt = Math.max(this.now, this.siteDownUntil.get(from) ?? 0) + SITE_ANSWERS_AFTER_MS;
    const givesUpAt = this.now + SITE_GIVES_UP_AFTER_MS;
    const reached = !this.siteUnreachable && answersAt < givesUpAt;
    this.at(reached ? answersAt : givesUpAt, () => (probe.reached = reached));
    return probe;
  }

  transport(me: string): Transport {
    const earlier = this.ports.get(me);
    const life = (earlier?.life ?? 0) + 1;
    const connectedTo = new Set<string>();
    const isLive = (): boolean => this.ports.get(me)?.life === life;
    return {
      me,
      listen: (listener) => {
        for (const other of earlier?.connectedTo ?? [])
          this.ports.get(other)?.connectedTo.delete(me);
        this.ports.set(me, { listener, connectedTo, life });
      },
      sendLossy: (to, bytes) => {
        if (isLive() && connectedTo.has(to)) this.sendLossy(me, to, bytes);
      },
      sendReliable: (to, text) => {
        if (isLive() && connectedTo.has(to)) this.sendReliable(me, to, text);
      },
      probeSite: () => this.probeSite(me),
      siteTime: () => this.now,
      close: () => {
        if (!isLive()) return;
        for (const other of connectedTo)
          this.at(this.now + FAREWELL_TAKES_MS, () => this.disconnect(other, me));
        connectedTo.clear();
        this.ports.delete(me);
      },
    };
  }
}

export function connection(network: Network, id: string) {
  return {
    ...network.transport(id),
    relays: { open: 3, all: 5 },
    foundSomeone: false,
    unconnected: 0,
    refusingSide: null as RefusingSide | null,
    reopenSilentRelays: () => undefined,
  };
}
