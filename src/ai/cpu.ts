import { atan2, clamp, cos, len2, len3, sin, wrap } from "#/math.ts";
import {
  BTN,
  NEUTRAL,
  ORDER,
  ST,
  aimedAt,
  alive,
  allReleased,
  ammoSlot,
  barrierOf,
  braced,
  burstOf,
  burstRouteOpen,
  bySlot,
  cutOpen,
  dashCost,
  downRate,
  firesAt,
  fixed,
  forksNow,
  groundAt,
  isReacting,
  landingFrames,
  legsOf,
  limp,
  meleeOf,
  moveKey,
  needsLoading,
  packPad,
  rouseIn,
  routeLive,
  routeOpen,
  rushRate,
  segmentHit,
  spec,
  stageOf,
  stageTiming,
  steadiesAt,
  stepShut,
  unpackPad,
  type Fighter,
  type Pad,
  type World,
} from "#/sim/index.ts";
import {
  BURSTS,
  CMD,
  CPU,
  MACHINES,
  SYSTEM,
  actionsOf,
  arrival,
  beamOf,
  formAfter,
  isMelee,
  leapFrames,
  trunk,
  weightsAt,
  type ActionDef,
  type Fork,
  type Lever,
  type MoveKey,
  type Spawn,
  type Weights,
} from "#/tuning/index.ts";
import {
  BOOK,
  BUTTONS,
  FLYING_BOOK,
  LEVER,
  MELEE_STARTS,
  PLAYS,
  type MeleeStart,
  type Play,
} from "./book.ts";
import {
  afterHits,
  bestValue,
  countedHits,
  delayed,
  meleeTurnsFrom,
  nextMovesFrom,
  strokeOf,
  type Blow,
  type NextMove,
  type Stroke,
  type Wound,
} from "./combo.ts";
import {
  bestShareOfHits,
  closestPass,
  hpUntilGaugeIsGone,
  isClosingIn,
  isUnderFire,
  isWatched,
  openingOf,
  type Foe,
  type Life,
  type Mate,
  type Opening,
  type Own,
  type Place,
  type Sight,
  type Threat,
} from "./eye.ts";
import { Eyes, framesFromSpan, misjudgment, type Skill } from "./notice.ts";

type X = Pad["x"];
type Y = Pad["y"];
type Weighted<T> = [T, number][];
type Tactic = "tradeShots" | "waitForOpening" | "closeIn" | "fallBack" | "helpMate";

const EXACT_LEVER = 1 << 20;
const RELEASE_SHOT = 1 << 21;
const RELEASE_MELEE = 1 << 22;
const ATTACK_BUTTONS = BTN.shot | BTN.melee | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;
const DIRECTIONS: readonly (readonly [X, Y])[] = [
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [0, 1],
  [1, -1],
  [-1, -1],
  [0, -1],
];
const STRAIGHT_DIRECTIONS = DIRECTIONS.filter(([x, y]) => !x || !y);
const padOf = (x: X, y: Y, btn = 0): number => packPad({ x, y, btn });
const isBehindCover = (w: Place, me: Fighter, foe: Foe): boolean =>
  segmentHit(w.stage, me.x, me.y + 12, me.z, foe.x, foe.y + SYSTEM.body.center, foe.z) >= 0;
const isInPlay = (f: Mate): boolean => f.state !== ST.dead && f.state !== ST.enter;
const framesToHit = (play: Play, { foe, distance, above }: Scene): number => {
  const { lobFrames, lobFramesMin } = SYSTEM.shot;
  if (play.def.dive) return leapFrames(play.def, SYSTEM.melee.bladeTall, above);
  const { framesToFire, speed, startsAhead } = limp(foe) ? play.atHelplessFoe : play;
  return play.lobSpeed && limp(foe)
    ? framesToFire -
        lobFrames +
        Math.min(lobFrames, Math.max(lobFramesMin, distance / play.lobSpeed))
    : framesToFire + Math.max(0, distance - startsAhead) / speed;
};
const powerRate = (dmg: number): number => Math.min(1.8, Math.max(0.6, dmg / 75));
const placedDamage = (play: Play, { own }: Scene): number =>
  play.triggersPlaced ? own.placedShots.reduce((n, r) => (r.id === play.id ? n + r.dmg : n), 0) : 0;
const lifeOf = (machine: number, hp: number): Life => ({
  cost: MACHINES[machine]!.cost,
  full: MACHINES[machine]!.hp,
  hp,
});
const shoots = ({ def }: Play): boolean => (def.spawns?.[0]?.shot.dmg ?? 0) > 0;
const chargeShotOf = (me: Fighter): Play => PLAYS.get(spec(me).actions.chargeShot.id)!;
const awaitsPress = ({ plannedPress, input }: Fighter): boolean =>
  plannedPress !== 0 || (input.cmd !== CMD.none && input.cmdAge <= SYSTEM.input.buffer);
const leapLandsOn = (play: Play, me: Fighter, scene: Scene): boolean => {
  const { foe, opening } = scene;
  const { dive, blow } = play.def;
  const arrival = framesToHit(play, scene) * scene.misreading;
  if (opening ? arrival > opening.to : foe.state === ST.land) return false;
  if (limp(foe)) return true;
  const movesFor = opening?.isLanding ? Math.min(opening.from, arrival) : arrival;
  const [dx, dz] = [foe.x - me.x, foe.z - me.z];
  const l = Math.max(0.01, len2(dx, dz));
  const ahead = (dive!.gap ?? SYSTEM.dive.gap) + ((foe.vx * dx + foe.vz * dz) / l) * movesFor;
  const aside = (Math.abs(foe.vx * dz - foe.vz * dx) / l) * movesFor;
  return len2(ahead, aside) <= blow!.reach && atan2(aside, ahead) <= blow!.arc;
};
const hasMissed = ({ action, hitsLanded, moveFrame, grounded }: Fighter): boolean =>
  action?.blow !== undefined &&
  hitsLanded === 0 &&
  (action.dive
    ? grounded === 1 && moveFrame > action.dive.from + 1
    : moveFrame >= action.blow.start + action.blow.active);
const repeat = (n: number, word: number): number[] => Array.from({ length: n }, () => word);
const isStoppedByBarrier = (f: Fighter, yaw: number, x: number, z: number, at: number): boolean => {
  const b = f.meleeKey ? barrierOf(f) : f.action?.barrier;
  return (
    b !== undefined &&
    (f.meleeKey !== "" || (f.moveFrame + at >= b.from && f.moveFrame + at <= b.to)) &&
    (b.around === true || Math.abs(wrap(atan2(x - f.x, z - f.z) - yaw)) < SYSTEM.react.barrierArc)
  );
};

interface Mind {
  seed: number;
  plannedPads: number[];
  rolls: Map<string, number>;
  heldButtons: number;
  autofireLeft: number;
  chargeKeptFor: number;
  nextAttackIn: number;
  thinksIn: number;
  dodgeCommittedFor: number;
  looksAroundIn: number;
  shareOfHits: number;
  idleFor: number;
  liesFor: number;
  burstRetryIn: number;
  chargesAgainIn: number;
  leverX: X;
  leverY: Y;
  headingLeft: number;
  driftLeft: number;
  dashesLeft: number;
  flightLeft: number;
  flightHeight: number;
  skipsSeen: number;
  cutStepAt: number;
  isLanding: boolean;
  landingTrick: string;
  followUp: string;
  pauseAfterFiring: number;
  tactic: Tactic;
  tacticLeft: number;
  panic: number;
  hitsSeen: number;
  foeHpsSeen: readonly number[];
  myRecentHits: readonly { at: number; slot: number; blow: Blow }[];
  foeWound: Wound | null;
  haltedFrames: number;
}

interface Scene {
  foe: Foe;
  distance: number;
  above: number;
  opening: Opening | null;
  misreading: number;
  redLock: boolean;
  own: Own;
  underFire: boolean;
  underGunfire: boolean;
  watched: boolean;
  foeBehindCover: boolean;
  bearing: number;
  foeIsPulsing: boolean;
  foeIsClosing: boolean;
  chased: boolean;
  watchedFromAfar: boolean;
  preferredNear: number;
  preferredFar: number;
  mate: Mate | undefined;
  mateInTrouble: boolean;
  mateInWay: boolean;
}

interface Axes {
  forwardX: number;
  forwardZ: number;
  rightX: number;
  rightZ: number;
}

function axesToward(me: Fighter, foe: Foe | undefined): Axes {
  const dx = foe ? foe.x - me.x : 0;
  const dz = foe ? foe.z - me.z : 0;
  const d = len2(dx, dz);
  const [fx, fz] = d > 0.5 ? [dx / d, dz / d] : [sin(me.yaw), cos(me.yaw)];
  return { forwardX: fx, forwardZ: fz, rightX: -fz, rightZ: fx };
}

function distanceFromPath(
  a: { x: number; z: number },
  x: number,
  z: number,
  p: { x: number; z: number },
): number {
  const [ux, uz] = [x - a.x, z - a.z];
  const k = Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / Math.max(1, ux * ux + uz * uz));
  return k > 0 ? len2(a.x + ux * k - p.x, a.z + uz * k - p.z) : Infinity;
}

function hazardOf(threat: Threat, a: Fighter, x: number, z: number, W: Weights["heading"]): number {
  if (threat.kind === "beam")
    return crossesBeam(threat, a, x, z, threat.radius + W.hazardMargin) ? W.crossesMineOrBeam : 0;
  if (threat.kind === "trap")
    return len2(threat.x - a.x, threat.z - a.z) >= threat.radius &&
      distanceFromPath(a, x, z, threat) < threat.radius
      ? W.crossesTrap
      : 0;
  return threat.kind === "mine" &&
    a.y - threat.y < threat.radius + W.hazardMargin &&
    distanceFromPath(a, x, z, threat) < threat.radius + W.hazardMargin
    ? W.crossesMineOrBeam
    : 0;
}

function crossesBeam(
  threat: Threat,
  a: { x: number; z: number },
  x: number,
  z: number,
  near: number,
): boolean {
  const l = Math.max(0.01, len2(threat.vx, threat.vz));
  const [ux, uz] = [threat.vx / l, threat.vz / l];
  if ((x - threat.x) * ux + (z - threat.z) * uz < 0) return false;
  const was = (a.x - threat.x) * uz - (a.z - threat.z) * ux;
  const now = (x - threat.x) * uz - (z - threat.z) * ux;
  return Math.abs(now) < near || was * now < 0;
}

interface Footing {
  axes: Axes;
  free: boolean;
  locked: boolean;
  lastMoment: number | undefined;
}
type Answer = number[] | "cannotMove" | undefined;

const ownPoolIsOut = ({ own }: Scene): boolean =>
  own.shotsOut.some((id) => PLAYS.get(id)?.wornAs === "pool");
const attackKey = ({ by, source, since }: Threat): string => `${by}.${source}.${since}`;
const isInFront = (
  me: Fighter,
  { forwardX, forwardZ }: Axes,
  { x, z }: Threat,
  cos: number,
): boolean => (x - me.x) * forwardX + (z - me.z) * forwardZ > len2(x - me.x, z - me.z) * cos;

export class Cpu {
  readonly slot: number;
  level: number;
  private readonly weights: Weights;
  private eyes: Eyes;
  private mind: Mind;

  constructor(slot: number, level: number, seed: number, weights = weightsAt(level)) {
    this.slot = slot;
    this.level = level;
    this.weights = weights;
    const own = (seed * 7919 + slot * 104729 + 17) >>> 0 || 1;
    this.eyes = new Eyes(own);
    this.mind = {
      seed: own,
      plannedPads: [],
      rolls: new Map(),
      heldButtons: 0,
      autofireLeft: 0,
      chargeKeptFor: 0,
      nextAttackIn: 0,
      thinksIn: 0,
      dodgeCommittedFor: 0,
      looksAroundIn: 60,
      shareOfHits: 0.5,
      idleFor: 0,
      liesFor: 0,
      burstRetryIn: 0,
      chargesAgainIn: 60,
      leverX: slot % 2 ? -1 : 1,
      leverY: 0,
      headingLeft: 0,
      driftLeft: 0,
      dashesLeft: 0,
      flightLeft: 0,
      flightHeight: 0,
      skipsSeen: 0,
      cutStepAt: 0,
      isLanding: false,
      landingTrick: "",
      followUp: "",
      pauseAfterFiring: 0,
      tactic: "tradeShots",
      tacticLeft: 0,
      panic: 0,
      hitsSeen: 0,
      foeHpsSeen: [],
      myRecentHits: [],
      foeWound: null,
      haltedFrames: 0,
    };
  }

  clone(): Cpu {
    const c = new Cpu(this.slot, this.level, 0, this.weights);
    c.eyes = this.eyes.clone();
    c.mind = {
      ...this.mind,
      plannedPads: this.mind.plannedPads.slice(),
      rolls: new Map(this.mind.rolls),
    };
    return c;
  }

