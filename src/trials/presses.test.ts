import { describe, expect, test } from "vite-plus/test";
import { BTN, ST, packPad, setState, spec, type Fighter } from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, type Weapon } from "#/tuning/index.ts";
import { rig, struck, type Rig } from "./drive.ts";

const ALL = MACHINES.map((m, machine) => ({ name: m.id, machine }));
const LONG = 200;

interface Stand {
  r: Rig;
  me: Fighter;
  foe: Fighter;
}

function alone(machine: number): Stand {
  const r = rig([machine, null, 0, null], { dist: 160, training: true });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  me.ammo = me.ammo.map(() => 9);
  return { r, me, foe };
}

const word = (btn: number, x: -1 | 0 | 1 = 0, y: -1 | 0 | 1 = 0): number => packPad({ x, y, btn });

const runs = (f: Fighter, weapon: Weapon): boolean =>
  f.action !== null && CARDS.get(f.action.id)!.weapon === weapon;

const BUTTONS = {
  ジャンプ: { btn: BTN.jump, came: (f: Fighter) => f.state === ST.rise },
  サブ: { btn: BTN.sub, came: (f: Fighter) => runs(f, "sub") },
  特射: { btn: BTN.spShot, came: (f: Fighter) => runs(f, "spShot") },
  特格: { btn: BTN.spMelee, came: (f: Fighter) => runs(f, "spMelee") },
};

const BOUND: Record<string, (s: Stand) => void> = {
  よろけ: ({ r, me, foe }) => struck(r.w, me, foe, "stagger", 0, 1, false),
  空中のよろけ: ({ r, me, foe }) => struck(r.w, me, foe, "stagger", 0, 1, false, 60),
  スタン: ({ r, me, foe }) => struck(r.w, me, foe, "stun", 0, 1, false),
  着地: ({ me }) => {
    me.boost = 0;
    setState(me, ST.land, SYSTEM.landing.overheat);
  },
  起き上がり: ({ me }) => setState(me, ST.getUp, SYSTEM.react.getUp),
  盾で受けた後: ({ me }) => setState(me, ST.guardHit, SYSTEM.react.guardLock),
};

function press(
  { r, me }: Stand,
  hold: number,
  from: number,
  to: number,
  came: (f: Fighter) => boolean,
): number {
  for (let i = 0; i < LONG; i++) {
    r.step([i >= from && i < to ? hold : word(0)]);
    if (came(me)) return i;
  }
  return -1;
}

const freeAt = (machine: number, bind: (s: Stand) => void): number => {
  const s = alone(machine);
  bind(s);
  return press(s, word(0), 0, 0, (f) => f.state === ST.ground || f.state === ST.fall);
};

describe("押しているボタン", () => {
  for (const [state, bind] of Object.entries(BOUND))
    test.each(Object.entries(BUTTONS))(
      `${state}の間から %s を押し続けると、動けるようになった次のコマで出る`,
      (_, { btn, came }) => {
        for (const { name, machine } of ALL) {
          const free = freeAt(machine, bind);
          const s = alone(machine);
          bind(s);
          expect(press(s, word(btn), 2, LONG, came), name).toBe(free + 1);
        }
      },
    );

  test("動けるようになる前に離すと、出ない", () => {
    for (const { name, machine } of ALL) {
      const free = freeAt(machine, BOUND["よろけ"]!);
      const s = alone(machine);
      BOUND["よろけ"]!(s);
      expect(press(s, word(BTN.jump), 2, free - 1, BUTTONS.ジャンプ.came), name).toBe(-1);
    }
  });

  test("ほかのボタンを短く押しても、押し続けているジャンプは消えない", () => {
    for (const { name, machine } of ALL) {
      const free = freeAt(machine, BOUND["よろけ"]!);
      const s = alone(machine);
      BOUND["よろけ"]!(s);
      let at = -1;
      for (let i = 0; i < LONG && at < 0; i++) {
        const mashes = i > 3 && i < 8 ? BTN.shot : 0;
        s.r.step([word(i > 1 ? BTN.jump | mashes : 0)]);
        if (s.me.state === ST.rise) at = i;
      }
      expect(at, name).toBe(free + 1);
    }
  });

  test("受け身に使ったジャンプを押し続けると、受け身から上昇する", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      struck(s.r.w, s.me, s.foe, "knock", 0, 1, false, 60, { push: 1, lift: 0.8 });
      const up = press(s, word(BTN.jump), 2, LONG, (f) => f.state === ST.ukemi);
      expect(up, name).toBeGreaterThan(0);
      expect(press(s, word(BTN.jump), 0, LONG, BUTTONS.ジャンプ.came), name).toBe(
        SYSTEM.react.ukemi.lock,
      );
    }
  });

  test("受け身を短く押すだけなら、上昇しない", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      struck(s.r.w, s.me, s.foe, "knock", 0, 1, false, 60, { push: 1, lift: 0.8 });
      for (let i = 0; i < LONG && s.me.state !== ST.ukemi; i++)
        s.r.step([word(i > 20 ? BTN.jump : 0)]);
      expect(press(s, word(BTN.jump), 0, 5, BUTTONS.ジャンプ.came), name).toBe(-1);
    }
  });
});

