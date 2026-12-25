import { Cpu } from "#/ai/index.ts";
import type { Action } from "#/controls/index.ts";
import { TOLD, lane } from "#/hud/index.ts";
import { ALERT, Brush, INK, LEAN, SALT, SEA, alpha } from "#/lettering/index.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  UKEMI,
  bySlot,
  createFighter,
  groundAt,
  isReacting,
  packPad,
  spec as machineOf,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, actionsOf, machineIndex, meleeBy } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { Score, Steps, type Beat } from "./goal.ts";

type Name = (a: Action) => string;
type Hand = (d: Drill, w: World, f: Fighter) => number;
type Verdict = { ok: boolean; note: string } | null;

export interface DrillSpec {
  id: string;
  name: string;
  goal: readonly Beat[];
  need: number;
  slots: (number | null)[];
  at: ([number, number] | null)[];
  hands: (Hand | null)[];
  ex?: boolean;
  reseat?: boolean;
  judge: (d: Drill, w: World, me: Fighter, k: Name) => Verdict;
}

const HOP = 130;
const SAYS = words(
  {
    walk: "歩く",
    shoot: "撃つ",
    slash: "斬る",
    hop: "跳ぶ",
    aim: "狙いを替える",
    dash: "ブーストダッシュ",
    land: "早めに降りる",
    glide: "慣性ジャンプ",
    punish: "着地を取る",
    step: "ステップで誘導を切る",
    guard: "盾で受ける",
    ukemi: "受け身を取る",
    triple: "射撃、ダッシュ、射撃",
    drop: "落ちながら撃つ",
    call: "支援機を呼んで落ちる",
    charge: "溜め撃ちで隙を消す",
    muzzle: "格闘を射撃で終える",
    rush: "格闘から乱舞へ",
    rainbow: "格闘をステップでつなぐ",
    turn: "別の格闘へ切り替える",
    burst: "覚醒",
    morph: "変形して撃つ",
    spar: "仕上げ",
  },
  {
    walk: "Walk",
    shoot: "Shoot",
    slash: "Slash",
    hop: "Jump",
    aim: "Switch target",
    dash: "Boost dash",
    land: "Land early",
    glide: "Momentum jump",
    punish: "Punish a landing",
    step: "Step out of homing",
    guard: "Shield",
    ukemi: "Air recovery",
    triple: "Shoot, dash, shoot",
    drop: "Shoot while falling",
    call: "Call and drop",
    charge: "Charge cancel",
    muzzle: "Melee to shot",
    rush: "Melee to flurry",
    rainbow: "Step cancel",
    turn: "Switch melee",
    burst: "Burst",
    morph: "Shoot in flight form",
    spar: "Final spar",
  },
);
const WHEN = words(
  {
    air: "空中",
    hit: "命中",
    shot: "弾が来る",
    blown: "吹き飛ぶ",
    lands: "敵の着地",
    spare: "ブースト50%以上で着地",
  },
  {
    air: "In the air",
    hit: "Hit",
    shot: "Shot incoming",
    blown: "Blown away",
    lands: "Enemy lands",
    spare: "Land with 50% boost",
  },
);
const NOTE = words(
  {
    fell: "落下",
    airShot: "跳んでから撃つ",
    airCall: "跳んでから呼ぶ",
    straight: "最初はレバーを入れずに押す",
    sooner: "最後の段より前に押す",
    hit: "命中",
    unfolded: "当てる前に解けた。前へ2回で敵に向き直る",
    stiff: (n: number) => `硬直 ${n}F`,
    spent: (n: number, left: number) => `硬直 ${n}F　残り ${left}%`,
    letGo: "レバーを離してから跳ぶ",
    farther: (far: number, key: string) => `${far}m　${key} を長めに押し、逆へは入れない`,
    caught: "着地に命中",
    late: (n: number) => `${n}F 遅い`,
    wait: "跳ぶのを待つ",
    early: "早い。降り始めてから撃つ",
    missed: "外れた。降り始めてから撃つ",
    broke: "誘導が切れた",
    dodge: "弾が届く前に踏む",
    raise: "早めに構える",
    drift: "レバーを入れておくと、その方向へ離れる",
    away: "離れた",
    hasty: "早い。落ち始めてから押す",
    prone: (key: string) => `倒れる前に ${key}`,
    down: "ダウン",
    drained: "ブースト切れ。最初のダッシュを短くする",
    cut: "打ち切った",
    release: "技を出した直後に離す",
    felled: "強制ダウン",
    dealt: (n: number) => `${n} ダメージ`,
    linked: "つながった",
    turned: "切り替えた",
    sideways: "最初はレバーを横に入れて押す",
    finisher: "大技",
  },
  {
    fell: "Dropped",
    airShot: "Jump first, then shoot",
    airCall: "Jump first, then call",
    straight: "Start without a direction",
    sooner: "Press before the last hit",
    hit: "Hit",
    unfolded: "Changed back too soon. Tap forward twice to face the enemy.",
    stiff: (n: number) => `${n}F recovery`,
    spent: (n: number, left: number) => `${n}F recovery, ${left}% left`,
    letGo: "Let go of the direction, then jump",
    farther: (far: number, key: string) => `${far}m. Hold ${key} longer and don't steer back.`,
    caught: "Landing punished",
    late: (n: number) => `${n}F late`,
    wait: "Wait for the jump",
    early: "Too early. Shoot as they fall.",
    missed: "Missed. Shoot as they fall.",
    broke: "Homing broken",
    dodge: "Step before it reaches you",
    raise: "Raise it sooner",
    drift: "Hold a direction to drift that way",
    away: "Recovered",
    hasty: "Too early. Press as you start to fall.",
    prone: (key: string) => `${key} before you hit the ground`,
    down: "Down",
    drained: "Out of boost. Shorten the first dash.",
    cut: "Canceled",
    release: "Release right after the move",
    felled: "Hard knockdown",
    dealt: (n: number) => `${n} damage`,
    linked: "Linked",
    turned: "Switched",
    sideways: "Start with a side input",
    finisher: "Burst attack",
  },
);

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
const good = (note = ""): Verdict => ({ ok: true, note });
const bad = (note: string): Verdict => ({ ok: false, note });
const mine = (w: World, t: string, slot = 0) => w.events.find((e) => e.t === t && e.a === slot);
const fired = (w: World, weapon: string): boolean =>
  w.events.some(
    (e) => e.t === "shoot" && e.a === 0 && CARDS.get(e.s.split("|")[0]!)?.weapon === weapon,
  );
