import type { BattleView } from "#/battle/index.ts";
import { CAMERA } from "#/camera/index.ts";
import { ALERT, BODY, BURST, Brush, GOLD, INK, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
import { ST, alive, bySlot, spec, type Fighter, type World } from "#/sim/index.ts";
import { Lookout, type Threat } from "#/threats/index.ts";
import { Chart, RIM, ROUND } from "./chart.ts";
import { CHORD, Ensign } from "./ensign.ts";
import { Forces } from "./forces.ts";
import { CREST, HULL, Hull } from "./hull.ts";
import { proclaim } from "./proclaim.ts";
import { Rack } from "./rack.ts";
import { Sights } from "./sights.ts";
import { Slate, type Box } from "./slate.ts";
import { titles, type Billing, type Heading } from "./titles.ts";

const CLEAR_OF_FOE = 240;

interface Notice {
  text: string;
  sub: string;
  color: string;
  age: number;
  life: number;
}

export class Hud implements Billing {
  readonly canvas: HTMLCanvasElement;
  slot: number;
  readonly index: number;
  private readonly b: Brush;
  private rack: Rack;
  private hull: Hull;
  private ensign: Ensign;
  private readonly forces: Forces;
  private readonly chart: Chart;
  private sights: Sights;
  private lookout = new Lookout();
  private notices: Notice[] = [];
  private home: number | null = null;
  private readonly slates = [new Slate(), new Slate(), new Slate()] as const;
  private beats = 0;
  private drawn = 0;
  private turn = 0;
  threats: Threat[] = [];
  hint = "";
  heading: Heading | null = null;
  names: Record<number, string> = {};
  squads: readonly string[] | null = null;

  constructor(canvas: HTMLCanvasElement, slot: number, index: number) {
    this.canvas = canvas;
    this.slot = slot;
    this.index = index;
    this.b = new Brush(canvas.getContext("2d")!);
    this.rack = new Rack(this.b);
    this.hull = new Hull(this.b);
    this.ensign = new Ensign(this.b);
    this.forces = new Forces(this.b);
    this.chart = new Chart(this.b);
    this.sights = new Sights(this.b);
  }

  double(): Hud {
    const { canvas, slot, index, heading, names, squads } = this;
    return Object.assign(new Hud(canvas, slot, index), { heading, names, squads });
  }

  sit(slot: number): void {
    const { b } = this;
    this.slot = slot;
    [this.rack, this.hull, this.ensign, this.sights, this.lookout] = [
      new Rack(b),
      new Hull(b),
      new Ensign(b),
      new Sights(b),
      new Lookout(),
    ];
    this.notices = [];
    for (const s of this.slates) s.wipe();
  }

  side(team: number): 0 | 1 {
    return team === this.home ? 0 : 1;
  }

  private readonly paint = (team: number): string => SIDE[this.side(team)];

  notice(text: string, sub: string, color: string, life = 90): void {
    const same = this.notices.find((n) => n.text === text);
    if (same) {
      same.age = Math.min(same.age, 10);
      return;
    }
    this.notices.push({ text, sub, color, age: 0, life });
    if (this.notices.length > 3) this.notices.shift();
  }

  tick(w: World): void {
    const me = bySlot(w, this.slot)!;
    this.beats++;
    this.home ??= me.team;
    this.threats = this.lookout.list(w, me);
    this.rack.tick(w, me);
    this.hull.tick(
      me,
      w.events.some((e) => e.t === "hit" && e.a === this.slot),
      [this.rack.ready("chargeShot"), this.rack.ready("chargeMelee")],
    );
    this.forces.tick(w, me);
    this.chart.tick();
    this.sights.tick(w, me);
    this.sights.dry = alive(me) && this.rack.asks("main");
    for (const e of w.events) {
      if (e.t === "kill") {
        const v = bySlot(w, e.a)!;
        if (v.team !== me.team)
          this.notice("ゲキハ", `${spec(v).kana}  -${e.v}`, this.paint(me.team), 110);
        else if (v !== me) this.notice("アイカタ ダウン", `-${e.v}`, ALERT, 100);
      }
      if (e.t === "rally") {
        const v = bySlot(w, e.a)!;
        if (v === me) this.notice("モチナオシ", `${spec(v).rally!.label}  ${e.v}`, SEA, 110);
        else if (v.team !== me.team) this.notice("テキ モチナオシ", spec(v).kana, ALERT, 100);
      }
      if (e.t === "stand") {
        const v = bySlot(w, e.a)!;
        if (v === me) this.notice("ハイスイ", "攻撃と足が上がり、当てるほど耐久が戻る", SEA, 130);
        else if (v.team !== me.team) this.notice("テキ ハイスイ", spec(v).kana, ALERT, 110);
      }
      if (e.t === "deflect" && e.a === this.slot) this.notice("ハジイタ", "", SEA, 40);
    }
    if (this.ensign.tick(me))
      this.notice(me.ex >= 100 ? "ゼンカクセイ" : "ハンカクセイ", CHORD, BURST[me.burstType]!, 100);
    for (const n of this.notices) n.age++;
    this.notices = this.notices.filter((n) => n.age < n.life);
  }

  draw(w: World, view: BattleView): void {
    const { b } = this;
    const { g } = b;
    const { width, height } = this.canvas;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    const s = Math.min(height / 1080, width / 1380);
    g.scale(s, s);
    const vw = width / s;
    const vh = height / s;
    const me = bySlot(w, this.slot)!;
    const home = (this.home ??= me.team);
    g.textBaseline = "alphabetic";
    g.lineJoin = "miter";
    const { hud } = view.staging;
    const show = hud * (1 - (view.cutin.now?.open ?? 0));
    const {
      rack,
      hull,
      sights,
      slates: [top, port, starboard],
    } = this;
    const moved = this.beats !== this.drawn;
    this.drawn = this.beats;
    if (moved) this.turn = 1 - this.turn;
    if (show >= 1)
      sights.draw(
        w,
        view,
        this.index,
        me,
        this.paint,
        this.names,
        this.forces.said,
        this.threats,
        vw,
        vh,
        rack.height,
      );
    const part = (x: number, y: number, run: () => void, k = show): void => {
      g.save();
      g.translate(x * (1 - k), y * (1 - k));
      run();
      g.restore();
    };
    const panel = (
      slate: Slate,
      on: number,
      boxes: readonly Box[],
      x: number,
      y: number,
      run: () => void,
      k = show,
    ): void => {
      if (k >= 1) return slate.draw(b, s, boxes, moved && on === this.turn, run);
      slate.wipe();
      part(x, y, run, k);
    };
    if (hud > 0)
      panel(
        top,
        0,
        this.forces.boxes(vw),
        0,
        -240,
        () => this.forces.draw(w, me, home, this.paint, this.names, vw),
        hud,
      );
    if (show > 0) {
      const y = vh - CREST - 100 - ROUND;
      panel(
        port,
        0,
        [
          [0, y - RIM, 40 + ROUND + RIM, y + ROUND],
          [0, y + ROUND, HULL + 20, vh],
        ],
        -460,
        0,
        () => {
          hull.draw(me, this.paint(me.team), vh, y);
          this.chart.draw(
            w,
            me,
            this.paint,
            view.viewers[this.index]!.follow.heading,
            Math.atan(Math.tan((CAMERA.fov * Math.PI) / 360) * (vw / vh)),
            40 + ROUND,
            y,
          );
        },
      );
      rack.covered = sights.covered;
      panel(starboard, 1, rack.boxes(vw, vh), 460, 0, () => rack.draw(vw, vh));
      if (alive(me))
        part(-60, 360, () =>
          this.ensign.draw(
            me,
            hull.boost(me, vw, vh, sights.crossed, vh - rack.height - 34, vw - 400),
            vw,
            sights.crossed,
          ),
        );
    }
    if (show >= 1) {
      sights.chain(vw, vh);
      this.messages(vw, vh);
      if (me.state === ST.dead && !w.over) this.redeploy(me, vw, vh);
    }
    proclaim(b, w, view, home, this.names, vw, vh);
    titles(b, w, view, this, vw, vh);
  }

  private redeploy(me: Fighter, vw: number, vh: number): void {
    const { b } = this;
    const [x, y, w] = [vw / 2 - 190, vh * 0.52, 380];
    b.g.fillStyle = alpha(INK, 0.88);
    b.g.fillRect(x, y, w, 72);
    b.g.fillStyle = GOLD;
    b.g.fillRect(x, y, w * Math.min(1, me.stateFrame / Math.max(1, me.stateLength)), 72);
    const words = (color: string): void => {
      b.text("サイシュツゲキ", x + 24, y + 48, 32, color);
      b.text(
        String(Math.max(1, Math.ceil((me.stateLength - me.stateFrame) / 60))),
        x + w - 24,
        y + 55,
        52,
        color,
        "right",
      );
    };
    const cut = x + w * Math.min(1, me.stateFrame / Math.max(1, me.stateLength));
    b.part(x, y, cut - x, 72, () => words(INK));
    b.part(cut, y, x + w - cut, 72, () => words(SALT));
  }

  private messages(vw: number, vh: number): void {
    const { b } = this;
    const { g } = b;
    let y = vh * 0.19;
    for (const n of this.notices) {
      const t = Math.min(1, n.age / 7);
      const out = Math.min(1, (n.life - n.age) / 12);
      g.globalAlpha = t * out;
      const head = b.wide(n.text, 40);
      const w = Math.max(260, head + 76);
      const x = vw / 2 - CLEAR_OF_FOE - w - (1 - t) * 70;
      b.area(
        [
          [x, y],
          [x + w, y],
          [x + w - 14, y + 29],
          [x + w, y + 58],
          [x, y + 58],
          [x + 14, y + 29],
        ],
        alpha(INK, 0.88),
      );
      b.text(n.text, x + w / 2, y + 43, 40, n.color, "center");
      if (n.sub) {
        const sub = b.wide(n.sub, 20, BODY) + 36;
        g.fillStyle = n.color;
        g.fillRect(x + w - sub, y + 62, sub, 32);
        b.text(n.sub, x + w - sub / 2, y + 85, 20, INK, "center", 700, BODY);
      }
      g.globalAlpha = 1;
      y += n.sub ? 104 : 68;
    }
    if (!this.hint) return;
    const w = b.wide(this.hint, 20, BODY) + 44;
    g.fillStyle = alpha(INK, 0.84);
    g.fillRect(vw / 2 - w / 2, vh - 62, w, 38);
    b.text(this.hint, vw / 2, vh - 36, 20, SALT, "center", 700, BODY);
  }
}