describe("止められた上昇とBD", () => {
  const RISE = "5C*20";
  const DASH = "8C*3 8*2 8C*20";

  test.each([
    ["上昇", RISE, ST.rise],
    ["BD", DASH, ST.dash],
  ] as const)("%s の途中でよろけても、押し続けていれば続きが出る", (_, script, state) => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      s.r.play([script]);
      expect(s.me.state, name).toBe(state);
      BOUND["よろけ"]!(s);
      expect(
        press(s, word(BTN.jump), 0, LONG, (f) => f.state === state),
        name,
      ).toBeGreaterThan(0);
    }
  });

  test("自分で着地した時は、押し続けていても飛び直さない", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      s.r.play([RISE]);
      s.me.boost = 1;
      let landed = false;
      for (let i = 0; i < 600; i++) {
        s.r.step([word(BTN.jump)]);
        landed ||= s.me.state === ST.land;
        if (landed) expect(s.me.state, name).not.toBe(ST.rise);
      }
      expect(landed, name).toBe(true);
    }
  });

  test("ブーストが切れてから押し続けたジャンプは、着地の硬直が明けたら出る", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      Object.assign(s.me, { y: 40, grounded: 0, boost: 0 });
      setState(s.me, ST.fall);
      let landed = false;
      let rose = false;
      for (let i = 0; i < 600 && !rose; i++) {
        s.r.step([word(i > 2 ? BTN.jump : 0)]);
        landed ||= s.me.state === ST.land;
        rose = s.me.state === ST.rise;
        if (rose) expect(landed, name).toBe(true);
      }
      expect(rose, name).toBe(true);
    }
  });
});

describe("押し続けに別の意味がある操作", () => {
  test("よろけの間から射撃を押し続けると、メインは出ずに溜まり、離すとチャージが出る", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      BOUND["よろけ"]!(s);
      const full = MACHINES[machine]!.charge.shot;
      for (let i = 0; i < full + 4; i++) {
        s.r.step([word(i > 1 ? BTN.shot : 0)]);
        expect(s.me.action, name).toBeNull();
      }
      s.r.step([word(0)]);
      expect(s.me.action?.id, name).toBe(spec(s.me).actions.chargeShot.id);
    }
  });

  test("格闘の押し続けは、格闘チャージを持つ機体だけ溜めになる", () => {
    for (const { name, machine } of ALL) {
      const free = freeAt(machine, BOUND["よろけ"]!);
      const s = alone(machine);
      BOUND["よろけ"]!(s);
      const at = press(s, word(BTN.melee), 2, LONG, (f) => f.meleeKey !== "" || f.action !== null);
      expect(at, name).toBe(MACHINES[machine]!.actions.chargeMelee ? -1 : free + 1);
    }
  });

  test("よろけの間に入れて倒し続けたステップと盾は、動けるようになったら出る", () => {
    for (const { name, machine } of ALL)
      for (const [script, held, state] of [
        ["5*2 6*2 5*2 6*2", word(0, 1), ST.step],
        ["5*2 2*3 8*2", word(0, 0, 1), ST.guard],
      ] as const) {
        const s = alone(machine);
        BOUND["よろけ"]!(s);
        s.r.play([script]);
        expect(
          press(s, held, 0, LONG, (f) => f.state === state),
          name,
        ).toBeGreaterThan(0);
      }
  });

  test("一度戻したレバーは、同じ向きへ倒し直しても、前の盾を呼び戻さない", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      BOUND["よろけ"]!(s);
      s.r.play(["2*3 8*3 5*14"]);
      expect(
        press(s, word(0, 0, 1), 0, LONG, (f) => f.state === ST.guard),
        name,
      ).toBe(-1);
    }
  });

  test("出せない盾は、レバーを倒し続けても後から急に出ない", () => {
    for (const { name, machine } of ALL) {
      const s = alone(machine);
      s.me.guardCooldown = SYSTEM.react.guardCooldown;
      s.r.play(["2*3"]);
      expect(
        press(s, word(0, 0, 1), 0, LONG, (f) => f.state === ST.guard),
        name,
      ).toBe(-1);
    }
  });
});

test("短く押した入力は、溜めた格闘を離しても消えない", () => {
  for (const { name, machine } of ALL.filter((m) => !MACHINES[m.machine]!.actions.chargeMelee)) {
    const s = alone(machine);
    s.r.play([`5B*${MACHINES[machine]!.charge.melee + 60}`]);
    BOUND["着地"]!(s);
    s.r.play(["5BC*3", "5"]);
    expect(press(s, word(0), 0, 0, BUTTONS.ジャンプ.came), name).toBeGreaterThan(0);
  }
});
