import { Cpu } from "#/ai/index.ts";
import type { Action } from "#/controls/index.ts";
import { lane } from "#/hud/index.ts";
import { BODY, GOLD, INK, ROSE, SALT, SEA, alpha } from "#/lettering/index.ts";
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

type Name = (a: Action) => string;
type Hand = (d: Drill, w: World, f: Fighter) => number;
type Verdict = { ok: boolean; note: string } | null;

export interface DrillSpec {
  id: string;
  name: string;
  why: string;
  goal: (k: Name) => string;
  need: number;
  slots: (number | null)[];
  at: ([number, number] | null)[];
  hands: (Hand | null)[];
  ex?: boolean;
  reseat?: boolean;
  judge: (d: Drill, w: World, me: Fighter, k: Name) => Verdict;
}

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
      : good("落下")
    : null;
const landed = (w: World, by = 0) => w.events.find((e) => e.t === "hit" && e.b === by);
const blade = (w: World): string =>
  /^[a-z]+\.([a-z]+)$/.exec(landed(w)?.s.split("|")[0] ?? "")?.[1] ?? "";
const stray = (w: World, me: Fighter): Verdict => {
  const by = blade(w);
  if (by === "f" || by === "b" || by === "d") return bad("最初はレバーを入れずに押す");
  return (by === "n" || by === "s") && me.meleeStage === meleeBy(me.machine, by).stages.length - 1
    ? bad("最後の段より前に押す")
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

export function folded(text: string, wide: (t: string) => number, room: number): string[] {
  if (wide(text) <= room) return [text];
  const long = (lines: string[]): number => Math.max(...lines.map(wide));
  const ways = Array.from(text.matchAll(/、/g), ({ index }) => [
    text.slice(0, index + 1),
    text.slice(index + 1).trim(),
  ]);
  return ways.length ? ways.reduce((a, b) => (long(b) <= long(a) ? b : a)) : [text];
}

const FLURRIED = machineIndex("fid");
const FALLER = machineIndex("skipjack");
const F = 60;
const QUICK = 45;
const LYING = 20;
const HOP = 130;
const HERE: [number, number] = [50, 150];
const ahead = (far: number, side = 0): [number, number] => [HERE[0] + side, HERE[1] + far];
const FAR = ahead(84);

export const flight = (machine: number): DrillSpec => ({
  id: "morph",
  reseat: true,
  name: "変形して撃つ",
  why: "撃ちながら長く飛べる",
  need: 3,
  slots: [machine, null, 1, null],
  at: [HERE, null, FAR, null],
  hands: [null, null, idle, null],
  goal: (k) =>
    `${k("jump")} を押したまま、レバーを同じ向きへ2回で変形し、飛びながら ${k("shot")} を当てる`,
  judge: (d, w, me) => {
    if (mine(w, "morph")?.v === 1) d.memo.fly = 1;
    if (me.state === ST.morph) d.memo.on = w.frame;
    if (!d.memo.fly) return null;
    const hit = CARDS.get(landed(w)?.s.split("|")[0] ?? "")?.fly;
    if (!hit && w.frame - d.memo.on! < 50) return null;
    d.memo.fly = 0;
    return hit ? good("命中") : bad("当てる前に解けた。前へ2回で敵に向き直る");
  },
});

export const DRILLS: readonly DrillSpec[] = [
  {
    id: "dash",
    name: "ブーストダッシュ",
    why: "ほとんどの行動を中断できる",
    need: 4,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: (k) => `レバーを入れたまま ${k("jump")} を2回`,
    judge: (_d, w) => (mine(w, "dash") ? good() : null),
  },
  {
    id: "land",
    name: "早めに降りる",
    why: "ブーストを使うほど、着地の硬直が伸びる",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: () => "跳ぶかダッシュした後、ブーストを半分以上残して着地",
    judge: (d, _w, me) => {
      if (me.state !== ST.land || d.was.state === ST.land) return null;
      const left = d.was.boost / SYSTEM.boostMax;
      if (d.was.state === ST.ground || left > 0.97) return null;
      return left >= 0.5
        ? good(`硬直 ${me.stateLength}F`)
        : bad(`硬直 ${me.stateLength}F　残り ${Math.round(left * 100)}%`);
    },
  },
  {
    id: "glide",
    name: "慣性ジャンプ",
    why: "ダッシュの勢いのまま遠くへ跳ぶ",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: (k) => `ダッシュ中にレバーを離して ${k("jump")} を長めに押し、${HOP}m より遠くへ降りる`,
    judge: (d, w, me, k) => {
      const hop = mine(w, "jump");
      if (me.state === ST.rise && d.was.state !== ST.rise)
        Object.assign(d.memo, { x: me.x, z: me.z, up: 0 });
      if (hop) d.memo.up = hop.v === 1 ? 1 : 0;
      if (hop?.v === 2) return bad("レバーを離してから跳ぶ");
      if (!d.memo.up || me.state === ST.rise || me.state === ST.fall) return null;
      d.memo.up = 0;
      const far = Math.round(Math.sqrt((me.x - d.memo.x!) ** 2 + (me.z - d.memo.z!) ** 2));
      if (far > HOP) return good(`${far}m`);
      return me.state === ST.land || me.state === ST.ground
        ? bad(`${far}m　${k("jump")} を長めに押し、逆へは入れない`)
        : null;
    },
  },
  {
    id: "punish",
    name: "着地を取る",
    why: "先に着地した側が撃たれる",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, hop, null],
    goal: (k) => `相手が着地して動けない間に ${k("shot")} を当てる`,
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (mine(w, "shoot")) d.memo.shot = w.frame;
      if (foe.state === ST.land) d.memo.down = w.frame;
      if (me.landingsCaught > d.memo.caught!) {
        delete d.memo.shot;
        return good("着地に命中");
      }
      if (landed(w) && d.fresh(2)) {
        delete d.memo.shot;
        const late = w.frame - (d.memo.down ?? -999);
        return bad(
          d.was.foeState === ST.ground && late < 60
            ? `${late}F 遅い`
            : d.was.foeState === ST.ground
              ? "跳ぶのを待つ"
              : "早い。降り始めてから撃つ",
        );
      }
      if (d.memo.shot === undefined || w.frame - d.memo.shot < 46) return null;
      delete d.memo.shot;
      return bad("外れた。降り始めてから撃つ");
    },
  },
  {
    id: "step",
    name: "ステップで誘導を切る",
    why: "踏んだ瞬間、向かってくる弾が曲がらなくなる",
    need: 3,
    slots: [0, null, 2, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(110), null],
    goal: () => "撃たれたら、レバーを同じ方向へ2回",
    judge: (d, w, me) => {
      const on = w.shots.filter((s) => s.target === 0 && s.tracking > 0).length;
      const was = d.memo.on ?? 0;
      d.memo.on = on;
      if (me.state === ST.step && me.stateFrame <= 3 && was > on) return good("誘導が切れた");
      return mine(w, "hit") ? bad("弾が届く前に踏む") : null;
    },
  },
  {
    id: "guard",
    name: "盾で受ける",
    why: "正面を守り、ブーストが少し戻る",
    need: 3,
    slots: [0, null, 2, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(130), null],
    goal: () => "弾が届く前に、レバーを下、上と入れて押さえる",
    judge: (_d, w) => (mine(w, "guard") ? good() : mine(w, "hit") ? bad("早めに構える") : null),
  },
  {
    id: "ukemi",
    name: "受け身を取る",
    why: "倒れずに立て直し、追撃から離れる",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, shoot(240, BTN.spShot), null],
    goal: (k) => `大波に飛ばされたら、倒れる前に ${k("jump")}`,
    judge: (d, w, me, k) => {
      const up = mine(w, "ukemi");
      if (up)
        return good(
          up.v === UKEMI.spot || up.v === UKEMI.kneel
            ? "レバーを入れておくと、その方向へ離れる"
            : "離れた",
        );
      if (me.state === ST.knock)
        d.memo.early = d.was.state === ST.knock && (d.memo.early || me.ukemiPress > 0) ? 1 : 0;
      return me.state === ST.down && d.was.state === ST.knock
        ? bad(d.memo.early ? "早い。落ち始めてから押す" : `倒れる前に ${k("jump")}`)
        : null;
    },
  },
  {
    id: "triple",
    reseat: true,
    name: "射撃、ダッシュ、射撃",
    why: "3発でダウンを奪う",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(70), null],
    hands: [null, null, idle, null],
    goal: (k) =>
      `${k("shot")}、${k("jump")} を2回、${k("shot")}、${k("jump")} を2回、${k("shot")} を途切れさせずに当てる`,
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (landed(w)) d.memo.hits = (d.memo.hits ?? 0) + 1;
      if (foe.comboDamage === 0 && !landed(w)) d.memo.hits = 0;
      if (landed(w) && d.memo.hits === 3 && (foe.state === ST.knock || foe.yellowLock))
        return good("ダウン");
      return me.boost <= 0 && d.was.boost > 0
        ? bad("ブースト切れ。最初のダッシュを短くする")
        : null;
    },
  },
  {
    id: "drop",
    reseat: true,
    name: "落ちながら撃つ",
    why: "着地をずらす",
    need: 3,
    slots: [FALLER, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: (k) => `空中で ${k("sub")}、すぐに ${k("shot")}`,
    judge: (d, w, me) => {
      if (fired(w, "sub")) d.memo.sub = w.frame;
      return dropped(w, me, d.memo.sub, 30, "跳んでから撃つ");
    },
  },
  {
    id: "call",
    name: "支援機を呼んで落ちる",
    why: "支援機に撃たせながら、自分は落ちる",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: (k) => `空中でレバーを横に入れて ${k("spShot")}、すぐに ${k("shot")}`,
    judge: (d, w, me) => {
      if (mine(w, "call")) d.memo.call = w.frame;
      return dropped(w, me, d.memo.call, 34, "跳んでから呼ぶ");
    },
  },
  {
    id: "charge",
    name: "溜め撃ちで隙を消す",
    why: "外した後の隙を埋める",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    goal: (k) => `${k("shot")} を押し続けて溜め、${k("sub")} が出たらすぐ ${k("shot")} を離す`,
    judge: (_d, w) => {
      const out = w.events.find((e) => e.t === "charge" && e.a === 0 && e.s === "halyard.cs");
      return !out
        ? null
        : w.events.some((e) => e.t === "cancel" && e.a === 0 && e.v === 1)
          ? good("打ち切った")
          : bad("技を出した直後に離す");
    },
  },
  {
    id: "muzzle",
    reseat: true,
    name: "格闘を射撃で終える",
    why: "もう一人の敵に撃たれる前に離れる",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: (k) => `${k("melee")} が当たったら、すぐ ${k("shot")}`,
    judge: (_d, w, me) => (blade(w) === "shot" ? good("強制ダウン") : stray(w, me)),
  },
  {
    id: "rush",
    reseat: true,
    name: "乱舞へつなぐ",
    why: "格闘が得意な機体の大技。終わるまで動けない",
    need: 3,
    slots: [FLURRIED, null, 0, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: (k) => `${k("melee")} が当たったら、レバーを前に入れて ${k("melee")}`,
    judge: (_d, w, me) =>
      blade(w) === "rush"
        ? bySlot(w, 2)!.yellowLock
          ? good(`${bySlot(w, 2)!.comboDamage} ダメージ`)
          : null
        : stray(w, me),
  },
  {
    id: "rainbow",
    reseat: true,
    name: "格闘をステップでつなぐ",
    why: "当てた後の戻りを消す",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: (k) => `${k("melee")} が当たったら、レバーを同じ方向へ2回、もう一度 ${k("melee")}`,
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
      return good("つながった");
    },
  },
  {
    id: "turn",
    reseat: true,
    name: "別の格闘へ切り替える",
    why: "跳び上がって、もう一人の敵の弾を避ける",
    need: 3,
    slots: [0, null, 1, null],
    at: [HERE, null, ahead(34), null],
    hands: [null, null, idle, null],
    goal: (k) => `レバーを横に入れて ${k("melee")}、当たったら後ろに入れて ${k("melee")}`,
    judge: (d, w, me) => {
      const by = blade(w);
      if (by === "s") {
        d.memo.side = w.frame;
        return me.meleeStage === meleeBy(0, "s").stages.length - 1
          ? bad("最後の段より前に押す")
          : null;
      }
      if (!by) return null;
      const near = w.frame - (d.memo.side ?? -999) < 90;
      delete d.memo.side;
      return by === "b" && near ? good("切り替えた") : bad("最初はレバーを横に入れて押す");
    },
  },
  {
    id: "burst",
    name: "覚醒",
    why: "ブーストと弾が戻る",
    need: 1,
    slots: [0, null, 1, null],
    at: [HERE, null, FAR, null],
    hands: [null, null, idle, null],
    ex: true,
    goal: (k) => `${k("shot")}＋${k("melee")}＋${k("jump")} を同時に押し、覚醒中にもう一度`,
    judge: (_d, w) => (mine(w, "super") ? good("大技") : null),
  },
  ...MACHINES.flatMap((m, i) => (m.morph && !m.draft ? [flight(i)] : [])).slice(0, 1),
  {
    id: "spar",
    name: "仕上げ",
    why: "相方と組んで、敵2機と戦う",
    need: 3,
    slots: [0, 1, 2, 3],
    at: [HERE, ahead(0, 34), FAR, ahead(84, 34)],
    hands: [null, cpu(3), cpu(1), cpu(1)],
    goal: () => "敵の着地を取る",
    judge: (d, _w, me) => (me.landingsCaught > d.memo.caught! ? good("着地に命中") : null),
  },
];

