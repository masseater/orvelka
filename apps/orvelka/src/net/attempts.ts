import { refusingSide, type RefusingSide } from "./nat.ts";

const GATHER_AT_MOST_MS = 3000;
const SLOW_AFTER_MS = 8000;
const GIVE_UP_AFTER_MS = 25000;
const REMEMBER_FOR_MS = 100000;

export class Attempts {
  private lastStartedAt = Number.NEGATIVE_INFINITY;
  private lastRefusingSide: RefusingSide | null = null;
  private readonly startedAt = new Map<RTCPeerConnection, number>();
  private readonly failedAt = new Map<string, number>();

  get WatchedConnection(): typeof RTCPeerConnection {
    const { startedAt } = this;
    const start = (connection: RTCPeerConnection): void => {
      this.lastStartedAt = performance.now();
      startedAt.set(connection, this.lastStartedAt);
    };
    return class extends RTCPeerConnection {
      constructor(config?: RTCConfiguration) {
        super(config);
        setTimeout(
          () => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")),
          GATHER_AT_MOST_MS,
        );
        this.addEventListener(
          "connectionstatechange",
          () => this.connectionState === "connected" && startedAt.delete(this),
        );
      }

      override setRemoteDescription(d: RTCSessionDescriptionInit): Promise<void> {
        start(this);
        setTimeout(() => startedAt.has(this) && this.close(), GIVE_UP_AFTER_MS);
        return super.setRemoteDescription(d);
      }

      override close(): void {
        startedAt.delete(this);
        super.close();
      }
    };
  }

  get foundSomeone(): boolean {
    return performance.now() - this.lastStartedAt < REMEMBER_FOR_MS;
  }

  get unconnected(): number {
    const now = performance.now();
    const failed = [...this.failedAt.values()].filter((at) => now - at < REMEMBER_FOR_MS);
    const slow = [...this.startedAt.values()].filter((at) => now - at > SLOW_AFTER_MS);
    return Math.max(failed.length, slow.length);
  }

  get refusingSide(): RefusingSide | null {
    return this.refusingSideNow() ?? this.lastRefusingSide;
  }

  private refusingSideNow(): RefusingSide | null {
    const sides = [...this.startedAt.keys()].map(
      ({ localDescription: own, remoteDescription: far }) =>
        own && far && refusingSide(own.sdp, far.sdp),
    );
    return sides.includes("own") ? "own" : sides.includes("far") ? "far" : null;
  }

  gaveUpOn(peerId: string): void {
    this.failedAt.set(peerId, performance.now());
    this.lastRefusingSide = this.refusingSideNow();
  }

  connectedTo(peerId: string): void {
    this.failedAt.delete(peerId);
  }
}
