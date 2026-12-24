type Span = readonly [fast: number, usual: number, slow: number];

const weights = {
  tactic: { lasts: 60, lastsSpread: 130, tradeShots: 1, waitForOpening: 0.55, perBoostLead: 1.5, closeIn: 0.3, closeInWithMeleeStyle: 0.8, closeInDuringBurst: 3, fallBack: 0.3, fallBackPerBoostDeficit: 1, weakBelowHp: 0.35, fallBackWhenDoubleTeamed: 0.9, helpMate: 3 },
  tradeShots: { distance: 1, shooting: 1, melee: 1, punishing: 1.15, drifting: 1, landingEarly: 1 },
  waitForOpening: { distance: 1.05, shooting: 0.15, melee: 0.4, punishing: 1.2, drifting: 1.7, landingEarly: 1.1 },
  closeIn: { distance: 0.55, shooting: 0.8, melee: 2.2, punishing: 0.95, drifting: 0.5, landingEarly: 0.8 },
  fallBack: { distance: 1.45, shooting: 0.4, melee: 0.15, punishing: 0.6, drifting: 0.8, landingEarly: 1.4 },
  helpMate: { distance: 0.9, shooting: 1.5, melee: 1, punishing: 1, drifting: 0.6, landingEarly: 0.8 },
  panic: { risesPerHurtFrame: 0.012, calmsPerFrame: 0.0025, misreadsMore: 1, noticesSlower: 0.25, resistedByTeamPlay: 0.6 },
  targeting: { looksAroundEvery: 10, looksAroundEverySpread: 14, unitsPerPoint: 25, untouchablePenalty: 6.8, aimsAtMe: 0.5, swinging: 0.89, mateAimsToo: 0.55, attacksMate: 2.2, inRedLock: 1.5, armoredPenalty: 0.8, hasOpening: 1.5, perHpSavedToWin: 0.005, staysOnCurrent: 1.6, beingCutByMatePenalty: 3 },
  spacing: { leastShareOfHits: 0.4, backsOffWhenSparingHp: 0.6, stepsUpWhenTakingHits: 0.33, orderedForward: 0.62, orderedBack: 1.5, chasedWithin: 120 },
  dodge: { inFrontCos: 0.6, mineWithin: 17, meleeWithin: 70, meleeReachMargin: 10, guardShotWithin: 5, stepBeforeMelee: 20, stepBeforeMeleeSpread: 6, guardBeforeMelee: 16, dodgesMelee: 0.35, dodgesMeleePerSkill: 0.5, countersMelee: 0.15, countersMeleePerGuard: 1.6, guardsMelee: 1.2, guardsWithoutBoost: 1.5, dashesOutOfMelee: 0.5, dashesOutOfShot: 0.6, sidestepsMelee: 0.7, tooLateWithin: 4, stepBeforeShot: 40, stepBeforeShotSpread: 60, stepBeforeBeam: 8, stepBeforeBeamSpread: 10, beamPassesWithin: 6, misjudgesPassBy: 40, shotPassesWithin: 17, usesEvasiveMove: 0.55, stepLength: 14, mindsBadGround: 3, earlierPerShotRadius: 0.75, stepBeforeTurret: 10, tooFastForTurret: 1.2, counterKickBeyond: 26, sameSideHabit: 0.5, commitsFor: 9, pulseMargin: 6, moreToRefillAmmo: 0.5, leapsOverMelee: 0.5, leapsNoLaterThan: 5 },
  shooting: { clearOfMate: 14, main: 5, mainInGreenLock: 0.5, greenLockReach: 1.7, keepsChargeFor: 20, othersWhileCharged: 0.05, boostToSpare: 0.7, standingStillPenalty: 1.6, standingStillPenaltyAtOpening: 0.7, standingStillPenaltyWhenFallCancels: 0.35, coverMate: 5, escapeMove: 2, placing: 1.1, placingWhileFoeIsDown: 2.5, shieldUnderFire: 1.6, wardOff: 1.8, wardOffAtOpening: 2, punisherAtOpening: 3, anyAtOpening: 1.4, recallPlaced: 1.5, smokescreen: 5, poolBelowBoost: 0.35, decoy: 2, lastRound: 0.25, intoShield: 0.1, mainIntoArmor: 0.5, dashingFoePenalty: 0.61, chargesAgainAfter: 260, chargesAgainAfterSpread: 560, triggersPlaced: 2.4, mainThatEndsMode: 0.3, gunArcMargin: 0.09, diveIn: 0.4, powerUp: 2, refillsBelowAmmo: 0.7 },
  melee: { atOpening: 4, watchedAtCloseRange: 0.8, watched: 0.15, unwatched: 1, intoCounter: 0.05, moreToRefillAmmo: 0.5 },
  tempo: { thinksEvery: 4, thinksEverySpread: 8, hesitatesOverWeakChoices: 1, stepBeforeFiring: 4, dashBeforeFiring: 7, doubtsLandingWithBoostLeft: 0.7, nextAttackAfterOpening: 12, nextAttackAfter: 190, nextAttackSoonerByAggression: 180, nextAttackAfterSpread: 16, followsUpAtOpening: 0.35, followsUpWhileWatched: 0.08, followsUp: 0.1, cancelsRecovery: 0.4, autofiresFor: 26, autofiresForSpread: 46 },
  combo: { timeWhenOtherFoeIsOut: 700, timeWhenOtherFoeIsFar: 400, timeWhenOtherFoeAimsAtMe: 60, timeWhenOtherFoeLooksAway: 150, timePerUnitToOtherFoe: 0.54, dashesOutOfWhiff: 0.91, acceptsDamageBelowBest: 12, hopsAwayAfter: 0.45 },
  moving: { dashFor: 8, dashForSpread: 17, riseFor: 4, riseForSpread: 16, dashesKeptInReserve: 0.4, dashesKeptPerThrift: 1.3, landsWhenSafeBelowBoost: 0.51, dashAgain: 1, hopOutOfDash: 5, coastOutOfDash: 0.7, stepOutOfDash: 0.4, stepAfterDrift: 0.1, holdStepFor: 0, rideWholeStep: 0.1, cutStepAfter: 1, cutStepAfterSpread: 5, hopOutOfStep: 0.8, stepOffLanding: 0.35, pressBeforeLandingEnds: 8, coastBeforeHop: 8, driftFor: 8, driftForSpread: 22, dashesPerFlight: 1, dashesPerFlightSpread: 4, fallsWithoutLever: 0.36, leadsFoeBy: 10 },
  heading: { sideways: 0.6, keepsSide: 0.45, randomness: 0.7, unitsPerPointTooNear: 16, unitsPerPointTooFar: 24, keepsFromMate: 40, keepsFromOtherFoe: 60, hidesBehindCover: 1.2, losesSight: 0.7, crossesMineOrBeam: 2, crossesTrap: 0.8, hazardMargin: 4 },
  flying: { needsBoostForFrames: 70, takesOffWhenFar: 1.5, takesOffWhenNear: 0.9, takesOffUnderFire: 0.7, looksAhead: 84, facesFoe: 1.1, turningPenalty: 0.35, meleeArc: 1.3, keepsHeadingFor: 16, keepsHeadingForSpread: 18, fliesFor: 31, fliesForSpread: 64, climbsWhenFar: 44, climbsWhenNear: 18, firstAttackWithin: 14, nextAttackAfter: 34 },
  landing: { justFalls: 0.4, justFallsPerWaste: 0.7, shootsThenFalls: 2.7, stepsFirst: 0.7, hopsFirst: 1, leapsFirst: 3, stepsOffLeap: 0.8, pool: 2.5, diverRestsUntilBoost: 0.6, keepsSkimmingWithin: 100, foeBusyForAtLeast: 14 },
  downed: { liesFor: 40, liesForSpread: 30, weakBelowHp: 0.55, burstsOutWhenWeak: 1, burstsOut: 0.35, recovers: 0.35, recoversEachFrame: 0.3, recoversInPlace: 0.2, foeWithin: 50 },
  burst: { superWorth: 120, lowBelowHp: 0.48, eachFrameWhenFull: 0.006, eachFrameWhenHalf: 0.1, halfOnlyBelowBoost: 0.5 },
};

