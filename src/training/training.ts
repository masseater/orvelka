import { Cpu } from "#/ai/index.ts";
import { HULL, KeyLog, RACK } from "#/hud/index.ts";
import { ALERT, Brush, INK, SALT, SIDE, alpha } from "#/lettering/index.ts";
import { fateOf } from "#/names.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  isReacting,
  packPad,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { techOf } from "#/techniques.ts";
import { CARDS, REACTIONS, SYSTEM, type ReactionKind } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { defaultTraining, type TrainingOptions } from "./dummy.ts";
import { cellOf, drawMeter, idle, meterTall, type Cell } from "./index.meter.ts";

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });

const PAST = 110;
const SEED = 5;
const SAYS = words(
  {
    boost: "ブースト",
    down: "ダウン値",
    scale: "補正",
    homing: "誘導",
    straight: "直進",
    rolls: (frames: number) => `受け身${frames}F`,
    drops: "受け身不可",
  },
  {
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
const WIDE = 8;
const FOOT = 115;
const TABLE = { x: 348, wide: 308, tall: 36, top: 206 } as const;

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
  private rows: Cell[][] = [[], []];
  private quiet = 0;
  private hurt: Fighter["reaction"] = "";
  private held: number = defaultTraining().hull;

  constructor(me: number, foe: number) {
    this.me = me;
    this.foe = foe;
    this.cpu = new Cpu(foe, this.options.level, SEED);
  }

  get lift(): number {
    return this.options.stun ? FOOT + meterTall(2) + 10 : 0;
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
    const now = [me, foe].map(cellOf);
    if (now.every(idle)) this.quiet++;
    else this.quiet = 0;
    if (this.quiet < 20)
      this.rows.forEach((r, i) => {
        r.push(now[i]!);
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
    const cells = Math.min(PAST, Math.floor((vw - HULL - RACK - 60) / WIDE));
    const x = HULL + 6 + (vw - HULL - RACK - cells * WIDE) / 2;
    drawMeter(
      b,
      this.rows.map((r) => r.slice(-cells)),
      { x, y: vh - FOOT - meterTall(2), cells, wide: WIDE },
    );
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
