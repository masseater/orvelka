import type { Side } from "./exits.ts";

export interface Ears {
  join(id: string): void;
  leave(id: string): void;
  fast(from: string, bytes: Uint8Array): void;
  sure(from: string, text: string): void;
}

export interface Wire {
  readonly me: string;
  fast(to: string, bytes: Uint8Array<ArrayBuffer>): void;
  sure(to: string, text: string): void;
  listen(ears: Ears): void;
  close(): void;
}

export interface Span extends Wire {
  readonly relays: { open: number; all: number };
  readonly unreached: ReadonlyMap<string, number>;
  readonly sighted: number;
  readonly blame: Side | null;
}
