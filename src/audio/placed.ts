import { eager, whole } from "#/effects/index.ts";
import type { Fighter, Shot, SimEvent, World } from "#/sim/index.ts";
import type { Look } from "#/tuning/index.ts";
import type { Desk, Stream } from "./desk.ts";
import { barrel } from "./guns.ts";
import type { Hearing } from "./hearing.ts";

const EMBER = {
  gain: { blaze: 0.46, boat: 0.4 } as Partial<Record<Look, number>>,
  fresh: 12,
  fade: 24,
  most: 5,
  gap: 0.06,
  linger: 0.05,
};
const BURST = { rate: 1.5, gain: 0.8 };
const LURK = { slow: 0.42, quick: 0.1, rate: 1.1, rise: 0.4, gain: 0.45, swell: 0.55 };

const spotted = (s: Shot): SimEvent => ({
  t: "blast",
  a: s.owner,
  b: -1,
  x: s.x,
  y: s.y,
  z: s.z,
  v: 0,
  s: "",
});
const prey = (w: World, s: Shot): Fighter | undefined =>
  w.fighters
    .filter((f) => f.team !== s.team && f.hp > 0)
    .toSorted((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];

export class Placed {
  private readonly desk: Desk;
  private readonly fires = new Map<number, Stream & { seen: number }>();
  private boards = new Map<number, number>();

  constructor(desk: Desk) {
    this.desk = desk;
  }

  tick(h: Hearing): void {
    this.burn(h);
    this.lurk(h);
    this.clad(h);
  }

  private burn(h: Hearing): void {
    const { desk, fires } = this;
    const t = desk.now;
    const { shots } = h.w;
    const caught = shots.find(
      (s) => s.spec.cling === "foe" && s.bearer >= 0 && s.age < EMBER.fresh,
    );
    if (caught && desk.once(`cling${caught.bearer}`, 1))
      h.say(
        barrel(caught.source, caught.spec.look),
        spotted(caught),
        h.mine(caught.bearer) ? "aimed" : "near",
      );
    const lit = shots
      .flatMap((s) => {
        const gain = s.dead ? undefined : EMBER.gain[s.spec.look];
        return gain === undefined ? [] : [{ s, gain, p: h.place(s.x, s.y, s.z) }];
      })
      .toSorted((a, b) => b.p.vol - a.p.vol)
      .slice(0, EMBER.most);
    for (const { s, gain, p } of lit) {
      let v = fires.get(s.id);
      if (!v) {
        const stream = desk.flow("blaze", desk.field);
        if (!stream) continue;
        v = { ...stream, seen: t };
        fires.set(s.id, v);
        if (s.spec.look === "blaze" && s.age < EMBER.fresh && desk.once("kindle", EMBER.gap))
          h.say("kindle", spotted(s), "near");
      }
      v.seen = t;
      v.voice.gain.gain.setTargetAtTime(
        gain * p.vol * Math.min(1, (s.spec.life - s.age) / EMBER.fade),
        t,
        0.08,
      );
      v.tone.frequency.setTargetAtTime(900 + 9000 * (1 - p.far) ** 2.2, t, 0.05);
      v.pan.pan.setTargetAtTime(p.pan, t, 0.05);
    }
    for (const [id, v] of fires)
      if (t - v.seen > EMBER.linger) {
        desk.end(v.voice, EMBER.linger);
        fires.delete(id);
      }
  }

  private lurk(h: Hearing): void {
    const { w, desk } = h;
    const [keen] = w.shots
      .flatMap((s) => {
        const k = s.spec.wary && !s.dead && h.mine(prey(w, s)?.slot ?? -1) ? eager(w, s) : 0;
        return k > 0 ? [{ s, k }] : [];
      })
      .toSorted((a, b) => b.k - a.k);
    if (!keen || !desk.once("lurk", LURK.slow + (LURK.quick - LURK.slow) * keen.k)) return;
    const { s, k } = keen;
    h.say(barrel(s.source, s.spec.look), spotted(s), "aimed", {
      rate: LURK.rate + LURK.rise * k,
      gain: LURK.gain + LURK.swell * k,
    });
  }

  private clad(h: Hearing): void {
    const worn = h.w.shots.filter((s) => s.bearer >= 0 && s.spec.kind === "wall" && !s.dead);
    for (const s of worn)
      if (
        whole(s, s.hp) < (this.boards.get(s.id) ?? 0) &&
        this.desk.once(`board${s.id}${whole(s, s.hp)}`, 1)
      )
        h.say("wreck", spotted(s), h.mine(s.bearer) ? "own" : "near", BURST);
    this.boards = new Map(worn.map((s) => [s.id, whole(s, s.hp)]));
  }

  clear(): void {
    for (const v of this.fires.values()) this.desk.end(v.voice, 0.05);
    this.fires.clear();
    this.boards.clear();
  }
}
