import { CAMERA } from "#/camera/index.ts";
import { Brush, INK, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
import { nameOf } from "#/names.ts";
import { ST, alive, bySlot, type Fighter, type World } from "#/sim/index.ts";
import { Lookout, type Threat } from "#/threats/index.ts";
import { Boost } from "./boost.ts";
import { Chart } from "./chart.ts";
import { Ensign, REACH } from "./ensign.ts";
import { Forces, MATE, berth } from "./forces.ts";
import { Hull } from "./hull.ts";
import { fixed, tag, told } from "./legend.ts";
import { arcade, cap, capLong, type Caps } from "./keys.ts";
import { Notices, type Notice } from "./notices.ts";
import { proclaim } from "./proclaim.ts";
import { Rack } from "./rack.ts";
import type { Scene } from "./scene.ts";
import { isSeat } from "./seat.ts";
import { Sights } from "./sights.ts";
import { Slate, type Box } from "./slate.ts";
import { titles, type Billing, type Heading } from "./titles.ts";
import { TOLD } from "./told.ts";

export interface Hint {
  key?: string;
  text: string;
}

export class Hud implements Billing {
  readonly canvas: HTMLCanvasElement;
  slot: number;
  readonly index: number;
  private readonly b: Brush;
  private readonly forces: Forces;
  private readonly chart: Chart;
  private rack: Rack;
  private hull: Hull;
  private boost: Boost;
  private ensign: Ensign;
  private sights: Sights;
  private notices: Notices;
  private lookout = new Lookout();
  private home: number | null = null;
  private readonly slates = [new Slate(), new Slate(), new Slate()] as const;
  private beats = 0;
  private drawn = 0;
  private turn = 0;
  threats: Threat[] = [];
  hints: readonly Hint[] = [];
  lift = 0;
  heading: Heading | null = null;
  names: Record<number, string> = {};
  squads: readonly string[] | null = null;
  caps: Caps = arcade;
  named = false;

  constructor(canvas: HTMLCanvasElement, slot: number, index: number) {
    this.canvas = canvas;
    this.slot = slot;
    this.index = index;
    this.b = new Brush(canvas.getContext("2d")!);
    this.forces = new Forces(this.b);
    this.chart = new Chart(this.b);
    this.rack = new Rack(this.b);
    this.hull = new Hull(this.b);
    this.boost = new Boost(this.b);
    this.ensign = new Ensign(this.b);
    this.sights = new Sights(this.b);
    this.notices = new Notices(this.b);
  }

  double(): Hud {
    const { canvas, slot, index, heading, names, squads, caps } = this;
    return Object.assign(new Hud(canvas, slot, index), { heading, names, squads, caps });
  }

  sit(slot: number): void {
    const { b } = this;
    this.slot = slot;
    [this.rack, this.hull, this.boost, this.ensign, this.sights, this.notices, this.lookout] = [
      new Rack(b),
      new Hull(b),
      new Boost(b),
      new Ensign(b),
      new Sights(b),
      new Notices(b),
      new Lookout(),
    ];
    for (const s of this.slates) s.wipe();
  }

  side(team: number): 0 | 1 {
    return team === this.home ? 0 : 1;
  }

  private readonly paint = (team: number): string => SIDE[this.side(team)];

  notice(n: Notice): void {
    this.notices.add(n);
  }

  tick(w: World): void {
    const me = bySlot(w, this.slot)!;
    this.beats++;
    this.home ??= me.team;
    this.threats = this.lookout.list(w, me);
    for (const part of [this.rack, this.boost, this.ensign, this.sights]) part.caps = this.caps;
    this.rack.tick(w, me);
    this.hull.tick(
      me,
      w.events.some((e) => e.t === "hit" && e.a === this.slot),
    );
    this.boost.tick(me, [this.rack.ready("chargeShot"), this.rack.ready("chargeMelee")]);
    this.ensign.tick(me);
    this.forces.tick(w, me);
    this.chart.tick();
    this.sights.tick(w, me);
    this.sights.dry = alive(me) && this.rack.asks("main");
    for (const e of w.events) {
      if (e.t === "kill") {
        const v = bySlot(w, e.a)!;
        if (v !== me)
          this.notice({
            text: v.team === me.team ? TOLD.lost : TOLD.killed,
            sub: nameOf(v.machine),
            grand: true,
            color: this.paint(v.team === me.team ? 1 - me.team : me.team),
            life: 110,
          });
      }
      if (e.t === "rally" || e.t === "stand") {
        const f = bySlot(w, e.a)!;
        if (e.t === "rally" || f.team !== me.team)
          this.notice({
            text: TOLD[e.t],
            ...(f === me ? {} : { sub: nameOf(f.machine) }),
            ...(e.t === "rally" ? { sum: `+${e.v}` } : {}),
            color: f === me ? SEA : this.paint(f.team),
            life: 110,
          });
      }
      if (e.t === "deflect" && e.a === this.slot)
        this.notice({ text: TOLD.deflected, color: SEA, life: 40 });
    }
    this.notices.tick();
  }

  draw(w: World, view: Scene): void {
    const { b, named } = this;
    const { g } = b;
    if (named && !this.beats) this.tick(w);
    const { width, height } = this.canvas;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    const { s, vw, vh } = b.spread(width, height);
    const me = bySlot(w, this.slot)!;
    const home = (this.home ??= me.team);
    g.textBaseline = "alphabetic";
    g.lineJoin = "miter";
    const hud = named ? 1 : view.staging.hud;
    const show = named ? 1 : hud * (1 - (view.cutin.now?.open ?? 0));
    const {
      rack,
      hull,
      sights,
      slates: [top, port, starboard],
    } = this;
    const moved = this.beats !== this.drawn;
    this.drawn = this.beats;
    if (moved) this.turn = 1 - this.turn;
    sights.told = named ? [] : this.notices.box(vh);
    if (show >= 1)
      sights.draw(
        w,
        view,
        this.index,
        me,
        this.paint,
        this.names,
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
    const { forces, chart } = this;
    const foes = w.fighters.filter((f) => f.team !== home).length;
    forces.covered = sights.timed;
    if (hud > 0)
      panel(
        top,
        0,
        [...forces.boxes(vw, foes), chart.box(berth(vw))],
        0,
        -320,
        () => {
          forces.draw(w, me, home, this.paint, this.names, vw);
          chart.draw(
            w,
            me,
            this.paint,
            view.viewers[this.index]!.follow.heading,
            Math.atan(Math.tan((CAMERA.fov * Math.PI) / 360) * (vw / vh)),
            berth(vw),
          );
        },
        hud,
      );
    if (show > 0) {
      this.ensign.hushed = sights.crossed;
      panel(port, 0, [[0, vh - MATE.foot - MATE.tall - 8, REACH, vh]], -620, 0, () => {
        hull.draw(w, me, this.paint(me.team), vh);
        if (alive(me)) this.ensign.draw(me, vh);
        forces.mate(w, me, this.paint, this.names, vh);
      });
      rack.covered = sights.covered;
      panel(starboard, 1, rack.boxes(vw, vh), 520, 0, () => rack.draw(vw, vh));
      if (alive(me)) part(0, 200, () => this.boost.draw(me, vw, vh));
    }
    if (show >= 1) {
      sights.chain(vw, vh);
      if (alive(me)) this.ensign.call(me, vw, vh);
      if (!named) this.notices.draw(vh);
      if (this.hints.length && !named) this.whisper(vw, vh);
      if (me.state === ST.dead && !w.over) this.redeploy(me, vw, vh);
    }
    if (named) return this.call(w, me, vw, vh);
    proclaim(b, w, view, home, this.names, vw, vh);
    titles(b, w, view, this, vw, vh);
  }

  private call(w: World, me: Fighter, vw: number, vh: number): void {
    const { b, rack, sights, names } = this;
    const seated = w.fighters.some((f) => f.team !== me.team && isSeat(names[f.slot] ?? ""));
    const [arms] = rack.boxes(vw, vh) as [Box];
    for (const t of [...fixed(w, me, arms, seated, vw, vh), ...told(sights.seen, vw)])
      tag(b, t, vw);
  }

  private redeploy(me: Fighter, vw: number, vh: number): void {
    const { b } = this;
    const [wide, tall] = [430, 88];
    const [x, y] = [vw / 2 - wide / 2, vh * 0.52];
    const done = Math.min(1, me.stateFrame / Math.max(1, me.stateLength));
    const left = Math.max(1, Math.ceil((me.stateLength - me.stateFrame) / 60));
    const say = (color: string): void => {
      b.say(TOLD.again, x + 44, y + 58, 38, color, { lean: true });
      b.figure(String(left), x + wide - 14, y + 68, 74, color, { align: "right" });
    };
    b.slab(x, y, wide, tall, alpha(INK, 0.9));
    say(SALT);
    b.within(x, y, wide * done, tall, () => {
      b.slab(x, y, wide, tall, SALT);
      say(INK);
    });
  }

  private whisper(vw: number, vh: number): void {
    const { b } = this;
    const parts = this.hints.map(({ key, text }) => ({
      key,
      text,
      lead: key ? capLong(b, key, 28) + 14 : 0,
      long: b.sayLong(text, 20),
    }));
    const wide = parts.reduce((a, q) => a + q.lead + q.long + 28, 16);
    const y = Math.min(vh * 0.75, vh - this.lift - 50);
    let x = vw / 2 - wide / 2;
    b.slab(x, y, wide, 44, alpha(INK, 0.86));
    x += 26;
    for (const { key, text, lead, long } of parts) {
      if (key) cap(b, key, x, y + 8, 28);
      b.say(text, x + lead, y + 29, 20, SALT);
      x += lead + long + 28;
    }
  }
}