type Habits = { readonly [G in keyof typeof weights]?: Partial<(typeof weights)[G]> };

interface Level {
  name: string;
  noticesAfter: Span;
  seesFramesAgo: number;
  othersNoticedSlowerBy: number;
  overlooksOthersShots: number;
  misreadsTimingBy: number;
  holdsButtonFor: readonly [least: number, more: number];
  pausesAfterFiring: Span;
  wavers: number;
  aggression: number;
  dodges: number;
  punishesOpenings: number;
  guards: number;
  playsForTeam: number;
  avoidsWaste: number;
  dodgesFramesBeforeHit?: number;
  habits?: Habits;
}

const FORESIGHT: Habits = {
  targeting: { staysOnCurrent: 0.5 },
  shooting: { main: 1, greenLockReach: 0, keepsChargeFor: 130, othersWhileCharged: 1, standingStillPenalty: 0.88, standingStillPenaltyAtOpening: 0.45, chargesAgainAfter: 90 },
  tempo: { dashBeforeFiring: 5, nextAttackSoonerByAggression: 190, followsUpAtOpening: 0.7, followsUp: 0.3 },
  moving: { dashForSpread: 22, riseForSpread: 8, holdStepFor: 6, rideWholeStep: 1, stepOffLanding: 0, pressBeforeLandingEnds: 0, coastBeforeHop: 1 },
};

