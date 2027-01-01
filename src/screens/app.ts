import type { Action, Devices } from "#/controls/index.ts";
import type { Endless } from "#/match/index.ts";
import type { Menu, Tone } from "#/menu/index.ts";
import type { Party } from "#/online/index.ts";
import type { Logbook } from "#/records/index.ts";
import type { SaveData } from "#/save/index.ts";
import type { World } from "#/sim/index.ts";
import type { Form, Lots, MatchConfig } from "#/sortie/index.ts";
import { words } from "#/words.ts";
import type { Filming } from "./filming.ts";

export interface Desk {
  readonly full: boolean;
  readonly slim: boolean;
  readonly tall: boolean;
  readonly canFull: boolean;
  fullscreen(on: boolean): void;
  download(name: string, what: string | Blob): void;
  pickFile(done: (text: string) => void): void;
  copy(text: string): Promise<boolean>;
  gesture(): boolean;
  reload(): void;
  readonly page: string;
}

export type Pose = "title" | "home" | "setup" | "dossier";

export interface Showing {
  readonly world: World;
  readonly zoom?: number;
  tick(): boolean;
}

export interface App {
  readonly save: SaveData;
  readonly logbook: Pick<Logbook, "count" | "endless" | "blocked" | "pages">;
  readonly endless: Pick<Endless, "score" | "load"> | null;
  readonly form: Form;
  readonly lots: Lots;
  readonly devices: Devices;
  readonly menu: Menu;
  readonly desk: Desk;
  readonly studio: Pick<Filming, "able" | "busy" | "part" | "left" | "start" | "stop">;
  readonly blocked: boolean;
  readonly silent: boolean;
  readonly emulated: boolean;
  readonly scale: number;
  readonly party: Party | null;
  readonly encore: number;
  blip(tone: Tone): void;
  suit(): void;
  sample(): void;
  regrade(): void;
  keep(): void;
  pose(at: Pose): void;
  show(machine: number): void;
  perform(show: Showing): void;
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

export const { UNRECORDED, SAVED } = words(
  { UNRECORDED: "このブラウザでは試合を記録できない", SAVED: "書き出した" },
  { UNRECORDED: "This browser cannot store matches", SAVED: "Exported" },
);
export const keyOf =
  (app: App) =>
  (a: Action): string =>
    app.devices.label(app.devices.last() ?? "keysA", a);
export const capOf =
  (app: App) =>
  (a: Action): string =>
    app.devices.cap(app.devices.last() ?? "keysA", a);
export const many = (n: number): string => n.toLocaleString("ja-JP");