const dropped = (
  w: World,
  me: Fighter,
  since: number | undefined,
  within: number,
  slip: string,
): Verdict =>
  fired(w, "main") && w.frame - (since ?? -99) < within
    ? me.grounded
      ? bad(slip)
      : good(NOTE.fell)
    : null;
const landed = (w: World, by = 0) => w.events.find((e) => e.t === "hit" && e.b === by);
const blade = (w: World): string =>
  /^[a-z]+\.([a-z]+)$/.exec(landed(w)?.s.split("|")[0] ?? "")?.[1] ?? "";
const slashed = (w: World): boolean => /^[nfsbd]$/.test(blade(w));
const stray = (w: World, me: Fighter): Verdict => {
  const by = blade(w);
  if (by === "f" || by === "b" || by === "d") return bad(NOTE.straight);
  return (by === "n" || by === "s") && me.meleeStage === meleeBy(me.machine, by).stages.length - 1
    ? bad(NOTE.sooner)
    : null;
};

const idle: Hand = () => NEUTRAL;
const hop: Hand = (d) => {
  const k = d.clock % 300;
  const x = d.clock % 600 < 300 ? 1 : -1;
  return k < 40 || k > 189
    ? NEUTRAL
    : k < 44
      ? pad(x, 0, BTN.jump)
      : k < 84 || k > 87
        ? pad(0, 0, BTN.jump)
        : NEUTRAL;
};
const shoot =
  (every: number, btn: number = BTN.shot): Hand =>
  (d) =>
    pad(0, 0, d.clock % every === 40 ? btn : 0);
