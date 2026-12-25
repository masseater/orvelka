import type { WebGPURenderer } from "three/webgpu";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { FrameLog, type Shown } from "./frame-log.ts";
import { COLUMNS, packed, unpacked, type Drawing } from "./frames.ts";
import { Load } from "./load.ts";
import type { Painted, PaintedPass, Stopwatch } from "./stopwatch.ts";

afterEach(() => vi.restoreAllMocks());

const pass = (name: string, start: number, delta: number): PaintedPass => ({
  name,
  width: 8,
  height: 8,
  start,
  end: start + delta,
  delta,
});

function rig(
  painted: (frame: number) => Painted = (i) => ({ start: i * 20, end: i * 20 + 5, delta: 5 }),
) {
  let clock = 0;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  const resources = new Set<{ type: string; name: string }>();
  const make = (type: string, name: string) => resources.add({ type, name });
  const renderer = {
    inspector: null as unknown as { beginRender: () => void; finishRender: () => void },
    backend: {},
    info: { render: { drawCalls: 40, triangles: 331400 }, resources },
    getDrawingBufferSize: () => ({ x: 1920, y: 1080 }),
  };
  const log = new FrameLog(renderer as unknown as WebGPURenderer, new Load());
  let turns = 0;
  const stopwatch = {
    time: (run: () => void, tell: (p: Painted) => void) => {
      run();
      tell(painted(turns++));
    },
    split: (run: () => void, tell: (list: PaintedPass[]) => void) => {
      run();
      tell([pass("output", 109, 3), pass("shadow", 100, 9)]);
    },
  } as unknown as Stopwatch;
  const wait = (ms: number): void => void (clock += ms);
  const shown = (more: Partial<Shown> = {}): void =>
    log.show({ now: clock, frame: turns, seat: 0, scale: 1, quality: "mid", ...more });
  const turn = (act: () => void): void => log.time(act, stopwatch);
  const draw = (seat = 0): void => turn(() => shown({ seat }));
  const column = (c: (typeof COLUMNS)[number]): number[] => [...log.sheet().table[c]];
  return { log, renderer, make, wait, shown, turn, draw, column };
}

describe("描いたコマの記録", () => {
  it("描いたコマだけを1行ずつ残し、止めていた間の長さは、次のコマの遅れに数えない", () => {
    const { log, wait, turn, draw, column } = rig();
    draw();
    wait(16.7);
    draw();
    wait(16.7);
    turn(() => log.skip());
    wait(5000);
    draw(3);
    wait(33.4);
    draw(3);
    expect(log.sheet()).toMatchObject({
      rows: 4,
      looks: [{ row: 0, width: 1920, height: 1080, scale: 1, quality: "mid" }],
      seats: [
        { row: 0, slot: 0 },
        { row: 2, slot: 3 },
      ],
    });
    expect(column("gap")).toEqual([0, 167, 0, 334]);
    expect(column("steps")).toEqual([0, 1, 2, 1]);
    expect(column("gpu")).toEqual([50, 50, 50, 50]);
    expect(column("gpuGap")).toEqual([0, 200, 0, 200]);
  });

  it("かかった時間は、内側で呼んだ分を除いて、部分ごとに分ける", () => {
    const { log, renderer, wait, turn, shown, column } = rig();
    turn(() => {
      log.spend("look", () => {
        wait(3);
        renderer.inspector.beginRender();
        wait(2);
        renderer.inspector.beginRender();
        wait(1);
        renderer.inspector.finishRender();
        renderer.inspector.finishRender();
        wait(4);
      });
      wait(0.5);
      shown();
    });
    expect(
      ["js", "look", "render", "hud", "calls", "triangles"].map((c) => column(c as "js")),
    ).toEqual([[105], [70], [30], [0], [40], [331]]);
  });

  it("試合の途中で作られた材質と絵を、作られたコマと一緒に残す。始まる前に作った分は残さない", () => {
    const { log, make, turn, shown, draw } = rig();
    make("programs", "始まる前");
    draw();
    turn(() => {
      make("programs", "火花");
      make("textures", "煙");
      shown();
    });
    expect(log.sheet().made).toEqual([
      { row: 1, type: "programs", name: "火花" },
      { row: 1, type: "textures", name: "煙" },
    ]);
  });

  it("240コマに1回、描く段ごとに、最初の段から何 ms 後に始まり、何 ms かかったかを残す", () => {
    const { log, draw } = rig();
    for (let i = 0; i < 241; i++) draw();
    expect(
      log.sheet().passes.map(({ row, list }) => [row, list.map((p) => [p.name, p.from, p.ms])]),
    ).toEqual(
      [0, 240].map((row) => [
        row,
        [
          ["output", 90, 30],
          ["shadow", 0, 90],
        ],
      ]),
    );
  });

  it("始まりの時刻が取れないブラウザでも、GPU の時間は残す", () => {
    const { draw, column } = rig(() => ({ start: null, end: null, delta: 5.31 }));
    draw();
    draw();
    expect([column("gpu"), column("gpuGap")]).toEqual([
      [53, 53],
      [0, 0],
    ]);
  });

  it("詰めて書き出した記録を読むと元の数字に戻り、列が少ない前の版の記録も読める", async () => {
    const table = Object.fromEntries(
      COLUMNS.map((c, i) => [
        c,
        Uint16Array.from({ length: 300 }, (_, k) => (k * 37 + i * 911) % 65536),
      ]),
    ) as Drawing["table"];
    const own: Drawing = {
      at: 1,
      from: 2,
      began: 3,
      gpu: "",
      browser: "",
      rows: 300,
      table,
      looks: [],
      seats: [],
      made: [],
      sweeps: [5],
      long: [],
      passes: [],
    };
    const written = JSON.parse(JSON.stringify(await packed(own))) as Awaited<
      ReturnType<typeof packed>
    >;
    expect(await unpacked(written)).toEqual(own);
    const fewer = {
      ...written,
      table: {
        ...written.table,
        columns: written.table.columns.map((c) => (c === "calls" ? "以前の列" : c)),
      },
    };
    expect((await unpacked(fewer)).table).toEqual({ ...table, calls: new Uint16Array(300) });
  });
});
