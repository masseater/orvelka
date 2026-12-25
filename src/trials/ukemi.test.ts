import { describe, expect, test } from "vite-plus/test";
import { ST, UKEMI, applyHit, rouseIn, type Fighter, type Hit } from "#/sim/index.ts";
import {
  HIT_KINDS,
  MACHINES,
  REACTIONS,
  SYSTEM,
  untechable,
  type HitKind,
} from "#/tuning/index.ts";
import { rig, type Rig } from "./drive.ts";

const AROUND: [string, number, number][] = [
  ["8", 0, 1],
  ["9", 1, 1],
  ["6", 1, 0],
  ["3", 1, -1],
  ["2", 0, -1],
  ["1", -1, -1],
  ["4", -1, 0],
  ["7", -1, 1],
];
const HIGH = 20;
const LOW = { lift: 0.8 };
const FELLED: readonly Partial<Hit>[] = [
  ...HIT_KINDS.filter(untechable).map((hit) => ({ hit })),
  { down: 9 },
];
const TECHED = HIT_KINDS.flatMap((hit) => {
  const r = REACTIONS[hit];
  return r.state === "knock" && r.ukemi ? [[hit, r.ukemi] as const] : [];
});

function thrown(
  o: Partial<Hit> = {},
  y = 0,
  st: Fighter["state"] = ST.fall,
): { r: Rig; me: Fighter; foe: Fighter } {
  const r = rig([0, null, 0, null], { dist: 90 });
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  if (y) Object.assign(me, { y, grounded: 0, state: st });
  applyHit(r.w, {
    victim: me,
    attacker: foe,
    dmg: 1,
    corr: 0,
    down: 0,
    hit: "knock",
    flinch: 1,
    slow: 0,
    fromX: foe.x,
    fromZ: foe.z,
    above: false,
    dirX: 0,
    dirZ: 1,
    push: 0,
    lift: 0,
    melee: true,
    stop: 0,
    rate: 1,
    heavy: false,
    remote: false,
    source: "",
    shot: 0,
    x: me.x,
    y: 9,
    z: me.z,
    ...o,
  });
  return { r, me, foe };
}

function until(r: Rig, me: Fighter, script: string, st: number, rest = 200): number {
  let at = -1;
  r.play([script], rest, () => {
    if (at < 0 && me.state === st) at = r.w.frame;
  });
  return at;
}

const upTo = (r: Rig, me: Fighter, script: string, done: () => boolean): void => {
  for (let i = 0; i < 300 && !done(); i++) r.play([script]);
  expect([me.state, done()]).toEqual([me.state, true]);
};

