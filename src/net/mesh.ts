import type { MessageAction, Room as TrysteroRoom, UserIdentity } from "@trystero-p2p/nostr";
import { Attempts } from "./attempts.ts";
import { isCode, keysOf } from "./code.ts";
import type { RefusingSide } from "./nat.ts";
import { RELAYS } from "./relays.ts";
import { RelayWatch } from "./relaywatch.ts";
import { reachSite, siteTime } from "./site.ts";
import type { Connection, Listener, SiteProbe } from "./transport.ts";

type Trystero = typeof import("@trystero-p2p/nostr");

const APP_ID = "orvelka";
const TICKET_KEY = "orvelka.seat.v1";
const LOSSY: RTCDataChannelInit = { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 };
const BACKLOG_LIMIT_BYTES = 16384;
const OLD_PAGE_LETS_GO_WITHIN_MS = 1500;

export interface Ticket {
  code: string;
  key: string;
  founder: boolean;
  wasAlone?: boolean;
}

const storages = (): Storage[] => {
  try {
    return [sessionStorage, localStorage];
  } catch {
    return [];
  }
};

function ticketIn(storage: Storage | undefined): Ticket | null {
  try {
    const t = JSON.parse(storage?.getItem(TICKET_KEY) ?? "null") as Ticket | null;
    return t && isCode(t.code) && typeof t.key === "string" ? t : null;
  } catch {
    return null;
  }
}

export const ticketOfThisTab = (): Ticket | null => ticketIn(storages()[0]);
export const ticketOfLastTab = (): Ticket | null => ticketIn(storages()[1]);

export function discardTicket(): void {
  for (const s of storages()) s.removeItem(TICKET_KEY);
}

function saveTicket(ticket: Ticket): void {
  for (const s of storages()) {
    try {
      s.setItem(TICKET_KEY, JSON.stringify(ticket));
    } catch {
      continue;
    }
  }
}

export function rememberBeingAlone(): void {
  const ticket = ticketOfThisTab();
  if (ticket) saveTicket({ ...ticket, wasAlone: true });
}

type Release = () => void;

const lockIdentity = (userId: string): Promise<Release | null> =>
  new Promise((done) => {
    navigator.locks
      .request(
        `orvelka.${userId}`,
        { signal: AbortSignal.timeout(OLD_PAGE_LETS_GO_WITHIN_MS) },
        () => new Promise<void>((release) => done(release)),
      )
      .catch(() => done(null));
  });

async function identityFor(
  trystero: Trystero,
  code: string,
  founder: boolean,
): Promise<[UserIdentity, Release]> {
  const keep = (identity: UserIdentity, release: Release): [UserIdentity, Release] => {
    saveTicket({ code, key: trystero.exportUserIdentity(identity), founder });
    return [identity, release];
  };
  for (const s of storages()) {
    const ticket = ticketIn(s);
    const earlier =
      ticket?.code === code && (await trystero.importUserIdentity(ticket.key).catch(() => null));
    const release = earlier && (await lockIdentity(earlier.userId));
    if (release) return keep(earlier, release);
  }
  const fresh = await trystero.createUserIdentity();
  return keep(fresh, (await lockIdentity(fresh.userId)) ?? (() => undefined));
}

interface Peer {
  peerId: string;
  connection: RTCPeerConnection;
  lossy: RTCDataChannel;
}

export class Mesh implements Connection {
  readonly me: string;
  readonly siteTime = siteTime;
  private readonly attempts: Attempts;
  private readonly relayWatch: RelayWatch;
  readonly room: TrysteroRoom;
  private readonly reliable: MessageAction<string>;
  private readonly releaseIdentity: Release;
  private readonly peers = new Map<string, Peer>();
  private listener: Listener | null = null;

  private constructor(
    room: TrysteroRoom,
    relayWatch: RelayWatch,
    attempts: Attempts,
    me: string,
    releaseIdentity: Release,
  ) {
    this.room = room;
    this.relayWatch = relayWatch;
    this.attempts = attempts;
    this.me = me;
    this.releaseIdentity = releaseIdentity;
    this.reliable = room.makeAction<string>("note");
  }

  static async enter(code: string, founder: boolean): Promise<Mesh> {
    const [trystero, { room: roomId, secret }] = await Promise.all([
      import("@trystero-p2p/nostr"),
      keysOf(code),
      reachSite(),
    ]);
    const [identity, releaseIdentity] = await identityFor(trystero, code, founder);
    const attempts = new Attempts();
    const room = trystero.joinRoom(
      {
        appId: APP_ID,
        password: secret,
        identity,
        rtcPolyfill: attempts.WatchedConnection,
        trickleIce: false,
        relayConfig: { urls: RELAYS, clock: siteTime, warnOnRelayFailure: false },
      },
      roomId,
    );
    return new Mesh(room, new RelayWatch(trystero), attempts, identity.userId, releaseIdentity);
  }

  get foundSomeone(): boolean {
    return this.attempts.foundSomeone;
  }

  get unconnected(): number {
    return this.attempts.unconnected;
  }

  get refusingSide(): RefusingSide | null {
    return this.attempts.refusingSide;
  }

  get relays(): { open: number; all: number } {
    return this.relayWatch.connected;
  }

  reopenSilentRelays(): void {
    this.relayWatch.reopenSilentRelays();
  }

  listen(listener: Listener): void {
    this.listener = listener;
    this.room.onError((e) => e.code === "peer-connect-failed" && this.attempts.gaveUpOn(e.peerId));
    this.reliable.onMessage((text, { userId, peerId }) => {
      if (typeof text === "string" && this.peers.get(userId)?.peerId === peerId)
        listener.receiveReliable(userId, text);
    });
    this.room.onPeerJoin(({ peerId, userId }) => this.addPeer(peerId, userId));
    this.room.onPeerLeave(({ peerId, userId }) => {
      this.relayWatch.expectAnswer();
      const peer = this.peers.get(userId);
      if (peer?.peerId !== peerId) return;
      peer.connection.close();
      this.peers.delete(userId);
      listener.disconnected(userId);
    });
  }

  private addPeer(peerId: string, userId: string): void {
    const connection = this.room.getPeers()[peerId]?.connection;
    if (!connection || userId === this.me) return;
    const lossy = connection.createDataChannel("fast", LOSSY);
    lossy.binaryType = "arraybuffer";
    lossy.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer && this.peers.get(userId)?.lossy === lossy)
        this.listener?.receiveLossy(userId, new Uint8Array(e.data));
    };
    this.peers.get(userId)?.connection.close();
    this.peers.set(userId, { peerId, connection, lossy });
    this.attempts.connectedTo(peerId);
    this.listener?.connected(userId);
  }

  sendLossy(to: string, bytes: Uint8Array<ArrayBuffer>): void {
    const channel = this.peers.get(to)?.lossy;
    if (channel?.readyState === "open" && channel.bufferedAmount < BACKLOG_LIMIT_BYTES)
      channel.send(bytes);
  }

  sendReliable(to: string, text: string): void {
    const target = this.peers.get(to)?.peerId;
    if (target) this.reliable.send(text, { target }).catch(() => undefined);
  }

  probeSite(): SiteProbe {
    const probe: SiteProbe = { reached: null };
    void reachSite().then((reached) => (probe.reached = reached));
    return probe;
  }

  close(): void {
    this.listener = null;
    this.peers.clear();
    void this.room.leave().finally(this.releaseIdentity);
  }
}
