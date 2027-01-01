import { describe, expect, test } from "vite-plus/test";
import { ST, type Fighter } from "#/sim/index.ts";
import { CARDS, SYSTEM, type Fall } from "#/tuning/index.ts";
import { enter, rig, struck, type Rig } from "./index.ts";

const HOLD = 160;

function felledBy(id: string): Fighter {
  const c = CARDS.get(id)!;
  const r = rig([c.machine, null, 1, null], { dist: 40 });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  foe.downValue = SYSTEM.damage.brink;
  r.play([enter(me, c)]);
  for (let i = 0; i < HOLD && !foe.yellowLock; i++) r.play(["5"]);
  expect(foe.yellowLock, id).toBe(1);
  return foe;
}

const WAYS: Record<string, Fall> = {
  "halyard.main": "drill",
  "bollard.sub": "hurl",
  "halyard.cs": "pierce",
  "kedge.main.a": "slump",
  "halyard.spshot": "sweep",
};

describe("ダウン", () => {
  test("強制ダウンの落ち方は、当たった弾で変わる", () => {
    for (const [id, fall] of Object.entries(WAYS)) expect(felledBy(id).fall, id).toBe(fall);
  });
  test("水平に飛ばす弾は遠くへ、爆発は高く、連射はその場へ落とす", () => {
    const speed = (id: string): [across: number, up: number] => {
      const f = felledBy(id);
      return [Math.hypot(f.vx, f.vz), f.vy];
    };
    const [plain, blast, hard, light] = [
      speed("halyard.main"),
      speed("bollard.sub"),
      speed("halyard.cs"),
      speed("kedge.main.a"),
    ];
    expect(hard[0]).toBeGreaterThan(plain[0] * 1.5);
    expect(blast[1]).toBeGreaterThan(plain[1] * 1.2);
    expect(light[0]).toBeLessThan(plain[0] / 2);
  });
});

describe("受け身", () => {
  const recovers = (way: string, y: number): { me: Fighter; from: Fighter; r: Rig } => {
    const r = rig([0, null, 1, null], { dist: 70 });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    struck(r.w, me, foe, "knock", 0, 1, false, y);
    for (let i = 0; i < HOLD && me.state !== ST.ukemi; i++) r.play([i % 2 ? `${way}C` : way]);
    expect(me.state).toBe(ST.ukemi);
    const from = { ...me };
    r.play([`${way}*${SYSTEM.react.ukemi.frames - 1}`]);
    return { me, from, r };
  };
  test("レバーを入れても入れなくても、機体1つ分より高く上がりながら動く", () => {
    for (const y of [0, 40])
      for (const way of ["5", "8", "2", "6", "4"]) {
        const { me, from } = recovers(way, y);
        expect(me.y - from.y, way).toBeGreaterThan(SYSTEM.body.height);
        expect(Math.hypot(me.x - from.x, me.z - from.z), way).toBeGreaterThan(
          SYSTEM.body.radius * 4,
        );
      }
  });
  test("レバーを入れた方向へ動く", () => {
    const [right, left] = ["6", "4"].map((way) => recovers(way, 0));
    const dot =
      (right!.me.x - right!.from.x) * (left!.me.x - left!.from.x) +
      (right!.me.z - right!.from.z) * (left!.me.z - left!.from.z);
    expect(dot).toBeLessThan(0);
  });
});
