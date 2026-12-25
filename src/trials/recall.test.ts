import { describe, expect, test } from "vite-plus/test";
import { ST, goalAt, launch, setState } from "#/sim/index.ts";
import { CARDS, MACHINES, isMelee, type MoveCard, type ShotSpec } from "#/tuning/index.ts";
import { rig } from "./drive.ts";

const PLACED: ReadonlySet<string> = new Set(["mine", "wall", "pool", "fog", "drone"]);
const FELLED = [ST.knock, ST.down, ST.dead];
const within = (s: ShotSpec): ShotSpec[] => [
  s,
  ...(s.child ? within(s.child) : []),
  ...(s.leave ? within(s.leave) : []),
];
const shotsOf = ({ def }: MoveCard): ShotSpec[] =>
  (isMelee(def) ? def.stages.flatMap((q) => q.spawns ?? []) : (def.spawns ?? [])).flatMap(
    ({ shot }) => within(shot),
  );
const stays = ({ kind, speed, run }: ShotSpec): boolean =>
  (PLACED.has(kind) || !speed) && !(kind === "wall" && run);

function kept(
  c: MoveCard,
  s: ShotSpec,
  slot: number,
  st: number,
  after = 3,
): { left: number; recalls: number } {
  const r = rig([c.machine, 0, 0, null], { dist: 500 });
  const { id } = launch(r.w, r.w.fighters[0]!, s, [40, 30, 0], 0, 0, 0, c.id, 1, {
    ...goalAt(2, undefined, false),
    track: true,
  });
  r.play([undefined], after);
  expect(r.w.shots.some((q) => q.id === id)).toBe(true);
  setState(r.w.fighters[slot]!, st as never, 90);
  r.play([undefined], 1);
  return {
    left: r.w.shots.filter((q) => q.id === id).length,
    recalls: r.log.filter((e) => e.t === "recall" && e.a === 0 && e.b === id).length,
  };
}

describe.each(MACHINES.map((m, i) => [m.name, i] as const))("%s が倒れたとき", (_, machine) => {
  const all = [...CARDS.values()]
    .filter((c) => c.machine === machine)
    .flatMap((c) => shotsOf(c).map((s) => ({ c, s })));
  const lasting = all.filter(({ s }) => s.life > 6 && s.kind !== "laser");
  const tied = lasting.filter(({ s }) => s.until);
  const keeper = (s: ShotSpec): number => (s.cling === "ally" ? 1 : 0);
  const names = (list: typeof all): string[] => list.map(({ c, s }) => `${c.id} ${s.look}`);

  test("場に残る武装は、どれも持ち主と一緒に消えるように決めてある", () => {
    expect(names(all.filter(({ s }) => stays(s) && !s.until))).toEqual([]);
  });
  test("場に残る武装は、吹き飛んだ時、倒れた時、撃破された時に消える", () => {
    expect(
      names(tied.filter(({ c, s }) => FELLED.some((st) => kept(c, s, keeper(s), st).left > 0))),
    ).toEqual([]);
    expect(names(tied.filter(({ c, s }) => kept(c, s, keeper(s), ST.down).recalls !== 1))).toEqual(
      [],
    );
  });
  test("痺れた時に戻るのは、浮かせて操る武装だけ。よろけでは何も戻らない", () => {
    expect(
      names(
        tied.filter(
          ({ c, s }) => kept(c, s, keeper(s), ST.stun).left !== (s.until === "stun" ? 0 : 1),
        ),
      ),
    ).toEqual([]);
    expect(names(tied.filter(({ c, s }) => kept(c, s, keeper(s), ST.stagger).left !== 1))).toEqual(
      [],
    );
  });
  test("撃った弾は、撃った機体が倒れても飛び続ける", () => {
    expect(
      names(lasting.filter(({ c, s }) => !s.until && kept(c, s, 0, ST.down).left !== 1)),
    ).toEqual([]);
  });
  test("止まってから飛び出す武装は、飛び出す前なら消え、飛び出したあとは飛び続ける", () => {
    const poised = tied.filter(({ s }) => s.phases);
    expect(
      names(
        poised.filter(({ c, s }) => kept(c, s, 0, ST.down, s.phases!.at(-1)!.from + 2).left !== 1),
      ),
    ).toEqual([]);
  });
  test("味方に着けた武装は、着けた味方が倒れると消え、自分が倒れても残る", () => {
    const lent = tied.filter(({ s }) => s.cling === "ally");
    expect(
      names(
        lent.filter(
          ({ c, s }) => kept(c, s, 0, ST.down).left !== 1 || kept(c, s, 1, ST.down).left !== 0,
        ),
      ),
    ).toEqual([]);
  });
});
