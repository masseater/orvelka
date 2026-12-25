import { Cpu } from "#/ai/index.ts";
import { HULL, KeyLog, RACK } from "#/hud/index.ts";
import { ALERT, BURST, Brush, GOLD, INK, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
import { fateOf } from "#/names.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  isReacting,
  packPad,
  stageOf,
  stageTiming,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { techOf } from "#/techniques.ts";
import { CARDS, REACTIONS, SYSTEM, type ReactionKind } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { defaultTraining, type TrainingOptions } from "./dummy.ts";

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });

export type Phase = "free" | "start" | "active" | "end" | "land" | "hurt" | "safe" | "move";
const PAST = 110;
const SHOWN = 4;
const SEED = 5;
const SAYS = words(
  {
    phases: {
      start: "出始め",
      active: "攻撃",
      end: "戻り",
      land: "着地",
      hurt: "のけぞり",
      safe: "無敵",
      move: "移動",
    },
    boost: "ブースト",
    down: "ダウン値",
    scale: "補正",
    homing: "誘導",
    straight: "直進",
    rolls: (frames: number) => `受け身${frames}F`,
    drops: "受け身不可",
  },
  {
    phases: {
      start: "Startup",
      active: "Active",
      end: "Recovery",
      land: "Landing",
      hurt: "Hitstun",
      safe: "Invincible",
      move: "Moving",
    },
    boost: "Boost",
    down: "Down",
    scale: "Scaling",
    homing: "Homing",
    straight: "Straight",
    rolls: (frames: number) => `roll ${frames}F`,
    drops: "no roll",
  },
);
const lasting = (kind: ReactionKind): string => {
  const r = REACTIONS[kind];
  const ends = r.state === "knock" ? (r.ukemi ? SAYS.rolls(r.ukemi) : SAYS.drops) : `${r.frames}F`;
  return `${fateOf(kind)} ${ends}`;
};
const COLOR: Record<Phase, string> = {
  free: alpha(SALT, 0.14),
  start: GOLD,
  active: ALERT,
  end: SIDE[0],
  land: SALT,
  hurt: BURST[0],
  safe: SEA,
  move: alpha(SALT, 0.54),
};
const LEGEND = Object.entries(SAYS.phases) as [Phase, string][];
const CELL = { wide: 8, tall: 26, gap: 5 } as const;
const TABLE = { x: 348, wide: 308, tall: 36, top: 206 } as const;

export function phaseOf(f: Fighter): Phase {
  if (f.invincibleLeft > 0 || f.yellowLock > 0) return "safe";
  if (f.state === ST.land || f.state === ST.stepEnd || f.state === ST.dashEnd) return "land";
  if (isReacting(f) || f.state === ST.recoil) return "hurt";
  if (f.state === ST.act) {
    const s = f.action?.blow ?? stageOf(f);
    const from = s ? (f.meleeKey ? stageTiming(f).at : s.start) : (f.action?.start ?? Infinity);
    return f.moveFrame < from
      ? "start"
      : f.moveFrame < from + (s?.active ?? SHOWN)
        ? "active"
        : "end";
  }
  if (f.state === ST.dash || f.state === ST.step || f.state === ST.rise || f.state === ST.morph)
    return "move";
  return "free";
}

export class Training {
  readonly me: number;
  readonly foe: number;
  options: TrainingOptions = defaultTraining();
  recording: number[] | null = null;
  tape: number[] = [];
  private at = 0;
  private clock = 0;
  private cpu: Cpu;
  private readonly log = new KeyLog();
  private rows: Phase[][] = [[], []];
  private quiet = 0;
  private hurt: Fighter["reaction"] = "";
  private held: number = defaultTraining().hull;

  constructor(me: number, foe: number) {
    this.me = me;
    this.foe = foe;
    this.cpu = new Cpu(foe, this.options.level, SEED);
  }

  toggleRecord(): void {
    if (this.recording) {
      this.tape = this.recording;
      this.recording = null;
      this.at = 0;
      this.options.dummy = "play";
    } else this.recording = [];
  }

  pads(w: World, human: number): [number, number] {
    this.clock++;
    this.log.feed(human);
    if (this.recording) {
      this.recording.push(human);
      if (this.recording.length > 60 * 20) this.toggleRecord();
      return [NEUTRAL, human];
    }
    return [human, this.dummy(w)];
  }

  private dummy(w: World): number {
    const f = bySlot(w, this.foe)!;
    const t = this.clock;
    switch (this.options.dummy) {
      case "walk":
        return pad(t % 240 < 120 ? 1 : -1, 0);
      case "jump":
        return f.boost < SYSTEM.boostMax * 0.5 || f.state === ST.land
          ? NEUTRAL
          : pad(0, 0, t % 200 < 44 ? BTN.jump : 0);
      case "dash": {
        const k = t % 150;
        const x = t % 300 < 150 ? 1 : -1;
        return k < 4
          ? pad(x, 0, BTN.jump)
          : k < 7
            ? pad(x, 0)
            : k < 58
              ? pad(x, 0, BTN.jump)
              : NEUTRAL;
      }
      case "step": {
        const k = t % 80;
        const x = t % 160 < 80 ? 1 : -1;
        return k === 0 || k === 3 || k === 4 ? pad(x, 0) : NEUTRAL;
      }
      case "guard":
        return t % 74 < 3 ? pad(0, -1) : t % 74 < 40 ? pad(0, 1) : NEUTRAL;
      case "shoot":
        return pad(0, 0, t % 70 === 0 ? BTN.shot : 0);
      case "melee":
        return pad(
          0,
          0,
          t % 110 === 0 || (f.state === ST.act && f.hitsLanded > 0 && t % 5 === 0) ? BTN.melee : 0,
        );
      case "cpu": {
        const { level } = this.options;
        if (this.cpu.level !== level) this.cpu = new Cpu(this.foe, level, SEED);
        return this.cpu.think(w);
      }
      case "play": {
        if (!this.tape.length) return NEUTRAL;
        this.at = (this.at + 1) % (this.tape.length + 40);
        return this.tape[this.at] ?? NEUTRAL;
      }
      default:
        return NEUTRAL;
    }
  }

