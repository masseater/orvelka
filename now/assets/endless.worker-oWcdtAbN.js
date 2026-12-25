// src/tuning/moves.ts
const CMD = {
	none: 0,
	main: 1,
	sub: 2,
	spShot: 3,
	spMelee: 4,
	melee: 5,
	chargeShot: 6,
	chargeMelee: 7,
	dash: 8,
	step: 9,
	jump: 10,
	guard: 11,
	burst: 12,
	morph: 13
};
const LEVERS = [
	"fore",
	"side",
	"back"
];
const trunk = (key) => key.split(".")[0];
const SHAPED = [
	"main",
	"sub",
	"spShot",
	"spMelee"
];
const shapesOf = (told) => "_tag" in told ? { base: told } : told;
const leaveOf = (s) => s.leave ?? s.active;
const windup = (d, speed = d.speed) => d.strike + speed * d.coast;
const charges = (d) => d.stretch > windup(d);
const gainOf = (d) => (d.speed - d.early) / d.ramp;
const swerve = ({ around: [angle, over], hold }, far) => angle * Math.min(1, Math.max(0, (far - hold) / over));
function runFor(d, far, rate, from) {
	let n = 0;
	for (let left = far, v = from; left > windup(d, v); n++) {
		const aside = swerve(d, left);
		left -= v * rate * (1 - aside * aside / 2);
		v = Math.min(d.speed, v + gainOf(d));
	}
	return n;
}
const arrival = (d, far, rate = 1, from = d.early) => (d.brace ?? 0) + runFor(d, far, rate, from) + d.stages[0].start;
const SWARM = /* @__PURE__ */ new Set([
	"missile",
	"flare",
	"torpedo"
]);
const swarms = (s) => SWARM.has(s.look);
// src/tuning/leap.ts
const between = (a, b, k) => a + (b - a) * k;
function leapStep({ glide, dive }, q, share = 1) {
	const { from, over, speed, sink, gather } = dive;
	q.at++;
	if (glide && q.at <= glide.to) {
		const k = (q.at - glide.from) / (glide.to - glide.from);
		q.vy = glide.lift * (1 - k);
		const go = between(glide.speed, over, k);
		return go > 0 ? go * share : go;
	}
	if (q.at < from) {
		q.vy = 0;
		return over * share;
	}
	q.vy = Math.max(-sink, Math.min(0, q.vy) - sink / gather);
	return between(over, speed, -q.vy / sink) * share;
}
function leapFrames(a, high, y = 0, now = {
	at: 0,
	vy: 0
}) {
	const q = { ...now };
	for (; q.at < a.dive.from || y > high; y += q.vy) leapStep(a, q);
	return q.at - now.at;
}
function leapShare(a, now, ahead, above, rate) {
	const q = { ...now };
	let [fore, back, y] = [
		0,
		0,
		above
	];
	do {
		const go = leapStep(a, q) * rate;
		y += q.vy;
		if (go > 0) fore += go;
		else back -= go;
	} while (q.at < a.dive.from || y > 0);
	return fore > 0 ? Math.min(1, Math.max(0, (ahead + back) / fore)) : 1;
}
// src/sim/math.ts
const PI = 3.141592653589793;
const TAU = PI * 2;
const DEG = PI / 180;
function wrap(a) {
	let r = a - TAU * Math.floor((a + PI) / TAU);
	if (r >= 3.141592653589793) r -= TAU;
	return r;
}
function sin(a) {
	let x = wrap(a);
	if (x > 1.5707963267948966) x = PI - x;
	else if (x < -1.5707963267948966) x = -3.141592653589793 - x;
	const q = x * x;
	return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))));
}
function cos(a) {
	return sin(a + PI / 2);
}
function atanUnit(z) {
	if (z > .4142135623730951) return PI / 4 + atanUnit((z - 1) / (z + 1));
	const q = z * z;
	return z * (1 + q * (-1 / 3 + q * (.2 + q * (-1 / 7 + q * (1 / 9 + q * (-1 / 11 + q * (1 / 13 + q * (-1 / 15 + q / 17))))))));
}
function atan2(y, x) {
	if (x === 0 && y === 0) return 0;
	const ax = Math.abs(x);
	const ay = Math.abs(y);
	let r = ay <= ax ? atanUnit(ay / ax) : PI / 2 - atanUnit(ax / ay);
	if (x < 0) r = PI - r;
	return y < 0 ? -r : r;
}
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const len2 = (x, z) => Math.sqrt(x * x + z * z);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function turnTo(from, to, max) {
	const d = wrap(to - from);
	return wrap(from + clamp(d, -max, max));
}
// src/tuning/rules.ts
const SYSTEM = {
	hz: 60,
	matchFrames: 12600,
	teamGauge: 6e3,
	boostMax: 8400,
	boost: {
		riseFrames: 150,
		cruisePerFrame: 30,
		cruiseStart: 14,
		step: 900,
		backDash: {
			speed: .9,
			from: 2500,
			cone: .6
		},
		stopActionDrain: 18,
		meleeRushDrain: 24,
		meleeSwing: 260,
		guardDrain: 47,
		guardHoldMax: 4200,
		guardReward: 1500,
		staggerFloor: 1100
	},
	input: {
		doubleTap: 13,
		guardWindow: 11,
		chord: 3,
		burst: 6,
		buffer: 10,
		leanBuffer: 24,
		ukemiBuffer: 45,
		hopSettled: 8,
		stepHold: 2,
		dashHold: 6,
		firesAnywayWithin: 8,
		lowHopRest: 3,
		lowHopUndo: 4,
		retargetDelay: 40
	},
	landing: {
		base: 20,
		growsBelow: .5,
		nearEmpty: 30,
		overheat: 41
	},
	lift: {
		rise: [.36, 1.66],
		kick: [.1, .42],
		gravity: [.085, .032],
		sink: [2.15, 1.05],
		releaseLoss: .07,
		ceilingEase: .12
	},
	move: {
		walkGrip: .22,
		walkTurn: 1.6,
		dashMin: 12,
		dashLift: .16,
		dashLiftFrames: 10,
		hover: {
			height: 1.4,
			rise: .5
		},
		crawl: {
			gravity: .03,
			terminal: -.7
		},
		dashEnd: 12,
		dashEndSink: .03,
		riseMin: 4,
		hopAboveWalk: 1.4,
		bendCos: -.5,
		stopSlip: "skid",
		stopGrip: 1,
		stopLift: .2,
		stopSink: .72,
		stopTurn: .24,
		toGround: {
			ahead: 2,
			gravity: .124,
			sink: .5
		},
		slideFrames: 22,
		overheatPenalty: 1500,
		ceiling: 170,
		recoilKeep: .88,
		enter: {
			gravity: .05,
			terminal: -2.4
		}
	},
	step: {
		kick: 118 / 60,
		carryOver: 1.25,
		kickMax: 2.6,
		holdSpeed: 68 / 60,
		distance: 47,
		heldDistance: 51,
		endLoss: .1926,
		jumpKeep: 1,
		end: 14,
		sink: .02,
		emptyLift: .45,
		rainbow: 1.28,
		repeatAfter: 9,
		cutFrames: 5
	},
	morph: {
		foldFrames: 8,
		minFrames: 10,
		exitRest: 4,
		burstFade: 26,
		climbGrip: .16,
		veer: {
			frames: 16,
			turn: 9 * DEG
		}
	},
	dive: {
		maxFrames: 78,
		gap: 4,
		afterHit: .45,
		slamSpeed: .5
	},
	inertia: {
		glide: 1.3,
		halfRide: .4,
		leverGain: .14,
		lose: {
			side: .0077,
			against: .0224,
			over: .08,
			land: .15,
			wall: .1988
		},
		steerPush: .0152,
		bend: .93 * DEG
	},
	drag: {
		guard: .9,
		guardHit: .88,
		recoil: .88,
		stagger: .88,
		stun: .94,
		knock: .978,
		down: .88
	},
	sink: {
		guard: .6,
		recoil: .8,
		stagger: {
			keep: .9,
			gravity: .012,
			terminal: -.4
		},
		stun: {
			keep: .93,
			gravity: .004
		}
	},
	glide: {
		fade: .55,
		turn: .3,
		bend: .03,
		leap: 2.1,
		float: .8,
		foe: {
			stop: 7,
			brake: .2
		},
		ally: { stop: 16 }
	},
	react: {
		stagger: 46,
		stun: 90,
		hardStagger: 60,
		knockLock: 40,
		knockGravity: .048,
		knockSink: 1.72,
		push: {
			stagger: .55,
			knock: 1.1,
			lift: 1.3,
			soft: .35,
			softLift: .72,
			beam: .12,
			hover: .07
		},
		launched: {
			pin: 60,
			spare: 6,
			sink: .5
		},
		superHold: 30,
		pull: {
			frames: 54,
			stop: 13,
			speed: .061,
			lift: .05,
			liftMax: 1
		},
		slow: .68,
		flinchFrames: 60,
		counter: 52,
		counterInvincible: 10,
		counterStop: 8,
		bounce: 1.25,
		ukemi: {
			frames: 24,
			lock: 10,
			refill: .5,
			low: 6,
			leap: {
				speed: 1.9,
				drag: .96,
				lift: .7,
				gravity: .035
			},
			slide: {
				speed: 2.1,
				drag: .94,
				gravity: .12
			}
		},
		downMin: 40,
		downMax: 170,
		getUp: 41,
		popUp: {
			frames: 31,
			from: 15,
			lift: .7,
			speed: 1.2
		},
		wakeInvincible: 47,
		wakeInvincibleAttack: 14,
		respawnFrames: 150,
		hitstop: 5,
		heavyHitstop: 9,
		guardLock: 26,
		guardBreak: 60,
		guardPush: .6,
		guardRecoil: 13,
		guardRebound: .7,
		guardCooldown: 60,
		guardFrames: 26,
		guardEnd: 12,
		guardArc: 60 * DEG,
		barrierArc: 75 * DEG
	},
	damage: {
		downLimit: 5,
		brink: 4.9,
		floor: .1,
		resetFrames: 120,
		cancelRate: .8,
		downedRate: .25,
		onAlly: .1,
		bigThreshold: 350,
		bigRate: .25,
		guardBuff: .1,
		guardBuffFrames: 120
	},
	guts: {
		attack: [
			[.1, 1.15],
			[.2, 1.11],
			[.3, 1.08],
			[.5, 1.04]
		],
		guard: {
			3e3: [
				[.05, .9],
				[.2, .93],
				[.4, .96]
			],
			2500: [
				[.05, .9],
				[.2, .92],
				[.4, .95]
			],
			2e3: [
				[.1, .86],
				[.25, .9],
				[.45, .94]
			],
			1500: [
				[.1, .8],
				[.3, .85],
				[.5, .9]
			]
		}
	},
	ex: {
		hurtPerPercent: {
			3e3: .64,
			2500: .61,
			2e3: .59,
			1500: .65
		},
		dealtPer100: 2.3,
		ownDeath: {
			3e3: 18,
			2500: 20,
			2e3: 18,
			1500: 10
		},
		allyDeath: {
			3e3: 9,
			2500: 10,
			2e3: 9,
			1500: 5
		},
		guard: 2.5,
		escapeTimeRate: .7,
		downRate: .9,
		landingRate: .85,
		escapeInvincible: 73,
		escapeLock: 28,
		escapeLift: .3,
		startLock: 14,
		foeHeld: 60,
		halt: 48,
		superMash: 24,
		quickenEvery: 7
	},
	charge: {
		drain: 3,
		cuts: {
			shot: "start",
			special: "start",
			melee: "start",
			assist: "start",
			popUp: "start",
			land: "start",
			super: "never",
			guard: "never",
			ukemi: "never"
		}
	},
	melee: {
		bladeTall: 12,
		linkAfter: 4,
		burstTempo: .9,
		brake: .84,
		sink: .7,
		liftsFrom: .5,
		swept: {
			push: 2.4,
			lift: 1.1
		},
		rush: {
			climb: .14,
			climbMax: .75,
			frontCone: 50,
			noTargetFrames: 6,
			chaseShare: .6,
			climbKeep: .3,
			brake: .9
		},
		swing: {
			turn: .16,
			climb: .2,
			climbMax: 2.6,
			backSpeed: .9,
			lunge: 1.6,
			speedGain: .4,
			missAhead: .9,
			drag: .86,
			sink: .6,
			warn: 20
		},
		path: {
			trackWithin: 72,
			trackHeight: 52,
			overspeed: 1.25,
			climbMax: 8,
			keep: .75,
			turn: .42,
			faceFrom: 2,
			beside: 5,
			besideWidth: 14,
			eyeHeight: 8,
			wallGap: 4.2,
			minRoom: 9,
			sectors: 20,
			halvings: 5,
			swerveMax: .35,
			swerveCost: .5,
			pullMax: 2,
			hopMax: 2.5,
			dropMax: 1.5,
			releaseRoom: 26,
			tugMax: 2.4
		}
	},
	tow: {
		reach: 70,
		stop: 14,
		speed: .075,
		lift: .5
	},
	shot: {
		curlShare: .85,
		tighten: 1.15,
		lobFrames: 60,
		lobFramesMin: 24,
		gravity: .09,
		leadShare: .45,
		laserLength: 430,
		wallTall: 21,
		wingGap: 1,
		phaseSurge: .15,
		lose: {
			after: 30,
			facing: .12
		},
		missile: {
			after: 45,
			facing: -.35
		},
		boomerang: {
			turn: 34,
			steer: .2,
			catch: 7
		},
		mine: {
			arm: 24,
			drag: .93,
			sink: .9,
			wake: 30,
			sight: 78,
			rest: 1.2
		},
		drone: {
			limpDelay: 14,
			rate: .12,
			grip: .16,
			drag: .86,
			spin: .008,
			height: 14,
			layer: 2.6
		},
		skim: {
			gravity: .09,
			hop: .85,
			reach: 12,
			leap: {
				sight: 40,
				early: 8,
				height: 12,
				spare: 1.5,
				most: 2.2
			}
		},
		pool: { tall: 6 },
		rope: {
			gravity: .03,
			keep: .9,
			floor: 2.5
		},
		roll: {
			eye: 6,
			fall: 1.5
		},
		split: {
			most: 3,
			yaw: 40 * DEG
		}
	},
	fog: {
		clear: 46,
		tall: 34
	},
	assist: {
		rate: .14,
		grip: .3,
		drag: .9,
		near: .85,
		come: 20,
		go: 20,
		lower: 8,
		radius: 3.4,
		shield: 5.8,
		height: 16,
		blast: 2,
		turn: .2
	},
	lock: {
		steep: 1.6,
		near: 40,
		sideArc: 100 * DEG
	},
	walls: {
		touch: .6,
		crash: {
			speed: 1,
			harm: 110,
			keep: .9
		}
	},
	respawn: {
		ways: 16,
		apart: 120,
		alone: 240,
		safe: 260,
		center: .08,
		edge: 50,
		roof: 30,
		height: 95,
		fall: 1.4
	},
	body: {
		radius: 3.6,
		hurt: 2.7,
		height: 17.5,
		center: 9.5,
		lying: 3,
		stepUp: 2.6,
		vault: 14,
		vaultRise: 1.9
	}
};
const BURSTS = [
	{
		id: 0,
		key: "F",
		name: "襲",
		reading: "RUSH",
		half: 420,
		full: 1050,
		boostHalf: .4,
		boostFull: .7,
		shot: 1,
		melee: 1.12,
		guard: .85,
		speed: 1.05,
		boostCost: .85,
		escapeAt: 100,
		meleeDown: .7,
		reload: 1.3,
		shotChain: false,
		shotStep: false,
		shotToMelee: true,
		lockBonus: 0,
		chase: 1.3
	},
	{
		id: 1,
		key: "S",
		name: "連",
		reading: "VOLLEY",
		half: 420,
		full: 1050,
		boostHalf: .2,
		boostFull: .5,
		shot: 1.1,
		melee: 1,
		guard: .92,
		speed: 1.05,
		boostCost: .85,
		escapeAt: 100,
		meleeDown: .9,
		reload: 2.5,
		shotChain: true,
		shotStep: true,
		shotToMelee: false,
		lockBonus: 25,
		chase: 1
	},
	{
		id: 2,
		key: "M",
		name: "走",
		reading: "CURRENT",
		half: 390,
		full: 990,
		boostHalf: .3,
		boostFull: .6,
		shot: 1.04,
		melee: 1.04,
		guard: 1,
		speed: 1.17,
		boostCost: .75,
		escapeAt: 100,
		meleeDown: .9,
		reload: 1.3,
		shotChain: false,
		shotStep: true,
		shotToMelee: false,
		lockBonus: 10,
		chase: 1.1
	},
	{
		id: 3,
		key: "E",
		name: "凌",
		reading: "HOLDFAST",
		half: 390,
		full: 990,
		boostHalf: .3,
		boostFull: .6,
		shot: 1,
		melee: 1,
		guard: .8,
		speed: 1.05,
		boostCost: .85,
		escapeAt: 50,
		meleeDown: .9,
		reload: 1.3,
		shotChain: false,
		shotStep: false,
		shotToMelee: false,
		lockBonus: 0,
		chase: 1
	}
];
// src/tuning/language/defaults.ts
const BULLET = {
	beam: {
		kind: "shot",
		look: "beam",
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 7,
		radius: 1,
		life: 110,
		home: .5
	},
	bolt: {
		kind: "shot",
		look: "bolt",
		corr: .24,
		down: 1.35,
		hit: "stagger",
		speed: 6,
		radius: 1.1,
		life: 100,
		home: .5
	},
	lance: {
		kind: "shot",
		look: "lance",
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 9,
		radius: 1.3,
		life: 110,
		home: .4
	},
	ray: {
		kind: "shot",
		look: "ray",
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 17,
		radius: .7,
		life: 26,
		home: 0
	},
	shell: {
		kind: "shot",
		look: "shell",
		corr: .3,
		down: .95,
		hit: "knock",
		speed: 5.6,
		radius: 1,
		life: 110,
		home: .45
	},
	tracer: {
		kind: "shot",
		look: "tracer",
		corr: .045,
		down: .4,
		hit: "stagger",
		speed: 6.4,
		radius: .8,
		life: 28,
		flinch: .34,
		pin: 46,
		home: .42
	},
	needle: {
		kind: "shot",
		look: "needle",
		corr: .25,
		down: 1.7,
		hit: "stagger",
		speed: 6.6,
		radius: .8,
		life: 70,
		home: .4
	},
	spear: {
		kind: "shot",
		look: "spear",
		corr: .3,
		down: 1.8,
		hit: "stagger",
		speed: 8.4,
		radius: 1.1,
		life: 60,
		home: .44
	},
	missile: {
		kind: "shot",
		look: "missile",
		corr: .12,
		down: .9,
		hit: "stagger",
		speed: 2.7,
		radius: 1.1,
		life: 150,
		blast: 3,
		home: 1.55
	},
	torpedo: {
		kind: "shot",
		look: "torpedo",
		corr: .13,
		down: .8,
		hit: "stagger",
		speed: 3.2,
		radius: 1,
		life: 150,
		blast: 4,
		home: 1.5
	},
	flare: {
		kind: "shot",
		look: "flare",
		corr: .15,
		down: 1,
		hit: "stagger",
		speed: 4.4,
		radius: 1.5,
		life: 90,
		blast: 4,
		home: 2.4
	},
	lob: {
		kind: "lob",
		look: "lob",
		corr: .25,
		down: .9,
		hit: "knock",
		speed: 3.1,
		radius: 1.6,
		life: 200,
		home: 0
	},
	mine: {
		kind: "mine",
		look: "barnacle",
		until: "down",
		corr: .25,
		down: 2,
		hit: "knock",
		speed: 2.2,
		radius: 9,
		life: 330,
		blast: 12,
		home: 0
	},
	hook: {
		kind: "shot",
		look: "hook",
		corr: .15,
		down: .4,
		hit: "stagger",
		speed: 5.6,
		radius: 2.6,
		life: 110,
		home: 1.1
	},
	boomerang: {
		kind: "boomerang",
		look: "blade",
		corr: .2,
		down: 1.4,
		hit: "stagger",
		speed: 3.7,
		radius: 3.4,
		life: 88,
		pierce: true,
		home: .9
	},
	fin: {
		kind: "fin",
		look: "fin",
		corr: .18,
		down: 1.1,
		hit: "stagger",
		speed: 5,
		radius: 2.2,
		life: 90,
		home: 4
	},
	wall: {
		kind: "wall",
		look: "wall",
		until: "down",
		dmg: 0,
		corr: 0,
		down: 0,
		hit: "stagger",
		speed: 0,
		radius: 9,
		life: 420,
		hp: 260,
		home: 0
	},
	laser: {
		kind: "laser",
		look: "laser",
		corr: .05,
		down: .51,
		hit: "stagger",
		speed: 17,
		radius: 1.5,
		life: 46,
		every: 3,
		pierce: true,
		home: .1
	},
	wave: {
		kind: "shot",
		look: "wave",
		corr: .15,
		down: .6,
		hit: "stagger",
		speed: .02,
		radius: 2.4,
		life: 17,
		grow: .05,
		pierce: true,
		home: 0
	},
	pulse: {
		kind: "shot",
		look: "pulse",
		corr: .3,
		down: 2,
		hit: "stun",
		speed: .02,
		radius: 4,
		life: 14,
		grow: 2.9,
		pierce: true,
		unblockable: true,
		home: 0
	},
	surf: {
		kind: "shot",
		look: "surf",
		corr: .15,
		down: 1,
		hit: "stagger",
		speed: 5,
		radius: 2.4,
		life: 26,
		pierce: true,
		home: 0
	},
	buoy: {
		kind: "shot",
		look: "buoy",
		corr: .08,
		down: 1.8,
		hit: "stagger",
		speed: 4.4,
		radius: 2.6,
		life: 120,
		home: .8
	},
	lamp: {
		kind: "shot",
		look: "lamp",
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 3.1,
		radius: 2.4,
		life: 150,
		home: 1
	},
	skim: {
		kind: "skim",
		look: "stone",
		corr: .2,
		down: 1.2,
		hit: "stagger",
		speed: 4.5,
		radius: 1.7,
		life: 130,
		hops: 5,
		home: 26
	},
	pool: {
		kind: "pool",
		look: "pool",
		until: "down",
		dmg: 0,
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 0,
		radius: 16,
		life: 480,
		slow: 24,
		home: 0
	},
	fog: {
		kind: "fog",
		look: "fog",
		until: "down",
		dmg: 0,
		corr: 0,
		down: 0,
		hit: "stagger",
		speed: 0,
		radius: 30,
		life: 480,
		home: 0
	},
	drone: {
		kind: "drone",
		look: "dart",
		until: "down",
		dmg: 0,
		corr: .3,
		down: 2,
		hit: "stagger",
		speed: 3.4,
		radius: 1.6,
		life: 260,
		every: 30,
		hp: 1,
		home: 1 / DEG
	},
	barnacle: {
		kind: "shot",
		look: "barnacle",
		corr: .3,
		down: 5,
		hit: "hard",
		speed: 4.6,
		radius: 2.2,
		life: 9,
		blast: 9,
		home: 0
	},
	blaze: {
		kind: "shot",
		look: "blaze",
		until: "down",
		corr: .15,
		down: 1,
		hit: "stagger",
		speed: 0,
		radius: 8,
		life: 180,
		pierce: true,
		home: 0
	},
	boat: {
		kind: "shot",
		look: "boat",
		corr: .3,
		down: 2.5,
		hit: "knock",
		speed: 2,
		radius: 3.4,
		life: 200,
		blast: 12,
		home: 1
	},
	net: {
		kind: "shot",
		look: "net",
		corr: .1,
		down: .5,
		hit: "stun",
		speed: 3.6,
		radius: 5.5,
		life: 40,
		home: .5
	},
	star: {
		kind: "shot",
		look: "star",
		corr: .3,
		down: 2.5,
		hit: "knock",
		speed: 2.6,
		radius: 4,
		life: 170,
		blast: 10,
		home: .8
	}
};
const EXTRA_BULLET = {
	tracer: {
		corr: .07,
		speed: 6.2,
		life: 64,
		home: .5
	},
	missile: {
		corr: .06,
		down: .5,
		speed: 3,
		radius: 1.2,
		home: 1.7
	},
	beam: {
		corr: .12,
		down: .9,
		speed: 6.4,
		radius: .9,
		home: .26
	},
	shell: {
		corr: .2,
		down: 1.3,
		hit: "stagger",
		speed: 5.4,
		radius: .9,
		home: .4
	},
	mine: {
		down: 1.3,
		speed: 1.9,
		radius: 5,
		life: 520,
		blast: 11
	},
	lance: {
		corr: .1,
		down: 5,
		hit: "hard",
		speed: 8.6,
		radius: 2.2,
		home: .3
	}
};
const FORK_BULLET = {
	corr: .3,
	down: 5,
	hit: "hard",
	home: 0,
	radius: 2.2,
	life: 16
};
const SLOT = {
	main: {
		weapon: "shot",
		move: "free",
		face: "arc"
	},
	sub: {
		weapon: "shot",
		move: "stop",
		slip: "flow",
		face: "follow"
	},
	spShot: {
		weapon: "shot",
		move: "stop",
		slip: "flow",
		face: "follow"
	},
	spMelee: {
		weapon: "special",
		move: "stop",
		slip: "flow",
		face: "follow"
	},
	chargeShot: {
		weapon: "shot",
		move: "stop",
		slip: "skid",
		face: "follow"
	},
	chargeMelee: {
		weapon: "special",
		move: "stop",
		slip: "flow",
		face: "keep"
	},
	super: {
		weapon: "shot",
		move: "stop",
		slip: "skid",
		face: "follow",
		green: "turn"
	},
	b: {
		weapon: "melee",
		move: "stop",
		face: "follow",
		green: "keep",
		slip: "halt"
	},
	fork: {
		weapon: "shot",
		move: "stop",
		slip: "brake",
		face: "follow"
	},
	counter: {
		weapon: "melee",
		move: "stop",
		slip: "halt",
		face: "lever"
	},
	fly: {
		weapon: "shot",
		move: "free",
		face: "keep"
	}
};
const WORD = {
	laser: { slip: "plant" },
	call: {
		weapon: "special",
		face: "keep"
	},
	slide: { cost: 900 },
	shift: {
		face: "keep",
		weapon: "special"
	},
	pounce: { cost: 900 },
	guard: {
		cost: 1e3,
		face: "keep"
	},
	ram: {
		weapon: "melee",
		face: "snap"
	},
	wall: {
		slip: "skid",
		face: "snap"
	},
	fog: {
		weapon: "special",
		face: "keep"
	},
	plunge: {
		weapon: "melee",
		move: "stop",
		slip: "brake"
	},
	pool: { weapon: "special" },
	lamp: {
		move: "free",
		face: "keep"
	}
};
const BLOW = {
	active: 4,
	total: 34,
	reach: 17.5,
	arc: 180,
	lunge: 1.3,
	corr: .2,
	down: 1.7,
	hit: "bounce",
	launch: [.9, -1.2]
};
const LEAP_BLOW = {
	total: 40,
	reach: 15.5,
	arc: 85
};
const MOVING_STAGE = {
	start: 7,
	corr: .04,
	down: .05,
	launch: [.3, 0],
	stop: 3
};
const RUN_IN = {
	early: .5,
	ramp: 22,
	bend: 3.2,
	around: [0, 1],
	hold: 13.5,
	green: "keep"
};
const STAGE_SPEED = {
	timesDash: 1.9,
	atLeast: 5
};
const STANDING_STAGE = {
	active: 4,
	total: 34,
	reach: 14.5,
	arc: 70,
	lunge: 1.3,
	hit: "stagger",
	launch: [.5, .1]
};
const STRING_TOTAL = {
	down: 3.3,
	lastDownAtLeast: 1,
	middle: {
		down: .6,
		corr: .2
	}
};
const SUPER_HIT = { down: 0 };
const ROUTES_FOR_ALL = [
	[
		"main",
		"fire",
		[
			"sub",
			"spShot",
			"spMelee"
		]
	],
	[
		"sub",
		"fire",
		[
			"main",
			"spShot",
			"spMelee"
		]
	],
	[
		"spShot",
		"fire",
		["sub", "spMelee"]
	],
	[
		"spMelee",
		"fire",
		[
			"main",
			"sub",
			"spShot"
		]
	],
	[
		"chargeShot",
		"fire",
		["sub", "spMelee"]
	],
	[
		"melee",
		"last",
		[
			"main",
			"sub",
			"spShot",
			"spMelee",
			"melee"
		]
	]
];
const ROUTE_AFTER_ONE_HIT = ["hit", ["main", "melee"]];
const ROUTES_BY_KIND = {
	melee: [
		[
			"main",
			"fire",
			["melee"]
		],
		[
			"sub",
			"fire",
			["melee"]
		],
		[
			"spShot",
			"fire",
			["melee"]
		],
		[
			"chargeShot",
			"fire",
			["melee"]
		],
		[
			"melee",
			"hit",
			["melee", "spMelee"]
		]
	],
	duelist: [
		[
			"main",
			"fire",
			["melee"]
		],
		[
			"sub",
			"fire",
			["melee"]
		],
		[
			"melee",
			"hit",
			["melee", "spMelee"]
		]
	],
	allround: [[
		"main",
		"fire",
		["b"]
	], [
		"melee",
		"hit",
		["b", "spMelee"]
	]],
	gunner: [[
		"main",
		"fire",
		["b"]
	]],
	artillery: [[
		"melee",
		"hit",
		[
			"main",
			"sub",
			"spShot",
			"spMelee"
		]
	]]
};
const STAGES_OF = {
	chain: {
		swing: {},
		first: {
			start: 11,
			corr: .2,
			down: 1.7
		},
		mid: {
			start: 9,
			reach: 15.5,
			corr: .12,
			down: .3
		},
		last: {
			start: 12,
			total: 46,
			corr: .18,
			down: 2,
			hit: "knock",
			launch: [2, 1.4],
			pin: 52
		},
		only: {
			launch: [.5, 1.6],
			pin: 78
		}
	},
	thrust: {
		swing: { hold: 11.5 },
		first: {
			start: 9,
			reach: 16.5,
			arc: 34,
			lunge: 2.2,
			corr: .08,
			down: 1.2
		},
		mid: {
			start: 6,
			active: 18,
			total: 38,
			reach: 17.5,
			lunge: 1.8,
			corr: .12,
			down: .3,
			hits: 4,
			every: 4
		},
		last: {
			start: 13,
			total: 46,
			lunge: 2,
			corr: .2,
			down: 2,
			hit: "hard",
			launch: [2.4, 1.2]
		},
		only: {
			launch: [.5, 1.6],
			pin: 60
		}
	},
	circle: {
		swing: {
			bend: 4.4,
			around: [36, 18],
			hold: 11.5
		},
		first: {
			start: 14,
			arc: 120,
			corr: .2,
			down: 1.7
		},
		mid: {
			start: 8,
			reach: 15.5,
			arc: 115,
			corr: .12,
			down: .3
		},
		last: {
			start: 11,
			total: 46,
			arc: 120,
			corr: .18,
			down: 2,
			hit: "knock",
			launch: [1.2, 1.4],
			pin: 52
		},
		only: {
			launch: [.5, 1.6],
			pin: 78
		}
	},
	smash: {
		swing: { hold: 11.5 },
		last: {
			start: 15,
			total: 46,
			corr: .2,
			down: 2,
			hit: "bounce",
			launch: [.4, -1]
		}
	},
	through: {
		swing: {},
		first: {
			start: 13,
			arc: 85,
			corr: .2,
			down: 1.7
		},
		last: {
			start: 15,
			active: 5,
			total: 40,
			arc: 85,
			corr: .2,
			down: 1.7,
			hit: "knock",
			launch: [1, 1.25],
			pin: 48
		},
		only: {
			launch: [.5, 1.5],
			pin: 60
		}
	},
	flurry: {
		swing: { auto: true },
		first: {
			start: 7,
			active: 3,
			total: 30,
			lunge: .8,
			corr: .035,
			down: .05,
			launch: [.1, 0]
		},
		mid: {
			start: 7,
			active: 3,
			total: 30,
			lunge: .8,
			corr: .035,
			down: .05,
			launch: [.1, 0]
		},
		last: {
			start: 15,
			active: 5,
			total: 52,
			corr: .1,
			down: 5,
			hit: "hard",
			launch: [2.8, .7]
		}
	},
	launch: {
		swing: {},
		last: {
			start: 10,
			total: 38,
			corr: .15,
			down: .3,
			hit: "hard",
			launch: [.3, 1.9]
		}
	},
	pass: {
		swing: {},
		last: {
			start: 12,
			active: 5,
			total: 40,
			reach: 15.5,
			arc: 85,
			corr: .15,
			down: .8,
			hit: "knock",
			launch: [.4, 1.5],
			pin: 60
		}
	},
	combo: {
		swing: {
			hold: 15,
			auto: true,
			noDash: true
		},
		first: {
			start: 10,
			total: 40,
			arc: 45,
			lunge: 1.8,
			corr: .05,
			down: .1,
			hit: "stun",
			launch: [.1, 0]
		},
		mid: {
			start: 8,
			active: 32,
			total: 54,
			reach: 18,
			corr: .02,
			down: .05,
			hit: "stun",
			launch: [0, 0],
			hits: 5,
			every: 7
		},
		last: {
			start: 22,
			active: 5,
			total: 62,
			corr: .2,
			down: 5,
			hit: "hard",
			launch: [-2.6, 1]
		}
	},
	dive: {
		swing: {},
		last: {
			start: 11,
			active: 5,
			total: 40,
			reach: 15,
			arc: 85,
			corr: .2,
			down: 1.7,
			hit: "knock",
			launch: [.5, 1.5],
			pin: 60
		}
	}
};
// src/tuning/language/kinds.ts
const KIND = {
	melee: {
		name: "格闘機",
		lock: 130,
		speed: {
			n: 2.6,
			f: 2.9,
			s: 2.6,
			b: 2.4,
			d: 3.2,
			fly: 3.8
		},
		stretch: {
			n: 120,
			f: 142,
			s: 112,
			b: 74,
			d: 166,
			fly: 180
		},
		track: {
			n: 82,
			f: 95,
			s: 76,
			b: 60,
			d: 110,
			fly: 130
		},
		extra: 0,
		hands: [
			"enter",
			"catch",
			"fall"
		]
	},
	duelist: {
		name: "格闘寄り万能機",
		lock: 150,
		speed: {
			n: 2.4,
			f: 2.7,
			s: 2.4,
			b: 2.2,
			d: 3,
			fly: 3.8
		},
		stretch: {
			n: 92,
			f: 105,
			s: 82,
			b: 64,
			d: 118,
			fly: 160
		},
		track: {
			n: 70,
			f: 80,
			s: 64,
			b: 52,
			d: 94,
			fly: 120
		},
		extra: 1,
		hands: [
			"brave",
			"press",
			"fall"
		]
	},
	allround: {
		name: "万能機",
		lock: 200,
		speed: {
			n: 2.1,
			f: 2.4,
			s: 2.1,
			b: 2,
			d: 2.8,
			fly: 3.6
		},
		stretch: {
			n: 90,
			f: 106,
			s: 86,
			b: 62,
			d: 132,
			fly: 150
		},
		track: {
			n: 60,
			f: 70,
			s: 56,
			b: 46,
			d: 80,
			fly: 110
		},
		extra: 0,
		hands: ["press", "fall"]
	},
	gunner: {
		name: "射撃寄り万能機",
		lock: 225,
		speed: {
			n: 1.9,
			f: 2.1,
			s: 1.9,
			b: 1.9,
			d: 2.5,
			fly: 3.2
		},
		stretch: {
			n: 76,
			f: 90,
			s: 70,
			b: 60,
			d: 114,
			fly: 110
		},
		track: {
			n: 52,
			f: 58,
			s: 50,
			b: 42,
			d: 68,
			fly: 90
		},
		extra: 0,
		hands: [
			"reach",
			"press",
			"stop",
			"fell",
			"fall"
		]
	},
	artillery: {
		name: "射撃機",
		lock: 235,
		speed: {
			n: 1.8,
			f: 2,
			s: 1.8,
			b: 1.8,
			d: 2.3,
			fly: 3.2
		},
		stretch: {
			n: 64,
			f: 86,
			s: 58,
			b: 54,
			d: 94,
			fly: 100
		},
		track: {
			n: 48,
			f: 54,
			s: 46,
			b: 38,
			d: 62,
			fly: 80
		},
		extra: 0,
		hands: [
			"flow",
			"reach",
			"press",
			"stop",
			"fell"
		]
	}
};
// src/tuning/language/build.ts
const IDS = {
	spShot: "spshot",
	spMelee: "spmelee",
	chargeShot: "cs",
	chargeMelee: "cm",
	counterBack: "back",
	counterShot: "bound"
};
const FROM = ["n", "s"];
const SWINGS = [
	"n",
	"f",
	"s",
	"b"
];
const STRINGS = /* @__PURE__ */ new Set([
	...SWINGS,
	"d",
	"fly"
]);
const NEAR = 8;
const idOf = (machine, name) => [machine, ...name === "fly" ? ["fly", "melee"] : name.split(".").map((k) => IDS[k] ?? k)].join(".");
const poseOf = (act) => idOf(act.slice(0, act.indexOf(".")), act.slice(act.indexOf(".") + 1));
const formOf = (m, name) => m.forms.indexOf(name);
const over = (...list) => {
	const out = {};
	for (const o of list) {
		for (const k of o?.["without"] ?? []) delete out[k];
		for (const [k, v] of Object.entries(o ?? {})) if (k !== "without") out[k] = v;
	}
	return out;
};
const pick = (o, keys) => [Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k))), Object.fromEntries(Object.entries(o).filter(([k]) => !keys.has(k)))];
const swapped = (o, keys, make) => ({
	...o,
	...Object.fromEntries(keys.filter((k) => o[k] !== void 0).map((k) => [k, make(o[k])]))
});
const turned$1 = (o) => o?.bend === void 0 ? o : {
	...o,
	bend: o.bend * DEG
};
const paced = (legs) => swapped(legs, ["veer", "turn"], (v) => v * DEG);
const AIM = [
	"at",
	"from",
	"away",
	"yaw",
	"pitch",
	"nose",
	"over",
	"place"
];
const VOLLEY = [
	"n",
	"gap",
	"ways",
	"fan",
	"row",
	"twin",
	"swap",
	"step",
	"each",
	"last"
];
const SHOT = /* @__PURE__ */ new Set([
	...[
		"look",
		"kind",
		"dmg",
		"corr",
		"down",
		"hit",
		"pin",
		"speed",
		"home",
		"radius",
		"life",
		"blast",
		"flinch",
		"every",
		"pierce",
		"delay",
		"shots",
		"hp",
		"relay",
		"seek",
		"around",
		"park",
		"crawl",
		"grow",
		"bend",
		"mirror",
		"hops",
		"hop",
		"soar",
		"renew",
		"slow",
		"lure",
		"unblockable",
		"run",
		"tall",
		"cling",
		"until",
		"rope",
		"wary",
		"phases"
	],
	"child",
	"leave"
]);
const FIRED = /* @__PURE__ */ new Set([
	...AIM,
	...VOLLEY,
	...SHOT
]);
const MUTE = {
	without: ["every"],
	delay: 9999
};
const roundOf = (m, { shot, ...o }) => bulletOf(m, shot, o, true);
const phased = (list, home, speed) => {
	let from = 1;
	return list.map((p) => {
		const at = from;
		from += p["for"] ?? 0;
		return {
			from: at,
			home: (p["home"] ?? home) * DEG,
			speed: p["speed"] ?? speed,
			...p["seek"] ? { seek: true } : {}
		};
	});
};
function bulletOf(m, word, o, minor) {
	const [f] = pick(over(BULLET[word], minor ? EXTRA_BULLET[word] : void 0, o["relay"] ? MUTE : void 0, o), SHOT);
	const { home, speed, child, leave, relay, phases } = f;
	return {
		...turned$1(f),
		home: home * DEG,
		...relay ? { relay: relay.map((k) => idOf(m.id, k)) } : {},
		...child ? { child: roundOf(m, child) } : {},
		...leave ? { leave: roundOf(m, leave) } : {},
		...phases ? { phases: phased(phases, home, speed) } : {}
	};
}
function volleyOf(m, word, o, start, minor = true) {
	const { n = 1, gap = 0, ways = 1, fan = 0, row = 0, twin, swap, step = {}, each = {}, last, ...one } = o;
	const { from: walk = [
		0,
		0,
		0
	], yaw: turn, ...grow } = step, hands = twin ? [true, false] : [false], all = n * ways * hands.length;
	const out = [];
	for (let i = 0; i < n; i++) for (let k = 0; k < ways; k++) for (const hand of hands) {
		const own = Object.fromEntries(Object.entries(each).map(([q, v]) => [q, v[(v.length === all ? out.length : i) % v.length]]));
		const side = hand || swap && i % 2 === 0 ? -1 : 1, mid = ways > 1 ? k - (ways - 1) / 2 : i - (n - 1) / 2;
		const [x, y, z] = own["from"] ?? (one["from"] ?? m.gun).map((v, a) => v + i * walk[a]), away = own["away"] ?? one["away"], yaw = own["yaw"] ?? one["yaw"];
		const f = {
			...one,
			...Object.fromEntries(Object.entries(grow).map(([q, v]) => [q, (one[q] ?? 0) + i * v])),
			...own,
			from: own["from"] ? [
				x + mid * row,
				y,
				z
			] : [
				side * (x + mid * row),
				y,
				z
			],
			...away ? { away: own["away"] ?? [
				side * away[0],
				away[1],
				away[2]
			] } : {},
			...own["yaw"] !== void 0 ? { yaw: yaw + mid * fan } : fan || turn || yaw !== void 0 ? { yaw: side * ((yaw ?? 0) + i * (turn ?? 0) + mid * fan) } : {},
			...out.length === all - 1 ? last : void 0
		};
		const angles = Object.fromEntries([
			"yaw",
			"pitch",
			"nose"
		].filter((q) => f[q] !== void 0).map((q) => [q, f[q] * DEG]));
		out.push({
			...f["over"] === void 0 ? {} : { over: f["over"] },
			at: (f["at"] ?? start) + i * gap,
			from: f["from"],
			...f["away"] ? { away: f["away"] } : {},
			...angles,
			...f["place"] ? { place: f["place"] } : {},
			shot: bulletOf(m, word, f, minor)
		});
	}
	return out;
}
const roundsOf = (m, list, start) => list.flatMap(({ shot, ...o }) => volleyOf(m, shot, o, start));
const blowOf = (b, base, fells = "always") => {
	const { arc, ...rest } = over(base, b), many = rest["hits"] > 1 && fells !== "never" && fells !== "late";
	return {
		...rest,
		arc: arc * DEG,
		...many ? {
			fells: "never",
			end: {
				...rest["end"],
				fells
			}
		} : fells === "always" ? {} : { fells }
	};
};
const FIELD$1 = [
	"mine",
	"fog",
	"pool"
];
const closed = (list) => list.map(({ shot, ...q }) => {
	const share = {
		...SUPER_HIT,
		fells: FIELD$1.includes(shot.kind) ? "never" : "must"
	};
	return {
		...q,
		shot: shot.child ? {
			...shot,
			child: {
				...shot.child,
				...share
			}
		} : {
			...shot,
			...share
		}
	};
});
const assistOf = (m, { fire, shot, blow, with: led, act, draw, twin, from, ...c }, start) => {
	const spawns = roundsOf(m, fire ?? [], start), opens = c["style"] === "rush" && fire ? Math.max(...spawns.map((s) => s.at)) + SYSTEM.assist.lower : 0;
	return (twin ? [[
		-from[0],
		from[1],
		from[2]
	], from] : [from]).map((at) => ({
		...turned$1(c),
		from: at,
		act: poseOf(act),
		...draw ? { draw: poseOf(draw) } : {},
		...opens ? { opens } : {},
		...led ? { with: led.map((k) => idOf(m.id, k)) } : {},
		...fire ? { spawns } : {},
		...shot ? { shot: roundOf(m, shot) } : {},
		...blow ? { blow: blowOf(blow, BLOW) } : {}
	}));
};
const leapOf$1 = ({ rise, up, hold = 0, fall, gather = fall, along: [off, top, down], toward = "enemy", gap, bounce, blow, ...o }) => {
	const high = rise * SYSTEM.body.height, start = up + hold + 1;
	const far = up * (off + top) / 2 + hold * top + (gather * top + (down - top) * (gather + 1) / 2) + (fall - gather) * down;
	return {
		start,
		total: start + 2 + SYSTEM.landing.overheat,
		...over({ use: {
			for: "enter",
			at: [0, Math.round(far + (gap ?? SYSTEM.dive.gap))],
			weight: 1
		} }, o),
		without: o["without"],
		glide: {
			from: 1,
			to: up,
			speed: off,
			toward,
			lift: 2 * high / up
		},
		dive: {
			from: start,
			over: top,
			speed: down,
			sink: high / (fall - (gather - 1) / 2),
			gather,
			...gap === void 0 ? {} : { gap },
			...bounce === void 0 ? {} : { bounce }
		},
		blow: {
			...LEAP_BLOW,
			...blow
		}
	};
};
function actionOf(m, { _tag, ...written }, name, slot, feed) {
	const own = _tag === "pounce" ? leapOf$1(written) : written, group = slot.split(".")[0], fires = _tag in BULLET;
	const [shot, { start, total, ...deed }] = pick(own, fires ? FIRED : /* @__PURE__ */ new Set());
	const { ammo, glide, dive, arc, blow, assist, fire = [], fore, side, back, barrier, mode, feed: from, ...rest } = over(SLOT[group], WORD[_tag], {
		...deed,
		without: own["without"]
	});
	const spawns = [...fires ? volleyOf(m, _tag, {
		...group === "fork" ? FORK_BULLET : {},
		...shot,
		without: own["without"]
	}, start, false) : [], ...roundsOf(m, fire, start)];
	const lever = Object.fromEntries(Object.entries({
		fore,
		side,
		back
	}).filter(([, v]) => v).map(([k, v]) => [k, actionOf(m, v, `${name}.${k}`, `${slot}.${k}`)]));
	const [label, help = ""] = m.said[name], crown = slot === "super", charging = dive || glide?.toward === "enemy";
	return {
		id: idOf(m.id, name),
		label,
		help,
		green: charging ? "keep" : "turn",
		...rest,
		start,
		total,
		...ammo ? { ammo: {
			mode: slot === "main" ? "each" : "all",
			...ammo,
			...ammo.regain ? { regain: Object.fromEntries(Object.entries(ammo.regain).map(([k, n]) => [m.keyOf(k), n])) } : {}
		} } : {},
		...from ? { feed: idOf(m.id, from) } : !ammo && feed ? { feed } : {},
		...glide ? { glide: turned$1(glide) } : {},
		...dive ? { dive: {
			over: dive.speed,
			gather: 1,
			...dive
		} } : {},
		...arc === void 0 ? {} : { arc: arc * DEG },
		...mode ? { mode: swapped(mode, [
			"set",
			"wind",
			"release"
		], (v) => formOf(m, v)) } : {},
		...barrier ? { barrier: {
			...barrier,
			...barrier.split ? { split: roundOf(m, barrier.split) } : {}
		} } : {},
		...blow ? { blow: crown ? blowOf({
			...blow,
			...SUPER_HIT
		}, {
			...BLOW,
			start
		}, "must") : blowOf(blow, {
			...BLOW,
			start
		}) } : {},
		...assist ? { assist: assistOf(m, assist, start) } : {},
		...spawns.length ? { spawns: crown ? closed(spawns) : spawns } : {},
		...Object.keys(lever).length ? { lever } : {}
	};
}
const pathOf = ({ way, spot = [
	0,
	NEAR,
	0
], leave, exit, by = leave, speed, via = [], spin }) => {
	const [turn, out, up] = spot;
	const glide = speed === void 0 ? [] : [[
		9,
		turn,
		out - 9 * speed,
		up
	], [
		24,
		turn,
		out - 14 * speed,
		up
	]];
	return {
		way,
		keys: [
			[0, ...spot],
			...glide,
			...via,
			...exit ? [[by, ...exit]] : []
		].sort((a, b) => a[0] - b[0]),
		...spin ? { spin } : {}
	};
};
const stageOf$1 = (m, { way, spot, exit, by, speed, via, spin, fire, ...s }, base, fells) => {
	const blow = blowOf(s, base, fells);
	return {
		...blow,
		...way ? { path: pathOf({
			way,
			spot,
			exit,
			by,
			speed,
			via,
			spin,
			leave: blow.leave ?? blow.active
		}) } : {},
		...fire ? { spawns: roundsOf(m, fire, 0) } : {}
	};
};
const per = (total, hits = 1) => Math.ceil(total / hits * 100 - 1e-6) / 100;
function stagesOf(m, type, rows, auto, name) {
	const end = rows.length - 1, mids = Math.max(1, end - 1), close = end ? type["last"] : over(type["last"], type["only"]);
	let left = STRING_TOTAL.down;
	return rows.map((s, i) => {
		const last = i === end, mid = i > 0 && !last, part = (last ? void 0 : mid ? type["mid"] : type["first"]) ?? close, base = over(STANDING_STAGE, s["way"] && !last ? MOVING_STAGE : part);
		if (name === "super") return stageOf$1(m, s, {
			...base,
			...SUPER_HIT
		}, last ? "must" : "never");
		const down = mid ? Math.min(part.down, STRING_TOTAL.middle.down / mids) : last && i ? Math.max(STRING_TOTAL.lastDownAtLeast, left) : part.down, corr = mid ? Math.min(part.corr, STRING_TOTAL.middle.corr / mids) : part.corr;
		const hits = s["hits"] ?? base["hits"], made = stageOf$1(m, s, auto ? base : {
			...base,
			down: per(down, hits),
			corr: per(corr, hits)
		}, last ? void 0 : STRINGS.has(name) && !i ? "late" : "never");
		left -= made.down * ((made.hits ?? 1) - 1) + (made.end?.down ?? made.down);
		return made;
	});
}
function swingOf(m, { _tag, stages, ...own }, name) {
	const type = STAGES_OF[_tag], [label, help] = m.said[name];
	const rows = stages.flatMap(({ times = 1, ...s }) => Array.from({ length: times }, () => s));
	const { bend, around: [aside, fade], stretch = m.kind.stretch[name] ?? 0, track = Math.min(stretch, m.kind.track[name] ?? stretch), ...o } = over(RUN_IN, { speed: m.kind.speed[name] ?? m.kind.speed["n"] }, type.swing, name === "super" ? { green: SLOT.super.green } : void 0, own);
	const made = stagesOf(m, type, rows, o["auto"] === true, name);
	const { start, path } = made[0], [at, , far] = path?.keys[0] ?? [];
	const [strike, coast] = path?.way === "through" && at === 0 ? [far, start + .5] : [o["hold"], start / 2 + 1];
	return {
		id: idOf(m.id, name),
		label,
		...help ? { help } : {},
		...o,
		stretch,
		track,
		strike,
		coast,
		pace: Math.max(STAGE_SPEED.atLeast, STAGE_SPEED.timesDash * m.dash(name)),
		bend: bend * DEG,
		around: [aside * DEG, fade],
		stages: made
	};
}
const moveOf = (m, o, name, slot) => o["stages"] ? swingOf(m, o, name) : actionOf(m, o, name, slot);
const once = (o = {}) => o["stages"] ? o["stages"].reduce((n, { times = 1 }) => n + times, 0) === 1 : o["_tag"] === "pounce" || o["blow"] !== void 0;
const linked = (own, kind) => {
	const pairs = (rows) => new Set(rows.flatMap(([from, , to]) => to.map((k) => `${from} ${k}`)));
	const whole = (from, when) => own.some(([f, w, to, form]) => f === from && w === when && form === void 0 && to.includes("melee"));
	const shared = [...ROUTES_FOR_ALL, ...ROUTES_BY_KIND[kind]].map(([from, when, to]) => [
		from,
		when,
		to.filter((k) => k !== "b" || !whole(from, when))
	]), common = pairs(shared), told = pairs(own), always = pairs(own.filter(([, , , form]) => form === void 0));
	const less = ([from, when, to, ...form], but) => [
		from,
		when,
		to.filter((k) => !but.has(`${from} ${k}`)),
		...form
	];
	const shut = ([from, when, to, ...form]) => [
		from,
		when,
		to.filter((k) => !common.has(`${from} ${k}`) || SWINGS.includes(k) && common.has(`${from} melee`)),
		...form
	];
	return [...shared.map((r) => less(r, r[1] === "last" ? always : told)), ...own.map((r) => r[1] === "never" ? shut(r) : r)].filter(([, , to]) => to.length);
};
function machine(id, rules, s, { _tag: _w, moves: said, modes: called, morph: craft, ...text }) {
	const { _tag: _r, kind, lock = KIND[kind].lock, gun, legs, cpu, modes, main, sub, spShot, spMelee, chargeShot, chargeMelee, super: last, counterBack, counterShot, morph, routes = [], branches, ...rest } = rules;
	const arms = {
		main,
		sub,
		spShot,
		spMelee
	};
	const formed = (slot, told) => {
		const list = shapesOf(told), names = Object.keys(list).map((form) => form === "base" ? slot : `${slot}.${form}`);
		return Object.values(list).map((o, i) => actionOf(m, o, names[i], slot, i ? idOf(id, names[0]) : void 0));
	};
	const forks = {
		...s.branches,
		...branches
	};
	const keyOf = (name) => {
		const b = forks[name];
		if (b) return `${b["to"].stages ? "melee" : keyOf(b["from"]?.[0] ?? FROM[0]).split(".")[0]}.${name}`;
		return STRINGS.has(name) ? `melee.${name}` : name;
	};
	const m = {
		id,
		gun: [...gun],
		said,
		forms: Object.keys(modes),
		kind: KIND[kind],
		keyOf,
		dash: (name) => name === "fly" ? morph.burst : legs.dash
	}, made = (o, name, slot = name) => actionOf(m, o, name, slot);
	const branch = ([name, { to, also = [], ...row }]) => {
		const move = moveOf(m, to, name, "fork");
		return [row, ...also.map((q) => ({
			...row,
			...q
		}))].map(({ from = FROM, ...q }) => ({
			from: from.map(keyOf),
			...swapped(q, ["mode"], (v) => formOf(m, v)),
			to: move
		}));
	};
	const flown = ({ main: a, sub: b, spShot: c, spMelee: d, turn, ...own }) => {
		const arms = Object.fromEntries(Object.entries({
			main: a,
			sub: b,
			spShot: c,
			spMelee: d
		}).filter(([, o]) => o).map(([k, o]) => [k, made(o, `fly.${k}`, "fly")]));
		return {
			name: craft,
			...own,
			turn: turn * DEG,
			arms: {
				...arms,
				...s.fly ? { melee: moveOf(m, s.fly, "fly", "fly") } : {}
			}
		};
	};
	const table = linked(routes, kind).map(([from, when, to, form]) => [
		keyOf(from),
		when,
		to.map(keyOf),
		...form === void 0 ? [] : [formOf(m, form)]
	]);
	const blows = [
		...Object.entries({
			f: s.f,
			b: s.b,
			d: s.d,
			fly: s.fly,
			counter: counterBack
		}),
		...Object.entries(forks).map(([k, b]) => [k, b["to"]]),
		...Object.entries(arms).flatMap(([k, told]) => Object.values(shapesOf(told)).flatMap((o) => [[k, o], ...LEVERS.map((way) => [`${k}.${way}`, o[way]])]))
	].flatMap(([k, o]) => once(o) ? [k] : []);
	const lone = [...new Set(blows)].flatMap((k) => {
		const key = keyOf(k), known = (to) => table.some(([from, when, list, form]) => form === void 0 && when !== "last" && (from === key || from === trunk(key)) && list.includes(to)) || Object.values(forks).some((b) => b["press"] === to && [b, ...b["also"] ?? []].some((q) => q["from"]?.includes(k)));
		const barred = routes.flatMap(([from, when, to]) => when === "never" && [k, trunk(key)].includes(from) ? to.map(keyOf) : []), open = SWINGS.map(keyOf).filter((q) => !barred.includes(q));
		const to = ROUTE_AFTER_ONE_HIT[1].filter((q) => !known(q)).flatMap((q) => q === "melee" && open.length < SWINGS.length ? open : [q]);
		return to.length ? [[
			key,
			ROUTE_AFTER_ONE_HIT[0],
			to
		]] : [];
	});
	const { range, ...style } = cpu, { crawler = false, ...feet } = legs;
	const shapes = Object.entries(modes).map(([k, { legs: own, ...q }]) => ({
		name: called[k],
		...q,
		...own ? { legs: paced(own) } : {}
	}));
	return {
		id,
		kind,
		lock,
		...rest,
		...text,
		character: {
			...text.character,
			range,
			style
		},
		dashes: shapes[0].dashes,
		modes: shapes,
		legs: paced(feet),
		crawler,
		routes: [...table, ...lone],
		branches: Object.entries(forks).flatMap(branch),
		actions: {
			...Object.fromEntries(SHAPED.map((slot) => [slot, formed(slot, arms[slot])])),
			chargeShot: made(chargeShot, "chargeShot"),
			...chargeMelee ? { chargeMelee: made(chargeMelee, "chargeMelee") } : {},
			super: moveOf(m, last, "super", "super")
		},
		melee: {
			n: swingOf(m, s.n, "n"),
			f: swingOf(m, s.f, "f"),
			s: swingOf(m, s.s, "s"),
			b: moveOf(m, s.b, "b", "b"),
			d: swingOf(m, s.d, "d")
		},
		...morph ? { morph: flown(morph) } : {},
		...counterBack ? { counterBack: made(counterBack, "counterBack", "counter") } : {},
		...counterShot ? { counterShot: made(counterShot, "counterShot", "counter") } : {}
	};
}
// src/tuning/machines/vocabulary.ts
const word = (name) => (o) => ({
	_tag: name,
	...o
});
const rules = (o) => ({
	_tag: "rules",
	...o
});
const strings = (o) => ({
	_tag: "strings",
	...o
});
const words = (o) => ({
	_tag: "words",
	...o
});
const beam$1 = word("beam");
const bolt = word("bolt");
const lance = word("lance");
const ray$1 = word("ray");
const shell = word("shell");
const tracer = word("tracer");
const needle = word("needle");
const spear = word("spear");
const missile = word("missile");
const torpedo = word("torpedo");
const lob = word("lob");
const mine = word("mine");
const hook = word("hook");
const boomerang = word("boomerang");
const fin = word("fin");
const wall = word("wall");
const laser = word("laser");
const wave = word("wave");
const pulse = word("pulse");
const buoy = word("buoy");
const lamp = word("lamp");
const skim$1 = word("skim");
const pool = word("pool");
const fog = word("fog");
const drone = word("drone");
const barnacle = word("barnacle");
const boat = word("boat");
const star = word("star");
const net = word("net");
const call = word("call");
const slide = word("slide");
const shift = word("shift");
const guard = word("guard");
const ram = word("ram");
const plunge$1 = word("plunge");
const pounce = word("pounce");
const chain = word("chain");
const thrust = word("thrust");
const circle = word("circle");
const smash = word("smash");
const through = word("through");
const flurry = word("flurry");
const launch$1 = word("launch");
const pass$1 = word("pass");
const combo = word("combo");
const dive = word("dive");
// src/tuning/machines/ballast/index.ts
const ballast = machine("ballast", rules({
	cost: 1500,
	kind: "allround",
	hp: 560,
	lock: 180,
	gun: [
		2.6,
		11,
		9.6
	],
	charge: {
		shot: 110,
		melee: 110
	},
	legs: {
		dash: 2.1,
		cruise: 1.96,
		fade: 22,
		veer: 1.2,
		halt: .03,
		stride: .72,
		snap: .85,
		light: .08,
		float: 0,
		ride: .8,
		steer: .5,
		low: .7,
		walk: .4,
		turn: 3.6
	},
	cpu: {
		range: [68, 136],
		melee: .26,
		high: .24,
		hop: .4,
		fly: .3
	},
	modes: {
		base: {
			speed: .97,
			dashes: 6
		},
		aft: {
			speed: .99,
			dashes: 6,
			legs: {
				dash: 3,
				cruise: 1.9,
				fade: 15,
				veer: 2.4,
				halt: .25,
				stride: 1,
				snap: .9,
				light: .22,
				float: .6,
				ride: .9,
				steer: 1,
				turn: 4.4
			}
		},
		light: {
			speed: 1.13,
			dashes: 8,
			legs: {
				dash: 3.7,
				cruise: 1.95,
				fade: 8,
				veer: 4.2,
				halt: 0,
				stride: 1.02,
				snap: 1.2,
				light: .95,
				float: .62,
				ride: .7,
				steer: 1.9,
				turn: 6.6
			}
		}
	},
	main: {
		base: tracer({
			start: 9,
			total: 27,
			dmg: 15,
			ammo: {
				max: 60,
				reload: 330,
				mode: "all",
				regain: { spShot: 60 }
			},
			use: {
				for: "poke",
				at: [16, 178],
				weight: 5
			},
			loop: {
				from: 9,
				to: 14,
				least: 3,
				swap: true
			},
			arc: 115
		}),
		aft: tracer({
			start: 9,
			total: 26,
			dmg: 14,
			speed: 6.8,
			home: .55,
			life: 34,
			use: {
				for: "poke",
				at: [16, 208],
				weight: 5
			},
			loop: {
				from: 9,
				to: 13,
				least: 3,
				swap: true
			},
			arc: 100
		}),
		light: tracer({
			start: 8,
			total: 24,
			dmg: 11,
			life: 24,
			down: .34,
			flinch: .25,
			use: {
				for: "poke",
				at: [16, 154],
				weight: 3.5
			},
			face: "keep",
			kick: .07,
			loop: {
				from: 8,
				to: 12,
				least: 3,
				swap: true
			}
		})
	},
	sub: { base: tracer({
		start: 12,
		total: 48,
		dmg: 17,
		n: 7,
		gap: 3,
		ammo: {
			max: 2,
			reload: 360
		},
		home: .3,
		life: 26,
		corr: .06,
		down: .5,
		twin: true,
		yaw: -30,
		flinch: .5,
		step: { yaw: 5 },
		use: {
			for: "poke",
			at: [24, 154],
			weight: 3.8
		},
		slip: "skid"
	}) },
	spShot: shift({
		start: 7,
		total: 20,
		use: {
			for: "power",
			at: [0, 400],
			weight: .34
		},
		mode: { toggle: true },
		back: lob({
			start: 13,
			total: 40,
			dmg: 40,
			n: 4,
			ammo: {
				max: 1,
				reload: 720
			},
			speed: 4.8,
			home: .4,
			radius: 2,
			life: 110,
			down: 1.1,
			hit: "stagger",
			blast: 8,
			fan: 7,
			row: -1.4,
			from: [
				0,
				9,
				3
			],
			leave: {
				shot: "drone",
				look: "lob",
				radius: 2.4,
				hp: 60,
				life: 720,
				speed: 0,
				home: 0,
				relay: ["spShot", "spMelee"],
				child: {
					shot: "lob",
					kind: "shot",
					dmg: 48,
					speed: 5.2,
					home: 1.1,
					radius: 2.2,
					life: 100,
					corr: .12,
					down: 1.4
				}
			},
			each: { at: [13, 16] },
			use: {
				for: "poke",
				at: [20, 110],
				weight: 2
			},
			mode: {
				set: "light",
				frames: 720
			}
		})
	}),
	spMelee: ram({
		start: 20,
		total: 60,
		ammo: {
			max: 1,
			reload: 420
		},
		weapon: "special",
		cost: 600,
		use: {
			for: "enter",
			at: [20, 110],
			weight: 2.4
		},
		slip: "skid",
		armor: {
			from: 3,
			to: 48
		},
		glide: {
			from: 14,
			to: 48,
			speed: 3.2,
			toward: "enemy",
			lift: 0,
			bend: 2
		},
		blow: {
			active: 28,
			reach: 13.5,
			corr: .3,
			down: 3,
			hit: "knock",
			launch: [2.2, 1],
			dmg: 92,
			arc: 70
		}
	}),
	chargeShot: lob({
		start: 12,
		total: 44,
		dmg: 90,
		speed: 5.8,
		home: .34,
		radius: 2.2,
		life: 44,
		corr: .35,
		down: 3,
		from: [
			3,
			14,
			6
		],
		kind: "shot",
		blast: 8,
		use: {
			for: "punish",
			at: [14, 166],
			weight: 3.4
		}
	}),
	super: lob({
		start: 26,
		total: 92,
		dmg: 78,
		n: 4,
		gap: 9,
		speed: 5.4,
		radius: 4,
		life: 60,
		corr: .12,
		hit: "stagger",
		over: 112,
		kind: "shot",
		blast: 13,
		each: { from: [
			[
				0,
				0,
				0
			],
			[
				7,
				0,
				4
			],
			[
				-7,
				0,
				4
			],
			[
				0,
				0,
				0
			]
		] },
		last: {
			hit: "hard",
			dmg: 120
		},
		use: {
			for: "punish",
			at: [16, 180],
			weight: 1.5
		},
		armor: {
			from: 1,
			to: 40
		},
		noDash: true
	}),
	morph: {
		speed: 2.14,
		burst: 3.2,
		climb: .72,
		dive: 1,
		cost: 650,
		drain: 17,
		slide: 18,
		turn: 2.4,
		main: tracer({
			start: 6,
			total: 20,
			dmg: 11,
			home: .42,
			twin: true,
			from: [
				2.7,
				5.6,
				5
			],
			nose: 45,
			use: {
				for: "poke",
				at: [30, 166],
				weight: 5
			},
			loop: {
				from: 6,
				to: 11,
				least: 2
			},
			feed: "main"
		})
	},
	routes: [
		[
			"sub",
			"fire",
			["morph"]
		],
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"fire",
			["morph"]
		],
		[
			"chargeShot",
			"fire",
			["main", "spShot"]
		],
		[
			"chargeShot",
			"never",
			["spMelee"]
		]
	],
	branches: { shot: {
		press: "main",
		to: lob({
			start: 11,
			total: 44,
			dmg: 102,
			speed: 4.8,
			from: [
				0,
				11,
				6
			],
			kind: "shot",
			blast: 7
		})
	} }
}), strings({
	n: chain({
		stretch: 76,
		hold: 11.5,
		stages: [
			{
				start: 13,
				dmg: 62
			},
			{
				way: "around",
				start: 14,
				via: [[
					-7,
					74,
					20,
					2
				]],
				spot: [
					140,
					8,
					1
				],
				leave: 8,
				exit: [
					176,
					21,
					4
				],
				dmg: 50,
				reach: 15.5,
				arc: 110,
				launch: [.2, .6],
				stop: 5
			},
			{
				way: "around",
				start: 15,
				via: [[
					-8,
					104,
					21,
					8.5
				]],
				spot: [
					34,
					8,
					2
				],
				exit: [
					-24,
					22,
					2
				],
				by: 14,
				total: 46,
				dmg: 78,
				reach: 15.5,
				arc: 110,
				launch: [1.1, 1.4],
				stop: 9
			}
		]
	}),
	f: thrust({
		stretch: 90,
		stages: [{
			way: "around",
			start: 13,
			spot: [
				0,
				8,
				0
			],
			exit: [
				122,
				27,
				5
			],
			by: 16,
			total: 44,
			dmg: 81,
			reach: 15.5
		}]
	}),
	s: circle({
		stretch: 64,
		stages: [
			{
				start: 14,
				dmg: 54,
				reach: 15.5,
				arc: 110
			},
			{
				way: "around",
				start: 13,
				via: [[
					-6,
					62,
					18,
					4
				]],
				spot: [
					112,
					8,
					2
				],
				leave: 8,
				exit: [
					152,
					19,
					8.5
				],
				dmg: 46,
				reach: 15.5,
				arc: 110,
				launch: [.1, 1],
				stop: 5
			},
			{
				way: "drop",
				start: 17,
				via: [[
					-9,
					222,
					16,
					29
				]],
				spot: [
					252,
					8,
					4
				],
				exit: [
					262,
					10,
					-6.5
				],
				by: 8,
				total: 46,
				dmg: 70,
				reach: 15.5,
				hit: "bounce",
				launch: [.6, -1.6],
				stop: 10
			}
		]
	}),
	b: pounce({
		rise: 2.8,
		up: 14,
		hold: 2,
		fall: 9,
		along: [
			.6,
			2.4,
			2.4
		],
		gap: 10,
		blow: {
			reach: 14.5,
			dmg: 80
		}
	}),
	d: through({
		stretch: 108,
		stages: [{
			way: "through",
			start: 16,
			spot: [
				0,
				8,
				0
			],
			exit: [
				0,
				-36,
				2
			],
			by: 14,
			dmg: 73,
			reach: 15.5
		}]
	}),
	fly: plunge$1({
		start: 8,
		total: 52,
		use: {
			for: "enter",
			at: [0, 40],
			weight: 1.4
		},
		dive: {
			from: 8,
			speed: 2.2,
			sink: 5,
			gather: 12
		},
		blow: {
			total: 40,
			reach: 16,
			down: 2,
			launch: [1.2, -1],
			dmg: 84
		}
	}),
	branches: { lift: {
		press: "melee",
		lever: "back",
		from: ["n"],
		to: launch$1({ stages: [{
			way: "rise",
			start: 12,
			via: [[
				-5,
				0,
				16,
				0
			]],
			spot: [
				0,
				8,
				3
			],
			exit: [
				0,
				10,
				28
			],
			by: 12,
			dmg: 64,
			reach: 15.5
		}] })
	} }
}), words({
	name: "BALLAST",
	kana: "バラスト",
	role: "連射・重心変え",
	creed: "重い船ほど、まっすぐ沈まない",
	modes: {
		base: "前積み",
		aft: "後ろ積み",
		light: "空船"
	},
	morph: "砲台船",
	character: {
		plan: "二丁の連射銃を撃ち続け、重りの置き場所で、沈む速さ、銃、足のどれを取るかを選ぶ",
		gait: "重りの場所で足が変わる。前では重く沈み、後ろでは踏ん張り、捨てると全機でいちばん速く昇る",
		strong: [
			"連射は3発でよろけ、撃ちながらどこへでも動ける",
			"重りを前へ積むと速く落ち、着地までの隙が短い",
			"重りを捨てると足が速くなり、落ちた重りは後から敵へ飛ぶ"
		],
		weak: [
			"撃ち切ると弾が長く戻らず、早く戻すには足が止まる",
			"前積みは速く沈むぶん、高い所から攻められない",
			"1発の威力が全機でいちばん軽く、重い一発に撃ち負ける"
		],
		beats: [
			"harpoon",
			"bollard",
			"fid",
			"foghorn"
		],
		fears: [
			"capstan",
			"sextant",
			"halyard",
			"fresnel",
			"semaphore"
		],
		partner: "連射でよろけた相手に、重い一発を合わせること",
		unique: "4つの重りを前、後ろ、投げ捨てで動かす。前は速く沈み、後ろは銃の反動を押さえ、捨てると軽くなる",
		assist: "呼ばない。二丁で撃ち続ける"
	},
	moves: {
		main: ["二丁連射", "押しているあいだ、走りながら撃ち続ける。3発でよろける。積み替えか投げ荷で、弾が全部戻る"],
		"main.aft": ["据え撃ち", "後ろ積みのとき。反動が消え、速く正確に撃ち続ける"],
		"main.light": ["空撃ち", "空船のとき。どの向きへも撃てるが軽く、反動で後ろへ流れる"],
		sub: ["閉じ撃ち", "足を止め、左右の外側から正面へ弾の壁を閉じていく。横へ逃げる相手を捕まえる"],
		spShot: ["積み替え", "重りを前と後ろで動かす。前は落ちるのが速くなり、後ろは銃が強くなる。空船のあいだは重りを呼び戻す"],
		"spShot.back": ["投げ荷", "4つの重りをまとめて投げ捨てる。12秒だけ身軽になる。重りは地面に残り、積み替えか錘引きを出すと敵へ飛ぶ"],
		spMelee: ["錘引き", "重りを敵へ放り、引かれる勢いで突っ込む。撃たれても止まらず、当たれば吹き飛ばす"],
		chargeShot: ["鉛玉", "重りを1つ振りかぶって投げつける。連射で止めた相手へつながる"],
		super: ["総投錨", "覚醒中の一度きり。4つの重りが巨大な錘になって頭上から落ちる"],
		"fly.main": ["舳先連射", "変形中。二丁をそろえて舳先の向きへ撃ち続ける"],
		fly: ["錨落とし", "変形中。重りを抱えて真下へ落ち、まわりを弾き飛ばす"],
		n: ["振り子打ち", "重りに引かれて敵の裏まで回り、振り子のように戻りながら打つ"],
		f: ["錘突き", "突いた重りの勢いで、横へ流れる"],
		s: ["振り回し", "重りを振って回り込み、高く振り上げて叩き落とす"],
		b: ["底荷落とし", "跳び上がって一瞬止まり、重りを足元へ束ねて一気に落ちる"],
		d: ["流し錘"],
		lift: ["吊り上げ", "重りを振り上げ、敵と一緒に真上へ昇る"],
		shot: ["鉛詰め", "重りを腹へ押し込んで撃ち抜く。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/bollard/index.ts
const bollard = machine("bollard", rules({
	cost: 2e3,
	kind: "artillery",
	hp: 660,
	lock: 255,
	gun: [
		-5,
		17,
		-1
	],
	charge: {
		shot: 110,
		melee: 110
	},
	legs: {
		dash: 2.6,
		cruise: 2.05,
		fade: 28,
		veer: 1.6,
		halt: 0,
		stride: .85,
		snap: .85,
		light: .3,
		float: .3,
		ride: .5,
		steer: .5,
		low: .7,
		walk: .36,
		turn: 3.4,
		crawler: true
	},
	cpu: {
		range: [140, 214],
		melee: .1,
		high: .12,
		hop: .2
	},
	modes: { base: {
		speed: 1,
		dashes: 6
	} },
	main: { base: bolt({
		start: 17,
		total: 38,
		dmg: 48,
		n: 2,
		gap: 4,
		ammo: {
			max: 8,
			reload: 48,
			mode: "hand"
		},
		speed: 5.5,
		home: .34,
		life: 110,
		corr: .18,
		down: 1.1,
		swap: true,
		from: [
			5,
			15,
			6
		],
		use: {
			for: "poke",
			at: [24, 255],
			weight: 8.8
		},
		arc: 80
	}) },
	sub: { base: missile({
		start: 14,
		total: 50,
		dmg: 35,
		n: 6,
		gap: 3,
		ammo: {
			max: 1,
			reload: 450
		},
		radius: 1,
		life: 200,
		phases: [
			{ for: 54 },
			{
				for: 22,
				home: 20,
				speed: .7,
				seek: true
			},
			{
				home: 1.1,
				speed: 5.5
			}
		],
		swap: true,
		yaw: -18,
		pitch: 26,
		from: [
			5,
			17,
			-1
		],
		step: {
			yaw: -7,
			pitch: 5
		},
		use: {
			for: "poke",
			at: [60, 255],
			weight: 6.4
		}
	}) },
	spShot: laser({
		start: 46,
		total: 126,
		dmg: 23,
		ammo: {
			max: 1,
			reload: 900
		},
		radius: 10,
		life: 64,
		down: .36,
		home: .06,
		from: [
			0,
			15,
			14
		],
		ground: true,
		armor: {
			from: 1,
			to: 46
		},
		use: {
			for: "punish",
			at: [70, 300],
			weight: 3
		},
		side: lob({
			start: 20,
			total: 56,
			dmg: 80,
			n: 3,
			gap: 5,
			ammo: {
				max: 1,
				reload: 600
			},
			down: 2,
			fan: 7,
			row: 3,
			from: [
				0,
				18,
				0
			],
			blast: 12,
			use: {
				for: "poke",
				at: [70, 224],
				weight: .91
			},
			slip: "skid"
		}),
		back: mine({
			start: 11,
			total: 48,
			dmg: 64,
			n: 3,
			gap: 1,
			ammo: {
				max: 1,
				reload: 480
			},
			speed: 0,
			radius: 0,
			life: 3,
			look: "lob",
			blast: 13,
			each: { from: [
				[
					0,
					4,
					9
				],
				[
					-8,
					4,
					-4
				],
				[
					8,
					4,
					-4
				]
			] },
			use: {
				for: "ward",
				at: [0, 22],
				weight: 2.6
			},
			slip: "skid",
			face: "snap"
		})
	}),
	spMelee: wall({
		start: 12,
		total: 32,
		ammo: {
			max: 1,
			reload: 1200
		},
		hp: 200,
		life: 420,
		cling: "owner",
		use: {
			for: "ward",
			at: [50, 212],
			weight: .8
		},
		back: wall({
			start: 12,
			total: 32,
			hp: 200,
			life: 420,
			cling: "ally",
			use: {
				for: "cover",
				at: [0, 400],
				weight: 2
			},
			face: "keep"
		})
	}),
	chargeShot: lance({
		start: 18,
		total: 50,
		dmg: 60,
		speed: 11.5,
		home: 0,
		radius: 1,
		life: 50,
		corr: .2,
		down: 2.5,
		hit: "knock",
		twin: true,
		from: [
			5,
			15,
			6
		],
		use: {
			for: "punish",
			at: [80, 286],
			weight: 3
		}
	}),
	super: bolt({
		start: 34,
		total: 130,
		dmg: 54,
		n: 10,
		gap: 4,
		speed: 6.6,
		radius: 1.8,
		life: 110,
		corr: .08,
		each: {
			from: [
				[
					-5,
					15,
					5
				],
				[
					5,
					16,
					5
				],
				[
					-5,
					17,
					5
				],
				[
					5,
					15,
					5
				],
				[
					-5,
					16,
					5
				],
				[
					5,
					17,
					5
				]
			],
			yaw: [
				-6,
				-3,
				0,
				3,
				6
			]
		},
		armor: {
			from: 1,
			to: 34
		},
		noDash: true,
		fire: [{
			shot: "missile",
			dmg: 37,
			n: 8,
			gap: 3,
			at: 40,
			swap: true,
			yaw: -14,
			from: [
				5,
				17,
				-1
			],
			pitch: 34,
			step: { yaw: -6 }
		}]
	}),
	routes: [
		[
			"sub",
			"never",
			["main"]
		],
		[
			"spMelee",
			"never",
			["main"]
		],
		[
			"spShot",
			"never",
			["sub", "spMelee"]
		]
	],
	branches: {
		brace: {
			from: ["spMelee"],
			press: "main",
			when: "fire",
			to: bolt({
				start: 13,
				total: 46,
				dmg: 70,
				n: 2,
				gap: 6,
				speed: 7.4,
				home: .3,
				radius: 1.5,
				life: 110,
				corr: .2,
				down: 1.9,
				hit: "stagger",
				swap: true,
				from: [
					5,
					15,
					6
				],
				use: {
					for: "poke",
					at: [40, 255],
					weight: 3
				}
			})
		},
		shot: {
			press: "main",
			to: bolt({
				start: 12,
				total: 45,
				dmg: 58,
				n: 2,
				gap: 3,
				speed: 5.5,
				corr: .1,
				down: 1,
				hit: "stagger",
				swap: true,
				from: [
					5,
					15,
					6
				],
				last: {
					down: 5,
					hit: "hard"
				}
			})
		}
	}
}), strings({
	n: chain({
		hold: 11.5,
		stages: [{
			way: "back",
			start: 15,
			spot: [
				0,
				8,
				0
			],
			exit: [
				0,
				38,
				9
			],
			by: 18,
			total: 48,
			dmg: 90,
			reach: 15.5
		}]
	}),
	f: thrust({ stages: [{
		way: "carry",
		start: 13,
		spot: [
			0,
			7,
			0
		],
		exit: [
			0,
			-19,
			0
		],
		by: 16,
		total: 48,
		dmg: 92,
		reach: 15.5,
		launch: [1.1, 1.8]
	}] }),
	s: circle({
		bend: 4.6,
		stages: [{
			way: "around",
			start: 15,
			spot: [
				36,
				8,
				0
			],
			exit: [
				112,
				31,
				2
			],
			by: 16,
			total: 48,
			dmg: 84,
			reach: 16,
			arc: 130
		}]
	}),
	b: smash({
		speed: 2.2,
		stages: [{
			way: "drop",
			start: 17,
			via: [[
				-8,
				0,
				14,
				17
			]],
			spot: [
				0,
				8,
				3
			],
			exit: [
				0,
				22,
				-9
			],
			by: 12,
			total: 44,
			dmg: 86,
			reach: 15.5,
			stop: 10
		}]
	}),
	d: through({
		hold: 11.5,
		stages: [{
			way: "through",
			start: 15,
			spot: [
				0,
				7,
				0
			],
			exit: [
				0,
				-36,
				0
			],
			by: 14,
			total: 44,
			dmg: 84,
			reach: 15.5
		}]
	})
}), words({
	name: "BOLLARD",
	kana: "ボラード",
	role: "射撃・地走",
	creed: "動かないことが、いちばん遠くまで届く",
	modes: { base: "通常" },
	character: {
		plan: "防材をまとって撃たれた弾を受けながら、誰よりも遠くから着地を撃ち抜く",
		gait: "地面を滑って長く走る。離しても速さが落ちず、撃ちながら動き続ける",
		strong: [
			"赤ロックが全機でいちばん長い",
			"地上を走るあいだは着地をしなくてよい",
			"機体より太い照射で、着地する場所ごと焼き払える"
		],
		weak: [
			"落ちる手が一つもない。飛んだら着地を必ず見られる",
			"空での動きが遅い",
			"懐に入られると足元臼砲しかない"
		],
		beats: [
			"outrigger",
			"kedge",
			"capstan"
		],
		fears: ["ballast", "davit"],
		partner: "前へ出て、敵の目を引きつけること",
		unique: "地走機。防材をまとうと、射撃を200まで受け止めながら撃ち合える。相方にも貸せる",
		assist: "呼ばない。自分が相方を後ろから撃って助ける側"
	},
	moves: {
		main: ["連装砲", "重い実弾を2発。撃ち切ったら、もう一度押すと走りながら装填する。砲が横を向かないので射角は狭い"],
		sub: ["回遊ミサイル", "6発がゆっくり敵へ泳ぎ、一度止まって狙い直してから、速く突っ込む。1度目をステップでかわされても、もう一度追う"],
		spShot: ["係留照射", "地面に降りて足を据え、機体より太い照射を撃つ。撃ち始めるまでは撃たれても怯まない"],
		"spShot.side": ["潮待ち臼砲", "山なりの3発。相手の着地点をふさぐ"],
		"spShot.back": ["足元臼砲", "足元へ撃ち込み、近づいた相手を吹き飛ばす"],
		spMelee: ["防材", "鋼板を4枚まわりに浮かべ、7秒のあいだ連れて動く。どの向きの射撃も200まで受け止める。主射を続けると支え撃ちになる"],
		"spMelee.back": ["貸し防材", "相方のまわりに鋼板を4枚浮かべる。どれだけ離れていても届く"],
		chargeShot: ["揃え撃ち", "左右の砲を同時に撃つ。曲がらないが、全機でいちばん速く届く"],
		super: ["全砲開放", "覚醒中の一度きり。全門の一斉射"],
		n: ["砲身打ち", "殴った反動で、後ろへ30mほど滑る"],
		f: ["体当たり", "敵を押したまま滑っていく"],
		s: ["砲身払い", "横へ滑りながら、2本の砲身で払う"],
		b: ["踏みつけ"],
		d: ["轢き", "敵を跳ね飛ばして、走り抜ける"],
		brace: ["支え撃ち", "まとった防材に砲を据え、重い弾を2発撃つ。主射の弾は減らない"],
		shot: ["砲口押し当て", "両方の砲を押し当てて撃つ。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/capstan/index.ts
const capstan = machine("capstan", rules({
	cost: 3e3,
	kind: "gunner",
	hp: 790,
	gun: [
		3.6,
		12,
		12
	],
	charge: {
		shot: 105,
		melee: 110
	},
	legs: {
		dash: 2.2,
		cruise: 2.7,
		fade: 36,
		veer: 1.2,
		halt: .02,
		stride: 1,
		snap: .9,
		light: .38,
		float: .3,
		ride: .8,
		steer: .5,
		low: .65,
		walk: .42,
		turn: 3.4
	},
	cpu: {
		range: [108, 184],
		melee: .2,
		high: .32,
		hop: .46,
		fly: .58
	},
	modes: {
		base: {
			speed: .98,
			dashes: 8
		},
		one: {
			speed: .98,
			dashes: 8
		},
		two: {
			speed: .98,
			dashes: 8
		},
		three: {
			speed: .98,
			dashes: 8
		},
		reverse: {
			speed: 1.1,
			dashes: 9,
			legs: {
				dash: 3.4,
				cruise: 2.45,
				fade: 20,
				veer: 1.7,
				turn: 4.6
			}
		}
	},
	main: {
		base: lance({
			start: 15,
			total: 38,
			dmg: 90,
			ammo: {
				max: 4,
				reload: 240,
				regain: { sub: 1 }
			},
			speed: 8.4,
			use: {
				for: "poke",
				at: [24, 225],
				weight: 2.4
			},
			kick: .12,
			arc: 85
		}),
		one: lance({
			start: 16,
			total: 40,
			dmg: 114,
			radius: 1.5,
			down: 2.5,
			use: {
				for: "poke",
				at: [24, 225],
				weight: 5
			},
			kick: .3,
			mode: { set: "base" },
			arc: 85
		}),
		two: lance({
			start: 17,
			total: 43,
			dmg: 138,
			speed: 9.6,
			home: .38,
			radius: 1.8,
			corr: .35,
			down: 3,
			hit: "knock",
			use: {
				for: "poke",
				at: [24, 225],
				weight: 5
			},
			kick: .5,
			mode: { set: "base" },
			arc: 85
		}),
		three: lance({
			start: 18,
			total: 47,
			dmg: 166,
			speed: 10.2,
			home: .36,
			radius: 2.2,
			corr: .4,
			down: 4,
			hit: "knock",
			use: {
				for: "poke",
				at: [24, 225],
				weight: 5
			},
			kick: .8,
			mode: { set: "base" },
			arc: 85
		}),
		reverse: lance({
			start: 12,
			total: 29,
			dmg: 90,
			speed: 8.8,
			home: .46,
			use: {
				for: "poke",
				at: [24, 225],
				weight: 2.9
			},
			arc: 110
		})
	},
	sub: { base: ram({
		start: 15,
		total: 36,
		weapon: "special",
		cost: 600,
		mode: { wind: "three" },
		use: {
			for: "power",
			at: [44, 400],
			weight: 1.4
		},
		face: "keep",
		blow: {
			start: 8,
			active: 8,
			total: 36,
			reach: 16,
			down: 2,
			hit: "knock",
			launch: [2, .8],
			dmg: 66
		},
		back: ram({
			start: 10,
			total: 44,
			weapon: "special",
			cost: 500,
			use: {
				for: "ward",
				at: [0, 21],
				weight: 3
			},
			slip: "skid",
			face: "follow",
			barrier: {
				from: 2,
				to: 24,
				around: true
			},
			blow: {
				active: 14,
				total: 44,
				reach: 19,
				down: 2,
				hit: "hard",
				launch: [1.4, 1.5],
				dmg: 72
			}
		})
	}) },
	spShot: hook({
		start: 13,
		total: 40,
		dmg: 48,
		ammo: {
			max: 1,
			reload: 480
		},
		speed: 6,
		home: .9,
		radius: 1.4,
		down: .8,
		from: [
			-3,
			12,
			5
		],
		slow: 300,
		use: {
			for: "poke",
			at: [20, 170],
			weight: 3.9
		},
		side: lob({
			start: 14,
			total: 40,
			dmg: 44,
			ammo: {
				max: 2,
				reload: 540,
				mode: "each"
			},
			look: "hook",
			speed: 4.8,
			home: .3,
			radius: 2.2,
			life: 110,
			corr: .15,
			down: 1,
			hit: "stagger",
			blast: 8,
			from: [
				-3,
				13,
				5
			],
			leave: {
				shot: "drone",
				look: "hook",
				radius: 2.4,
				hp: 70,
				life: 900,
				speed: 0,
				home: 0,
				relay: [
					"sub",
					"sub.back",
					"fly.sub"
				],
				child: {
					shot: "hook",
					dmg: 60,
					speed: 6.4,
					home: 1.5,
					radius: 1.8,
					life: 70,
					corr: .2,
					down: 1.2,
					hit: "pull"
				}
			},
			use: {
				for: "setup",
				at: [30, 230],
				weight: 2.4
			}
		})
	}),
	spMelee: shift({
		start: 7,
		total: 22,
		cost: 500,
		mode: {
			release: "reverse",
			frames: 210
		},
		use: {
			for: "power",
			at: [0, 206],
			weight: 2
		}
	}),
	chargeShot: lance({
		start: 16,
		total: 54,
		dmg: 122,
		speed: 10.4,
		home: .16,
		radius: 1.4,
		corr: .35,
		down: 3,
		hit: "knock",
		pierce: true,
		use: {
			for: "punish",
			at: [50, 242],
			weight: 9.6
		}
	}),
	super: lance({
		start: 30,
		total: 132,
		dmg: 70,
		n: 8,
		gap: 9,
		home: .5,
		corr: .08,
		last: {
			corr: .1,
			hit: "hard",
			speed: 9.4,
			radius: 2.2,
			dmg: 140,
			home: .4
		},
		slip: "plant",
		armor: {
			from: 1,
			to: 30
		},
		noDash: true
	}),
	morph: {
		speed: 2.95,
		burst: 4.2,
		climb: .8,
		dive: 1.2,
		cost: 680,
		drain: 17,
		slide: 20,
		turn: 1.8,
		main: lance({
			start: 11,
			total: 34,
			dmg: 96,
			speed: 8.8,
			from: [
				0,
				2.6,
				12.3
			],
			nose: 12,
			use: {
				for: "poke",
				at: [40, 230],
				weight: 4
			},
			kick: .2,
			feed: "main"
		}),
		sub: shift({
			start: 14,
			total: 30,
			cost: 300,
			mode: { wind: "three" },
			use: {
				for: "power",
				at: [60, 400],
				weight: 2
			},
			pace: .88
		})
	},
	routes: [
		[
			"sub",
			"fire",
			["sub", "morph"]
		],
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"fire",
			["melee", "morph"]
		],
		[
			"chargeShot",
			"fire",
			["main"]
		],
		[
			"melee",
			"hit",
			["spMelee"]
		]
	],
	branches: { shot: {
		press: "main",
		to: lance({
			start: 12,
			total: 46,
			dmg: 124,
			speed: 8.8,
			from: [
				3,
				11,
				9
			],
			kick: 3
		})
	} }
}), strings({
	n: chain({
		stretch: 86,
		stages: [{
			way: "carry",
			start: 13,
			spot: [
				0,
				8,
				0
			],
			exit: [
				0,
				-20,
				0
			],
			by: 16,
			total: 46,
			dmg: 96,
			reach: 16,
			launch: [1.2, 1.7]
		}]
	}),
	f: thrust({
		stretch: 102,
		early: .3,
		ramp: 34,
		speed: 3.6,
		hold: 13.5,
		stages: [{
			start: 13,
			dmg: 36,
			lunge: 2.1,
			hit: "stun",
			launch: [0, 0],
			grip: {
				how: "drag",
				at: [
					0,
					1,
					9
				]
			}
		}, {
			way: "carry",
			start: 17,
			via: [
				[
					-12,
					16,
					8.4,
					0
				],
				[
					-8,
					54,
					9.6,
					0
				],
				[
					-4,
					61,
					15.6,
					0
				]
			],
			spot: [
				50,
				21,
				0
			],
			exit: [
				0,
				3,
				0
			],
			by: 8,
			total: 48,
			dmg: 68,
			reach: 17,
			hit: "hard",
			launch: [2.4, 1.6],
			stop: 9
		}]
	}),
	s: circle({
		bend: 4,
		hold: 13.5,
		stages: [{
			way: "around",
			start: 14,
			spot: [
				44,
				8,
				0
			],
			exit: [
				176,
				23,
				0
			],
			by: 16,
			total: 46,
			dmg: 90,
			reach: 16.5,
			arc: 130
		}]
	}),
	b: smash({
		hold: 13.5,
		stages: [{
			way: "drop",
			start: 15,
			via: [[
				-7,
				0,
				16,
				18
			]],
			spot: [
				0,
				8,
				3
			],
			exit: [
				0,
				10,
				-8
			],
			by: 7,
			total: 44,
			dmg: 82,
			reach: 15.5
		}]
	}),
	d: through({
		stretch: 126,
		stages: [{
			way: "through",
			start: 15,
			spot: [
				0,
				8,
				0
			],
			exit: [
				0,
				-36,
				2
			],
			by: 14,
			dmg: 94,
			reach: 16
		}]
	}),
	fly: dive({
		stretch: 120,
		speed: 4.1,
		bend: 2,
		stages: [{
			way: "through",
			start: 12,
			spot: [
				0,
				9,
				1
			],
			exit: [
				0,
				-44,
				4
			],
			by: 14,
			dmg: 98,
			reach: 16
		}]
	}),
	branches: { lift: {
		press: "melee",
		lever: "back",
		to: launch$1({ stages: [{
			way: "back",
			start: 10,
			via: [[
				-5,
				0,
				17,
				0
			]],
			spot: [
				0,
				9,
				1
			],
			exit: [
				0,
				24,
				12
			],
			by: 13,
			dmg: 70,
			reach: 16
		}] })
	} }
}), words({
	name: "CAPSTAN",
	kana: "キャプスタン",
	role: "重射撃・巻き上げ",
	creed: "回した数だけ、重いものが動く",
	modes: {
		base: "緩み",
		one: "一巻き",
		two: "二巻き",
		three: "三巻き",
		reverse: "逆巻き"
	},
	morph: "砲艦",
	character: {
		plan: "隙を見て巻胴を巻き、重くした一発で着地を撃つ。巻いた分をほどけば、速くなって攻められる",
		gait: "走り出しは重いが、走り続けると全機でいちばん速い。曲がるには大きく回る",
		strong: [
			"巻いた数だけ、次の主射が重く、太く、速くなる",
			"巻いた分をほどくと足が速くなり、反動も消える",
			"変形して飛んでいるあいだにも巻ける"
		],
		weak: [
			"巻いているあいだは無防備で、撃てば緩みに戻る",
			"巻いていない主射は平凡",
			"重い一発ほど、反動で後ろへ下がる"
		],
		beats: ["ballast", "kedge"],
		fears: [
			"fresnel",
			"skipjack",
			"bollard"
		],
		partner: "巻くための数秒を、敵の目を引いて作ること",
		unique: "巻胴を3回まで巻く。巻いた分は、次の一発の重さにも、速く動く時間にも換えられる",
		assist: "呼ばない。巻く時間を相方に頼る"
	},
	moves: {
		main: ["巻き砲", "足を止めない一発。巻胴を巻いてから撃つと重くなる"],
		"main.one": ["一巻き砲", "一巻きのとき。太く速い一発。撃つと緩む"],
		"main.two": ["二巻き砲", "二巻きのとき。当たれば吹き飛ばす。撃つと緩む"],
		"main.three": ["三巻き砲", "三巻きのとき。いちばん重い一発。反動で大きく下がり、撃つと緩む"],
		"main.reverse": ["ほどき砲", "逆巻きのとき。反動が消え、出が速くなる"],
		sub: ["巻き込み", "巻胴を1回巻く。3回まで溜まり、次の主射が重くなる。巻くたびに弾が1発戻り、まわりの敵は腰の板で払う"],
		"sub.back": ["板払い", "腰の4枚の板を一回りさせ、弾を弾きながら、まわりの敵を遠くへ飛ばす"],
		spShot: ["絡め綱", "重りの付いた綱を投げて絡める。当たった相手は5秒のあいだ足が鈍る"],
		"spShot.side": ["打ち錨", "錨を打ち込んで地面に残す。巻胴を巻くか板払いを出すと敵へ飛び、当たった相手を手元へ引き寄せる"],
		spMelee: ["逆巻き", "巻胴を一気にほどく。1巻きにつき3.5秒のあいだ速くなり、主射の反動が消える"],
		chargeShot: ["芯抜き", "二人まとめて貫く長い一発。巻胴は緩まない"],
		super: ["総巻き戻し", "覚醒中の一度きり。巻胴を一気に逆回転させ、重い弾を8発撃ち込む"],
		"fly.main": ["舳先砲", "変形中。舳先の向いた先へ撃つ。向きを合わせないと当たらない。巻胴は緩まない"],
		"fly.sub": ["空巻き", "変形中。飛びながら巻胴を1回巻く"],
		fly: ["舳先当て"],
		n: ["押し板", "腰の板を当てたまま、敵を押していく"],
		f: ["巻き投げ", "板に引っかけ、半回りして後ろへ投げ飛ばす"],
		s: ["回し板", "板を振りながら、敵の後ろまで回り込む"],
		b: ["板落とし"],
		d: ["巻き抜け"],
		lift: ["巻き上げ", "板を引っかけて真上へ巻き上げる"],
		shot: ["砲口当て", "大砲を押し当てて撃ち、反動で後ろへ下がる。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/cutwater/index.ts
const cutwater = machine("cutwater", rules({
	cost: 2500,
	kind: "melee",
	hp: 680,
	lock: 134,
	gun: [
		-3,
		12,
		6
	],
	charge: {
		shot: 80,
		melee: 100
	},
	legs: {
		dash: 4.5,
		cruise: 2,
		fade: 21,
		veer: 1.4,
		halt: .03,
		stride: .8,
		snap: 1.25,
		light: .5,
		float: .15,
		ride: 1.5,
		steer: .6,
		low: .6,
		walk: .46,
		turn: 4.6
	},
	cpu: {
		range: [34, 72],
		melee: .95,
		high: .2,
		hop: .55
	},
	modes: { base: {
		speed: 1,
		dashes: 7
	} },
	main: { base: shell({
		start: 15,
		total: 34,
		dmg: 72,
		ammo: {
			max: 5,
			reload: 150,
			regain: { block: 1 }
		},
		radius: 1.3,
		life: 70,
		down: 1.7,
		hit: "stagger",
		use: {
			for: "poke",
			at: [18, 130],
			weight: 4
		}
	}) },
	sub: { base: hook({
		start: 13,
		total: 46,
		dmg: 29,
		ammo: {
			max: 1,
			reload: 260
		},
		life: 22,
		corr: .1,
		hit: "pull",
		weapon: "special",
		use: {
			for: "poke",
			at: [20, 80],
			weight: 4.4
		}
	}) },
	spShot: wall({
		start: 18,
		total: 46,
		dmg: 76,
		ammo: {
			max: 1,
			reload: 600
		},
		look: "surf",
		radius: 13,
		tall: 15,
		run: 2.6,
		life: 78,
		without: ["until"],
		hp: 170,
		corr: .3,
		down: 2,
		hit: "knock",
		from: [
			0,
			0,
			8
		],
		use: {
			for: "enter",
			at: [20, 150],
			weight: 2.6
		},
		side: call({
			start: 8,
			total: 34,
			ammo: {
				max: 1,
				reload: 440
			},
			use: {
				for: "enter",
				at: [30, 130],
				weight: 2.6
			},
			assist: {
				unit: "harpoon",
				style: "rush",
				draw: "harpoon.main.a",
				act: "harpoon.f",
				from: [
					9,
					0,
					6
				],
				hp: 70,
				stay: 110,
				speed: 4,
				approach: 17,
				bend: 2.4,
				fire: [{
					shot: "spear",
					dmg: 32,
					n: 2,
					gap: 9,
					at: 12,
					corr: .12,
					down: .8,
					from: [
						-3,
						13,
						6
					]
				}],
				blow: {
					start: 9,
					active: 5,
					total: 40,
					reach: 20,
					down: 1.7,
					hit: "stun",
					launch: [.5, .1],
					dmg: 54,
					arc: 34
				}
			}
		}),
		back: boomerang({
			start: 17,
			total: 48,
			dmg: 54,
			ammo: {
				max: 1,
				reload: 540
			},
			from: [
				3,
				13,
				5
			],
			use: {
				for: "poke",
				at: [40, 130],
				weight: 1.1
			}
		})
	}),
	spMelee: guard({
		start: 8,
		total: 44,
		ammo: {
			max: 2,
			reload: 420,
			mode: "each"
		},
		use: {
			for: "enter",
			at: [34, 105],
			weight: 1.9
		},
		face: "snap",
		barrier: {
			from: 6,
			to: 34,
			split: {
				shot: "surf",
				dmg: 44
			}
		},
		glide: {
			from: 4,
			to: 34,
			speed: 3.5,
			toward: "enemy",
			lift: 0,
			bend: 2.4
		},
		without: ["slip"],
		side: guard({
			start: 6,
			total: 34,
			cost: 800,
			use: {
				for: "ward",
				at: [20, 90],
				weight: 4.7
			},
			face: "follow",
			barrier: {
				from: 4,
				to: 24,
				split: {
					shot: "surf",
					dmg: 44
				}
			},
			glide: {
				from: 3,
				to: 24,
				speed: 3.4,
				toward: "lever",
				lift: 0
			},
			without: ["slip"]
		})
	}),
	chargeShot: shell({
		start: 13,
		total: 46,
		dmg: 26,
		n: 5,
		home: .12,
		life: 26,
		corr: .12,
		down: .4,
		hit: "stagger",
		fan: 4.5,
		row: .675,
		from: [
			0,
			12,
			6
		],
		use: {
			for: "ward",
			at: [12, 60],
			weight: .4
		},
		slip: "drift",
		face: "snap"
	}),
	chargeMelee: ram({
		start: 30,
		total: 66,
		green: "turn",
		use: {
			for: "punish",
			at: [20, 62],
			weight: .94
		},
		slip: "brake",
		armor: {
			from: 2,
			to: 34
		},
		glide: {
			from: 8,
			to: 32,
			speed: 2.7,
			toward: "enemy",
			lift: 0,
			bend: 2
		},
		blow: {
			active: 6,
			corr: .4,
			down: 5,
			hit: "hard",
			launch: [2.6, .7],
			dmg: 145,
			arc: 95
		}
	}),
	super: flurry({
		brace: 12,
		stretch: 190,
		track: 170,
		early: 3,
		ramp: 8,
		speed: 5.2,
		bend: 4,
		armor: true,
		noDash: true,
		stages: [
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					-20,
					22,
					1
				]],
				spot: [
					26,
					8,
					0
				],
				leave: 7,
				exit: [
					34,
					14,
					0
				],
				total: 56,
				dmg: 44,
				corr: .04,
				reach: 16.5,
				arc: 115,
				stop: 7,
				launch: [4.2, .6]
			},
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					8,
					26,
					2
				]],
				spot: [
					-28,
					8,
					0
				],
				leave: 7,
				exit: [
					-36,
					14,
					0
				],
				dmg: 44,
				corr: .04,
				reach: 16.5,
				arc: 115,
				stop: 7,
				launch: [4.2, .6]
			},
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					-8,
					26,
					2
				]],
				spot: [
					28,
					8,
					0
				],
				leave: 7,
				exit: [
					36,
					14,
					0
				],
				dmg: 46,
				corr: .04,
				reach: 16.5,
				arc: 115,
				stop: 7,
				launch: [4.2, .6]
			},
			{
				way: "rise",
				start: 13,
				via: [[
					-6,
					0,
					24,
					0
				]],
				spot: [
					0,
					8,
					1
				],
				leave: 9,
				exit: [
					0,
					14,
					4
				],
				dmg: 50,
				corr: .04,
				reach: 16.5,
				hit: "knock",
				launch: [3, 1.8],
				pin: 70,
				stop: 8
			},
			{
				way: "around",
				start: 28,
				via: [[
					-17,
					60,
					26,
					0
				], [
					-9,
					150,
					30,
					0
				]],
				spot: [
					180,
					9,
					0
				],
				leave: 14,
				exit: [
					180,
					11,
					0
				],
				total: 66,
				dmg: 140,
				reach: 17.5,
				arc: 120,
				launch: [2.8, .9],
				stop: 16
			}
		]
	}),
	routes: [
		[
			"spShot.side",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"start",
			["melee", "step"]
		],
		[
			"chargeMelee",
			"start",
			["step"]
		],
		[
			"melee",
			"hit",
			["sub"]
		],
		[
			"sub",
			"never",
			["main", "spShot"]
		],
		[
			"spMelee",
			"never",
			["spShot"]
		],
		[
			"chargeShot",
			"never",
			["sub"]
		]
	],
	branches: { shot: {
		from: [
			"n",
			"s",
			"reel"
		],
		press: "main",
		to: shell({
			start: 9,
			total: 42,
			dmg: 106
		})
	} }
}), strings({
	n: chain({
		early: 1,
		ramp: 14,
		speed: 3.4,
		bend: 4,
		stages: [
			{
				start: 10,
				dmg: 60,
				reach: 15.5
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					46,
					22,
					0
				]],
				spot: [
					36,
					8,
					0
				],
				leave: 6,
				exit: [
					20,
					10,
					0
				],
				dmg: 42,
				launch: [2.2, 0],
				stop: 5
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					-34,
					22,
					1
				]],
				spot: [
					-36,
					8,
					0
				],
				leave: 6,
				exit: [
					-20,
					10,
					0
				],
				dmg: 42,
				launch: [2.2, 0],
				stop: 5
			},
			{
				way: "rise",
				start: 9,
				via: [[
					-4,
					-10,
					14,
					0
				]],
				spot: [
					0,
					8,
					1
				],
				leave: 9,
				exit: [
					0,
					11,
					32
				],
				dmg: 46,
				launch: [.7, 2.1],
				stop: 6
			},
			{
				way: "drop",
				start: 13,
				via: [[
					-7,
					0,
					16,
					22
				]],
				spot: [
					0,
					8,
					3
				],
				exit: [
					0,
					7.5,
					-8
				],
				by: 8,
				total: 48,
				dmg: 92,
				hit: "bounce",
				launch: [1.2, -1.6],
				reach: 16.5
			}
		]
	}),
	f: thrust({
		early: 1,
		ramp: 14,
		speed: 3.7,
		hold: 13.5,
		stages: [
			{
				start: 8,
				dmg: 34,
				reach: 17.5,
				arc: 36,
				lunge: 2.4
			},
			{
				way: "carry",
				start: 7,
				spot: [
					0,
					8,
					0
				],
				active: 13,
				leave: 14,
				exit: [
					0,
					-48,
					0
				],
				hits: 4,
				every: 4,
				dmg: 13,
				hit: "stun",
				launch: [0, 0],
				stop: 2,
				grip: {
					how: "skewer",
					at: [
						0,
						1,
						8
					]
				}
			},
			{
				way: "carry",
				start: 8,
				spot: [
					0,
					-62,
					0
				],
				exit: [
					0,
					2,
					0
				],
				by: 8,
				total: 48,
				dmg: 88,
				reach: 17.5,
				hit: "hard",
				launch: [2.8, 1.1]
			}
		]
	}),
	s: circle({
		early: 1,
		ramp: 14,
		speed: 3.3,
		bend: 6,
		hold: 13.5,
		stages: [
			{
				start: 10,
				dmg: 58,
				reach: 15.5,
				arc: 115
			},
			{
				way: "around",
				start: 10,
				via: [[
					-5,
					45,
					24,
					0
				]],
				spot: [
					80,
					8,
					0
				],
				leave: 6,
				exit: [
					112,
					22,
					0
				],
				dmg: 42,
				arc: 115,
				launch: [1.2, 0],
				stop: 5
			},
			{
				way: "around",
				start: 10,
				via: [[
					-5,
					145,
					24,
					1
				]],
				spot: [
					178,
					8,
					0
				],
				leave: 6,
				exit: [
					208,
					22,
					0
				],
				dmg: 42,
				arc: 115,
				launch: [1.2, 0],
				stop: 5
			},
			{
				way: "around",
				start: 10,
				via: [[
					-5,
					242,
					24,
					1
				]],
				spot: [
					274,
					8,
					0
				],
				leave: 6,
				exit: [
					300,
					26,
					2
				],
				dmg: 44,
				arc: 115,
				launch: [1.2, 0],
				stop: 5
			},
			{
				way: "around",
				start: 14,
				via: [[
					-7,
					330,
					30,
					6.5
				]],
				spot: [
					375,
					8,
					0
				],
				exit: [
					410,
					13,
					0
				],
				by: 14,
				total: 46,
				dmg: 88,
				reach: 15.5,
				arc: 115
			}
		]
	}),
	b: pounce({
		rise: 3,
		up: 15,
		fall: 13,
		along: [
			1.4,
			3.6,
			3.6
		],
		gap: 13,
		blow: {
			reach: 16.5,
			dmg: 82,
			arc: 100
		}
	}),
	d: through({
		early: 1,
		ramp: 14,
		speed: 4,
		stages: [{
			way: "through",
			start: 13,
			spot: [
				0,
				8,
				0
			],
			leave: 8,
			exit: [
				0,
				-36,
				0
			],
			dmg: 54,
			reach: 15.5,
			stop: 3
		}, {
			way: "through",
			start: 13,
			via: [[
				-6,
				-22,
				-39,
				2
			]],
			spot: [
				-26,
				-8,
				0
			],
			exit: [
				-26,
				43,
				0
			],
			by: 14,
			total: 38,
			dmg: 72,
			reach: 15.5
		}]
	}),
	branches: {
		rush: {
			from: [
				"n",
				"s",
				"reel"
			],
			press: "melee",
			lever: "fore",
			to: flurry({ stages: [
				{
					way: "carry",
					start: 9,
					spot: [
						0,
						8,
						0
					],
					active: 23,
					leave: 24,
					exit: [
						0,
						-76,
						0
					],
					hits: 6,
					every: 4,
					dmg: 14,
					corr: .02,
					down: .02,
					hit: "stun",
					launch: [0, 0],
					stop: 2,
					grip: {
						how: "drag",
						at: [
							0,
							1,
							8
						]
					}
				},
				{
					way: "rise",
					start: 8,
					spot: [
						0,
						-84,
						0
					],
					leave: 10,
					exit: [
						0,
						10,
						35
					],
					dmg: 36,
					corr: .05,
					down: .1,
					launch: [.3, 2.5],
					stop: 6
				},
				{
					way: "over",
					start: 10,
					spot: [
						0,
						8,
						6
					],
					leave: 9,
					exit: [
						0,
						-25,
						32
					],
					dmg: 38,
					corr: .05,
					down: .1,
					launch: [0, 1.5],
					stop: 5
				},
				{
					way: "drop",
					start: 18,
					via: [[
						-9,
						0,
						-26,
						42
					]],
					spot: [
						0,
						-8,
						4
					],
					exit: [
						0,
						-7.5,
						-10
					],
					by: 10,
					dmg: 110,
					hit: "hard",
					launch: [2.2, -1.2],
					reach: 16.5,
					stop: 12
				}
			] })
		},
		lift: {
			from: [
				"n",
				"s",
				"reel"
			],
			press: "melee",
			lever: "back",
			to: launch$1({ stages: [{
				way: "rise",
				start: 11,
				via: [[
					-5,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					2
				],
				exit: [
					0,
					10,
					42
				],
				by: 13,
				dmg: 68,
				launch: [.3, 1.95],
				reach: 15.5
			}] })
		},
		pass: {
			from: [
				"n",
				"s",
				"reel"
			],
			press: "melee",
			lever: "side",
			to: pass$1({ stages: [{
				way: "through",
				start: 9,
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-46,
					2
				],
				by: 14,
				dmg: 74
			}] })
		},
		reel: {
			from: ["sub"],
			press: "melee",
			to: chain({
				stretch: 80,
				speed: 3,
				stages: [{
					start: 8,
					dmg: 60,
					reach: 15.5
				}, {
					way: "around",
					start: 11,
					via: [[
						-6,
						70,
						24,
						2
					]],
					spot: [
						40,
						8,
						0
					],
					exit: [
						20,
						10,
						0
					],
					by: 14,
					dmg: 76,
					reach: 16.5
				}]
			})
		}
	}
}), words({
	name: "CUTWATER",
	kana: "カットウォーター",
	role: "格闘・切り込み",
	creed: "舳先は波を割るためにある",
	modes: { base: "通常" },
	character: {
		plan: "走る波の後ろに付いて近づき、波切りで弾を割って入り、錨で引き寄せて逃がさない",
		gait: "出足が全機でいちばん強い。まっすぐ押し切るぶん、曲がると大回りになる",
		strong: [
			"正面の射撃を割りながら前へ出られる",
			"割った弾は左右へ走る波になり、横のもう一人に当たる",
			"引き錨が当たれば、離れた相手も格闘の間合いになる"
		],
		weak: [
			"弾を割れるのは正面だけ。横、後ろ、真上からの弾は通る",
			"割れる時間は短く、撃ち続ける連射は受けきれない",
			"掌砲が遅く短いので、撃ち合いには勝てない"
		],
		beats: ["halyard"],
		fears: ["harpoon", "kedge"],
		partner: "横から撃つ敵を引き受け、正面の一対一を作ること",
		unique: "弾を受け止めるのではなく割る。割れた弾は波になって左右へ走る",
		assist: "HARPOON に撃たせてから突かせる。痺れて止まった相手へ自分が入る"
	},
	moves: {
		main: ["掌砲", "短い射程の実弾。格闘へつながる。攻撃を防ぐたびに1発戻る"],
		sub: ["引き錨", "当たると目の前へ引き寄せる。格闘の途中からも出せる"],
		spShot: ["大波", "大剣で掬い上げた波を走らせる。弾を止めながら進むので、後ろから付いて行ける"],
		"spShot.side": ["ハープーン呼び出し", "銛を2本撃ってから、槍で突進させる。槍が当たると痺れる"],
		"spShot.back": ["竜骨投げ", "大剣を投げる。行きと戻りの両方に当たる"],
		spMelee: ["波切り", "正面の射撃を割りながら突進する。割った弾は左右へ走る波になる"],
		"spMelee.side": ["斜め波", "敵へ舳先を向けたまま横へ流れ、来た弾を割る"],
		chargeShot: ["両掌砲", "散る5発。ダッシュの勢いで滑り込み、よろけた敵を格闘へつなぐ"],
		chargeMelee: ["大断ち", "攻撃を受けても止まらない重い一撃"],
		super: ["全断", "覚醒中の一度きり。斬り飛ばした敵を3度追い越して斬り、浮かせて正面から断つ"],
		n: ["竜骨打ち", "大剣で左右から押し込み、跳び上がって一回転で叩き斬る"],
		f: ["舳先突き", "突き刺したまま押し運び、振り抜いて飛ばす"],
		s: ["払い", "敵のまわりを大きく一周しながら薙ぐ"],
		b: ["波落とし", "前へ跳び、大剣ごと一回転して斬り落とす"],
		d: ["通り波", "斬り抜けて、振り返りざまにもう一度薙ぐ"],
		rush: ["荒波", "刃を押し当てたまま地面を走り、打ち上げて頭上を越え、大剣で叩き落とす"],
		lift: ["潮柱", "真上へ高く打ち上げる"],
		pass: ["波抜け", "斬りながら敵の後ろへ抜ける。もう一人の敵から離れられる"],
		shot: ["零距離掌砲", "掌を当てて撃つ。すぐ終わる強制ダウン"],
		reel: ["錨たぐり", "引き寄せた敵へ踏み込んで斬る。ほかの派生へもつながる"]
	}
}));
// src/tuning/machines/davit/index.ts
const davit = machine("davit", rules({
	cost: 2500,
	kind: "duelist",
	hp: 660,
	lock: 156,
	gun: [
		6.5,
		16,
		5
	],
	charge: {
		shot: 95,
		melee: 100
	},
	legs: {
		dash: 3.5,
		cruise: 2.02,
		fade: 15,
		veer: 1.6,
		halt: .3,
		stride: .92,
		snap: .95,
		light: .44,
		float: .55,
		ride: 1.8,
		steer: .75,
		low: .72,
		walk: .46,
		turn: 4.6
	},
	cpu: {
		range: [44, 98],
		melee: .62,
		high: .24,
		hop: .36
	},
	modes: { base: {
		speed: 1,
		dashes: 8
	} },
	main: { base: shell({
		start: 13,
		total: 34,
		dmg: 66,
		ammo: {
			max: 3,
			reload: 145,
			regain: { melee: 1 }
		},
		look: "claw",
		speed: 5.6,
		home: .52,
		radius: 1.9,
		life: 40,
		down: 1.86,
		hit: "stagger",
		swap: true,
		use: {
			for: "poke",
			at: [16, 156],
			weight: 5
		}
	}) },
	sub: { base: missile({
		start: 15,
		total: 42,
		dmg: 46,
		ammo: {
			max: 1,
			reload: 380
		},
		look: "claw",
		speed: 3.6,
		home: .4,
		radius: 2.4,
		life: 120,
		until: "down",
		corr: .12,
		down: .9,
		hit: "stun",
		twin: true,
		yaw: -46,
		blast: 0,
		phases: [
			{ for: 16 },
			{
				for: 14,
				home: 20,
				speed: .4,
				seek: true
			},
			{
				home: 6,
				speed: 6.2
			}
		],
		use: {
			for: "poke",
			at: [24, 150],
			weight: 6
		}
	}) },
	spShot: drone({
		start: 14,
		total: 38,
		ammo: {
			max: 1,
			reload: 620
		},
		look: "claw",
		twin: true,
		speed: 4.2,
		seek: 26,
		delay: 30,
		shots: 2,
		every: 26,
		life: 150,
		until: "stun",
		radius: 1.9,
		child: {
			shot: "beam",
			dmg: 42,
			down: .7,
			corr: .14
		},
		use: {
			for: "poke",
			at: [30, 156],
			weight: 7
		},
		back: hook({
			start: 16,
			total: 50,
			dmg: 40,
			look: "claw",
			speed: 5.4,
			home: .7,
			radius: 2.8,
			life: 30,
			hit: "pull",
			from: [
				0,
				16,
				6
			],
			use: {
				for: "enter",
				at: [30, 130],
				weight: 3
			}
		})
	}),
	spMelee: ram({
		start: 14,
		total: 58,
		ammo: {
			max: 1,
			reload: 380
		},
		use: {
			for: "enter",
			at: [20, 104],
			weight: 4
		},
		slip: "skid",
		armor: {
			from: 4,
			to: 40
		},
		glide: {
			from: 9,
			to: 40,
			speed: 3.5,
			toward: "enemy",
			lift: 0,
			bend: 2
		},
		blow: {
			active: 27,
			reach: 14,
			corr: .3,
			down: 3,
			hit: "knock",
			launch: [1.6, 2],
			dmg: 96,
			arc: 80
		},
		side: ram({
			start: 13,
			total: 56,
			use: {
				for: "ward",
				at: [0, 20],
				weight: 3
			},
			glide: {
				from: 6,
				to: 34,
				speed: 1.9,
				toward: "lever",
				lift: 0
			},
			blow: {
				active: 21,
				reach: 22,
				arc: 180,
				corr: .1,
				down: .5,
				hit: "stagger",
				launch: [0, 0],
				dmg: 24,
				hits: 3,
				every: 7,
				end: {
					dmg: 48,
					down: 2,
					hit: "knock",
					launch: [2.6, 1.2]
				}
			}
		})
	}),
	chargeShot: beam$1({
		start: 18,
		total: 52,
		dmg: 38,
		n: 4,
		gap: 0,
		speed: 7.6,
		home: .36,
		radius: 1.5,
		down: .95,
		corr: .12,
		hit: "knock",
		each: { from: [
			[
				8,
				19,
				5
			],
			[
				-8,
				19,
				5
			],
			[
				4,
				10,
				7
			],
			[
				-4,
				10,
				7
			]
		] },
		use: {
			for: "punish",
			at: [30, 170],
			weight: 3
		}
	}),
	super: shell({
		start: 30,
		total: 128,
		dmg: 26,
		n: 14,
		gap: 5,
		look: "claw",
		speed: 5.6,
		home: 3,
		radius: 2.4,
		corr: .03,
		hit: "stagger",
		each: {
			from: [
				[
					9,
					16,
					2
				],
				[
					-9,
					16,
					2
				],
				[
					12,
					22,
					0
				],
				[
					-12,
					22,
					0
				],
				[
					6,
					27,
					-1
				],
				[
					-6,
					27,
					-1
				],
				[
					0,
					30,
					-2
				]
			],
			yaw: [
				16,
				-16,
				24,
				-24,
				10,
				-10,
				0
			],
			pitch: [
				0,
				0,
				6,
				6,
				16,
				16,
				22
			]
		},
		last: {
			dmg: 120,
			radius: 5,
			speed: 6.4,
			hit: "hard",
			from: [
				0,
				16,
				8
			],
			yaw: 0,
			pitch: 0
		},
		armor: {
			from: 1,
			to: 40
		},
		noDash: true
	}),
	routes: [
		[
			"spShot",
			"fire",
			["main", "melee"]
		],
		[
			"chargeShot",
			"fire",
			["melee"]
		],
		[
			"spMelee",
			"never",
			["spShot"]
		]
	],
	branches: { shot: {
		press: "main",
		to: beam$1({
			start: 12,
			total: 44,
			dmg: 54,
			n: 2,
			gap: 0,
			corr: .1,
			down: 2.5,
			twin: true,
			from: [
				6,
				14,
				7
			]
		})
	} }
}), strings({
	n: chain({
		hold: 12,
		stages: [
			{
				start: 11,
				dmg: 66
			},
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					52,
					26,
					3
				]],
				spot: [
					70,
					9,
					0
				],
				leave: 8,
				exit: [
					110,
					27,
					4
				],
				dmg: 46
			},
			{
				way: "through",
				start: 12,
				spot: [
					110,
					9,
					2
				],
				leave: 9,
				exit: [
					110,
					-28,
					5
				],
				dmg: 46
			},
			{
				way: "rise",
				start: 13,
				spot: [
					110,
					-8,
					0
				],
				leave: 8,
				exit: [
					110,
					-11,
					21
				],
				dmg: 48,
				launch: [0, 1.6]
			},
			{
				way: "drop",
				start: 14,
				spot: [
					110,
					-8,
					8
				],
				leave: 12,
				exit: [
					110,
					-13,
					-5
				],
				dmg: 80,
				hit: "bounce",
				launch: [1.2, -1.6],
				stop: 9
			}
		]
	}),
	f: thrust({ stages: [
		{
			start: 10,
			dmg: 56,
			lunge: 2.4
		},
		{
			way: "carry",
			start: 9,
			spot: [
				0,
				9,
				0
			],
			leave: 13,
			exit: [
				0,
				-34,
				0
			],
			dmg: 44,
			hit: "stun",
			launch: [0, 0],
			grip: {
				how: "drag",
				at: [
					0,
					1,
					7
				]
			}
		},
		{
			way: "carry",
			start: 8,
			spot: [
				0,
				-48,
				0
			],
			exit: [
				0,
				-3,
				0
			],
			by: 10,
			dmg: 74,
			launch: [3, 1],
			stop: 10
		}
	] }),
	s: circle({ stages: [
		{
			start: 13,
			dmg: 66,
			reach: 16.5,
			arc: 130
		},
		{
			way: "around",
			start: 12,
			spot: [
				-60,
				10,
				0
			],
			leave: 8,
			exit: [
				-120,
				27,
				0
			],
			dmg: 46,
			launch: [-.6, 0]
		},
		{
			way: "around",
			start: 12,
			spot: [
				-150,
				10,
				0
			],
			leave: 8,
			exit: [
				-210,
				27,
				0
			],
			dmg: 46
		},
		{
			way: "over",
			start: 13,
			spot: [
				-210,
				9,
				6
			],
			via: [[
				4,
				-210,
				-3,
				22
			]],
			leave: 9,
			exit: [
				-210,
				-28,
				18
			],
			dmg: 48
		},
		{
			way: "carry",
			start: 14,
			spot: [
				-210,
				-9,
				0
			],
			dmg: 80,
			launch: [2.6, 1.2],
			stop: 9
		}
	] }),
	b: pounce({
		rise: 3,
		up: 15,
		fall: 13,
		along: [
			1.4,
			3.4,
			3.4
		],
		gap: 14,
		blow: {
			reach: 17.5,
			dmg: 88,
			arc: 120
		}
	}),
	d: through({ stages: [{
		way: "through",
		start: 14,
		spot: [
			0,
			9,
			0
		],
		exit: [
			0,
			-47,
			0
		],
		by: 14,
		active: 5,
		total: 44,
		dmg: 78,
		reach: 16,
		arc: 80
	}] }),
	branches: {
		rush: {
			press: "melee",
			lever: "fore",
			to: flurry({
				hold: 12,
				stages: [
					{
						way: "through",
						start: 9,
						spot: [
							10,
							9,
							0
						],
						leave: 9,
						exit: [
							10,
							-29,
							6.5
						],
						dmg: 30
					},
					{
						way: "around",
						start: 9,
						spot: [
							-50,
							-9,
							1
						],
						leave: 8,
						exit: [
							-100,
							-30,
							13
						],
						dmg: 30
					},
					{
						way: "rise",
						start: 8,
						spot: [
							-120,
							-8,
							0
						],
						leave: 8,
						exit: [
							-120,
							-10,
							32
						],
						dmg: 36,
						corr: .05,
						down: .1,
						launch: [0, 2.8],
						stop: 6
					},
					{
						way: "over",
						start: 8,
						spot: [
							-120,
							-8,
							7
						],
						via: [[
							4,
							-120,
							4,
							24
						]],
						leave: 9,
						exit: [
							-120,
							28,
							22
						],
						dmg: 33,
						launch: [0, .6]
					},
					{
						way: "around",
						start: 9,
						spot: [
							-130,
							8,
							4
						],
						leave: 8,
						exit: [
							-200,
							28,
							22
						],
						dmg: 33,
						launch: [0, .4]
					},
					{
						way: "drop",
						start: 10,
						spot: [
							-210,
							7,
							8
						],
						leave: 12,
						exit: [
							-210,
							13,
							-21
						],
						dmg: 48,
						corr: .06,
						down: .2,
						hit: "bounce",
						launch: [.1, -3.6],
						stop: 8
					},
					{
						way: "carry",
						start: 14,
						spot: [
							-210,
							9,
							0
						],
						dmg: 82,
						launch: [3.2, 1],
						stop: 12
					}
				]
			})
		},
		lift: {
			press: "melee",
			lever: "back",
			to: launch$1({
				hold: 12,
				stages: [{
					way: "rise",
					start: 12,
					spot: [
						20,
						8,
						0
					],
					leave: 8,
					exit: [
						20,
						10,
						22
					],
					dmg: 68
				}]
			})
		},
		drag: {
			press: "melee",
			lever: "side",
			to: pass$1({ stages: [{
				way: "through",
				start: 13,
				via: [[
					-5,
					0,
					28,
					1
				]],
				spot: [
					0,
					9,
					0
				],
				exit: [
					0,
					-46,
					2
				],
				by: 14,
				dmg: 70
			}] })
		},
		slam: {
			press: "spMelee",
			to: combo({
				hold: 10,
				stages: [
					{
						way: "stay",
						start: 10,
						spot: [
							0,
							9,
							0
						],
						leave: 6,
						exit: [
							0,
							9,
							1
						],
						dmg: 24,
						hit: "stun",
						launch: [0, 0],
						stop: 5,
						grip: {
							how: "grab",
							at: [
								0,
								1,
								10
							]
						}
					},
					{
						way: "stay",
						spin: 2,
						start: 8,
						spot: [
							0,
							9,
							2
						],
						active: 36,
						leave: 36,
						exit: [
							0,
							9,
							7
						],
						total: 46,
						hits: 6,
						every: 6,
						dmg: 14,
						corr: .02,
						down: .02,
						reach: 18,
						arc: 180,
						hit: "stun",
						launch: [0, 0],
						stop: 0,
						grip: {
							how: "swing",
							at: [
								0,
								2,
								15
							]
						}
					},
					{
						way: "stay",
						spin: .75,
						start: 8,
						spot: [
							0,
							9,
							7
						],
						exit: [
							0,
							18,
							-9
						],
						by: 22,
						total: 58,
						dmg: 115,
						reach: 19,
						hit: "hard",
						launch: [4, 1.3],
						stop: 12
					}
				]
			})
		}
	}
}), words({
	name: "DAVIT",
	kana: "ダビット",
	role: "格闘・分離腕",
	creed: "降ろした腕は、獲物を抱えて戻る",
	modes: { base: "通常" },
	character: {
		plan: "背中の大きな腕を切り離して、横と背後から先に触らせ、止まった相手を4本の腕で殴り切る",
		gait: "重い体を長いダッシュで運ぶ。小回りは利かず、上昇も鈍いが、離すとすぐ踏みとどまる",
		strong: [
			"腕が飛んで回り込むので、死角から攻められる",
			"挟み取りで止めれば、離れた所から格闘が入る",
			"出し切った格闘の威力が高い"
		],
		weak: [
			"主射は3発だけで、撃ち合いが続かない",
			"小回りが利かず、横へ動く相手を追いにくい",
			"腕が戻るまで攻め手が減る"
		],
		beats: ["limpet", "bollard"],
		fears: ["kedge", "skipjack"],
		partner: "敵の足を止めて、腕が届く時間を作ること",
		unique: "背中の2本の腕が体から離れて飛び、つかみ、撃ち、また戻ってくる",
		assist: "呼ばない。離した腕が2機ぶん働く"
	},
	moves: {
		main: ["飛び拳", "背中の腕を片方ずつ撃ち出す。撃ち切っても、格闘を当てると1発戻る"],
		sub: ["挟み取り", "両方の腕が左右へ大きく開き、狙い直してから挟んで動きを止める"],
		spShot: ["離れ掌砲", "切り離した2本の腕が敵のまわりへ飛び、別々の向きから掌の砲を撃つ"],
		"spShot.back": ["手繰り", "腕を伸ばしてつかみ、目の前まで引き寄せる"],
		spMelee: ["四つ押し", "4本の腕を構えて突っ込む。撃たれても止まらず、当たった敵を高く跳ね上げる"],
		"spMelee.side": ["大車輪", "4本の腕を広げて回りながら、レバーの方向へ進む"],
		chargeShot: ["四掌砲", "4つの掌から同時に撃ち、敵の所で1点に集める"],
		super: ["千手降ろし", "覚醒中の一度きり。背中から次々と腕を降ろし、最後に特大の拳で叩き飛ばす"],
		n: ["渡り打ち 五段"],
		f: ["突っ張り 三段"],
		s: ["腕回し 五段"],
		b: ["抱え落とし"],
		d: ["抱え走り"],
		rush: ["渡り殴り", "殴っては反対側へ回り、下から突き上げ、空中で挟み、地面へ叩き落として押し切る。威力がいちばん高い"],
		lift: ["吊り上げ", "4本の腕で真上へ放り上げる"],
		drag: ["抱え抜け", "すれ違いざまに背中の腕で引っかけて抜ける"],
		slam: ["振り回し投げ", "4本の腕で足をつかみ、2回振り回して遠くへ投げ飛ばす。近づいた敵も巻き込むが、終わるまで動けない"],
		shot: ["掌撃ち", "上の腕で押さえて撃つ。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/fender/index.ts
const fender = machine("fender", rules({
	cost: 2e3,
	kind: "duelist",
	hp: 630,
	gun: [
		-4,
		11,
		4
	],
	charge: {
		shot: 90,
		melee: 100
	},
	legs: {
		dash: 4.1,
		cruise: 1.9,
		fade: 9,
		veer: 3.2,
		halt: .15,
		stride: .78,
		snap: 1.4,
		light: .96,
		float: .35,
		ride: 1.2,
		steer: 1,
		low: .85,
		walk: .48,
		turn: 6
	},
	cpu: {
		range: [40, 86],
		melee: .72,
		high: .18,
		hop: .35
	},
	modes: { base: {
		speed: 1,
		dashes: 7
	} },
	main: { base: buoy({
		start: 15,
		total: 36,
		dmg: 74,
		ammo: {
			max: 4,
			reload: 190,
			regain: { block: 2 }
		},
		speed: 4,
		corr: .3,
		from: [
			-3.5,
			10,
			6
		],
		use: {
			for: "poke",
			at: [18, 150],
			weight: 5
		}
	}) },
	sub: { base: fin({
		start: 13,
		total: 42,
		dmg: 52,
		ammo: {
			max: 1,
			reload: 340
		},
		speed: 4.1,
		home: 2.6,
		radius: 2.4,
		life: 100,
		corr: .2,
		down: 1.3,
		twin: true,
		from: [
			4,
			10,
			3
		],
		look: "buoy",
		yaw: -48,
		use: {
			for: "poke",
			at: [24, 132],
			weight: 12
		}
	}) },
	spShot: boomerang({
		start: 19,
		total: 48,
		dmg: 80,
		ammo: {
			max: 1,
			reload: 540
		},
		speed: 3,
		home: .8,
		radius: 6.4,
		life: 92,
		down: 2.4,
		hit: "knock",
		from: [
			0,
			11,
			8
		],
		look: "buoy",
		use: {
			for: "poke",
			at: [24, 122],
			weight: 2
		},
		slip: "skid"
	}),
	spMelee: guard({
		start: 3,
		total: 44,
		ammo: {
			max: 2,
			reload: 300,
			mode: "each"
		},
		cost: 500,
		use: {
			for: "ward",
			at: [0, 166],
			weight: 2.5
		},
		slip: "skid",
		face: "snap",
		counter: {
			from: 3,
			to: 34
		},
		barrier: {
			from: 3,
			to: 34
		},
		fore: ram({
			start: 12,
			total: 58,
			ammo: {
				max: 1,
				reload: 360
			},
			use: {
				for: "enter",
				at: [20, 100],
				weight: 4
			},
			slip: "skid",
			armor: {
				from: 4,
				to: 40
			},
			glide: {
				from: 8,
				to: 40,
				speed: 3.3,
				toward: "enemy",
				lift: 0,
				bend: 2.2
			},
			blow: {
				active: 28,
				reach: 13,
				corr: .3,
				down: 3,
				hit: "hard",
				launch: [2.4, 1.3],
				dmg: 100,
				arc: 60
			}
		}),
		back: guard({
			start: 6,
			total: 64,
			cost: 700,
			use: {
				for: "cover",
				at: [0, 400],
				weight: 2
			},
			slip: "brake",
			barrier: {
				from: 6,
				to: 54,
				around: true,
				dome: 17
			},
			glide: {
				from: 2,
				to: 34,
				speed: 4.2,
				toward: "ally",
				lift: .05
			}
		})
	}),
	chargeShot: drone({
		start: 15,
		total: 42,
		n: 3,
		look: "buoy",
		speed: 0,
		home: 0,
		radius: 3,
		life: 480,
		row: 16,
		place: "toward",
		from: [
			0,
			9,
			34
		],
		relay: ["main"],
		child: {
			shot: "buoy",
			dmg: 58,
			speed: 4.8,
			home: 1.3,
			corr: .14
		},
		use: {
			for: "setup",
			at: [20, 150],
			weight: 2.4
		}
	}),
	super: buoy({
		start: 30,
		total: 104,
		dmg: 48,
		n: 12,
		gap: 5,
		home: 2.2,
		radius: 2.8,
		swap: true,
		from: [
			4,
			11,
			4
		],
		each: { yaw: [
			-10,
			6,
			3,
			-6,
			0,
			10,
			-3
		] },
		armor: {
			from: 1,
			to: 60
		},
		noDash: true
	}),
	counterBack: ram({
		start: 14,
		total: 44,
		slip: "brake",
		armor: {
			from: 0,
			to: 20
		},
		glide: {
			from: 2,
			to: 14,
			speed: 1.6,
			toward: "enemy",
			lift: 0,
			bend: 12
		},
		blow: {
			active: 6,
			reach: 18,
			corr: .3,
			down: 3,
			hit: "hard",
			launch: [2.6, 1.3],
			dmg: 120,
			arc: 90
		}
	}),
	counterShot: pounce({
		rise: 2.4,
		up: 14,
		fall: 13,
		along: [
			3,
			3.6,
			3.6
		],
		gap: 12,
		bounce: 1.9,
		toward: "lever",
		barrier: {
			from: 0,
			to: 12,
			around: true
		},
		blow: {
			reach: 18,
			down: 1.8,
			dmg: 84,
			arc: 180
		},
		without: ["cost", "use"]
	}),
	routes: [
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"start",
			["step"]
		],
		[
			"spMelee.back",
			"fire",
			["sub", "melee"]
		],
		[
			"spMelee",
			"never",
			[
				"main",
				"sub",
				"spShot"
			]
		],
		[
			"n",
			"hit",
			["main"]
		],
		[
			"s",
			"hit",
			["main"]
		]
	]
}), strings({
	n: chain({
		stretch: 82,
		hold: 11.5,
		stages: [
			{
				start: 12,
				dmg: 56
			},
			{
				way: "back",
				start: 11,
				via: [[
					-6,
					26,
					28,
					8
				]],
				spot: [
					22,
					8,
					0
				],
				leave: 6,
				exit: [
					28,
					28,
					6.5
				],
				dmg: 40,
				stop: 5
			},
			{
				way: "back",
				start: 11,
				via: [[
					-6,
					0,
					28,
					9.5
				]],
				spot: [
					-24,
					8,
					0
				],
				leave: 6,
				exit: [
					-32,
					28,
					6.5
				],
				dmg: 42,
				stop: 5
			},
			{
				way: "over",
				start: 11,
				via: [[
					-6,
					-28,
					24,
					22
				], [
					3,
					-20,
					-2,
					23
				]],
				spot: [
					-20,
					8,
					7
				],
				leave: 8,
				exit: [
					-20,
					-28,
					14
				],
				dmg: 44,
				stop: 5
			},
			{
				way: "back",
				start: 14,
				via: [[
					-7,
					-22,
					-36,
					8
				]],
				spot: [
					-22,
					-8,
					0
				],
				exit: [
					-22,
					-25,
					2
				],
				by: 8,
				total: 46,
				dmg: 88,
				stop: 10
			}
		]
	}),
	f: thrust({ stages: [
		{
			start: 10,
			dmg: 40,
			lunge: 2.4
		},
		{
			way: "carry",
			start: 8,
			spot: [
				0,
				7,
				0
			],
			leave: 12,
			exit: [
				0,
				-32,
				0
			],
			dmg: 34,
			hit: "stun",
			launch: [0, 0],
			stop: 4,
			grip: {
				how: "drag",
				at: [
					0,
					1,
					7
				]
			}
		},
		{
			way: "carry",
			start: 5,
			spot: [
				0,
				-46,
				0
			],
			exit: [
				0,
				-2,
				0
			],
			by: 9,
			total: 46,
			dmg: 78,
			launch: [3, .9],
			stop: 10
		}
	] }),
	s: circle({
		stretch: 70,
		stages: [
			{
				start: 12,
				dmg: 54,
				arc: 110
			},
			{
				way: "back",
				start: 13,
				via: [[
					-8,
					56,
					28,
					6.5
				]],
				spot: [
					76,
					8,
					0
				],
				leave: 6,
				exit: [
					84,
					28,
					6.5
				],
				dmg: 38,
				arc: 110,
				stop: 5
			},
			{
				way: "back",
				start: 11,
				via: [[
					-6,
					136,
					27,
					8
				]],
				spot: [
					158,
					8,
					0
				],
				leave: 6,
				exit: [
					166,
					28,
					6.5
				],
				dmg: 38,
				arc: 110,
				stop: 5
			},
			{
				way: "back",
				start: 11,
				via: [[
					-6,
					218,
					27,
					8
				]],
				spot: [
					240,
					8,
					0
				],
				leave: 6,
				exit: [
					248,
					28,
					9.5
				],
				dmg: 40,
				arc: 110,
				stop: 5
			},
			{
				way: "around",
				start: 13,
				via: [[
					-7,
					306,
					30,
					14
				]],
				spot: [
					330,
					8,
					1
				],
				active: 13,
				total: 50,
				dmg: 14,
				hit: "stagger",
				launch: [.3, .1],
				reach: 15,
				arc: 180,
				hits: 3,
				every: 6,
				exit: [
					360,
					8,
					0
				],
				by: 14,
				end: {
					dmg: 62,
					hit: "knock",
					launch: [2, 1.4]
				}
			}
		]
	}),
	b: smash({ stages: [{
		way: "drop",
		start: 15,
		via: [[
			-6,
			0,
			16,
			21
		]],
		spot: [
			0,
			8,
			4
		],
		exit: [
			0,
			7.5,
			-10
		],
		by: 7,
		dmg: 82
	}] }),
	d: through({
		hold: 11.5,
		stages: [{
			start: 13,
			active: 4,
			total: 42,
			dmg: 54,
			arc: 70,
			lunge: 2.8
		}, {
			way: "drop",
			start: 14,
			via: [[
				-7,
				0,
				24,
				27
			]],
			spot: [
				0,
				7,
				3
			],
			exit: [
				0,
				7.5,
				-10
			],
			by: 7,
			total: 44,
			dmg: 74,
			hit: "bounce",
			launch: [.5, -1.2]
		}]
	}),
	branches: {
		rush: {
			press: "melee",
			lever: "fore",
			to: flurry({
				hold: 11.5,
				stages: [
					{
						way: "back",
						start: 7,
						spot: [
							0,
							8,
							0
						],
						leave: 9,
						exit: [
							66,
							37,
							8
						],
						by: 9,
						dmg: 32
					},
					{
						way: "over",
						start: 8,
						spot: [
							85,
							8,
							5
						],
						via: [[
							4,
							85,
							-4,
							23
						]],
						leave: 9,
						exit: [
							85,
							-33,
							19
						],
						dmg: 32
					},
					{
						way: "drop",
						start: 7,
						spot: [
							85,
							-8,
							0
						],
						leave: 5,
						exit: [
							85,
							-11,
							0
						],
						dmg: 32,
						launch: [0, 0]
					},
					{
						way: "rise",
						start: 8,
						spot: [
							85,
							-7,
							2
						],
						leave: 8,
						exit: [
							85,
							-9,
							27
						],
						dmg: 38,
						corr: .05,
						down: .1,
						launch: [0, 2.6],
						stop: 6
					},
					{
						way: "drop",
						start: 9,
						spot: [
							85,
							-6,
							6
						],
						via: [[
							6,
							85,
							-12,
							-19
						]],
						leave: 14,
						exit: [
							85,
							-47,
							-29
						],
						dmg: 43,
						corr: .06,
						down: .2,
						hit: "bounce",
						launch: [.2, -3.6],
						stop: 7
					},
					{
						way: "carry",
						start: 15,
						spot: [
							85,
							-7,
							0
						],
						via: [[
							-8,
							85,
							-38,
							-15
						]],
						leave: 9,
						exit: [
							85,
							34,
							0
						],
						dmg: 43,
						corr: .05,
						down: .2,
						hit: "stun",
						launch: [0, 0],
						stop: 4,
						grip: {
							how: "drag",
							at: [
								0,
								1,
								7
							]
						}
					},
					{
						way: "carry",
						start: 5,
						spot: [
							85,
							52,
							0
						],
						exit: [
							0,
							-3,
							0
						],
						by: 12,
						active: 4,
						total: 46,
						dmg: 98,
						launch: [3.4, .8],
						stop: 11
					}
				]
			})
		},
		slam: {
			press: "melee",
			lever: "back",
			to: launch$1({
				hold: 11.5,
				stages: [{
					way: "drop",
					start: 12,
					via: [[
						-5,
						0,
						14,
						19
					]],
					spot: [
						0,
						8,
						4
					],
					exit: [
						0,
						7.5,
						0
					],
					by: 7,
					dmg: 80,
					hit: "bounce",
					launch: [.3, -1.4]
				}]
			})
		},
		throw: {
			press: "spMelee",
			to: combo({
				hold: 9,
				stages: [
					{
						way: "stay",
						start: 9,
						spot: [
							0,
							7,
							0
						],
						leave: 5,
						exit: [
							0,
							7,
							0
						],
						dmg: 20,
						hit: "stun",
						launch: [0, 0],
						stop: 5,
						grip: {
							how: "grab",
							at: [
								0,
								1,
								7
							]
						}
					},
					{
						way: "rise",
						start: 9,
						spot: [
							0,
							6,
							8
						],
						leave: 11,
						exit: [
							0,
							-9,
							28
						],
						dmg: 30,
						corr: .04,
						down: .05,
						hit: "stun",
						launch: [0, 0],
						stop: 3,
						grip: {
							how: "lift",
							at: [
								0,
								11.5,
								1
							]
						}
					},
					{
						way: "drop",
						start: 11,
						spot: [
							0,
							-16,
							27
						],
						exit: [
							0,
							11,
							22
						],
						by: 12,
						total: 62,
						dmg: 180,
						hit: "bounce",
						launch: [1.4, -4.2],
						stop: 12
					}
				]
			})
		}
	}
}), words({
	name: "FENDER",
	kana: "フェンダー",
	role: "防御・返し技",
	creed: "ぶつかるために、やわらかくできている",
	modes: { base: "通常" },
	character: {
		plan: "大きく遅い浮輪で道をふさぎ、撃たれた弾の勢いで弾んで懐へ入る",
		gait: "ステップが全機でいちばん鋭い。跳べば一気に高く上がる",
		strong: [
			"構えで受けた弾の勢いで跳んで踏みつけ、着地の隙もない",
			"格闘を受け止めれば殴り返す",
			"防舷突進は撃たれても止まらない"
		],
		weak: [
			"弾が遅く、離れた相手にはまず当たらない",
			"構えを外すと大きな隙ができる",
			"撃ってこない相手には、弾む手がない"
		],
		beats: ["sextant", "skipjack"],
		fears: ["halyard", "foghorn"],
		partner: "敵を自分の近くへ追い込むこと",
		unique: "受けた力で動く。弾を受ければ弾み、格闘を受ければ殴り返す",
		assist: "呼ばない。自分が相方の盾になる",
		exception: "後派生は打ち上げず、叩きつけて弾ませる。離れるより、その場で相方と追撃するほうが盾役に合う。射撃派生はなく、斬っている途中に射撃を押すと、いつもの浮輪を投げる。弾が遅いので、すぐ終わる強制ダウンは特殊格闘派生の投げが受け持つ"
	},
	moves: {
		main: ["浮輪", "大きくて遅い。避けにくく、置いておける。攻撃を受け止めるたびに2個戻る"],
		sub: ["挟み浮輪", "左右から弧を描いて挟む"],
		spShot: ["大浮輪", "機体ほど大きな浮輪を投げ、当たった敵を吹き飛ばす。行きと戻りの両方で当たる"],
		spMelee: ["受け構え", "弾を受けると、その勢いでレバーの方向へ弾んで踏みつける。格闘を受けると殴り返す"],
		"spMelee.fore": ["防舷突進", "撃たれても止まらずにぶつかり、吹き飛ばす"],
		"spMelee.back": ["かばい", "相方の所へ飛び、まわりの弾をまとめて受け止める"],
		chargeShot: ["待ち浮輪", "前へ3つ並べて浮かべ、8秒待たせる。主射を撃つと、3つとも敵へ飛んでいく"],
		super: ["総出し", "覚醒中の一度きり。浮輪で埋め尽くす"],
		counterBack: ["返し", "受け止めた相手を殴り飛ばす"],
		counterShot: ["弾み返し", "受けた弾の勢いで跳ね、レバーの方向へ落ちて踏みつける。地面でもう一度弾む"],
		n: ["跳ね殴り", "殴っては跳ね返り、最後は頭上を越えて背中から殴る"],
		f: ["押し出し", "ぶつかったまま押し運び、突き飛ばす"],
		s: ["ぶん回し", "敵の四方へ跳ね回って殴り、最後は回りながら弾き飛ばす"],
		b: ["踏みつけ"],
		d: ["体当たり", "ぶつかって跳ね上がり、踏みつける"],
		rush: ["弾み殴り", "殴った反動で次の位置へ弾み、斜め、頭上、下から殴る。最後は体ごと押し切る。威力がいちばん高い"],
		slam: ["叩き伏せ", "地面へ叩きつけて弾ませる"],
		throw: ["背負い投げ", "頭上へ担いで跳び、地面へ叩きつける。一撃で大きく削るが、終わるまで何もできない"]
	}
}));
// src/tuning/machines/fid/index.ts
const fid = machine("fid", rules({
	cost: 3e3,
	kind: "melee",
	hp: 750,
	lock: 152,
	gun: [
		-3,
		13,
		6
	],
	charge: {
		shot: 85,
		melee: 100
	},
	legs: {
		dash: 4.3,
		cruise: 2.2,
		fade: 12,
		veer: 3,
		halt: 0,
		stride: 1.3,
		snap: 1.3,
		light: .84,
		float: .12,
		ride: 8,
		steer: 1.9,
		low: .5,
		walk: .52,
		turn: 6.4
	},
	cpu: {
		range: [30, 66],
		melee: .95,
		high: .24,
		hop: .7
	},
	modes: { base: {
		speed: 1,
		dashes: 8
	} },
	main: { base: needle({
		start: 13,
		total: 32,
		dmg: 64,
		ammo: {
			max: 5,
			reload: 160,
			regain: { melee: 1 }
		},
		speed: 7,
		use: {
			for: "poke",
			at: [16, 125],
			weight: 3.6
		},
		arc: 125
	}) },
	sub: { base: needle({
		start: 14,
		total: 40,
		dmg: 30,
		ammo: {
			max: 1,
			reload: 400
		},
		home: .7,
		radius: 1.3,
		life: 48,
		corr: .15,
		down: .5,
		hit: "stun",
		use: {
			for: "poke",
			at: [18, 110],
			weight: 1.4
		}
	}) },
	spShot: fin({
		start: 14,
		total: 42,
		dmg: 33,
		n: 5,
		ammo: {
			max: 1,
			reload: 560
		},
		speed: 4.6,
		home: 3.2,
		radius: 1.2,
		life: 80,
		corr: .1,
		down: .8,
		fan: 26,
		row: 1.4,
		from: [
			0,
			15,
			2
		],
		look: "needle",
		each: { pitch: [
			14,
			20,
			26,
			20,
			14
		] },
		use: {
			for: "poke",
			at: [24, 120],
			weight: 8.8
		},
		leave: {
			shot: "drone",
			look: "needle",
			radius: 1.4,
			hp: 24,
			life: 480,
			speed: 0,
			home: 0,
			relay: ["spShot.back"],
			child: {
				shot: "needle",
				dmg: 22,
				home: .6,
				radius: 1.2,
				down: .7,
				corr: .08
			}
		},
		back: shift({
			start: 8,
			total: 24,
			ammo: {
				max: 1,
				reload: 150
			},
			use: {
				for: "setup",
				at: [0, 125],
				weight: 2.6
			}
		})
	}),
	spMelee: slide({
		start: 4,
		total: 22,
		ammo: {
			max: 2,
			reload: 330,
			mode: "each"
		},
		cost: 760,
		use: {
			for: "enter",
			at: [26, 110],
			weight: 1.6
		},
		slip: "brake",
		glide: {
			from: 2,
			to: 15,
			speed: 4.1,
			toward: "lever",
			lift: 0
		},
		back: slide({
			start: 5,
			total: 30,
			use: {
				for: "flee",
				at: [0, 34],
				weight: 2
			},
			glide: {
				from: 2,
				to: 21,
				speed: 2.8,
				toward: "lever",
				lift: 1.5
			}
		})
	}),
	chargeShot: spear({
		start: 13,
		total: 46,
		dmg: 72,
		home: .2,
		radius: 1.3,
		corr: .25,
		down: 1.6,
		hit: "stun",
		from: [
			2.6,
			13,
			9
		],
		pierce: true,
		use: {
			for: "punish",
			at: [40, 125],
			weight: 3.8
		}
	}),
	super: flurry({
		brace: 12,
		stretch: 200,
		track: 180,
		early: 3,
		ramp: 8,
		speed: 5.4,
		bend: 4.4,
		armor: true,
		noDash: true,
		stages: [
			{
				way: "through",
				start: 10,
				spot: [
					0,
					8,
					0
				],
				leave: 8,
				exit: [
					0,
					-32,
					15
				],
				total: 54,
				dmg: 34,
				reach: 16.5,
				stop: 3,
				launch: [.1, 1.3]
			},
			{
				way: "through",
				start: 9,
				via: [[
					-4,
					36,
					-32,
					17
				]],
				spot: [
					48,
					-8,
					3
				],
				leave: 8,
				exit: [
					48,
					32,
					-9
				],
				dmg: 34,
				reach: 16.5,
				stop: 3,
				launch: [.1, 1.3]
			},
			{
				way: "through",
				start: 9,
				via: [[
					-4,
					84,
					32,
					-7
				]],
				spot: [
					96,
					8,
					0
				],
				leave: 8,
				exit: [
					96,
					-32,
					17
				],
				dmg: 34,
				reach: 16.5,
				stop: 3,
				launch: [.1, 1.3]
			},
			{
				way: "through",
				start: 9,
				via: [[
					-4,
					132,
					-32,
					19
				]],
				spot: [
					144,
					-8,
					3
				],
				leave: 8,
				exit: [
					144,
					32,
					-9
				],
				dmg: 34,
				reach: 16.5,
				stop: 3,
				launch: [.1, 1.3]
			},
			{
				way: "through",
				start: 9,
				via: [[
					-4,
					180,
					32,
					-7
				]],
				spot: [
					192,
					8,
					0
				],
				leave: 9,
				exit: [
					192,
					-26,
					26
				],
				dmg: 36,
				reach: 16.5,
				stop: 4,
				launch: [.1, 1.5]
			},
			{
				way: "drop",
				start: 20,
				via: [[
					-10,
					192,
					-14,
					42
				]],
				spot: [
					192,
					-8,
					5
				],
				exit: [
					192,
					-7.5,
					-40
				],
				by: 14,
				total: 60,
				dmg: 128,
				reach: 17.5,
				launch: [.5, -1.7],
				stop: 14
			}
		]
	}),
	routes: [
		[
			"spMelee",
			"start",
			["melee", "step"]
		],
		[
			"melee",
			"start",
			["spMelee"]
		],
		[
			"melee",
			"hit",
			["jump"]
		],
		[
			"sub",
			"never",
			["main", "spShot"]
		],
		[
			"chargeShot",
			"never",
			["sub"]
		]
	],
	branches: {
		shot: {
			press: "main",
			to: needle({
				start: 8,
				total: 41,
				dmg: 34,
				n: 3,
				gap: 3,
				speed: 7,
				corr: .08,
				down: .5,
				hit: "stagger",
				last: {
					down: 5,
					hit: "hard"
				}
			})
		},
		drop: {
			from: ["spMelee.back"],
			press: "melee",
			when: "start",
			to: ram({
				start: 18,
				total: 48,
				use: {
					for: "enter",
					at: [14, 60],
					weight: 1.6
				},
				slip: "flow",
				ground: true,
				glide: {
					from: 2,
					to: 21,
					speed: 3.6,
					toward: "enemy",
					lift: .5,
					bend: 3
				},
				blow: {
					active: 7,
					reach: 16.5,
					down: 1.8,
					hit: "knock",
					launch: [.8, 1],
					dmg: 82,
					arc: 85
				}
			})
		}
	}
}), strings({
	n: chain({
		bend: 4,
		stages: [
			{
				start: 9,
				dmg: 58,
				reach: 15.5
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					42,
					24,
					2
				]],
				spot: [
					60,
					8,
					1
				],
				leave: 5,
				exit: [
					85,
					24,
					5
				],
				dmg: 38
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					15,
					24,
					6.5
				]],
				spot: [
					-40,
					8,
					1
				],
				leave: 5,
				exit: [
					-66,
					25,
					2
				],
				dmg: 38
			},
			{
				way: "through",
				start: 7,
				spot: [
					-70,
					8,
					1
				],
				leave: 8,
				exit: [
					-70,
					-31,
					6.5
				],
				dmg: 40,
				stop: 2
			},
			{
				way: "through",
				start: 9,
				via: [[
					-4,
					-95,
					-32,
					6.5
				]],
				spot: [
					-105,
					-8,
					1
				],
				leave: 8,
				exit: [
					-105,
					34,
					8
				],
				dmg: 40,
				stop: 2
			},
			{
				way: "through",
				start: 13,
				via: [[
					-6,
					-78,
					36,
					13
				]],
				spot: [
					-60,
					8,
					2
				],
				speed: 4.4,
				total: 46,
				dmg: 90,
				reach: 16.5,
				launch: [1.1, 1.4]
			}
		]
	}),
	f: thrust({
		hold: 13.5,
		stages: [
			{
				start: 7,
				dmg: 44,
				reach: 18,
				arc: 32,
				lunge: 2.6
			},
			{
				way: "through",
				start: 7,
				spot: [
					0,
					8,
					0
				],
				leave: 8,
				exit: [
					0,
					-34,
					11
				],
				dmg: 48,
				stop: 2
			},
			{
				way: "through",
				start: 11,
				via: [[
					-5,
					14,
					-38,
					19
				]],
				spot: [
					10,
					-8,
					4
				],
				exit: [
					10,
					43,
					0
				],
				by: 14,
				total: 44,
				dmg: 90,
				reach: 18,
				hit: "hard",
				launch: [1.6, 1.2]
			}
		]
	}),
	s: circle({
		bend: 6.4,
		hold: 13.5,
		stages: [
			{
				start: 9,
				dmg: 60,
				reach: 15.5,
				arc: 105
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					55,
					20,
					2
				]],
				spot: [
					100,
					8,
					1
				],
				leave: 5,
				exit: [
					135,
					18,
					2
				],
				dmg: 42
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					175,
					20,
					5
				]],
				spot: [
					215,
					8,
					2
				],
				leave: 5,
				exit: [
					250,
					18,
					5
				],
				dmg: 42
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					290,
					20,
					6.5
				]],
				spot: [
					330,
					8,
					3
				],
				leave: 5,
				exit: [
					365,
					24,
					8
				],
				dmg: 44
			},
			{
				way: "through",
				start: 12,
				via: [[
					-5,
					395,
					34,
					16
				]],
				spot: [
					400,
					8,
					3
				],
				exit: [
					400,
					-48,
					5
				],
				by: 14,
				total: 44,
				dmg: 92,
				reach: 15.5,
				arc: 105,
				launch: [.8, 1.6],
				pin: 60
			}
		]
	}),
	b: launch$1({
		hold: 13.5,
		stages: [{
			way: "rise",
			start: 11,
			via: [[
				-4,
				0,
				13,
				0
			]],
			spot: [
				0,
				8,
				3
			],
			exit: [
				0,
				10,
				27
			],
			by: 10,
			total: 38,
			dmg: 68,
			corr: .2,
			down: 1.7,
			reach: 15.5
		}]
	}),
	d: through({ stages: [{
		way: "through",
		start: 13,
		spot: [
			0,
			8,
			0
		],
		leave: 8,
		exit: [
			0,
			-36,
			8
		],
		dmg: 62,
		reach: 15.5,
		stop: 2
	}, {
		way: "through",
		start: 12,
		via: [[
			-5,
			26,
			-39,
			14
		]],
		spot: [
			30,
			-8,
			3
		],
		exit: [
			30,
			48,
			2
		],
		by: 14,
		total: 40,
		dmg: 78,
		reach: 15.5
	}] }),
	branches: {
		rush: {
			press: "melee",
			lever: "fore",
			to: flurry({ stages: [
				{
					way: "through",
					start: 9,
					via: [[
						-4,
						20,
						28,
						5
					]],
					spot: [
						16,
						8,
						1
					],
					leave: 7,
					exit: [
						16,
						-30,
						2
					],
					dmg: 30,
					reach: 16.5,
					stop: 2
				},
				{
					way: "through",
					start: 8,
					via: [[
						-4,
						40,
						-32,
						6.5
					]],
					spot: [
						52,
						-8,
						2
					],
					leave: 7,
					exit: [
						52,
						30,
						5
					],
					dmg: 30,
					reach: 16.5,
					stop: 2
				},
				{
					way: "through",
					start: 8,
					via: [[
						-4,
						76,
						30,
						8
					]],
					spot: [
						88,
						8,
						3
					],
					leave: 7,
					exit: [
						88,
						-30,
						6.5
					],
					dmg: 30,
					reach: 16.5,
					stop: 2
				},
				{
					way: "through",
					start: 8,
					via: [[
						-4,
						112,
						-32,
						9.5
					]],
					spot: [
						124,
						-8,
						4
					],
					leave: 7,
					exit: [
						124,
						30,
						8
					],
					dmg: 30,
					reach: 16.5,
					stop: 2
				},
				{
					way: "through",
					start: 8,
					via: [[
						-4,
						148,
						30,
						11
					]],
					spot: [
						160,
						8,
						5
					],
					leave: 10,
					exit: [
						160,
						-44,
						9.5
					],
					dmg: 32,
					reach: 16.5,
					stop: 2,
					hit: "stun",
					launch: [0, 0]
				},
				{
					way: "stay",
					start: 20,
					spot: [
						160,
						-36,
						4
					],
					total: 52,
					far: true,
					dmg: 145,
					reach: 16.5,
					launch: [.4, 1.6]
				}
			] })
		},
		lift: {
			press: "melee",
			lever: "back",
			to: launch$1({ stages: [{
				way: "rise",
				start: 9,
				via: [[
					-4,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					4
				],
				exit: [
					0,
					10,
					30
				],
				by: 10,
				dmg: 64,
				reach: 15.5
			}] })
		},
		pass: {
			press: "melee",
			lever: "side",
			to: pass$1({ stages: [{
				way: "through",
				start: 11,
				via: [[
					-5,
					0,
					28,
					1
				]],
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-46,
					5
				],
				by: 14,
				dmg: 72
			}] })
		}
	}
}), words({
	name: "FID",
	kana: "フィッド",
	role: "格闘・高機動",
	creed: "ほどけない結び目は、まだ見つかっていない",
	modes: { base: "通常" },
	character: {
		plan: "抜け綱で向きを変えながら懐へ入り、格闘の途中でも抜けて相手の迎撃を空振りさせる",
		gait: "ステップが遠くまで伸び、跳べば勢いが消えない。空中でも向きを変えられる",
		strong: [
			"慣性ジャンプが全機でいちばん遠くへ伸びる",
			"格闘が当たればジャンプで抜けて攻め直せる",
			"避けられた針も、糸引きで敵の後ろからもう一度飛ばせる"
		],
		weak: [
			"抜け綱を2回使い切ると、近づく手がダッシュだけになる",
			"赤ロックが短く、離れた相手とは撃ち合えない",
			"近い間合いで待つ相手には、踏み込みを止められる"
		],
		beats: ["fresnel", "outrigger"],
		fears: ["foghorn", "ballast"],
		partner: "敵の足を止め、自分から目をそらさせること",
		unique: "抜け綱は格闘の途中からも出る。滑る向きをレバーで選び、当てる角度を作り直す",
		assist: "呼ばない。一人で敵の周りを回るのが強み"
	},
	moves: {
		main: ["投げ針", "細く速い針。横や後ろの敵にも足を止めずに撃てる。格闘を当てるたびに1本戻る"],
		sub: ["縫い止め", "当たると縫い付けて動きを止める"],
		spShot: ["散らし針", "5本が開いてから相手へ集まる。外れた針も、糸をつないだまま地面に8秒残る"],
		"spShot.back": ["糸引き", "残った針を糸で引き起こし、いっせいに敵へ刺す。避けた相手の後ろから届く"],
		spMelee: ["抜け綱", "レバーの方向へ鋭く滑る。格闘の途中からも出せる"],
		"spMelee.back": ["解き返り", "後ろへ高く跳んで格闘の上を抜ける"],
		chargeShot: ["通し針", "壁際まで貫く一本。刺さった敵は痺れ、遠くからでも格闘へつながる"],
		super: ["総解き", "覚醒中の一度きり。敵を縫うように上下から5度斬り抜け、真上から断ち落とす"],
		n: ["縫い解き", "敵の左右を縫うように斬り、3回続けて斬り抜ける"],
		f: ["貫き", "突いて突き抜け、頭上で折り返してもう一度貫く"],
		s: ["巻き込み", "敵のまわりを一周しながら斬り、最後に斬り抜ける"],
		b: ["すくい上げ"],
		d: ["すれ違い", "斬り抜けて、すぐに折り返してもう一度斬る"],
		rush: ["千本解き", "星を描くように四方から斬り抜ける。離れて刃を納めると、最後の一太刀が入る"],
		lift: ["結び上げ", "真上へ打ち上げる。ジャンプで追いかけられる"],
		pass: ["すり抜け", "斬りながら敵の後ろへ抜ける。もう一人の敵から離れられる"],
		shot: ["打ち付け針", "針を3本打ち込む。すぐ終わる強制ダウン"],
		drop: ["落とし解き", "跳んだ所から斬り下ろす"]
	}
}));
// src/tuning/machines/foghorn/index.ts
const foghorn = machine("foghorn", rules({
	cost: 2e3,
	kind: "allround",
	hp: 660,
	gun: [
		2,
		16,
		6
	],
	charge: {
		shot: 100,
		melee: 110
	},
	legs: {
		dash: 2.15,
		cruise: 1.86,
		fade: 30,
		veer: 1.4,
		halt: 0,
		stride: 1.3,
		snap: .8,
		light: .5,
		float: .45,
		ride: 1,
		steer: .5,
		low: .75,
		walk: .38,
		turn: 3.6
	},
	cpu: {
		range: [80, 142],
		melee: .35,
		high: .22,
		hop: .3
	},
	modes: { base: {
		speed: 1,
		dashes: 6
	} },
	main: { base: wave({
		start: 17,
		total: 38,
		dmg: 85,
		ammo: {
			max: 4,
			reload: 200
		},
		speed: 5.8,
		home: .42,
		radius: 1.2,
		grow: .09,
		life: 40,
		corr: .3,
		down: 1.8,
		from: [
			2.6,
			12,
			7
		],
		use: {
			for: "poke",
			at: [20, 200],
			weight: 5
		},
		without: ["pierce"]
	}) },
	sub: { base: fog({
		start: 12,
		total: 32,
		ammo: {
			max: 1,
			reload: 960
		},
		radius: 13,
		life: 360,
		cling: "owner",
		use: {
			for: "setup",
			at: [50, 228],
			weight: .99
		},
		fore: lob({
			start: 16,
			total: 42,
			dmg: 24,
			radius: 2,
			blast: 9,
			down: .4,
			hit: "stagger",
			from: [
				0,
				15,
				4
			],
			leave: {
				shot: "fog",
				radius: 16,
				life: 270,
				cling: "foe"
			},
			use: {
				for: "poke",
				at: [50, 190],
				weight: 1.8
			},
			face: "follow"
		}),
		back: fog({
			start: 12,
			total: 32,
			radius: 13,
			life: 360,
			cling: "ally",
			use: {
				for: "cover",
				at: [0, 400],
				weight: 2
			}
		})
	}) },
	spShot: wave({
		start: 24,
		total: 60,
		dmg: 72,
		ammo: {
			max: 1,
			reload: 640
		},
		speed: 4.6,
		home: .24,
		radius: 3,
		life: 30,
		corr: .2,
		down: 1,
		hit: "stun",
		grow: .16,
		slow: 330,
		use: {
			for: "poke",
			at: [20, 136],
			weight: 4.4
		},
		slip: "skid",
		side: call({
			start: 9,
			total: 36,
			ammo: {
				max: 1,
				reload: 480
			},
			use: {
				for: "enter",
				at: [20, 136],
				weight: 4.5
			},
			assist: {
				unit: "fender",
				style: "rush",
				draw: "fender.main",
				act: "fender.spMelee.fore",
				from: [
					0,
					0,
					11
				],
				hp: 180,
				stay: 130,
				fire: [{
					shot: "buoy",
					dmg: 42,
					at: 14,
					down: 1.2,
					corr: .12,
					from: [
						-3.5,
						10,
						6
					]
				}],
				speed: 3,
				approach: 11,
				shield: true,
				bend: 1.5,
				blow: {
					start: 1,
					active: 8,
					total: 30,
					reach: 13,
					corr: .25,
					down: 2,
					hit: "knock",
					launch: [2.6, .7],
					dmg: 92,
					arc: 70
				}
			}
		})
	}),
	spMelee: pulse({
		start: 34,
		total: 66,
		dmg: 80,
		ammo: {
			max: 1,
			reload: 840
		},
		from: [
			0,
			9.5,
			0
		],
		armor: {
			from: 1,
			to: 34
		},
		use: {
			for: "ward",
			at: [0, 40],
			weight: 4.9
		},
		face: "keep"
	}),
	chargeShot: wave({
		start: 15,
		total: 62,
		dmg: 40,
		n: 3,
		gap: 11,
		speed: 6.6,
		home: .34,
		radius: 1.8,
		life: 42,
		corr: .18,
		down: 1.7,
		rehome: true,
		use: {
			for: "punish",
			at: [40, 200],
			weight: 8
		},
		without: ["pierce"]
	}),
	super: wave({
		start: 34,
		total: 124,
		dmg: 52,
		n: 10,
		gap: 7,
		speed: 6,
		home: .4,
		radius: 3.4,
		life: 46,
		corr: .07,
		grow: .12,
		armor: {
			from: 1,
			to: 60
		},
		noDash: true
	}),
	routes: [
		[
			"melee",
			"hit",
			["spShot"]
		],
		[
			"spShot.side",
			"fire",
			["main"]
		],
		[
			"chargeShot",
			"last",
			["sub", "spMelee"]
		],
		[
			"spMelee",
			"never",
			["main"]
		]
	],
	branches: { shot: {
		press: "main",
		to: wave({
			start: 12,
			total: 45,
			dmg: 110,
			speed: 5.2,
			life: 8,
			from: [
				2.6,
				12,
				7
			],
			grow: .3,
			without: ["pierce"]
		})
	} }
}), strings({
	n: chain({
		stretch: 68,
		hold: 11.5,
		stages: [
			{
				start: 15,
				dmg: 72
			},
			{
				way: "drop",
				start: 15,
				via: [[
					-8,
					18,
					14,
					20
				]],
				spot: [
					12,
					8,
					3
				],
				leave: 9,
				exit: [
					6,
					10,
					0
				],
				dmg: 62,
				hit: "stagger",
				launch: [.2, 0],
				stop: 6
			},
			{
				way: "drop",
				start: 18,
				via: [[
					-10,
					-14,
					14,
					29
				]],
				spot: [
					-12,
					8,
					3
				],
				exit: [
					-14,
					10,
					-5
				],
				by: 7,
				total: 48,
				dmg: 88,
				hit: "bounce",
				launch: [.6, -1.6],
				stop: 10
			}
		]
	}),
	f: thrust({
		stretch: 82,
		stages: [{
			way: "back",
			start: 13,
			spot: [
				0,
				8,
				0
			],
			exit: [
				0,
				35,
				10
			],
			by: 14,
			total: 44,
			dmg: 95,
			stop: 9
		}]
	}),
	s: circle({
		stretch: 70,
		bend: 3.2,
		stages: [
			{
				start: 14,
				dmg: 66
			},
			{
				way: "around",
				start: 15,
				via: [[
					-8,
					48,
					18,
					0
				]],
				spot: [
					92,
					9,
					0
				],
				leave: 9,
				exit: [
					128,
					19,
					0
				],
				dmg: 54,
				reach: 15.5,
				arc: 120,
				launch: [.8, 0],
				stop: 5
			},
			{
				way: "around",
				start: 17,
				via: [[
					-9,
					178,
					20,
					2
				]],
				spot: [
					240,
					9,
					0
				],
				exit: [
					276,
					16,
					0
				],
				by: 14,
				total: 48,
				dmg: 80,
				reach: 15.5,
				arc: 120,
				launch: [1.4, 1.4],
				stop: 9
			}
		]
	}),
	b: smash({
		stretch: 48,
		stages: [{
			way: "drop",
			start: 17,
			via: [[
				-8,
				0,
				16,
				24
			]],
			spot: [
				0,
				8,
				4
			],
			exit: [
				0,
				9,
				-13
			],
			by: 8,
			total: 44,
			dmg: 86,
			stop: 10
		}]
	}),
	d: through({
		stretch: 94,
		speed: 3,
		hold: 11.5,
		stages: [{
			way: "carry",
			start: 15,
			spot: [
				0,
				7,
				0
			],
			exit: [
				0,
				-17,
				0
			],
			by: 14,
			active: 4,
			total: 44,
			dmg: 83,
			arc: 70,
			launch: [1.2, 1.7],
			stop: 8
		}]
	})
}), words({
	name: "FOGHORN",
	kana: "フォグホーン",
	role: "範囲・妨害",
	creed: "見えないときほど、よく聞こえる",
	modes: { base: "通常" },
	character: {
		plan: "霧で相方を隠し、広がる音の輪で逃げ道をふさぐ",
		gait: "走り出しがゆっくりで、ステップは全機でいちばん長く続く。急には曲がれない",
		strong: [
			"音の輪は進むほど広がり、横へ歩いても避けきれない",
			"大霧笛が当たった敵は、痺れたあと4秒のあいだ足が遅い",
			"霧をまとった機体は、遠くから赤ロックされない"
		],
		weak: [
			"音の輪は途中で消え、遠い相手に届かない",
			"足が遅い",
			"一手ごとの溜めが長く、外したあとを狙われる"
		],
		beats: ["fid", "fender"],
		fears: [
			"sextant",
			"fresnel",
			"ballast"
		],
		partner: "霧を借りて前へ出て、狙われないうちに撃つこと",
		unique: "霧を自分、相方、敵のだれかにまとわせ、離れた相手の狙いを断つ",
		assist: "FENDER を突進させる。足の遅さを、硬い前衛で補う"
	},
	moves: {
		main: ["拡声銃", "進むほど広がる音の輪。遠いと消える"],
		sub: ["煙霧", "霧をまとって動く。6秒のあいだ、離れた敵は赤ロックできない"],
		"sub.fore": ["投げ霧", "山なりに投げる。当たった敵に霧がまとわり付き、4.5秒のあいだ遠くを赤ロックできない"],
		"sub.back": ["貸し霧", "相方に霧をまとわせる。どれだけ離れていても届く"],
		spShot: ["大霧笛", "目の前をまとめて痺れさせる太い音。当たった敵は、しばらく足が遅くなる"],
		"spShot.side": ["フェンダー呼び出し", "浮輪を1つ投げてから、弾を止めながらぶつかる。遅いが壊れにくい"],
		spMelee: ["共鳴", "溜めるあいだは撃たれても怯まない。まわりへ広がり、盾では防げない"],
		chargeShot: ["三声", "続けて3つ鳴らす。ステップで切られても、次の一声がまた狙い直す"],
		super: ["総員起こし", "覚醒中の一度きり。鳴り止まない大音響"],
		n: ["踏み鳴らし", "殴って崩し、跳び上がって2度踏みつける。2度目のほうが高い"],
		f: ["押し蹴り", "蹴った反動で後ろへ跳び、30mほど離れる"],
		s: ["霧払い", "まわりを半周しながら、大きく3度薙ぐ"],
		b: ["踏みつけ", "高く跳び上がって踏みつける。跳ね返った敵に、まだ続けられる"],
		d: ["体当たり"],
		shot: ["耳元", "拡声銃を押し当てて鳴らす。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/fresnel/index.ts
const fresnel = machine("fresnel", rules({
	cost: 3e3,
	kind: "gunner",
	hp: 740,
	gun: [
		0,
		13,
		5
	],
	charge: {
		shot: 95,
		melee: 110
	},
	legs: {
		dash: 3.1,
		cruise: 2.25,
		fade: 26,
		veer: 4.4,
		halt: .04,
		stride: 1.15,
		snap: .95,
		light: .58,
		float: .55,
		ride: 1,
		steer: 1.7,
		low: .65,
		walk: .44,
		turn: 5.4
	},
	cpu: {
		range: [120, 188],
		melee: .14,
		high: .34,
		hop: .45
	},
	modes: { base: {
		speed: 1,
		dashes: 8
	} },
	main: { base: beam$1({
		start: 16,
		total: 34,
		dmg: 76,
		ammo: {
			max: 7,
			reload: 150
		},
		speed: 7.8,
		home: .52,
		radius: 1.1,
		from: [
			2.6,
			13,
			8
		],
		use: {
			for: "poke",
			at: [24, 225],
			weight: 8.8
		}
	}) },
	sub: { base: drone({
		start: 12,
		total: 30,
		ammo: {
			max: 1,
			reload: 480
		},
		speed: 0,
		home: 0,
		radius: 2.6,
		life: 620,
		twin: true,
		from: [
			20,
			15,
			4
		],
		look: "lens",
		shots: 4,
		relay: ["main", "chargeShot"],
		child: {
			shot: "beam",
			dmg: 46,
			home: .3,
			corr: .2,
			down: 1.2
		},
		weapon: "special",
		use: {
			for: "setup",
			at: [40, 225],
			weight: 2
		},
		face: "keep",
		fore: drone({
			start: 12,
			total: 34,
			speed: 5,
			home: 0,
			radius: 2.6,
			life: 420,
			twin: true,
			from: [
				8,
				16,
				4
			],
			look: "lens",
			shots: 3,
			seek: 42,
			park: 48,
			relay: ["main", "chargeShot"],
			child: {
				shot: "beam",
				dmg: 46,
				home: .3,
				corr: .2,
				down: 1.2
			},
			weapon: "special",
			use: {
				for: "setup",
				at: [90, 248],
				weight: 2
			},
			face: "keep"
		})
	}) },
	spShot: laser({
		start: 38,
		total: 112,
		dmg: 22,
		ammo: {
			max: 1,
			reload: 960
		},
		radius: 8,
		life: 60,
		down: .36,
		from: [
			2.6,
			13,
			12
		],
		bend: .5,
		use: {
			for: "punish",
			at: [60, 260],
			weight: 2.6
		}
	}),
	spMelee: pulse({
		start: 20,
		total: 52,
		dmg: 66,
		ammo: {
			max: 1,
			reload: 720
		},
		hit: "knock",
		grow: 2.1,
		life: 12,
		from: [
			0,
			9.5,
			0
		],
		use: {
			for: "ward",
			at: [0, 26],
			weight: 3
		},
		face: "keep",
		side: drone({
			start: 6,
			total: 28,
			ammo: {
				max: 1,
				reload: 900
			},
			home: 0,
			radius: 3.4,
			life: 210,
			from: [
				0,
				9.5,
				0
			],
			yaw: 90,
			look: "lens",
			hp: 90,
			lure: true,
			run: 2.2,
			use: {
				for: "ward",
				at: [50, 300],
				weight: 1.4
			},
			without: ["every"]
		})
	}),
	chargeShot: lance({
		start: 15,
		total: 52,
		dmg: 114,
		home: .18,
		radius: 1.4,
		corr: .4,
		down: 4,
		hit: "knock",
		from: [
			2.6,
			13,
			10
		],
		use: {
			for: "punish",
			at: [70, 225],
			weight: 2
		}
	}),
	super: laser({
		start: 40,
		total: 126,
		dmg: 27,
		speed: 20,
		home: .16,
		radius: 12,
		life: 60,
		corr: .04,
		from: [
			0,
			15,
			9
		],
		bend: .3,
		armor: {
			from: 1,
			to: 40
		},
		noDash: true
	}),
	routes: [[
		"spShot",
		"never",
		["sub", "spMelee"]
	], [
		"spMelee",
		"never",
		["main"]
	]],
	branches: { shot: {
		press: "main",
		to: beam$1({
			start: 12,
			total: 46,
			dmg: 116,
			speed: 7.8,
			from: [
				2.6,
				13,
				8
			],
			glide: {
				from: 1,
				to: 22,
				speed: 2.4,
				toward: "away",
				lift: .7
			}
		})
	} }
}), strings({
	n: chain({
		hold: 11.5,
		stages: [{
			way: "back",
			start: 13,
			spot: [
				0,
				8,
				1
			],
			exit: [
				0,
				41,
				17
			],
			by: 17,
			total: 46,
			dmg: 88,
			reach: 15.5
		}]
	}),
	f: thrust({ stages: [{
		way: "over",
		start: 12,
		spot: [
			0,
			8,
			6
		],
		via: [[
			4,
			0,
			-2,
			27
		]],
		exit: [
			0,
			-22,
			36
		],
		by: 14,
		total: 46,
		dmg: 82,
		reach: 15.5,
		launch: [.3, 1.3]
	}] }),
	s: circle({
		stretch: 62,
		bend: 4,
		stages: [{
			way: "around",
			start: 14,
			via: [[
				-6,
				24,
				20,
				1
			]],
			spot: [
				58,
				8,
				1
			],
			exit: [
				148,
				35,
				11
			],
			by: 16,
			total: 46,
			dmg: 84,
			reach: 15.5,
			arc: 115
		}]
	}),
	b: launch$1({ stages: [{
		way: "back",
		start: 13,
		spot: [
			0,
			8,
			0
		],
		exit: [
			0,
			29,
			29
		],
		by: 14,
		total: 40,
		dmg: 74,
		corr: .2,
		down: 1.7,
		reach: 15.5
	}] }),
	d: through({ stages: [{
		way: "through",
		start: 16,
		spot: [
			0,
			8,
			0
		],
		exit: [
			0,
			-42,
			4.5
		],
		by: 14,
		dmg: 78,
		reach: 15.5
	}] }),
	branches: { lift: {
		press: "melee",
		lever: "back",
		to: launch$1({
			hold: 11.5,
			stages: [{
				way: "rise",
				start: 11,
				via: [[
					-5,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					3
				],
				exit: [
					0,
					10,
					30
				],
				by: 12,
				dmg: 68,
				reach: 15.5
			}]
		})
	} }
}), words({
	name: "FRESNEL",
	kana: "フレネル",
	role: "射撃・交差射撃",
	creed: "光は、曲げた数だけ逃げ道を消す",
	modes: { base: "通常" },
	character: {
		plan: "左右にレンズを置き、一人で三方向から撃って着地の逃げ道を消す",
		gait: "出足は静かで、走り続けると速い。速いまま、なめらかに曲がる",
		strong: [
			"置きレンズがあるあいだ、1発の主射が3本になる",
			"機体ほど太い照射を、撃ちながらレバーで横へ振れる",
			"光の像を走らせ、自分を狙う弾をそちらへ曲げられる"
		],
		weak: [
			"レンズは弾1発で壊れる",
			"像は格闘を欺けず、近づかれたときの手が閃光環しかない",
			"落ちる手がレンズを置いた直後だけ"
		],
		beats: [
			"capstan",
			"limpet",
			"foghorn",
			"ballast"
		],
		fears: ["skipjack", "fid"],
		partner: "近づく敵を止め、レンズを置く時間を作ること",
		unique: "置いたレンズが、自分の主射と溜め撃ちに合わせて別の角度から撃つ",
		assist: "呼ばない。レンズが二人目の射手になる"
	},
	moves: {
		main: ["灯条ライフル", "置きレンズがあれば、同時に別の角度からも撃つ"],
		sub: ["置きレンズ", "左右に2枚置く。主射と溜め撃ちに合わせて撃つ"],
		"sub.fore": ["送りレンズ", "敵の左右まで飛ばして止める。壊されやすい"],
		spShot: ["灯台照射", "機体ほど太い照射。撃っているあいだ、レバーの左右へ振れる"],
		spMelee: ["閃光環", "自分のまわりへ光を弾けさせ、近い敵を吹き飛ばす。盾では防げない"],
		"spMelee.side": ["写し灯", "自分の光の像をレバーの向きへ走らせる。3秒半のあいだ、自分を狙う弾は像へ曲がる。格闘と、真上から落ちる弾は欺けない"],
		chargeShot: ["集光", "太く速い一撃。置きレンズも同時に撃つ"],
		super: ["全灯", "覚醒中の一度きり。光輪で束ねた光で焼き払う"],
		n: ["蹴り返し", "蹴った反動で後ろへ宙返りし、35mほど離れる"],
		f: ["踏み台", "敵を踏んで頭上へ跳び、見下ろせる所へ抜ける"],
		s: ["回し蹴り", "敵の横を回り抜けて、斜め後ろへ離れる"],
		b: ["蹴り上げ"],
		d: ["蹴り抜け"],
		lift: ["灯柱", "蹴り上げて浮かせる。落ちるまでにレンズを置ける"],
		shot: ["焦点", "跳び退きながら撃つ。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/halyard/index.ts
const halyard = machine("halyard", rules({
	cost: 3e3,
	kind: "allround",
	hp: 720,
	gun: [
		2.6,
		13,
		8
	],
	charge: {
		shot: 105,
		melee: 110
	},
	legs: {
		dash: 3.62,
		cruise: 2,
		fade: 15,
		veer: 2.6,
		halt: .09,
		stride: 1,
		snap: 1,
		light: .62,
		float: .42,
		ride: 1.6,
		steer: 1.15,
		low: .65,
		walk: .46,
		turn: 5
	},
	cpu: {
		range: [84, 144],
		melee: .32,
		high: .3,
		hop: .5
	},
	modes: {
		base: {
			speed: 1,
			dashes: 8
		},
		sail: {
			speed: 1.1,
			dashes: 9,
			legs: { cruise: 2.15 }
		}
	},
	main: {
		base: beam$1({
			start: 16,
			total: 34,
			dmg: 72,
			ammo: {
				max: 7,
				reload: 155
			},
			speed: 7.2,
			home: .56,
			radius: 1.2,
			use: {
				for: "poke",
				at: [24, 200],
				weight: 5
			}
		}),
		sail: beam$1({
			start: 13,
			total: 30,
			dmg: 76,
			speed: 8.4,
			home: .6,
			radius: 1.6,
			use: {
				for: "poke",
				at: [20, 200],
				weight: 5
			}
		})
	},
	sub: {
		base: fin({
			start: 12,
			total: 40,
			dmg: 48,
			n: 2,
			gap: 2,
			ammo: {
				max: 2,
				reload: 360
			},
			swap: true,
			from: [
				6,
				15,
				1
			],
			yaw: -62,
			use: {
				for: "poke",
				at: [30, 152],
				weight: 12
			},
			side: fin({
				start: 10,
				total: 34,
				dmg: 64,
				speed: 2.8,
				life: 200,
				until: "down",
				from: [
					-6,
					15,
					1
				],
				yaw: 74,
				pitch: 12,
				phases: [
					{
						for: 16,
						home: 0
					},
					{
						for: 34,
						home: 9,
						speed: .3
					},
					{
						home: 5,
						speed: 7.4,
						seek: true
					}
				],
				use: {
					for: "setup",
					at: [50, 190],
					weight: 2.4
				}
			})
		}),
		sail: fin({
			start: 12,
			total: 38,
			dmg: 46,
			n: 5,
			ammo: {
				max: 2,
				reload: 300
			},
			speed: 5.8,
			home: 0,
			radius: 2.4,
			life: 36,
			corr: .2,
			down: 1.3,
			row: 8,
			from: [
				0,
				11,
				6
			],
			kind: "shot",
			nose: 0,
			use: {
				for: "poke",
				at: [24, 174],
				weight: 3
			}
		})
	},
	spShot: laser({
		start: 26,
		total: 84,
		dmg: 24,
		ammo: {
			max: 1,
			reload: 960
		},
		home: .06,
		radius: 1.7,
		from: [
			2.6,
			13,
			9
		],
		slip: "drift",
		use: {
			for: "punish",
			at: [60, 220],
			weight: 2.2
		},
		side: call({
			start: 8,
			total: 32,
			ammo: {
				max: 2,
				reload: 520
			},
			use: {
				for: "poke",
				at: [30, 150],
				weight: 3.4
			},
			assist: {
				unit: "kedge",
				style: "rush",
				draw: "kedge.main.a",
				act: "kedge.f",
				from: [
					10,
					0,
					4
				],
				hp: 60,
				stay: 110,
				speed: 4,
				approach: 15,
				bend: 2.4,
				fire: [{
					shot: "tracer",
					dmg: 14,
					n: 5,
					gap: 4,
					at: 10,
					from: [
						2.4,
						11,
						6
					]
				}],
				blow: {
					start: 9,
					active: 5,
					total: 40,
					reach: 18,
					down: 2,
					hit: "knock",
					launch: [1.4, 1],
					dmg: 62,
					arc: 40
				}
			}
		})
	}),
	spMelee: {
		base: boat({
			start: 22,
			total: 50,
			dmg: 84,
			ammo: {
				max: 1,
				reload: 660
			},
			from: [
				0,
				4,
				9
			],
			leave: {
				shot: "blaze",
				dmg: 22
			},
			weapon: "shot",
			use: {
				for: "poke",
				at: [40, 170],
				weight: 2.6
			},
			slip: "skid"
		}),
		sail: slide({
			start: 4,
			total: 27,
			cost: 900,
			use: {
				for: "enter",
				at: [20, 200],
				weight: 2.4
			},
			evade: {
				from: 1,
				to: 9
			},
			glide: {
				from: 2,
				to: 18,
				speed: 4.2,
				toward: "lever",
				lift: .15
			}
		})
	},
	chargeShot: lance({
		start: 14,
		total: 52,
		dmg: 95,
		speed: 8.6,
		home: .2,
		radius: 1.5,
		corr: .4,
		down: 5,
		hit: "hard",
		from: [
			2.6,
			13,
			10
		],
		use: {
			for: "punish",
			at: [70, 200],
			weight: 1.2
		}
	}),
	chargeMelee: shift({
		start: 14,
		total: 26,
		ammo: {
			max: 1,
			reload: 1140,
			start: 0
		},
		use: {
			for: "power",
			at: [60, 400],
			weight: 1.6
		},
		mode: {
			set: "sail",
			frames: 600
		}
	}),
	super: laser({
		start: 38,
		total: 120,
		dmg: 29,
		speed: 20,
		radius: 8,
		life: 58,
		corr: .04,
		from: [
			0,
			14,
			9
		],
		armor: {
			from: 1,
			to: 38
		},
		noDash: true
	}),
	routes: [
		[
			"main",
			"fire",
			["melee"],
			"sail"
		],
		[
			"spShot.side",
			"fire",
			["main", "spMelee"]
		],
		[
			"spMelee",
			"start",
			["step", "melee"],
			"sail"
		],
		[
			"chargeMelee",
			"fire",
			["main", "sub"]
		],
		[
			"melee",
			"hit",
			["melee"],
			"sail"
		],
		[
			"b",
			"hit",
			["main"]
		],
		[
			"spShot",
			"never",
			["sub", "spMelee"]
		],
		[
			"spMelee",
			"never",
			["spShot"]
		],
		[
			"chargeShot",
			"never",
			["sub"]
		]
	],
	branches: { shot: {
		press: "main",
		also: [{
			from: ["lift"],
			stages: [1]
		}],
		to: beam$1({
			start: 9,
			total: 42,
			dmg: 105,
			speed: 7.2
		})
	} }
}), strings({
	n: chain({
		bend: 3.6,
		stages: [
			{
				start: 11,
				dmg: 76
			},
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					52,
					26,
					5
				]],
				spot: [
					40,
					8,
					1
				],
				leave: 7,
				exit: [
					6,
					27,
					6.5
				],
				dmg: 64,
				stop: 4
			},
			{
				way: "through",
				start: 11,
				via: [[
					-5,
					-30,
					26,
					6.5
				]],
				spot: [
					-42,
					8,
					1
				],
				exit: [
					-42,
					-38,
					5
				],
				by: 14,
				total: 46,
				dmg: 92,
				reach: 15.5,
				launch: [.8, 1.4]
			}
		]
	}),
	f: thrust({
		hold: 13.5,
		stages: [{
			start: 9,
			dmg: 48,
			reach: 17.5,
			lunge: 2.4
		}, {
			way: "through",
			start: 11,
			via: [[
				-6,
				14,
				30,
				8
			]],
			spot: [
				0,
				8,
				1
			],
			exit: [
				0,
				-46,
				6.5
			],
			by: 14,
			total: 46,
			dmg: 92,
			reach: 15.5,
			hit: "knock",
			launch: [.8, 1.4],
			pin: 44
		}]
	}),
	s: circle({
		bend: 5,
		hold: 13.5,
		stages: [
			{
				start: 11,
				dmg: 70,
				arc: 105
			},
			{
				way: "around",
				start: 11,
				via: [[
					-5,
					60,
					24,
					2
				]],
				spot: [
					100,
					8,
					1
				],
				leave: 7,
				exit: [
					138,
					24,
					8
				],
				dmg: 60,
				arc: 105,
				launch: [.1, 1],
				stop: 4
			},
			{
				way: "around",
				start: 12,
				via: [[
					-6,
					196,
					24,
					11
				]],
				spot: [
					234,
					8,
					3
				],
				exit: [
					272,
					24,
					14
				],
				by: 14,
				total: 46,
				dmg: 88,
				reach: 15.5,
				arc: 115,
				launch: [.9, 1.5]
			}
		]
	}),
	b: pounce({
		rise: 3.5,
		up: 17,
		hold: 2,
		fall: 14,
		along: [
			0,
			2.6,
			2.6
		],
		gap: 12.5,
		blow: { dmg: 84 }
	}),
	d: through({ stages: [{
		way: "through",
		start: 15,
		spot: [
			0,
			8,
			0
		],
		exit: [
			0,
			-46,
			5
		],
		by: 14,
		dmg: 85,
		reach: 15.5
	}] }),
	branches: {
		rush: {
			mode: "sail",
			press: "melee",
			lever: "fore",
			to: flurry({ stages: [
				{
					way: "around",
					start: 9,
					via: [[
						-4,
						40,
						24,
						2
					]],
					spot: [
						56,
						8,
						1
					],
					leave: 6,
					exit: [
						36,
						26,
						8
					],
					dmg: 26,
					launch: [0, 1.5],
					stop: 3
				},
				{
					way: "around",
					start: 9,
					via: [[
						-4,
						-24,
						23,
						6.5
					]],
					spot: [
						-56,
						8,
						2
					],
					leave: 6,
					exit: [
						-36,
						26,
						9.5
					],
					dmg: 26,
					launch: [0, 1.5],
					stop: 3
				},
				{
					way: "around",
					start: 9,
					via: [[
						-4,
						24,
						23,
						8
					]],
					spot: [
						56,
						8,
						2
					],
					leave: 6,
					exit: [
						36,
						26,
						9.5
					],
					dmg: 26,
					launch: [0, 1.6],
					stop: 3
				},
				{
					way: "around",
					start: 9,
					via: [[
						-4,
						-24,
						23,
						8
					]],
					spot: [
						-56,
						8,
						2
					],
					leave: 6,
					exit: [
						-36,
						26,
						9.5
					],
					dmg: 26,
					launch: [0, 1.6],
					stop: 3
				},
				{
					way: "around",
					start: 9,
					via: [[
						-4,
						24,
						23,
						8
					]],
					spot: [
						56,
						8,
						2
					],
					leave: 9,
					exit: [
						30,
						25,
						32
					],
					dmg: 28,
					launch: [0, 1.7],
					stop: 4
				},
				{
					way: "drop",
					start: 17,
					via: [[
						-8,
						0,
						12,
						38
					]],
					spot: [
						0,
						8,
						5
					],
					exit: [
						0,
						7.5,
						-16
					],
					by: 9,
					total: 54,
					dmg: 122,
					reach: 16.5,
					hit: "hard",
					launch: [1, -2.8],
					stop: 12
				}
			] })
		},
		lift: {
			press: "melee",
			lever: "back",
			from: ["n"],
			to: launch$1({ stages: [{
				way: "rise",
				start: 10,
				via: [[
					-5,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					3
				],
				exit: [
					0,
					10,
					32
				],
				by: 11,
				dmg: 68,
				reach: 15.5
			}] })
		}
	}
}), words({
	name: "HALYARD",
	kana: "ハリヤード",
	role: "万能・前衛",
	creed: "帆を張るあいだだけ、誰よりも遠くへ走る",
	modes: {
		base: "巻帆",
		sail: "展帆"
	},
	character: {
		plan: "着地を取りながら展帆を溜め、開いた10秒で前へ出て落とし切る",
		gait: "どの向きへも同じように動け、離しても勢いのまま流れる。展帆では走り続けるほど差が付く",
		strong: [
			"どの距離にも手がある",
			"フィン、火船、呼び出しのどれからも主射で落ちられる",
			"展帆のあいだは主射が速くなり、格闘へ直接つながる"
		],
		weak: [
			"一手の威力が軽い",
			"展帆が溜まるまでは、逃げる相手を捕まえにくい",
			"弾く技も返す技もなく、巻帆では懐から離れる手がない"
		],
		beats: [
			"skipjack",
			"fender",
			"ballast"
		],
		fears: ["cutwater", "kedge"],
		partner: "展帆の10秒に合わせて、もう一人の敵を足止めすること",
		unique: "格闘を溜めると帆を張り、10秒だけ速くなって主射とサブが変わる。攻める時間を自分で決める",
		assist: "KEDGE に撃たせてから突かせ、前へ出るあいだの手を補う"
	},
	moves: {
		main: ["灯火ライフル", "足を止めない基本の射撃"],
		"main.sail": ["帆走ライフル", "帆を張っているあいだの主射。太く速く、格闘へ直接つながる"],
		sub: ["双帆フィン", "左右から挟む2枚。主射とつなぐと足が落ちる"],
		"sub.side": ["置き帆", "レバーの側へ1枚を浮かべる。少し遅れて狙い直し、敵へ走る"],
		"sub.sail": ["帆打ち", "帆をあおり、横一列の5枚を走らせる。曲がらない代わりに、横へ逃げる相手を捕まえる"],
		spShot: ["潮汐照射", "細く長い照射。ダッシュの勢いのまま、滑りながら照らす"],
		"spShot.side": ["ケッジ呼び出し", "連射で足を止め、錨で突き上げる。すぐ主射を撃てば落ちられる"],
		spMelee: ["火船", "燃える無人の船を流す。当たると吹き飛ばし、消えた所に炎が残る"],
		"spMelee.sail": ["間切り", "帆を張っているあいだの特殊格闘。レバーの方向へ鋭く切り返し、弾の狙いを外す"],
		chargeShot: ["帆柱狙撃", "太く速い一撃。強制ダウン"],
		chargeMelee: ["展帆", "10秒間、速度とダッシュ回数が増える"],
		super: ["満帆照射", "覚醒中の一度きり。前方を焼き払う"],
		n: ["上手回し", "左右へ切り返しながら斬り、最後に脇を抜ける"],
		f: ["帆走突き", "突いた勢いのまま、敵の向こうまで斬り抜ける"],
		s: ["下手回し", "敵のまわりを回って昇りながら斬る"],
		b: ["帆降ろし", "高く跳び上がり、帆を畳んで頭上から斬り下ろす。当てれば主射につながる"],
		d: ["抜き胴"],
		rush: ["千灯", "帆を張っているあいだだけ。左右から5度斬り、頭上から斬り落とす"],
		lift: ["帆上げ", "敵と一緒に真上へ昇る。続けて接舷灯火が撃てる"],
		shot: ["接舷灯火", "銃口を押し当てて撃つ。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/harpoon/index.ts
const harpoon = machine("harpoon", rules({
	cost: 2500,
	kind: "allround",
	hp: 710,
	lock: 186,
	gun: [
		-3,
		13,
		6
	],
	charge: {
		shot: 85,
		melee: 105
	},
	legs: {
		dash: 3.6,
		cruise: 1.85,
		fade: 18,
		veer: 1.5,
		halt: .1,
		stride: .85,
		snap: 1.1,
		light: .44,
		float: .2,
		ride: 1,
		steer: .7,
		low: .65,
		walk: .44,
		turn: 4.4
	},
	cpu: {
		range: [74, 134],
		melee: .4,
		high: .26,
		hop: .5
	},
	modes: {
		a: {
			speed: 1,
			dashes: 7
		},
		b: {
			speed: 1.05,
			dashes: 8,
			reach: .78,
			legs: {
				dash: 4,
				fade: 9,
				veer: 2.6,
				halt: .04,
				stride: 1.15,
				snap: 1,
				light: .72,
				float: .75,
				ride: 2.4,
				steer: 2,
				turn: 6
			}
		}
	},
	main: {
		a: spear({
			start: 15,
			total: 34,
			dmg: 76,
			ammo: {
				max: 5,
				reload: 175
			},
			speed: 6,
			life: 80,
			use: {
				for: "poke",
				at: [20, 186],
				weight: 4.4
			}
		}),
		b: spear({
			start: 13,
			total: 34,
			dmg: 52,
			n: 2,
			gap: 6,
			ammo: {
				max: 4,
				reload: 190
			},
			speed: 6.4,
			home: .5,
			life: 80,
			corr: .18,
			down: 1.1,
			swap: true,
			from: [
				-2.6,
				14,
				6
			],
			use: {
				for: "poke",
				at: [20, 186],
				weight: 4.4
			}
		})
	},
	sub: {
		a: wave({
			start: 14,
			total: 42,
			dmg: 67,
			ammo: {
				max: 1,
				reload: 330
			},
			speed: 5,
			home: .5,
			radius: 2.2,
			life: 38,
			corr: .25,
			down: 2,
			hit: "knock",
			from: [
				0,
				12,
				6
			],
			grow: .12,
			use: {
				for: "poke",
				at: [14, 180],
				weight: 1.8
			},
			face: "snap"
		}),
		b: slide({
			start: 6,
			total: 34,
			ammo: {
				max: 1,
				reload: 300
			},
			weapon: "special",
			cost: 700,
			use: {
				for: "enter",
				at: [24, 154],
				weight: 3.4
			},
			face: "snap",
			green: "turn",
			glide: {
				from: 3,
				to: 27,
				speed: 4.2,
				toward: "enemy",
				lift: 0,
				bend: 3
			},
			without: ["slip"]
		})
	},
	spShot: spear({
		start: 18,
		total: 46,
		dmg: 126,
		ammo: {
			max: 1,
			reload: 480
		},
		speed: 7.4,
		home: .4,
		radius: 2,
		down: 2.5,
		hit: "stun",
		from: [
			3,
			14,
			6
		],
		pierce: true,
		leave: {
			shot: "drone",
			look: "spear",
			radius: 2.4,
			hp: 70,
			life: 540,
			speed: 0,
			home: 0,
			relay: ["spMelee.b"],
			child: {
				shot: "spear",
				dmg: 64,
				home: .6,
				down: 1.4,
				corr: .2
			}
		},
		use: {
			for: "punish",
			at: [40, 158],
			weight: 2.6
		},
		mode: {
			set: "b",
			frames: 540
		},
		back: lob({
			start: 18,
			total: 46,
			dmg: 92,
			radius: 2,
			corr: .3,
			down: 2.5,
			from: [
				3,
				15,
				4
			],
			look: "spear",
			blast: 11,
			leave: {
				shot: "drone",
				look: "spear",
				radius: 2.4,
				hp: 70,
				life: 540,
				speed: 0,
				home: 0,
				relay: ["spMelee.b"],
				child: {
					shot: "spear",
					dmg: 64,
					home: .6,
					down: 1.4,
					corr: .2
				}
			},
			use: {
				for: "poke",
				at: [70, 200],
				weight: 1.4
			},
			mode: {
				set: "b",
				frames: 540
			}
		})
	}),
	spMelee: {
		a: net({
			start: 15,
			total: 44,
			dmg: 34,
			ammo: {
				max: 1,
				reload: 480
			},
			from: [
				0,
				12,
				7
			],
			slow: 240,
			use: {
				for: "poke",
				at: [16, 110],
				weight: 3
			}
		}),
		b: shift({
			start: 9,
			total: 26,
			ammo: {
				max: 1,
				reload: 180
			},
			use: {
				for: "setup",
				at: [0, 186],
				weight: 2.4
			},
			mode: { set: "a" }
		})
	},
	chargeShot: missile({
		start: 14,
		total: 52,
		dmg: 37,
		n: 5,
		gap: 4,
		speed: 3.7,
		home: 1.8,
		life: 190,
		phases: [
			{ for: 36 },
			{
				for: 20,
				home: 20,
				speed: .6,
				seek: true
			},
			{
				home: 1.4,
				speed: 5.8
			}
		],
		pitch: 62,
		from: [
			.6,
			14.4,
			-1
		],
		step: {
			pitch: -4,
			from: [
				0,
				-.2,
				-.85
			]
		},
		each: { yaw: [
			10,
			-18,
			26,
			-34,
			42
		] },
		use: {
			for: "poke",
			at: [44, 200],
			weight: 8.8
		}
	}),
	super: ram({
		start: 44,
		total: 92,
		slip: "flow",
		armor: {
			from: 1,
			to: 50
		},
		noDash: true,
		ground: true,
		mode: { set: "a" },
		glide: {
			from: 4,
			to: 46,
			speed: 3.4,
			toward: "enemy",
			lift: 1.5,
			bend: 4
		},
		blow: {
			active: 8,
			reach: 20,
			corr: .5,
			hit: "hard",
			launch: [1.4, -1],
			dmg: 235
		}
	}),
	routes: [
		[
			"main",
			"fire",
			["melee"]
		],
		[
			"sub",
			"fire",
			["spMelee", "melee"],
			"a"
		],
		[
			"sub",
			"start",
			["melee", "step"],
			"b"
		],
		[
			"sub",
			"fire",
			["main"],
			"b"
		],
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"chargeShot",
			"fire",
			["melee"]
		],
		[
			"chargeShot",
			"last",
			["main"]
		],
		[
			"sub",
			"never",
			["spShot"]
		],
		[
			"chargeShot",
			"never",
			["sub"]
		]
	],
	branches: { shot: {
		press: "main",
		mode: "a",
		to: spear({
			start: 9,
			total: 42,
			dmg: 118,
			speed: 7.4,
			from: [
				3,
				13,
				6
			],
			mode: {
				set: "b",
				frames: 540
			},
			feed: "spShot"
		})
	} }
}), strings({
	n: chain({
		stretch: 98,
		track: 76,
		hold: 15,
		stages: [
			{
				start: 12,
				dmg: 62,
				reach: 17,
				arc: 40,
				lunge: 1.8
			},
			{
				way: "around",
				start: 14,
				via: [[
					-7,
					48,
					28,
					9.5
				]],
				spot: [
					96,
					11,
					1
				],
				leave: 8,
				exit: [
					142,
					30,
					9.5
				],
				dmg: 54,
				reach: 18,
				arc: 95,
				launch: [.2, .6],
				stop: 4
			},
			{
				way: "through",
				start: 13,
				via: [[
					-6,
					158,
					39,
					14
				]],
				spot: [
					160,
					11,
					1
				],
				exit: [
					160,
					-40,
					2
				],
				by: 14,
				total: 48,
				dmg: 82,
				reach: 18,
				launch: [.9, 1.4]
			}
		]
	}),
	f: thrust({
		stretch: 134,
		track: 104,
		early: .3,
		ramp: 34,
		speed: 4,
		hold: 15,
		stages: [{
			start: 11,
			dmg: 46,
			reach: 20,
			arc: 28,
			lunge: 2.6,
			hit: "stun",
			launch: [0, 0],
			grip: {
				how: "skewer",
				at: [
					0,
					1,
					10
				]
			}
		}, {
			way: "carry",
			start: 17,
			spot: [
				0,
				-42,
				0
			],
			exit: [
				0,
				6,
				0
			],
			by: 9,
			total: 48,
			dmg: 78,
			reach: 19,
			hit: "hard",
			launch: [2.8, 1.1],
			stop: 9
		}]
	}),
	s: circle({
		track: 64,
		bend: 4,
		hold: 15,
		stages: [
			{
				start: 12,
				dmg: 60,
				reach: 18,
				arc: 130
			},
			{
				way: "around",
				start: 14,
				via: [[
					-7,
					62,
					28,
					1
				]],
				spot: [
					112,
					11,
					0
				],
				leave: 8,
				exit: [
					160,
					29,
					2
				],
				dmg: 52,
				reach: 18,
				arc: 130,
				launch: [.4, .6],
				stop: 5
			},
			{
				way: "around",
				start: 14,
				via: [[
					-7,
					222,
					28,
					8
				]],
				spot: [
					272,
					11,
					1
				],
				exit: [
					318,
					29,
					5
				],
				by: 14,
				total: 48,
				dmg: 76,
				reach: 18,
				arc: 130,
				launch: [1.2, 1.4]
			}
		]
	}),
	b: pounce({
		rise: 2.6,
		up: 15,
		hold: 1,
		fall: 12,
		gather: 4,
		along: [
			-2.6,
			0,
			7
		],
		gap: 11,
		blow: {
			reach: 17.5,
			dmg: 78,
			arc: 60
		}
	}),
	d: through({ stages: [{
		way: "through",
		start: 15,
		spot: [
			0,
			11,
			0
		],
		exit: [
			0,
			-43,
			2
		],
		by: 14,
		total: 42,
		dmg: 76,
		reach: 18,
		arc: 60
	}] }),
	branches: {
		lift: {
			press: "melee",
			lever: "back",
			from: ["n"],
			to: launch$1({
				hold: 15,
				stages: [{
					way: "rise",
					start: 11,
					via: [[
						-6,
						0,
						24,
						0
					]],
					spot: [
						0,
						10,
						4
					],
					exit: [
						0,
						12,
						35
					],
					by: 11,
					dmg: 66,
					reach: 17
				}]
			})
		},
		deep: {
			press: "spMelee",
			to: combo({ stages: [
				{
					way: "stay",
					start: 10,
					spot: [
						0,
						10,
						0
					],
					leave: 6,
					exit: [
						0,
						9,
						0
					],
					dmg: 40,
					reach: 18,
					hit: "stun",
					launch: [0, 0],
					stop: 5,
					grip: {
						how: "skewer",
						at: [
							0,
							1,
							9
						]
					}
				},
				{
					way: "rise",
					start: 9,
					spot: [
						0,
						8,
						9
					],
					active: 17,
					leave: 18,
					exit: [
						60,
						5,
						34
					],
					hits: 5,
					every: 4,
					dmg: 12,
					hit: "stun",
					launch: [0, 0],
					stop: 2,
					grip: {
						how: "lift",
						at: [
							0,
							10,
							6
						]
					}
				},
				{
					way: "drop",
					start: 16,
					spot: [
						60,
						11,
						30
					],
					exit: [
						60,
						44,
						19
					],
					by: 14,
					total: 62,
					dmg: 155,
					reach: 19,
					hit: "hard",
					launch: [2.6, -3],
					stop: 12
				}
			] })
		}
	}
}), words({
	name: "HARPOON",
	kana: "ハープーン",
	role: "槍・中距離",
	creed: "投げた槍は、手ぶらの理由になる",
	modes: {
		a: "槍",
		b: "素手"
	},
	character: {
		plan: "打ち上げ銛と腕銛で足を止め、大銛を投げて当てたら綱を伝って飛び込む",
		gait: "槍を持つあいだは重く、まっすぐ踏み込む。素手では軽く浮き、空中で大きく曲がる",
		strong: [
			"背中から打ち上げる5本の銛が、相手の頭上から追いかける",
			"投げた槍は残り、手繰ると敵の背中からもう一度貫く",
			"格闘の届く距離が全機でいちばん長く、先に触れる"
		],
		weak: [
			"格闘の威力が低い",
			"槍を投げているあいだは格闘が短くなる",
			"残した槍を壊されると、手繰っても刺せない"
		],
		beats: [
			"sextant",
			"cutwater",
			"skipjack"
		],
		fears: [
			"ballast",
			"outrigger",
			"limpet"
		],
		partner: "槍が刺さって止まった敵を、一緒に追うこと",
		unique: "投げた槍は落ちた所に突き立ち、手ぶらのあいだは技が変わる。手繰ると、槍が敵を貫いて手元へ戻る",
		assist: "呼ばない。投げた槍と綱が次の手になる",
		exception: "射撃派生は槍を手放し、素手になる。すぐ終わる強制ダウンの代わりに、槍が戻るまで格闘が短くなる"
	},
	moves: {
		"main.a": ["腕銛", "太い銛を1本撃つ。槍はそのまま"],
		"main.b": ["背負い銛", "背中の銛を2本続けて投げる"],
		"sub.a": ["石突き払い", "槍を返して払い、進むほど広がる風圧を飛ばす。当たると吹き飛ばす"],
		"sub.b": ["綱伝い", "刺した槍の綱をたぐって相手へ飛び込む"],
		spShot: ["大銛投げ", "握った槍を投げる。当たると痺れさせて貫き、落ちた所に残る。取り戻すまで素手になる"],
		"spShot.back": ["山なり投げ", "障害物を越えて落とし、1発で吹き飛ばす。落ちた所に残る"],
		"spMelee.a": ["投げ網", "広がる網を投げる。かかった敵は痺れ、そのあと4秒のあいだ足が鈍る"],
		"spMelee.b": ["手繰り", "突き立った槍を引き抜く。敵のいる所を貫いてから手元へ戻る"],
		chargeShot: ["打ち上げ銛", "背中から5本を空へ打ち上げる。頭上で止まって狙い直し、一気に落ちる"],
		super: ["鯨落とし", "覚醒中の一度きり。高く跳び、槍ごと落ちる"],
		n: ["手繰り突き", "突いてから敵の裏へ回り、綱を手繰って脇を抜ける"],
		f: ["串刺し", "突き刺したまま50mほど運び、突き放す"],
		s: ["大払い", "長い槍を振り抜きながら、敵のまわりを大きく回る"],
		b: ["銛落とし", "後ろへ宙返りして跳び上がり、槍ごと斜めに突っ込む"],
		d: ["突き抜け"],
		lift: ["潮吹き", "敵と一緒に真上へ昇る"],
		deep: ["深打ち", "槍を深く刺して高く担ぎ上げ、投げ落とす。一撃で大きく削るが、終わるまで何もできない"],
		shot: ["打ち込み", "槍を打ち込んで手放す。すぐ終わる強制ダウンだが、素手になる"]
	}
}));
// src/tuning/machines/kedge/index.ts
const kedge = machine("kedge", rules({
	cost: 1500,
	kind: "artillery",
	hp: 570,
	gun: [
		0,
		11,
		6
	],
	charge: {
		shot: 100,
		melee: 110
	},
	legs: {
		dash: 3.6,
		cruise: 1.75,
		fade: 8,
		veer: 3.6,
		halt: .95,
		stride: .75,
		snap: 1.15,
		light: .34,
		float: .05,
		ride: .7,
		steer: 1.2,
		low: .65,
		walk: .52,
		turn: 5.6
	},
	cpu: {
		range: [110, 180],
		melee: .16,
		high: .3,
		hop: .4
	},
	modes: {
		a: {
			speed: 1.03,
			dashes: 6
		},
		b: {
			speed: .92,
			dashes: 6,
			legs: {
				dash: 3,
				cruise: 1.8,
				veer: 1.6,
				halt: 1,
				stride: .6,
				snap: .95,
				turn: 3.2
			}
		}
	},
	main: {
		a: tracer({
			start: 10,
			total: 26,
			dmg: 19,
			n: 4,
			gap: 4,
			ammo: {
				max: 50,
				reload: 330,
				mode: "all"
			},
			speed: 6,
			home: .5,
			life: 60,
			corr: .06,
			from: [
				2.4,
				11,
				6
			],
			use: {
				for: "poke",
				at: [24, 235],
				weight: 5
			},
			arc: 115
		}),
		b: lance({
			start: 18,
			total: 44,
			dmg: 80,
			ammo: {
				max: 5,
				reload: 54,
				mode: "hand"
			},
			speed: 10.5,
			home: .22,
			radius: 1,
			life: 60,
			corr: .35,
			down: 2.5,
			hit: "knock",
			from: [
				2.4,
				11,
				10
			],
			use: {
				for: "poke",
				at: [60, 294],
				weight: 5
			},
			move: "stop",
			slip: "skid",
			face: "follow"
		})
	},
	sub: {
		a: mine({
			start: 10,
			total: 30,
			dmg: 60,
			n: 3,
			gap: 4,
			ammo: {
				max: 1,
				reload: 600
			},
			speed: 0,
			radius: 7,
			life: 540,
			corr: .2,
			down: 1,
			hit: "stun",
			from: [
				0,
				11,
				-4
			],
			look: "mine",
			blast: 8,
			rope: 13,
			use: {
				for: "setup",
				at: [20, 176],
				weight: 2
			},
			face: "keep"
		}),
		b: shell({
			start: 12,
			total: 42,
			dmg: 44,
			n: 5,
			ammo: {
				max: 2,
				reload: 320,
				mode: "each"
			},
			speed: 6,
			home: .1,
			life: 20,
			corr: .1,
			down: 1.3,
			fan: 5,
			use: {
				for: "ward",
				at: [0, 60],
				weight: 3
			},
			face: "snap"
		})
	},
	spShot: lob({
		start: 24,
		total: 58,
		dmg: 112,
		ammo: {
			max: 1,
			reload: 720
		},
		look: "hook",
		radius: 5,
		blast: 14,
		corr: .35,
		down: 3,
		from: [
			0,
			20,
			5
		],
		use: {
			for: "punish",
			at: [50, 235],
			weight: 2.4
		},
		slip: "skid",
		back: shift({
			start: 10,
			total: 36,
			ammo: {
				max: 1,
				reload: 1020
			},
			use: {
				for: "aid",
				at: [0, 400],
				weight: .67
			},
			tow: true
		})
	}),
	spMelee: shift({
		start: 6,
		total: 20,
		use: {
			for: "power",
			at: [0, 400],
			weight: .31
		},
		mode: { toggle: true }
	}),
	chargeShot: call({
		start: 8,
		total: 30,
		ammo: {
			max: 1,
			reload: 480
		},
		use: {
			for: "setup",
			at: [60, 300],
			weight: 1.9
		},
		slip: "flow",
		assist: {
			unit: "barge",
			style: "follow",
			act: "kedge.chargeShot",
			from: [
				11,
				15,
				-2
			],
			hp: 1,
			stay: 480,
			shots: 4,
			speed: 3.4,
			with: ["main.a", "main.b"],
			shot: {
				shot: "beam",
				dmg: 43,
				speed: 6,
				home: .42,
				corr: .2,
				down: 1.2
			},
			twin: true
		}
	}),
	super: drone({
		start: 21,
		total: 55,
		n: 6,
		until: "stun",
		speed: 0,
		home: 0,
		radius: 2.4,
		look: "drone",
		shots: 7,
		child: {
			shot: "beam",
			dmg: 26,
			home: .5
		},
		each: {
			from: [
				[
					-27,
					14,
					-3
				],
				[
					-18,
					16,
					-3
				],
				[
					-9,
					18,
					-3
				],
				[
					9,
					18,
					-3
				],
				[
					18,
					16,
					-3
				],
				[
					27,
					14,
					-3
				]
			],
			delay: [
				10,
				15,
				20,
				30,
				35,
				40
			]
		},
		use: {
			for: "setup",
			at: [40, 300],
			weight: 1
		},
		armor: {
			from: 1,
			to: 23
		},
		noDash: true
	}),
	routes: [
		[
			"sub",
			"fire",
			["main"],
			"a"
		],
		[
			"spShot",
			"fire",
			["main"],
			"a"
		],
		[
			"spShot.back",
			"start",
			["sub", "step"]
		],
		[
			"chargeShot",
			"fire",
			["main"],
			"a"
		],
		[
			"spShot",
			"never",
			["spMelee"]
		]
	],
	branches: {
		volley: {
			press: "main",
			mode: "a",
			to: tracer({
				start: 8,
				total: 56,
				dmg: 17,
				n: 8,
				gap: 3,
				speed: 6,
				corr: .03,
				down: .05,
				hit: "stagger",
				from: [
					2.4,
					11,
					6
				],
				last: {
					down: 5,
					hit: "hard"
				},
				without: ["flinch"]
			})
		},
		slug: {
			press: "main",
			mode: "b",
			to: lance({
				start: 11,
				total: 44,
				dmg: 118,
				speed: 10.5,
				life: 6,
				from: [
					2.4,
					11,
					8
				]
			})
		},
		second: {
			from: ["main"],
			press: "main",
			mode: "b",
			when: "fire",
			to: lance({
				start: 13,
				total: 42,
				dmg: 80,
				speed: 10.5,
				home: .22,
				radius: 1,
				life: 60,
				corr: .35,
				down: 2.5,
				hit: "knock",
				from: [
					2.4,
					11,
					10
				],
				use: {
					for: "poke",
					at: [60, 294],
					weight: 4
				},
				slip: "skid",
				feed: "main.b"
			})
		}
	}
}), strings({
	n: chain({
		stretch: 72,
		hold: 11.5,
		stages: [{
			way: "around",
			start: 14,
			spot: [
				28,
				9,
				1
			],
			via: [[
				7,
				88,
				15,
				5.5
			]],
			exit: [
				172,
				33,
				11
			],
			by: 16,
			total: 46,
			dmg: 82,
			reach: 16.5
		}]
	}),
	f: thrust({ stages: [{
		way: "over",
		start: 13,
		spot: [
			0,
			8,
			5
		],
		via: [[
			4,
			0,
			-2,
			26
		]],
		exit: [
			0,
			-29,
			14
		],
		by: 14,
		total: 46,
		dmg: 84,
		reach: 16.5,
		launch: [.3, 1.3]
	}] }),
	s: circle({ stages: [{
		way: "around",
		start: 14,
		spot: [
			16,
			13,
			0
		],
		active: 16,
		leave: 18,
		exit: [
			240,
			18,
			4
		],
		total: 50,
		dmg: 28,
		hit: "stun",
		launch: [0, 0],
		far: true,
		reach: 15,
		arc: 180,
		hits: 3,
		every: 6,
		end: {
			dmg: 40,
			hit: "knock",
			launch: [.5, 1.6],
			pin: 78
		},
		without: ["pin"]
	}] }),
	b: launch$1({ stages: [{
		way: "back",
		start: 14,
		spot: [
			0,
			8,
			0
		],
		exit: [
			0,
			33,
			17
		],
		by: 14,
		total: 42,
		dmg: 74,
		corr: .2,
		down: 1.7,
		reach: 15.5
	}] }),
	d: through({ stages: [{
		way: "through",
		start: 16,
		spot: [
			0,
			8,
			0
		],
		exit: [
			0,
			-46,
			2
		],
		by: 14,
		dmg: 77,
		reach: 15.5
	}] })
}), words({
	name: "KEDGE",
	kana: "ケッジ",
	role: "支援・換装",
	creed: "小さな錨が、大きな船を動かす",
	modes: {
		a: "曳航",
		b: "投錨"
	},
	character: {
		plan: "曳航で散らしながら相方を助け、投錨に替えて遠くの着地を撃つ",
		gait: "小さく曲がり、離せばその場で止まる。投錨では一歩が短く、重くなる",
		strong: [
			"攻撃を受けている相方を引き抜ける",
			"寄る相手を、曳航の連射と投錨の散弾で止められる",
			"投錨の長砲は全機の主射でいちばん速い"
		],
		weak: [
			"投錨の主射は足が止まり、遠くから撃つ相手に狙われる",
			"落ちるには換装で曳航へ戻るしかなく、その間は無防備",
			"曳航の連射は1発が軽く、まとまった威力は投錨に頼る"
		],
		beats: [
			"halyard",
			"cutwater",
			"davit"
		],
		fears: ["capstan", "bollard"],
		partner: "前で戦い続けること。捕まったら引き抜く",
		unique: "曳航(連射と機雷、よく動く)と投錨(長砲と散弾、足が止まる)を切り替える",
		assist: "艀を2艘、手元へ呼ぶ。主射を撃つたびに一緒に撃つ"
	},
	moves: {
		"main.a": ["連射銃", "3発でよろける連射。走りながら撃つ"],
		"main.b": ["長砲", "射程いっぱいまで届く速い一発。足が止まる。撃ち切ったあともう一度押すと、硬直を消して装填する"],
		"sub.a": ["浮標機雷", "綱で3つ引いて走る。9秒のあいだ付いてきて、触れた敵を痺れさせる"],
		"sub.b": ["散弾錨", "近づく敵を吹き飛ばす"],
		spShot: ["大錨投げ", "機体ほどもある錨を山なりに投げ落とす。落ちた所のまわりも吹き飛ばす"],
		"spShot.back": ["曳索", "攻撃を受けている相方を引き抜く"],
		spMelee: ["換装", "曳航(連射と機雷)と投錨(長砲と散弾)を切り替える"],
		chargeShot: ["艀呼び", "2艘が付いてきて、主射のたびに一緒に撃つ"],
		super: ["船団", "覚醒中の一度きり。六艘で撃ち続ける"],
		n: ["錨回り", "錨を打ち込み、敵を軸に後ろまで回る"],
		f: ["錨渡り", "錨を引っかけて、敵の頭上を渡る"],
		s: ["鎖回し", "敵のまわりを滑りながら、離れた所から鎖を3度当てる"],
		b: ["跳ね上げ"],
		d: ["蹴り抜け"],
		volley: ["至近連射", "弾倉を使わずに8発を浴びせる。最後の1発で強制ダウン"],
		slug: ["至近長砲", "長砲を押し当てて撃つ。すぐ終わる強制ダウン"],
		second: ["二の砲", "長砲を撃った直後にもう一度押すと、続けて撃つ"]
	}
}));
// src/tuning/machines/limpet/index.ts
const limpet = machine("limpet", rules({
	cost: 1500,
	kind: "artillery",
	hp: 520,
	gun: [
		0,
		15,
		-4
	],
	charge: {
		shot: 105,
		melee: 110
	},
	legs: {
		dash: 3,
		cruise: 1.6,
		fade: 6,
		veer: 2.2,
		halt: .95,
		stride: .6,
		snap: .9,
		light: .04,
		float: .1,
		ride: .5,
		steer: .4,
		low: .8,
		walk: .34,
		turn: 4,
		crawler: true
	},
	cpu: {
		range: [108, 178],
		melee: .12,
		high: .1,
		hop: .2
	},
	modes: { base: {
		speed: 1,
		dashes: 6
	} },
	main: { base: shell({
		start: 14,
		total: 34,
		dmg: 38,
		n: 2,
		gap: 4,
		ammo: {
			max: 8,
			reload: 120
		},
		speed: 5.7,
		home: .42,
		radius: 1.1,
		life: 84,
		corr: .16,
		hit: "stagger",
		swap: true,
		from: [
			3.4,
			8,
			5
		],
		use: {
			for: "poke",
			at: [20, 235],
			weight: 3
		}
	}) },
	sub: { base: mine({
		start: 12,
		total: 36,
		dmg: 52,
		n: 3,
		gap: 3,
		ammo: {
			max: 1,
			reload: 480
		},
		speed: 1.9,
		radius: 5,
		life: 520,
		corr: .2,
		down: 1.3,
		fan: -38,
		row: 4,
		from: [
			0,
			9,
			4
		],
		crawl: .72,
		blast: 7,
		pitch: 12,
		use: {
			for: "poke",
			at: [10, 110],
			weight: 1.7
		},
		back: lob({
			start: 14,
			total: 40,
			dmg: 20,
			radius: 1.6,
			blast: 5,
			down: .4,
			hit: "stagger",
			twin: true,
			from: [
				4,
				14,
				2
			],
			yaw: -10,
			leave: {
				shot: "drone",
				look: "barnacle",
				radius: 2,
				life: 900,
				speed: 0,
				home: 0,
				delay: 40,
				wary: 56,
				child: {
					shot: "barnacle",
					dmg: 50,
					speed: 3.6,
					home: 1.7,
					radius: 2.2,
					life: 60,
					blast: 6,
					down: 1.4,
					hit: "stagger"
				}
			},
			use: {
				for: "setup",
				at: [40, 226],
				weight: 2.4
			}
		})
	}) },
	spShot: lob({
		start: 18,
		total: 52,
		dmg: 62,
		n: 4,
		gap: 5,
		ammo: {
			max: 1,
			reload: 580
		},
		radius: 1.5,
		corr: .2,
		down: 1.6,
		fan: 6,
		blast: 10,
		leave: {
			shot: "blaze",
			dmg: 18,
			radius: 7,
			life: 150
		},
		use: {
			for: "poke",
			at: [50, 235],
			weight: 2.2
		},
		slip: "skid"
	}),
	spMelee: guard({
		start: 6,
		total: 80,
		ammo: {
			max: 1,
			reload: 540
		},
		cost: 600,
		use: {
			for: "ward",
			at: [30, 400],
			weight: 1.8
		},
		slip: "skid",
		barrier: {
			from: 6,
			to: 70,
			around: true
		}
	}),
	chargeShot: drone({
		start: 12,
		total: 36,
		ammo: {
			max: 1,
			reload: 660
		},
		speed: 0,
		home: 0,
		radius: 2.4,
		life: 420,
		from: [
			0,
			3,
			7
		],
		look: "barnacle",
		every: 62,
		delay: 40,
		shots: 6,
		child: {
			shot: "shell",
			dmg: 38
		},
		use: {
			for: "setup",
			at: [30, 235],
			weight: 4.1
		},
		slip: "flow",
		face: "keep",
		cuts: { spMelee: "never" }
	}),
	super: lob({
		start: 15,
		total: 73,
		dmg: 50,
		n: 10,
		gap: 4,
		corr: .1,
		hit: "stagger",
		blast: 9,
		each: { yaw: [
			-4,
			0,
			4,
			-1,
			3,
			-3,
			1
		] },
		last: {
			yaw: 0,
			dmg: 120,
			hit: "hard",
			blast: 18
		},
		use: {
			for: "setup",
			at: [20, 226],
			weight: 1
		},
		armor: {
			from: 1,
			to: 60
		},
		noDash: true,
		fire: [{
			shot: "mine",
			dmg: 43,
			n: 6,
			gap: 3,
			corr: .2,
			hit: "stagger",
			at: 17,
			speed: 1.2,
			fan: -24,
			row: 2.4,
			from: [
				0,
				9,
				4
			],
			crawl: .72,
			blast: 7,
			pitch: 14
		}]
	}),
	routes: [[
		"sub",
		"never",
		["main"]
	], [
		"spMelee",
		"never",
		["main"]
	]],
	branches: {
		mouth: {
			from: ["spMelee"],
			press: "main",
			when: "fire",
			to: shell({
				start: 12,
				total: 58,
				dmg: 88,
				speed: 8.4,
				home: .25,
				radius: 1.4,
				life: 60,
				down: 2,
				hit: "stagger",
				from: [
					0,
					5.5,
					5
				],
				use: {
					for: "poke",
					at: [24, 235],
					weight: 6
				},
				barrier: {
					from: 0,
					to: 46,
					around: true
				},
				loop: {
					from: 8,
					to: 40,
					max: 3
				},
				feed: "main"
			})
		},
		shot: {
			press: "main",
			to: barnacle({
				start: 11,
				total: 44,
				dmg: 102,
				from: [
					3.4,
					8,
					6
				]
			})
		}
	}
}), strings({
	n: chain({
		hold: 11.5,
		stages: [{
			way: "cling",
			start: 14,
			spot: [
				0,
				7,
				3
			],
			active: 12,
			leave: 12,
			via: [[
				10,
				0,
				7,
				3
			]],
			exit: [
				0,
				36,
				16
			],
			by: 27,
			total: 50,
			dmg: 26,
			hit: "stun",
			launch: [0, 0],
			reach: 15.5,
			hits: 2,
			every: 10,
			end: {
				dmg: 54,
				hit: "knock",
				launch: [.5, 1.6],
				pin: 78
			},
			without: ["pin"]
		}]
	}),
	f: thrust({ stages: [{
		way: "back",
		start: 12,
		spot: [
			0,
			7,
			0
		],
		exit: [
			0,
			34,
			17
		],
		by: 15,
		total: 46,
		dmg: 74,
		reach: 15.5
	}] }),
	s: circle({
		bend: 3.2,
		stages: [{
			way: "cling",
			start: 16,
			via: [[
				-9,
				28,
				9,
				2
			], [
				-4,
				86,
				7,
				3
			]],
			spot: [
				128,
				7,
				3
			],
			exit: [
				172,
				29,
				10
			],
			by: 15,
			total: 46,
			dmg: 72,
			reach: 15.5,
			arc: 120
		}]
	}),
	b: smash({ stages: [{
		way: "drop",
		start: 16,
		via: [[
			-8,
			0,
			13,
			22
		]],
		spot: [
			0,
			7,
			5
		],
		exit: [
			0,
			9,
			-12
		],
		by: 8,
		total: 44,
		dmg: 72,
		reach: 15.5,
		stop: 10
	}] }),
	d: through({
		hold: 11.5,
		stages: [{
			way: "carry",
			start: 14,
			spot: [
				0,
				7,
				0
			],
			exit: [
				0,
				-18,
				0
			],
			by: 15,
			total: 42,
			dmg: 68,
			reach: 15.5,
			launch: [1.1, 1.8]
		}]
	})
}), words({
	name: "LIMPET",
	kana: "リンペット",
	role: "設置・籠城",
	creed: "ここと決めたら、波のほうが退く",
	modes: { base: "通常" },
	character: {
		plan: "砲台と這い貝で場所を作り、来た相手の弾を殻で弾きながら追い返す",
		gait: "短く走り、吸い付くように止まる。足も昇るのも全機でいちばん遅い",
		strong: [
			"殻は全方向の射撃を弾き、閉じたまま口から撃ち返せる",
			"砲台と貝が、自分が逃げているあいだも撃つ",
			"地上を走るあいだは着地をしなくてよい"
		],
		weak: [
			"落ちる手が一つもない",
			"殻は格闘を防げない",
			"足が全機でいちばん遅い"
		],
		beats: ["harpoon"],
		fears: ["fresnel", "davit"],
		partner: "作った場所へ敵を連れてくること",
		unique: "殻を閉じると、その場で砲台になる。撃った弾は炎や貝になって地面に残り、来る道を減らす",
		assist: "呼ばない。据えた砲台がその役をする"
	},
	moves: {
		main: ["双管銃", "左右の腕から1発ずつ"],
		sub: ["這い貝", "近い敵へ這い寄って爆ぜる3つ"],
		"sub.back": ["待ち貝", "敵の左右へ2つ投げる。15秒のあいだ残り、56m以内に来た敵へ跳びついて爆ぜる"],
		spShot: ["殻砲", "殻のてっぺんから山なりに4発。落ちた所が燃え続ける"],
		spMelee: ["殻ごもり", "殻をかぶって全方向の射撃を弾く。主射を続けると、閉じたまま撃てる"],
		chargeShot: ["貝砲台", "その場に据えて撃たせる"],
		super: ["大繁殖", "覚醒中の一度きり。殻砲と這い貝をばらまく"],
		n: ["貼り付き", "敵に貼り付いて2度打ち、蹴って離れる"],
		f: ["頭突き", "殻で突き、反動で後ろへ跳ぶ"],
		s: ["這い回り", "敵の体を這って後ろへ回り、突き飛ばす"],
		b: ["殻落とし"],
		d: ["体当たり"],
		mouth: ["殻口砲", "殻を閉じたまま、口から速い弾を撃つ。押し続けると3発まで撃てる"],
		shot: ["貝付け", "貝を押し付けて爆ぜさせる。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/outrigger/index.ts
const outrigger = machine("outrigger", rules({
	cost: 2e3,
	kind: "gunner",
	hp: 670,
	gun: [
		4.6,
		8.9,
		9.8
	],
	charge: {
		shot: 100,
		melee: 110
	},
	legs: {
		dash: 2.9,
		cruise: 1.82,
		fade: 13,
		veer: 1.7,
		halt: .35,
		stride: .95,
		snap: .75,
		light: .4,
		float: .8,
		ride: .8,
		steer: .7,
		low: .66,
		walk: .4,
		turn: 3.8
	},
	cpu: {
		range: [102, 178],
		melee: .12,
		high: .3,
		hop: .36,
		fly: .74
	},
	modes: {
		base: {
			speed: 1,
			dashes: 6
		},
		away: {
			speed: .95,
			dashes: 6,
			legs: {
				veer: 1,
				halt: .7,
				stride: .85,
				turn: 3
			}
		}
	},
	main: {
		base: bolt({
			start: 13,
			total: 32,
			dmg: 56,
			ammo: {
				max: 12,
				reload: 72
			},
			home: .44,
			use: {
				for: "poke",
				at: [20, 225],
				weight: 5
			},
			loop: {
				from: 13,
				to: 29,
				swap: true
			},
			arc: 80
		}),
		away: bolt({
			start: 13,
			total: 32,
			dmg: 51,
			away: [
				30,
				11,
				4
			],
			use: {
				for: "poke",
				at: [20, 225],
				weight: 5
			},
			loop: {
				from: 13,
				to: 29,
				swap: true
			},
			arc: 120
		})
	},
	sub: { base: torpedo({
		start: 13,
		total: 40,
		dmg: 31,
		n: 3,
		gap: 3,
		ammo: {
			max: 2,
			reload: 400,
			mode: "each"
		},
		life: 200,
		phases: [
			{ for: 26 },
			{
				for: 20,
				home: 20,
				speed: .7,
				seek: true
			},
			{
				home: 1.4,
				speed: 5.2
			}
		],
		twin: true,
		yaw: -26,
		pitch: 12,
		from: [
			1.25,
			11.5,
			4.2
		],
		step: {
			yaw: -10,
			pitch: 8,
			from: [
				.95,
				0,
				0
			]
		},
		use: {
			for: "poke",
			at: [40, 225],
			weight: 1.9
		}
	}) },
	spShot: shift({
		start: 8,
		total: 24,
		use: {
			for: "power",
			at: [60, 400],
			weight: .67
		},
		mode: { toggle: true },
		fore: laser({
			start: 22,
			total: 80,
			dmg: 17,
			ammo: {
				max: 1,
				reload: 900
			},
			home: .42,
			life: 42,
			corr: .045,
			down: .35,
			twin: true,
			from: [
				5.9,
				8,
				10.6
			],
			away: [
				30,
				11,
				4
			],
			yaw: -9,
			use: {
				for: "punish",
				at: [50, 225],
				weight: 2.4
			}
		})
	}),
	spMelee: ram({
		start: 14,
		total: 46,
		ammo: {
			max: 1,
			reload: 300
		},
		weapon: "special",
		cost: 500,
		use: {
			for: "ward",
			at: [0, 20],
			weight: 3
		},
		slip: "skid",
		armor: {
			from: 1,
			to: 20
		},
		blow: {
			active: 6,
			total: 46,
			reach: 20,
			down: 2,
			hit: "knock",
			launch: [2.2, 1.1],
			dmg: 74
		}
	}),
	chargeShot: shell({
		start: 16,
		total: 48,
		dmg: 72,
		speed: 7.4,
		home: .3,
		radius: 1.6,
		down: 2.5,
		twin: true,
		away: [
			30,
			11,
			4
		],
		blast: 5,
		use: {
			for: "punish",
			at: [40, 225],
			weight: 2.2
		}
	}),
	super: bolt({
		start: 28,
		total: 124,
		dmg: 48,
		n: 7,
		gap: 9,
		speed: 6.8,
		radius: 1.5,
		corr: .05,
		twin: true,
		from: [
			18,
			11,
			4
		],
		step: { from: [
			2,
			0,
			0
		] },
		slip: "plant",
		armor: {
			from: 1,
			to: 28
		},
		noDash: true,
		fire: [{
			shot: "lance",
			dmg: 112,
			at: 92,
			from: [
				0,
				11,
				3
			]
		}]
	}),
	morph: {
		speed: 2.2,
		burst: 3.2,
		climb: .7,
		dive: .95,
		cost: 620,
		drain: 16,
		slide: 22,
		turn: 2.1,
		main: bolt({
			start: 9,
			total: 26,
			dmg: 51,
			home: .6,
			from: [
				6.4,
				3.4,
				6.7
			],
			nose: 60,
			use: {
				for: "poke",
				at: [30, 212],
				weight: 5
			},
			loop: {
				from: 9,
				to: 24,
				swap: true
			},
			feed: "main"
		}),
		sub: torpedo({
			start: 10,
			total: 30,
			dmg: 31,
			n: 3,
			gap: 3,
			twin: true,
			yaw: -26,
			pitch: 12,
			from: [
				2.75,
				5.6,
				4.4
			],
			step: {
				yaw: -10,
				pitch: 8,
				from: [
					.95,
					0,
					0
				]
			},
			use: {
				for: "poke",
				at: [40, 212],
				weight: 3.6
			},
			feed: "sub"
		}),
		spShot: mine({
			start: 8,
			total: 34,
			dmg: 58,
			n: 3,
			gap: 9,
			ammo: {
				max: 2,
				reload: 480
			},
			speed: 1.4,
			life: 360,
			down: 1.8,
			from: [
				0,
				3,
				-4
			],
			look: "mine",
			pitch: -70,
			crawl: 1.1,
			use: {
				for: "setup",
				at: [0, 90],
				weight: 3.3
			}
		})
	},
	routes: [
		[
			"melee",
			"hit",
			["morph"]
		],
		[
			"sub",
			"fire",
			["morph"]
		],
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"fire",
			["morph"]
		],
		[
			"chargeShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"never",
			["spShot"]
		]
	],
	branches: { shot: {
		press: "main",
		to: bolt({
			start: 12,
			total: 46,
			dmg: 54,
			corr: .05,
			down: 2.5,
			twin: true,
			from: [
				4,
				11,
				7
			],
			glide: {
				from: 6,
				to: 24,
				speed: 1.8,
				toward: "away",
				lift: 0
			}
		})
	} }
}), strings({
	n: chain({
		stretch: 62,
		hold: 15,
		stages: [{
			way: "stay",
			start: 15,
			spot: [
				0,
				15,
				0
			],
			exit: [
				0,
				38,
				6
			],
			by: 16,
			total: 46,
			far: true,
			reach: 15,
			arc: 180,
			dmg: 86
		}]
	}),
	f: thrust({
		stretch: 82,
		hold: 12.5,
		stages: [{
			way: "back",
			start: 14,
			spot: [
				0,
				9,
				0
			],
			exit: [
				0,
				34,
				8
			],
			by: 15,
			total: 46,
			dmg: 84,
			reach: 16.5
		}]
	}),
	s: circle({
		stretch: 56,
		hold: 15,
		stages: [{
			way: "around",
			start: 15,
			spot: [
				26,
				14,
				0
			],
			exit: [
				118,
				31,
				5
			],
			by: 16,
			total: 46,
			far: true,
			reach: 15,
			arc: 180,
			dmg: 78
		}]
	}),
	b: smash({
		stretch: 50,
		hold: 14,
		stages: [{
			way: "back",
			start: 16,
			via: [[
				-7,
				0,
				20,
				13
			]],
			spot: [
				0,
				14,
				2
			],
			exit: [
				0,
				30,
				-4
			],
			by: 13,
			total: 44,
			far: true,
			reach: 15,
			arc: 180,
			dmg: 74
		}]
	}),
	d: through({
		stretch: 106,
		stages: [{
			way: "through",
			start: 17,
			spot: [
				0,
				9,
				0
			],
			exit: [
				0,
				-39,
				2
			],
			by: 14,
			dmg: 76,
			reach: 17,
			arc: 110
		}]
	}),
	fly: dive({ stages: [{
		way: "through",
		start: 13,
		spot: [
			0,
			9,
			0
		],
		exit: [
			0,
			-42,
			4.5
		],
		by: 14,
		dmg: 68,
		reach: 17,
		arc: 110
	}] }),
	branches: { lift: {
		press: "melee",
		lever: "back",
		to: launch$1({ stages: [{
			way: "back",
			start: 12,
			via: [[
				-5,
				0,
				20,
				0
			]],
			spot: [
				0,
				14,
				0
			],
			exit: [
				0,
				24,
				20
			],
			by: 13,
			far: true,
			reach: 15,
			arc: 180,
			dmg: 62
		}] })
	} }
}), words({
	name: "OUTRIGGER",
	kana: "アウトリガー",
	role: "砲撃・張り出し射撃",
	creed: "横へ張り出した分だけ、波に強い",
	modes: {
		base: "抱え",
		away: "張り出し"
	},
	morph: "双胴船",
	character: {
		plan: "押し続ける砲で道をふさぎ、左右へ張り出した浮きから挟んで逃げ道を狭める",
		gait: "走るのも昇るのもゆっくりで、ゆっくり降りる。張り出すと曲がれないかわりに、すぐ止まる",
		strong: [
			"主射を押し続けて、12発まで切れ目なく撃てる",
			"浮きを左右へ離せば、体から離れた2か所から撃てる",
			"左右から閉じる照射で、横へ逃げる相手を捕まえる"
		],
		weak: [
			"足が遅く、着地を狙われやすい",
			"浮きを離しているあいだは、近づかれると撃ち返しにくい",
			"格闘の威力が低い"
		],
		beats: ["harpoon", "semaphore"],
		fears: ["bollard", "fid"],
		partner: "近づく敵を引き受け、撃ち続ける時間を作ること",
		unique: "両腕の浮きを30m離れた所まで送り出し、そこから撃つ",
		assist: "呼ばない。離した浮きが横から撃つ"
	},
	moves: {
		main: ["交互砲", "押しているあいだ、足を止めずに左右の砲が交互に撃ち続ける"],
		"main.away": ["張り出し砲", "浮きを離しているとき。左右30mの所から交互に撃つ"],
		sub: ["短魚雷", "3本ずつ左右へ広がり、止まって狙い直してから、両側から挟む"],
		spShot: ["浮き送り", "両腕の浮きを左右へ送り出す。もう一度押すと呼び戻す"],
		"spShot.fore": ["挟み照射", "左右の浮きから細い照射を外へ開いて撃ち、相手へ向けて閉じる。横へ逃げる相手を捕まえる。浮きを離していれば、離れた所から挟む"],
		spMelee: ["腕木払い", "腕木を振り回し、まわりの敵を弾き飛ばす。振り始めは攻撃を受けても怯まない"],
		chargeShot: ["挟み砲", "左右の浮きから撃った2発が、相手のところで交わる"],
		super: ["両舷斉射", "覚醒中の一度きり。左右へ広げた浮きと胴の砲で撃ち込み続ける"],
		"fly.main": ["舷側砲", "変形中。左右の浮きから交互に、前寄りの向きへ撃ち続ける"],
		"fly.sub": ["艇首魚雷", "変形中。舳先の左右から短い魚雷を放つ"],
		"fly.spShot": ["投下機雷", "変形中。真下へ機雷を落としていく。落ちた機雷は、近くの敵へ這って寄る"],
		fly: ["腕木流し"],
		n: ["浮き挟み", "離れた所から、左右の浮きで挟む"],
		f: ["舷当て", "当てた反動で、後ろへ25mほど滑る"],
		s: ["浮き払い", "横へ流れながら、片方の浮きを叩きつける"],
		b: ["浮き伏せ", "両方の浮きを頭上から落とす"],
		d: ["流し腕木"],
		lift: ["浮き上げ", "離れたまま、浮きで真上へすくい上げる"],
		shot: ["抱え撃ち", "両方の浮きで挟んで撃ちながら下がる。すぐ終わる強制ダウン"]
	}
}));
// src/tuning/machines/semaphore/index.ts
const semaphore = machine("semaphore", rules({
	cost: 1500,
	kind: "duelist",
	hp: 470,
	lock: 190,
	gun: [
		2.4,
		19,
		2
	],
	charge: {
		shot: 100,
		melee: 110
	},
	legs: {
		dash: 4.2,
		cruise: 1.88,
		fade: 7,
		veer: 5.6,
		halt: .25,
		stride: .9,
		snap: 1.35,
		light: .76,
		float: .12,
		ride: 1.2,
		steer: 2.2,
		low: .6,
		walk: .56,
		turn: 7.2
	},
	cpu: {
		range: [90, 148],
		melee: .34,
		high: .36,
		hop: .55
	},
	modes: { base: {
		speed: 1,
		dashes: 7
	} },
	main: { base: beam$1({
		start: 15,
		total: 34,
		dmg: 54,
		ammo: {
			max: 6,
			reload: 170
		},
		speed: 6.8,
		down: 1.8,
		from: [
			2.4,
			12,
			10
		],
		use: {
			for: "poke",
			at: [24, 166],
			weight: 7.3
		},
		arc: 115
	}) },
	sub: { base: bolt({
		start: 14,
		total: 44,
		dmg: 46,
		n: 3,
		gap: 7,
		ammo: {
			max: 2,
			reload: 460
		},
		speed: 3.6,
		home: 0,
		radius: 1.6,
		life: 60,
		corr: .18,
		down: 1.4,
		over: 105,
		blast: 7,
		step: { over: 3 },
		each: { from: [
			[
				0,
				0,
				0
			],
			[
				5,
				0,
				7
			],
			[
				-5,
				0,
				-7
			]
		] },
		use: {
			for: "poke",
			at: [20, 166],
			weight: 1.2
		},
		side: call({
			start: 9,
			total: 34,
			use: {
				for: "poke",
				at: [30, 130],
				weight: 3.3
			},
			assist: {
				unit: "fid",
				style: "rush",
				draw: "fid.main",
				act: "fid.f",
				from: [
					9,
					1,
					4
				],
				hp: 50,
				stay: 100,
				fire: [{
					shot: "needle",
					dmg: 18,
					n: 3,
					gap: 5,
					at: 10,
					corr: .07,
					down: .5,
					from: [
						-3,
						13,
						6
					]
				}],
				speed: 4.6,
				approach: 16,
				bend: 2.8,
				blow: {
					start: 8,
					active: 5,
					reach: 18,
					down: 1.8,
					hit: "knock",
					launch: [.7, 1.5],
					dmg: 56,
					arc: 40
				}
			}
		}),
		back: call({
			start: 8,
			total: 30,
			use: {
				for: "ward",
				at: [50, 200],
				weight: 1.6
			},
			assist: {
				unit: "limpet",
				style: "guard",
				act: "limpet.spMelee",
				from: [
					0,
					0,
					11
				],
				hp: 190,
				stay: 200,
				speed: 2.4,
				shield: true
			}
		})
	}) },
	spShot: drone({
		start: 14,
		total: 40,
		n: 3,
		gap: 4,
		ammo: {
			max: 1,
			reload: 660
		},
		speed: 2.8,
		radius: 1.8,
		life: 480,
		look: "flare",
		seek: 40,
		every: 14,
		relay: [
			"sub",
			"sub.side",
			"sub.back",
			"again",
			"chargeShot"
		],
		child: {
			shot: "flare",
			dmg: 28,
			speed: 3.8,
			home: 1.6
		},
		use: {
			for: "setup",
			at: [40, 220],
			weight: 2.4
		},
		back: shift({
			start: 16,
			total: 40,
			ammo: {
				max: 1,
				reload: 900
			},
			use: {
				for: "aid",
				at: [0, 400],
				weight: 1
			},
			aid: {
				boost: .4,
				ammo: 2
			}
		})
	}),
	spMelee: ram({
		start: 18,
		total: 62,
		ammo: {
			max: 1,
			reload: 540
		},
		weapon: "special",
		cost: 700,
		use: {
			for: "enter",
			at: [24, 130],
			weight: 2.4
		},
		slip: "skid",
		armor: {
			from: 4,
			to: 48
		},
		glide: {
			from: 12,
			to: 48,
			speed: 3.4,
			toward: "enemy",
			lift: 0,
			bend: 2.6
		},
		blow: {
			active: 30,
			reach: 14,
			corr: .25,
			down: 2,
			hit: "knock",
			launch: [1.6, 1.1],
			dmg: 76,
			arc: 60
		},
		fire: [{
			shot: "mine",
			dmg: 28,
			n: 5,
			gap: 7,
			at: 12,
			look: "lob",
			hit: "stagger",
			corr: .1,
			down: .5,
			place: "toward",
			from: [
				0,
				2,
				28
			],
			speed: 0,
			radius: 0,
			life: 3,
			blast: 9
		}]
	}),
	chargeShot: bolt({
		start: 16,
		total: 48,
		dmg: 42,
		n: 5,
		speed: 4.2,
		home: 0,
		radius: 1.6,
		life: 60,
		corr: .2,
		down: 1.3,
		hit: "stagger",
		row: 11,
		from: [
			0,
			0,
			0
		],
		blast: 7,
		each: { over: [
			110,
			105,
			100,
			105,
			110
		] },
		use: {
			for: "punish",
			at: [30, 166],
			weight: 2
		},
		slip: "flow"
	}),
	super: bolt({
		start: 22,
		total: 108,
		dmg: 52,
		n: 16,
		gap: 5,
		speed: 5,
		home: 0,
		radius: 2,
		life: 60,
		corr: .08,
		over: 100,
		blast: 9,
		each: { from: [
			[
				0,
				0,
				0
			],
			[
				6.8,
				0,
				3.4
			],
			[
				-3.4,
				0,
				6.8
			],
			[
				0,
				0,
				0
			],
			[
				-10.2,
				0,
				-10.2
			],
			[
				10.2,
				0,
				6.8
			],
			[
				3.4,
				0,
				-6.8
			]
		] },
		last: { from: [
			0,
			0,
			0
		] },
		armor: {
			from: 1,
			to: 40
		},
		noDash: true
	}),
	routes: [
		[
			"spShot",
			"fire",
			["main"]
		],
		[
			"spMelee",
			"start",
			["step"]
		],
		[
			"chargeShot",
			"fire",
			["main"]
		]
	],
	branches: {
		shot: {
			press: "main",
			to: bolt({
				start: 9,
				total: 46,
				dmg: 38,
				n: 3,
				gap: 4,
				speed: 4.4,
				radius: 2.4,
				life: 24,
				corr: .1,
				down: .5,
				hit: "stagger",
				over: 58,
				from: [
					0,
					0,
					0
				],
				blast: 7,
				last: {
					down: 5,
					hit: "hard"
				}
			})
		},
		again: {
			from: ["sub.side"],
			press: "sub",
			when: "fire",
			to: call({
				start: 7,
				total: 32,
				join: true,
				use: {
					for: "poke",
					at: [30, 130],
					weight: 2.9
				},
				slip: "flow",
				feed: "sub",
				assist: {
					unit: "fid",
					style: "rush",
					draw: "fid.main",
					act: "fid.f",
					from: [
						-9,
						1,
						4
					],
					hp: 50,
					stay: 100,
					fire: [{
						shot: "needle",
						dmg: 18,
						n: 3,
						gap: 5,
						at: 10,
						corr: .07,
						down: .5,
						from: [
							-3,
							13,
							6
						]
					}],
					speed: 4.6,
					approach: 16,
					bend: 2.8,
					blow: {
						start: 8,
						active: 5,
						reach: 18,
						down: 1.8,
						hit: "knock",
						launch: [.7, 1.5],
						dmg: 56,
						arc: 40
					}
				}
			})
		}
	}
}), strings({
	n: chain({
		stretch: 104,
		hold: 14,
		stages: [
			{
				start: 11,
				dmg: 46,
				reach: 15.5
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					66,
					24,
					1
				]],
				spot: [
					90,
					8,
					0
				],
				leave: 5,
				exit: [
					90,
					24,
					0
				],
				dmg: 38
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					24,
					24,
					8
				]],
				spot: [
					0,
					8,
					0
				],
				leave: 5,
				exit: [
					0,
					24,
					0
				],
				dmg: 38
			},
			{
				way: "around",
				start: 9,
				via: [[
					-4,
					-66,
					24,
					1
				]],
				spot: [
					-90,
					8,
					0
				],
				leave: 5,
				exit: [
					-90,
					24,
					0
				],
				dmg: 40
			},
			{
				way: "back",
				start: 23,
				via: [[
					-13,
					-90,
					25,
					10
				]],
				spot: [
					-90,
					28,
					5
				],
				exit: [
					-90,
					42,
					9
				],
				by: 14,
				total: 52,
				far: true,
				dmg: 74,
				reach: 15,
				arc: 180,
				launch: [.8, 1.5],
				fire: [{
					shot: "bolt",
					at: -21,
					n: 3,
					gap: 3,
					dmg: 9,
					speed: 4.4,
					home: 0,
					radius: 1.6,
					life: 24,
					corr: .02,
					down: 0,
					hit: "stagger",
					over: 57,
					blast: 7,
					from: [
						0,
						0,
						0
					],
					each: { from: [
						[
							0,
							0,
							0
						],
						[
							6,
							0,
							4
						],
						[
							-6,
							0,
							-4
						]
					] }
				}]
			}
		]
	}),
	f: thrust({
		hold: 14,
		stages: [{
			start: 9,
			dmg: 42,
			reach: 17.5,
			arc: 32,
			lunge: 2.2
		}, {
			way: "over",
			start: 14,
			via: [[
				-7,
				0,
				1.5,
				32
			]],
			spot: [
				0,
				-8,
				3
			],
			exit: [
				0,
				-22,
				0
			],
			by: 14,
			total: 44,
			dmg: 66,
			hit: "knock",
			launch: [1.2, 1.3]
		}]
	}),
	s: circle({
		stretch: 96,
		bend: 5,
		hold: 14,
		stages: [
			{
				start: 11,
				dmg: 42,
				reach: 15.5,
				arc: 115
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					52,
					20,
					2
				]],
				spot: [
					84,
					8,
					1
				],
				leave: 5,
				exit: [
					112,
					18,
					5
				],
				dmg: 35,
				launch: [.1, .9]
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					146,
					20,
					5
				]],
				spot: [
					178,
					8,
					1
				],
				leave: 5,
				exit: [
					206,
					18,
					5
				],
				dmg: 35,
				launch: [.1, .9]
			},
			{
				way: "around",
				start: 8,
				via: [[
					-4,
					240,
					20,
					5
				]],
				spot: [
					272,
					8,
					1
				],
				leave: 5,
				exit: [
					300,
					22,
					9.5
				],
				dmg: 36,
				launch: [.1, .9]
			},
			{
				way: "drop",
				start: 13,
				via: [[
					-6,
					336,
					14,
					26
				]],
				spot: [
					360,
					8,
					3
				],
				exit: [
					372,
					9,
					-10
				],
				by: 8,
				total: 44,
				dmg: 72,
				reach: 15.5,
				arc: 115,
				hit: "bounce",
				launch: [.6, -1.6]
			}
		]
	}),
	b: launch$1({
		hold: 14,
		stages: [{
			way: "rise",
			start: 12,
			via: [[
				-5,
				0,
				14,
				0
			]],
			spot: [
				0,
				8,
				3
			],
			exit: [
				0,
				10,
				29
			],
			by: 11,
			total: 40,
			dmg: 62,
			corr: .2,
			down: 1.7,
			reach: 15.5
		}]
	}),
	d: through({ stages: [{
		way: "through",
		start: 14,
		spot: [
			0,
			8,
			0
		],
		leave: 7,
		exit: [
			0,
			-29,
			5
		],
		dmg: 44,
		reach: 15.5,
		stop: 3
	}, {
		way: "around",
		start: 14,
		via: [[
			-7,
			-40,
			-32,
			8
		]],
		spot: [
			-80,
			-8,
			1
		],
		exit: [
			-100,
			-22,
			0
		],
		by: 14,
		total: 42,
		dmg: 56,
		reach: 15.5
	}] }),
	branches: {
		rush: {
			press: "melee",
			lever: "fore",
			to: flurry({ stages: [
				{
					way: "around",
					start: 8,
					via: [[
						-4,
						34,
						20,
						1
					]],
					spot: [
						64,
						8,
						1
					],
					leave: 5,
					exit: [
						88,
						18,
						5
					],
					dmg: 26,
					launch: [0, 1.2]
				},
				{
					way: "around",
					start: 8,
					via: [[
						-4,
						118,
						20,
						5
					]],
					spot: [
						148,
						8,
						2
					],
					leave: 5,
					exit: [
						172,
						18,
						6.5
					],
					dmg: 26,
					launch: [0, 1.2]
				},
				{
					way: "around",
					start: 8,
					via: [[
						-4,
						202,
						20,
						6.5
					]],
					spot: [
						232,
						8,
						2
					],
					leave: 5,
					exit: [
						256,
						18,
						6.5
					],
					dmg: 26,
					launch: [0, 1.2]
				},
				{
					way: "around",
					start: 8,
					via: [[
						-4,
						286,
						20,
						6.5
					]],
					spot: [
						316,
						8,
						2
					],
					leave: 5,
					exit: [
						340,
						18,
						6.5
					],
					dmg: 26,
					launch: [0, 1.2]
				},
				{
					way: "around",
					start: 8,
					via: [[
						-4,
						370,
						20,
						6.5
					]],
					spot: [
						400,
						8,
						2
					],
					leave: 9,
					exit: [
						424,
						22,
						32
					],
					dmg: 28,
					launch: [0, 1.5],
					stop: 5
				},
				{
					way: "drop",
					start: 18,
					via: [[
						-7,
						440,
						9,
						23
					]],
					spot: [
						446,
						10,
						14
					],
					total: 54,
					far: true,
					dmg: 118,
					reach: 15,
					arc: 180,
					launch: [.6, -2.4],
					stop: 11,
					fire: [{
						shot: "bolt",
						at: -17,
						n: 3,
						gap: 3,
						dmg: 9,
						speed: 4.8,
						home: 0,
						radius: 1.6,
						life: 24,
						corr: .02,
						down: 0,
						hit: "stagger",
						over: 52,
						blast: 7,
						from: [
							0,
							0,
							0
						],
						each: { from: [
							[
								0,
								0,
								0
							],
							[
								5,
								0,
								3
							],
							[
								-5,
								0,
								-3
							]
						] }
					}]
				}
			] })
		},
		lift: {
			press: "melee",
			lever: "back",
			to: launch$1({ stages: [{
				way: "rise",
				start: 10,
				via: [[
					-5,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					3
				],
				exit: [
					0,
					10,
					32
				],
				by: 11,
				dmg: 58,
				reach: 15.5
			}] })
		},
		pass: {
			press: "melee",
			lever: "side",
			to: pass$1({ stages: [{
				way: "through",
				start: 9,
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-43,
					2
				],
				by: 14,
				dmg: 56
			}] })
		}
	}
}), words({
	name: "SEMAPHORE",
	kana: "セマフォア",
	role: "指揮・高機動",
	creed: "合図ひとつで、空が落ちてくる",
	modes: { base: "通常" },
	character: {
		plan: "号令で砲撃と味方を動かし、二人で三人分の手数を出す",
		gait: "全機でいちばん小さく曲がる。細かく切り返して、狙いを外させる",
		strong: [
			"砲撃、突撃、盾の三つの号令を使い分けられる",
			"砲撃を先に歩かせ、撃たれても止まらずに斬り込める",
			"相方のブーストと弾を戻せる"
		],
		weak: [
			"自分の弾は主射しかない",
			"号令は1つの弾倉を分け合うので、続けては出せない",
			"耐久が全機でいちばん低く、懐に入られると持たない"
		],
		beats: ["ballast"],
		fears: ["outrigger"],
		partner: "号令に合わせて前へ出ること",
		unique: "信号弾を先に浮かべ、号令と一緒に落とす。攻める瞬間を自分で決める",
		assist: "FID の突撃と LIMPET の盾を呼び分ける。呼ぶことそのものが役割",
		exception: "射撃派生は銃を押し当てず、目の前へ砲撃を落とさせる。攻め手を号令でそろえるため"
	},
	moves: {
		main: ["旗先銃", "旗竿の先から撃つ"],
		sub: ["砲撃の合図", "相手の真上へ3発落とさせる"],
		"sub.side": ["突撃の合図", "フィッドが針を撃ってから斬り込み、当てると打ち上げる"],
		"sub.back": ["盾の合図", "リンペットが前に立ち、弾を受け止める"],
		spShot: ["信号弾", "3発を打ち上げる。8秒のあいだ敵の頭上に付いて回り、次に号令を出すと1発ずつ続けて落ちる"],
		"spShot.back": ["補給の合図", "相方のブーストと弾を回復する"],
		spMelee: ["旗先導", "目の前へ砲撃を落とさせ続け、その煙を追って突っ込む。撃たれても止まらない"],
		chargeShot: ["一斉砲撃", "相手を中心に5発が横一列に落ち、当たった敵をよろけさせる。止まったところへ斬り込む"],
		super: ["全艦に告ぐ", "覚醒中の一度きり。空から降り注ぐ艦砲射撃"],
		n: ["旗打ち", "敵の右、正面、左へ直角に踏み替えて打ち、最後は離れて砲撃を落とさせる"],
		f: ["竿突き", "突いた竿を支えに頭上を跳び越え、背中から打つ"],
		s: ["翻し", "まわりを巡りながら浮かせ、頭上から叩き落とす"],
		b: ["掲揚"],
		d: ["流し旗"],
		rush: ["旗の渦", "旗を振り替えながら螺旋に昇り、敵を巻き上げる。頂上の合図で砲撃が落ちる"],
		lift: ["旗揚げ", "旗竿で真上へ打ち上げ、自分も昇る"],
		pass: ["旗渡り", "打ちながら敵の後ろへ抜ける。もう一人の敵から離れられる"],
		shot: ["直上砲撃", "旗を振り下ろし、目の前へ3発落とさせる。最後の1発で強制ダウン"],
		again: ["挟み撃ちの合図", "突撃の合図の途中でもう一度押すと、反対側からもフィッドが斬り込む"]
	}
}));
// src/tuning/roster.ts
const MACHINES = [
	halyard,
	cutwater,
	bollard,
	kedge,
	fresnel,
	fid,
	machine("sextant", rules({
		cost: 2500,
		kind: "gunner",
		hp: 610,
		lock: 240,
		gun: [
			2.6,
			13,
			7
		],
		charge: {
			shot: 95,
			melee: 110
		},
		legs: {
			dash: 3.1,
			cruise: 1.9,
			fade: 14,
			veer: 2.1,
			halt: .1,
			stride: 1.05,
			snap: .8,
			light: .9,
			float: 1,
			ride: .8,
			steer: 1.1,
			low: .8,
			walk: .42,
			turn: 4.8
		},
		cpu: {
			range: [118, 196],
			melee: .2,
			high: .4,
			hop: .45
		},
		modes: { base: {
			speed: 1,
			dashes: 7
		} },
		main: { base: ray$1({
			start: 19,
			total: 46,
			dmg: 92,
			ammo: {
				max: 4,
				reload: 190
			},
			move: "stop",
			slip: "skid",
			face: "follow",
			steady: 7,
			use: {
				for: "punish",
				at: [40, 260],
				weight: 5
			}
		}) },
		sub: { base: drone({
			start: 8,
			total: 26,
			ammo: {
				max: 2,
				reload: 440
			},
			life: 128,
			until: "stun",
			twin: true,
			from: [
				4,
				18,
				-2
			],
			seek: 34,
			delay: 44,
			shots: 2,
			child: {
				shot: "beam",
				dmg: 26
			},
			use: {
				for: "poke",
				at: [30, 224],
				weight: 14
			},
			move: "free",
			face: "keep",
			without: ["slip"],
			back: drone({
				start: 8,
				total: 24,
				speed: 4.6,
				life: 720,
				until: "stun",
				twin: true,
				from: [
					6,
					18,
					0
				],
				seek: 10,
				around: "owner",
				shots: 3,
				relay: ["main"],
				child: {
					shot: "beam",
					dmg: 30,
					speed: 6.8,
					home: .4,
					down: .8
				},
				use: {
					for: "setup",
					at: [60, 300],
					weight: 1.8
				},
				move: "free",
				face: "keep",
				without: ["slip"]
			})
		}) },
		spShot: lance({
			start: 18,
			total: 50,
			dmg: 64,
			n: 3,
			ammo: {
				max: 1,
				reload: 620
			},
			speed: 6.8,
			home: .3,
			corr: .25,
			fan: 9,
			use: {
				for: "poke",
				at: [40, 196],
				weight: 2.2
			},
			slip: "skid"
		}),
		spMelee: drone({
			start: 18,
			total: 46,
			ammo: {
				max: 2,
				reload: 480,
				mode: "each"
			},
			speed: 2.6,
			radius: 4,
			hp: 60,
			life: 300,
			look: "star",
			from: [
				0,
				20,
				4
			],
			seek: 6,
			delay: 18,
			wary: 50,
			child: {
				shot: "star",
				dmg: 80,
				speed: 3.4,
				home: 1,
				life: 40
			},
			weapon: "shot",
			use: {
				for: "setup",
				at: [40, 230],
				weight: 3
			},
			slip: "skid",
			fore: star({
				start: 20,
				total: 46,
				dmg: 92,
				over: 118,
				speed: 4.4,
				from: [
					0,
					0,
					0
				],
				weapon: "shot",
				use: {
					for: "poke",
					at: [20, 210],
					weight: 2
				},
				slip: "skid"
			}),
			back: mine({
				start: 12,
				total: 46,
				dmg: 78,
				speed: 0,
				radius: 0,
				life: 4,
				look: "star",
				blast: 17,
				from: [
					0,
					7,
					9
				],
				weapon: "shot",
				cost: 300,
				use: {
					for: "ward",
					at: [0, 24],
					weight: 3.2
				},
				slip: "brake",
				glide: {
					from: 16,
					to: 34,
					speed: 2.5,
					toward: "lever",
					lift: 2.6
				}
			})
		}),
		chargeShot: laser({
			start: 16,
			total: 68,
			dmg: 21,
			home: .12,
			from: [
				2.6,
				13,
				8
			],
			mirror: true,
			use: {
				for: "punish",
				at: [36, 250],
				weight: .55
			},
			slip: "skid"
		}),
		super: drone({
			start: 23,
			total: 59,
			n: 4,
			gap: 4,
			until: "stun",
			twin: true,
			from: [
				4,
				17,
				-2
			],
			step: { from: [
				2,
				0,
				0
			] },
			each: {
				delay: [
					14,
					17,
					20,
					23,
					26,
					29,
					32,
					35
				],
				life: [
					158,
					161,
					164,
					167,
					170,
					173,
					176,
					179
				],
				seek: [
					30,
					36,
					42,
					30,
					36,
					42,
					30,
					36
				]
			},
			shots: 4,
			child: {
				shot: "beam",
				dmg: 33
			},
			use: {
				for: "setup",
				at: [30, 210],
				weight: 2
			},
			armor: {
				from: 1,
				to: 23
			},
			noDash: true
		}),
		routes: [[
			"spShot",
			"fire",
			["main"]
		]],
		branches: { shot: {
			press: "main",
			to: beam$1({
				start: 12,
				total: 46,
				dmg: 110,
				glide: {
					from: 1,
					to: 24,
					speed: 2,
					toward: "away",
					lift: 1.3
				}
			})
		} }
	}), strings({
		n: chain({
			stretch: 86,
			stages: [{
				way: "rise",
				start: 12,
				spot: [
					18,
					8,
					2
				],
				via: [[
					6,
					62,
					12,
					14
				]],
				exit: [
					150,
					22,
					35
				],
				by: 15,
				total: 46,
				dmg: 84,
				reach: 15.5
			}]
		}),
		f: thrust({
			hold: 13.5,
			stages: [{
				way: "back",
				start: 11,
				spot: [
					0,
					8,
					1
				],
				exit: [
					0,
					30,
					31
				],
				by: 15,
				total: 46,
				dmg: 82,
				reach: 16.5
			}]
		}),
		s: circle({
			stretch: 84,
			bend: 4.8,
			hold: 13.5,
			stages: [{
				way: "around",
				start: 12,
				via: [[
					-5,
					26,
					20,
					1
				]],
				spot: [
					58,
					8,
					1
				],
				exit: [
					200,
					30,
					25
				],
				by: 16,
				total: 46,
				dmg: 80,
				reach: 15.5,
				arc: 95
			}]
		}),
		b: launch$1({
			hold: 13.5,
			stages: [{
				way: "rise",
				start: 13,
				spot: [
					0,
					8,
					1
				],
				exit: [
					0,
					17,
					34
				],
				by: 13,
				total: 40,
				dmg: 72,
				corr: .2,
				down: 1.7,
				reach: 15.5
			}]
		}),
		d: through({
			stretch: 124,
			stages: [{
				way: "through",
				start: 15,
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-42,
					15
				],
				by: 14,
				dmg: 78,
				reach: 15.5
			}]
		}),
		branches: { lift: {
			press: "melee",
			lever: "back",
			to: launch$1({ stages: [{
				way: "rise",
				start: 11,
				via: [[
					-5,
					0,
					16,
					0
				]],
				spot: [
					0,
					8,
					3
				],
				exit: [
					0,
					10,
					36
				],
				by: 12,
				dmg: 66,
				reach: 15.5
			}] })
		} }
	}), words({
		name: "SEXTANT",
		kana: "セクスタント",
		role: "狙撃・遠隔兵装",
		creed: "三つの角度がわかれば、逃げ場所もわかる",
		modes: { base: "通常" },
		character: {
			plan: "星針で動きを縛り、止まった所と着地を、遠くから一筋の光で射抜く",
			gait: "高く昇り、全機でいちばんゆっくり降りる。ステップも長くゆるやかに続く",
			strong: [
				"主射の弾は全機でいちばん速く、遠い着地にも届く",
				"星針は走りながら出せて、盾や壁の横から当たる",
				"沈み星の一発で吹き飛ばし、すぐ星針を出して落ちられる"
			],
			weak: [
				"耐久が低い",
				"主射は足が止まり、横へ動く相手には当たらない",
				"高く上がった分だけ、着地までが長い"
			],
			beats: ["foghorn", "ballast"],
			fears: ["fender", "harpoon"],
			partner: "自分が降りるあいだ、敵の目を引くこと",
			unique: "星針が敵の横へ回り込んで撃つ。後ろレバーなら手元に残り、主射に合わせて撃つ",
			assist: "呼ばない。星針が手数を足す"
		},
		moves: {
			main: ["測距狙撃", "足を止めて撃つ、細く速い一発。曲がらないので、着地や硬直を射抜く"],
			sub: ["星針", "2基が相手の横へ回り込んで撃つ。足は止まらない"],
			"sub.back": ["守り星", "2基を手元に残す。主射のたびに一緒に撃つ"],
			spShot: ["子午線", "扇に開く3本。横へ逃げる相手を捕まえる"],
			spMelee: ["沈み星", "大きな星が敵のほうへ漂い、50mまで寄ると頭上から一気に沈む。1発で吹き飛ばす。すぐ星針を出せば落ちられる"],
			"spMelee.fore": ["流れ星", "敵の頭上から大きな光の玉を落とす"],
			"spMelee.back": ["踏み星", "足元で光の玉を弾けさせ、近づいた敵を吹き飛ばす。自分は爆風に乗って後ろの空へ退く"],
			chargeShot: ["天測照射", "地面へ当てて跳ね返す照射。手前の低い所と奥の高い所を、一筋の光で同時に焼く"],
			super: ["全天儀", "覚醒中の一度きり。8基で囲んで撃ち続ける"],
			n: ["昇り星", "斬りながら渦を描いて昇り、敵の上に出る"],
			f: ["突き離し", "突いた反動で、後ろの空へ離れる"],
			s: ["弧払い", "敵のまわりを大きく半周しながら払う"],
			b: ["見上げ"],
			d: ["渡り"],
			lift: ["天頂", "真上へ打ち上げる。落ちるまでに星針を出せる"],
			shot: ["離れ星", "後ろの空へ跳びながら撃つ。すぐ終わる強制ダウン"]
		}
	})),
	harpoon,
	fender,
	foghorn,
	limpet,
	semaphore,
	ballast,
	machine("skipjack", rules({
		cost: 2500,
		kind: "allround",
		hp: 600,
		lock: 176,
		gun: [
			3,
			6,
			6
		],
		charge: {
			shot: 85,
			melee: 100
		},
		legs: {
			dash: 4,
			cruise: 1.5,
			fade: 46,
			veer: 2.4,
			halt: 0,
			stride: .92,
			snap: 1.1,
			light: .78,
			float: .34,
			ride: 3.4,
			steer: 1.2,
			low: .4,
			walk: .48,
			turn: 5.6
		},
		cpu: {
			range: [48, 104],
			melee: .4,
			high: .28,
			hop: .72,
			fly: .67
		},
		modes: { base: {
			speed: 1,
			dashes: 7
		} },
		skip: {
			times: 3,
			lift: .95,
			keep: .93,
			push: 1.35
		},
		main: { base: beam$1({
			start: 14,
			total: 31,
			dmg: 78,
			ammo: {
				max: 6,
				reload: 165
			},
			from: [
				-2.6,
				11.5,
				6.4
			],
			use: {
				for: "poke",
				at: [16, 176],
				weight: 7.2
			},
			arc: 120
		}) },
		sub: { base: skim$1({
			start: 11,
			total: 38,
			dmg: 52,
			n: 3,
			gap: 6,
			ammo: {
				max: 2,
				reload: 420
			},
			from: [
				1.2,
				5.6,
				6
			],
			cost: 500,
			glide: {
				from: 3,
				to: 30,
				speed: 3,
				toward: "lever",
				lift: 0
			},
			use: {
				for: "poke",
				at: [26, 168],
				weight: 2.8
			}
		}) },
		spShot: skim$1({
			start: 20,
			total: 50,
			dmg: 96,
			ammo: {
				max: 1,
				reload: 600
			},
			speed: 4.1,
			radius: 5.4,
			corr: .35,
			down: 3,
			hit: "knock",
			home: 40,
			hops: 14,
			hop: .36,
			renew: true,
			life: 150,
			from: [
				0,
				7,
				8
			],
			use: {
				for: "punish",
				at: [26, 176],
				weight: 2.6
			},
			slip: "skid",
			side: laser({
				start: 14,
				total: 68,
				dmg: 18,
				life: 43,
				from: [
					-2.6,
					11.5,
					6.4
				],
				ammo: {
					max: 1,
					reload: 660
				},
				cost: 900,
				glide: {
					from: 4,
					to: 54,
					speed: 2.4,
					toward: "lever",
					lift: 0
				},
				use: {
					for: "poke",
					at: [30, 176],
					weight: 3
				}
			}),
			back: pool({
				start: 8,
				total: 26,
				ammo: {
					max: 1,
					reload: 840
				},
				radius: 14,
				life: 330,
				cling: "owner",
				use: {
					for: "setup",
					at: [16, 132],
					weight: 2
				},
				face: "keep"
			})
		}),
		spMelee: slide({
			start: 4,
			total: 24,
			ammo: {
				max: 1,
				reload: 1,
				mode: "land"
			},
			use: {
				for: "flee",
				at: [0, 108],
				weight: 3
			},
			glide: {
				from: 2,
				to: 22,
				speed: 3.6,
				toward: "lever",
				lift: .5
			},
			without: ["cost"]
		}),
		chargeShot: lamp({
			start: 12,
			total: 30,
			dmg: 108,
			from: [
				-1.8,
				13,
				6.4
			],
			use: {
				for: "setup",
				at: [14, 156],
				weight: 2
			},
			without: ["slip"]
		}),
		super: skim$1({
			start: 26,
			total: 100,
			dmg: 32,
			n: 8,
			gap: 5,
			ways: 3,
			speed: 5.2,
			soar: 3,
			corr: .05,
			fan: 15,
			row: -3,
			from: [
				0,
				6,
				6
			],
			each: { yaw: [
				-6,
				0,
				6,
				-3,
				3
			] },
			slip: "plant",
			armor: {
				from: 1,
				to: 26
			},
			noDash: true,
			fire: [{
				shot: "skim",
				dmg: 128,
				at: 72,
				speed: 5.6,
				soar: 3,
				radius: 4.4,
				life: 150,
				corr: .1,
				hit: "hard",
				from: [
					0,
					7,
					8
				],
				hops: 7
			}]
		}),
		morph: {
			speed: 2.6,
			burst: 3.9,
			climb: .8,
			dive: 1.2,
			cost: 700,
			drain: 17,
			slide: 20,
			turn: 3.2,
			main: beam$1({
				start: 9,
				total: 26,
				dmg: 75,
				from: [
					-2.6,
					4.7,
					2
				],
				nose: 45,
				use: {
					for: "poke",
					at: [26, 180],
					weight: 8.1
				},
				feed: "main"
			}),
			sub: skim$1({
				start: 8,
				total: 24,
				dmg: 52,
				twin: true,
				from: [
					1.4,
					3,
					6
				],
				nose: 30,
				use: {
					for: "punish",
					at: [30, 168],
					weight: 2
				},
				feed: "sub"
			}),
			spShot: pool({
				start: 8,
				total: 22,
				radius: 14,
				life: 330,
				cling: "owner",
				use: {
					for: "setup",
					at: [0, 60],
					weight: 2
				},
				feed: "spShot.back"
			})
		},
		routes: [
			[
				"main",
				"fire",
				["melee"]
			],
			[
				"sub",
				"fire",
				["melee"]
			],
			[
				"spShot",
				"fire",
				["main", "morph"]
			],
			[
				"spMelee",
				"start",
				[
					"main",
					"sub",
					"melee"
				]
			],
			[
				"spMelee",
				8,
				["spShot", "morph"]
			],
			[
				"chargeShot",
				"fire",
				["spShot", "melee"]
			],
			[
				"b",
				"fire",
				["main", "spMelee"]
			],
			[
				"melee",
				"never",
				["b"]
			],
			[
				"sub",
				"never",
				["spShot"]
			],
			[
				"spShot",
				"never",
				["sub"]
			]
		],
		branches: { shot: {
			press: "main",
			to: beam$1({
				start: 9,
				total: 42,
				dmg: 110,
				from: [
					-2.6,
					11.5,
					6.4
				]
			})
		} }
	}), strings({
		n: chain({
			stretch: 98,
			early: 1.7,
			ramp: 8,
			speed: 2.2,
			bend: 3.6,
			stages: [
				{
					start: 11,
					dmg: 66
				},
				{
					way: "over",
					start: 12,
					via: [[
						-5,
						0,
						22,
						16
					], [
						4,
						0,
						-4,
						24
					]],
					spot: [
						0,
						8,
						9
					],
					leave: 9,
					exit: [
						0,
						-29,
						6.5
					],
					dmg: 54,
					reach: 15.5,
					launch: [.1, .4],
					stop: 4
				},
				{
					way: "over",
					start: 14,
					via: [[
						-6,
						6,
						-26,
						14
					], [
						5,
						12,
						4,
						24
					]],
					spot: [
						10,
						-8,
						8
					],
					exit: [
						14,
						26,
						5
					],
					by: 14,
					total: 46,
					dmg: 82,
					reach: 15.5,
					launch: [.7, 1.4],
					stop: 9
				}
			]
		}),
		f: thrust({
			stretch: 120,
			early: 1.7,
			ramp: 8,
			speed: 2.4,
			hold: 13.5,
			stages: [{
				way: "through",
				start: 13,
				via: [[
					-6,
					0,
					26,
					18
				]],
				spot: [
					0,
					8,
					5
				],
				exit: [
					0,
					-40,
					0
				],
				by: 14,
				total: 42,
				dmg: 86,
				reach: 15.5,
				arc: 45
			}]
		}),
		s: circle({
			stretch: 96,
			early: 1.7,
			ramp: 8,
			speed: 2.2,
			bend: 4.6,
			hold: 13.5,
			stages: [
				{
					start: 11,
					dmg: 62,
					arc: 100
				},
				{
					way: "around",
					start: 11,
					via: [[
						-5,
						48,
						26,
						0
					]],
					spot: [
						86,
						8,
						0
					],
					leave: 7,
					exit: [
						128,
						28,
						0
					],
					dmg: 48,
					reach: 15.5,
					arc: 110,
					stop: 4
				},
				{
					way: "through",
					start: 12,
					via: [[
						-5,
						158,
						30,
						0
					]],
					spot: [
						172,
						8,
						0
					],
					exit: [
						172,
						-43,
						1
					],
					by: 14,
					total: 44,
					dmg: 78,
					reach: 15.5,
					launch: [.8, 1.4],
					stop: 9
				}
			]
		}),
		b: ram({
			start: 10,
			total: 38,
			cost: 400,
			use: {
				for: "ward",
				at: [0, 17],
				weight: 1.8
			},
			slip: "flow",
			face: "follow",
			glide: {
				from: 14,
				to: 32,
				speed: 2.8,
				toward: "lever",
				lift: .6
			},
			blow: {
				total: 38,
				reach: 16.5,
				hit: "knock",
				launch: [1.6, .9],
				dmg: 74,
				arc: 110
			}
		}),
		d: through({
			stretch: 148,
			early: 1.7,
			ramp: 8,
			speed: 3.4,
			stages: [{
				way: "through",
				start: 14,
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-48,
					2
				],
				by: 14,
				dmg: 88,
				reach: 15.5
			}]
		}),
		fly: dive({
			bend: 3,
			stages: [{
				way: "through",
				start: 11,
				spot: [
					0,
					8,
					0
				],
				exit: [
					0,
					-49,
					5
				],
				by: 14,
				dmg: 94,
				reach: 15.5
			}]
		}),
		branches: {
			lift: {
				press: "melee",
				lever: "back",
				to: launch$1({ stages: [{
					way: "rise",
					start: 10,
					via: [[
						-4,
						0,
						14,
						0
					]],
					spot: [
						0,
						8,
						3
					],
					exit: [
						0,
						10,
						38
					],
					by: 11,
					dmg: 66,
					reach: 15.5
				}] })
			},
			pass: {
				press: "melee",
				lever: "side",
				to: pass$1({ stages: [{
					way: "through",
					start: 12,
					via: [[
						-5,
						0,
						28,
						0
					]],
					spot: [
						0,
						8,
						0
					],
					exit: [
						0,
						-46,
						0
					],
					by: 14,
					dmg: 84,
					reach: 15.5
				}] })
			}
		}
	}), words({
		name: "SKIPJACK",
		kana: "スキップジャック",
		role: "変則機動・水切り",
		creed: "水面は、落ちる場所ではなく跳ねる場所",
		modes: { base: "通常" },
		morph: "平底船",
		character: {
			plan: "地面に触れても着地せずに跳ね続け、ブーストが切れてからも撃ち、斬る",
			gait: "出足が鋭く、走るほど遅くなる。離すと全機でいちばん長く滑る",
			strong: [
				"レバーを入れて落ちれば跳ね、着地を狙わせない",
				"ブーストを使わない水切りが、跳ねるたびに戻る",
				"石も照射も、横へ滑りながら撃てる"
			],
			weak: [
				"2500でいちばん耐久が低い",
				"石は地面を跳ねて進むので、高く飛ぶ相手に届かない",
				"跳ね終わったところの着地は長い"
			],
			beats: [
				"fresnel",
				"capstan",
				"davit"
			],
			fears: [
				"halyard",
				"fender",
				"harpoon"
			],
			partner: "跳ね終わりの着地を見せないこと",
			unique: "地面で3回まで跳ね返り、跳ねるたびに向きを選べる。潮だまりを張ると、5.5秒のあいだは何度でも跳ねられる",
			assist: "呼ばない。一人で敵のあいだを跳ね回る"
		},
		moves: {
			main: ["探り灯", "足を止めない細い光。水切りの途中からも撃てる"],
			sub: ["水切り石", "レバーの向きへ滑りながら、地面を跳ねて追う石を3つ投げる"],
			spShot: ["大石", "機体ほどの岩を転がす。ステップで外されても、跳ねるたびに狙い直して追う。当たると吹き飛ばす"],
			"spShot.side": ["横転照射", "横倒しになり、レバーの向きへ滑りながら照らし続ける"],
			"spShot.back": ["潮だまり", "水たまりが5.5秒のあいだ足元に付いて動く。そのあいだは何度でも跳ねられ、近づいた敵は足が鈍る"],
			spMelee: ["水切り", "ブーストを使わずにレバーの向きへ跳ぶ。地面で跳ねるか着地すると、また使える"],
			chargeShot: ["漂い灯", "ゆっくり追う大きな灯を浮かべる。足が止まらず、どの技の途中からでも落ちられる"],
			super: ["大水切り", "覚醒中の一度きり。敵の高さまで跳ねる石を撒き続け、最後に大岩を滑らせる"],
			"fly.main": ["舳先灯", "変形中。前寄りの広い向きへ灯を撃つ"],
			"fly.sub": ["撒き石", "変形中。船底から石を2つ、舳先の向きへ滑らせる"],
			"fly.spShot": ["撒き潮", "変形中に潮だまりを張る。変形を解いて落ちると、そのまま跳ね続けられる"],
			fly: ["竜骨流し"],
			n: ["飛び越し", "敵の頭上を行って戻り、2度跳び越えながら斬る"],
			f: ["飛び込み", "魚のように跳び上がり、斜めに突き抜ける"],
			s: ["水面走り", "地面すれすれを滑って回り込み、最後に脇を抜ける"],
			b: ["尾びれ返し", "振り向きざまに竜骨で払い、その勢いで後ろへ跳ねて離れる"],
			d: ["流し竜骨"],
			lift: ["竿釣り", "竜骨を釣り竿のように振り上げ、敵と一緒に真上へ昇る"],
			pass: ["舟抜け", "竜骨で斬りながら敵の脇を滑り抜ける。もう一人の敵から離れられる"],
			shot: ["灯の口", "灯を押し当てて撃つ。すぐ終わる強制ダウン"]
		}
	})),
	outrigger,
	capstan,
	davit
];
const tip = (id) => id.slice(id.lastIndexOf(".") + 1);
const isMelee = (d) => "stages" in d;
function formAfter(a, form) {
	const q = a.mode;
	if (q?.toggle) return form ? 0 : 1;
	if (q?.wind) return form < q.wind ? form + 1 : form;
	if (q?.release) return form > 0 ? q.release : form;
	return q?.set ?? form;
}
const variantsOf = (a) => LEVERS.flatMap((k) => a?.lever?.[k] ? [[k, a.lever[k]]] : []);
const FIXED$1 = (m) => {
	const a = m.actions;
	return [
		a.main[0],
		a.main[1],
		a.sub[0],
		a.sub[1],
		a.spShot[0],
		a.spMelee[0],
		a.chargeShot,
		a.chargeMelee
	];
};
const LISTS = new Map(MACHINES.map((m) => {
	const base = FIXED$1(m);
	const acts = (list) => list.filter((d) => !isMelee(d));
	const rest = acts([
		...m.actions.main.slice(2),
		...m.actions.sub.slice(2),
		...m.actions.spShot.slice(1),
		...m.actions.spMelee.slice(1),
		...Object.values(m.morph?.arms ?? {}),
		...Object.values(m.melee)
	]);
	const more = [
		...[...base, ...rest].flatMap((a) => variantsOf(a).map(([, v]) => v)),
		...rest,
		...acts(m.branches.map((b) => b.to))
	].filter((a) => a.ammo);
	return [m.id, [...base, ...new Set(more)]];
}));
const actionsOf = (m) => LISTS.get(m.id);
const CARDS = new Map(MACHINES.flatMap((m, machine) => {
	const list = actionsOf(m);
	const at = (id) => list.findIndex((q) => q !== void 0 && q.id === id);
	const slotOf = (a) => at(a.ammo ? a.id : a.feed ?? a.id);
	const out = [];
	const put = (weapon, a, mode = -1) => {
		if (!a) return;
		const slot = slotOf(a);
		out.push({
			id: a.id,
			base: a.id,
			machine,
			weapon,
			key: weapon,
			mode,
			fly: false,
			slot,
			def: a,
			forks: []
		});
		for (const [k, v] of variantsOf(a)) out.push({
			id: v.id,
			base: a.id,
			machine,
			weapon,
			key: `${weapon}.${k}`,
			lever: k,
			mode,
			fly: false,
			slot: v.ammo || v.feed ? slotOf(v) : slot,
			def: v,
			forks: []
		});
	};
	const a = m.actions;
	for (const k of SHAPED) a[k].forEach((q, i) => put(k, q, a[k].length > 1 ? i : -1));
	put("chargeShot", a.chargeShot);
	put("chargeMelee", a.chargeMelee);
	if (isMelee(a.super)) out.push({
		id: a.super.id,
		base: a.super.id,
		machine,
		weapon: "super",
		key: "super",
		mode: -1,
		fly: false,
		slot: -1,
		def: a.super,
		forks: []
	});
	else put("super", a.super);
	for (const d of [m.counterBack, m.counterShot]) if (d) out.push({
		id: d.id,
		base: d.id,
		machine,
		weapon: "counter",
		key: "counter",
		mode: -1,
		fly: false,
		slot: -1,
		def: d,
		forks: []
	});
	const strike = (name, d, fly = false) => {
		out.push({
			id: d.id,
			base: d.id,
			machine,
			weapon: "melee",
			key: `melee.${name}`,
			mode: -1,
			fly,
			slot: isMelee(d) ? -1 : slotOf(d),
			def: d,
			forks: []
		});
	};
	for (const k of Object.keys(m.melee)) strike(k, m.melee[k]);
	const { melee, ...arms } = m.morph?.arms ?? {};
	for (const [k, d] of Object.entries(arms)) {
		const like = out.find((c) => c.key === k);
		out.push({
			id: d.id,
			base: like.id,
			machine,
			weapon: k,
			key: `${k}.fly`,
			mode: -1,
			fly: true,
			slot: d.ammo || d.feed ? slotOf(d) : like.slot,
			def: d,
			forks: []
		});
	}
	if (melee) strike("fly", melee, true);
	for (const b of m.branches) {
		const had = out.find((c) => c.id === b.to.id);
		if (had) {
			had.forks.push(b);
			continue;
		}
		const { to } = b;
		const rooted = {
			id: to.id,
			machine,
			mode: b.mode ?? -1,
			fly: false,
			def: to,
			forks: [b]
		};
		if (isMelee(to)) out.push({
			...rooted,
			base: to.id,
			weapon: "melee",
			key: `melee.${tip(to.id)}`,
			slot: -1
		});
		else {
			const like = out.find((c) => c.key === b.press && (c.mode < 0 || c.mode === (b.mode ?? 0)));
			out.push({
				...rooted,
				base: like?.id ?? to.id,
				weapon: "branch",
				key: `${trunk(b.from[0])}.${tip(to.id)}`,
				slot: at(to.ammo ? to.id : to.feed)
			});
		}
	}
	return out.map((c) => [c.id, c]);
}));
const finishes = (c) => c.weapon === "branch" && trunk(c.key) === "melee";
const MELEES = MACHINES.map((_, i) => new Map([...CARDS.values()].flatMap((c) => c.machine === i && isMelee(c.def) ? [[tip(c.key), c.def]] : [])));
const meleeBy = (machine, name) => MELEES[machine].get(name);
const FORKS = MACHINES.map((m) => {
	const all = m.branches.map((b) => ({
		...b,
		key: CARDS.get(b.to.id).key
	}));
	return new Map(all.flatMap((b) => b.from).map((k) => [k, all.filter((b) => b.from.includes(k))]));
});
const forksOf = (machine, key) => FORKS[machine].get(key) ?? [];
const midway = (d, stage) => d.stages.length === 1 || stage + 1 < d.stages.length;
const forkAt = (d, { stages }, stage) => stages?.includes(stage + 1) ?? midway(d, stage);
const TURNS = {
	f: "fore",
	s: "side",
	b: "back"
};
const stays = (d, from, stage, to) => {
	if (d === void 0) return false;
	if (d.auto || d.noDash) return true;
	if (!midway(d, stage)) return false;
	return to === from || d.stages.length > 1 && (to === "n" || from === "d" && to === "f");
};
function turnsOf(machine, mode, key, stage) {
	const d = MELEES[machine].get(tip(key));
	const own = ({ mode: only }) => only === void 0 || only === mode;
	const taken = forksOf(machine, key).filter((b) => b.press === "melee" && own(b) && (!d || forkAt(d, b, stage)));
	const rows = MACHINES[machine].routes.filter(([from, when, , only]) => (from === key || from === "melee") && own({ mode: only }) && (when !== "last" || !d || stage + 1 === d.stages.length));
	return [
		"n",
		"f",
		"s",
		"b"
	].filter((k) => {
		const list = rows.filter(([, , to]) => to.includes("melee") || to.includes(`melee.${k}`));
		return list.length > 0 && list.every(([, when]) => when !== "never") && !stays(d, tip(key), stage, k) && !taken.some((b) => !b.lever || b.lever === TURNS[k]);
	});
}
function fallsOf(machine, mode = 0) {
	const list = (move, at) => [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && c.weapon !== "melee" && c.weapon !== "counter" && !finishes(c) && (c.mode < 0 || c.mode === at) && c.def.move === move);
	return list("stop", mode).flatMap((from) => {
		const next = formAfter(from.def, mode);
		return list("free", next).filter((to) => to.weapon !== "branch" && MACHINES[machine].routes.some(([k, when, keys, only]) => when !== "never" && when !== "hit" && (k === from.key || k === trunk(from.key)) && keys.includes(to.key) && (only === void 0 || only === next))).map((to) => [from, to]);
	});
}
Object.fromEntries([...CARDS.values()].flatMap((c) => "blow" in c.def && c.def.blow ? [[c.id, c.def.blow]] : []));
const machineIndex = (id) => MACHINES.findIndex((m) => m.id === id);
// src/tuning/slides.ts
const SLIDES = {
	halt: {
		name: "止まる",
		coast: 2.6
	},
	plant: {
		name: "踏ん張る",
		coast: 7
	},
	brake: {
		name: "短く滑る",
		coast: 10
	},
	skid: {
		name: "滑る",
		coast: 15
	},
	flow: {
		name: "流れる",
		coast: 24
	},
	drift: {
		name: "滑り撃ち",
		coast: 52
	}
};
// src/tuning/cpu.ts
const weights = {
	tactic: {
		lasts: 60,
		lastsSpread: 130,
		tradeShots: 1,
		waitForOpening: .55,
		perBoostLead: 1.5,
		closeIn: .3,
		closeInWithMeleeStyle: .8,
		closeInDuringBurst: 3,
		fallBack: .3,
		fallBackPerBoostDeficit: 1,
		weakBelowHp: .35,
		fallBackWhenDoubleTeamed: .9,
		helpMate: 3
	},
	tradeShots: {
		distance: 1,
		shooting: 1,
		melee: 1,
		punishing: 1.15,
		drifting: 1,
		landingEarly: 1
	},
	waitForOpening: {
		distance: 1.05,
		shooting: .15,
		melee: .4,
		punishing: 1.2,
		drifting: 1.7,
		landingEarly: 1.1
	},
	closeIn: {
		distance: .55,
		shooting: .8,
		melee: 2.2,
		punishing: .95,
		drifting: .5,
		landingEarly: .8
	},
	fallBack: {
		distance: 1.45,
		shooting: .4,
		melee: .15,
		punishing: .6,
		drifting: .8,
		landingEarly: 1.4
	},
	helpMate: {
		distance: .9,
		shooting: 1.5,
		melee: 1,
		punishing: 1,
		drifting: .6,
		landingEarly: .8
	},
	panic: {
		risesPerHurtFrame: .012,
		calmsPerFrame: .0025,
		misreadsMore: 1,
		noticesSlower: .25,
		resistedByTeamPlay: .6
	},
	targeting: {
		looksAroundEvery: 10,
		looksAroundEverySpread: 14,
		unitsPerPoint: 25,
		untouchablePenalty: 6.8,
		aimsAtMe: .5,
		swinging: .89,
		mateAimsToo: .55,
		attacksMate: 2.2,
		inRedLock: 1.5,
		armoredPenalty: .8,
		hasOpening: 1.5,
		perHpSavedToWin: .005,
		staysOnCurrent: 1.6,
		beingCutByMatePenalty: 3
	},
	spacing: {
		leastShareOfHits: .4,
		backsOffWhenSparingHp: .6,
		stepsUpWhenTakingHits: .33,
		orderedForward: .62,
		orderedBack: 1.5,
		chasedWithin: 120
	},
	dodge: {
		inFrontCos: .6,
		mineWithin: 17,
		meleeWithin: 70,
		meleeReachMargin: 10,
		guardShotWithin: 5,
		stepBeforeMelee: 20,
		stepBeforeMeleeSpread: 6,
		guardBeforeMelee: 16,
		dodgesMelee: .35,
		dodgesMeleePerSkill: .5,
		countersMelee: .15,
		countersMeleePerGuard: 1.6,
		guardsMelee: 1.2,
		guardsWithoutBoost: 1.5,
		dashesOutOfMelee: .5,
		dashesOutOfShot: .6,
		sidestepsMelee: .7,
		tooLateWithin: 4,
		stepBeforeShot: 40,
		stepBeforeShotSpread: 60,
		stepBeforeBeam: 8,
		stepBeforeBeamSpread: 10,
		beamPassesWithin: 6,
		misjudgesPassBy: 40,
		shotPassesWithin: 17,
		usesEvasiveMove: .55,
		stepLength: 14,
		mindsBadGround: 3,
		earlierPerShotRadius: .75,
		stepBeforeTurret: 10,
		tooFastForTurret: 1.2,
		counterKickBeyond: 26,
		sameSideHabit: .5,
		commitsFor: 9,
		pulseMargin: 6,
		moreToRefillAmmo: .5,
		leapsOverMelee: .5,
		leapsNoLaterThan: 5
	},
	shooting: {
		clearOfMate: 14,
		main: 5,
		mainInGreenLock: .5,
		greenLockReach: 1.7,
		keepsChargeFor: 20,
		othersWhileCharged: .05,
		boostToSpare: .7,
		standingStillPenalty: 1.6,
		standingStillPenaltyAtOpening: .7,
		standingStillPenaltyWhenFallCancels: .35,
		coverMate: 5,
		escapeMove: 2,
		placing: 1.1,
		placingWhileFoeIsDown: 2.5,
		shieldUnderFire: 1.6,
		wardOff: 1.8,
		wardOffAtOpening: 2,
		punisherAtOpening: 3,
		anyAtOpening: 1.4,
		recallPlaced: 1.5,
		smokescreen: 5,
		poolBelowBoost: .35,
		decoy: 2,
		lastRound: .25,
		intoShield: .1,
		mainIntoArmor: .5,
		dashingFoePenalty: .61,
		chargesAgainAfter: 260,
		chargesAgainAfterSpread: 560,
		triggersPlaced: 2.4,
		mainThatEndsMode: .3,
		gunArcMargin: .09,
		diveIn: .4,
		powerUp: 2,
		refillsBelowAmmo: .7
	},
	melee: {
		atOpening: 4,
		watchedAtCloseRange: .8,
		watched: .15,
		unwatched: 1,
		intoCounter: .05,
		moreToRefillAmmo: .5
	},
	tempo: {
		thinksEvery: 4,
		thinksEverySpread: 8,
		hesitatesOverWeakChoices: 1,
		stepBeforeFiring: 4,
		dashBeforeFiring: 7,
		doubtsLandingWithBoostLeft: .7,
		nextAttackAfterOpening: 12,
		nextAttackAfter: 190,
		nextAttackSoonerByAggression: 180,
		nextAttackAfterSpread: 16,
		followsUpAtOpening: .35,
		followsUpWhileWatched: .08,
		followsUp: .1,
		cancelsRecovery: .4,
		autofiresFor: 26,
		autofiresForSpread: 46
	},
	combo: {
		timeWhenOtherFoeIsOut: 700,
		timeWhenOtherFoeIsFar: 400,
		timeWhenOtherFoeAimsAtMe: 60,
		timeWhenOtherFoeLooksAway: 150,
		timePerUnitToOtherFoe: .54,
		dashesOutOfWhiff: .91,
		acceptsDamageBelowBest: 12,
		hopsAwayAfter: .45
	},
	moving: {
		dashFor: 8,
		dashForSpread: 17,
		riseFor: 4,
		riseForSpread: 16,
		dashesKeptInReserve: .4,
		dashesKeptPerThrift: 1.3,
		landsWhenSafeBelowBoost: .51,
		dashAgain: 1,
		hopOutOfDash: 5,
		coastOutOfDash: .7,
		stepOutOfDash: .4,
		stepAfterDrift: .1,
		holdStepFor: 0,
		rideWholeStep: .1,
		cutStepAfter: 1,
		cutStepAfterSpread: 5,
		hopOutOfStep: .8,
		stepOffLanding: .35,
		pressBeforeLandingEnds: 8,
		coastBeforeHop: 8,
		driftFor: 8,
		driftForSpread: 22,
		dashesPerFlight: 1,
		dashesPerFlightSpread: 4,
		fallsWithoutLever: .36,
		leadsFoeBy: 10
	},
	heading: {
		sideways: .6,
		keepsSide: .45,
		randomness: .7,
		unitsPerPointTooNear: 16,
		unitsPerPointTooFar: 24,
		keepsFromMate: 40,
		keepsFromOtherFoe: 60,
		hidesBehindCover: 1.2,
		losesSight: .7,
		crossesMineOrBeam: 2,
		crossesTrap: .8,
		hazardMargin: 4
	},
	flying: {
		needsBoostForFrames: 70,
		takesOffWhenFar: 1.5,
		takesOffWhenNear: .9,
		takesOffUnderFire: .7,
		looksAhead: 84,
		facesFoe: 1.1,
		turningPenalty: .35,
		meleeArc: 1.3,
		keepsHeadingFor: 16,
		keepsHeadingForSpread: 18,
		fliesFor: 31,
		fliesForSpread: 64,
		climbsWhenFar: 44,
		climbsWhenNear: 18,
		firstAttackWithin: 14,
		nextAttackAfter: 34
	},
	landing: {
		justFalls: .4,
		justFallsPerWaste: .7,
		shootsThenFalls: 2.7,
		stepsFirst: .7,
		hopsFirst: 1,
		leapsFirst: 3,
		stepsOffLeap: .8,
		pool: 2.5,
		diverRestsUntilBoost: .6,
		keepsSkimmingWithin: 100,
		foeBusyForAtLeast: 14
	},
	downed: {
		liesFor: 40,
		liesForSpread: 30,
		weakBelowHp: .55,
		burstsOutWhenWeak: 1,
		burstsOut: .35,
		recovers: .35,
		recoversEachFrame: .3,
		recoversInPlace: .2,
		foeWithin: 50
	},
	burst: {
		superWorth: 120,
		lowBelowHp: .48,
		eachFrameWhenFull: .006,
		eachFrameWhenHalf: .1,
		halfOnlyBelowBoost: .5
	}
};
const levels = [
	{
		name: "凪",
		noticesAfter: [
			20,
			36,
			74
		],
		seesFramesAgo: 24,
		othersNoticedSlowerBy: 2.2,
		overlooksOthersShots: .6,
		misreadsTimingBy: .4,
		holdsButtonFor: [5, 3],
		pausesAfterFiring: [
			2,
			14,
			32
		],
		wavers: .6,
		aggression: .25,
		dodges: .3,
		punishesOpenings: .3,
		guards: .05,
		playsForTeam: .2,
		avoidsWaste: .35
	},
	{
		name: "微風",
		noticesAfter: [
			18,
			30,
			62
		],
		seesFramesAgo: 21,
		othersNoticedSlowerBy: 2,
		overlooksOthersShots: .45,
		misreadsTimingBy: .32,
		holdsButtonFor: [4, 3],
		pausesAfterFiring: [
			1,
			10,
			24
		],
		wavers: .45,
		aggression: .4,
		dodges: .5,
		punishesOpenings: .45,
		guards: .12,
		playsForTeam: .4,
		avoidsWaste: .55
	},
	{
		name: "強風",
		noticesAfter: [
			16,
			25,
			52
		],
		seesFramesAgo: 18,
		othersNoticedSlowerBy: 1.8,
		overlooksOthersShots: .32,
		misreadsTimingBy: .24,
		holdsButtonFor: [4, 2],
		pausesAfterFiring: [
			0,
			7,
			18
		],
		wavers: .3,
		aggression: .55,
		dodges: .68,
		punishesOpenings: .62,
		guards: .2,
		playsForTeam: .6,
		avoidsWaste: .75
	},
	{
		name: "時化",
		noticesAfter: [
			15,
			21,
			44
		],
		seesFramesAgo: 16,
		othersNoticedSlowerBy: 1.6,
		overlooksOthersShots: .2,
		misreadsTimingBy: .17,
		holdsButtonFor: [3, 3],
		pausesAfterFiring: [
			0,
			4,
			13
		],
		wavers: .15,
		aggression: .78,
		dodges: .82,
		punishesOpenings: .8,
		guards: .3,
		playsForTeam: .8,
		avoidsWaste: .9
	},
	{
		name: "大時化",
		noticesAfter: [
			14,
			17,
			30
		],
		seesFramesAgo: 14,
		othersNoticedSlowerBy: 1.3,
		overlooksOthersShots: .08,
		misreadsTimingBy: .1,
		holdsButtonFor: [2, 2],
		pausesAfterFiring: [
			0,
			1,
			6
		],
		wavers: .05,
		aggression: 1,
		dodges: .93,
		punishesOpenings: .95,
		guards: .38,
		playsForTeam: .95,
		avoidsWaste: 1
	},
	{
		name: "海神",
		noticesAfter: [
			0,
			0,
			0
		],
		seesFramesAgo: 0,
		othersNoticedSlowerBy: 1,
		overlooksOthersShots: 0,
		misreadsTimingBy: 0,
		holdsButtonFor: [1, 0],
		pausesAfterFiring: [
			0,
			0,
			0
		],
		wavers: 0,
		aggression: 1,
		dodges: 1,
		punishesOpenings: 1,
		guards: .38,
		playsForTeam: 1,
		avoidsWaste: 1,
		dodgesFramesBeforeHit: 10,
		habits: {
			targeting: { staysOnCurrent: .5 },
			shooting: {
				main: 1,
				greenLockReach: 0,
				keepsChargeFor: 130,
				othersWhileCharged: 1,
				standingStillPenalty: .88,
				standingStillPenaltyAtOpening: .45,
				chargesAgainAfter: 90
			},
			tempo: {
				dashBeforeFiring: 5,
				nextAttackSoonerByAggression: 190,
				followsUpAtOpening: .7,
				followsUp: .3
			},
			moving: {
				dashForSpread: 22,
				riseForSpread: 8,
				holdStepFor: 6,
				rideWholeStep: 1,
				stepOffLanding: 0,
				pressBeforeLandingEnds: 0,
				coastBeforeHop: 1
			}
		}
	}
];
const CPU = {
	levels,
	weights
};
const GROUPS = Object.keys(weights);
const WEIGHTS_BY_LEVEL = levels.map(({ habits }) => Object.fromEntries(GROUPS.map((g) => [g, {
	...weights[g],
	...habits?.[g]
}])));
const weightsAt = (level) => WEIGHTS_BY_LEVEL[level];
// src/sim/input.ts
const BTN = {
	shot: 1,
	melee: 2,
	jump: 4,
	search: 8,
	sub: 16,
	spShot: 32,
	spMelee: 64,
	burst: 128,
	order: 256
};
const packPad = (p) => p.x + 1 | p.y + 1 << 2 | p.btn << 4;
const unpackPad = (w) => ({
	x: (w & 3) - 1,
	y: (w >> 2 & 3) - 1,
	btn: w >> 4
});
const NEUTRAL = packPad({
	x: 0,
	y: 0,
	btn: 0
});
const GRIP = {
	main: [BTN.shot, 0],
	melee: [BTN.melee, 0],
	sub: [BTN.sub, BTN.shot | BTN.melee],
	spShot: [BTN.spShot, BTN.shot | BTN.jump],
	spMelee: [BTN.spMelee, BTN.melee | BTN.jump],
	chargeShot: [0, 0],
	chargeMelee: [0, 0],
	super: [BTN.burst, 0]
};
function gripped(btn, by) {
	const [single, chord] = GRIP[by];
	return (btn & single) !== 0 || chord !== 0 && (btn & chord) === chord;
}
function joined(s, by) {
	const [, chord] = GRIP[by];
	const late = Math.max(chord & BTN.shot ? s.shotAge : 0, chord & BTN.melee ? s.meleeAge : 0, chord & BTN.jump ? s.jumpAge : 0);
	return chord !== 0 && late <= SYSTEM.input.chord;
}
const createInput = () => ({
	x: 0,
	y: 0,
	btn: 0,
	prev: 0,
	prevX: 0,
	prevY: 0,
	tapX: 0,
	tapY: 0,
	tapAge: 99,
	downAge: 99,
	jumpAge: 99,
	shotAge: 99,
	meleeAge: 99,
	shotHold: 0,
	meleeHold: 0,
	cmd: CMD.none,
	cmdAge: 99,
	cmdX: 0,
	cmdY: 0,
	cmdRest: 0,
	pent: 0,
	next: CMD.none,
	nextX: 0,
	nextY: 0,
	nextRest: 0,
	leanAge: 99,
	rest: 0,
	still: 0,
	searchHit: 0,
	orderHit: 0,
	jumpEdge: 0
});
const BLOWS = [
	CMD.main,
	CMD.sub,
	CMD.melee,
	CMD.chargeShot,
	CMD.chargeMelee,
	CMD.guard
];
const AFTER = {
	[CMD.step]: /* @__PURE__ */ new Set([
		...BLOWS,
		CMD.spShot,
		CMD.spMelee,
		CMD.jump,
		CMD.dash
	]),
	[CMD.dash]: /* @__PURE__ */ new Set([
		...BLOWS,
		CMD.spShot,
		CMD.spMelee
	]),
	[CMD.jump]: new Set(BLOWS)
};
const LEANT = /* @__PURE__ */ new Set([
	CMD.sub,
	CMD.spShot,
	CMD.spMelee,
	CMD.melee
]);
const leans = (x, y) => x !== 0 || y !== 0;
const mashes = (s, cmd, was, x, y) => cmd === was && LEANT.has(cmd) && leans(x, y) && !leans(s.x, s.y) && s.leanAge <= SYSTEM.input.leanBuffer;
function stamp(s, cmd) {
	if (LEANT.has(cmd) && leans(s.x, s.y)) s.leanAge = 0;
}
function queue(s, cmd) {
	if (mashes(s, cmd, s.next, s.nextX, s.nextY)) return;
	stamp(s, cmd);
	s.next = cmd;
	s.nextX = s.x;
	s.nextY = s.y;
	s.nextRest = s.rest;
}
function put(s, cmd) {
	if (s.pent && AFTER[s.cmd]?.has(cmd) || mashes(s, cmd, s.cmd, s.cmdX, s.cmdY)) return queue(s, cmd);
	stamp(s, cmd);
	s.cmd = cmd;
	s.cmdAge = 0;
	s.cmdX = s.x;
	s.cmdY = s.y;
	s.cmdRest = s.rest;
	s.next = CMD.none;
}
function pass(s) {
	if (s.next === CMD.none) return;
	s.cmd = s.next;
	s.cmdAge = 0;
	s.cmdX = s.nextX;
	s.cmdY = s.nextY;
	s.cmdRest = s.nextRest;
	s.next = CMD.none;
}
function charge(s, hold, button, full, cmd, frozen, halted) {
	if (!full) return 0;
	if (s.btn & button) return frozen || halted ? hold : Math.min(full, hold + 1);
	if (s.prev & button && hold >= full) {
		put(s, cmd);
		return 0;
	}
	return halted ? hold : Math.max(0, hold - SYSTEM.charge.drain);
}
const FACE = BTN.shot | BTN.melee | BTN.jump;
const allWithin = (s, frames) => (s.btn & FACE) === FACE && Math.max(s.shotAge, s.meleeAge, s.jumpAge) <= frames;
function readInput(s, word, chargeShot, chargeMelee, frozen = false, morphs = false, stuck = false, burstReady = false, stopped = false, halted = false) {
	const p = unpackPad(word);
	s.prev = s.btn;
	s.prevX = s.x;
	s.prevY = s.y;
	s.x = p.x;
	s.y = p.y;
	s.btn = p.btn;
	s.pent = stuck || stopped ? 2 : Math.max(0, s.pent - 1);
	if (!stopped && (!stuck || s.cmdAge > 0)) s.cmdAge = Math.min(99, s.cmdAge + 1);
	s.rest = s.x || s.y ? Math.min(99, s.rest + 1) : 0;
	s.still = s.rest ? 0 : Math.min(99, s.still + 1);
	if (s.cmdAge > SYSTEM.input.buffer) {
		s.cmd = CMD.none;
		pass(s);
	}
	s.tapAge = Math.min(99, s.tapAge + 1);
	s.downAge = Math.min(99, s.downAge + 1);
	s.jumpAge = Math.min(99, s.jumpAge + 1);
	s.shotAge = Math.min(99, s.shotAge + 1);
	s.meleeAge = Math.min(99, s.meleeAge + 1);
	s.leanAge = Math.min(99, s.leanAge + 1);
	const press = s.btn & ~s.prev;
	s.searchHit = press & BTN.search ? 1 : 0;
	s.orderHit = press & BTN.order ? 1 : 0;
	s.jumpEdge = press & BTN.jump ? 1 : 0;
	const moved = s.x !== s.prevX || s.y !== s.prevY;
	let stepped = false;
	if (moved && (s.x !== 0 || s.y !== 0)) {
		if (s.tapAge <= SYSTEM.input.doubleTap && s.tapX === s.x && s.tapY === s.y) {
			stepped = true;
			s.tapAge = 99;
		} else {
			s.tapX = s.x;
			s.tapY = s.y;
			s.tapAge = 0;
		}
	}
	if (moved && s.x === 0 && s.y === 1 && s.downAge <= SYSTEM.input.guardWindow) put(s, CMD.guard);
	else if (stepped) put(s, morphs && s.btn & s.prev & BTN.jump ? CMD.morph : CMD.step);
	if (s.x === 0 && s.y === -1) s.downAge = 0;
	else if (s.x !== 0) s.downAge = 99;
	if (press & BTN.shot) s.shotAge = 0;
	if (press & BTN.melee) s.meleeAge = 0;
	const wasJump = s.jumpAge;
	if (press & BTN.jump) s.jumpAge = 0;
	const near = SYSTEM.input.chord;
	const a = s.shotAge <= near && (s.btn & BTN.shot) !== 0;
	const b = s.meleeAge <= near && (s.btn & BTN.melee) !== 0;
	const c = s.jumpAge <= near && (s.btn & BTN.jump) !== 0;
	const face = press & FACE;
	if (press & BTN.burst || face && allWithin(s, burstReady ? SYSTEM.input.burst : near)) put(s, CMD.burst);
	else if (press & BTN.sub || face && a && b) put(s, CMD.sub);
	else if (press & BTN.spShot || face && a && c) put(s, CMD.spShot);
	else if (press & BTN.spMelee || face && b && c) put(s, CMD.spMelee);
	else if (press & BTN.jump) {
		const dash = wasJump <= SYSTEM.input.doubleTap || s.pent > 0 && (s.cmd === CMD.dash || s.next === CMD.dash);
		if (dash) s.jumpAge = 50;
		if (stepped) {
			put(s, CMD.step);
			queue(s, CMD.jump);
		} else put(s, dash ? CMD.dash : CMD.jump);
	} else if (press & BTN.melee) put(s, CMD.melee);
	else if (press & BTN.shot) put(s, CMD.main);
	s.shotHold = charge(s, s.shotHold, BTN.shot, chargeShot, CMD.chargeShot, frozen, halted);
	s.meleeHold = charge(s, s.meleeHold, BTN.melee, chargeMelee, CMD.chargeMelee, frozen, halted);
}
// src/sim/legs.ts
const L$1 = SYSTEM.lift;
const T$1 = SYSTEM.step;
const I$1 = SYSTEM.inertia;
function legsOf(m, mode) {
	const own = m.modes[mode].legs;
	return own ? {
		...m.legs,
		...own
	} : m.legs;
}
function climbOf(m, mode) {
	const { light, float } = legsOf(m, mode);
	const at = (ends, k) => ends[0] + (ends[1] - ends[0]) * k;
	return {
		rise: at(L$1.rise, light),
		kick: at(L$1.kick, light),
		gravity: at(L$1.gravity, float),
		sink: at(L$1.sink, float)
	};
}
function dashSpeed(g, frame) {
	const k = clamp(1 - frame / g.fade, 0, 1);
	return g.cruise + (g.dash - g.cruise) * k * (2 - k);
}
function stepSpeed(g, run, kick) {
	const k = run / (T$1.distance * g.stride);
	const hold = T$1.holdSpeed * g.snap;
	return hold + (kick - hold) * Math.max(0, 1 - k * k);
}
const glideSpeed = (g) => g.cruise * I$1.glide * g.ride / (g.ride + I$1.halfRide);
const halting = (g, frame, frames) => (1 - g.halt * frame / frames) / (1 - g.halt * (frame - 1) / frames);
// src/tuning/stages.ts
const FIELD = {
	half: 440,
	apart: 26,
	back: 170
};
const BREAKS_AT = {
	saltstack: 180,
	container: 260,
	rib: 110,
	reef: 150,
	windpump: 90,
	salthouse: 150,
	scaffold: 100,
	floodlight: 90,
	coral: 60
};
const strength = (tag) => tag in BREAKS_AT ? { hp: BREAKS_AT[tag] } : {};
const box = (tag, x, z, hx, hz, y1, yaw = 0, y0 = 0) => ({
	t: "box",
	tag,
	x,
	z,
	hx,
	hz,
	y1,
	yaw,
	y0,
	...strength(tag)
});
const cyl = (tag, x, z, r, y1, y0 = 0) => ({
	t: "cyl",
	tag,
	x,
	z,
	r,
	y1,
	y0,
	...strength(tag)
});
const ramp = (tag, x, z, hx, hz, h0, h1, yaw = 0) => ({
	t: "ramp",
	tag,
	x,
	z,
	hx,
	hz,
	h0,
	h1,
	yaw
});
const hill = (tag, x, z, r, h) => ({
	t: "hill",
	tag,
	x,
	z,
	r,
	h
});
const mirrored = (s) => "yaw" in s ? {
	...s,
	z: -s.z,
	yaw: PI - s.yaw
} : {
	...s,
	z: -s.z
};
const turned = (s) => "yaw" in s ? {
	...s,
	x: -s.x,
	z: -s.z,
	yaw: s.yaw + PI
} : {
	...s,
	x: -s.x,
	z: -s.z
};
const both = (other, list) => list.flatMap((s) => [s, other(s)]);
const field = (id, name, kana, solids) => ({
	id,
	name,
	kana,
	solids,
	half: FIELD.half,
	spawns: [
		[
			-FIELD.apart,
			FIELD.back,
			PI
		],
		[
			FIELD.apart,
			FIELD.back,
			PI
		],
		[
			-FIELD.apart,
			-FIELD.back,
			0
		],
		[
			FIELD.apart,
			-FIELD.back,
			0
		]
	]
});
const ship = (x, z) => [
	box("ship.stern", x, z - 84, 24, 66, 46),
	box("ship.house", x, z - 106, 20, 23, 80, 0, 46),
	box("ship.bow", x, z + 48, 24, 22, 47),
	box("ship.bow", x, z + 87, 20, 17, 48),
	box("ship.bow", x, z + 116, 13, 12, 51),
	box("ship.bow", x, z + 137, 6, 9, 55)
];
const beam = (x, z, y) => box("beam", 0, 0, 3, len2(x, z) + 30, y + 7, atan2(x, z), y);
const STAGES = [
	field("saltpan", "SALTPAN", "塩の原", [
		...ship(222, -4),
		box("deck", 0, 0, 22, 10, 7.5, .18),
		box("deck", 156, 0, 12, 20, 7.5),
		box("deck", 322, 0, 16, 12, 7.5),
		cyl("saltstack", -164, 0, 12, 32),
		cyl("saltstack", -376, 0, 14, 38),
		...both(mirrored, [
			box("hull", -98, 104, 13, 40, 24, .5),
			box("hull", -290, 62, 12, 34, 20, -.3),
			box("hull", -150, 334, 11, 30, 18, -.9),
			cyl("saltstack", 74, 90, 9, 22),
			cyl("saltstack", -214, 154, 10, 28),
			cyl("saltstack", 62, 264, 10, 28),
			cyl("saltstack", 304, 236, 12, 34),
			cyl("saltstack", 338, 86, 10, 30),
			cyl("windpump", -30, 92, 3.4, 42),
			cyl("windpump", 134, 168, 3.4, 42),
			cyl("windpump", -226, 38, 3.4, 42),
			box("salthouse", 34, 52, 10, 7, 13, .4),
			box("salthouse", -152, 226, 10, 7, 13, -.5),
			hill("dune", -350, 220, 96, 16),
			hill("dune", -56, 304, 100, 15),
			hill("dune", 176, 336, 92, 14)
		])
	]),
	field("drydock", "DRYDOCK", "空の船渠", [
		box("block", 0, 0, 6, 6, 6.5, .78),
		beam(78, 16, 58),
		...both(turned, [
			box("quay", -236, 56, 104, 150, 15),
			ramp("ramp", -236, -124, 36, 30, 0, 15),
			ramp("ramp", -106, 120, 26, 26, 15, 0, PI / 2),
			box("gantry", -78, -16, 4.5, 4.5, 58),
			box("block", -26, 62, 7, 13, 11),
			box("block", 34, 126, 7, 13, 11),
			box("block", -36, 210, 7, 13, 11),
			box("container", -272, 132, 18, 8, 29, .2, 15),
			box("container", -178, 18, 8, 18, 28, .1, 15),
			box("container", -300, -18, 16, 7, 43, -.15, 15),
			cyl("bollard", -143, -62, 5, 21, 15),
			cyl("bollard", -143, 44, 5, 21, 15),
			cyl("bollard", -143, 172, 5, 21, 15),
			box("container", 98, 262, 20, 8, 13, .3),
			box("container", -72, 306, 9, 20, 26, .12),
			box("container", -204, 292, 20, 9, 26, .4),
			box("container", 32, 386, 24, 8, 13, -.06),
			box("container", 190, 340, 22, 9, 13, -.24),
			box("container", 318, 262, 9, 22, 26, -.1),
			box("container", -394, 44, 8, 20, 26, .06),
			box("scaffold", -98, -84, 3.5, 10, 27, .12),
			box("scaffold", 66, 198, 10, 3.5, 27, .35),
			box("scaffold", 46, 52, 3.5, 10, 27, -.5),
			cyl("floodlight", -58, 116, 2.6, 54),
			cyl("floodlight", -198, 98, 2.6, 66, 15)
		])
	]),
	field("whalefall", "WHALEFALL", "鯨の丘", [
		hill("mound", 0, 0, 160, 22),
		hill("mound", 344, 0, 104, 20),
		hill("mound", -356, 0, 100, 18),
		box("skull", 140, 0, 20, 25, 31, -1.5707963267948966),
		box("vertebra", -108, 0, 9, 11, 19, PI / 2),
		box("vertebra", -143, 0, 8, 10, 14, PI / 2),
		box("vertebra", -175, 0, 7, 9, 11.5, PI / 2),
		box("vertebra", -204, 0, 6, 8, 9.5, PI / 2),
		...both(mirrored, [
			...[
				-72,
				-48,
				-24,
				0,
				24,
				48,
				72
			].map((x) => cyl("rib", x, 34 - Math.abs(x) * .06, 3.9 - Math.abs(x) * .005, 66 - Math.abs(x) * .14)),
			hill("mound", 178, 176, 122, 28),
			hill("mound", -196, 170, 112, 24),
			hill("mound", 12, 304, 112, 15),
			hill("mound", 332, 300, 92, 16),
			hill("mound", -338, 312, 100, 17),
			box("vertebra", -92, 126, 10, 13, 16, .6),
			box("vertebra", 92, 108, 9, 12, 15, -.5),
			box("vertebra", -28, 232, 9, 12, 15, 1.2),
			box("skull", -300, 112, 14, 18, 19, .7),
			cyl("reef", 72, 196, 8, 22),
			cyl("reef", -156, 276, 10, 26),
			cyl("reef", 262, 74, 9, 28),
			cyl("reef", 236, 262, 11, 32),
			cyl("reef", -388, 176, 10, 28),
			cyl("coral", -120, 60, 2.8, 32),
			cyl("coral", -136, 72, 3.2, 38),
			cyl("coral", -118, 82, 2.6, 28),
			cyl("coral", 128, 62, 3, 36),
			cyl("coral", 142, 76, 3.4, 42),
			cyl("coral", 124, 84, 2.8, 34)
		])
	])
];
// src/sim/stage.ts
const CELL = 40;
const MARGIN = 16;
const plans = /* @__PURE__ */ new WeakMap();
const none = [];
let latest;
function planOf(stage) {
	if (latest?.solids === stage.solids) return latest.plan;
	const plan = plans.get(stage.solids) ?? draft(stage);
	latest = {
		solids: stage.solids,
		plan
	};
	return plan;
}
function draft(stage) {
	const all = stage.solids.map((s) => ({
		s,
		r: "r" in s ? s.r + 1 : len2(s.hx, s.hz) + 2
	}));
	const n = all.length ? Math.ceil(stage.half * 2 / CELL) : 0;
	const cells = Array.from({ length: n * n }, (_, i) => {
		const x = i % n * CELL - stage.half;
		const z = Math.floor(i / n) * CELL - stage.half;
		return all.filter(({ s, r }) => len2(s.x - clamp(s.x, x, x + CELL), s.z - clamp(s.z, z, z + CELL)) <= r + MARGIN);
	});
	const plan = {
		all,
		brittle: stage.solids.filter((s) => "hp" in s && s.hp !== void 0),
		half: stage.half,
		n,
		cells
	};
	plans.set(stage.solids, plan);
	return plan;
}
const RUINS_KEPT = 64;
const ruins = [];
function without(from, gone) {
	const known = ruins.find((r) => r.from === from && r.gone === gone);
	if (known) return known.left;
	const { all, brittle, half, n, cells } = planOf(from);
	const stays = ({ s }) => s !== gone;
	const left = {
		...from,
		solids: from.solids.filter((s) => s !== gone)
	};
	plans.set(left.solids, {
		all: all.filter(stays),
		brittle: brittle.filter((s) => s !== gone),
		half,
		n,
		cells: cells.map((c) => c.every(stays) ? c : c.filter(stays))
	});
	ruins.push({
		from,
		gone,
		left
	});
	if (ruins.length > RUINS_KEPT) ruins.shift();
	return left;
}
function around(stage, x, z) {
	const p = planOf(stage);
	if (!p.n) return none;
	const i = clamp(Math.floor((x + p.half) / CELL), 0, p.n - 1);
	const k = clamp(Math.floor((z + p.half) / CELL), 0, p.n - 1);
	return p.cells[k * p.n + i];
}
function local(s, x, z) {
	const c = cos(s.yaw);
	const n = sin(s.yaw);
	const dx = x - s.x;
	const dz = z - s.z;
	return [dx * c - dz * n, dx * n + dz * c];
}
function nearestOn(s, p) {
	const y = clamp(p.y, s.y0, s.y1);
	if (s.t === "cyl") {
		const k = Math.min(1, s.r / Math.max(.001, len2(p.x - s.x, p.z - s.z)));
		return {
			x: s.x + (p.x - s.x) * k,
			y,
			z: s.z + (p.z - s.z) * k
		};
	}
	const [lx, lz] = local(s, p.x, p.z);
	const [mx, mz] = [clamp(lx, -s.hx, s.hx), clamp(lz, -s.hz, s.hz)];
	const [c, n] = [cos(s.yaw), sin(s.yaw)];
	return {
		x: s.x + mx * c + mz * n,
		y,
		z: s.z - mx * n + mz * c
	};
}
function brittleNear(stage, a, b, reach) {
	const [dx, dy, dz] = [
		b.x - a.x,
		b.y - a.y,
		b.z - a.z
	];
	const long = dx * dx + dz * dz;
	return planOf(stage).brittle.flatMap((solid) => {
		const k = long > 0 ? clamp(((solid.x - a.x) * dx + (solid.z - a.z) * dz) / long, 0, 1) : 0;
		const p = {
			x: a.x + dx * k,
			y: a.y + dy * k,
			z: a.z + dz * k
		};
		const at = nearestOn(solid, p);
		return len3(p.x - at.x, p.y - at.y, p.z - at.z) <= reach ? [{
			solid,
			at
		}] : [];
	});
}
function hillHeight(s, x, z) {
	const dx = x - s.x;
	const dz = z - s.z;
	const q = 1 - (dx * dx + dz * dz) / (s.r * s.r);
	return q > 0 ? s.h * q * q : 0;
}
const rampTop = (s, lz) => s.h0 + (s.h1 - s.h0) * (clamp(lz, -s.hz, s.hz) + s.hz) / (2 * s.hz);
function rampHeight(s, x, z) {
	const [lx, lz] = local(s, x, z);
	return Math.abs(lx) > s.hx || Math.abs(lz) > s.hz ? 0 : rampTop(s, lz);
}
const slopeHeight = (slopes, x, z) => slopes.reduce((h, s) => Math.max(h, s.t === "hill" ? hillHeight(s, x, z) : rampHeight(s, x, z)), 0);
function surfaceAt(stage, x, z) {
	let h = 0;
	for (const { s } of around(stage, x, z)) if (s.t === "hill") h = Math.max(h, hillHeight(s, x, z));
	else if (s.t === "ramp") h = Math.max(h, rampHeight(s, x, z));
	return h;
}
function groundAt(stage, x, z, y) {
	let h = surfaceAt(stage, x, z);
	const limit = y + SYSTEM.body.stepUp;
	for (const { s } of around(stage, x, z)) if (s.t === "box") {
		if (s.y1 > limit || s.y1 <= h) continue;
		const [lx, lz] = local(s, x, z);
		if (Math.abs(lx) <= s.hx + 1 && Math.abs(lz) <= s.hz + 1) h = s.y1;
	} else if (s.t === "cyl") {
		if (s.y1 > limit || s.y1 <= h) continue;
		if (len2(x - s.x, z - s.z) <= s.r + 1) h = s.y1;
	}
	return h;
}
function overlap(s, lx, lz, r) {
	if (s.t === "cyl") {
		const d = len2(lx, lz);
		if (d >= s.r + r) return null;
		return d > 0 ? [
			lx / d,
			lz / d,
			s.r + r - d
		] : [
			1,
			0,
			s.r + r
		];
	}
	const ox = s.hx + r - Math.abs(lx);
	const oz = s.hz + r - Math.abs(lz);
	if (ox <= 0 || oz <= 0) return null;
	const c = cos(s.yaw);
	const n = sin(s.yaw);
	const ax = ox < oz ? lx < 0 ? -1 : 1 : 0;
	const az = ox < oz ? 0 : lz < 0 ? -1 : 1;
	return [
		ax * c + az * n,
		-ax * n + az * c,
		Math.min(ox, oz)
	];
}
function pushOut(stage, p, climb = false) {
	const { radius: r, height, stepUp, vault, vaultRise } = SYSTEM.body;
	const was = p.y - p.vy;
	for (const { s } of around(stage, p.x, p.z)) {
		if (s.t === "hill") continue;
		const [lx, lz] = s.t === "cyl" ? [p.x - s.x, p.z - s.z] : local(s, p.x, p.z);
		const top = s.t === "ramp" ? rampTop(s, lz) : s.y1;
		const foot = s.t === "ramp" ? 0 : s.y0;
		if (Math.max(p.y, was) >= top - stepUp || p.y + height <= foot) continue;
		const out = overlap(s, lx, lz, r);
		if (!out) continue;
		if (was + height <= foot) {
			p.y = foot - height;
			p.vy = 0;
			continue;
		}
		const [nx, nz, m] = out;
		p.x += nx * m;
		p.z += nz * m;
		if (climb && top - p.y <= vault) {
			p.y += vaultRise;
			continue;
		}
		const vn = p.vx * nx + p.vz * nz;
		if (vn < 0) {
			p.vx -= vn * nx * SYSTEM.inertia.lose.wall;
			p.vz -= vn * nz * SYSTEM.inertia.lose.wall;
		}
	}
	const lim = stage.half - r;
	if (Math.abs(p.x) > lim) {
		p.x = clamp(p.x, -lim, lim);
		p.vx *= 1 - SYSTEM.inertia.lose.wall;
	}
	if (Math.abs(p.z) > lim) {
		p.z = clamp(p.z, -lim, lim);
		p.vz *= 1 - SYSTEM.inertia.lose.wall;
	}
}
function slab(o, d, lo, hi, span) {
	if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
	let a = (lo - o) / d;
	let b = (hi - o) / d;
	if (a > b) [a, b] = [b, a];
	if (a > span[0]) span[0] = a;
	if (b < span[1]) span[1] = b;
	return span[0] <= span[1];
}
function segmentHit(stage, ax, ay, az, bx, by, bz, wallsOnly = false) {
	let best = 2;
	const dx = bx - ax;
	const dy = by - ay;
	const dz = bz - az;
	const flat = dx * dx + dz * dz;
	let slopes;
	for (const { s, r } of flat < 256 ? around(stage, ax, az) : planOf(stage).all) {
		const k = flat > 0 ? clamp(((s.x - ax) * dx + (s.z - az) * dz) / flat, 0, 1) : 0;
		const gx = ax + dx * k - s.x;
		const gz = az + dz * k - s.z;
		if (gx * gx + gz * gz > r * r) continue;
		if (s.t === "hill" || s.t === "ramp") {
			if (!wallsOnly) (slopes ??= []).push(s);
			continue;
		}
		if (s.t === "box") {
			const [lx, lz] = local(s, ax, az);
			const [mx, mz] = local(s, bx, bz);
			const span = [0, 1];
			if (slab(lx, mx - lx, -s.hx, s.hx, span) && slab(ay, dy, s.y0, s.y1, span) && slab(lz, mz - lz, -s.hz, s.hz, span)) best = Math.min(best, span[0]);
		} else {
			const ox = ax - s.x;
			const oz = az - s.z;
			const a = dx * dx + dz * dz;
			const b = ox * dx + oz * dz;
			const c = ox * ox + oz * oz - s.r * s.r;
			const span = [0, 1];
			if (a < 1e-9) {
				if (c > 0) continue;
			} else {
				const q = b * b - a * c;
				if (q < 0) continue;
				const e = Math.sqrt(q);
				span[0] = Math.max(0, (-b - e) / a);
				span[1] = Math.min(1, (-b + e) / a);
				if (span[0] > span[1]) continue;
			}
			if (slab(ay, dy, s.y0, s.y1, span)) best = Math.min(best, span[0]);
		}
	}
	if (!slopes) return Math.min(ay, by) <= 0 ? Math.min(best, ay <= 0 ? 0 : ay / (ay - by)) : best <= 1 ? best : -1;
	const n = Math.max(1, Math.ceil(Math.sqrt(flat + dy * dy) / 3));
	for (let i = 1; i <= n; i++) {
		const t = i / n;
		if (t >= best) break;
		if (ay + dy * t > slopeHeight(slopes, ax + dx * t, az + dz * t)) continue;
		best = (i - .5) / n;
		break;
	}
	return best <= 1 ? best : -1;
}
// src/sim/state.ts
const ST = {
	ground: 0,
	rise: 1,
	fall: 2,
	dash: 3,
	dashEnd: 4,
	step: 5,
	stepEnd: 6,
	land: 7,
	guard: 8,
	guardHit: 9,
	slide: 10,
	act: 11,
	stagger: 12,
	stun: 13,
	knock: 14,
	down: 15,
	getUp: 16,
	dead: 17,
	enter: 18,
	ukemi: 19,
	burst: 20,
	recoil: 21,
	morph: 22
};
const UKEMI = {
	spot: 0,
	leap: 1,
	slide: 2,
	kneel: 3
};
const ORDER = {
	free: 0,
	forward: 1,
	back: 2,
	focus: 3
};
const spec = (f) => MACHINES[f.machine];
const burstOf = (f) => f.burstLeft > 0 ? BURSTS[f.burstType] : null;
const ammoSlot = (a) => CARDS.get(a.id).slot;
const meleeOf = (f) => f.mk ? meleeBy(f.machine, f.mk) : void 0;
const stageOf = (f) => f.mPhase === 1 ? meleeOf(f)?.stages[f.mStage] : void 0;
const fixed = (f) => (f.act ?? meleeOf(f))?.noDash === true;
const usesSuper = (f) => (f.act ?? meleeOf(f)) === spec(f).actions.super;
function loadAmmo(f, start) {
	actionsOf(spec(f)).forEach((a, i) => {
		f.ammo[i] = a?.ammo ? start && a.ammo.start !== void 0 ? a.ammo.start : a.ammo.max : 0;
		f.reload[i] = 0;
	});
	f.loading = 0;
}
function createFighter(slot, s, stage) {
	const m = MACHINES[s.machine];
	const [x, z, yaw] = stage.spawns[slot];
	const f = {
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
		st: ST.ground,
		sf: 0,
		sd: 0,
		dirX: 0,
		dirZ: 1,
		tapBoost: 0,
		stepWay: 0,
		stepRun: 0,
		stepKick: 0,
		stepRest: 0,
		rainbow: 0,
		airborneOver: 0,
		act: null,
		af: 0,
		actSent: 0,
		actTrack: 0,
		mark: -1,
		red: 0,
		aimX: 0,
		aimY: 0,
		aimZ: 0,
		actCancelled: 0,
		actTurned: 0,
		parting: 0,
		side: 1,
		hop: 0,
		hopAge: 0,
		mk: "",
		mStage: 0,
		mPhase: 0,
		mHits: 0,
		next: 0,
		mSide: 1,
		mTurn: 0,
		mShun: 0,
		mCut: 0,
		mLift: 0,
		mAway: 0,
		mRan: 0,
		mPace: 0,
		mode: 0,
		modeLeft: 0,
		fold: 0,
		veer: 0,
		plunge: 0,
		skips: m.skip?.times ?? 0,
		slow: 0,
		rounds: 0,
		ammo: [],
		reload: [],
		loading: 0,
		target: slot < 2 ? 2 : 0,
		targetHold: 0,
		inv: 0,
		yellow: 0,
		hard: 0,
		grip: null,
		gripBy: -1,
		rouse: 0,
		ukemi: 0,
		downValue: 0,
		corr: 0,
		taken: 0,
		comboAge: 0,
		flinch: 0,
		guardUsed: 0,
		guardDrain: 0,
		guardCool: 0,
		guardBuff: 0,
		guardGain: 0,
		stop: 0,
		cut: 0,
		lastHitBy: -1,
		order: 0,
		dealt: 0,
		kills: 0,
		deaths: 0,
		landHits: 0,
		grounded: 1,
		sent: 0,
		caught: 0,
		caughtOn: 0
	};
	loadAmmo(f, true);
	f.y = groundAt(stage, x, z, 60);
	return f;
}
function createWorld(setup) {
	const stage = STAGES[setup.stage];
	const fighters = [];
	setup.slots.forEach((s, i) => {
		if (s) fighters.push(createFighter(i, s, stage));
	});
	const w = {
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
		events: []
	};
	for (const f of fighters) f.target = pickTarget(w, f, -1);
	return w;
}
const bySlot = (w, slot) => w.fighters.find((f) => f.slot === slot);
const allyOf = (w, f) => w.fighters.find((o) => o.team === f.team && o !== f);
const nextId = (f) => f.slot + 4 * ++f.sent;
const serial = (id) => id >> 2;
const alive = (f) => f.st !== ST.dead && f.st !== ST.enter;
const burstReady = (f) => f.burstLeft > 0 ? !f.superUsed : f.ex >= 50;
const aimedAt = (f) => f.mark >= 0 ? f.mark : f.target;
function stepLeft(f) {
	const way = f.stepWay - 1;
	const held = f.input.x * (Math.floor(way / 3) - 1) + f.input.y * (way % 3 - 1) > 0;
	return (f.boost > 0 && held ? SYSTEM.step.heldDistance : SYSTEM.step.distance) * legsOf(spec(f), f.mode).stride - f.stepRun;
}
function pickTarget(w, f, not) {
	const foes = w.fighters.filter((o) => o.team !== f.team);
	const pick = foes.find((o) => o.slot !== not && alive(o)) ?? foes.find((o) => o.slot !== not) ?? foes[0];
	return pick ? pick.slot : -1;
}
function emit(w, t, f, v = 0, s = "", b = -1, at) {
	w.events.push({
		t,
		a: f ? f.slot : -1,
		b,
		x: at?.x ?? f?.x ?? 0,
		y: at?.y ?? (f ? f.y + SYSTEM.body.center : 0),
		z: at?.z ?? f?.z ?? 0,
		v,
		s
	});
}
const isStray = (w, e) => e.t === "hit" && bySlot(w, e.a).team === bySlot(w, e.b).team;
const isReacting = (f) => f.st === ST.stagger || f.st === ST.stun || f.st === ST.knock || f.st === ST.down || f.st === ST.getUp || f.st === ST.guardHit;
const heartOf = (f) => f?.st === ST.down ? SYSTEM.body.lying : SYSTEM.body.center;
const isFree = (f) => f.st <= ST.stepEnd || f.st === ST.slide || f.st === ST.ukemi || f.st === ST.morph;
const noCmd = (f) => {
	f.input.cmd = CMD.none;
	f.input.cmdAge = 99;
};
// src/sim/cancel.ts
function moveKey(f) {
	const def = f.act ?? meleeOf(f);
	return def ? CARDS.get(def.id).key : "";
}
const leanOf = (x, y) => x !== 0 ? "side" : y > 0 ? "fore" : y < 0 ? "back" : void 0;
const firesAt = (a) => a.spawns?.[0]?.at ?? a.start;
const steadiesAt = (a) => a.steady === void 0 ? 1e400 : firesAt(a) - a.steady;
const steadied = ({ act: a, af }) => a !== null && af >= steadiesAt(a);
const lastAt = (a) => (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
const crashes = (a) => a.blow !== void 0 && !a.spawns;
const gives = (a) => !a.blow && !a.dive && (a.spawns ? a.spawns[0].shot.kind !== "laser" : (a.assist ?? a.mode ?? a.aid) !== void 0);
const poised = ({ act: a, af, rounds }) => a !== null && !rounds && af < firesAt(a) && af >= firesAt(a) - SYSTEM.input.firesAnywayWithin && gives(a);
const emptied = (a, af) => af > Math.max(lastAt(a), a.glide?.to ?? 0, a.blow ? a.blow.start + a.blow.active : 0);
const tempoOf = (f) => f.burstLeft > 0 ? SYSTEM.melee.burstTempo : 1;
const strikesIn = (f, s) => Math.round(s.start * tempoOf(f));
function beat(f) {
	const s = stageOf(f);
	const tempo = tempoOf(f);
	const at = strikesIn(f, s);
	const past = at + (s.leave === void 0 ? s.active : Math.round(s.leave * tempo));
	return {
		at,
		link: closing(f) ? past : Math.min(past, at + Math.min(s.active, SYSTEM.melee.linkAfter)),
		past,
		end: Math.round(s.total * tempo)
	};
}
const closing = (f) => !f.mk || f.mStage === meleeOf(f).stages.length - 1;
const hefty = (f) => ["hard", "bounce"].includes(stageOf(f).hit) || f.mStage > 0 && closing(f);
function reached(f, when) {
	if (when === "start") return true;
	if (when === "never") return false;
	if (f.mk) {
		if (f.mPhase !== 1) return false;
		const b = beat(f);
		if (when === "hit") return f.mHits > 0 && f.af >= b.link;
		if (when === "last") return f.mHits > 0 && closing(f) && f.af >= b.past;
		return f.af >= (when === "fire" ? b.at : when);
	}
	if (!f.act) return true;
	if (when === "hit" || when === "last" && crashes(f.act)) return f.mHits > 0;
	return f.af >= (when === "fire" ? firesAt(f.act) : when === "last" ? lastAt(f.act) : when);
}
const striking = (f) => f.mk !== "" || f.act !== null && crashes(f.act);
const swungBy = ({ act, af }) => act?.blow !== void 0 && af >= act.blow.start + act.blow.active;
const missed = (f) => f.mHits === 0 && (f.mk ? f.mPhase === 1 && f.af >= beat(f).past : swungBy(f));
function routed(f, to, holds) {
	const from = moveKey(f);
	const root = f.act && finishes(CARDS.get(f.act.id)) ? from : trunk(from);
	let some = false;
	for (const [key, when, list, mode] of spec(f).routes) {
		if (key !== from && key !== root) continue;
		if (mode !== void 0 && mode !== f.mode) continue;
		if (!list.some((k) => k === to || k === trunk(to))) continue;
		if (when === "never") return false;
		some ||= holds(when);
	}
	return some;
}
const routeOpen = (f, to) => routed(f, to, (when) => reached(f, when));
const routeLive = (f, to) => routed(f, to, (when) => when !== "hit" && when !== "last" || !missed(f) && (when === "hit" || closing(f)));
function burstOpen(f, press) {
	const b = burstOf(f);
	if (!b || f.act?.weapon !== "shot" || f.af < firesAt(f.act)) return false;
	return press === "melee" ? b.shotToMelee : b.shotChain && (press === "main" || press === "sub" || press === "spShot");
}
function stance(f) {
	if (f.st === ST.land) return ["land"];
	if (f.st === ST.getUp) return f.rainbow ? ["popUp"] : [];
	if (f.st === ST.guard) return ["guard"];
	if (f.st === ST.ukemi) return ["ukemi"];
	const key = moveKey(f);
	return [
		key,
		trunk(key),
		f.act?.assist ? "assist" : f.act?.weapon ?? "melee"
	];
}
function cutOpen(f, a) {
	if (fixed(f)) return false;
	const rule = {
		...SYSTEM.charge.cuts,
		...a.cuts
	};
	for (const k of stance(f)) {
		const when = rule[k];
		if (when !== void 0) return reached(f, when);
	}
	return false;
}
function forksNow(f) {
	const d = meleeOf(f);
	return forksOf(f.machine, moveKey(f)).filter((b) => (b.mode === void 0 || b.mode === f.mode) && (!b.burst || f.burstLeft > 0) && (!d || forkAt(d, b, f.mStage)));
}
function forkFor(f, press, x, y) {
	const list = forksNow(f).filter((b) => b.press === press);
	const lean = leanOf(x, y);
	return lean && list.find((b) => b.lever === lean) || list.find((b) => !b.lever);
}
function forkLive(f, b) {
	return (b.until === void 0 || f.af <= b.until) && ((b.when ?? "hit") !== "hit" || !missed(f));
}
function forkOpen(f, b) {
	return (b.until === void 0 || f.af <= b.until) && reached(f, b.when ?? "hit");
}
// src/sim/arms.ts
const SWING$2 = {
	fore: "f",
	side: "s",
	back: "b"
};
function armOf(f, by, lean) {
	const { actions: a, melee, morph } = spec(f);
	const own = f.st === ST.morph ? morph?.arms[by] : void 0;
	if (own) return own;
	if (by === "melee") return melee[lean ? SWING$2[lean] : "n"];
	const arm = a[by];
	const q = arm && "length" in arm ? arm[f.mode] ?? arm[0] : arm;
	return lean && q && "lever" in q && q.lever?.[lean] || q;
}
// src/sim/course.ts
const P = SYSTEM.melee.path;
const SECTOR = TAU / P.sectors;
const AROUND = Array.from({ length: P.sectors }, (_, i) => wrap(i * SECTOR));
const INDEX = AROUND.map((_, i) => i);
const AHEAD = [2, 4];
const LEGS = /* @__PURE__ */ new WeakMap();
const CHANNELS = [
	1,
	2,
	3
];
const slope = (a, b, k) => (b[k] - a[k]) / (b[0] - a[0]);
function bendAt(rows, i, k) {
	if (i === rows.length - 1) return 0;
	const ahead = slope(rows[i], rows[i + 1], k);
	if (i === 0) return ahead;
	const behind = slope(rows[i - 1], rows[i], k);
	if (ahead * behind <= 0) return 0;
	const near = rows[i][0] - rows[i - 1][0];
	const far = rows[i + 1][0] - rows[i][0];
	const [p, q] = [2 * far + near, far + 2 * near];
	return (p + q) / (p / behind + q / ahead);
}
const curved = ({ freed, ...leg }) => ({
	...leg,
	bends: leg.rows.map((r, i) => [r[0], ...CHANNELS.map((k) => bendAt(leg.rows, i, k))]),
	...freed ? { freed: curved(freed) } : {}
});
function plot(d) {
	let rows = [];
	let hit = 0;
	return d.stages.map((s, i) => {
		if (!s.path) {
			rows = [];
			return;
		}
		const straight = s.path.way === "through" && s.path.keys[0][0] >= 0 && charges(d);
		const [, turn, out, up] = rows.at(-1) ?? [
			0,
			0,
			straight ? windup(d) : d.hold,
			0
		];
		if (d.auto && rows.length) hit += leaveOf(d.stages[i - 1]) + s.start;
		else {
			rows = [[
				1 - s.start,
				turn,
				out,
				up
			]];
			hit = 0;
		}
		const leg = {
			rows,
			hit,
			beside: s.path.way === "through",
			last: i === d.stages.length - 1
		};
		const held = s.grip ? void 0 : d.stages[i - 1]?.grip;
		for (const [at, ...spot] of s.path.keys) if (!held || at <= 0) rows.push([hit + at, ...spot]);
		if (!held) return leg;
		rows = [[
			0,
			0,
			len2(held.at[0], held.at[2]),
			-held.at[1]
		], ...s.path.keys.filter(([at]) => at > 0)];
		hit = 0;
		return {
			...leg,
			freed: {
				...leg,
				rows,
				hit
			}
		};
	}).map((leg) => leg && curved(leg));
}
function legOf(d, stage) {
	const had = LEGS.get(d);
	if (had) return had[stage];
	const legs = plot(d);
	LEGS.set(d, legs);
	return legs[stage];
}
function trace({ rows, bends, hit }, at) {
	const t = clamp(hit + at, rows[0][0], rows.at(-1)[0]);
	const i = Math.max(1, rows.findIndex((r) => r[0] >= t));
	const [a, b] = [rows[i - 1], rows[i]];
	const h = b[0] - a[0];
	const u = (t - a[0]) / h;
	const v = 1 - u;
	return CHANNELS.map((k) => v * v * (1 + 2 * u) * a[k] + u * u * (1 + 2 * v) * b[k] + u * v * h * (v * bends[i - 1][k] - u * bends[i][k]));
}
function room(w, from, x, z) {
	const r = len2(x, z);
	const y = from.y + P.eyeHeight;
	const past = 1 + P.wallGap / r;
	const k = segmentHit(w.stage, from.x, y, from.z, from.x + x * past, y, from.z + z * past, true);
	const far = w.stage.half - SYSTEM.body.radius;
	const edge = Math.min(...[[from.x, x], [from.z, z]].map(([at, go]) => Math.abs(at + go) > far ? clamp(((go < 0 ? -far : far) - at) / go, 0, 1) : 1));
	return Math.min(edge * r, k < 0 ? r : clamp(k * past * r - P.wallGap, 0, r));
}
const aimOf = ({ aimX: x, aimY: y, aimZ: z }) => ({
	x,
	y,
	z
});
const roomAhead = (w, f, far) => room(w, f, sin(f.yaw) * far, cos(f.yaw) * far);
function planned(f, leg, at) {
	const [turn, out, up] = trace(leg, at);
	const a = f.mTurn + f.mSide * turn * DEG;
	const near = leg.beside && Math.abs(out) < P.besideWidth ? 1 - out * out / (P.besideWidth * P.besideWidth) : 0;
	const wide = f.mSide * P.beside * near * near;
	return [
		sin(a) * out + cos(a) * wide,
		cos(a) * out - sin(a) * wide,
		up
	];
}
const swerved = (x, z, turn, k = 1) => [(x * cos(turn) + z * sin(turn)) * k, (z * cos(turn) - x * sin(turn)) * k];
function swing(free, need, from, to) {
	const near = wrap(to - from);
	const round = near - (near < 0 ? -6.283185307179586 : TAU);
	const shut = (way) => {
		const [low, high] = way < 0 ? [from + way, from] : [from, from + way];
		let n = 0;
		for (let i = Math.floor(low / SECTOR) + 1; i * SECTOR < high; i++) if (free[(i % P.sectors + P.sectors) % P.sectors] < need) n++;
		return n;
	};
	return shut(round) < shut(near) ? round : near;
}
function heave(w, f, leg, at) {
	const rise = (k, now) => {
		const [x, z, up] = planned(f, leg, k);
		const [dx, dz] = swerved(x, z, f.mShun);
		return Math.max(0, groundAt(w.stage, f.aimX + dx, f.aimZ + dz, f.aimY + P.eyeHeight) - f.aimY - Math.max(up, now));
	};
	const [, , now] = planned(f, leg, at);
	const soon = Math.max(...AHEAD.map((k) => rise(at < 0 ? Math.min(at + k, 0) : at + k, now)));
	const drop = at < 0 ? Math.max(P.dropMax, (f.mLift - rise(0, -1e400)) / -at) : P.dropMax;
	return Math.max(rise(at, now), f.mLift + clamp(soon - f.mLift, -drop, P.hopMax));
}
function steer$1(w, f, leg, at) {
	f.mLift = heave(w, f, leg, at);
	const [x, z] = planned(f, leg, at);
	const r = len2(x, z);
	if (r <= P.wallGap) return;
	const aim = aimOf(f);
	const look = (turn) => room(w, aim, ...swerved(x, z, turn));
	const ahead = look(0);
	if (ahead >= r && !f.mShun && !f.mCut) return;
	const berth = Math.min(r, P.minRoom);
	const free = AROUND.map((a, i) => i ? look(a) : ahead);
	const cost = (i) => Math.abs(AROUND[i]) + P.swerveCost * Math.abs(swing(free, berth, f.mShun, AROUND[i]));
	const best = (need) => {
		const open = INDEX.filter((i) => free[i] >= need);
		return open.length ? open.reduce((p, q) => cost(q) < cost(p) ? q : p) : void 0;
	};
	const whole = ahead >= r ? 0 : best(r);
	let goal = AROUND[whole ?? best(berth) ?? 0];
	let shut = goal - (goal < 0 ? -SECTOR : SECTOR);
	for (let i = 0; goal && i < P.halvings; i++) {
		const mid = (shut + goal) / 2;
		if (look(mid) >= (whole === void 0 ? berth : r)) goal = mid;
		else shut = mid;
	}
	if (goal !== f.mShun) f.mShun = wrap(f.mShun + clamp(swing(free, berth, f.mShun, goal), -P.swerveMax, P.swerveMax));
	f.mCut += clamp(r - look(f.mShun) - f.mCut, -P.pullMax, P.pullMax);
}
function spotAt(w, f, leg, at) {
	const [x, z, up] = planned(f, leg, at);
	const r = len2(x, z);
	const [dx, dz] = r > P.wallGap ? swerved(x, z, f.mShun, Math.max(P.wallGap, r - f.mCut) / r) : [x, z];
	const eye = f.aimY + P.eyeHeight;
	const p = {
		x: f.aimX + dx,
		y: eye,
		z: f.aimZ + dz,
		vx: 0,
		vy: 0,
		vz: 0
	};
	pushOut(w.stage, p);
	return {
		x: p.x,
		y: Math.max(f.aimY + up + f.mLift, groundAt(w.stage, p.x, p.z, eye)),
		z: p.z
	};
}
function strideOf(w, f) {
	const { vx, vy, vz } = f;
	const p = {
		x: f.x + vx,
		y: f.y + vy,
		z: f.z + vz,
		vx,
		vy,
		vz
	};
	pushOut(w.stage, p);
	return len2(p.x - f.x, p.z - f.z);
}
function spunAt(f, frame) {
	const { stages } = meleeOf(f);
	const spin = stages[f.mStage].path?.spin ?? 0;
	const { at, past } = beat(f);
	if (!stages[f.mStage - 1]?.path?.spin) return spin * TAU * clamp(frame / past, 0, 1) * clamp(frame / past, 0, 1);
	const rate = spin / at;
	const rest = Math.ceil(spin) - spin + 1;
	const slowing = clamp((frame - at) * rate / (2 * rest), 0, 1);
	return (Math.min(frame, at) * rate + rest * slowing * (2 - slowing)) * TAU;
}
const spinOf = (w, f) => f.mPhase === 1 && meleeOf(f)?.stages[f.mStage].path?.spin && !spilled(w, f) ? f.mSide * (spunAt(f, f.af) - spunAt(f, f.af - 1)) : 0;
const holds = (w, f) => w.fighters.some((v) => v.gripBy === f.slot);
function spilled(w, f) {
	const d = meleeOf(f);
	return !holds(w, f) && (f.af > beat(f).at ? d.stages[f.mStage].grip !== void 0 && f.mHits > 0 : legOf(d, f.mStage)?.freed !== void 0);
}
function openSide(w, f) {
	const [a, aim] = [f.mTurn, aimOf(f)];
	const free = (side) => room(w, aim, cos(a) * side * P.releaseRoom, -sin(a) * side * P.releaseRoom);
	return free(-1) > free(1) ? -1 : 1;
}
// src/sim/rouse.ts
const { react: R$4, sink: S$1, drag: D$2 } = SYSTEM;
const floored = (f) => f.yellow > 0 || f.hp <= 0 || !alive(f);
const helpless = (f) => f.hard > 0 || floored(f);
const rouseIn = (f) => f.st !== ST.knock || helpless(f) ? 1e400 : Math.max(0, R$4.knockLock - f.sf, f.sd - f.sf, Math.ceil(f.vy / R$4.knockGravity));
const plunge = (f, vy = f.vy, ahead = 0) => Math.max(f.sf + ahead < f.sd && !helpless(f) ? -R$4.launched.sink : -R$4.knockSink, vy - R$4.knockGravity);
function flail(f, v = f, ahead = 0) {
	const keep = f.st === ST.knock ? D$2.knock : f.st === ST.stun ? D$2.stun : D$2.stagger;
	v.vx *= keep;
	v.vz *= keep;
	if (f.st === ST.knock) v.vy = plunge(f, v.vy, ahead);
	else if (f.grounded) v.vy = 0;
	else v.vy = f.st === ST.stun ? v.vy * S$1.stun.keep - S$1.stun.gravity : Math.max(S$1.stagger.terminal, v.vy * S$1.stagger.keep - S$1.stagger.gravity);
}
const limp = (f) => f.st === ST.knock || f.st === ST.stagger || f.st === ST.stun;
const limpOrLying = (f) => limp(f) || f.st === ST.down;
function flung(stage, f, frames) {
	const v = {
		vx: f.vx,
		vy: f.vy,
		vz: f.vz
	};
	let { x, y, z } = f;
	let floor = groundAt(stage, x, z, y);
	let bounces = f.hard === 2 && !f.yellow;
	let aloft = !f.grounded;
	let lying = f.st === ST.down;
	for (let n = 1; n <= frames - f.stop; n++) {
		if (lying) {
			v.vx *= D$2.down;
			v.vz *= D$2.down;
		} else flail(f, v, n);
		x += v.vx;
		z += v.vz;
		if (!aloft) continue;
		y += v.vy;
		if (v.vy > 0 || y > floor) continue;
		floor = groundAt(stage, x, z, y - v.vy);
		if (y > floor) continue;
		y = floor;
		v.vy = R$4.bounce;
		aloft = bounces;
		lying = !bounces && f.st === ST.knock;
		bounces = false;
	}
	return {
		x,
		y,
		z
	};
}
// src/sim/hit.ts
const R$3 = SYSTEM.react;
const SWEPT = SYSTEM.melee.swept;
const tier = (table, ratio) => {
	for (const [limit, rate] of table) if (ratio <= limit) return rate;
	return 1;
};
function facingError(f, x, z) {
	return Math.abs(wrap(atan2(x - f.x, z - f.z) - f.yaw));
}
const during = (f, span) => span !== void 0 && f.af >= span.from && f.af <= span.to;
const shielded = (f, angle) => f.st === ST.guard && f.sf < f.sd - R$3.guardEnd && angle <= R$3.guardArc;
const walled = (f, angle) => during(f, f.act?.barrier) && (f.act.barrier.around === true || angle < R$3.barrierArc);
const braced = (f) => during(f, f.act?.counter);
function armored(f) {
	const d = meleeOf(f);
	if (!d) return during(f, f.act?.armor);
	const [first] = d.stages;
	return d.armor === true && f.mStage === 0 && (f.mPhase === 0 || f.af < first.start + first.active);
}
function gainEx(f, amount) {
	if (f.burstLeft > 0) return;
	f.ex = clamp(f.ex + amount, 0, 100);
}
function endAction(f) {
	f.act = null;
	f.af = 0;
	f.mk = "";
	f.mStage = 0;
	f.mPhase = 0;
	f.mHits = 0;
	f.next = 0;
	f.actTrack = 0;
	f.mark = -1;
	f.red = 0;
	f.actTurned = 0;
	f.parting = 0;
	f.rounds = 0;
	f.grip = null;
	f.gripBy = -1;
}
function setState(f, st, frames = 0) {
	if (st !== ST.rise && st !== ST.fall) f.hop = 0;
	f.st = st;
	f.sf = 0;
	f.sd = frames;
}
function pile(down, add, fells = "always") {
	const { brink, downLimit } = SYSTEM.damage;
	const sum = Math.ceil((down + add) * 100 - 1e-6) / 100;
	if (fells === "must") return Math.max(sum, downLimit);
	return fells === "never" || fells === "late" && down < brink ? Math.max(down, Math.min(sum, brink)) : sum;
}
const loft = (w, v, frames) => Math.sqrt(2 * R$3.knockGravity * Math.max(0, R$3.launched.sink * frames - v.y + groundAt(w.stage, v.x, v.z, v.y))) - R$3.launched.sink;
function hoist(w, by, v, frames) {
	if (!limp(v) || v.yellow || v.hp <= 0) return;
	if (v.gripBy === by.slot) {
		endAction(v);
		setState(v, ST.knock);
		v.grounded = 0;
	}
	v.hard = 0;
	v.sd = Math.max(v.sd, v.sf + frames);
	if (v.st === ST.knock) v.vy = Math.max(v.vy, loft(w, v, frames));
}
const launches = (hit) => hit === "knock" || hit === "hard" || hit === "bounce";
const stopOf = (h) => h.stop ?? (h.heavy ? R$3.heavyHitstop : R$3.hitstop);
function downRate(by, melee) {
	const b = burstOf(by);
	return b ? melee ? b.meleeDown : SYSTEM.ex.downRate : 1;
}
function applyHit(w, h) {
	const v = h.victim;
	if (v.inv > 0 || v.yellow || v.st === ST.dead || v.st === ST.enter) return "miss";
	const angle = h.above ? Math.PI : facingError(v, h.fromX, h.fromZ);
	if (!h.unblockable && shielded(v, angle)) {
		const strong = h.melee && !h.remote && burstOf(h.attacker)?.key === "F";
		setState(v, ST.guardHit, strong ? R$3.guardBreak : R$3.guardLock);
		v.yaw = atan2(h.fromX - v.x, h.fromZ - v.z);
		v.vx = h.dirX * R$3.guardPush;
		v.vz = h.dirZ * R$3.guardPush;
		v.vy = 0;
		v.guardCool = R$3.guardCooldown;
		if (!v.guardGain) {
			v.guardGain = 1;
			gainEx(v, SYSTEM.ex.guard);
			if (!strong) v.boost = Math.min(SYSTEM.boostMax, v.boost + SYSTEM.boost.guardReward);
		}
		if (v.corr === 0) v.guardBuff = SYSTEM.damage.guardBuffFrames;
		emit(w, "guard", v, strong ? 1 : 0, "", h.attacker.slot, h);
		return "guard";
	}
	if (!h.melee && walled(v, angle) && (!h.unblockable || v.act.barrier.around)) {
		emit(w, "deflect", v, 0, "", h.attacker.slot, h);
		return "deflect";
	}
	if (h.melee && braced(v)) {
		emit(w, h.remote ? "deflect" : "counter", v, 0, "", h.attacker.slot, h);
		return h.remote ? "deflect" : "counter";
	}
	const vb = burstOf(v);
	const ab = burstOf(h.attacker);
	const lying = v.st === ST.down;
	let rate = h.rate * (vb ? vb.guard : 1);
	if (ab) rate *= h.melee ? ab.melee : ab.shot;
	rate *= tier(SYSTEM.guts.attack, h.attacker.hp / h.attacker.hpMax) * tier(SYSTEM.guts.guard[spec(v).cost], v.hp / v.hpMax);
	if (lying) rate *= SYSTEM.damage.downedRate;
	const additive = Math.max(SYSTEM.damage.floor, 1 - v.corr - (v.guardBuff > 0 && v.corr === 0 ? SYSTEM.damage.guardBuff : 0));
	let dmg = h.dmg * additive * rate;
	const room = SYSTEM.damage.bigThreshold - v.taken;
	if (dmg > room) dmg = Math.max(0, room) + (dmg - Math.max(0, room)) * SYSTEM.damage.bigRate;
	const astray = h.attacker.team === v.team;
	dmg = Math.min(astray ? v.hp - 1 : v.hp, Math.ceil(dmg - 1e-6));
	v.corr = Math.min(1 - SYSTEM.damage.floor, v.corr + h.corr);
	v.downValue = pile(v.downValue, h.down * downRate(h.attacker, h.melee), h.fells);
	v.comboAge = 0;
	v.taken += dmg;
	if (w.setup.training) v.hp = Math.max(1, v.hp - dmg);
	else v.hp -= dmg;
	if (h.slow) v.slow = Math.max(v.slow, h.slow);
	if (!astray) {
		v.lastHitBy = h.attacker.slot;
		h.attacker.dealt += dmg;
		if (v.st === ST.land) {
			h.attacker.landHits++;
			if (v.taken === dmg) {
				h.attacker.caughtOn++;
				v.caught++;
			}
		}
		gainEx(h.attacker, dmg / 100 * SYSTEM.ex.dealtPer100);
	}
	gainEx(v, dmg / v.hpMax * 100 * SYSTEM.ex.hurtPerPercent[spec(v).cost]);
	const forced = v.downValue >= SYSTEM.damage.downLimit - 1e-9;
	emit(w, "hit", v, dmg, h.source, h.attacker.slot, h);
	if (h.melee) v.stop = stopOf(h);
	if (v.hp <= 0) return "hit";
	if (!forced && armored(v)) return "hit";
	if (forced) {
		v.yellow = 1;
		emit(w, "forced", v, 0, "", h.attacker.slot);
	}
	if (lying) {
		if (forced) v.sf = 0;
		return "hit";
	}
	if (!forced && h.flinch < 1) {
		v.flinch += h.flinch;
		if (v.flinch < 1 - 1e-9 && !isReacting(v)) return "hit";
		v.flinch = 0;
	}
	endAction(v);
	const falling = v.st === ST.knock && (!h.melee || h.remote);
	if (forced || launches(h.hit) || falling) {
		const light = h.hit === "stagger" || h.hit === "stun";
		const soft = light && !forced;
		const far = !forced && !h.held && (!h.melee || h.remote);
		const push = soft ? h.held ? R$3.push.beam : R$3.push.soft : !light && h.push || R$3.push.knock;
		const lift = soft ? h.held ? R$3.push.hover : R$3.push.softLift : !light && h.lift || R$3.push.lift;
		const pin = far ? h.pin ?? R$3.launched.pin : 0;
		setState(v, ST.knock, light ? Math.min(pin, R$3.launched.pin) : h.pin ?? pin);
		v.hard = h.hit === "bounce" ? 2 : h.hit === "hard" || forced ? 1 : 0;
		v.vx = h.dirX * push;
		v.vz = h.dirZ * push;
		v.vy = far ? Math.max(lift, loft(w, v, v.sd + R$3.launched.spare)) : lift;
		v.grounded = 0;
	} else if (h.hit === "stun") {
		setState(v, ST.stun, h.pin ?? R$3.stun);
		v.vx = 0;
		v.vy = 0;
		v.vz = 0;
		if (h.grip) {
			v.grip = h.grip;
			v.gripBy = h.attacker.slot;
		}
	} else if (h.hit === "pull") {
		setState(v, ST.stun, h.pin ?? R$3.pull.frames);
		const dx = h.attacker.x - v.x;
		const dz = h.attacker.z - v.z;
		const d = Math.max(1, len2(dx, dz));
		const reach = Math.max(0, d - R$3.pull.stop);
		v.vx = dx / d * reach * R$3.pull.speed;
		v.vz = dz / d * reach * R$3.pull.speed;
		v.vy = clamp((h.attacker.y - v.y) * R$3.pull.lift, -R$3.pull.liftMax, R$3.pull.liftMax);
		if (v.vy > 0) v.grounded = 0;
	} else {
		setState(v, ST.stagger, h.pin ?? (h.melee ? R$3.hardStagger : R$3.stagger));
		const push = h.melee ? h.push : h.held ? R$3.push.beam : R$3.push.stagger;
		v.vx = h.dirX * push;
		v.vz = h.dirZ * push;
		if (h.melee && h.lift >= SYSTEM.melee.liftsFrom) v.grounded = 0;
		v.vy = h.melee && !v.grounded ? h.lift : 0;
	}
	return "hit";
}
function dismiss(w, q, gone) {
	if (q.state === "go") return;
	q.state = "go";
	q.sf = 0;
	q.gone = gone;
	emit(w, "leave", bySlot(w, q.owner), gone === "done" ? 0 : gone === "broken" ? 1 : 2, `${q.source}|${q.spec.unit}`, q.id, {
		x: q.x,
		y: q.y + SYSTEM.body.center,
		z: q.z
	});
}
function hurtAssist(w, q, dmg) {
	if (q.state !== "work") return;
	q.hp -= dmg;
	if (q.hp <= 0) dismiss(w, q, "broken");
}
function hurtShot(w, q, dmg) {
	if (q.dead || q.hp <= 0) return;
	q.hp -= dmg;
	if (q.hp > 0) return;
	q.dead = 1;
	emit(w, "fizzle", null, 0, q.spec.look, q.owner, q);
}
function swingHit(w, o, by, s, hits, heavy, source, scale = 1, remote = false) {
	let n = 0;
	const reach = s.reach * scale;
	const whirl = remote ? 0 : spinOf(w, by);
	const inside = (x, y, z, pad) => {
		const d = len2(x - o.x, z - o.z);
		if (d > reach + pad || Math.abs(y - o.y) > SYSTEM.melee.bladeTall) return -1;
		return d > 4 && Math.abs(wrap(atan2(x - o.x, z - o.z) - o.yaw)) > s.arc ? -1 : d;
	};
	for (const v of w.fighters) {
		if (v.team === by.team || !alive(v) || v.inv > 0 || v.yellow) continue;
		const d = inside(v.x, v.y, v.z, 0);
		if (d < 0) continue;
		const nx = d > .1 ? (v.x - o.x) / d : sin(o.yaw);
		const nz = d > .1 ? (v.z - o.z) / d : cos(o.yaw);
		n++;
		const swept = s.grip !== void 0 && v.slot !== by.mark;
		const [ax, az] = whirl && v.gripBy === by.slot ? [sin(o.yaw), cos(o.yaw)] : [nx, nz];
		const [dirX, dirZ] = whirl > 0 ? [az, -ax] : whirl < 0 ? [-az, ax] : [nx, nz];
		hits.push({
			victim: v,
			attacker: by,
			dmg: s.dmg,
			corr: s.corr,
			down: s.down,
			hit: swept ? "knock" : s.hit,
			pin: s.pin,
			stop: s.stop,
			grip: swept ? void 0 : s.grip,
			fells: s.fells,
			flinch: 1,
			slow: 0,
			fromX: o.x,
			fromZ: o.z,
			above: false,
			dirX,
			dirZ,
			push: swept ? SWEPT.push : s.launch[0],
			lift: swept ? SWEPT.lift : s.launch[1],
			melee: true,
			rate: 1,
			heavy,
			remote,
			source,
			shot: 0,
			x: o.x + ax * Math.max(3, d - 2),
			y: o.y + 11,
			z: o.z + az * Math.max(3, d - 2)
		});
	}
	for (const q of w.assists) if (q.team !== by.team && q.state === "work" && inside(q.x, q.y, q.z, 0) >= 0) hurtAssist(w, q, s.dmg);
	for (const q of w.shots) if (q.team !== by.team && q.hp > 0 && q.spec.kind === "drone" && inside(q.x, q.y - 9, q.z, q.spec.radius) >= 0) hurtShot(w, q, s.dmg);
	return n;
}
// src/sim/walls.ts
const { touch, crash } = SYSTEM.walls;
const { radius, height, center, stepUp } = SYSTEM.body;
const NEAR_BLADE = 4;
function wear(w, { solid, at }, { harm, by, source }) {
	const i = STAGES[w.setup.stage].solids.indexOf(solid);
	if (i < 0 || harm <= 0) return false;
	const left = w.walls[i] - harm / solid.hp;
	const falls = left < 1e-9;
	w.walls[i] = falls ? 0 : left;
	w.events.push({
		t: falls ? "crumble" : "chip",
		a: i,
		b: by,
		...at,
		v: harm,
		s: source
	});
	if (falls) {
		w.stage = without(w.stage, solid);
		for (const q of w.shots) if (q.spec.kind === "pool") q.y = groundAt(w.stage, q.x, q.z, q.y);
	}
	return falls;
}
function erode(w, from, to, reach, blow) {
	for (const t of brittleNear(w.stage, from, to, reach + touch)) wear(w, t, blow);
}
function beside(w, { x, y, z }, reach) {
	const heart = {
		x,
		y: y + center,
		z
	};
	return brittleNear(w.stage, heart, heart, reach).filter(({ solid }) => solid.y1 > y + stepUp && solid.y0 < y + height);
}
function cleave(w, o, s, blow, scale = 1) {
	for (const t of beside(w, o, s.reach * scale)) {
		const [dx, dz] = [t.at.x - o.x, t.at.z - o.z];
		if (len2(dx, dz) <= NEAR_BLADE || Math.abs(wrap(atan2(dx, dz) - o.yaw)) <= s.arc) wear(w, t, {
			...blow,
			harm: s.dmg
		});
	}
}
function plough(w, f, by) {
	const v = len2(f.vx, f.vz);
	if (v < crash.speed) return;
	for (const t of beside(w, f, radius + touch)) {
		if ((t.at.x - f.x) * f.vx + (t.at.z - f.z) * f.vz <= 0) continue;
		if (!wear(w, t, {
			harm: v * crash.harm,
			by,
			source: ""
		})) continue;
		f.vx *= crash.keep;
		f.vz *= crash.keep;
	}
}
// src/sim/shots.ts
const { drone: DRONE, mine: MINE, boomerang: BOOMERANG, skim: SKIM, pool: POOL, roll: WALL } = SYSTEM.shot;
const reachOf = (s) => s.spec.radius + (s.spec.grow ?? 0) * s.age;
const phaseOf = (s) => s.spec.phases?.findLast((p) => s.age >= p.from);
const homeOf = (s) => phaseOf(s)?.home ?? s.spec.home;
function stoke(s) {
	const p = phaseOf(s);
	if (!p) return false;
	const k = 1 + (p.speed / len3(s.vx, s.vy, s.vz) - 1) * SYSTEM.shot.phaseSurge;
	s.vx *= k;
	s.vy *= k;
	s.vz *= k;
	return p.seek === true && s.age === p.from;
}
const inFog = (s, x, y, z) => len2(x - s.x, z - s.z) < s.spec.radius && Math.abs(y - s.y) < SYSTEM.fog.tall;
function veiled(w, t, x, y, z) {
	if (len2(t.x - x, t.z - z) <= SYSTEM.fog.clear) return false;
	return w.shots.some((s) => s.spec.kind === "fog" && !s.dead && s.team === t.team && (inFog(s, t.x, t.y, t.z) || inFog(s, x, y, z)));
}
function lockOn(w, f, t) {
	if (!t) return {
		target: void 0,
		dist: 999,
		red: false
	};
	const dx = t.x - f.x;
	const dy = t.y - f.y;
	const dz = t.z - f.z;
	const flat = len2(dx, dz);
	const limit = spec(f).lock + (burstOf(f)?.lockBonus ?? 0);
	const steep = !limp(t) && Math.abs(dy) > flat * SYSTEM.lock.steep && len3(dx, dy, dz) > SYSTEM.lock.near;
	return {
		target: t,
		dist: len3(dx, dy, dz),
		red: alive(t) && len3(dx, dy, dz) <= limit && !steep && !veiled(w, t, f.x, f.y, f.z)
	};
}
const lockState = (w, f) => lockOn(w, f, bySlot(w, f.target));
function goalAt(slot, t, track) {
	const live = t !== void 0 && alive(t);
	return {
		slot,
		live,
		track: track && live,
		x: t?.x ?? 0,
		y: t?.y ?? 0,
		z: t?.z ?? 0,
		heart: heartOf(t),
		vx: t?.vx ?? 0,
		vz: t?.vz ?? 0
	};
}
function goalOf(w, f, still = steadied(f)) {
	const t = bySlot(w, f.mark);
	const g = goalAt(f.mark, t, f.actTrack === 1);
	return f.actTrack && (!still || t && limpOrLying(t)) ? g : {
		...g,
		track: false,
		x: f.aimX,
		y: f.aimY,
		z: f.aimZ,
		vx: 0,
		vz: 0
	};
}
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z);
function muzzle(o, from) {
	const s = sin(o.yaw);
	const c = cos(o.yaw);
	return [
		o.x - c * from[0] + s * from[2],
		o.y + from[1],
		o.z + s * from[0] + c * from[2]
	];
}
const parted = (f, sp) => sp.away !== void 0 && f.mode === 1;
const mouth = (f, sp) => parted(f, sp) ? sp.away : sp.from;
const along = (a, b, t) => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t
];
function floatAt(w, f, away, g) {
	const core = [
		f.x,
		f.y + away[1],
		f.z
	];
	const at = muzzle({
		x: f.x,
		y: f.y,
		z: f.z,
		yaw: g.live ? bearing(f, g) : f.yaw
	}, away);
	const t = segmentHit(w.stage, ...core, ...at);
	return t < 0 ? at : along(core, at, Math.max(0, t - 1 / len2(away[0], away[2])));
}
function barrel(w, f, o, from) {
	const up = from[1] < SYSTEM.body.stepUp ? SYSTEM.body.center : from[1];
	const core = [
		o.x,
		o.y + up,
		o.z
	];
	const root = muzzle(o, [
		from[0],
		up,
		0
	]);
	const tip = muzzle(o, [
		from[0],
		up,
		from[2]
	]);
	const wide = Math.abs(from[0]);
	const clear = wide + SYSTEM.shot.wingGap;
	const wing = clear > SYSTEM.body.radius ? segmentHit(w.stage, ...core, ...along(core, root, clear / wide)) : -1;
	let t = segmentHit(w.stage, ...root, ...tip);
	for (const v of w.fighters) {
		if (v.team === f.team || !alive(v)) continue;
		const near = segToPole(...root, ...tip, v.x, v.z, tip[1] - 1, tip[1] + 1);
		const touch = Math.max(0, near.t - BODY / Math.max(.001, Math.abs(from[2])));
		if (near.d <= BODY + wide && (t < 0 || touch < t)) t = touch;
	}
	const at = wing >= 0 ? along(core, root, Math.max(0, wing * clear - SYSTEM.shot.wingGap) / wide) : t < 0 ? tip : along(root, tip, t);
	return [
		at[0],
		o.y + from[1],
		at[2]
	];
}
function seat$1(w, f, sp, o, side, g) {
	const [right, up, front] = mouth(f, sp);
	const from = [
		right * side,
		up,
		front
	];
	if (sp.place === "ally") {
		const m = allyOf(w, f);
		const c = m && alive(m) ? m : f;
		const yaw = g.live ? bearing(c, g) : c.yaw;
		return {
			at: muzzle({
				x: c.x,
				y: c.y,
				z: c.z,
				yaw
			}, from),
			yaw
		};
	}
	if (sp.place === "toward" && g.live) {
		const yaw = bearing(o, g);
		const far = Math.max(1, len2(g.x - o.x, g.z - o.z));
		const reach = Math.min(from[2], far);
		return {
			at: muzzle({
				x: o.x,
				y: o.y + (g.y - o.y) * reach / far,
				z: o.z,
				yaw
			}, [
				from[0],
				from[1],
				reach
			]),
			yaw
		};
	}
	return {
		at: parted(f, sp) ? floatAt(w, f, from, g) : barrel(w, f, o, from),
		yaw: o.yaw
	};
}
const turns = (f, sp) => sp.shot.kind === "laser" && !!f.act?.spawns?.every((q) => q === sp || q.shot.kind !== "laser");
function sight(o, right, g) {
	const q = clamp(right / Math.max(.001, len2(g.x - o.x, g.z - o.z)), -.9, .9);
	return bearing(o, g) + atan2(q, Math.sqrt(1 - q * q));
}
function ahead$1(g, at, yaw, nose) {
	const off = wrap(atan2(g.x - at[0], g.z - at[2]) - yaw);
	if (Math.abs(off) <= nose) return g;
	const far = len2(g.x - at[0], g.z - at[2]);
	const way = yaw + clamp(off, -nose, nose);
	return {
		...g,
		x: at[0] + sin(way) * far,
		z: at[2] + cos(way) * far,
		vx: 0,
		vz: 0
	};
}
function fire(w, f, sp, source, rate, g, unit) {
	if (sp.over) return strike(w, f, sp, source, rate, g);
	const side = unit ? 1 : f.side;
	if (!unit && g.live && !sp.nose && turns(f, sp)) f.yaw = sight(f, mouth(f, sp)[0] * side, g);
	const { at, yaw } = seat$1(w, f, sp, unit ?? f, side, g);
	const goal = sp.nose !== void 0 && g.live ? ahead$1(g, at, yaw, sp.nose) : g;
	const shot = launch(w, f, sp.shot, at, yaw, (sp.yaw ?? 0) * side, sp.pitch ?? 0, source, rate, goal);
	if (unit) return;
	if (sp.shot.kind === "laser") shot.spot = f.act?.spawns?.indexOf(sp) ?? 0;
}
function release(w, f, s, g) {
	const { child, shots = 1, look, life } = s.spec;
	s.hits++;
	if (g.live) s.length = bearing(s, g);
	launch(w, f, child, [
		s.x,
		s.y,
		s.z
	], s.length, 0, 0, s.source, s.rate, g);
	if (s.hits < shots) return;
	if (child.look === look) s.dead = 1;
	else s.age = Math.max(s.age, life - 20);
}
function relay(w, f, source, g) {
	let wait = 0;
	for (const s of w.shots) {
		const { child, shots = 1, every = 0 } = s.spec;
		if (s.dead || s.fuse || s.owner !== f.slot || !child || !s.spec.relay?.includes(source) || s.hits >= shots) continue;
		if (wait) [s.fuse, s.target] = [wait + 1, g.slot];
		else release(w, f, s, g);
		wait += every;
	}
}
function place(w, f, s, source, rate, at, o) {
	const { x, y, z } = at;
	const shot = {
		id: nextId(f),
		spec: s,
		owner: f.slot,
		team: f.team,
		target: -1,
		track: 0,
		x,
		y,
		z,
		px: x,
		py: y,
		pz: z,
		vx: 0,
		vy: 0,
		vz: 0,
		age: 0,
		dead: 0,
		hitMask: 0,
		hits: 0,
		hp: s.hp ?? 0,
		rate,
		length: 0,
		source,
		spot: 0,
		after: 0,
		fuse: 0,
		on: -1,
		...o
	};
	w.shots.push(shot);
	return shot;
}
function follow(w, s) {
	const v = bySlot(w, s.on);
	if (!v || !alive(v)) {
		s.dead = 1;
		return;
	}
	s.x = v.x;
	s.y = s.spec.kind === "pool" ? groundAt(w.stage, v.x, v.z, v.y + 4) : v.y;
	s.z = v.z;
}
function bearerOf(w, f, cling) {
	if (!cling || cling === "foe") return -1;
	const m = cling === "ally" ? allyOf(w, f) : void 0;
	return m && alive(m) ? m.slot : f.slot;
}
const limpOf = (w, g) => {
	const t = g.track ? bySlot(w, g.slot) : void 0;
	return t && limp(t) ? t : void 0;
};
const preyOf = (t) => ({
	x: t.x,
	y: t.y,
	z: t.z,
	heart: heartOf(t)
});
function drop(w, t, frames) {
	const at = flung(w.stage, t, frames);
	const floor = groundAt(w.stage, at.x, at.z, t.y);
	return {
		...at,
		y: Math.max(at.y, floor),
		heart: t.st === ST.knock && at.y <= floor ? SYSTEM.body.lying : heartOf(t)
	};
}
function due(w, t, from, pace) {
	let at = preyOf(t);
	for (let i = 0; i < 3; i++) at = drop(w, t, Math.min(SYSTEM.shot.lobFrames, Math.round(len3(at.x - from.x, at.y + at.heart - from.y, at.z - from.z) / pace)));
	return at;
}
function meet(w, g, frames) {
	const t = limpOf(w, g);
	if (t) return drop(w, t, frames);
	const lead = g.track ? frames * SYSTEM.shot.leadShare : 0;
	return {
		x: g.x + g.vx * lead,
		y: g.y,
		z: g.z + g.vz * lead,
		heart: g.heart
	};
}
const fuseOf = (w, g, { blast }, frames) => blast && limpOf(w, g)?.grounded === 0 ? frames : 0;
function strike(w, f, sp, source, rate, g) {
	const T = Math.round(sp.over / sp.shot.speed);
	const at = g.live ? meet(w, g, T) : {
		x: f.x + sin(f.yaw) * 60,
		y: f.y,
		z: f.z + cos(f.yaw) * 60
	};
	const [x, y, z] = [
		at.x + sp.from[0],
		at.y + sp.over,
		at.z + sp.from[2]
	];
	const { id } = place(w, f, sp.shot, source, rate, {
		x,
		y,
		z
	}, {
		target: g.slot,
		vy: -sp.shot.speed,
		fuse: fuseOf(w, g, sp.shot, T)
	});
	emit(w, "shoot", f, 1, `${source}|${sp.shot.look}`, id, {
		x,
		y,
		z
	});
}
const curls = (s) => s.kind === "fin" || swarms(s);
const dartOf = ({ phases }) => phases?.some((p) => p.seek) ? phases.at(-1) : void 0;
const eager = ({ kind, delay = 0, life }) => kind === "drone" && delay < life ? Math.max(0, delay - DRONE.limpDelay) : 0;
function reachable(s, far) {
	const q = Math.min(1, far * s.home / (2 * s.speed));
	return atan2(q, Math.sqrt(1 - q * q)) * SYSTEM.shot.curlShare;
}
function arcRate(s, x, y, z) {
	const v = len3(s.vx, s.vy, s.vz);
	const dx = x - s.x;
	const dy = y - s.y;
	const dz = z - s.z;
	const far = Math.max(.001, len3(dx, dy, dz));
	const along = (dx * s.vx + dy * s.vy + dz * s.vz) / (far * v);
	if (along <= 0) return homeOf(s);
	return Math.min(homeOf(s), 2 * v * Math.sqrt(Math.max(0, 1 - along * along)) * SYSTEM.shot.tighten / far);
}
const framesTo = (s, to) => ((to.x - s.x) * s.vx + (to.z - s.z) * s.vz) / (s.vx * s.vx + s.vz * s.vz);
const riseTo = (up, frames) => up / frames + SKIM.gravity * (frames + 1) / 2;
function skip(s, to) {
	const { speed, home, hop = SKIM.hop, soar = 0 } = s.spec;
	const way = atan2(s.vx, s.vz);
	const a = to ? turnTo(way, bearing(s, to), home) : way;
	[s.vx, s.vy, s.vz] = [
		sin(a) * speed,
		hop,
		cos(a) * speed
	];
	if (!to || to.y - s.y <= SKIM.reach) return;
	const frames = framesTo(s, to);
	const reaches = (n) => n > 0 && riseTo(to.y - s.y, n) <= soar;
	if (reaches(frames) && !reaches(frames - 2 * hop / SKIM.gravity)) s.vy = Math.max(hop, riseTo(to.y - s.y, frames));
}
function leapOf(w, s, to) {
	const { gravity, leap } = SKIM;
	const hop = s.vy;
	const frames = to ? framesTo(s, to) : 0;
	let { x, y, z } = s;
	let v = hop;
	for (let n = 1, end = frames > 0 ? Math.min(leap.sight, frames) : leap.sight; n <= end; n++) {
		v -= gravity;
		const t = segmentHit(w.stage, x, y, z, x + s.vx, y + v, z + s.vz);
		const k = t < 0 ? 1 : t;
		x += s.vx * k;
		y += v * k;
		z += s.vz * k;
		if (t < 0) continue;
		if (v >= 0 || y - groundAt(w.stage, x, z, y + 1) >= .5) {
			const top = groundAt(w.stage, x + s.vx * .2, z + s.vz * .2, s.y + leap.height);
			const wait = n - 1 + k;
			return top > y ? clamp((top + leap.spare - s.y) / Math.max(1, wait) + gravity * (wait + 1) / 2, hop, leap.most) : hop;
		}
		end = Math.min(end, n + leap.early);
		y += .2;
		v = s.spec.hop ?? SKIM.hop;
	}
	return hop;
}
function launch(w, f, s, at, yaw, yawOff, pitchOff, source, rate, g) {
	let dx = sin(yaw);
	let dy = 0;
	let dz = cos(yaw);
	let far = 0;
	const { lobFrames, lobFramesMin } = SYSTEM.shot;
	const t = limpOf(w, g);
	const dart = t && dartOf(s);
	const { speed } = dart ?? s;
	const pace = s.run ?? speed;
	const q = t && pace ? due(w, t, {
		x: at[0],
		y: at[1],
		z: at[2]
	}, pace) : g;
	if (g.live) {
		dx = q.x - at[0];
		dy = (s.mirror ? 2 * surfaceAt(w.stage, q.x, q.z) - q.y - q.heart : q.y + q.heart) - at[1];
		dz = q.z - at[2];
		far = Math.max(.001, len3(dx, dy, dz));
		dx /= far;
		dy /= far;
		dz /= far;
	}
	if (g.live && (dart ?? (curls(s) && !s.phases)) && (yawOff || pitchOff)) {
		const k = Math.min(1, reachable(dart ?? s, far) / len2(yawOff, pitchOff));
		yawOff *= k;
		pitchOff *= k;
	}
	if (yawOff || pitchOff) {
		const flat = Math.max(1e-4, len2(dx, dz));
		const a = atan2(dx, dz) + yawOff;
		const rise = atan2(dy, flat);
		const e = (s.phases && !dart ? Math.max(0, rise) : rise) + pitchOff;
		dx = sin(a) * cos(e);
		dz = cos(a) * cos(e);
		dy = sin(e);
	}
	const shot = place(w, f, s, source, rate, {
		x: at[0],
		y: at[1],
		z: at[2]
	}, {
		target: g.slot,
		track: g.track ? 1 : 0,
		vx: dx * speed,
		vy: dy * speed,
		vz: dz * speed,
		age: dart?.from ?? (t ? eager(s) : 0)
	});
	if (s.kind === "lob") {
		const T = t ? clamp(len2(g.x - at[0], g.z - at[2]) / s.speed / 2, lobFramesMin, lobFrames) : lobFrames;
		const to = g.live ? meet(w, g, T) : {
			x: at[0] + sin(yaw) * 120,
			y: 0,
			z: at[2] + cos(yaw) * 120,
			heart: g.heart
		};
		const a = atan2(to.x - at[0], to.z - at[2]) + yawOff;
		const d = len2(to.x - at[0], to.z - at[2]);
		shot.vx = sin(a) * d / T;
		shot.vz = cos(a) * d / T;
		shot.vy = ((t ? to.y + to.heart : groundAt(w.stage, to.x, to.z, 60)) - at[1]) / T + .5 * SYSTEM.shot.gravity * T;
		shot.fuse = fuseOf(w, g, s, Math.round(T));
	} else if (s.kind === "drone" || s.kind === "wall" || s.kind === "fog" || s.kind === "pool") {
		const flat = (s.run ?? 0) / Math.max(1e-4, len2(dx, dz));
		shot.vx = dx * flat;
		shot.vy = 0;
		shot.vz = dz * flat;
		if (s.kind === "wall" || s.kind === "pool") shot.y = groundAt(w.stage, at[0], at[2], at[1] + 4);
		shot.length = s.kind === "wall" && s.run ? atan2(dx, dz) : yaw;
		shot.on = bearerOf(w, f, s.cling);
		if (shot.on >= 0) follow(w, shot);
	} else if (s.kind === "laser") {
		shot.vx = dx;
		shot.vy = dy;
		shot.vz = dz;
	} else if (s.kind === "skim") {
		const to = {
			x: q.x,
			y: q.y + q.heart,
			z: q.z
		};
		const n = len2(q.x - at[0], q.z - at[2]) / speed;
		const passesOver = at[1] - to.y - SKIM.gravity * n * (n + 1) / 2 > 2 * BODY;
		const floats = t ? !t.grounded : s.soar !== void 0 && to.y - groundAt(w.stage, q.x, q.z, q.y) > SKIM.reach;
		if (g.live && (passesOver || floats)) shot.vy += SKIM.gravity * (far / speed + 1) / 2;
		else {
			const flat = speed / Math.max(1e-4, len2(dx, dz));
			[shot.vx, shot.vy, shot.vz] = [
				dx * flat,
				0,
				dz * flat
			];
			shot.vy = leapOf(w, shot, g.live ? to : void 0);
		}
	}
	emit(w, "shoot", f, 0, `${source}|${s.look}`, shot.id, shot.on < 0 ? {
		x: at[0],
		y: at[1],
		z: at[2]
	} : shot);
	return shot;
}
function steer(s, tx, ty, tz, rate) {
	const v = len3(s.vx, s.vy, s.vz);
	const dx = tx - s.x;
	const dy = ty - s.y;
	const dz = tz - s.z;
	const d = Math.max(.001, len3(dx, dy, dz));
	const cx = s.vx / v;
	const cy = s.vy / v;
	const cz = s.vz / v;
	const ex = dx / d - cx;
	const ey = dy / d - cy;
	const ez = dz / d - cz;
	const e = len3(ex, ey, ez);
	const k = e < 1e-9 ? 0 : Math.min(1, rate / e);
	let nx = cx + ex * k;
	let ny = cy + ey * k;
	let nz = cz + ez * k;
	const n = Math.max(1e-6, len3(nx, ny, nz));
	nx /= n;
	ny /= n;
	nz /= n;
	s.vx = nx * v;
	s.vy = ny * v;
	s.vz = nz * v;
	return cx * (dx / d) + cy * (dy / d) + cz * (dz / d);
}
const homing = (s, at, rate = s.spec.kind === "fin" && !s.spec.phases ? arcRate(s, at.x, at.y, at.z) : homeOf(s)) => steer(s, at.x, at.y, at.z, rate);
function segToPole(ax, ay, az, bx, by, bz, x, z, low, top) {
	const ux = bx - ax;
	const uy = by - ay;
	const uz = bz - az;
	const len = Math.max(low + .01, top) - low;
	const wx = ax - x;
	const wy = ay - low;
	const wz = az - z;
	const a = ux * ux + uy * uy + uz * uz;
	const b = uy * len;
	const c = len * len;
	const d = ux * wx + uy * wy + uz * wz;
	const e = len * wy;
	const den = a * c - b * b;
	let s = den > 1e-9 ? clamp((b * e - c * d) / den, 0, 1) : 0;
	let t = clamp((b * s + e) / c, 0, 1);
	s = a > 1e-9 ? clamp((b * t - d) / a, 0, 1) : 0;
	t = clamp((b * s + e) / c, 0, 1);
	const px = wx + ux * s;
	const py = wy + uy * s - len * t;
	const pz = wz + uz * s;
	return {
		d: len3(px, py, pz),
		t: s
	};
}
const segToBody = (ax, ay, az, bx, by, bz, f) => f.st === ST.down ? segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 1, f.y + 2) : segToPole(ax, ay, az, bx, by, bz, f.x, f.z, f.y + 2.4, f.y + SYSTEM.body.height - 2.2);
function entry(ax, ay, az, bx, by, bz, x, y, z, r) {
	const ux = bx - ax;
	const uy = by - ay;
	const uz = bz - az;
	const wx = ax - x;
	const wy = ay - y;
	const wz = az - z;
	const c = wx * wx + wy * wy + wz * wz - r * r;
	if (c <= 0) return 0;
	const a = ux * ux + uy * uy + uz * uz;
	const b = ux * wx + uy * wy + uz * wz;
	const q = b * b - a * c;
	if (a < 1e-9 || b >= 0 || q < 0) return -1;
	const t = (-b - Math.sqrt(q)) / a;
	return t <= 1 ? t : -1;
}
const BODY = SYSTEM.body.hurt;
const FIXED = [
	"mine",
	"fog",
	"pool"
];
const ticks = ({ spec, age }) => spec.kind === "laser" && age + (spec.every ?? 3) <= spec.life;
function coming(s, v) {
	const { kind, child, shots = 1, life, blast = 0 } = s.spec;
	if (child) return s.hits < shots;
	if (kind === "laser") return ticks(s);
	if (FIXED.includes(kind) || s.hitMask & 1 << v.slot) return false;
	const [dx, dz] = [v.x - s.x, v.z - s.z];
	const wide = reachOf(s) + blast + BODY;
	const pace = len2(s.vx, s.vz);
	if (pace < .05) return s.vy < 0 && s.y > v.y && len2(dx, dz) <= wide;
	const along = (dx * s.vx + dz * s.vz) / pace;
	const turn = s.track ? Math.min(1, along * homeOf(s) / (2 * pace)) : 0;
	return along > 0 && s.age + along / pace <= life && Math.abs(dx * s.vz - dz * s.vx) / pace <= wide + along * turn;
}
const inbound = (w, owner, source, v, but) => w.shots.some((s) => s !== but && !s.dead && s.owner === owner && s.source === source && coming(s, v));
function sealed(w, s, v) {
	if (s.spec.fells !== "must" || launches(s.spec.hit)) return s.spec.fells;
	const o = bySlot(w, s.owner);
	return o.act?.id === s.source && o.act.spawns?.some((sp) => sp.at > o.af && !FIXED.includes(sp.shot.kind)) || ticks(s) || inbound(w, s.owner, s.source, v, s) ? "never" : "must";
}
function hitOf(w, s, v, x, y, z, scale = 1) {
	const a = bySlot(w, s.owner);
	const plumb = len2(s.vx, s.vz) < .05;
	const above = plumb && s.vy < -1;
	const from = above ? a : s;
	const dx = plumb ? v.x - from.x : s.vx;
	const dz = plumb ? v.z - from.z : s.vz;
	const l = Math.max(.001, len2(dx, dz));
	return {
		victim: v,
		attacker: a,
		dmg: s.spec.dmg * scale * (v.team === s.team ? SYSTEM.damage.onAlly : 1),
		corr: s.spec.corr,
		down: s.spec.down,
		hit: s.spec.hit,
		pin: s.spec.pin,
		fells: sealed(w, s, v),
		flinch: s.spec.flinch ?? 1,
		slow: s.spec.slow ?? 0,
		unblockable: s.spec.unblockable,
		fromX: v.x - dx / l * 20,
		fromZ: v.z - dz / l * 20,
		above,
		dirX: dx / l,
		dirZ: dz / l,
		push: 0,
		lift: 0,
		held: s.spec.kind === "laser",
		melee: false,
		rate: s.rate,
		heavy: false,
		remote: false,
		source: s.source,
		shot: serial(s.id),
		x,
		y,
		z
	};
}
const tallOf = (s) => s.tall ?? SYSTEM.shot.wallTall;
function wallHit(o, ax, ay, az, bx, by, bz) {
	const sn = sin(o.length);
	const cs = cos(o.length);
	const da = (ax - o.x) * sn + (az - o.z) * cs;
	const db = (bx - o.x) * sn + (bz - o.z) * cs;
	if (da > 0 && db > 0 || da < 0 && db < 0) return -1;
	const t = da === db ? 0 : da / (da - db);
	const x = ax + (bx - ax) * t - o.x;
	const z = az + (bz - az) * t - o.z;
	const side = x * cs - z * sn;
	const y = ay + (by - ay) * t - o.y;
	return Math.abs(side) <= o.spec.radius && y >= -1 && y <= tallOf(o.spec) ? t : -1;
}
const domeOf = (v) => v.act?.barrier?.dome && v.af >= v.act.barrier.from && v.af <= v.act.barrier.to ? v.act.barrier.dome : 0;
function obstacle(w, s, ax, ay, az, bx, by, bz, graze) {
	let best = null;
	const keep = (b) => {
		if (b.t >= 0 && (!best || b.t < best.t)) best = b;
	};
	for (const v of w.fighters) if (v.team !== s.team && domeOf(v)) keep({
		t: entry(ax, ay, az, bx, by, bz, v.x, v.y + SYSTEM.body.center, v.z, domeOf(v)),
		dome: v
	});
	const touched = (id) => {
		const bit = 1 << 4 + id % 26;
		if (s.spec.kind !== "laser" && s.hitMask & bit) return true;
		s.hitMask |= bit;
		return false;
	};
	const through = s.spec.pierce === true || s.spec.kind === "laser";
	for (const q of w.shots) {
		if (q.dead || q.team === s.team && (q.on < 0 || q.on === s.owner)) continue;
		if (q.on >= 0 && q.spec.kind === "wall") {
			if (!s.spec.unblockable) keep({
				t: entry(ax, ay, az, bx, by, bz, q.x, q.y + SYSTEM.body.center, q.z, q.spec.radius + reachOf(s)),
				wall: q
			});
		} else if (q.spec.kind === "wall") keep({
			t: wallHit(q, ax, ay, az, bx, by, bz),
			wall: q
		});
		else if (q.spec.kind === "drone" && q.hp > 0) {
			const t = entry(ax, ay, az, bx, by, bz, q.x, q.y, q.z, q.spec.radius + reachOf(s));
			if (t < 0) continue;
			if (!through) keep({
				t,
				wall: q
			});
			else if (graze && !touched(q.id)) hurtShot(w, q, s.spec.dmg);
		}
	}
	for (const q of w.assists) {
		if (q.team === s.team || q.state !== "work") continue;
		const small = q.machine < 0;
		const r = segToPole(ax, ay, az, bx, by, bz, q.x, q.z, small ? q.y : q.y + 2.4, small ? q.y : q.y + SYSTEM.assist.height - 2.2);
		if (r.d > reachOf(s) + (q.spec.shield ? SYSTEM.assist.shield : SYSTEM.assist.radius)) continue;
		if (q.spec.shield || !through) keep({
			t: r.t,
			unit: q
		});
		else if (graze && !touched(q.id)) hurtAssist(w, q, s.spec.dmg);
	}
	return best;
}
const wears = ({ spec: { dmg }, owner, source }) => ({
	harm: dmg,
	by: owner,
	source
});
const armourOf = (w, v) => w.shots.find((q) => q.on === v.slot && q.spec.kind === "wall" && q.team === v.team && !q.dead);
function blast(w, s, hits) {
	emit(w, "blast", null, s.spec.blast ?? 0, s.spec.look, s.owner, s);
	const r = s.spec.blast ?? 0;
	if (!r) return;
	erode(w, s, s, r, wears(s));
	for (const v of w.fighters) {
		if (v.slot === s.owner || s.hitMask & 1 << v.slot) continue;
		const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
		if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= r + BODY) {
			s.hitMask |= 1 << v.slot;
			const armour = armourOf(w, v);
			if (armour) hurtShot(w, armour, v.team === s.team ? 0 : s.spec.dmg);
			else hits.push(hitOf(w, s, v, s.x, s.y, s.z));
		}
	}
	for (const q of w.assists) {
		if (q.team === s.team || q.state !== "work") continue;
		if (len3(q.x - s.x, clamp(s.y, q.y, q.y + SYSTEM.assist.height) - s.y, q.z - s.z) <= r + SYSTEM.assist.radius) hurtAssist(w, q, s.spec.dmg * SYSTEM.assist.blast);
	}
	for (const q of w.shots) if (q.team !== s.team && q.spec.kind === "drone" && len3(q.x - s.x, q.y - s.y, q.z - s.z) <= r + q.spec.radius) hurtShot(w, q, s.spec.dmg);
}
const lureOf = (lures, s) => lures.find((q) => !q.dead && q.owner === s.target && q.team !== s.team);
function markOf(w, lures, s, t) {
	const lure = lureOf(lures, s);
	if (lure) return lure;
	const pace = len3(s.vx, s.vy, s.vz);
	const { x, y, z, heart } = s.spec.kind !== "laser" && limp(t) && pace > 0 ? due(w, t, s, pace) : preyOf(t);
	return {
		x,
		y: y + heart,
		z
	};
}
function sway({ vx, vy, vz }, from, at) {
	const [dx, dy, dz] = [
		at.x - from.x,
		at.y - from.y,
		at.z - from.z
	];
	return len3(vy * dz - vz * dy, vz * dx - vx * dz, vx * dy - vy * dx) / Math.max(1, dx * dx + dy * dy + dz * dz);
}
function stepLaser(w, s, hits, lures) {
	const o = bySlot(w, s.owner);
	if (s.age > s.spec.life || !o.act || o.act.id !== s.source || o.st === ST.dead) {
		s.dead = 1;
		return;
	}
	const sp = o.act.spawns[s.spot];
	const [right, up, front] = mouth(o, sp);
	const from = [
		right * o.side,
		up,
		front
	];
	[s.x, s.y, s.z] = parted(o, sp) ? floatAt(w, o, from, goalOf(w, o)) : barrel(w, o, o, from);
	const t = bySlot(w, s.target);
	if (t && s.track) {
		const m = markOf(w, lures, s, t);
		steer(s, m.x, s.spec.mirror ? 2 * surfaceAt(w.stage, m.x, m.z) - m.y : m.y, m.z, s.spec.home + sway(o, s, m));
	}
	if (s.spec.bend && o.input.x) {
		const flat = len2(s.vx, s.vz);
		const a = atan2(s.vx, s.vz) - o.input.x * s.spec.bend;
		s.vx = sin(a) * flat;
		s.vz = cos(a) * flat;
	}
	if (turns(o, sp)) o.yaw = atan2(s.vx, s.vz);
	const long = Math.min(SYSTEM.shot.laserLength, s.length + s.after + s.spec.speed);
	const tick = s.age % (s.spec.every ?? 3) === 0;
	const near = ray(w, s, {
		x: s.x,
		y: s.y,
		z: s.z
	}, s.vy, long, tick);
	s.length = near.long;
	s.after = 0;
	let far;
	if (s.spec.mirror && !near.stop && near.long < long - .01 && s.vy < 0 && near.y - surfaceAt(w.stage, near.x, near.z) < .5) {
		s.px = near.x;
		s.py = near.y + .2;
		s.pz = near.z;
		far = ray(w, s, {
			x: s.px,
			y: s.py,
			z: s.pz
		}, -s.vy, long - near.long, tick);
		s.after = far.long;
	}
	if (!tick) return;
	erode(w, s, near, s.spec.radius, wears(s));
	if (far) erode(w, near, far, s.spec.radius, wears(s));
	for (const v of w.fighters) {
		if (v.slot === s.owner) continue;
		const reach = s.spec.radius + BODY;
		if (segToBody(s.x, s.y, s.z, near.x, near.y, near.z, v).d <= reach || far && segToBody(s.px, s.py, s.pz, far.x, far.y, far.z, v).d <= reach) hits.push(hitOf(w, s, v, v.x, v.y + heartOf(v), v.z));
	}
}
function ray(w, s, a, vy, reach, tick) {
	let long = reach;
	const block = segmentHit(w.stage, a.x, a.y, a.z, a.x + s.vx * long, a.y + vy * long, a.z + s.vz * long);
	if (block >= 0) long *= block;
	const stop = obstacle(w, s, a.x, a.y, a.z, a.x + s.vx * long, a.y + vy * long, a.z + s.vz * long, tick);
	if (stop) long *= stop.t;
	const end = {
		x: a.x + s.vx * long,
		y: a.y + vy * long,
		z: a.z + s.vz * long
	};
	if (stop && tick) struck(w, s, stop, end);
	return {
		long,
		...end,
		stop
	};
}
function struck(w, s, b, at) {
	if (b.wall) {
		hurtShot(w, b.wall, b.wall.team === s.team ? 0 : s.spec.dmg);
		if (b.wall.on >= 0) emit(w, "deflect", bySlot(w, b.wall.on), 0, "", s.owner, at);
	}
	if (b.unit) hurtAssist(w, b.unit, s.spec.dmg);
	if (b.dome) emit(w, "deflect", b.dome, 0, "", s.owner, at);
}
function stepDrone(w, s) {
	const o = bySlot(w, s.owner);
	const d = s.spec;
	if (s.age > d.life) {
		s.dead = 1;
		return;
	}
	const foe = bySlot(w, s.target);
	if (!foe || !alive(foe)) s.target = o.target;
	if (s.fuse && --s.fuse === 0) {
		const { target, red } = lockOn(w, o, bySlot(w, s.target));
		return release(w, o, s, goalAt(s.target, target, red));
	}
	const prey = d.wary && s.age > (d.delay ?? 0) ? closest(w, s, d.wary) : null;
	if (prey) return release(w, o, s, goalAt(prey.slot, prey, true));
	if (d.wary && !d.seek) return;
	const own = d.around === "owner";
	const near = d.seek && s.age <= (d.park ?? d.life) ? own ? o : bySlot(w, s.target) : void 0;
	if (near && alive(near)) {
		const a = near.yaw + serial(s.id) * 5 % 8 * .785398 + s.age * DRONE.spin;
		const gx = near.x + sin(a) * d.seek - s.x;
		const gy = near.y + DRONE.height + serial(s.id) * 3 % 5 * DRONE.layer - s.y;
		const gz = near.z + cos(a) * d.seek - s.z;
		const far = Math.max(.01, len3(gx, gy, gz));
		const v = Math.min(d.speed, far * DRONE.rate);
		const k = own ? 1 : 0;
		s.vx += (gx / far * v + o.vx * k - s.vx) * DRONE.grip;
		s.vy += (gy / far * v + o.vy * k - s.vy) * DRONE.grip;
		s.vz += (gz / far * v + o.vz * k - s.vz) * DRONE.grip;
		if (!own) s.length = atan2(near.x - s.x, near.z - s.z);
	} else if (!d.run) {
		s.vx *= DRONE.drag;
		s.vy *= DRONE.drag;
		s.vz *= DRONE.drag;
	} else if (segmentHit(w.stage, s.x, s.y, s.z, s.x + s.vx, s.y, s.z + s.vz) >= 0) {
		s.vx = 0;
		s.vz = 0;
	}
	s.x += s.vx;
	s.y += s.vy;
	s.z += s.vz;
	const at = s.age - (d.delay ?? 0);
	if (!d.wary && at >= 0 && at % (d.every ?? 40) === 0 && s.hits < (d.shots ?? 1) && d.child) {
		s.hits++;
		const lock = lockOn(w, o, bySlot(w, s.target));
		if (lock.target && alive(lock.target)) {
			s.length = bearing(s, lock.target);
			launch(w, o, d.child, [
				s.x,
				s.y,
				s.z
			], s.length, 0, 0, s.source, s.rate, goalAt(s.target, lock.target, lock.red));
		}
	}
}
function closest(w, s, sight) {
	let best = null;
	let far = sight;
	for (const v of w.fighters) {
		if (v.team === s.team || !alive(v)) continue;
		const d = len2(v.x - s.x, v.z - s.z);
		if (d < far) {
			far = d;
			best = v;
		}
	}
	return best;
}
function crawl(w, s, speed) {
	const best = closest(w, s, MINE.sight);
	const floor = groundAt(w.stage, s.x, s.z, s.y + 3) + MINE.rest;
	s.vy = clamp(floor - s.y, -.7, .7);
	if (!best) return;
	const k = speed / Math.max(1, len2(best.x - s.x, best.z - s.z));
	s.vx += ((best.x - s.x) * k - s.vx) * .2;
	s.vz += ((best.z - s.z) * k - s.vz) * .2;
}
function wet(w, s) {
	for (const v of w.fighters) {
		if (v.team === s.team || !alive(v) || len2(v.x - s.x, v.z - s.z) > s.spec.radius || Math.abs(v.y - s.y) > POOL.tall) continue;
		v.slow = Math.max(v.slow, s.spec.slow ?? 0);
	}
}
function roll(w, s, hits) {
	const { radius, run = 0 } = s.spec;
	const [x, z] = [s.x + s.vx, s.z + s.vz];
	const blocked = run > 0 && segmentHit(w.stage, s.x, s.y + WALL.eye, s.z, x, s.y + WALL.eye, z) >= 0;
	if (blocked) erode(w, {
		x: s.x,
		y: s.y + WALL.eye,
		z: s.z
	}, {
		x,
		y: s.y + WALL.eye,
		z
	}, 0, wears(s));
	if (s.age > s.spec.life || blocked) {
		s.dead = 1;
		emit(w, "fizzle", null, 0, "wall", s.owner, s);
		return;
	}
	if (!run) return;
	s.x = x;
	s.z = z;
	s.y = Math.max(groundAt(w.stage, x, z, s.y + 4), s.y - WALL.fall);
	const [sn, cs] = [sin(s.length), cos(s.length)];
	for (const v of w.fighters) {
		if (v.slot === s.owner || s.hitMask & 1 << v.slot || !alive(v) || v.inv > 0 || v.yellow) continue;
		const [dx, dz] = [v.x - x, v.z - z];
		if (Math.abs(dx * sn + dz * cs) > BODY + run || Math.abs(dx * cs - dz * sn) > radius + BODY || v.y - s.y > tallOf(s.spec) || v.y + SYSTEM.body.height < s.y) continue;
		s.hitMask |= 1 << v.slot;
		hits.push(hitOf(w, s, v, v.x, v.y + SYSTEM.body.center, v.z));
	}
}
function remain(w, s, caught) {
	const { leave } = s.spec;
	if (!leave) return;
	const left = place(w, bySlot(w, s.owner), leave, s.source, s.rate, {
		x: s.x,
		y: groundAt(w.stage, s.x, s.z, s.y) + MINE.rest,
		z: s.z
	}, {
		target: s.target,
		length: atan2(s.vx, s.vz)
	});
	if (leave.cling === "foe" && caught) left.on = caught.slot;
}
function burst(w, s, hits, struck) {
	const n = hits.length;
	if (s.spec.blast) blast(w, s, hits);
	remain(w, s, struck ?? hits[n]?.victim);
}
function tug(w, s, i) {
	const { gravity, keep, floor } = SYSTEM.shot.rope;
	const o = bySlot(w, s.owner);
	let lead = {
		x: o.x,
		y: o.y + SYSTEM.body.center,
		z: o.z
	};
	for (let k = i - 1; k >= 0; k--) {
		const q = w.shots[k];
		if (q.dead || q.owner !== s.owner || q.source !== s.source || !q.spec.rope) continue;
		lead = q;
		break;
	}
	const rope = s.spec.rope;
	let [x, y, z] = [
		s.x + s.vx * keep,
		s.y + s.vy * keep - gravity,
		s.z + s.vz * keep
	];
	const far = len3(x - lead.x, y - lead.y, z - lead.z);
	const k = Math.min(1, rope / Math.max(.001, far));
	[x, y, z] = [
		lead.x + (x - lead.x) * k,
		lead.y + (y - lead.y) * k,
		lead.z + (z - lead.z) * k
	];
	y = Math.max(y, groundAt(w.stage, x, z, y + 3) + floor);
	[s.vx, s.vy, s.vz] = [
		x - s.x,
		y - s.y,
		z - s.z
	];
}
const FELLED = /* @__PURE__ */ new Set([
	ST.knock,
	ST.down,
	ST.dead
]);
const keeperOf = (w, { on, owner, spec: { cling } }) => bySlot(w, on >= 0 && cling !== "foe" ? on : owner);
function recalled(w, s) {
	const { until } = s.spec;
	if (!until || s.age > (dartOf(s.spec)?.from ?? 1e400)) return false;
	const { st } = keeperOf(w, s);
	return FELLED.has(st) || until === "stun" && st === ST.stun;
}
function retrack(w, s) {
	s.track = 1;
	emit(w, "seek", bySlot(w, s.owner), 0, `${s.source}|${s.spec.look}`, s.id, s);
}
function stepShots(w) {
	const hits = [];
	const lures = w.shots.filter((s) => s.spec.lure);
	const n = w.shots.length;
	for (let i = 0; i < n; i++) {
		const s = w.shots[i];
		if (s.dead) continue;
		s.age++;
		const d = s.spec;
		if (recalled(w, s)) {
			s.dead = 1;
			emit(w, "recall", bySlot(w, s.owner), d.until === "stun" ? 1 : 0, `${s.source}|${d.look}`, s.id, s);
			continue;
		}
		if (d.kind === "laser") {
			stepLaser(w, s, hits, lures);
			continue;
		}
		if (d.kind === "drone") {
			stepDrone(w, s);
			continue;
		}
		if (d.kind === "fog" || d.kind === "pool") {
			if (s.age > d.life) s.dead = 1;
			else if (s.on >= 0) follow(w, s);
			if (!s.dead && d.kind === "pool") wet(w, s);
			continue;
		}
		if (d.kind === "wall") {
			if (s.on >= 0) follow(w, s);
			if (!s.dead) roll(w, s, hits);
			continue;
		}
		if (s.age > d.life) {
			s.dead = 1;
			if (d.kind === "mine") blast(w, s, hits);
			remain(w, s);
			continue;
		}
		const t = bySlot(w, s.target);
		if (stoke(s) && t && alive(t)) retrack(w, s);
		const mark = s.track && t ? markOf(w, lures, s, t) : void 0;
		if (d.kind === "mine") {
			if (d.rope) tug(w, s, i);
			else {
				s.vx *= MINE.drag;
				s.vy *= MINE.sink;
				s.vz *= MINE.drag;
			}
			if (d.crawl && s.age > MINE.wake) crawl(w, s, d.crawl);
			if (s.age > MINE.arm) {
				for (const v of w.fighters) {
					if (v.team === s.team || !alive(v) || v.yellow || v.inv > 0) continue;
					const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
					if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= d.radius) {
						s.dead = 1;
						break;
					}
				}
				if (s.dead) {
					blast(w, s, hits);
					continue;
				}
			}
		} else if (d.kind === "lob") s.vy -= SYSTEM.shot.gravity;
		else if (d.kind === "skim") s.vy -= SKIM.gravity;
		else if (d.kind === "boomerang") {
			const o = bySlot(w, s.owner);
			if (s.age === BOOMERANG.turn) {
				s.hitMask = 0;
				s.vx = -s.vx;
				s.vy = -s.vy;
				s.vz = -s.vz;
			}
			if (s.age >= BOOMERANG.turn) {
				steer(s, o.x, o.y + 12, o.z, BOOMERANG.steer);
				if (len3(o.x - s.x, o.y + 12 - s.y, o.z - s.z) < BOOMERANG.catch) {
					s.dead = 1;
					continue;
				}
			} else if (mark) steer(s, mark.x, mark.y, mark.z, d.home);
		} else if (mark && veiled(w, t, s.x, s.y, s.z)) s.track = 0;
		else if (mark) {
			const facing = homing(s, mark);
			const lose = swarms(d) ? SYSTEM.shot.missile : SYSTEM.shot.lose;
			if (facing < lose.facing && s.age - (phaseOf(s)?.from ?? 0) > lose.after) s.track = 0;
		}
		s.px = s.x;
		s.py = s.y;
		s.pz = s.z;
		s.x += s.vx;
		s.y += s.vy;
		s.z += s.vz;
		if (d.rope) continue;
		let stopAt = segmentHit(w.stage, s.px, s.py, s.pz, s.x, s.y, s.z);
		if (d.kind === "mine") {
			if (stopAt >= 0) {
				s.x = s.px;
				s.y = s.py;
				s.z = s.pz;
				s.vx = 0;
				s.vy = 0;
				s.vz = 0;
			}
			continue;
		}
		let stop = obstacle(w, s, s.px, s.py, s.pz, s.x, s.y, s.z, true);
		if (stop && (stopAt < 0 || stop.t < stopAt)) stopAt = stop.t;
		else stop = null;
		let best = null;
		for (const v of w.fighters) {
			if (v.slot === s.owner || s.hitMask & 1 << v.slot || !alive(v) || v.inv > 0 || v.yellow) continue;
			const r = segToBody(s.px, s.py, s.pz, s.x, s.y, s.z, v);
			if (r.d > reachOf(s) + BODY || stopAt >= 0 && r.t > stopAt) continue;
			if (d.pierce) {
				s.hitMask |= 1 << v.slot;
				hits.push(hitOf(w, s, v, s.px + s.vx * r.t, s.py + s.vy * r.t, s.pz + s.vz * r.t));
			} else if (!best || r.t < best.t) best = {
				v,
				t: r.t
			};
		}
		if (best) {
			const k = best.t;
			s.x = s.px + s.vx * k;
			s.y = s.py + s.vy * k;
			s.z = s.pz + s.vz * k;
			s.dead = 1;
			s.hitMask |= 1 << best.v.slot;
			hits.push(hitOf(w, s, best.v, s.x, s.y, s.z));
			burst(w, s, hits, best.v);
			continue;
		}
		if (s.fuse && s.age >= s.fuse) {
			s.dead = 1;
			burst(w, s, hits);
			continue;
		}
		if (stopAt >= 0) {
			if (d.kind === "boomerang" && s.age >= BOOMERANG.turn) continue;
			s.x = s.px + s.vx * stopAt;
			s.y = s.py + s.vy * stopAt;
			s.z = s.pz + s.vz * stopAt;
			if (d.kind === "boomerang") {
				s.age = BOOMERANG.turn - 1;
				if (!stop) erode(w, s, s, reachOf(s), wears(s));
				continue;
			}
			if (d.kind === "skim" && !stop && s.vy < 0 && s.hits < (d.hops ?? 0) && s.y - groundAt(w.stage, s.x, s.z, s.y + 1) < .5) {
				s.hits++;
				s.y += .2;
				if (d.renew && !s.track && t && alive(t)) retrack(w, s);
				const to = s.track && t ? markOf(w, lures, s, t) : void 0;
				skip(s, to);
				s.vy = leapOf(w, s, to);
				emit(w, "wall", null, 1, d.look, s.owner, s);
				continue;
			}
			s.dead = 1;
			if (stop) struck(w, s, stop, s);
			else if (!d.blast) erode(w, s, s, reachOf(s), wears(s));
			if (stop?.dome || (stop?.wall?.on ?? -1) >= 0) {
				remain(w, s);
				continue;
			}
			if (!d.blast) emit(w, "wall", null, 0, d.look, s.owner, s);
			burst(w, s, hits);
		}
	}
	return hits;
}
// src/sim/assist.ts
const R$2 = SYSTEM.assist;
const { rush: RUSH$1, swing: SWING$1 } = SYSTEM.melee;
const DUTY = {
	run: 0,
	blow: 1,
	open: 2
};
function dismissAll(w, slot, gone) {
	for (const q of w.assists) if (q.owner === slot) dismiss(w, q, gone);
}
function seat(f, s, side, t) {
	const yaw = t ? bearing(f, t) : f.yaw;
	const [x, y, z] = muzzle({
		x: f.x,
		y: f.y,
		z: f.z,
		yaw
	}, [
		s.from[0] * side,
		s.from[1],
		s.from[2]
	]);
	return {
		x,
		y,
		z,
		yaw
	};
}
function callAssists(w, f, source, list, g, join = false) {
	if (!join) dismissAll(w, f.slot, "done");
	for (const s of list) {
		const at = seat(f, s, f.side, g.slot < 0 ? void 0 : g);
		const q = {
			id: nextId(f),
			spec: s,
			source,
			owner: f.slot,
			team: f.team,
			machine: machineIndex(s.unit),
			side: f.side,
			act: s.style === "rush" ? s.draw ?? s.act : "",
			af: 0,
			phase: s.opens ? DUTY.open : DUTY.run,
			target: g.slot,
			track: g.track ? 1 : 0,
			x: at.x,
			y: at.y,
			z: at.z,
			vx: 0,
			vy: 0,
			vz: 0,
			yaw: at.yaw,
			hp: s.hp,
			state: "come",
			sf: 0,
			gone: "",
			shots: 0
		};
		w.assists.push(q);
		emit(w, "call", f, f.side, `${source}|${s.unit}`, q.id, {
			x: q.x,
			y: q.y + SYSTEM.body.center,
			z: q.z
		});
	}
}
function echo(w, f, source, g) {
	for (const q of w.assists) {
		if (q.owner !== f.slot || q.state !== "work" || !q.spec.with?.includes(source) || q.shots >= (q.spec.shots ?? 0)) continue;
		if (g.live) q.yaw = bearing(q, g);
		q.shots++;
		q.act = q.spec.act;
		q.af = 0;
		launch(w, f, q.spec.shot, [
			q.x,
			q.y,
			q.z
		], q.yaw, 0, 0, q.source, 1, g);
	}
}
function drift(q, x, y, z, speed, base) {
	const dx = x - q.x;
	const dy = y - q.y;
	const dz = z - q.z;
	const d = Math.max(.01, len3(dx, dy, dz));
	const v = Math.min(speed, d * R$2.rate);
	q.vx += (base.vx + dx / d * v - q.vx) * R$2.grip;
	q.vy += (base.vy + dy / d * v - q.vy) * R$2.grip;
	q.vz += (base.vz + dz / d * v - q.vz) * R$2.grip;
}
function volley(w, q, f, t) {
	if (t && alive(t)) q.yaw = turnTo(q.yaw, bearing(q, t), R$2.turn);
	q.af++;
	for (const s of q.spec.spawns) if (q.af === s.at) fire(w, f, s, q.source, 1, goalAt(q.target, t, q.track === 1), q);
}
function shoot(w, q, f, t) {
	q.act = q.spec.act;
	volley(w, q, f, t);
	if (q.af >= q.spec.stay) dismiss(w, q, "done");
}
function rush(w, q, f, t, hits) {
	const s = q.spec;
	const b = s.blow;
	if (q.phase === DUTY.open) {
		volley(w, q, f, t);
		if (q.af < s.opens) return;
		q.phase = DUTY.run;
		q.act = s.act;
		q.af = 0;
		return;
	}
	q.af++;
	if (q.phase === DUTY.run) {
		const live = t !== void 0 && alive(t);
		if (live && q.track) q.yaw = turnTo(q.yaw, bearing(q, t), s.bend);
		q.vx = sin(q.yaw) * s.speed;
		q.vz = cos(q.yaw) * s.speed;
		q.vy = live && q.track ? clamp((t.y - q.y) * RUSH$1.climb, -s.speed * RUSH$1.climbMax, s.speed * RUSH$1.climbMax) : 0;
		if (q.af >= s.stay || live && len2(t.x - q.x, t.z - q.z) <= s.approach) {
			q.phase = DUTY.blow;
			q.af = 0;
		}
		return;
	}
	if (q.af < b.start && t && alive(t) && q.track) {
		q.yaw = turnTo(q.yaw, bearing(q, t), SWING$1.turn);
		const close = clamp((len2(t.x - q.x, t.z - q.z) - s.approach * R$2.near) / (b.start - q.af + 1), -SWING$1.backSpeed, b.lunge * SWING$1.lunge);
		q.vx = sin(q.yaw) * close;
		q.vz = cos(q.yaw) * close;
		q.vy = clamp((t.y - q.y) * SWING$1.climb, -SWING$1.climbMax, SWING$1.climbMax);
	} else {
		q.vx *= SWING$1.drag;
		q.vy *= SYSTEM.melee.sink;
		q.vz *= SWING$1.drag;
	}
	if (q.af === Math.max(1, b.start - SWING$1.warn)) emit(w, "swing", null, b.start - q.af, q.source, q.owner, {
		x: q.x,
		y: q.y + SYSTEM.body.center,
		z: q.z
	});
	if (q.af === b.start) cleave(w, q, b, {
		by: q.owner,
		source: q.source
	});
	if (!q.shots && q.af >= b.start && q.af < b.start + b.active && swingHit(w, q, f, b, hits, false, q.source, 1, true)) q.shots = 1;
	if (q.af >= b.total) dismiss(w, q, "done");
}
function stepAssists(w, hits) {
	for (const q of w.assists) {
		const f = bySlot(w, q.owner);
		const t = bySlot(w, q.target);
		q.sf++;
		if (q.state === "come") {
			if (q.sf < R$2.come) continue;
			q.state = "work";
			q.sf = 0;
			if (t && alive(t)) q.yaw = bearing(q, t);
			continue;
		}
		if (q.state === "go") {
			q.vx *= R$2.drag;
			q.vy *= R$2.drag;
			q.vz *= R$2.drag;
		} else if (q.spec.style === "shoot") shoot(w, q, f, t);
		else if (q.spec.style === "rush") rush(w, q, f, t, hits);
		else {
			const at = seat(f, q.spec, q.side, bySlot(w, f.target));
			drift(q, at.x, at.y, at.z, q.spec.speed, f);
			q.yaw = turnTo(q.yaw, at.yaw, R$2.turn);
			q.af++;
			if (q.spec.style === "guard") q.act = q.spec.act;
			if (q.sf >= q.spec.stay || q.spec.shots && q.shots >= q.spec.shots && q.af >= R$2.go) dismiss(w, q, "done");
		}
		q.x += q.vx;
		q.y += q.vy;
		q.z += q.vz;
		pushOut(w.stage, q);
		q.y = Math.max(q.y, groundAt(w.stage, q.x, q.z, q.y));
	}
}
function clearAssists(w) {
	w.assists = w.assists.filter((q) => q.state !== "go" || q.sf < R$2.go);
}
// src/sim/magazine.ts
const stockAt = (f, k) => actionsOf(spec(f))[k]?.ammo;
const unloaded = (f, a) => {
	const k = ammoSlot(a);
	return stockAt(f, k)?.mode === "hand" && f.ammo[k] < 1;
};
function load(w, f, a) {
	const k = ammoSlot(a);
	if (f.loading === k + 1) return;
	f.loading = k + 1;
	emit(w, "load", f, 0, a.id);
}
function regain(f, key) {
	actionsOf(spec(f)).forEach((a, k) => {
		const d = a?.ammo;
		const n = d?.regain?.[key] ?? d?.regain?.[trunk(key)];
		if (!d || !n || f.ammo[k] >= d.max) return;
		f.ammo[k] = Math.min(d.max, f.ammo[k] + n);
		if (f.ammo[k] === d.max) f.reload[k] = 0;
	});
}
const landed = (f) => f.st === ST.ground || f.st === ST.land;
function reloadAll(w, f) {
	const rate = burstOf(f)?.reload ?? 1;
	const using = f.act ? ammoSlot(f.act) : -1;
	const away = w.assists.filter((q) => q.owner === f.slot).map((q) => CARDS.get(q.source).slot);
	if (f.loading && (f.act || f.mk || !(isFree(f) || f.st === ST.land) || !unloaded(f, actionsOf(spec(f))[f.loading - 1]))) f.loading = 0;
	actionsOf(spec(f)).forEach((a, k) => {
		const d = a?.ammo;
		if (!d || f.ammo[k] >= d.max || k === using && d.mode !== "each" || away.includes(k)) return;
		if (d.mode === "land") {
			if (landed(f)) f.ammo[k] = d.max;
			return;
		}
		if (d.mode === "hand" ? f.loading !== k + 1 : d.mode === "all" && f.ammo[k] > 0) return;
		if (a.mode?.frames && f.modeLeft > 0) return;
		f.reload[k] += rate;
		if (f.reload[k] < d.reload) return;
		f.reload[k] = 0;
		f.ammo[k] = d.mode === "each" ? f.ammo[k] + 1 : d.max;
		if (d.mode === "hand") emit(w, "load", f, 1, a.id);
	});
}
// src/sim/fighter.ts
const M = SYSTEM.move;
const B$1 = SYSTEM.boost;
const D$1 = SYSTEM.drag;
const I = SYSTEM.inertia;
const L = SYSTEM.lift;
const T = SYSTEM.step;
const G = SYSTEM.glide;
const S = SYSTEM.sink;
const R$1 = SYSTEM.react;
const V = SYSTEM.morph;
const DIVE = SYSTEM.dive;
const RUSH = SYSTEM.melee.rush;
const SWING = SYSTEM.melee.swing;
const PATH = SYSTEM.melee.path;
function drag(f, keep) {
	f.vx *= keep;
	f.vz *= keep;
}
const speedRate = (f) => (burstOf(f)?.speed ?? 1) * spec(f).modes[f.mode].speed * (f.slow > 0 ? R$1.slow : 1);
const rushRate = (f) => speedRate(f) * (1 + ((burstOf(f)?.chase ?? 1) - 1) * RUSH.chaseShare);
const dashCost = (f) => Math.round(SYSTEM.boostMax / spec(f).modes[f.mode].dashes * (burstOf(f)?.boostCost ?? 1));
function spend(f, amount) {
	f.boost = Math.max(0, f.boost - amount * (burstOf(f)?.boostCost ?? 1));
}
function facing(f, x, z) {
	const [dx, dz] = [x - f.x, z - f.z];
	const d = len2(dx, dz);
	const [fx, fz] = d > .5 ? [dx / d, dz / d] : [sin(f.yaw), cos(f.yaw)];
	return {
		fx,
		fz,
		rx: -fz,
		rz: fx
	};
}
function basis(w, f) {
	const { x, z } = bySlot(w, f.target) ?? f;
	return facing(f, x, z);
}
function toGoal(w, f) {
	const { x, z } = goalOf(w, f);
	return facing(f, x, z);
}
function lever(w, f, x = f.input.x, y = f.input.y) {
	if (!x && !y) return [0, 0];
	const b = basis(w, f);
	const l = len2(x, y);
	return [(b.fx * y + b.rx * x) / l, (b.fz * y + b.rz * x) / l];
}
function landingFrames(f) {
	const L = SYSTEM.landing;
	const left = f.boost / SYSTEM.boostMax;
	let n = L.base;
	if (f.boost <= 0) n = L.overheat;
	else if (left < L.growsBelow) n = L.base + (L.nearEmpty - L.base) * (1 - left / L.growsBelow);
	return Math.round(n * (f.burstLeft > 0 ? SYSTEM.ex.landingRate : 1));
}
function touchDown(w, f) {
	emit(w, "land", f, f.boost <= 0 ? 1 : 0);
	setState(f, ST.land, landingFrames(f));
	f.vy = 0;
	f.grounded = 1;
}
function stand(w, f) {
	f.hard = 0;
	f.corr = 0;
	f.taken = 0;
	f.downValue = 0;
	f.boost = SYSTEM.boostMax;
	emit(w, "wake", f, 1);
}
function toFree(f) {
	if (f.grounded) {
		f.boost = SYSTEM.boostMax;
		setState(f, ST.ground);
	} else setState(f, ST.fall);
}
function see(f, t) {
	f.aimX = t.x;
	f.aimY = t.y;
	f.aimZ = t.z;
}
function lookAhead(f, far) {
	f.aimX = f.x + sin(f.yaw) * far;
	f.aimY = f.y;
	f.aimZ = f.z + cos(f.yaw) * far;
}
function cutHoming(w, f) {
	let cut = 0;
	for (const s of w.shots) if (s.target === f.slot && s.team !== f.team && s.track) {
		s.track = 0;
		cut = 1;
	}
	for (const o of w.fighters) {
		if (o.team === f.team || o.mark !== f.slot || !o.actTrack) continue;
		o.actTrack = 0;
		see(o, f);
	}
	for (const q of w.assists) if (q.team !== f.team && q.target === f.slot && q.spec.style === "rush") q.track = 0;
	if (cut) emit(w, "cut", f);
}
function recover(w, f) {
	const q = R$1.ukemi;
	const [lx, lz] = lever(w, f);
	const still = lx === 0 && lz === 0;
	const low = f.grounded === 1 || f.y - groundAt(w.stage, f.x, f.z, f.y) < q.low;
	const { speed } = low ? q.slide : q.leap;
	noCmd(f);
	cutHoming(w, f);
	f.rouse = 0;
	f.boost = Math.max(f.boost, SYSTEM.boostMax * q.refill);
	setState(f, ST.ukemi, q.frames);
	f.ukemi = low ? still ? UKEMI.kneel : UKEMI.slide : still ? UKEMI.spot : UKEMI.leap;
	f.dirX = lx;
	f.dirZ = lz;
	f.vx = lx * speed;
	f.vz = lz * speed;
	f.vy = low ? Math.min(0, f.vy) : q.leap.lift;
	emit(w, "ukemi", f, f.ukemi);
}
function regard(w, f) {
	const b = basis(w, f);
	f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), M.stopTurn);
}
const meleeKey = (f, fromDash) => {
	if (f.input.cmdX !== 0) return "s";
	if (f.input.cmdY > 0) return fromDash ? "d" : "f";
	if (f.input.cmdY < 0) return "b";
	return fromDash ? "d" : "n";
};
const bladeOf = (f, fromDash) => f.st === ST.morph && spec(f).morph?.arms.melee ? "fly" : meleeKey(f, fromDash);
const ARM = {
	[CMD.main]: "main",
	[CMD.sub]: "sub",
	[CMD.spShot]: "spShot",
	[CMD.spMelee]: "spMelee",
	[CMD.chargeShot]: "chargeShot",
	[CMD.chargeMelee]: "chargeMelee"
};
function actionFor(f, cmd) {
	const by = ARM[cmd];
	return by && armOf(f, by, leanOf(f.input.cmdX, f.input.cmdY));
}
const isMeleeAct = (f) => f.mk !== "" || f.act?.weapon === "melee";
function canCancel(f, cmd, to) {
	return !fixed(f) && (burstOpen(f, PRESS[cmd] ?? "") || routeOpen(f, to));
}
function part$1(f) {
	if (!poised(f)) return endAction(f);
	f.parting = 1;
	f.actTurned = 0;
}
function startDash(w, f) {
	const [lx, lz] = lever(w, f, f.input.x, f.input.y);
	const base = basis(w, f);
	let dx = lx;
	let dz = lz;
	let cost = dashCost(f);
	if (!lx && !lz) {
		dx = base.fx;
		dz = base.fz;
	}
	const back = dx * base.fx + dz * base.fz < -B$1.backDash.cone;
	if (back && spec(f).cost >= B$1.backDash.from) cost = Math.round(cost * spec(f).dashes / (spec(f).dashes - 1));
	if (f.st === ST.rise && f.sf <= SYSTEM.input.doubleTap + 1) f.boost = Math.max(f.boost, f.tapBoost);
	f.boost = Math.max(0, f.boost - cost);
	part$1(f);
	setState(f, ST.dash);
	f.dirX = dx;
	f.dirZ = dz;
	f.rainbow = back ? 1 : 0;
	f.yaw = atan2(dx, dz);
	f.vy = 0;
	if (!spec(f).crawler || !f.grounded) f.grounded = 0;
	emit(w, "dash", f);
}
const stride = (f) => (f.rainbow ? T.rainbow : 1) * speedRate(f);
const slant = (f, x, y) => x !== 0 && y !== 0 && burstOf(f)?.key !== "E" ? 0 : y;
const stepWay = (f, x, y) => (x + 1) * 3 + slant(f, x, y) + 2;
const stepShut = (f, x, y) => f.stepRest > 0 && f.stepWay === stepWay(f, x, y);
function startStep(w, f) {
	const rainbow = isMeleeAct(f) || f.act !== null && burstOf(f)?.shotStep === true;
	const x = f.input.cmdX;
	const y = slant(f, x, f.input.cmdY);
	const was = len2(f.vx, f.vz) * (f.stepRest > 0 ? 1 : T.carryOver);
	const { snap } = legs(f);
	spend(f, B$1.step);
	const b = basis(w, f);
	const l = Math.max(1, len2(x, y));
	part$1(f);
	setState(f, ST.step);
	f.dirX = (b.fx * y + b.rx * x) / l;
	f.dirZ = (b.fz * y + b.rz * x) / l;
	f.rainbow = rainbow ? 1 : 0;
	f.stepWay = stepWay(f, x, y);
	f.stepRun = 0;
	f.stepKick = Math.max(T.kick * snap, Math.min(was, T.kickMax * snap * speedRate(f)) / stride(f));
	f.stepRest = T.end;
	f.cut = T.cutFrames;
	f.vy = 0;
	cutHoming(w, f);
	emit(w, "step", f, rainbow ? 1 : 0);
}
function startMorph(w, f) {
	const [lx, lz] = lever(w, f, f.input.cmdX, f.input.cmdY);
	part$1(f);
	spend(f, spec(f).morph.cost);
	setState(f, ST.morph);
	f.yaw = atan2(lx, lz);
	f.vy = 0;
	f.veer = 0;
	f.plunge = 0;
	f.grounded = 0;
	emit(w, "morph", f, 1);
}
const HOP = {
	none: 0,
	high: 1,
	low: 2
};
const skids = (f) => f.st === ST.dash || f.st === ST.dashEnd || f.st === ST.slide;
function startJump(w, f) {
	const i = f.input;
	f.tapBoost = f.boost;
	if (f.st === ST.act) endAction(f);
	if (f.stepRest > 0) drag(f, T.jumpKeep);
	f.hop = len2(f.vx, f.vz) < legs(f).walk * M.hopAboveWalk ? HOP.none : skids(f) && i.cmdRest > SYSTEM.input.lowHopRest ? HOP.low : HOP.high;
	if (f.hop) f.hopAge = 0;
	else emit(w, "jump", f);
	setState(f, ST.rise);
	f.grounded = 0;
}
const brim = (f, vy) => Math.min(vy, Math.max(0, M.ceiling - f.y) * L.ceilingEase);
const legs = (f) => legsOf(spec(f), f.mode);
function soar(f, g, lx, lz, rate) {
	const { ride, steer } = g;
	const steered = lx !== 0 || lz !== 0;
	const v = len2(f.vx, f.vz);
	const along = v > 1e-6 ? (f.vx * lx + f.vz * lz) / v : 0;
	const top = glideSpeed(g) * rate * (1 + Math.max(0, along) * I.leverGain);
	if (v > 1e-6) {
		const worn = steered ? (1 - Math.max(0, along)) * I.lose.side / ride + Math.max(0, -along) * I.lose.against : 0;
		if (steered && along > M.bendCos) {
			const to = turnTo(atan2(f.vx, f.vz), atan2(lx, lz), I.bend * steer);
			f.vx = sin(to) * v;
			f.vz = cos(to) * v;
		}
		drag(f, (v > top ? 1 - I.lose.over * (v - top) / v : 1) * (1 - worn));
	}
	const gain = clamp(top - f.vx * lx - f.vz * lz, 0, I.steerPush * steer * rate);
	f.vx += lx * gain;
	f.vz += lz * gain;
}
const opens = (a) => Math.min(a.start, a.glide?.from ?? a.start, a.evade?.from ?? a.start);
const LINK = {
	none: 0,
	route: 1,
	cut: 2,
	fork: 3
};
const held = (f) => ({
	mark: f.mark,
	red: f.red,
	actTrack: f.actTrack
});
function lockIn(w, f, link, was, green) {
	const old = link === LINK.route || link === LINK.fork ? bySlot(w, was.mark) : void 0;
	const kept = old !== void 0 && !floored(old);
	const { target, red } = lockOn(w, f, kept ? old : bySlot(w, f.target));
	f.mark = target ? target.slot : -1;
	f.red = kept ? was.red : red ? 1 : 0;
	f.actTrack = kept && link === LINK.fork ? was.actTrack : f.red;
	if (target && (f.red || green === "turn")) see(f, target);
	else lookAhead(f, spec(f).lock);
}
function loosen(f) {
	setState(f, f.grounded ? ST.ground : ST.fall);
	f.vy = Math.min(f.vy, 0);
}
function startAction(w, f, a, link = LINK.none, penal = false, x = f.input.cmdX, y = f.input.cmdY) {
	const slot = ammoSlot(a);
	if (actionsOf(spec(f))[slot]?.ammo && f.ammo[slot] < 1 || f.boost <= 0 && a.cost && a.weapon === "special") {
		emit(w, "empty", f);
		return false;
	}
	const lean = CARDS.get(a.id).lever;
	const [lx, lz] = lean || link === LINK.fork || a.weapon === "melee" ? lever(w, f, x, y) : lever(w, f);
	const was = held(f);
	endAction(f);
	f.act = a;
	f.af = 0;
	f.actSent = f.sent;
	if (link !== LINK.fork) f.side = lean === "side" && x < 0 ? -1 : 1;
	f.actCancelled = penal ? 1 : 0;
	lockIn(w, f, link, was, a.green);
	const aim = bearing(f, goalOf(w, f));
	const turned = a.move === "free" && a.face === "arc" && Math.abs(wrap(aim - f.yaw)) > (a.arc ?? SYSTEM.lock.sideArc);
	f.actTurned = turned ? 1 : 0;
	if (a.cost) spend(f, a.cost);
	if (f.inv > 0 && f.st !== ST.enter) f.inv = Math.min(f.inv, R$1.wakeInvincibleAttack);
	if (a.move === "stop" || turned) {
		if (a.glide?.toward === "lever") {
			const b = toGoal(w, f);
			f.dirX = lx || lz ? lx : b.fx;
			f.dirZ = lx || lz ? lz : b.fz;
		}
		setState(f, ST.act);
		f.vy *= M.stopLift;
		if (a.face === "snap") f.yaw = aim;
		if (a.face === "lever") f.yaw = atan2(f.dirX, f.dirZ);
	} else if (f.st === ST.act) loosen(f);
	if (link === LINK.route || link === LINK.cut) emit(w, "cancel", f, link === LINK.cut ? 1 : 0, a.id);
	emit(w, a === spec(f).actions.super ? "super" : "charge", f, 0, a.id);
	return true;
}
function refill(w, f, a) {
	endAction(f);
	if (f.st === ST.act) loosen(f);
	load(w, f, a);
}
const rebound = (w, f, a) => startAction(w, f, a, LINK.none, false, f.input.x, f.input.y);
function setOff(w, f, d) {
	const t = bySlot(w, f.mark);
	f.mPace = t && limp(t) ? d.speed : clamp(d.brace ? 0 : f.vx * f.dirX + f.vz * f.dirZ, d.early, d.speed);
	f.mRan = 0;
	f.mAway = 0;
	f.mShun = 0;
	f.mCut = 0;
	f.mLift = 0;
}
function startMelee(w, f, link) {
	const { melee, morph } = spec(f);
	const key = bladeOf(f, f.st === ST.dash || f.st === ST.dashEnd);
	const d = key === "fly" ? morph.arms.melee : melee[key];
	if (isMelee(d)) rushIn(w, f, key, d, link);
	else startAction(w, f, d, link);
}
function rushIn(w, f, key, d, link) {
	const side = f.input.cmdX;
	const caught = f.mHits > 0;
	const was = held(f);
	endAction(f);
	f.mk = key;
	f.mSide = side;
	f.mPhase = 0;
	lockIn(w, f, link, was, d.green);
	if (link === LINK.route && caught) f.actTrack = 1;
	if (f.inv > 0) f.inv = Math.min(f.inv, R$1.wakeInvincibleAttack);
	setState(f, ST.act);
	const b = toGoal(w, f);
	f.yaw = atan2(b.fx, b.fz);
	f.vy = 0;
	if (link) emit(w, "cancel", f, 0, d.id);
	const { x, z } = goalOf(w, f);
	const way = f.yaw - side * swerve(d, len2(x - f.x, z - f.z));
	f.dirX = sin(way);
	f.dirZ = cos(way);
	setOff(w, f, d);
}
function fork(w, f, b, x, y) {
	const { to } = b;
	if (!isMelee(to)) {
		if (unloaded(f, to)) refill(w, f, to);
		else startAction(w, f, to, LINK.fork, false, x, y);
		return;
	}
	const side = x || (to.stages[0].path ? 0 : f.mk ? f.mSide : f.side);
	const caught = f.mHits > 0;
	const was = held(f);
	endAction(f);
	f.mk = b.key.slice(b.key.indexOf(".") + 1);
	f.mSide = side;
	lockIn(w, f, LINK.fork, was, to.green);
	if (caught) f.actTrack = 1;
	if (f.st !== ST.act) setState(f, ST.act);
	const base = toGoal(w, f);
	f.dirX = base.fx;
	f.dirZ = base.fz;
	setOff(w, f, to);
	if (charges(to)) {
		f.yaw = atan2(base.fx, base.fz);
		return;
	}
	enter(w, f, to, 0, PATH.trackWithin);
	emit(w, "charge", f, 1, to.id);
}
const NO_REFILL = /* @__PURE__ */ new Set(["spMelee", "chargeMelee"]);
function tryBurst(w, f) {
	const b = SYSTEM.ex;
	if (w.halt > 0 || f.burstLeft > 0 || f.st === ST.dead || f.st === ST.enter) return false;
	const type = burstTypeOf(f);
	const escaping = isReacting(f);
	if (f.ex < 50 || escaping && f.ex < type.escapeAt || f.hp <= 0) return false;
	const full = f.ex >= 100;
	const base = full ? type.full : type.half;
	f.burstLeft = Math.round(base * (escaping ? b.escapeTimeRate : 1));
	f.boost = Math.min(SYSTEM.boostMax, f.boost + SYSTEM.boostMax * (full && !escaping ? type.boostFull : type.boostHalf));
	f.ex = 0;
	f.superUsed = 0;
	endAction(f);
	actionsOf(spec(f)).forEach((a, i) => {
		if (a?.ammo && a.weapon !== "melee" && !NO_REFILL.has(CARDS.get(a.id).weapon)) f.ammo[i] = a.ammo.max;
	});
	if (escaping) {
		f.inv = b.escapeInvincible;
		f.yellow = 0;
		f.hard = 0;
		f.corr = 0;
		f.taken = 0;
		f.downValue = 0;
		setState(f, ST.burst, b.escapeLock);
		f.vx = 0;
		f.vy = b.escapeLift;
		f.vz = 0;
	} else {
		f.inv = Math.max(f.inv, b.startLock);
		setState(f, ST.burst, b.startLock);
		f.vy = 0;
		for (const v of w.fighters) if (v.team !== f.team && v.lastHitBy === f.slot) hoist(w, f, v, b.startLock + b.foeHeld);
	}
	cutHoming(w, f);
	emit(w, "burst", f, full ? 1 : 0, type.key);
	if (!w.over) [w.halt, w.haltBy] = [b.halt, f.slot];
	return true;
}
const burstTypeOf = (f) => BURSTS[f.burstType];
const PRESS = {
	[CMD.main]: "main",
	[CMD.sub]: "sub",
	[CMD.spShot]: "spShot",
	[CMD.spMelee]: "spMelee",
	[CMD.melee]: "melee"
};
const CHAIN = CMD.melee * 9 + 4;
function runNext(w, f) {
	if (!f.next || !f.act && !f.mk) return;
	const x = Math.floor(f.next / 3) % 3 - 1;
	const y = f.next % 3 - 1;
	const b = forkFor(f, PRESS[Math.floor(f.next / 9)], x, y);
	if (!b || !forkOpen(f, b)) return;
	f.next = 0;
	fork(w, f, b, x, y);
}
function unleash(w, f) {
	const a = spec(f).actions.super;
	f.superUsed = 1;
	if (isMelee(a)) rushIn(w, f, "super", a, LINK.none);
	else startAction(w, f, a);
	const foe = bySlot(w, f.mark);
	if (foe) hoist(w, f, foe, (isMelee(a) ? arrival(a, len2(foe.x - f.x, foe.z - f.z), rushRate(f), a.speed) : firesAt(a)) + R$1.superHold);
}
function plan(f, next) {
	const { cmdX, cmdY, leanAge } = f.input;
	const led = Math.floor(f.next / 9) === Math.floor(next / 9) && f.next % 9 !== 4 && leanAge <= SYSTEM.input.leanBuffer;
	if (cmdX || cmdY || !led) f.next = next;
	noCmd(f);
}
const keepPress = (f) => void (f.input.cmdAge = 0);
function insteadOfPlanned(f) {
	keepPress(f);
	f.next = 0;
}
function beaten(w, f) {
	const foe = bySlot(w, f.mark);
	return foe !== void 0 && floored(foe);
}
function aimsAtFallen(w, f) {
	if (striking(f)) return f.mark === f.target && beaten(w, f);
	const foe = bySlot(w, f.target);
	return foe !== void 0 && !alive(foe) && w.fighters.some((o) => o.team !== f.team && alive(o));
}
function afterPlanned(w, f) {
	if (!missed(f) && (!meleeOf(f)?.auto || beaten(w, f))) keepPress(f);
}
const slipped = (f, a) => !f.rounds && (f.mk ? f.sf : f.af) <= SYSTEM.input.chord && joined(f.input, CARDS.get(a.id).weapon);
function command(w, f) {
	const i = f.input;
	const cmd = i.cmd;
	if (cmd === CMD.none) return;
	if (cmd === CMD.burst) {
		if (f.burstLeft > 0) {
			if (!f.superUsed && !isReacting(f) && (isFree(f) || f.st === ST.act)) {
				noCmd(f);
				unleash(w, f);
			}
			return;
		}
		if (tryBurst(w, f)) noCmd(f);
		return;
	}
	const a = cmd === CMD.melee ? void 0 : actionFor(f, cmd);
	const cut = a !== void 0 && (cmd === CMD.chargeShot || cmd === CMD.chargeMelee);
	const early = f.st === ST.ukemi && f.sf < R$1.ukemi.lock;
	if (cut && (early || f.st === ST.land || f.st === ST.guard || f.st === ST.getUp)) {
		if (!cutOpen(f, a)) return;
		noCmd(f);
		if (f.st === ST.getUp) stand(w, f);
		startAction(w, f, a, LINK.cut);
		return;
	}
	const free = isFree(f);
	const acting = f.st === ST.act;
	if (f.st === ST.recoil && cmd !== CMD.step && cmd !== CMD.dash) return;
	if (!free && !acting && f.st !== ST.recoil) return;
	if (f.st === ST.step && f.sf < SYSTEM.input.stepHold) return;
	if (early) return;
	if (f.st === ST.morph && (cmd === CMD.morph || cmd === CMD.step || cmd === CMD.dash || cmd === CMD.jump || cmd === CMD.guard)) {
		if (cmd === CMD.dash) f.plunge = 1;
		if ((cmd === CMD.morph || cmd === CMD.step) && i.cmdY > 0 && !i.cmdX) f.veer = V.veer.frames;
		noCmd(f);
		return;
	}
	if (cmd === CMD.morph) {
		if (f.boost <= 0 || acting && (fixed(f) || !routeOpen(f, "morph"))) return;
		noCmd(f);
		startMorph(w, f);
		return;
	}
	if (cmd === CMD.guard) {
		if (!free || f.guardCool > 0 || f.act) return;
		noCmd(f);
		endAction(f);
		setState(f, ST.guard, R$1.guardFrames);
		f.guardDrain = 0;
		f.guardGain = 0;
		const b = basis(w, f);
		f.yaw = atan2(b.fx, b.fz);
		f.vy = 0;
		return;
	}
	if (cmd === CMD.step) {
		if (f.boost <= 0 || fixed(f) || acting && !isMeleeAct(f) && burstOf(f)?.shotStep !== true && !routeOpen(f, "step")) return pass(i);
		if (stepShut(f, i.cmdX, i.cmdY)) {
			i.cmd = CMD.none;
			return pass(i);
		}
		if (f.st === ST.step && f.sf < T.repeatAfter) return;
		noCmd(f);
		startStep(w, f);
		return;
	}
	if (cmd === CMD.dash) {
		if (f.boost <= 0 || fixed(f)) return pass(i);
		noCmd(f);
		startDash(w, f);
		return;
	}
	if (cmd === CMD.jump) {
		if (f.boost <= 0 || acting && (fixed(f) || !routeOpen(f, "jump"))) return pass(i);
		if (f.st === ST.dash && f.sf < SYSTEM.input.dashHold) return;
		noCmd(f);
		startJump(w, f);
		return;
	}
	const busy = f.act !== null || f.mk !== "";
	const press = busy ? PRESS[cmd] : void 0;
	const b = press && forkFor(f, press, i.cmdX, i.cmdY);
	if (b && forkLive(f, b)) return plan(f, cmd * 9 + (i.cmdX + 1) * 3 + i.cmdY + 1);
	if (cmd === CMD.melee) {
		const key = bladeOf(f, false);
		const to = `melee.${key}`;
		if (aimsAtFallen(w, f)) return;
		const still = stays(meleeOf(f), f.mk, f.mStage, key);
		if (f.mk && !missed(f) && (still || !routeLive(f, to))) return f.mStage + 1 < meleeOf(f).stages.length && !beaten(w, f) ? plan(f, CHAIN) : afterPlanned(w, f);
		if (busy && (still || !canCancel(f, cmd, to))) return striking(f) && !missed(f) ? insteadOfPlanned(f) : void 0;
		noCmd(f);
		startMelee(w, f, busy ? LINK.route : LINK.none);
		return;
	}
	if (!a) {
		noCmd(f);
		return;
	}
	const spent = unloaded(f, a);
	const slip = busy && !cut && slipped(f, a);
	const to = CARDS.get(a.id).key;
	if (!(!busy || slip || (cut ? cutOpen(f, a) : canCancel(f, cmd, to))) && !(spent && f.act && ammoSlot(f.act) === ammoSlot(a) && emptied(f.act, f.af))) {
		if (cut || fixed(f) || !striking(f)) return;
		return routeLive(f, to) ? insteadOfPlanned(f) : afterPlanned(w, f);
	}
	if (spent) {
		noCmd(f);
		refill(w, f, a);
		return;
	}
	if (slip) f.boost = Math.min(SYSTEM.boostMax, f.boost + (f.act?.cost ?? 0));
	const thin = busy && !slip && !cut && cmd !== CMD.main && a.weapon === "shot" && f.burstLeft === 0 && !a.spawns?.every((s) => s.shot.kind === "drone");
	noCmd(f);
	startAction(w, f, a, busy && !slip ? cut ? LINK.cut : LINK.route : LINK.none, thin);
}
function roomBefore(f, t, x, z, wide) {
	if (!t || !alive(t)) return 1e400;
	const [dx, dz] = [t.x - f.x, t.z - f.z];
	const along = dx * x + dz * z;
	return along > 0 && Math.abs(dx * z - dz * x) < wide ? along : 1e400;
}
function levelAhead(w, f, t, x, z) {
	const { radius, vault } = SYSTEM.body;
	const far = 2 * radius + len2(f.vx, f.vz);
	return Math.max(t.y, groundAt(w.stage, f.x + x * far, f.z + z * far, f.y + vault));
}
function slowly(f, [vx, vz], dx, dz, stop) {
	const v = len2(vx, vz);
	if (v < .01) return;
	const [x, z] = [vx / v, vz / v];
	const lack = Math.min(v - RUSH.brake, dx * x + dz * z - stop) - f.vx * x - f.vz * z;
	if (lack <= 0) return;
	f.vx += x * lack;
	f.vz += z * lack;
}
const straight = () => 0;
function chase(w, f, speed, bend, hold = 0, led = true, veer = straight) {
	const t = bySlot(w, f.mark);
	const homing = f.actTrack > 0 && led;
	let ty = led || !f.actTrack ? 0 : f.vy;
	let dist = 999;
	if (t && alive(t)) {
		const dx = t.x - f.x;
		const dz = t.z - f.z;
		dist = len2(dx, dz);
		if (homing) {
			f.yaw = turnTo(f.yaw, atan2(dx, dz), bend);
			const way = f.yaw + veer(dist);
			f.dirX = sin(way);
			f.dirZ = cos(way);
			ty = clamp(t.vy + (levelAhead(w, f, t, f.dirX, f.dirZ) - f.y) * RUSH.climb, -speed * RUSH.climbMax, speed * RUSH.climbMax);
		}
	}
	if (!homing) f.yaw = turnTo(f.yaw, atan2(f.dirX, f.dirZ), Math.max(bend, SWING.turn));
	const v = Math.min(speed, Math.max(0, (homing ? dist : roomBefore(f, t, f.dirX, f.dirZ, hold)) - hold));
	f.vx = f.dirX * v;
	f.vz = f.dirZ * v;
	f.vy = ty;
	if (ty > .02) f.grounded = 0;
	return dist;
}
const climbsBy = (f, s) => s.path ? PATH.trackHeight : SYSTEM.melee.bladeTall + SWING.climbMax * (strikesIn(f, s) - 1);
function inReach(w, f, d, scale) {
	const t = bySlot(w, f.mark);
	return t !== void 0 && alive(t) && Math.abs(t.y - f.y) < climbsBy(f, d.stages[0]) && len2(t.x - f.x - f.vx, t.z - f.z - f.vz) <= windup(d, f.mPace) * scale;
}
function fleeing(w, f) {
	const t = bySlot(w, f.mark);
	if (!t || !limp(t)) return 0;
	const [dx, dz] = [t.x - f.x, t.z - f.z];
	return Math.max(0, (t.vx * dx + t.vz * dz) / Math.max(1, len2(dx, dz)));
}
function short(w, f) {
	const t = bySlot(w, f.mark);
	const v = len2(f.vx, f.vz);
	return t && limp(t) && v >= .1 ? clamp((roomBefore(f, t, f.vx / v, f.vz / v, G.foe.stop) - G.foe.stop) / v, 0, 1) : 1;
}
const tail = (f, s, at) => s.hits && (f.mHits === s.hits - 1 || f.af + s.every >= at + s.active) ? {
	...s,
	...s.end
} : s;
function glideOf(d, pace, along) {
	const far = windup(d, pace);
	return along > 0 ? clamp(along, d.hold, far) : far;
}
function onward(w, f, d) {
	const t = bySlot(w, f.mark) ?? f;
	return Math.max(d.hold, roomAhead(w, f, glideOf(d, f.mPace, (t.x - f.x) * sin(f.yaw) + (t.z - f.z) * cos(f.yaw))));
}
function enter(w, f, d, stage, near) {
	const { path, start } = d.stages[stage];
	f.mPhase = 1;
	f.mStage = stage;
	f.af = 0;
	f.mHits = 0;
	f.actSent = f.sent;
	spend(f, B$1.meleeSwing);
	const t = bySlot(w, f.mark);
	if (t?.gripBy !== f.slot) {
		if (t && f.actTrack && alive(t) && (!path || len2(t.x - f.x, t.z - f.z) <= near && Math.abs(t.y - f.y) < PATH.trackHeight)) see(f, t);
		else {
			f.actTrack = 0;
			lookAhead(f, stage || !charges(d) ? d.hold + SWING.missAhead * start : onward(w, f, d));
		}
	}
	if (path && !d.stages[stage - 1]?.path) f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
	f.mSide ||= path ? openSide(w, f) : 1;
}
const ONWARD = /* @__PURE__ */ new Set([
	"through",
	"over",
	"carry"
]);
const fade = (k) => 1 - k * k * (3 - 2 * k);
const ease = (k) => (1 - k) * (1 - k);
const steady = (k) => 1 - k;
const settling = (f, way) => f.mStage ? fade : ONWARD.has(way) ? steady : ease;
function ride(w, f, d, whole, at, past) {
	const s = d.stages[f.mStage];
	const t = bySlot(w, f.mark);
	const loose = spilled(w, f);
	const freed = f.af > at || loose ? whole.freed : void 0;
	const leg = freed ?? whole;
	if (freed && f.af === at + 1) {
		if (t) see(f, t);
		f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
		f.mShun = 0;
		f.mCut = 0;
		f.mLift = 0;
	}
	const clock = (k) => k < at ? (k - at) * s.start / at : (k - at) * leaveOf(s) / (past - at);
	const whirl = spinOf(w, f);
	f.yaw = wrap(f.yaw + whirl);
	const until = loose ? at : leg.last ? 1e400 : past;
	if (f.af > until || leg.hit + clock(f.af) >= leg.rows.at(-1)[0]) {
		drag(f, SYSTEM.melee.brake);
		const { gravity, sink } = climbOf(spec(f), f.mode);
		f.vy = f.grounded ? 0 : leg.last ? Math.max(-sink, f.vy - gravity) : f.vy * SYSTEM.melee.sink;
		return;
	}
	if (f.af <= at && f.actTrack && t && alive(t) && t.gripBy !== f.slot) see(f, t);
	if (loose) f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
	const now = spotAt(w, f, leg, clock(f.af));
	steer$1(w, f, leg, clock(f.af + 1));
	const next = spotAt(w, f, leg, clock(f.af + 1));
	const left = settling(f, s.path.way);
	const pushing = s.path.way === "carry" && !s.grip;
	const keep = f.af < at ? left((f.af + 1) / at) / left(f.af / at) : pushing ? 1 : PATH.keep;
	const was = [f.vx, f.vz];
	f.vx = next.x + (f.x - now.x) * keep - f.x;
	f.vz = next.z + (f.z - now.z) * keep - f.z;
	if (!f.mStage && f.af < at) {
		const goal = spotAt(w, f, leg, 0);
		slowly(f, was, goal.x - f.x, goal.z - f.z, 0);
	}
	f.vy = clamp(next.y + (f.y - now.y) * keep - f.y, -PATH.climbMax, PATH.climbMax);
	const [v, most] = [len2(f.vx, f.vz), d.pace * PATH.overspeed];
	if (v > most) drag(f, most / v);
	for (let i = 0, n = strideOf(w, f); n > most && i < PATH.halvings; i++, n = strideOf(w, f)) drag(f, most / n);
	if (f.vy > .02) f.grounded = 0;
	if (whirl) return;
	const ahead = holds(w, f) || f.af > at && ONWARD.has(s.path.way);
	const [dx, dz] = ahead ? [f.vx, f.vz] : [f.aimX - f.x, f.aimZ - f.z];
	if (len2(dx, dz) <= (ahead ? 1 : PATH.faceFrom)) return;
	const to = atan2(dx, dz);
	const due = Math.min(at, ...(s.spawns ?? []).map((q) => at + q.at).filter((k) => k >= f.af));
	f.yaw = turnTo(f.yaw, to, f.af > at ? PATH.turn : Math.max(PATH.turn, Math.abs(wrap(to - f.yaw)) / (due - f.af + 1)));
}
const runOf = (f, d, far) => (far - windup(d)) * (burstOf(f)?.chase ?? 1) + f.mAway;
function brace(w, f) {
	const { fx, fz } = toGoal(w, f);
	f.dirX = fx;
	f.dirZ = fz;
	f.yaw = turnTo(f.yaw, atan2(fx, fz), M.stopTurn);
	drag(f, SYSTEM.melee.brake);
	f.vy *= SYSTEM.melee.sink;
}
function ahead(w, f) {
	const t = bySlot(w, f.mark);
	return t !== void 0 && Math.abs(wrap(atan2(t.x - f.x, t.z - f.z) - atan2(f.dirX, f.dirZ))) <= RUSH.frontCone * .017453292519943295;
}
function updateMelee(w, f, hits) {
	const d = meleeOf(f);
	const scale = spec(f).modes[f.mode].reach ?? 1;
	f.af++;
	if (f.mPhase === 0) {
		if (f.af === 1) emit(w, d === spec(f).actions.super ? "super" : "charge", f, 1, d.id);
		const waits = d.brace ?? 0;
		if (f.af <= waits) return brace(w, f);
		const rate = rushRate(f);
		f.mAway += fleeing(w, f) / rate;
		const left = runOf(f, d, d.track) - f.mRan;
		const led = left > 0;
		if (f.boost > 0) spend(f, B$1.meleeRushDrain);
		const [t, was] = [bySlot(w, f.mark), [f.vx, f.vz]];
		chase(w, f, f.mPace * rate, d.bend, d.hold * scale, led, (far) => -f.mSide * swerve(d, Math.min(far, d.hold + left)));
		if (t) slowly(f, was, t.x - f.x, t.z - f.z, G.foe.stop);
		f.mRan += f.mPace * (f.dirX * sin(f.yaw) + f.dirZ * cos(f.yaw));
		f.mPace = Math.min(d.speed, f.mPace + gainOf(d));
		const met = inReach(w, f, d, scale) && (led || ahead(w, f));
		if (f.af >= 2 && (met || (f.actTrack ? f.mRan >= runOf(f, d, d.stretch) : f.af - waits >= RUSH.noTargetFrames))) {
			if (charges(d) && !met) f.actTrack = 0;
			enter(w, f, d, 0, charges(d) ? 1e400 : PATH.trackWithin);
			f.vy *= RUSH.climbKeep;
		}
		return;
	}
	const s = d.stages[f.mStage];
	const { at, past, end } = beat(f);
	if (s.reach > 0 && f.af === Math.max(1, at - SWING.warn)) emit(w, "swing", f, at - f.af, d.id);
	const leg = legOf(d, f.mStage);
	if (leg) ride(w, f, d, leg, at, past);
	else lunge(w, f, d, s, scale, at, past);
	for (const q of s.spawns ?? []) if (f.af === at + q.at) fire(w, f, q, d.id, 1, goalOf(w, f));
	if (s.reach > 0 && f.af >= at && f.af < at + s.active && (s.hits ? (f.af - at) % (s.every ?? 99) === 0 && f.mHits < s.hits : f.mHits === 0)) {
		const from = s.far ? {
			x: f.aimX,
			y: f.aimY,
			z: f.aimZ,
			yaw: atan2(f.aimX - f.x, f.aimZ - f.z)
		} : f;
		if (f.af === at || s.hits) cleave(w, from, s, {
			by: f.slot,
			source: d.id
		}, scale);
		if (swingHit(w, from, f, tail(f, s, at), hits, hefty(f), d.id, scale, s.far)) f.mHits++;
	}
	if (f.af >= past && (d.auto || f.next === CHAIN) && f.mHits > 0 && f.mStage + 1 < d.stages.length && !beaten(w, f)) {
		f.actTrack = 1;
		f.next = 0;
		enter(w, f, d, f.mStage + 1, PATH.trackWithin);
	} else if (f.af >= end) {
		endAction(f);
		toFree(f);
	}
}
function lunge(w, f, d, s, scale, at, past) {
	if (f.af >= past) {
		drag(f, SYSTEM.melee.brake);
		f.vy *= SYSTEM.melee.sink;
		return;
	}
	const every = s.every ?? 0;
	const due = f.af < at ? at : at + (Math.floor((f.af - at) / every) + 1) * every;
	if (f.af >= at && !(s.hits && f.mHits > 0 && f.mHits < s.hits && due < at + s.active)) {
		drag(f, SWING.drag);
		f.vy *= SWING.sink;
		return;
	}
	const t = bySlot(w, f.mark);
	const foe = t && f.actTrack && alive(t) ? t : void 0;
	const [dx, dz] = foe ? [foe.x - f.x, foe.z - f.z] : [f.aimX - f.x, f.aimZ - f.z];
	const gap = len2(dx, dz);
	if (foe) f.yaw = turnTo(f.yaw, atan2(dx, dz), SWING.turn);
	const flown = foe && gap > 0 ? (foe.vx * dx + foe.vz * dz) / gap : 0;
	const step = 2 * (gap - d.hold * scale) / Math.max(2, due - f.af + 2);
	const push = s.lunge * SWING.lunge;
	const most = foe && limp(foe) ? push + Math.max(0, flown) : Math.min(push, len2(f.vx, f.vz) + SWING.speedGain);
	const close = clamp(step + flown, foe ? -SWING.backSpeed : 0, most);
	const was = [f.vx, f.vz];
	const way = f.yaw - (foe && !f.mStage && f.af < at ? f.mSide * swerve(d, gap) : 0);
	f.vx = sin(way) * close;
	f.vz = cos(way) * close;
	if (f.af < at) slowly(f, was, dx, dz, G.foe.stop);
	f.vy = foe ? clamp(foe.vy + (levelAhead(w, f, foe, sin(f.yaw), cos(f.yaw)) - f.y) * SWING.climb, -SWING.climbMax, SWING.climbMax) : 0;
	if (f.vy > .02) f.grounded = 0;
}
function again(w, f, a) {
	const r = a.loop;
	const c = CARDS.get(a.id);
	const button = c.weapon === "branch" ? c.forks[0].press : c.weapon;
	if (!(PRESS[f.input.cmd] === button) && !gripped(f.input.btn, button) && f.rounds + 1 >= (r.least ?? 1) || r.max !== void 0 && f.rounds + 1 >= r.max) return false;
	if (actionsOf(spec(f))[c.slot]?.ammo) {
		if (f.ammo[c.slot] < 1) return false;
		f.ammo[c.slot]--;
	}
	if (r.swap) f.side = -f.side;
	f.red = lockOn(w, f, bySlot(w, f.mark)).red ? 1 : 0;
	f.actTrack = f.red;
	f.rounds++;
	return true;
}
function reform(w, f, a) {
	const q = a.mode;
	const form = formAfter(a, f.mode);
	if (form === f.mode && q.set === void 0) return;
	f.modeLeft = (q.frames ?? 0) * (q.release ? f.mode : 1);
	f.mode = form;
	emit(w, "mode", f, form);
}
function recoil(f, kick, yaw) {
	f.kickX -= sin(yaw) * kick;
	f.kickZ -= cos(yaw) * kick;
}
function landingSpot(w, f, a, now) {
	const foe = f.actTrack ? bySlot(w, f.mark) : void 0;
	return foe && limpOrLying(foe) ? drop(w, foe, leapFrames(a, 0, f.y - groundAt(w.stage, foe.x, foe.z, foe.y), now)) : goalOf(w, f);
}
function leapPace(w, f, a, now) {
	const rate = speedRate(f) * (f.mHits > 0 ? DIVE.afterHit : 1);
	const spot = landingSpot(w, f, a, now);
	const [dx, dz, gap] = [
		spot.x - f.x,
		spot.z - f.z,
		a.dive.gap ?? DIVE.gap
	];
	const [ahead, aside] = [dx * f.dirX + dz * f.dirZ, Math.abs(dx * f.dirZ - dz * f.dirX)];
	if (a.glide?.toward === "lever" && (ahead < 0 || aside > gap)) return [rate, 1];
	return [rate, leapShare(a, now, ahead - gap, f.y - spot.y, rate)];
}
function leap(w, f, a, was) {
	const foe = bySlot(w, f.mark);
	if (f.actTrack && !(foe && limpOrLying(foe))) {
		if (foe) see(f, foe);
		f.actTrack = 0;
	}
	const now = {
		at: f.af - 1,
		vy: f.vy
	};
	if (a.glide?.toward !== "lever" && (f.actTrack || was < (a.glide ?? a.dive).from)) {
		const { x, z } = landingSpot(w, f, a, now);
		const b = facing(f, x, z);
		f.dirX = b.fx;
		f.dirZ = b.fz;
	}
	const [rate, share] = leapPace(w, f, a, now);
	const v = leapStep(a, now, share) * rate;
	f.vx = f.dirX * v;
	f.vz = f.dirZ * v;
	f.vy = now.vy;
	f.yaw = atan2(f.dirX, f.dirZ);
	f.grounded = 0;
}
const hurried = (f, a, was) => f.burstLeft > 0 && was < a.start && was > 0 && was % SYSTEM.ex.quickenEvery === 0 && !a.noDash;
function sweep(w, f, a, blow, was) {
	const from = Math.max(1, blow.start - SWING.warn);
	const every = blow.every ?? 1e400;
	const turn = (af) => Math.floor((af - from) / every);
	if (f.af < from || f.af >= from + blow.active || was >= from && turn(f.af) === turn(was)) return;
	const lands = blow.start + (turn(f.af) && turn(f.af) * every);
	let left = 0;
	for (let af = f.af; af < lands; left++) af += hurried(f, a, af) ? 2 : 1;
	emit(w, "swing", f, left, a.id);
}
function updateAction(w, f, hits) {
	const a = f.act;
	const was = f.af;
	const quick = hurried(f, a, was);
	f.af += quick ? 2 : 1;
	const begins = f.af >= a.start && was < a.start;
	const slot = ammoSlot(a);
	if (!f.rounds && was < opens(a) && f.af >= opens(a) && actionsOf(spec(f))[slot]?.ammo) f.ammo[slot]--;
	if (a.loop && f.af >= a.loop.to && was < a.loop.to && again(w, f, a)) f.af = a.loop.from;
	const d = a.dive;
	const diving = d !== void 0 && was === d.from + 1;
	if (diving) f.af = f.grounded ? a.total - landingFrames(f) : f.sf < DIVE.maxFrames ? was : a.total;
	if (a.evade && f.af >= a.evade.from && f.af <= a.evade.to) cutHoming(w, f);
	const still = steadiesAt(a);
	const foe = f.actTrack && was < still && f.af >= still ? bySlot(w, f.mark) : void 0;
	if (foe && alive(foe)) see(f, foe);
	for (const s of a.spawns ?? []) if (f.af === s.at || quick && f.af === s.at + 1) {
		if (a.rehome) f.actTrack = f.red;
		const g = goalOf(w, f);
		if (a.face === "follow" && g.slot >= 0) f.yaw = bearing(f, g);
		fire(w, f, s, a.id, f.actCancelled ? SYSTEM.damage.cancelRate : 1, g);
		if (s === a.spawns[0]) {
			const live = goalOf(w, f, false);
			echo(w, f, a.id, live);
			relay(w, f, a.id, live);
		}
		if (a.kick && s.at !== a.spawns[a.spawns.indexOf(s) - 1]?.at) recoil(f, a.kick, s.nose === void 0 && g.slot >= 0 ? bearing(f, g) : f.yaw);
	}
	if (begins && (a.assist || !a.spawns?.length)) {
		const g = goalOf(w, f);
		if (a.assist) callAssists(w, f, a.id, a.assist, g, a.join);
		relay(w, f, a.id, g);
	}
	if (begins) regain(f, CARDS.get(a.id).key);
	if (a.mode && begins) reform(w, f, a);
	if (a.aid && begins) {
		const m = allyOf(w, f);
		if (m && alive(m)) {
			m.boost = Math.min(SYSTEM.boostMax, m.boost + SYSTEM.boostMax * a.aid.boost);
			actionsOf(spec(m)).forEach((q, i) => {
				if (q?.ammo) m.ammo[i] = Math.min(q.ammo.max, m.ammo[i] + (CARDS.get(q.id).weapon === "main" ? a.aid.ammo : 1));
			});
			emit(w, "tow", f, 2, "", m.slot);
			emit(w, "mode", m, 0, "aid");
		}
	}
	if (a.tow && f.af === a.start) {
		const m = allyOf(w, f);
		if (m && isReacting(m) && !m.yellow) {
			const dx = f.x - m.x;
			const dz = f.z - m.z;
			const d = Math.max(1, len2(dx, dz));
			const T = SYSTEM.tow;
			const pull = Math.min(T.reach, Math.max(0, d - T.stop));
			m.vx = dx / d * pull * T.speed;
			m.vz = dz / d * pull * T.speed;
			m.vy = T.lift;
			m.grounded = 0;
			m.stop = 0;
			f.dirX = 0;
			f.dirZ = 0;
			emit(w, "tow", f, 1, "", m.slot);
		} else if (m && alive(m)) emit(w, "tow", f, 0, "", m.slot);
	}
	const blow = a.blow;
	const most = blow?.hits ?? 1;
	const slam = d !== void 0 && f.grounded === 1 && (diving || was > d.from + 1 && len2(f.vx, f.vz) > DIVE.slamSpeed);
	if (blow && f.mHits < most) sweep(w, f, a, blow, was);
	if (blow && f.mHits < most && (slam || f.af >= blow.start && f.af < blow.start + blow.active && (!blow.hits || (f.af - blow.start) % (blow.every ?? 99) === 0))) {
		if (slam && diving || blow.hits || was < blow.start) cleave(w, f, blow, {
			by: f.slot,
			source: a.id
		});
		if (swingHit(w, f, f, tail(f, blow, blow.start), hits, true, a.id)) {
			f.mHits++;
			if (blow.hits) f.actTrack = 1;
		}
	}
	if ((a.move === "stop" || f.actTurned === 1) && f.st === ST.act) {
		const mark = goalOf(w, f);
		const aim = mark.slot >= 0 ? bearing(f, mark) : f.yaw;
		const g = a.glide;
		const struck = blow !== void 0 && f.mHits >= most;
		if (d && f.af <= d.from + 1 && (f.af < d.from ? g !== void 0 : !f.grounded)) leap(w, f, a, was);
		else if (g && (!struck || g.from > blow.start) && f.af >= g.from && f.af <= g.to) {
			if (g.toward === "ally") {
				const m = allyOf(w, f);
				if (m && alive(m) && !(f.dirX === 0 && f.dirZ === 0)) {
					const dx = m.x - f.x;
					const dy = m.y - f.y;
					const dz = m.z - f.z;
					const d = Math.max(.01, len3(dx, dy, dz));
					const v = d < G.ally.stop ? 0 : g.speed;
					f.vx = dx / d * v;
					f.vz = dz / d * v;
					f.vy = dy / d * v + g.lift;
					f.yaw = atan2(dx, dz);
					f.grounded = 0;
				} else if (!m) {
					const [lx, lz] = lever(w, f);
					f.vx = lx * g.speed;
					f.vz = lz * g.speed;
				}
			} else if (g.toward === "lever" || g.toward === "away") {
				const k = (f.af - g.from) / (g.to - g.from);
				const v = g.speed * speedRate(f) * (1 - k * k * G.fade);
				const away = g.toward === "away";
				f.vx = (away ? -sin(aim) : f.dirX) * v;
				f.vz = (away ? -cos(aim) : f.dirZ) * v;
				f.vy = g.lift * (1 - k);
				if (g.lift) f.grounded = 0;
				if (away || a.face === "follow") f.yaw = turnTo(f.yaw, aim, G.turn);
			} else {
				if (f.af === g.from) {
					const b = toGoal(w, f);
					f.dirX = b.fx;
					f.dirZ = b.fz;
					f.yaw = atan2(b.fx, b.fz);
				}
				const rise = f.vy;
				const v = g.speed * speedRate(f);
				const upon = f.actTrack === 1 && len2(mark.x - f.x, mark.z - f.z) <= G.foe.stop;
				chase(w, f, v, upon ? G.turn : blow?.hits && f.mHits > 0 ? SWING.turn : g.bend ?? G.bend);
				const ahead = f.actTrack ? (mark.x - f.x) * f.dirX + (mark.z - f.z) * f.dirZ : roomBefore(f, bySlot(w, f.mark), f.dirX, f.dirZ, G.foe.stop);
				drag(f, clamp((ahead - G.foe.stop) / v, upon && blow && f.af < blow.start ? 0 : G.foe.brake, 1));
				if (g.lift) {
					const k = (f.af - g.from) / (g.to - g.from);
					const top = v * RUSH.climbMax;
					f.vy = !f.actTrack ? g.lift * (1 - k * G.leap) : clamp((mark.y - f.y) / (g.to - f.af + 1), -top, top) + g.lift * G.leap * (1 - k) / 2;
					f.grounded = 0;
				} else if (!f.actTrack) f.vy = rise * G.float;
			}
		} else {
			const slip = 1 - M.stopGrip / SLIDES[a.slip ?? M.stopSlip].coast;
			drag(f, Math.min(struck ? SYSTEM.melee.brake : slip, short(w, f)));
			const left = a.start - M.toGround.ahead - f.af;
			if (a.ground && !f.grounded && (left < 0 || !g)) f.vy = Math.max(-Math.max(M.toGround.sink, left > 0 ? (f.y - groundAt(w.stage, f.x, f.z, f.y)) / left : 0), f.vy - M.toGround.gravity);
			else f.vy *= M.stopSink;
			if ((a.face === "follow" || f.actTurned) && f.af <= a.start) f.yaw = turnTo(f.yaw, aim, M.stopTurn);
		}
		if (!f.grounded) spend(f, B$1.stopActionDrain);
	}
	if (f.af >= a.total || f.parting && f.af >= firesAt(a)) {
		const back = f.st === ST.act;
		endAction(f);
		if (back) toFree(f);
	}
}
function updateBody(w, f) {
	const m = spec(f);
	const g = legs(f);
	const i = f.input;
	const rate = speedRate(f);
	const [lx, lz] = lever(w, f);
	const steered = lx !== 0 || lz !== 0;
	const holdJump = (i.btn & BTN.jump) !== 0;
	f.sf++;
	switch (f.st) {
		case ST.ground: {
			f.boost = SYSTEM.boostMax;
			f.skips = m.skip?.times ?? 0;
			const v = g.walk * rate;
			const grip = f.stepRest > 0 && !steered ? T.endLoss / g.ride : M.walkGrip;
			f.vx += (lx * v - f.vx) * grip;
			f.vz += (lz * v - f.vz) * grip;
			if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn * M.walkTurn);
			break;
		}
		case ST.rise: {
			if (f.hop === HOP.low && f.sf <= SYSTEM.input.lowHopUndo && !steered) f.hop = HOP.high;
			const { rise, kick } = climbOf(m, f.mode);
			f.vy = brim(f, f.vy + (rise * rate * (f.hop === HOP.low ? g.low : 1) - f.vy) * kick);
			soar(f, g, lx, lz, rate);
			if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn);
			spend(f, SYSTEM.boostMax / B$1.riseFrames);
			if (!holdJump && f.sf > M.riseMin || f.boost <= 0) setState(f, ST.fall);
			break;
		}
		case ST.fall: {
			const { gravity, sink } = climbOf(m, f.mode);
			f.vy = f.vy > 0 ? brim(f, f.vy - L.releaseLoss) : Math.max(-sink, f.vy - gravity);
			soar(f, g, lx, lz, rate);
			break;
		}
		case ST.dash: {
			if (steered) {
				const a = turnTo(atan2(f.dirX, f.dirZ), atan2(lx, lz), g.veer);
				f.dirX = sin(a);
				f.dirZ = cos(a);
				f.yaw = a;
			}
			const v = dashSpeed(g, f.sf) * rate * (f.rainbow ? B$1.backDash.speed : 1);
			f.vx = f.dirX * v;
			f.vz = f.dirZ * v;
			f.vy = m.crawler ? f.grounded ? 0 : Math.max(M.crawl.terminal, f.vy - M.crawl.gravity) : f.sf < M.dashLiftFrames ? M.dashLift : 0;
			const hold = steered || holdJump;
			if (f.sf > B$1.cruiseStart) spend(f, B$1.cruisePerFrame);
			if (f.sf >= M.dashMin && !hold || f.boost <= 0 && f.sf > B$1.cruiseStart) {
				if (f.grounded) setState(f, ST.slide, M.slideFrames);
				else setState(f, ST.dashEnd, M.dashEnd);
			}
			break;
		}
		case ST.morph: {
			const q = m.morph;
			const a = f.act;
			if (f.veer > 0) {
				f.veer--;
				const b = basis(w, f);
				f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), V.veer.turn);
			} else if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), q.turn);
			const k = clamp(1 - f.sf / V.burstFade, 0, 1);
			const v = (q.speed + (q.burst - q.speed) * k * (2 - k)) * rate * (a?.pace ?? 1);
			if (!holdJump) f.plunge = 0;
			const climb = !holdJump ? 0 : f.plunge ? -q.dive : q.climb;
			f.vx = sin(f.yaw) * v;
			f.vz = cos(f.yaw) * v;
			f.vy += (climb * rate - f.vy) * V.climbGrip;
			spend(f, q.drain);
			if (f.sf >= V.minFrames && !holdJump && i.still > V.exitRest || f.boost <= 0) setState(f, ST.dashEnd, q.slide);
			break;
		}
		case ST.dashEnd:
			drag(f, halting(g, f.sf, f.sd));
			f.vy = -M.dashEndSink * f.sf;
			if (f.sf >= f.sd) setState(f, ST.fall);
			break;
		case ST.slide:
			drag(f, halting(g, f.sf, f.sd));
			if (f.sf >= f.sd) {
				if (f.boost <= 0) touchDown(w, f);
				else toFree(f);
			}
			break;
		case ST.step: {
			const left = stepLeft(f);
			const v = stepSpeed(g, f.stepRun, f.stepKick);
			if (f.stepRun >= T.distance * g.stride) spend(f, B$1.cruisePerFrame);
			f.stepRun += v;
			f.vx = f.dirX * v * stride(f);
			f.vz = f.dirZ * v * stride(f);
			f.vy = 0;
			if (f.cut > 0) {
				f.cut--;
				cutHoming(w, f);
			}
			if (left <= v * 1.5) {
				if (f.grounded && f.boost > 0) toFree(f);
				else if (f.grounded) {
					f.vy = T.emptyLift;
					f.grounded = 0;
					setState(f, ST.fall);
				} else setState(f, ST.stepEnd, T.end);
			}
			break;
		}
		case ST.stepEnd:
			drag(f, 1 - T.endLoss / g.ride);
			f.vy = -T.sink * f.sf;
			if (f.sf >= f.sd) setState(f, ST.fall);
			break;
		case ST.land:
			drag(f, 1 - I.lose.land);
			f.vy = 0;
			if (f.sf >= f.sd) {
				f.boost = SYSTEM.boostMax;
				f.airborneOver = 0;
				setState(f, ST.ground);
			}
			break;
		case ST.guard:
			drag(f, D$1.guard);
			f.vy *= S.guard;
			if (f.sf < f.sd - R$1.guardEnd && f.sf >= f.sd - R$1.guardEnd - 1 && i.y > 0 && f.boost > 0 && f.guardDrain < B$1.guardHoldMax) {
				f.sd++;
				f.guardDrain += B$1.guardDrain;
				spend(f, B$1.guardDrain);
			}
			if (f.sf >= f.sd) toFree(f);
			break;
		case ST.guardHit:
			drag(f, D$1.guardHit);
			f.vy = 0;
			if (f.sf >= f.sd) toFree(f);
			break;
		case ST.recoil:
		case ST.burst:
			drag(f, D$1.recoil);
			f.vy *= S.recoil;
			if (f.sf >= f.sd) toFree(f);
			break;
		case ST.stagger:
			flail(f);
			if (f.sf >= f.sd) {
				f.boost = Math.max(f.boost, B$1.staggerFloor);
				toFree(f);
			}
			break;
		case ST.stun:
			flail(f);
			if (f.sf >= f.sd) {
				f.boost = Math.max(f.boost, B$1.staggerFloor);
				toFree(f);
			}
			break;
		case ST.knock:
			flail(f);
			if (f.rouse > 0 && rouseIn(f) === 0) recover(w, f);
			break;
		case ST.ukemi: {
			const q = f.ukemi >= UKEMI.slide ? R$1.ukemi.slide : R$1.ukemi.leap;
			drag(f, q.drag);
			f.vy = f.grounded ? 0 : f.vy - q.gravity;
			regard(w, f);
			if (f.sf >= f.sd) setState(f, f.grounded ? ST.land : ST.fall, f.grounded ? landingFrames(f) : 0);
			break;
		}
		case ST.down: {
			drag(f, D$1.down);
			f.vy = 0;
			const pop = steered || f.rouse > 0;
			if (f.sf >= R$1.downMin && (pop || f.sf >= R$1.downMax)) {
				setState(f, ST.getUp, pop ? R$1.popUp.frames : R$1.getUp);
				f.rainbow = pop ? 1 : 0;
				f.rouse = 0;
				f.dirX = lx;
				f.dirZ = lz;
				f.inv = f.sd + R$1.wakeInvincible;
				f.yellow = 0;
				noCmd(f);
			}
			break;
		}
		case ST.getUp: {
			const q = R$1.popUp;
			f.yellow = 0;
			if (f.rainbow) regard(w, f);
			if (f.rainbow && f.sf === q.from) {
				f.vx = f.dirX * q.speed;
				f.vz = f.dirZ * q.speed;
				f.vy = q.lift;
				f.grounded = 0;
				emit(w, "jump", f, 3);
			} else if (f.grounded) {
				f.vx = 0;
				f.vz = 0;
				f.vy = 0;
			} else f.vy -= climbOf(m, f.mode).gravity;
			if (f.sf >= f.sd) {
				stand(w, f);
				setState(f, f.grounded ? ST.ground : ST.fall);
			}
			break;
		}
		case ST.enter: f.vy = Math.max(M.enter.terminal, f.vy - M.enter.gravity);
	}
}
const mashesBurst = (w, f) => f.input.cmd === CMD.burst && w.haltBy === f.slot && w.halt > SYSTEM.ex.halt - SYSTEM.ex.superMash;
function heed(w, f) {
	const i = f.input;
	if (f.st === ST.dead) return;
	if (i.searchHit) {
		f.target = pickTarget(w, f, f.target);
		emit(w, "search", f, 0, "", f.target);
	}
	if (i.orderHit) {
		f.order = i.y > 0 ? ORDER.forward : i.y < 0 ? ORDER.back : i.x !== 0 ? ORDER.free : ORDER.focus;
		emit(w, "order", f, f.order);
	}
	if (i.jumpEdge && isReacting(f)) f.rouse = SYSTEM.input.ukemiBuffer;
	if (mashesBurst(w, f)) noCmd(f);
}
function stepFighter(w, f, hits) {
	const i = f.input;
	if (f.st === ST.dead) return false;
	heed(w, f);
	const t = w.fighters.find((o) => o.slot === f.target);
	if (t && !alive(t)) {
		f.targetHold++;
		if (f.targetHold > SYSTEM.input.retargetDelay) {
			const next = pickTarget(w, f, f.target);
			if (next !== f.target) f.target = next;
			f.targetHold = 0;
		}
	} else f.targetHold = 0;
	reloadAll(w, f);
	if (f.inv > 0) f.inv--;
	if (f.guardCool > 0) f.guardCool--;
	if (f.guardBuff > 0) f.guardBuff--;
	if (f.slow > 0) f.slow--;
	if (f.st === ST.morph) f.fold = Math.min(V.foldFrames, f.fold + 1);
	else if (f.fold > 0) {
		if (f.fold === V.foldFrames) emit(w, "morph", f, 0);
		f.fold--;
	}
	if (f.modeLeft > 0 && --f.modeLeft === 0) {
		f.mode = 0;
		emit(w, "mode", f, 0);
	}
	if (f.burstLeft > 0) {
		f.burstLeft--;
		if (f.burstLeft === 0) emit(w, "burstEnd", f);
	}
	if (!isReacting(f)) {
		f.comboAge++;
		if (f.comboAge > SYSTEM.damage.resetFrames && (f.corr || f.downValue || f.taken)) {
			f.corr = 0;
			f.downValue = 0;
			f.taken = 0;
		}
		if (f.comboAge > R$1.flinchFrames) f.flinch = 0;
	}
	if (!isReacting(f)) f.rouse = 0;
	else if (f.rouse > 0 && !(i.btn & BTN.jump)) f.rouse--;
	if (f.stop > 0) {
		f.stop--;
		if (i.cmd === CMD.burst) command(w, f);
		return false;
	}
	if (f.boost <= 0 && !f.grounded && isFree(f)) f.airborneOver++;
	if (f.airborneOver < M.overheatPenalty) command(w, f);
	runNext(w, f);
	updateBody(w, f);
	if (f.stepRest > 0 && f.st !== ST.step) f.stepRest = !f.mk && !f.act && (f.st === ST.stepEnd || f.st === ST.ground || f.st === ST.fall) ? f.stepRest - 1 : 0;
	if (f.hop && ++f.hopAge === SYSTEM.input.hopSettled) emit(w, "jump", f, f.hop === HOP.low ? 2 : 1);
	if (f.mk) updateMelee(w, f, hits);
	else if (f.act) updateAction(w, f, hits);
	return true;
}
function travel(f) {
	f.x += f.vx + f.kickX;
	if (f.vy > 0 && f.y + f.vy > M.ceiling) f.vy = Math.max(0, M.ceiling - f.y);
	f.y += f.vy;
	f.z += f.vz + f.kickZ;
	f.kickX *= M.recoilKeep;
	f.kickZ *= M.recoilKeep;
}
const pooled = (w, f) => w.shots.some((s) => s.spec.kind === "pool" && !s.dead && s.team === f.team && len2(f.x - s.x, f.z - s.z) < s.spec.radius && Math.abs(f.y - s.y) < 1);
function skim(w, f) {
	const q = spec(f).skip;
	if (!q || !f.input.rest) return false;
	if (pooled(w, f)) drag(f, q.keep);
	else {
		if (f.skips <= 0) return false;
		f.skips--;
		const [lx, lz] = lever(w, f);
		const v = Math.max(q.push, len2(f.vx, f.vz) * q.keep);
		f.vx = lx * v;
		f.vz = lz * v;
	}
	f.vy = q.lift;
	actionsOf(spec(f)).forEach((a, k) => {
		if (a?.ammo?.mode === "land") f.ammo[k] = a.ammo.max;
	});
	emit(w, "skip", f, f.skips);
	return true;
}
function settle(w, f) {
	if (f.st === ST.dead) return;
	const floor = groundAt(w.stage, f.x, f.z, f.y - Math.min(0, f.vy));
	if (f.grounded) {
		if (f.y - floor > SYSTEM.body.stepUp) {
			f.grounded = 0;
			if (f.st === ST.slide) setState(f, ST.dashEnd, M.dashEnd);
			else if (f.st === ST.ground || f.st === ST.land) setState(f, ST.fall);
			else if (f.st === ST.act && f.act && emptied(f.act, f.af)) {
				endAction(f);
				setState(f, ST.fall);
			}
		} else f.y = floor;
		return;
	}
	if ((f.st === ST.morph || f.st === ST.dash && !spec(f).crawler) && f.y < floor + M.hover.height) {
		f.y = Math.min(floor + M.hover.height, f.y + M.hover.rise);
		if (f.y < floor) f.y = floor;
		return;
	}
	if (f.y > floor) return;
	f.y = floor;
	if (f.vy > 0) return;
	switch (f.st) {
		case ST.fall:
		case ST.dashEnd:
		case ST.stepEnd:
			if (f.act && f.actTurned) return;
			if (skim(w, f)) setState(f, ST.fall);
			else touchDown(w, f);
			break;
		case ST.ukemi:
			if (f.act && f.actTurned) return;
			if (f.ukemi < UKEMI.slide) return touchDown(w, f);
			f.vy = 0;
			f.grounded = 1;
			emit(w, "land", f, 0);
			break;
		case ST.act:
			if (f.act?.dive) {
				const { bounce } = f.act.dive;
				if (bounce) {
					f.vy = bounce;
					emit(w, "skip", f, f.skips);
				}
				if (bounce || skim(w, f)) {
					endAction(f);
					setState(f, ST.fall);
					return;
				}
				emit(w, "land", f, f.boost <= 0 ? 1 : 0);
			}
			f.grounded = 1;
			f.vy = 0;
			break;
		case ST.dash:
			f.grounded = 1;
			f.vy = 0;
			break;
		case ST.knock:
			if (f.hard === 2 && !f.yellow) {
				f.hard = 1;
				f.vy = R$1.bounce;
				emit(w, "down", f, 0);
				return;
			}
			f.vy = 0;
			f.grounded = 1;
			if (f.rouse > 0 && f.sf >= f.sd && !helpless(f)) {
				recover(w, f);
				emit(w, "land", f, 0);
				return;
			}
			emit(w, "down", f, len3(f.vx, 0, f.vz));
			setState(f, ST.down);
			break;
		case ST.enter:
			f.grounded = 1;
			f.boost = SYSTEM.boostMax;
			f.inv = R$1.wakeInvincible;
			emit(w, "land", f, 1);
			setState(f, ST.ground);
			break;
		case ST.rise: break;
		default:
			f.grounded = 1;
			f.vy = 0;
	}
}
// src/ai/combo.ts
const D = SYSTEM.damage;
const KILL_BONUS = 150;
const DOWN_BONUS = 25;
const INTERRUPTED_COST = 90;
const LOW_BOOST_COST = 40;
const MOVES_AHEAD = 3;
const hitstopOf = (s) => s.stop ?? SYSTEM.react.hitstop;
function swingHits(s, from = 0) {
	const n = s.reach > 0 ? s.hits ?? 1 : 0;
	return Array.from({ length: n }, (_, i) => {
		const q = i === n - 1 ? {
			...s,
			...s.end
		} : s;
		return {
			at: from + s.start + i * ((s.every ?? 0) + hitstopOf(s)),
			dmg: q.dmg,
			corr: q.corr,
			down: q.down,
			fells: q.fells
		};
	});
}
function countedHits(d, stage) {
	const s = isMelee(d) ? d.stages[stage] : d.blow;
	return s?.reach ? swingHits(s) : strokeOf(d, stage).blows;
}
function swingAndShotHits(s, from) {
	return [...swingHits(s, from), ...(s.spawns ?? []).filter((q) => q.shot.dmg > 0).map((q) => ({
		at: from + s.start + q.at + 2,
		dmg: q.shot.dmg,
		corr: q.shot.corr,
		down: q.shot.down,
		fells: q.shot.fells
	}))].toSorted((a, b) => a.at - b.at);
}
function meleeStroke(d, from, count) {
	const blows = [];
	let t = 0;
	let rest = 0;
	for (const s of d.stages.slice(from, from + count)) {
		blows.push(...swingAndShotHits(s, t));
		t += s.start + leaveOf(s) + hitstopOf(s) * (s.hits ?? 1);
		rest = d.noDash ? s.total - s.start - leaveOf(s) : 0;
	}
	return {
		blows,
		doneAt: t + rest,
		cannotCancel: d.noDash === true
	};
}
function shotHits({ at, shot }) {
	const { kind, life, child, shots = 1, delay = 0, every = 3 } = shot;
	const { dmg, corr, down, fells } = child ?? shot;
	const n = kind === "laser" ? Math.floor(life / every) : child ? shots : 1;
	return dmg > 0 ? Array.from({ length: n }, (_, i) => ({
		at: at + 2 + (child ? delay : 0) + i * every,
		dmg,
		corr,
		down,
		fells
	})) : [];
}
const felledByLast = (blows) => blows.map((b, i) => b.fells === "must" && i < blows.length - 1 ? {
	...b,
	fells: "never"
} : b);
function actionStroke(a) {
	const spawns = a.spawns ?? [];
	const blows = a.blow ? swingAndShotHits(a.blow, 0) : felledByLast(spawns.flatMap(shotHits).toSorted((p, q) => p.at - q.at));
	const lastShotAt = spawns.reduce((n, { at, shot }) => Math.max(n, shot.dmg > 0 ? at + 2 + (shot.kind === "laser" ? shot.life : 0) : 0), a.start);
	return {
		blows,
		doneAt: a.noDash ? a.total : (a.blow ? blows.reduce((n, b) => Math.max(n, b.at), a.start) : lastShotAt) + 2,
		cannotCancel: a.noDash === true
	};
}
const STROKES = /* @__PURE__ */ new Map();
function strokeOf(d, stage = 0) {
	const id = `${d.id}|${stage}`;
	const had = STROKES.get(id);
	if (had) return had;
	const s = isMelee(d) ? meleeStroke(d, stage, d.auto ? d.stages.length : 1) : actionStroke(d);
	STROKES.set(id, s);
	return s;
}
const lastStage = (d) => isMelee(d) ? d.auto ? d.stages.length - 1 : 0 : 0;
function afterHits(s, v, time) {
	let { corr, down, taken, hp, gain } = v;
	let at = v.at + s.doneAt;
	for (const b of s.blows) {
		if (down >= D.downLimit || hp <= 0) break;
		const chance = time / (time + v.at + b.at);
		let dmg = b.dmg * Math.max(D.floor, 1 - corr);
		const room = Math.max(0, D.bigThreshold - taken);
		if (dmg > room) dmg = room + (dmg - room) * D.bigRate;
		gain += Math.min(dmg, hp) * chance;
		hp -= dmg;
		taken += dmg;
		corr = Math.min(1 - D.floor, corr + b.corr);
		down = pile(down, b.down, b.fells);
		if (hp > 0 && down < D.downLimit) continue;
		gain += (hp > 0 ? DOWN_BONUS : KILL_BONUS) * chance;
		at = v.at + (s.cannotCancel ? s.doneAt : b.at + 2);
	}
	return {
		corr,
		down,
		taken,
		hp,
		gain,
		at
	};
}
const valueNow = (v, time, boost) => v.gain - INTERRUPTED_COST * (1 - time / (time + v.at)) - (boost < SYSTEM.boostMax * .12 ? LOW_BOOST_COST : 0);
const STEP_AND_SWING_BOOST = SYSTEM.boost.step + SYSTEM.boost.meleeSwing;
const EXTRA_FRAMES = {
	step: SYSTEM.input.chord + 10,
	turn: 2
};
const delayed = (s, by) => ({
	...s,
	blows: s.blows.map((b) => ({
		...b,
		at: b.at + by
	})),
	doneAt: s.doneAt + by
});
const FINISHERS = new Set([...CARDS.values()].filter(finishes).map((c) => `${c.machine}|${c.key}`));
function meleeTurnsFrom(machine, mode, key, stage) {
	if (key.startsWith("melee.") && meleeBy(machine, key.slice(6))) return turnsOf(machine, mode, key, stage);
	const root = FINISHERS.has(`${machine}|${key}`) ? key : trunk(key);
	const to = MACHINES[machine].routes.flatMap(([from, when, list, form]) => when === "hit" && (from === key || from === root) && (form === void 0 || form === mode) ? list : []);
	return [
		"n",
		"f",
		"s",
		"b"
	].filter((k) => key !== `melee.${k}` && (to.includes("melee") || to.includes(`melee.${k}`)));
}
function nextMovesFrom(machine, mode, burst, key, stage, boost) {
	const out = [];
	const name = key.startsWith("melee.") ? key.slice(6) : "";
	const d = name ? meleeBy(machine, name) : void 0;
	const more = d !== void 0 && stage + 1 < d.stages.length;
	if (d && more && !d.auto) out.push({
		key,
		stage: stage + 1,
		stroke: strokeOf(d, stage + 1),
		boost: boost - SYSTEM.boost.meleeSwing
	});
	for (const fork of forksOf(machine, key)) {
		if (fork.mode !== void 0 && fork.mode !== mode || fork.burst && !burst || d && !forkAt(d, fork, stage)) continue;
		out.push({
			key: fork.key,
			stage: lastStage(fork.to),
			stroke: strokeOf(fork.to),
			boost: boost - (isMelee(fork.to) ? SYSTEM.boost.meleeSwing : 0),
			fork
		});
	}
	for (const turn of meleeTurnsFrom(machine, mode, key, stage)) {
		const to = MACHINES[machine].melee[turn];
		if (isMelee(to)) out.push({
			key: `melee.${turn}`,
			stage: 0,
			stroke: delayed(strokeOf(to), EXTRA_FRAMES.turn),
			boost: boost - SYSTEM.boost.meleeSwing,
			turn
		});
	}
	if (d && boost > STEP_AND_SWING_BOOST) for (const turn of ["n", "f"]) out.push({
		key: `melee.${turn}`,
		stage: 0,
		stroke: delayed(strokeOf(meleeBy(machine, turn)), EXTRA_FRAMES.step),
		boost: boost - STEP_AND_SWING_BOOST,
		turn,
		step: true
	});
	return out;
}
function bestValue(machine, mode, burst, key, stage, v, time, boost, movesAhead = MOVES_AHEAD) {
	let best = valueNow(v, time, boost);
	if (!movesAhead || v.down >= D.downLimit || v.hp <= 0) return best;
	for (const next of nextMovesFrom(machine, mode, burst, key, stage, boost)) best = Math.max(best, bestValue(machine, mode, burst, next.key, next.stage, afterHits(next.stroke, v, time), time, next.boost, movesAhead - 1));
	return best;
}
// src/ai/book.ts
const BUTTONS = {
	main: BTN.shot,
	sub: BTN.sub,
	spShot: BTN.spShot,
	spMelee: BTN.spMelee,
	chargeShot: BTN.shot,
	chargeMelee: BTN.melee,
	super: BTN.burst,
	melee: BTN.melee
};
const INSTANT = 1e6;
const HOVER_HEIGHT = 20;
const AUTOFIRE_SHOTS = 6;
const ALL_AROUND_ARC = 3;
const STILL_BELOW_SPEED = .1;
const spreads = (s) => s.speed < STILL_BELOW_SPEED && s.grow !== void 0;
const widest = (s) => s.radius + (s.grow ?? 0) * s.life;
function travelOf(a, limp = false) {
	const skip = 4;
	const q = a.assist?.[0];
	if (q) {
		const lead = a.start + SYSTEM.assist.come;
		const first = q.spawns?.[0];
		if (first) return {
			framesToFire: lead + first.at,
			speed: first.shot.speed,
			startsAhead: skip
		};
		return q.blow ? {
			framesToFire: lead + q.blow.start,
			speed: q.speed,
			startsAhead: skip
		} : {
			framesToFire: lead,
			speed: INSTANT,
			startsAhead: skip
		};
	}
	if (a.dive) return {
		framesToFire: leapFrames(a, SYSTEM.melee.bladeTall, a.glide ? 0 : HOVER_HEIGHT),
		speed: INSTANT,
		startsAhead: skip
	};
	if (a.blow) return limp && a.glide?.toward === "enemy" ? {
		framesToFire: a.blow.start,
		speed: a.glide.speed,
		startsAhead: a.blow.reach + a.glide.speed * (a.blow.start - a.glide.from)
	} : {
		framesToFire: a.blow.start,
		speed: INSTANT,
		startsAhead: skip
	};
	const s = a.spawns?.[0];
	if (!s) return {
		framesToFire: a.start,
		speed: INSTANT,
		startsAhead: skip
	};
	if (s.over) return {
		framesToFire: s.at + (s.over - SYSTEM.body.center) / s.shot.speed,
		speed: INSTANT,
		startsAhead: skip
	};
	const { kind, phases, child, relay, seek = 0, delay = 0, speed, grow } = s.shot;
	if (kind === "lob") return {
		framesToFire: s.at + SYSTEM.shot.lobFrames,
		speed: INSTANT,
		startsAhead: skip
	};
	if (phases?.some((p) => p.seek)) return {
		framesToFire: s.at + (limp ? 0 : phases.at(-1).from),
		speed: phases.at(-1).speed,
		startsAhead: skip
	};
	if (kind === "drone" && child?.dmg && !relay) {
		const due = limp ? Math.min(delay, SYSTEM.shot.drone.limpDelay) : delay;
		return {
			framesToFire: s.at + due + seek / child.speed,
			speed: child.speed,
			startsAhead: seek + speed * due
		};
	}
	return {
		framesToFire: s.at,
		speed: Math.max(STILL_BELOW_SPEED, spreads(s.shot) ? grow : speed),
		startsAhead: skip
	};
}
function doneAtOf(a) {
	if (a.spawns?.[0]?.shot.kind === "laser") return a.total;
	if (a.dive) return a.dive.from + 1;
	if (a.barrier) return Math.min(a.total, a.barrier.to);
	const shots = (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
	return Math.max(shots, a.blow ? a.blow.start + a.blow.active : 0, a.glide ? a.glide.to : 0) + 1;
}
function powerOf(a) {
	const s = a.spawns ?? [];
	if (s[0]?.shot.kind === "laser") return s[0].shot.dmg * 5;
	if (a.loop) return s[0].shot.dmg * s.length * Math.min(a.loop.max ?? AUTOFIRE_SHOTS, AUTOFIRE_SHOTS) * .6;
	return Math.max(a.blow?.dmg ?? 0, a.assist?.[0]?.blow?.dmg ?? 0, s.reduce((n, q) => n + q.shot.dmg, 0) * (s.length > 2 ? .6 : 1));
}
const placedMovesTriggeredBy = (s) => [...s.relay ?? [], ...s.leave ? placedMovesTriggeredBy(s.leave) : []];
const TRIGGERS_PLACED = new Set([...CARDS.values()].flatMap((c) => isMelee(c.def) ? [] : (c.def.spawns ?? []).flatMap((s) => placedMovesTriggeredBy(s.shot))));
const doesNothingItself = (a) => !(a.spawns ?? a.blow ?? a.glide ?? a.dive ?? a.assist ?? a.mode ?? a.barrier);
const wornOf = ({ spawns }) => spawns?.find((s) => s.shot.cling === "owner")?.shot.kind;
const lobSpeedOf = ({ spawns }) => spawns?.[0]?.shot.kind === "lob" ? spawns[0].shot.speed * 2 : 0;
const passesOverWalls = (a) => a.spawns?.some((s) => s.over !== void 0 || s.shot.kind === "lob" || swarms(s.shot) || s.shot.kind === "drone") ?? false;
const staysOut = (a) => a.spawns?.some((s) => [
	"drone",
	"fog",
	"wall",
	"pool"
].includes(s.shot.kind)) || a.assist?.some((q) => q.style === "follow" || q.style === "guard") || false;
const escortRangeOf = ({ glide: g }) => g?.toward === "ally" ? (g.to - g.from) * g.speed : INSTANT;
const cancelsEarlyBy = (a) => !a.loop && gives(a) && doneAtOf(a) === firesAt(a) + 1 ? SYSTEM.input.firesAnywayWithin : 0;
const hitsAllAround = (a) => a.counter !== void 0 || a.barrier?.around === true || (a.blow?.arc ?? 0) >= ALL_AROUND_ARC || a.spawns?.some((s) => s.shot.speed < STILL_BELOW_SPEED) === true;
const armoredUntilHit = (a) => a.armor !== void 0 && a.armor.to >= travelOf(a).framesToFire;
const PLAYS = new Map([...CARDS.values()].flatMap((c) => {
	const { def } = c;
	if (isMelee(def) || c.weapon === "counter") return [];
	const next = new Set(MACHINES[c.machine].routes.filter(([from, when]) => when !== "never" && (from === c.key || from === trunk(c.key))).flatMap(([, , to]) => to));
	const links = [...CARDS.values()].filter((q) => q.machine === c.machine && ![
		"counter",
		"super",
		"branch"
	].includes(q.weapon) && (next.has(q.key) || q.weapon !== "melee" && next.has(q.weapon))).map((q) => q.id);
	if (next.has("melee")) links.push("melee");
	const drops = MACHINES[c.machine].modes.flatMap((_, mode) => c.mode < 0 || c.mode === mode ? fallsOf(c.machine, mode) : []).filter(([from]) => from.id === c.id).map(([, to]) => to.id);
	return [[c.id, {
		id: c.id,
		key: c.key,
		weapon: c.weapon,
		def,
		aim: def.use?.for ?? "punish",
		near: def.use?.at[0] ?? 0,
		far: def.use?.at[1] ?? 999,
		weight: def.use?.weight ?? 0,
		btn: BUTTONS[c.weapon === "branch" ? c.forks[0].press : c.weapon],
		lever: c.lever ?? c.forks[0]?.lever ?? (c.weapon === "melee" && !c.fly ? "back" : void 0),
		slot: c.slot,
		charged: c.weapon === "chargeShot" || c.weapon === "chargeMelee",
		...travelOf(def),
		atHelplessFoe: travelOf(def, true),
		doneAt: doneAtOf(def),
		power: powerOf(def),
		fallCancels: [...new Set(drops)],
		cancelsInto: links,
		passesOverWalls: passesOverWalls(def),
		staysOut: staysOut(def),
		gunArc: def.spawns?.[0]?.nose ?? Math.PI,
		triggersPlaced: TRIGGERS_PLACED.has(c.id),
		recallsPlaced: TRIGGERS_PLACED.has(c.id) && (def.use?.for === "setup" || def.use?.for === "power") && !powerOf(def),
		wornAs: wornOf(def),
		tows: def.spawns?.some((s) => s.shot.rope) === true,
		onlyTriggersPlaced: TRIGGERS_PLACED.has(c.id) && doesNothingItself(def),
		lobSpeed: lobSpeedOf(def),
		hitsAllAround: hitsAllAround(def),
		armoredUntilHit: armoredUntilHit(def),
		escortRange: escortRangeOf(def),
		cancelsEarlyBy: cancelsEarlyBy(def)
	}]];
}));
const isListed = (c) => ![
	"counter",
	"super",
	"branch"
].includes(c.weapon) && PLAYS.has(c.id);
const BOOK = MACHINES.map((m, machine) => m.modes.map((_, mode) => [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && isListed(c) && (c.mode < 0 || c.mode === mode)).map((c) => PLAYS.get(c.id))));
const FLYING_BOOK = MACHINES.map((_, machine) => [...CARDS.values()].filter((c) => c.machine === machine && c.fly && isListed(c)).map((c) => PLAYS.get(c.id)));
const LEVER = {
	n: [0, 0],
	f: [0, 1],
	s: [1, 0],
	b: [0, -1],
	d: [0, 1]
};
const UNDISTURBED = 1e6;
const UNHURT = {
	corr: 0,
	down: 0,
	taken: 0,
	hp: UNDISTURBED,
	at: 0,
	gain: 0
};
const MELEE_STARTS = MACHINES.map((m, machine) => [...Object.entries(m.melee), ["fly", m.morph?.arms.melee]].flatMap(([key, d]) => {
	if (!d || !isMelee(d)) return [];
	const [x, y] = key === "fly" ? LEVER.n : LEVER[key];
	return [{
		key,
		x,
		y,
		def: d,
		power: bestValue(machine, 0, false, `melee.${key}`, 0, afterHits(strokeOf(d), UNHURT, UNDISTURBED), UNDISTURBED, SYSTEM.boostMax)
	}];
}));
// src/ai/eye.ts
const TURRET_SIGHT_FRAMES = 12;
const TURRET_HITS_SOON = 20;
const HELPLESS_STATES = /* @__PURE__ */ new Set([
	ST.land,
	ST.stagger,
	ST.stun,
	ST.recoil,
	ST.slide
]);
const LINGERS_AFTER_FIRING = 8;
const B = SYSTEM.boost;
function boostUsePerFrame(f) {
	switch (f.st) {
		case ST.dash: return f.sf === 1 ? dashCost(f) : f.sf > B.cruiseStart ? B.cruisePerFrame : 0;
		case ST.step: return f.sf === 1 ? B.step : 0;
		case ST.rise: return SYSTEM.boostMax / B.riseFrames;
		case ST.act: return f.mk ? B.meleeRushDrain : B.stopActionDrain;
		case ST.morph: return spec(f).morph.drain;
		case ST.ground:
		case ST.land:
		case ST.down:
		case ST.getUp:
		case ST.enter: return -SYSTEM.boostMax;
		default: return 0;
	}
}
function busyFor(f) {
	if (f.st !== ST.act) return f.sd - f.sf;
	if (!f.act) return 24;
	return (f.act.noDash ? f.act.total : Math.min(f.act.total, (PLAYS.get(f.act.id)?.doneAt ?? f.act.total) + LINGERS_AFTER_FIRING)) - f.af;
}
const framesToReach = (a, b, near, speed) => Math.max(0, len2(a.x - b.x, a.z - b.z) - near) / speed;
function swingTimingOf(w, f) {
	const t = bySlot(w, aimedAt(f));
	const d = meleeOf(f);
	if (d) {
		const s = d.stages[f.mStage];
		const due = f.mPhase === 0 ? arrival(d, t ? len2(t.x - f.x, t.z - f.z) : d.stretch, 1, f.mPace) - Math.min(f.af, d.brace ?? 0) : s.start - f.af;
		return {
			hitsIn: due,
			endsIn: due + (s.spawns ? leaveOf(s) : s.active),
			radius: s.path && f.mPhase ? SYSTEM.melee.path.trackWithin : s.reach
		};
	}
	const b = f.act?.blow;
	return b ? {
		hitsIn: b.start - f.af,
		endsIn: b.start + b.active - f.af,
		radius: b.reach
	} : {
		hitsIn: 0,
		endsIn: f.act.total - f.af,
		radius: 0
	};
}
function assistSwingTimingOf(w, q) {
	const t = bySlot(w, q.target);
	const b = q.spec.blow;
	const due = q.phase === DUTY.blow ? b.start - q.af : (t ? framesToReach(t, q, q.spec.approach, q.spec.speed) : q.spec.stay) + b.start + (q.phase === DUTY.open ? q.spec.opens - q.af : 0);
	return {
		hitsIn: due,
		endsIn: due + b.active,
		radius: b.reach
	};
}
function lungeOf({ spec: { phases }, age, track, vx, vy, vz }) {
	const v = len3(vx, vy, vz);
	const next = phases?.find((p) => p.from > age && p.speed > v * 2) ?? phases?.findLast((p) => p.from <= age && p.speed > v * 1.1);
	return track && next ? {
		lungesIn: Math.max(0, next.from - age),
		lungeSpeed: next.speed
	} : {
		lungesIn: 0,
		lungeSpeed: 0
	};
}
function turretVolley({ child, relay, delay = 0, every = 40, shots = 1 }, age) {
	const fired = age < delay ? 0 : Math.floor((age - delay) / every) + 1;
	return child?.dmg && !relay && fired < shots ? {
		hitsIn: delay + fired * every - age,
		endsIn: delay + (shots - 1) * every - age,
		radius: child.speed * TURRET_SIGHT_FRAMES
	} : void 0;
}
function threatOfShot(s) {
	const { kind: k, wary, delay = 0 } = s.spec;
	const flat = {
		id: s.id,
		by: s.owner,
		source: s.source,
		target: s.target,
		x: s.x,
		y: s.y,
		z: s.z,
		vx: s.vx,
		vy: s.vy,
		vz: s.vz,
		hitsIn: 0,
		since: 0
	};
	if (wary) return {
		...flat,
		kind: "trap",
		target: -1,
		radius: wary,
		homing: 0,
		lungesIn: 0,
		lungeSpeed: 0,
		hitsIn: Math.max(0, delay - s.age),
		endsIn: 0
	};
	if (k === "drone") return {
		...flat,
		kind: "turret",
		homing: 0,
		lungesIn: 0,
		lungeSpeed: 0,
		...turretVolley(s.spec, s.age)
	};
	return spreads(s.spec) ? {
		...flat,
		kind: "pulse",
		radius: widest(s.spec),
		homing: 0,
		lungesIn: 0,
		lungeSpeed: 0,
		endsIn: s.spec.life - s.age
	} : {
		...flat,
		kind: k === "mine" || k === "shot" && !s.spec.speed ? "mine" : k === "laser" ? "beam" : "shot",
		radius: reachOf(s),
		homing: s.track ? homeOf(s) : 0,
		...lungeOf(s),
		endsIn: 0
	};
}
const foeBeingCutBy = (f) => usesSuper(f) || f.mHits + f.mStage > 0 && (f.mk !== "" || f.act?.weapon === "melee") ? f.mark : -1;
const mateOf = (f) => ({
	slot: f.slot,
	machine: f.machine,
	x: f.x,
	y: f.y,
	z: f.z,
	st: f.st,
	grounded: f.grounded,
	yellow: f.yellow,
	boost: f.boost,
	hp: f.hp,
	target: f.target,
	order: f.order,
	cutting: foeBeingCutBy(f)
});
function turnsByLever({ st, act, input }) {
	if (st === ST.morph) return true;
	if (act) return false;
	if (st === ST.dash || (st === ST.ground || st === ST.rise) && (input.x !== 0 || input.y !== 0)) return true;
	return st <= ST.land || st === ST.slide ? void 0 : false;
}
function ownOf(w, me) {
	const shots = w.shots.filter((s) => s.owner === me.slot && !s.dead);
	const beam = shots.find((s) => s.spec.bend);
	return {
		gauge: w.gauge[me.team],
		burstGauge: me.ex,
		redLock: me.mark >= 0 ? me.red === 1 : lockState(w, me).red,
		yaw: me.yaw,
		turnsByLever: turnsByLever(me),
		shotsOut: shots.map((s) => s.source),
		placedShots: shots.flatMap((s) => s.hits < (s.spec.shots ?? 1) ? (s.spec.relay ?? []).map((id) => ({
			id,
			dmg: s.spec.child.dmg
		})) : []),
		assistOut: w.assists.some((q) => q.owner === me.slot && q.state !== "go"),
		beam: beam && {
			x: beam.x - me.x,
			z: beam.z - me.z,
			yaw: atan2(beam.vx, beam.vz),
			turn: me.input.x * beam.spec.bend
		}
	};
}
function look(w, me) {
	const foes = [];
	const threats = [];
	const mate = allyOf(w, me);
	for (const f of w.fighters) {
		if (f.team === me.team) continue;
		const move = meleeOf(f)?.id ?? f.act?.id ?? "";
		const swinging = f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee");
		const angle = facingError(f, me.x, me.z);
		const isShielded = shielded(f, angle);
		foes.push({
			slot: f.slot,
			machine: f.machine,
			x: f.x,
			y: f.y,
			z: f.z,
			vx: f.vx,
			vy: f.vy,
			vz: f.vz,
			st: f.st,
			sf: f.sf,
			move,
			busyFor: busyFor(f),
			swinging: swinging ? 1 : 0,
			untouchable: f.st === ST.dead || f.st === ST.enter || f.yellow || f.inv > 0 || f.st === ST.getUp ? 1 : 0,
			hp: f.hp,
			wound: {
				corr: f.corr,
				down: f.downValue,
				taken: f.taken,
				hp: f.yellow ? 0 : f.hp,
				at: 0,
				gain: 0
			},
			target: aimedAt(f),
			lockRange: spec(f).lock,
			climb: climbOf(spec(f), f.mode),
			shielded: isShielded || walled(f, angle),
			counters: isShielded || braced(f),
			armored: armourOf(w, f) !== void 0,
			hidden: veiled(w, f, me.x, me.y, me.z),
			evadesFor: f.act?.evade?.to ?? 0,
			skims: f.skips > 0,
			boostUse: boostUsePerFrame(f) / SYSTEM.boostMax
		});
		if (swinging) threats.push({
			id: -1 - f.slot,
			by: f.slot,
			source: move,
			kind: "melee",
			target: aimedAt(f),
			x: f.x,
			y: f.y,
			z: f.z,
			vx: f.vx,
			vy: f.vy,
			vz: f.vz,
			homing: 0,
			lungesIn: 0,
			lungeSpeed: 0,
			since: 0,
			...swingTimingOf(w, f)
		});
	}
	for (const s of w.shots) {
		const k = s.spec.kind;
		if (s.team === me.team || k === "drone" && !s.spec.wary && !turretVolley(s.spec, s.age) || k === "wall" && !s.spec.dmg || k === "fog" || k === "pool") continue;
		threats.push(threatOfShot(s));
	}
	for (const q of w.assists) if (q.team !== me.team && q.spec.style === "rush" && q.state === "work") threats.push({
		id: q.id,
		by: q.owner,
		source: q.source,
		kind: "melee",
		target: q.target,
		x: q.x,
		y: q.y,
		z: q.z,
		vx: q.vx,
		vy: q.vy,
		vz: q.vz,
		homing: 0,
		lungesIn: 0,
		lungeSpeed: 0,
		since: 0,
		...assistSwingTimingOf(w, q)
	});
	return {
		foes,
		threats,
		mate: mate && mateOf(mate),
		foeGauge: w.gauge[1 - me.team],
		own: ownOf(w, me)
	};
}
function hpUntilGaugeIsGone(gauge, first, other) {
	const left = gauge - first.cost;
	if (left <= 0) return first.hp;
	const back = {
		...first,
		hp: Math.ceil(first.full * Math.min(1, left / first.cost))
	};
	return first.hp + Math.min(hpUntilGaugeIsGone(left, back, other), hpUntilGaugeIsGone(left, other, back));
}
function bestShareOfHits(gauge, a, b, shares) {
	let best = {
		most: -1,
		share: .5
	};
	for (const share of shares) {
		const first = a.hp / share <= b.hp / (1 - share);
		const [q, part, o] = first ? [
			a,
			share,
			b
		] : [
			b,
			1 - share,
			a
		];
		const taken = q.hp / part;
		const left = gauge - q.cost;
		let most = taken;
		if (left > 0) {
			const back = {
				...q,
				hp: Math.ceil(q.full * Math.min(1, left / q.cost))
			};
			const rest = {
				...o,
				hp: Math.max(1, o.hp - taken * (1 - part))
			};
			most += first ? bestShareOfHits(left, back, rest, shares).most : bestShareOfHits(left, rest, back, shares).most;
		}
		if (most > best.most + 1e-6) best = {
			most,
			share
		};
	}
	return best;
}
function landsIn(w, foe) {
	let y = foe.y - groundAt(w.stage, foe.x, foe.z, foe.y);
	let v = Math.min(0, foe.vy);
	let n = foe.st === ST.dashEnd || foe.st === ST.stepEnd || foe.st === ST.ukemi ? Math.max(0, foe.busyFor) : 0;
	while (y > 0 && n < 90) {
		v = Math.max(-foe.climb.sink, v - foe.climb.gravity);
		y += v;
		n++;
	}
	return n;
}
function openingOf(w, foe, me) {
	if (foe.untouchable) return null;
	if (HELPLESS_STATES.has(foe.st)) return foe.busyFor > 1 ? {
		from: 0,
		to: foe.busyFor,
		isLanding: false
	} : null;
	if (foe.st === ST.act) {
		if (foe.swinging && foe.target !== me) return {
			from: 0,
			to: Math.max(26, foe.busyFor),
			isLanding: false
		};
		return foe.busyFor > 6 ? {
			from: foe.evadesFor,
			to: foe.busyFor,
			isLanding: false
		} : null;
	}
	if (foe.st === ST.knock) return {
		from: 0,
		to: Math.max(18, foe.busyFor),
		isLanding: false
	};
	if (foe.st !== ST.fall && foe.st !== ST.dashEnd && foe.st !== ST.stepEnd && foe.st !== ST.ukemi) return null;
	if (foe.st !== ST.ukemi && (foe.vy > .1 || foe.skims)) return null;
	const at = landsIn(w, foe);
	return {
		from: at,
		to: at + SYSTEM.landing.base + 4,
		isLanding: true
	};
}
function closestPass(threat, me) {
	const cy = me.y + SYSTEM.body.center;
	if (threat.kind === "beam") {
		const l = Math.max(.01, len3(threat.vx, threat.vy, threat.vz));
		const along = ((me.x - threat.x) * threat.vx + (cy - threat.y) * threat.vy + (me.z - threat.z) * threat.vz) / l;
		const dx = threat.x + threat.vx / l * along - me.x;
		const dy = threat.y + threat.vy / l * along - cy;
		const dz = threat.z + threat.vz / l * along - me.z;
		return {
			at: along > 0 ? threat.hitsIn : -99,
			off: len3(dx, dy, dz) - threat.radius,
			dx,
			dz
		};
	}
	if (threat.lungeSpeed) return {
		at: threat.lungesIn + len3(me.x - threat.x, cy - threat.y, me.z - threat.z) / threat.lungeSpeed,
		off: -threat.radius,
		dx: 0,
		dz: 0
	};
	const v2 = threat.vx * threat.vx + threat.vy * threat.vy + threat.vz * threat.vz || 1;
	const at = ((me.x - threat.x) * threat.vx + (cy - threat.y) * threat.vy + (me.z - threat.z) * threat.vz) / v2;
	const dx = threat.x + threat.vx * at - me.x - me.vx * at;
	const dy = threat.y + threat.vy * at - cy - me.vy * at;
	const dz = threat.z + threat.vz * at - me.z - me.vz * at;
	const bend = .5 * Math.sqrt(v2) * threat.homing * at * at;
	return {
		at,
		off: Math.max(0, len3(dx, dy, dz) - bend) - threat.radius,
		dx,
		dz
	};
}
function isUnderFire(sight, slot, x, z, rush = true) {
	return sight.threats.some((threat) => {
		if (threat.kind === "pulse") return threat.endsIn > 0 && len2(x - threat.x, z - threat.z) < threat.radius;
		if (threat.target !== slot || threat.kind === "mine" || threat.kind === "melee" && !rush) return false;
		if (threat.kind === "beam" && threat.hitsIn > 0) return true;
		const dx = x - threat.x;
		const dz = z - threat.z;
		if (threat.kind === "turret") return threat.endsIn > 0 && threat.hitsIn < TURRET_HITS_SOON && len2(dx, dz) < threat.radius;
		if (threat.kind === "melee") return len2(dx, dz) < 70;
		return len2(dx, dz) < 120 && dx * threat.vx + dz * threat.vz > 0;
	});
}
const isWatched = (sight, me, from = 0) => sight.foes.some((foe) => {
	const d = len2(foe.x - me.x, foe.z - me.z);
	return foe.target === me.slot && !foe.untouchable && !HELPLESS_STATES.has(foe.st) && foe.st !== ST.knock && foe.st !== ST.down && d >= from && d < foe.lockRange;
});
const isClosingIn = (foe, me) => {
	const [dx, dz] = [me.x - foe.x, me.z - foe.z];
	return foe.vx * dx + foe.vz * dz > .7 * Math.max(1, len2(dx, dz));
};
// src/ai/notice.ts
const EXPECTED_SHOT_DELAY = {
	least: 2,
	more: 7
};
const AUTOFIRE_WAVE = 24;
const OVERLOOKED_SLOWER_BY = 2;
const SAME_TRAP_WITHIN = 12;
const FORGETS_BEYOND = 99;
const PLACED_KINDS = /* @__PURE__ */ new Set([
	"mine",
	"drone",
	"wall",
	"fog",
	"pool"
]);
function framesFromSpan([fast, usual, slow], u) {
	const v = 2 * u - 1;
	return v < 0 ? usual - (usual - fast) * v * v : usual + (slow - usual) * v * v * v;
}
function misjudgment(u) {
	const v = 2 * u - 1;
	return 2.2 * v * Math.abs(v);
}
const changedPose = (a, b) => a.st !== b.st || a.move !== b.move || a.sf < b.sf;
var Eyes = class Eyes {
	seed;
	recentViews = [];
	foesSeen = /* @__PURE__ */ new Map();
	shotsSpotted = /* @__PURE__ */ new Map();
	constructor(seed) {
		this.seed = seed;
	}
	clone() {
		const e = new Eyes(this.seed);
		e.recentViews = this.recentViews.slice();
		e.foesSeen = new Map(this.foesSeen);
		e.shotsSpotted = new Map(this.shotsSpotted);
		return e;
	}
	dice(a, b) {
		let h = Math.imul(this.seed ^ a, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
		h = Math.imul(h ^ h >>> 15, 739982445);
		h = Math.imul(h ^ h >>> 12, 695872825);
		return ((h ^ h >>> 15) >>> 0) / 4294967296;
	}
	noticeDelay(skill, u, pace) {
		return Math.round(Math.max(skill.noticesAfter[0], framesFromSpan(skill.noticesAfter, u) * pace));
	}
	trackPose(now, f, skill, pace) {
		const gaze = this.foesSeen.get(f.slot);
		const changed = !gaze || changedPose(f, gaze.actual);
		const actual = {
			...f,
			since: changed ? now : gaze.actual.since
		};
		if (!gaze) {
			this.foesSeen.set(f.slot, {
				actual,
				noticed: actual,
				pending: [],
				boostLeft: 1
			});
			return actual;
		}
		const pending = changed ? [...gaze.pending, [now + this.noticeDelay(skill, this.dice(now, f.slot), pace), actual]] : gaze.pending;
		const due = pending.findLastIndex(([at]) => at <= now);
		this.foesSeen.set(f.slot, {
			...gaze,
			actual,
			noticed: due < 0 ? gaze.noticed : pending[due][1],
			pending: due < 0 ? pending : pending.slice(due + 1)
		});
		return actual;
	}
	spotShot(now, threat, aimed, skill, strain) {
		if (this.shotsSpotted.has(threat.id)) return;
		const shooter = this.foesSeen.get(threat.by)?.actual;
		const slower = threat.by === aimed ? strain : strain * skill.othersNoticedSlowerBy * (this.dice(threat.id, 6) < skill.overlooksOthersShots ? OVERLOOKED_SLOWER_BY : 1);
		const expected = this.recentViews.at(-2)?.threats.some((o) => o.kind === "trap" && o.by === threat.by && o.source === threat.source && this.shotsSpotted.get(o.id).noticedAt <= now && len2(o.x - threat.x, o.z - threat.z) < SAME_TRAP_WITHIN) && this.dice(threat.id, 6) >= skill.overlooksOthersShots ? Math.round(EXPECTED_SHOT_DELAY.least + this.dice(threat.id, 5) * EXPECTED_SHOT_DELAY.more) : 1e400;
		const wave = shooter?.move === threat.source ? Math.floor(Math.max(0, now - shooter.since - (PLAYS.get(threat.source)?.def.spawns?.[0]?.at ?? 0)) / AUTOFIRE_WAVE) : 0;
		this.shotsSpotted.set(threat.id, {
			noticedAt: now + Math.min(expected, this.noticeDelay(skill, this.dice(threat.id, 5), slower)),
			since: shooter?.move === threat.source ? shooter.since + wave * AUTOFIRE_WAVE : now
		});
	}
	expectShot(me, foe, { dodgesFramesBeforeHit }) {
		const def = PLAYS.get(foe.move)?.def;
		const spawn = def?.spawns?.[0];
		if (!spawn) return void 0;
		const flat = {
			id: -9 - foe.slot,
			by: foe.slot,
			source: foe.move,
			target: me.slot,
			lungesIn: 0,
			lungeSpeed: 0
		};
		const volley = spawn.shot.kind === "drone" && foe.target === me.slot ? turretVolley(spawn.shot, foe.sf - spawn.at) : void 0;
		if (volley) return {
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
			since: foe.since
		};
		if (PLACED_KINDS.has(spawn.shot.kind) && !(spawn.shot.run && spawn.shot.dmg)) return void 0;
		if (spreads(spawn.shot)) {
			const past = spawn.at + spawn.shot.life - foe.sf;
			return past > 0 ? {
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
				hitsIn: spawn.at - foe.sf,
				endsIn: past,
				since: foe.since
			} : void 0;
		}
		if (foe.target !== me.slot) return void 0;
		const wave = def.loop ? Math.floor(Math.max(0, foe.sf - spawn.at) / AUTOFIRE_WAVE) : 0;
		const since = foe.since + wave * AUTOFIRE_WAVE;
		const flown = foe.sf - spawn.at - wave * AUTOFIRE_WAVE;
		const beam = spawn.shot.kind === "laser";
		const [earliest, latest] = dodgesFramesBeforeHit ? [-dodgesFramesBeforeHit, -1] : [EXPECTED_SHOT_DELAY.least + Math.floor(this.dice(since, foe.slot + 16) * EXPECTED_SHOT_DELAY.more), AUTOFIRE_WAVE];
		if (!beam && flown < earliest || flown > latest) return void 0;
		const [dx, dy, dz] = [
			me.x - foe.x,
			me.y - foe.y,
			me.z - foe.z
		];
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
			since
		};
	}
	hasNoticed(threat, v, now, ripe) {
		if (threat.id >= 0) return this.shotsSpotted.get(threat.id).noticedAt <= now;
		const { noticed } = this.foesSeen.get(threat.by);
		return noticed.swinging > 0 && (ripe || v.foes.some((f) => f.slot === threat.by && f.since === noticed.since));
	}
	feelOwn(old, now) {
		const { beam } = old;
		const turnsByLever = this.recentViews.findLast((v) => v.own.turnsByLever !== void 0)?.own.turnsByLever;
		const turned = this.recentViews.reduce((n, v, i) => n + (i ? v.own.beam?.turn ?? 0 : 0), 0);
		return {
			...old,
			yaw: turnsByLever ? now.yaw : old.yaw,
			shotsOut: [...old.shotsOut, ...now.shotsOut],
			placedShots: [...old.placedShots, ...now.placedShots],
			assistOut: old.assistOut || now.assistOut,
			beam: beam && {
				...beam,
				yaw: beam.yaw - turned
			}
		};
	}
	watch(w, me, skill, strain, now) {
		const aimed = aimedAt(me);
		const view = look(w, me);
		const { recentViews } = this;
		recentViews.push({
			...view,
			foes: view.foes.map((f) => this.trackPose(now, f, skill, f.slot === aimed ? strain : strain * skill.othersNoticedSlowerBy))
		});
		while (recentViews.length > skill.seesFramesAgo + 1) recentViews.shift();
		for (const threat of view.threats) if (threat.id >= 0) this.spotShot(now, threat, aimed, skill, strain);
		const old = recentViews[0];
		const lag = recentViews.length - 1;
		const foes = old.foes.map((f) => {
			const gaze = this.foesSeen.get(f.slot);
			const { noticed } = gaze;
			const isNoticedMove = f.since === noticed.since;
			const elapsed = now - noticed.since;
			const boostLeft = Math.min(1, Math.max(0, gaze.boostLeft - f.boostUse));
			this.foesSeen.set(f.slot, {
				...gaze,
				boostLeft
			});
			return {
				...f,
				x: f.x + f.vx * lag,
				y: f.y + f.vy * lag,
				z: f.z + f.vz * lag,
				st: noticed.st,
				sf: elapsed,
				move: noticed.move,
				since: noticed.since,
				busyFor: Math.round(noticed.busyFor * (1 + skill.misreadsTimingBy * strain * misjudgment(this.dice(noticed.since, f.slot + 8)))) - elapsed,
				swinging: noticed.swinging,
				shielded: isNoticedMove && f.shielded,
				counters: isNoticedMove && f.counters,
				evadesFor: Math.max(0, noticed.evadesFor - elapsed),
				boostLeft: .5 + (boostLeft - .5) * skill.avoidsWaste
			};
		});
		const threats = [];
		const counted = /* @__PURE__ */ new Set();
		recentViews.forEach((v, i) => {
			const gone = lag - i;
			for (const threat of v.threats) {
				if (counted.has(threat.id) || !this.hasNoticed(threat, v, now, gone >= skill.noticesAfter[0])) continue;
				counted.add(threat.id);
				threats.push({
					...threat,
					x: threat.x + threat.vx * gone,
					y: threat.y + threat.vy * gone,
					z: threat.z + threat.vz * gone,
					lungesIn: Math.max(0, threat.lungesIn - gone),
					hitsIn: threat.hitsIn - gone,
					endsIn: threat.endsIn - gone,
					since: threat.id < 0 ? this.foesSeen.get(threat.by).noticed.since : this.shotsSpotted.get(threat.id).since
				});
			}
		});
		for (const foe of foes) {
			const threat = this.expectShot(me, foe, skill);
			if (threat && !threats.some((o) => o.by === threat.by && o.source === threat.source && o.since === threat.since)) threats.push(threat);
		}
		if (this.shotsSpotted.size > FORGETS_BEYOND) {
			const inView = new Set(recentViews.flatMap((v) => v.threats.map((threat) => threat.id)));
			this.shotsSpotted = new Map([...this.shotsSpotted].filter(([id]) => inView.has(id)));
		}
		return {
			...old,
			framesLate: lag,
			foes,
			threats,
			own: this.feelOwn(old.own, view.own)
		};
	}
};
// src/ai/cpu.ts
const EXACT_LEVER = 1 << 20;
const RELEASE_SHOT = 1 << 21;
const RELEASE_MELEE = 1 << 22;
const ATTACK_BUTTONS = BTN.shot | BTN.melee | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;
const DIRECTIONS = [
	[1, 0],
	[-1, 0],
	[1, 1],
	[-1, 1],
	[0, 1],
	[1, -1],
	[-1, -1],
	[0, -1]
];
const STRAIGHT_DIRECTIONS = DIRECTIONS.filter(([x, y]) => !x || !y);
const padOf = (x, y, btn = 0) => packPad({
	x,
	y,
	btn
});
const isBehindCover = (w, me, foe) => segmentHit(w.stage, me.x, me.y + 12, me.z, foe.x, foe.y + SYSTEM.body.center, foe.z) >= 0;
const isInPlay = (f) => f.st !== ST.dead && f.st !== ST.enter;
const framesToHit = (play, { foe, distance, above }) => {
	const { lobFrames, lobFramesMin } = SYSTEM.shot;
	if (play.def.dive) return leapFrames(play.def, SYSTEM.melee.bladeTall, above);
	const { framesToFire, speed, startsAhead } = limp(foe) ? play.atHelplessFoe : play;
	return play.lobSpeed && limp(foe) ? framesToFire - lobFrames + Math.min(lobFrames, Math.max(lobFramesMin, distance / play.lobSpeed)) : framesToFire + Math.max(0, distance - startsAhead) / speed;
};
const powerRate = (dmg) => Math.min(1.8, Math.max(.6, dmg / 75));
const placedDamage = (play, { own }) => play.triggersPlaced ? own.placedShots.reduce((n, r) => r.id === play.id ? n + r.dmg : n, 0) : 0;
const lifeOf = (machine, hp) => ({
	cost: MACHINES[machine].cost,
	full: MACHINES[machine].hp,
	hp
});
const shoots = ({ def }) => (def.spawns?.[0]?.shot.dmg ?? 0) > 0;
const chargeShotOf = (me) => PLAYS.get(spec(me).actions.chargeShot.id);
const awaitsPress = ({ next, input }) => next !== 0 || input.cmd !== CMD.none && input.cmdAge <= SYSTEM.input.buffer;
const leapLandsOn = (play, me, scene) => {
	const { foe, opening } = scene;
	const { dive, blow } = play.def;
	const arrival = framesToHit(play, scene) * scene.misreading;
	if (opening ? arrival > opening.to : foe.st === ST.land) return false;
	if (limp(foe)) return true;
	const movesFor = opening?.isLanding ? Math.min(opening.from, arrival) : arrival;
	const [dx, dz] = [foe.x - me.x, foe.z - me.z];
	const l = Math.max(.01, len2(dx, dz));
	const ahead = (dive.gap ?? SYSTEM.dive.gap) + (foe.vx * dx + foe.vz * dz) / l * movesFor;
	const aside = Math.abs(foe.vx * dz - foe.vz * dx) / l * movesFor;
	return len2(ahead, aside) <= blow.reach && atan2(aside, ahead) <= blow.arc;
};
const hasMissed = ({ act, mHits, af, grounded }) => act?.blow !== void 0 && mHits === 0 && (act.dive ? grounded === 1 && af > act.dive.from + 1 : af >= act.blow.start + act.blow.active);
const repeat = (n, word) => Array.from({ length: n }, () => word);
const isStoppedByBarrier = (f, yaw, x, z, at) => {
	const b = f.act?.barrier;
	return b !== void 0 && f.af + at >= b.from && f.af + at <= b.to && (b.around === true || Math.abs(wrap(atan2(x - f.x, z - f.z) - yaw)) < SYSTEM.react.barrierArc);
};
function axesToward(me, foe) {
	const dx = foe ? foe.x - me.x : 0;
	const dz = foe ? foe.z - me.z : 0;
	const d = len2(dx, dz);
	const [fx, fz] = d > .5 ? [dx / d, dz / d] : [sin(me.yaw), cos(me.yaw)];
	return {
		forwardX: fx,
		forwardZ: fz,
		rightX: -fz,
		rightZ: fx
	};
}
function distanceFromPath(a, x, z, p) {
	const [ux, uz] = [x - a.x, z - a.z];
	const k = Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / Math.max(1, ux * ux + uz * uz));
	return k > 0 ? len2(a.x + ux * k - p.x, a.z + uz * k - p.z) : 1e400;
}
function hazardOf(threat, a, x, z, W) {
	if (threat.kind === "beam") return crossesBeam(threat, a, x, z, threat.radius + W.hazardMargin) ? W.crossesMineOrBeam : 0;
	if (threat.kind === "trap") return len2(threat.x - a.x, threat.z - a.z) >= threat.radius && distanceFromPath(a, x, z, threat) < threat.radius ? W.crossesTrap : 0;
	return threat.kind === "mine" && a.y - threat.y < threat.radius + W.hazardMargin && distanceFromPath(a, x, z, threat) < threat.radius + W.hazardMargin ? W.crossesMineOrBeam : 0;
}
function crossesBeam(threat, a, x, z, near) {
	const l = Math.max(.01, len2(threat.vx, threat.vz));
	const [ux, uz] = [threat.vx / l, threat.vz / l];
	if ((x - threat.x) * ux + (z - threat.z) * uz < 0) return false;
	const was = (a.x - threat.x) * uz - (a.z - threat.z) * ux;
	const now = (x - threat.x) * uz - (z - threat.z) * ux;
	return Math.abs(now) < near || was * now < 0;
}
const ownPoolIsOut = ({ own }) => own.shotsOut.some((id) => PLAYS.get(id)?.wornAs === "pool");
const attackKey = ({ by, source, since }) => `${by}.${source}.${since}`;
const isInFront = (me, { forwardX, forwardZ }, { x, z }, cos) => (x - me.x) * forwardX + (z - me.z) * forwardZ > len2(x - me.x, z - me.z) * cos;
var Cpu = class Cpu {
	slot;
	level;
	weights;
	eyes;
	mind;
	constructor(slot, level, seed, weights = weightsAt(level)) {
		this.slot = slot;
		this.level = level;
		this.weights = weights;
		const own = seed * 7919 + slot * 104729 + 17 >>> 0 || 1;
		this.eyes = new Eyes(own);
		this.mind = {
			seed: own,
			plannedPads: [],
			rolls: /* @__PURE__ */ new Map(),
			heldButtons: 0,
			autofireLeft: 0,
			chargeKeptFor: 0,
			nextAttackIn: 0,
			thinksIn: 0,
			dodgeCommittedFor: 0,
			looksAroundIn: 60,
			shareOfHits: .5,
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
			haltedFrames: 0
		};
	}
	clone() {
		const c = new Cpu(this.slot, this.level, 0, this.weights);
		c.eyes = this.eyes.clone();
		c.mind = {
			...this.mind,
			plannedPads: this.mind.plannedPads.slice(),
			rolls: new Map(this.mind.rolls)
		};
		return c;
	}
	think(w) {
		const me = bySlot(w, this.slot);
		if (!me) return NEUTRAL;
		const mind = this.mind;
		if (w.halt > 0) {
			mind.haltedFrames++;
			return packPad(me.input);
		}
		const here = {
			stage: w.stage,
			frame: w.frame - mind.haltedFrames
		};
		const seen = this.eyes.watch(w, me, this.skill, 1 + this.panic * this.weights.panic.noticesSlower, here.frame);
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
		return this.press(me, isReacting(me) ? this.actWhileHurt(here, me, seen) : this.fight(here, me, seen));
	}
	noteMyHits(w, me, seen, now) {
		const mind = this.mind;
		const foes = w.fighters.filter((f) => f.team !== me.team);
		const hurtFoes = me.mHits > mind.hitsSeen ? foes.filter((f, i) => f.hp < mind.foeHpsSeen[i]) : [];
		const victim = hurtFoes.find((f) => f.slot === aimedAt(me)) ?? hurtFoes[0];
		const def = meleeOf(me) ?? me.act;
		if (victim && def) {
			const blows = countedHits(def, me.mStage);
			const rate = downRate(me, isMelee(def) || def.blow !== void 0);
			const fresh = blows.slice(Math.min(mind.hitsSeen, blows.length - 1), me.mHits).map((b) => ({
				at: now,
				slot: victim.slot,
				blow: {
					...b,
					at: 0,
					down: b.down * rate
				}
			}));
			mind.myRecentHits = [...mind.myRecentHits, ...fresh].filter((q) => q.at > now - seen.framesLate);
			mind.foeWound = {
				...afterHits({
					blows: mind.myRecentHits.filter((q) => q.slot === victim.slot).map((q) => q.blow),
					doneAt: 0,
					cannotCancel: true
				}, seen.foes.find((foe) => foe.slot === victim.slot).wound, 1),
				at: 0,
				gain: 0
			};
		}
		mind.hitsSeen = me.mHits;
		mind.foeHpsSeen = foes.map((f) => f.hp);
		const justFelled = mind.foeWound !== null && (mind.foeWound.hp <= 0 || mind.foeWound.down >= SYSTEM.damage.downLimit) ? mind.myRecentHits.findLast((q) => q.at > now - seen.framesLate) : void 0;
		if (justFelled) seen.foes.find((foe) => foe.slot === justFelled.slot).untouchable = 1;
	}
	get skill() {
		return CPU.levels[this.level];
	}
	get panic() {
		return this.mind.panic * (1 - this.skill.playsForTeam * this.weights.panic.resistedByTeamPlay);
	}
	get tacticWeights() {
		return this.weights[this.mind.tactic];
	}
	dropPlans() {
		const mind = this.mind;
		mind.plannedPads.length = 0;
		mind.autofireLeft = 0;
		mind.followUp = "";
		mind.landingTrick = "";
		mind.isLanding = false;
		mind.driftLeft = 0;
	}
	random() {
		let x = this.mind.seed;
		x ^= x << 13;
		x >>>= 0;
		x ^= x >>> 17;
		x ^= x << 5;
		this.mind.seed = x >>> 0;
		return this.mind.seed / 4294967296;
	}
	rollOf(key) {
		const { rolls } = this.mind;
		const k = rolls.get(key);
		if (k !== void 0) return k;
		const v = this.random();
		rolls.set(key, v);
		if (rolls.size > 64) rolls.delete(rolls.keys().next().value);
		return v;
	}
	decides(key, p) {
		return this.rollOf(key) < p;
	}
	misreads(key) {
		return misjudgment(this.rollOf(key)) * this.skill.misreadsTimingBy * (1 + this.panic * this.weights.panic.misreadsMore);
	}
	pressFrames() {
		const [least, more] = this.skill.holdsButtonFor;
		return least + Math.floor(this.random() * (more + 1));
	}
	pickWeighted(list, u = this.random()) {
		let at = u * list.reduce((n, [, v]) => n + v, 0);
		for (const [q, v] of list) if ((at -= v) <= 0) return q;
	}
	press(me, word) {
		const mind = this.mind;
		const input = me.input;
		const pad = unpackPad(word & 0xfffff);
		const released = (word & RELEASE_SHOT ? BTN.shot : 0) | (word & RELEASE_MELEE ? BTN.melee : 0);
		if (mind.autofireLeft > 0) mind.autofireLeft--;
		pad.btn |= (mind.heldButtons | (mind.autofireLeft > 0 ? BTN.shot : 0)) & ~released;
		const turned = pad.x !== input.x || pad.y !== input.y;
		if (!(word & EXACT_LEVER) && turned && (pad.x || pad.y) && !(pad.btn & ~input.btn & ATTACK_BUTTONS)) {
			if (input.tapAge < SYSTEM.input.doubleTap && input.tapX === pad.x && input.tapY === pad.y || pad.x === 0 && pad.y === 1 && input.downAge < SYSTEM.input.guardWindow) {
				if (pad.x === 0) pad.x = mind.leverX || 1;
				else pad.y = pad.y === 0 ? 1 : 0;
			}
		}
		return packPad(pad);
	}
	leverPad(btn = 0) {
		return padOf(this.mind.leverX, this.mind.leverY, btn);
	}
	chordIsSettled(me) {
		const i = me.input;
		const n = SYSTEM.input.chord;
		return !(i.btn & BTN.shot && i.shotAge < n || i.btn & BTN.melee && i.meleeAge < n || i.btn & BTN.jump && i.jumpAge < n);
	}
	isCharged(me, btn) {
		const need = spec(me).charge;
		return btn === BTN.shot ? me.input.shotHold >= need.shot : me.input.meleeHold >= need.melee;
	}
	likingOf(play) {
		return this.weights.use?.[play.id] ?? play.weight;
	}
	hasAmmo(me, play) {
		return actionsOf(spec(me))[play.slot]?.ammo === void 0 || me.ammo[play.slot] >= 1;
	}
	recoveryLever(me, seen, key) {
		const W = this.weights.downed;
		if (this.decides(`${key} in place`, W.recoversInPlace)) return [0, 0];
		return [this.decides(`${key} side`, .5) ? 1 : -1, seen.foes.some((foe) => !foe.untouchable && len2(foe.x - me.x, foe.z - me.z) < W.foeWithin) ? -1 : 0];
	}
	actWhileHurt(w, me, seen) {
		const skill = this.skill;
		const W = this.weights.downed;
		const mind = this.mind;
		this.dropPlans();
		mind.tacticLeft = 0;
		mind.panic = Math.min(1, mind.panic + this.weights.panic.risesPerHurtFrame);
		if (me.st === ST.down) {
			if (mind.liesFor === 0) mind.liesFor = W.liesFor + Math.floor(this.random() * W.liesForSpread);
			return me.sf < mind.liesFor ? NEUTRAL : padOf(...this.recoveryLever(me, seen, `lying ${w.frame - me.sf}`), BTN.jump);
		}
		if (me.st === ST.getUp) return NEUTRAL;
		const key = `hurt ${w.frame - me.sf}`;
		if (me.burstLeft === 0 && seen.own.burstGauge >= BURSTS[me.burstType].escapeAt && me.sf === Math.round(framesFromSpan(skill.noticesAfter, this.rollOf(`burst out ${key}`))) && this.random() < skill.punishesOpenings * (me.hp < me.hpMax * W.weakBelowHp ? W.burstsOutWhenWeak : W.burstsOut)) return padOf(0, 0, BTN.burst);
		if (rouseIn(me) === 0 && this.decides(key, W.recovers * (1 + skill.avoidsWaste)) && this.random() < W.recoversEachFrame) return padOf(...this.recoveryLever(me, seen, key), BTN.jump);
		return NEUTRAL;
	}
	fight(w, me, seen) {
		const mind = this.mind;
		mind.liesFor = 0;
		const flying = me.st === ST.morph;
		const dodge = flying ? null : this.dodge(w, me, seen);
		if (dodge) {
			this.dropPlans();
			mind.plannedPads = dodge;
			mind.dodgeCommittedFor = this.weights.dodge.commitsFor;
		}
		if (mind.plannedPads.length) return mind.plannedPads.shift();
		const foe = seen.foes.find((f) => f.slot === aimedAt(me));
		if (!foe) return flying ? NEUTRAL : this.leverPad();
		this.holdCharge(me, len2(foe.x - me.x, foe.z - me.z));
		const switchTarget = this.chooseTarget(w, me, seen);
		if (switchTarget !== void 0) return switchTarget;
		const mateInTrouble = seen.mate !== void 0 && this.isInTrouble(seen, seen.mate);
		if (mind.tacticLeft === 0 || mateInTrouble && mind.tactic !== "helpMate" && this.decides(`help mate ${w.frame >> 6}`, this.skill.playsForTeam)) this.chooseTactic(me, foe, seen, mateInTrouble);
		const scene = this.readScene(w, me, foe, seen, mateInTrouble);
		if (foe.untouchable || foe.st === ST.down || !scene.redLock) mind.autofireLeft = 0;
		if (me.mk) return this.swing(w, me, scene, seen);
		if (me.st === ST.act && me.act) return this.endAction(w, me, scene, seen);
		return this.reloadMain(w, me) ?? this.attack(w, me, scene, seen) ?? (flying ? this.fly(w, me, scene, seen) : this.move(w, me, scene, seen));
	}
	reloadMain(w, me) {
		const main = BOOK[me.machine][me.mode].find((play) => play.weapon === "main");
		if (!main || me.loading || !unloaded(me, main.def) || !this.chordIsSettled(me) || !this.decides(`reload ${w.frame >> 4}`, this.skill.avoidsWaste)) return void 0;
		return !me.act || ammoSlot(me.act) === main.slot && emptied(me.act, me.af - this.mind.pauseAfterFiring) ? this.tapButton(me, this.mind.leverX, this.mind.leverY, BTN.shot) : void 0;
	}
	emptinessRefilledBy(me, key) {
		return actionsOf(spec(me)).reduce((n, a, k) => a?.ammo?.regain?.[key] ?? a?.ammo?.regain?.[trunk(key)] ? Math.max(n, 1 - me.ammo[k] / a.ammo.max) : n, 0);
	}
	isInTrouble(seen, f) {
		return isInPlay(f) && (f.st === ST.land || f.st >= ST.stagger && f.st <= ST.getUp || !f.grounded && f.boost < SYSTEM.boostMax * .2) && isUnderFire(seen, f.slot, f.x, f.z);
	}
	chooseTactic(me, foe, seen, mateInTrouble) {
		const skill = this.skill;
		const W = this.weights.tactic;
		const mind = this.mind;
		const order = seen.mate?.order ?? 0;
		const boostLead = (me.boost / SYSTEM.boostMax - foe.boostLeft) * skill.avoidsWaste;
		const whenWeak = me.hp < me.hpMax * W.weakBelowHp ? 1 + skill.playsForTeam : 1;
		const whenCrowded = seen.foes.filter((f) => f.target === me.slot && !f.untouchable).length > 1 ? 1 + W.fallBackWhenDoubleTeamed : 1;
		const boldness = (order === ORDER.forward ? 2 : order === ORDER.back ? .3 : 1) * (.4 + .6 * skill.aggression);
		mind.tactic = this.pickWeighted([
			["tradeShots", W.tradeShots],
			["waitForOpening", foe.untouchable ? 0 : W.waitForOpening * (1 + Math.max(0, boostLead) * W.perBoostLead)],
			["closeIn", foe.untouchable ? 0 : (W.closeIn + spec(me).character.style.melee * W.closeInWithMeleeStyle) * boldness * (1 + Math.max(0, boostLead) * W.perBoostLead) * (me.burstLeft > 0 ? W.closeInDuringBurst : 1)],
			["fallBack", W.fallBack * whenWeak * whenCrowded * (1 + Math.max(0, -boostLead) * W.fallBackPerBoostDeficit) * (me.burstLeft > 0 ? 0 : 1)],
			["helpMate", mateInTrouble ? W.helpMate * skill.playsForTeam : 0]
		]) ?? "tradeShots";
		mind.tacticLeft = W.lasts + Math.floor(this.random() * W.lastsSpread);
	}
	readScene(w, me, foe, seen, mateInTrouble) {
		const { mate } = seen;
		const order = mate?.order ?? 0;
		const [near, far] = spec(me).character.range;
		const W = this.weights.spacing;
		const { shareOfHits } = this.mind;
		const scale = (order === ORDER.forward ? W.orderedForward : order === ORDER.back ? W.orderedBack : 1) * (mate === void 0 || !isInPlay(mate) || me.burstLeft > 0 || shareOfHits === .5 ? 1 : shareOfHits < .5 ? 1 + W.backsOffWhenSparingHp * this.skill.playsForTeam : 1 - W.stepsUpWhenTakingHits * this.skill.playsForTeam) * this.tacticWeights.distance;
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
			mateInWay: mate !== void 0 && isInPlay(mate) && distanceFromPath(me, foe.x, foe.z, mate) < this.weights.shooting.clearOfMate && this.decides(`mate in way ${w.frame >> 5}`, this.skill.playsForTeam),
			underFire: isUnderFire(seen, me.slot, me.x, me.z),
			underGunfire: isUnderFire(seen, me.slot, me.x, me.z, false),
			foeIsClosing: isClosingIn(foe, me),
			chased: seen.foes.some((f) => f.target === me.slot && !f.untouchable && len2(f.x - me.x, f.z - me.z) < W.chasedWithin && isClosingIn(f, me)),
			watchedFromAfar: isWatched(seen, me, SYSTEM.fog.clear),
			watched: isWatched(seen, me),
			foeBehindCover: false,
			bearing: Math.abs(wrap(atan2(dx, dz) - seen.own.yaw)),
			foeIsPulsing: seen.threats.some((threat) => threat.kind === "pulse" && threat.by === foe.slot && threat.endsIn > 0)
		};
	}
	planStep(me, side, back, hold = Math.max(this.pressFrames(), this.weights.moving.holdStepFor)) {
		const mind = this.mind;
		const W = this.weights.moving;
		const [x, y] = stepShut(me, side, back) ? [side ? -side : mind.leverX || 1, 0] : [side, back];
		const p = padOf(x, y) | EXACT_LEVER;
		mind.cutStepAt = this.random() < W.rideWholeStep ? 1e400 : W.cutStepAfter + Math.floor(this.random() * W.cutStepAfterSpread);
		const same = me.input.x === x && me.input.y === y;
		return [
			...repeat(same ? this.pressFrames() : 0, NEUTRAL),
			...repeat(this.pressFrames(), p),
			...repeat(this.pressFrames(), NEUTRAL),
			...repeat(hold, p)
		];
	}
	dash(me) {
		const mind = this.mind;
		const input = me.input;
		const W = this.weights.moving;
		const chord = SYSTEM.input.chord;
		const release = Math.max(0, input.btn & BTN.shot ? chord - input.shotAge : 0, input.btn & BTN.melee ? chord - input.meleeAge : 0, input.btn & BTN.jump ? this.pressFrames() : 0);
		mind.headingLeft = W.dashFor + Math.floor((this.random() + this.random()) / 2 * W.dashForSpread);
		mind.driftLeft = 0;
		mind.dashesLeft--;
		mind.plannedPads = [
			...repeat(release, this.leverPad()),
			...repeat(this.pressFrames(), this.leverPad(BTN.jump)),
			...repeat(this.pressFrames(), this.leverPad()),
			...repeat(this.pressFrames(), this.leverPad(BTN.jump))
		];
		return mind.plannedPads.shift();
	}
	doubleTapFrames(me) {
		return me.input.jumpAge < SYSTEM.input.doubleTap ? 0 : 2 * this.skill.holdsButtonFor[0];
	}
	hopOutOfStep(me, brief) {
		const W = this.weights.moving;
		this.startDrift();
		this.mind.plannedPads = [...repeat(me.input.btn & BTN.jump ? this.pressFrames() : 0, this.leverPad()), ...repeat(brief ? this.pressFrames() : W.riseFor + Math.floor(this.random() * W.riseForSpread), this.leverPad(BTN.jump))];
		return this.mind.plannedPads.shift();
	}
	hop() {
		const W = this.weights.moving;
		this.startDrift();
		this.mind.plannedPads = [
			...repeat(2 + Math.floor(this.random() * W.coastBeforeHop), NEUTRAL),
			padOf(0, 0, BTN.jump),
			...repeat(W.riseFor + Math.floor(this.random() * W.riseForSpread), this.leverPad(BTN.jump))
		];
		return this.mind.plannedPads.shift();
	}
	coast() {
		this.startDrift();
		this.mind.plannedPads = repeat(4, NEUTRAL);
		return NEUTRAL;
	}
	startDrift() {
		const W = this.weights.moving;
		this.mind.driftLeft = Math.floor((W.driftFor + this.random() * W.driftForSpread) * this.tacticWeights.drifting);
	}
	sideAwayFrom(w, me, seen, dx, dz) {
		const mind = this.mind;
		const axes = axesToward(me, seen.foes.find((foe) => foe.slot === me.target));
		const sideways = dx * axes.rightX + dz * axes.rightZ;
		const x = Math.abs(sideways) <= 2.5 ? mind.leverX || (this.random() < .5 ? 1 : -1) : sideways > 0 ? -1 : 1;
		const edge = w.stage.half - 14;
		return Math.abs(me.x + axes.rightX * x * 38) > edge || Math.abs(me.z + axes.rightZ * x * 38) > edge ? -x : x;
	}
	stepAcross(w, me, seen, threat, key, choices = STRAIGHT_DIRECTIONS.filter(([x, y]) => !stepShut(me, x, y) && (x !== 0 || y < 0 || me.input.downAge >= SYSTEM.input.guardWindow))) {
		const mind = this.mind;
		const W = this.weights.dodge;
		const side = mind.leverX || (this.random() < .5 ? 1 : -1);
		if (this.decides(`habit ${key}`, this.skill.wavers * W.sameSideHabit)) return [side, 0];
		const axes = axesToward(me, seen.foes.find((foe) => foe.slot === aimedAt(me)));
		const untilStep = 3 * this.skill.holdsButtonFor[0];
		const [dx, dz] = [threat.x - me.x - me.vx * untilStep, threat.z - me.z - me.vz * untilStep];
		const [nx, nz] = threat.lungeSpeed || threat.kind === "melee" || threat.kind === "turret" ? [-dx, -dz] : [threat.vx, threat.vz];
		const l = Math.max(.01, len2(nx, nz));
		let best = -1e9;
		let chosen = [side, 0];
		for (const [x, y] of choices) {
			const q = W.stepLength / len2(x, y);
			const [ux, uz] = [(axes.forwardX * y + axes.rightX * x) * q, (axes.forwardZ * y + axes.rightZ * x) * q];
			const v = Math.min(W.stepLength, Math.abs((dx - ux) * nz - (dz - uz) * nx) / l) + this.safetyOf(w, me, seen, me.x + ux * 2, me.z + uz * 2) * W.mindsBadGround + (x === side ? 1 : 0) - (y ? 1 : 0);
			if (v <= best) continue;
			best = v;
			chosen = [x, y];
		}
		return chosen;
	}
	planGuard(frames) {
		return [...repeat(this.pressFrames(), padOf(0, -1) | EXACT_LEVER), ...repeat(Math.max(8, Math.round(frames)), padOf(0, 1) | EXACT_LEVER)];
	}
	dodge(w, me, seen) {
		if (this.mind.dodgeCommittedFor > 0 || fixed(me) || me.st === ST.step && me.sf < 8 || me.st === ST.land || me.st === ST.guard || me.st === ST.burst || me.st === ST.recoil) return null;
		const { dodgesFramesBeforeHit } = this.skill;
		const footing = {
			axes: axesToward(me, seen.foes.find((foe) => foe.slot === aimedAt(me))),
			free: me.st !== ST.act && !me.act,
			locked: me.st === ST.act && !me.mk && me.act?.weapon !== "melee" && !(me.burstLeft > 0 && BURSTS[me.burstType].shotStep) && !routeOpen(me, "step"),
			lastMoment: dodgesFramesBeforeHit && dodgesFramesBeforeHit + (this.isAboutToLand(w, me) ? landingFrames(me) : 0)
		};
		for (const threat of seen.threats) {
			const answer = this.answerTo(w, me, seen, threat, footing);
			if (answer) return answer === "cannotMove" ? null : answer;
		}
		return null;
	}
	answerTo(w, me, seen, threat, footing) {
		if (threat.kind === "mine") return this.steerOffMine(w, me, seen, threat);
		if (threat.kind === "pulse") return this.leavePulse(w, me, seen, threat, footing);
		if (threat.kind === "trap" || threat.target !== me.slot) return void 0;
		if (threat.kind === "turret") return this.dodgeTurret(w, me, seen, threat, footing);
		return threat.kind === "melee" ? this.answerMelee(w, me, seen, threat, footing) : this.dodgeShot(w, me, seen, threat, footing);
	}
	steerOffMine(w, me, seen, mine) {
		const [dx, dz] = [mine.x - me.x, mine.z - me.z];
		if (len2(dx, dz) >= this.weights.dodge.mineWithin || !this.decides(`mine ${mine.id}`, this.skill.dodges)) return;
		this.mind.leverX = this.sideAwayFrom(w, me, seen, dx, dz);
		this.mind.leverY = -1;
	}
	leavePulse(w, me, seen, pulse, { axes }) {
		const [dx, dz] = [me.x - pulse.x, me.z - pulse.z];
		const inside = pulse.radius + this.weights.dodge.pulseMargin - len3(dx, me.y + SYSTEM.body.center - pulse.y, dz);
		const leaving = me.st === ST.dash && dx * me.vx + dz * me.vz > .7 * len2(dx, dz) * len2(me.vx, me.vz);
		return inside > 0 && pulse.endsIn > 0 && !leaving && me.boost > dashCost(me) && this.decides(`dodge ${attackKey(pulse)}`, this.skill.dodges) ? this.dashOutOfPulse(w, me, seen, axes, pulse, inside) : void 0;
	}
	dodgeTurret(w, me, seen, turret, { locked }) {
		const skill = this.skill;
		const W = this.weights.dodge;
		const key = `${attackKey(turret)}.${Math.round(turret.endsIn - turret.hitsIn)}`;
		const tooFast = len2(me.vx, me.vz) > W.tooFastForTurret;
		if (turret.endsIn <= 0 || turret.hitsIn > W.stepBeforeTurret || turret.hitsIn < -2 || len2(turret.x - me.x, turret.z - me.z) > turret.radius || tooFast || !this.decides(`dodge ${key}`, skill.dodges)) return void 0;
		if (locked) return this.dashOutOfAction(w, me, seen, turret, key, skill.avoidsWaste * W.dashesOutOfShot);
		return me.boost < SYSTEM.boost.step && !me.grounded ? void 0 : this.planStep(me, ...this.stepAcross(w, me, seen, turret, key));
	}
	answerMelee(w, me, seen, melee, { axes, free, locked }) {
		const skill = this.skill;
		const W = this.weights.dodge;
		const wardingOff = me.st === ST.act && me.act !== null && PLAYS.get(me.act.id)?.aim === "ward" && me.af <= PLAYS.get(me.act.id).doneAt;
		if (braced(me) || wardingOff) return void 0;
		const key = `${melee.id}.${melee.since}`;
		const distance = len3(melee.x - me.x, melee.y - me.y, melee.z - me.z);
		if (distance > W.meleeWithin || melee.endsIn < 0 || !this.decides(`dodge melee ${key}`, W.dodgesMelee + skill.dodges * W.dodgesMeleePerSkill)) return void 0;
		const speed = Math.max(1.5, len3(melee.vx, melee.vy, melee.vz));
		if (distance - speed * Math.max(0, melee.hitsIn) > melee.radius + W.meleeReachMargin) return void 0;
		const inFront = isInFront(me, axes, melee, W.inFrontCos);
		if (free) {
			const leap = BOOK[me.machine][me.mode].find(({ def }) => def.dive && me.boost > (def.cost ?? 0) * 1.1);
			if (leap && melee.by === aimedAt(me) && melee.hitsIn >= W.leapsNoLaterThan && this.chordIsSettled(me) && this.decides(`leap over ${key}`, W.leapsOverMelee * skill.avoidsWaste)) return [this.perform(me, leap), ...this.mind.plannedPads];
			const beatsIt = ({ def, aim, near, far, armoredUntilHit, framesToFire }) => def.counter ? melee.hitsIn <= def.counter.to - 10 : aim === "ward" && near < 20 && (armoredUntilHit || melee.hitsIn >= framesToFire) && distance - speed * framesToFire <= far * .8;
			const counter = BOOK[me.machine][me.mode].find((play) => !play.charged && !play.def.evade && (inFront || play.hitsAllAround) && this.hasAmmo(me, play) && beatsIt(play));
			if (counter && this.decides(`counter ${key}`, W.countersMelee + skill.guards * W.countersMeleePerGuard)) return [this.perform(me, counter), ...this.mind.plannedPads];
		}
		if (melee.hitsIn > W.stepBeforeMelee + misjudgment(this.rollOf(`brace ${key}`)) * W.stepBeforeMeleeSpread) return void 0;
		if (free && inFront && melee.hitsIn <= W.guardBeforeMelee && this.guards(me, key, W.guardsMelee)) return this.planGuard(melee.hitsIn + 10);
		if (locked) return this.dashOutOfAction(w, me, seen, melee, key, skill.avoidsWaste * W.dashesOutOfMelee);
		return melee.by !== aimedAt(me) || this.decides(`sidestep ${key}`, W.sidestepsMelee) ? this.planStep(me, ...this.stepAcross(w, me, seen, melee, key)) : this.planStep(me, 0, -1);
	}
	dodgeShot(w, me, seen, shot, { axes, free, locked, lastMoment }) {
		const skill = this.skill;
		const W = this.weights.dodge;
		const mind = this.mind;
		const key = attackKey(shot);
		const pass = closestPass(shot, me);
		const early = this.rollOf(`early ${key}`);
		const beam = shot.kind === "beam";
		const stepsBefore = lastMoment === void 0 ? beam ? W.stepBeforeBeam + early * W.stepBeforeBeamSpread : W.stepBeforeShot + early * early * W.stepBeforeShotSpread : lastMoment + shot.radius * W.earlierPerShotRadius;
		if (pass.at < this.tooLateFor(shot) || pass.at > stepsBefore) return void 0;
		if (pass.off + this.misreads(`passes by ${key}`) * W.misjudgesPassBy > (beam ? W.beamPassesWithin : W.shotPassesWithin) || isStoppedByBarrier(me, seen.own.yaw, shot.x, shot.z, pass.at) || !this.decides(`dodge ${key}`, skill.dodges)) return void 0;
		if (this.chordIsSettled(me) && this.decides(`evasive move ${key}`, W.usesEvasiveMove)) {
			const evades = ({ def, framesToFire }) => def.evade !== void 0 || def.counter !== void 0 && spec(me).counterShot !== void 0 && pass.at > framesToFire;
			const move = BOOK[me.machine][me.mode].find((play) => evades(play) && this.hasAmmo(me, play) && me.boost > (play.def.cost ?? 0) * 1.2 && (free || routeOpen(me, play.key)));
			if (move) {
				[mind.leverX, mind.leverY] = this.stepAcross(w, me, seen, shot, key);
				return [this.perform(me, move), ...mind.plannedPads];
			}
		}
		if (locked) return this.dashOutOfAction(w, me, seen, shot, key, skill.dodgesFramesBeforeHit ? 1 : skill.avoidsWaste * W.dashesOutOfShot);
		if (me.boost >= SYSTEM.boost.step || me.grounded) return this.planStep(me, ...this.stepAcross(w, me, seen, shot, key));
		return free && pass.at > 0 && pass.off < W.guardShotWithin && isInFront(me, axes, shot, W.inFrontCos) && this.guards(me, key, W.guardsWithoutBoost) ? this.planGuard(14) : void 0;
	}
	guards(me, key, weight) {
		return me.guardCool === 0 && this.decides(`guard ${key}`, this.skill.guards * weight * (1 + this.emptinessRefilledBy(me, "block") * this.weights.dodge.moreToRefillAmmo));
	}
	dashOutOfAction(w, me, seen, threat, key, chance) {
		return me.boost > dashCost(me) && this.decides(`dash out ${key}`, chance) ? this.dashAcross(w, me, seen, threat, key) : "cannotMove";
	}
	isAboutToLand(w, me) {
		return !me.grounded && me.y + me.vy * (3 * this.skill.holdsButtonFor[0] + 1) <= groundAt(w.stage, me.x, me.z, me.y);
	}
	tooLateFor(threat) {
		return threat.kind === "beam" ? 0 : this.weights.dodge.tooLateWithin + 2 * this.skill.holdsButtonFor[0];
	}
	dashAcross(w, me, seen, threat, key) {
		[this.mind.leverX, this.mind.leverY] = this.stepAcross(w, me, seen, threat, key, DIRECTIONS);
		return [this.dash(me), ...this.mind.plannedPads];
	}
	dashOutOfPulse(w, me, seen, axes, threat, inside) {
		const mind = this.mind;
		const far = 46;
		let best = -1e9;
		for (const [x, y] of DIRECTIONS) {
			const l = len2(x, y);
			const nx = me.x + (axes.forwardX * y + axes.rightX * x) / l * far;
			const nz = me.z + (axes.forwardZ * y + axes.rightZ * x) / l * far;
			const v = len2(nx - threat.x, nz - threat.z) / this.weights.heading.unitsPerPointTooNear + this.safetyOf(w, me, seen, nx, nz);
			if (v <= best) continue;
			best = v;
			[mind.leverX, mind.leverY] = [x, y];
		}
		const first = this.dash(me);
		mind.headingLeft = Math.ceil(inside / legsOf(spec(me), me.mode).cruise) + this.pressFrames();
		return [first, ...mind.plannedPads];
	}
	safetyOf(w, me, seen, x, z) {
		const W = this.weights.heading;
		const edge = Math.max(Math.abs(x), Math.abs(z)) - (w.stage.half - 26);
		const wall = segmentHit(w.stage, me.x, me.y + 8, me.z, x, me.y + 8, z);
		return (edge > 0 ? -2 - edge / 8 : 0) - (wall >= 0 ? 2.4 * (1 - wall) : 0) - seen.threats.reduce((n, threat) => Math.max(n, hazardOf(threat, me, x, z, W)), 0);
	}
	holdCharge(me, d) {
		const mind = this.mind;
		mind.chargeKeptFor = this.isCharged(me, BTN.shot) || this.isCharged(me, BTN.melee) ? mind.chargeKeptFor + 1 : 0;
		const isMeleeStyle = spec(me).character.style.melee > .5;
		if (isMeleeStyle && d < 70 && !this.isCharged(me, BTN.melee)) mind.heldButtons &= ~BTN.melee;
		const buffered = SYSTEM.input.buffer + 2;
		if (!(me.st === ST.land ? me.sd - me.sf > buffered : me.st === ST.act && me.act !== null && me.act.total - me.af > buffered) || !this.chordIsSettled(me)) return;
		if (!(mind.heldButtons & BTN.melee) && !(isMeleeStyle && d < 110) && !routeOpen(me, "melee") && this.wantsCharge(me, "chargeMelee")) mind.heldButtons |= BTN.melee;
		else if (!(mind.heldButtons & BTN.shot) && !routeOpen(me, "main") && this.wantsCharge(me, "chargeShot")) mind.heldButtons |= BTN.shot;
	}
	wantsCharge(me, weapon) {
		const play = BOOK[me.machine][me.mode].find((p) => p.weapon === weapon);
		return play !== void 0 && this.mind.chargesAgainIn === 0 && this.hasAmmo(me, play);
	}
	chooseTarget(w, me, seen) {
		const mind = this.mind;
		if (mind.looksAroundIn > 0) return void 0;
		const W = this.weights.targeting;
		const { mate } = seen;
		mind.looksAroundIn = W.looksAroundEvery + Math.floor(this.random() * W.looksAroundEverySpread);
		if (mate && isInPlay(mate)) {
			const [a, b] = me.slot < mate.slot ? [me, mate] : [mate, me];
			const { leastShareOfHits } = this.weights.spacing;
			const { share } = bestShareOfHits(seen.own.gauge, lifeOf(a.machine, a.hp), lifeOf(b.machine, b.hp), [
				.5,
				leastShareOfHits,
				1 - leastShareOfHits
			]);
			mind.shareOfHits = a === me ? share : 1 - share;
		}
		if (seen.foes.length < 2) return void 0;
		const skill = this.skill;
		const current = seen.foes.find((foe) => foe.slot === me.target);
		const other = seen.foes.find((foe) => foe.slot !== me.target);
		const isGone = (foe) => foe.st === ST.dead || foe.st === ST.enter;
		if (!current || !other || isGone(other)) return void 0;
		const life = (foe) => lifeOf(foe.machine, foe.hp);
		const savedByCurrent = isGone(current) ? 0 : (hpUntilGaugeIsGone(seen.foeGauge, life(other), life(current)) - hpUntilGaugeIsGone(seen.foeGauge, life(current), life(other))) * W.perHpSavedToWin;
		const value = (foe) => {
			if (isGone(foe)) return -99;
			const distance = len2(foe.x - me.x, foe.z - me.z);
			let score = -distance / W.unitsPerPoint;
			if (foe.untouchable || foe.st === ST.down) score -= W.untouchablePenalty;
			else if (distance < spec(me).lock) {
				if (!foe.hidden) score += W.inRedLock;
				if (openingOf(w, foe, me.slot)) score += W.hasOpening * skill.punishesOpenings;
				if (foe.armored) score -= W.armoredPenalty * (1 - spec(me).character.style.melee);
			}
			if (foe.target === me.slot) score += W.aimsAtMe;
			if (foe.swinging && distance < 90) score += W.swinging;
			if (mate && isInPlay(mate)) {
				if (foe.slot === mate.cutting) score -= W.beingCutByMatePenalty * skill.playsForTeam;
				if (foe.slot === mate.target) score += mate.order === ORDER.focus ? 9 : W.mateAimsToo * skill.playsForTeam;
				if (mate.st >= ST.stagger && mate.st <= ST.knock && len2(foe.x - mate.x, foe.z - mate.z) < 50) score += W.attacksMate * skill.playsForTeam;
			}
			return score + (foe === current ? savedByCurrent : -savedByCurrent) * skill.playsForTeam;
		};
		if (value(other) <= value(current) + W.staysOnCurrent) return void 0;
		mind.tacticLeft = 0;
		mind.plannedPads = repeat(this.pressFrames(), this.leverPad(BTN.search));
		return mind.plannedPads.shift();
	}
	valueOf(w, me, play, scene, open, linked = false) {
		const v = scene.mateInWay && shoots(play) ? 0 : this.baseValueOf(w, me, play, scene, open, linked);
		if (v <= 0) return 0;
		const W = this.weights.shooting;
		return v * (placedDamage(play, scene) ? W.triggersPlaced : 1) * (!open && play.weapon === "main" && play.def.mode?.set === 0 ? W.mainThatEndsMode : 1);
	}
	baseValueOf(w, me, play, scene, open, linked) {
		const skill = this.skill;
		const W = this.weights.shooting;
		const mind = this.mind;
		const def = play.def;
		const weight = this.likingOf(play);
		if (weight <= 0 || def.evade || scene.bearing > play.gunArc + W.gunArcMargin || !this.hasAmmo(me, play) || scene.foeIsPulsing && (def.blow || def.dive || def.glide?.toward === "enemy")) return 0;
		if (play.charged ? !this.isCharged(me, play.btn) : play.weapon === "main" && this.isCharged(me, BTN.shot)) return 0;
		if (me.act && !linked && !routeOpen(me, play.key) && !burstOpen(me, play.weapon)) return 0;
		if (def.cost && me.boost < def.cost * 1.3) return 0;
		const inRange = scene.distance >= play.near && scene.distance <= play.far;
		const foeIsDown = scene.foe.untouchable === 1 || scene.foe.st === ST.down;
		const standsStill = def.move === "stop" && def.glide?.toward !== "lever";
		const placed = placedDamage(play, scene);
		if (play.staysOut && scene.own.shotsOut.includes(play.id) || play.onlyTriggersPlaced && !placed) return 0;
		if (def.assist && !def.join && scene.own.assistOut) return 0;
		if (def.move === "stop" && !play.fallCancels.length && !me.grounded && me.boost < this.boostReserve(me) * W.boostToSpare && this.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste)) return 0;
		if (play.aim === "cover" || play.aim === "aid") {
			if (!scene.mate || !isInPlay(scene.mate) || len2(scene.mate.x - me.x, scene.mate.z - me.z) > play.escortRange) return 0;
			if (play.aim === "cover") return scene.mateInTrouble ? weight * W.coverMate : 0;
			if (scene.underFire) return 0;
			if (def.tow) return scene.mate.st >= ST.stagger && scene.mate.st <= ST.knock && !scene.mate.yellow ? weight * 9 * skill.playsForTeam : 0;
			return scene.mate.boost < SYSTEM.boostMax * .45 && !scene.mate.grounded ? weight * 6 * skill.playsForTeam : 0;
		}
		const staysProtected = def.barrier !== void 0 || play.staysOut || linked && !me.mk;
		const falling = play.fallCancels.length > 0 && !me.grounded;
		const exposure = standsStill && scene.watched && !staysProtected ? Math.max(.05, 1 - (open ? W.standingStillPenaltyAtOpening : falling ? W.standingStillPenaltyWhenFallCancels : W.standingStillPenalty) * skill.avoidsWaste * Math.max(.6, play.doneAt / 30)) : 1;
		if (play.recallsPlaced && placed) return scene.underFire || foeIsDown || !scene.redLock ? 0 : W.recallPlaced * powerRate(placed) * (open ? W.anyAtOpening : 1);
		if (play.aim === "power") {
			const ammoIsLow = this.emptinessRefilledBy(me, play.key) > W.refillsBelowAmmo;
			if (scene.underFire || scene.distance < 40 || scene.watched && !ammoIsLow && this.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste)) return 0;
			if (def.mode?.toggle) return this.fittingMode(me, scene.distance) === me.mode && !ammoIsLow ? 0 : weight * 6;
			if (def.mode?.release && me.mode < def.mode.release - 1) return 0;
			if (def.mode && formAfter(def, me.mode) === me.mode) return 0;
			return scene.distance < scene.preferredFar * 2 ? weight * W.powerUp : 0;
		}
		if (play.aim === "flee") {
			if (def.mode?.toggle && this.fittingMode(me, scene.distance) !== me.mode) return weight * 4;
			return inRange && (scene.foeIsClosing || scene.underFire) && scene.distance < Math.max(30, scene.preferredNear) && !def.mode?.toggle ? weight * W.escapeMove : 0;
		}
		if (play.wornAs === "fog") return scene.watchedFromAfar && !scene.underFire ? weight * W.smokescreen : 0;
		if (play.wornAs === "pool") return me.st === ST.morph && me.boost < SYSTEM.boostMax * W.poolBelowBoost ? weight : 0;
		if (play.tows) return scene.chased && !scene.underFire ? weight * W.decoy : 0;
		if (play.aim === "setup") return !scene.underFire && (inRange || play.staysOut) && (foeIsDown || !open) && (scene.redLock || play.staysOut) ? weight * (foeIsDown ? W.placingWhileFoeIsDown : W.placing) * (scene.watched ? 1 - .6 * skill.avoidsWaste : 1) : 0;
		const greenShot = !scene.redLock && play.weapon === "main" && scene.distance >= play.near && scene.distance <= play.far * W.greenLockReach;
		if (foeIsDown || !greenShot && (!inRange || !scene.redLock) || scene.foeBehindCover && !play.passesOverWalls || this.leavesToMate(scene)) return 0;
		if (standsStill && scene.underFire && !staysProtected && !play.armoredUntilHit && this.decides(`stay mobile ${w.frame >> 5}`, skill.avoidsWaste)) return 0;
		if (def.dive && !leapLandsOn(play, me, scene) && this.decides(`leap at mark ${w.frame >> 5}`, skill.avoidsWaste)) return 0;
		const isMeleeHit = def.blow !== void 0 || def.assist?.[0]?.blow !== void 0;
		const armorHolds = scene.foe.armored && !isMeleeHit && !def.spawns?.[0]?.shot.unblockable;
		const whenStopped = (isMeleeHit ? scene.foe.counters : scene.foe.shielded && !play.passesOverWalls) ? W.intoShield : armorHolds ? play.weapon === "main" ? W.mainIntoArmor : W.intoShield : 1;
		const whenTurning = scene.bearing > SYSTEM.lock.sideArc && def.face === "arc" ? open ? .4 : .3 * (1 - skill.avoidsWaste) : 1;
		const arrival = (framesToHit(play, scene) + 1) * scene.misreading;
		const stopsAiming = Math.min(arrival, (steadiesAt(def) + 1) * scene.misreading);
		const fitsOpening = open !== null && stopsAiming >= open.from && arrival <= open.to - 2;
		const power = powerRate(play.power);
		if (play.aim === "ward") {
			if (staysProtected) return scene.underGunfire ? weight * W.shieldUnderFire : 0;
			return whenStopped * (fitsOpening ? weight * W.wardOffAtOpening * power : scene.foeIsClosing || scene.foe.swinging || scene.distance < scene.preferredNear * .8 ? weight * W.wardOff : 0);
		}
		if (open) return fitsOpening ? weight * (play.aim === "punish" ? W.punisherAtOpening : W.anyAtOpening) * power * whenTurning * exposure * whenStopped : 0;
		if (play.aim === "enter") return def.dive ? weight * whenStopped * (W.diveIn + spec(me).character.style.melee) : scene.distance > scene.preferredFar * .75 || def.assist ? weight * whenStopped : 0;
		if (play.aim === "punish") return play.charged && mind.chargeKeptFor > W.keepsChargeFor * skill.avoidsWaste ? weight * exposure : 0;
		const whenLastRound = play.weapon === "main" && def.ammo?.mode === "each" && def.ammo.max >= 4 && me.ammo[play.slot] <= 1 ? W.lastRound : 1;
		return weight * (greenShot ? W.mainInGreenLock : play.weapon === "main" ? W.main : !play.charged && this.isCharged(me, BTN.shot) ? W.othersWhileCharged : 1) * whenLastRound * whenTurning * exposure * whenStopped * (scene.foe.st === ST.dash || scene.foe.st === ST.morph ? 1 - W.dashingFoePenalty * skill.playsForTeam : 1);
	}
	fittingMode(me, d) {
		const [nearMain, farMain] = spec(me).actions.main;
		if (!nearMain?.use || !farMain?.use || me.modeLeft > 0) return me.mode;
		const middle = (nearMain.use.at[0] + nearMain.use.at[1] + farMain.use.at[0] + farMain.use.at[1]) / 4;
		return d > middle + 28 ? 1 : d < middle - 28 ? 0 : me.mode;
	}
	meleeChoices(me, scene, open) {
		const skill = this.skill;
		const bag = [];
		if (scene.underFire || scene.foeIsPulsing || scene.foe.untouchable || scene.foe.st === ST.down || this.leavesToMate(scene) || !scene.redLock || scene.foeBehindCover || Math.abs(scene.foe.y - me.y) > 24 || this.isCharged(me, BTN.melee) || me.act && !routeOpen(me, "melee") && !burstOpen(me, "melee")) return bag;
		const W = this.weights.melee;
		const order = scene.mate?.order ?? 0;
		const boldness = spec(me).character.style.melee * (order === ORDER.forward ? 1.5 : order === ORDER.back ? .3 : 1) * (me.burstLeft > 0 && me.burstType === 0 ? 1.8 : 1) * (.7 + skill.aggression * .3) * (1 + this.emptinessRefilledBy(me, "melee") * W.moreToRefillAmmo);
		const dashing = me.st === ST.dash || me.st === ST.dashEnd;
		const flying = me.st === ST.morph;
		if (flying && scene.bearing > this.weights.flying.meleeArc) return bag;
		for (const start of MELEE_STARTS[me.machine]) {
			if (flying !== (start.key === "fly")) continue;
			if (dashing ? start.key === "n" || start.key === "f" : start.key === "d") continue;
			const rate = rushRate(me);
			const { track, early, speed } = start.def;
			if (scene.distance > track * rate * (burstOf(me)?.chase ?? 1) * .92) continue;
			const due = arrival(start.def, scene.distance, rate, clamp(len2(me.vx, me.vz), early, speed)) * scene.misreading;
			const fitsOpening = open !== null && due <= open.to - 1 && due >= open.from;
			if (open && !fitsOpening) continue;
			bag.push([start, boldness * (fitsOpening ? W.atOpening : scene.watched ? scene.distance < 42 ? W.watchedAtCloseRange : W.watched : W.unwatched) * (scene.foe.counters ? W.intoCounter : 1) * (start.power / 200)]);
		}
		return bag;
	}
	tapButton(me, x, y, btn) {
		const lift = btn === BTN.shot ? RELEASE_SHOT : btn === BTN.melee ? RELEASE_MELEE : 0;
		this.mind.plannedPads = [...repeat(me.input.btn & btn ? this.pressFrames() : 0, padOf(x, y) | lift), ...repeat(this.pressFrames(), padOf(x, y, btn))];
		return this.mind.plannedPads.shift();
	}
	startMelee(me, c) {
		if (c.key === "fly") return this.tapButton(me, this.mind.leverX, this.mind.leverY, BTN.melee);
		return this.tapButton(me, c.x ? this.mind.leverX || 1 : 0, c.y, BTN.melee);
	}
	leverFor(play) {
		const mind = this.mind;
		const side = mind.leverX || (this.random() < .5 ? 1 : -1);
		if (play.lever) return play.lever === "side" ? [side, 0] : [0, play.lever === "fore" ? 1 : -1];
		const taken = (x, y) => play.def.lever?.[x ? "side" : y > 0 ? "fore" : "back"] !== void 0;
		return (play.def.glide?.toward === "lever" ? play.aim === "enter" ? [[side, 1], [0, 1]] : [[side, 0], [side, -1]] : [[mind.leverX, mind.leverY]]).find(([x, y]) => (x || y) && !taken(x, y)) ?? [0, 0];
	}
	perform(me, play) {
		const mind = this.mind;
		mind.pauseAfterFiring = Math.round(framesFromSpan(this.skill.pausesAfterFiring, this.random()));
		if (play.charged) {
			mind.heldButtons &= ~play.btn;
			mind.chargeKeptFor = 0;
			mind.chargesAgainIn = Math.round((this.weights.shooting.chargesAgainAfter + this.random() * this.weights.shooting.chargesAgainAfterSpread) / Math.max(.5, this.likingOf(play)) / (.4 + .6 * this.skill.avoidsWaste));
			return this.leverPad();
		}
		const [x, y] = this.leverFor(play);
		const word = this.tapButton(me, x, y, play.btn);
		mind.autofireLeft = this.autofireFrames(play.def);
		if (play.weapon === "main" && this.wantsCharge(me, "chargeShot")) mind.heldButtons |= BTN.shot;
		return word;
	}
	autofireFrames({ loop }) {
		const W = this.weights.tempo;
		if (!loop) return 0;
		return loop.max ? loop.to + (loop.max - 2) * (loop.to - loop.from) + 2 : W.autofiresFor + Math.floor(this.random() * W.autofiresForSpread);
	}
	leavesToMate({ foe, mate }) {
		return mate?.cutting === foe.slot && this.decides(`leave to mate ${foe.slot}.${foe.since}`, this.skill.playsForTeam);
	}
	noticedOpening(scene) {
		const { foe, opening } = scene;
		if (!opening || this.leavesToMate(scene)) return null;
		return this.decides(`notice opening ${foe.slot}.${foe.since}`, this.skill.punishesOpenings * this.tacticWeights.punishing * (opening.isLanding ? 1 - foe.boostLeft * this.weights.tempo.doubtsLandingWithBoostLeft : 1)) ? opening : null;
	}
	attack(w, me, scene, seen) {
		const skill = this.skill;
		const W = this.weights.tempo;
		const mind = this.mind;
		if (!this.chordIsSettled(me) || me.st === ST.burst) return void 0;
		const burst = this.burstOrSuper(me, scene, seen);
		if (burst !== void 0) return burst;
		if (me.st === ST.land) return this.cutsLandingShort(w, me, scene) ? this.fireCharge(me) : void 0;
		if (me.st === ST.step && me.sf < W.stepBeforeFiring) return void 0;
		const flying = me.st === ST.morph;
		if (mind.followUp && !flying) return this.doFollowUp(me, scene);
		const open = this.noticedOpening(scene);
		if (!open && (mind.nextAttackIn > 0 || mind.thinksIn > 0 || me.st === ST.dash && me.sf < W.dashBeforeFiring || me.loading > 0 && this.decides(`wait for reload ${w.frame >> 6}`, skill.avoidsWaste))) return void 0;
		mind.thinksIn = W.thinksEvery + Math.floor(this.random() * W.thinksEverySpread);
		scene.foeBehindCover = isBehindCover(w, me, scene.foe);
		const { shooting, melee } = this.tacticWeights;
		const bag = this.meleeChoices(me, scene, open).map(([c, v]) => [c, open ? v : v * melee]);
		for (const play of flying ? FLYING_BOOK[me.machine] : BOOK[me.machine][me.mode]) {
			const v = this.valueOf(w, me, play, scene, open) * (open ? 1 : shooting);
			if (v > 0) bag.push([play, v]);
		}
		if (!open && this.random() * W.hesitatesOverWeakChoices > bag.reduce((n, [, v]) => n + v, 0)) return void 0;
		const chosen = this.pickWeighted(bag);
		if (!chosen) return void 0;
		mind.nextAttackIn = Math.round((open ? W.nextAttackAfterOpening : flying ? this.weights.flying.nextAttackAfter : W.nextAttackAfter - W.nextAttackSoonerByAggression * skill.aggression) + this.random() * W.nextAttackAfterSpread + skill.wavers * 60);
		if (!("id" in chosen)) return this.startMelee(me, chosen);
		if (flying) mind.followUp = "";
		else this.planFollowUp(me, chosen, scene, open);
		return this.perform(me, chosen);
	}
	planFollowUp(me, play, scene, open) {
		const skill = this.skill;
		const mind = this.mind;
		mind.followUp = "";
		if (play.aim === "enter" && play.cancelsInto.includes("melee")) mind.followUp = "melee";
		else if (play.aim === "flee" && play.fallCancels.length) mind.followUp = play.fallCancels[0];
		else if (this.random() < (open ? this.weights.tempo.followsUpAtOpening : scene.watched ? this.weights.tempo.followsUpWhileWatched : this.weights.tempo.followsUp) * skill.avoidsWaste) {
			const bag = play.cancelsInto.flatMap((id) => {
				const next = PLAYS.get(id);
				if (!next) return id === "melee" && open ? [[id, spec(me).character.style.melee * 3]] : [];
				return !next.charged && this.hasAmmo(me, next) && (next.aim === "poke" || next.aim === "punish" || next.aim === "enter" && open) ? [[id, this.likingOf(next)]] : [];
			});
			mind.followUp = this.pickWeighted(bag) ?? "";
		}
	}
	doFollowUp(me, scene) {
		const mind = this.mind;
		if (mind.followUp === "melee") {
			const c = MELEE_STARTS[me.machine].find((q) => q.key === (scene.distance > 40 ? "f" : "n"));
			if (me.act && !routeOpen(me, "melee")) return void 0;
			mind.followUp = "";
			return scene.redLock && !scene.foe.untouchable && scene.distance < c.def.track * .9 && !this.isCharged(me, BTN.melee) ? this.startMelee(me, c) : void 0;
		}
		const play = PLAYS.get(mind.followUp);
		if (me.act && !routeOpen(me, play.key)) return void 0;
		mind.followUp = "";
		if (!this.hasAmmo(me, play) || scene.mateInWay && shoots(play) || !scene.redLock || scene.foe.untouchable || scene.foe.st === ST.down || scene.foe.st === ST.knock && framesToHit(play, scene) > scene.opening.to || scene.distance > play.far * 1.1 || play.weapon === "main" && this.isCharged(me, BTN.shot)) return void 0;
		return this.perform(me, play);
	}
	cutsLandingShort(w, me, scene) {
		if (!this.isCharged(me, BTN.shot) || !this.chargeShotCuts(me)) return false;
		const open = this.noticedOpening(scene);
		return scene.underFire || open !== null && this.valueOf(w, me, chargeShotOf(me), scene, open) > 0;
	}
	chargeShotCuts(me) {
		return cutOpen(me, spec(me).actions.chargeShot);
	}
	fireCharge(me) {
		return this.perform(me, chargeShotOf(me));
	}
	burstOrSuper(me, scene, seen) {
		const skill = this.skill;
		const mind = this.mind;
		if (me.st === ST.act || me.st === ST.land || me.st === ST.morph || !scene.redLock || scene.foe.untouchable) return void 0;
		if (me.burstLeft > 0) {
			if (me.superUsed) return void 0;
			return this.superPaysOff(me, scene, seen) && this.decides(`super ${me.burstLeft >> 6}`, skill.punishesOpenings) ? padOf(0, 0, BTN.burst) : void 0;
		}
		if (scene.own.burstGauge < 50 || mind.burstRetryIn > 0) return void 0;
		const W = this.weights.burst;
		const isWeak = me.hp < me.hpMax * W.lowBelowHp;
		const isLastLife = scene.own.gauge <= spec(me).cost;
		const savesForEscape = BURSTS[me.burstType].escapeAt < 100 && !(isWeak && isLastLife);
		const chance = scene.own.burstGauge >= 100 ? isWeak ? 1 : W.eachFrameWhenFull : savesForEscape || me.boost > SYSTEM.boostMax * W.halfOnlyBelowBoost ? 0 : W.eachFrameWhenHalf * skill.avoidsWaste;
		if (this.random() >= chance) return void 0;
		mind.burstRetryIn = 40;
		return padOf(0, 0, BTN.burst);
	}
	superStroke(me, scene) {
		const last = spec(me).actions.super;
		const stroke = strokeOf(last);
		return delayed(stroke, (isMelee(last) ? arrival(last, scene.distance, rushRate(me)) : framesToHit(PLAYS.get(last.id), scene)) - stroke.blows[0].at);
	}
	superPaysOff(me, scene, seen) {
		const { distance, foe, opening } = scene;
		const last = spec(me).actions.super;
		const play = PLAYS.get(last.id);
		if (this.leavesToMate(scene) || distance < (play?.near ?? 0) || distance > (isMelee(last) ? last.track : play.far)) return false;
		const stroke = this.superStroke(me, scene);
		const due = stroke.blows[0].at;
		if (!(limp(foe) ? isMelee(last) || due <= firesAt(last) + SYSTEM.react.superHold : opening !== null && due <= opening.to + 6) && (play?.aim !== "setup" || scene.underFire)) return false;
		const odds = opening?.isLanding ? 1 - foe.boostLeft * this.weights.tempo.doubtsLandingWithBoostLeft : 1;
		return afterHits(stroke, foe.wound, this.comboTime(me, seen)).gain * odds >= this.weights.burst.superWorth;
	}
	endAction(w, me, scene, seen) {
		const skill = this.skill;
		const mind = this.mind;
		const def = me.act;
		const play = PLAYS.get(def.id);
		const beam = def.spawns?.[0]?.shot.kind === "laser" ? def.spawns[0] : void 0;
		const beamMissed = beam !== void 0 && me.af > beam.at + scene.distance / beam.shot.speed + skill.noticesAfter[1] + (beam.shot.bend ? 26 : 10) && (scene.foe.untouchable > 0 || scene.foe.st < ST.stagger);
		const beamLever = beam?.shot.bend && me.af > beam.at ? this.beamLever(me, scene) : 0;
		const wait = def.counter && spec(me).counterShot ? scene.distance > this.weights.dodge.counterKickBeyond ? padOf(0, 1) : padOf(mind.leverX || 1, 0) : padOf(beamLever, 0);
		if (!play || def.noDash || def.loop && mind.autofireLeft > 0) return wait;
		if (!this.chordIsSettled(me) || awaitsPress(me)) return wait;
		if (def.blow && me.mHits > 0) {
			if (me.mHits < (def.blow.hits ?? 1) && me.af < def.blow.start + def.blow.active) return wait;
			const more = this.continueCombo(me, scene, seen);
			if (more !== void 0) return more;
		}
		const fork = this.forkFromAction(w, me, scene, seen);
		if (fork !== void 0) return fork;
		if (mind.followUp && hasMissed(me)) mind.followUp = "";
		if (mind.followUp) return this.doFollowUp(me, scene) ?? wait;
		if (def.dive && me.af <= def.dive.from + 1) return wait;
		if (def.dive && me.grounded && me.boost > SYSTEM.boost.step && !scene.opening && this.decides(`step off leap ${w.frame - me.af}`, this.weights.landing.stepsOffLeap)) {
			mind.isLanding = true;
			mind.landingTrick = "fall";
			return this.stepAside(me);
		}
		const open = scene.opening && !scene.opening.isLanding ? scene.opening : null;
		const chainsShots = burstOpen(me, "main");
		const chainsMelee = burstOpen(me, "melee");
		const lowBoost = me.boost < this.boostReserve(me) && !me.grounded;
		const early = open || chainsShots || chainsMelee || lowBoost || this.isCharged(me, BTN.shot) ? 0 : play.cancelsEarlyBy;
		if (me.af + this.doubleTapFrames(me) <= play.doneAt - early + mind.pauseAfterFiring && !beamMissed) return wait;
		if (def.dive && me.grounded && !scene.opening && me.boost < SYSTEM.boostMax * this.weights.landing.diverRestsUntilBoost) return wait;
		if (!this.decides(`cancel ${w.frame - me.af}`, this.weights.tempo.cancelsRecovery + (1 - this.weights.tempo.cancelsRecovery) * skill.avoidsWaste)) return wait;
		if (me.af <= play.doneAt + mind.pauseAfterFiring && !beamMissed && (open || chainsShots || chainsMelee || lowBoost)) return wait;
		if (this.isCharged(me, BTN.shot) && this.chargeShotCuts(me) && scene.redLock && !scene.foe.untouchable && !scene.mateInWay && (scene.opening || spec(me).actions.chargeShot.total < 70 && this.decides(`release charge ${w.frame - me.af}`, .4))) return this.fireCharge(me);
		if (open || chainsShots || chainsMelee) {
			scene.foeBehindCover = isBehindCover(w, me, scene.foe);
			const bag = chainsMelee ? this.meleeChoices(me, scene, open) : [];
			if (open || chainsShots) for (const p of BOOK[me.machine][me.mode]) {
				const v = p.charged ? 0 : this.valueOf(w, me, p, scene, open);
				if (v > 0) bag.push([p, v]);
			}
			const p = open || this.random() * this.weights.tempo.hesitatesOverWeakChoices < bag.reduce((n, [, v]) => n + v, 0) ? this.pickWeighted(bag) : void 0;
			if (p) return "id" in p ? this.perform(me, p) : this.startMelee(me, p);
		}
		if (lowBoost) {
			const fallCancel = play.fallCancels.map((id) => PLAYS.get(id)).find((p) => this.hasAmmo(me, p) && routeOpen(me, p.key));
			mind.isLanding = true;
			mind.landingTrick = "fall";
			return fallCancel && !this.isCharged(me, BTN.shot) ? this.perform(me, fallCancel) : wait;
		}
		if (me.boost < dashCost(me) * 1.1) return wait;
		this.chooseDirection(w, me, scene, seen);
		return this.dash(me);
	}
	beamLever(me, { foe, own: { beam } }) {
		const [dx, dz] = [foe.x - me.x, foe.z - me.z];
		return (beam ? (dx - beam.x) * cos(beam.yaw) - (dz - beam.z) * sin(beam.yaw) : dz * foe.vx - dx * foe.vz) > 0 ? -1 : 1;
	}
	comboTime(me, seen) {
		const W = this.weights.combo;
		const other = seen.foes.find((foe) => foe.slot !== aimedAt(me));
		if (!other || other.untouchable || other.st === ST.dead || other.st >= ST.stagger && other.st <= ST.getUp) return W.timeWhenOtherFoeIsOut;
		const d = len2(other.x - me.x, other.z - me.z);
		if (d > other.lockRange + 20) return W.timeWhenOtherFoeIsFar;
		return (other.target === me.slot ? W.timeWhenOtherFoeAimsAtMe : W.timeWhenOtherFoeLooksAway) + d * W.timePerUnitToOtherFoe;
	}
	takeNextMove(me, next) {
		const mind = this.mind;
		if (next.fork) return this.takeFork(me, next.fork);
		const [side, y] = LEVER[next.turn ?? "n"];
		const x = side ? mind.leverX || 1 : 0;
		if (!next.step) return this.tapButton(me, x, y, BTN.melee);
		mind.plannedPads = [...this.planStep(me, mind.leverX || 1, 0, this.pressFrames()), ...repeat(this.pressFrames(), padOf(x, y, BTN.melee))];
		return mind.plannedPads.shift();
	}
	takeFork(me, fork) {
		if (!isMelee(fork.to)) this.mind.autofireLeft = this.autofireFrames(fork.to);
		return this.tapButton(me, fork.lever === "side" ? this.mind.leverX || 1 : 0, fork.lever === "fore" ? 1 : fork.lever === "back" ? -1 : 0, BUTTONS[fork.press]);
	}
	forkFromAction(w, me, scene, seen) {
		const skill = this.skill;
		for (const fork of forksNow(me)) {
			const landed = (fork.when ?? "hit") === "hit";
			if (landed && !me.mHits) continue;
			const key = `fork ${fork.to.id}.${w.frame - me.af}`;
			if (landed) {
				const { foeWound } = this.mind;
				if (!foeWound || !this.decides(key, .5 + .5 * skill.avoidsWaste)) continue;
				const time = this.comboTime(me, seen);
				if (bestValue(me.machine, me.mode, me.burstLeft > 0, fork.key, 0, afterHits(strokeOf(fork.to), foeWound, time), time, me.boost) > 0) return this.takeFork(me, fork);
				continue;
			}
			if (isMelee(fork.to)) continue;
			const value = this.valueOf(w, me, PLAYS.get(fork.to.id), scene, scene.opening, true);
			if (value > 0 && this.decides(key, Math.min(.95, value / 4))) return this.takeFork(me, fork);
		}
	}
	continueCombo(me, scene, seen) {
		const skill = this.skill;
		const { foeWound } = this.mind;
		if (!foeWound || foeWound.hp <= 0) return void 0;
		const time = this.comboTime(me, seen);
		const valueAfter = (key, stage, stroke, boost) => bestValue(me.machine, me.mode, me.burstLeft > 0, key, stage, afterHits(stroke, foeWound, time), time, boost);
		const bag = [];
		const untilFinish = me.mk ? Math.max(0, beat(me).past - me.af) : 0;
		const shotReleasesCharge = this.isCharged(me, BTN.shot);
		const forkButtons = forksNow(me).map((fork) => BUTTONS[fork.press]);
		for (const next of nextMovesFrom(me.machine, me.mode, me.burstLeft > 0, moveKey(me), me.mStage, me.boost)) if (!shotReleasesCharge || next.fork?.press !== "main") bag.push([() => this.takeNextMove(me, next), valueAfter(next.key, next.stage, next.stroke, next.boost)]);
		const meleeTurns = meleeTurnsFrom(me.machine, me.mode, moveKey(me), me.mStage);
		for (const play of BOOK[me.machine][me.mode]) {
			if (!play.charged && (forkButtons.includes(play.btn) || shotReleasesCharge && play.btn === BTN.shot)) continue;
			if (play.power <= 0 || play.aim === "setup" || !this.hasAmmo(me, play) || scene.distance < play.near * .5 || play.key === "melee.b" && !meleeTurns.includes("b") || (play.charged ? play.btn !== BTN.shot || !this.isCharged(me, play.btn) || !this.chargeShotCuts(me) : !routeOpen(me, play.key) && (!untilFinish || !routeLive(me, play.key)))) continue;
			const open = play.charged || routeOpen(me, play.key);
			bag.push([() => open ? this.perform(me, play) : NEUTRAL, valueAfter(play.key, 0, open ? strokeOf(play.def) : delayed(strokeOf(play.def), untilFinish), me.boost)]);
		}
		if (me.burstLeft > 0 && !me.superUsed) bag.push([() => padOf(0, 0, BTN.burst), valueAfter("super", 0, this.superStroke(me, scene), me.boost)]);
		const best = bag.reduce((n, [, v]) => Math.max(n, v), 0);
		const tolerance = this.weights.combo.acceptsDamageBelowBest + 80 * (1 - skill.avoidsWaste);
		const pick = this.pickWeighted(bag.map(([go, v]) => [go, Math.max(0, v - best + tolerance)]), untilFinish ? this.rollOf(`combo ${me.mStage}.${me.mk}.${foeWound.taken}`) : void 0);
		return best > 0 && pick ? pick() : void 0;
	}
	swing(w, me, scene, seen) {
		const skill = this.skill;
		const mind = this.mind;
		const now = stageOf(me);
		if (!now || awaitsPress(me) || fixed(me) || !this.chordIsSettled(me)) return NEUTRAL;
		const { foeWound } = mind;
		const { link, past } = beat(me);
		if (!me.mHits || !foeWound) {
			if (me.af < past + mind.pauseAfterFiring || !this.decides(`whiff ${w.frame - me.af}`, this.weights.combo.dashesOutOfWhiff * skill.avoidsWaste)) return NEUTRAL;
			const evasiveMove = BOOK[me.machine][me.mode].find((play) => play.aim === "flee" && play.def.glide?.toward === "lever" && !play.lever && this.hasAmmo(me, play) && routeOpen(me, play.key) && me.boost > (play.def.cost ?? 0));
			mind.leverY = evasiveMove ? 0 : -1;
			if (evasiveMove) return this.perform(me, evasiveMove);
			return me.boost < dashCost(me) ? NEUTRAL : this.dash(me);
		}
		if (me.af < link || me.mHits < (now.hits ?? 1) && me.af < past) return NEUTRAL;
		const d = meleeOf(me);
		if (d.auto && me.mStage + 1 < d.stages.length) return NEUTRAL;
		const followUp = this.continueCombo(me, scene, seen);
		if (followUp !== void 0) return followUp;
		if (me.boost < dashCost(me) * 1.2 || !this.decides(`leave combo ${w.frame - me.af}`, .4 + .6 * skill.avoidsWaste)) return NEUTRAL;
		mind.leverY = scene.distance < scene.preferredNear ? -1 : 0;
		return routeOpen(me, "jump") && this.random() < this.weights.combo.hopsAwayAfter ? this.hop() : this.dash(me);
	}
	boostReserve(me) {
		return dashCost(me) * (this.weights.moving.dashesKeptInReserve + this.skill.avoidsWaste * this.weights.moving.dashesKeptPerThrift);
	}
	chooseDirection(w, me, scene, seen) {
		const skill = this.skill;
		const W = this.weights.heading;
		const mind = this.mind;
		const axes = axesToward(me, scene.foe);
		const { leadsFoeBy } = this.weights.moving;
		const foeX = scene.foe.x + scene.foe.vx * leadsFoeBy;
		const foeZ = scene.foe.z + scene.foe.vz * leadsFoeBy;
		const flying = me.st === ST.morph;
		const ahead = flying ? this.weights.flying.looksAhead : 46;
		const gun = flying && !scene.underFire ? FLYING_BOOK[me.machine].find((play) => play.weapon === "main") : void 0;
		let best = -1e9;
		let chosen = DIRECTIONS[0];
		for (const [x, y] of DIRECTIONS) {
			const l = len2(x, y);
			const nx = me.x + (axes.forwardX * y + axes.rightX * x) / l * ahead;
			const nz = me.z + (axes.forwardZ * y + axes.rightZ * x) / l * ahead;
			const d = len2(foeX - nx, foeZ - nz);
			let v = (x ? W.sideways : 0) + (x && x === mind.leverX ? W.keepsSide : 0) + this.random() * (W.randomness + skill.wavers);
			if (flying) {
				const yaw = atan2(nx - me.x, nz - me.z);
				if (gun && Math.abs(wrap(atan2(foeX - me.x, foeZ - me.z) - yaw)) < gun.gunArc) v += this.weights.flying.facesFoe;
				v -= Math.abs(wrap(yaw - seen.own.yaw)) * this.weights.flying.turningPenalty;
			}
			v -= Math.max(0, scene.preferredNear - d) / W.unitsPerPointTooNear + Math.max(0, d - scene.preferredFar) / W.unitsPerPointTooFar;
			v += this.safetyOf(w, me, seen, nx, nz);
			for (const threat of seen.threats) if (threat.kind === "pulse" && threat.endsIn > 0) v -= Math.max(0, threat.radius - len2(nx - threat.x, nz - threat.z)) / W.unitsPerPointTooNear;
			if (scene.mate && isInPlay(scene.mate)) {
				const q = len2(scene.mate.x - nx, scene.mate.z - nz);
				v -= Math.max(0, W.keepsFromMate - q) / 24 + Math.max(0, q - spec(me).lock) / 60;
			}
			for (const foe of seen.foes) if (foe !== scene.foe && !foe.untouchable) v -= Math.max(0, W.keepsFromOtherFoe - len2(foe.x - nx, foe.z - nz)) / 24;
			if (segmentHit(w.stage, nx, me.y + 12, nz, foeX, scene.foe.y + 9, foeZ) >= 0) v += me.boost < this.boostReserve(me) * 1.6 ? W.hidesBehindCover * skill.avoidsWaste : -W.losesSight;
			if (v <= best) continue;
			best = v;
			chosen = [x, y];
		}
		[mind.leverX, mind.leverY] = chosen;
	}
	move(w, me, scene, seen) {
		const mind = this.mind;
		const W = this.weights.moving;
		if (me.st === ST.ground || me.st === ST.land && me.sd - me.sf <= W.pressBeforeLandingEnds) return this.leaveGround(w, me, scene, seen);
		if (me.st === ST.step && me.sf >= mind.cutStepAt && this.chordIsSettled(me) && me.boost > 0) {
			const landing = mind.isLanding || me.boost < this.boostReserve(me);
			if (!landing || !me.grounded) return landing || this.random() < W.hopOutOfStep ? this.hopOutOfStep(me, landing) : this.dash(me);
		}
		if (![
			ST.dash,
			ST.rise,
			ST.fall,
			ST.dashEnd,
			ST.stepEnd,
			ST.slide
		].some((st) => st === me.st)) return this.leverPad();
		if (!mind.isLanding) {
			const outOfBoost = me.boost < this.boostReserve(me);
			const canLandSafely = me.boost < SYSTEM.boostMax * W.landsWhenSafeBelowBoost * this.tacticWeights.landingEarly && this.isSafeToLand(seen, me);
			const flewEnough = mind.dashesLeft <= 0 && !scene.underFire && (me.st !== ST.dash || mind.headingLeft <= 1);
			mind.isLanding = outOfBoost || canLandSafely || flewEnough;
		}
		if (mind.isLanding) return this.land(w, me, scene, seen);
		if (me.act?.loop && mind.autofireLeft > 0) return this.leverPad();
		const shot = me.act && PLAYS.get(me.act.id);
		if (shot?.cancelsEarlyBy && me.af + this.doubleTapFrames(me) <= shot.doneAt - shot.cancelsEarlyBy) return this.leverPad();
		if (me.st === ST.dash) {
			if (--mind.headingLeft > 0) return this.leverPad();
			this.chooseDirection(w, me, scene, seen);
			if (this.wantsToFly(me, scene)) return this.takeOff(me, scene);
			if (me.sf < SYSTEM.move.dashMin) return this.dash(me);
			const way = this.pickWeighted([
				["dashAgain", W.dashAgain],
				["hop", spec(me).character.style.hop * W.hopOutOfDash * this.tacticWeights.drifting],
				["coast", W.coastOutOfDash * this.tacticWeights.drifting],
				["step", W.stepOutOfDash]
			]);
			return way === "hop" ? this.hop() : way === "coast" ? this.coast() : way === "step" ? this.stepAside(me) : this.dash(me);
		}
		if (mind.driftLeft > 0) {
			mind.driftLeft--;
			return this.fall(w, me);
		}
		this.chooseDirection(w, me, scene, seen);
		return this.wantsToFly(me, scene) ? this.takeOff(me, scene) : this.random() < W.stepAfterDrift * this.tacticWeights.drifting ? this.stepAside(me) : this.dash(me);
	}
	leaveGround(w, me, scene, seen) {
		const { wavers } = this.skill;
		const mind = this.mind;
		const W = this.weights.moving;
		mind.isLanding = false;
		mind.landingTrick = "";
		if (mind.idleFor === 0 && this.random() < .05 + wavers * .75) mind.idleFor = Math.floor(6 + wavers * 60 * this.random());
		if (mind.idleFor > 0) return this.leverPad();
		mind.dashesLeft = W.dashesPerFlight + Math.floor(this.random() * W.dashesPerFlightSpread);
		this.chooseDirection(w, me, scene, seen);
		if (this.wantsToFly(me, scene)) return this.takeOff(me, scene);
		if (this.random() < W.stepOffLanding) return this.stepAside(me);
		if (this.random() >= spec(me).character.style.high) return this.dash(me);
		mind.plannedPads = [...repeat(me.input.btn & BTN.jump ? 1 : 0, this.leverPad()), ...repeat(12 + Math.floor(this.random() * 16), this.leverPad(BTN.jump))];
		return mind.plannedPads.shift();
	}
	stepAside(me) {
		this.startDrift();
		this.mind.plannedPads = this.planStep(me, this.mind.leverX || 1, 0);
		return this.mind.plannedPads.shift();
	}
	wantsToFly(me, scene) {
		const morph = spec(me).morph;
		const W = this.weights.flying;
		if (!morph || !this.chordIsSettled(me) || me.act && !routeOpen(me, "morph") || me.boost < morph.cost + morph.drain * W.needsBoostForFrames) return false;
		return this.random() < (spec(me).character.style.fly ?? 0) * (scene.distance > scene.preferredFar ? W.takesOffWhenFar : scene.distance < scene.preferredNear ? W.takesOffWhenNear : 1) * (scene.underFire ? W.takesOffUnderFire : 1);
	}
	takeOff(me, scene) {
		const mind = this.mind;
		const W = this.weights.flying;
		if (mind.leverX === 0 && me.input.downAge <= SYSTEM.input.guardWindow + 4) mind.leverX = this.random() < .5 ? 1 : -1;
		const up = padOf(0, 0, BTN.jump) | EXACT_LEVER;
		const upAndOn = padOf(mind.leverX, mind.leverY, BTN.jump) | EXACT_LEVER;
		mind.headingLeft = W.keepsHeadingFor;
		mind.flightLeft = W.fliesFor + Math.floor(this.random() * W.fliesForSpread);
		mind.flightHeight = me.y + this.random() * (scene.distance > scene.preferredFar ? W.climbsWhenFar : W.climbsWhenNear);
		mind.nextAttackIn = Math.min(mind.nextAttackIn, W.firstAttackWithin);
		mind.followUp = "";
		mind.plannedPads = [
			...repeat(this.pressFrames(), up),
			...repeat(this.pressFrames(), upAndOn),
			...repeat(this.pressFrames(), up),
			upAndOn
		];
		return mind.plannedPads.shift();
	}
	fly(w, me, scene, seen) {
		const skill = this.skill;
		const { flying: W, dodge } = this.weights;
		const mind = this.mind;
		mind.flightLeft--;
		const incoming = seen.threats.find((threat) => {
			if (threat.target !== me.slot || threat.kind === "mine" || threat.kind === "melee" || threat.kind === "turret") return false;
			const pass = closestPass(threat, me);
			return pass.at >= this.tooLateFor(threat) && pass.at < dodge.stepBeforeShot && pass.off < dodge.shotPassesWithin && this.decides(`dodge ${attackKey(threat)}`, skill.dodges);
		});
		if (incoming && mind.headingLeft > 0) {
			mind.leverX = mind.leverX || this.sideAwayFrom(w, me, seen, incoming.x - me.x, incoming.z - me.z);
			mind.leverY = 0;
		} else if (--mind.headingLeft <= 0) {
			this.chooseDirection(w, me, scene, seen);
			mind.headingLeft = W.keepsHeadingFor + Math.floor(this.random() * W.keepsHeadingForSpread);
		}
		if (me.sf > SYSTEM.morph.minFrames && (me.boost < this.boostReserve(me) || mind.flightLeft <= 0 && !incoming)) {
			mind.plannedPads = repeat(SYSTEM.morph.exitRest, NEUTRAL);
			return NEUTRAL;
		}
		return this.leverPad(me.y < mind.flightHeight ? BTN.jump : 0);
	}
	isSafeToLand(seen, me) {
		const idle = this.weights.landing.foeBusyForAtLeast;
		const harmless = (foe) => foe.untouchable > 0 || foe.st === ST.down || foe.st === ST.knock || foe.busyFor > idle && (foe.st === ST.land || foe.st === ST.act && !foe.swinging) || foe.target !== me.slot && !foe.swinging && len2(foe.x - me.x, foe.z - me.z) > 70;
		return this.skill.avoidsWaste > .6 && seen.foes.every(harmless) && !isUnderFire(seen, me.slot, me.x, me.z);
	}
	land(w, me, scene, seen) {
		const mind = this.mind;
		const { skip } = spec(me);
		if (skip && me.skips !== mind.skipsSeen) {
			mind.skipsSeen = me.skips;
			mind.landingTrick = "";
			this.chooseDirection(w, me, scene, seen);
		}
		if (skip && scene.underFire && this.chordIsSettled(me) && !me.act) {
			const play = BOOK[me.machine][me.mode].find((p) => p.aim === "flee" && !p.def.cost && this.hasAmmo(me, p));
			if (play) return this.perform(me, play);
		}
		if (!mind.landingTrick) mind.landingTrick = this.chooseLandingTrick(me, scene);
		if (mind.landingTrick === "step") {
			mind.landingTrick = "fall";
			mind.plannedPads = this.planStep(me, mind.leverX || 1, 0);
			return mind.plannedPads.shift();
		}
		if (mind.landingTrick === "hop" && me.st === ST.dash) {
			if (me.sf < SYSTEM.move.dashMin) return this.leverPad();
			mind.landingTrick = "fall";
			return this.hop();
		}
		const play = PLAYS.get(mind.landingTrick);
		if (play && this.chordIsSettled(me) && !me.act) {
			mind.landingTrick = "fall";
			mind.followUp = play.fallCancels.find((id) => this.hasAmmo(me, PLAYS.get(id))) ?? "";
			return this.perform(me, play);
		}
		if (skip) return this.keepsSkimming(me, scene, seen) ? this.leverPad() : NEUTRAL;
		return me.st === ST.dash ? NEUTRAL : this.fall(w, me);
	}
	keepsSkimming(me, scene, seen) {
		if (ownPoolIsOut(scene)) return this.isSafeToLand(seen, me);
		return scene.underFire || scene.watched && (me.boost <= 0 || scene.distance < this.weights.landing.keepsSkimmingWithin);
	}
	chooseLandingTrick(me, scene) {
		const { avoidsWaste } = this.skill;
		const W = this.weights.landing;
		const { skip, crawler, character } = spec(me);
		const book = BOOK[me.machine][me.mode];
		const crawling = crawler && me.grounded === 1;
		const bag = [["fall", W.justFalls + W.justFallsPerWaste * (1 - avoidsWaste)]];
		if (!crawling && !scene.foe.untouchable && scene.redLock) {
			if (!this.isCharged(me, BTN.shot)) {
				for (const play of book) if (this.shootsWhileFalling(me, play, scene)) bag.push([play.id, W.shootsThenFalls * avoidsWaste]);
			}
		}
		const leap = book.find(({ def, framesToFire }) => def.dive && me.boost > (def.cost ?? 0) + framesToFire * SYSTEM.boost.stopActionDrain + SYSTEM.boost.step);
		if (leap && !crawling && !scene.foeIsPulsing && scene.redLock) bag.push([leap.id, W.leapsFirst * avoidsWaste]);
		const pool = skip && book.find((play) => play.wornAs === "pool");
		if (pool && !ownPoolIsOut(scene) && !me.grounded && scene.watched && this.hasAmmo(me, pool)) bag.push([pool.id, W.pool * avoidsWaste]);
		if (me.boost > SYSTEM.boost.step * 1.2) bag.push(["step", W.stepsFirst * avoidsWaste]);
		if (me.st === ST.dash && me.boost > 900) bag.push(["hop", character.style.hop * W.hopsFirst * avoidsWaste]);
		return this.pickWeighted(bag) ?? "fall";
	}
	shootsWhileFalling(me, play, scene) {
		const { def, aim, near, far, fallCancels, charged } = play;
		if (def.move !== "stop" || charged || aim === "cover" || aim === "aid" || def.mode?.toggle) return false;
		if (scene.mateInWay && shoots(play) || scene.distance < near * .6 || scene.distance > far * 1.15 || def.face === "keep" && scene.bearing > SYSTEM.lock.sideArc) return false;
		return this.hasAmmo(me, play) && !(def.assist && scene.own.assistOut) && (def.cost ?? 0) * 1.1 <= me.boost && fallCancels.some((id) => this.hasAmmo(me, PLAYS.get(id)));
	}
	fall(w, me) {
		return this.decides(`fall straight ${w.frame - me.sf}`, this.weights.moving.fallsWithoutLever) ? NEUTRAL : padOf(this.mind.leverX, 0);
	}
};
// src/sim/resolve.ts
const R = SYSTEM.react;
const SPLIT = SYSTEM.shot.split;
function rebuff(h) {
	const a = h.attacker;
	endAction(a);
	setState(a, ST.recoil, R.guardRecoil);
	a.vx = -h.dirX * R.guardRebound;
	a.vz = -h.dirZ * R.guardRebound;
}
function strikeBack(v, foe, a) {
	endAction(foe);
	setState(foe, ST.stagger, R.counter);
	foe.vx = 0;
	foe.vy = 0;
	foe.vz = 0;
	endAction(v);
	setState(v, ST.act);
	v.act = a;
	v.actTrack = 1;
	v.red = 1;
	v.mark = foe.slot;
	v.yaw = bearing(v, foe);
	v.inv = Math.max(v.inv, R.counterInvincible);
	v.stop = R.counterStop;
}
function part(w, h) {
	const v = h.victim;
	const wave = v.act?.barrier?.split;
	if (!wave || v.rounds >= SPLIT.most) return;
	v.rounds++;
	for (const side of [-1, 1]) launch(w, v, wave, [
		h.x,
		h.y,
		h.z
	], v.yaw, side * SPLIT.yaw, 0, v.act.id, 1, goalAt(-1, void 0, false));
}
function fired(a) {
	if (a.act) return a.act.blow ? void 0 : a.act.id;
	const s = stageOf(a);
	return s?.spawns && !s.reach ? meleeOf(a).id : void 0;
}
function leavesToSuper(w, { attacker: a, victim: v, source }) {
	const { id } = spec(a).actions.super;
	return source !== id && (usesSuper(a) && a.mark === v.slot || inbound(w, a.slot, id, v));
}
function resolveHits(w, hits) {
	const blows = [];
	for (const h of hits) {
		const { victim: v, attacker: a } = h;
		const r = applyHit(w, leavesToSuper(w, h) ? {
			...h,
			fells: "never"
		} : h);
		if (r === "guard" && h.melee && !h.remote) rebuff(h);
		if (r === "counter" && spec(v).counterBack) strikeBack(v, a, spec(v).counterBack);
		if (r === "deflect" && !h.melee) {
			part(w, h);
			if (braced(v) && spec(v).counterShot) rebound(w, v, spec(v).counterShot);
		}
		if (a.team === v.team) continue;
		if (r === "guard" || r === "deflect" || r === "counter") regain(v, "block");
		if (r !== "hit") continue;
		if (h.shot > a.actSent && fired(a) === h.source) a.mHits++;
		if (!h.melee || h.remote) continue;
		if (a.mk && a.mHits === 1 && !blows.some((q) => q.attacker === a)) regain(a, moveKey(a));
		a.stop = Math.max(a.stop, stopOf(h));
		const met = blows.find((q) => q.attacker === v && q.victim === a);
		if (met) emit(w, "clash", met.attacker, 0, met.source, a.slot, {
			x: (h.x + met.x) / 2,
			y: (h.y + met.y) / 2,
			z: (h.z + met.z) / 2
		});
		blows.push(h);
	}
}
// src/sim/world.ts
function kill(w, slot) {
	const f = bySlot(w, slot);
	const m = spec(f);
	const wasBurst = f.burstLeft > 0;
	emit(w, "kill", f, m.cost, "", f.lastHitBy);
	const by = bySlot(w, f.lastHitBy);
	if (by && by !== f) by.kills++;
	f.deaths++;
	f.burstLeft = 0;
	if (!wasBurst) gainEx(f, SYSTEM.ex.ownDeath[m.cost]);
	const mate = allyOf(w, f);
	if (mate) gainEx(mate, SYSTEM.ex.allyDeath[m.cost]);
	endAction(f);
	dismissAll(w, slot, "lost");
	setState(f, ST.dead, SYSTEM.react.respawnFrames);
	f.hp = 0;
	f.vx = 0;
	f.vy = 0;
	f.vz = 0;
	f.kickX = 0;
	f.kickZ = 0;
	f.stop = 0;
	w.gauge[f.team] = Math.max(0, w.gauge[f.team] - m.cost);
}
function haven(w, f) {
	const R = SYSTEM.respawn;
	const mate = allyOf(w, f);
	const foes = w.fighters.filter((o) => o.team !== f.team && alive(o));
	const helped = mate !== void 0 && alive(mate);
	const anchor = helped ? mate : foes[0];
	if (!anchor) return [w.stage.spawns[f.slot][0], w.stage.spawns[f.slot][1]];
	const lim = w.stage.half - R.edge;
	let best = -1e9;
	let at = [0, 0];
	for (let k = 0; k < R.ways; k++) {
		const a = k / R.ways * TAU + (f.team ? PI : 0);
		const x = clamp(anchor.x + sin(a) * (helped ? R.apart : R.alone), -lim, lim);
		const z = clamp(anchor.z + cos(a) * (helped ? R.apart : R.alone), -lim, lim);
		if (groundAt(w.stage, x, z, R.height) > R.roof) continue;
		const score = foes.reduce((n, o) => Math.min(n, len2(x - o.x, z - o.z)), R.safe) - len2(x, z) * R.center;
		if (score <= best) continue;
		best = score;
		at = [x, z];
	}
	return at;
}
function respawn(w, slot) {
	const f = bySlot(w, slot);
	const m = spec(f);
	const left = w.gauge[f.team];
	[f.x, f.z] = haven(w, f);
	f.y = SYSTEM.respawn.height;
	f.vx = 0;
	f.vz = 0;
	f.vy = -SYSTEM.respawn.fall;
	f.hp = Math.ceil(m.hp * Math.min(1, left / m.cost) - 1e-9);
	f.boost = SYSTEM.boostMax;
	f.corr = 0;
	f.taken = 0;
	f.downValue = 0;
	f.yellow = 0;
	f.hard = 0;
	f.flinch = 0;
	f.grounded = 0;
	f.mode = 0;
	f.modeLeft = 0;
	f.fold = 0;
	f.skips = m.skip?.times ?? 0;
	f.slow = 0;
	loadAmmo(f, true);
	setState(f, ST.enter);
	emit(w, "spawn", f, left < m.cost ? 1 : 0);
}
const CROSSING = /* @__PURE__ */ new Set(["through", "over"]);
const ghost = (f) => !alive(f) || f.st === ST.knock || f.grip !== null || stageOf(f)?.path !== void 0;
function presses(f, v) {
	const way = stageOf(f)?.path?.way;
	return way !== void 0 && !CROSSING.has(way) && f.mark === v.slot && alive(v) && v.grip === null;
}
function separate(w, shoving) {
	const r = SYSTEM.body.radius * 1.75;
	for (let a = 0; a < w.fighters.length; a++) for (let b = a + 1; b < w.fighters.length; b++) {
		const p = w.fighters[a];
		const q = w.fighters[b];
		const shared = !ghost(p) && !ghost(q);
		const [one, other] = shoving ? [q, p] : [p, q];
		const [mine, theirs] = shared ? shoving ? [.5, .5] : [0, 0] : [presses(one, other) ? 1 : 0, presses(other, one) ? 1 : 0];
		if (mine + theirs === 0 || Math.abs(p.y - q.y) > SYSTEM.body.height - 2) continue;
		const dx = q.x - p.x;
		const dz = q.z - p.z;
		const d = len2(dx, dz);
		if (d >= r) continue;
		const [side, deep] = dx * (dx - q.vx + p.vx) + dz * (dz - q.vz + p.vz) < 0 ? [-1, r + d] : [1, r - d];
		const nx = d > .01 ? side * dx / d : 1;
		const nz = d > .01 ? side * dz / d : 0;
		p.x -= nx * deep * mine;
		p.z -= nz * deep * mine;
		q.x += nx * deep * theirs;
		q.z += nz * deep * theirs;
	}
}
function haul(w, v) {
	const by = bySlot(w, v.gripBy);
	if (by.st !== ST.act) {
		endAction(v);
		setState(v, ST.knock);
		v.vy = SYSTEM.react.push.softLift;
		v.grounded = 0;
		return;
	}
	const [x, y, z] = muzzle(by, v.grip.at);
	const [dx, dy, dz] = [
		x - v.x,
		y - v.y,
		z - v.z
	];
	const whirl = spinOf(w, by);
	const most = SYSTEM.melee.path.tugMax + len3(by.vx, by.vy, by.vz) + Math.abs(whirl) * len2(v.grip.at[0], v.grip.at[2]);
	const k = Math.min(1, most / Math.max(.01, len3(dx, dy, dz)));
	const at = {
		x: v.x + dx * k,
		y: v.y + dy * k,
		z: v.z + dz * k,
		vx: dx * k,
		vy: 0,
		vz: dz * k
	};
	const [ax, az] = [at.x, at.z];
	plough(w, at, by.slot);
	Object.assign(at, {
		vx: 0,
		vz: 0
	});
	pushOut(w.stage, at);
	const back = Math.min(1, most / Math.max(.01, len2(at.x - ax, at.z - az)));
	const [px, pz] = [(at.x - ax) * back, (at.z - az) * back];
	by.x += px;
	by.z += pz;
	if (whirl) {
		by.aimX += px;
		by.aimZ += pz;
		v.yaw = wrap(v.yaw + whirl);
	}
	const floor = groundAt(w.stage, at.x, at.z, Math.max(v.y, at.y));
	v.grounded = at.y <= floor ? 1 : 0;
	at.y = Math.max(at.y, floor);
	Object.assign(v, at);
}
function stepWorld(w, inputs) {
	w.events = [];
	if (w.over) {
		w.over++;
		inputs = [
			NEUTRAL,
			NEUTRAL,
			NEUTRAL,
			NEUTRAL
		];
	}
	w.frame++;
	const halted = w.halt > 0;
	for (const f of w.fighters) {
		const m = MACHINES[f.machine];
		readInput(f.input, inputs[f.slot] ?? NEUTRAL, m.charge.shot, m.charge.melee, f.st === ST.guard || f.st === ST.guardHit, m.morph !== void 0, f.st === ST.land || f.st === ST.burst, burstReady(f), halted || f.stop > 0, halted);
	}
	if (halted) {
		for (const f of w.fighters) heed(w, f);
		if (!--w.halt) w.haltBy = -1;
		return;
	}
	const hits = [];
	const moving = (w.frame % 2 ? w.fighters : w.fighters.slice().reverse()).filter((f) => stepFighter(w, f, hits));
	for (const f of moving) travel(f);
	separate(w, true);
	for (const f of w.fighters) {
		if (f.st === ST.dead) continue;
		if (f.st === ST.knock) plough(w, f, f.lastHitBy);
		pushOut(w.stage, f, f.st === ST.dash || f.st === ST.step || f.st === ST.morph || f.st === ST.act && (f.mk !== "" || !!f.act?.glide));
		settle(w, f);
	}
	separate(w, false);
	for (const f of w.fighters) if (f.grip) haul(w, f);
	stepAssists(w, hits);
	hits.push(...stepShots(w));
	resolveHits(w, hits);
	w.shots = w.shots.filter((s) => !s.dead);
	clearAssists(w);
	for (const f of w.fighters) if (f.st !== ST.dead && f.hp <= 0) kill(w, f.slot);
	else if (f.st === ST.dead) {
		f.sf++;
		if (f.sf >= f.sd && !w.over && w.gauge[f.team] > 0) respawn(w, f.slot);
	}
	if (!w.over) {
		if (!w.setup.training) w.timeLeft--;
		const [ours, theirs] = w.gauge;
		if (ours <= 0 || theirs <= 0 || w.timeLeft <= 0) {
			[w.over, w.halt, w.haltBy] = [
				1,
				0,
				-1
			];
			w.winner = ours === theirs ? 2 : ours > theirs ? 0 : 1;
			emit(w, "over", null, w.winner);
		}
	}
}
const view = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
function mix(h, n) {
	view.setFloat64(0, n === 0 ? 0 : n);
	h = Math.imul(h ^ view.getUint32(0), 16777619);
	return Math.imul(h ^ view.getUint32(4), 16777619);
}
function mixAny(h, v) {
	if (typeof v === "number") return mix(h, v);
	if (typeof v === "string") {
		for (let i = 0; i < v.length; i++) h = mix(h, v.charCodeAt(i));
		return h;
	}
	if (Array.isArray(v)) {
		for (const x of v) h = mixAny(h, x);
		return h;
	}
	if (v && typeof v === "object") {
		const id = v.id;
		if (typeof id === "string") return mixAny(h, id);
		for (const k of Object.keys(v)) if (k !== "spec") h = mixAny(h, v[k]);
	}
	return h;
}
function hashWorld(w) {
	let h = -0x7ee3623b;
	h = mix(h, w.frame);
	h = mix(h, w.seed);
	h = mixAny(h, w.gauge);
	h = mix(h, w.timeLeft);
	h = mix(h, w.over);
	h = mix(h, w.winner);
	h = mix(h, w.halt);
	h = mix(h, w.haltBy);
	h = mixAny(h, w.walls);
	h = mixAny(h, w.fighters);
	h = mixAny(h, w.shots);
	h = mixAny(h, w.assists);
	return h >>> 0;
}
// src/ai/league.ts
const STATE_NAMES = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));
const DEEDS = {
	land: () => "land",
	cancel: (v) => v ? "chop" : "route",
	jump: (v) => v ? "hop" : void 0,
	call: () => "call",
	burst: () => "burst",
	super: () => "super",
	guard: () => "guard",
	counter: () => "counter",
	kill: () => "kill"
};
function playMatch(setup, level, watch, weights = []) {
	const w = createWorld(setup);
	const minds = w.fighters.map((f) => new Cpu(f.slot, Array.isArray(level) ? level[f.slot] : level, setup.seed, weights[f.slot]));
	const t = {
		winner: 2,
		frames: 0,
		gauge: [0, 0],
		dealt: [
			0,
			0,
			0,
			0
		],
		byAction: {},
		deeds: {},
		opens: {},
		caught: 0,
		hash: 0
	};
	const row = (id) => t.byAction[id] ??= {
		uses: 0,
		hits: 0,
		damage: 0
	};
	while (!w.over && w.frame < 21600) {
		const before = w.fighters.map((f) => ({
			st: f.st,
			corr: f.corr,
			act: f.mk ? "melee" : f.act?.id ?? ""
		}));
		stepWorld(w, [
			0,
			1,
			2,
			3
		].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? 5));
		for (const e of w.events) {
			const deed = DEEDS[e.t]?.(e.v);
			if (deed) t.deeds[deed] = (t.deeds[deed] ?? 0) + 1;
			if (e.t === "charge" || e.t === "super") row(e.s).uses++;
			if (e.t !== "hit" || isStray(w, e)) continue;
			const prior = before[w.fighters.findIndex((f) => f.slot === e.a)];
			if (prior.corr === 0) {
				const k = prior.st === ST.act ? prior.act : STATE_NAMES[prior.st];
				t.opens[k] = (t.opens[k] ?? 0) + 1;
			}
			const r = row(e.s);
			r.hits++;
			r.damage += e.v;
			t.dealt[e.b] += e.v;
		}
		watch?.(w);
	}
	t.caught = w.fighters.reduce((n, f) => n + f.caught, 0);
	t.winner = w.winner;
	t.frames = w.frame;
	t.gauge = [w.gauge[0], w.gauge[1]];
	t.hash = hashWorld(w);
	return t;
}
// src/app/endless.worker.ts
self.onmessage = ({ data: { setup, levels } }) => {
	const { frames, winner } = playMatch(setup, levels);
	self.postMessage([frames, winner]);
};
