import { NEUTRAL, ST, isReacting, meleeOf, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import type { Player } from "./player.ts";
import type { Block, Kind, Peg, Roll } from "./roll.ts";
import type { Knob } from "./sheet.ts";

export type Row = readonly [name: string, value: number, unit: string, digits?: number];
export interface Take {
  roll: Roll;
  rows: readonly Row[];
}

const LONGEST = 900;
const HEAVIEST = 170;
const AFTER = 12;
const RUNS: ReadonlySet<number> = new Set([ST.rise, ST.dash, ST.step]);

const kindOf = (f: Fighter, struck: boolean): Kind | undefined => {
  if (f.hitstop > 0) return "stop";
  const blow = meleeOf(f);
  if (blow && !f.meleePhase) return "run";
  if (blow || f.action) return struck ? "wake" : "wind";
  if (f.state === ST.land) return "tail";
  return RUNS.has(f.state) ? "run" : undefined;
};
const some = (v: number): number => v || NaN;

export function record(player: Player, scene: string, tab: string): Take {
  player.play(scene, tab);
  const { me, foe, world } = player;
  const [x, y, z, full] = [me.x, me.y, me.z, me.boost];
  const blocks: Block[] = [];
  let [move, age, struck, high] = ["", 0, false, 0];
  let [first, dmg, free, eased, far, tall, boost] = [NaN, 0, 0, 0, 0, 0, full];
  for (let f = 0; f < LONGEST; f++) {
    if (player.tick(NEUTRAL)) break;
    const now = `${me.action?.id ?? ""} ${me.meleeKey} ${me.meleeStage} ${me.meleePhase}`;
    const fresh = now !== move || me.moveFrame < age;
    [move, age, struck] = [now, me.moveFrame, struck && !fresh];
    for (const e of world.events) {
      if (e.t === "shoot" && e.a === me.slot) struck = true;
      if (e.t !== "hit" || e.b !== me.slot) continue;
      struck = true;
      high = e.v / HEAVIEST;
      dmg += e.v;
      if (Number.isNaN(first)) first = f;
    }
    const kind = kindOf(me, struck);
    const last = blocks.at(-1);
    if (kind && last?.kind === kind && last.to === f && !(fresh && kind === "wind")) last.to++;
    else if (kind) blocks.push({ kind, from: f, to: f + 1, high });
    if (kind) free = f + 1;
    if (isReacting(foe) || foe.hitstop > 0) eased = f + 1;
    far = Math.max(far, Math.hypot(me.x - x, me.z - z));
    tall = Math.max(tall, me.y - y);
    boost = Math.min(boost, me.boost);
  }
  const from = blocks[0]?.from ?? 0;
  return {
    roll: { total: (blocks.at(-1)?.to ?? 0) + AFTER, blocks },
    rows: [
      ["最初の当たりまで", first - from, "コマ"],
      ["合計ダメージ", some(dmg), ""],
      ["自分が動けるまで", some(free - from), "コマ"],
      ["敵が動けるまで", eased ? eased - from : NaN, "コマ"],
      ["有利", eased ? eased - free : NaN, "コマ"],
      ["進んだ距離", some(Math.round(far)), "m"],
      ["上がった高さ", some(Math.round(tall)), "m"],
      ["使ったブースト", some(Math.round((100 * (full - boost)) / SYSTEM.boostMax)), "%"],
    ],
  };
}

const span = (b: Block | undefined): number => (b ? b.to - b.from : NaN);

export function pegOf(k: Knob, by: number, still: Roll, moved: Roll): Peg | undefined {
  const i = still.blocks.findIndex((b, n) => span(moved.blocks[n]) !== span(b));
  const [was, is] = [still.blocks[i], moved.blocks[i]];
  if (!was || was.kind !== is?.kind) return undefined;
  return { id: k.id, kind: was.kind, at: was.to, per: by / (span(is) - span(was)) };
}
