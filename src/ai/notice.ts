import { len2, len3 } from "#/math.ts";
import { aimedAt, type Fighter, type World } from "#/sim/index.ts";
import { SYSTEM, type CPU } from "#/tuning/index.ts";
import { PLAYS, spreads, widest } from "./book.ts";
import {
  look,
  turretVolley,
  type Foe,
  type Own,
  type Shape,
  type Sight,
  type Threat,
  type View,
} from "./eye.ts";

export type Skill = (typeof CPU.levels)[number];

interface Pose extends Shape {
  since: number;
  began: number;
}
interface Gaze {
  actual: Pose;
  noticed: Pose;
  pending: readonly (readonly [at: number, pose: Pose])[];
  boostLeft: number;
}

interface Spotted {
  noticedAt: number;
  since: number;
}

const EXPECTED_SHOT_DELAY = { least: 2, more: 7 };
const AUTOFIRE_WAVE = 24;
const FORESEEN_WINDUP = 24;
const OVERLOOKED_SLOWER_BY = 2;
const SAME_TRAP_WITHIN = 12;
const FORGETS_BEYOND = 99;
const PLACED_KINDS: ReadonlySet<string> = new Set(["mine", "drone", "wall", "fog", "pool"]);

export function framesFromSpan([fast, usual, slow]: Skill["noticesAfter"], u: number): number {
  const v = 2 * u - 1;
  return v < 0 ? usual - (usual - fast) * v * v : usual + (slow - usual) * v * v * v;
}

export function misjudgment(u: number): number {
  const v = 2 * u - 1;
  return 2.2 * v * Math.abs(v);
}

const startedMove = (a: Shape, b: Shape): boolean => a.move !== b.move || a.moveAge < b.moveAge;
const changedPose = (a: Shape, b: Shape): boolean =>
  a.state !== b.state || a.stateFrame < b.stateFrame || startedMove(a, b);

export class Eyes {
  private readonly seed: number;
  private recentViews: View<Pose>[] = [];
  private foesSeen = new Map<number, Gaze>();
  private shotsSpotted = new Map<number, Spotted>();

  constructor(seed: number) {
    this.seed = seed;
  }

  clone(): Eyes {
    const e = new Eyes(this.seed);
    e.recentViews = this.recentViews.slice();
    e.foesSeen = new Map(this.foesSeen);
    e.shotsSpotted = new Map(this.shotsSpotted);
    return e;
  }

