import type { MessageAction, Room as Harbor, UserIdentity } from "@trystero-p2p/nostr";
import { keysOf } from "./code.ts";
import { blame, type Side } from "./exits.ts";
import { RELAYS } from "./relays.ts";
import type { Ears, Span } from "./wire.ts";

type Trystero = typeof import("@trystero-p2p/nostr");

const APP = "orvelka";
const SEAT = "orvelka.seat.v1";
const FAST: RTCDataChannelInit = { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 };
const FULL = 16384;
const LETGO = 1500;
const GATHER = 3000;
const GIVEN_UP = 25000;

export interface Ticket {
  code: string;
  key: string;
  founder: boolean;
}

interface Pier {
  peer: string;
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

class Lookout {
  sighted = Number.NEGATIVE_INFINITY;
  readonly unmet = new Set<RTCPeerConnection>();

  blame(): Side | null {
    const sides = [...this.unmet].map(({ localDescription: own, remoteDescription: far }) => own && far && blame(own.sdp, far.sdp));
    return sides.includes("own") ? "own" : sides.includes("far") ? "far" : null;
  }
}

const watched = (lookout: Lookout): typeof RTCPeerConnection => class extends RTCPeerConnection {
  constructor(config?: RTCConfiguration) {
    super(config);
    setTimeout(() => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")), GATHER);
    this.addEventListener("connectionstatechange", () => {
      if (this.connectionState === "connected") lookout.unmet.delete(this);
      if (this.connectionState === "failed" && !lookout.unmet.has(this)) this.close();
    });
  }

  override setRemoteDescription(d: RTCSessionDescriptionInit): Promise<void> {
    lookout.sighted = performance.now();
    lookout.unmet.add(this);
    setTimeout(() => lookout.unmet.has(this) && this.close(), GIVEN_UP);
    return super.setRemoteDescription(d);
  }

  override close(): void {
    lookout.unmet.delete(this);
    super.close();
  }
};

export class Mesh implements Span {
  readonly me: string;
  readonly unreached = new Map<string, number>();
  blame: Side | null = null;
  private readonly lookout: Lookout;
  private readonly trystero: Trystero;
  private readonly harbor: Harbor;
  private readonly notes: MessageAction<string>;
  private readonly free: () => void;
  private readonly piers = new Map<string, Pier>();
  private ears: Ears | null = null;

  private constructor(trystero: Trystero, harbor: Harbor, lookout: Lookout, me: string, free: () => void) {
    this.trystero = trystero;
    this.harbor = harbor;
    this.lookout = lookout;
    this.me = me;
    this.free = free;
    this.notes = harbor.makeAction<string>("note");
  }

  static async reach(code: string, founder: boolean): Promise<Mesh> {
    const [trystero, { room, secret }] = await Promise.all([import("@trystero-p2p/nostr"), keysOf(code)]);
    const [identity, free] = await identify(trystero, code, founder);
    const lookout = new Lookout();
    const harbor = trystero.joinRoom({ appId: APP, password: secret, identity, rtcPolyfill: watched(lookout), trickleIce: false, relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, room);
    return new Mesh(trystero, harbor, lookout, identity.userId, free);
  }

  get sighted(): number {
    return this.lookout.sighted;
  }

  get relays(): { open: number; all: number } {
    const all = Object.values(this.trystero.getRelaySockets());
    return { open: all.filter((s) => s.readyState === WebSocket.OPEN).length, all: all.length };
  }

  listen(ears: Ears): void {
    this.ears = ears;
    this.harbor.onError((e) => {
      if (e.code !== "peer-connect-failed") return;
      this.unreached.set(e.peerId, performance.now());
      this.blame = this.lookout.blame();
    });
    this.notes.onMessage((text, { userId, peerId }) => {
      if (typeof text === "string" && this.piers.get(userId)?.peer === peerId) ears.sure(userId, text);
    });
    this.harbor.onPeerJoin(({ peerId, userId }) => this.moor(peerId, userId));
    this.harbor.onPeerLeave(({ peerId, userId }) => {
      if (this.piers.get(userId)?.peer !== peerId) return;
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
    this.piers.set(id, { peer, fast });
    this.unreached.delete(peer);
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

  close(): void {
    this.ears = null;
    this.piers.clear();
    void this.harbor.leave().finally(this.free);
  }
}
