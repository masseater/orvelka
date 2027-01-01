import { Seams } from "#/effects/index.ts";
import { bySlot, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import type { Threat } from "#/threats/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Ails } from "./ails.ts";
import { Alarms } from "./alarms.ts";
import { Beams } from "./beams.ts";
import { Blows, clash, kill, parry } from "./blows.ts";
import { Desk } from "./desk.ts";
import { here, weight } from "./fighters.ts";
import { Gauges } from "./gauges.ts";
import { barrel } from "./guns.ts";
import { Hearing, type Ear } from "./hearing.ts";
import { Jets, type Body } from "./jets.ts";
import { Leash } from "./leash.ts";
import { dash, fall, jump, land, morph, recover, skip, step } from "./legs.ts";
import { charge, erupt, finish, holdOut, rouse } from "./omens.ts";
import { Placed } from "./placed.ts";
import { raze } from "./rubble.ts";
import { Scenes, type StageCue } from "./scenes.ts";
import { blast, fizzle, seek, shoot, strikeWall } from "./shots.ts";
import { Skirts } from "./skirts.ts";
import { outcome, stakes } from "./stakes.ts";
import { Swings, swing } from "./swings.ts";

const RUSH = { gap: 6, most: 8 };
const SEAM = { enter: { tune: 1.2, gain: 0.7 }, fall: { tune: 0.75, gain: 0.85 } } as const;
const FREE = 4;
const TOPPLE = 0.05;
const SEVER = 0.04;

export class Sound extends Desk {
  private readonly leash = new Leash(this);
  private readonly blows = new Blows();
  private readonly swings = new Swings();
  private readonly ails = new Ails();
  private readonly seams = new Seams();
  private readonly jets = new Jets(this);
  private readonly beams = new Beams(this);
  private readonly placed = new Placed(this);
  private readonly skirts = new Skirts();
  private readonly alarms = new Alarms();
  private readonly gauges = new Gauges(this);
  private readonly scenes = new Scenes(this);
  private heard = 0;
  private run = 0;
  private away = false;
  private late = false;

  constructor(tunes = true, turn?: Promise<unknown>) {
    super(tunes, turn);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.jets.on) this.away = true;
    });
  }

  private crowded(): boolean {
    const now = performance.now();
    this.run = now - this.heard < RUSH.gap ? this.run + 1 : 0;
    this.heard = now;
    if (!this.run) {
      this.late = this.away;
      this.away = false;
    }
    return this.late || this.run > RUSH.most;
  }

  battle(
    w: World,
    ears: readonly Ear[],
    threats: readonly Threat[][],
    bodies: readonly Body[],
  ): void {
    if (!this.playing) return;
    this.room(w.setup.stage);
    this.music.clear();
    const silent = this.crowded();
    const h = new Hearing(this, this.leash, { w, ears, silent });
    for (const e of w.events) this.hear(h, e);
    this.seams.tick(w);
    for (const f of w.fighters) {
      this.swings.tick(h, f);
      this.ail(h, f);
      this.blows.tick(f);
    }
    this.leash.tick(w);
    for (const b of bodies) this.jets.tick(h, b, bySlot(w, b.slot)!);
    this.beams.tick(h);
    this.placed.tick(h);
    if (!silent) this.alarms.tick(h, threats);
    if (!silent) this.skirts.tick(h);
    this.gauges.tick(h);
    this.music.heat = stakes(h);
  }

  stage(cues: readonly StageCue[], w: World, ears: readonly Ear[]): void {
    if (!this.playing || !cues.length) return;
    this.room(w.setup.stage);
    const h = new Hearing(this, this.leash, { w, ears, silent: false });
    for (const cue of cues) this.scenes.play(h, cue);
  }

  quiet(): void {
    if (this.state === "none") return;
    this.jets.clear();
    this.placed.clear();
    this.beams.clear();
    this.leave();
    this.gauges.clear();
    this.skirts.clear();
    this.seams.clear();
    this.ails.clear();
    this.leash.clear();
    this.swings.clear();
    this.away = false;
  }

  private hear(h: Hearing, e: SimEvent): void {
    const tie = this.seams.hear(h.w, e);
    if (h.silent && e.t !== "over") return;
    if (e.t === "chip" || e.t === "crumble") return raze(h, e);
    this.tell(h, e);
    if (
      h.mine(e.a) &&
      !(e.t === "cancel" && e.v) &&
      (tie === "enter" || tie === "fall") &&
      this.once(`seam${e.a}`, 0.1)
    )
      h.say("chop", e, "own", SEAM[tie]);
  }

  private tell(h: Hearing, e: SimEvent): void {
    const it = h.told(e);
    const { own, ours, actor, act, deed, news, heft } = it;
    switch (e.t) {
      case "shoot":
        return shoot(h, it);
      case "backfire":
        h.say(barrel(e.s, "beam"), e, deed, { rate: heft });
        return;
      case "seek":
        return seek(h, it);
      case "hit":
        return this.blows.land(h, it);
      case "guard":
      case "deflect":
        return parry(h, it);
      case "counter":
      case "clash":
        return clash(h, it);
      case "blast":
        return blast(h, it);
      case "wall":
        return strikeWall(h, it);
      case "fizzle":
        return fizzle(h, it);
      case "call":
        if (this.once(`call${e.a}`, 0.1)) h.say("call", e, own ? "own" : "near");
        return;
      case "leave":
        if (!this.once(`leave${e.a}${e.v}`, 0.1)) return;
        if (e.v === 1) h.say("wreck", e, "near", { gain: 1.1 });
        else h.say("gone", e, act, { gain: 0.8 });
        return;
      case "recall":
        if (this.once(`recall${e.a}`, 0.1)) h.say("gone", e, act, { gain: 0.6 });
        return;
      case "cancel":
        if (!e.v) return;
        if (own) this.makeWay(0.6, 0.08);
        h.say("chop", e, own ? "key" : deed);
        return;
      case "kill":
        this.scenes.fatal = kill(h, it);
        return;
      case "dash":
        return dash(h, it);
      case "step":
        return step(h, it);
      case "jump":
        return jump(h, it);
      case "land":
        return land(h, it);
      case "morph":
        return morph(h, it);
      case "skip":
        return skip(h, it);
      case "down":
        return fall(h, it);
      case "forced":
        if (ours)
          h.say("topple", e, "key", { pick: this.tonic(h.w), gain: own ? 0.7 : 0.95, at: TOPPLE });
        return;
      case "cut":
        if (own) h.say("sever", e, "own", { at: SEVER });
        return;
      case "wake":
        h.say("wake", e, act, { gain: 0.8 });
        return;
      case "ukemi":
        return recover(h, it);
      case "swing":
        return swing(h, it);
      case "empty":
        if (own) h.say("empty", e, "own", {}, 0);
        return;
      case "load":
        if (own || it.toMe)
          h.say(e.v ? "ram" : "breech", e, deed, { rate: heft, gain: own ? 1 : 1.4 });
        return;
      case "charge":
        return charge(h, it);
      case "burst":
        return rouse(h, it);
      case "rally":
        return holdOut(h, it);
      case "stand":
        return erupt(h, it);
      case "soak":
        if (this.once(`soak${e.a}`, 0.08))
          h.say("verge", e, deed, { gain: e.v ? 0.9 : 1.4, rate: e.v ? 1 : 0.8 });
        return;
      case "super":
        return finish(h, it);
      case "burstEnd":
      case "standEnd":
        h.say("calm", e, act);
        return;
      case "search":
        if (own) this.play("search", this.ui, { tune: this.tune(h.w) });
        return;
      case "order":
        if (own) this.play("order", this.ui);
        return;
      case "mode":
        if (!actor || MACHINES[actor.machine]!.id !== "capstan") h.say("mode", e, act);
        else if (e.v === FREE) h.say("unwind", e, deed);
        else if (e.v) h.say("winch", e, act, { rate: 0.94 + e.v * 0.05 });
        return;
      case "tow":
        h.say("tow", e, news);
        return;
      case "spawn":
        h.say("spawn", e, own ? "own" : "near", { gain: own ? 1 : 0.8 });
        return;
      case "over":
        this.music.close(outcome(h), 2.6);
        return;
      default:
    }
  }

  private ail(h: Hearing, f: Fighter): void {
    const rank = h.rankOfHurt(f);
    for (const { name, cue, close } of this.ails.hear(h.w, f))
      if (!close || rank !== "near")
        h.tie(f, h.say(name, here(f), rank, { ...cue, rate: (cue.rate ?? 1) * weight(f) }));
  }
}