const cpu =
  (level: number): Hand =>
  (d, w, f) =>
    (d.minds[f.slot] ??= new Cpu(f.slot, level, 11 + f.slot)).think(w);

const GOAL = { top: 172, tall: 40, pad: 72 } as const;
const TOLD_FOR = 150;
const FLURRIED = machineIndex("fid");
const FALLER = machineIndex("skipjack");
const F = 60;
const QUICK = 45;
const LYING = 20;
const STROLL = 40;
const HERE: [number, number] = [50, 150];
const ahead = (far: number, side = 0): [number, number] => [HERE[0] + side, HERE[1] + far];
const FAR = ahead(84);

export const flight = (machine: number): DrillSpec => ({
  id: "morph",
  reseat: true,
  name: SAYS.morph,
  need: 3,
  slots: [machine, null, 1, null],
  at: [HERE, null, FAR, null],
  hands: [null, null, idle, null],
  goal: [{ keys: ["jump"], hold: 1 }, { stick: "any", how: "twice" }, { keys: ["shot"] }],
  judge: (d, w, me) => {
    if (mine(w, "morph")?.v === 1) d.memo.fly = 1;
    if (me.state === ST.morph) d.memo.on = w.frame;
    if (!d.memo.fly) return null;
    const hit = CARDS.get(landed(w)?.s.split("|")[0] ?? "")?.fly;
    if (!hit && w.frame - d.memo.on! < 50) return null;
    d.memo.fly = 0;
    return hit ? good(NOTE.hit) : bad(NOTE.unfolded);
  },
});