  private dice(a: number, b: number): number {
    let h = Math.imul(this.seed ^ a, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  private noticeDelay(skill: Skill, u: number, pace: number): number {
    return Math.round(
      Math.max(skill.noticesAfter[0], framesFromSpan(skill.noticesAfter, u) * pace),
    );
  }

  private trackPose(now: number, f: Shape, skill: Skill, pace: number): Pose {
    const gaze = this.foesSeen.get(f.slot);
    const changed = !gaze || changedPose(f, gaze.actual);
    const actual = {
      ...f,
      since: changed ? now : gaze.actual.since,
      began: !gaze || startedMove(f, gaze.actual) ? now : gaze.actual.began,
    };
    if (!gaze) {
      this.foesSeen.set(f.slot, { actual, noticed: actual, pending: [], boostLeft: 1 });
      return actual;
    }
    const pending = changed
      ? [
          ...gaze.pending,
          [now + this.noticeDelay(skill, this.dice(now, f.slot), pace), actual] as const,
        ]
      : gaze.pending;
    const due = pending.findLastIndex(([at]) => at <= now);
    this.foesSeen.set(f.slot, {
      ...gaze,
      actual,
      noticed: due < 0 ? gaze.noticed : pending[due]![1],
      pending: due < 0 ? pending : pending.slice(due + 1),
    });
    return actual;
  }

  private spotShot(now: number, threat: Threat, aimed: number, skill: Skill, strain: number): void {
    if (this.shotsSpotted.has(threat.id)) return;
    const shooter = this.foesSeen.get(threat.by)?.actual;
    const slower =
      threat.by === aimed
        ? strain
        : strain *
          skill.othersNoticedSlowerBy *
          (this.dice(threat.id, 6) < skill.overlooksOthersShots ? OVERLOOKED_SLOWER_BY : 1);
    const nextToKnownTrap = this.recentViews
      .at(-2)
      ?.threats.some(
        (o) =>
          o.kind === "trap" &&
          o.by === threat.by &&
          o.source === threat.source &&
          this.shotsSpotted.get(o.id)!.noticedAt <= now &&
          len2(o.x - threat.x, o.z - threat.z) < SAME_TRAP_WITHIN,
      );
    const expected =
      nextToKnownTrap && this.dice(threat.id, 6) >= skill.overlooksOthersShots
        ? Math.round(EXPECTED_SHOT_DELAY.least + this.dice(threat.id, 5) * EXPECTED_SHOT_DELAY.more)
        : Infinity;
    const wave =
      shooter?.move === threat.source
        ? Math.floor(
            Math.max(
              0,
              now - shooter.began - (PLAYS.get(threat.source)?.def.spawns?.[0]?.at ?? 0),
            ) / AUTOFIRE_WAVE,
          )
        : 0;
    this.shotsSpotted.set(threat.id, {
      noticedAt: now + Math.min(expected, this.noticeDelay(skill, this.dice(threat.id, 5), slower)),
      since: shooter?.move === threat.source ? shooter.began + wave * AUTOFIRE_WAVE : now,
    });
  }

  private expectShot(me: Fighter, foe: Foe, { dodgesFramesBeforeHit }: Skill): Threat | undefined {
    const def = PLAYS.get(foe.move)?.def;
    const spawn = def?.spawns?.[0];
    if (!spawn) return undefined;
    const flat = {
      id: -9 - foe.slot,
      by: foe.slot,
      source: foe.move,
      target: me.slot,
      lungesIn: 0,
      lungeSpeed: 0,
    };
    const volley =
      spawn.shot.kind === "drone" && foe.target === me.slot
        ? turretVolley(spawn.shot, foe.moveAge - spawn.at)
        : undefined;
    if (volley)
      return {
        ...flat,
        ...volley,
        kind: "turret",
        x: me.x,
        y: me.y,
        z: me.z,
        vx: 0,
        vy: 0,
        vz: 0,
        homing: 0,
        since: foe.began,
      };
    if (PLACED_KINDS.has(spawn.shot.kind) && !(spawn.shot.run && spawn.shot.dmg)) return undefined;
    if (spreads(spawn.shot)) {
      const past = spawn.at + spawn.shot.life - foe.moveAge;
      return past > 0
        ? {
            ...flat,
            kind: "pulse",
            x: foe.x,
            y: foe.y + spawn.from[1],
            z: foe.z,
            vx: 0,
            vy: 0,
            vz: 0,
            radius: widest(spawn.shot),
            homing: 0,
            hitsIn: spawn.at - foe.moveAge,
            endsIn: past,
            since: foe.began,
          }
        : undefined;
    }
    if (foe.target !== me.slot) return undefined;
    const wave = def.loop ? Math.floor(Math.max(0, foe.moveAge - spawn.at) / AUTOFIRE_WAVE) : 0;
    const since = foe.began + wave * AUTOFIRE_WAVE;
    const flown = foe.moveAge - spawn.at - wave * AUTOFIRE_WAVE;
    const beam = spawn.shot.kind === "laser";
    const foreseen = beam && spawn.at > FORESEEN_WINDUP;
    const [earliest, latest] = dodgesFramesBeforeHit
      ? [-dodgesFramesBeforeHit, -1]
      : [
          EXPECTED_SHOT_DELAY.least +
            Math.floor(this.dice(since, foe.slot + 16) * EXPECTED_SHOT_DELAY.more),
          AUTOFIRE_WAVE,
        ];
    if ((!foreseen && flown < earliest) || flown > latest) return undefined;
    const [dx, dy, dz] = [me.x - foe.x, me.y - foe.y, me.z - foe.z];
    const rate = (spawn.shot.run ?? spawn.shot.speed) / Math.max(1, len3(dx, dy, dz));
    const travelled = beam ? 0 : rate * flown;
    return {
      ...flat,
      kind: beam ? "beam" : "shot",
      x: foe.x + dx * travelled,
      y: foe.y + SYSTEM.body.center + dy * travelled,
      z: foe.z + dz * travelled,
      vx: dx * rate,
      vy: dy * rate,
      vz: dz * rate,
      radius: spawn.shot.radius,
      homing: spawn.shot.home,
      hitsIn: beam ? Math.max(0, 1 / rate - flown) : 0,
      endsIn: 0,
      since,
    };
  }

  private readsStand(slot: number, skill: Skill): boolean {
    return this.dice(slot, 7) < skill.readsLastStand;
  }

  private hasNoticed(threat: Threat, v: View<Pose>, now: number, ripe: boolean): boolean {
    if (threat.id >= 0) return this.shotsSpotted.get(threat.id)!.noticedAt <= now;
    const { noticed } = this.foesSeen.get(threat.by)!;
    return (
      noticed.swinging > 0 &&
      (ripe || v.foes.some((f) => f.slot === threat.by && f.since === noticed.since))
    );
  }

  private feelOwn(old: Own, now: Own, readsStand: boolean): Own {
    const { beam } = old;
    const turnsByLever = this.recentViews.findLast((v) => v.own.turnsByLever !== undefined)?.own
      .turnsByLever;
    const turned = this.recentViews.reduce((n, v, i) => n + (i ? (v.own.beam?.turn ?? 0) : 0), 0);
    return {
      ...old,
      stands: now.stands && readsStand,
      yaw: turnsByLever ? now.yaw : old.yaw,
      shotsOut: [...old.shotsOut, ...now.shotsOut],
      placedShots: [...old.placedShots, ...now.placedShots],
      assistOut: old.assistOut || now.assistOut,
      beam: beam && { ...beam, yaw: beam.yaw - turned },
    };
  }

  watch(w: World, me: Fighter, skill: Skill, strain: number, now: number): Sight {
    const aimed = aimedAt(me);
    const view = look(w, me);
    const { recentViews } = this;
    recentViews.push({
      ...view,
      foes: view.foes.map((f) =>
        this.trackPose(
          now,
          f,
          skill,
          f.slot === aimed ? strain : strain * skill.othersNoticedSlowerBy,
        ),
      ),
    });
    while (recentViews.length > skill.seesFramesAgo + 1) recentViews.shift();
    for (const threat of view.threats)
      if (threat.id >= 0) this.spotShot(now, threat, aimed, skill, strain);
    const old = recentViews[0]!;
    const lag = recentViews.length - 1;
    const foes = old.foes.map((f): Foe => {
      const gaze = this.foesSeen.get(f.slot)!;
      const { noticed } = gaze;
      const isNoticedMove = f.since === noticed.since;
      const elapsed = now - noticed.since;
      const boostLeft = Math.min(1, Math.max(0, gaze.boostLeft - f.boostUse));
      this.foesSeen.set(f.slot, { ...gaze, boostLeft });
      return {
        ...f,
        x: f.x + f.vx * lag,
        y: f.y + f.vy * lag,
        z: f.z + f.vz * lag,
        state: noticed.state,
        stateFrame: elapsed,
        move: noticed.move,
        moveAge: now - noticed.began,
        since: noticed.since,
        began: noticed.began,
        busyFor:
          Math.round(
            noticed.busyFor *
              (1 +
                skill.misreadsTimingBy *
                  strain *
                  misjudgment(this.dice(noticed.since, f.slot + 8))),
          ) - elapsed,
        swinging: noticed.swinging,
        shielded: isNoticedMove && f.shielded,
        counters: isNoticedMove && f.counters,
        evadesFor: Math.max(0, noticed.evadesFor - elapsed),
        stands: f.stands && this.readsStand(f.slot, skill),
        boostLeft: 0.5 + (boostLeft - 0.5) * skill.avoidsWaste,
      };
    });
    const threats: Threat[] = [];
    const counted = new Set<number>();
    recentViews.forEach((v, i) => {
      const gone = lag - i;
      for (const threat of v.threats) {
        if (
          counted.has(threat.id) ||
          !this.hasNoticed(threat, v, now, gone >= skill.noticesAfter[0])
        )
          continue;
        counted.add(threat.id);
        threats.push({
          ...threat,
          x: threat.x + threat.vx * gone,
          y: threat.y + threat.vy * gone,
          z: threat.z + threat.vz * gone,
          lungesIn: Math.max(0, threat.lungesIn - gone),
          hitsIn: threat.hitsIn - gone,
          endsIn: threat.endsIn - gone,
          since:
            threat.id < 0
              ? this.foesSeen.get(threat.by)!.noticed.since
              : this.shotsSpotted.get(threat.id)!.since,
        });
      }
    });
    for (const foe of foes) {
      const threat = this.expectShot(me, foe, skill);
      if (
        threat &&
        !threats.some(
          (o) => o.by === threat.by && o.source === threat.source && o.since === threat.since,
        )
      )
        threats.push(threat);
    }
    if (this.shotsSpotted.size > FORGETS_BEYOND) {
      const inView = new Set(recentViews.flatMap((v) => v.threats.map((threat) => threat.id)));
      this.shotsSpotted = new Map([...this.shotsSpotted].filter(([id]) => inView.has(id)));
    }
    const own = this.feelOwn(old.own, view.own, this.readsStand(me.slot, skill));
    return { ...old, framesLate: lag, foes, threats, own };
  }
}
