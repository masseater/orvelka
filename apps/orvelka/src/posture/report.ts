import { share } from "#/pool.ts";
import { throughVite } from "#/runner.ts";
import { MACHINES } from "#/tuning/index.ts";
import type { Tremor } from "./tremor.ts";

type Focus = Pick<Tremor, "beat" | "bone">;

interface Shaking {
  machine: number;
  focus?: Focus;
}

interface Shaken {
  machine: number;
  rows: Tremor[];
  shake: number;
  fault?: string;
}

const TREMOR = new URL("./tremor.ts", import.meta.url).pathname;

export async function shake({ machine, focus }: Shaking): Promise<Shaken> {
  const { tremors } = await throughVite<typeof import("./tremor.ts")>(TREMOR);
  try {
    return { machine, ...tremors(machine, focus) };
  } catch (e) {
    return { machine, rows: [], shake: 0, fault: e instanceof Error ? e.message : String(e) };
  }
}

const sumOf = (list: readonly Tremor[]): number => list.reduce((n, r) => n + r.sum, 0);
const cell = (v: number | string, n: number): string => String(v).padStart(n);
const lineOf = (r: Tremor): string =>
  `${r.machine.padEnd(10)} ${r.bone.padEnd(10)} ${cell(r.size.toFixed(2), 5)} ${r.layer.padEnd(14)} ${r.beat} ${r.from}-${r.to} ${r.scene}`;

function tellCauses(rows: readonly Tremor[], top: number): void {
  const all = sumOf(rows);
  const layers = [...Map.groupBy(rows, (r) => r.layer || "root")]
    .map(([layer, list]) => [layer, list.sort((a, b) => b.sum - a.sum)] as const)
    .sort((a, b) => sumOf(b[1]) - sumOf(a[1]));
  for (const [layer, list] of layers.slice(0, top)) {
    console.log(`${layer.padEnd(14)} ${cell(((100 * sumOf(list)) / all).toFixed(0), 3)}%`);
    const beats = list.filter(
      (r, i) => list.findIndex((q) => q.machine === r.machine && q.beat === r.beat) === i,
    );
    for (const r of beats.slice(0, 3)) console.log(`  ${lineOf(r)}`);
  }
}

function tellTrace({ bone, trace }: Tremor): void {
  if (!trace) return;
  console.log(`\n${bone}.${trace.axis}  ${trace.layers.join("  ")}`);
  for (const [at, scene, ...values] of trace.rows)
    console.log(
      `${cell(at, 4)} ${scene.padEnd(24)} ${values.map((v, i) => cell(v.toFixed(2), trace.layers[i]!.length)).join("  ")}`,
    );
}

export async function reportTremors(
  machines: readonly number[],
  top: number,
  focus?: Focus,
): Promise<void> {
  const shaken = await share(
    import.meta.url,
    shake,
    machines.map((machine) => ({ machine, focus })),
  );
  const nameOf = ({ machine }: Shaken): string => MACHINES[machine]!.id;
  const rows = shaken.flatMap((s) => s.rows);
  for (const s of shaken) if (s.fault) console.log(`${nameOf(s)} ${s.fault}`);
  console.log("機体        千コマの揺れ");
  for (const s of shaken.toSorted((a, b) => b.shake - a.shake))
    console.log(`${nameOf(s).padEnd(10)} ${cell(s.shake.toFixed(0), 6)}`);
  console.log("\n揺れ始める所");
  tellCauses(rows, top);
  console.log("\n大きい順");
  rows.sort((a, b) => b.size - a.size);
  for (const r of rows.slice(0, top)) console.log(lineOf(r));
  rows.forEach(tellTrace);
}