const levels: readonly Level[] = [
  { name: "凪", noticesAfter: [20, 36, 74], seesFramesAgo: 24, othersNoticedSlowerBy: 2.2, overlooksOthersShots: 0.6, misreadsTimingBy: 0.4, holdsButtonFor: [5, 3], pausesAfterFiring: [2, 14, 32], wavers: 0.6, aggression: 0.25, dodges: 0.3, punishesOpenings: 0.3, guards: 0.05, playsForTeam: 0.2, avoidsWaste: 0.35 },
  { name: "微風", noticesAfter: [18, 30, 62], seesFramesAgo: 21, othersNoticedSlowerBy: 2, overlooksOthersShots: 0.45, misreadsTimingBy: 0.32, holdsButtonFor: [4, 3], pausesAfterFiring: [1, 10, 24], wavers: 0.45, aggression: 0.4, dodges: 0.5, punishesOpenings: 0.45, guards: 0.12, playsForTeam: 0.4, avoidsWaste: 0.55 },
  { name: "強風", noticesAfter: [16, 25, 52], seesFramesAgo: 18, othersNoticedSlowerBy: 1.8, overlooksOthersShots: 0.32, misreadsTimingBy: 0.24, holdsButtonFor: [4, 2], pausesAfterFiring: [0, 7, 18], wavers: 0.3, aggression: 0.55, dodges: 0.68, punishesOpenings: 0.62, guards: 0.2, playsForTeam: 0.6, avoidsWaste: 0.75 },
  { name: "時化", noticesAfter: [15, 21, 44], seesFramesAgo: 16, othersNoticedSlowerBy: 1.6, overlooksOthersShots: 0.2, misreadsTimingBy: 0.17, holdsButtonFor: [3, 3], pausesAfterFiring: [0, 4, 13], wavers: 0.15, aggression: 0.78, dodges: 0.82, punishesOpenings: 0.8, guards: 0.3, playsForTeam: 0.8, avoidsWaste: 0.9 },
  { name: "大時化", noticesAfter: [14, 17, 30], seesFramesAgo: 14, othersNoticedSlowerBy: 1.3, overlooksOthersShots: 0.08, misreadsTimingBy: 0.1, holdsButtonFor: [2, 2], pausesAfterFiring: [0, 1, 6], wavers: 0.05, aggression: 1, dodges: 0.93, punishesOpenings: 0.95, guards: 0.38, playsForTeam: 0.95, avoidsWaste: 1 },
  { name: "海神", noticesAfter: [0, 0, 0], seesFramesAgo: 0, othersNoticedSlowerBy: 1, overlooksOthersShots: 0, misreadsTimingBy: 0, holdsButtonFor: [1, 0], pausesAfterFiring: [0, 0, 0], wavers: 0, aggression: 1, dodges: 1, punishesOpenings: 1, guards: 0.38, playsForTeam: 1, avoidsWaste: 1, dodgesFramesBeforeHit: 10, habits: FORESIGHT },
];

export const CPU = { levels, weights };

export type Weights = typeof weights & { use?: Readonly<Record<string, number>> };

const GROUPS = Object.keys(weights) as (keyof typeof weights)[];
const WEIGHTS_BY_LEVEL: readonly Weights[] = levels.map(({ habits }) => Object.fromEntries(GROUPS.map((g) => [g, { ...weights[g], ...habits?.[g] }])) as typeof weights);
export const weightsAt = (level: number): Weights => WEIGHTS_BY_LEVEL[level]!;