describe("受け身", () => {
  test("ジャンプで、立て直せる最初の瞬間に出る。早めの一押しでも、押し続けてもよい", () => {
    for (const [hit, ukemi] of TECHED)
      for (const script of ["C*90", "5*12 C", `5*${ukemi - 1} C`]) {
        const { r, me } = thrown({ hit });
        expect([hit, script, until(r, me, script, ST.ukemi)]).toEqual([hit, script, ukemi]);
      }
  });
  test("高く打ち上げられたら、昇っているあいだは出ない。落ち始めた瞬間に出る", () => {
    for (const lift of [2.7, 3.4]) {
      const { r, me } = thrown({ lift });
      let top = 0;
      r.play(["C*160"], 0, () => {
        if (me.state === ST.knock) top = me.y;
      });
      const again = thrown({ lift });
      expect([lift, until(again.r, again.me, "C*160", ST.ukemi)]).toEqual([
        lift,
        Math.ceil(lift / SYSTEM.react.knockGravity),
      ]);
      expect(top).toBeGreaterThan((lift * lift) / (2 * SYSTEM.react.knockGravity) - lift - 1);
    }
  });
  test("あと何コマで出せるかを返す。0 になった瞬間に出る。受け身の取れないダウンは、ずっと出せない", () => {
    for (const lift of [0, 3.4]) {
      const { r, me } = thrown({ lift });
      const left: number[] = [];
      r.play(["C*90"], 0, () => {
        if (me.state === ST.knock) left.push(rouseIn(me));
      });
      expect(left.at(-1)).toBe(1);
      expect(left.every((n, i) => !i || n === left[i - 1]! - 1)).toBe(true);
    }
    for (const o of FELLED) {
      const { me } = thrown(o);
      expect([o, rouseIn(me)]).toEqual([o, Infinity]);
    }
  });
  test("当たる直前に避けようとした入力で出ないよう、当たってすぐの一押しは数えない。当たって止まっているあいだからでも、押し続ければ出る", () => {
    for (const [hit, ukemi] of TECHED) {
      for (const script of ["C", `5*${SYSTEM.input.ukemiAfter - 3} C`]) {
        const { r, me } = thrown({ hit });
        expect([hit, script, until(r, me, script, ST.ukemi)]).toEqual([hit, script, -1]);
      }
      const { r, me } = thrown({ hit, stop: SYSTEM.react.hitstop });
      expect(me.hitstop).toBeGreaterThan(0);
      expect([hit, until(r, me, "C*90", ST.ukemi)]).toEqual([hit, ukemi + SYSTEM.react.hitstop]);
    }
  });
  test("受け身を取れるようになる前には、どの高さで、どれだけ弱く飛ばされても、地面に着かない。浮いているところを撃たれても同じ", () => {
    const shots: [HitKind, HitKind, number][] = [
      ["stagger", "float", 60],
      ["stun", "float", 60],
    ];
    for (const [hit, kind, ukemi] of [...TECHED.map(([k, n]) => [k, k, n] as const), ...shots])
      for (const y of [0, 5, 25]) {
        if (hit !== kind && !y) continue;
        const { r, me } = thrown({ melee: hit === kind, hit, lift: 0.4 }, y, ST.knock);
        let [low, fast] = [Infinity, 0];
        r.play([`C*${ukemi - 1}`], 0, () => {
          low = Math.min(low, me.y);
          fast = Math.max(fast, -me.vy);
        });
        expect([y, hit, me.reaction, low > 0, fast <= SYSTEM.react.launched.sink]).toEqual([
          y,
          hit,
          kind,
          true,
          true,
        ]);
        r.play(["C"]);
        expect([y, hit, me.state]).toEqual([y, hit, ST.ukemi]);
      }
  });
  test("射撃と格闘、当たる前から押していたジャンプでは出ない", () => {
    const { r, me } = thrown();
    expect(until(r, me, "5*4 A 5 B 5*20 A 5 B 5*4", ST.ukemi)).toBe(-1);
    const held = rig([0, null, 0, null], { dist: 90 });
    const f = held.w.fighters[0]!;
    held.play(["C*6"]);
    f.state = ST.knock;
    f.stateFrame = 0;
    expect(until(held, f, "C*80", ST.ukemi)).toBe(-1);
  });
  test("レバーを入れていると、その方向へ跳ぶか、低く飛ばされて地面に着いた瞬間に滑る。入れなければその場", () => {
    for (const y of [0, HIGH]) {
      for (const [d, x, z] of AROUND) {
        const { r, me } = thrown(LOW, y);
        upTo(r, me, `${d}C`, () => me.state === ST.ukemi);
        const [kind, from] = [me.ukemi, [me.x, me.z] as const];
        upTo(r, me, d, () => me.state !== ST.ukemi);
        const [dx, dz] = [me.x - from[0], from[1] - me.z];
        const l = Math.hypot(x, z);
        expect([y, d, kind]).toEqual([y, d, y ? UKEMI.leap : UKEMI.slide]);
        expect((dx * x + dz * z) / l).toBeGreaterThan(24);
        expect(Math.abs(dx * z - dz * x) / l).toBeLessThan(2);
      }
      const { r, me } = thrown(LOW, y);
      upTo(r, me, "C", () => me.state === ST.ukemi);
      const from = [me.x, me.z] as const;
      expect(me.ukemi).toBe(y ? UKEMI.spot : UKEMI.kneel);
      upTo(r, me, "5", () => me.state !== ST.ukemi);
      expect(Math.hypot(me.x - from[0], me.z - from[1])).toBeLessThan(1);
    }
  });
  test("受け身の取れないダウンと、強制ダウンからは出ない", () => {
    for (const o of FELLED) {
      const { r, me } = thrown(o);
      expect([o, until(r, me, "6C*120", ST.ukemi)]).toEqual([o, -1]);
    }
  });
  test("誘導を切り、ブーストを半分まで戻す。半分より多ければ増やさない", () => {
    const half = SYSTEM.boostMax * SYSTEM.react.ukemi.refill;
    for (const [had, then] of [
      [0, half],
      [half + 900, half + 900],
    ] as const) {
      const { r, me } = thrown();
      me.boost = had;
      upTo(r, me, "C", () => me.state === ST.ukemi);
      expect(me.boost).toBe(then);
    }
    const { r, me } = thrown({}, HIGH);
    r.play(["5*34 C 5*11", undefined, "5*28 A"]);
    const shot = r.w.shots.find((s) => s.target === me.slot)!;
    expect(shot.tracking).toBe(1);
    upTo(r, me, "5", () => me.state === ST.ukemi);
    expect(shot.tracking).toBe(0);
  });
  test("無敵は無い。滑っても跳んでも、着地の隙で終わる", () => {
    for (const y of [0, HIGH]) {
      const { r, me } = thrown(LOW, y);
      let safe = 0;
      let idle = 0;
      r.play(["6C*90"], 120, () => {
        if (me.state === ST.ukemi && me.invincibleLeft > 0) safe++;
        if (me.state === ST.land) idle++;
      });
      expect([y, safe, idle]).toEqual([y, 0, SYSTEM.landing.base]);
    }
  });
});

