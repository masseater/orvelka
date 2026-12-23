import { type Side, blame } from "./exits.ts";

const GATHER = 3000;
const SLOW = 8000;
const GIVEN_UP = 25000;
const RECENT = 100000;

export class Lookout {
  private seen = Number.NEGATIVE_INFINITY;
  private fault: Side | null = null;
  private readonly trying = new Map<RTCPeerConnection, number>();
  private readonly failed = new Map<string, number>();

  get line(): typeof RTCPeerConnection {
    const { trying } = this;
    const sight = (line: RTCPeerConnection): void => {
      this.seen = performance.now();
      trying.set(line, this.seen);
    };
    return class extends RTCPeerConnection {
      constructor(config?: RTCConfiguration) {
        super(config);
        setTimeout(() => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")), GATHER);
        this.addEventListener("connectionstatechange", () => this.connectionState === "connected" && trying.delete(this));
      }

      override setRemoteDescription(d: RTCSessionDescriptionInit): Promise<void> {
        sight(this);
        setTimeout(() => trying.has(this) && this.close(), GIVEN_UP);
        return super.setRemoteDescription(d);
      }

      override close(): void {
        trying.delete(this);
        super.close();
      }
    };
  }

  get sighted(): boolean {
    return performance.now() - this.seen < RECENT;
  }

  get unmet(): number {
    const now = performance.now();
    const failed = [...this.failed.values()].filter((at) => now - at < RECENT);
    const slow = [...this.trying.values()].filter((at) => now - at > SLOW);
    return Math.max(failed.length, slow.length);
  }

  get blame(): Side | null {
    return this.judge() ?? this.fault;
  }

  private judge(): Side | null {
    const sides = [...this.trying.keys()].map(({ localDescription: own, remoteDescription: far }) => own && far && blame(own.sdp, far.sdp));
    return sides.includes("own") ? "own" : sides.includes("far") ? "far" : null;
  }

  lose(peer: string): void {
    this.failed.set(peer, performance.now());
    this.fault = this.judge();
  }

  meet(peer: string): void {
    this.failed.delete(peer);
  }
}