  think(w: World): number {
    const me = bySlot(w, this.slot);
    if (!me) return NEUTRAL;
    const mind = this.mind;
    if (w.halt > 0) {
      mind.haltedFrames++;
      return packPad(me.input as Pad);
    }
    const here: Place = { stage: w.stage, frame: w.frame - mind.haltedFrames };
    const seen = this.eyes.watch(
      w,
      me,
      this.skill,
      1 + this.panic * this.weights.panic.noticesSlower,
      here.frame,
    );
    if (w.over) return NEUTRAL;
    if (mind.nextAttackIn > 0) mind.nextAttackIn--;
    if (mind.thinksIn > 0) mind.thinksIn--;
    if (mind.dodgeCommittedFor > 0) mind.dodgeCommittedFor--;
    if (mind.looksAroundIn > 0) mind.looksAroundIn--;
    if (mind.idleFor > 0) mind.idleFor--;
    if (mind.burstRetryIn > 0) mind.burstRetryIn--;
    if (mind.chargesAgainIn > 0) mind.chargesAgainIn--;
    if (mind.tacticLeft > 0) mind.tacticLeft--;
    mind.panic = Math.max(0, mind.panic - this.weights.panic.calmsPerFrame);
    this.noteMyHits(w, me, seen, here.frame);
    if (!alive(me)) {
      this.dropPlans();
      mind.heldButtons = 0;
      mind.panic = 0;
      return NEUTRAL;
    }
    return this.press(
      me,
      isReacting(me) ? this.actWhileHurt(here, me, seen) : this.fight(here, me, seen),
    );
  }

  private noteMyHits(w: World, me: Fighter, seen: Sight, now: number): void {
    const mind = this.mind;
    const foes = w.fighters.filter((f) => f.team !== me.team);
    const hurtFoes =
      me.hitsLanded > mind.hitsSeen ? foes.filter((f, i) => f.hp < mind.foeHpsSeen[i]!) : [];
    const victim = hurtFoes.find((f) => f.slot === aimedAt(me)) ?? hurtFoes[0];
    const def = meleeOf(me) ?? me.action;
    if (victim && def) {
      const blows = countedHits(def, me.meleeStage);
      const rate = downRate(me, isMelee(def) || def.blow !== undefined);
      const fresh = blows
        .slice(Math.min(mind.hitsSeen, blows.length - 1), me.hitsLanded)
        .map((b) => ({ at: now, slot: victim.slot, blow: { ...b, at: 0, down: b.down * rate } }));
      mind.myRecentHits = [...mind.myRecentHits, ...fresh].filter(
        (q) => q.at > now - seen.framesLate,
      );
      const onVictim = mind.myRecentHits.filter((q) => q.slot === victim.slot).map((q) => q.blow);
      mind.foeWound = {
        ...afterHits(
          { blows: onVictim, doneAt: 0, cannotCancel: true },
          seen.foes.find((foe) => foe.slot === victim.slot)!.wound,
          1,
        ),
        at: 0,
        gain: 0,
      };
    }
    mind.hitsSeen = me.hitsLanded;
    mind.foeHpsSeen = foes.map((f) => f.hp);
    const justFelled =
      mind.foeWound !== null &&
      (mind.foeWound.hp <= 0 || mind.foeWound.down >= SYSTEM.damage.downLimit)
        ? mind.myRecentHits.findLast((q) => q.at > now - seen.framesLate)
        : undefined;
    if (justFelled) seen.foes.find((foe) => foe.slot === justFelled.slot)!.untouchable = 1;
  }

  private get skill(): Skill {
    return CPU.levels[this.level]!;
  }

  private get panic(): number {
    return this.mind.panic * (1 - this.skill.playsForTeam * this.weights.panic.resistedByTeamPlay);
  }

  private get tacticWeights() {
    return this.weights[this.mind.tactic];
  }

  private dropPlans(): void {
    const mind = this.mind;
    mind.plannedPads.length = 0;
    mind.autofireLeft = 0;
    mind.followUp = "";
    mind.landingTrick = "";
    mind.isLanding = false;
    mind.driftLeft = 0;
  }

  private random(): number {
    let x = this.mind.seed;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    this.mind.seed = x >>> 0;
    return this.mind.seed / 4294967296;
  }

  private rollOf(key: string): number {
    const { rolls } = this.mind;
    const k = rolls.get(key);
    if (k !== undefined) return k;
    const v = this.random();
    rolls.set(key, v);
    if (rolls.size > 64) rolls.delete(rolls.keys().next().value!);
    return v;
  }

  private decides(key: string, p: number): boolean {
    return this.rollOf(key) < p;
  }

  private misreads(key: string): number {
    return (
      misjudgment(this.rollOf(key)) *
      this.skill.misreadsTimingBy *
      (1 + this.panic * this.weights.panic.misreadsMore)
    );
  }

  private pressFrames(): number {
    const [least, more] = this.skill.holdsButtonFor;
    return least + Math.floor(this.random() * (more + 1));
  }

  private pickWeighted<T>(list: Weighted<T>, u = this.random()): T | undefined {
    let at = u * list.reduce((n, [, v]) => n + v, 0);
    for (const [q, v] of list) if ((at -= v) <= 0) return q;
    return undefined;
  }

  private press(me: Fighter, word: number): number {
    const mind = this.mind;
    const input = me.input;
    const pad = unpackPad(word & 0xfffff);
    const released = (word & RELEASE_SHOT ? BTN.shot : 0) | (word & RELEASE_MELEE ? BTN.melee : 0);
    if (mind.autofireLeft > 0) mind.autofireLeft--;
    pad.btn |= (mind.heldButtons | (mind.autofireLeft > 0 ? BTN.shot : 0)) & ~released;
    const turned = pad.x !== input.x || pad.y !== input.y;
    if (
      !(word & EXACT_LEVER) &&
      turned &&
      (pad.x || pad.y) &&
      !(pad.btn & ~input.btn & ATTACK_BUTTONS)
    ) {
      const wouldDoubleTap =
        input.tapAge < SYSTEM.input.doubleTap && input.tapX === pad.x && input.tapY === pad.y;
      if (
        wouldDoubleTap ||
        (pad.x === 0 && pad.y === 1 && input.downAge < SYSTEM.input.guardWindow)
      ) {
        if (pad.x === 0) pad.x = mind.leverX || 1;
        else pad.y = pad.y === 0 ? 1 : 0;
      }
    }
    return packPad(pad);
  }

  private leverPad(btn = 0): number {
    return padOf(this.mind.leverX, this.mind.leverY, btn);
  }

  private chordIsSettled(me: Fighter): boolean {
    const i = me.input;
    const n = SYSTEM.input.chord;
    return !(
      (i.btn & BTN.shot && i.shotAge < n) ||
      (i.btn & BTN.melee && i.meleeAge < n) ||
      (i.btn & BTN.jump && i.jumpAge < n)
    );
  }

  private isCharged(me: Fighter, btn: number): boolean {
    const need = spec(me).charge;
    return btn === BTN.shot ? me.input.shotHold >= need.shot : me.input.meleeHold >= need.melee;
  }

  private likingOf(play: Play): number {
    return this.weights.use?.[play.id] ?? play.weight;
  }

  private hasAmmo(me: Fighter, play: Play): boolean {
    return actionsOf(spec(me))[play.slot]?.ammo === undefined || me.ammo[play.slot]! >= 1;
  }

  private recoveryLever(me: Fighter, seen: Sight, key: string): [Pad["x"], Pad["y"]] {
    const W = this.weights.downed;
    if (this.decides(`${key} in place`, W.recoversInPlace)) return [0, 0];
    const side = this.decides(`${key} side`, 0.5) ? 1 : -1;
    return [
      side,
      seen.foes.some((foe) => !foe.untouchable && len2(foe.x - me.x, foe.z - me.z) < W.foeWithin)
        ? -1
        : 0,
    ];
  }

  private actWhileHurt(w: Place, me: Fighter, seen: Sight): number {
    const skill = this.skill;
    const W = this.weights.downed;
    const mind = this.mind;
    this.dropPlans();
    mind.tacticLeft = 0;
    mind.panic = Math.min(1, mind.panic + this.weights.panic.risesPerHurtFrame);
    if (me.state === ST.down) {
      if (mind.liesFor === 0)
        mind.liesFor = W.liesFor + Math.floor(this.random() * W.liesForSpread);
      return me.stateFrame < mind.liesFor
        ? NEUTRAL
        : padOf(...this.recoveryLever(me, seen, `lying ${w.frame - me.stateFrame}`), BTN.jump);
    }
    if (me.state === ST.getUp) return NEUTRAL;
    const key = `hurt ${w.frame - me.stateFrame}`;
    if (
      me.burstLeft === 0 &&
      seen.own.burstGauge >= BURSTS[me.burstType]!.escapeAt &&
      me.stateFrame ===
        Math.round(framesFromSpan(skill.noticesAfter, this.rollOf(`burst out ${key}`))) &&
      this.random() <
        skill.punishesOpenings *
          (me.hp < me.hpMax * W.weakBelowHp ? W.burstsOutWhenWeak : W.burstsOut)
    )
      return padOf(0, 0, BTN.burst);
    if (
      rouseIn(me) === 0 &&
      this.decides(key, W.recovers * (1 + skill.avoidsWaste)) &&
      this.random() < W.recoversEachFrame
    )
      return padOf(...this.recoveryLever(me, seen, key), BTN.jump);
    return NEUTRAL;
  }

  private fight(w: Place, me: Fighter, seen: Sight): number {
    const mind = this.mind;
    mind.liesFor = 0;
    const flying = me.state === ST.morph;
    const dodge = flying ? null : this.dodge(w, me, seen);
    if (dodge) {
      this.dropPlans();
      mind.plannedPads = dodge;
      mind.dodgeCommittedFor = this.weights.dodge.commitsFor;
    }
    if (mind.plannedPads.length) return mind.plannedPads.shift()!;
    const foe = seen.foes.find((f) => f.slot === aimedAt(me));
    if (!foe) return flying ? NEUTRAL : this.leverPad();
    this.holdCharge(me, len2(foe.x - me.x, foe.z - me.z));
    const switchTarget = this.chooseTarget(w, me, seen);
    if (switchTarget !== undefined) return switchTarget;
    const mateInTrouble = seen.mate !== undefined && this.isInTrouble(seen, seen.mate);
    if (
      mind.tacticLeft === 0 ||
      (mateInTrouble &&
        mind.tactic !== "helpMate" &&
        this.decides(`help mate ${w.frame >> 6}`, this.skill.playsForTeam))
    )
      this.chooseTactic(me, foe, seen, mateInTrouble);
    const scene = this.readScene(w, me, foe, seen, mateInTrouble);
    if (foe.untouchable || foe.state === ST.down || !scene.redLock) mind.autofireLeft = 0;
    if (me.meleeKey) return this.swing(w, me, scene, seen);
    if (me.state === ST.act && me.action) return this.endAction(w, me, scene, seen);
    return (
      this.reloadMain(w, me) ??
      this.attack(w, me, scene, seen) ??
      (flying ? this.fly(w, me, scene, seen) : this.move(w, me, scene, seen))
    );
  }

  private reloadMain(w: Place, me: Fighter): number | undefined {
    const main = BOOK[me.machine]![me.mode]!.find((play) => play.weapon === "main");
    if (
      !main ||
      me.loading ||
      !needsLoading(me, main.def) ||
      !this.chordIsSettled(me) ||
      !this.decides(`reload ${w.frame >> 4}`, this.skill.avoidsWaste)
    )
      return undefined;
    return !me.action ||
      (ammoSlot(me.action) === main.slot &&
        allReleased(me.action, me.moveFrame - this.mind.pauseAfterFiring))
      ? this.tapButton(me, this.mind.leverX, this.mind.leverY, BTN.shot)
      : undefined;
  }

  private emptinessRefilledBy(me: Fighter, key: MoveKey | "block"): number {
    return actionsOf(spec(me)).reduce(
      (n, a, k) =>
        (a?.ammo?.regain?.[key] ?? a?.ammo?.regain?.[trunk(key) as MoveKey])
          ? Math.max(n, 1 - me.ammo[k]! / a!.ammo!.max)
          : n,
      0,
    );
  }

  private isInTrouble(seen: Sight, f: Mate): boolean {
    return (
      isInPlay(f) &&
      (f.state === ST.land ||
        (f.state >= ST.stagger && f.state <= ST.getUp) ||
        (!f.grounded && f.boost < SYSTEM.boostMax * 0.2)) &&
      isUnderFire(seen, f.slot, f.x, f.z)
    );
  }

  private chooseTactic(me: Fighter, foe: Foe, seen: Sight, mateInTrouble: boolean): void {
    const skill = this.skill;
    const W = this.weights.tactic;
    const mind = this.mind;
    const order = seen.mate?.order ?? 0;
    const boostLead = (me.boost / SYSTEM.boostMax - foe.boostLeft) * skill.avoidsWaste;
    const whenWeak = me.hp < me.hpMax * W.weakBelowHp ? 1 + skill.playsForTeam : 1;
    const whenCrowded =
      seen.foes.filter((f) => f.target === me.slot && !f.untouchable).length > 1
        ? 1 + W.fallBackWhenDoubleTeamed
        : 1;
    const boldness =
      (order === ORDER.forward ? 2 : order === ORDER.back ? 0.3 : 1) *
      (0.4 + 0.6 * skill.aggression);
    mind.tactic =
      this.pickWeighted<Tactic>([
        ["tradeShots", W.tradeShots],
        [
          "waitForOpening",
          foe.untouchable ? 0 : W.waitForOpening * (1 + Math.max(0, boostLead) * W.perBoostLead),
        ],
        [
          "closeIn",
          foe.untouchable
            ? 0
            : (W.closeIn + spec(me).character.style.melee * W.closeInWithMeleeStyle) *
              boldness *
              (1 + Math.max(0, boostLead) * W.perBoostLead) *
              (me.burstLeft > 0 ? W.closeInDuringBurst : 1),
        ],
        [
          "fallBack",
          W.fallBack *
            whenWeak *
            whenCrowded *
            (1 + Math.max(0, -boostLead) * W.fallBackPerBoostDeficit) *
            (me.burstLeft > 0 ? 0 : 1),
        ],
        ["helpMate", mateInTrouble ? W.helpMate * skill.playsForTeam : 0],
      ]) ?? "tradeShots";
    mind.tacticLeft = W.lasts + Math.floor(this.random() * W.lastsSpread);
  }

