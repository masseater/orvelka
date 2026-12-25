import { Cpu } from "#/ai/index.ts";
import { HULL, KeyLog, RACK } from "#/hud/index.ts";
import { BODY, Brush, GOLD, INK, ROSE, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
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
import { CARDS, REACTIONS, SYSTEM, type ReactionKind } from "#/tuning/index.ts";
import { defaultTraining, type TrainingOptions } from "./dummy.ts";

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });

export type Phase = "free" | "start" | "active" | "end" | "land" | "hurt" | "safe" | "move";
const PAST = 110;
const SHOWN = 4;
const lasting = (kind: ReactionKind): string => {
  const r = REACTIONS[kind];
  return `${r.name} ${r.state === "knock" ? (r.ukemi ? `受け身${r.ukemi}F` : "受け身不可") : `${r.frames}F`}`;
};
const COLOR: Record<Phase, string> = {
  free: "#5b4a5e",
  start: GOLD,
  active: ROSE,
  end: "#7e9fd0",
  land: "#e9e2d2",
  hurt: "#ff7a45",
  safe: SEA,
  move: "#8a6f8d",
};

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
  private lastStun = 0;
  private stunNow = 0;
  private hurt: Fighter["reaction"] = "";

  constructor(me: number, foe: number) {
    this.me = me;
    this.foe = foe;
    this.cpu = new Cpu(foe, 2, 5);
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
      case "cpu":
        return this.cpu.think(w);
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
    this.log.clear();
  }

  after(w: World): void {
    const me = bySlot(w, this.me)!;
    const foe = bySlot(w, this.foe)!;
    this.log.watch(w, this.recording ? this.foe : this.me);
    if (this.options.heal)
      for (const f of [me, foe]) if (!isReacting(f) && f.state !== ST.dead) f.hp = f.hpMax;
    if (this.options.ex && me.burstLeft === 0) me.ex = 100;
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
    if (p[0] === "land" || p[0] === "end" || p[0] === "hurt") this.stunNow++;
    else if (this.stunNow) {
      this.lastStun = this.stunNow;
      this.stunNow = 0;
    }
  }

  draw(g: CanvasRenderingContext2D, w: World, width: number, height: number): void {
    const s = Math.min(height / 1080, width / 1380);
    g.setTransform(s, 0, 0, s, 0, 0);
    const vw = width / s;
    const o = this.options;
    const text = (t: string, x: number, y: number, c: string, size = 17, font = BODY): void => {
      g.font = `700 ${size}px ${font}`;
      g.textAlign = "left";
      g.fillStyle = c;
      g.fillText(t, x, y);
    };
    const me = bySlot(w, this.me)!;
    const foe = bySlot(w, this.foe)!;
    if (o.keys) this.log.draw(new Brush(g));
    if (o.stun) {
      const legend: [Phase, string][] = [
        ["start", "出始め"],
        ["active", "攻撃"],
        ["end", "戻り"],
        ["land", "着地硬直"],
        ["hurt", "のけぞり"],
        ["safe", "無敵"],
        ["move", "移動"],
      ];
      const long = Math.min(PAST, Math.floor((vw - HULL - RACK - 48) / 8));
      const per = Math.min(legend.length, Math.floor((long * 8 - 176) / 96));
      const deep = Math.ceil(legend.length / per) * 20 + 72;
      const x = HULL + (vw - HULL - RACK - long * 8) / 2;
      const y = height / s - 66 - deep;
      g.fillStyle = alpha(INK, 0.84);
      g.fillRect(x - 12, y - 8, long * 8 + 28, deep);
      this.rows.forEach((r, i) =>
        r.slice(-long).forEach((p, k) => {
          g.fillStyle = COLOR[p];
          g.fillRect(x + k * 8, y + i * 25, 7, 21);
        }),
      );
      legend.forEach(([p, n], k) => {
        const [lx, ly] = [x + (k % per) * 96, y + 56 + Math.floor(k / per) * 20];
        g.fillStyle = COLOR[p];
        g.fillRect(lx, ly, 12, 12);
        text(n, lx + 16, ly + 12, SALT, 14);
      });
      text(`直前の硬直 ${this.stunNow || this.lastStun}F`, x + long * 8 - 168, y + 69, GOLD, 16);
    }
    if (o.boost || o.homing) {
      const b = new Brush(g);
      const x = vw - 334;
      let y = 180;
      const line = (
        label: string,
        tone: string,
        cells: readonly (readonly [side: string, value: string])[],
        family = "Orvelka",
      ): void => {
        g.fillStyle = alpha(INK, 0.8);
        g.fillRect(x, y, 300, 28);
        b.text(label, x + 12, y + 20, 16, tone, "left", 700, BODY);
        cells.forEach(([side, value], i) => {
          const at = x + 104 + i * 98;
          g.fillStyle = side;
          g.fillRect(at, y + 5, 5, 18);
          b.text(value, at + 14, y + 21, family === BODY ? 16 : 20, SALT, "left", 700, family);
        });
        y += 30;
      };
      const both = (label: string, read: (f: Fighter) => string): void =>
        line(
          label,
          SALT,
          [me, foe].map((f, i) => [SIDE[i]!, read(f)]),
        );
      if (o.boost) {
        both("ブースト", (f) => `${Math.round((f.boost / SYSTEM.boostMax) * 100)}%`);
        both("ダウン値", (f) => f.downValue.toFixed(1));
        both("補正", (f) => `${Math.round((1 - f.correction) * 100)}%`);
        if (this.hurt) line("敵の状態", SALT, [[SIDE[1]!, lasting(this.hurt)]], BODY);
      }
      if (o.homing)
        for (const q of w.shots.slice(0, 6))
          line(
            q.tracking ? "誘導中" : "直進",
            q.tracking ? GOLD : SALT,
            [[SIDE[q.team === me.team ? 0 : 1]!, CARDS.get(q.source)?.def.label ?? ""]],
            BODY,
          );
    }
    if (this.recording) {
      g.fillStyle = ROSE;
      g.fillRect(vw / 2 - 120, 230, 240, 40);
      text(`記録中 ${(this.recording.length / 60).toFixed(1)}秒`, vw / 2 - 74, 257, SALT, 20);
    }
  }
}