export class Drill {
  readonly spec: DrillSpec;
  private key: Name;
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
    this.moved();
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
    this.count++;
    if (this.count < this.spec.need) return "count";
    this.done = 1;
    return "done";
  }

  draw(g: CanvasRenderingContext2D, width: number, height: number): void {
    const s = Math.min(height / 1080, width / 1380);
    g.setTransform(s, 0, 0, s, 0, 0);
    if (this.cover > 0) {
      g.fillStyle = alpha(INK, Math.min(1, this.cover / 6));
      g.fillRect(0, 0, width / s, height / s);
    }
    const mid = width / s / 2;
    const y = 94;
    const pad = 68;
    const room = lane(width / s) - pad;
    const say = (px: number): string => `700 ${px}px ${BODY}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = say(27);
    const goal = folded(this.spec.goal(this.key), (t) => g.measureText(t).width, room);
    const long = Math.max(...goal.map((t) => g.measureText(t).width));
    const wide = Math.min(room, Math.max(long, 380)) + pad;
    const foot = y + 36 + goal.length * 34;
    g.fillStyle = alpha(INK, 0.88);
    g.beginPath();
    g.moveTo(mid - wide / 2 + 14, y);
    g.lineTo(mid + wide / 2 + 14, y);
    g.lineTo(mid + wide / 2 - 14, foot + 34);
    g.lineTo(mid - wide / 2 - 14, foot + 34);
    g.fill();
    g.fillStyle = this.done ? SEA : SALT;
    if (this.done) {
      g.font = "700 40px Orvelka";
      g.fillText("デキタ", mid, (y + foot) / 2 + 13);
    } else {
      g.font = say(27 * Math.min(1, room / long));
      goal.forEach((t, i) => g.fillText(t, mid, y + 42 + i * 34));
    }
    const n = this.spec.need;
    const gap = 58;
    const x0 = mid - ((n - 1) * gap) / 2;
    g.strokeStyle = GOLD;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x0 - 40, foot + 6);
    g.lineTo(x0 + (n - 1) * gap + 40, foot + 6);
    g.stroke();
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap;
      const on = i < this.count;
      g.fillStyle = on ? GOLD : INK;
      g.lineWidth = 5;
      g.strokeStyle = GOLD;
      g.beginPath();
      g.moveTo(x - 13, foot + 6);
      g.lineTo(x, foot - 7);
      g.lineTo(x + 13, foot + 6);
      g.lineTo(x, foot + 19);
      g.closePath();
      g.fill();
      g.stroke();
    }
    if (this.noteAge < 150 && this.note) {
      g.globalAlpha = Math.min(1, (150 - this.noteAge) / 20);
      g.font = `700 24px ${BODY}`;
      const w = g.measureText(this.note).width + 44;
      g.fillStyle = this.noteOk ? SEA : ROSE;
      g.fillRect(mid - w / 2, foot + 42, w, 42);
      g.fillStyle = this.noteOk ? INK : SALT;
      g.fillText(this.note, mid, foot + 72);
      g.globalAlpha = 1;
    }
  }
}