describe("起き上がり", () => {
  const lying = (): { r: Rig; me: Fighter } => {
    const { r, me } = thrown({ hit: "dust" });
    upTo(r, me, "5", () => me.state === ST.down);
    return { r, me };
  };
  test("ジャンプかレバーで跳ね起きる。レバーを入れていれば、その方向へ大きく動く", () => {
    for (const [script, x, z] of [["C", 0, 0], ...AROUND, ["6C", 1, 0]] as [
      string,
      number,
      number,
    ][]) {
      const { r, me } = lying();
      upTo(r, me, script, () => me.state === ST.getUp);
      const from = [me.x, me.z] as const;
      const start = r.w.frame;
      upTo(r, me, script.replace("C", "") || "5", () => me.state !== ST.getUp);
      expect([script, r.w.frame - start]).toEqual([script, SYSTEM.react.popUp.frames]);
      expect(me.invincibleLeft).toBe(SYSTEM.react.wakeInvincible);
      upTo(r, me, "5", () => me.state === ST.ground);
      expect([script, r.w.frame - start]).toEqual([script, 58]);
      const [dx, dz] = [me.x - from[0], from[1] - me.z];
      const l = Math.hypot(x, z) || 1;
      if (x || z) expect((dx * x + dz * z) / l).toBeGreaterThan(24);
      else expect(Math.hypot(dx, dz)).toBeLessThan(1);
    }
  });
  test("射撃と格闘では起きない。放っておくと、その場でゆっくり起きる", () => {
    const { r, me } = lying();
    const start = r.w.frame;
    const up = until(r, me, "5*50 A 5 B 5", ST.getUp);
    expect(up - start).toBe(SYSTEM.react.downMax);
    expect(me.state).toBe(ST.ground);
  });
  test("壁ぎわでも、段の上でも、めり込まずに起きる", () => {
    for (let stage = 0; stage < 3; stage++) {
      for (const m of [0, 2]) {
        const r = rig([m, null, 0, null], { stage, dist: 60 });
        const me = r.w.fighters[0]!;
        for (const [d] of AROUND) {
          Object.assign(me, {
            state: ST.down,
            stateFrame: SYSTEM.react.downMin,
            yellowLock: 1,
            vx: 0,
            vz: 0,
            y: 0,
            grounded: 1,
          });
          r.play([`${d} ${d}*70`]);
          expect([MACHINES[m]!.id, stage, d, me.y >= 0, Number.isFinite(me.x)]).toEqual([
            MACHINES[m]!.id,
            stage,
            d,
            true,
            true,
          ]);
        }
      }
    }
  });
});
