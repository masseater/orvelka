import type { MessageAction, Room as Harbor, UserIdentity } from "@trystero-p2p/nostr";
import { Beacons } from "./beacons.ts";
import { keysOf } from "./code.ts";
import type { Side } from "./exits.ts";
import { Lookout } from "./lookout.ts";
import { RELAYS } from "./relays.ts";
import type { Ears, Probe, Span } from "./wire.ts";

type Trystero = typeof import("@trystero-p2p/nostr");

const APP = "orvelka";
const SEAT = "orvelka.seat.v1";
const FAST: RTCDataChannelInit = { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 };
const FULL = 16384;
const LETGO = 1500;
const ANSWER = 1500;

export interface Ticket {
  code: string;
  key: string;
  founder: boolean;
}

interface Pier {
  peer: string;
  line: RTCPeerConnection;
  fast: RTCDataChannel;
}

const shelves = (): Storage[] => {
  try {
    return [sessionStorage, localStorage];
  } catch {
    return [];
  }
};

function ticketOn(shelf: Storage, code: string): Ticket | null {
  try {
    const t = JSON.parse(shelf.getItem(SEAT) ?? "null") as Ticket | null;
    return t?.code === code && typeof t.key === "string" ? t : null;
  } catch {
    return null;
  }
}

export const ticketFor = (code: string): Ticket | null => {
  const [tab] = shelves();
  return tab ? ticketOn(tab, code) : null;
};

export function tearTicket(): void {
  for (const s of shelves()) s.removeItem(SEAT);
}

function keep(ticket: Ticket): void {
  for (const s of shelves()) {
    try {
      s.setItem(SEAT, JSON.stringify(ticket));
    } catch {
      continue;
    }
  }
}

const claim = (id: string): Promise<(() => void) | null> => new Promise((done) => {
  navigator.locks.request(`orvelka.${id}`, { signal: AbortSignal.timeout(LETGO) }, () => new Promise<void>((free) => done(free))).catch(() => done(null));
});

async function identify(t: Trystero, code: string, founder: boolean): Promise<[UserIdentity, () => void]> {
  const seal = (id: UserIdentity, free: () => void): [UserIdentity, () => void] => {
    keep({ code, key: t.exportUserIdentity(id), founder });
    return [id, free];
  };
  for (const s of shelves()) {
    const kept = ticketOn(s, code);
    const id = kept && (await t.importUserIdentity(kept.key).catch(() => null));
    const free = id && (await claim(id.userId));
    if (free) return seal(id, free);
  }
  const id = await t.createUserIdentity();
  return seal(id, (await claim(id.userId)) ?? (() => undefined));
}

export class Mesh implements Span {
  readonly me: string;
  private readonly lookout: Lookout;
  private readonly beacons: Beacons;
  private readonly harbor: Harbor;
  private readonly notes: MessageAction<string>;
  private readonly free: () => void;
  private readonly piers = new Map<string, Pier>();
  private ears: Ears | null = null;

  private constructor(harbor: Harbor, beacons: Beacons, lookout: Lookout, me: string, free: () => void) {
    this.harbor = harbor;
    this.beacons = beacons;
    this.lookout = lookout;
    this.me = me;
    this.free = free;
    this.notes = harbor.makeAction<string>("note");
  }

  static async reach(code: string, founder: boolean): Promise<Mesh> {
    const [trystero, { room, secret }] = await Promise.all([import("@trystero-p2p/nostr"), keysOf(code)]);
    const [identity, free] = await identify(trystero, code, founder);
    const lookout = new Lookout();
    const harbor = trystero.joinRoom({ appId: APP, password: secret, identity, rtcPolyfill: lookout.line, trickleIce: false, relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, room);
    return new Mesh(harbor, new Beacons(trystero), lookout, identity.userId, free);
  }

  get sighted(): boolean {
    return this.lookout.sighted;
  }

  get unmet(): number {
    return this.lookout.unmet;
  }

  get blame(): Side | null {
    return this.lookout.blame;
  }

  get relays(): { open: number; all: number } {
    return this.beacons.lit;
  }

  tend(): void {
    this.beacons.tend();
  }

  listen(ears: Ears): void {
    this.ears = ears;
    this.harbor.onError((e) => e.code === "peer-connect-failed" && this.lookout.lose(e.peerId));
    this.notes.onMessage((text, { userId, peerId }) => {
      if (typeof text === "string" && this.piers.get(userId)?.peer === peerId) ears.sure(userId, text);
    });
    this.harbor.onPeerJoin(({ peerId, userId }) => this.moor(peerId, userId));
    this.harbor.onPeerLeave(({ peerId, userId }) => {
      this.beacons.ask();
      const pier = this.piers.get(userId);
      if (pier?.peer !== peerId) return;
      pier.line.close();
      this.piers.delete(userId);
      ears.leave(userId);
    });
  }

  private moor(peer: string, id: string): void {
    const line = this.harbor.getPeers()[peer]?.connection;
    if (!line || id === this.me) return;
    const fast = line.createDataChannel("fast", FAST);
    fast.binaryType = "arraybuffer";
    fast.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer && this.piers.get(id)?.fast === fast) this.ears?.fast(id, new Uint8Array(e.data));
    };
    this.piers.get(id)?.line.close();
    this.piers.set(id, { peer, line, fast });
    this.lookout.meet(peer);
    this.ears?.join(id);
  }

  fast(to: string, bytes: Uint8Array<ArrayBuffer>): void {
    const c = this.piers.get(to)?.fast;
    if (c?.readyState === "open" && c.bufferedAmount < FULL) c.send(bytes);
  }

  sure(to: string, text: string): void {
    const target = this.piers.get(to)?.peer;
    if (target) this.notes.send(text, { target }).catch(() => undefined);
  }

  probe(): Probe {
    const line: Probe = { alive: null };
    fetch(location.href, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(ANSWER) }).then(() => (line.alive = true), () => (line.alive = false));
    return line;
  }

  close(): void {
    this.ears = null;
    this.piers.clear();
    void this.harbor.leave().finally(this.free);
  }
}