  private readScene(w: Place, me: Fighter, foe: Foe, seen: Sight, mateInTrouble: boolean): Scene {
    const { mate } = seen;
    const order = mate?.order ?? 0;
    const [near, far] = spec(me).character.range;
    const W = this.weights.spacing;
    const { shareOfHits } = this.mind;
    const scale =
      (order === ORDER.forward ? W.orderedForward : order === ORDER.back ? W.orderedBack : 1) *
      (mate === undefined || !isInPlay(mate) || me.burstLeft > 0 || shareOfHits === 0.5
        ? 1
        : shareOfHits < 0.5
          ? 1 + W.backsOffWhenSparingHp * this.skill.playsForTeam
          : 1 - W.stepsUpWhenTakingHits * this.skill.playsForTeam) *
      this.tacticWeights.distance;
    const dx = foe.x - me.x;
    const dz = foe.z - me.z;
    return {
      foe,
      distance: len3(dx, foe.y - me.y, dz),
      above: me.y - foe.y,
      opening: openingOf(w, foe, me.slot),
      misreading: 1 + this.misreads(`timing ${foe.slot}.${foe.since}`),
      redLock: seen.own.redLock,
      own: seen.own,
      preferredNear: near * scale,
      preferredFar: far * scale,
      mate,
      mateInTrouble,
      mateInWay:
        mate !== undefined &&
        isInPlay(mate) &&
        distanceFromPath(me, foe.x, foe.z, mate) < this.weights.shooting.clearOfMate &&
        this.decides(`mate in way ${w.frame >> 5}`, this.skill.playsForTeam),
      underFire: isUnderFire(seen, me.slot, me.x, me.z),
      underGunfire: isUnderFire(seen, me.slot, me.x, me.z, false),
      foeIsClosing: isClosingIn(foe, me),
      chased: seen.foes.some(
        (f) =>
          f.target === me.slot &&
          !f.untouchable &&
          len2(f.x - me.x, f.z - me.z) < W.chasedWithin &&
          isClosingIn(f, me),
      ),
      watchedFromAfar: isWatched(seen, me, SYSTEM.fog.clear),
      watched: isWatched(seen, me),
      foeBehindCover: false,
      bearing: Math.abs(wrap(atan2(dx, dz) - seen.own.yaw)),
      foeIsPulsing: seen.threats.some(
        (threat) => threat.kind === "pulse" && threat.by === foe.slot && threat.endsIn > 0,
      ),
    };
  }

  private planStep(
    me: Fighter,
    side: X,
    back: Y,
    hold = Math.max(this.pressFrames(), this.weights.moving.holdStepFor),
  ): number[] {
    const mind = this.mind;
    const W = this.weights.moving;
    const [x, y]: [X, Y] = stepShut(me, side, back)
      ? [side ? (-side as X) : mind.leverX || 1, 0]
      : [side, back];
    const p = padOf(x, y) | EXACT_LEVER;
    mind.cutStepAt =
      this.random() < W.rideWholeStep
        ? Infinity
        : W.cutStepAfter + Math.floor(this.random() * W.cutStepAfterSpread);
    const same = me.input.x === x && me.input.y === y;
    return [
      ...repeat(same ? this.pressFrames() : 0, NEUTRAL),
      ...repeat(this.pressFrames(), p),
      ...repeat(this.pressFrames(), NEUTRAL),
      ...repeat(hold, p),
    ];
  }

  private dash(me: Fighter): number {
    const mind = this.mind;
    const input = me.input;
    const W = this.weights.moving;
    const chord = SYSTEM.input.chord;
    const release = Math.max(
      0,
      input.btn & BTN.shot ? chord - input.shotAge : 0,
      input.btn & BTN.melee ? chord - input.meleeAge : 0,
      input.btn & BTN.jump ? this.pressFrames() : 0,
    );
    mind.headingLeft =
      W.dashFor + Math.floor(((this.random() + this.random()) / 2) * W.dashForSpread);
    mind.driftLeft = 0;
    mind.dashesLeft--;
    mind.plannedPads = [
      ...repeat(release, this.leverPad()),
      ...repeat(this.pressFrames(), this.leverPad(BTN.jump)),
      ...repeat(this.pressFrames(), this.leverPad()),
      ...repeat(this.pressFrames(), this.leverPad(BTN.jump)),
    ];
    return mind.plannedPads.shift()!;
  }

  private doubleTapFrames(me: Fighter): number {
    return me.input.jumpAge < SYSTEM.input.doubleTap ? 0 : 2 * this.skill.holdsButtonFor[0];
  }

  private hopOutOfStep(me: Fighter, brief: boolean): number {
    const W = this.weights.moving;
    this.startDrift();
    this.mind.plannedPads = [
      ...repeat(me.input.btn & BTN.jump ? this.pressFrames() : 0, this.leverPad()),
      ...repeat(
        brief ? this.pressFrames() : W.riseFor + Math.floor(this.random() * W.riseForSpread),
        this.leverPad(BTN.jump),
      ),
    ];
    return this.mind.plannedPads.shift()!;
  }

  private hop(): number {
    const W = this.weights.moving;
    this.startDrift();
    this.mind.plannedPads = [
      ...repeat(2 + Math.floor(this.random() * W.coastBeforeHop), NEUTRAL),
      padOf(0, 0, BTN.jump),
      ...repeat(W.riseFor + Math.floor(this.random() * W.riseForSpread), this.leverPad(BTN.jump)),
    ];
    return this.mind.plannedPads.shift()!;
  }

  private coast(): number {
    this.startDrift();
    this.mind.plannedPads = repeat(4, NEUTRAL);
    return NEUTRAL;
  }

  private startDrift(): void {
    const W = this.weights.moving;
    this.mind.driftLeft = Math.floor(
      (W.driftFor + this.random() * W.driftForSpread) * this.tacticWeights.drifting,
    );
  }

  private sideAwayFrom(w: Place, me: Fighter, seen: Sight, dx: number, dz: number): X {
    const mind = this.mind;
    const axes = axesToward(
      me,
      seen.foes.find((foe) => foe.slot === me.target),
    );
    const sideways = dx * axes.rightX + dz * axes.rightZ;
    const x: X =
      Math.abs(sideways) <= 2.5
        ? mind.leverX || (this.random() < 0.5 ? 1 : -1)
        : sideways > 0
          ? -1
          : 1;
    const edge = w.stage.half - 14;
    return Math.abs(me.x + axes.rightX * x * 38) > edge ||
      Math.abs(me.z + axes.rightZ * x * 38) > edge
      ? (-x as X)
      : x;
  }

  private stepAcross(
    w: Place,
    me: Fighter,
    seen: Sight,
    threat: Threat,
    key: string,
    choices: typeof DIRECTIONS = STRAIGHT_DIRECTIONS.filter(
      ([x, y]) =>
        !stepShut(me, x, y) && (x !== 0 || y < 0 || me.input.downAge >= SYSTEM.input.guardWindow),
    ),
  ): readonly [X, Y] {
    const mind = this.mind;
    const W = this.weights.dodge;
    const side = mind.leverX || (this.random() < 0.5 ? 1 : -1);
    if (this.decides(`habit ${key}`, this.skill.wavers * W.sameSideHabit)) return [side, 0];
    const axes = axesToward(
      me,
      seen.foes.find((foe) => foe.slot === aimedAt(me)),
    );
    const untilStep = 3 * this.skill.holdsButtonFor[0];
    const [dx, dz] = [threat.x - me.x - me.vx * untilStep, threat.z - me.z - me.vz * untilStep];
    const [nx, nz] =
      threat.lungeSpeed || threat.kind === "melee" || threat.kind === "turret"
        ? [-dx, -dz]
        : [threat.vx, threat.vz];
    const l = Math.max(0.01, len2(nx, nz));
    let best = -1e9;
    let chosen: readonly [X, Y] = [side, 0];
    for (const [x, y] of choices) {
      const q = W.stepLength / len2(x, y);
      const [ux, uz] = [
        (axes.forwardX * y + axes.rightX * x) * q,
        (axes.forwardZ * y + axes.rightZ * x) * q,
      ];
      const v =
        Math.min(W.stepLength, Math.abs((dx - ux) * nz - (dz - uz) * nx) / l) +
        this.safetyOf(w, me, seen, me.x + ux * 2, me.z + uz * 2) * W.mindsBadGround +
        (x === side ? 1 : 0) -
        (y ? 1 : 0);
      if (v <= best) continue;
      best = v;
      chosen = [x, y];
    }
    return chosen;
  }

  private planGuard(frames: number): number[] {
    return [
      ...repeat(this.pressFrames(), padOf(0, -1) | EXACT_LEVER),
      ...repeat(Math.max(8, Math.round(frames)), padOf(0, 1) | EXACT_LEVER),
    ];
  }

  private dodge(w: Place, me: Fighter, seen: Sight): number[] | null {
    if (
      this.mind.dodgeCommittedFor > 0 ||
      fixed(me) ||
      (me.state === ST.step && me.stateFrame < 8) ||
      me.state === ST.land ||
      me.state === ST.guard ||
      me.state === ST.burst ||
      me.state === ST.recoil
    )
      return null;
    const { dodgesFramesBeforeHit } = this.skill;
    const footing: Footing = {
      axes: axesToward(
        me,
        seen.foes.find((foe) => foe.slot === aimedAt(me)),
      ),
      free: me.state !== ST.act && !me.action,
      locked:
        me.state === ST.act &&
        !me.meleeKey &&
        me.action?.weapon !== "melee" &&
        !(me.burstLeft > 0 && BURSTS[me.burstType]!.shotStep) &&
        !routeOpen(me, "step"),
      lastMoment:
        dodgesFramesBeforeHit &&
        dodgesFramesBeforeHit + (this.isAboutToLand(w, me) ? landingFrames(me) : 0),
    };
    for (const threat of seen.threats) {
      const answer = this.answerTo(w, me, seen, threat, footing);
      if (answer) return answer === "cannotMove" ? null : answer;
    }
    return null;
  }

  private answerTo(w: Place, me: Fighter, seen: Sight, threat: Threat, footing: Footing): Answer {
    if (threat.kind === "mine") return this.steerOffMine(w, me, seen, threat);
    if (threat.kind === "pulse") return this.leavePulse(w, me, seen, threat, footing);
    if (threat.kind === "trap" || threat.target !== me.slot) return undefined;
    if (threat.kind === "turret") return this.dodgeTurret(w, me, seen, threat, footing);
    return threat.kind === "melee"
      ? this.answerMelee(w, me, seen, threat, footing)
      : this.dodgeShot(w, me, seen, threat, footing);
  }

  private steerOffMine(w: Place, me: Fighter, seen: Sight, mine: Threat): undefined {
    const [dx, dz] = [mine.x - me.x, mine.z - me.z];
    if (
      len2(dx, dz) >= this.weights.dodge.mineWithin ||
      !this.decides(`mine ${mine.id}`, this.skill.dodges)
    )
      return;
    this.mind.leverX = this.sideAwayFrom(w, me, seen, dx, dz);
    this.mind.leverY = -1;
  }

  private leavePulse(w: Place, me: Fighter, seen: Sight, pulse: Threat, { axes }: Footing): Answer {
    const [dx, dz] = [me.x - pulse.x, me.z - pulse.z];
    const inside =
      pulse.radius +
      this.weights.dodge.pulseMargin -
      len3(dx, me.y + SYSTEM.body.center - pulse.y, dz);
    const leaving =
      me.state === ST.dash && dx * me.vx + dz * me.vz > 0.7 * len2(dx, dz) * len2(me.vx, me.vz);
    return inside > 0 &&
      pulse.endsIn > 0 &&
      !leaving &&
      me.boost > dashCost(me) &&
      this.decides(`dodge ${attackKey(pulse)}`, this.skill.dodges)
      ? this.dashOutOfPulse(w, me, seen, axes, pulse, inside)
      : undefined;
  }

  private dodgeTurret(
    w: Place,
    me: Fighter,
    seen: Sight,
    turret: Threat,
    { locked }: Footing,
  ): Answer {
    const skill = this.skill;
    const W = this.weights.dodge;
    const key = `${attackKey(turret)}.${Math.round(turret.endsIn - turret.hitsIn)}`;
    const tooFast = len2(me.vx, me.vz) > W.tooFastForTurret;
    if (
      turret.endsIn <= 0 ||
      turret.hitsIn > W.stepBeforeTurret ||
      turret.hitsIn < -2 ||
      len2(turret.x - me.x, turret.z - me.z) > turret.radius ||
      tooFast ||
      !this.decides(`dodge ${key}`, skill.dodges)
    )
      return undefined;
    if (locked)
      return this.dashOutOfAction(w, me, seen, turret, key, skill.avoidsWaste * W.dashesOutOfShot);
    return me.boost < SYSTEM.boost.step && !me.grounded
      ? undefined
      : this.planStep(me, ...this.stepAcross(w, me, seen, turret, key));
  }