export const DRILLS: readonly DrillSpec[] = [
  {
    id: "walk",
    name: SAYS.walk,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ stick: "any" }],
    judge: (d, _w, me) => {
      const on = me.state === ST.ground && (me.input.x !== 0 || me.input.y !== 0);
      d.memo.on = on ? (d.memo.on ?? 0) + 1 : 0;
      return on && d.memo.on % STROLL === 0 ? good() : null;
    },
  },
  {
    id: "shoot",
    name: SAYS.shoot,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["shot"] }],
    judge: (_d, w) => (landed(w) ? good(NOTE.hit) : null),
  },
  {
    id: "slash",
    reseat: true,
    name: SAYS.slash,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["melee"] }],
    judge: (d, w) => (slashed(w) && d.fresh(2) ? good(NOTE.hit) : null),
  },
  {
    id: "hop",
    name: SAYS.hop,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["jump"] }],
    judge: (_d, w) => (mine(w, "jump") ? good() : null),
  },
  {
    id: "aim",
    name: SAYS.aim,
    need: 3,
    slots: [0, null, 1, 2],
    at: [HERE, null, ahead(84, -40), ahead(84, 40)],
    hands: [null, null, idle, idle],
    goal: [{ keys: ["search"] }],
    judge: (d, _w, me) => {
      const was = d.memo.eye ?? me.target;
      d.memo.eye = me.target;
      return was === me.target ? null : good();
    },
  },
  {
    id: "dash",
    name: SAYS.dash,
    need: 4,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ stick: "any", keys: ["jump"], how: "twice" }],
    judge: (_d, w) => (mine(w, "dash") ? good() : null),
  },
  {
    id: "land",
    name: SAYS.land,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["jump"] }, { when: WHEN.spare }],
    judge: (d, _w, me) => {
      if (me.state !== ST.land || d.was.state === ST.land) return null;
      const left = d.was.boost / SYSTEM.boostMax;
      if (d.was.state === ST.ground || left > 0.97) return null;
      return left >= 0.5
        ? good(NOTE.stiff(me.stateLength))
        : bad(NOTE.spent(me.stateLength, Math.round(left * 100)));
    },
  },
  {
    id: "glide",
    name: SAYS.glide,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [
      { stick: "any", keys: ["jump"], how: "twice" },
      { stick: "off", keys: ["jump"], hold: 10 },
      { when: `${HOP}m` },
    ],
    judge: (d, w, me, k) => {
      const hop = mine(w, "jump");
      if (me.state === ST.rise && d.was.state !== ST.rise)
        Object.assign(d.memo, { x: me.x, z: me.z, up: 0 });
      if (hop) d.memo.up = hop.v === 1 ? 1 : 0;
      if (hop?.v === 2) return bad(NOTE.letGo);
      if (!d.memo.up || me.state === ST.rise || me.state === ST.fall) return null;
      d.memo.up = 0;
      const far = Math.round(Math.sqrt((me.x - d.memo.x!) ** 2 + (me.z - d.memo.z!) ** 2));
      if (far > HOP) return good(`${far}m`);
      return me.state === ST.land || me.state === ST.ground
        ? bad(NOTE.farther(far, k("jump")))
        : null;
    },
  },
  {
    id: "punish",
    name: SAYS.punish,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, hop, null],
    goal: [{ when: WHEN.lands, keys: ["shot"] }],
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (mine(w, "shoot")) d.memo.shot = w.frame;
      if (foe.state === ST.land) d.memo.down = w.frame;
      if (me.landingsCaught > d.memo.caught!) {
        delete d.memo.shot;
        return good(NOTE.caught);
      }
      if (landed(w) && d.fresh(2)) {
        delete d.memo.shot;
        const late = w.frame - (d.memo.down ?? -999);
        return bad(
          d.was.foeState === ST.ground && late < 60
            ? NOTE.late(late)
            : d.was.foeState === ST.ground
              ? NOTE.wait
              : NOTE.early,
        );
      }
      if (d.memo.shot === undefined || w.frame - d.memo.shot < 46) return null;
      delete d.memo.shot;
      return bad(NOTE.missed);
    },
  },
  {
    id: "step",
    name: SAYS.step,
    need: 3,
    slots: [0, null, 2, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(110), null],
    goal: [{ when: WHEN.shot, stick: "any", how: "twice" }],
    judge: (d, w, me) => {
      const on = w.shots.filter((s) => s.target === 0 && s.tracking > 0).length;
      const was = d.memo.on ?? 0;
      d.memo.on = on;
      if (me.state === ST.step && me.stateFrame <= 3 && was > on) return good(NOTE.broke);
      return mine(w, "hit") ? bad(NOTE.dodge) : null;
    },
  },
  {
    id: "guard",
    name: SAYS.guard,
    need: 3,
    slots: [0, null, 2, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(130), null],
    goal: [{ when: WHEN.shot, stick: "guard" }],
    judge: (_d, w) => (mine(w, "guard") ? good() : mine(w, "hit") ? bad(NOTE.raise) : null),
  },
  {
    id: "ukemi",
    name: SAYS.ukemi,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(240, BTN.spShot), null],
    goal: [{ when: WHEN.blown, keys: ["jump"] }],
    judge: (d, w, me, k) => {
      const up = mine(w, "ukemi");
      if (up) return good(up.v === UKEMI.spot || up.v === UKEMI.kneel ? NOTE.drift : NOTE.away);
      if (me.state === ST.knock)
        d.memo.early = d.was.state === ST.knock && (d.memo.early || me.ukemiPress > 0) ? 1 : 0;
      return me.state === ST.down && d.was.state === ST.knock
        ? bad(d.memo.early ? NOTE.hasty : NOTE.prone(k("jump")))
        : null;
    },
  },
  {
    id: "triple",
    reseat: true,
    name: SAYS.triple,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(70), null],
    hands: [null, null, idle, null],
    goal: [
      { keys: ["shot"] },
      { keys: ["jump"], how: "twice" },
      { keys: ["shot"] },
      { keys: ["jump"], how: "twice" },
      { keys: ["shot"] },
    ],
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (landed(w)) d.memo.hits = (d.memo.hits ?? 0) + 1;
      if (foe.comboDamage === 0 && !landed(w)) d.memo.hits = 0;
      if (landed(w) && d.memo.hits === 3 && (foe.state === ST.knock || foe.yellowLock))
        return good(NOTE.down);
      return me.boost <= 0 && d.was.boost > 0 ? bad(NOTE.drained) : null;
    },
  },
  {
    id: "drop",
    reseat: true,
    name: SAYS.drop,
    need: 3,
    slots: [FALLER, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ when: WHEN.air, keys: ["sub"] }, { keys: ["shot"] }],
    judge: (d, w, me) => {
      if (fired(w, "sub")) d.memo.sub = w.frame;
      return dropped(w, me, d.memo.sub, 30, NOTE.airShot);
    },
  },
  {
    id: "call",
    name: SAYS.call,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ when: WHEN.air, stick: "side", keys: ["spShot"] }, { keys: ["shot"] }],
    judge: (d, w, me) => {
      if (mine(w, "call")) d.memo.call = w.frame;
      return dropped(w, me, d.memo.call, 34, NOTE.airCall);
    },
  },
  {
    id: "charge",
    name: SAYS.charge,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["shot"], hold: 90 }, { keys: ["sub"] }, { keys: ["shot"], how: "free" }],
    judge: (_d, w) => {
      const out = w.events.find((e) => e.t === "charge" && e.a === 0 && e.s === "halyard.cs");
      return !out
        ? null
        : w.events.some((e) => e.t === "cancel" && e.a === 0 && e.v === 1)
          ? good(NOTE.cut)
          : bad(NOTE.release);
    },
  },
  {
    id: "muzzle",
    reseat: true,
    name: SAYS.muzzle,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["melee"] }, { when: WHEN.hit, keys: ["shot"] }],
    judge: (_d, w, me) => (blade(w) === "shot" ? good(NOTE.felled) : stray(w, me)),
  },
  {
    id: "rush",
    reseat: true,
    name: SAYS.rush,
    need: 3,
    slots: [FLURRIED, null, 0, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: [{ keys: ["melee"] }, { when: WHEN.hit, stick: "fore", keys: ["melee"] }],
    judge: (_d, w, me) =>
      blade(w) === "rush"
        ? bySlot(w, 2)!.yellowLock
          ? good(NOTE.dealt(bySlot(w, 2)!.comboDamage))
          : null
        : stray(w, me),
  },
  {
    id: "rainbow",
    reseat: true,
    name: SAYS.rainbow,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: [
      { keys: ["melee"] },
      { when: WHEN.hit, stick: "any", how: "twice" },
      { keys: ["melee"] },
    ],
    judge: (d, w, me) => {
      const hit = w.events.some(
        (e) => e.t === "hit" && e.b === 0 && /\.[nfsbd]$/.test(e.s.split("|")[0]!),
      );
      if (me.state === ST.step && me.stateFrame <= 1 && d.memo.blade && w.frame - d.memo.blade < 50)
        d.memo.via = w.frame;
      if (!hit) return null;
      const chain =
        d.memo.via !== undefined && w.frame - d.memo.via < 70 && bySlot(w, 2)!.correction > 0.25;
      d.memo.blade = w.frame;
      if (!chain) return null;
      delete d.memo.via;
      return good(NOTE.linked);
    },
  },
  {
    id: "turn",
    reseat: true,
    name: SAYS.turn,
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: [
      { stick: "side", keys: ["melee"] },
      { when: WHEN.hit, stick: "back", keys: ["melee"] },
    ],
    judge: (d, w, me) => {
      const by = blade(w);
      if (by === "s") {
        d.memo.side = w.frame;
        return me.meleeStage === meleeBy(0, "s").stages.length - 1 ? bad(NOTE.sooner) : null;
      }
      if (!by) return null;
      const near = w.frame - (d.memo.side ?? -999) < 90;
      delete d.memo.side;
      return by === "b" && near ? good(NOTE.turned) : bad(NOTE.sideways);
    },
  },
  {
    id: "burst",
    name: SAYS.burst,
    need: 1,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    ex: true,
    goal: [{ keys: ["shot", "melee", "jump"] }, { keys: ["shot", "melee", "jump"] }],
    judge: (_d, w) => (mine(w, "super") ? good(NOTE.finisher) : null),
  },
  ...MACHINES.flatMap((m, i) => (m.morph && !m.draft ? [flight(i)] : [])).slice(0, 1),
  {
    id: "spar",
    name: SAYS.spar,
    need: 3,
    slots: [0, 1, 2, 3],
    at: [HERE, ahead(0, 34), FAR, ahead(84, 34)],
    hands: [null, cpu(3), cpu(1), cpu(1)],
    goal: [{ when: WHEN.lands, keys: ["shot"] }],
    judge: (d, _w, me) => (me.landingsCaught > d.memo.caught! ? good(NOTE.caught) : null),
  },
];

