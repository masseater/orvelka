import type { Action, Devices } from "../devices.ts";
import type { Endless } from "../endless.ts";
import type { Form } from "../form.ts";
import type { Logbook } from "../logbook.ts";
import type { Lots } from "../lots.ts";
import type { MatchConfig } from "../match.ts";
import type { Menu, Tone } from "../menu.ts";
import type { Party } from "../party.ts";
import type { SaveData } from "../save.ts";

export interface Desk {
  readonly full: boolean;
  readonly canFull: boolean;
  fullscreen(on: boolean): void;
  download(name: string, text: string): void;
  pickFile(done: (text: string) => void): void;
  copy(text: string): Promise<boolean>;
  gesture(): boolean;
  reload(): void;
  readonly page: string;
}

export type Pose = "title" | "home" | "setup" | "room" | "dossier";

export interface App {
  readonly save: SaveData;
  readonly logbook: Pick<Logbook, "count" | "endless" | "blocked" | "pages">;
  readonly endless: Pick<Endless, "score" | "load"> | null;
  readonly form: Form;
  readonly lots: Lots;
  readonly devices: Devices;
  readonly menu: Menu;
  readonly desk: Desk;
  readonly blocked: boolean;
  readonly silent: boolean;
  readonly emulated: boolean;
  readonly scale: number;
  readonly party: Party | null;
  readonly encore: number;
  blip(tone: Tone): void;
  volume(): void;
  sample(): void;
  regrade(): void;
  keep(): void;
  pose(at: Pose): void;
  show(machine: number): void;
  stand(stage: number): void;
  play(cfg: MatchConfig): void;
  playEndlessly(): void;
  again(): void;
  resume(): void;
  leave(page: string, at?: string): void;
  measure(): void;
  readonly lastRoom: string;
  enterRoom(code: string, founder: boolean): void;
  returnRoom(): void;
  leaveRoom(): void;
  wipe(): void;
  seed(): number;
}

export const UNRECORDED = "このブラウザでは試合を記録できない";
export const keyOf = (app: App) => (a: Action): string => app.devices.label(app.devices.last() ?? "keysA", a);
export const many = (n: number): string => n.toLocaleString("ja-JP");
export const minutes = (frames: number): string => `${Math.floor(frames / 3600)}分${String(Math.floor(frames / 60) % 60).padStart(2, "0")}秒`;