  private answerMelee(
    w: Place,
    me: Fighter,
    seen: Sight,
    melee: Threat,
    { axes, free, locked }: Footing,
  ): Answer {
    const skill = this.skill;
    const W = this.weights.dodge;
    const wardingOff =
      me.state === ST.act &&
      me.action !== null &&
      PLAYS.get(me.action.id)?.aim === "ward" &&
      me.moveFrame <= PLAYS.get(me.action.id)!.doneAt;
    if (braced(me) || wardingOff) return undefined;
    const key = `${melee.id}.${melee.since}`;
    const distance = len3(melee.x - me.x, melee.y - me.y, melee.z - me.z);
    if (
      distance > W.meleeWithin ||
      melee.endsIn < 0 ||
      !this.decides(`dodge melee ${key}`, W.dodgesMelee + skill.dodges * W.dodgesMeleePerSkill)
    )
      return undefined;
    const speed = Math.max(1.5, len3(melee.vx, melee.vy, melee.vz));
    if (distance - speed * Math.max(0, melee.hitsIn) > melee.radius + W.meleeReachMargin)
      return undefined;
    const inFront = isInFront(me, axes, melee, W.inFrontCos);
    if (free) {
      const leap = BOOK[me.machine]![me.mode]!.find(
        ({ def }) => def.dive && me.boost > (def.cost ?? 0) * 1.1,
      );
      if (
        leap &&
        melee.by === aimedAt(me) &&
        melee.hitsIn >= W.leapsNoLaterThan &&
        this.chordIsSettled(me) &&
        this.decides(`leap over ${key}`, W.leapsOverMelee * skill.avoidsWaste)
      )
        return [this.perform(me, leap), ...this.mind.plannedPads];
      const beatsIt = ({ def, aim, near, far, armoredUntilHit, framesToFire }: Play): boolean =>
        def.counter
          ? melee.hitsIn <= def.counter.to - 10
          : aim === "ward" &&
            near < 20 &&
            (armoredUntilHit || melee.hitsIn >= framesToFire) &&
            distance - speed * framesToFire <= far * 0.8;
      const counter = BOOK[me.machine]![me.mode]!.find(
        (play) =>
          !play.charged &&
          !play.def.evade &&
          (inFront || play.hitsAllAround) &&
          this.hasAmmo(me, play) &&
          beatsIt(play),
      );
      if (
        counter &&
        this.decides(`counter ${key}`, W.countersMelee + skill.guards * W.countersMeleePerGuard)
      )
        return [this.perform(me, counter), ...this.mind.plannedPads];
    }
    if (
      melee.hitsIn >
      W.stepBeforeMelee + misjudgment(this.rollOf(`brace ${key}`)) * W.stepBeforeMeleeSpread
    )
      return undefined;
    if (
      free &&
      inFront &&
      melee.hitsIn <= W.guardBeforeMelee &&
      this.guards(me, key, W.guardsMelee)
    )
      return this.planGuard(melee.hitsIn + 10);
    if (locked)
      return this.dashOutOfAction(w, me, seen, melee, key, skill.avoidsWaste * W.dashesOutOfMelee);
    return melee.by !== aimedAt(me) || this.decides(`sidestep ${key}`, W.sidestepsMelee)
      ? this.planStep(me, ...this.stepAcross(w, me, seen, melee, key))
      : this.planStep(me, 0, -1);
  }

  private dodgeShot(
    w: Place,
    me: Fighter,
    seen: Sight,
    shot: Threat,
    { axes, free, locked, lastMoment }: Footing,
  ): Answer {
    const skill = this.skill;
    const W = this.weights.dodge;
    const mind = this.mind;
    const key = attackKey(shot);
    const pass = closestPass(shot, me);
    const early = this.rollOf(`early ${key}`);
    const beam = shot.kind === "beam";
    const stepsBefore =
      lastMoment === undefined
        ? beam
          ? W.stepBeforeBeam + early * W.stepBeforeBeamSpread
          : W.stepBeforeShot + early * early * W.stepBeforeShotSpread
        : lastMoment + shot.radius * W.earlierPerShotRadius;
    if (pass.at < this.tooLateFor(shot) || pass.at > stepsBefore) return undefined;
    const looksHarmless =
      pass.off + this.misreads(`passes by ${key}`) * W.misjudgesPassBy >
      (beam ? W.beamPassesWithin : W.shotPassesWithin);
    if (
      looksHarmless ||
      isStoppedByBarrier(me, seen.own.yaw, shot.x, shot.z, pass.at) ||
      !this.decides(`dodge ${key}`, skill.dodges)
    )
      return undefined;
    if (this.chordIsSettled(me) && this.decides(`evasive move ${key}`, W.usesEvasiveMove)) {
      const evades = ({ def, framesToFire }: Play): boolean =>
        def.evade !== undefined ||
        (def.counter !== undefined && spec(me).counterShot !== undefined && pass.at > framesToFire);
      const move = BOOK[me.machine]![me.mode]!.find(
        (play) =>
          evades(play) &&
          this.hasAmmo(me, play) &&
          me.boost > (play.def.cost ?? 0) * 1.2 &&
          (free || routeOpen(me, play.key)),
      );
      if (move) {
        [mind.leverX, mind.leverY] = this.stepAcross(w, me, seen, shot, key);
        return [this.perform(me, move), ...mind.plannedPads];
      }
    }
    if (locked)
      return this.dashOutOfAction(
        w,
        me,
        seen,
        shot,
        key,
        skill.dodgesFramesBeforeHit ? 1 : skill.avoidsWaste * W.dashesOutOfShot,
      );
    if (me.boost >= SYSTEM.boost.step || me.grounded)
      return this.planStep(me, ...this.stepAcross(w, me, seen, shot, key));
    return free &&
      pass.at > 0 &&
      pass.off < W.guardShotWithin &&
      isInFront(me, axes, shot, W.inFrontCos) &&
      this.guards(me, key, W.guardsWithoutBoost)
      ? this.planGuard(14)
      : undefined;
  }

  private guards(me: Fighter, key: string, weight: number): boolean {
    return (
      me.guardCooldown === 0 &&
      this.decides(
        `guard ${key}`,
        this.skill.guards *
          weight *
          (1 + this.emptinessRefilledBy(me, "block") * this.weights.dodge.moreToRefillAmmo),
      )
    );
  }

  private dashOutOfAction(
    w: Place,
    me: Fighter,
    seen: Sight,
    threat: Threat,
    key: string,
    chance: number,
  ): Answer {
    return me.boost > dashCost(me) && this.decides(`dash out ${key}`, chance)
      ? this.dashAcross(w, me, seen, threat, key)
      : "cannotMove";
  }

  private isAboutToLand(w: Place, me: Fighter): boolean {
    return (
      !me.grounded &&
      me.y + me.vy * (3 * this.skill.holdsButtonFor[0] + 1) <= groundAt(w.stage, me.x, me.z, me.y)
    );
  }

  private tooLateFor(threat: Threat): number {
    return threat.kind === "beam"
      ? 0
      : this.weights.dodge.tooLateWithin + 2 * this.skill.holdsButtonFor[0];
  }

  private dashAcross(w: Place, me: Fighter, seen: Sight, threat: Threat, key: string): number[] {
    [this.mind.leverX, this.mind.leverY] = this.stepAcross(w, me, seen, threat, key, DIRECTIONS);
    const first = this.dash(me);
    return [first, ...this.mind.plannedPads];
  }

  private dashOutOfPulse(
    w: Place,
    me: Fighter,
    seen: Sight,
    axes: Axes,
    threat: Threat,
    inside: number,
  ): number[] {
    const mind = this.mind;
    const far = 46;
    let best = -1e9;
    for (const [x, y] of DIRECTIONS) {
      const l = len2(x, y);
      const nx = me.x + ((axes.forwardX * y + axes.rightX * x) / l) * far;
      const nz = me.z + ((axes.forwardZ * y + axes.rightZ * x) / l) * far;
      const v =
        len2(nx - threat.x, nz - threat.z) / this.weights.heading.unitsPerPointTooNear +
        this.safetyOf(w, me, seen, nx, nz);
      if (v <= best) continue;
      best = v;
      [mind.leverX, mind.leverY] = [x, y];
    }
    const first = this.dash(me);
    mind.headingLeft = Math.ceil(inside / legsOf(spec(me), me.mode).cruise) + this.pressFrames();
    return [first, ...mind.plannedPads];
  }

  private safetyOf(w: Place, me: Fighter, seen: Sight, x: number, z: number): number {
    const W = this.weights.heading;
    const edge = Math.max(Math.abs(x), Math.abs(z)) - (w.stage.half - 26);
    const wall = segmentHit(w.stage, me.x, me.y + 8, me.z, x, me.y + 8, z);
    return (
      (edge > 0 ? -2 - edge / 8 : 0) -
      (wall >= 0 ? 2.4 * (1 - wall) : 0) -
      seen.threats.reduce((n, threat) => Math.max(n, hazardOf(threat, me, x, z, W)), 0)
    );
  }

  private holdCharge(me: Fighter, d: number): void {
    const mind = this.mind;
    mind.chargeKeptFor =
      this.isCharged(me, BTN.shot) || this.isCharged(me, BTN.melee) ? mind.chargeKeptFor + 1 : 0;
    const isMeleeStyle = spec(me).character.style.melee > 0.5;
    if (isMeleeStyle && d < 70 && !this.isCharged(me, BTN.melee)) mind.heldButtons &= ~BTN.melee;
    const buffered = SYSTEM.input.buffer + 2;
    const isBusy =
      me.state === ST.land
        ? me.stateLength - me.stateFrame > buffered
        : me.state === ST.act && me.action !== null && me.action.total - me.moveFrame > buffered;
    if (!isBusy || !this.chordIsSettled(me)) return;
    if (
      !(mind.heldButtons & BTN.melee) &&
      !(isMeleeStyle && d < 110) &&
      !routeOpen(me, "melee") &&
      this.wantsCharge(me, "chargeMelee")
    )
      mind.heldButtons |= BTN.melee;
    else if (
      !(mind.heldButtons & BTN.shot) &&
      !routeOpen(me, "main") &&
      this.wantsCharge(me, "chargeShot")
    )
      mind.heldButtons |= BTN.shot;
  }

  private wantsCharge(me: Fighter, weapon: "chargeShot" | "chargeMelee"): boolean {
    const play = BOOK[me.machine]![me.mode]!.find((p) => p.weapon === weapon);
    return play !== undefined && this.mind.chargesAgainIn === 0 && this.hasAmmo(me, play);
  }

  private chooseTarget(w: Place, me: Fighter, seen: Sight): number | undefined {
    const mind = this.mind;
    if (mind.looksAroundIn > 0) return undefined;
    const W = this.weights.targeting;
    const { mate } = seen;
    mind.looksAroundIn = W.looksAroundEvery + Math.floor(this.random() * W.looksAroundEverySpread);
    if (mate && isInPlay(mate)) {
      const [a, b] = me.slot < mate.slot ? [me, mate] : [mate, me];
      const { leastShareOfHits } = this.weights.spacing;
      const { share } = bestShareOfHits(
        seen.own.gauge,
        lifeOf(a.machine, a.hp),
        lifeOf(b.machine, b.hp),
        [0.5, leastShareOfHits, 1 - leastShareOfHits],
      );
      mind.shareOfHits = a === me ? share : 1 - share;
    }
    if (seen.foes.length < 2) return undefined;
    const skill = this.skill;
    const current = seen.foes.find((foe) => foe.slot === me.target);
    const other = seen.foes.find((foe) => foe.slot !== me.target);
    const isGone = (foe: Foe): boolean => foe.state === ST.dead || foe.state === ST.enter;
    if (!current || !other || isGone(other)) return undefined;
    const life = (foe: Foe): Life => lifeOf(foe.machine, foe.hp);
    const savedByCurrent = isGone(current)
      ? 0
      : (hpUntilGaugeIsGone(seen.foeGauge, life(other), life(current)) -
          hpUntilGaugeIsGone(seen.foeGauge, life(current), life(other))) *
        W.perHpSavedToWin;
    const value = (foe: Foe): number => {
      if (isGone(foe)) return -99;
      const distance = len2(foe.x - me.x, foe.z - me.z);
      let score = -distance / W.unitsPerPoint;
      if (foe.untouchable || foe.state === ST.down) score -= W.untouchablePenalty;
      else if (distance < spec(me).lock) {
        if (!foe.hidden) score += W.inRedLock;
        if (openingOf(w, foe, me.slot)) score += W.hasOpening * skill.punishesOpenings;
        if (foe.armored) score -= W.armoredPenalty * (1 - spec(me).character.style.melee);
      }
      if (foe.target === me.slot) score += W.aimsAtMe;
      if (foe.swinging && distance < 90) score += W.swinging;
      if (mate && isInPlay(mate)) {
        if (foe.slot === mate.cutting) score -= W.beingCutByMatePenalty * skill.playsForTeam;
        if (foe.slot === mate.target)
          score += mate.order === ORDER.focus ? 9 : W.mateAimsToo * skill.playsForTeam;
        if (
          mate.state >= ST.stagger &&
          mate.state <= ST.knock &&
          len2(foe.x - mate.x, foe.z - mate.z) < 50
        )
          score += W.attacksMate * skill.playsForTeam;
      }
      return score + (foe === current ? savedByCurrent : -savedByCurrent) * skill.playsForTeam;
    };
    if (value(other) <= value(current) + W.staysOnCurrent) return undefined;
    mind.tacticLeft = 0;
    mind.plannedPads = repeat(this.pressFrames(), this.leverPad(BTN.search));
    return mind.plannedPads.shift()!;
  }

  private valueOf(
    w: Place,
    me: Fighter,
    play: Play,
    scene: Scene,
    open: Opening | null,
    linked = false,
  ): number {
    const v =
      scene.mateInWay && shoots(play) ? 0 : this.baseValueOf(w, me, play, scene, open, linked);
    if (v <= 0) return 0;
    const W = this.weights.shooting;
    return (
      v *
      (placedDamage(play, scene) ? W.triggersPlaced : 1) *
      (!open && play.weapon === "main" && play.def.mode?.set === 0 ? W.mainThatEndsMode : 1)
    );
  }