export class Drill {
  readonly spec: DrillSpec;
  private key: Name;
  private readonly steps: Steps;
  clock = 0;
  count = 0;
  done = 0;
  minds: Record<number, Cpu> = {};
  memo: Record<string, number> = { caught: 0 };
  was = { state: 0 as number, foeState: 0 as number, boost: 0, comboDamage: [0, 0, 0, 0] };
  private seat = 0;
  private note = "";
  private noteOk = false;
  private noteAge = 999;
  private away = 0;
  private cover = 0;
  moved: () => void = () => undefined;

  constructor(spec: DrillSpec, key: Name) {
    this.spec = spec;
    this.key = key;
    this.steps = new Steps(spec.goal);
  }

  place(w: World): void {
    for (const f of w.fighters) {
      const [x, z] = this.spec.at[f.slot]!;
      const foe = this.spec.at[f.slot < 2 ? 2 : 0]!;
      const { input, target, idsIssued, ex, burstLeft, superUsed } = f;
      Object.assign(f, createFighter(f.slot, w.setup.slots[f.slot]!, w.stage), {
        input,
        target,
        idsIssued: idsIssued,
        ex,
        burstLeft,
        superUsed,
        x,
        z,
        y: groundAt(w.stage, x, z, 60),
      });
      f.yaw = f.slot < 2 ? 0 : Math.PI;
      if (Math.abs(foe[0] - x) > 200) f.yaw = 0;
    }
    w.shots.length = 0;
    w.assists.length = 0;
    this.clock = 0;
    this.seat = 0;
    this.cover = 10;
    this.steps.clear();
    this.moved();
  }