  rewind(): void {
    this.at = 0;
    this.clock = 0;
    this.held = defaultTraining().hull;
    this.log.clear();
  }

  after(w: World): void {
    const me = bySlot(w, this.me)!;
    const foe = bySlot(w, this.foe)!;
    this.log.watch(w, this.recording ? this.foe : this.me);
    const { heal, hull, ex } = this.options;
    const changed = hull !== this.held;
    this.held = hull;
    for (const f of [me, foe])
      if (f.state !== ST.dead && (changed || (heal && !isReacting(f))))
        f.hp = Math.round(f.hpMax * hull);
    if (ex && me.burstLeft === 0) me.ex = 100;
    this.hurt = foe.reaction || this.hurt;
    w.gauge[0] = SYSTEM.teamGauge;
    w.gauge[1] = SYSTEM.teamGauge;
    const p = [phaseOf(me), phaseOf(foe)] as const;
    if (p[0] === "free" && p[1] === "free") this.quiet++;
    else this.quiet = 0;
    if (this.quiet < 20)
      this.rows.forEach((r, i) => {
        r.push(p[i]!);
        if (r.length > PAST) r.shift();
      });
  }

  draw(g: CanvasRenderingContext2D, w: World, width: number, height: number): void {
    const b = new Brush(g);
    const { vw, vh } = b.spread(width, height);
    const { keys, stun, boost, homing } = this.options;
    if (keys) this.log.draw(b);
    if (stun) this.meter(b, vw, vh);
    if (boost || homing) this.table(b, w, vw);
    if (this.recording) {
      b.slab(vw / 2 - 74, 214, 148, 48, ALERT);
      b.slab(vw / 2 - 50, 230, 17, 17, INK);
      b.figure((this.recording.length / 60).toFixed(1), vw / 2 + 52, 251, 42, INK, {
        align: "right",
      });
    }
  }

  private meter(b: Brush, vw: number, vh: number): void {
    const { wide, tall, gap } = CELL;
    const cells = Math.min(PAST, Math.floor((vw - HULL - RACK - 60) / wide));
    const long = cells * wide;
    const x = HULL + 6 + (vw - HULL - RACK - long) / 2;
    const y = vh - 214;
    b.slab(x - 22, y - 10, long + 34, 2 * tall + gap + 42, alpha(INK, 0.88));
    this.rows.forEach((r, i) => {
      const row = r.slice(-cells);
      const top = y + i * (tall + gap);
      row.forEach((p, k) => {
        b.g.fillStyle = COLOR[p];
        b.g.fillRect(x + k * wide, top, wide - 1, tall);
      });
      let from = 0;
      row.forEach((p, k) => {
        if (row[k + 1] === p) return;
        const n = k + 1 - from;
        if (p !== "free" && n > 2)
          b.figure(String(n), x + (k + 1) * wide - 4, top + 22, 26, INK, { align: "right" });
        from = k + 1;
      });
    });
    const each = long / LEGEND.length;
    LEGEND.forEach(([p, name], k) => {
      const at = x + k * each;
      b.slab(at, y + 2 * tall + gap + 9, 11, 13, COLOR[p]);
      b.say(name, at + 20, y + 2 * tall + gap + 22, 18, SALT, { room: each - 24 });
    });
  }

  private table(b: Brush, w: World, vw: number): void {
    const [me, foe] = [bySlot(w, this.me)!, bySlot(w, this.foe)!];
    const { x: from, wide, tall, top } = TABLE;
    const x = vw - from;
    let y = top;
    const row = (label: string): number => {
      b.slab(x, y, wide, tall, alpha(INK, 0.88));
      b.say(label, x + 20, y + 24, 18, SALT, { room: 116 });
      y += tall + 3;
      return y - 11;
    };
    if (this.options.boost) {
      const both = (label: string, read: (f: Fighter) => string): void => {
        const foot = row(label);
        [me, foe].forEach((f, i) =>
          b.figure(read(f), x + 214 + i * 88, foot, 34, SIDE[i]!, { align: "right" }),
        );
      };
      both(SAYS.boost, (f) => `${Math.round((f.boost / SYSTEM.boostMax) * 100)}%`);
      both(SAYS.down, (f) => f.downValue.toFixed(1));
      both(SAYS.scale, (f) => `${Math.round((1 - f.correction) * 100)}%`);
      if (this.hurt) {
        const foot = row("");
        b.say(lasting(this.hurt), x + 20, foot - 1, 18, SIDE[1]!, { room: wide - 40 });
      }
    }
    if (this.options.homing)
      for (const q of w.shots.slice(0, 6)) {
        const foot = row(q.tracking ? SAYS.homing : SAYS.straight);
        const card = CARDS.get(q.source);
        b.say(
          card ? techOf(card.def) : "",
          x + 88,
          foot - 1,
          18,
          SIDE[q.team === me.team ? 0 : 1]!,
          {
            room: wide - 108,
          },
        );
      }
  }
}