  private baseValueOf(
    w: Place,
    me: Fighter,
    play: Play,
    scene: Scene,
    open: Opening | null,
    linked: boolean,
  ): number {
    const skill = this.skill;
    const W = this.weights.shooting;
    const mind = this.mind;
    const def = play.def;
    const weight = this.likingOf(play);
    if (
      weight <= 0 ||
      def.evade ||
      scene.bearing > play.gunArc + W.gunArcMargin ||
      !this.hasAmmo(me, play) ||
      (scene.foeIsPulsing && (def.blow || def.dive || def.glide?.toward === "enemy"))
    )
      return 0;
    if (
      play.charged
        ? !this.isCharged(me, play.btn)
        : play.weapon === "main" && this.isCharged(me, BTN.shot)
    )
      return 0;
    if (me.action && !linked && !routeOpen(me, play.key) && !burstRouteOpen(me, play.weapon))
      return 0;
    if (def.cost && me.boost < def.cost * 1.3) return 0;
    const inRange = scene.distance >= play.near && scene.distance <= play.far;
    const foeIsDown = scene.foe.untouchable === 1 || scene.foe.state === ST.down;
    const standsStill = def.move === "stop" && def.glide?.toward !== "lever";
    const placed = placedDamage(play, scene);
    if (
      (play.staysOut && scene.own.shotsOut.includes(play.id)) ||
      (play.onlyTriggersPlaced && !placed)
    )
      return 0;
    if (def.assist && !def.join && scene.own.assistOut) return 0;
    if (
      def.move === "stop" &&
      !play.fallCancels.length &&
      !me.grounded &&
      me.boost < this.boostReserve(me) * W.boostToSpare &&
      this.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste)
    )
      return 0;
    if (play.aim === "cover" || play.aim === "aid") {
      if (
        !scene.mate ||
        !isInPlay(scene.mate) ||
        len2(scene.mate.x - me.x, scene.mate.z - me.z) > play.escortRange
      )
        return 0;
      if (play.aim === "cover") return scene.mateInTrouble ? weight * W.coverMate : 0;
      if (scene.underFire) return 0;
      if (def.tow)
        return scene.mate.state >= ST.stagger &&
          scene.mate.state <= ST.knock &&
          !scene.mate.yellowLock
          ? weight * 9 * skill.playsForTeam
          : 0;
      return scene.mate.boost < SYSTEM.boostMax * 0.45 && !scene.mate.grounded
        ? weight * 6 * skill.playsForTeam
        : 0;
    }
    const staysProtected = def.barrier !== undefined || play.staysOut || (linked && !me.meleeKey);
    const falling = play.fallCancels.length > 0 && !me.grounded;
    const exposure =
      standsStill && scene.watched && !staysProtected
        ? Math.max(
            0.05,
            1 -
              (open
                ? W.standingStillPenaltyAtOpening
                : falling
                  ? W.standingStillPenaltyWhenFallCancels
                  : W.standingStillPenalty) *
                skill.avoidsWaste *
                Math.max(0.6, play.doneAt / 30),
          )
        : 1;
    if (play.recallsPlaced && placed)
      return scene.underFire || foeIsDown || !scene.redLock
        ? 0
        : W.recallPlaced * powerRate(placed) * (open ? W.anyAtOpening : 1);
    if (play.aim === "power") {
      const ammoIsLow = this.emptinessRefilledBy(me, play.key) > W.refillsBelowAmmo;
      if (
        scene.underFire ||
        scene.distance < 40 ||
        (scene.watched && !ammoIsLow && this.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste))
      )
        return 0;
      if (def.mode?.toggle)
        return this.fittingMode(me, scene.distance) === me.mode && !ammoIsLow ? 0 : weight * 6;
      if (def.mode?.release && me.mode < def.mode.release - 1) return 0;
      if (def.mode && formAfter(def, me.mode) === me.mode) return 0;
      return scene.distance < scene.preferredFar * 2 ? weight * W.powerUp : 0;
    }
    if (play.aim === "flee") {
      if (def.mode?.toggle && this.fittingMode(me, scene.distance) !== me.mode) return weight * 4;
      return inRange &&
        (scene.foeIsClosing || scene.underFire) &&
        scene.distance < Math.max(30, scene.preferredNear) &&
        !def.mode?.toggle
        ? weight * W.escapeMove
        : 0;
    }
    if (play.wornAs === "fog")
      return scene.watchedFromAfar && !scene.underFire ? weight * W.smokescreen : 0;
    if (play.wornAs === "pool")
      return me.state === ST.morph && me.boost < SYSTEM.boostMax * W.poolBelowBoost ? weight : 0;
    if (play.tows) return scene.chased && !scene.underFire ? weight * W.decoy : 0;
    if (play.aim === "setup")
      return !scene.underFire &&
        (inRange || play.staysOut) &&
        (foeIsDown || !open) &&
        (scene.redLock || play.staysOut)
        ? weight *
            (foeIsDown ? W.placingWhileFoeIsDown : W.placing) *
            (scene.watched ? 1 - 0.6 * skill.avoidsWaste : 1)
        : 0;
    const shields = def.barrier !== undefined || def.counter !== undefined;
    if (play.aim === "ward" && shields && scene.underGunfire) return weight * W.shieldUnderFire;
    const greenShot =
      !scene.redLock &&
      play.weapon === "main" &&
      scene.distance >= play.near &&
      scene.distance <= play.far * W.greenLockReach;
    if (
      foeIsDown ||
      (!greenShot && (!inRange || !scene.redLock)) ||
      (scene.foeBehindCover && !play.passesOverWalls) ||
      this.leavesToMate(scene)
    )
      return 0;
    if (
      standsStill &&
      scene.underFire &&
      !staysProtected &&
      !play.armoredUntilHit &&
      this.decides(`stay mobile ${w.frame >> 5}`, skill.avoidsWaste)
    )
      return 0;
    if (
      def.dive &&
      !leapLandsOn(play, me, scene) &&
      this.decides(`leap at mark ${w.frame >> 5}`, skill.avoidsWaste)
    )
      return 0;
    const isMeleeHit = def.blow !== undefined || def.assist?.[0]?.blow !== undefined;
    const armorHolds = scene.foe.armored && !isMeleeHit && !def.spawns?.[0]?.shot.unblockable;
    const whenStopped = (
      isMeleeHit ? scene.foe.counters : scene.foe.shielded && !play.passesOverWalls
    )
      ? W.intoShield
      : armorHolds
        ? play.weapon === "main"
          ? W.mainIntoArmor
          : W.intoShield
        : 1;
    const whenTurning =
      scene.bearing > SYSTEM.lock.sideArc && def.face === "arc"
        ? open
          ? 0.4
          : 0.3 * (1 - skill.avoidsWaste)
        : 1;
    const arrival = (framesToHit(play, scene) + 1) * scene.misreading;
    const stopsAiming = Math.min(arrival, (steadiesAt(def) + 1) * scene.misreading);
    const fitsOpening = open !== null && stopsAiming >= open.from && arrival <= open.to - 2;
    const power = powerRate(play.power);
    if (play.aim === "ward") {
      if (staysProtected && !shields) return scene.underGunfire ? weight * W.shieldUnderFire : 0;
      if (shields && !def.blow && !def.counter) return 0;
      return (
        whenStopped *
        (fitsOpening
          ? weight * W.wardOffAtOpening * power
          : scene.foeIsClosing || scene.foe.swinging || scene.distance < scene.preferredNear * 0.8
            ? weight * W.wardOff
            : 0)
      );
    }
    if (open)
      return fitsOpening
        ? weight *
            (play.aim === "punish" ? W.punisherAtOpening : W.anyAtOpening) *
            power *
            whenTurning *
            exposure *
            whenStopped
        : 0;
    if (play.aim === "enter")
      return def.dive
        ? weight * whenStopped * (W.diveIn + spec(me).character.style.melee)
        : scene.distance > scene.preferredFar * 0.75 || def.assist
          ? weight * whenStopped
          : 0;
    if (play.aim === "punish")
      return play.charged && mind.chargeKeptFor > W.keepsChargeFor * skill.avoidsWaste
        ? weight * exposure
        : 0;
    const whenLastRound =
      play.weapon === "main" &&
      def.ammo?.mode === "each" &&
      def.ammo.max >= 4 &&
      me.ammo[play.slot]! <= 1
        ? W.lastRound
        : 1;
    const preference = greenShot
      ? W.mainInGreenLock
      : play.weapon === "main"
        ? W.main
        : !play.charged && this.isCharged(me, BTN.shot)
          ? W.othersWhileCharged
          : 1;
    return (
      weight *
      preference *
      whenLastRound *
      whenTurning *
      exposure *
      whenStopped *
      (scene.foe.state === ST.dash || scene.foe.state === ST.morph
        ? 1 - W.dashingFoePenalty * skill.playsForTeam
        : 1)
    );
  }

  private fittingMode(me: Fighter, d: number): number {
    const [nearMain, farMain] = spec(me).actions.main;
    if (!nearMain?.use || !farMain?.use || me.modeLeft > 0) return me.mode;
    const middle =
      (nearMain.use.at[0] + nearMain.use.at[1] + farMain.use.at[0] + farMain.use.at[1]) / 4;
    return d > middle + 28 ? 1 : d < middle - 28 ? 0 : me.mode;
  }

  private meleeChoices(me: Fighter, scene: Scene, open: Opening | null): Weighted<MeleeStart> {
    const skill = this.skill;
    const bag: Weighted<MeleeStart> = [];
    if (
      (scene.underFire && !scene.underGunfire) ||
      scene.foeIsPulsing ||
      scene.foe.untouchable ||
      scene.foe.state === ST.down ||
      this.leavesToMate(scene) ||
      !scene.redLock ||
      scene.foeBehindCover ||
      Math.abs(scene.foe.y - me.y) > 24 ||
      this.isCharged(me, BTN.melee) ||
      (me.action && !routeOpen(me, "melee") && !burstRouteOpen(me, "melee"))
    )
      return bag;
    const W = this.weights.melee;
    const order = scene.mate?.order ?? 0;
    const boldness =
      spec(me).character.style.melee *
      (order === ORDER.forward ? 1.5 : order === ORDER.back ? 0.3 : 1) *
      (me.burstLeft > 0 && me.burstType === 0 ? 1.8 : 1) *
      (0.7 + skill.aggression * 0.3) *
      (1 + this.emptinessRefilledBy(me, "melee") * W.moreToRefillAmmo);
    const dashing = me.state === ST.dash || me.state === ST.dashEnd;
    const flying = me.state === ST.morph;
    if (flying && scene.bearing > this.weights.flying.meleeArc) return bag;
    for (const start of MELEE_STARTS[me.machine]!) {
      if (flying !== (start.key === "fly")) continue;
      if (dashing ? start.key === "n" || start.key === "f" : start.key === "d") continue;
      if (scene.underFire && !start.def.barrier) continue;
      const rate = rushRate(me);
      const { track, early, speed } = start.def;
      if (scene.distance > track * rate * (burstOf(me)?.chase ?? 1) * 0.92) continue;
      const due =
        arrival(start.def, scene.distance, rate, clamp(len2(me.vx, me.vz), early, speed)) *
        scene.misreading;
      const fitsOpening = open !== null && due <= open.to - 1 && due >= open.from;
      if (open && !fitsOpening) continue;
      bag.push([
        start,
        boldness *
          (fitsOpening
            ? W.atOpening
            : scene.watched
              ? scene.distance < 42
                ? W.watchedAtCloseRange
                : W.watched
              : W.unwatched) *
          (scene.foe.counters ? W.intoCounter : 1) *
          (scene.underFire ? W.throughGunfire : 1) *
          (start.power / 200),
      ]);
    }
    return bag;
  }

  private tapButton(me: Fighter, x: X, y: Y, btn: number): number {
    const lift = btn === BTN.shot ? RELEASE_SHOT : btn === BTN.melee ? RELEASE_MELEE : 0;
    this.mind.plannedPads = [
      ...repeat(me.input.btn & btn ? this.pressFrames() : 0, padOf(x, y) | lift),
      ...repeat(this.pressFrames(), padOf(x, y, btn)),
    ];
    return this.mind.plannedPads.shift()!;
  }

  private startMelee(me: Fighter, c: MeleeStart): number {
    if (c.key === "fly") return this.tapButton(me, this.mind.leverX, this.mind.leverY, BTN.melee);
    return this.tapButton(me, c.x ? this.mind.leverX || 1 : 0, c.y, BTN.melee);
  }

  private leverFor(play: Play): [X, Y] {
    const mind = this.mind;
    const side = mind.leverX || (this.random() < 0.5 ? 1 : -1);
    if (play.lever) return play.lever === "side" ? [side, 0] : [0, play.lever === "fore" ? 1 : -1];
    const taken = (x: X, y: Y): boolean =>
      play.def.lever?.[(x ? "side" : y > 0 ? "fore" : "back") as Lever] !== undefined;
    const ways: [X, Y][] =
      play.def.glide?.toward === "lever"
        ? play.aim === "enter"
          ? [
              [side, 1],
              [0, 1],
            ]
          : [
              [side, 0],
              [side, -1],
            ]
        : [[mind.leverX, mind.leverY]];
    return ways.find(([x, y]) => (x || y) && !taken(x, y)) ?? [0, 0];
  }

  private perform(me: Fighter, play: Play): number {
    const mind = this.mind;
    mind.pauseAfterFiring = Math.round(framesFromSpan(this.skill.pausesAfterFiring, this.random()));
    if (play.charged) {
      mind.heldButtons &= ~play.btn;
      mind.chargeKeptFor = 0;
      mind.chargesAgainIn = Math.round(
        (this.weights.shooting.chargesAgainAfter +
          this.random() * this.weights.shooting.chargesAgainAfterSpread) /
          Math.max(0.5, this.likingOf(play)) /
          (0.4 + 0.6 * this.skill.avoidsWaste),
      );
      return this.leverPad();
    }
    const [x, y] = this.leverFor(play);
    const word = this.tapButton(me, x, y, play.btn);
    mind.autofireLeft = this.autofireFrames(play.def);
    if (play.weapon === "main" && this.wantsCharge(me, "chargeShot")) mind.heldButtons |= BTN.shot;
    return word;
  }

  private autofireFrames({ loop }: ActionDef): number {
    const W = this.weights.tempo;
    if (!loop) return 0;
    return loop.max
      ? loop.to + (loop.max - 2) * (loop.to - loop.from) + 2
      : W.autofiresFor + Math.floor(this.random() * W.autofiresForSpread);
  }

  private leavesToMate({ foe, mate }: Scene): boolean {
    return (
      mate?.cutting === foe.slot &&
      this.decides(`leave to mate ${foe.slot}.${foe.since}`, this.skill.playsForTeam)
    );
  }

  private noticedOpening(scene: Scene): Opening | null {
    const { foe, opening } = scene;
    if (!opening || this.leavesToMate(scene)) return null;
    return this.decides(
      `notice opening ${foe.slot}.${foe.since}`,
      this.skill.punishesOpenings *
        this.tacticWeights.punishing *
        (opening.isLanding ? 1 - foe.boostLeft * this.weights.tempo.doubtsLandingWithBoostLeft : 1),
    )
      ? opening
      : null;
  }

  private attack(w: Place, me: Fighter, scene: Scene, seen: Sight): number | undefined {
    const skill = this.skill;
    const W = this.weights.tempo;
    const mind = this.mind;
    if (!this.chordIsSettled(me) || me.state === ST.burst) return undefined;
    const burst = this.burstOrSuper(me, scene, seen);
    if (burst !== undefined) return burst;
    if (me.state === ST.land)
      return this.cutsLandingShort(w, me, scene) ? this.fireCharge(me) : undefined;
    if (me.state === ST.step && me.stateFrame < W.stepBeforeFiring) return undefined;
    const flying = me.state === ST.morph;
    if (mind.followUp && !flying) return this.doFollowUp(me, scene);
    const open = this.noticedOpening(scene);
    if (
      !open &&
      (mind.nextAttackIn > 0 ||
        mind.thinksIn > 0 ||
        (me.state === ST.dash && me.stateFrame < W.dashBeforeFiring) ||
        (me.loading > 0 && this.decides(`wait for reload ${w.frame >> 6}`, skill.avoidsWaste)))
    )
      return undefined;
    mind.thinksIn = W.thinksEvery + Math.floor(this.random() * W.thinksEverySpread);
    scene.foeBehindCover = isBehindCover(w, me, scene.foe);
    const { shooting, melee } = this.tacticWeights;
    const bag: Weighted<Play | MeleeStart> = this.meleeChoices(me, scene, open).map(([c, v]) => [
      c,
      open ? v : v * melee,
    ]);
    for (const play of flying ? FLYING_BOOK[me.machine]! : BOOK[me.machine]![me.mode]!) {
      const v = this.valueOf(w, me, play, scene, open) * (open ? 1 : shooting);
      if (v > 0) bag.push([play, v]);
    }
    if (!open && this.random() * W.hesitatesOverWeakChoices > bag.reduce((n, [, v]) => n + v, 0))
      return undefined;
    const chosen = this.pickWeighted(bag);
    if (!chosen) return undefined;
    mind.nextAttackIn = Math.round(
      (open
        ? W.nextAttackAfterOpening
        : flying
          ? this.weights.flying.nextAttackAfter
          : W.nextAttackAfter - W.nextAttackSoonerByAggression * skill.aggression) +
        this.random() * W.nextAttackAfterSpread +
        skill.wavers * 60,
    );
    if (!("id" in chosen)) return this.startMelee(me, chosen);
    if (flying) mind.followUp = "";
    else this.planFollowUp(me, chosen, scene, open);
    return this.perform(me, chosen);
  }

  private planFollowUp(me: Fighter, play: Play, scene: Scene, open: Opening | null): void {
    const skill = this.skill;
    const mind = this.mind;
    mind.followUp = "";
    if (play.def.inRow && this.random() < this.weights.tempo.pressesAgain)
      mind.followUp = play.def.id;
    else if (play.aim === "enter" && play.cancelsInto.includes("melee")) mind.followUp = "melee";
    else if (play.aim === "flee" && play.fallCancels.length) mind.followUp = play.fallCancels[0]!;
    else if (
      this.random() <
      (open
        ? this.weights.tempo.followsUpAtOpening
        : scene.watched
          ? this.weights.tempo.followsUpWhileWatched
          : this.weights.tempo.followsUp) *
        skill.avoidsWaste
    ) {
      const bag = play.cancelsInto.flatMap((id): Weighted<string> => {
        const next = PLAYS.get(id);
        if (!next) return id === "melee" && open ? [[id, spec(me).character.style.melee * 3]] : [];
        return !next.charged &&
          this.hasAmmo(me, next) &&
          (next.aim === "poke" || next.aim === "punish" || (next.aim === "enter" && open))
          ? [[id, this.likingOf(next)]]
          : [];
      });
      mind.followUp = this.pickWeighted(bag) ?? "";
    }
  }

  private doFollowUp(me: Fighter, scene: Scene): number | undefined {
    const mind = this.mind;
    if (mind.followUp === "melee") {
      const c = MELEE_STARTS[me.machine]!.find((q) => q.key === (scene.distance > 40 ? "f" : "n"))!;
      if (me.action && !routeOpen(me, "melee")) return undefined;
      mind.followUp = "";
      return scene.redLock &&
        !scene.foe.untouchable &&
        scene.distance < c.def.track * 0.9 &&
        !this.isCharged(me, BTN.melee)
        ? this.startMelee(me, c)
        : undefined;
    }
    const play = PLAYS.get(mind.followUp)!;
    if (me.action && (this.keepsShining(me, scene) || !routeOpen(me, play.key))) return undefined;
    mind.followUp =
      me.action === play.def && me.timesInRow + 1 < (play.def.inRow ?? 0) ? play.def.id : "";
    if (
      !this.hasAmmo(me, play) ||
      (scene.mateInWay && shoots(play)) ||
      !scene.redLock ||
      scene.foe.untouchable ||
      scene.foe.state === ST.down ||
      (scene.foe.state === ST.knock && framesToHit(play, scene) > scene.opening!.to) ||
      scene.distance > play.far * 1.1 ||
      (play.weapon === "main" && this.isCharged(me, BTN.shot))
    )
      return undefined;
    return this.perform(me, play);
  }

  private cutsLandingShort(w: Place, me: Fighter, scene: Scene): boolean {
    if (!this.isCharged(me, BTN.shot) || !this.chargeShotCuts(me)) return false;
    const open = this.noticedOpening(scene);
    return (
      scene.underFire || (open !== null && this.valueOf(w, me, chargeShotOf(me), scene, open) > 0)
    );
  }

  private chargeShotCuts(me: Fighter): boolean {
    return cutOpen(me, spec(me).actions.chargeShot);
  }

  private fireCharge(me: Fighter): number {
    return this.perform(me, chargeShotOf(me));
  }

  private burstOrSuper(me: Fighter, scene: Scene, seen: Sight): number | undefined {
    const skill = this.skill;
    const mind = this.mind;
    if (
      me.state === ST.act ||
      me.state === ST.land ||
      me.state === ST.morph ||
      !scene.redLock ||
      scene.foe.untouchable
    )
      return undefined;
    if (me.burstLeft > 0) {
      if (me.superUsed) return undefined;
      return this.superPaysOff(me, scene, seen) &&
        this.decides(`super ${me.burstLeft >> 6}`, skill.punishesOpenings)
        ? padOf(0, 0, BTN.burst)
        : undefined;
    }
    if (scene.own.burstGauge < 50 || mind.burstRetryIn > 0) return undefined;
    const W = this.weights.burst;
    const isWeak = me.hp < me.hpMax * W.lowBelowHp;
    const isLastLife = scene.own.gauge <= spec(me).cost;
    const savesForEscape = BURSTS[me.burstType]!.escapeAt < 100 && !(isWeak && isLastLife);
    const chance =
      scene.own.burstGauge >= 100
        ? isWeak
          ? 1
          : W.eachFrameWhenFull
        : savesForEscape || (!isWeak && me.boost > SYSTEM.boostMax * W.halfOnlyBelowBoost)
          ? 0
          : W.eachFrameWhenHalf * skill.avoidsWaste;
    if (this.random() >= chance) return undefined;
    mind.burstRetryIn = 40;
    return padOf(0, 0, BTN.burst);
  }

  private superStroke(me: Fighter, scene: Scene): Stroke {
    const last = spec(me).actions.super;
    const stroke = strokeOf(last);
    return delayed(
      stroke,
      (isMelee(last)
        ? arrival(last, scene.distance, rushRate(me))
        : framesToHit(PLAYS.get(last.id)!, scene)) - stroke.blows[0]!.at,
    );
  }

  private superPaysOff(me: Fighter, scene: Scene, seen: Sight): boolean {
    const { distance, foe, opening } = scene;
    const last = spec(me).actions.super;
    const play = PLAYS.get(last.id);
    if (
      this.leavesToMate(scene) ||
      distance < (play?.near ?? 0) ||
      distance > (isMelee(last) ? last.track : play!.far)
    )
      return false;
    const stroke = this.superStroke(me, scene);
    const due = stroke.blows[0]!.at;
    const isCaught = limp(foe)
      ? isMelee(last) || due <= firesAt(last) + SYSTEM.react.superHold
      : opening !== null && due <= opening.to + 6;
    if (!isCaught && (play?.aim !== "setup" || scene.underFire)) return false;
    const odds = opening?.isLanding
      ? 1 - foe.boostLeft * this.weights.tempo.doubtsLandingWithBoostLeft
      : 1;
    return (
      afterHits(stroke, foe.wound, this.comboTime(me, seen)).gain * odds >=
      this.weights.burst.superWorth
    );
  }

  private beamMisses(me: Fighter, { at, shot }: Spawn, { foe, distance }: Scene): boolean {
    return (
      me.moveFrame >
        at + distance / shot.speed + this.skill.noticesAfter[1] + (shot.bend ? 26 : 10) &&
      (foe.untouchable > 0 || foe.state < ST.stagger)
    );
  }

  private keepsShining(me: Fighter, scene: Scene): boolean {
    const beam = me.action && beamOf(me.action);
    return !!beam && me.moveFrame <= beam.at + beam.shot.life && !this.beamMisses(me, beam, scene);
  }

  private endAction(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const skill = this.skill;
    const mind = this.mind;
    const def = me.action!;
    const play = PLAYS.get(def.id);
    const beam = beamOf(def);
    const beamMissed = beam !== undefined && this.beamMisses(me, beam, scene);
    const beamLever: X = beam?.shot.bend && me.moveFrame > beam.at ? this.beamLever(me, scene) : 0;
    const wait =
      def.counter && spec(me).counterShot
        ? scene.distance > this.weights.dodge.counterKickBeyond
          ? padOf(0, 1)
          : padOf(mind.leverX || 1, 0)
        : padOf(beamLever, 0);
    if (!play || def.noDash || (def.loop && mind.autofireLeft > 0)) return wait;
    if (!this.chordIsSettled(me) || awaitsPress(me)) return wait;
    if (def.blow && me.hitsLanded > 0) {
      if (me.hitsLanded < (def.blow.hits ?? 1) && me.moveFrame < def.blow.start + def.blow.active)
        return wait;
      const more = this.continueCombo(me, scene, seen);
      if (more !== undefined) return more;
    }
    const fork = this.forkFromAction(w, me, scene, seen);
    if (fork !== undefined) return fork;
    if (mind.followUp && hasMissed(me)) mind.followUp = "";
    if (mind.followUp) return this.doFollowUp(me, scene) ?? wait;
    if (def.dive && me.moveFrame <= def.dive.from + 1) return wait;
    if (
      def.dive &&
      me.grounded &&
      me.boost > SYSTEM.boost.step &&
      !scene.opening &&
      this.decides(`step off leap ${w.frame - me.moveFrame}`, this.weights.landing.stepsOffLeap)
    ) {
      mind.isLanding = true;
      mind.landingTrick = "fall";
      return this.stepAside(me);
    }
    const open = scene.opening && !scene.opening.isLanding ? scene.opening : null;
    const chainsShots = burstRouteOpen(me, "main");
    const chainsMelee = burstRouteOpen(me, "melee");
    const lowBoost = me.boost < this.boostReserve(me) && !me.grounded;
    const early =
      open || chainsShots || chainsMelee || lowBoost || this.isCharged(me, BTN.shot)
        ? 0
        : play.cancelsEarlyBy;
    if (
      me.moveFrame + this.doubleTapFrames(me) <= play.doneAt - early + mind.pauseAfterFiring &&
      !beamMissed
    )
      return wait;
    if (
      def.dive &&
      me.grounded &&
      !scene.opening &&
      me.boost < SYSTEM.boostMax * this.weights.landing.diverRestsUntilBoost
    )
      return wait;
    if (
      !this.decides(
        `cancel ${w.frame - me.moveFrame}`,
        this.weights.tempo.cancelsRecovery +
          (1 - this.weights.tempo.cancelsRecovery) * skill.avoidsWaste,
      )
    )
      return wait;
    if (
      me.moveFrame <= play.doneAt + mind.pauseAfterFiring &&
      !beamMissed &&
      (open || chainsShots || chainsMelee || lowBoost)
    )
      return wait;
    if (
      this.isCharged(me, BTN.shot) &&
      this.chargeShotCuts(me) &&
      scene.redLock &&
      !scene.foe.untouchable &&
      !scene.mateInWay &&
      (scene.opening ||
        (spec(me).actions.chargeShot.total < 70 &&
          this.decides(`release charge ${w.frame - me.moveFrame}`, 0.4)))
    )
      return this.fireCharge(me);
    if (open || chainsShots || chainsMelee) {
      scene.foeBehindCover = isBehindCover(w, me, scene.foe);
      const bag: Weighted<Play | MeleeStart> = chainsMelee
        ? this.meleeChoices(me, scene, open)
        : [];
      if (open || chainsShots)
        for (const p of BOOK[me.machine]![me.mode]!) {
          const v = p.charged ? 0 : this.valueOf(w, me, p, scene, open);
          if (v > 0) bag.push([p, v]);
        }
      const p =
        open ||
        this.random() * this.weights.tempo.hesitatesOverWeakChoices <
          bag.reduce((n, [, v]) => n + v, 0)
          ? this.pickWeighted(bag)
          : undefined;
      if (p) return "id" in p ? this.perform(me, p) : this.startMelee(me, p);
    }
    if (lowBoost) {
      const fallCancel = play.fallCancels
        .map((id) => PLAYS.get(id)!)
        .find((p) => this.hasAmmo(me, p) && routeOpen(me, p.key));
      mind.isLanding = true;
      mind.landingTrick = "fall";
      return fallCancel && !this.isCharged(me, BTN.shot) ? this.perform(me, fallCancel) : wait;
    }
    if (me.boost < dashCost(me) * 1.1) return wait;
    this.chooseDirection(w, me, scene, seen);
    return this.dash(me);
  }

  private beamLever(me: Fighter, { foe, own: { beam } }: Scene): X {
    const [dx, dz] = [foe.x - me.x, foe.z - me.z];
    return (beam
      ? (dx - beam.x) * cos(beam.yaw) - (dz - beam.z) * sin(beam.yaw)
      : dz * foe.vx - dx * foe.vz) > 0
      ? -1
      : 1;
  }

  private comboTime(me: Fighter, seen: Sight): number {
    const W = this.weights.combo;
    const other = seen.foes.find((foe) => foe.slot !== aimedAt(me));
    if (
      !other ||
      other.untouchable ||
      other.state === ST.dead ||
      (other.state >= ST.stagger && other.state <= ST.getUp)
    )
      return W.timeWhenOtherFoeIsOut;
    const d = len2(other.x - me.x, other.z - me.z);
    if (d > other.lockRange + 20) return W.timeWhenOtherFoeIsFar;
    return (
      (other.target === me.slot ? W.timeWhenOtherFoeAimsAtMe : W.timeWhenOtherFoeLooksAway) +
      d * W.timePerUnitToOtherFoe
    );
  }

  private takeNextMove(me: Fighter, next: NextMove): number {
    const mind = this.mind;
    if (next.fork) return this.takeFork(me, next.fork);
    const [side, y] = LEVER[next.turn ?? "n"];
    const x: X = side ? mind.leverX || 1 : 0;
    if (!next.step) return this.tapButton(me, x, y, BTN.melee);
    mind.plannedPads = [
      ...this.planStep(me, mind.leverX || 1, 0, this.pressFrames()),
      ...repeat(this.pressFrames(), padOf(x, y, BTN.melee)),
    ];
    return mind.plannedPads.shift()!;
  }

  private takeFork(me: Fighter, fork: Fork): number {
    if (!isMelee(fork.to)) this.mind.autofireLeft = this.autofireFrames(fork.to);
    return this.tapButton(
      me,
      fork.lever === "side" ? this.mind.leverX || 1 : 0,
      fork.lever === "fore" ? 1 : fork.lever === "back" ? -1 : 0,
      BUTTONS[fork.press],
    );
  }

  private forkFromAction(w: Place, me: Fighter, scene: Scene, seen: Sight): number | undefined {
    const skill = this.skill;
    for (const fork of forksNow(me)) {
      const landed = (fork.when ?? "hit") === "hit";
      if (landed && !me.hitsLanded) continue;
      const key = `fork ${fork.to.id}.${w.frame - me.moveFrame}`;
      if (landed) {
        const { foeWound } = this.mind;
        if (!foeWound || !this.decides(key, 0.5 + 0.5 * skill.avoidsWaste)) continue;
        const time = this.comboTime(me, seen);
        if (
          bestValue(
            me.machine,
            me.mode,
            me.burstLeft > 0,
            fork.key,
            0,
            afterHits(strokeOf(fork.to), foeWound, time),
            time,
            me.boost,
          ) > 0
        )
          return this.takeFork(me, fork);
        continue;
      }
      if (isMelee(fork.to)) continue;
      const value = this.valueOf(w, me, PLAYS.get(fork.to.id)!, scene, scene.opening, true);
      if (value > 0 && this.decides(key, Math.min(0.95, value / 4))) return this.takeFork(me, fork);
    }
    return undefined;
  }

  private continueCombo(me: Fighter, scene: Scene, seen: Sight): number | undefined {
    const skill = this.skill;
    const { foeWound } = this.mind;
    if (!foeWound || foeWound.hp <= 0) return undefined;
    const time = this.comboTime(me, seen);
    const valueAfter = (key: string, stage: number, stroke: Stroke, boost: number): number =>
      bestValue(
        me.machine,
        me.mode,
        me.burstLeft > 0,
        key,
        stage,
        afterHits(stroke, foeWound, time),
        time,
        boost,
      );
    const bag: Weighted<() => number> = [];
    const untilFinish = me.meleeKey ? Math.max(0, stageTiming(me).past - me.moveFrame) : 0;
    const shotReleasesCharge = this.isCharged(me, BTN.shot);
    const forkButtons = forksNow(me).map((fork) => BUTTONS[fork.press]);
    for (const next of nextMovesFrom(
      me.machine,
      me.mode,
      me.burstLeft > 0,
      moveKey(me),
      me.meleeStage,
      me.boost,
    ))
      if (!shotReleasesCharge || next.fork?.press !== "main")
        bag.push([
          () => this.takeNextMove(me, next),
          valueAfter(next.key, next.stage, next.stroke, next.boost),
        ]);
    const meleeTurns = meleeTurnsFrom(me.machine, me.mode, moveKey(me), me.meleeStage);
    for (const play of BOOK[me.machine]![me.mode]!) {
      if (
        !play.charged &&
        (forkButtons.includes(play.btn) || (shotReleasesCharge && play.btn === BTN.shot))
      )
        continue;
      if (
        play.power <= 0 ||
        play.aim === "setup" ||
        !this.hasAmmo(me, play) ||
        scene.distance < play.near * 0.5 ||
        (play.key === "melee.b" && !meleeTurns.includes("b")) ||
        (play.charged
          ? play.btn !== BTN.shot || !this.isCharged(me, play.btn) || !this.chargeShotCuts(me)
          : !routeOpen(me, play.key) && (!untilFinish || !routeLive(me, play.key)))
      )
        continue;
      const open = play.charged || routeOpen(me, play.key);
      bag.push([
        () => (open ? this.perform(me, play) : NEUTRAL),
        valueAfter(
          play.key,
          0,
          open ? strokeOf(play.def) : delayed(strokeOf(play.def), untilFinish),
          me.boost,
        ),
      ]);
    }
    if (me.burstLeft > 0 && !me.superUsed)
      bag.push([
        () => padOf(0, 0, BTN.burst),
        valueAfter("super", 0, this.superStroke(me, scene), me.boost),
      ]);
    const best = bag.reduce((n, [, v]) => Math.max(n, v), 0);
    const tolerance = this.weights.combo.acceptsDamageBelowBest + 80 * (1 - skill.avoidsWaste);
    const pick = this.pickWeighted(
      bag.map(([go, v]): [() => number, number] => [go, Math.max(0, v - best + tolerance)]),
      untilFinish
        ? this.rollOf(`combo ${me.meleeStage}.${me.meleeKey}.${foeWound.taken}`)
        : undefined,
    );
    return best > 0 && pick ? pick() : undefined;
  }

  private swing(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const skill = this.skill;
    const mind = this.mind;
    const now = stageOf(me);
    if (!now || awaitsPress(me) || fixed(me) || !this.chordIsSettled(me)) return NEUTRAL;
    const { foeWound } = mind;
    const { link, past } = stageTiming(me);
    if (!me.hitsLanded || !foeWound) {
      if (
        me.moveFrame < past + mind.pauseAfterFiring ||
        !this.decides(
          `whiff ${w.frame - me.moveFrame}`,
          this.weights.combo.dashesOutOfWhiff * skill.avoidsWaste,
        )
      )
        return NEUTRAL;
      const evasiveMove = BOOK[me.machine]![me.mode]!.find(
        (play) =>
          play.aim === "flee" &&
          play.def.glide?.toward === "lever" &&
          !play.lever &&
          this.hasAmmo(me, play) &&
          routeOpen(me, play.key) &&
          me.boost > (play.def.cost ?? 0),
      );
      mind.leverY = evasiveMove ? 0 : -1;
      if (evasiveMove) return this.perform(me, evasiveMove);
      return me.boost < dashCost(me) ? NEUTRAL : this.dash(me);
    }
    if (me.moveFrame < link || (me.hitsLanded < (now.hits ?? 1) && me.moveFrame < past))
      return NEUTRAL;
    const d = meleeOf(me)!;
    if (d.auto && me.meleeStage + 1 < d.stages.length) return NEUTRAL;
    const followUp = this.continueCombo(me, scene, seen);
    if (followUp !== undefined) return followUp;
    if (
      me.boost < dashCost(me) * 1.2 ||
      !this.decides(`leave combo ${w.frame - me.moveFrame}`, 0.4 + 0.6 * skill.avoidsWaste)
    )
      return NEUTRAL;
    mind.leverY = scene.distance < scene.preferredNear ? -1 : 0;
    return routeOpen(me, "jump") && this.random() < this.weights.combo.hopsAwayAfter
      ? this.hop()
      : this.dash(me);
  }

  private boostReserve(me: Fighter): number {
    return (
      dashCost(me) *
      (this.weights.moving.dashesKeptInReserve +
        this.skill.avoidsWaste * this.weights.moving.dashesKeptPerThrift)
    );
  }

  private chooseDirection(w: Place, me: Fighter, scene: Scene, seen: Sight): void {
    const skill = this.skill;
    const W = this.weights.heading;
    const mind = this.mind;
    const axes = axesToward(me, scene.foe);
    const { leadsFoeBy } = this.weights.moving;
    const foeX = scene.foe.x + scene.foe.vx * leadsFoeBy;
    const foeZ = scene.foe.z + scene.foe.vz * leadsFoeBy;
    const flying = me.state === ST.morph;
    const ahead = flying ? this.weights.flying.looksAhead : 46;
    const gun =
      flying && !scene.underFire
        ? FLYING_BOOK[me.machine]!.find((play) => play.weapon === "main")
        : undefined;
    let best = -1e9;
    let chosen = DIRECTIONS[0]!;
    for (const [x, y] of DIRECTIONS) {
      const l = len2(x, y);
      const nx = me.x + ((axes.forwardX * y + axes.rightX * x) / l) * ahead;
      const nz = me.z + ((axes.forwardZ * y + axes.rightZ * x) / l) * ahead;
      const d = len2(foeX - nx, foeZ - nz);
      let v =
        (x ? W.sideways : 0) +
        (x && x === mind.leverX ? W.keepsSide : 0) +
        this.random() * (W.randomness + skill.wavers);
      if (flying) {
        const yaw = atan2(nx - me.x, nz - me.z);
        if (gun && Math.abs(wrap(atan2(foeX - me.x, foeZ - me.z) - yaw)) < gun.gunArc)
          v += this.weights.flying.facesFoe;
        v -= Math.abs(wrap(yaw - seen.own.yaw)) * this.weights.flying.turningPenalty;
      }
      v -=
        Math.max(0, scene.preferredNear - d) / W.unitsPerPointTooNear +
        Math.max(0, d - scene.preferredFar) / W.unitsPerPointTooFar;
      v += this.safetyOf(w, me, seen, nx, nz);
      for (const threat of seen.threats)
        if (threat.kind === "pulse" && threat.endsIn > 0)
          v -=
            Math.max(0, threat.radius - len2(nx - threat.x, nz - threat.z)) /
            W.unitsPerPointTooNear;
      if (scene.mate && isInPlay(scene.mate)) {
        const q = len2(scene.mate.x - nx, scene.mate.z - nz);
        v -= Math.max(0, W.keepsFromMate - q) / 24 + Math.max(0, q - spec(me).lock) / 60;
      }
      for (const foe of seen.foes)
        if (foe !== scene.foe && !foe.untouchable)
          v -= Math.max(0, W.keepsFromOtherFoe - len2(foe.x - nx, foe.z - nz)) / 24;
      const hidden = segmentHit(w.stage, nx, me.y + 12, nz, foeX, scene.foe.y + 9, foeZ) >= 0;
      if (hidden)
        v +=
          me.boost < this.boostReserve(me) * 1.6
            ? W.hidesBehindCover * skill.avoidsWaste
            : -W.losesSight;
      if (v <= best) continue;
      best = v;
      chosen = [x, y];
    }
    [mind.leverX, mind.leverY] = chosen;
  }

  private move(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const mind = this.mind;
    const W = this.weights.moving;
    if (
      me.state === ST.ground ||
      (me.state === ST.land && me.stateLength - me.stateFrame <= W.pressBeforeLandingEnds)
    )
      return this.leaveGround(w, me, scene, seen);
    if (
      me.state === ST.step &&
      me.stateFrame >= mind.cutStepAt &&
      this.chordIsSettled(me) &&
      me.boost > 0
    ) {
      const landing = mind.isLanding || me.boost < this.boostReserve(me);
      if (!landing || !me.grounded)
        return landing || this.random() < W.hopOutOfStep
          ? this.hopOutOfStep(me, landing)
          : this.dash(me);
    }
    if (
      ![ST.dash, ST.rise, ST.fall, ST.dashEnd, ST.stepEnd, ST.slide].some((st) => st === me.state)
    )
      return this.leverPad();
    if (!mind.isLanding) {
      const outOfBoost = me.boost < this.boostReserve(me);
      const canLandSafely =
        me.boost < SYSTEM.boostMax * W.landsWhenSafeBelowBoost * this.tacticWeights.landingEarly &&
        this.isSafeToLand(seen, me);
      const flewEnough =
        mind.dashesLeft <= 0 && !scene.underFire && (me.state !== ST.dash || mind.headingLeft <= 1);
      mind.isLanding = outOfBoost || canLandSafely || flewEnough;
    }
    if (mind.isLanding) return this.land(w, me, scene, seen);
    if (me.action?.loop && mind.autofireLeft > 0) return this.leverPad();
    const shot = me.action && PLAYS.get(me.action.id);
    if (
      shot?.cancelsEarlyBy &&
      me.moveFrame + this.doubleTapFrames(me) <= shot.doneAt - shot.cancelsEarlyBy
    )
      return this.leverPad();
    if (this.keepsShining(me, scene)) return this.leverPad();
    if (me.state === ST.dash) {
      if (--mind.headingLeft > 0) return this.leverPad();
      this.chooseDirection(w, me, scene, seen);
      if (this.wantsToFly(me, scene)) return this.takeOff(me, scene);
      if (me.stateFrame < SYSTEM.move.dashMin) return this.dash(me);
      const way = this.pickWeighted([
        ["dashAgain", W.dashAgain],
        ["hop", spec(me).character.style.hop * W.hopOutOfDash * this.tacticWeights.drifting],
        ["coast", W.coastOutOfDash * this.tacticWeights.drifting],
        ["step", W.stepOutOfDash],
      ]);
      return way === "hop"
        ? this.hop()
        : way === "coast"
          ? this.coast()
          : way === "step"
            ? this.stepAside(me)
            : this.dash(me);
    }
    if (mind.driftLeft > 0) {
      mind.driftLeft--;
      return this.fall(w, me);
    }
    this.chooseDirection(w, me, scene, seen);
    return this.wantsToFly(me, scene)
      ? this.takeOff(me, scene)
      : this.random() < W.stepAfterDrift * this.tacticWeights.drifting
        ? this.stepAside(me)
        : this.dash(me);
  }

  private leaveGround(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const { wavers } = this.skill;
    const mind = this.mind;
    const W = this.weights.moving;
    mind.isLanding = false;
    mind.landingTrick = "";
    if (mind.idleFor === 0 && this.random() < 0.05 + wavers * 0.75)
      mind.idleFor = Math.floor(6 + wavers * 60 * this.random());
    if (mind.idleFor > 0) return this.leverPad();
    mind.dashesLeft = W.dashesPerFlight + Math.floor(this.random() * W.dashesPerFlightSpread);
    this.chooseDirection(w, me, scene, seen);
    if (this.wantsToFly(me, scene)) return this.takeOff(me, scene);
    if (this.random() < W.stepOffLanding) return this.stepAside(me);
    if (this.random() >= spec(me).character.style.high) return this.dash(me);
    mind.plannedPads = [
      ...repeat(me.input.btn & BTN.jump ? 1 : 0, this.leverPad()),
      ...repeat(12 + Math.floor(this.random() * 16), this.leverPad(BTN.jump)),
    ];
    return mind.plannedPads.shift()!;
  }

  private stepAside(me: Fighter): number {
    this.startDrift();
    this.mind.plannedPads = this.planStep(me, this.mind.leverX || 1, 0);
    return this.mind.plannedPads.shift()!;
  }

  private wantsToFly(me: Fighter, scene: Scene): boolean {
    const morph = spec(me).morph;
    const W = this.weights.flying;
    if (
      !morph ||
      !this.chordIsSettled(me) ||
      (me.action && !routeOpen(me, "morph")) ||
      me.boost < morph.cost + morph.drain * W.needsBoostForFrames
    )
      return false;
    return (
      this.random() <
      (spec(me).character.style.fly ?? 0) *
        (scene.distance > scene.preferredFar
          ? W.takesOffWhenFar
          : scene.distance < scene.preferredNear
            ? W.takesOffWhenNear
            : 1) *
        (scene.underFire ? W.takesOffUnderFire : 1)
    );
  }

  private takeOff(me: Fighter, scene: Scene): number {
    const mind = this.mind;
    const W = this.weights.flying;
    if (mind.leverX === 0 && me.input.downAge <= SYSTEM.input.guardWindow + 4)
      mind.leverX = this.random() < 0.5 ? 1 : -1;
    const up = padOf(0, 0, BTN.jump) | EXACT_LEVER;
    const upAndOn = padOf(mind.leverX, mind.leverY, BTN.jump) | EXACT_LEVER;
    mind.headingLeft = W.keepsHeadingFor;
    mind.flightLeft = W.fliesFor + Math.floor(this.random() * W.fliesForSpread);
    mind.flightHeight =
      me.y +
      this.random() * (scene.distance > scene.preferredFar ? W.climbsWhenFar : W.climbsWhenNear);
    mind.nextAttackIn = Math.min(mind.nextAttackIn, W.firstAttackWithin);
    mind.followUp = "";
    mind.plannedPads = [
      ...repeat(this.pressFrames(), up),
      ...repeat(this.pressFrames(), upAndOn),
      ...repeat(this.pressFrames(), up),
      upAndOn,
    ];
    return mind.plannedPads.shift()!;
  }

  private fly(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const skill = this.skill;
    const { flying: W, dodge } = this.weights;
    const mind = this.mind;
    mind.flightLeft--;
    const incoming = seen.threats.find((threat) => {
      if (
        threat.target !== me.slot ||
        threat.kind === "mine" ||
        threat.kind === "melee" ||
        threat.kind === "turret"
      )
        return false;
      const pass = closestPass(threat, me);
      return (
        pass.at >= this.tooLateFor(threat) &&
        pass.at < dodge.stepBeforeShot &&
        pass.off < dodge.shotPassesWithin &&
        this.decides(`dodge ${attackKey(threat)}`, skill.dodges)
      );
    });
    if (incoming && mind.headingLeft > 0) {
      mind.leverX =
        mind.leverX || this.sideAwayFrom(w, me, seen, incoming.x - me.x, incoming.z - me.z);
      mind.leverY = 0;
    } else if (--mind.headingLeft <= 0) {
      this.chooseDirection(w, me, scene, seen);
      mind.headingLeft = W.keepsHeadingFor + Math.floor(this.random() * W.keepsHeadingForSpread);
    }
    if (
      me.stateFrame > SYSTEM.morph.minFrames &&
      (me.boost < this.boostReserve(me) || (mind.flightLeft <= 0 && !incoming))
    ) {
      mind.plannedPads = repeat(SYSTEM.morph.exitRest, NEUTRAL);
      return NEUTRAL;
    }
    return this.leverPad(me.y < mind.flightHeight ? BTN.jump : 0);
  }

  private isSafeToLand(seen: Sight, me: Fighter): boolean {
    const idle = this.weights.landing.foeBusyForAtLeast;
    const harmless = (foe: Foe): boolean =>
      foe.untouchable > 0 ||
      foe.state === ST.down ||
      foe.state === ST.knock ||
      (foe.busyFor > idle && (foe.state === ST.land || (foe.state === ST.act && !foe.swinging))) ||
      (foe.target !== me.slot && !foe.swinging && len2(foe.x - me.x, foe.z - me.z) > 70);
    return (
      this.skill.avoidsWaste > 0.6 &&
      seen.foes.every(harmless) &&
      !isUnderFire(seen, me.slot, me.x, me.z)
    );
  }

  private land(w: Place, me: Fighter, scene: Scene, seen: Sight): number {
    const mind = this.mind;
    const { skip } = spec(me);
    if (skip && me.skipsLeft !== mind.skipsSeen) {
      mind.skipsSeen = me.skipsLeft;
      mind.landingTrick = "";
      this.chooseDirection(w, me, scene, seen);
    }
    if (skip && scene.underFire && this.chordIsSettled(me) && !me.action) {
      const play = BOOK[me.machine]![me.mode]!.find(
        (p) => p.aim === "flee" && !p.def.cost && this.hasAmmo(me, p),
      );
      if (play) return this.perform(me, play);
    }
    if (!mind.landingTrick) mind.landingTrick = this.chooseLandingTrick(me, scene);
    if (mind.landingTrick === "step") {
      mind.landingTrick = "fall";
      mind.plannedPads = this.planStep(me, mind.leverX || 1, 0);
      return mind.plannedPads.shift()!;
    }
    if (mind.landingTrick === "hop" && me.state === ST.dash) {
      if (me.stateFrame < SYSTEM.move.dashMin) return this.leverPad();
      mind.landingTrick = "fall";
      return this.hop();
    }
    const play = PLAYS.get(mind.landingTrick);
    if (play && this.chordIsSettled(me) && !me.action) {
      mind.landingTrick = "fall";
      mind.followUp = play.fallCancels.find((id) => this.hasAmmo(me, PLAYS.get(id)!)) ?? "";
      return this.perform(me, play);
    }
    if (skip) return this.keepsSkimming(me, scene, seen) ? this.leverPad() : NEUTRAL;
    return me.state === ST.dash ? NEUTRAL : this.fall(w, me);
  }

  private keepsSkimming(me: Fighter, scene: Scene, seen: Sight): boolean {
    if (ownPoolIsOut(scene)) return this.isSafeToLand(seen, me);
    return (
      scene.underFire ||
      (scene.watched &&
        (me.boost <= 0 || scene.distance < this.weights.landing.keepsSkimmingWithin))
    );
  }

  private chooseLandingTrick(me: Fighter, scene: Scene): string {
    const { avoidsWaste } = this.skill;
    const W = this.weights.landing;
    const { skip, crawler, character } = spec(me);
    const book = BOOK[me.machine]![me.mode]!;
    const crawling = crawler && me.grounded === 1;
    const bag: Weighted<string> = [["fall", W.justFalls + W.justFallsPerWaste * (1 - avoidsWaste)]];
    if (!crawling && !scene.foe.untouchable && scene.redLock) {
      if (!this.isCharged(me, BTN.shot))
        for (const play of book)
          if (this.shootsWhileFalling(me, play, scene))
            bag.push([play.id, W.shootsThenFalls * avoidsWaste]);
    }
    const leap = book.find(
      ({ def, framesToFire }) =>
        def.dive &&
        me.boost >
          (def.cost ?? 0) + framesToFire * SYSTEM.boost.stopActionDrain + SYSTEM.boost.step,
    );
    if (leap && !crawling && !scene.foeIsPulsing && scene.redLock)
      bag.push([leap.id, W.leapsFirst * avoidsWaste]);
    const pool = skip && book.find((play) => play.wornAs === "pool");
    if (pool && !ownPoolIsOut(scene) && !me.grounded && scene.watched && this.hasAmmo(me, pool))
      bag.push([pool.id, W.pool * avoidsWaste]);
    if (me.boost > SYSTEM.boost.step * 1.2) bag.push(["step", W.stepsFirst * avoidsWaste]);
    if (me.state === ST.dash && me.boost > 900)
      bag.push(["hop", character.style.hop * W.hopsFirst * avoidsWaste]);
    return this.pickWeighted(bag) ?? "fall";
  }

  private shootsWhileFalling(me: Fighter, play: Play, scene: Scene): boolean {
    const { def, aim, near, far, fallCancels, charged } = play;
    if (def.move !== "stop" || charged || aim === "cover" || aim === "aid" || def.mode?.toggle)
      return false;
    if (
      (scene.mateInWay && shoots(play)) ||
      (play.onlyTriggersPlaced && !placedDamage(play, scene)) ||
      scene.distance < near * 0.6 ||
      scene.distance > far * 1.15 ||
      (def.face === "keep" && scene.bearing > SYSTEM.lock.sideArc)
    )
      return false;
    return (
      this.hasAmmo(me, play) &&
      !(def.assist && scene.own.assistOut) &&
      (def.cost ?? 0) * 1.1 <= me.boost &&
      fallCancels.some((id) => this.hasAmmo(me, PLAYS.get(id)!))
    );
  }

  private fall(w: Place, me: Fighter): number {
    return this.decides(
      `fall straight ${w.frame - me.stateFrame}`,
      this.weights.moving.fallsWithoutLever,
    )
      ? NEUTRAL
      : padOf(this.mind.leverX, 0);
  }
}
