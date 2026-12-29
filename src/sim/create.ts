import { MACHINES, STAGES, SYSTEM, type Stage } from "#/tuning/index.ts";
import { alive } from "./condition.ts";
import { NOTHING } from "./ask.ts";
import { createInput } from "./input.ts";
import { loadAmmo } from "./magazine.ts";
import { groundAt } from "./stage.ts";
import { ST, type Fighter, type MatchSetup, type Slot, type World } from "./state.ts";

export function createFighter(slot: number, s: Slot, stage: Stage): Fighter {
  const m = MACHINES[s.machine]!;
  const [x, z, yaw] = stage.spawns[slot]!;
  const f: Fighter = {
    slot,
    team: slot < 2 ? 0 : 1,
    machine: s.machine,
    burstType: s.burst,
    input: createInput(),
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    kickX: 0,
    kickZ: 0,
    yaw,
    hp: m.hp,
    hpMax: m.hp,
    boost: SYSTEM.boostMax,
    ex: 0,
    burstLeft: 0,
    superUsed: 0,
    state: ST.ground,
    stateFrame: 0,
    stateLength: 0,
    dirX: 0,
    dirZ: 1,
    tapBoost: 0,
    stepWay: 0,
    stepDistance: 0,
    stepKick: 0,
    stepRest: 0,
    rainbow: 0,
    airborneOver: 0,
    action: null,
    moveFrame: 0,
    idsBeforeMove: 0,
    tracking: 0,
    moveTarget: -1,
    redLock: 0,
    aimX: 0,
    aimY: 0,
    aimZ: 0,
    cancelPenalty: 0,
    turnedAround: 0,
    firesAnyway: 0,
    side: 1,
    hop: 0,
    hopAge: 0,
    meleeKey: "",
    meleeStage: 0,
    meleePhase: 0,
    hitsLanded: 0,
    foeFell: 0,
    planned: NOTHING,
    meleeSide: 1,
    pathHeading: 0,
    pathSwerve: 0,
    pathPull: 0,
    pathLift: 0,
    rushFled: 0,
    rushDistance: 0,
    rushPace: 0,
    mode: 0,
    modeLeft: 0,
    fold: 0,
    veer: 0,
    plunge: 0,
    skipsLeft: m.skip?.times ?? 0,
    slowLeft: 0,
    rounds: 0,
    timesInRow: 0,
    restOf: "",
    restLeft: 0,
    ammo: [],
    reload: [],
    loading: 0,
    target: slot < 2 ? 2 : 0,
    targetHold: 0,
    invincibleLeft: 0,
    yellowLock: 0,
    reaction: "",
    fall: "drill",
    grip: null,
    grippedBy: -1,
    ukemiPress: 0,
    downValue: 0,
    correction: 0,
    comboDamage: 0,
    sinceHurt: 0,
    flinch: 0,
    guardUsed: 0,
    guardDrain: 0,
    guardCooldown: 0,
    guardBuff: 0,
    guardGain: 0,
    hitstop: 0,
    homingCutLeft: 0,
    lastHitBy: -1,
    rallied: 0,
    stood: 0,
    standLeft: 0,
    shell: 0,
    order: 0,
    dealt: 0,
    kills: 0,
    deaths: 0,
    landHits: 0,
    grounded: 1,
    idsIssued: 0,
    caughtOnLanding: 0,
    landingsCaught: 0,
  };
  loadAmmo(f, true);
  f.y = groundAt(stage, x, z, 60);
  return f;
}

export function createWorld(setup: MatchSetup): World {
  const stage = STAGES[setup.stage]!;
  const fighters: Fighter[] = [];
  setup.slots.forEach((s, i) => {
    if (s) fighters.push(createFighter(i, s, stage));
  });
  const w: World = {
    frame: 0,
    seed: setup.seed | 0,
    stage,
    walls: stage.solids.map(() => 1),
    setup,
    fighters,
    shots: [],
    assists: [],
    gauge: [SYSTEM.teamGauge, SYSTEM.teamGauge],
    timeLeft: setup.frames ?? SYSTEM.matchFrames,
    over: 0,
    winner: -1,
    halt: 0,
    haltBy: -1,
    events: [],
  };
  for (const f of fighters) f.target = pickTarget(w, f, -1);
  return w;
}

export function pickTarget(w: World, f: Fighter, not: number): number {
  const foes = w.fighters.filter((o) => o.team !== f.team);
  const pick =
    foes.find((o) => o.slot !== not && alive(o)) ?? foes.find((o) => o.slot !== not) ?? foes[0];
  return pick ? pick.slot : -1;
}
