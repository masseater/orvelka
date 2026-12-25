import { bytesOf, textOf } from "#/base64.ts";
import type { Quality } from "#/render/index.ts";

export const PARTS = ["mind", "step", "look", "render", "hud", "sound"] as const;
export type Part = (typeof PARTS)[number];
export const COLUMNS = [
  "gap",
  "steps",
  "js",
  ...PARTS,
  "gpuGap",
  "gpu",
  "calls",
  "triangles",
] as const;
export type Column = (typeof COLUMNS)[number];
export const PER_MS = 10;

export interface Pass {
  name: string;
  width: number;
  height: number;
  from: number;
  ms: number;
}

export interface Script {
  invoker: string;
  file: string;
  char: number;
  ms: number;
}

export interface Frames<Table = Record<Column, Uint16Array>> {
  began: number;
  gpu: string;
  browser: string;
  rows: number;
  table: Table;
  looks: { row: number; width: number; height: number; scale: number; quality: Quality }[];
  seats: { row: number; slot: number }[];
  made: { row: number; type: string; name: string }[];
  sweeps: number[];
  long: { row: number; ms: number; scripts: Script[] }[];
  passes: { row: number; list: Pass[] }[];
}

export interface Drawing<Table = Frames["table"]> extends Frames<Table> {
  at: number;
  from: number;
}

export interface PackedTable {
  columns: readonly string[];
  words: string;
}

const squeeze = async (
  bytes: Uint8Array<ArrayBuffer>,
  how: CompressionStream | DecompressionStream,
): Promise<ArrayBuffer> => new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer();

export async function packed({ table, ...rest }: Drawing): Promise<Drawing<PackedTable>> {
  const all = new Uint16Array(rest.rows * COLUMNS.length);
  COLUMNS.forEach((c, i) => all.set(table[c], i * rest.rows));
  return {
    ...rest,
    table: {
      columns: COLUMNS,
      words: textOf(
        new Uint8Array(
          await squeeze(new Uint8Array(all.buffer), new CompressionStream("deflate-raw")),
        ),
      ),
    },
  };
}

export async function unpacked({
  table: { columns, words },
  ...rest
}: Drawing<PackedTable>): Promise<Drawing> {
  const all = new Uint16Array(
    await squeeze(bytesOf(words), new DecompressionStream("deflate-raw")),
  );
  const none = new Uint16Array(rest.rows);
  const at = (c: Column): Uint16Array =>
    columns.includes(c)
      ? all.subarray(columns.indexOf(c) * rest.rows, (columns.indexOf(c) + 1) * rest.rows)
      : none;
  return { ...rest, table: Object.fromEntries(COLUMNS.map((c) => [c, at(c)])) as Drawing["table"] };
}