  get lit(): number {
    return this.steps.at;
  }

  fresh(slot: number): boolean {
    return this.was.comboDamage[slot] === 0;
  }

  words(w: World, out: number[]): void {
    for (const f of w.fighters) {
      const hand = this.spec.hands[f.slot];
      if (hand) out[f.slot] = isReacting(f) ? NEUTRAL : hand(this, w, f);
    }
    this.clock++;
  }

  before(w: World): void {
    const me = bySlot(w, 0)!;
    this.was = {
      state: me.state,
      foeState: bySlot(w, 2)!.state,
      boost: me.boost,
      comboDamage: [0, 1, 2, 3].map((s) => bySlot(w, s)?.comboDamage ?? 0),
    };
    this.memo.caught = me.landingsCaught;
  }

  after(w: World): "count" | "done" | "bad" | null {
    const me = bySlot(w, 0)!;
    this.noteAge++;
    if (this.cover > 0) this.cover--;
    for (const f of w.fighters)
      if (!isReacting(f) && f.state !== ST.dead && f.comboDamage === 0) f.hp = f.hpMax;
    if (this.spec.ex && me.burstLeft === 0 && !this.done) me.ex = 100;
    w.gauge[0] = SYSTEM.teamGauge;
    w.gauge[1] = SYSTEM.teamGauge;
    w.timeLeft = 210 * F;
    if (this.spec.id !== "spar")
      actionsOf(machineOf(me)).forEach((a, k) => {
        if (a?.ammo && me.ammo[k] === 0)
          me.reload[k] = Math.max(me.reload[k]!, a.ammo.reload - QUICK);
      });
    if (this.done) {
      this.done++;
      return null;
    }
    this.steps.read(me);
    const foe = bySlot(w, 2)!;
    const d = Math.sqrt((me.x - foe.x) ** 2 + (me.z - foe.z) ** 2);
    this.away =
      this.spec.id !== "spar" && (d > 176 || Math.abs(me.x - HERE[0]) > 80) && me.grounded
        ? this.away + 1
        : 0;
    const calm =
      this.spec.reseat &&
      this.seat > 0 &&
      !isReacting(foe) &&
      foe.state === ST.ground &&
      me.grounded === 1 &&
      me.state !== ST.act;
    const lying = this.spec.reseat && foe.state === ST.down && foe.stateFrame > LYING;
    if (this.away > 50 || lying || (calm && --this.seat === 0)) {
      this.away = 0;
      this.place(w);
    }
    const v = this.spec.judge(this, w, me, this.key);
    if (this.spec.reseat && !v && landed(w)) this.seat = 34;
    if (!v) return null;
    if (this.spec.reseat) this.seat = 34;
    if (v.note) {
      this.note = v.note;
      this.noteOk = v.ok;
      this.noteAge = 0;
    }
    if (!v.ok) return "bad";
    this.steps.finish();
    this.count++;
    if (this.count < this.spec.need) return "count";
    this.done = 1;
    return "done";
  }

