import type { RefusingSide } from "./nat.ts";

export interface Listener {
  connected: (id: string) => void;
  disconnected: (id: string) => void;
  receiveLossy: (from: string, bytes: Uint8Array) => void;
  receiveReliable: (from: string, text: string) => void;
}

export interface SiteProbe {
  reached: boolean | null;
}

export interface Transport {
  readonly me: string;
  sendLossy(to: string, bytes: Uint8Array<ArrayBuffer>): void;
  sendReliable(to: string, text: string): void;
  probeSite(): SiteProbe;
  siteTime(): number;
  listen(listener: Listener): void;
  close(): void;
}

export interface Connection extends Transport {
  readonly relays: { open: number; all: number };
  readonly foundSomeone: boolean;
  readonly unconnected: number;
  readonly refusingSide: RefusingSide | null;
  reopenSilentRelays(): void;
}