  draw(g: CanvasRenderingContext2D, width: number, height: number): void {
    const b = new Brush(g);
    const { vw, vh } = b.spread(width, height);
    if (this.cover > 0) {
      g.fillStyle = alpha(INK, Math.min(1, this.cover / 6));
      g.fillRect(0, 0, vw, vh);
    }
    const mid = vw / 2;
    const even = (wide: number, high: number): number => mid - (wide + high * LEAN) / 2;
    const { top, tall, pad } = GOAL;
    const { goal, need } = this.spec;
    const score = new Score(b, this.key);
    const room = lane(vw) - pad;
    const own = score.long(goal);
    const k = Math.min(1, room / own);
    const long = Math.max(380, own * k);
    const foot = top + 22 + tall;
    const deep = foot + 30 - top;
    b.slab(even(long + pad, deep), top, long + pad, deep, alpha(INK, 0.9));
    if (this.done) b.figure(TOLD.clear, mid, (top + foot) / 2 + 26, 74, SALT, { align: "center" });
    else {
      g.save();
      g.translate(even(own * k, tall * k), top + 14 + (tall * (1 - k)) / 2);
      g.scale(k, k);
      score.draw(goal, this.steps.at, 0, 0);
      g.restore();
    }
    const each = Math.min(92, (long - 12) / need);
    for (let i = 0; i < need; i++)
      b.slab(
        mid - (need * each) / 2 + i * each + 3,
        foot + 4,
        each - 8,
        12,
        i < this.count ? SALT : alpha(SALT, 0.24),
      );
    if (this.noteAge >= TOLD_FOR || !this.note) return;
    g.globalAlpha = Math.min(1, (TOLD_FOR - this.noteAge) / 20);
    const wide = b.sayLong(this.note, 24) + 56;
    b.slab(even(wide, 46), foot + 40, wide, 46, this.noteOk ? SEA : ALERT);
    b.say(this.note, mid, foot + 72, 24, INK, { align: "center" });
    g.globalAlpha = 1;
  }
}
