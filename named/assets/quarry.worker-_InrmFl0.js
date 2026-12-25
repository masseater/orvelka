// src/tuning/moves.ts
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
const clamp$1 = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const len2 = (x, z) => Math.sqrt(x * x + z * z);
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
const KIND$1 = {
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
const turned$2 = (o) => o?.bend === void 0 ? o : {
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
		...turned$2(f),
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
		...turned$2(c),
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
const leapOf = ({ rise, up, hold = 0, fall, gather = fall, along: [off, top, down], toward = "enemy", gap, bounce, blow, ...o }) => {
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
	const own = _tag === "pounce" ? leapOf(written) : written, group = slot.split(".")[0], fires = _tag in BULLET;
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
		...glide ? { glide: turned$2(glide) } : {},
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
const stageOf = (m, { way, spot, exit, by, speed, via, spin, fire, ...s }, base, fells) => {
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
		if (name === "super") return stageOf(m, s, {
			...base,
			...SUPER_HIT
		}, last ? "must" : "never");
		const down = mid ? Math.min(part.down, STRING_TOTAL.middle.down / mids) : last && i ? Math.max(STRING_TOTAL.lastDownAtLeast, left) : part.down, corr = mid ? Math.min(part.corr, STRING_TOTAL.middle.corr / mids) : part.corr;
		const hits = s["hits"] ?? base["hits"], made = stageOf(m, s, auto ? base : {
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
	const { _tag: _r, kind, lock = KIND$1[kind].lock, gun, legs, cpu, modes, main, sub, spShot, spMelee, chargeShot, chargeMelee, super: last, counterBack, counterShot, morph, routes = [], branches, ...rest } = rules;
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
		kind: KIND$1[kind],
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
const ray = word("ray");
const shell$1 = word("shell");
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
const lamp$1 = word("lamp");
const skim = word("skim");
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
const plunge = word("plunge");
const pounce = word("pounce");
const chain$1 = word("chain");
const thrust = word("thrust");
const circle = word("circle");
const smash = word("smash");
const through = word("through");
const flurry = word("flurry");
const launch = word("launch");
const pass = word("pass");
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
	n: chain$1({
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
	fly: plunge({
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
		to: launch({ stages: [{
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
	n: chain$1({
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
	n: chain$1({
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
		to: launch({ stages: [{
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
	main: { base: shell$1({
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
	chargeShot: shell$1({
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
		to: shell$1({
			start: 9,
			total: 42,
			dmg: 106
		})
	} }
}), strings({
	n: chain$1({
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
			to: launch({ stages: [{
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
			to: pass({ stages: [{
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
			to: chain$1({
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
	main: { base: shell$1({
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
	super: shell$1({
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
	n: chain$1({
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
			to: launch({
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
			to: pass({ stages: [{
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
	n: chain$1({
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
			to: launch({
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
	n: chain$1({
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
	b: launch({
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
			to: launch({ stages: [{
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
			to: pass({ stages: [{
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
	n: chain$1({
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
	n: chain$1({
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
	b: launch({ stages: [{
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
		to: launch({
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
	n: chain$1({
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
			to: launch({ stages: [{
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
	n: chain$1({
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
			to: launch({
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
		b: shell$1({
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
	n: chain$1({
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
	b: launch({ stages: [{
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
	main: { base: shell$1({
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
			to: shell$1({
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
	n: chain$1({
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
	chargeShot: shell$1({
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
	n: chain$1({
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
		to: launch({ stages: [{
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
	n: chain$1({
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
	b: launch({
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
			to: launch({ stages: [{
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
			to: pass({ stages: [{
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
		main: { base: ray({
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
		n: chain$1({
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
		b: launch({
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
			to: launch({ stages: [{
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
		sub: { base: skim({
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
		spShot: skim({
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
		chargeShot: lamp$1({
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
		super: skim({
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
			sub: skim({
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
		n: chain$1({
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
				to: launch({ stages: [{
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
				to: pass({ stages: [{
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
const variantsOf = (a) => LEVERS.flatMap((k) => a?.lever?.[k] ? [[k, a.lever[k]]] : []);
const FIXED = (m) => {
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
	const base = FIXED(m);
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
MACHINES.map((_, i) => new Map([...CARDS.values()].flatMap((c) => c.machine === i && isMelee(c.def) ? [[tip(c.key), c.def]] : [])));
MACHINES.map((m) => {
	const all = m.branches.map((b) => ({
		...b,
		key: CARDS.get(b.to.id).key
	}));
	return new Map(all.flatMap((b) => b.from).map((k) => [k, all.filter((b) => b.from.includes(k))]));
});
Object.fromEntries([...CARDS.values()].flatMap((c) => "blow" in c.def && c.def.blow ? [[c.id, c.def.blow]] : []));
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
const GROUPS = Object.keys(weights);
levels.map(({ habits }) => Object.fromEntries(GROUPS.map((g) => [g, {
	...weights[g],
	...habits?.[g]
}])));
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
const box$1 = (tag, x, z, hx, hz, y1, yaw = 0, y0 = 0) => ({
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
const turned$1 = (s) => "yaw" in s ? {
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
const field$1 = (id, name, kana, solids) => ({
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
	box$1("ship.stern", x, z - 84, 24, 66, 46),
	box$1("ship.house", x, z - 106, 20, 23, 80, 0, 46),
	box$1("ship.bow", x, z + 48, 24, 22, 47),
	box$1("ship.bow", x, z + 87, 20, 17, 48),
	box$1("ship.bow", x, z + 116, 13, 12, 51),
	box$1("ship.bow", x, z + 137, 6, 9, 55)
];
const beam = (x, z, y) => box$1("beam", 0, 0, 3, len2(x, z) + 30, y + 7, atan2(x, z), y);
const STAGES = [
	field$1("saltpan", "SALTPAN", "塩の原", [
		...ship(222, -4),
		box$1("deck", 0, 0, 22, 10, 7.5, .18),
		box$1("deck", 156, 0, 12, 20, 7.5),
		box$1("deck", 322, 0, 16, 12, 7.5),
		cyl("saltstack", -164, 0, 12, 32),
		cyl("saltstack", -376, 0, 14, 38),
		...both(mirrored, [
			box$1("hull", -98, 104, 13, 40, 24, .5),
			box$1("hull", -290, 62, 12, 34, 20, -.3),
			box$1("hull", -150, 334, 11, 30, 18, -.9),
			cyl("saltstack", 74, 90, 9, 22),
			cyl("saltstack", -214, 154, 10, 28),
			cyl("saltstack", 62, 264, 10, 28),
			cyl("saltstack", 304, 236, 12, 34),
			cyl("saltstack", 338, 86, 10, 30),
			cyl("windpump", -30, 92, 3.4, 42),
			cyl("windpump", 134, 168, 3.4, 42),
			cyl("windpump", -226, 38, 3.4, 42),
			box$1("salthouse", 34, 52, 10, 7, 13, .4),
			box$1("salthouse", -152, 226, 10, 7, 13, -.5),
			hill("dune", -350, 220, 96, 16),
			hill("dune", -56, 304, 100, 15),
			hill("dune", 176, 336, 92, 14)
		])
	]),
	field$1("drydock", "DRYDOCK", "空の船渠", [
		box$1("block", 0, 0, 6, 6, 6.5, .78),
		beam(78, 16, 58),
		...both(turned$1, [
			box$1("quay", -236, 56, 104, 150, 15),
			ramp("ramp", -236, -124, 36, 30, 0, 15),
			ramp("ramp", -106, 120, 26, 26, 15, 0, PI / 2),
			box$1("gantry", -78, -16, 4.5, 4.5, 58),
			box$1("block", -26, 62, 7, 13, 11),
			box$1("block", 34, 126, 7, 13, 11),
			box$1("block", -36, 210, 7, 13, 11),
			box$1("container", -272, 132, 18, 8, 29, .2, 15),
			box$1("container", -178, 18, 8, 18, 28, .1, 15),
			box$1("container", -300, -18, 16, 7, 43, -.15, 15),
			cyl("bollard", -143, -62, 5, 21, 15),
			cyl("bollard", -143, 44, 5, 21, 15),
			cyl("bollard", -143, 172, 5, 21, 15),
			box$1("container", 98, 262, 20, 8, 13, .3),
			box$1("container", -72, 306, 9, 20, 26, .12),
			box$1("container", -204, 292, 20, 9, 26, .4),
			box$1("container", 32, 386, 24, 8, 13, -.06),
			box$1("container", 190, 340, 22, 9, 13, -.24),
			box$1("container", 318, 262, 9, 22, 26, -.1),
			box$1("container", -394, 44, 8, 20, 26, .06),
			box$1("scaffold", -98, -84, 3.5, 10, 27, .12),
			box$1("scaffold", 66, 198, 10, 3.5, 27, .35),
			box$1("scaffold", 46, 52, 3.5, 10, 27, -.5),
			cyl("floodlight", -58, 116, 2.6, 54),
			cyl("floodlight", -198, 98, 2.6, 66, 15)
		])
	]),
	field$1("whalefall", "WHALEFALL", "鯨の丘", [
		hill("mound", 0, 0, 160, 22),
		hill("mound", 344, 0, 104, 20),
		hill("mound", -356, 0, 100, 18),
		box$1("skull", 140, 0, 20, 25, 31, -1.5707963267948966),
		box$1("vertebra", -108, 0, 9, 11, 19, PI / 2),
		box$1("vertebra", -143, 0, 8, 10, 14, PI / 2),
		box$1("vertebra", -175, 0, 7, 9, 11.5, PI / 2),
		box$1("vertebra", -204, 0, 6, 8, 9.5, PI / 2),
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
			box$1("vertebra", -92, 126, 10, 13, 16, .6),
			box$1("vertebra", 92, 108, 9, 12, 15, -.5),
			box$1("vertebra", -28, 232, 9, 12, 15, 1.2),
			box$1("skull", -300, 112, 14, 18, 19, .7),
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
		return all.filter(({ s, r }) => len2(s.x - clamp$1(s.x, x, x + CELL), s.z - clamp$1(s.z, z, z + CELL)) <= r + MARGIN);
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
function around(stage, x, z) {
	const p = planOf(stage);
	if (!p.n) return none;
	const i = clamp$1(Math.floor((x + p.half) / CELL), 0, p.n - 1);
	const k = clamp$1(Math.floor((z + p.half) / CELL), 0, p.n - 1);
	return p.cells[k * p.n + i];
}
function local(s, x, z) {
	const c = cos(s.yaw);
	const n = sin(s.yaw);
	const dx = x - s.x;
	const dz = z - s.z;
	return [dx * c - dz * n, dx * n + dz * c];
}
function hillHeight(s, x, z) {
	const dx = x - s.x;
	const dz = z - s.z;
	const q = 1 - (dx * dx + dz * dz) / (s.r * s.r);
	return q > 0 ? s.h * q * q : 0;
}
const rampTop = (s, lz) => s.h0 + (s.h1 - s.h0) * (clamp$1(lz, -s.hz, s.hz) + s.hz) / (2 * s.hz);
function rampHeight(s, x, z) {
	const [lx, lz] = local(s, x, z);
	return Math.abs(lx) > s.hx || Math.abs(lz) > s.hz ? 0 : rampTop(s, lz);
}
function surfaceAt(stage, x, z) {
	let h = 0;
	for (const { s } of around(stage, x, z)) if (s.t === "hill") h = Math.max(h, hillHeight(s, x, z));
	else if (s.t === "ramp") h = Math.max(h, rampHeight(s, x, z));
	return h;
}
// node_modules/.pnpm/meshoptimizer@1.3.0/node_modules/meshoptimizer/meshopt_decoder.mjs
var MeshoptDecoder = (function() {
	var wasm_base = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq;X8:kdbk:kYi5ud9:du8Jjjjjbcjq9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCaAcethXaxaDfhiaOaeaoaeao6E9RhQalcl4cifcd4hLazcjdfaAfhKcbhYabaOad2fg8AhEaHh3incbh5dnawTmbaxaYcd4fRbbh5kcbh8Eazcjdfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcjdfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcjdfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaL6mva8FaLfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasaYcd4fRbbgociGPlbedrbkaATmdazaYfh8Fazcjdfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeazaYfhaazcjdfhhcbhoceh8EaKh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaQaocefgofmbka8FaXfh8FcdhoaacdfhaahaXfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8EazaYfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaKhainazcjdfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3aYclfgYad6mbkaza8AaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcjqf8Kjjjjbaok:bsesu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhDaicefgiarfhqdndnaeci9pmbaqhexekcmcsawceSEhkcbhxcbhmaqhecbhlcbhoindndnaiRbbgrc;Ve0mbavc;abfaoarcu7gPcl4fcsGcitfgwydlhsawydbhzdndnarcsGgwak9pmbavalaPfcsGcdtfydbaxawEhraxawTgHfhxxekdnaeaD9nmbc9:hoxokdndnawcsSmbcehHamawcetfcWfhrxekaecefhrae8SbbgwcFeGhPdndnawcu9mmbarhexekaecvfheaPcFbGhPcrhwdninar8SbbgHcFbGawtaPVhPaHcu9kmearcefhrawcrfgwc8J9hmbxdkkarcefhekcehHaPce4cbaPceG9R7amfhrkarhmkavc;abfaocitfgwarBdbawasBdlavalcdtfarBdbavc;abfaocefcsGcitfgwazBdbawarBdlaocdfhoaHalfhldnadcd9hmbabar87elabas87edabaz87ebabcofhbxdkabarBdwabasBdlabazBdbabcxfhbxekdnarcpe0mbavalaDarcsGfRbbgwcl4gP9RcsGcdtfydbaxcefgsaPEhravalaw9RcsGcdtfydbasaPTgzfgsawcsGgPEhwaPThPdndnadcd9hmbabaw87elabar87edabax87ebcohHxekabawBdwabarBdlabaxBdbcxhHkavalcdtfaxBdbavc;abfaocitfgOarBdbaOaxBdlavalcefglcsGcdtfarBdbavc;abfaocefcsGcitfgOawBdbaOarBdlavalazfglcsGcdtfawBdbavc;abfaocdfcsGcitfgraxBdbarawBdlaocifhoabaHfhbalaPfhlasaPfhxxekdnaeaD9nmbc9:hoxlkaxcbaeRbbgwEgHarc;:eSgrfhsawcsGhOdndnawcl4gAmbascefhzxekashzavalaA9RcsGcdtfydbhskdndnaOmbazcefhxxekazhxavalaw9RcsGcdtfydbhzkdndnarTmbaecefhrxekaecdfhrae8SbegPcFeGhwdnaPcu9kmbaecofhHawcFbGhwcrhedninar8SbbgPcFbGaetawVhwaPcu9kmearcefhraecrfgec8J9hmbkaHhrxekarcefhrkawce4cbawceG9R7amfgmhHkdndnaAcsSmbarhwxekarcefhwar8SbbgecFeGhPdnaecu9kmbarcvfhsaPcFbGhPcrhedninaw8SbbgrcFbGaetaPVhParcu9kmeawcefhwaecrfgec8J9hmbkashwxekawcefhwkaPce4cbaPceG9R7amfgmhskdndnaOcsSmbawhexekawcefheaw8SbbgrcFeGhPdnarcu9kmbawcvfhzaPcFbGhPcrhrdninae8SbbgwcFbGartaPVhPawcu9kmeaecefhearcrfgrc8J9hmbkazhexekaecefhekaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabaz87elabas87edabaH87ebcohrxekabazBdwabasBdlabaHBdbcxhrkavc;abfaocitfgwasBdbawaHBdlavalcdtfaHBdbavc;abfaocefcsGcitfgwazBdbawasBdlavalcefglcsGcdtfasBdbavc;abfaocdfcsGcitfgwaHBdbawazBdlavalaATaAcsSVfglcsGcdtfazBdbalaOTaOcsSVfhlaocifhoabarfhbkaocsGhoalcsGhlaicefgiaq6mbkkcbc99aeaDSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb";
	var wasm_simd = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:I9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:SBlEud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fgOavcjdfasaeaH9RaHasfae6EgAaAcsfgoc9WGgCSEhXaPaDfhQaocl4cifcd4hLavcj;cbfaCcetfhKavcj;cbfaCci2fhYavcj;cbfaCfh8AcbhEaoc;ab6h3incbh5dnawTmbaPaEcd4fRbbh5kcbh8Eavcj;cbfh8Findndndndna5a8Ecet4ciGgoc9:fPdebdkaxaQ9RaC6mwdnaCTmbavcj;cbfa8EaC2faQaC;8qbbkaQaAfhQxdkaCTmeavcj;cbfa8EaC2fcbaC;8kbxekaxaQ9RaL6moaoclVcbawEhraQaLfhocbhidna3mbaxao9Rc;Gb6mbcbhlina8FalfhidndndndndndnaQalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLgacdp:meaapmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9oghpxiiiiiiiiiiiiiiiip8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaoclffa8JRb:q:W:cjbfhoxikaiaopbbwaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLpxssssssssssssssssp9oghpxssssssssssssssssp8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaocwffa8JRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbggcitpbi:q:G:cjbagRb:q:W:cjbggpsaoRbeg8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbagaocdffa8JRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLgacdp:meaapmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9oghpxiiiiiiiiiiiiiiiip8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaoclffa8JRb:q:W:cjbfhoxikaiczfaopbbwaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLpxssssssssssssssssp9oghpxssssssssssssssssp8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaocwffa8JRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbggcitpbi:q:G:cjbagRb:q:W:cjbggpsaoRbeg8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbagaocdffa8JRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLgacdp:meaapmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9oghpxiiiiiiiiiiiiiiiip8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaoclffa8JRb:q:W:cjbfhoxikaicafaopbbwaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLpxssssssssssssssssp9oghpxssssssssssssssssp8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbagaocwffa8JRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbggcitpbi:q:G:cjbagRb:q:W:cjbggpsaoRbeg8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbagaocdffa8JRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLgacdp:meaapmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9oghpxiiiiiiiiiiiiiiiip8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsaap5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLpxssssssssssssssssp9oghpxssssssssssssssssp8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsaap5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaC0meaihlaxao9Rc;Fb0mbkkdnaiaC9pmbaici4hlinaxao9RcK6mwa8FaifhqdndndndndndnaQaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLgacdp:meaapmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9oghpxiiiiiiiiiiiiiiiip8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spkbbagaoclffa8JRb:q:W:cjbfhoxikaqaopbbwaopbbbgaclp:meaapmbzeHdOiAlCvXoQrLpxssssssssssssssssp9oghpxssssssssssssssssp8Jgap5b9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbagRb:q:W:cjbggpsaap5e9cjF;8;4;W;G;ab9:9cU1:Ng8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPahaap9spkbbagaocwffa8JRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbggcitpbi:q:G:cjbagRb:q:W:cjbggpsaoRbeg8Jcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbagaocdffa8JRb:q:W:cjbfhokalcdfhlaiczfgiaC6mbkkaohQaoTmoka8FaCfh8Fa8Ecefg8Ecl9hmbkdndndndnawTmbazaEcd4fRbbglciGPlbedwbkaCTmdaXaEfhlavaEfpbdbh8Kcbhoinalavcj;cbfaofpblbg8La8Aaofpblbg8MpmbzeHdOiAlCvXoQrLg8NaKaofpblbgyaYaofpblbg8PpmbzeHdOiAlCvXoQrLgIpmbezHdiOAlvCXorQLgacep9Taapxeeeeeeeeeeeeeeeeghp9op9Hp9rgaa8Kp9Ug8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp9Ug8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp9Ug8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp9Ug8Kp9Abbbaladfgla8Ka8NaIpmwDKYqk8AExm35Ps8E8Fgacep9Taaahp9op9Hp9rgap9Ug8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp9Ug8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp9Ug8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp9Ug8Kp9Abbbaladfgla8Ka8La8MpmwKDYq8AkEx3m5P8Es8Fg8Laya8PpmwKDYq8AkEx3m5P8Es8Fg8MpmbezHdiOAlvCXorQLgacep9Taaahp9op9Hp9rgap9Ug8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp9Ug8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp9Ug8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp9Ug8Kp9Abbbaladfgla8Ka8La8MpmwDKYqk8AExm35Ps8E8Fgacep9Taaahp9op9Hp9rgap9Ughp9Abbbaladfglahaaaapmlvorlvorlvorlvorp9Ughp9AbbbaladfglahaaaapmwDqkwDqkwDqkwDqkp9Ughp9AbbbaladfglahaaaapmxmPsxmPsxmPsxmPsp9Ug8Kp9AbbbaladfhlaoczfgoaC6mbxikkaCTmeaXaEfhlavaEfpbdbh8Kcbhoinalavcj;cbfaofpblbg8La8Aaofpblbg8MpmbzeHdOiAlCvXoQrLg8NaKaofpblbgyaYaofpblbg8PpmbzeHdOiAlCvXoQrLgIpmbezHdiOAlvCXorQLgacep:neaapxebebebebebebebebghp9op:bep9rgaa8Kp:oeg8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp:oeg8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp:oeg8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp:oeg8Kp9Abbbaladfgla8Ka8NaIpmwDKYqk8AExm35Ps8E8Fgacep:neaaahp9op:bep9rgap:oeg8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp:oeg8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp:oeg8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp:oeg8Kp9Abbbaladfgla8Ka8La8MpmwKDYq8AkEx3m5P8Es8Fg8Laya8PpmwKDYq8AkEx3m5P8Es8Fg8MpmbezHdiOAlvCXorQLgacep:neaaahp9op:bep9rgap:oeg8Kp9Abbbaladfgla8Kaaaapmlvorlvorlvorlvorp:oeg8Kp9Abbbaladfgla8KaaaapmwDqkwDqkwDqkwDqkp:oeg8Kp9Abbbaladfgla8KaaaapmxmPsxmPsxmPsxmPsp:oeg8Kp9Abbbaladfgla8Ka8La8MpmwDKYqk8AExm35Ps8E8Fgacep:neaaahp9op:bep9rgap:oeghp9Abbbaladfglahaaaapmlvorlvorlvorlvorp:oeghp9AbbbaladfglahaaaapmwDqkwDqkwDqkwDqkp:oeghp9AbbbaladfglahaaaapmxmPsxmPsxmPsxmPsp:oeg8Kp9AbbbaladfhlaoczfgoaC6mbxdkkaCTmbaXaEfhrcbhocbalcl4gl9Rc8FGhiavaEfpbdbhhinaravcj;cbfaofpblbg8Ka8Aaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaKaofpblbg8NaYaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLgaaip:Reaaalp:Tep9qgaahp9rghp9Abbbaradfgrahaaaapmlvorlvorlvorlvorp9rghp9AbbbaradfgrahaaaapmwDqkwDqkwDqkwDqkp9rghp9AbbbaradfgrahaaaapmxmPsxmPsxmPsxmPsp9rghp9Abbbaradfgraha8Ma8PpmwDKYqk8AExm35Ps8E8Fgaaip:Reaaalp:Tep9qgap9rghp9Abbbaradfgrahaaaapmlvorlvorlvorlvorp9rghp9AbbbaradfgrahaaaapmwDqkwDqkwDqkwDqkp9rghp9AbbbaradfgrahaaaapmxmPsxmPsxmPsxmPsp9rghp9Abbbaradfgraha8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLgaaip:Reaaalp:Tep9qgap9rghp9Abbbaradfgrahaaaapmlvorlvorlvorlvorp9rghp9AbbbaradfgrahaaaapmwDqkwDqkwDqkwDqkp9rghp9AbbbaradfgrahaaaapmxmPsxmPsxmPsxmPsp9rghp9Abbbaradfgraha8Ka8LpmwDKYqk8AExm35Ps8E8Fgaaip:Reaaalp:Tep9qgap9rghp9Abbbaradfgrahaaaapmlvorlvorlvorlvorp9rghp9AbbbaradfgrahaaaapmwDqkwDqkwDqkwDqkp9rghp9AbbbaradfgrahaaaapmxmPsxmPsxmPsxmPsp9rghp9AbbbaradfhraoczfgoaC6mbkkaEclfgEad6mbkdnaXavcjdf9hmbaAad2goTmbaOavcjdfao;8qbbkdnammbavaXaAcufad2fad;8qbbkaAaHfhHc9:hoaQhPaQmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkpPesu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhDaicefgiarfhqdndnaeci9pmbaqhexekcmcsawceSEhkcbhxcbhmaqhecbhlcbhoindndnaiRbbgrc;Ve0mbavc;abfaoarcu7gPcl4fcsGcitfgwydlhsawydbhzdndnarcsGgwak9pmbavalaPfcsGcdtfydbaxawEhraxawTgHfhxxekdnaeaD9nmbc9:hoxokdndnawcsSmbcehHamawcetfcWfhrxekaecefhrae8SbbgwcFeGhPdndnawcu9mmbarhexekaecvfheaPcFbGhPcrhwdninar8SbbgHcFbGawtaPVhPaHcu9kmearcefhrawcrfgwc8J9hmbxdkkarcefhekcehHaPce4cbaPceG9R7amfhrkarhmkavc;abfaocitfgwarBdbawasBdlavalcdtfarBdbavc;abfaocefcsGcitfgwazBdbawarBdlaocdfhoaHalfhldnadcd9hmbabar87elabas87edabaz87ebabcofhbxdkabarBdwabasBdlabazBdbabcxfhbxekdnarcpe0mbavalaDarcsGfRbbgwcl4gP9RcsGcdtfydbaxcefgsaPEhravalaw9RcsGcdtfydbasaPTgzfgsawcsGgPEhwaPThPdndnadcd9hmbabaw87elabar87edabax87ebcohHxekabawBdwabarBdlabaxBdbcxhHkavalcdtfaxBdbavc;abfaocitfgOarBdbaOaxBdlavalcefglcsGcdtfarBdbavc;abfaocefcsGcitfgOawBdbaOarBdlavalazfglcsGcdtfawBdbavc;abfaocdfcsGcitfgraxBdbarawBdlaocifhoabaHfhbalaPfhlasaPfhxxekdnaeaD9nmbc9:hoxlkaxcbaeRbbgwEgHarc;:eSgrfhsawcsGhOdndnawcl4gAmbascefhzxekashzavalaA9RcsGcdtfydbhskdndnaOmbazcefhxxekazhxavalaw9RcsGcdtfydbhzkdndnarTmbaecefhrxekaecdfhrae8SbegPcFeGhwdnaPcu9kmbaecofhHawcFbGhwcrhedninar8SbbgPcFbGaetawVhwaPcu9kmearcefhraecrfgec8J9hmbkaHhrxekarcefhrkawce4cbawceG9R7amfgmhHkdndnaAcsSmbarhwxekarcefhwar8SbbgecFeGhPdnaecu9kmbarcvfhsaPcFbGhPcrhedninaw8SbbgrcFbGaetaPVhParcu9kmeawcefhwaecrfgec8J9hmbkashwxekawcefhwkaPce4cbaPceG9R7amfgmhskdndnaOcsSmbawhexekawcefheaw8SbbgrcFeGhPdnarcu9kmbawcvfhzaPcFbGhPcrhrdninae8SbbgwcFbGartaPVhPawcu9kmeaecefhearcrfgrc8J9hmbkazhexekaecefhekaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabaz87elabas87edabaH87ebcohrxekabazBdwabasBdlabaHBdbcxhrkavc;abfaocitfgwasBdbawaHBdlavalcdtfaHBdbavc;abfaocefcsGcitfgwazBdbawasBdlavalcefglcsGcdtfasBdbavc;abfaocdfcsGcitfgwaHBdbawazBdlavalaATaAcsSVfglcsGcdtfazBdbalaOTaOcsSVfhlaocifhoabarfhbkaocsGhoalcsGhlaicefgiaq6mbkkcbc99aeaDSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb";
	var detector = new Uint8Array([
		0,
		97,
		115,
		109,
		1,
		0,
		0,
		0,
		1,
		4,
		1,
		96,
		0,
		0,
		3,
		3,
		2,
		0,
		0,
		5,
		3,
		1,
		0,
		1,
		12,
		1,
		0,
		10,
		22,
		2,
		12,
		0,
		65,
		0,
		65,
		0,
		65,
		0,
		252,
		10,
		0,
		0,
		11,
		7,
		0,
		65,
		0,
		253,
		15,
		26,
		11
	]);
	var wasmpack = new Uint8Array([
		32,
		0,
		65,
		2,
		1,
		106,
		34,
		33,
		3,
		128,
		11,
		4,
		13,
		64,
		6,
		253,
		10,
		7,
		15,
		116,
		127,
		5,
		8,
		12,
		40,
		16,
		19,
		54,
		20,
		9,
		27,
		255,
		113,
		17,
		42,
		67,
		24,
		23,
		146,
		148,
		18,
		14,
		22,
		45,
		70,
		69,
		56,
		114,
		101,
		21,
		25,
		63,
		75,
		136,
		108,
		28,
		118,
		29,
		73,
		115
	]);
	if (typeof WebAssembly !== "object") return { supported: false };
	var wasm = WebAssembly.validate(detector) ? unpack(wasm_simd) : unpack(wasm_base);
	var instance;
	var ready = WebAssembly.instantiate(wasm, {}).then(function(result) {
		instance = result.instance;
		instance.exports.__wasm_call_ctors();
	});
	function unpack(data) {
		var result = new Uint8Array(data.length);
		for (var i = 0; i < data.length; ++i) {
			var ch = data.charCodeAt(i);
			result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
		}
		var write = 0;
		for (var i = 0; i < data.length; ++i) result[write++] = result[i] < 60 ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
		return result.buffer.slice(0, write);
	}
	function decode(instance, fun, target, count, size, source, filter) {
		var sbrk = instance.exports.sbrk;
		var count4 = count + 3 & -4;
		var tp = sbrk(count4 * size);
		var sp = sbrk(source.length);
		var heap = new Uint8Array(instance.exports.memory.buffer);
		heap.set(source, sp);
		var res = fun(tp, count, size, sp, source.length);
		if (res == 0 && filter) filter(tp, count4, size);
		target.set(heap.subarray(tp, tp + count * size));
		sbrk(tp - sbrk(0));
		if (res != 0) throw new Error("Malformed buffer data: " + res);
	}
	var filters = {
		NONE: "",
		OCTAHEDRAL: "meshopt_decodeFilterOct",
		QUATERNION: "meshopt_decodeFilterQuat",
		EXPONENTIAL: "meshopt_decodeFilterExp",
		COLOR: "meshopt_decodeFilterColor"
	};
	var decoders = {
		ATTRIBUTES: "meshopt_decodeVertexBuffer",
		TRIANGLES: "meshopt_decodeIndexBuffer",
		INDICES: "meshopt_decodeIndexSequence"
	};
	var workers = [];
	var requestId = 0;
	function createWorker(url) {
		var worker = {
			object: new Worker(url),
			pending: 0,
			requests: {}
		};
		worker.object.onmessage = function(event) {
			var data = event.data;
			worker.pending -= data.count;
			worker.requests[data.id][data.action](data.value);
			delete worker.requests[data.id];
		};
		return worker;
	}
	function initWorkers(count) {
		var source = "self.ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(wasm) + "]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = " + workerProcess.name + ";" + decode.toString() + workerProcess.toString();
		var blob = new Blob([source], { type: "text/javascript" });
		var url = URL.createObjectURL(blob);
		for (var i = workers.length; i < count; ++i) workers[i] = createWorker(url);
		for (var i = count; i < workers.length; ++i) workers[i].object.postMessage({});
		workers.length = count;
		URL.revokeObjectURL(url);
	}
	function decodeWorker(count, size, source, mode, filter) {
		var worker = workers[0];
		for (var i = 1; i < workers.length; ++i) if (workers[i].pending < worker.pending) worker = workers[i];
		return new Promise(function(resolve, reject) {
			var data = new Uint8Array(source);
			var id = ++requestId;
			worker.pending += count;
			worker.requests[id] = {
				resolve,
				reject
			};
			worker.object.postMessage({
				id,
				count,
				size,
				source: data,
				mode,
				filter
			}, [data.buffer]);
		});
	}
	function workerProcess(event) {
		var data = event.data;
		self.ready.then(function(instance) {
			if (!data.id) return self.close();
			try {
				var target = new Uint8Array(data.count * data.size);
				decode(instance, instance.exports[data.mode], target, data.count, data.size, data.source, instance.exports[data.filter]);
				self.postMessage({
					id: data.id,
					count: data.count,
					action: "resolve",
					value: target
				}, [target.buffer]);
			} catch (error) {
				self.postMessage({
					id: data.id,
					count: data.count,
					action: "reject",
					value: error
				});
			}
		});
	}
	return {
		ready,
		supported: true,
		useWorkers: function(count) {
			initWorkers(count);
		},
		decodeVertexBuffer: function(target, count, size, source, filter) {
			decode(instance, instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeIndexBuffer: function(target, count, size, source) {
			decode(instance, instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
		},
		decodeIndexSequence: function(target, count, size, source) {
			decode(instance, instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
		},
		decodeGltfBuffer: function(target, count, size, source, mode, filter) {
			decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeGltfBufferAsync: function(count, size, source, mode, filter) {
			if (workers.length > 0) return decodeWorker(count, size, source, decoders[mode], filters[filter]);
			return ready.then(function() {
				var target = new Uint8Array(count * size);
				decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
				return target;
			});
		}
	};
})();
/**
* @license
* Copyright 2010-2026 Three.js Authors
* SPDX-License-Identifier: MIT
*/
/**
* The texture will simply repeat to infinity.
*
* @type {number}
* @constant
*/
const RepeatWrapping = 1e3;
/**
* The last pixel of the texture stretches to the edge of the mesh.
*
* @type {number}
* @constant
*/
const ClampToEdgeWrapping = 1001;
/**
* The texture will repeats to infinity, mirroring on each repeat.
*
* @type {number}
* @constant
*/
const MirroredRepeatWrapping = 1002;
/**
* Returns the weighted average of the four texture elements that are closest to the specified
* texture coordinates, and can include items wrapped or repeated from other parts of a texture,
* depending on the values of `wrapS` and `wrapT`, and on the exact mapping.
*
* @type {number}
* @constant
*/
const LinearFilter = 1006;
/**
* Chooses the two mipmaps that most closely match the size of the pixel being textured and uses
* the `LinearFilter` criterion to produce a texture value from each mipmap. The final texture value
* is a weighted average of those two values.
*
* @type {number}
* @constant
*/
const LinearMipmapLinearFilter = 1008;
/**
* An unsigned byte data type for textures.
*
* @type {number}
* @constant
*/
const UnsignedByteType = 1009;
/**
* A float data type for textures.
*
* @type {number}
* @constant
*/
const FloatType = 1015;
/**
* Reads the red, green, blue and alpha components.
*
* @type {number}
* @constant
*/
const RGBAFormat = 1023;
/**
* Discrete interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateDiscrete = 2300;
/**
* Linear interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateLinear = 2301;
/**
* Smooth interpolation mode for keyframe tracks.
*
* @type {number}
* @constant
*/
const InterpolateSmooth = 2302;
/**
* Bezier interpolation mode for keyframe tracks.
*
* Uses cubic Bezier curves with explicit 2D control points.
* Requires tangent data to be set on the track.
*
* @type {number}
* @constant
*/
const InterpolateBezier = 2303;
/**
* Zero curvature ending for animations.
*
* @type {number}
* @constant
*/
const ZeroCurvatureEnding = 2400;
/**
* Zero slope ending for animations.
*
* @type {number}
* @constant
*/
const ZeroSlopeEnding = 2401;
/**
* Wrap around ending for animations.
*
* @type {number}
* @constant
*/
const WrapAroundEnding = 2402;
/**
* sRGB color space.
*
* @type {string}
* @constant
*/
const SRGBColorSpace = "srgb";
/**
* sRGB-linear color space.
*
* @type {string}
* @constant
*/
const LinearSRGBColorSpace = "srgb-linear";
/**
* Linear transfer function.
*
* @type {string}
* @constant
*/
const LinearTransfer = "linear";
/**
* sRGB transfer function.
*
* @type {string}
* @constant
*/
const SRGBTransfer = "srgb";
/**
* The contents are intended to be specified once by the application, and used many
* times as the source for drawing and image specification commands.
*
* @type {number}
* @constant
*/
const StaticDrawUsage = 35044;
/**
* WebGL coordinate system.
*
* @type {number}
* @constant
*/
const WebGLCoordinateSystem = 2e3;
/**
* This type represents mouse buttons and interaction types in context of controls.
*
* @typedef {Object} ConstantsMouse
* @property {number} LEFT - The left mouse button.
* @property {number} MIDDLE - The middle mouse button.
* @property {number} RIGHT - The right mouse button.
* @property {number} ROTATE - A rotate interaction.
* @property {number} DOLLY - A dolly interaction.
* @property {number} PAN - A pan interaction.
**/
/**
* This type represents touch interaction types in context of controls.
*
* @typedef {Object} ConstantsTouch
* @property {number} ROTATE - A rotate interaction.
* @property {number} PAN - A pan interaction.
* @property {number} DOLLY_PAN - The dolly-pan interaction.
* @property {number} DOLLY_ROTATE - A dolly-rotate interaction.
**/
/**
* This type represents the different timestamp query types.
*
* @typedef {Object} ConstantsTimestampQuery
* @property {string} COMPUTE - A `compute` timestamp query.
* @property {string} RENDER - A `render` timestamp query.
**/
/**
* Represents the different interpolation sampling types.
*
* @typedef {Object} ConstantsInterpolationSamplingType
* @property {string} PERSPECTIVE - Perspective-correct interpolation.
* @property {string} LINEAR - Linear interpolation.
* @property {string} FLAT - Flat interpolation.
*/
/**
* Represents the different interpolation sampling modes.
*
* @typedef {Object} ConstantsInterpolationSamplingMode
* @property {string} NORMAL - Normal sampling mode.
* @property {string} CENTROID - Centroid sampling mode.
* @property {string} SAMPLE - Sample-specific sampling mode.
* @property {string} FIRST - Flat interpolation using the first vertex.
* @property {string} EITHER - Flat interpolation using either vertex.
*/
/**
* Represents the refresh types of render objects.
*
* @typedef {Object} ConstantsRenderObjectRefreshType
* @property {number} NONE - No refresh required.
* @property {number} SHARED - Only shared uniform buffers require an update.
* @property {number} FULL - The render object requires a full refresh.
*/
/**
* Checks if an array contains values that require Uint32 representation.
*
* This function determines whether the array contains any values >= 65535,
* which would require a Uint32Array rather than a Uint16Array for proper storage.
* The function iterates from the end of the array, assuming larger values are
* typically located at the end.
*
* @private
* @param {Array<number>} array - The array to check.
* @return {boolean} True if the array contains values >= 65535, false otherwise.
*/
function arrayNeedsUint32(array) {
	for (let i = array.length - 1; i >= 0; --i) if (array[i] >= 65535) return true;
	return false;
}
/**
* Map of typed array constructor names to their constructors.
* This mapping enables dynamic creation of typed arrays based on string type names.
*
* @private
* @constant
* @type {Object<string, TypedArrayConstructor>}
*/
const TYPED_ARRAYS = {
	Int8Array,
	Uint8Array,
	Uint8ClampedArray,
	Int16Array,
	Uint16Array,
	Int32Array,
	Uint32Array,
	Float32Array,
	Float64Array
};
if (typeof Float16Array !== "undefined") TYPED_ARRAYS.Float16Array = Float16Array;
/**
* Returns `true` if the given object is a typed array.
*
* @param {any} array - The object to check.
* @return {boolean} Whether the given object is a typed array.
*/
function isTypedArray(array) {
	return ArrayBuffer.isView(array) && !(array instanceof DataView);
}
/**
* Creates an XHTML element with the specified tag name.
*
* This function uses the XHTML namespace to create DOM elements,
* ensuring proper element creation in XML-based contexts.
*
* @private
* @param {string} name - The tag name of the element to create (e.g., 'canvas', 'div').
* @return {HTMLElement} The created XHTML element.
*/
function createElementNS(name) {
	return document.createElementNS("http://www.w3.org/1999/xhtml", name);
}
/**
* Internal cache for tracking warning messages to prevent duplicate warnings.
*
* @private
* @type {Object<string, boolean>}
*/
const _cache = {};
/**
* Enhances log/warn/error messages related to TSL.
*
* @param {Array<any>} params - The original message parameters.
* @returns {Array<any>} The filtered and enhanced message parameters.
*/
function enhanceLogMessage(params) {
	const message = params[0];
	if (typeof message === "string" && message.startsWith("TSL:")) {
		const stackTrace = params[1];
		if (stackTrace && stackTrace.isStackTrace) params[0] += " " + stackTrace.getLocation();
		else params[1] = "Stack trace not available. Enable \"THREE.Node.captureStackTrace\" to capture stack traces.";
	}
	return params;
}
/**
* Logs a warning message with the 'THREE.' prefix.
*
* If a custom console function is set via setConsoleFunction(), it will be used
* instead of the native console.warn. The first parameter is treated as the
* method name and is automatically prefixed with 'THREE.'.
*
* @param {...any} params - The message components. The first param is used as
*                          the method name and prefixed with 'THREE.'.
*/
function warn(...params) {
	params = enhanceLogMessage(params);
	const message = "THREE." + params.shift();
	{
		const stackTrace = params[0];
		if (stackTrace && stackTrace.isStackTrace) console.warn(stackTrace.getError(message));
		else console.warn(message, ...params);
	}
}
/**
* Logs an error message with the 'THREE.' prefix.
*
* If a custom console function is set via setConsoleFunction(), it will be used
* instead of the native console.error. The first parameter is treated as the
* method name and is automatically prefixed with 'THREE.'.
*
* @param {...any} params - The message components. The first param is used as
*                          the method name and prefixed with 'THREE.'.
*/
function error(...params) {
	params = enhanceLogMessage(params);
	const message = "THREE." + params.shift();
	{
		const stackTrace = params[0];
		if (stackTrace && stackTrace.isStackTrace) console.error(stackTrace.getError(message));
		else console.error(message, ...params);
	}
}
/**
* Logs a warning message only once, preventing duplicate warnings.
*
* This function maintains an internal cache of warning messages and will only
* output each unique warning message once. Useful for warnings that may be
* triggered repeatedly but should only be shown to the user once.
*
* @param {...any} params - The warning message components.
*/
function warnOnce(...params) {
	const message = params.join(" ");
	if (message in _cache) return;
	_cache[message] = true;
	warn(...params);
}
/**
* This modules allows to dispatch event objects on custom JavaScript objects.
*
* Main repository: [eventdispatcher.js](https://github.com/mrdoob/eventdispatcher.js/)
*
* Code Example:
* ```js
* class Car extends EventDispatcher {
* 	start() {
*		this.dispatchEvent( { type: 'start', message: 'vroom vroom!' } );
*	}
*};
*
* // Using events with the custom object
* const car = new Car();
* car.addEventListener( 'start', function ( event ) {
* 	alert( event.message );
* } );
*
* car.start();
* ```
*/
var EventDispatcher = class {
	/**
	* Adds the given event listener to the given event type.
	*
	* @param {string} type - The type of event to listen to.
	* @param {Function} listener - The function that gets called when the event is fired.
	*/
	addEventListener(type, listener) {
		if (this._listeners === void 0) this._listeners = {};
		const listeners = this._listeners;
		if (listeners[type] === void 0) listeners[type] = [];
		if (listeners[type].indexOf(listener) === -1) listeners[type].push(listener);
	}
	/**
	* Returns `true` if the given event listener has been added to the given event type.
	*
	* @param {string} type - The type of event.
	* @param {Function} listener - The listener to check.
	* @return {boolean} Whether the given event listener has been added to the given event type.
	*/
	hasEventListener(type, listener) {
		const listeners = this._listeners;
		if (listeners === void 0) return false;
		return listeners[type] !== void 0 && listeners[type].indexOf(listener) !== -1;
	}
	/**
	* Removes the given event listener from the given event type.
	*
	* @param {string} type - The type of event.
	* @param {Function} listener - The listener to remove.
	*/
	removeEventListener(type, listener) {
		const listeners = this._listeners;
		if (listeners === void 0) return;
		const listenerArray = listeners[type];
		if (listenerArray !== void 0) {
			const index = listenerArray.indexOf(listener);
			if (index !== -1) listenerArray.splice(index, 1);
		}
	}
	/**
	* Dispatches an event object.
	*
	* @param {Object} event - The event that gets fired.
	*/
	dispatchEvent(event) {
		const listeners = this._listeners;
		if (listeners === void 0) return;
		const listenerArray = listeners[event.type];
		if (listenerArray !== void 0) {
			event.target = this;
			const array = listenerArray.slice(0);
			for (let i = 0, l = array.length; i < l; i++) array[i].call(this, event);
			event.target = null;
		}
	}
};
const _lut = [
	"00",
	"01",
	"02",
	"03",
	"04",
	"05",
	"06",
	"07",
	"08",
	"09",
	"0a",
	"0b",
	"0c",
	"0d",
	"0e",
	"0f",
	"10",
	"11",
	"12",
	"13",
	"14",
	"15",
	"16",
	"17",
	"18",
	"19",
	"1a",
	"1b",
	"1c",
	"1d",
	"1e",
	"1f",
	"20",
	"21",
	"22",
	"23",
	"24",
	"25",
	"26",
	"27",
	"28",
	"29",
	"2a",
	"2b",
	"2c",
	"2d",
	"2e",
	"2f",
	"30",
	"31",
	"32",
	"33",
	"34",
	"35",
	"36",
	"37",
	"38",
	"39",
	"3a",
	"3b",
	"3c",
	"3d",
	"3e",
	"3f",
	"40",
	"41",
	"42",
	"43",
	"44",
	"45",
	"46",
	"47",
	"48",
	"49",
	"4a",
	"4b",
	"4c",
	"4d",
	"4e",
	"4f",
	"50",
	"51",
	"52",
	"53",
	"54",
	"55",
	"56",
	"57",
	"58",
	"59",
	"5a",
	"5b",
	"5c",
	"5d",
	"5e",
	"5f",
	"60",
	"61",
	"62",
	"63",
	"64",
	"65",
	"66",
	"67",
	"68",
	"69",
	"6a",
	"6b",
	"6c",
	"6d",
	"6e",
	"6f",
	"70",
	"71",
	"72",
	"73",
	"74",
	"75",
	"76",
	"77",
	"78",
	"79",
	"7a",
	"7b",
	"7c",
	"7d",
	"7e",
	"7f",
	"80",
	"81",
	"82",
	"83",
	"84",
	"85",
	"86",
	"87",
	"88",
	"89",
	"8a",
	"8b",
	"8c",
	"8d",
	"8e",
	"8f",
	"90",
	"91",
	"92",
	"93",
	"94",
	"95",
	"96",
	"97",
	"98",
	"99",
	"9a",
	"9b",
	"9c",
	"9d",
	"9e",
	"9f",
	"a0",
	"a1",
	"a2",
	"a3",
	"a4",
	"a5",
	"a6",
	"a7",
	"a8",
	"a9",
	"aa",
	"ab",
	"ac",
	"ad",
	"ae",
	"af",
	"b0",
	"b1",
	"b2",
	"b3",
	"b4",
	"b5",
	"b6",
	"b7",
	"b8",
	"b9",
	"ba",
	"bb",
	"bc",
	"bd",
	"be",
	"bf",
	"c0",
	"c1",
	"c2",
	"c3",
	"c4",
	"c5",
	"c6",
	"c7",
	"c8",
	"c9",
	"ca",
	"cb",
	"cc",
	"cd",
	"ce",
	"cf",
	"d0",
	"d1",
	"d2",
	"d3",
	"d4",
	"d5",
	"d6",
	"d7",
	"d8",
	"d9",
	"da",
	"db",
	"dc",
	"dd",
	"de",
	"df",
	"e0",
	"e1",
	"e2",
	"e3",
	"e4",
	"e5",
	"e6",
	"e7",
	"e8",
	"e9",
	"ea",
	"eb",
	"ec",
	"ed",
	"ee",
	"ef",
	"f0",
	"f1",
	"f2",
	"f3",
	"f4",
	"f5",
	"f6",
	"f7",
	"f8",
	"f9",
	"fa",
	"fb",
	"fc",
	"fd",
	"fe",
	"ff"
];
/**
* Generate a [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier)
* (universally unique identifier).
*
* @return {string} The UUID.
*/
function generateUUID() {
	const d0 = Math.random() * 0xffffffff | 0;
	const d1 = Math.random() * 0xffffffff | 0;
	const d2 = Math.random() * 0xffffffff | 0;
	const d3 = Math.random() * 0xffffffff | 0;
	return (_lut[d0 & 255] + _lut[d0 >> 8 & 255] + _lut[d0 >> 16 & 255] + _lut[d0 >> 24 & 255] + "-" + _lut[d1 & 255] + _lut[d1 >> 8 & 255] + "-" + _lut[d1 >> 16 & 15 | 64] + _lut[d1 >> 24 & 255] + "-" + _lut[d2 & 63 | 128] + _lut[d2 >> 8 & 255] + "-" + _lut[d2 >> 16 & 255] + _lut[d2 >> 24 & 255] + _lut[d3 & 255] + _lut[d3 >> 8 & 255] + _lut[d3 >> 16 & 255] + _lut[d3 >> 24 & 255]).toLowerCase();
}
/**
* Clamps the given value between min and max.
*
* @param {number} value - The value to clamp.
* @param {number} min - The min value.
* @param {number} max - The max value.
* @return {number} The clamped value.
*/
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}
/**
* Computes the Euclidean modulo of the given parameters that
* is `( ( n % m ) + m ) % m`.
*
* @param {number} n - The first parameter.
* @param {number} m - The second parameter.
* @return {number} The Euclidean modulo.
*/
function euclideanModulo(n, m) {
	return (n % m + m) % m;
}
/**
* Returns a value linearly interpolated from two known points based on the given interval -
* `t = 0` will return `x` and `t = 1` will return `y`.
*
* @param {number} x - The start point
* @param {number} y - The end point.
* @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
* @return {number} The interpolated value.
*/
function lerp(x, y, t) {
	return (1 - t) * x + t * y;
}
/**
* Returns the factor used by {@link normalize} and {@link denormalize} for the given typed array,
* or `undefined` if the values are not scaled (float arrays) or the array type is not supported.
*
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number|undefined} The normalization factor.
*/
function getNormalizationScale(array) {
	switch (array.constructor) {
		case Uint32Array: return 0xffffffff;
		case Uint16Array: return 65535;
		case Uint8Array:
		case Uint8ClampedArray: return 255;
		case Int32Array: return 0x7fffffff;
		case Int16Array: return 32767;
		case Int8Array: return 127;
		default: return;
	}
}
/**
* Denormalizes the given value according to the given typed array.
*
* @param {number} value - The value to denormalize.
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number} The denormalized (float) value in the range `[0,1]` or `[-1,1]`
*/
function denormalize(value, array) {
	if (array.constructor === Float32Array || typeof Float16Array !== "undefined" && array.constructor === Float16Array) return value;
	const scale = getNormalizationScale(array);
	if (scale === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
	return Math.max(value / scale, -1);
}
/**
* Normalizes the given value according to the given typed array.
*
* @param {number} value - The float value in the range `[0,1]` or `[-1,1]` to normalize.
* @param {TypedArray} array - The typed array that defines the data type of the value.
* @return {number} The normalized value.
*/
function normalize(value, array) {
	if (array.constructor === Float32Array || typeof Float16Array !== "undefined" && array.constructor === Float16Array) return value;
	const scale = getNormalizationScale(array);
	if (scale === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
	return Math.round(value * scale);
}
/**
* Class representing a 2D vector. A 2D vector is an ordered pair of numbers
* (labeled x and y), which can be used to represent a number of things, such as:
*
* - A point in 2D space (i.e. a position on a plane).
* - A direction and length across a plane. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0)` to `(x, y)`
* and the direction is also measured from `(0, 0)` towards `(x, y)`.
* - Any arbitrary ordered pair of numbers.
*
* There are other things a 2D vector can be used to represent, such as
* momentum vectors, complex numbers and so on, however these are the most
* common uses in three.js.
*
* Iterating through a vector instance will yield its components `(x, y)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector2( 0, 1 );
*
* //no arguments; will be initialised to (0, 0)
* const b = new THREE.Vector2( );
*
* const d = a.distanceTo( b );
* ```
*/
var Vector2 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector2 = true;
	}
	/**
	* Constructs a new 2D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	*/
	constructor(x = 0, y = 0) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
	}
	/**
	* Alias for {@link Vector2#x}.
	*
	* @type {number}
	*/
	get width() {
		return this.x;
	}
	set width(value) {
		this.x = value;
	}
	/**
	* Alias for {@link Vector2#y}.
	*
	* @type {number}
	*/
	get height() {
		return this.y;
	}
	set height(value) {
		this.y = value;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @return {Vector2} A reference to this vector.
	*/
	set(x, y) {
		this.x = x;
		this.y = y;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector2} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value
	*
	* @param {number} x - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value
	*
	* @param {number} y - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y.
	* @param {number} value - The value to set.
	* @return {Vector2} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			default: throw new Error("THREE.Vector2: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			default: throw new Error("THREE.Vector2: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector2} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector2} v - The vector to copy.
	* @return {Vector2} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector2} v - The vector to add.
	* @return {Vector2} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector2} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector2} a - The first vector.
	* @param {Vector2} b - The second vector.
	* @return {Vector2} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector2} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector2} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector2} v - The vector to subtract.
	* @return {Vector2} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector2} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector2} a - The first vector.
	* @param {Vector2} b - The second vector.
	* @return {Vector2} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector2} v - The vector to multiply.
	* @return {Vector2} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector2} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		return this;
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector2} v - The vector to divide.
	* @return {Vector2} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector2} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* Multiplies this vector (with an implicit 1 as the 3rd component) by
	* the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to apply.
	* @return {Vector2} A reference to this vector.
	*/
	applyMatrix3(m) {
		const x = this.x, y = this.y;
		const e = m.elements;
		this.x = e[0] * x + e[3] * y + e[6];
		this.y = e[1] * x + e[4] * y + e[7];
		return this;
	}
	/**
	* If this vector's x or y value is greater than the given vector's x or y
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector2} v - The vector.
	* @return {Vector2} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		return this;
	}
	/**
	* If this vector's x or y value is less than the given vector's x or y
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector2} v - The vector.
	* @return {Vector2} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		return this;
	}
	/**
	* If this vector's x or y value is greater than the max vector's x or y
	* value, it is replaced by the corresponding value.
	* If this vector's x or y value is less than the min vector's x or y value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector2} min - The minimum x and y values.
	* @param {Vector2} max - The maximum x and y values in the desired range.
	* @return {Vector2} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		return this;
	}
	/**
	* If this vector's x or y values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x or y values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector2} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector2} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector2} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector2} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x and y = -y.
	*
	* @return {Vector2} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector2} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y;
	}
	/**
	* Calculates the cross product of this vector and the given one (in that order).
	*
	* @param {Vector2} v - The vector to compute the cross product with.
	* @return {number} The result of the cross product.
	*/
	cross(v) {
		return this.x * v.y - this.y * v.x;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0) to (x, y). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0) to (x, y).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector2} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Computes the angle in radians of this vector with respect to the positive x-axis.
	*
	* @return {number} The angle in radians.
	*/
	angle() {
		return Math.atan2(-this.y, -this.x) + Math.PI;
	}
	/**
	* Returns the angle between the given vector and this instance in radians.
	*
	* @param {Vector2} v - The vector to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(v) {
		const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
		if (denominator === 0) return Math.PI / 2;
		const theta = this.dot(v) / denominator;
		return Math.acos(clamp(theta, -1, 1));
	}
	/**
	* Computes the distance from the given vector to this instance.
	*
	* @param {Vector2} v - The vector to compute the distance to.
	* @return {number} The distance.
	*/
	distanceTo(v) {
		return Math.sqrt(this.distanceToSquared(v));
	}
	/**
	* Computes the squared distance from the given vector to this instance.
	* If you are just comparing the distance with another distance, you should compare
	* the distance squared instead as it is slightly more efficient to calculate.
	*
	* @param {Vector2} v - The vector to compute the squared distance to.
	* @return {number} The squared distance.
	*/
	distanceToSquared(v) {
		const dx = this.x - v.x, dy = this.y - v.y;
		return dx * dx + dy * dy;
	}
	/**
	* Computes the Manhattan distance from the given vector to this instance.
	*
	* @param {Vector2} v - The vector to compute the Manhattan distance to.
	* @return {number} The Manhattan distance.
	*/
	manhattanDistanceTo(v) {
		return Math.abs(this.x - v.x) + Math.abs(this.y - v.y);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector2} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector2} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector2} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector2} v1 - The first vector.
	* @param {Vector2} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector2} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector2} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]` and y
	* value to be `array[ offset + 1 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector2} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector2} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		return this;
	}
	/**
	* Rotates this vector around the given center by the given angle.
	*
	* @param {Vector2} center - The point around which to rotate.
	* @param {number} angle - The angle to rotate, in radians.
	* @return {Vector2} A reference to this vector.
	*/
	rotateAround(center, angle) {
		const c = Math.cos(angle), s = Math.sin(angle);
		const x = this.x - center.x;
		const y = this.y - center.y;
		this.x = x * c - y * s + center.x;
		this.y = x * s + y * c + center.y;
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector2} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
	}
};
/**
* Class for representing a Quaternion. Quaternions are used in three.js to represent rotations.
*
* Iterating through a vector instance will yield its components `(x, y, z, w)` in
* the corresponding order.
*
* Note that three.js expects Quaternions to be normalized.
* ```js
* const quaternion = new THREE.Quaternion();
* quaternion.setFromAxisAngle( new THREE.Vector3( 0, 1, 0 ), Math.PI / 2 );
*
* const vector = new THREE.Vector3( 1, 0, 0 );
* vector.applyQuaternion( quaternion );
* ```
*/
var Quaternion = class {
	/**
	* Constructs a new quaternion.
	*
	* @param {number} [x=0] - The x value of this quaternion.
	* @param {number} [y=0] - The y value of this quaternion.
	* @param {number} [z=0] - The z value of this quaternion.
	* @param {number} [w=1] - The w value of this quaternion.
	*/
	constructor(x = 0, y = 0, z = 0, w = 1) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isQuaternion = true;
		this._x = x;
		this._y = y;
		this._z = z;
		this._w = w;
	}
	/**
	* Interpolates between two quaternions via SLERP. This implementation assumes the
	* quaternion data are managed in flat arrays.
	*
	* @param {Array<number>} dst - The destination array.
	* @param {number} dstOffset - An offset into the destination array.
	* @param {Array<number>} src0 - The source array of the first quaternion.
	* @param {number} srcOffset0 - An offset into the first source array.
	* @param {Array<number>} src1 -  The source array of the second quaternion.
	* @param {number} srcOffset1 - An offset into the second source array.
	* @param {number} t - The interpolation factor. A value in the range `[0,1]` will interpolate. A value outside the range `[0,1]` will extrapolate.
	* @see {@link Quaternion#slerp}
	*/
	static slerpFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1, t) {
		let x0 = src0[srcOffset0 + 0], y0 = src0[srcOffset0 + 1], z0 = src0[srcOffset0 + 2], w0 = src0[srcOffset0 + 3];
		let x1 = src1[srcOffset1 + 0], y1 = src1[srcOffset1 + 1], z1 = src1[srcOffset1 + 2], w1 = src1[srcOffset1 + 3];
		if (w0 !== w1 || x0 !== x1 || y0 !== y1 || z0 !== z1) {
			let dot = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1;
			if (dot < 0) {
				x1 = -x1;
				y1 = -y1;
				z1 = -z1;
				w1 = -w1;
				dot = -dot;
			}
			let s = 1 - t;
			if (dot < .9995) {
				const theta = Math.acos(dot);
				const sin = Math.sin(theta);
				s = Math.sin(s * theta) / sin;
				t = Math.sin(t * theta) / sin;
				x0 = x0 * s + x1 * t;
				y0 = y0 * s + y1 * t;
				z0 = z0 * s + z1 * t;
				w0 = w0 * s + w1 * t;
			} else {
				x0 = x0 * s + x1 * t;
				y0 = y0 * s + y1 * t;
				z0 = z0 * s + z1 * t;
				w0 = w0 * s + w1 * t;
				const f = 1 / Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0 + w0 * w0);
				x0 *= f;
				y0 *= f;
				z0 *= f;
				w0 *= f;
			}
		}
		dst[dstOffset] = x0;
		dst[dstOffset + 1] = y0;
		dst[dstOffset + 2] = z0;
		dst[dstOffset + 3] = w0;
	}
	/**
	* Multiplies two quaternions. This implementation assumes the quaternion data are managed
	* in flat arrays.
	*
	* @param {Array<number>} dst - The destination array.
	* @param {number} dstOffset - An offset into the destination array.
	* @param {Array<number>} src0 - The source array of the first quaternion.
	* @param {number} srcOffset0 - An offset into the first source array.
	* @param {Array<number>} src1 -  The source array of the second quaternion.
	* @param {number} srcOffset1 - An offset into the second source array.
	* @return {Array<number>} The destination array.
	* @see {@link Quaternion#multiplyQuaternions}.
	*/
	static multiplyQuaternionsFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1) {
		const x0 = src0[srcOffset0];
		const y0 = src0[srcOffset0 + 1];
		const z0 = src0[srcOffset0 + 2];
		const w0 = src0[srcOffset0 + 3];
		const x1 = src1[srcOffset1];
		const y1 = src1[srcOffset1 + 1];
		const z1 = src1[srcOffset1 + 2];
		const w1 = src1[srcOffset1 + 3];
		dst[dstOffset] = x0 * w1 + w0 * x1 + y0 * z1 - z0 * y1;
		dst[dstOffset + 1] = y0 * w1 + w0 * y1 + z0 * x1 - x0 * z1;
		dst[dstOffset + 2] = z0 * w1 + w0 * z1 + x0 * y1 - y0 * x1;
		dst[dstOffset + 3] = w0 * w1 - x0 * x1 - y0 * y1 - z0 * z1;
		return dst;
	}
	/**
	* The x value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get x() {
		return this._x;
	}
	set x(value) {
		this._x = value;
		this._onChangeCallback();
	}
	/**
	* The y value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get y() {
		return this._y;
	}
	set y(value) {
		this._y = value;
		this._onChangeCallback();
	}
	/**
	* The z value of this quaternion.
	*
	* @type {number}
	* @default 0
	*/
	get z() {
		return this._z;
	}
	set z(value) {
		this._z = value;
		this._onChangeCallback();
	}
	/**
	* The w value of this quaternion.
	*
	* @type {number}
	* @default 1
	*/
	get w() {
		return this._w;
	}
	set w(value) {
		this._w = value;
		this._onChangeCallback();
	}
	/**
	* Sets the quaternion components.
	*
	* @param {number} x - The x value of this quaternion.
	* @param {number} y - The y value of this quaternion.
	* @param {number} z - The z value of this quaternion.
	* @param {number} w - The w value of this quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	set(x, y, z, w) {
		this._x = x;
		this._y = y;
		this._z = z;
		this._w = w;
		this._onChangeCallback();
		return this;
	}
	/**
	* Returns a new quaternion with copied values from this instance.
	*
	* @return {Quaternion} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._w);
	}
	/**
	* Copies the values of the given quaternion to this instance.
	*
	* @param {Quaternion} quaternion - The quaternion to copy.
	* @return {Quaternion} A reference to this quaternion.
	*/
	copy(quaternion) {
		this._x = quaternion.x;
		this._y = quaternion.y;
		this._z = quaternion.z;
		this._w = quaternion.w;
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the rotation specified by the given
	* Euler angles.
	*
	* @param {Euler} euler - The Euler angles.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromEuler(euler, update = true) {
		const x = euler._x, y = euler._y, z = euler._z, order = euler._order;
		const cos = Math.cos;
		const sin = Math.sin;
		const c1 = cos(x / 2);
		const c2 = cos(y / 2);
		const c3 = cos(z / 2);
		const s1 = sin(x / 2);
		const s2 = sin(y / 2);
		const s3 = sin(z / 2);
		switch (order) {
			case "XYZ":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "YXZ":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			case "ZXY":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "ZYX":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			case "YZX":
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
				break;
			case "XZY":
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
				break;
			default: warn("Quaternion: .setFromEuler() encountered an unknown order: " + order);
		}
		if (update === true) this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the given axis and angle.
	*
	* @param {Vector3} axis - The normalized axis.
	* @param {number} angle - The angle in radians.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromAxisAngle(axis, angle) {
		const halfAngle = angle / 2, s = Math.sin(halfAngle);
		this._x = axis.x * s;
		this._y = axis.y * s;
		this._z = axis.z * s;
		this._w = Math.cos(halfAngle);
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion from the given rotation matrix.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromRotationMatrix(m) {
		const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], trace = m11 + m22 + m33;
		if (trace > 0) {
			const s = .5 / Math.sqrt(trace + 1);
			this._w = .25 / s;
			this._x = (m32 - m23) * s;
			this._y = (m13 - m31) * s;
			this._z = (m21 - m12) * s;
		} else if (m11 > m22 && m11 > m33) {
			const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
			this._w = (m32 - m23) / s;
			this._x = .25 * s;
			this._y = (m12 + m21) / s;
			this._z = (m13 + m31) / s;
		} else if (m22 > m33) {
			const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
			this._w = (m13 - m31) / s;
			this._x = (m12 + m21) / s;
			this._y = .25 * s;
			this._z = (m23 + m32) / s;
		} else {
			const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
			this._w = (m21 - m12) / s;
			this._x = (m13 + m31) / s;
			this._y = (m23 + m32) / s;
			this._z = .25 * s;
		}
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets this quaternion to the rotation required to rotate the direction vector
	* `vFrom` to the direction vector `vTo`.
	*
	* @param {Vector3} vFrom - The first (normalized) direction vector.
	* @param {Vector3} vTo - The second (normalized) direction vector.
	* @return {Quaternion} A reference to this quaternion.
	*/
	setFromUnitVectors(vFrom, vTo) {
		let r = vFrom.dot(vTo) + 1;
		if (r < 1e-8) {
			r = 0;
			if (Math.abs(vFrom.x) > Math.abs(vFrom.z)) {
				this._x = -vFrom.y;
				this._y = vFrom.x;
				this._z = 0;
				this._w = r;
			} else {
				this._x = 0;
				this._y = -vFrom.z;
				this._z = vFrom.y;
				this._w = r;
			}
		} else {
			this._x = vFrom.y * vTo.z - vFrom.z * vTo.y;
			this._y = vFrom.z * vTo.x - vFrom.x * vTo.z;
			this._z = vFrom.x * vTo.y - vFrom.y * vTo.x;
			this._w = r;
		}
		return this.normalize();
	}
	/**
	* Returns the angle between this quaternion and the given one in radians.
	*
	* @param {Quaternion} q - The quaternion to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(q) {
		return 2 * Math.acos(Math.abs(clamp(this.dot(q), -1, 1)));
	}
	/**
	* Rotates this quaternion by a given angular step to the given quaternion.
	* The method ensures that the final quaternion will not overshoot `q`.
	*
	* @param {Quaternion} q - The target quaternion.
	* @param {number} step - The angular step in radians.
	* @return {Quaternion} A reference to this quaternion.
	*/
	rotateTowards(q, step) {
		const angle = this.angleTo(q);
		if (angle === 0) return this;
		const t = Math.min(1, step / angle);
		this.slerp(q, t);
		return this;
	}
	/**
	* Sets this quaternion to the identity quaternion; that is, to the
	* quaternion that represents "no rotation".
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	identity() {
		return this.set(0, 0, 0, 1);
	}
	/**
	* Inverts this quaternion via {@link Quaternion#conjugate}. The
	* quaternion is assumed to have unit length.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	invert() {
		return this.conjugate();
	}
	/**
	* Returns the rotational conjugate of this quaternion. The conjugate of a
	* quaternion represents the same rotation in the opposite direction about
	* the rotational axis.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	conjugate() {
		this._x *= -1;
		this._y *= -1;
		this._z *= -1;
		this._onChangeCallback();
		return this;
	}
	/**
	* Calculates the dot product of this quaternion and the given one.
	*
	* @param {Quaternion} v - The quaternion to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this._x * v._x + this._y * v._y + this._z * v._z + this._w * v._w;
	}
	/**
	* Computes the squared Euclidean length (straight-line length) of this quaternion,
	* considered as a 4 dimensional vector. This can be useful if you are comparing the
	* lengths of two quaternions, as this is a slightly more efficient calculation than
	* {@link Quaternion#length}.
	*
	* @return {number} The squared Euclidean length.
	*/
	lengthSq() {
		return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
	}
	/**
	* Computes the Euclidean length (straight-line length) of this quaternion,
	* considered as a 4 dimensional vector.
	*
	* @return {number} The Euclidean length.
	*/
	length() {
		return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
	}
	/**
	* Normalizes this quaternion - that is, calculated the quaternion that performs
	* the same rotation as this one, but has a length equal to `1`.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	normalize() {
		let l = this.length();
		if (l === 0) {
			this._x = 0;
			this._y = 0;
			this._z = 0;
			this._w = 1;
		} else {
			l = 1 / l;
			this._x = this._x * l;
			this._y = this._y * l;
			this._z = this._z * l;
			this._w = this._w * l;
		}
		this._onChangeCallback();
		return this;
	}
	/**
	* Multiplies this quaternion by the given one.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	multiply(q) {
		return this.multiplyQuaternions(this, q);
	}
	/**
	* Pre-multiplies this quaternion by the given one.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	premultiply(q) {
		return this.multiplyQuaternions(q, this);
	}
	/**
	* Multiplies the given quaternions and stores the result in this instance.
	*
	* @param {Quaternion} a - The first quaternion.
	* @param {Quaternion} b - The second quaternion.
	* @return {Quaternion} A reference to this quaternion.
	*/
	multiplyQuaternions(a, b) {
		const qax = a._x, qay = a._y, qaz = a._z, qaw = a._w;
		const qbx = b._x, qby = b._y, qbz = b._z, qbw = b._w;
		this._x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
		this._y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
		this._z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
		this._w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
		this._onChangeCallback();
		return this;
	}
	/**
	* Performs a spherical linear interpolation between this quaternion and the target quaternion.
	*
	* @param {Quaternion} qb - The target quaternion.
	* @param {number} t - The interpolation factor. A value in the range `[0,1]` will interpolate. A value outside the range `[0,1]` will extrapolate.
	* @return {Quaternion} A reference to this quaternion.
	*/
	slerp(qb, t) {
		let x = qb._x, y = qb._y, z = qb._z, w = qb._w;
		let dot = this.dot(qb);
		if (dot < 0) {
			x = -x;
			y = -y;
			z = -z;
			w = -w;
			dot = -dot;
		}
		let s = 1 - t;
		if (dot < .9995) {
			const theta = Math.acos(dot);
			const sin = Math.sin(theta);
			s = Math.sin(s * theta) / sin;
			t = Math.sin(t * theta) / sin;
			this._x = this._x * s + x * t;
			this._y = this._y * s + y * t;
			this._z = this._z * s + z * t;
			this._w = this._w * s + w * t;
			this._onChangeCallback();
		} else {
			this._x = this._x * s + x * t;
			this._y = this._y * s + y * t;
			this._z = this._z * s + z * t;
			this._w = this._w * s + w * t;
			this.normalize();
		}
		return this;
	}
	/**
	* Performs a spherical linear interpolation between the given quaternions
	* and stores the result in this quaternion.
	*
	* @param {Quaternion} qa - The source quaternion.
	* @param {Quaternion} qb - The target quaternion.
	* @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
	* @return {Quaternion} A reference to this quaternion.
	*/
	slerpQuaternions(qa, qb, t) {
		return this.copy(qa).slerp(qb, t);
	}
	/**
	* Sets this quaternion to a uniformly random, normalized quaternion.
	*
	* @return {Quaternion} A reference to this quaternion.
	*/
	random() {
		const theta1 = 2 * Math.PI * Math.random();
		const theta2 = 2 * Math.PI * Math.random();
		const x0 = Math.random();
		const r1 = Math.sqrt(1 - x0);
		const r2 = Math.sqrt(x0);
		return this.set(r1 * Math.sin(theta1), r1 * Math.cos(theta1), r2 * Math.sin(theta2), r2 * Math.cos(theta2));
	}
	/**
	* Returns `true` if this quaternion is equal with the given one.
	*
	* @param {Quaternion} quaternion - The quaternion to test for equality.
	* @return {boolean} Whether this quaternion is equal with the given one.
	*/
	equals(quaternion) {
		return quaternion._x === this._x && quaternion._y === this._y && quaternion._z === this._z && quaternion._w === this._w;
	}
	/**
	* Sets this quaternion's components from the given array.
	*
	* @param {Array<number>} array - An array holding the quaternion component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Quaternion} A reference to this quaternion.
	*/
	fromArray(array, offset = 0) {
		this._x = array[offset];
		this._y = array[offset + 1];
		this._z = array[offset + 2];
		this._w = array[offset + 3];
		this._onChangeCallback();
		return this;
	}
	/**
	* Writes the components of this quaternion to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the quaternion components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The quaternion components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this._x;
		array[offset + 1] = this._y;
		array[offset + 2] = this._z;
		array[offset + 3] = this._w;
		return array;
	}
	/**
	* Sets the components of this quaternion from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding quaternion data.
	* @param {number} index - The index into the attribute.
	* @return {Quaternion} A reference to this quaternion.
	*/
	fromBufferAttribute(attribute, index) {
		this._x = attribute.getX(index);
		this._y = attribute.getY(index);
		this._z = attribute.getZ(index);
		this._w = attribute.getW(index);
		this._onChangeCallback();
		return this;
	}
	/**
	* This methods defines the serialization result of this class. Returns the
	* numerical elements of this quaternion in an array of format `[x, y, z, w]`.
	*
	* @return {Array<number>} The serialized quaternion.
	*/
	toJSON() {
		return this.toArray();
	}
	_onChange(callback) {
		this._onChangeCallback = callback;
		return this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x;
		yield this._y;
		yield this._z;
		yield this._w;
	}
};
/**
* Class representing a 3D vector. A 3D vector is an ordered triplet of numbers
* (labeled x, y and z), which can be used to represent a number of things, such as:
*
* - A point in 3D space.
* - A direction and length in 3D space. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0, 0)` to `(x, y, z)`
* and the direction is also measured from `(0, 0, 0)` towards `(x, y, z)`.
* - Any arbitrary ordered triplet of numbers.
*
* There are other things a 3D vector can be used to represent, such as
* momentum vectors and so on, however these are the most
* common uses in three.js.
*
* Iterating through a vector instance will yield its components `(x, y, z)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector3( 0, 1, 0 );
*
* //no arguments; will be initialised to (0, 0, 0)
* const b = new THREE.Vector3( );
*
* const d = a.distanceTo( b );
* ```
*/
var Vector3 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector3 = true;
	}
	/**
	* Constructs a new 3D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	* @param {number} [z=0] - The z value of this vector.
	*/
	constructor(x = 0, y = 0, z = 0) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
		/**
		* The z value of this vector.
		*
		* @type {number}
		*/
		this.z = z;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @param {number} z - The value of the z component.
	* @return {Vector3} A reference to this vector.
	*/
	set(x, y, z) {
		if (z === void 0) z = this.z;
		this.x = x;
		this.y = y;
		this.z = z;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector3} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		this.z = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value.
	*
	* @param {number} x - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value.
	*
	* @param {number} y - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Sets the vector's z component to the given value.
	*
	* @param {number} z - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setZ(z) {
		this.z = z;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
	* @param {number} value - The value to set.
	* @return {Vector3} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			case 2:
				this.z = value;
				break;
			default: throw new Error("THREE.Vector3: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			default: throw new Error("THREE.Vector3: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector3} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y, this.z);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector3} v - The vector to copy.
	* @return {Vector3} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		this.z = v.z;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector3} v - The vector to add.
	* @return {Vector3} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		this.z += v.z;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector3} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		this.z += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		this.z = a.z + b.z;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector3|Vector4} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector3} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		this.z += v.z * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector3} v - The vector to subtract.
	* @return {Vector3} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		this.z -= v.z;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector3} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		this.z -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		this.z = a.z - b.z;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector3} v - The vector to multiply.
	* @return {Vector3} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		this.z *= v.z;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector3} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		this.z *= scalar;
		return this;
	}
	/**
	* Multiplies the given vectors and stores the result in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	multiplyVectors(a, b) {
		this.x = a.x * b.x;
		this.y = a.y * b.y;
		this.z = a.z * b.z;
		return this;
	}
	/**
	* Applies the given Euler rotation to this vector.
	*
	* @param {Euler} euler - The Euler angles.
	* @return {Vector3} A reference to this vector.
	*/
	applyEuler(euler) {
		return this.applyQuaternion(_quaternion$5.setFromEuler(euler));
	}
	/**
	* Applies a rotation specified by an axis and an angle to this vector.
	*
	* @param {Vector3} axis - A normalized vector representing the rotation axis.
	* @param {number} angle - The angle in radians.
	* @return {Vector3} A reference to this vector.
	*/
	applyAxisAngle(axis, angle) {
		return this.applyQuaternion(_quaternion$5.setFromAxisAngle(axis, angle));
	}
	/**
	* Multiplies this vector with the given 3x3 matrix.
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	applyMatrix3(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		this.x = e[0] * x + e[3] * y + e[6] * z;
		this.y = e[1] * x + e[4] * y + e[7] * z;
		this.z = e[2] * x + e[5] * y + e[8] * z;
		return this;
	}
	/**
	* Multiplies this vector by the given normal matrix and normalizes
	* the result.
	*
	* @param {Matrix3} m - The normal matrix.
	* @return {Vector3} A reference to this vector.
	*/
	applyNormalMatrix(m) {
		return this.applyMatrix3(m).normalize();
	}
	/**
	* Multiplies this vector (with an implicit 1 in the 4th dimension) by m, and
	* divides by perspective.
	*
	* @param {Matrix4} m - The matrix to apply.
	* @return {Vector3} A reference to this vector.
	*/
	applyMatrix4(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
		this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
		this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
		this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
		return this;
	}
	/**
	* Applies the given Quaternion to this vector.
	*
	* @param {Quaternion} q - The Quaternion (assumed to be normalized).
	* @return {Vector3} A reference to this vector.
	*/
	applyQuaternion(q) {
		const vx = this.x, vy = this.y, vz = this.z;
		const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
		const tx = 2 * (qy * vz - qz * vy);
		const ty = 2 * (qz * vx - qx * vz);
		const tz = 2 * (qx * vy - qy * vx);
		this.x = vx + qw * tx + qy * tz - qz * ty;
		this.y = vy + qw * ty + qz * tx - qx * tz;
		this.z = vz + qw * tz + qx * ty - qy * tx;
		return this;
	}
	/**
	* Projects this vector from world space into the camera's normalized
	* device coordinate (NDC) space.
	*
	* @param {Camera} camera - The camera.
	* @return {Vector3} A reference to this vector.
	*/
	project(camera) {
		return this.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
	}
	/**
	* Unprojects this vector from the camera's normalized device coordinate (NDC)
	* space into world space.
	*
	* @param {Camera} camera - The camera.
	* @return {Vector3} A reference to this vector.
	*/
	unproject(camera) {
		return this.applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld);
	}
	/**
	* Transforms this vector by the upper left 3x3 sub-matrix of the given 4x4 matrix,
	* and normalizes the result.
	*
	* @param {Matrix4} m - The matrix.
	* @return {Vector3} A reference to this vector.
	*/
	transformDirection(m) {
		const x = this.x, y = this.y, z = this.z;
		const e = m.elements;
		this.x = e[0] * x + e[4] * y + e[8] * z;
		this.y = e[1] * x + e[5] * y + e[9] * z;
		this.z = e[2] * x + e[6] * y + e[10] * z;
		return this.normalize();
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector3} v - The vector to divide.
	* @return {Vector3} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		this.z /= v.z;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector3} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* If this vector's x, y or z value is greater than the given vector's x, y or z
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector3} v - The vector.
	* @return {Vector3} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		this.z = Math.min(this.z, v.z);
		return this;
	}
	/**
	* If this vector's x, y or z value is less than the given vector's x, y or z
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector3} v - The vector.
	* @return {Vector3} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		this.z = Math.max(this.z, v.z);
		return this;
	}
	/**
	* If this vector's x, y or z value is greater than the max vector's x, y or z
	* value, it is replaced by the corresponding value.
	* If this vector's x, y or z value is less than the min vector's x, y or z value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector3} min - The minimum x, y and z values.
	* @param {Vector3} max - The maximum x, y and z values in the desired range.
	* @return {Vector3} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		this.z = clamp(this.z, min.z, max.z);
		return this;
	}
	/**
	* If this vector's x, y or z values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x, y or z values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector3} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		this.z = clamp(this.z, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector3} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		this.z = Math.floor(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		this.z = Math.ceil(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector3} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		this.z = Math.round(this.z);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector3} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		this.z = Math.trunc(this.z);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x, y = -y and z = -z.
	*
	* @return {Vector3} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		this.z = -this.z;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector3} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y + this.z * v.z;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0, 0) to (x, y, z). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0, 0) to (x, y, z).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector3} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector3} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector3} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector3} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		this.z += (v.z - this.z) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector3} v1 - The first vector.
	* @param {Vector3} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector3} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		this.z = v1.z + (v2.z - v1.z) * alpha;
		return this;
	}
	/**
	* Calculates the cross product of this vector and the given one (in that order)
	* and stores the result in this instance.
	*
	* @param {Vector3} v - The vector to compute the cross product with.
	* @return {Vector3} A reference to this vector.
	*/
	cross(v) {
		return this.crossVectors(this, v);
	}
	/**
	* Calculates the cross product of the given vectors and stores the result
	* in this instance.
	*
	* @param {Vector3} a - The first vector.
	* @param {Vector3} b - The second vector.
	* @return {Vector3} A reference to this vector.
	*/
	crossVectors(a, b) {
		const ax = a.x, ay = a.y, az = a.z;
		const bx = b.x, by = b.y, bz = b.z;
		this.x = ay * bz - az * by;
		this.y = az * bx - ax * bz;
		this.z = ax * by - ay * bx;
		return this;
	}
	/**
	* Projects this vector onto the given one.
	*
	* @param {Vector3} v - The vector to project to.
	* @return {Vector3} A reference to this vector.
	*/
	projectOnVector(v) {
		const denominator = v.lengthSq();
		if (denominator === 0) return this.set(0, 0, 0);
		const scalar = v.dot(this) / denominator;
		return this.copy(v).multiplyScalar(scalar);
	}
	/**
	* Projects this vector onto a plane by subtracting this
	* vector projected onto the plane's normal from this vector.
	*
	* @param {Vector3} planeNormal - The plane normal.
	* @return {Vector3} A reference to this vector.
	*/
	projectOnPlane(planeNormal) {
		_vector$c.copy(this).projectOnVector(planeNormal);
		return this.sub(_vector$c);
	}
	/**
	* Reflects this vector off a plane orthogonal to the given normal vector.
	*
	* @param {Vector3} normal - The (normalized) normal vector.
	* @return {Vector3} A reference to this vector.
	*/
	reflect(normal) {
		return this.sub(_vector$c.copy(normal).multiplyScalar(2 * this.dot(normal)));
	}
	/**
	* Returns the angle between the given vector and this instance in radians.
	*
	* @param {Vector3} v - The vector to compute the angle with.
	* @return {number} The angle in radians.
	*/
	angleTo(v) {
		const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
		if (denominator === 0) return Math.PI / 2;
		const theta = this.dot(v) / denominator;
		return Math.acos(clamp(theta, -1, 1));
	}
	/**
	* Computes the distance from the given vector to this instance.
	*
	* @param {Vector3} v - The vector to compute the distance to.
	* @return {number} The distance.
	*/
	distanceTo(v) {
		return Math.sqrt(this.distanceToSquared(v));
	}
	/**
	* Computes the squared distance from the given vector to this instance.
	* If you are just comparing the distance with another distance, you should compare
	* the distance squared instead as it is slightly more efficient to calculate.
	*
	* @param {Vector3} v - The vector to compute the squared distance to.
	* @return {number} The squared distance.
	*/
	distanceToSquared(v) {
		const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
		return dx * dx + dy * dy + dz * dz;
	}
	/**
	* Computes the Manhattan distance from the given vector to this instance.
	*
	* @param {Vector3} v - The vector to compute the Manhattan distance to.
	* @return {number} The Manhattan distance.
	*/
	manhattanDistanceTo(v) {
		return Math.abs(this.x - v.x) + Math.abs(this.y - v.y) + Math.abs(this.z - v.z);
	}
	/**
	* Sets the vector components from the given spherical coordinates.
	*
	* @param {Spherical} s - The spherical coordinates.
	* @return {Vector3} A reference to this vector.
	*/
	setFromSpherical(s) {
		return this.setFromSphericalCoords(s.radius, s.phi, s.theta);
	}
	/**
	* Sets the vector components from the given spherical coordinates.
	*
	* @param {number} radius - The radius.
	* @param {number} phi - The phi angle in radians.
	* @param {number} theta - The theta angle in radians.
	* @return {Vector3} A reference to this vector.
	*/
	setFromSphericalCoords(radius, phi, theta) {
		const sinPhiRadius = Math.sin(phi) * radius;
		this.x = sinPhiRadius * Math.sin(theta);
		this.y = Math.cos(phi) * radius;
		this.z = sinPhiRadius * Math.cos(theta);
		return this;
	}
	/**
	* Sets the vector components from the given cylindrical coordinates.
	*
	* @param {Cylindrical} c - The cylindrical coordinates.
	* @return {Vector3} A reference to this vector.
	*/
	setFromCylindrical(c) {
		return this.setFromCylindricalCoords(c.radius, c.theta, c.y);
	}
	/**
	* Sets the vector components from the given cylindrical coordinates.
	*
	* @param {number} radius - The radius.
	* @param {number} theta - The theta angle in radians.
	* @param {number} y - The y value.
	* @return {Vector3} A reference to this vector.
	*/
	setFromCylindricalCoords(radius, theta, y) {
		this.x = radius * Math.sin(theta);
		this.y = y;
		this.z = radius * Math.cos(theta);
		return this;
	}
	/**
	* Sets the vector components to the position elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixPosition(m) {
		const e = m.elements;
		this.x = e[12];
		this.y = e[13];
		this.z = e[14];
		return this;
	}
	/**
	* Sets the vector components to the scale elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixScale(m) {
		const sx = this.setFromMatrixColumn(m, 0).length();
		const sy = this.setFromMatrixColumn(m, 1).length();
		const sz = this.setFromMatrixColumn(m, 2).length();
		this.x = sx;
		this.y = sy;
		this.z = sz;
		return this;
	}
	/**
	* Sets the vector components from the specified matrix column.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @param {number} index - The column index.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrixColumn(m, index) {
		return this.fromArray(m.elements, index * 4);
	}
	/**
	* Sets the vector components from the specified matrix column.
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @param {number} index - The column index.
	* @return {Vector3} A reference to this vector.
	*/
	setFromMatrix3Column(m, index) {
		return this.fromArray(m.elements, index * 3);
	}
	/**
	* Sets the vector components from the given Euler angles.
	*
	* @param {Euler} e - The Euler angles to set.
	* @return {Vector3} A reference to this vector.
	*/
	setFromEuler(e) {
		this.x = e._x;
		this.y = e._y;
		this.z = e._z;
		return this;
	}
	/**
	* Sets the vector components from the RGB components of the
	* given color.
	*
	* @param {Color} c - The color to set.
	* @return {Vector3} A reference to this vector.
	*/
	setFromColor(c) {
		this.x = c.r;
		this.y = c.g;
		this.z = c.b;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector3} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y && v.z === this.z;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`
	* and z value to be `array[ offset + 2 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector3} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		this.z = array[offset + 2];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		array[offset + 2] = this.z;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector3} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		this.z = attribute.getZ(index);
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector3} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		this.z = Math.random();
		return this;
	}
	/**
	* Sets this vector to a uniformly random point on a unit sphere.
	*
	* @return {Vector3} A reference to this vector.
	*/
	randomDirection() {
		const theta = Math.random() * Math.PI * 2;
		const u = Math.random() * 2 - 1;
		const c = Math.sqrt(1 - u * u);
		this.x = c * Math.cos(theta);
		this.y = u;
		this.z = c * Math.sin(theta);
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
		yield this.z;
	}
};
const _vector$c = /*@__PURE__*/ new Vector3();
const _quaternion$5 = /*@__PURE__*/ new Quaternion();
/**
* Represents a 3x3 matrix.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix3#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix3#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix3();
* m.set( 11, 12, 13,
*        21, 22, 23,
*        31, 32, 33 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21, 31,
*                12, 22, 32,
*                13, 23, 33 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix3 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix3 = true;
	}
	/**
	* Constructs a new 3x3 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	*/
	constructor(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n13, n21, n22, n23, n31, n32, n33);
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @return {Matrix3} A reference to this matrix.
	*/
	set(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
		const te = this.elements;
		te[0] = n11;
		te[1] = n21;
		te[2] = n31;
		te[3] = n12;
		te[4] = n22;
		te[5] = n32;
		te[6] = n13;
		te[7] = n23;
		te[8] = n33;
		return this;
	}
	/**
	* Sets this matrix to the 3x3 identity matrix.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 0, 1, 0, 0, 0, 1);
		return this;
	}
	/**
	* Copies the values of the given matrix to this instance.
	*
	* @param {Matrix3} m - The matrix to copy.
	* @return {Matrix3} A reference to this matrix.
	*/
	copy(m) {
		const te = this.elements;
		const me = m.elements;
		te[0] = me[0];
		te[1] = me[1];
		te[2] = me[2];
		te[3] = me[3];
		te[4] = me[4];
		te[5] = me[5];
		te[6] = me[6];
		te[7] = me[7];
		te[8] = me[8];
		return this;
	}
	/**
	* Extracts the basis of this matrix into the three axis vectors provided.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	extractBasis(xAxis, yAxis, zAxis) {
		xAxis.setFromMatrix3Column(this, 0);
		yAxis.setFromMatrix3Column(this, 1);
		zAxis.setFromMatrix3Column(this, 2);
		return this;
	}
	/**
	* Set this matrix to the upper 3x3 matrix of the given 4x4 matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	setFromMatrix4(m) {
		const me = m.elements;
		this.set(me[0], me[4], me[8], me[1], me[5], me[9], me[2], me[6], me[10]);
		return this;
	}
	/**
	* Post-multiplies this matrix by the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to multiply with.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiply(m) {
		return this.multiplyMatrices(this, m);
	}
	/**
	* Pre-multiplies this matrix by the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix to multiply with.
	* @return {Matrix3} A reference to this matrix.
	*/
	premultiply(m) {
		return this.multiplyMatrices(m, this);
	}
	/**
	* Multiples the given 3x3 matrices and stores the result
	* in this matrix.
	*
	* @param {Matrix3} a - The first matrix.
	* @param {Matrix3} b - The second matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiplyMatrices(a, b) {
		const ae = a.elements;
		const be = b.elements;
		const te = this.elements;
		const a11 = ae[0], a12 = ae[3], a13 = ae[6];
		const a21 = ae[1], a22 = ae[4], a23 = ae[7];
		const a31 = ae[2], a32 = ae[5], a33 = ae[8];
		const b11 = be[0], b12 = be[3], b13 = be[6];
		const b21 = be[1], b22 = be[4], b23 = be[7];
		const b31 = be[2], b32 = be[5], b33 = be[8];
		te[0] = a11 * b11 + a12 * b21 + a13 * b31;
		te[3] = a11 * b12 + a12 * b22 + a13 * b32;
		te[6] = a11 * b13 + a12 * b23 + a13 * b33;
		te[1] = a21 * b11 + a22 * b21 + a23 * b31;
		te[4] = a21 * b12 + a22 * b22 + a23 * b32;
		te[7] = a21 * b13 + a22 * b23 + a23 * b33;
		te[2] = a31 * b11 + a32 * b21 + a33 * b31;
		te[5] = a31 * b12 + a32 * b22 + a33 * b32;
		te[8] = a31 * b13 + a32 * b23 + a33 * b33;
		return this;
	}
	/**
	* Multiplies every component of the matrix by the given scalar.
	*
	* @param {number} s - The scalar.
	* @return {Matrix3} A reference to this matrix.
	*/
	multiplyScalar(s) {
		const te = this.elements;
		te[0] *= s;
		te[3] *= s;
		te[6] *= s;
		te[1] *= s;
		te[4] *= s;
		te[7] *= s;
		te[2] *= s;
		te[5] *= s;
		te[8] *= s;
		return this;
	}
	/**
	* Computes and returns the determinant of this matrix.
	*
	* @return {number} The determinant.
	*/
	determinant() {
		const te = this.elements;
		const a = te[0], b = te[1], c = te[2], d = te[3], e = te[4], f = te[5], g = te[6], h = te[7], i = te[8];
		return a * e * i - a * f * h - b * d * i + b * f * g + c * d * h - c * e * g;
	}
	/**
	* Inverts this matrix, using the [analytic method](https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution).
	* You can not invert with a determinant of zero. If you attempt this, the method produces
	* a zero matrix instead.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	invert() {
		const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n12 = te[3], n22 = te[4], n32 = te[5], n13 = te[6], n23 = te[7], n33 = te[8], t11 = n33 * n22 - n32 * n23, t12 = n32 * n13 - n33 * n12, t13 = n23 * n12 - n22 * n13, det = n11 * t11 + n21 * t12 + n31 * t13;
		if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
		const detInv = 1 / det;
		te[0] = t11 * detInv;
		te[1] = (n31 * n23 - n33 * n21) * detInv;
		te[2] = (n32 * n21 - n31 * n22) * detInv;
		te[3] = t12 * detInv;
		te[4] = (n33 * n11 - n31 * n13) * detInv;
		te[5] = (n31 * n12 - n32 * n11) * detInv;
		te[6] = t13 * detInv;
		te[7] = (n21 * n13 - n23 * n11) * detInv;
		te[8] = (n22 * n11 - n21 * n12) * detInv;
		return this;
	}
	/**
	* Transposes this matrix in place.
	*
	* @return {Matrix3} A reference to this matrix.
	*/
	transpose() {
		let tmp;
		const m = this.elements;
		tmp = m[1];
		m[1] = m[3];
		m[3] = tmp;
		tmp = m[2];
		m[2] = m[6];
		m[6] = tmp;
		tmp = m[5];
		m[5] = m[7];
		m[7] = tmp;
		return this;
	}
	/**
	* Computes the normal matrix which is the inverse transpose of the upper
	* left 3x3 portion of the given 4x4 matrix.
	*
	* @param {Matrix4} matrix4 - The 4x4 matrix.
	* @return {Matrix3} A reference to this matrix.
	*/
	getNormalMatrix(matrix4) {
		return this.setFromMatrix4(matrix4).invert().transpose();
	}
	/**
	* Transposes this matrix into the supplied array, and returns itself unchanged.
	*
	* @param {Array<number>} r - An array to store the transposed matrix elements.
	* @return {Matrix3} A reference to this matrix.
	*/
	transposeIntoArray(r) {
		const m = this.elements;
		r[0] = m[0];
		r[1] = m[3];
		r[2] = m[6];
		r[3] = m[1];
		r[4] = m[4];
		r[5] = m[7];
		r[6] = m[2];
		r[7] = m[5];
		r[8] = m[8];
		return this;
	}
	/**
	* Sets the UV transform matrix from offset, repeat, rotation, and center.
	*
	* @param {number} tx - Offset x.
	* @param {number} ty - Offset y.
	* @param {number} sx - Repeat x.
	* @param {number} sy - Repeat y.
	* @param {number} rotation - Rotation, in radians. Positive values rotate counterclockwise.
	* @param {number} cx - Center x of rotation.
	* @param {number} cy - Center y of rotation
	* @return {Matrix3} A reference to this matrix.
	*/
	setUvTransform(tx, ty, sx, sy, rotation, cx, cy) {
		const c = Math.cos(rotation);
		const s = Math.sin(rotation);
		this.set(sx * c, sx * s, -sx * (c * cx + s * cy) + cx + tx, -sy * s, sy * c, -sy * (-s * cx + c * cy) + cy + ty, 0, 0, 1);
		return this;
	}
	/**
	* Scales this matrix with the given scalar values.
	*
	* @deprecated
	* @param {number} sx - The amount to scale in the X axis.
	* @param {number} sy - The amount to scale in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	scale(sx, sy) {
		warnOnce("Matrix3: .scale() is deprecated. Use .makeScale() instead.");
		this.premultiply(_m3.makeScale(sx, sy));
		return this;
	}
	/**
	* Rotates this matrix by the given angle.
	*
	* @deprecated
	* @param {number} theta - The rotation in radians.
	* @return {Matrix3} A reference to this matrix.
	*/
	rotate(theta) {
		warnOnce("Matrix3: .rotate() is deprecated. Use .makeRotation() instead.");
		this.premultiply(_m3.makeRotation(-theta));
		return this;
	}
	/**
	* Translates this matrix by the given scalar values.
	*
	* @deprecated
	* @param {number} tx - The amount to translate in the X axis.
	* @param {number} ty - The amount to translate in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	translate(tx, ty) {
		warnOnce("Matrix3: .translate() is deprecated. Use .makeTranslation() instead.");
		this.premultiply(_m3.makeTranslation(tx, ty));
		return this;
	}
	/**
	* Sets this matrix as a 2D translation transform.
	*
	* @param {number|Vector2} x - The amount to translate in the X axis or alternatively a translation vector.
	* @param {number} y - The amount to translate in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeTranslation(x, y) {
		if (x.isVector2) this.set(1, 0, x.x, 0, 1, x.y, 0, 0, 1);
		else this.set(1, 0, x, 0, 1, y, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a 2D rotational transformation.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeRotation(theta) {
		const c = Math.cos(theta);
		const s = Math.sin(theta);
		this.set(c, -s, 0, s, c, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a 2D scale transform.
	*
	* @param {number} x - The amount to scale in the X axis.
	* @param {number} y - The amount to scale in the Y axis.
	* @return {Matrix3} A reference to this matrix.
	*/
	makeScale(x, y) {
		this.set(x, 0, 0, 0, y, 0, 0, 0, 1);
		return this;
	}
	/**
	* Returns `true` if this matrix is equal with the given one.
	*
	* @param {Matrix3} matrix - The matrix to test for equality.
	* @return {boolean} Whether this matrix is equal with the given one.
	*/
	equals(matrix) {
		const te = this.elements;
		const me = matrix.elements;
		for (let i = 0; i < 9; i++) if (te[i] !== me[i]) return false;
		return true;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix3} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 9; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Writes the elements of this matrix to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The matrix elements in column-major order.
	*/
	toArray(array = [], offset = 0) {
		const te = this.elements;
		array[offset] = te[0];
		array[offset + 1] = te[1];
		array[offset + 2] = te[2];
		array[offset + 3] = te[3];
		array[offset + 4] = te[4];
		array[offset + 5] = te[5];
		array[offset + 6] = te[6];
		array[offset + 7] = te[7];
		array[offset + 8] = te[8];
		return array;
	}
	/**
	* Returns a matrix with copied values from this instance.
	*
	* @return {Matrix3} A clone of this instance.
	*/
	clone() {
		return new this.constructor().fromArray(this.elements);
	}
};
const _m3 = /*@__PURE__*/ new Matrix3();
const LINEAR_REC709_TO_XYZ = /*@__PURE__*/ new Matrix3().set(.4123908, .3575843, .1804808, .212639, .7151687, .0721923, .0193308, .1191948, .9505322);
const XYZ_TO_LINEAR_REC709 = /*@__PURE__*/ new Matrix3().set(3.2409699, -1.5373832, -.4986108, -.9692436, 1.8759675, .0415551, .0556301, -.203977, 1.0569715);
function createColorManagement() {
	const ColorManagement = {
		enabled: true,
		workingColorSpace: LinearSRGBColorSpace,
		/**
		* Implementations of supported color spaces.
		*
		* Required:
		*	- primaries: chromaticity coordinates [ rx ry gx gy bx by ]
		*	- whitePoint: reference white [ x y ]
		*	- transfer: transfer function (pre-defined)
		*	- toXYZ: Matrix3 RGB to XYZ transform
		*	- fromXYZ: Matrix3 XYZ to RGB transform
		*	- luminanceCoefficients: RGB luminance coefficients
		*
		* Optional:
		*  - outputColorSpaceConfig: { drawingBufferColorSpace: ColorSpace, toneMappingMode: 'extended' | 'standard' }
		*  - workingColorSpaceConfig: { unpackColorSpace: ColorSpace }
		*
		* Reference:
		* - https://www.russellcottrell.com/photo/matrixCalculator.htm
		*/
		spaces: {},
		convert: function(color, sourceColorSpace, targetColorSpace) {
			if (this.enabled === false || sourceColorSpace === targetColorSpace || !sourceColorSpace || !targetColorSpace) return color;
			if (this.spaces[sourceColorSpace].transfer === "srgb") {
				color.r = SRGBToLinear(color.r);
				color.g = SRGBToLinear(color.g);
				color.b = SRGBToLinear(color.b);
			}
			if (this.spaces[sourceColorSpace].primaries !== this.spaces[targetColorSpace].primaries) {
				color.applyMatrix3(this.spaces[sourceColorSpace].toXYZ);
				color.applyMatrix3(this.spaces[targetColorSpace].fromXYZ);
			}
			if (this.spaces[targetColorSpace].transfer === "srgb") {
				color.r = LinearToSRGB(color.r);
				color.g = LinearToSRGB(color.g);
				color.b = LinearToSRGB(color.b);
			}
			return color;
		},
		workingToColorSpace: function(color, targetColorSpace) {
			return this.convert(color, this.workingColorSpace, targetColorSpace);
		},
		colorSpaceToWorking: function(color, sourceColorSpace) {
			return this.convert(color, sourceColorSpace, this.workingColorSpace);
		},
		getPrimaries: function(colorSpace) {
			return this.spaces[colorSpace].primaries;
		},
		getTransfer: function(colorSpace) {
			if (colorSpace === "") return LinearTransfer;
			return this.spaces[colorSpace].transfer;
		},
		getToneMappingMode: function(colorSpace) {
			return this.spaces[colorSpace].outputColorSpaceConfig.toneMappingMode || "standard";
		},
		getLuminanceCoefficients: function(target, colorSpace = this.workingColorSpace) {
			return target.fromArray(this.spaces[colorSpace].luminanceCoefficients);
		},
		define: function(colorSpaces) {
			Object.assign(this.spaces, colorSpaces);
		},
		_getMatrix: function(targetMatrix, sourceColorSpace, targetColorSpace) {
			return targetMatrix.copy(this.spaces[targetColorSpace].fromXYZ).multiply(this.spaces[sourceColorSpace].toXYZ);
		},
		_getDrawingBufferColorSpace: function(colorSpace) {
			return this.spaces[colorSpace].outputColorSpaceConfig.drawingBufferColorSpace;
		},
		_getUnpackColorSpace: function(colorSpace = this.workingColorSpace) {
			return this.spaces[colorSpace].workingColorSpaceConfig.unpackColorSpace;
		}
	};
	/******************************************************************************
	* sRGB definitions
	*/
	const REC709_PRIMARIES = [
		.64,
		.33,
		.3,
		.6,
		.15,
		.06
	];
	const REC709_LUMINANCE_COEFFICIENTS = [
		.2126,
		.7152,
		.0722
	];
	const D65 = [.3127, .329];
	ColorManagement.define({
		[LinearSRGBColorSpace]: {
			primaries: REC709_PRIMARIES,
			whitePoint: D65,
			transfer: LinearTransfer,
			toXYZ: LINEAR_REC709_TO_XYZ,
			fromXYZ: XYZ_TO_LINEAR_REC709,
			luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
			workingColorSpaceConfig: { unpackColorSpace: SRGBColorSpace },
			outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
		},
		[SRGBColorSpace]: {
			primaries: REC709_PRIMARIES,
			whitePoint: D65,
			transfer: SRGBTransfer,
			toXYZ: LINEAR_REC709_TO_XYZ,
			fromXYZ: XYZ_TO_LINEAR_REC709,
			luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
			outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
		}
	});
	return ColorManagement;
}
const ColorManagement = /*@__PURE__*/ createColorManagement();
function SRGBToLinear(c) {
	return c < .04045 ? c * .0773993808 : Math.pow(c * .9478672986 + .0521327014, 2.4);
}
function LinearToSRGB(c) {
	return c < .0031308 ? c * 12.92 : 1.055 * Math.pow(c, .41666) - .055;
}
let _canvas;
/**
* A class containing utility functions for images.
*
* @hideconstructor
*/
var ImageUtils = class {
	/**
	* Returns a data URI containing a representation of the given image.
	*
	* @param {(HTMLImageElement|HTMLCanvasElement)} image - The image object.
	* @param {string} [type='image/png'] - Indicates the image format.
	* @return {string} The data URI.
	*/
	static getDataURL(image, type = "image/png") {
		if (/^data:/i.test(image.src)) return image.src;
		if (typeof HTMLCanvasElement === "undefined") return image.src;
		let canvas;
		if (image instanceof HTMLCanvasElement) canvas = image;
		else {
			if (_canvas === void 0) _canvas = createElementNS("canvas");
			_canvas.width = image.width;
			_canvas.height = image.height;
			const context = _canvas.getContext("2d");
			if (image instanceof ImageData) context.putImageData(image, 0, 0);
			else context.drawImage(image, 0, 0, image.width, image.height);
			canvas = _canvas;
		}
		return canvas.toDataURL(type);
	}
	/**
	* Converts the given sRGB image data to linear color space.
	*
	* @param {(HTMLImageElement|HTMLCanvasElement|ImageBitmap|Object)} image - The image object.
	* @return {HTMLCanvasElement|Object} The converted image.
	*/
	static sRGBToLinear(image) {
		if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) {
			const canvas = createElementNS("canvas");
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext("2d");
			context.drawImage(image, 0, 0, image.width, image.height);
			const imageData = context.getImageData(0, 0, image.width, image.height);
			const data = imageData.data;
			for (let i = 0; i < data.length; i++) data[i] = SRGBToLinear(data[i] / 255) * 255;
			context.putImageData(imageData, 0, 0);
			return canvas;
		} else if (image.data) {
			const data = image.data.slice(0);
			for (let i = 0; i < data.length; i++) if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) data[i] = Math.floor(SRGBToLinear(data[i] / 255) * 255);
			else data[i] = SRGBToLinear(data[i]);
			return {
				data,
				width: image.width,
				height: image.height
			};
		} else {
			warn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.");
			return image;
		}
	}
};
let _sourceId = 0;
/**
* Represents the data source of a texture.
*
* The main purpose of this class is to decouple the data definition from the texture
* definition so the same data can be used with multiple texture instances.
*/
var TextureSource = class {
	/**
	* Constructs a new texture source.
	*
	* @param {any} [data=null] - The data definition of a texture.
	*/
	constructor(data = null) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isTextureSource = true;
		/**
		* The ID of the source.
		*
		* @name TextureSource#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _sourceId++ });
		/**
		* The UUID of the source.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The data definition of a texture.
		*
		* @type {any}
		*/
		this.data = data;
		/**
		* This property is only relevant when {@link TextureSource#needsUpdate} is set to `true` and
		* provides more control on how texture data should be processed. When `dataReady` is set
		* to `false`, the engine performs the memory allocation (if necessary) but does not transfer
		* the data into the GPU memory.
		*
		* @type {boolean}
		* @default true
		*/
		this.dataReady = true;
		/**
		* This starts at `0` and counts how many times {@link TextureSource#needsUpdate} is set to `true`.
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.version = 0;
	}
	/**
	* Returns the dimensions of the source into the given target vector.
	*
	* @param {(Vector2|Vector3)} target - The target object the result is written into.
	* @return {(Vector2|Vector3)} The dimensions of the source.
	*/
	getSize(target) {
		const data = this.data;
		if (typeof HTMLVideoElement !== "undefined" && data instanceof HTMLVideoElement) target.set(data.videoWidth, data.videoHeight, 0);
		else if (typeof VideoFrame !== "undefined" && data instanceof VideoFrame) target.set(data.displayWidth, data.displayHeight, 0);
		else if (data !== null) target.set(data.width || 0, data.height || 0, data.depth || 0);
		else target.set(0, 0, 0);
		return target;
	}
	/**
	* When the property is set to `true`, the engine allocates the memory
	* for the texture (if necessary) and triggers the actual texture upload
	* to the GPU next time the source is used.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsUpdate(value) {
		if (value === true) this.version++;
	}
	/**
	* Serializes the source into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized source.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		if (!isRootObject && meta.images[this.uuid] !== void 0) return meta.images[this.uuid];
		const output = {
			uuid: this.uuid,
			url: ""
		};
		const data = this.data;
		if (data !== null) {
			let url;
			if (Array.isArray(data)) {
				url = [];
				for (let i = 0, l = data.length; i < l; i++) if (data[i].isDataTexture) url.push(serializeImage(data[i].image));
				else url.push(serializeImage(data[i]));
			} else url = serializeImage(data);
			output.url = url;
		}
		if (!isRootObject) meta.images[this.uuid] = output;
		return output;
	}
};
function serializeImage(image) {
	if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) return ImageUtils.getDataURL(image);
	else if (image.data) return {
		data: Array.from(image.data),
		width: image.width,
		height: image.height,
		type: image.data.constructor.name
	};
	else {
		warn("Texture: Unable to serialize Texture.");
		return {};
	}
}
let _textureId = 0;
const _tempVec3 = /*@__PURE__*/ new Vector3();
/**
* Base class for all textures.
*
* Note: After the initial use of a texture, its dimensions, format, and type
* cannot be changed. Instead, call {@link Texture#dispose} on the texture and instantiate a new one.
* Changing sampling or upload parameters like wrap modes, filters, anisotropy or `flipY`
* after the initial use requires setting {@link Texture#needsUpdate} to `true`.
*
* @augments EventDispatcher
*/
var Texture = class Texture extends EventDispatcher {
	/**
	* Constructs a new texture.
	*
	* @param {?Object} [image=Texture.DEFAULT_IMAGE] - The image holding the texture data.
	* @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
	* @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
	* @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
	* @param {number} [magFilter=LinearFilter] - The mag filter value.
	* @param {number} [minFilter=LinearMipmapLinearFilter] - The min filter value.
	* @param {number} [format=RGBAFormat] - The texture format.
	* @param {number} [type=UnsignedByteType] - The texture type.
	* @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
	* @param {string} [colorSpace=NoColorSpace] - The color space.
	*/
	constructor(image = Texture.DEFAULT_IMAGE, mapping = Texture.DEFAULT_MAPPING, wrapS = ClampToEdgeWrapping, wrapT = ClampToEdgeWrapping, magFilter = LinearFilter, minFilter = LinearMipmapLinearFilter, format = RGBAFormat, type = UnsignedByteType, anisotropy = Texture.DEFAULT_ANISOTROPY, colorSpace = "") {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isTexture = true;
		/**
		* The ID of the texture.
		*
		* @name Texture#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _textureId++ });
		/**
		* The UUID of the texture.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The name of the texture.
		*
		* @type {string}
		*/
		this.name = "";
		/**
		* The data definition of a texture. A reference to the data source can be
		* shared across textures. This is often useful in context of spritesheets
		* where multiple textures render the same data but with different texture
		* transformations.
		*
		* @type {TextureSource}
		*/
		this.source = new TextureSource(image);
		/**
		* An array holding user-defined mipmaps.
		*
		* @type {Array<Object>}
		*/
		this.mipmaps = [];
		/**
		* How the texture is applied to the object. The value `UVMapping`
		* is the default, where texture or uv coordinates are used to apply the map.
		*
		* @type {(UVMapping|CubeReflectionMapping|CubeRefractionMapping|EquirectangularReflectionMapping|EquirectangularRefractionMapping)}
		* @default UVMapping
		*/
		this.mapping = mapping;
		/**
		* Lets you select the uv attribute to map the texture to. `0` for `uv`,
		* `1` for `uv1`, `2` for `uv2` and `3` for `uv3`.
		*
		* @type {number}
		* @default 0
		*/
		this.channel = 0;
		/**
		* This defines how the texture is wrapped horizontally and corresponds to
		* *U* in UV mapping.
		*
		* @type {(RepeatWrapping|ClampToEdgeWrapping|MirroredRepeatWrapping)}
		* @default ClampToEdgeWrapping
		*/
		this.wrapS = wrapS;
		/**
		* This defines how the texture is wrapped vertically and corresponds to
		* *V* in UV mapping.
		*
		* @type {(RepeatWrapping|ClampToEdgeWrapping|MirroredRepeatWrapping)}
		* @default ClampToEdgeWrapping
		*/
		this.wrapT = wrapT;
		/**
		* How the texture is sampled when a texel covers more than one pixel.
		*
		* @type {(NearestFilter|NearestMipmapNearestFilter|NearestMipmapLinearFilter|LinearFilter|LinearMipmapNearestFilter|LinearMipmapLinearFilter)}
		* @default LinearFilter
		*/
		this.magFilter = magFilter;
		/**
		* How the texture is sampled when a texel covers less than one pixel.
		*
		* @type {(NearestFilter|NearestMipmapNearestFilter|NearestMipmapLinearFilter|LinearFilter|LinearMipmapNearestFilter|LinearMipmapLinearFilter)}
		* @default LinearMipmapLinearFilter
		*/
		this.minFilter = minFilter;
		/**
		* The number of samples taken along the axis through the pixel that has the
		* highest density of texels. By default, this value is `1`. A higher value
		* gives a less blurry result than a basic mipmap, at the cost of more
		* texture samples being used.
		*
		* @type {number}
		* @default Texture.DEFAULT_ANISOTROPY
		*/
		this.anisotropy = anisotropy;
		/**
		* The format of the texture.
		*
		* @type {number}
		* @default RGBAFormat
		*/
		this.format = format;
		/**
		* The default internal format is derived from {@link Texture#format} and {@link Texture#type} and
		* defines how the texture data is going to be stored on the GPU.
		*
		* This property allows to overwrite the default format.
		*
		* @type {?string}
		* @default null
		*/
		this.internalFormat = null;
		/**
		* The data type of the texture.
		*
		* @type {number}
		* @default UnsignedByteType
		*/
		this.type = type;
		/**
		* How much a single repetition of the texture is offset from the beginning,
		* in each direction U and V. Typical range is `0.0` to `1.0`.
		*
		* @type {Vector2}
		* @default (0,0)
		*/
		this.offset = new Vector2(0, 0);
		/**
		* How many times the texture is repeated across the surface, in each
		* direction U and V. If repeat is set greater than `1` in either direction,
		* the corresponding wrap parameter should also be set to `RepeatWrapping`
		* or `MirroredRepeatWrapping` to achieve the desired tiling effect.
		*
		* @type {Vector2}
		* @default (1,1)
		*/
		this.repeat = new Vector2(1, 1);
		/**
		* The point around which rotation occurs. A value of `(0.5, 0.5)` corresponds
		* to the center of the texture. Default is `(0, 0)`, the lower left.
		*
		* @type {Vector2}
		* @default (0,0)
		*/
		this.center = new Vector2(0, 0);
		/**
		* How much the texture is rotated around the center point, in radians.
		* Positive values are counter-clockwise.
		*
		* @type {number}
		* @default 0
		*/
		this.rotation = 0;
		/**
		* Whether to update the texture's uv-transformation {@link Texture#matrix}
		* from the properties {@link Texture#offset}, {@link Texture#repeat},
		* {@link Texture#rotation}, and {@link Texture#center}.
		*
		* Set this to `false` if you are specifying the uv-transform matrix directly.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixAutoUpdate = true;
		/**
		* The uv-transformation matrix of the texture.
		*
		* @type {Matrix3}
		*/
		this.matrix = new Matrix3();
		/**
		* Whether to generate mipmaps (if possible) for a texture.
		*
		* Set this to `false` if you are creating mipmaps manually.
		*
		* @type {boolean}
		* @default true
		*/
		this.generateMipmaps = true;
		/**
		* Whether the renderer regenerates the mipmaps automatically whenever the
		* texture is uploaded, rendered to or copied into. Set this to `false` to
		* pause the regeneration and write the mip levels yourself. Requires
		* {@link Texture#generateMipmaps}.
		*
		* @type {boolean}
		* @default true
		*/
		this.mipmapsAutoUpdate = true;
		/**
		* If set to `true`, the alpha channel, if present, is multiplied into the
		* color channels when the texture is uploaded to the GPU.
		*
		* Note that with `WebGLRenderer` and the WebGL backend of `WebGPURenderer` this property
		* has no effect when using `ImageBitmap`. You need to configure premultiply alpha on bitmap
		* creation instead. The WebGPU backend applies this property to `ImageBitmap` as well.
		*
		* @type {boolean}
		* @default false
		*/
		this.premultiplyAlpha = false;
		/**
		* If set to `true`, the texture is flipped along the vertical axis when
		* uploaded to the GPU.
		*
		* Note that with `WebGLRenderer` and the WebGL backend of `WebGPURenderer` this property
		* has no effect when using `ImageBitmap`. You need to configure the flip on bitmap
		* creation instead. The WebGPU backend applies this property to `ImageBitmap` as well.
		*
		* @type {boolean}
		* @default true
		*/
		this.flipY = true;
		/**
		* Specifies the alignment requirements for the start of each pixel row in memory.
		* The allowable values are `1` (byte-alignment), `2` (rows aligned to even-numbered bytes),
		* `4` (word-alignment), and `8` (rows start on double-word boundaries).
		*
		* @type {number}
		* @default 4
		*/
		this.unpackAlignment = 4;
		/**
		* Textures containing color data should be annotated with `SRGBColorSpace` or `LinearSRGBColorSpace`.
		*
		* @type {string}
		* @default NoColorSpace
		*/
		this.colorSpace = colorSpace;
		/**
		* An object that can be used to store custom data about the texture. It
		* should not hold references to functions as these will not be cloned.
		*
		* @type {Object}
		*/
		this.userData = {};
		/**
		* This can be used to only update parts of a data texture (for example, just a few rows).
		* Use the `addUpdateRange()` function to add ranges to this array.
		*
		* @type {Array<Object>}
		*/
		this.updateRanges = [];
		/**
		* This starts at `0` and counts how many times {@link Texture#needsUpdate} is set to `true`.
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.version = 0;
		/**
		* A callback function, called when the texture is updated (e.g., when
		* {@link Texture#needsUpdate} has been set to true and then the texture is used).
		*
		* @type {?Function}
		* @default null
		*/
		this.onUpdate = null;
		/**
		* An optional back reference to the textures render target.
		*
		* @type {?(RenderTarget|WebGLRenderTarget)}
		* @default null
		*/
		this.renderTarget = null;
		/**
		* Indicates whether a texture belongs to a render target or not.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isRenderTargetTexture = false;
		/**
		* Indicates if a texture should be handled like a texture array.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isArrayTexture = image && image.depth && image.depth > 1 ? true : false;
		/**
		* Counts how many times {@link Texture#needsPMREMUpdate} was set to `true`. Used
		* by the renderer to detect when the PMREM of this texture must be regenerated.
		*
		* @type {number}
		* @readonly
		* @default 0
		*/
		this.pmremVersion = 0;
		/**
		* Indicates whether this texture is a prefiltered cube environment map generated
		* by {@link PMREMGenerator}.
		*
		* @type {boolean}
		* @readonly
		* @default false
		*/
		this.isPMREMTexture = false;
		/**
		* Whether the texture should use one of the 16 bit integer formats which are normalized
		* to [0, 1] or [-1, 1] (depending on signed/unsigned) when sampled.
		*
		* @type {boolean}
		* @default false
		*/
		this.normalized = false;
	}
	/**
	* The width of the texture in pixels. Returns `0` for cube textures (whose
	* `image` is an array) and when no image is set.
	*/
	get width() {
		return this.source.getSize(_tempVec3).x;
	}
	/**
	* The height of the texture in pixels. Returns `0` for cube textures (whose
	* `image` is an array) and when no image is set.
	*/
	get height() {
		return this.source.getSize(_tempVec3).y;
	}
	/**
	* The depth of the texture in pixels, read from `image.depth`. Returns `0` if the
	* image has no depth, e.g. for cube textures and image, canvas or video sources.
	*/
	get depth() {
		return this.source.getSize(_tempVec3).z;
	}
	/**
	* The image object holding the texture data.
	*
	* @type {?Object}
	*/
	get image() {
		return this.source.data;
	}
	set image(value) {
		this.source.data = value;
	}
	/**
	* Updates the texture transformation matrix from the properties {@link Texture#offset},
	* {@link Texture#repeat}, {@link Texture#rotation}, and {@link Texture#center}.
	*/
	updateMatrix() {
		this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
	}
	/**
	* Adds a range of data in the data texture to be updated on the GPU.
	*
	* Update ranges assume four components per texel, so they currently only work with `RGBAFormat`.
	* Each range must stay within a single row of the texture. To update several rows, add one
	* range per row. Update ranges are only supported in `WebGLRenderer`.
	*
	* @param {number} start - Index of the first array element to update.
	* @param {number} count - The number of array elements to update.
	*/
	addUpdateRange(start, count) {
		this.updateRanges.push({
			start,
			count
		});
	}
	/**
	* Clears the update ranges.
	*/
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	/**
	* Returns a new texture with copied values from this instance.
	*
	* @return {Texture} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Copies the values of the given texture to this instance.
	*
	* @param {Texture} source - The texture to copy.
	* @return {Texture} A reference to this instance.
	*/
	copy(source) {
		this.name = source.name;
		this.source = source.source;
		this.mipmaps = source.mipmaps.slice(0);
		this.mapping = source.mapping;
		this.channel = source.channel;
		this.wrapS = source.wrapS;
		this.wrapT = source.wrapT;
		this.magFilter = source.magFilter;
		this.minFilter = source.minFilter;
		this.anisotropy = source.anisotropy;
		this.format = source.format;
		this.internalFormat = source.internalFormat;
		this.type = source.type;
		this.normalized = source.normalized;
		this.offset.copy(source.offset);
		this.repeat.copy(source.repeat);
		this.center.copy(source.center);
		this.rotation = source.rotation;
		this.matrixAutoUpdate = source.matrixAutoUpdate;
		this.matrix.copy(source.matrix);
		this.generateMipmaps = source.generateMipmaps;
		this.mipmapsAutoUpdate = source.mipmapsAutoUpdate;
		this.premultiplyAlpha = source.premultiplyAlpha;
		this.flipY = source.flipY;
		this.unpackAlignment = source.unpackAlignment;
		this.colorSpace = source.colorSpace;
		this.renderTarget = source.renderTarget;
		this.isRenderTargetTexture = source.isRenderTargetTexture;
		this.isPMREMTexture = source.isPMREMTexture;
		this.isArrayTexture = source.isArrayTexture;
		this.userData = JSON.parse(JSON.stringify(source.userData));
		this.needsUpdate = true;
		return this;
	}
	/**
	* Sets this texture's properties based on `values`.
	* @param {Object} values - A container with texture parameters.
	*/
	setValues(values) {
		for (const key in values) {
			const newValue = values[key];
			if (newValue === void 0) {
				warn(`Texture.setValues(): parameter '${key}' has value of undefined.`);
				continue;
			}
			const currentValue = this[key];
			if (currentValue === void 0) {
				warn(`Texture.setValues(): property '${key}' does not exist.`);
				continue;
			}
			if (currentValue && newValue && currentValue.isVector2 && newValue.isVector2) currentValue.copy(newValue);
			else if (currentValue && newValue && currentValue.isVector3 && newValue.isVector3) currentValue.copy(newValue);
			else if (currentValue && newValue && currentValue.isMatrix3 && newValue.isMatrix3) currentValue.copy(newValue);
			else this[key] = newValue;
		}
	}
	/**
	* Serializes the texture into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized texture.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		if (!isRootObject && meta.textures[this.uuid] !== void 0) return meta.textures[this.uuid];
		const output = {
			metadata: {
				version: 4.7,
				type: "Texture",
				generator: "Texture.toJSON"
			},
			uuid: this.uuid,
			name: this.name,
			image: this.source.toJSON(meta).uuid,
			mapping: this.mapping,
			channel: this.channel,
			repeat: [this.repeat.x, this.repeat.y],
			offset: [this.offset.x, this.offset.y],
			center: [this.center.x, this.center.y],
			rotation: this.rotation,
			wrap: [this.wrapS, this.wrapT],
			format: this.format,
			internalFormat: this.internalFormat,
			type: this.type,
			normalized: this.normalized,
			colorSpace: this.colorSpace,
			minFilter: this.minFilter,
			magFilter: this.magFilter,
			anisotropy: this.anisotropy,
			flipY: this.flipY,
			generateMipmaps: this.generateMipmaps,
			mipmapsAutoUpdate: this.mipmapsAutoUpdate,
			premultiplyAlpha: this.premultiplyAlpha,
			unpackAlignment: this.unpackAlignment
		};
		if (Object.keys(this.userData).length > 0) output.userData = this.userData;
		if (!isRootObject) meta.textures[this.uuid] = output;
		return output;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Call this
	* method whenever this instance is no longer used in your app.
	*
	* Textures that belong to a render target are managed by the render target.
	* Calling this method on such a texture only dispatches the dispose event but
	* does not free any GPU resources. Use {@link RenderTarget#dispose} instead.
	*
	* @fires Texture#dispose
	*/
	dispose() {
		/**
		* Fires when the texture has been disposed of.
		*
		* @event Texture#dispose
		* @type {Object}
		*/
		this.dispatchEvent({ type: "dispose" });
	}
	/**
	* Transforms the given uv vector with the textures uv transformation matrix.
	*
	* @param {Vector2} uv - The uv vector.
	* @return {Vector2} The transformed uv vector.
	*/
	transformUv(uv) {
		if (this.mapping !== 300) return uv;
		uv.applyMatrix3(this.matrix);
		if (uv.x < 0 || uv.x > 1) switch (this.wrapS) {
			case RepeatWrapping:
				uv.x = uv.x - Math.floor(uv.x);
				break;
			case ClampToEdgeWrapping:
				uv.x = uv.x < 0 ? 0 : 1;
				break;
			case MirroredRepeatWrapping: if (Math.abs(Math.floor(uv.x) % 2) === 1) uv.x = Math.ceil(uv.x) - uv.x;
			else uv.x = uv.x - Math.floor(uv.x);
		}
		if (uv.y < 0 || uv.y > 1) switch (this.wrapT) {
			case RepeatWrapping:
				uv.y = uv.y - Math.floor(uv.y);
				break;
			case ClampToEdgeWrapping:
				uv.y = uv.y < 0 ? 0 : 1;
				break;
			case MirroredRepeatWrapping: if (Math.abs(Math.floor(uv.y) % 2) === 1) uv.y = Math.ceil(uv.y) - uv.y;
			else uv.y = uv.y - Math.floor(uv.y);
		}
		if (this.flipY) uv.y = 1 - uv.y;
		return uv;
	}
	/**
	* Setting this property to `true` indicates the engine the texture
	* must be updated in the next render. This triggers a texture upload
	* to the GPU and ensures correct texture parameter configuration.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsUpdate(value) {
		if (value === true) {
			this.version++;
			this.source.needsUpdate = true;
		}
	}
	/**
	* Setting this property to `true` indicates the engine the PMREM
	* must be regenerated. Note that `WebGLRenderer` only honors this
	* property for render target textures.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsPMREMUpdate(value) {
		if (value === true) this.pmremVersion++;
	}
};
/**
* The default image for all textures.
*
* @static
* @type {?Image}
* @default null
*/
Texture.DEFAULT_IMAGE = null;
/**
* The default mapping for all textures.
*
* @static
* @type {number}
* @default UVMapping
*/
Texture.DEFAULT_MAPPING = 300;
/**
* The default anisotropy value for all textures.
*
* @static
* @type {number}
* @default 1
*/
Texture.DEFAULT_ANISOTROPY = 1;
/**
* Class representing a 4D vector. A 4D vector is an ordered quadruplet of numbers
* (labeled x, y, z and w), which can be used to represent a number of things, such as:
*
* - A point in 4D space.
* - A direction and length in 4D space. In three.js the length will
* always be the Euclidean distance(straight-line distance) from `(0, 0, 0, 0)` to `(x, y, z, w)`
* and the direction is also measured from `(0, 0, 0, 0)` towards `(x, y, z, w)`.
* - Any arbitrary ordered quadruplet of numbers.
*
* There are other things a 4D vector can be used to represent, however these
* are the most common uses in *three.js*.
*
* Iterating through a vector instance will yield its components `(x, y, z, w)` in
* the corresponding order.
* ```js
* const a = new THREE.Vector4( 0, 1, 0, 0 );
*
* //no arguments; will be initialised to (0, 0, 0, 1)
* const b = new THREE.Vector4( );
*
* const d = a.dot( b );
* ```
*/
var Vector4 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isVector4 = true;
	}
	/**
	* Constructs a new 4D vector.
	*
	* @param {number} [x=0] - The x value of this vector.
	* @param {number} [y=0] - The y value of this vector.
	* @param {number} [z=0] - The z value of this vector.
	* @param {number} [w=1] - The w value of this vector.
	*/
	constructor(x = 0, y = 0, z = 0, w = 1) {
		/**
		* The x value of this vector.
		*
		* @type {number}
		*/
		this.x = x;
		/**
		* The y value of this vector.
		*
		* @type {number}
		*/
		this.y = y;
		/**
		* The z value of this vector.
		*
		* @type {number}
		*/
		this.z = z;
		/**
		* The w value of this vector.
		*
		* @type {number}
		*/
		this.w = w;
	}
	/**
	* Alias for {@link Vector4#z}.
	*
	* @type {number}
	*/
	get width() {
		return this.z;
	}
	set width(value) {
		this.z = value;
	}
	/**
	* Alias for {@link Vector4#w}.
	*
	* @type {number}
	*/
	get height() {
		return this.w;
	}
	set height(value) {
		this.w = value;
	}
	/**
	* Sets the vector components.
	*
	* @param {number} x - The value of the x component.
	* @param {number} y - The value of the y component.
	* @param {number} z - The value of the z component.
	* @param {number} w - The value of the w component.
	* @return {Vector4} A reference to this vector.
	*/
	set(x, y, z, w) {
		this.x = x;
		this.y = y;
		this.z = z;
		this.w = w;
		return this;
	}
	/**
	* Sets the vector components to the same value.
	*
	* @param {number} scalar - The value to set for all vector components.
	* @return {Vector4} A reference to this vector.
	*/
	setScalar(scalar) {
		this.x = scalar;
		this.y = scalar;
		this.z = scalar;
		this.w = scalar;
		return this;
	}
	/**
	* Sets the vector's x component to the given value
	*
	* @param {number} x - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setX(x) {
		this.x = x;
		return this;
	}
	/**
	* Sets the vector's y component to the given value
	*
	* @param {number} y - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setY(y) {
		this.y = y;
		return this;
	}
	/**
	* Sets the vector's z component to the given value
	*
	* @param {number} z - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setZ(z) {
		this.z = z;
		return this;
	}
	/**
	* Sets the vector's w component to the given value
	*
	* @param {number} w - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setW(w) {
		this.w = w;
		return this;
	}
	/**
	* Allows to set a vector component with an index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y,
	* `2` equals to z, `3` equals to w.
	* @param {number} value - The value to set.
	* @return {Vector4} A reference to this vector.
	*/
	setComponent(index, value) {
		switch (index) {
			case 0:
				this.x = value;
				break;
			case 1:
				this.y = value;
				break;
			case 2:
				this.z = value;
				break;
			case 3:
				this.w = value;
				break;
			default: throw new Error("THREE.Vector4: index is out of range: " + index);
		}
		return this;
	}
	/**
	* Returns the value of the vector component which matches the given index.
	*
	* @param {number} index - The component index. `0` equals to x, `1` equals to y,
	* `2` equals to z, `3` equals to w.
	* @return {number} A vector component value.
	*/
	getComponent(index) {
		switch (index) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			case 3: return this.w;
			default: throw new Error("THREE.Vector4: index is out of range: " + index);
		}
	}
	/**
	* Returns a new vector with copied values from this instance.
	*
	* @return {Vector4} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.x, this.y, this.z, this.w);
	}
	/**
	* Copies the values of the given vector to this instance.
	*
	* @param {Vector3|Vector4} v - The vector to copy.
	* @return {Vector4} A reference to this vector.
	*/
	copy(v) {
		this.x = v.x;
		this.y = v.y;
		this.z = v.z;
		this.w = v.w !== void 0 ? v.w : 1;
		return this;
	}
	/**
	* Adds the given vector to this instance.
	*
	* @param {Vector4} v - The vector to add.
	* @return {Vector4} A reference to this vector.
	*/
	add(v) {
		this.x += v.x;
		this.y += v.y;
		this.z += v.z;
		this.w += v.w;
		return this;
	}
	/**
	* Adds the given scalar value to all components of this instance.
	*
	* @param {number} s - The scalar to add.
	* @return {Vector4} A reference to this vector.
	*/
	addScalar(s) {
		this.x += s;
		this.y += s;
		this.z += s;
		this.w += s;
		return this;
	}
	/**
	* Adds the given vectors and stores the result in this instance.
	*
	* @param {Vector4} a - The first vector.
	* @param {Vector4} b - The second vector.
	* @return {Vector4} A reference to this vector.
	*/
	addVectors(a, b) {
		this.x = a.x + b.x;
		this.y = a.y + b.y;
		this.z = a.z + b.z;
		this.w = a.w + b.w;
		return this;
	}
	/**
	* Adds the given vector scaled by the given factor to this instance.
	*
	* @param {Vector4} v - The vector.
	* @param {number} s - The factor that scales `v`.
	* @return {Vector4} A reference to this vector.
	*/
	addScaledVector(v, s) {
		this.x += v.x * s;
		this.y += v.y * s;
		this.z += v.z * s;
		this.w += v.w * s;
		return this;
	}
	/**
	* Subtracts the given vector from this instance.
	*
	* @param {Vector4} v - The vector to subtract.
	* @return {Vector4} A reference to this vector.
	*/
	sub(v) {
		this.x -= v.x;
		this.y -= v.y;
		this.z -= v.z;
		this.w -= v.w;
		return this;
	}
	/**
	* Subtracts the given scalar value from all components of this instance.
	*
	* @param {number} s - The scalar to subtract.
	* @return {Vector4} A reference to this vector.
	*/
	subScalar(s) {
		this.x -= s;
		this.y -= s;
		this.z -= s;
		this.w -= s;
		return this;
	}
	/**
	* Subtracts the given vectors and stores the result in this instance.
	*
	* @param {Vector4} a - The first vector.
	* @param {Vector4} b - The second vector.
	* @return {Vector4} A reference to this vector.
	*/
	subVectors(a, b) {
		this.x = a.x - b.x;
		this.y = a.y - b.y;
		this.z = a.z - b.z;
		this.w = a.w - b.w;
		return this;
	}
	/**
	* Multiplies the given vector with this instance.
	*
	* @param {Vector4} v - The vector to multiply.
	* @return {Vector4} A reference to this vector.
	*/
	multiply(v) {
		this.x *= v.x;
		this.y *= v.y;
		this.z *= v.z;
		this.w *= v.w;
		return this;
	}
	/**
	* Multiplies the given scalar value with all components of this instance.
	*
	* @param {number} scalar - The scalar to multiply.
	* @return {Vector4} A reference to this vector.
	*/
	multiplyScalar(scalar) {
		this.x *= scalar;
		this.y *= scalar;
		this.z *= scalar;
		this.w *= scalar;
		return this;
	}
	/**
	* Multiplies this vector with the given 4x4 matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector4} A reference to this vector.
	*/
	applyMatrix4(m) {
		const x = this.x, y = this.y, z = this.z, w = this.w;
		const e = m.elements;
		this.x = e[0] * x + e[4] * y + e[8] * z + e[12] * w;
		this.y = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
		this.z = e[2] * x + e[6] * y + e[10] * z + e[14] * w;
		this.w = e[3] * x + e[7] * y + e[11] * z + e[15] * w;
		return this;
	}
	/**
	* Divides this instance by the given vector.
	*
	* @param {Vector4} v - The vector to divide.
	* @return {Vector4} A reference to this vector.
	*/
	divide(v) {
		this.x /= v.x;
		this.y /= v.y;
		this.z /= v.z;
		this.w /= v.w;
		return this;
	}
	/**
	* Divides this vector by the given scalar.
	*
	* @param {number} scalar - The scalar to divide.
	* @return {Vector4} A reference to this vector.
	*/
	divideScalar(scalar) {
		return this.multiplyScalar(1 / scalar);
	}
	/**
	* Sets the x, y and z components of this
	* vector to the quaternion's axis and w to the angle.
	*
	* @param {Quaternion} q - The Quaternion to set.
	* @return {Vector4} A reference to this vector.
	*/
	setAxisAngleFromQuaternion(q) {
		const qw = clamp(q.w, -1, 1);
		this.w = 2 * Math.acos(qw);
		const s = Math.sqrt(1 - qw * qw);
		if (s < 1e-4) {
			this.x = 1;
			this.y = 0;
			this.z = 0;
		} else {
			this.x = q.x / s;
			this.y = q.y / s;
			this.z = q.z / s;
		}
		return this;
	}
	/**
	* Sets the x, y and z components of this
	* vector to the axis of rotation and w to the angle.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper left 3x3 matrix is a pure rotation matrix.
	* @return {Vector4} A reference to this vector.
	*/
	setAxisAngleFromRotationMatrix(m) {
		let angle, x, y, z;
		const epsilon = .01, epsilon2 = .1, te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10];
		if (Math.abs(m12 - m21) < epsilon && Math.abs(m13 - m31) < epsilon && Math.abs(m23 - m32) < epsilon) {
			if (Math.abs(m12 + m21) < epsilon2 && Math.abs(m13 + m31) < epsilon2 && Math.abs(m23 + m32) < epsilon2 && Math.abs(m11 + m22 + m33 - 3) < epsilon2) {
				this.set(1, 0, 0, 0);
				return this;
			}
			angle = Math.PI;
			const xx = (m11 + 1) / 2;
			const yy = (m22 + 1) / 2;
			const zz = (m33 + 1) / 2;
			const xy = (m12 + m21) / 4;
			const xz = (m13 + m31) / 4;
			const yz = (m23 + m32) / 4;
			if (xx > yy && xx > zz) {
				if (xx < epsilon) {
					x = 0;
					y = .707106781;
					z = .707106781;
				} else {
					x = Math.sqrt(xx);
					y = xy / x;
					z = xz / x;
				}
			} else if (yy > zz) {
				if (yy < epsilon) {
					x = .707106781;
					y = 0;
					z = .707106781;
				} else {
					y = Math.sqrt(yy);
					x = xy / y;
					z = yz / y;
				}
			} else if (zz < epsilon) {
				x = .707106781;
				y = .707106781;
				z = 0;
			} else {
				z = Math.sqrt(zz);
				x = xz / z;
				y = yz / z;
			}
			this.set(x, y, z, angle);
			return this;
		}
		let s = Math.sqrt((m32 - m23) * (m32 - m23) + (m13 - m31) * (m13 - m31) + (m21 - m12) * (m21 - m12));
		if (Math.abs(s) < .001) s = 1;
		this.x = (m32 - m23) / s;
		this.y = (m13 - m31) / s;
		this.z = (m21 - m12) / s;
		this.w = Math.acos((m11 + m22 + m33 - 1) / 2);
		return this;
	}
	/**
	* Sets the vector components to the position elements of the
	* given transformation matrix.
	*
	* @param {Matrix4} m - The 4x4 matrix.
	* @return {Vector4} A reference to this vector.
	*/
	setFromMatrixPosition(m) {
		const e = m.elements;
		this.x = e[12];
		this.y = e[13];
		this.z = e[14];
		this.w = e[15];
		return this;
	}
	/**
	* If this vector's x, y, z or w value is greater than the given vector's x, y, z or w
	* value, replace that value with the corresponding min value.
	*
	* @param {Vector4} v - The vector.
	* @return {Vector4} A reference to this vector.
	*/
	min(v) {
		this.x = Math.min(this.x, v.x);
		this.y = Math.min(this.y, v.y);
		this.z = Math.min(this.z, v.z);
		this.w = Math.min(this.w, v.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w value is less than the given vector's x, y, z or w
	* value, replace that value with the corresponding max value.
	*
	* @param {Vector4} v - The vector.
	* @return {Vector4} A reference to this vector.
	*/
	max(v) {
		this.x = Math.max(this.x, v.x);
		this.y = Math.max(this.y, v.y);
		this.z = Math.max(this.z, v.z);
		this.w = Math.max(this.w, v.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w value is greater than the max vector's x, y, z or w
	* value, it is replaced by the corresponding value.
	* If this vector's x, y, z or w value is less than the min vector's x, y, z or w value,
	* it is replaced by the corresponding value.
	*
	* @param {Vector4} min - The minimum x, y and z values.
	* @param {Vector4} max - The maximum x, y and z values in the desired range.
	* @return {Vector4} A reference to this vector.
	*/
	clamp(min, max) {
		this.x = clamp(this.x, min.x, max.x);
		this.y = clamp(this.y, min.y, max.y);
		this.z = clamp(this.z, min.z, max.z);
		this.w = clamp(this.w, min.w, max.w);
		return this;
	}
	/**
	* If this vector's x, y, z or w values are greater than the max value, they are
	* replaced by the max value.
	* If this vector's x, y, z or w values are less than the min value, they are
	* replaced by the min value.
	*
	* @param {number} minVal - The minimum value the components will be clamped to.
	* @param {number} maxVal - The maximum value the components will be clamped to.
	* @return {Vector4} A reference to this vector.
	*/
	clampScalar(minVal, maxVal) {
		this.x = clamp(this.x, minVal, maxVal);
		this.y = clamp(this.y, minVal, maxVal);
		this.z = clamp(this.z, minVal, maxVal);
		this.w = clamp(this.w, minVal, maxVal);
		return this;
	}
	/**
	* If this vector's length is greater than the max value, it is replaced by
	* the max value.
	* If this vector's length is less than the min value, it is replaced by the
	* min value.
	*
	* @param {number} min - The minimum value the vector length will be clamped to.
	* @param {number} max - The maximum value the vector length will be clamped to.
	* @return {Vector4} A reference to this vector.
	*/
	clampLength(min, max) {
		const length = this.length();
		return this.divideScalar(length || 1).multiplyScalar(clamp(length, min, max));
	}
	/**
	* The components of this vector are rounded down to the nearest integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	floor() {
		this.x = Math.floor(this.x);
		this.y = Math.floor(this.y);
		this.z = Math.floor(this.z);
		this.w = Math.floor(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded up to the nearest integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	ceil() {
		this.x = Math.ceil(this.x);
		this.y = Math.ceil(this.y);
		this.z = Math.ceil(this.z);
		this.w = Math.ceil(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded to the nearest integer value
	*
	* @return {Vector4} A reference to this vector.
	*/
	round() {
		this.x = Math.round(this.x);
		this.y = Math.round(this.y);
		this.z = Math.round(this.z);
		this.w = Math.round(this.w);
		return this;
	}
	/**
	* The components of this vector are rounded towards zero (up if negative,
	* down if positive) to an integer value.
	*
	* @return {Vector4} A reference to this vector.
	*/
	roundToZero() {
		this.x = Math.trunc(this.x);
		this.y = Math.trunc(this.y);
		this.z = Math.trunc(this.z);
		this.w = Math.trunc(this.w);
		return this;
	}
	/**
	* Inverts this vector - i.e. sets x = -x, y = -y, z = -z, w = -w.
	*
	* @return {Vector4} A reference to this vector.
	*/
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		this.z = -this.z;
		this.w = -this.w;
		return this;
	}
	/**
	* Calculates the dot product of the given vector with this instance.
	*
	* @param {Vector4} v - The vector to compute the dot product with.
	* @return {number} The result of the dot product.
	*/
	dot(v) {
		return this.x * v.x + this.y * v.y + this.z * v.z + this.w * v.w;
	}
	/**
	* Computes the square of the Euclidean length (straight-line length) from
	* (0, 0, 0, 0) to (x, y, z, w). If you are comparing the lengths of vectors, you should
	* compare the length squared instead as it is slightly more efficient to calculate.
	*
	* @return {number} The square length of this vector.
	*/
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
	}
	/**
	* Computes the  Euclidean length (straight-line length) from (0, 0, 0, 0) to (x, y, z, w).
	*
	* @return {number} The length of this vector.
	*/
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
	}
	/**
	* Computes the Manhattan length of this vector.
	*
	* @return {number} The length of this vector.
	*/
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
	}
	/**
	* Converts this vector to a unit vector - that is, sets it equal to a vector
	* with the same direction as this one, but with a vector length of `1`.
	*
	* @return {Vector4} A reference to this vector.
	*/
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	/**
	* Sets this vector to a vector with the same direction as this one, but
	* with the specified length.
	*
	* @param {number} length - The new length of this vector.
	* @return {Vector4} A reference to this vector.
	*/
	setLength(length) {
		return this.normalize().multiplyScalar(length);
	}
	/**
	* Linearly interpolates between the given vector and this instance, where
	* alpha is the percent distance along the line - alpha = 0 will be this
	* vector, and alpha = 1 will be the given one.
	*
	* @param {Vector4} v - The vector to interpolate towards.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector4} A reference to this vector.
	*/
	lerp(v, alpha) {
		this.x += (v.x - this.x) * alpha;
		this.y += (v.y - this.y) * alpha;
		this.z += (v.z - this.z) * alpha;
		this.w += (v.w - this.w) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given vectors, where alpha is the percent
	* distance along the line - alpha = 0 will be first vector, and alpha = 1 will
	* be the second one. The result is stored in this instance.
	*
	* @param {Vector4} v1 - The first vector.
	* @param {Vector4} v2 - The second vector.
	* @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
	* @return {Vector4} A reference to this vector.
	*/
	lerpVectors(v1, v2, alpha) {
		this.x = v1.x + (v2.x - v1.x) * alpha;
		this.y = v1.y + (v2.y - v1.y) * alpha;
		this.z = v1.z + (v2.z - v1.z) * alpha;
		this.w = v1.w + (v2.w - v1.w) * alpha;
		return this;
	}
	/**
	* Returns `true` if this vector is equal with the given one.
	*
	* @param {Vector4} v - The vector to test for equality.
	* @return {boolean} Whether this vector is equal with the given one.
	*/
	equals(v) {
		return v.x === this.x && v.y === this.y && v.z === this.z && v.w === this.w;
	}
	/**
	* Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`,
	* z value to be `array[ offset + 2 ]`, w value to be `array[ offset + 3 ]`.
	*
	* @param {Array<number>} array - An array holding the vector component values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Vector4} A reference to this vector.
	*/
	fromArray(array, offset = 0) {
		this.x = array[offset];
		this.y = array[offset + 1];
		this.z = array[offset + 2];
		this.w = array[offset + 3];
		return this;
	}
	/**
	* Writes the components of this vector to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the vector components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The vector components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.x;
		array[offset + 1] = this.y;
		array[offset + 2] = this.z;
		array[offset + 3] = this.w;
		return array;
	}
	/**
	* Sets the components of this vector from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding vector data.
	* @param {number} index - The index into the attribute.
	* @return {Vector4} A reference to this vector.
	*/
	fromBufferAttribute(attribute, index) {
		this.x = attribute.getX(index);
		this.y = attribute.getY(index);
		this.z = attribute.getZ(index);
		this.w = attribute.getW(index);
		return this;
	}
	/**
	* Sets each component of this vector to a pseudo-random value between `0` and
	* `1`, excluding `1`.
	*
	* @return {Vector4} A reference to this vector.
	*/
	random() {
		this.x = Math.random();
		this.y = Math.random();
		this.z = Math.random();
		this.w = Math.random();
		return this;
	}
	*[Symbol.iterator]() {
		yield this.x;
		yield this.y;
		yield this.z;
		yield this.w;
	}
};
/**
* Represents a 4x4 matrix.
*
* The most common use of a 4x4 matrix in 3D computer graphics is as a transformation matrix.
* For an introduction to transformation matrices as used in WebGL, check out [this tutorial](https://www.opengl-tutorial.org/beginners-tutorials/tutorial-3-matrices)
*
* This allows a 3D vector representing a point in 3D space to undergo
* transformations such as translation, rotation, shear, scale, reflection,
* orthogonal or perspective projection and so on, by being multiplied by the
* matrix. This is known as `applying` the matrix to the vector.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix4#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix4#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix4();
* m.set( 11, 12, 13, 14,
*        21, 22, 23, 24,
*        31, 32, 33, 34,
*        41, 42, 43, 44 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21, 31, 41,
*                12, 22, 32, 42,
*                13, 23, 33, 43,
*                14, 24, 34, 44 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix4 = class Matrix4 {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix4 = true;
	}
	/**
	* Constructs a new 4x4 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n14] - 1-4 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n24] - 2-4 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @param {number} [n34] - 3-4 matrix element.
	* @param {number} [n41] - 4-1 matrix element.
	* @param {number} [n42] - 4-2 matrix element.
	* @param {number} [n43] - 4-3 matrix element.
	* @param {number} [n44] - 4-4 matrix element.
	*/
	constructor(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44);
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n13] - 1-3 matrix element.
	* @param {number} [n14] - 1-4 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	* @param {number} [n23] - 2-3 matrix element.
	* @param {number} [n24] - 2-4 matrix element.
	* @param {number} [n31] - 3-1 matrix element.
	* @param {number} [n32] - 3-2 matrix element.
	* @param {number} [n33] - 3-3 matrix element.
	* @param {number} [n34] - 3-4 matrix element.
	* @param {number} [n41] - 4-1 matrix element.
	* @param {number} [n42] - 4-2 matrix element.
	* @param {number} [n43] - 4-3 matrix element.
	* @param {number} [n44] - 4-4 matrix element.
	* @return {Matrix4} A reference to this matrix.
	*/
	set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
		const te = this.elements;
		te[0] = n11;
		te[4] = n12;
		te[8] = n13;
		te[12] = n14;
		te[1] = n21;
		te[5] = n22;
		te[9] = n23;
		te[13] = n24;
		te[2] = n31;
		te[6] = n32;
		te[10] = n33;
		te[14] = n34;
		te[3] = n41;
		te[7] = n42;
		te[11] = n43;
		te[15] = n44;
		return this;
	}
	/**
	* Sets this matrix to the 4x4 identity matrix.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Returns a matrix with copied values from this instance.
	*
	* @return {Matrix4} A clone of this instance.
	*/
	clone() {
		return new Matrix4().fromArray(this.elements);
	}
	/**
	* Copies the values of the given matrix to this instance.
	*
	* @param {Matrix4} m - The matrix to copy.
	* @return {Matrix4} A reference to this matrix.
	*/
	copy(m) {
		const te = this.elements;
		const me = m.elements;
		te[0] = me[0];
		te[1] = me[1];
		te[2] = me[2];
		te[3] = me[3];
		te[4] = me[4];
		te[5] = me[5];
		te[6] = me[6];
		te[7] = me[7];
		te[8] = me[8];
		te[9] = me[9];
		te[10] = me[10];
		te[11] = me[11];
		te[12] = me[12];
		te[13] = me[13];
		te[14] = me[14];
		te[15] = me[15];
		return this;
	}
	/**
	* Copies the translation component of the given matrix
	* into this matrix's translation component.
	*
	* @param {Matrix4} m - The matrix to copy the translation component.
	* @return {Matrix4} A reference to this matrix.
	*/
	copyPosition(m) {
		const te = this.elements, me = m.elements;
		te[12] = me[12];
		te[13] = me[13];
		te[14] = me[14];
		return this;
	}
	/**
	* Sets the upper-left 3x3 elements of this matrix to the values of the given 3x3 matrix
	* and the remaining elements to the identity (the translation is reset).
	*
	* @param {Matrix3} m - The 3x3 matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	setFromMatrix3(m) {
		const me = m.elements;
		this.set(me[0], me[3], me[6], 0, me[1], me[4], me[7], 0, me[2], me[5], me[8], 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Extracts the basis vectors of this matrix into the three vectors provided.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	extractBasis(xAxis, yAxis, zAxis) {
		if (this.determinantAffine() === 0) {
			xAxis.set(1, 0, 0);
			yAxis.set(0, 1, 0);
			zAxis.set(0, 0, 1);
			return this;
		}
		xAxis.setFromMatrixColumn(this, 0);
		yAxis.setFromMatrixColumn(this, 1);
		zAxis.setFromMatrixColumn(this, 2);
		return this;
	}
	/**
	* Sets the given basis vectors to this matrix.
	*
	* @param {Vector3} xAxis - The basis's x axis.
	* @param {Vector3} yAxis - The basis's y axis.
	* @param {Vector3} zAxis - The basis's z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeBasis(xAxis, yAxis, zAxis) {
		this.set(xAxis.x, yAxis.x, zAxis.x, 0, xAxis.y, yAxis.y, zAxis.y, 0, xAxis.z, yAxis.z, zAxis.z, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Extracts the rotation component of the given matrix
	* into this matrix's rotation component.
	*
	* Note: This method does not support reflection matrices.
	*
	* @param {Matrix4} m - The matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	extractRotation(m) {
		if (m.determinantAffine() === 0) return this.identity();
		const te = this.elements;
		const me = m.elements;
		const scaleX = 1 / _v1$7.setFromMatrixColumn(m, 0).length();
		const scaleY = 1 / _v1$7.setFromMatrixColumn(m, 1).length();
		const scaleZ = 1 / _v1$7.setFromMatrixColumn(m, 2).length();
		te[0] = me[0] * scaleX;
		te[1] = me[1] * scaleX;
		te[2] = me[2] * scaleX;
		te[3] = 0;
		te[4] = me[4] * scaleY;
		te[5] = me[5] * scaleY;
		te[6] = me[6] * scaleY;
		te[7] = 0;
		te[8] = me[8] * scaleZ;
		te[9] = me[9] * scaleZ;
		te[10] = me[10] * scaleZ;
		te[11] = 0;
		te[12] = 0;
		te[13] = 0;
		te[14] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Sets the rotation component (the upper left 3x3 matrix) of this matrix to
	* the rotation specified by the given Euler angles. The rest of
	* the matrix is set to the identity. Depending on the {@link Euler#order},
	* there are six possible outcomes. See [this page](https://en.wikipedia.org/wiki/Euler_angles#Rotation_matrix)
	* for a complete list.
	*
	* @param {Euler} euler - The Euler angles.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationFromEuler(euler) {
		const te = this.elements;
		const x = euler.x, y = euler.y, z = euler.z;
		const a = Math.cos(x), b = Math.sin(x);
		const c = Math.cos(y), d = Math.sin(y);
		const e = Math.cos(z), f = Math.sin(z);
		if (euler.order === "XYZ") {
			const ae = a * e, af = a * f, be = b * e, bf = b * f;
			te[0] = c * e;
			te[4] = -c * f;
			te[8] = d;
			te[1] = af + be * d;
			te[5] = ae - bf * d;
			te[9] = -b * c;
			te[2] = bf - ae * d;
			te[6] = be + af * d;
			te[10] = a * c;
		} else if (euler.order === "YXZ") {
			const ce = c * e, cf = c * f, de = d * e, df = d * f;
			te[0] = ce + df * b;
			te[4] = de * b - cf;
			te[8] = a * d;
			te[1] = a * f;
			te[5] = a * e;
			te[9] = -b;
			te[2] = cf * b - de;
			te[6] = df + ce * b;
			te[10] = a * c;
		} else if (euler.order === "ZXY") {
			const ce = c * e, cf = c * f, de = d * e, df = d * f;
			te[0] = ce - df * b;
			te[4] = -a * f;
			te[8] = de + cf * b;
			te[1] = cf + de * b;
			te[5] = a * e;
			te[9] = df - ce * b;
			te[2] = -a * d;
			te[6] = b;
			te[10] = a * c;
		} else if (euler.order === "ZYX") {
			const ae = a * e, af = a * f, be = b * e, bf = b * f;
			te[0] = c * e;
			te[4] = be * d - af;
			te[8] = ae * d + bf;
			te[1] = c * f;
			te[5] = bf * d + ae;
			te[9] = af * d - be;
			te[2] = -d;
			te[6] = b * c;
			te[10] = a * c;
		} else if (euler.order === "YZX") {
			const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
			te[0] = c * e;
			te[4] = bd - ac * f;
			te[8] = bc * f + ad;
			te[1] = f;
			te[5] = a * e;
			te[9] = -b * e;
			te[2] = -d * e;
			te[6] = ad * f + bc;
			te[10] = ac - bd * f;
		} else if (euler.order === "XZY") {
			const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
			te[0] = c * e;
			te[4] = -f;
			te[8] = d * e;
			te[1] = ac * f + bd;
			te[5] = a * e;
			te[9] = ad * f - bc;
			te[2] = bc * f - ad;
			te[6] = b * e;
			te[10] = bd * f + ac;
		}
		te[3] = 0;
		te[7] = 0;
		te[11] = 0;
		te[12] = 0;
		te[13] = 0;
		te[14] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Sets the rotation component of this matrix to the rotation specified by
	* the given Quaternion as outlined [here](https://en.wikipedia.org/wiki/Rotation_matrix#Quaternion)
	* The rest of the matrix is set to the identity.
	*
	* @param {Quaternion} q - The Quaternion.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationFromQuaternion(q) {
		return this.compose(_zero, q, _one);
	}
	/**
	* Sets the rotation component of the transformation matrix, looking from `eye` towards
	* `target`, and oriented by the up-direction. Following the camera convention, the
	* negative z-axis of the result points towards `target`. The translation is not modified.
	*
	* @param {Vector3} eye - The eye vector.
	* @param {Vector3} target - The target vector.
	* @param {Vector3} up - The up vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	lookAt(eye, target, up) {
		const te = this.elements;
		_z.subVectors(eye, target);
		if (_z.lengthSq() === 0) _z.z = 1;
		_z.normalize();
		_x.crossVectors(up, _z);
		if (_x.lengthSq() === 0) {
			if (Math.abs(up.z) === 1) _z.x += 1e-4;
			else _z.z += 1e-4;
			_z.normalize();
			_x.crossVectors(up, _z);
		}
		_x.normalize();
		_y.crossVectors(_z, _x);
		te[0] = _x.x;
		te[4] = _y.x;
		te[8] = _z.x;
		te[1] = _x.y;
		te[5] = _y.y;
		te[9] = _z.y;
		te[2] = _x.z;
		te[6] = _y.z;
		te[10] = _z.z;
		return this;
	}
	/**
	* Post-multiplies this matrix by the given 4x4 matrix.
	*
	* @param {Matrix4} m - The matrix to multiply with.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiply(m) {
		return this.multiplyMatrices(this, m);
	}
	/**
	* Pre-multiplies this matrix by the given 4x4 matrix.
	*
	* @param {Matrix4} m - The matrix to multiply with.
	* @return {Matrix4} A reference to this matrix.
	*/
	premultiply(m) {
		return this.multiplyMatrices(m, this);
	}
	/**
	* Multiples the given 4x4 matrices and stores the result
	* in this matrix.
	*
	* @param {Matrix4} a - The first matrix.
	* @param {Matrix4} b - The second matrix.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiplyMatrices(a, b) {
		const ae = a.elements;
		const be = b.elements;
		const te = this.elements;
		const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
		const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
		const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
		const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
		const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
		const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
		const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
		const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];
		te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
		te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
		te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
		te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;
		te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
		te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
		te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
		te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;
		te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
		te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
		te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
		te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;
		te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
		te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
		te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
		te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;
		return this;
	}
	/**
	* Multiplies every component of the matrix by the given scalar.
	*
	* @param {number} s - The scalar.
	* @return {Matrix4} A reference to this matrix.
	*/
	multiplyScalar(s) {
		const te = this.elements;
		te[0] *= s;
		te[4] *= s;
		te[8] *= s;
		te[12] *= s;
		te[1] *= s;
		te[5] *= s;
		te[9] *= s;
		te[13] *= s;
		te[2] *= s;
		te[6] *= s;
		te[10] *= s;
		te[14] *= s;
		te[3] *= s;
		te[7] *= s;
		te[11] *= s;
		te[15] *= s;
		return this;
	}
	/**
	* Computes and returns the determinant of this matrix.
	*
	* @return {number} The determinant.
	*/
	determinant() {
		const te = this.elements;
		const n11 = te[0], n12 = te[4], n13 = te[8], n14 = te[12];
		const n21 = te[1], n22 = te[5], n23 = te[9], n24 = te[13];
		const n31 = te[2], n32 = te[6], n33 = te[10], n34 = te[14];
		const n41 = te[3], n42 = te[7], n43 = te[11], n44 = te[15];
		const t11 = n23 * n34 - n24 * n33;
		const t12 = n22 * n34 - n24 * n32;
		const t13 = n22 * n33 - n23 * n32;
		const t21 = n21 * n34 - n24 * n31;
		const t22 = n21 * n33 - n23 * n31;
		const t23 = n21 * n32 - n22 * n31;
		return n11 * (n42 * t11 - n43 * t12 + n44 * t13) - n12 * (n41 * t11 - n43 * t21 + n44 * t22) + n13 * (n41 * t12 - n42 * t21 + n44 * t23) - n14 * (n41 * t13 - n42 * t22 + n43 * t23);
	}
	/**
	* Computes and returns the determinant of the 4x4 matrix, but assumes the
	* matrix is affine, saving some computations.
	*
	* For affine matrices (like an object's world matrix), this value equals the
	* full 4x4 {@link Matrix4#determinant} but is cheaper to compute.
	*
	* Assumes the bottom row is [0, 0, 0, 1].
	*
	* @return {number} The determinant of the matrix.
	*/
	determinantAffine() {
		const te = this.elements;
		const n11 = te[0], n12 = te[4], n13 = te[8];
		const n21 = te[1], n22 = te[5], n23 = te[9];
		const n31 = te[2], n32 = te[6], n33 = te[10];
		return n11 * (n22 * n33 - n23 * n32) - n12 * (n21 * n33 - n23 * n31) + n13 * (n21 * n32 - n22 * n31);
	}
	/**
	* Transposes this matrix in place.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	transpose() {
		const te = this.elements;
		let tmp;
		tmp = te[1];
		te[1] = te[4];
		te[4] = tmp;
		tmp = te[2];
		te[2] = te[8];
		te[8] = tmp;
		tmp = te[6];
		te[6] = te[9];
		te[9] = tmp;
		tmp = te[3];
		te[3] = te[12];
		te[12] = tmp;
		tmp = te[7];
		te[7] = te[13];
		te[13] = tmp;
		tmp = te[11];
		te[11] = te[14];
		te[14] = tmp;
		return this;
	}
	/**
	* Sets the position component for this matrix from the given vector,
	* without affecting the rest of the matrix.
	*
	* @param {number|Vector3} x - The x component of the vector or alternatively the vector object.
	* @param {number} y - The y component of the vector.
	* @param {number} z - The z component of the vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	setPosition(x, y, z) {
		const te = this.elements;
		if (x.isVector3) {
			te[12] = x.x;
			te[13] = x.y;
			te[14] = x.z;
		} else {
			te[12] = x;
			te[13] = y;
			te[14] = z;
		}
		return this;
	}
	/**
	* Inverts this matrix, using the [analytic method](https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution).
	* You can not invert with a determinant of zero. If you attempt this, the method produces
	* a zero matrix instead.
	*
	* @return {Matrix4} A reference to this matrix.
	*/
	invert() {
		const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n41 = te[3], n12 = te[4], n22 = te[5], n32 = te[6], n42 = te[7], n13 = te[8], n23 = te[9], n33 = te[10], n43 = te[11], n14 = te[12], n24 = te[13], n34 = te[14], n44 = te[15], t1 = n11 * n22 - n21 * n12, t2 = n11 * n32 - n31 * n12, t3 = n11 * n42 - n41 * n12, t4 = n21 * n32 - n31 * n22, t5 = n21 * n42 - n41 * n22, t6 = n31 * n42 - n41 * n32, t7 = n13 * n24 - n23 * n14, t8 = n13 * n34 - n33 * n14, t9 = n13 * n44 - n43 * n14, t10 = n23 * n34 - n33 * n24, t11 = n23 * n44 - n43 * n24, t12 = n33 * n44 - n43 * n34;
		const det = t1 * t12 - t2 * t11 + t3 * t10 + t4 * t9 - t5 * t8 + t6 * t7;
		if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
		const detInv = 1 / det;
		te[0] = (n22 * t12 - n32 * t11 + n42 * t10) * detInv;
		te[1] = (n31 * t11 - n21 * t12 - n41 * t10) * detInv;
		te[2] = (n24 * t6 - n34 * t5 + n44 * t4) * detInv;
		te[3] = (n33 * t5 - n23 * t6 - n43 * t4) * detInv;
		te[4] = (n32 * t9 - n12 * t12 - n42 * t8) * detInv;
		te[5] = (n11 * t12 - n31 * t9 + n41 * t8) * detInv;
		te[6] = (n34 * t3 - n14 * t6 - n44 * t2) * detInv;
		te[7] = (n13 * t6 - n33 * t3 + n43 * t2) * detInv;
		te[8] = (n12 * t11 - n22 * t9 + n42 * t7) * detInv;
		te[9] = (n21 * t9 - n11 * t11 - n41 * t7) * detInv;
		te[10] = (n14 * t5 - n24 * t3 + n44 * t1) * detInv;
		te[11] = (n23 * t3 - n13 * t5 - n43 * t1) * detInv;
		te[12] = (n22 * t8 - n12 * t10 - n32 * t7) * detInv;
		te[13] = (n11 * t10 - n21 * t8 + n31 * t7) * detInv;
		te[14] = (n24 * t2 - n14 * t4 - n34 * t1) * detInv;
		te[15] = (n13 * t4 - n23 * t2 + n33 * t1) * detInv;
		return this;
	}
	/**
	* Scales each of the first three columns of this matrix by the corresponding component of the given vector.
	*
	* @param {Vector3} v - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	scale(v) {
		const te = this.elements;
		const x = v.x, y = v.y, z = v.z;
		te[0] *= x;
		te[4] *= y;
		te[8] *= z;
		te[1] *= x;
		te[5] *= y;
		te[9] *= z;
		te[2] *= x;
		te[6] *= y;
		te[10] *= z;
		te[3] *= x;
		te[7] *= y;
		te[11] *= z;
		return this;
	}
	/**
	* Gets the maximum scale value of the three axes.
	*
	* @return {number} The maximum scale.
	*/
	getMaxScaleOnAxis() {
		const te = this.elements;
		const scaleXSq = te[0] * te[0] + te[1] * te[1] + te[2] * te[2];
		const scaleYSq = te[4] * te[4] + te[5] * te[5] + te[6] * te[6];
		const scaleZSq = te[8] * te[8] + te[9] * te[9] + te[10] * te[10];
		return Math.sqrt(Math.max(scaleXSq, scaleYSq, scaleZSq));
	}
	/**
	* Sets this matrix as a translation transform from the given vector.
	*
	* @param {number|Vector3} x - The amount to translate in the X axis or alternatively a translation vector.
	* @param {number} y - The amount to translate in the Y axis.
	* @param {number} z - The amount to translate in the z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeTranslation(x, y, z) {
		if (x.isVector3) this.set(1, 0, 0, x.x, 0, 1, 0, x.y, 0, 0, 1, x.z, 0, 0, 0, 1);
		else this.set(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the X axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationX(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the Y axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationY(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the Z axis by
	* the given angle.
	*
	* @param {number} theta - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationZ(theta) {
		const c = Math.cos(theta), s = Math.sin(theta);
		this.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a rotational transformation around the given axis by
	* the given angle.
	*
	* @param {Vector3} axis - The normalized rotation axis.
	* @param {number} angle - The rotation in radians.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeRotationAxis(axis, angle) {
		const c = Math.cos(angle);
		const s = Math.sin(angle);
		const t = 1 - c;
		const x = axis.x, y = axis.y, z = axis.z;
		const tx = t * x, ty = t * y;
		this.set(tx * x + c, tx * y - s * z, tx * z + s * y, 0, tx * y + s * z, ty * y + c, ty * z - s * x, 0, tx * z - s * y, ty * z + s * x, t * z * z + c, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a scale transformation.
	*
	* @param {number} x - The amount to scale in the X axis.
	* @param {number} y - The amount to scale in the Y axis.
	* @param {number} z - The amount to scale in the Z axis.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeScale(x, y, z) {
		this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix as a shear transformation.
	*
	* @param {number} xy - The amount to shear X by Y.
	* @param {number} xz - The amount to shear X by Z.
	* @param {number} yx - The amount to shear Y by X.
	* @param {number} yz - The amount to shear Y by Z.
	* @param {number} zx - The amount to shear Z by X.
	* @param {number} zy - The amount to shear Z by Y.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeShear(xy, xz, yx, yz, zx, zy) {
		this.set(1, yx, zx, 0, xy, 1, zy, 0, xz, yz, 1, 0, 0, 0, 0, 1);
		return this;
	}
	/**
	* Sets this matrix to the transformation composed of the given position,
	* rotation (Quaternion) and scale.
	*
	* @param {Vector3} position - The position vector.
	* @param {Quaternion} quaternion - The rotation as a Quaternion.
	* @param {Vector3} scale - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	compose(position, quaternion, scale) {
		const te = this.elements;
		const x = quaternion._x, y = quaternion._y, z = quaternion._z, w = quaternion._w;
		const x2 = x + x, y2 = y + y, z2 = z + z;
		const xx = x * x2, xy = x * y2, xz = x * z2;
		const yy = y * y2, yz = y * z2, zz = z * z2;
		const wx = w * x2, wy = w * y2, wz = w * z2;
		const sx = scale.x, sy = scale.y, sz = scale.z;
		te[0] = (1 - (yy + zz)) * sx;
		te[1] = (xy + wz) * sx;
		te[2] = (xz - wy) * sx;
		te[3] = 0;
		te[4] = (xy - wz) * sy;
		te[5] = (1 - (xx + zz)) * sy;
		te[6] = (yz + wx) * sy;
		te[7] = 0;
		te[8] = (xz + wy) * sz;
		te[9] = (yz - wx) * sz;
		te[10] = (1 - (xx + yy)) * sz;
		te[11] = 0;
		te[12] = position.x;
		te[13] = position.y;
		te[14] = position.z;
		te[15] = 1;
		return this;
	}
	/**
	* Decomposes this matrix into its position, rotation and scale components
	* and provides the result in the given objects.
	*
	* Note: Not all matrices are decomposable in this way. For example, if an
	* object has a non-uniformly scaled parent, then the object's world matrix
	* may not be decomposable, and this method may not be appropriate.
	*
	* @param {Vector3} position - The position vector.
	* @param {Quaternion} quaternion - The rotation as a Quaternion.
	* @param {Vector3} scale - The scale vector.
	* @return {Matrix4} A reference to this matrix.
	*/
	decompose(position, quaternion, scale) {
		const te = this.elements;
		position.x = te[12];
		position.y = te[13];
		position.z = te[14];
		const det = this.determinantAffine();
		if (det === 0) {
			scale.set(1, 1, 1);
			quaternion.identity();
			return this;
		}
		let sx = _v1$7.set(te[0], te[1], te[2]).length();
		const sy = _v1$7.set(te[4], te[5], te[6]).length();
		const sz = _v1$7.set(te[8], te[9], te[10]).length();
		if (det < 0) sx = -sx;
		_m1$2.copy(this);
		const invSX = 1 / sx;
		const invSY = 1 / sy;
		const invSZ = 1 / sz;
		_m1$2.elements[0] *= invSX;
		_m1$2.elements[1] *= invSX;
		_m1$2.elements[2] *= invSX;
		_m1$2.elements[4] *= invSY;
		_m1$2.elements[5] *= invSY;
		_m1$2.elements[6] *= invSY;
		_m1$2.elements[8] *= invSZ;
		_m1$2.elements[9] *= invSZ;
		_m1$2.elements[10] *= invSZ;
		quaternion.setFromRotationMatrix(_m1$2);
		scale.x = sx;
		scale.y = sy;
		scale.z = sz;
		return this;
	}
	/**
	* Creates a perspective projection matrix. This is used internally by
	* {@link PerspectiveCamera#updateProjectionMatrix}.
	
	* @param {number} left - Left boundary of the viewing frustum at the near plane.
	* @param {number} right - Right boundary of the viewing frustum at the near plane.
	* @param {number} top - Top boundary of the viewing frustum at the near plane.
	* @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
	* @param {number} near - The distance from the camera to the near plane.
	* @param {number} far - The distance from the camera to the far plane.
	* @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
	* @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
	* @return {Matrix4} A reference to this matrix.
	*/
	makePerspective(left, right, top, bottom, near, far, coordinateSystem = WebGLCoordinateSystem, reversedDepth = false) {
		const te = this.elements;
		const x = 2 * near / (right - left);
		const y = 2 * near / (top - bottom);
		const a = (right + left) / (right - left);
		const b = (top + bottom) / (top - bottom);
		let c, d;
		if (reversedDepth) {
			c = near / (far - near);
			d = far * near / (far - near);
		} else if (coordinateSystem === 2e3) {
			c = -(far + near) / (far - near);
			d = -2 * far * near / (far - near);
		} else if (coordinateSystem === 2001) {
			c = -far / (far - near);
			d = -far * near / (far - near);
		} else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + coordinateSystem);
		te[0] = x;
		te[4] = 0;
		te[8] = a;
		te[12] = 0;
		te[1] = 0;
		te[5] = y;
		te[9] = b;
		te[13] = 0;
		te[2] = 0;
		te[6] = 0;
		te[10] = c;
		te[14] = d;
		te[3] = 0;
		te[7] = 0;
		te[11] = -1;
		te[15] = 0;
		return this;
	}
	/**
	* Creates a orthographic projection matrix. This is used internally by
	* {@link OrthographicCamera#updateProjectionMatrix}.
	
	* @param {number} left - Left boundary of the viewing frustum at the near plane.
	* @param {number} right - Right boundary of the viewing frustum at the near plane.
	* @param {number} top - Top boundary of the viewing frustum at the near plane.
	* @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
	* @param {number} near - The distance from the camera to the near plane.
	* @param {number} far - The distance from the camera to the far plane.
	* @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
	* @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
	* @return {Matrix4} A reference to this matrix.
	*/
	makeOrthographic(left, right, top, bottom, near, far, coordinateSystem = WebGLCoordinateSystem, reversedDepth = false) {
		const te = this.elements;
		const x = 2 / (right - left);
		const y = 2 / (top - bottom);
		const a = -(right + left) / (right - left);
		const b = -(top + bottom) / (top - bottom);
		let c, d;
		if (reversedDepth) {
			c = 1 / (far - near);
			d = far / (far - near);
		} else if (coordinateSystem === 2e3) {
			c = -2 / (far - near);
			d = -(far + near) / (far - near);
		} else if (coordinateSystem === 2001) {
			c = -1 / (far - near);
			d = -near / (far - near);
		} else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + coordinateSystem);
		te[0] = x;
		te[4] = 0;
		te[8] = 0;
		te[12] = a;
		te[1] = 0;
		te[5] = y;
		te[9] = 0;
		te[13] = b;
		te[2] = 0;
		te[6] = 0;
		te[10] = c;
		te[14] = d;
		te[3] = 0;
		te[7] = 0;
		te[11] = 0;
		te[15] = 1;
		return this;
	}
	/**
	* Returns `true` if this matrix is equal with the given one.
	*
	* @param {Matrix4} matrix - The matrix to test for equality.
	* @return {boolean} Whether this matrix is equal with the given one.
	*/
	equals(matrix) {
		const te = this.elements;
		const me = matrix.elements;
		for (let i = 0; i < 16; i++) if (te[i] !== me[i]) return false;
		return true;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix4} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 16; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Writes the elements of this matrix to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The matrix elements in column-major order.
	*/
	toArray(array = [], offset = 0) {
		const te = this.elements;
		array[offset] = te[0];
		array[offset + 1] = te[1];
		array[offset + 2] = te[2];
		array[offset + 3] = te[3];
		array[offset + 4] = te[4];
		array[offset + 5] = te[5];
		array[offset + 6] = te[6];
		array[offset + 7] = te[7];
		array[offset + 8] = te[8];
		array[offset + 9] = te[9];
		array[offset + 10] = te[10];
		array[offset + 11] = te[11];
		array[offset + 12] = te[12];
		array[offset + 13] = te[13];
		array[offset + 14] = te[14];
		array[offset + 15] = te[15];
		return array;
	}
};
const _v1$7 = /*@__PURE__*/ new Vector3();
const _m1$2 = /*@__PURE__*/ new Matrix4();
const _zero = /*@__PURE__*/ new Vector3(0, 0, 0);
const _one = /*@__PURE__*/ new Vector3(1, 1, 1);
const _x = /*@__PURE__*/ new Vector3();
const _y = /*@__PURE__*/ new Vector3();
const _z = /*@__PURE__*/ new Vector3();
const _matrix$2 = /*@__PURE__*/ new Matrix4();
const _quaternion$4 = /*@__PURE__*/ new Quaternion();
/**
* A class representing Euler angles.
*
* Euler angles describe a rotational transformation by rotating an object on
* its various axes in specified amounts per axis, and a specified axis
* order.
*
* Iterating through an instance will yield its components (x, y, z,
* order) in the corresponding order.
*
* ```js
* const a = new THREE.Euler( 0, 1, 1.57, 'XYZ' );
* const b = new THREE.Vector3( 1, 0, 1 );
* b.applyEuler(a);
* ```
*/
var Euler = class Euler {
	/**
	* Constructs a new euler instance.
	*
	* @param {number} [x=0] - The angle of the x axis in radians.
	* @param {number} [y=0] - The angle of the y axis in radians.
	* @param {number} [z=0] - The angle of the z axis in radians.
	* @param {string} [order=Euler.DEFAULT_ORDER] - A string representing the order that the rotations are applied.
	*/
	constructor(x = 0, y = 0, z = 0, order = Euler.DEFAULT_ORDER) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isEuler = true;
		this._x = x;
		this._y = y;
		this._z = z;
		this._order = order;
	}
	/**
	* The angle of the x axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get x() {
		return this._x;
	}
	set x(value) {
		this._x = value;
		this._onChangeCallback();
	}
	/**
	* The angle of the y axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get y() {
		return this._y;
	}
	set y(value) {
		this._y = value;
		this._onChangeCallback();
	}
	/**
	* The angle of the z axis in radians.
	*
	* @type {number}
	* @default 0
	*/
	get z() {
		return this._z;
	}
	set z(value) {
		this._z = value;
		this._onChangeCallback();
	}
	/**
	* A string representing the order that the rotations are applied.
	*
	* three.js uses intrinsic rotations, meaning each rotation is performed around
	* the local axes of the already rotated object. For `'XYZ'`, the object is rotated
	* around its local X axis first, then its local Y axis and finally its local Z axis,
	* which equals the rotation matrix `Rx * Ry * Rz`.
	*
	* @type {string}
	* @default 'XYZ'
	*/
	get order() {
		return this._order;
	}
	set order(value) {
		this._order = value;
		this._onChangeCallback();
	}
	/**
	* Sets the Euler components.
	*
	* @param {number} x - The angle of the x axis in radians.
	* @param {number} y - The angle of the y axis in radians.
	* @param {number} z - The angle of the z axis in radians.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	set(x, y, z, order = this._order) {
		this._x = x;
		this._y = y;
		this._z = z;
		this._order = order;
		this._onChangeCallback();
		return this;
	}
	/**
	* Returns a new Euler instance with copied values from this instance.
	*
	* @return {Euler} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._order);
	}
	/**
	* Copies the values of the given Euler instance to this instance.
	*
	* @param {Euler} euler - The Euler instance to copy.
	* @return {Euler} A reference to this Euler instance.
	*/
	copy(euler) {
		this._x = euler._x;
		this._y = euler._y;
		this._z = euler._z;
		this._order = euler._order;
		this._onChangeCallback();
		return this;
	}
	/**
	* Sets the angles of this Euler instance from a pure rotation matrix.
	*
	* @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromRotationMatrix(m, order = this._order, update = true) {
		const te = m.elements;
		const m11 = te[0], m12 = te[4], m13 = te[8];
		const m21 = te[1], m22 = te[5], m23 = te[9];
		const m31 = te[2], m32 = te[6], m33 = te[10];
		switch (order) {
			case "XYZ":
				this._y = Math.asin(clamp(m13, -1, 1));
				if (Math.abs(m13) < .9999999) {
					this._x = Math.atan2(-m23, m33);
					this._z = Math.atan2(-m12, m11);
				} else {
					this._x = Math.atan2(m32, m22);
					this._z = 0;
				}
				break;
			case "YXZ":
				this._x = Math.asin(-clamp(m23, -1, 1));
				if (Math.abs(m23) < .9999999) {
					this._y = Math.atan2(m13, m33);
					this._z = Math.atan2(m21, m22);
				} else {
					this._y = Math.atan2(-m31, m11);
					this._z = 0;
				}
				break;
			case "ZXY":
				this._x = Math.asin(clamp(m32, -1, 1));
				if (Math.abs(m32) < .9999999) {
					this._y = Math.atan2(-m31, m33);
					this._z = Math.atan2(-m12, m22);
				} else {
					this._y = 0;
					this._z = Math.atan2(m21, m11);
				}
				break;
			case "ZYX":
				this._y = Math.asin(-clamp(m31, -1, 1));
				if (Math.abs(m31) < .9999999) {
					this._x = Math.atan2(m32, m33);
					this._z = Math.atan2(m21, m11);
				} else {
					this._x = 0;
					this._z = Math.atan2(-m12, m22);
				}
				break;
			case "YZX":
				this._z = Math.asin(clamp(m21, -1, 1));
				if (Math.abs(m21) < .9999999) {
					this._x = Math.atan2(-m23, m22);
					this._y = Math.atan2(-m31, m11);
				} else {
					this._x = 0;
					this._y = Math.atan2(m13, m33);
				}
				break;
			case "XZY":
				this._z = Math.asin(-clamp(m12, -1, 1));
				if (Math.abs(m12) < .9999999) {
					this._x = Math.atan2(m32, m22);
					this._y = Math.atan2(m13, m11);
				} else {
					this._x = Math.atan2(-m23, m33);
					this._y = 0;
				}
				break;
			default: warn("Euler: .setFromRotationMatrix() encountered an unknown order: " + order);
		}
		this._order = order;
		if (update === true) this._onChangeCallback();
		return this;
	}
	/**
	* Sets the angles of this Euler instance from a normalized quaternion.
	*
	* @param {Quaternion} q - A normalized Quaternion.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromQuaternion(q, order, update) {
		_matrix$2.makeRotationFromQuaternion(q);
		return this.setFromRotationMatrix(_matrix$2, order, update);
	}
	/**
	* Sets the angles of this Euler instance from the given vector.
	*
	* @param {Vector3} v - The vector.
	* @param {string} [order] - A string representing the order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	setFromVector3(v, order = this._order) {
		return this.set(v.x, v.y, v.z, order);
	}
	/**
	* Resets the euler angle with a new order by creating a quaternion from this
	* euler angle and then setting this euler angle with the quaternion and the
	* new order.
	*
	* Warning: This discards revolution information.
	*
	* @param {string} [newOrder] - A string representing the new order that the rotations are applied.
	* @return {Euler} A reference to this Euler instance.
	*/
	reorder(newOrder) {
		_quaternion$4.setFromEuler(this);
		return this.setFromQuaternion(_quaternion$4, newOrder);
	}
	/**
	* Returns `true` if this Euler instance is equal with the given one.
	*
	* @param {Euler} euler - The Euler instance to test for equality.
	* @return {boolean} Whether this Euler instance is equal with the given one.
	*/
	equals(euler) {
		return euler._x === this._x && euler._y === this._y && euler._z === this._z && euler._order === this._order;
	}
	/**
	* Sets this Euler instance's components to values from the given array. The first three
	* entries of the array are assign to the x,y and z components. An optional fourth entry
	* defines the Euler order.
	*
	* @param {Array<number,number,number,?string>} array - An array holding the Euler component values.
	* @return {Euler} A reference to this Euler instance.
	*/
	fromArray(array) {
		this._x = array[0];
		this._y = array[1];
		this._z = array[2];
		if (array[3] !== void 0) this._order = array[3];
		this._onChangeCallback();
		return this;
	}
	/**
	* Writes the components of this Euler instance to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number,number,number,string>} [array=[]] - The target array holding the Euler components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number,number,number,string>} The Euler components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this._x;
		array[offset + 1] = this._y;
		array[offset + 2] = this._z;
		array[offset + 3] = this._order;
		return array;
	}
	_onChange(callback) {
		this._onChangeCallback = callback;
		return this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x;
		yield this._y;
		yield this._z;
		yield this._order;
	}
};
/**
* The default Euler angle order.
*
* @static
* @type {string}
* @default 'XYZ'
*/
Euler.DEFAULT_ORDER = "XYZ";
/**
* A layers object assigns an 3D object to 1 or more of 32
* layers numbered `0` to `31` - internally the layers are stored as a
* bit mask, and by default all 3D objects are a member of layer `0`.
*
* This can be used to control visibility - an object must share a layer with
* a camera to be visible when that camera's view is
* rendered.
*
* All classes that inherit from {@link Object3D} have an `layers` property which
* is an instance of this class.
*/
var Layers = class {
	/**
	* Constructs a new layers instance, with membership
	* initially set to layer `0`.
	*/
	constructor() {
		/**
		* A bit mask storing which of the 32 layers this layers object is currently
		* a member of.
		*
		* @type {number}
		*/
		this.mask = 1;
	}
	/**
	* Sets membership to the given layer, and remove membership all other layers.
	*
	* @param {number} layer - The layer to set.
	*/
	set(layer) {
		this.mask = (1 << layer | 0) >>> 0;
	}
	/**
	* Adds membership of the given layer.
	*
	* @param {number} layer - The layer to enable.
	*/
	enable(layer) {
		this.mask |= 1 << layer | 0;
	}
	/**
	* Adds membership to all layers.
	*/
	enableAll() {
		this.mask = -1;
	}
	/**
	* Toggles the membership of the given layer.
	*
	* @param {number} layer - The layer to toggle.
	*/
	toggle(layer) {
		this.mask ^= 1 << layer | 0;
	}
	/**
	* Removes membership of the given layer.
	*
	* @param {number} layer - The layer to enable.
	*/
	disable(layer) {
		this.mask &= ~(1 << layer | 0);
	}
	/**
	* Removes the membership from all layers.
	*/
	disableAll() {
		this.mask = 0;
	}
	/**
	* Returns `true` if this and the given layers object have at least one
	* layer in common.
	*
	* @param {Layers} layers - The layers to test.
	* @return {boolean } Whether this and the given layers object have at least one layer in common or not.
	*/
	test(layers) {
		return (this.mask & layers.mask) !== 0;
	}
	/**
	* Returns `true` if the given layer is enabled.
	*
	* @param {number} layer - The layer to test.
	* @return {boolean } Whether the given layer is enabled or not.
	*/
	isEnabled(layer) {
		return (this.mask & (1 << layer | 0)) !== 0;
	}
};
let _object3DId = 0;
const _v1$6 = /*@__PURE__*/ new Vector3();
const _q1 = /*@__PURE__*/ new Quaternion();
const _m1$1 = /*@__PURE__*/ new Matrix4();
const _target = /*@__PURE__*/ new Vector3();
const _position$4 = /*@__PURE__*/ new Vector3();
const _scale$3 = /*@__PURE__*/ new Vector3();
const _quaternion$3 = /*@__PURE__*/ new Quaternion();
const _xAxis = /*@__PURE__*/ new Vector3(1, 0, 0);
const _yAxis = /*@__PURE__*/ new Vector3(0, 1, 0);
const _zAxis = /*@__PURE__*/ new Vector3(0, 0, 1);
/**
* Fires when the object has been added to its parent object.
*
* Adding 3D objects inside a listener of this event is not supported.
*
* @event Object3D#added
* @type {Object}
*/
const _addedEvent = { type: "added" };
/**
* Fires when the object has been removed from its parent object.
*
* Removing 3D objects inside a listener of this event is not supported.
*
* @event Object3D#removed
* @type {Object}
*/
const _removedEvent = { type: "removed" };
/**
* Fires when a new child object has been added.
*
* Adding 3D objects inside a listener of this event is not supported.
*
* @event Object3D#childadded
* @type {Object}
*/
const _childaddedEvent = {
	type: "childadded",
	child: null
};
/**
* Fires when a child object has been removed.
*
* Removing 3D objects inside a listener of this event is not supported.
*
* @event Object3D#childremoved
* @type {Object}
*/
const _childremovedEvent = {
	type: "childremoved",
	child: null
};
let _defaultMatrixAutoUpdate = true;
let _defaultMatrixWorldAutoUpdate = true;
/**
* This is the base class for most objects in three.js and provides a set of
* properties and methods for manipulating objects in 3D space.
*
* @augments EventDispatcher
*/
var Object3D = class Object3D extends EventDispatcher {
	/**
	* Constructs a new 3D object.
	*/
	constructor() {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isObject3D = true;
		/**
		* The ID of the 3D object.
		*
		* @name Object3D#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _object3DId++ });
		/**
		* The UUID of the 3D object.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The name of the 3D object.
		*
		* @type {string}
		*/
		this.name = "";
		/**
		* The type property is used for detecting the object type
		* in context of serialization/deserialization.
		*
		* @type {string}
		* @readonly
		*/
		this.type = "Object3D";
		/**
		* A reference to the parent object.
		*
		* @type {?Object3D}
		* @default null
		*/
		this.parent = null;
		/**
		* An array holding the child 3D objects of this instance.
		*
		* @type {Array<Object3D>}
		*/
		this.children = [];
		/**
		* Defines the `up` direction of the 3D object which influences
		* the orientation via methods like {@link Object3D#lookAt}.
		*
		* The default values for all 3D objects is defined by `Object3D.DEFAULT_UP`.
		*
		* @type {Vector3}
		*/
		this.up = Object3D.DEFAULT_UP.clone();
		const position = new Vector3();
		const rotation = new Euler();
		const quaternion = new Quaternion();
		const scale = new Vector3(1, 1, 1);
		function onRotationChange() {
			quaternion.setFromEuler(rotation, false);
		}
		function onQuaternionChange() {
			rotation.setFromQuaternion(quaternion, void 0, false);
		}
		rotation._onChange(onRotationChange);
		quaternion._onChange(onQuaternionChange);
		Object.defineProperties(this, {
			/**
			* Represents the object's local position.
			*
			* @name Object3D#position
			* @type {Vector3}
			* @default (0,0,0)
			*/
			position: {
				configurable: true,
				enumerable: true,
				value: position
			},
			/**
			* Represents the object's local rotation as Euler angles, in radians.
			*
			* @name Object3D#rotation
			* @type {Euler}
			* @default (0,0,0)
			*/
			rotation: {
				configurable: true,
				enumerable: true,
				value: rotation
			},
			/**
			* Represents the object's local rotation as Quaternions.
			*
			* @name Object3D#quaternion
			* @type {Quaternion}
			*/
			quaternion: {
				configurable: true,
				enumerable: true,
				value: quaternion
			},
			/**
			* Represents the object's local scale.
			*
			* @name Object3D#scale
			* @type {Vector3}
			* @default (1,1,1)
			*/
			scale: {
				configurable: true,
				enumerable: true,
				value: scale
			},
			/**
			* Represents the object's model-view matrix.
			*
			* @name Object3D#modelViewMatrix
			* @type {Matrix4}
			*/
			modelViewMatrix: { value: new Matrix4() },
			/**
			* Represents the object's normal matrix.
			*
			* @name Object3D#normalMatrix
			* @type {Matrix3}
			*/
			normalMatrix: { value: new Matrix3() }
		});
		/**
		* Represents the object's transformation matrix in local space.
		*
		* @type {Matrix4}
		*/
		this.matrix = new Matrix4();
		/**
		* Represents the object's transformation matrix in world space.
		* If the 3D object has no parent, then it's identical to the local transformation matrix
		*
		* @type {Matrix4}
		*/
		this.matrixWorld = new Matrix4();
		/**
		* When set to `true`, the engine automatically computes the local matrix from position,
		* rotation and scale every frame. If set to `false`, the app is responsible for recomputing
		* the local matrix by calling `updateMatrix()`.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixAutoUpdate = _defaultMatrixAutoUpdate;
		/**
		* When set to `true`, the engine automatically computes the world matrix from the current local
		* matrix and the object's transformation hierarchy. If set to `false`, the app is responsible for
		* recomputing the world matrix by directly updating the `matrixWorld` property.
		*
		* @type {boolean}
		* @default true
		*/
		this.matrixWorldAutoUpdate = _defaultMatrixWorldAutoUpdate;
		/**
		* When set to `true`, it calculates the world matrix in that frame and resets this property
		* to `false`.
		*
		* @type {boolean}
		* @default false
		*/
		this.matrixWorldNeedsUpdate = false;
		/**
		* The layer membership of the 3D object. The 3D object is only visible if it has
		* at least one layer in common with the camera in use. This property can also be
		* used to filter out unwanted objects in ray-intersection tests when using {@link Raycaster}.
		*
		* @type {Layers}
		*/
		this.layers = new Layers();
		/**
		* When set to `true`, the 3D object gets rendered.
		*
		* @type {boolean}
		* @default true
		*/
		this.visible = true;
		/**
		* When set to `true`, the 3D object gets rendered into shadow maps.
		*
		* @type {boolean}
		* @default false
		*/
		this.castShadow = false;
		/**
		* When set to `true`, the 3D object is affected by shadows in the scene.
		*
		* @type {boolean}
		* @default false
		*/
		this.receiveShadow = false;
		/**
		* When set to `true`, the 3D object is honored by view frustum culling.
		*
		* @type {boolean}
		* @default true
		*/
		this.frustumCulled = true;
		/**
		* This value allows the default rendering order of scene graph objects to be
		* overridden although opaque and transparent objects remain sorted independently.
		* When this property is set for an instance of {@link Group}, all descendants
		* objects will be sorted and rendered together. Sorting is from lowest to highest
		* render order.
		*
		* @type {number}
		* @default 0
		*/
		this.renderOrder = 0;
		/**
		* An array holding the animation clips of the 3D object.
		*
		* @type {Array<AnimationClip>}
		*/
		this.animations = [];
		/**
		* Custom depth material to be used when rendering to the depth map. Can only be used
		* in context of meshes, lines and points. When shadow-casting with a {@link DirectionalLight} or {@link SpotLight},
		* if you are modifying vertex positions in the vertex shader you must specify a custom depth
		* material for proper shadows.
		*
		* Only relevant in context of {@link WebGLRenderer}.
		*
		* @type {(Material|undefined)}
		* @default undefined
		*/
		this.customDepthMaterial = void 0;
		/**
		* Same as {@link Object3D#customDepthMaterial}, but used with {@link PointLight}.
		*
		* Only relevant in context of {@link WebGLRenderer}.
		*
		* @type {(Material|undefined)}
		* @default undefined
		*/
		this.customDistanceMaterial = void 0;
		/**
		* Whether the 3D object is supposed to be static or not. If set to `true`, it means
		* the 3D object is not going to be changed after the first render. This includes
		* world transform, geometry, and material settings. A static 3D object can be processed
		* by the renderer slightly faster since certain state checks can be bypassed.
		*
		* The flag is not implicitly applied to children.
		*
		* Only relevant in context of {@link WebGPURenderer}.
		*
		* @type {boolean}
		* @default false
		*/
		this.static = false;
		/**
		* An object that can be used to store custom data about the 3D object. It
		* should not hold references to functions as these will not be cloned.
		*
		* @type {Object}
		*/
		this.userData = {};
		/**
		* The pivot point for rotation and scale transformations.
		* When set, rotation and scale are applied around this point
		* instead of the object's origin.
		*
		* @type {?Vector3}
		* @default null
		*/
		this.pivot = null;
	}
	/**
	* A callback that is executed immediately before a 3D object is rendered to a shadow map.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} object - The 3D object.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {Camera} shadowCamera - The shadow camera.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} depthMaterial - The depth material.
	* @param {Object} group - The geometry group data.
	*/
	onBeforeShadow() {}
	/**
	* A callback that is executed immediately after a 3D object is rendered to a shadow map.
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} object - The 3D object.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {Camera} shadowCamera - The shadow camera.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} depthMaterial - The depth material.
	* @param {Object} group - The geometry group data.
	*/
	onAfterShadow() {}
	/**
	* A callback that is executed immediately before a 3D object is rendered.
	* Only invoked for renderable 3D objects like meshes, lines, points or sprites, and for
	* the scene passed to `render()` (with different arguments).
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} scene - The scene.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} material - The 3D object's material.
	* @param {Object} group - The geometry group data.
	*/
	onBeforeRender() {}
	/**
	* A callback that is executed immediately after a 3D object is rendered.
	* Only invoked for renderable 3D objects like meshes, lines, points or sprites, and for
	* the scene passed to `render()` (with different arguments).
	*
	* @param {Renderer|WebGLRenderer} renderer - The renderer.
	* @param {Object3D} scene - The scene.
	* @param {Camera} camera - The camera that is used to render the scene.
	* @param {BufferGeometry} geometry - The 3D object's geometry.
	* @param {Material} material - The 3D object's material.
	* @param {Object} group - The geometry group data.
	*/
	onAfterRender() {}
	/**
	* Applies the given transformation matrix to the object and updates the object's position,
	* rotation and scale.
	*
	* @param {Matrix4} matrix - The transformation matrix.
	*/
	applyMatrix4(matrix) {
		if (this.matrixAutoUpdate) this.updateMatrix();
		this.matrix.premultiply(matrix);
		this.matrix.decompose(this.position, this.quaternion, this.scale);
		if (this.pivot !== null) this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot);
	}
	/**
	* Applies a rotation represented by given the quaternion to the 3D object.
	*
	* @param {Quaternion} q - The quaternion.
	* @return {Object3D} A reference to this instance.
	*/
	applyQuaternion(q) {
		this.quaternion.premultiply(q);
		return this;
	}
	/**
	* Sets the given rotation represented as an axis/angle couple to the 3D object.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	*/
	setRotationFromAxisAngle(axis, angle) {
		this.quaternion.setFromAxisAngle(axis, angle);
	}
	/**
	* Sets the given rotation represented as Euler angles to the 3D object.
	*
	* @param {Euler} euler - The Euler angles.
	*/
	setRotationFromEuler(euler) {
		this.quaternion.setFromEuler(euler, true);
	}
	/**
	* Sets the given rotation represented as rotation matrix to the 3D object.
	*
	* @param {Matrix4} m - Although a 4x4 matrix is expected, the upper 3x3 portion must be
	* a pure rotation matrix (i.e, unscaled).
	*/
	setRotationFromMatrix(m) {
		this.quaternion.setFromRotationMatrix(m);
	}
	/**
	* Sets the given rotation represented as a Quaternion to the 3D object.
	*
	* @param {Quaternion} q - The Quaternion
	*/
	setRotationFromQuaternion(q) {
		this.quaternion.copy(q);
	}
	/**
	* Rotates the 3D object along an axis in local space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateOnAxis(axis, angle) {
		_q1.setFromAxisAngle(axis, angle);
		this.quaternion.multiply(_q1);
		return this;
	}
	/**
	* Rotates the 3D object along an axis in world space. The method assumes the
	* 3D object has no rotated parent; otherwise the axis is interpreted in the
	* parent's space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateOnWorldAxis(axis, angle) {
		_q1.setFromAxisAngle(axis, angle);
		this.quaternion.premultiply(_q1);
		return this;
	}
	/**
	* Rotates the 3D object around its X axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateX(angle) {
		return this.rotateOnAxis(_xAxis, angle);
	}
	/**
	* Rotates the 3D object around its Y axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateY(angle) {
		return this.rotateOnAxis(_yAxis, angle);
	}
	/**
	* Rotates the 3D object around its Z axis in local space.
	*
	* @param {number} angle - The angle in radians.
	* @return {Object3D} A reference to this instance.
	*/
	rotateZ(angle) {
		return this.rotateOnAxis(_zAxis, angle);
	}
	/**
	* Translate the 3D object by a distance along the given axis in local space.
	*
	* @param {Vector3} axis - The (normalized) axis vector.
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateOnAxis(axis, distance) {
		_v1$6.copy(axis).applyQuaternion(this.quaternion);
		this.position.add(_v1$6.multiplyScalar(distance));
		return this;
	}
	/**
	* Translate the 3D object by a distance along its X-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateX(distance) {
		return this.translateOnAxis(_xAxis, distance);
	}
	/**
	* Translate the 3D object by a distance along its Y-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateY(distance) {
		return this.translateOnAxis(_yAxis, distance);
	}
	/**
	* Translate the 3D object by a distance along its Z-axis in local space.
	*
	* @param {number} distance - The distance in world units.
	* @return {Object3D} A reference to this instance.
	*/
	translateZ(distance) {
		return this.translateOnAxis(_zAxis, distance);
	}
	/**
	* Converts the given vector from this 3D object's local space to world space.
	* The vector is interpreted as a position, so the translation is applied as well.
	*
	* @param {Vector3} vector - The vector to convert.
	* @return {Vector3} The converted vector.
	*/
	localToWorld(vector) {
		this.updateWorldMatrix(true, false);
		return vector.applyMatrix4(this.matrixWorld);
	}
	/**
	* Converts the given vector from world space to this 3D object's local space.
	* The vector is interpreted as a position, so the translation is applied as well.
	*
	* @param {Vector3} vector - The vector to convert.
	* @return {Vector3} The converted vector.
	*/
	worldToLocal(vector) {
		this.updateWorldMatrix(true, false);
		return vector.applyMatrix4(_m1$1.copy(this.matrixWorld).invert());
	}
	/**
	* Rotates the object to face a point in world space.
	*
	* This method does not support objects having non-uniformly-scaled parent(s).
	*
	* @param {number|Vector3} x - The x coordinate in world space. Alternatively, a vector representing a position in world space
	* @param {number} [y] - The y coordinate in world space.
	* @param {number} [z] - The z coordinate in world space.
	*/
	lookAt(x, y, z) {
		if (x.isVector3) _target.copy(x);
		else _target.set(x, y, z);
		const parent = this.parent;
		this.updateWorldMatrix(true, false);
		_position$4.setFromMatrixPosition(this.matrixWorld);
		if (this.isCamera || this.isLight) _m1$1.lookAt(_position$4, _target, this.up);
		else _m1$1.lookAt(_target, _position$4, this.up);
		this.quaternion.setFromRotationMatrix(_m1$1);
		if (parent) {
			_m1$1.extractRotation(parent.matrixWorld);
			_q1.setFromRotationMatrix(_m1$1);
			this.quaternion.premultiply(_q1.invert());
		}
	}
	/**
	* Adds the given 3D object as a child to this 3D object. An arbitrary number of
	* objects may be added. Any current parent on an object passed in here will be
	* removed, since an object can have at most one parent.
	*
	* @fires Object3D#added
	* @fires Object3D#childadded
	* @param {Object3D} object - The 3D object to add.
	* @return {Object3D} A reference to this instance.
	*/
	add(object) {
		if (arguments.length > 1) {
			for (let i = 0; i < arguments.length; i++) this.add(arguments[i]);
			return this;
		}
		if (object === this) {
			error("Object3D.add: object can't be added as a child of itself.", object);
			return this;
		}
		if (object && object.isObject3D) {
			object.removeFromParent();
			object.parent = this;
			this.children.push(object);
			object.dispatchEvent(_addedEvent);
			_childaddedEvent.child = object;
			this.dispatchEvent(_childaddedEvent);
			_childaddedEvent.child = null;
		} else error("Object3D.add: object not an instance of THREE.Object3D.", object);
		return this;
	}
	/**
	* Removes the given 3D object as child from this 3D object.
	* An arbitrary number of objects may be removed.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @param {Object3D} object - The 3D object to remove.
	* @return {Object3D} A reference to this instance.
	*/
	remove(object) {
		if (arguments.length > 1) {
			for (let i = 0; i < arguments.length; i++) this.remove(arguments[i]);
			return this;
		}
		const index = this.children.indexOf(object);
		if (index !== -1) {
			object.parent = null;
			this.children.splice(index, 1);
			object.dispatchEvent(_removedEvent);
			_childremovedEvent.child = object;
			this.dispatchEvent(_childremovedEvent);
			_childremovedEvent.child = null;
		}
		return this;
	}
	/**
	* Removes this 3D object from its current parent.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @return {Object3D} A reference to this instance.
	*/
	removeFromParent() {
		const parent = this.parent;
		if (parent !== null) parent.remove(this);
		return this;
	}
	/**
	* Removes all child objects.
	*
	* @fires Object3D#removed
	* @fires Object3D#childremoved
	* @return {Object3D} A reference to this instance.
	*/
	clear() {
		return this.remove(...this.children);
	}
	/**
	* Adds the given 3D object as a child of this 3D object, while maintaining the object's world
	* transform. This method does not support scene graphs having non-uniformly-scaled nodes(s).
	*
	* @fires Object3D#added
	* @fires Object3D#childadded
	* @param {Object3D} object - The 3D object to attach.
	* @return {Object3D} A reference to this instance.
	*/
	attach(object) {
		this.updateWorldMatrix(true, false);
		_m1$1.copy(this.matrixWorld).invert();
		if (object.parent !== null) {
			object.parent.updateWorldMatrix(true, false);
			_m1$1.multiply(object.parent.matrixWorld);
		}
		object.applyMatrix4(_m1$1);
		object.removeFromParent();
		object.parent = this;
		this.children.push(object);
		object.updateWorldMatrix(false, true);
		object.dispatchEvent(_addedEvent);
		_childaddedEvent.child = object;
		this.dispatchEvent(_childaddedEvent);
		_childaddedEvent.child = null;
		return this;
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching ID.
	*
	* @param {number} id - The id.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectById(id) {
		return this.getObjectByProperty("id", id);
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching name.
	*
	* @param {string} name - The name.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectByName(name) {
		return this.getObjectByProperty("name", name);
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns the first with a matching property value.
	*
	* @param {string} name - The name of the property.
	* @param {any} value - The value.
	* @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
	*/
	getObjectByProperty(name, value) {
		if (this[name] === value) return this;
		for (let i = 0, l = this.children.length; i < l; i++) {
			const object = this.children[i].getObjectByProperty(name, value);
			if (object !== void 0) return object;
		}
	}
	/**
	* Searches through the 3D object and its children, starting with the 3D object
	* itself, and returns all 3D objects with a matching property value.
	*
	* @param {string} name - The name of the property.
	* @param {any} value - The value.
	* @param {Array<Object3D>} [result=[]] - The method stores the result in this array.
	* @return {Array<Object3D>} The found 3D objects.
	*/
	getObjectsByProperty(name, value, result = []) {
		if (this[name] === value) result.push(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].getObjectsByProperty(name, value, result);
		return result;
	}
	/**
	* Returns a vector representing the position of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's position in world space.
	*/
	getWorldPosition(target) {
		this.updateWorldMatrix(true, false);
		return target.setFromMatrixPosition(this.matrixWorld);
	}
	/**
	* Returns a Quaternion representing the rotation of the 3D object in world space.
	*
	* @param {Quaternion} target - The target Quaternion the result is stored to.
	* @return {Quaternion} The 3D object's rotation in world space.
	*/
	getWorldQuaternion(target) {
		this.updateWorldMatrix(true, false);
		this.matrixWorld.decompose(_position$4, target, _scale$3);
		return target;
	}
	/**
	* Returns a vector representing the scale of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's scale in world space.
	*/
	getWorldScale(target) {
		this.updateWorldMatrix(true, false);
		this.matrixWorld.decompose(_position$4, _quaternion$3, target);
		return target;
	}
	/**
	* Returns a vector representing the ("look") direction of the 3D object in world space.
	*
	* @param {Vector3} target - The target vector the result is stored to.
	* @return {Vector3} The 3D object's direction in world space.
	*/
	getWorldDirection(target) {
		this.updateWorldMatrix(true, false);
		const e = this.matrixWorld.elements;
		return target.set(e[8], e[9], e[10]).normalize();
	}
	/**
	* Abstract method to get intersections between a casted ray and this
	* 3D object. Renderable 3D objects such as {@link Mesh}, {@link Line} or {@link Points}
	* implement this method in order to use raycasting.
	*
	* @abstract
	* @param {Raycaster} raycaster - The raycaster.
	* @param {Array<Object>} intersects - An array holding the result of the method.
	*/
	raycast() {}
	/**
	* Returns `true` if this 3D object intersects the given frustum. Renderable 3D objects
	* such as {@link Mesh}, {@link Line} or {@link Points} override this method in order
	* to use frustum culling. The default implementation always returns `true`.
	*
	* @param {Frustum|FrustumArray} frustum - The frustum to test.
	* @return {boolean} Whether this 3D object intersects the given frustum or not.
	*/
	intersectsFrustum() {
		return true;
	}
	/**
	* Executes the callback on this 3D object and all descendants.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverse(callback) {
		callback(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].traverse(callback);
	}
	/**
	* Like {@link Object3D#traverse}, but the callback will only be executed for visible 3D objects.
	* Descendants of invisible 3D objects are not traversed.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverseVisible(callback) {
		if (this.visible === false) return;
		callback(this);
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].traverseVisible(callback);
	}
	/**
	* Like {@link Object3D#traverse}, but the callback will only be executed for all ancestors.
	*
	* Note: Modifying the scene graph inside the callback is discouraged.
	*
	* @param {Function} callback - A callback function that allows to process the current 3D object.
	*/
	traverseAncestors(callback) {
		const parent = this.parent;
		if (parent !== null) {
			callback(parent);
			parent.traverseAncestors(callback);
		}
	}
	/**
	* Updates the transformation matrix in local space by computing it from the current
	* position, rotation and scale values.
	*/
	updateMatrix() {
		this.matrix.compose(this.position, this.quaternion, this.scale);
		const pivot = this.pivot;
		if (pivot !== null) {
			const px = pivot.x, py = pivot.y, pz = pivot.z;
			const te = this.matrix.elements;
			te[12] += px - te[0] * px - te[4] * py - te[8] * pz;
			te[13] += py - te[1] * px - te[5] * py - te[9] * pz;
			te[14] += pz - te[2] * px - te[6] * py - te[10] * pz;
		}
		this.matrixWorldNeedsUpdate = true;
	}
	/**
	* Updates the transformation matrix in world space of this 3D objects and its descendants.
	*
	* To ensure correct results, this method also recomputes the 3D object's transformation matrix in
	* local space. The computation of the local and world matrix can be controlled with the
	* {@link Object3D#matrixAutoUpdate} and {@link Object3D#matrixWorldAutoUpdate} flags which are both
	* `true` by default.  Set these flags to `false` if you need more control over the update matrix process.
	*
	* @param {boolean} [force=false] - When set to `true`, a recomputation of world matrices is forced even
	* when {@link Object3D#matrixWorldNeedsUpdate} is `false`.
	*/
	updateMatrixWorld(force) {
		if (this.matrixAutoUpdate) this.updateMatrix();
		if (this.matrixWorldNeedsUpdate || force) {
			if (this.matrixWorldAutoUpdate === true) {
				if (this.parent === null) this.matrixWorld.copy(this.matrix);
				else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
			}
			this.matrixWorldNeedsUpdate = false;
			force = true;
		}
		const children = this.children;
		for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
	}
	/**
	* An alternative version of {@link Object3D#updateMatrixWorld} with more control over the
	* update of ancestor and descendant nodes.
	*
	* @param {boolean} [updateParents=false] Whether ancestor nodes should be updated or not.
	* @param {boolean} [updateChildren=false] Whether descendant nodes should be updated or not.
	* @param {boolean} [force=false] - When set to `true`, a recomputation of world matrices is forced even
	* when {@link Object3D#matrixWorldNeedsUpdate} is `false`.
	* @return {boolean} Whether the world matrix has changed or not.
	*/
	updateWorldMatrix(updateParents, updateChildren, force = false) {
		const parent = this.parent;
		if (updateParents === true && parent !== null) {
			if (parent.updateWorldMatrix(true, false) === true) force = true;
		}
		if (this.matrixAutoUpdate) this.updateMatrix();
		if (this.matrixWorldNeedsUpdate || force) {
			if (this.matrixWorldAutoUpdate === true) {
				if (this.parent === null) this.matrixWorld.copy(this.matrix);
				else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
			}
			this.matrixWorldNeedsUpdate = false;
			force = true;
		}
		if (updateChildren === true) {
			const children = this.children;
			for (let i = 0, l = children.length; i < l; i++) children[i].updateWorldMatrix(false, true, force);
		}
		return force;
	}
	/**
	* Serializes the 3D object into JSON.
	*
	* @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
	* @return {Object} A JSON object representing the serialized 3D object.
	* @see {@link ObjectLoader#parse}
	*/
	toJSON(meta) {
		const isRootObject = meta === void 0 || typeof meta === "string";
		const output = {};
		if (isRootObject) {
			meta = {
				geometries: {},
				materials: {},
				textures: {},
				images: {},
				shapes: {},
				skeletons: {},
				animations: {},
				nodes: {}
			};
			output.metadata = {
				version: 4.7,
				type: "Object",
				generator: "Object3D.toJSON"
			};
		}
		const object = {};
		object.uuid = this.uuid;
		object.type = this.type;
		object.name = this.name;
		object.castShadow = this.castShadow;
		object.receiveShadow = this.receiveShadow;
		object.visible = this.visible;
		object.frustumCulled = this.frustumCulled;
		object.renderOrder = this.renderOrder;
		object.static = this.static;
		object.matrixAutoUpdate = this.matrixAutoUpdate;
		object.matrixWorldAutoUpdate = this.matrixWorldAutoUpdate;
		if (Object.keys(this.userData).length > 0) object.userData = this.userData;
		object.layers = this.layers.mask;
		object.matrix = this.matrix.toArray();
		object.up = this.up.toArray();
		if (this.pivot !== null) object.pivot = this.pivot.toArray();
		if (this.morphTargetDictionary !== void 0) object.morphTargetDictionary = Object.assign({}, this.morphTargetDictionary);
		if (this.morphTargetInfluences !== void 0) object.morphTargetInfluences = this.morphTargetInfluences.slice();
		if (this.isMesh) object.count = this.count;
		if (this.isInstancedMesh) {
			object.type = "InstancedMesh";
			object.instanceMatrix = this.instanceMatrix.toJSON();
			if (this.instanceColor !== null) object.instanceColor = this.instanceColor.toJSON();
			if (this.morphTexture !== null) object.morphTexture = this.morphTexture.toJSON(meta);
		}
		if (this.isBatchedMesh) {
			object.type = "BatchedMesh";
			object.perObjectFrustumCulled = this.perObjectFrustumCulled;
			object.sortObjects = this.sortObjects;
			object.drawRanges = this._drawRanges;
			object.reservedRanges = this._reservedRanges;
			object.geometryInfo = this._geometryInfo.map((info) => ({
				...info,
				boundingBox: info.boundingBox ? info.boundingBox.toJSON() : void 0,
				boundingSphere: info.boundingSphere ? info.boundingSphere.toJSON() : void 0
			}));
			object.instanceInfo = this._instanceInfo.map((info) => ({ ...info }));
			object.availableInstanceIds = this._availableInstanceIds.slice();
			object.availableGeometryIds = this._availableGeometryIds.slice();
			object.nextIndexStart = this._nextIndexStart;
			object.nextVertexStart = this._nextVertexStart;
			object.geometryCount = this._geometryCount;
			object.maxInstanceCount = this._maxInstanceCount;
			object.maxVertexCount = this._maxVertexCount;
			object.maxIndexCount = this._maxIndexCount;
			object.geometryInitialized = this._geometryInitialized;
			object.matricesTexture = this._matricesTexture.toJSON(meta);
			object.indirectTexture = this._indirectTexture.toJSON(meta);
			if (this._colorsTexture !== null) object.colorsTexture = this._colorsTexture.toJSON(meta);
			if (this.boundingSphere !== null) object.boundingSphere = this.boundingSphere.toJSON();
			if (this.boundingBox !== null) object.boundingBox = this.boundingBox.toJSON();
		}
		function serialize(library, element) {
			if (library[element.uuid] === void 0) library[element.uuid] = element.toJSON(meta);
			return element.uuid;
		}
		if (this.isScene) {
			if (this.background) {
				if (this.background.isColor) object.background = this.background.toJSON();
				else if (this.background.isTexture) object.background = this.background.toJSON(meta).uuid;
			}
			if (this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== true) object.environment = this.environment.toJSON(meta).uuid;
		} else if (this.isMesh || this.isLine || this.isPoints) {
			object.geometry = serialize(meta.geometries, this.geometry);
			const parameters = this.geometry.parameters;
			if (parameters !== void 0 && parameters.shapes !== void 0) {
				const shapes = parameters.shapes;
				if (Array.isArray(shapes)) for (let i = 0, l = shapes.length; i < l; i++) {
					const shape = shapes[i];
					serialize(meta.shapes, shape);
				}
				else serialize(meta.shapes, shapes);
			}
		}
		if (this.isSkinnedMesh) {
			object.bindMode = this.bindMode;
			object.bindMatrix = this.bindMatrix.toArray();
			if (this.skeleton !== void 0) {
				serialize(meta.skeletons, this.skeleton);
				object.skeleton = this.skeleton.uuid;
			}
		}
		if (this.material !== void 0) {
			if (Array.isArray(this.material)) {
				const uuids = [];
				for (let i = 0, l = this.material.length; i < l; i++) uuids.push(serialize(meta.materials, this.material[i]));
				object.material = uuids;
			} else object.material = serialize(meta.materials, this.material);
		}
		if (this.children.length > 0) {
			object.children = [];
			for (let i = 0; i < this.children.length; i++) object.children.push(this.children[i].toJSON(meta).object);
		}
		if (this.animations.length > 0) {
			object.animations = [];
			for (let i = 0; i < this.animations.length; i++) {
				const animation = this.animations[i];
				object.animations.push(serialize(meta.animations, animation));
			}
		}
		if (isRootObject) {
			const geometries = extractFromCache(meta.geometries);
			const materials = extractFromCache(meta.materials);
			const textures = extractFromCache(meta.textures);
			const images = extractFromCache(meta.images);
			const shapes = extractFromCache(meta.shapes);
			const skeletons = extractFromCache(meta.skeletons);
			const animations = extractFromCache(meta.animations);
			const nodes = extractFromCache(meta.nodes);
			if (geometries.length > 0) output.geometries = geometries;
			if (materials.length > 0) output.materials = materials;
			if (textures.length > 0) output.textures = textures;
			if (images.length > 0) output.images = images;
			if (shapes.length > 0) output.shapes = shapes;
			if (skeletons.length > 0) output.skeletons = skeletons;
			if (animations.length > 0) output.animations = animations;
			if (nodes.length > 0) output.nodes = nodes;
		}
		output.object = object;
		return output;
		function extractFromCache(cache) {
			const values = [];
			for (const key in cache) {
				const data = cache[key];
				delete data.metadata;
				values.push(data);
			}
			return values;
		}
	}
	/**
	* Returns a new 3D object with copied values from this instance.
	*
	* @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are also cloned.
	* @return {Object3D} A clone of this instance.
	*/
	clone(recursive) {
		return new this.constructor().copy(this, recursive);
	}
	/**
	* Copies the values of the given 3D object to this instance.
	*
	* @param {Object3D} source - The 3D object to copy.
	* @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are cloned.
	* @return {Object3D} A reference to this instance.
	*/
	copy(source, recursive = true) {
		this.name = source.name;
		this.up.copy(source.up);
		this.position.copy(source.position);
		this.rotation.order = source.rotation.order;
		this.quaternion.copy(source.quaternion);
		this.scale.copy(source.scale);
		this.pivot = source.pivot !== null ? source.pivot.clone() : null;
		this.matrix.copy(source.matrix);
		this.matrixWorld.copy(source.matrixWorld);
		this.matrixAutoUpdate = source.matrixAutoUpdate;
		this.matrixWorldAutoUpdate = source.matrixWorldAutoUpdate;
		this.matrixWorldNeedsUpdate = source.matrixWorldNeedsUpdate;
		this.layers.mask = source.layers.mask;
		this.visible = source.visible;
		this.castShadow = source.castShadow;
		this.receiveShadow = source.receiveShadow;
		this.frustumCulled = source.frustumCulled;
		this.renderOrder = source.renderOrder;
		this.static = source.static;
		this.animations = source.animations.slice();
		this.userData = JSON.parse(JSON.stringify(source.userData));
		if (recursive === true) for (let i = 0; i < source.children.length; i++) {
			const child = source.children[i];
			this.add(child.clone());
		}
		return this;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Call this
	* method whenever this instance is no longer used in your app.
	*
	* Geometries, materials and textures are potentially shared with other
	* 3D objects and must be disposed of separately.
	*
	* @fires Object3D#dispose
	*/
	dispose() {
		/**
		* Fires when the 3D object has been disposed of.
		*
		* @event Object3D#dispose
		* @type {Object}
		*/
		this.dispatchEvent({ type: "dispose" });
	}
	/**
	* The default setting for {@link Object3D#matrixAutoUpdate} for
	* newly created 3D objects.
	*
	* @static
	* @type {boolean}
	* @default true
	* @deprecated since r188. Set {@link Object3D#matrixAutoUpdate} per object instead.
	*/
	static get DEFAULT_MATRIX_AUTO_UPDATE() {
		warnOnce("Object3D: \"DEFAULT_MATRIX_AUTO_UPDATE\" has been deprecated. Set \"matrixAutoUpdate\" per object instead.");
		return _defaultMatrixAutoUpdate;
	}
	static set DEFAULT_MATRIX_AUTO_UPDATE(value) {
		warnOnce("Object3D: \"DEFAULT_MATRIX_AUTO_UPDATE\" has been deprecated. Set \"matrixAutoUpdate\" per object instead.");
		_defaultMatrixAutoUpdate = value;
	}
	/**
	* The default setting for {@link Object3D#matrixWorldAutoUpdate} for
	* newly created 3D objects.
	*
	* @static
	* @type {boolean}
	* @default true
	* @deprecated since r188. Set {@link Object3D#matrixWorldAutoUpdate} per object instead.
	*/
	static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE() {
		warnOnce("Object3D: \"DEFAULT_MATRIX_WORLD_AUTO_UPDATE\" has been deprecated. Set \"matrixWorldAutoUpdate\" per object instead.");
		return _defaultMatrixWorldAutoUpdate;
	}
	static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(value) {
		warnOnce("Object3D: \"DEFAULT_MATRIX_WORLD_AUTO_UPDATE\" has been deprecated. Set \"matrixWorldAutoUpdate\" per object instead.");
		_defaultMatrixWorldAutoUpdate = value;
	}
};
/**
* The default up direction for objects, also used as the default
* position for {@link DirectionalLight} and {@link HemisphereLight}.
*
* @static
* @type {Vector3}
* @default (0,1,0)
*/
Object3D.DEFAULT_UP = /*@__PURE__*/ new Vector3(0, 1, 0);
const _colorKeywords = {
	"aliceblue": 0xf0f8ff,
	"antiquewhite": 0xfaebd7,
	"aqua": 65535,
	"aquamarine": 8388564,
	"azure": 0xf0ffff,
	"beige": 0xf5f5dc,
	"bisque": 0xffe4c4,
	"black": 0,
	"blanchedalmond": 0xffebcd,
	"blue": 255,
	"blueviolet": 9055202,
	"brown": 0xa52a2a,
	"burlywood": 0xdeb887,
	"cadetblue": 6266528,
	"chartreuse": 8388352,
	"chocolate": 0xd2691e,
	"coral": 0xff7f50,
	"cornflowerblue": 6591981,
	"cornsilk": 0xfff8dc,
	"crimson": 0xdc143c,
	"cyan": 65535,
	"darkblue": 139,
	"darkcyan": 35723,
	"darkgoldenrod": 0xb8860b,
	"darkgray": 0xa9a9a9,
	"darkgreen": 25600,
	"darkgrey": 0xa9a9a9,
	"darkkhaki": 0xbdb76b,
	"darkmagenta": 9109643,
	"darkolivegreen": 5597999,
	"darkorange": 0xff8c00,
	"darkorchid": 0x9932cc,
	"darkred": 9109504,
	"darksalmon": 0xe9967a,
	"darkseagreen": 9419919,
	"darkslateblue": 4734347,
	"darkslategray": 3100495,
	"darkslategrey": 3100495,
	"darkturquoise": 52945,
	"darkviolet": 9699539,
	"deeppink": 0xff1493,
	"deepskyblue": 49151,
	"dimgray": 6908265,
	"dimgrey": 6908265,
	"dodgerblue": 2003199,
	"firebrick": 0xb22222,
	"floralwhite": 0xfffaf0,
	"forestgreen": 2263842,
	"fuchsia": 0xff00ff,
	"gainsboro": 0xdcdcdc,
	"ghostwhite": 0xf8f8ff,
	"gold": 0xffd700,
	"goldenrod": 0xdaa520,
	"gray": 8421504,
	"green": 32768,
	"greenyellow": 0xadff2f,
	"grey": 8421504,
	"honeydew": 0xf0fff0,
	"hotpink": 0xff69b4,
	"indianred": 0xcd5c5c,
	"indigo": 4915330,
	"ivory": 0xfffff0,
	"khaki": 0xf0e68c,
	"lavender": 0xe6e6fa,
	"lavenderblush": 0xfff0f5,
	"lawngreen": 8190976,
	"lemonchiffon": 0xfffacd,
	"lightblue": 0xadd8e6,
	"lightcoral": 0xf08080,
	"lightcyan": 0xe0ffff,
	"lightgoldenrodyellow": 0xfafad2,
	"lightgray": 0xd3d3d3,
	"lightgreen": 9498256,
	"lightgrey": 0xd3d3d3,
	"lightpink": 0xffb6c1,
	"lightsalmon": 0xffa07a,
	"lightseagreen": 2142890,
	"lightskyblue": 8900346,
	"lightslategray": 7833753,
	"lightslategrey": 7833753,
	"lightsteelblue": 0xb0c4de,
	"lightyellow": 0xffffe0,
	"lime": 65280,
	"limegreen": 3329330,
	"linen": 0xfaf0e6,
	"magenta": 0xff00ff,
	"maroon": 8388608,
	"mediumaquamarine": 6737322,
	"mediumblue": 205,
	"mediumorchid": 0xba55d3,
	"mediumpurple": 9662683,
	"mediumseagreen": 3978097,
	"mediumslateblue": 8087790,
	"mediumspringgreen": 64154,
	"mediumturquoise": 4772300,
	"mediumvioletred": 0xc71585,
	"midnightblue": 1644912,
	"mintcream": 0xf5fffa,
	"mistyrose": 0xffe4e1,
	"moccasin": 0xffe4b5,
	"navajowhite": 0xffdead,
	"navy": 128,
	"oldlace": 0xfdf5e6,
	"olive": 8421376,
	"olivedrab": 7048739,
	"orange": 0xffa500,
	"orangered": 0xff4500,
	"orchid": 0xda70d6,
	"palegoldenrod": 0xeee8aa,
	"palegreen": 0x98fb98,
	"paleturquoise": 0xafeeee,
	"palevioletred": 0xdb7093,
	"papayawhip": 0xffefd5,
	"peachpuff": 0xffdab9,
	"peru": 0xcd853f,
	"pink": 0xffc0cb,
	"plum": 0xdda0dd,
	"powderblue": 0xb0e0e6,
	"purple": 8388736,
	"rebeccapurple": 6697881,
	"red": 0xff0000,
	"rosybrown": 0xbc8f8f,
	"royalblue": 4286945,
	"saddlebrown": 9127187,
	"salmon": 0xfa8072,
	"sandybrown": 0xf4a460,
	"seagreen": 3050327,
	"seashell": 0xfff5ee,
	"sienna": 0xa0522d,
	"silver": 0xc0c0c0,
	"skyblue": 8900331,
	"slateblue": 6970061,
	"slategray": 7372944,
	"slategrey": 7372944,
	"snow": 0xfffafa,
	"springgreen": 65407,
	"steelblue": 4620980,
	"tan": 0xd2b48c,
	"teal": 32896,
	"thistle": 0xd8bfd8,
	"tomato": 0xff6347,
	"turquoise": 4251856,
	"violet": 0xee82ee,
	"wheat": 0xf5deb3,
	"white": 0xffffff,
	"whitesmoke": 0xf5f5f5,
	"yellow": 0xffff00,
	"yellowgreen": 0x9acd32
};
const _hslA = {
	h: 0,
	s: 0,
	l: 0
};
const _hslB = {
	h: 0,
	s: 0,
	l: 0
};
function hue2rgb(p, q, t) {
	if (t < 0) t += 1;
	if (t > 1) t -= 1;
	if (t < 1 / 6) return p + (q - p) * 6 * t;
	if (t < .5) return q;
	if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t);
	return p;
}
/**
* A Color instance is represented by RGB components in the linear <i>working
* color space</i>, which defaults to `LinearSRGBColorSpace`. Inputs
* conventionally using `SRGBColorSpace` (such as hexadecimals and CSS
* strings) are converted to the working color space automatically.
*
* ```js
* // converted automatically from SRGBColorSpace to LinearSRGBColorSpace
* const color = new THREE.Color().setHex( 0x112233 );
* ```
* Source color spaces may be specified explicitly, to ensure correct conversions.
* ```js
* // assumed already LinearSRGBColorSpace; no conversion
* const color = new THREE.Color().setRGB( 0.5, 0.5, 0.5 );
*
* // converted explicitly from SRGBColorSpace to LinearSRGBColorSpace
* const color = new THREE.Color().setRGB( 0.5, 0.5, 0.5, SRGBColorSpace );
* ```
* If THREE.ColorManagement is disabled, no conversions occur. For details,
* see <i>Color management</i>. Iterating through a Color instance will yield
* its components (r, g, b) in the corresponding order. A Color can be initialised
* in any of the following ways:
* ```js
* //empty constructor - will default white
* const color1 = new THREE.Color();
*
* //Hexadecimal color (recommended)
* const color2 = new THREE.Color( 0xff0000 );
*
* //RGB string
* const color3 = new THREE.Color("rgb(255, 0, 0)");
* const color4 = new THREE.Color("rgb(100%, 0%, 0%)");
*
* //X11 color name - all 140 color names are supported.
* //Note the lack of CamelCase in the name
* const color5 = new THREE.Color( 'skyblue' );
* //HSL string
* const color6 = new THREE.Color("hsl(0, 100%, 50%)");
*
* //Separate RGB values between 0 and 1
* const color7 = new THREE.Color( 1, 0, 0 );
* ```
*/
var Color = class {
	/**
	* Constructs a new color.
	*
	* Note that standard method of specifying color in three.js is with a hexadecimal triplet,
	* and that method is used throughout the rest of the documentation.
	*
	* @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
	* not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
	* @param {number} [g] - The green component.
	* @param {number} [b] - The blue component.
	*/
	constructor(r, g, b) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isColor = true;
		/**
		* The red component.
		*
		* @type {number}
		* @default 1
		*/
		this.r = 1;
		/**
		* The green component.
		*
		* @type {number}
		* @default 1
		*/
		this.g = 1;
		/**
		* The blue component.
		*
		* @type {number}
		* @default 1
		*/
		this.b = 1;
		return this.set(r, g, b);
	}
	/**
	* Sets the colors's components from the given values.
	*
	* @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
	* not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
	* @param {number} [g] - The green component.
	* @param {number} [b] - The blue component.
	* @return {Color} A reference to this color.
	*/
	set(r, g, b) {
		if (g === void 0 && b === void 0) {
			const value = r;
			if (value && value.isColor) this.copy(value);
			else if (typeof value === "number") this.setHex(value);
			else if (typeof value === "string") this.setStyle(value);
		} else this.setRGB(r, g, b);
		return this;
	}
	/**
	* Sets the colors's components to the given scalar value.
	*
	* @param {number} scalar - The scalar value.
	* @return {Color} A reference to this color.
	*/
	setScalar(scalar) {
		this.r = scalar;
		this.g = scalar;
		this.b = scalar;
		return this;
	}
	/**
	* Sets this color from a hexadecimal value.
	*
	* @param {number} hex - The hexadecimal value.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setHex(hex, colorSpace = SRGBColorSpace) {
		hex = Math.floor(hex);
		this.r = (hex >> 16 & 255) / 255;
		this.g = (hex >> 8 & 255) / 255;
		this.b = (hex & 255) / 255;
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from RGB values.
	*
	* @param {number} r - Red channel value between `0.0` and `1.0`.
	* @param {number} g - Green channel value between `0.0` and `1.0`.
	* @param {number} b - Blue channel value between `0.0` and `1.0`.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setRGB(r, g, b, colorSpace = ColorManagement.workingColorSpace) {
		this.r = r;
		this.g = g;
		this.b = b;
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from HSL values.
	*
	* @param {number} h - Hue value between `0.0` and `1.0`.
	* @param {number} s - Saturation value between `0.0` and `1.0`.
	* @param {number} l - Lightness value between `0.0` and `1.0`.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setHSL(h, s, l, colorSpace = ColorManagement.workingColorSpace) {
		h = euclideanModulo(h, 1);
		s = clamp(s, 0, 1);
		l = clamp(l, 0, 1);
		if (s === 0) this.r = this.g = this.b = l;
		else {
			const p = l <= .5 ? l * (1 + s) : l + s - l * s;
			const q = 2 * l - p;
			this.r = hue2rgb(q, p, h + 1 / 3);
			this.g = hue2rgb(q, p, h);
			this.b = hue2rgb(q, p, h - 1 / 3);
		}
		ColorManagement.colorSpaceToWorking(this, colorSpace);
		return this;
	}
	/**
	* Sets this color from a CSS-style string. For example, `rgb(250, 0,0)`,
	* `rgb(100%, 0%, 0%)`, `hsl(0, 100%, 50%)`, `#ff0000`, `#f00`, or `red` ( or
	* any [X11 color name](https://en.wikipedia.org/wiki/X11_color_names#Color_name_chart) -
	* all 140 color names are supported).
	*
	* @param {string} style - Color as a CSS-style string.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setStyle(style, colorSpace = SRGBColorSpace) {
		function handleAlpha(string) {
			if (string === void 0) return;
			if (parseFloat(string) < 1) warn("Color: Alpha component of " + style + " will be ignored.");
		}
		let m;
		if (m = /^(\w+)\(([^\)]*)\)/.exec(style)) {
			let color;
			const name = m[1];
			const components = m[2];
			switch (name) {
				case "rgb":
				case "rgba":
					if (color = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setRGB(Math.min(255, parseInt(color[1], 10)) / 255, Math.min(255, parseInt(color[2], 10)) / 255, Math.min(255, parseInt(color[3], 10)) / 255, colorSpace);
					}
					if (color = /^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setRGB(Math.min(100, parseFloat(color[1])) / 100, Math.min(100, parseFloat(color[2])) / 100, Math.min(100, parseFloat(color[3])) / 100, colorSpace);
					}
					break;
				case "hsl":
				case "hsla":
					if (color = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(components)) {
						handleAlpha(color[4]);
						return this.setHSL(parseFloat(color[1]) / 360, parseFloat(color[2]) / 100, parseFloat(color[3]) / 100, colorSpace);
					}
					break;
				default: warn("Color: Unknown color model " + style);
			}
		} else if (m = /^\#([A-Fa-f\d]+)$/.exec(style)) {
			const hex = m[1];
			const size = hex.length;
			if (size === 3) return this.setRGB(parseInt(hex.charAt(0), 16) / 15, parseInt(hex.charAt(1), 16) / 15, parseInt(hex.charAt(2), 16) / 15, colorSpace);
			else if (size === 6) return this.setHex(parseInt(hex, 16), colorSpace);
			else warn("Color: Invalid hex color " + style);
		} else if (style && style.length > 0) return this.setColorName(style, colorSpace);
		return this;
	}
	/**
	* Sets this color from a color name. Faster than {@link Color#setStyle} if
	* you don't need the other CSS-style formats.
	*
	* For convenience, the list of names is exposed in `Color.NAMES` as a hash.
	* ```js
	* Color.NAMES.aliceblue // returns 0xF0F8FF
	* ```
	*
	* @param {string} style - The color name.
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {Color} A reference to this color.
	*/
	setColorName(style, colorSpace = SRGBColorSpace) {
		const hex = _colorKeywords[style.toLowerCase()];
		if (hex !== void 0) this.setHex(hex, colorSpace);
		else warn("Color: Unknown color " + style);
		return this;
	}
	/**
	* Returns a new color with copied values from this instance.
	*
	* @return {Color} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.r, this.g, this.b);
	}
	/**
	* Copies the values of the given color to this instance.
	*
	* @param {Color} color - The color to copy.
	* @return {Color} A reference to this color.
	*/
	copy(color) {
		this.r = color.r;
		this.g = color.g;
		this.b = color.b;
		return this;
	}
	/**
	* Copies the given color into this color, and then converts this color from
	* `SRGBColorSpace` to `LinearSRGBColorSpace`.
	*
	* @param {Color} color - The color to copy/convert.
	* @return {Color} A reference to this color.
	*/
	copySRGBToLinear(color) {
		this.r = SRGBToLinear(color.r);
		this.g = SRGBToLinear(color.g);
		this.b = SRGBToLinear(color.b);
		return this;
	}
	/**
	* Copies the given color into this color, and then converts this color from
	* `LinearSRGBColorSpace` to `SRGBColorSpace`.
	*
	* @param {Color} color - The color to copy/convert.
	* @return {Color} A reference to this color.
	*/
	copyLinearToSRGB(color) {
		this.r = LinearToSRGB(color.r);
		this.g = LinearToSRGB(color.g);
		this.b = LinearToSRGB(color.b);
		return this;
	}
	/**
	* Converts this color from `SRGBColorSpace` to `LinearSRGBColorSpace`.
	*
	* @return {Color} A reference to this color.
	*/
	convertSRGBToLinear() {
		this.copySRGBToLinear(this);
		return this;
	}
	/**
	* Converts this color from `LinearSRGBColorSpace` to `SRGBColorSpace`.
	*
	* @return {Color} A reference to this color.
	*/
	convertLinearToSRGB() {
		this.copyLinearToSRGB(this);
		return this;
	}
	/**
	* Returns the hexadecimal value of this color.
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {number} The hexadecimal value.
	*/
	getHex(colorSpace = SRGBColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		return Math.round(clamp(_color.r * 255, 0, 255)) * 65536 + Math.round(clamp(_color.g * 255, 0, 255)) * 256 + Math.round(clamp(_color.b * 255, 0, 255));
	}
	/**
	* Returns the hexadecimal value of this color as a string (for example, 'FFFFFF').
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {string} The hexadecimal value as a string.
	*/
	getHexString(colorSpace = SRGBColorSpace) {
		return ("000000" + this.getHex(colorSpace).toString(16)).slice(-6);
	}
	/**
	* Converts the colors RGB values into the HSL format and stores them into the
	* given target object.
	*
	* @param {{h:number,s:number,l:number}} target - The target object that is used to store the method's result.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {{h:number,s:number,l:number}} The HSL representation of this color.
	*/
	getHSL(target, colorSpace = ColorManagement.workingColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		const r = _color.r, g = _color.g, b = _color.b;
		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		let hue, saturation;
		const lightness = (min + max) / 2;
		if (min === max) {
			hue = 0;
			saturation = 0;
		} else {
			const delta = max - min;
			saturation = lightness <= .5 ? delta / (max + min) : delta / (2 - max - min);
			switch (max) {
				case r:
					hue = (g - b) / delta + (g < b ? 6 : 0);
					break;
				case g:
					hue = (b - r) / delta + 2;
					break;
				case b: hue = (r - g) / delta + 4;
			}
			hue /= 6;
		}
		target.h = hue;
		target.s = saturation;
		target.l = lightness;
		return target;
	}
	/**
	* Returns the RGB values of this color and stores them into the given target object.
	*
	* @param {Color} target - The target color that is used to store the method's result.
	* @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
	* @return {Color} The RGB representation of this color.
	*/
	getRGB(target, colorSpace = ColorManagement.workingColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		target.r = _color.r;
		target.g = _color.g;
		target.b = _color.b;
		return target;
	}
	/**
	* Returns the value of this color as a CSS style string. Example: `rgb(255,0,0)`.
	*
	* @param {string} [colorSpace=SRGBColorSpace] - The color space.
	* @return {string} The CSS representation of this color.
	*/
	getStyle(colorSpace = SRGBColorSpace) {
		ColorManagement.workingToColorSpace(_color.copy(this), colorSpace);
		const r = _color.r, g = _color.g, b = _color.b;
		if (colorSpace !== "srgb") return `color(${colorSpace} ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)})`;
		return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
	}
	/**
	* Adds the given HSL values to this color's values.
	* Internally, this converts the color's RGB values to HSL, adds HSL
	* and then converts the color back to RGB.
	*
	* @param {number} h - Hue value between `0.0` and `1.0`.
	* @param {number} s - Saturation value between `0.0` and `1.0`.
	* @param {number} l - Lightness value between `0.0` and `1.0`.
	* @return {Color} A reference to this color.
	*/
	offsetHSL(h, s, l) {
		this.getHSL(_hslA);
		return this.setHSL(_hslA.h + h, _hslA.s + s, _hslA.l + l);
	}
	/**
	* Adds the RGB values of the given color to the RGB values of this color.
	*
	* @param {Color} color - The color to add.
	* @return {Color} A reference to this color.
	*/
	add(color) {
		this.r += color.r;
		this.g += color.g;
		this.b += color.b;
		return this;
	}
	/**
	* Adds the RGB values of the given colors and stores the result in this instance.
	*
	* @param {Color} color1 - The first color.
	* @param {Color} color2 - The second color.
	* @return {Color} A reference to this color.
	*/
	addColors(color1, color2) {
		this.r = color1.r + color2.r;
		this.g = color1.g + color2.g;
		this.b = color1.b + color2.b;
		return this;
	}
	/**
	* Adds the given scalar value to the RGB values of this color.
	*
	* @param {number} s - The scalar to add.
	* @return {Color} A reference to this color.
	*/
	addScalar(s) {
		this.r += s;
		this.g += s;
		this.b += s;
		return this;
	}
	/**
	* Subtracts the RGB values of the given color from the RGB values of this color.
	* The resulting components are clamped to a minimum of `0`.
	*
	* @param {Color} color - The color to subtract.
	* @return {Color} A reference to this color.
	*/
	sub(color) {
		this.r = Math.max(0, this.r - color.r);
		this.g = Math.max(0, this.g - color.g);
		this.b = Math.max(0, this.b - color.b);
		return this;
	}
	/**
	* Multiplies the RGB values of the given color with the RGB values of this color.
	*
	* @param {Color} color - The color to multiply.
	* @return {Color} A reference to this color.
	*/
	multiply(color) {
		this.r *= color.r;
		this.g *= color.g;
		this.b *= color.b;
		return this;
	}
	/**
	* Multiplies the given scalar value with the RGB values of this color.
	*
	* @param {number} s - The scalar to multiply.
	* @return {Color} A reference to this color.
	*/
	multiplyScalar(s) {
		this.r *= s;
		this.g *= s;
		this.b *= s;
		return this;
	}
	/**
	* Linearly interpolates this color's RGB values toward the RGB values of the
	* given color. The alpha argument can be thought of as the ratio between
	* the two colors, where `0.0` is this color and `1.0` is the first argument.
	*
	* @param {Color} color - The color to converge on.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerp(color, alpha) {
		this.r += (color.r - this.r) * alpha;
		this.g += (color.g - this.g) * alpha;
		this.b += (color.b - this.b) * alpha;
		return this;
	}
	/**
	* Linearly interpolates between the given colors and stores the result in this instance.
	* The alpha argument can be thought of as the ratio between the two colors, where `0.0`
	* is the first and `1.0` is the second color.
	*
	* @param {Color} color1 - The first color.
	* @param {Color} color2 - The second color.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerpColors(color1, color2, alpha) {
		this.r = color1.r + (color2.r - color1.r) * alpha;
		this.g = color1.g + (color2.g - color1.g) * alpha;
		this.b = color1.b + (color2.b - color1.b) * alpha;
		return this;
	}
	/**
	* Linearly interpolates this color's HSL values toward the HSL values of the
	* given color. It differs from {@link Color#lerp} by not interpolating straight
	* from one color to the other, but instead going through all the hues in between
	* those two colors. The alpha argument can be thought of as the ratio between
	* the two colors, where 0.0 is this color and 1.0 is the first argument.
	*
	* @param {Color} color - The color to converge on.
	* @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
	* @return {Color} A reference to this color.
	*/
	lerpHSL(color, alpha) {
		this.getHSL(_hslA);
		color.getHSL(_hslB);
		if (_hslA.s === 0) _hslA.h = _hslB.h;
		if (_hslB.s === 0) _hslB.h = _hslA.h;
		const h = lerp(_hslA.h, _hslB.h, alpha);
		const s = lerp(_hslA.s, _hslB.s, alpha);
		const l = lerp(_hslA.l, _hslB.l, alpha);
		this.setHSL(h, s, l);
		return this;
	}
	/**
	* Sets the color's RGB components from the given 3D vector.
	*
	* @param {Vector3} v - The vector to set.
	* @return {Color} A reference to this color.
	*/
	setFromVector3(v) {
		this.r = v.x;
		this.g = v.y;
		this.b = v.z;
		return this;
	}
	/**
	* Transforms this color with the given 3x3 matrix.
	*
	* @param {Matrix3} m - The matrix.
	* @return {Color} A reference to this color.
	*/
	applyMatrix3(m) {
		const r = this.r, g = this.g, b = this.b;
		const e = m.elements;
		this.r = e[0] * r + e[3] * g + e[6] * b;
		this.g = e[1] * r + e[4] * g + e[7] * b;
		this.b = e[2] * r + e[5] * g + e[8] * b;
		return this;
	}
	/**
	* Returns `true` if this color is equal with the given one.
	*
	* @param {Color} c - The color to test for equality.
	* @return {boolean} Whether this bounding color is equal with the given one.
	*/
	equals(c) {
		return c.r === this.r && c.g === this.g && c.b === this.b;
	}
	/**
	* Sets this color's RGB components from the given array.
	*
	* @param {Array<number>} array - An array holding the RGB values.
	* @param {number} [offset=0] - The offset into the array.
	* @return {Color} A reference to this color.
	*/
	fromArray(array, offset = 0) {
		this.r = array[offset];
		this.g = array[offset + 1];
		this.b = array[offset + 2];
		return this;
	}
	/**
	* Writes the RGB components of this color to the given array. If no array is provided,
	* the method returns a new instance.
	*
	* @param {Array<number>} [array=[]] - The target array holding the color components.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Array<number>} The color components.
	*/
	toArray(array = [], offset = 0) {
		array[offset] = this.r;
		array[offset + 1] = this.g;
		array[offset + 2] = this.b;
		return array;
	}
	/**
	* Sets the components of this color from the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - The buffer attribute holding color data.
	* @param {number} index - The index into the attribute.
	* @return {Color} A reference to this color.
	*/
	fromBufferAttribute(attribute, index) {
		this.r = attribute.getX(index);
		this.g = attribute.getY(index);
		this.b = attribute.getZ(index);
		return this;
	}
	/**
	* This methods defines the serialization result of this class. Returns the color
	* as a hexadecimal value.
	*
	* @return {number} The hexadecimal value.
	*/
	toJSON() {
		return this.getHex();
	}
	*[Symbol.iterator]() {
		yield this.r;
		yield this.g;
		yield this.b;
	}
};
const _color = /*@__PURE__*/ new Color();
/**
* A dictionary with X11 color names.
*
* Note that multiple words such as Dark Orange become the string 'darkorange'.
*
* @static
* @type {Object}
*/
Color.NAMES = _colorKeywords;
/**
* Represents an axis-aligned bounding box (AABB) in 3D space.
*/
var Box3 = class {
	/**
	* Constructs a new bounding box.
	*
	* @param {Vector3} [min=(Infinity,Infinity,Infinity)] - A vector representing the lower boundary of the box.
	* @param {Vector3} [max=(-Infinity,-Infinity,-Infinity)] - A vector representing the upper boundary of the box.
	*/
	constructor(min = new Vector3(1e400, 1e400, 1e400), max = new Vector3(-1e400, -1e400, -1e400)) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isBox3 = true;
		/**
		* The lower boundary of the box.
		*
		* @type {Vector3}
		*/
		this.min = min;
		/**
		* The upper boundary of the box.
		*
		* @type {Vector3}
		*/
		this.max = max;
	}
	/**
	* Sets the lower and upper boundaries of this box.
	* Please note that this method only copies the values from the given objects.
	*
	* @param {Vector3} min - The lower boundary of the box.
	* @param {Vector3} max - The upper boundary of the box.
	* @return {Box3} A reference to this bounding box.
	*/
	set(min, max) {
		this.min.copy(min);
		this.max.copy(max);
		return this;
	}
	/**
	* Sets the upper and lower bounds of this box so it encloses the position data
	* in the given array.
	*
	* @param {Array<number>} array - An array holding 3D position data.
	* @return {Box3} A reference to this bounding box.
	*/
	setFromArray(array) {
		this.makeEmpty();
		for (let i = 0, il = array.length; i < il; i += 3) this.expandByPoint(_vector$b.fromArray(array, i));
		return this;
	}
	/**
	* Sets the upper and lower bounds of this box so it encloses the position data
	* in the given buffer attribute.
	*
	* @param {BufferAttribute} attribute - A buffer attribute holding 3D position data.
	* @return {Box3} A reference to this bounding box.
	*/
	setFromBufferAttribute(attribute) {
		this.makeEmpty();
		for (let i = 0, il = attribute.count; i < il; i++) this.expandByPoint(_vector$b.fromBufferAttribute(attribute, i));
		return this;
	}
	/**
	* Sets the upper and lower bounds of this box so it encloses the position data
	* in the given array.
	*
	* @param {Array<Vector3>} points - An array holding 3D position data as instances of {@link Vector3}.
	* @return {Box3} A reference to this bounding box.
	*/
	setFromPoints(points) {
		this.makeEmpty();
		for (let i = 0, il = points.length; i < il; i++) this.expandByPoint(points[i]);
		return this;
	}
	/**
	* Centers this box on the given center vector and sets this box's width, height and
	* depth to the given size values.
	*
	* @param {Vector3} center - The center of the box.
	* @param {Vector3} size - The x, y and z dimensions of the box.
	* @return {Box3} A reference to this bounding box.
	*/
	setFromCenterAndSize(center, size) {
		const halfSize = _vector$b.copy(size).multiplyScalar(.5);
		this.min.copy(center).sub(halfSize);
		this.max.copy(center).add(halfSize);
		return this;
	}
	/**
	* Computes the world-axis-aligned bounding box for the given 3D object
	* (including its children), accounting for the object's, and children's,
	* world transforms. The function may result in a larger box than strictly necessary.
	*
	* Note: To compute the correct bounding box, make sure the given 3D object
	* has an up-to-date world matrix that reflects the current transformation of its
	* ancestor nodes. Call `object.updateWorldMatrix( true, false )` beforehand if
	* you're unsure.
	*
	* @param {Object3D} object - The 3D object to compute the bounding box for.
	* @param {boolean} [precise=false] - If set to `true`, the method computes the smallest
	* world-axis-aligned bounding box at the expense of more computation.
	* @return {Box3} A reference to this bounding box.
	*/
	setFromObject(object, precise = false) {
		this.makeEmpty();
		return this.expandByObject(object, precise);
	}
	/**
	* Returns a new box with copied values from this instance.
	*
	* @return {Box3} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Copies the values of the given box to this instance.
	*
	* @param {Box3} box - The box to copy.
	* @return {Box3} A reference to this bounding box.
	*/
	copy(box) {
		this.min.copy(box.min);
		this.max.copy(box.max);
		return this;
	}
	/**
	* Makes this box empty which means in encloses a zero space in 3D.
	*
	* @return {Box3} A reference to this bounding box.
	*/
	makeEmpty() {
		this.min.x = this.min.y = this.min.z = 1e400;
		this.max.x = this.max.y = this.max.z = -1e400;
		return this;
	}
	/**
	* Returns true if this box includes zero points within its bounds.
	* Note that a box with equal lower and upper bounds still includes one
	* point, the one both bounds share.
	*
	* @return {boolean} Whether this box is empty or not.
	*/
	isEmpty() {
		return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
	}
	/**
	* Returns the center point of this box.
	*
	* @param {Vector3} target - The target vector that is used to store the method's result.
	* @return {Vector3} The center point.
	*/
	getCenter(target) {
		return this.isEmpty() ? target.set(0, 0, 0) : target.addVectors(this.min, this.max).multiplyScalar(.5);
	}
	/**
	* Returns the dimensions of this box.
	*
	* @param {Vector3} target - The target vector that is used to store the method's result.
	* @return {Vector3} The size.
	*/
	getSize(target) {
		return this.isEmpty() ? target.set(0, 0, 0) : target.subVectors(this.max, this.min);
	}
	/**
	* Expands the boundaries of this box to include the given point.
	*
	* @param {Vector3} point - The point that should be included by the bounding box.
	* @return {Box3} A reference to this bounding box.
	*/
	expandByPoint(point) {
		this.min.min(point);
		this.max.max(point);
		return this;
	}
	/**
	* Expands this box equilaterally by the given vector. The width of this
	* box will be expanded by the x component of the vector in both
	* directions. The height of this box will be expanded by the y component of
	* the vector in both directions. The depth of this box will be
	* expanded by the z component of the vector in both directions.
	*
	* @param {Vector3} vector - The vector that should expand the bounding box.
	* @return {Box3} A reference to this bounding box.
	*/
	expandByVector(vector) {
		this.min.sub(vector);
		this.max.add(vector);
		return this;
	}
	/**
	* Expands each dimension of the box by the given scalar. If negative, the
	* dimensions of the box will be contracted.
	*
	* @param {number} scalar - The scalar value that should expand the bounding box.
	* @return {Box3} A reference to this bounding box.
	*/
	expandByScalar(scalar) {
		this.min.addScalar(-scalar);
		this.max.addScalar(scalar);
		return this;
	}
	/**
	* Expands the boundaries of this box to include the given 3D object and
	* its children, accounting for the object's, and children's, world
	* transforms. The function may result in a larger box than strictly
	* necessary (unless the precise parameter is set to true).
	*
	* @param {Object3D} object - The 3D object that should expand the bounding box.
	* @param {boolean} [precise=false] - If set to `true`, the method expands the bounding box
	* as little as necessary at the expense of more computation.
	* @return {Box3} A reference to this bounding box.
	*/
	expandByObject(object, precise = false) {
		object.updateWorldMatrix(false, false);
		const geometry = object.geometry;
		if (geometry !== void 0) {
			const positionAttribute = geometry.getAttribute("position");
			if (precise === true && positionAttribute !== void 0 && object.isInstancedMesh !== true && object.isBatchedMesh !== true) for (let i = 0, l = positionAttribute.count; i < l; i++) {
				if (object.isMesh === true) object.getVertexPosition(i, _vector$b);
				else _vector$b.fromBufferAttribute(positionAttribute, i);
				_vector$b.applyMatrix4(object.matrixWorld);
				this.expandByPoint(_vector$b);
			}
			else {
				if (object.boundingBox !== void 0) {
					if (object.boundingBox === null) object.computeBoundingBox();
					_box$4.copy(object.boundingBox);
				} else {
					if (geometry.boundingBox === null) geometry.computeBoundingBox();
					_box$4.copy(geometry.boundingBox);
				}
				_box$4.applyMatrix4(object.matrixWorld);
				this.union(_box$4);
			}
		}
		const children = object.children;
		for (let i = 0, l = children.length; i < l; i++) this.expandByObject(children[i], precise);
		return this;
	}
	/**
	* Returns `true` if the given point lies within or on the boundaries of this box.
	*
	* @param {Vector3} point - The point to test.
	* @return {boolean} Whether the bounding box contains the given point or not.
	*/
	containsPoint(point) {
		return point.x >= this.min.x && point.x <= this.max.x && point.y >= this.min.y && point.y <= this.max.y && point.z >= this.min.z && point.z <= this.max.z;
	}
	/**
	* Returns `true` if this bounding box includes the entirety of the given bounding box.
	* If this box and the given one are identical, this function also returns `true`.
	*
	* @param {Box3} box - The bounding box to test.
	* @return {boolean} Whether the bounding box contains the given bounding box or not.
	*/
	containsBox(box) {
		return this.min.x <= box.min.x && box.max.x <= this.max.x && this.min.y <= box.min.y && box.max.y <= this.max.y && this.min.z <= box.min.z && box.max.z <= this.max.z;
	}
	/**
	* Returns a point as a proportion of this box's width, height and depth.
	*
	* @param {Vector3} point - A point in 3D space.
	* @param {Vector3} target - The target vector that is used to store the method's result.
	* @return {Vector3} A point as a proportion of this box's width, height and depth.
	*/
	getParameter(point, target) {
		return target.set((point.x - this.min.x) / (this.max.x - this.min.x), (point.y - this.min.y) / (this.max.y - this.min.y), (point.z - this.min.z) / (this.max.z - this.min.z));
	}
	/**
	* Returns `true` if the given bounding box intersects with this bounding box.
	*
	* @param {Box3} box - The bounding box to test.
	* @return {boolean} Whether the given bounding box intersects with this bounding box.
	*/
	intersectsBox(box) {
		return box.max.x >= this.min.x && box.min.x <= this.max.x && box.max.y >= this.min.y && box.min.y <= this.max.y && box.max.z >= this.min.z && box.min.z <= this.max.z;
	}
	/**
	* Returns `true` if the given bounding sphere intersects with this bounding box.
	*
	* @param {Sphere} sphere - The bounding sphere to test.
	* @return {boolean} Whether the given bounding sphere intersects with this bounding box.
	*/
	intersectsSphere(sphere) {
		if (sphere.isEmpty()) return false;
		this.clampPoint(sphere.center, _vector$b);
		return _vector$b.distanceToSquared(sphere.center) <= sphere.radius * sphere.radius;
	}
	/**
	* Returns `true` if the given plane intersects with this bounding box.
	*
	* @param {Plane} plane - The plane to test.
	* @return {boolean} Whether the given plane intersects with this bounding box.
	*/
	intersectsPlane(plane) {
		let min, max;
		if (plane.normal.x > 0) {
			min = plane.normal.x * this.min.x;
			max = plane.normal.x * this.max.x;
		} else {
			min = plane.normal.x * this.max.x;
			max = plane.normal.x * this.min.x;
		}
		if (plane.normal.y > 0) {
			min += plane.normal.y * this.min.y;
			max += plane.normal.y * this.max.y;
		} else {
			min += plane.normal.y * this.max.y;
			max += plane.normal.y * this.min.y;
		}
		if (plane.normal.z > 0) {
			min += plane.normal.z * this.min.z;
			max += plane.normal.z * this.max.z;
		} else {
			min += plane.normal.z * this.max.z;
			max += plane.normal.z * this.min.z;
		}
		return min <= -plane.constant && max >= -plane.constant;
	}
	/**
	* Returns `true` if the given triangle intersects with this bounding box.
	*
	* @param {Triangle} triangle - The triangle to test.
	* @return {boolean} Whether the given triangle intersects with this bounding box.
	*/
	intersectsTriangle(triangle) {
		if (this.isEmpty()) return false;
		this.getCenter(_center);
		_extents.subVectors(this.max, _center);
		_v0$1.subVectors(triangle.a, _center);
		_v1$4.subVectors(triangle.b, _center);
		_v2$3.subVectors(triangle.c, _center);
		if (!satForAxes(_aabbAxes, _v0$1, _v1$4, _v2$3, _extents)) return false;
		_f0.subVectors(_v1$4, _v0$1);
		_f1.subVectors(_v2$3, _v1$4);
		_f2.subVectors(_v0$1, _v2$3);
		let axes = [
			0,
			-_f0.z,
			_f0.y,
			0,
			-_f1.z,
			_f1.y,
			0,
			-_f2.z,
			_f2.y,
			_f0.z,
			0,
			-_f0.x,
			_f1.z,
			0,
			-_f1.x,
			_f2.z,
			0,
			-_f2.x,
			-_f0.y,
			_f0.x,
			0,
			-_f1.y,
			_f1.x,
			0,
			-_f2.y,
			_f2.x,
			0
		];
		if (!satForAxes(axes, _v0$1, _v1$4, _v2$3, _extents)) return false;
		_triangleNormal.crossVectors(_f0, _f1);
		axes = [
			_triangleNormal.x,
			_triangleNormal.y,
			_triangleNormal.z
		];
		return satForAxes(axes, _v0$1, _v1$4, _v2$3, _extents);
	}
	/**
	* Clamps the given point within the bounds of this box.
	*
	* @param {Vector3} point - The point to clamp.
	* @param {Vector3} target - The target vector that is used to store the method's result.
	* @return {Vector3} The clamped point.
	*/
	clampPoint(point, target) {
		return target.copy(point).clamp(this.min, this.max);
	}
	/**
	* Returns the euclidean distance from any edge of this box to the specified point. If
	* the given point lies inside of this box, the distance will be `0`.
	*
	* @param {Vector3} point - The point to compute the distance to.
	* @return {number} The euclidean distance.
	*/
	distanceToPoint(point) {
		return this.clampPoint(point, _vector$b).distanceTo(point);
	}
	/**
	* Returns a bounding sphere that encloses this bounding box.
	*
	* @param {Sphere} target - The target sphere that is used to store the method's result.
	* @return {Sphere} The bounding sphere that encloses this bounding box.
	*/
	getBoundingSphere(target) {
		if (this.isEmpty()) target.makeEmpty();
		else {
			this.getCenter(target.center);
			target.radius = this.getSize(_vector$b).length() * .5;
		}
		return target;
	}
	/**
	* Computes the intersection of this bounding box and the given one, setting the upper
	* bound of this box to the lesser of the two boxes' upper bounds and the
	* lower bound of this box to the greater of the two boxes' lower bounds. If
	* there's no overlap, makes this box empty.
	*
	* @param {Box3} box - The bounding box to intersect with.
	* @return {Box3} A reference to this bounding box.
	*/
	intersect(box) {
		this.min.max(box.min);
		this.max.min(box.max);
		if (this.isEmpty()) this.makeEmpty();
		return this;
	}
	/**
	* Computes the union of this box and another and the given one, setting the upper
	* bound of this box to the greater of the two boxes' upper bounds and the
	* lower bound of this box to the lesser of the two boxes' lower bounds.
	*
	* @param {Box3} box - The bounding box that will be unioned with this instance.
	* @return {Box3} A reference to this bounding box.
	*/
	union(box) {
		this.min.min(box.min);
		this.max.max(box.max);
		return this;
	}
	/**
	* Transforms this bounding box by the given 4x4 transformation matrix.
	*
	* @param {Matrix4} matrix - The transformation matrix.
	* @return {Box3} A reference to this bounding box.
	*/
	applyMatrix4(matrix) {
		if (this.isEmpty()) return this;
		_points[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(matrix);
		_points[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(matrix);
		_points[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(matrix);
		_points[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(matrix);
		_points[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(matrix);
		_points[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(matrix);
		_points[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(matrix);
		_points[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(matrix);
		this.setFromPoints(_points);
		return this;
	}
	/**
	* Adds the given offset to both the upper and lower bounds of this bounding box,
	* effectively moving it in 3D space.
	*
	* @param {Vector3} offset - The offset that should be used to translate the bounding box.
	* @return {Box3} A reference to this bounding box.
	*/
	translate(offset) {
		this.min.add(offset);
		this.max.add(offset);
		return this;
	}
	/**
	* Returns `true` if this bounding box is equal with the given one.
	*
	* @param {Box3} box - The box to test for equality.
	* @return {boolean} Whether this bounding box is equal with the given one.
	*/
	equals(box) {
		return box.min.equals(this.min) && box.max.equals(this.max);
	}
	/**
	* Returns a serialized structure of the bounding box.
	*
	* @return {Object} Serialized structure with fields representing the object state.
	*/
	toJSON() {
		return {
			min: this.min.toArray(),
			max: this.max.toArray()
		};
	}
	/**
	* Sets this bounding box from the given serialized structure.
	*
	* @param {Object} json - The serialized json to set the box from.
	* @return {Box3} A reference to this bounding box.
	*/
	fromJSON(json) {
		this.min.fromArray(json.min);
		this.max.fromArray(json.max);
		return this;
	}
};
const _points = [
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3(),
	/*@__PURE__*/ new Vector3()
];
const _vector$b = /*@__PURE__*/ new Vector3();
const _box$4 = /*@__PURE__*/ new Box3();
const _v0$1 = /*@__PURE__*/ new Vector3();
const _v1$4 = /*@__PURE__*/ new Vector3();
const _v2$3 = /*@__PURE__*/ new Vector3();
const _f0 = /*@__PURE__*/ new Vector3();
const _f1 = /*@__PURE__*/ new Vector3();
const _f2 = /*@__PURE__*/ new Vector3();
const _center = /*@__PURE__*/ new Vector3();
const _extents = /*@__PURE__*/ new Vector3();
const _triangleNormal = /*@__PURE__*/ new Vector3();
const _testAxis = /*@__PURE__*/ new Vector3();
const _aabbAxes = [
	1,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	1
];
function satForAxes(axes, v0, v1, v2, extents) {
	for (let i = 0, j = axes.length - 3; i <= j; i += 3) {
		_testAxis.fromArray(axes, i);
		const r = extents.x * Math.abs(_testAxis.x) + extents.y * Math.abs(_testAxis.y) + extents.z * Math.abs(_testAxis.z);
		const p0 = v0.dot(_testAxis);
		const p1 = v1.dot(_testAxis);
		const p2 = v2.dot(_testAxis);
		if (Math.max(-Math.max(p0, p1, p2), Math.min(p0, p1, p2)) > r) return false;
	}
	return true;
}
const _vector$a = /*@__PURE__*/ new Vector3();
const _vector2$1 = /*@__PURE__*/ new Vector2();
let _id$2 = 0;
/**
* This class stores data for an attribute (such as vertex positions, face
* indices, normals, colors, UVs, and any custom attributes ) associated with
* a geometry, which allows for more efficient passing of data to the GPU.
*
* When working with vector-like data, the `fromBufferAttribute( attribute, index )`
* helper methods on vector and color class might be helpful. E.g. {@link Vector3#fromBufferAttribute}.
*/
var BufferAttribute = class extends EventDispatcher {
	/**
	* Constructs a new buffer attribute.
	*
	* @param {TypedArray} array - The array holding the attribute data.
	* @param {number} itemSize - The item size.
	* @param {boolean} [normalized=false] - Whether the data are normalized or not.
	*/
	constructor(array, itemSize, normalized = false) {
		super();
		if (Array.isArray(array)) throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isBufferAttribute = true;
		/**
		* The ID of the buffer attribute.
		*
		* @name BufferAttribute#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _id$2++ });
		/**
		* The name of the buffer attribute.
		*
		* @type {string}
		*/
		this.name = "";
		/**
		* The array holding the attribute data. It should have `itemSize * numVertices`
		* elements, where `numVertices` is the number of vertices in the associated geometry.
		*
		* @type {TypedArray}
		*/
		this.array = array;
		/**
		* The number of values of the array that should be associated with a particular vertex.
		* For instance, if this attribute is storing a 3-component vector (such as a position,
		* normal, or color), then the value should be `3`.
		*
		* @type {number}
		*/
		this.itemSize = itemSize;
		/**
		* Represents the number of items this buffer attribute stores. It is internally computed
		* by dividing the `array` length by the `itemSize`.
		*
		* @type {number}
		* @readonly
		*/
		this.count = array !== void 0 ? array.length / itemSize : 0;
		/**
		* Applies to integer data only. Indicates how the underlying data in the buffer maps to
		* the values in the GLSL code. For instance, if `array` is an instance of `UInt16Array`,
		* and `normalized` is `true`, the values `0 - +65535` in the array data will be mapped to
		* `0.0f - +1.0f` in the GLSL attribute. If `normalized` is `false`, the values will be converted
		* to floats unmodified, i.e. `65535` becomes `65535.0f`.
		*
		* @type {boolean}
		*/
		this.normalized = normalized;
		/**
		* Defines the intended usage pattern of the data store for optimization purposes.
		*
		* Note: After the initial use of a buffer, its usage cannot be changed. Instead,
		* instantiate a new one and set the desired usage before the next render.
		*
		* @type {(StaticDrawUsage|DynamicDrawUsage|StreamDrawUsage|StaticReadUsage|DynamicReadUsage|StreamReadUsage|StaticCopyUsage|DynamicCopyUsage|StreamCopyUsage)}
		* @default StaticDrawUsage
		*/
		this.usage = StaticDrawUsage;
		/**
		* This can be used to only update some components of stored vectors (for example, just the
		* component related to color). Use the `addUpdateRange()` function to add ranges to this array.
		*
		* @type {Array<Object>}
		*/
		this.updateRanges = [];
		/**
		* Configures the bound GPU type for use in shaders.
		*
		* Note: this only has an effect for integer arrays and is not configurable for float arrays.
		* For lower precision float types, use `Float16BufferAttribute`.
		*
		* @type {(FloatType|IntType)}
		* @default FloatType
		*/
		this.gpuType = FloatType;
		/**
		* A version number, incremented every time the `needsUpdate` is set to `true`.
		*
		* @type {number}
		*/
		this.version = 0;
		/**
		* Cached normalization factor, see {@link MathUtils#getNormalizationScale}.
		*
		* @private
		* @type {number|undefined}
		*/
		this._normalizationScale = array !== void 0 ? getNormalizationScale(array) : void 0;
	}
	/**
	* A callback function that is executed after the renderer has transferred the attribute
	* array data to the GPU.
	*/
	onUploadCallback() {}
	/**
	* Flag to indicate that this attribute has changed and should be re-sent to
	* the GPU. Set this to `true` when you modify the value of the array.
	*
	* @type {boolean}
	* @default false
	* @param {boolean} value
	*/
	set needsUpdate(value) {
		if (value === true) this.version++;
	}
	/**
	* Sets the usage of this buffer attribute.
	*
	* @param {(StaticDrawUsage|DynamicDrawUsage|StreamDrawUsage|StaticReadUsage|DynamicReadUsage|StreamReadUsage|StaticCopyUsage|DynamicCopyUsage|StreamCopyUsage)} value - The usage to set.
	* @return {BufferAttribute} A reference to this buffer attribute.
	*/
	setUsage(value) {
		this.usage = value;
		return this;
	}
	/**
	* Adds a range of data in the data array to be updated on the GPU. The ranges are
	* applied with the next upload triggered via `needsUpdate` and cleared afterwards.
	*
	* @param {number} start - The index into the array (in elements, not items) at which to start the update.
	* @param {number} count - The number of components to update.
	*/
	addUpdateRange(start, count) {
		this.updateRanges.push({
			start,
			count
		});
	}
	/**
	* Clears the update ranges.
	*/
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	/**
	* Copies the values of the given buffer attribute to this instance.
	*
	* @param {BufferAttribute} source - The buffer attribute to copy.
	* @return {BufferAttribute} A reference to this instance.
	*/
	copy(source) {
		this.name = source.name;
		this.array = new source.array.constructor(source.array);
		this.itemSize = source.itemSize;
		this.count = source.count;
		this.normalized = source.normalized;
		this.usage = source.usage;
		this.gpuType = source.gpuType;
		this._normalizationScale = source._normalizationScale;
		return this;
	}
	/**
	* Copies a vector from the given buffer attribute to this one. The start
	* and destination position in the attribute buffers are represented by the
	* given indices.
	*
	* @param {number} index1 - The destination index into this buffer attribute.
	* @param {BufferAttribute} attribute - The buffer attribute to copy from.
	* @param {number} index2 - The source index into the given buffer attribute.
	* @return {BufferAttribute} A reference to this instance.
	*/
	copyAt(index1, attribute, index2) {
		index1 *= this.itemSize;
		index2 *= attribute.itemSize;
		for (let i = 0, l = this.itemSize; i < l; i++) this.array[index1 + i] = attribute.array[index2 + i];
		return this;
	}
	/**
	* Copies the given array data into this buffer attribute.
	*
	* @param {(TypedArray|Array)} array - The array to copy.
	* @return {BufferAttribute} A reference to this instance.
	*/
	copyArray(array) {
		this.array.set(array);
		return this;
	}
	/**
	* Applies the given 3x3 matrix to the given attribute. Works with
	* item size `2` and `3`.
	*
	* @param {Matrix3} m - The matrix to apply.
	* @return {BufferAttribute} A reference to this instance.
	*/
	applyMatrix3(m) {
		if (this.itemSize === 2) for (let i = 0, l = this.count; i < l; i++) {
			_vector2$1.fromBufferAttribute(this, i);
			_vector2$1.applyMatrix3(m);
			this.setXY(i, _vector2$1.x, _vector2$1.y);
		}
		else if (this.itemSize === 3) for (let i = 0, l = this.count; i < l; i++) {
			_vector$a.fromBufferAttribute(this, i);
			_vector$a.applyMatrix3(m);
			this.setXYZ(i, _vector$a.x, _vector$a.y, _vector$a.z);
		}
		return this;
	}
	/**
	* Applies the given 4x4 matrix to the given attribute. Only works with
	* item size `3`.
	*
	* @param {Matrix4} m - The matrix to apply.
	* @return {BufferAttribute} A reference to this instance.
	*/
	applyMatrix4(m) {
		for (let i = 0, l = this.count; i < l; i++) {
			_vector$a.fromBufferAttribute(this, i);
			_vector$a.applyMatrix4(m);
			this.setXYZ(i, _vector$a.x, _vector$a.y, _vector$a.z);
		}
		return this;
	}
	/**
	* Applies the given 3x3 normal matrix to the given attribute. Only works with
	* item size `3`.
	*
	* @param {Matrix3} m - The normal matrix to apply.
	* @return {BufferAttribute} A reference to this instance.
	*/
	applyNormalMatrix(m) {
		for (let i = 0, l = this.count; i < l; i++) {
			_vector$a.fromBufferAttribute(this, i);
			_vector$a.applyNormalMatrix(m);
			this.setXYZ(i, _vector$a.x, _vector$a.y, _vector$a.z);
		}
		return this;
	}
	/**
	* Applies the given 4x4 matrix to the given attribute. Only works with
	* item size `3` and with direction vectors.
	*
	* @param {Matrix4} m - The matrix to apply.
	* @return {BufferAttribute} A reference to this instance.
	*/
	transformDirection(m) {
		for (let i = 0, l = this.count; i < l; i++) {
			_vector$a.fromBufferAttribute(this, i);
			_vector$a.transformDirection(m);
			this.setXYZ(i, _vector$a.x, _vector$a.y, _vector$a.z);
		}
		return this;
	}
	/**
	* Sets the given array data in the buffer attribute.
	*
	* @param {(TypedArray|Array)} value - The array data to set.
	* @param {number} [offset=0] - The offset in this buffer attribute's array.
	* @return {BufferAttribute} A reference to this instance.
	*/
	set(value, offset = 0) {
		this.array.set(value, offset);
		return this;
	}
	/**
	* Returns the given component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} component - The component index.
	* @return {number} The returned value.
	*/
	getComponent(index, component) {
		let value = this.array[index * this.itemSize + component];
		if (this.normalized) value = this._denormalize(value);
		return value;
	}
	/**
	* Sets the given value to the given component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} component - The component index.
	* @param {number} value - The value to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setComponent(index, component, value) {
		if (this.normalized) value = this._normalize(value);
		this.array[index * this.itemSize + component] = value;
		return this;
	}
	/**
	* Returns the x component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @return {number} The x component.
	*/
	getX(index) {
		let x = this.array[index * this.itemSize];
		if (this.normalized) x = this._denormalize(x);
		return x;
	}
	/**
	* Sets the x component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} x - The value to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setX(index, x) {
		if (this.normalized) x = this._normalize(x);
		this.array[index * this.itemSize] = x;
		return this;
	}
	/**
	* Returns the y component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @return {number} The y component.
	*/
	getY(index) {
		let y = this.array[index * this.itemSize + 1];
		if (this.normalized) y = this._denormalize(y);
		return y;
	}
	/**
	* Sets the y component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} y - The value to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setY(index, y) {
		if (this.normalized) y = this._normalize(y);
		this.array[index * this.itemSize + 1] = y;
		return this;
	}
	/**
	* Returns the z component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @return {number} The z component.
	*/
	getZ(index) {
		let z = this.array[index * this.itemSize + 2];
		if (this.normalized) z = this._denormalize(z);
		return z;
	}
	/**
	* Sets the z component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} z - The value to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setZ(index, z) {
		if (this.normalized) z = this._normalize(z);
		this.array[index * this.itemSize + 2] = z;
		return this;
	}
	/**
	* Returns the w component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @return {number} The w component.
	*/
	getW(index) {
		let w = this.array[index * this.itemSize + 3];
		if (this.normalized) w = this._denormalize(w);
		return w;
	}
	/**
	* Sets the w component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} w - The value to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setW(index, w) {
		if (this.normalized) w = this._normalize(w);
		this.array[index * this.itemSize + 3] = w;
		return this;
	}
	/**
	* Sets the x and y component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} x - The value for the x component to set.
	* @param {number} y - The value for the y component to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setXY(index, x, y) {
		index *= this.itemSize;
		if (this.normalized) {
			x = this._normalize(x);
			y = this._normalize(y);
		}
		this.array[index + 0] = x;
		this.array[index + 1] = y;
		return this;
	}
	/**
	* Sets the x, y and z component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} x - The value for the x component to set.
	* @param {number} y - The value for the y component to set.
	* @param {number} z - The value for the z component to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setXYZ(index, x, y, z) {
		index *= this.itemSize;
		if (this.normalized) {
			x = this._normalize(x);
			y = this._normalize(y);
			z = this._normalize(z);
		}
		this.array[index + 0] = x;
		this.array[index + 1] = y;
		this.array[index + 2] = z;
		return this;
	}
	/**
	* Sets the x, y, z and w component of the vector at the given index.
	*
	* @param {number} index - The index into the buffer attribute.
	* @param {number} x - The value for the x component to set.
	* @param {number} y - The value for the y component to set.
	* @param {number} z - The value for the z component to set.
	* @param {number} w - The value for the w component to set.
	* @return {BufferAttribute} A reference to this instance.
	*/
	setXYZW(index, x, y, z, w) {
		index *= this.itemSize;
		if (this.normalized) {
			x = this._normalize(x);
			y = this._normalize(y);
			z = this._normalize(z);
			w = this._normalize(w);
		}
		this.array[index + 0] = x;
		this.array[index + 1] = y;
		this.array[index + 2] = z;
		this.array[index + 3] = w;
		return this;
	}
	/**
	* Sets the given callback function that is executed after the Renderer has transferred
	* the attribute array data to the GPU. Can be used to perform clean-up operations after
	* the upload when attribute data are not needed anymore on the CPU side.
	*
	* @param {Function} callback - The `onUpload()` callback.
	* @return {BufferAttribute} A reference to this instance.
	*/
	onUpload(callback) {
		this.onUploadCallback = callback;
		return this;
	}
	/**
	* Returns a new buffer attribute with copied values from this instance.
	*
	* @return {BufferAttribute} A clone of this instance.
	*/
	clone() {
		return new this.constructor(this.array, this.itemSize).copy(this);
	}
	/**
	* Serializes the buffer attribute into JSON.
	*
	* @return {Object} A JSON object representing the serialized buffer attribute.
	*/
	toJSON() {
		const data = {
			itemSize: this.itemSize,
			type: this.array.constructor.name,
			array: Array.from(this.array),
			normalized: this.normalized
		};
		data.name = this.name;
		data.usage = this.usage;
		data.gpuType = this.gpuType;
		return data;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Available only in {@link WebGPURenderer}.
	*/
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	/**
	* Denormalizes the value using cached normalization factor.
	*
	* @private
	*/
	_denormalize(value) {
		const scale = this._normalizationScale;
		return scale !== void 0 ? Math.max(value / scale, -1) : denormalize(value, this.array);
	}
	/**
	* Normalizes the value using cached normalization factor.
	*
	* @private
	*/
	_normalize(value) {
		const scale = this._normalizationScale;
		return scale !== void 0 ? Math.round(value * scale) : normalize(value, this.array);
	}
};
/**
* Convenient class that can be used when creating a `UInt16` buffer attribute with
* a plain `Array` instance.
*
* @augments BufferAttribute
*/
var Uint16BufferAttribute = class extends BufferAttribute {
	/**
	* Constructs a new buffer attribute.
	*
	* @param {(Array<number>|Uint16Array)} array - The array holding the attribute data.
	* @param {number} itemSize - The item size.
	* @param {boolean} [normalized=false] - Whether the data are normalized or not.
	*/
	constructor(array, itemSize, normalized) {
		super(new Uint16Array(array), itemSize, normalized);
	}
};
/**
* Convenient class that can be used when creating a `UInt32` buffer attribute with
* a plain `Array` instance.
*
* @augments BufferAttribute
*/
var Uint32BufferAttribute = class extends BufferAttribute {
	/**
	* Constructs a new buffer attribute.
	*
	* @param {(Array<number>|Uint32Array)} array - The array holding the attribute data.
	* @param {number} itemSize - The item size.
	* @param {boolean} [normalized=false] - Whether the data are normalized or not.
	*/
	constructor(array, itemSize, normalized) {
		super(new Uint32Array(array), itemSize, normalized);
	}
};
/**
* Convenient class that can be used when creating a `Float32` buffer attribute with
* a plain `Array` instance.
*
* @augments BufferAttribute
*/
var Float32BufferAttribute = class extends BufferAttribute {
	/**
	* Constructs a new buffer attribute.
	*
	* @param {(Array<number>|Float32Array)} array - The array holding the attribute data.
	* @param {number} itemSize - The item size.
	* @param {boolean} [normalized=false] - Whether the data are normalized or not.
	*/
	constructor(array, itemSize, normalized) {
		super(new Float32Array(array), itemSize, normalized);
	}
};
const _box$3 = /*@__PURE__*/ new Box3();
const _v1$3 = /*@__PURE__*/ new Vector3();
const _v2$2 = /*@__PURE__*/ new Vector3();
/**
* An analytical 3D sphere defined by a center and radius. This class is mainly
* used as a Bounding Sphere for 3D objects.
*/
var Sphere = class {
	/**
	* Constructs a new sphere.
	*
	* @param {Vector3} [center=(0,0,0)] - The center of the sphere
	* @param {number} [radius=-1] - The radius of the sphere.
	*/
	constructor(center = new Vector3(), radius = -1) {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isSphere = true;
		/**
		* The center of the sphere
		*
		* @type {Vector3}
		*/
		this.center = center;
		/**
		* The radius of the sphere.
		*
		* @type {number}
		*/
		this.radius = radius;
	}
	/**
	* Sets the sphere's components by copying the given values.
	*
	* @param {Vector3} center - The center.
	* @param {number} radius - The radius.
	* @return {Sphere} A reference to this sphere.
	*/
	set(center, radius) {
		this.center.copy(center);
		this.radius = radius;
		return this;
	}
	/**
	* Computes a bounding sphere for the given list of points.
	* If the optional center point is given, it is used as the sphere's
	* center. Otherwise, the center of the axis-aligned bounding box
	* encompassing the points is calculated. The radius is the distance
	* to the farthest point, so the result is not necessarily the minimal
	* bounding sphere.
	*
	* @param {Array<Vector3>} points - A list of points in 3D space.
	* @param {Vector3} [optionalCenter] - The center of the sphere.
	* @return {Sphere} A reference to this sphere.
	*/
	setFromPoints(points, optionalCenter) {
		const center = this.center;
		if (optionalCenter !== void 0) center.copy(optionalCenter);
		else _box$3.setFromPoints(points).getCenter(center);
		let maxRadiusSq = 0;
		for (let i = 0, il = points.length; i < il; i++) maxRadiusSq = Math.max(maxRadiusSq, center.distanceToSquared(points[i]));
		this.radius = Math.sqrt(maxRadiusSq);
		return this;
	}
	/**
	* Copies the values of the given sphere to this instance.
	*
	* @param {Sphere} sphere - The sphere to copy.
	* @return {Sphere} A reference to this sphere.
	*/
	copy(sphere) {
		this.center.copy(sphere.center);
		this.radius = sphere.radius;
		return this;
	}
	/**
	* Returns `true` if the sphere is empty (the radius set to a negative number).
	*
	* Spheres with a radius of `0` contain only their center point and are not
	* considered to be empty.
	*
	* @return {boolean} Whether this sphere is empty or not.
	*/
	isEmpty() {
		return this.radius < 0;
	}
	/**
	* Makes this sphere empty which means in encloses a zero space in 3D.
	*
	* @return {Sphere} A reference to this sphere.
	*/
	makeEmpty() {
		this.center.set(0, 0, 0);
		this.radius = -1;
		return this;
	}
	/**
	* Returns `true` if this sphere contains the given point inclusive of
	* the surface of the sphere.
	*
	* @param {Vector3} point - The point to check.
	* @return {boolean} Whether this sphere contains the given point or not.
	*/
	containsPoint(point) {
		return this.radius >= 0 && point.distanceToSquared(this.center) <= this.radius * this.radius;
	}
	/**
	* Returns the closest distance from the boundary of the sphere to the
	* given point. If the sphere contains the point, the distance will
	* be negative.
	*
	* @param {Vector3} point - The point to compute the distance to.
	* @return {number} The distance to the point.
	*/
	distanceToPoint(point) {
		return point.distanceTo(this.center) - this.radius;
	}
	/**
	* Returns `true` if this sphere intersects with the given one.
	*
	* @param {Sphere} sphere - The sphere to test.
	* @return {boolean} Whether this sphere intersects with the given one or not.
	*/
	intersectsSphere(sphere) {
		if (this.isEmpty() || sphere.isEmpty()) return false;
		const radiusSum = this.radius + sphere.radius;
		return sphere.center.distanceToSquared(this.center) <= radiusSum * radiusSum;
	}
	/**
	* Returns `true` if this sphere intersects with the given box.
	*
	* @param {Box3} box - The box to test.
	* @return {boolean} Whether this sphere intersects with the given box or not.
	*/
	intersectsBox(box) {
		return box.intersectsSphere(this);
	}
	/**
	* Returns `true` if this sphere intersects with the given plane.
	*
	* @param {Plane} plane - The plane to test.
	* @return {boolean} Whether this sphere intersects with the given plane or not.
	*/
	intersectsPlane(plane) {
		return Math.abs(plane.distanceToPoint(this.center)) <= this.radius;
	}
	/**
	* Clamps a point within the sphere. If the point is outside the sphere, it
	* will clamp it to the closest point on the edge of the sphere. Points
	* already inside the sphere will not be affected.
	*
	* @param {Vector3} point - The point to clamp.
	* @param {Vector3} target - The target vector that is used to store the method's result.
	* @return {Vector3} The clamped point.
	*/
	clampPoint(point, target) {
		const deltaLengthSq = this.center.distanceToSquared(point);
		target.copy(point);
		if (deltaLengthSq > this.radius * this.radius) {
			target.sub(this.center).normalize();
			target.multiplyScalar(this.radius).add(this.center);
		}
		return target;
	}
	/**
	* Returns a bounding box that encloses this sphere.
	*
	* @param {Box3} target - The target box that is used to store the method's result.
	* @return {Box3} The bounding box that encloses this sphere.
	*/
	getBoundingBox(target) {
		if (this.isEmpty()) {
			target.makeEmpty();
			return target;
		}
		target.set(this.center, this.center);
		target.expandByScalar(this.radius);
		return target;
	}
	/**
	* Transforms this sphere with the given 4x4 transformation matrix.
	*
	* @param {Matrix4} matrix - The transformation matrix.
	* @return {Sphere} A reference to this sphere.
	*/
	applyMatrix4(matrix) {
		this.center.applyMatrix4(matrix);
		this.radius = this.radius * matrix.getMaxScaleOnAxis();
		return this;
	}
	/**
	* Translates the sphere's center by the given offset.
	*
	* @param {Vector3} offset - The offset.
	* @return {Sphere} A reference to this sphere.
	*/
	translate(offset) {
		this.center.add(offset);
		return this;
	}
	/**
	* Expands the boundaries of this sphere to include the given point.
	*
	* @param {Vector3} point - The point to include.
	* @return {Sphere} A reference to this sphere.
	*/
	expandByPoint(point) {
		if (this.isEmpty()) {
			this.center.copy(point);
			this.radius = 0;
			return this;
		}
		_v1$3.subVectors(point, this.center);
		const lengthSq = _v1$3.lengthSq();
		if (lengthSq > this.radius * this.radius) {
			const length = Math.sqrt(lengthSq);
			const delta = (length - this.radius) * .5;
			this.center.addScaledVector(_v1$3, delta / length);
			this.radius += delta;
		}
		return this;
	}
	/**
	* Expands this sphere to enclose both the original sphere and the given sphere.
	*
	* @param {Sphere} sphere - The sphere to include.
	* @return {Sphere} A reference to this sphere.
	*/
	union(sphere) {
		if (sphere.isEmpty()) return this;
		if (this.isEmpty()) {
			this.copy(sphere);
			return this;
		}
		if (this.center.equals(sphere.center) === true) this.radius = Math.max(this.radius, sphere.radius);
		else {
			_v2$2.subVectors(sphere.center, this.center).setLength(sphere.radius);
			this.expandByPoint(_v1$3.copy(sphere.center).add(_v2$2));
			this.expandByPoint(_v1$3.copy(sphere.center).sub(_v2$2));
		}
		return this;
	}
	/**
	* Returns `true` if this sphere is equal with the given one.
	*
	* @param {Sphere} sphere - The sphere to test for equality.
	* @return {boolean} Whether this bounding sphere is equal with the given one.
	*/
	equals(sphere) {
		return sphere.center.equals(this.center) && sphere.radius === this.radius;
	}
	/**
	* Returns a new sphere with copied values from this instance.
	*
	* @return {Sphere} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Returns a serialized structure of the bounding sphere.
	*
	* @return {Object} Serialized structure with fields representing the object state.
	*/
	toJSON() {
		return {
			radius: this.radius,
			center: this.center.toArray()
		};
	}
	/**
	* Sets this bounding sphere from the given serialized structure.
	*
	* @param {Object} json - The serialized json to set the sphere from.
	* @return {Sphere} A reference to this bounding sphere.
	*/
	fromJSON(json) {
		this.radius = json.radius;
		this.center.fromArray(json.center);
		return this;
	}
};
let _id$1 = 0;
const _m1 = /*@__PURE__*/ new Matrix4();
const _obj = /*@__PURE__*/ new Object3D();
const _offset = /*@__PURE__*/ new Vector3();
const _box$2 = /*@__PURE__*/ new Box3();
const _boxMorphTargets = /*@__PURE__*/ new Box3();
const _vector$9 = /*@__PURE__*/ new Vector3();
const _min = /*@__PURE__*/ new Vector3();
const _max = /*@__PURE__*/ new Vector3();
/**
* A representation of mesh, line, or point geometry. Includes vertex
* positions, face indices, normals, colors, UVs, and custom attributes
* within buffers, reducing the cost of passing all this data to the GPU.
*
* ```js
* const geometry = new THREE.BufferGeometry();
* // create a simple square shape. We duplicate the top left and bottom right
* // vertices because each vertex needs to appear once per triangle.
* const vertices = new Float32Array( [
* 	-1.0, -1.0,  1.0, // v0
* 	 1.0, -1.0,  1.0, // v1
* 	 1.0,  1.0,  1.0, // v2
*
* 	 1.0,  1.0,  1.0, // v3
* 	-1.0,  1.0,  1.0, // v4
* 	-1.0, -1.0,  1.0  // v5
* ] );
* // itemSize = 3 because there are 3 values (components) per vertex
* geometry.setAttribute( 'position', new THREE.BufferAttribute( vertices, 3 ) );
* const material = new THREE.MeshBasicMaterial( { color: 0xff0000 } );
* const mesh = new THREE.Mesh( geometry, material );
* ```
*
* @augments EventDispatcher
*/
var BufferGeometry = class BufferGeometry extends EventDispatcher {
	/**
	* Constructs a new geometry.
	*/
	constructor() {
		super();
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.isBufferGeometry = true;
		/**
		* The ID of the geometry.
		*
		* @name BufferGeometry#id
		* @type {number}
		* @readonly
		*/
		Object.defineProperty(this, "id", { value: _id$1++ });
		/**
		* The UUID of the geometry.
		*
		* @type {string}
		* @readonly
		*/
		this.uuid = generateUUID();
		/**
		* The name of the geometry.
		*
		* @type {string}
		*/
		this.name = "";
		this.type = "BufferGeometry";
		/**
		* Allows for vertices to be re-used across multiple triangles; this is
		* called using "indexed triangles". Each triangle is associated with the
		* indices of three vertices. This attribute therefore stores the index of
		* each vertex for each triangular face. If this attribute is not set, the
		* renderer assumes that each three contiguous positions represent a single triangle.
		*
		* @type {?BufferAttribute}
		* @default null
		*/
		this.index = null;
		/**
		* A (storage) buffer attribute which was generated with a compute shader and
		* now defines indirect draw calls.
		*
		* Can only be used with {@link WebGPURenderer} and a WebGPU backend.
		*
		* @type {?BufferAttribute}
		* @default null
		*/
		this.indirect = null;
		/**
		* The offset, in bytes, into the indirect drawing buffer where the value data begins. If an array is provided, multiple indirect draw calls will be made for each offset.
		*
		* Can only be used with {@link WebGPURenderer} and a WebGPU backend.
		*
		* @type {number|Array<number>}
		* @default 0
		*/
		this.indirectOffset = 0;
		/**
		* This dictionary has as id the name of the attribute to be set and as value
		* the buffer attribute to set it to. Rather than accessing this property directly,
		* use `setAttribute()` and `getAttribute()` to access attributes of this geometry.
		*
		* @type {Object<string,(BufferAttribute|InterleavedBufferAttribute)>}
		*/
		this.attributes = {};
		/**
		* This dictionary holds the morph targets of the geometry.
		*
		* Note: Once the geometry has been rendered, the morph attribute data cannot
		* be changed. You will have to call `dispose()`, and create a new geometry instance.
		*
		* @type {Object}
		*/
		this.morphAttributes = {};
		/**
		* Used to control the morph target behavior; when set to `true`, the morph
		* target data is treated as relative offsets, rather than as absolute
		* positions/normals.
		*
		* @type {boolean}
		* @default false
		*/
		this.morphTargetsRelative = false;
		/**
		* Split the geometry into groups, each of which will be rendered in a
		* separate draw call. This allows an array of materials to be used with the geometry.
		*
		* Use `addGroup()` and `clearGroups()` to edit groups, rather than modifying this array directly.
		*
		* Groups are only used when the 3D object has an array of materials. Groups should not overlap,
		* since overlapping ranges are rendered (and raycast) more than once. Vertices or indices that are
		* not part of any group are not rendered.
		*
		* @type {Array<Object>}
		*/
		this.groups = [];
		/**
		* Bounding box for the geometry which can be calculated with `computeBoundingBox()`.
		*
		* @type {?Box3}
		* @default null
		*/
		this.boundingBox = null;
		/**
		* Bounding sphere for the geometry which can be calculated with `computeBoundingSphere()`.
		*
		* @type {?Sphere}
		* @default null
		*/
		this.boundingSphere = null;
		/**
		* Determines the part of the geometry to render. This should not be set directly,
		* instead use `setDrawRange()`.
		*
		* @type {{start:number,count:number}}
		*/
		this.drawRange = {
			start: 0,
			count: 1e400
		};
		/**
		* An object that can be used to store custom data about the geometry.
		* It should not hold references to functions as these will not be cloned.
		*
		* @type {Object}
		*/
		this.userData = {};
		/**
		* `true` when the geometry has been transformed since construction
		* (e.g. via {@link BufferGeometry#applyMatrix4}). Only relevant for
		* geometry generators (subclasses that populate `parameters`): when set,
		* {@link BufferGeometry#toJSON} omits `parameters` since they no longer
		* describe the geometry.
		*
		* @private
		* @type {boolean}
		* @default false
		*/
		this._transformed = false;
	}
	/**
	* Returns the index of this geometry.
	*
	* @return {?BufferAttribute} The index. Returns `null` if no index is defined.
	*/
	getIndex() {
		return this.index;
	}
	/**
	* Sets the given index to this geometry.
	*
	* @param {Array<number>|BufferAttribute} index - The index to set.
	* @return {BufferGeometry} A reference to this instance.
	*/
	setIndex(index) {
		if (Array.isArray(index)) this.index = new (arrayNeedsUint32(index) ? Uint32BufferAttribute : Uint16BufferAttribute)(index, 1);
		else this.index = index;
		return this;
	}
	/**
	* Sets the given indirect attribute to this geometry.
	*
	* @param {BufferAttribute} indirect - The attribute holding indirect draw calls.
	* @param {number|Array<number>} [indirectOffset=0] - The offset, in bytes, into the indirect drawing buffer where the value data begins. If an array is provided, multiple indirect draw calls will be made for each offset.
	* @return {BufferGeometry} A reference to this instance.
	*/
	setIndirect(indirect, indirectOffset = 0) {
		this.indirect = indirect;
		this.indirectOffset = indirectOffset;
		return this;
	}
	/**
	* Returns the indirect attribute of this geometry.
	*
	* @return {?BufferAttribute} The indirect attribute. Returns `null` if no indirect attribute is defined.
	*/
	getIndirect() {
		return this.indirect;
	}
	/**
	* Returns the buffer attribute for the given name.
	*
	* @param {string} name - The attribute name.
	* @return {BufferAttribute|InterleavedBufferAttribute|undefined} The buffer attribute.
	* Returns `undefined` if no attribute has been found.
	*/
	getAttribute(name) {
		return this.attributes[name];
	}
	/**
	* Sets the given attribute for the given name.
	*
	* @param {string} name - The attribute name.
	* @param {BufferAttribute|InterleavedBufferAttribute} attribute - The attribute to set.
	* @return {BufferGeometry} A reference to this instance.
	*/
	setAttribute(name, attribute) {
		this.attributes[name] = attribute;
		return this;
	}
	/**
	* Deletes the attribute for the given name.
	*
	* @param {string} name - The attribute name to delete.
	* @return {BufferGeometry} A reference to this instance.
	*/
	deleteAttribute(name) {
		delete this.attributes[name];
		return this;
	}
	/**
	* Returns `true` if this geometry has an attribute for the given name.
	*
	* @param {string} name - The attribute name.
	* @return {boolean} Whether this geometry has an attribute for the given name or not.
	*/
	hasAttribute(name) {
		return this.attributes[name] !== void 0;
	}
	/**
	* Adds a group to this geometry.
	*
	* @param {number} start - The first element in this draw call. That is the first
	* vertex for non-indexed geometry, otherwise the offset (in indices) into the index buffer.
	* @param {number} count - Specifies how many vertices (or indices) are part of this group.
	* @param {number} [materialIndex=0] - The material array index to use.
	*/
	addGroup(start, count, materialIndex = 0) {
		this.groups.push({
			start,
			count,
			materialIndex
		});
	}
	/**
	* Clears all groups.
	*/
	clearGroups() {
		this.groups = [];
	}
	/**
	* Sets the draw range for this geometry.
	*
	* @param {number} start - The first vertex for non-indexed geometry, otherwise the offset (in indices) into the index buffer.
	* @param {number} count - For non-indexed BufferGeometry, `count` is the number of vertices to render.
	* For indexed BufferGeometry, `count` is the number of indices to render.
	*/
	setDrawRange(start, count) {
		this.drawRange.start = start;
		this.drawRange.count = count;
	}
	/**
	* Applies the given 4x4 transformation matrix to the geometry.
	*
	* @param {Matrix4} matrix - The matrix to apply.
	* @return {BufferGeometry} A reference to this instance.
	*/
	applyMatrix4(matrix) {
		const position = this.attributes.position;
		if (position !== void 0) {
			position.applyMatrix4(matrix);
			position.needsUpdate = true;
		}
		const normal = this.attributes.normal;
		if (normal !== void 0) {
			const normalMatrix = new Matrix3().getNormalMatrix(matrix);
			normal.applyNormalMatrix(normalMatrix);
			normal.needsUpdate = true;
		}
		const tangent = this.attributes.tangent;
		if (tangent !== void 0) {
			tangent.transformDirection(matrix);
			tangent.needsUpdate = true;
		}
		if (this.boundingBox !== null) this.computeBoundingBox();
		if (this.boundingSphere !== null) this.computeBoundingSphere();
		this._transformed = true;
		return this;
	}
	/**
	* Applies the rotation represented by the Quaternion to the geometry.
	*
	* @param {Quaternion} q - The Quaternion to apply.
	* @return {BufferGeometry} A reference to this instance.
	*/
	applyQuaternion(q) {
		_m1.makeRotationFromQuaternion(q);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Rotates the geometry about the X axis. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#rotation} for typical
	* real-time mesh rotation.
	*
	* @param {number} angle - The angle in radians.
	* @return {BufferGeometry} A reference to this instance.
	*/
	rotateX(angle) {
		_m1.makeRotationX(angle);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Rotates the geometry about the Y axis. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#rotation} for typical
	* real-time mesh rotation.
	*
	* @param {number} angle - The angle in radians.
	* @return {BufferGeometry} A reference to this instance.
	*/
	rotateY(angle) {
		_m1.makeRotationY(angle);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Rotates the geometry about the Z axis. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#rotation} for typical
	* real-time mesh rotation.
	*
	* @param {number} angle - The angle in radians.
	* @return {BufferGeometry} A reference to this instance.
	*/
	rotateZ(angle) {
		_m1.makeRotationZ(angle);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Translates the geometry. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#position} for typical
	* real-time mesh translation.
	*
	* @param {number} x - The x offset.
	* @param {number} y - The y offset.
	* @param {number} z - The z offset.
	* @return {BufferGeometry} A reference to this instance.
	*/
	translate(x, y, z) {
		_m1.makeTranslation(x, y, z);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Scales the geometry. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#scale} for typical
	* real-time mesh scaling.
	*
	* @param {number} x - The x scale.
	* @param {number} y - The y scale.
	* @param {number} z - The z scale.
	* @return {BufferGeometry} A reference to this instance.
	*/
	scale(x, y, z) {
		_m1.makeScale(x, y, z);
		this.applyMatrix4(_m1);
		return this;
	}
	/**
	* Rotates the geometry to face a point in 3D space. This is typically done as a one time
	* operation, and not during a loop. Use {@link Object3D#lookAt} for typical
	* real-time mesh rotation.
	*
	* @param {Vector3} vector - The target point.
	* @return {BufferGeometry} A reference to this instance.
	*/
	lookAt(vector) {
		_obj.lookAt(vector);
		_obj.updateMatrix();
		this.applyMatrix4(_obj.matrix);
		return this;
	}
	/**
	* Center the geometry based on its bounding box.
	*
	* @return {BufferGeometry} A reference to this instance.
	*/
	center() {
		this.computeBoundingBox();
		this.boundingBox.getCenter(_offset).negate();
		this.translate(_offset.x, _offset.y, _offset.z);
		return this;
	}
	/**
	* Defines a geometry by creating a `position` attribute based on the given array of points. The array
	* can hold 2D or 3D vectors. When using two-dimensional data, the `z` coordinate for all vertices is
	* set to `0`.
	*
	* If the method is used with an existing `position` attribute, the vertex data are overwritten with the
	* data from the array. The length of the array must match the vertex count.
	*
	* @param {Array<Vector2>|Array<Vector3>} points - The points.
	* @return {BufferGeometry} A reference to this instance.
	*/
	setFromPoints(points) {
		const positionAttribute = this.getAttribute("position");
		if (positionAttribute === void 0) {
			const position = [];
			for (let i = 0, l = points.length; i < l; i++) {
				const point = points[i];
				position.push(point.x, point.y, point.z || 0);
			}
			this.setAttribute("position", new Float32BufferAttribute(position, 3));
		} else {
			const l = Math.min(points.length, positionAttribute.count);
			for (let i = 0; i < l; i++) {
				const point = points[i];
				positionAttribute.setXYZ(i, point.x, point.y, point.z || 0);
			}
			if (points.length > positionAttribute.count) warn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");
			positionAttribute.needsUpdate = true;
		}
		return this;
	}
	/**
	* Computes the bounding box of the geometry, and updates the `boundingBox` member.
	* The bounding box is not computed by the engine; it must be computed by your app.
	* You may need to recompute the bounding box if the geometry vertices are modified.
	*/
	computeBoundingBox() {
		if (this.boundingBox === null) this.boundingBox = new Box3();
		const position = this.attributes.position;
		const morphAttributesPosition = this.morphAttributes.position;
		if (position && position.isGLBufferAttribute) {
			error("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this);
			this.boundingBox.set(new Vector3(-1e400, -1e400, -1e400), new Vector3(1e400, 1e400, 1e400));
			return;
		}
		if (position !== void 0) {
			this.boundingBox.setFromBufferAttribute(position);
			if (morphAttributesPosition) for (let i = 0, il = morphAttributesPosition.length; i < il; i++) {
				const morphAttribute = morphAttributesPosition[i];
				_box$2.setFromBufferAttribute(morphAttribute);
				if (this.morphTargetsRelative) {
					_min.addVectors(this.boundingBox.min, _box$2.min);
					_max.addVectors(this.boundingBox.max, _box$2.max);
					this.boundingBox.expandByPoint(_min);
					this.boundingBox.expandByPoint(_max);
				} else {
					this.boundingBox.expandByPoint(_box$2.min);
					this.boundingBox.expandByPoint(_box$2.max);
				}
			}
		} else this.boundingBox.makeEmpty();
		if (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) error("BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The \"position\" attribute is likely to have NaN values.", this);
	}
	/**
	* Computes the bounding sphere of the geometry, and updates the `boundingSphere` member.
	* The engine automatically computes the bounding sphere when it is needed, e.g., for ray casting or view frustum culling.
	* You may need to recompute the bounding sphere if the geometry vertices are modified.
	*/
	computeBoundingSphere() {
		if (this.boundingSphere === null) this.boundingSphere = new Sphere();
		const position = this.attributes.position;
		const morphAttributesPosition = this.morphAttributes.position;
		if (position && position.isGLBufferAttribute) {
			error("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this);
			this.boundingSphere.set(new Vector3(), 1e400);
			return;
		}
		if (position) {
			const center = this.boundingSphere.center;
			_box$2.setFromBufferAttribute(position);
			if (morphAttributesPosition) for (let i = 0, il = morphAttributesPosition.length; i < il; i++) {
				const morphAttribute = morphAttributesPosition[i];
				_boxMorphTargets.setFromBufferAttribute(morphAttribute);
				if (this.morphTargetsRelative) {
					_min.addVectors(_box$2.min, _boxMorphTargets.min);
					_max.addVectors(_box$2.max, _boxMorphTargets.max);
					_box$2.expandByPoint(_min);
					_box$2.expandByPoint(_max);
				} else {
					_box$2.expandByPoint(_boxMorphTargets.min);
					_box$2.expandByPoint(_boxMorphTargets.max);
				}
			}
			_box$2.getCenter(center);
			let maxRadiusSq = 0;
			for (let i = 0, il = position.count; i < il; i++) {
				_vector$9.fromBufferAttribute(position, i);
				maxRadiusSq = Math.max(maxRadiusSq, center.distanceToSquared(_vector$9));
			}
			if (morphAttributesPosition) for (let i = 0, il = morphAttributesPosition.length; i < il; i++) {
				const morphAttribute = morphAttributesPosition[i];
				const morphTargetsRelative = this.morphTargetsRelative;
				for (let j = 0, jl = morphAttribute.count; j < jl; j++) {
					_vector$9.fromBufferAttribute(morphAttribute, j);
					if (morphTargetsRelative) {
						_offset.fromBufferAttribute(position, j);
						_vector$9.add(_offset);
					}
					maxRadiusSq = Math.max(maxRadiusSq, center.distanceToSquared(_vector$9));
				}
			}
			this.boundingSphere.radius = Math.sqrt(maxRadiusSq);
			if (isNaN(this.boundingSphere.radius)) error("BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The \"position\" attribute is likely to have NaN values.", this);
		}
	}
	/**
	* Calculates and adds a tangent attribute to this geometry.
	*
	* The computation is only supported for indexed geometries and if position, normal, and uv attributes
	* are defined. When using a tangent space normal map, prefer the MikkTSpace algorithm provided by
	* {@link module:BufferGeometryUtils~computeMikkTSpaceTangents | BufferGeometryUtils.computeMikkTSpaceTangents()} instead.
	*/
	computeTangents() {
		const index = this.index;
		const attributes = this.attributes;
		if (index === null || attributes.position === void 0 || attributes.normal === void 0 || attributes.uv === void 0) {
			error("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
			return;
		}
		const positionAttribute = attributes.position;
		const normalAttribute = attributes.normal;
		const uvAttribute = attributes.uv;
		let tangentAttribute = this.getAttribute("tangent");
		if (tangentAttribute === void 0 || tangentAttribute.count !== positionAttribute.count) {
			tangentAttribute = new BufferAttribute(new Float32Array(4 * positionAttribute.count), 4);
			this.setAttribute("tangent", tangentAttribute);
		}
		const tan1 = [], tan2 = [];
		const used = new Uint8Array(positionAttribute.count);
		for (let i = 0; i < positionAttribute.count; i++) {
			tan1[i] = new Vector3();
			tan2[i] = new Vector3();
		}
		const vA = new Vector3(), vB = new Vector3(), vC = new Vector3(), uvA = new Vector2(), uvB = new Vector2(), uvC = new Vector2(), sdir = new Vector3(), tdir = new Vector3();
		function handleTriangle(a, b, c) {
			used[a] = used[b] = used[c] = 1;
			vA.fromBufferAttribute(positionAttribute, a);
			vB.fromBufferAttribute(positionAttribute, b);
			vC.fromBufferAttribute(positionAttribute, c);
			uvA.fromBufferAttribute(uvAttribute, a);
			uvB.fromBufferAttribute(uvAttribute, b);
			uvC.fromBufferAttribute(uvAttribute, c);
			vB.sub(vA);
			vC.sub(vA);
			uvB.sub(uvA);
			uvC.sub(uvA);
			const r = 1 / (uvB.x * uvC.y - uvC.x * uvB.y);
			if (!isFinite(r)) return;
			sdir.copy(vB).multiplyScalar(uvC.y).addScaledVector(vC, -uvB.y).multiplyScalar(r);
			tdir.copy(vC).multiplyScalar(uvB.x).addScaledVector(vB, -uvC.x).multiplyScalar(r);
			tan1[a].add(sdir);
			tan1[b].add(sdir);
			tan1[c].add(sdir);
			tan2[a].add(tdir);
			tan2[b].add(tdir);
			tan2[c].add(tdir);
		}
		let groups = this.groups;
		if (groups.length === 0) groups = [{
			start: 0,
			count: index.count
		}];
		for (let i = 0, il = groups.length; i < il; ++i) {
			const group = groups[i];
			const start = group.start;
			const count = group.count;
			for (let j = start, jl = Math.min(index.count, start + count); j < jl; j += 3) handleTriangle(index.getX(j + 0), index.getX(j + 1), index.getX(j + 2));
		}
		const tmp = new Vector3(), tmp2 = new Vector3();
		const n = new Vector3(), n2 = new Vector3();
		function handleVertex(v) {
			n.fromBufferAttribute(normalAttribute, v);
			n2.copy(n);
			const t = tan1[v];
			tmp.copy(t);
			tmp.sub(n.multiplyScalar(n.dot(t))).normalize();
			if (tmp.lengthSq() === 0) {
				if (Math.abs(n2.x) < .9) tmp.set(1, 0, 0);
				else tmp.set(0, 1, 0);
				tmp.crossVectors(n2, tmp).normalize();
			}
			tmp2.crossVectors(n2, t);
			const w = tmp2.dot(tan2[v]) < 0 ? -1 : 1;
			tangentAttribute.setXYZW(v, tmp.x, tmp.y, tmp.z, w);
		}
		for (let i = 0, il = positionAttribute.count; i < il; ++i) if (used[i]) handleVertex(i);
		this._transformed = true;
	}
	/**
	* Computes vertex normals for the given vertex data. For indexed geometries, the method sets
	* each vertex normal to be the average of the face normals of the faces that share that vertex.
	* For non-indexed geometries, vertices are not shared, and the method sets each vertex normal
	* to be the same as the face normal.
	*/
	computeVertexNormals() {
		const index = this.index;
		const positionAttribute = this.getAttribute("position");
		if (positionAttribute !== void 0) {
			let normalAttribute = this.getAttribute("normal");
			if (normalAttribute === void 0 || normalAttribute.count !== positionAttribute.count) {
				normalAttribute = new BufferAttribute(new Float32Array(positionAttribute.count * 3), 3);
				this.setAttribute("normal", normalAttribute);
			} else for (let i = 0, il = normalAttribute.count; i < il; i++) normalAttribute.setXYZ(i, 0, 0, 0);
			const pA = new Vector3(), pB = new Vector3(), pC = new Vector3();
			const nA = new Vector3(), nB = new Vector3(), nC = new Vector3();
			const cb = new Vector3(), ab = new Vector3();
			if (index) for (let i = 0, il = index.count; i < il; i += 3) {
				const vA = index.getX(i + 0);
				const vB = index.getX(i + 1);
				const vC = index.getX(i + 2);
				pA.fromBufferAttribute(positionAttribute, vA);
				pB.fromBufferAttribute(positionAttribute, vB);
				pC.fromBufferAttribute(positionAttribute, vC);
				cb.subVectors(pC, pB);
				ab.subVectors(pA, pB);
				cb.cross(ab);
				nA.fromBufferAttribute(normalAttribute, vA);
				nB.fromBufferAttribute(normalAttribute, vB);
				nC.fromBufferAttribute(normalAttribute, vC);
				nA.add(cb);
				nB.add(cb);
				nC.add(cb);
				normalAttribute.setXYZ(vA, nA.x, nA.y, nA.z);
				normalAttribute.setXYZ(vB, nB.x, nB.y, nB.z);
				normalAttribute.setXYZ(vC, nC.x, nC.y, nC.z);
			}
			else for (let i = 0, il = positionAttribute.count; i < il; i += 3) {
				pA.fromBufferAttribute(positionAttribute, i + 0);
				pB.fromBufferAttribute(positionAttribute, i + 1);
				pC.fromBufferAttribute(positionAttribute, i + 2);
				cb.subVectors(pC, pB);
				ab.subVectors(pA, pB);
				cb.cross(ab);
				normalAttribute.setXYZ(i + 0, cb.x, cb.y, cb.z);
				normalAttribute.setXYZ(i + 1, cb.x, cb.y, cb.z);
				normalAttribute.setXYZ(i + 2, cb.x, cb.y, cb.z);
			}
			this.normalizeNormals();
			normalAttribute.needsUpdate = true;
		}
	}
	/**
	* Ensures every normal vector in a geometry will have a magnitude of `1`. This will
	* correct lighting on the geometry surfaces.
	*/
	normalizeNormals() {
		const normals = this.attributes.normal;
		for (let i = 0, il = normals.count; i < il; i++) {
			_vector$9.fromBufferAttribute(normals, i);
			_vector$9.normalize();
			normals.setXYZ(i, _vector$9.x, _vector$9.y, _vector$9.z);
		}
	}
	/**
	* Return a new non-index version of this indexed geometry. If the geometry
	* is already non-indexed, the method is a NOOP and returns this instance.
	*
	* @return {BufferGeometry} The non-indexed version of this indexed geometry.
	*/
	toNonIndexed() {
		function convertBufferAttribute(attribute, indices) {
			const array = attribute.array;
			const itemSize = attribute.itemSize;
			const normalized = attribute.normalized;
			const array2 = new array.constructor(indices.length * itemSize);
			let index = 0, index2 = 0;
			for (let i = 0, l = indices.length; i < l; i++) {
				if (attribute.isInterleavedBufferAttribute) index = indices[i] * attribute.data.stride + attribute.offset;
				else index = indices[i] * itemSize;
				for (let j = 0; j < itemSize; j++) array2[index2++] = array[index++];
			}
			return new BufferAttribute(array2, itemSize, normalized);
		}
		if (this.index === null) {
			warn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.");
			return this;
		}
		const geometry2 = new BufferGeometry();
		const indices = this.index.array;
		const attributes = this.attributes;
		for (const name in attributes) {
			const newAttribute = convertBufferAttribute(attributes[name], indices);
			geometry2.setAttribute(name, newAttribute);
		}
		const morphAttributes = this.morphAttributes;
		for (const name in morphAttributes) {
			const morphArray = [];
			const morphAttribute = morphAttributes[name];
			for (let i = 0, il = morphAttribute.length; i < il; i++) {
				const newAttribute = convertBufferAttribute(morphAttribute[i], indices);
				morphArray.push(newAttribute);
			}
			geometry2.morphAttributes[name] = morphArray;
		}
		geometry2.morphTargetsRelative = this.morphTargetsRelative;
		const groups = this.groups;
		for (let i = 0, l = groups.length; i < l; i++) {
			const group = groups[i];
			geometry2.addGroup(group.start, group.count, group.materialIndex);
		}
		return geometry2;
	}
	/**
	* Serializes the geometry into JSON.
	*
	* @return {Object} A JSON object representing the serialized geometry.
	*/
	toJSON() {
		const data = { metadata: {
			version: 4.7,
			type: "BufferGeometry",
			generator: "BufferGeometry.toJSON"
		} };
		data.uuid = this.uuid;
		data.type = this.parameters !== void 0 && this._transformed === true ? "BufferGeometry" : this.type;
		data.name = this.name;
		if (Object.keys(this.userData).length > 0) data.userData = this.userData;
		if (this.parameters !== void 0 && this._transformed !== true) {
			const parameters = this.parameters;
			for (const key in parameters) if (parameters[key] !== void 0) data[key] = parameters[key];
			return data;
		}
		data.data = { attributes: {} };
		const index = this.index;
		if (index !== null) data.data.index = {
			type: index.array.constructor.name,
			array: Array.prototype.slice.call(index.array)
		};
		const attributes = this.attributes;
		for (const key in attributes) {
			const attribute = attributes[key];
			data.data.attributes[key] = attribute.toJSON(data.data);
		}
		const morphAttributes = {};
		let hasMorphAttributes = false;
		for (const key in this.morphAttributes) {
			const attributeArray = this.morphAttributes[key];
			const array = [];
			for (let i = 0, il = attributeArray.length; i < il; i++) {
				const attribute = attributeArray[i];
				array.push(attribute.toJSON(data.data));
			}
			if (array.length > 0) {
				morphAttributes[key] = array;
				hasMorphAttributes = true;
			}
		}
		if (hasMorphAttributes) {
			data.data.morphAttributes = morphAttributes;
			data.data.morphTargetsRelative = this.morphTargetsRelative;
		}
		const groups = this.groups;
		if (groups.length > 0) data.data.groups = JSON.parse(JSON.stringify(groups));
		const boundingSphere = this.boundingSphere;
		if (boundingSphere !== null) data.data.boundingSphere = boundingSphere.toJSON();
		return data;
	}
	/**
	* Returns a new geometry with copied values from this instance.
	*
	* @return {BufferGeometry} A clone of this instance.
	*/
	clone() {
		return new this.constructor().copy(this);
	}
	/**
	* Copies the values of the given geometry to this instance.
	*
	* @param {BufferGeometry} source - The geometry to copy.
	* @return {BufferGeometry} A reference to this instance.
	*/
	copy(source) {
		this.index = null;
		this.attributes = {};
		this.morphAttributes = {};
		this.groups = [];
		this.boundingBox = null;
		this.boundingSphere = null;
		const data = {};
		this.name = source.name;
		const index = source.index;
		if (index !== null) this.setIndex(index.clone());
		const attributes = source.attributes;
		for (const name in attributes) {
			const attribute = attributes[name];
			this.setAttribute(name, attribute.clone(data));
		}
		const morphAttributes = source.morphAttributes;
		for (const name in morphAttributes) {
			const array = [];
			const morphAttribute = morphAttributes[name];
			for (let i = 0, l = morphAttribute.length; i < l; i++) array.push(morphAttribute[i].clone(data));
			this.morphAttributes[name] = array;
		}
		this.morphTargetsRelative = source.morphTargetsRelative;
		const groups = source.groups;
		for (let i = 0, l = groups.length; i < l; i++) {
			const group = groups[i];
			this.addGroup(group.start, group.count, group.materialIndex);
		}
		const boundingBox = source.boundingBox;
		if (boundingBox !== null) this.boundingBox = boundingBox.clone();
		const boundingSphere = source.boundingSphere;
		if (boundingSphere !== null) this.boundingSphere = boundingSphere.clone();
		this.drawRange.start = source.drawRange.start;
		this.drawRange.count = source.drawRange.count;
		this.userData = source.userData;
		this._transformed = source._transformed;
		return this;
	}
	/**
	* Frees the GPU-related resources allocated by this instance. Call this
	* method whenever this instance is no longer used in your app.
	*
	* @fires BufferGeometry#dispose
	*/
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
};
function earcut(data, holeIndices, dim = 2) {
	const hasHoles = holeIndices && holeIndices.length;
	const outerLen = hasHoles ? holeIndices[0] * dim : data.length;
	let outerNode = linkedList(data, 0, outerLen, dim, true);
	const triangles = [];
	if (!outerNode || outerNode.next === outerNode.prev) return triangles;
	let minX, minY, invSize;
	if (hasHoles) outerNode = eliminateHoles(data, holeIndices, outerNode, dim);
	if (data.length > 80 * dim) {
		minX = data[0];
		minY = data[1];
		let maxX = minX;
		let maxY = minY;
		for (let i = dim; i < outerLen; i += dim) {
			const x = data[i];
			const y = data[i + 1];
			if (x < minX) minX = x;
			if (y < minY) minY = y;
			if (x > maxX) maxX = x;
			if (y > maxY) maxY = y;
		}
		invSize = Math.max(maxX - minX, maxY - minY);
		invSize = invSize !== 0 ? 32767 / invSize : 0;
	}
	earcutLinked(outerNode, triangles, dim, minX, minY, invSize, 0);
	return triangles;
}
function linkedList(data, start, end, dim, clockwise) {
	let last;
	if (clockwise === signedArea(data, start, end, dim) > 0) for (let i = start; i < end; i += dim) last = insertNode(i / dim | 0, data[i], data[i + 1], last);
	else for (let i = end - dim; i >= start; i -= dim) last = insertNode(i / dim | 0, data[i], data[i + 1], last);
	if (last && equals(last, last.next)) {
		removeNode(last);
		last = last.next;
	}
	return last;
}
function filterPoints(start, end) {
	if (!start) return start;
	if (!end) end = start;
	let p = start, again;
	do {
		again = false;
		if (!p.steiner && (equals(p, p.next) || area$1(p.prev, p, p.next) === 0)) {
			removeNode(p);
			p = end = p.prev;
			if (p === p.next) break;
			again = true;
		} else p = p.next;
	} while (again || p !== end);
	return end;
}
function earcutLinked(ear, triangles, dim, minX, minY, invSize, pass) {
	if (!ear) return;
	if (!pass && invSize) indexCurve(ear, minX, minY, invSize);
	let stop = ear;
	while (ear.prev !== ear.next) {
		const prev = ear.prev;
		const next = ear.next;
		if (invSize ? isEarHashed(ear, minX, minY, invSize) : isEar(ear)) {
			triangles.push(prev.i, ear.i, next.i);
			removeNode(ear);
			ear = next.next;
			stop = next.next;
			continue;
		}
		ear = next;
		if (ear === stop) {
			if (!pass) earcutLinked(filterPoints(ear), triangles, dim, minX, minY, invSize, 1);
			else if (pass === 1) {
				ear = cureLocalIntersections(filterPoints(ear), triangles);
				earcutLinked(ear, triangles, dim, minX, minY, invSize, 2);
			} else if (pass === 2) splitEarcut(ear, triangles, dim, minX, minY, invSize);
			break;
		}
	}
}
function isEar(ear) {
	const a = ear.prev, b = ear, c = ear.next;
	if (area$1(a, b, c) >= 0) return false;
	const ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;
	const x0 = Math.min(ax, bx, cx), y0 = Math.min(ay, by, cy), x1 = Math.max(ax, bx, cx), y1 = Math.max(ay, by, cy);
	let p = c.next;
	while (p !== a) {
		if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, p.x, p.y) && area$1(p.prev, p, p.next) >= 0) return false;
		p = p.next;
	}
	return true;
}
function isEarHashed(ear, minX, minY, invSize) {
	const a = ear.prev, b = ear, c = ear.next;
	if (area$1(a, b, c) >= 0) return false;
	const ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;
	const x0 = Math.min(ax, bx, cx), y0 = Math.min(ay, by, cy), x1 = Math.max(ax, bx, cx), y1 = Math.max(ay, by, cy);
	const minZ = zOrder(x0, y0, minX, minY, invSize), maxZ = zOrder(x1, y1, minX, minY, invSize);
	let p = ear.prevZ, n = ear.nextZ;
	while (p && p.z >= minZ && n && n.z <= maxZ) {
		if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c && pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, p.x, p.y) && area$1(p.prev, p, p.next) >= 0) return false;
		p = p.prevZ;
		if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c && pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, n.x, n.y) && area$1(n.prev, n, n.next) >= 0) return false;
		n = n.nextZ;
	}
	while (p && p.z >= minZ) {
		if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c && pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, p.x, p.y) && area$1(p.prev, p, p.next) >= 0) return false;
		p = p.prevZ;
	}
	while (n && n.z <= maxZ) {
		if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c && pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, n.x, n.y) && area$1(n.prev, n, n.next) >= 0) return false;
		n = n.nextZ;
	}
	return true;
}
function cureLocalIntersections(start, triangles) {
	let p = start;
	do {
		const a = p.prev, b = p.next.next;
		if (!equals(a, b) && intersects(a, p, p.next, b) && locallyInside(a, b) && locallyInside(b, a)) {
			triangles.push(a.i, p.i, b.i);
			removeNode(p);
			removeNode(p.next);
			p = start = b;
		}
		p = p.next;
	} while (p !== start);
	return filterPoints(p);
}
function splitEarcut(start, triangles, dim, minX, minY, invSize) {
	let a = start;
	do {
		let b = a.next.next;
		while (b !== a.prev) {
			if (a.i !== b.i && isValidDiagonal(a, b)) {
				let c = splitPolygon(a, b);
				a = filterPoints(a, a.next);
				c = filterPoints(c, c.next);
				earcutLinked(a, triangles, dim, minX, minY, invSize, 0);
				earcutLinked(c, triangles, dim, minX, minY, invSize, 0);
				return;
			}
			b = b.next;
		}
		a = a.next;
	} while (a !== start);
}
function eliminateHoles(data, holeIndices, outerNode, dim) {
	const queue = [];
	for (let i = 0, len = holeIndices.length; i < len; i++) {
		const list = linkedList(data, holeIndices[i] * dim, i < len - 1 ? holeIndices[i + 1] * dim : data.length, dim, false);
		if (list === list.next) list.steiner = true;
		queue.push(getLeftmost(list));
	}
	queue.sort(compareXYSlope);
	for (let i = 0; i < queue.length; i++) outerNode = eliminateHole(queue[i], outerNode);
	return outerNode;
}
function compareXYSlope(a, b) {
	let result = a.x - b.x;
	if (result === 0) {
		result = a.y - b.y;
		if (result === 0) result = (a.next.y - a.y) / (a.next.x - a.x) - (b.next.y - b.y) / (b.next.x - b.x);
	}
	return result;
}
function eliminateHole(hole, outerNode) {
	const bridge = findHoleBridge(hole, outerNode);
	if (!bridge) return outerNode;
	const bridgeReverse = splitPolygon(bridge, hole);
	filterPoints(bridgeReverse, bridgeReverse.next);
	return filterPoints(bridge, bridge.next);
}
function findHoleBridge(hole, outerNode) {
	let p = outerNode;
	const hx = hole.x;
	const hy = hole.y;
	let qx = -1e400;
	let m;
	if (equals(hole, p)) return p;
	do {
		if (equals(hole, p.next)) return p.next;
		else if (hy <= p.y && hy >= p.next.y && p.next.y !== p.y) {
			const x = p.x + (hy - p.y) * (p.next.x - p.x) / (p.next.y - p.y);
			if (x <= hx && x > qx) {
				qx = x;
				m = p.x < p.next.x ? p : p.next;
				if (x === hx) return m;
			}
		}
		p = p.next;
	} while (p !== outerNode);
	if (!m) return null;
	const stop = m;
	const mx = m.x;
	const my = m.y;
	let tanMin = 1e400;
	p = m;
	do {
		if (hx >= p.x && p.x >= mx && hx !== p.x && pointInTriangle(hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y)) {
			const tan = Math.abs(hy - p.y) / (hx - p.x);
			if (locallyInside(p, hole) && (tan < tanMin || tan === tanMin && (p.x > m.x || p.x === m.x && sectorContainsSector(m, p)))) {
				m = p;
				tanMin = tan;
			}
		}
		p = p.next;
	} while (p !== stop);
	return m;
}
function sectorContainsSector(m, p) {
	return area$1(m.prev, m, p.prev) < 0 && area$1(p.next, m, m.next) < 0;
}
function indexCurve(start, minX, minY, invSize) {
	let p = start;
	do {
		if (p.z === 0) p.z = zOrder(p.x, p.y, minX, minY, invSize);
		p.prevZ = p.prev;
		p.nextZ = p.next;
		p = p.next;
	} while (p !== start);
	p.prevZ.nextZ = null;
	p.prevZ = null;
	sortLinked(p);
}
function sortLinked(list) {
	let numMerges;
	let inSize = 1;
	do {
		let p = list;
		let e;
		list = null;
		let tail = null;
		numMerges = 0;
		while (p) {
			numMerges++;
			let q = p;
			let pSize = 0;
			for (let i = 0; i < inSize; i++) {
				pSize++;
				q = q.nextZ;
				if (!q) break;
			}
			let qSize = inSize;
			while (pSize > 0 || qSize > 0 && q) {
				if (pSize !== 0 && (qSize === 0 || !q || p.z <= q.z)) {
					e = p;
					p = p.nextZ;
					pSize--;
				} else {
					e = q;
					q = q.nextZ;
					qSize--;
				}
				if (tail) tail.nextZ = e;
				else list = e;
				e.prevZ = tail;
				tail = e;
			}
			p = q;
		}
		tail.nextZ = null;
		inSize *= 2;
	} while (numMerges > 1);
	return list;
}
function zOrder(x, y, minX, minY, invSize) {
	x = (x - minX) * invSize | 0;
	y = (y - minY) * invSize | 0;
	x = (x | x << 8) & 0xff00ff;
	x = (x | x << 4) & 0xf0f0f0f;
	x = (x | x << 2) & 858993459;
	x = (x | x << 1) & 0x55555555;
	y = (y | y << 8) & 0xff00ff;
	y = (y | y << 4) & 0xf0f0f0f;
	y = (y | y << 2) & 858993459;
	y = (y | y << 1) & 0x55555555;
	return x | y << 1;
}
function getLeftmost(start) {
	let p = start, leftmost = start;
	do {
		if (p.x < leftmost.x || p.x === leftmost.x && p.y < leftmost.y) leftmost = p;
		p = p.next;
	} while (p !== start);
	return leftmost;
}
function pointInTriangle(ax, ay, bx, by, cx, cy, px, py) {
	return (cx - px) * (ay - py) >= (ax - px) * (cy - py) && (ax - px) * (by - py) >= (bx - px) * (ay - py) && (bx - px) * (cy - py) >= (cx - px) * (by - py);
}
function pointInTriangleExceptFirst(ax, ay, bx, by, cx, cy, px, py) {
	return !(ax === px && ay === py) && pointInTriangle(ax, ay, bx, by, cx, cy, px, py);
}
function isValidDiagonal(a, b) {
	return a.next.i !== b.i && a.prev.i !== b.i && !intersectsPolygon(a, b) && (locallyInside(a, b) && locallyInside(b, a) && middleInside(a, b) && (area$1(a.prev, a, b.prev) || area$1(a, b.prev, b)) || equals(a, b) && area$1(a.prev, a, a.next) > 0 && area$1(b.prev, b, b.next) > 0);
}
function area$1(p, q, r) {
	return (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
}
function equals(p1, p2) {
	return p1.x === p2.x && p1.y === p2.y;
}
function intersects(p1, q1, p2, q2) {
	const o1 = sign(area$1(p1, q1, p2));
	const o2 = sign(area$1(p1, q1, q2));
	const o3 = sign(area$1(p2, q2, p1));
	const o4 = sign(area$1(p2, q2, q1));
	if (o1 !== o2 && o3 !== o4) return true;
	if (o1 === 0 && onSegment(p1, p2, q1)) return true;
	if (o2 === 0 && onSegment(p1, q2, q1)) return true;
	if (o3 === 0 && onSegment(p2, p1, q2)) return true;
	if (o4 === 0 && onSegment(p2, q1, q2)) return true;
	return false;
}
function onSegment(p, q, r) {
	return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) && q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y);
}
function sign(num) {
	return num > 0 ? 1 : num < 0 ? -1 : 0;
}
function intersectsPolygon(a, b) {
	let p = a;
	do {
		if (p.i !== a.i && p.next.i !== a.i && p.i !== b.i && p.next.i !== b.i && intersects(p, p.next, a, b)) return true;
		p = p.next;
	} while (p !== a);
	return false;
}
function locallyInside(a, b) {
	return area$1(a.prev, a, a.next) < 0 ? area$1(a, b, a.next) >= 0 && area$1(a, a.prev, b) >= 0 : area$1(a, b, a.prev) < 0 || area$1(a, a.next, b) < 0;
}
function middleInside(a, b) {
	let p = a;
	let inside = false;
	const px = (a.x + b.x) / 2;
	const py = (a.y + b.y) / 2;
	do {
		if (p.y > py !== p.next.y > py && p.next.y !== p.y && px < (p.next.x - p.x) * (py - p.y) / (p.next.y - p.y) + p.x) inside = !inside;
		p = p.next;
	} while (p !== a);
	return inside;
}
function splitPolygon(a, b) {
	const a2 = createNode(a.i, a.x, a.y), b2 = createNode(b.i, b.x, b.y), an = a.next, bp = b.prev;
	a.next = b;
	b.prev = a;
	a2.next = an;
	an.prev = a2;
	b2.next = a2;
	a2.prev = b2;
	bp.next = b2;
	b2.prev = bp;
	return b2;
}
function insertNode(i, x, y, last) {
	const p = createNode(i, x, y);
	if (!last) {
		p.prev = p;
		p.next = p;
	} else {
		p.next = last.next;
		p.prev = last;
		last.next.prev = p;
		last.next = p;
	}
	return p;
}
function removeNode(p) {
	p.next.prev = p.prev;
	p.prev.next = p.next;
	if (p.prevZ) p.prevZ.nextZ = p.nextZ;
	if (p.nextZ) p.nextZ.prevZ = p.prevZ;
}
function createNode(i, x, y) {
	return {
		i,
		x,
		y,
		prev: null,
		next: null,
		z: 0,
		prevZ: null,
		nextZ: null,
		steiner: false
	};
}
function signedArea(data, start, end, dim) {
	let sum = 0;
	for (let i = start, j = end - dim; i < end; i += dim) {
		sum += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
		j = i;
	}
	return sum;
}
/**
* An implementation of the earcut polygon triangulation algorithm.
* The code is a port of [mapbox/earcut](https://github.com/mapbox/earcut).
*
* @see https://github.com/mapbox/earcut
*/
var Earcut = class {
	/**
	* Triangulates the given shape definition by returning an array of triangles.
	*
	* @param {Array<number>} data - An array with 2D points.
	* @param {Array<number>} holeIndices - An array with indices defining holes.
	* @param {number} [dim=2] - The number of coordinates per vertex in the input array.
	* @return {Array<number>} An array representing the triangulated faces. Each face is defined by three consecutive numbers
	* representing vertex indices.
	*/
	static triangulate(data, holeIndices, dim = 2) {
		return earcut(data, holeIndices, dim);
	}
};
/**
* A class containing utility functions for shapes.
*
* @hideconstructor
*/
var ShapeUtils = class ShapeUtils {
	/**
	* Calculate the signed area of a ( 2D ) contour polygon. The result is
	* negative for a clockwise winding order.
	*
	* @param {Array<Vector2>} contour - An array of 2D points.
	* @return {number} The signed area.
	*/
	static area(contour) {
		const n = contour.length;
		let a = 0;
		for (let p = n - 1, q = 0; q < n; p = q++) a += contour[p].x * contour[q].y - contour[q].x * contour[p].y;
		return a * .5;
	}
	/**
	* Returns `true` if the given contour uses a clockwise winding order.
	*
	* @param {Array<Vector2>} pts - An array of 2D points defining a polygon.
	* @return {boolean} Whether the given contour uses a clockwise winding order or not.
	*/
	static isClockWise(pts) {
		return ShapeUtils.area(pts) < 0;
	}
	/**
	* Triangulates the given shape definition.
	*
	* @param {Array<Vector2>} contour - An array of 2D points defining the contour.
	* @param {Array<Array<Vector2>>} holes - An array that holds arrays of 2D points defining the holes.
	* @return {Array<Array<number>>} An array that holds for each face definition an array with three indices.
	*/
	static triangulateShape(contour, holes) {
		const vertices = [];
		const holeIndices = [];
		const faces = [];
		removeDupEndPts(contour);
		addContour(vertices, contour);
		let holeIndex = contour.length;
		holes.forEach(removeDupEndPts);
		for (let i = 0; i < holes.length; i++) {
			holeIndices.push(holeIndex);
			holeIndex += holes[i].length;
			addContour(vertices, holes[i]);
		}
		const triangles = Earcut.triangulate(vertices, holeIndices);
		for (let i = 0; i < triangles.length; i += 3) faces.push(triangles.slice(i, i + 3));
		return faces;
	}
};
function removeDupEndPts(points) {
	const l = points.length;
	if (l > 2 && points[l - 1].equals(points[0])) points.pop();
}
function addContour(vertices, contour) {
	for (let i = 0; i < contour.length; i++) {
		vertices.push(contour[i].x);
		vertices.push(contour[i].y);
	}
}
/**
* Converts an array to a specific type.
*
* @param {TypedArray|Array} array - The array to convert.
* @param {TypedArray.constructor} type - The constructor of a typed array that defines the new type.
* @return {TypedArray} The converted array.
*/
function convertArray(array, type) {
	if (!array || array.constructor === type) return array;
	if (typeof type.BYTES_PER_ELEMENT === "number") return new type(array);
	return Array.prototype.slice.call(array);
}
/**
* Returns `true` if the given keyframe track settings hold Bezier tangent data.
*
* @param {?Object} settings - The settings of a keyframe track.
* @return {boolean} Whether both tangent arrays are defined or not.
*/
function hasTangents(settings) {
	return settings !== void 0 && settings.inTangents !== void 0 && settings.outTangents !== void 0;
}
/**
* Abstract base class of interpolants over parametric samples.
*
* The parameter domain is one dimensional, typically the time or a path
* along a curve defined by the data.
*
* The sample values can have any dimensionality and derived classes may
* apply special interpretations to the data.
*
* This class provides the interval seek in a Template Method, deferring
* the actual interpolation to derived classes.
*
* Time complexity is O(1) for linear access crossing at most two points
* and O(log N) for random access, where N is the number of positions.
*
* References: {@link http://www.oodesign.com/template-method-pattern.html}
*
* @abstract
*/
var Interpolant = class {
	/**
	* Constructs a new interpolant.
	*
	* @param {TypedArray} parameterPositions - The ascending parameter positions of the samples, e.g. keyframe times.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		/**
		* The parameter positions.
		*
		* @type {TypedArray}
		*/
		this.parameterPositions = parameterPositions;
		/**
		* A cache index.
		*
		* @private
		* @type {number}
		* @default 0
		*/
		this._cachedIndex = 0;
		/**
		* The result buffer.
		*
		* @type {TypedArray}
		*/
		this.resultBuffer = resultBuffer !== void 0 ? resultBuffer : new sampleValues.constructor(sampleSize);
		/**
		* The sample values.
		*
		* @type {TypedArray}
		*/
		this.sampleValues = sampleValues;
		/**
		* The value size.
		*
		* @type {number}
		*/
		this.valueSize = sampleSize;
		/**
		* The interpolation settings.
		*
		* @type {?Object}
		* @default null
		*/
		this.settings = null;
		/**
		* The default settings object.
		*
		* @type {Object}
		*/
		this.DefaultSettings_ = {};
	}
	/**
	* Evaluate the interpolant at position `t`.
	*
	* @param {number} t - The parameter position (e.g. time) at which to evaluate.
	* @return {TypedArray} The result buffer.
	*/
	evaluate(t) {
		const pp = this.parameterPositions;
		let i1 = this._cachedIndex, t1 = pp[i1], t0 = pp[i1 - 1];
		validate_interval: {
			seek: {
				let right;
				linear_scan: {
					forward_scan: if (!(t < t1)) {
						for (let giveUpAt = i1 + 2;;) {
							if (t1 === void 0) {
								if (t < t0) break forward_scan;
								i1 = pp.length;
								this._cachedIndex = i1;
								return this.copySampleValue_(i1 - 1);
							}
							if (i1 === giveUpAt) break;
							t0 = t1;
							t1 = pp[++i1];
							if (t < t1) break seek;
						}
						right = pp.length;
						break linear_scan;
					}
					if (!(t >= t0)) {
						const t1global = pp[1];
						if (t < t1global) {
							i1 = 2;
							t0 = t1global;
						}
						for (let giveUpAt = i1 - 2;;) {
							if (t0 === void 0) {
								this._cachedIndex = 0;
								return this.copySampleValue_(0);
							}
							if (i1 === giveUpAt) break;
							t1 = t0;
							t0 = pp[--i1 - 1];
							if (t >= t0) break seek;
						}
						right = i1;
						i1 = 0;
						break linear_scan;
					}
					break validate_interval;
				}
				while (i1 < right) {
					const mid = i1 + right >>> 1;
					if (t < pp[mid]) right = mid;
					else i1 = mid + 1;
				}
				t1 = pp[i1];
				t0 = pp[i1 - 1];
				if (t0 === void 0) {
					this._cachedIndex = 0;
					return this.copySampleValue_(0);
				}
				if (t1 === void 0) {
					i1 = pp.length;
					this._cachedIndex = i1;
					return this.copySampleValue_(i1 - 1);
				}
			}
			this._cachedIndex = i1;
			this.intervalChanged_(i1, t0, t1);
		}
		return this.interpolate_(i1, t0, t, t1);
	}
	/**
	* Returns the interpolation settings.
	*
	* @return {Object} The interpolation settings.
	*/
	getSettings_() {
		return this.settings || this.DefaultSettings_;
	}
	/**
	* Copies a sample value to the result buffer.
	*
	* @param {number} index - An index into the sample value buffer.
	* @return {TypedArray} The result buffer.
	*/
	copySampleValue_(index) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset = index * stride;
		for (let i = 0; i !== stride; ++i) result[i] = values[offset + i];
		return result;
	}
	/**
	* Interpolates between the samples at `i1 - 1` and `i1` and writes the result
	* to the result buffer.
	*
	* @abstract
	* @param {number} i1 - An index into the sample value buffer.
	* @param {number} t0 - The previous parameter position.
	* @param {number} t - The current parameter position.
	* @param {number} t1 - The next parameter position.
	* @return {TypedArray} The result buffer.
	*/
	interpolate_() {
		throw new Error("THREE.Interpolant: Call to abstract method.");
	}
	/**
	* Optional method that is executed when the interval has changed.
	*
	* @param {number} i1 - An index into the sample value buffer.
	* @param {number} t0 - The previous parameter position.
	* @param {number} t1 - The next parameter position.
	*/
	intervalChanged_() {}
};
/**
* Fast and simple cubic spline interpolant.
*
* It was derived from a Hermitian construction setting the first derivative
* at each sample position to the linear slope between neighboring positions
* over their parameter interval.
*
* @augments Interpolant
*/
var CubicInterpolant = class extends Interpolant {
	/**
	* Constructs a new cubic interpolant.
	*
	* @param {TypedArray} parameterPositions - The ascending parameter positions of the samples, e.g. keyframe times.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
		this._weightPrev = -0;
		this._offsetPrev = -0;
		this._weightNext = -0;
		this._offsetNext = -0;
		this.DefaultSettings_ = {
			endingStart: ZeroCurvatureEnding,
			endingEnd: ZeroCurvatureEnding
		};
	}
	intervalChanged_(i1, t0, t1) {
		const pp = this.parameterPositions;
		let iPrev = i1 - 2, iNext = i1 + 1, tPrev = pp[iPrev], tNext = pp[iNext];
		if (tPrev === void 0) switch (this.getSettings_().endingStart) {
			case ZeroSlopeEnding:
				iPrev = i1;
				tPrev = 2 * t0 - t1;
				break;
			case WrapAroundEnding:
				iPrev = pp.length - 2;
				tPrev = t0 + pp[iPrev] - pp[iPrev + 1];
				break;
			default:
				iPrev = i1;
				tPrev = t1;
		}
		if (tNext === void 0) switch (this.getSettings_().endingEnd) {
			case ZeroSlopeEnding:
				iNext = i1;
				tNext = 2 * t1 - t0;
				break;
			case WrapAroundEnding:
				iNext = 1;
				tNext = t1 + pp[1] - pp[0];
				break;
			default:
				iNext = i1 - 1;
				tNext = t0;
		}
		const halfDt = (t1 - t0) * .5, stride = this.valueSize;
		this._weightPrev = halfDt / (t0 - tPrev);
		this._weightNext = halfDt / (tNext - t1);
		this._offsetPrev = iPrev * stride;
		this._offsetNext = iNext * stride;
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, o1 = i1 * stride, o0 = o1 - stride, oP = this._offsetPrev, oN = this._offsetNext, wP = this._weightPrev, wN = this._weightNext, p = (t - t0) / (t1 - t0), pp = p * p, ppp = pp * p;
		const sP = -wP * ppp + 2 * wP * pp - wP * p;
		const s0 = (1 + wP) * ppp + (-1.5 - 2 * wP) * pp + (-.5 + wP) * p + 1;
		const s1 = (-1 - wN) * ppp + (1.5 + wN) * pp + .5 * p;
		const sN = wN * ppp - wN * pp;
		for (let i = 0; i !== stride; ++i) result[i] = sP * values[oP + i] + s0 * values[o0 + i] + s1 * values[o1 + i] + sN * values[oN + i];
		return result;
	}
};
/**
* A basic linear interpolant.
*
* @augments Interpolant
*/
var LinearInterpolant = class extends Interpolant {
	/**
	* Constructs a new linear interpolant.
	*
	* @param {TypedArray} parameterPositions - The ascending parameter positions of the samples, e.g. keyframe times.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset1 = i1 * stride, offset0 = offset1 - stride, weight1 = (t - t0) / (t1 - t0), weight0 = 1 - weight1;
		for (let i = 0; i !== stride; ++i) result[i] = values[offset0 + i] * weight0 + values[offset1 + i] * weight1;
		return result;
	}
};
/**
* Interpolant that evaluates to the sample value at the position preceding
* the parameter.
*
* @augments Interpolant
*/
var DiscreteInterpolant = class extends Interpolant {
	/**
	* Constructs a new discrete interpolant.
	*
	* @param {TypedArray} parameterPositions - The ascending parameter positions of the samples, e.g. keyframe times.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1) {
		return this.copySampleValue_(i1 - 1);
	}
};
/**
* A Bezier interpolant using cubic Bezier curves with 2D control points.
*
* This interpolant supports the COLLADA/Maya style of Bezier animation where
* each keyframe has explicit in/out tangent control points specified as
* 2D coordinates (time, value).
*
* Tangent data is read from `inTangents` and `outTangents` on the interpolant
* (populated by `KeyframeTrack.InterpolantFactoryMethodBezier`).
*
* For a track with N keyframes and stride S:
* - Each tangent array has N * S * 2 values
* - Layout: [k0_c0_time, k0_c0_value, k0_c1_time, k0_c1_value, ..., k0_cS_time, k0_cS_value,
*            k1_c0_time, k1_c0_value, ...]
*
* @augments Interpolant
*/
var BezierInterpolant = class extends Interpolant {
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer;
		const values = this.sampleValues;
		const stride = this.valueSize;
		const offset1 = i1 * stride;
		const offset0 = offset1 - stride;
		const inTangents = this.inTangents;
		const outTangents = this.outTangents;
		if (!inTangents || !outTangents) {
			const weight1 = (t - t0) / (t1 - t0);
			const weight0 = 1 - weight1;
			for (let i = 0; i !== stride; ++i) result[i] = values[offset0 + i] * weight0 + values[offset1 + i] * weight1;
			return result;
		}
		const tangentStride = stride * 2;
		const i0 = i1 - 1;
		for (let i = 0; i !== stride; ++i) {
			const v0 = values[offset0 + i];
			const v1 = values[offset1 + i];
			const outTangentOffset = i0 * tangentStride + i * 2;
			const c0x = outTangents[outTangentOffset];
			const c0y = outTangents[outTangentOffset + 1];
			const inTangentOffset = i1 * tangentStride + i * 2;
			const c1x = inTangents[inTangentOffset];
			const c1y = inTangents[inTangentOffset + 1];
			const s = solveBezierParameter(t, t0, c0x, c1x, t1);
			result[i] = cubicBezier(s, v0, c0y, c1y, v1);
		}
		return result;
	}
};
function cubicBezier(s, p0, p1, p2, p3) {
	const k = 1 - s;
	return k * k * k * p0 + 3 * k * k * s * p1 + 3 * k * s * s * p2 + s * s * s * p3;
}
function cubicBezierSlope(s, p0, p1, p2, p3) {
	const k = 1 - s;
	return 3 * k * k * (p1 - p0) + 6 * k * s * (p2 - p1) + 3 * s * s * (p3 - p2);
}
function solveBezierParameter(x, x0, x1, x2, x3) {
	let s = (x - x0) / (x3 - x0);
	for (let i = 0; i < 8; i++) {
		const error = cubicBezier(s, x0, x1, x2, x3) - x;
		if (Math.abs(error) < 1e-10) break;
		const slope = cubicBezierSlope(s, x0, x1, x2, x3);
		if (Math.abs(slope) < 1e-10) break;
		s = Math.max(0, Math.min(1, s - error / slope));
	}
	return s;
}
/**
* Represents a timed sequence of keyframes, which are composed of lists of
* times and related values, and which are used to animate a specific property
* of an object.
*/
var KeyframeTrack = class {
	/**
	* Constructs a new keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number|string|boolean>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		if (name === void 0) throw new Error("THREE.KeyframeTrack: track name is undefined");
		if (times === void 0 || times.length === 0) throw new Error("THREE.KeyframeTrack: no keyframes in track named " + name);
		/**
		* The track's name can refer to morph targets or bones or
		* possibly other values within an animated object. See {@link PropertyBinding#parseTrackName}
		* for the forms of strings that can be parsed for property binding.
		*
		* @type {string}
		*/
		this.name = name;
		/**
		* The keyframe times.
		*
		* @type {Float32Array}
		*/
		this.times = convertArray(times, this.TimeBufferType);
		/**
		* The keyframe values.
		*
		* @type {Float32Array}
		*/
		this.values = convertArray(values, this.ValueBufferType);
		this.setInterpolation(interpolation || this.DefaultInterpolation);
	}
	/**
	* Converts the keyframe track to JSON.
	*
	* @static
	* @param {KeyframeTrack} track - The keyframe track to serialize.
	* @return {Object} The serialized keyframe track as JSON.
	*/
	static toJSON(track) {
		const trackType = track.constructor;
		let json;
		if (trackType.toJSON !== this.toJSON) json = trackType.toJSON(track);
		else {
			json = {
				"name": track.name,
				"times": convertArray(track.times, Array),
				"values": convertArray(track.values, Array)
			};
			const interpolation = track.getInterpolation();
			if (interpolation !== track.DefaultInterpolation) json.interpolation = interpolation;
			if (hasTangents(track.settings)) json.settings = {
				inTangents: convertArray(track.settings.inTangents, Array),
				outTangents: convertArray(track.settings.outTangents, Array)
			};
		}
		json.type = track.ValueTypeName;
		return json;
	}
	/**
	* Factory method for creating a new discrete interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {DiscreteInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodDiscrete(result) {
		return new DiscreteInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new linear interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {LinearInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodLinear(result) {
		return new LinearInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new smooth interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {CubicInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodSmooth(result) {
		return new CubicInterpolant(this.times, this.values, this.getValueSize(), result);
	}
	/**
	* Factory method for creating a new Bezier interpolant.
	*
	* The Bezier interpolant requires tangent data to be set via the `settings` property
	* on the track before creating the interpolant. The settings should contain:
	* - `inTangents`: Float32Array with [time, value] pairs per keyframe per component
	* - `outTangents`: Float32Array with [time, value] pairs per keyframe per component
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {BezierInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodBezier(result) {
		const interpolant = new BezierInterpolant(this.times, this.values, this.getValueSize(), result);
		if (this.settings) {
			interpolant.inTangents = this.settings.inTangents;
			interpolant.outTangents = this.settings.outTangents;
		}
		return interpolant;
	}
	/**
	* Defines the interpolation factor method for this keyframe track.
	*
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} interpolation - The interpolation type.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	setInterpolation(interpolation) {
		let factoryMethod;
		switch (interpolation) {
			case InterpolateDiscrete:
				factoryMethod = this.InterpolantFactoryMethodDiscrete;
				break;
			case InterpolateLinear:
				factoryMethod = this.InterpolantFactoryMethodLinear;
				break;
			case InterpolateSmooth:
				factoryMethod = this.InterpolantFactoryMethodSmooth;
				break;
			case InterpolateBezier: factoryMethod = this.InterpolantFactoryMethodBezier;
		}
		if (factoryMethod === void 0) {
			const message = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
			if (this.createInterpolant === void 0) {
				if (interpolation !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
				else throw new Error(message);
			}
			warn("KeyframeTrack:", message);
			return this;
		}
		this.createInterpolant = factoryMethod;
		return this;
	}
	/**
	* Returns the current interpolation type.
	*
	* @return {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} The interpolation type.
	*/
	getInterpolation() {
		switch (this.createInterpolant) {
			case this.InterpolantFactoryMethodDiscrete: return InterpolateDiscrete;
			case this.InterpolantFactoryMethodLinear: return InterpolateLinear;
			case this.InterpolantFactoryMethodSmooth: return InterpolateSmooth;
			case this.InterpolantFactoryMethodBezier: return InterpolateBezier;
		}
	}
	/**
	* Returns the value size.
	*
	* @return {number} The value size.
	*/
	getValueSize() {
		return this.values.length / this.times.length;
	}
	/**
	* Moves all keyframes either forward or backward in time.
	*
	* @param {number} timeOffset - The offset to move the time values.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	shift(timeOffset) {
		if (timeOffset !== 0) {
			const times = this.times;
			for (let i = 0, n = times.length; i !== n; ++i) times[i] += timeOffset;
			if (hasTangents(this.settings)) {
				shiftTangentTimes(this.settings.inTangents, timeOffset);
				shiftTangentTimes(this.settings.outTangents, timeOffset);
			}
		}
		return this;
	}
	/**
	* Scale all keyframe times by a factor (useful for frame - seconds conversions).
	*
	* @param {number} timeScale - The time scale.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	scale(timeScale) {
		if (timeScale !== 1) {
			const times = this.times;
			for (let i = 0, n = times.length; i !== n; ++i) times[i] *= timeScale;
			if (hasTangents(this.settings)) {
				scaleTangentTimes(this.settings.inTangents, timeScale);
				scaleTangentTimes(this.settings.outTangents, timeScale);
			}
		}
		return this;
	}
	/**
	* Removes keyframes before and after animation without changing any values within the defined time range.
	*
	* Note: The method does not shift around keys to the start of the track time, because for interpolated
	* keys this will change their values
	*
	* @param {number} startTime - The start time.
	* @param {number} endTime - The end time.
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	trim(startTime, endTime) {
		const times = this.times, nKeys = times.length;
		let from = 0, to = nKeys - 1;
		while (from !== nKeys && times[from] < startTime) ++from;
		while (to !== -1 && times[to] > endTime) --to;
		++to;
		if (from !== 0 || to !== nKeys) {
			if (from >= to) {
				to = Math.max(to, 1);
				from = to - 1;
			}
			const stride = this.getValueSize();
			this.times = times.slice(from, to);
			this.values = this.values.slice(from * stride, to * stride);
		}
		return this;
	}
	/**
	* Performs minimal validation on the keyframe track. Returns `true` if the values
	* are valid.
	*
	* @return {boolean} Whether the keyframes are valid or not.
	*/
	validate() {
		let valid = true;
		const valueSize = this.getValueSize();
		if (valueSize - Math.floor(valueSize) !== 0) {
			error("KeyframeTrack: Invalid value size in track.", this);
			valid = false;
		}
		const times = this.times, values = this.values, nKeys = times.length;
		if (nKeys === 0) {
			error("KeyframeTrack: Track is empty.", this);
			valid = false;
		}
		let prevTime = null;
		for (let i = 0; i !== nKeys; i++) {
			const currTime = times[i];
			if (typeof currTime === "number" && isNaN(currTime)) {
				error("KeyframeTrack: Time is not a valid number.", this, i, currTime);
				valid = false;
				break;
			}
			if (prevTime !== null && prevTime > currTime) {
				error("KeyframeTrack: Out of order keys.", this, i, currTime, prevTime);
				valid = false;
				break;
			}
			prevTime = currTime;
		}
		if (values !== void 0) {
			if (isTypedArray(values)) for (let i = 0, n = values.length; i !== n; ++i) {
				const value = values[i];
				if (isNaN(value)) {
					error("KeyframeTrack: Value is not a valid number.", this, i, value);
					valid = false;
					break;
				}
			}
		}
		return valid;
	}
	/**
	* Optimizes this keyframe track by removing equivalent sequential keys (which are
	* common in morph target sequences).
	*
	* @return {KeyframeTrack} A reference to this keyframe track.
	*/
	optimize() {
		const times = this.times.slice(), values = this.values.slice(), stride = this.getValueSize(), smoothInterpolation = this.getInterpolation() === InterpolateSmooth, lastIndex = times.length - 1;
		let writeIndex = 1;
		for (let i = 1; i < lastIndex; ++i) {
			let keep = false;
			const time = times[i];
			if (time !== times[i + 1] && (i !== 1 || time !== times[0])) {
				if (!smoothInterpolation) {
					const offset = i * stride, offsetP = offset - stride, offsetN = offset + stride;
					for (let j = 0; j !== stride; ++j) {
						const value = values[offset + j];
						if (value !== values[offsetP + j] || value !== values[offsetN + j]) {
							keep = true;
							break;
						}
					}
				} else keep = true;
			}
			if (keep) {
				if (i !== writeIndex) {
					times[writeIndex] = times[i];
					const readOffset = i * stride, writeOffset = writeIndex * stride;
					for (let j = 0; j !== stride; ++j) values[writeOffset + j] = values[readOffset + j];
				}
				++writeIndex;
			}
		}
		if (lastIndex > 0) {
			times[writeIndex] = times[lastIndex];
			for (let readOffset = lastIndex * stride, writeOffset = writeIndex * stride, j = 0; j !== stride; ++j) values[writeOffset + j] = values[readOffset + j];
			++writeIndex;
		}
		if (writeIndex !== times.length) {
			this.times = times.slice(0, writeIndex);
			this.values = values.slice(0, writeIndex * stride);
		} else {
			this.times = times;
			this.values = values;
		}
		return this;
	}
	/**
	* Returns a new keyframe track with copied values from this instance.
	*
	* @return {KeyframeTrack} A clone of this instance.
	*/
	clone() {
		const times = this.times.slice();
		const values = this.values.slice();
		const track = new this.constructor(this.name, times, values);
		track.createInterpolant = this.createInterpolant;
		if (hasTangents(this.settings)) track.settings = {
			inTangents: this.settings.inTangents.slice(),
			outTangents: this.settings.outTangents.slice()
		};
		return track;
	}
};
function shiftTangentTimes(tangents, timeOffset) {
	for (let i = 0, n = tangents.length; i !== n; i += 2) tangents[i] += timeOffset;
}
function scaleTangentTimes(tangents, timeScale) {
	for (let i = 0, n = tangents.length; i !== n; i += 2) tangents[i] *= timeScale;
}
/**
* The value type name.
*
* @type {string}
* @default ''
*/
KeyframeTrack.prototype.ValueTypeName = "";
/**
* The time buffer type of this keyframe track.
*
* @type {(TypedArray.constructor|Array.constructor)}
* @default Float32Array
*/
KeyframeTrack.prototype.TimeBufferType = Float32Array;
/**
* The value buffer type of this keyframe track.
*
* @type {(TypedArray.constructor|Array.constructor)}
* @default Float32Array
*/
KeyframeTrack.prototype.ValueBufferType = Float32Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)}
* @default InterpolateLinear
*/
KeyframeTrack.prototype.DefaultInterpolation = InterpolateLinear;
/**
* A track for boolean keyframe values.
*
* @augments KeyframeTrack
*/
var BooleanKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new boolean keyframe track.
	*
	* This keyframe track type has no `interpolation` parameter because the
	* interpolation is always discrete.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<boolean>} values - A list of keyframe values.
	*/
	constructor(name, times, values) {
		super(name, times, values);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'bool'
*/
BooleanKeyframeTrack.prototype.ValueTypeName = "bool";
/**
* The value buffer type of this keyframe track.
*
* @type {(TypedArray.constructor|Array.constructor)}
* @default Array
*/
BooleanKeyframeTrack.prototype.ValueBufferType = Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)}
* @default InterpolateDiscrete
*/
BooleanKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for color keyframe values.
*
* @augments KeyframeTrack
*/
var ColorKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new color keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'color'
*/
ColorKeyframeTrack.prototype.ValueTypeName = "color";
/**
* A track for numeric keyframe values.
*
* @augments KeyframeTrack
*/
var NumberKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new number keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'number'
*/
NumberKeyframeTrack.prototype.ValueTypeName = "number";
/**
* Spherical linear unit quaternion interpolant.
*
* @augments Interpolant
*/
var QuaternionLinearInterpolant = class extends Interpolant {
	/**
	* Constructs a new SLERP interpolant.
	*
	* @param {TypedArray} parameterPositions - The ascending parameter positions of the samples, e.g. keyframe times.
	* @param {TypedArray} sampleValues - The sample values.
	* @param {number} sampleSize - The sample size
	* @param {TypedArray} [resultBuffer] - The result buffer.
	*/
	constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
		super(parameterPositions, sampleValues, sampleSize, resultBuffer);
	}
	interpolate_(i1, t0, t, t1) {
		const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, alpha = (t - t0) / (t1 - t0);
		let offset = i1 * stride;
		for (let end = offset + stride; offset !== end; offset += 4) Quaternion.slerpFlat(result, 0, values, offset - stride, values, offset, alpha);
		return result;
	}
};
/**
* A track for Quaternion keyframe values.
*
* @augments KeyframeTrack
*/
var QuaternionKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new Quaternion keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete)} [interpolation] - The interpolation type. `InterpolateSmooth` is not supported for quaternions.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
	/**
	* Overwritten so the method returns Quaternion based interpolant.
	*
	* @static
	* @param {TypedArray} [result] - The result buffer.
	* @return {QuaternionLinearInterpolant} The new interpolant.
	*/
	InterpolantFactoryMethodLinear(result) {
		return new QuaternionLinearInterpolant(this.times, this.values, this.getValueSize(), result);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'quaternion'
*/
QuaternionKeyframeTrack.prototype.ValueTypeName = "quaternion";
QuaternionKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for string keyframe values.
*
* @augments KeyframeTrack
*/
var StringKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new string keyframe track.
	*
	* This keyframe track type has no `interpolation` parameter because the
	* interpolation is always discrete.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<string>} values - A list of keyframe values.
	*/
	constructor(name, times, values) {
		super(name, times, values);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'string'
*/
StringKeyframeTrack.prototype.ValueTypeName = "string";
/**
* The value buffer type of this keyframe track.
*
* @type {(TypedArray.constructor|Array.constructor)}
* @default Array
*/
StringKeyframeTrack.prototype.ValueBufferType = Array;
/**
* The default interpolation type of this keyframe track.
*
* @type {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth)}
* @default InterpolateDiscrete
*/
StringKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
StringKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
StringKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
/**
* A track for vector keyframe values.
*
* @augments KeyframeTrack
*/
var VectorKeyframeTrack = class extends KeyframeTrack {
	/**
	* Constructs a new vector keyframe track.
	*
	* @param {string} name - The keyframe track's name.
	* @param {Array<number>} times - A list of keyframe times.
	* @param {Array<number>} values - A list of keyframe values.
	* @param {(InterpolateLinear|InterpolateDiscrete|InterpolateSmooth|InterpolateBezier)} [interpolation] - The interpolation type.
	*/
	constructor(name, times, values, interpolation) {
		super(name, times, values, interpolation);
	}
};
/**
* The value type name.
*
* @type {string}
* @default 'vector'
*/
VectorKeyframeTrack.prototype.ValueTypeName = "vector";
/**
* Handles and keeps track of loaded and pending data. A default global
* instance of this class is created and used by loaders if not supplied
* manually.
*
* In general that should be sufficient, however there are times when it can
* be useful to have separate loaders - for example if you want to show
* separate loading bars for objects and textures.
*
* ```js
* const manager = new THREE.LoadingManager();
* manager.onLoad = () => console.log( 'Loading complete!' );
*
* const loader1 = new OBJLoader( manager );
* const loader2 = new ColladaLoader( manager );
* ```
*/
var LoadingManager = class {
	/**
	* Constructs a new loading manager.
	*
	* @param {Function} [onLoad] - Executes when all items have been loaded.
	* @param {Function} [onProgress] - Executes when single items have been loaded. Receives `( url, itemsLoaded, itemsTotal )`.
	* @param {Function} [onError] - Executes when an error occurs. Receives the `url` of the item that failed.
	*/
	constructor(onLoad, onProgress, onError) {
		const scope = this;
		let isLoading = false;
		let itemsLoaded = 0;
		let itemsTotal = 0;
		let urlModifier = void 0;
		const handlers = [];
		/**
		* Executes when the first item of a new loading batch starts loading.
		* Receives `( url, itemsLoaded, itemsTotal )`.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onStart = void 0;
		/**
		* Executes when all items have been loaded.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onLoad = onLoad;
		/**
		* Executes when single items have been loaded.
		* Receives `( url, itemsLoaded, itemsTotal )`.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onProgress = onProgress;
		/**
		* Executes when an error occurs. Receives the `url` of the item that failed.
		*
		* @type {Function|undefined}
		* @default undefined
		*/
		this.onError = onError;
		/**
		* Used for aborting ongoing requests in loaders using this manager.
		*
		* @private
		* @type {AbortController | null}
		*/
		this._abortController = null;
		/**
		* This should be called by any loader using the manager when the loader
		* starts loading an item.
		*
		* @param {string} url - The URL to load.
		*/
		this.itemStart = function(url) {
			itemsTotal++;
			if (isLoading === false) {
				if (scope.onStart !== void 0) scope.onStart(url, itemsLoaded, itemsTotal);
			}
			isLoading = true;
		};
		/**
		* This should be called by any loader using the manager when the loader
		* ended loading an item.
		*
		* @param {string} url - The URL of the loaded item.
		*/
		this.itemEnd = function(url) {
			itemsLoaded++;
			if (scope.onProgress !== void 0) scope.onProgress(url, itemsLoaded, itemsTotal);
			if (itemsLoaded === itemsTotal) {
				isLoading = false;
				if (scope.onLoad !== void 0) scope.onLoad();
			}
		};
		/**
		* This should be called by any loader using the manager when the loader
		* encounters an error when loading an item.
		*
		* @param {string} url - The URL of the item that produces an error.
		*/
		this.itemError = function(url) {
			if (scope.onError !== void 0) scope.onError(url);
		};
		/**
		* Given a URL, uses the URL modifier callback (if any) and returns a
		* resolved URL. If no URL modifier is set, returns the original URL.
		*
		* @param {string} url - The URL to load.
		* @return {string} The resolved URL.
		*/
		this.resolveURL = function(url) {
			url = url.normalize("NFC");
			if (urlModifier) return urlModifier(url);
			return url;
		};
		/**
		* If provided, the callback will be passed each resource URL before a
		* request is sent. The callback may return the original URL, or a new URL to
		* override loading behavior. This behavior can be used to load assets from
		* .ZIP files, drag-and-drop APIs, and Data URIs.
		*
		* ```js
		* const blobs = {'fish.gltf': blob1, 'diffuse.png': blob2, 'normal.png': blob3};
		*
		* const manager = new THREE.LoadingManager();
		*
		* // Initialize loading manager with URL callback.
		* const objectURLs = [];
		* manager.setURLModifier( ( url ) => {
		*
		* 	// resources of the glTF asset are requested relative to it, e.g. './diffuse.png'
		* 	const blob = blobs[ url.replace( /^\.\//, '' ) ];
		* 	if ( blob === undefined ) return url;
		*
		* 	url = URL.createObjectURL( blob );
		* 	objectURLs.push( url );
		* 	return url;
		*
		* } );
		*
		* // Load as usual, then revoke the blob URLs.
		* const loader = new GLTFLoader( manager );
		* loader.load( 'fish.gltf', (gltf) => {
		*
		* 	scene.add( gltf.scene );
		* 	objectURLs.forEach( ( url ) => URL.revokeObjectURL( url ) );
		*
		* } );
		* ```
		*
		* @param {function(string):string} transform - URL modifier callback. Called with an URL and must return a resolved URL.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.setURLModifier = function(transform) {
			urlModifier = transform;
			return this;
		};
		/**
		* Registers a loader with the given regular expression. Can be used to
		* define what loader should be used in order to load specific files. A
		* typical use case is to overwrite the default loader for textures.
		*
		* ```js
		* // add handler for TGA textures
		* manager.addHandler( /\.tga$/i, new TGALoader() );
		* ```
		*
		* @param {RegExp} regex - A regular expression.
		* @param {Loader} loader - A loader that should handle matched cases.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.addHandler = function(regex, loader) {
			handlers.push(regex, loader);
			return this;
		};
		/**
		* Removes the loader for the given regular expression.
		*
		* @param {RegExp} regex - The same regular expression instance that was passed to {@link LoadingManager#addHandler}.
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.removeHandler = function(regex) {
			const index = handlers.indexOf(regex);
			if (index !== -1) handlers.splice(index, 2);
			return this;
		};
		/**
		* Can be used to retrieve the registered loader for the given file path.
		*
		* @param {string} file - The file path.
		* @return {?Loader} The registered loader. Returns `null` if no loader was found.
		*/
		this.getHandler = function(file) {
			for (let i = 0, l = handlers.length; i < l; i += 2) {
				const regex = handlers[i];
				const loader = handlers[i + 1];
				if (regex.global) regex.lastIndex = 0;
				if (regex.test(file)) return loader;
			}
			return null;
		};
		/**
		* Can be used to abort ongoing loading requests in loaders using this manager.
		* The abort only works for loaders that observe {@link LoadingManager#abortController}
		* (e.g. {@link FileLoader} and {@link ImageBitmapLoader}) and if `AbortSignal.any()`
		* is supported in the browser.
		*
		* @return {LoadingManager} A reference to this loading manager.
		*/
		this.abort = function() {
			this.abortController.abort();
			this._abortController = null;
			return this;
		};
	}
	/**
	* Used for aborting ongoing requests in loaders using this manager.
	*
	* @type {AbortController}
	*/
	get abortController() {
		if (!this._abortController) this._abortController = new AbortController();
		return this._abortController;
	}
};
/**
* The global default loading manager.
*
* @constant
* @type {LoadingManager}
*/
const DefaultLoadingManager = /*@__PURE__*/ new LoadingManager();
/**
* Abstract base class for loaders.
*
* @abstract
*/
var Loader = class {
	/**
	* Constructs a new loader.
	*
	* @param {LoadingManager} [manager] - The loading manager.
	*/
	constructor(manager) {
		/**
		* The loading manager.
		*
		* @type {LoadingManager}
		* @default DefaultLoadingManager
		*/
		this.manager = manager !== void 0 ? manager : DefaultLoadingManager;
		/**
		* The crossOrigin string to implement CORS for loading the url from a
		* different domain that allows CORS.
		*
		* @type {string}
		* @default 'anonymous'
		*/
		this.crossOrigin = "anonymous";
		/**
		* Whether cross-origin `fetch()` requests include credentials.
		*
		* @type {boolean}
		* @default false
		*/
		this.withCredentials = false;
		/**
		* The base path from which the asset will be loaded.
		*
		* @type {string}
		*/
		this.path = "";
		/**
		* The base path from which additional resources like textures will be loaded.
		*
		* @type {string}
		*/
		this.resourcePath = "";
		/**
		* The [request header](https://developer.mozilla.org/en-US/docs/Glossary/Request_header)
		* used in HTTP request.
		*
		* @type {Object<string, any>}
		*/
		this.requestHeader = {};
		/**
		* The request priority hint. Image loaders use `HTMLImageElement.fetchPriority`.
		*
		* @type {('high'|'low'|'auto')}
		* @default 'auto'
		*/
		this.priority = "auto";
		/**
		* The HTTP cache mode passed to `fetch()`. This does not affect {@link Cache}
		* or loaders using `HTMLImageElement`.
		*
		* @type {('default'|'no-store'|'reload'|'no-cache'|'force-cache')}
		* @default 'default'
		*/
		this.cache = "default";
		if (typeof __THREE_DEVTOOLS__ !== "undefined") __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
	/**
	* This method needs to be implemented by all concrete loaders. It holds the
	* logic for loading assets from the backend.
	*
	* @abstract
	* @param {string} url - The path/URL of the file to be loaded.
	* @param {Function} onLoad - Executed when the loading process has been finished.
	* @param {onProgressCallback} [onProgress] - Executed while the loading is in progress.
	* @param {onErrorCallback} [onError] - Executed when errors occur.
	*/
	load() {}
	/**
	* A async version of {@link Loader#load}.
	*
	* @param {string} url - The path/URL of the file to be loaded.
	* @param {onProgressCallback} [onProgress] - Executed while the loading is in progress.
	* @return {Promise} A Promise that resolves when the asset has been loaded.
	*/
	loadAsync(url, onProgress) {
		const scope = this;
		return new Promise(function(resolve, reject) {
			scope.load(url, resolve, onProgress, reject);
		});
	}
	/**
	* This method needs to be implemented by all concrete loaders. It holds the
	* logic for parsing the asset into three.js entities.
	*
	* @abstract
	* @param {any} data - The data to parse.
	*/
	parse() {}
	/**
	* Sets the `crossOrigin` String to implement CORS for loading the URL
	* from a different domain that allows CORS.
	*
	* @param {string} crossOrigin - The `crossOrigin` value.
	* @return {Loader} A reference to this instance.
	*/
	setCrossOrigin(crossOrigin) {
		this.crossOrigin = crossOrigin;
		return this;
	}
	/**
	* Whether `fetch()` requests include credentials such as cookies, authorization
	* headers or TLS client certificates on cross-origin requests, see [Request.credentials](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials).
	*
	* Note: This setting has no effect if you are loading files locally or from the same domain.
	* Loaders using `HTMLImageElement` (e.g. {@link ImageLoader} or {@link TextureLoader}) ignore it,
	* use {@link Loader#setCrossOrigin} with `'use-credentials'` instead.
	*
	* @param {boolean} value - The `withCredentials` value.
	* @return {Loader} A reference to this instance.
	*/
	setWithCredentials(value) {
		this.withCredentials = value;
		return this;
	}
	/**
	* Sets the base path for the asset.
	*
	* @param {string} path - The base path.
	* @return {Loader} A reference to this instance.
	*/
	setPath(path) {
		this.path = path;
		return this;
	}
	/**
	* Sets the base path for dependent resources like textures.
	*
	* @param {string} resourcePath - The resource path.
	* @return {Loader} A reference to this instance.
	*/
	setResourcePath(resourcePath) {
		this.resourcePath = resourcePath;
		return this;
	}
	/**
	* Sets the given request header.
	*
	* @param {Object} requestHeader - A [request header](https://developer.mozilla.org/en-US/docs/Glossary/Request_header)
	* for configuring the HTTP request.
	* @return {Loader} A reference to this instance.
	*/
	setRequestHeader(requestHeader) {
		this.requestHeader = requestHeader;
		return this;
	}
	/**
	* Sets a browser scheduling hint. Browsers may ignore this hint.
	* Internally created loaders inherit it. Loaders supplied by the application
	* (for example decoder loaders or loading manager handlers) retain their own settings.
	*
	* @param {('high'|'low'|'auto')} value - The request priority hint.
	* @return {Loader} A reference to this instance.
	*/
	setPriority(value) {
		this.priority = value;
		return this;
	}
	/**
	* Sets the HTTP cache mode for fetch requests. `no-cache` revalidates cached
	* responses; `no-store` bypasses the HTTP cache. This does not affect
	* {@link Cache} or image element requests.
	*
	* @param {('default'|'no-store'|'reload'|'no-cache'|'force-cache')} value - The HTTP cache mode.
	* @return {Loader} A reference to this instance.
	*/
	setCache(value) {
		this.cache = value;
		return this;
	}
	/**
	* This method can be implemented in loaders for aborting ongoing requests.
	*
	* @abstract
	* @return {Loader} A reference to this instance.
	*/
	abort() {
		return this;
	}
};
/**
* Callback for onProgress in loaders.
*
* @callback onProgressCallback
* @param {ProgressEvent} event - An instance of `ProgressEvent` that represents the current loading status.
*/
/**
* Callback for onError in loaders.
*
* @callback onErrorCallback
* @param {Error} error - The error which occurred during the loading process.
*/
/**
* The default material name that is used by loaders
* when creating materials for loaded 3D objects.
*
* Note: Not all loaders might honor this setting.
*
* @static
* @type {string}
* @default '__DEFAULT'
*/
Loader.DEFAULT_MATERIAL_NAME = "__DEFAULT";
const _RESERVED_CHARS_RE = "\\[\\]\\.:\\/";
const _reservedRe = /* @__PURE__ */ new RegExp("[\\[\\]\\.:\\/]", "g");
const _wordChar = "[^\\[\\]\\.:\\/]";
const _wordCharOrDot = "[^" + _RESERVED_CHARS_RE.replace("\\.", "") + "]";
const _directoryRe = /*@__PURE__*/ /((?:WC+[\/:])*)/.source.replace("WC", _wordChar);
const _nodeRe = /*@__PURE__*/ /(WCOD+)?/.source.replace("WCOD", _wordCharOrDot);
const _objectRe = /*@__PURE__*/ /(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC", _wordChar);
const _propertyRe = /*@__PURE__*/ /\.(WC+)(?:\[(.+)\])?/.source.replace("WC", _wordChar);
const _trackRe = new RegExp("^" + _directoryRe + _nodeRe + _objectRe + _propertyRe + "$");
const _supportedObjectNames = [
	"material",
	"materials",
	"bones",
	"map"
];
const _unsafeKeys = [
	"__proto__",
	"constructor",
	"prototype"
];
var Composite = class {
	constructor(targetGroup, path, optionalParsedPath) {
		const parsedPath = optionalParsedPath || PropertyBinding.parseTrackName(path);
		this._targetGroup = targetGroup;
		this._bindings = targetGroup.subscribe_(path, parsedPath);
	}
	getValue(array, offset) {
		this.bind();
		const firstValidIndex = this._targetGroup.nCachedObjects_, binding = this._bindings[firstValidIndex];
		if (binding !== void 0) binding.getValue(array, offset);
	}
	setValue(array, offset) {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].setValue(array, offset);
	}
	bind() {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].bind();
	}
	unbind() {
		const bindings = this._bindings;
		for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) bindings[i].unbind();
	}
};
/**
* This holds a reference to a real property in the scene graph; used internally.
*/
var PropertyBinding = class PropertyBinding {
	/**
	* Constructs a new property binding.
	*
	* @param {Object} rootNode - The root node.
	* @param {string} path - The path.
	* @param {?Object} [parsedPath] - The parsed path.
	*/
	constructor(rootNode, path, parsedPath) {
		/**
		* The object path to the animated property.
		*
		* @type {string}
		*/
		this.path = path;
		/**
		* An object holding information about the path.
		*
		* @type {Object}
		*/
		this.parsedPath = parsedPath || PropertyBinding.parseTrackName(path);
		/**
		* The object owns the animated property.
		*
		* @type {?Object}
		*/
		this.node = PropertyBinding.findNode(rootNode, this.parsedPath.nodeName);
		/**
		* The root node.
		*
		* @type {Object3D|Skeleton}
		*/
		this.rootNode = rootNode;
		this.getValue = this._getValue_unbound;
		this.setValue = this._setValue_unbound;
	}
	/**
	* Factory method for creating a property binding from the given parameters.
	*
	* @static
	* @param {Object} root - The root node.
	* @param {string} path - The path.
	* @param {?Object} [parsedPath] - The parsed path.
	* @return {PropertyBinding|Composite} The created property binding or composite.
	*/
	static create(root, path, parsedPath) {
		if (!(root && root.isAnimationObjectGroup)) return new PropertyBinding(root, path, parsedPath);
		else return new PropertyBinding.Composite(root, path, parsedPath);
	}
	/**
	* Replaces spaces with underscores and removes unsupported characters from
	* node names, to ensure compatibility with parseTrackName().
	*
	* @param {string} name - Node name to be sanitized.
	* @return {string} The sanitized node name.
	*/
	static sanitizeNodeName(name) {
		return name.replace(/\s/g, "_").replace(_reservedRe, "");
	}
	/**
	* Parses the given track name (an object path to an animated property) and
	* returns an object with information about the path. Matches strings in the following forms:
	*
	* - nodeName.property
	* - nodeName.property[accessor]
	* - nodeName.material.property[accessor]
	* - uuid.property[accessor]
	* - uuid.objectName[objectIndex].propertyName[propertyIndex]
	* - parentName/nodeName.property
	* - parentName/parentName/nodeName.property[index]
	* - .bones[Armature.DEF_cog].position
	* - scene:helium_balloon_model:helium_balloon_model.position
	*
	* @static
	* @param {string} trackName - The track name to parse.
	* @return {Object} The parsed track name as an object.
	*/
	static parseTrackName(trackName) {
		const matches = _trackRe.exec(trackName);
		if (matches === null) throw new Error("THREE.PropertyBinding: Cannot parse trackName: " + trackName);
		const results = {
			nodeName: matches[2],
			objectName: matches[3],
			objectIndex: matches[4],
			propertyName: matches[5],
			propertyIndex: matches[6]
		};
		const lastDot = results.nodeName && results.nodeName.lastIndexOf(".");
		if (lastDot !== void 0 && lastDot !== -1) {
			const objectName = results.nodeName.substring(lastDot + 1);
			if (_supportedObjectNames.indexOf(objectName) !== -1) {
				results.nodeName = results.nodeName.substring(0, lastDot);
				results.objectName = objectName;
			}
		}
		if (results.propertyName === null || results.propertyName.length === 0) throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: " + trackName);
		return results;
	}
	/**
	* Searches for a node in the hierarchy of the given root object by the given
	* node name.
	*
	* @static
	* @param {Object} root - The root object.
	* @param {string|number} nodeName - The name of the node.
	* @return {?Object} The found node. Returns `null` if no object was found.
	*/
	static findNode(root, nodeName) {
		if (nodeName === void 0 || nodeName === "" || nodeName === "." || nodeName === -1 || nodeName === root.name || nodeName === root.uuid) return root;
		if (root.skeleton) {
			const bone = root.skeleton.getBoneByName(nodeName);
			if (bone !== void 0) return bone;
		}
		if (root.children) {
			const searchNodeSubtree = function(children) {
				for (let i = 0; i < children.length; i++) {
					const childNode = children[i];
					if (childNode.name === nodeName || childNode.uuid === nodeName) return childNode;
					const result = searchNodeSubtree(childNode.children);
					if (result) return result;
				}
				return null;
			};
			const subTreeNode = searchNodeSubtree(root.children);
			if (subTreeNode) return subTreeNode;
		}
		return null;
	}
	_getValue_unavailable() {}
	_setValue_unavailable() {}
	_getValue_direct(buffer, offset) {
		buffer[offset] = this.targetObject[this.propertyName];
	}
	_getValue_array(buffer, offset) {
		const source = this.resolvedProperty;
		for (let i = 0, n = source.length; i !== n; ++i) buffer[offset++] = source[i];
	}
	_getValue_arrayElement(buffer, offset) {
		buffer[offset] = this.resolvedProperty[this.propertyIndex];
	}
	_getValue_toArray(buffer, offset) {
		this.resolvedProperty.toArray(buffer, offset);
	}
	_setValue_direct(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
	}
	_setValue_direct_setNeedsUpdate(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
		this.targetObject.needsUpdate = true;
	}
	_setValue_direct_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.targetObject[this.propertyName] = buffer[offset];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_array(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
	}
	_setValue_array_setNeedsUpdate(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
		this.targetObject.needsUpdate = true;
	}
	_setValue_array_setMatrixWorldNeedsUpdate(buffer, offset) {
		const dest = this.resolvedProperty;
		for (let i = 0, n = dest.length; i !== n; ++i) dest[i] = buffer[offset++];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_arrayElement(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
	}
	_setValue_arrayElement_setNeedsUpdate(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
		this.targetObject.needsUpdate = true;
	}
	_setValue_arrayElement_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.resolvedProperty[this.propertyIndex] = buffer[offset];
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_setValue_fromArray(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
	}
	_setValue_fromArray_setNeedsUpdate(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
		this.targetObject.needsUpdate = true;
	}
	_setValue_fromArray_setMatrixWorldNeedsUpdate(buffer, offset) {
		this.resolvedProperty.fromArray(buffer, offset);
		this.targetObject.matrixWorldNeedsUpdate = true;
	}
	_getValue_unbound(targetArray, offset) {
		this.bind();
		this.getValue(targetArray, offset);
	}
	_setValue_unbound(sourceArray, offset) {
		this.bind();
		this.setValue(sourceArray, offset);
	}
	/**
	* Creates a getter / setter pair for the property tracked by this binding.
	*/
	bind() {
		let targetObject = this.node;
		const parsedPath = this.parsedPath;
		const objectName = parsedPath.objectName;
		const propertyName = parsedPath.propertyName;
		let propertyIndex = parsedPath.propertyIndex;
		if (!targetObject) {
			targetObject = PropertyBinding.findNode(this.rootNode, parsedPath.nodeName);
			this.node = targetObject;
		}
		this.getValue = this._getValue_unavailable;
		this.setValue = this._setValue_unavailable;
		if (!targetObject) {
			warn("PropertyBinding: No target node found for track: " + this.path + ".");
			return;
		}
		if (_unsafeKeys.includes(objectName) || _unsafeKeys.includes(parsedPath.objectIndex) || _unsafeKeys.includes(propertyName) || _unsafeKeys.includes(propertyIndex)) {
			error("PropertyBinding: Can not bind to unsafe property for track: " + this.path + ".");
			return;
		}
		if (objectName) {
			let objectIndex = parsedPath.objectIndex;
			switch (objectName) {
				case "materials":
					if (!targetObject.material) {
						error("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!targetObject.material.materials) {
						error("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
						return;
					}
					targetObject = targetObject.material.materials;
					break;
				case "bones":
					if (!targetObject.skeleton) {
						error("PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
						return;
					}
					targetObject = targetObject.skeleton.bones;
					for (let i = 0; i < targetObject.length; i++) if (targetObject[i].name === objectIndex) {
						objectIndex = i;
						break;
					}
					break;
				case "map":
					if ("map" in targetObject) {
						targetObject = targetObject.map;
						break;
					}
					if (!targetObject.material) {
						error("PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!targetObject.material.map) {
						error("PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
						return;
					}
					targetObject = targetObject.material.map;
					break;
				default:
					if (targetObject[objectName] === void 0) {
						error("PropertyBinding: Can not bind to objectName of node undefined.", this);
						return;
					}
					targetObject = targetObject[objectName];
			}
			if (objectIndex !== void 0) {
				if (targetObject[objectIndex] === void 0) {
					error("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, targetObject);
					return;
				}
				targetObject = targetObject[objectIndex];
			}
		}
		const nodeProperty = targetObject[propertyName];
		if (nodeProperty === void 0) {
			error("PropertyBinding: Trying to update property for track: " + parsedPath.nodeName + "." + propertyName + " but it wasn't found.", targetObject);
			return;
		}
		let versioning = this.Versioning.None;
		this.targetObject = targetObject;
		if (targetObject.isMaterial === true) versioning = this.Versioning.NeedsUpdate;
		else if (targetObject.isObject3D === true) versioning = this.Versioning.MatrixWorldNeedsUpdate;
		let bindingType = this.BindingType.Direct;
		if (propertyIndex !== void 0) {
			if (propertyName === "morphTargetInfluences") {
				if (!targetObject.geometry) {
					error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
					return;
				}
				if (!targetObject.geometry.morphAttributes) {
					error("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
					return;
				}
				if (targetObject.morphTargetDictionary[propertyIndex] !== void 0) propertyIndex = targetObject.morphTargetDictionary[propertyIndex];
			}
			if (nodeProperty[propertyIndex] === void 0) {
				error("PropertyBinding: Trying to update property index for track: " + this.path + " but it wasn't found.", targetObject);
				return;
			}
			bindingType = this.BindingType.ArrayElement;
			this.resolvedProperty = nodeProperty;
			this.propertyIndex = propertyIndex;
		} else if (nodeProperty.fromArray !== void 0 && nodeProperty.toArray !== void 0) {
			bindingType = this.BindingType.HasFromToArray;
			this.resolvedProperty = nodeProperty;
		} else if (Array.isArray(nodeProperty)) {
			bindingType = this.BindingType.EntireArray;
			this.resolvedProperty = nodeProperty;
		} else this.propertyName = propertyName;
		this.getValue = this.GetterByBindingType[bindingType];
		this.setValue = this.SetterByBindingTypeAndVersioning[bindingType][versioning];
	}
	/**
	* Unbinds the property.
	*/
	unbind() {
		this.node = null;
		this.getValue = this._getValue_unbound;
		this.setValue = this._setValue_unbound;
	}
};
PropertyBinding.Composite = Composite;
PropertyBinding.prototype.BindingType = {
	Direct: 0,
	EntireArray: 1,
	ArrayElement: 2,
	HasFromToArray: 3
};
PropertyBinding.prototype.Versioning = {
	None: 0,
	NeedsUpdate: 1,
	MatrixWorldNeedsUpdate: 2
};
PropertyBinding.prototype.GetterByBindingType = [
	PropertyBinding.prototype._getValue_direct,
	PropertyBinding.prototype._getValue_array,
	PropertyBinding.prototype._getValue_arrayElement,
	PropertyBinding.prototype._getValue_toArray
];
PropertyBinding.prototype.SetterByBindingTypeAndVersioning = [
	[
		PropertyBinding.prototype._setValue_direct,
		PropertyBinding.prototype._setValue_direct_setNeedsUpdate,
		PropertyBinding.prototype._setValue_direct_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_array,
		PropertyBinding.prototype._setValue_array_setNeedsUpdate,
		PropertyBinding.prototype._setValue_array_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_arrayElement,
		PropertyBinding.prototype._setValue_arrayElement_setNeedsUpdate,
		PropertyBinding.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate
	],
	[
		PropertyBinding.prototype._setValue_fromArray,
		PropertyBinding.prototype._setValue_fromArray_setNeedsUpdate,
		PropertyBinding.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate
	]
];
/**
* Represents a 2x2 matrix.
*
* A Note on Row-Major and Column-Major Ordering:
*
* The constructor and {@link Matrix2#set} method take arguments in
* [row-major](https://en.wikipedia.org/wiki/Row-_and_column-major_order#Column-major_order)
* order, while internally they are stored in the {@link Matrix2#elements} array in column-major order.
* This means that calling:
* ```js
* const m = new THREE.Matrix2();
* m.set( 11, 12,
*        21, 22 );
* ```
* will result in the elements array containing:
* ```js
* m.elements = [ 11, 21,
*                12, 22 ];
* ```
* and internally all calculations are performed using column-major ordering.
* However, as the actual ordering makes no difference mathematically and
* most people are used to thinking about matrices in row-major order, the
* three.js documentation shows matrices in row-major order. Just bear in
* mind that if you are reading the source code, you'll have to take the
* transpose of any matrices outlined here to make sense of the calculations.
*/
var Matrix2 = class {
	static {
		/**
		* This flag can be used for type testing.
		*
		* @type {boolean}
		* @readonly
		* @default true
		*/
		this.prototype.isMatrix2 = true;
	}
	/**
	* Constructs a new 2x2 matrix. The arguments are supposed to be
	* in row-major order. If no arguments are provided, the constructor
	* initializes the matrix as an identity matrix.
	*
	* @param {number} [n11] - 1-1 matrix element.
	* @param {number} [n12] - 1-2 matrix element.
	* @param {number} [n21] - 2-1 matrix element.
	* @param {number} [n22] - 2-2 matrix element.
	*/
	constructor(n11, n12, n21, n22) {
		/**
		* A column-major list of matrix values.
		*
		* @type {Array<number>}
		*/
		this.elements = [
			1,
			0,
			0,
			1
		];
		if (n11 !== void 0) this.set(n11, n12, n21, n22);
	}
	/**
	* Sets this matrix to the 2x2 identity matrix.
	*
	* @return {Matrix2} A reference to this matrix.
	*/
	identity() {
		this.set(1, 0, 0, 1);
		return this;
	}
	/**
	* Sets the elements of the matrix from the given array.
	*
	* @param {Array<number>} array - The matrix elements in column-major order.
	* @param {number} [offset=0] - Index of the first element in the array.
	* @return {Matrix2} A reference to this matrix.
	*/
	fromArray(array, offset = 0) {
		for (let i = 0; i < 4; i++) this.elements[i] = array[i + offset];
		return this;
	}
	/**
	* Sets the elements of the matrix.The arguments are supposed to be
	* in row-major order.
	*
	* @param {number} n11 - 1-1 matrix element.
	* @param {number} n12 - 1-2 matrix element.
	* @param {number} n21 - 2-1 matrix element.
	* @param {number} n22 - 2-2 matrix element.
	* @return {Matrix2} A reference to this matrix.
	*/
	set(n11, n12, n21, n22) {
		const te = this.elements;
		te[0] = n11;
		te[2] = n12;
		te[1] = n21;
		te[3] = n22;
		return this;
	}
};
if (typeof __THREE_DEVTOOLS__ !== "undefined") __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "188" } }));
if (typeof window !== "undefined") {
	if (window.__THREE__) warn("WARNING: Multiple instances of Three.js being imported.");
	else window.__THREE__ = "188";
}
// src/ui/strokes.ts
const STROKES = {
	"0": [5, "1.2,8 0,6.8 0,1.2 1.2,0 3.8,0 5,1.2 5,6.8 3.8,8 1.2,8"],
	"1": [5, "0.9,6.5 2.7,8 2.7,0"],
	"2": [5, "0,6.4 0,6.8 1.2,8 3.8,8 5,6.8 5,5.3 0,1 0,0 5,0"],
	"3": [5, "0,8 5,8 5,7.6 2.4,4.7 3.8,4.7 5,3.5 5,1.2 3.8,0 0,0"],
	"4": [5, "3.7,0 3.7,8 0,2 5.2,2"],
	"5": [5, "5,8 0.2,8 0.2,4.7 3.8,4.7 5,3.5 5,1.2 3.8,0 1.2,0 0,1.2"],
	"6": [5, "4.4,8 2.6,8 0,4.6 0,1.2 1.2,0 3.8,0 5,1.2 5,3.4 3.8,4.6 0,4.6"],
	"7": [5, "0,8 5,8 5,7 1.8,0"],
	"8": [5, "1.3,4.3 0.4,5.2 0.4,7 1.4,8 3.6,8 4.6,7 4.6,5.2 3.7,4.3 1.3,4.3 0,3.2 0,1.2 1.2,0 3.8,0 5,1.2 5,3.2 3.7,4.3"],
	"9": [5, "0.6,0 2.4,0 5,3.4 5,6.8 3.8,8 1.2,8 0,6.8 0,4.6 1.2,3.4 5,3.4"],
	A: [5.4, "0,0 0,5.6 2.1,8 3.3,8 5.4,5.6 5.4,0/1.5,2.7 3.9,2.7"],
	B: [5, "0,3.6 0,0 3.8,0 5,1.2 5,3 3.8,4.2 1.4,4.2/3.4,4.2 4.5,5.2 4.5,7 3.6,8 0,8 0,4.9"],
	C: [5, "5,6.6 5,6.8 3.8,8 1.2,8 0,6.8 0,1.2 1.2,0 3.8,0 5,1.2 5,1.4"],
	D: [5.2, "0,6.6 0,0 3.4,0 5.2,1.8 5.2,6.2 3.4,8 1.3,8"],
	E: [4.6, "4.6,8 0,8 0,0 4.6,0/1.4,4.2 4,4.2"],
	F: [4.5, "4.5,8 0,8 0,0/1.4,4 3.9,4"],
	G: [5.2, "5,6.8 3.8,8 1.2,8 0,6.8 0,1.2 1.2,0 5.2,0 5.2,3.7 2.9,3.7"],
	H: [5.2, "0,0 0,8/5.2,0 5.2,8/1.4,4.1 3.8,4.1"],
	I: [1, "0.5,0 0.5,8"],
	J: [4.2, "4.2,8 4.2,1.2 3,0 1.2,0 0,1.2 0,2"],
	K: [5.2, "0,0 0,8/5,8 1.5,4.2 5.2,0"],
	L: [4.4, "0,8 0,0 4.4,0"],
	M: [6.6, "0,0 0,8 3.3,3.6 6.6,8 6.6,0"],
	N: [5.4, "0,0 0,8 5.4,0 5.4,8"],
	O: [5.4, "0,4.6 0,6.4 1.6,8 3.8,8 5.4,6.4 5.4,4.6/0,3.4 0,1.6 1.6,0 3.8,0 5.4,1.6 5.4,3.4"],
	P: [5, "0,2.4 0,0/0,3.8 0,8 3.8,8 5,6.8 5,4.4 3.8,3.2 1.4,3.2"],
	Q: [5.6, "0,4.6 0,6.4 1.6,8 3.8,8 5.4,6.4 5.4,4.6/3.2,0 1.6,0 0,1.6 0,3.4/5.4,3.4 5.4,2 3,2/3.4,2 5.8,-0.8"],
	R: [5.2, "0,2.4 0,0/0,3.9 0,8 3.8,8 5,6.8 5,4.6 3.8,3.5 1.4,3.5/3,3.5 5.2,0"],
	S: [5, "5,6.6 5,6.8 3.8,8 1.2,8 0,6.8 0,5.5 1.2,4.4 3.8,3.6 5,2.5 5,1.2 3.8,0 1.2,0 0,1.2 0,1.4"],
	T: [5, "0,8 5,8/2.5,6.7 2.5,0"],
	U: [5.2, "0,8 0,1.4 1.4,0 3.8,0 5.2,1.4 5.2,8"],
	V: [5.4, "0,8 0,5.6 2.7,0 5.4,5.6 5.4,8"],
	W: [7, "0,8 0,3.8 1.6,0 3.5,4.4 5.4,0 7,3.8 7,8"],
	X: [5.4, "0,8 5.4,0/5.4,8 3.4,5/0,0 2,3"],
	Y: [5.2, "0,8 0,5.8 2.6,3.4 5.2,5.8 5.2,8/2.6,3.4 2.6,0"],
	Z: [5, "0,8 5,8 5,7 0,1 0,0 5,0"],
	"/": [3, "0,-0.6 3,8.6"],
	"-": [3, "0,4 3,4"],
	"+": [4, "0,4 4,4/2,2 2,6"],
	".": [1, "0.5,0 0.5,0.9"],
	":": [1, "0.5,1.4 0.5,2.6/0.5,5 0.5,6.2"],
	"'": [1, "0.5,8 0.5,6.2"],
	"%": [6, "0,0 6,8/0.2,5.4 0.2,8 2,8 2,5.4 0.2,5.4/4,0 4,2.6 5.8,2.6 5.8,0 4,0"],
	"!": [1, "0.5,8 0.5,2.6/0.5,0 0.5,1"],
	"?": [4.6, "0,6.6 1.2,8 3.4,8 4.6,6.8 4.6,5.2 2.3,3.6 2.3,2.5/2.3,0 2.3,1"],
	"×": [4, "0,2 4,6/0,6 4,2"],
	"→": [6, "0,4 5.4,4/3.4,6.4 5.8,4 3.4,1.6"],
	"ー": [6.4, "0.2,4 6.2,4"],
	"・": [3, "1.5,3.4 1.5,4.8"],
	ア: [6.4, "0.2,7.4 6,7.4 6,6.6 4,4.4/2.9,5.6 2.9,3 0.8,0"],
	イ: [6.2, "5.6,8 0.2,3.4/3.4,5.2 3.4,0"],
	ウ: [6.4, "3.2,8.4 3.2,7/0.4,3.8 0.4,6.6 6,6.6 6,3.8 2.4,0"],
	エ: [6.4, "0.8,7.2 5.6,7.2/3.2,6 3.2,1.8/0,0.5 6.4,0.5"],
	オ: [6.4, "0,5.8 6.4,5.8/4.4,8.2 4.4,0 3,0/4.2,4.8 0.2,0.8"],
	カ: [6.4, "0,6 6,6 5.6,0.2 4,0.2/2.8,8.2 2.6,4 0.2,0"],
	キ: [6.4, "0.4,6 5.8,6.6/0,3 6.4,3.7/2.7,8.4 3.8,-0.2"],
	ク: [6.2, "2.2,8.2 0,4.6/2.2,6.8 5.8,6.8 5.8,4.6 1.8,0"],
	ケ: [6.4, "2,8.2 0.2,4.4/2,6 6.4,6/4.4,6 4.4,3.4 2.2,0"],
	コ: [6, "0.2,7.2 5.6,7.2 5.6,0/0,0.6 4.4,0.6"],
	サ: [6.6, "0,5.8 6.6,5.8/1.8,8 1.8,2.8/4.8,8 4.8,3.6 2.4,0"],
	シ: [6.4, "0.4,7.8 2.2,6.8/0,5 1.8,4/0.4,0.2 2.6,0.2 6.2,6"],
	ス: [6.2, "0.4,7.4 5.4,7.4 5.4,6 0.2,0.2/3.6,3 6.2,0"],
	セ: [6.4, "0,4.8 6.2,6 6.2,5 4.4,3/2,8.2 2,0.4 5.8,0.4"],
	ソ: [6, "0.2,7.6 1.4,4.8/5.6,7.8 5.6,5 1.8,0"],
	タ: [6.2, "2.2,8.2 0,4.6/2.2,6.8 5.8,6.8 5.8,4.6 1.6,0/2,4.6 4.6,2.6"],
	チ: [6.4, "5.4,8 0.8,7.2/0,4.4 6.4,4.4/3.4,7.4 3.4,3 1.2,0"],
	ツ: [6.4, "0.2,7.4 1.2,4.8/2.8,7.8 3.6,5.4/6,7.8 6,4.8 2,0"],
	テ: [6.4, "0.8,7.6 5.6,7.6/0,5 6.4,5/3.4,5 3.4,2.8 1.4,0"],
	ト: [5, "1.2,8.2 1.2,0/1.8,5 5,3"],
	ナ: [6.4, "0,5.4 6.4,5.4/3.5,8.2 3.5,3.2 1.2,0"],
	ニ: [6.2, "0.8,6.8 5.4,6.8/0,0.9 6.2,0.9"],
	ヌ: [6.2, "0.4,7.4 5.6,7.4 5.6,5.6 0.4,0/1.4,4.6 5.4,1.4"],
	ネ: [6.4, "3.2,8.4 3.2,7.2/0.4,6.4 5.4,6.4 5.4,5.6 0,2.2/3.2,3.2 3.2,-0.2/4.4,3.4 6.4,1.8"],
	ノ: [5.4, "5,8 5,5 0.4,0"],
	ハ: [6.6, "2,6.4 2,3.6 0,0.4/4.4,6.8 6.6,0.4"],
	ヒ: [5.8, "0.6,8 0.6,0.4 5.6,0.4/0.6,4 5,5.4"],
	フ: [6, "0.2,7.2 5.8,7.2 5.8,4.6 1.4,0"],
	ヘ: [6.6, "0,3 2.2,5.8 6.6,1.4"],
	ホ: [6.6, "0.2,6.4 6.4,6.4/3.3,8.2 3.3,0 2.2,0/1.5,4.4 0,1.4/5.1,4.4 6.6,1.4"],
	マ: [6.4, "0,7 6.2,7 6.2,6 2.8,2.4/1.4,3.8 4.2,0.4"],
	ミ: [5.6, "0.8,7.8 5,6.8/0.8,5 5,4/0.2,2 5.4,0.4"],
	ム: [6.6, "3.2,8 1.2,0.8 5.6,1.6/4.4,4 6.4,0"],
	メ: [6.2, "5.4,8 5.4,6 0.4,0/1.2,5.6 5.6,1.4"],
	モ: [6.4, "0.8,7.4 5.6,7.4/0,4.4 6.2,4.4/2.6,7.4 2.6,0.5 5.8,0.5"],
	ヤ: [6.4, "0,5.2 6.2,6.4 6.2,5.4 4.6,3.6/2,8.2 3.4,0"],
	ユ: [6.6, "0.8,6.8 4.8,6.8 4.4,1/0,0.8 6.6,0.8"],
	ヨ: [5.8, "0.4,7.4 5.4,7.4 5.4,0/0.6,4.2 4,4.2/0.2,0.6 4,0.6"],
	ラ: [6, "0.8,7.8 5.2,7.8/0.2,5.2 5.8,5.2 5.8,4 1.8,0"],
	リ: [5.4, "0.6,7.8 0.6,3/4.8,8 4.8,3.6 1.8,0"],
	ル: [6.8, "1.6,7.6 1.6,3.4 0,0.2/3.8,8 3.8,0.4 6.8,3.2"],
	レ: [5.6, "0.8,8 0.8,0.5 5.6,4.4"],
	ロ: [6, "0.4,1.8 0.4,7.2 5.6,7.2 5.6,0/0.4,0.8 4.4,0.8"],
	ワ: [6.2, "0.4,4.2 0.4,7.2 5.8,7.2 5.8,4.6 2,0"],
	ヲ: [6.2, "0.4,7.4 5.8,7.4 5.8,5 2,0/0.8,4.8 4.4,4.8"],
	ン: [6.2, "0.4,7.4 2.4,6/0.4,0.4 2.8,0.4 6,6"]
};
const DAKU = {
	ガ: "カ",
	ギ: "キ",
	グ: "ク",
	ゲ: "ケ",
	ゴ: "コ",
	ザ: "サ",
	ジ: "シ",
	ズ: "ス",
	ゼ: "セ",
	ゾ: "ソ",
	ダ: "タ",
	ヂ: "チ",
	ヅ: "ツ",
	デ: "テ",
	ド: "ト",
	バ: "ハ",
	ビ: "ヒ",
	ブ: "フ",
	ベ: "ヘ",
	ボ: "ホ",
	ヴ: "ウ"
};
const HANDAKU = {
	パ: "ハ",
	ピ: "ヒ",
	プ: "フ",
	ペ: "ヘ",
	ポ: "ホ"
};
const SMALL = {
	ァ: "ア",
	ィ: "イ",
	ゥ: "ウ",
	ェ: "エ",
	ォ: "オ",
	ッ: "ツ",
	ャ: "ヤ",
	ュ: "ユ",
	ョ: "ヨ"
};
function glyphs() {
	const read = (s) => s.split("/").map((q) => q.trim().split(" ").map((p) => p.split(",").map(Number)));
	const out = [];
	const kana = (c) => c > "゠" && c <= "ヿ" && c !== "ー" && c !== "・";
	const base = (c) => {
		const [w, s] = STROKES[c];
		if (!kana(c)) return {
			w,
			s: read(s)
		};
		return {
			w: w * .94,
			s: read(s).map((l) => l.map(([x, y]) => [x * .94, y * .94 + .1]))
		};
	};
	for (const c of Object.keys(STROKES)) {
		const b = base(c);
		out.push({
			code: c.codePointAt(0),
			width: b.w,
			strokes: b.s,
			thin: 0
		});
	}
	for (const [c, from] of Object.entries(DAKU)) {
		const b = base(from);
		out.push({
			code: c.codePointAt(0),
			width: b.w + 1.1,
			strokes: [
				...b.s.map((l) => l.map(([x, y]) => [x * .94, y * .95])),
				[[b.w - .9, 9.3], [b.w - .3, 7.7]],
				[[b.w + .6, 9.7], [b.w + 1.2, 8.1]]
			],
			thin: 2
		});
	}
	for (const [c, from] of Object.entries(HANDAKU)) {
		const b = base(from);
		const x = b.w + .2;
		out.push({
			code: c.codePointAt(0),
			width: b.w + 1.1,
			strokes: [...b.s.map((l) => l.map(([px, y]) => [px * .94, y * .95])), [
				[x - .8, 7.8],
				[x - .8, 9.5],
				[x + .9, 9.5],
				[x + .9, 7.8],
				[x - .8, 7.8]
			]],
			thin: 1
		});
	}
	for (const [c, from] of Object.entries(SMALL)) {
		const b = base(from);
		out.push({
			code: c.codePointAt(0),
			width: b.w * .74,
			strokes: b.s.map((l) => l.map(([x, y]) => [x * .74, y * .72])),
			thin: 0
		});
	}
	return out;
}
// src/mech/pack.ts
async function inflate(data) {
	const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
	return new Uint8Array(await new Response(s).arrayBuffer());
}
async function open(file) {
	await MeshoptDecoder.ready;
	const raw = await inflate(file);
	const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
	return {
		head: JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))),
		body: raw.subarray(4 + size)
	};
}
const unit$1 = Float64Array.from({ length: 256 }, (_, v) => v / 252);
Uint16Array.from(unit$1, (v) => Math.round(v * 65535)), Uint16Array.from(unit$1, (v) => Math.round(Math.min(.1, v) * 65535));
Uint16Array.from({ length: 256 }, (_, v) => Math.round(v / 240 * 65535));
// src/mech/slab.ts
const slab$1 = (g) => {
	g.computeBoundingSphere();
	const { center: c, radius } = g.boundingSphere;
	return {
		index: g.index.array,
		attributes: Object.entries(g.attributes).map(([name, a]) => [
			name,
			a.array,
			a.itemSize,
			a.normalized
		]),
		at: [
			c.x,
			c.y,
			c.z
		],
		radius
	};
};
const buffersOf = (list) => list.flatMap((x) => [x.index, ...x.attributes.map(([, a]) => a)]).map((a) => a.buffer);
// src/view/glass.ts
const PARTING = {
	lens: .5,
	spread: 8,
	soft: 1.7,
	close: 18
};
(PARTING.lens + PARTING.spread) * PARTING.soft;
const hostsOf = (stage) => {
	const first = (tag) => stage.solids.findIndex((s) => s.tag === tag) + 1;
	const crane = stage.solids.reduce((best, s, i) => s.tag === "gantry" && (best < 0 || s.x < stage.solids[best].x) ? i : best, -1) + 1;
	return stage.solids.map((s, i) => s.t === "hill" ? 0 : s.tag === "beam" ? crane : s.tag.startsWith("ship") ? first("ship.stern") : i + 1);
};
function spanOf(g, host, start, count) {
	const index = g.getIndex().array;
	const pos = g.getAttribute("position").array;
	const lo = new Vector3(1e400, 1e400, 1e400);
	const hi = lo.clone().negate();
	const v = new Vector3();
	for (let i = start; i < start + count; i++) {
		v.fromArray(pos, index[i] * 3);
		lo.min(v);
		hi.max(v);
	}
	return {
		host,
		start,
		count,
		at: v.copy(lo).add(hi).multiplyScalar(.5).toArray(),
		r: lo.distanceTo(hi) / 2
	};
}
function share(shape, start, count) {
	const g = new BufferGeometry().setIndex(shape.getIndex());
	for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
	g.setDrawRange(start, count);
	g.boundingSphere = shape.boundingSphere;
	return g;
}
// src/view/plots.ts
const SIDE = 5;
const TURNS = 5;
const HOSTS = 256;
const GRAIN = {
	low: .12,
	far: .2
};
const ROD = {
	wide: 1.5,
	long: 6,
	finer: 4
};
const SNAP = 1024;
const WELD$1 = 1e3;
const APART = 2 ** 20;
function divide(g, hosts, half) {
	const index = g.getIndex().array;
	const at = g.getAttribute("position").array;
	const owner = g.getAttribute("aHost").array;
	const cell = (v) => Math.min(4, Math.max(0, Math.floor((v + half) / (2 * half) * SIDE)));
	const lot = (x, z) => cell(z) * SIDE + cell(x);
	const home = new Map(hosts.map((h) => [h.host, lot(h.at[0], h.at[2])]));
	const lots = Array.from({ length: 25 }, () => []);
	const mid = (i, k) => (at[index[i] * 3 + k] + at[index[i + 1] * 3 + k] + at[index[i + 2] * 3 + k]) / 3;
	for (let i = 0; i < index.length; i += 3) lots[home.get(owner[index[i]]) ?? lot(mid(i, 0), mid(i, 2))].push(i);
	const out = new Uint32Array(index.length);
	const moved = /* @__PURE__ */ new Map();
	const starts = new Set(hosts.map((h) => h.start));
	let to = 0;
	const runs = lots.map((list) => {
		const start = to;
		for (const i of list) {
			if (starts.has(i)) moved.set(i, to);
			out[to++] = index[i];
			out[to++] = index[i + 1];
			out[to++] = index[i + 2];
		}
		return {
			start,
			count: to - start
		};
	});
	g.setIndex(new BufferAttribute(out, 1));
	return {
		hosts: hosts.map((h) => ({
			...h,
			start: moved.get(h.start)
		})),
		plots: runs.filter((r) => r.count).map((r) => spanOf(g, 0, r.start, r.count))
	};
}
var Triples = class {
	size = 0;
	slots;
	keys;
	constructor(most) {
		this.slots = new Int32Array(2 ** Math.ceil(Math.log2(most * 2))).fill(-1);
		this.keys = new Int32Array(most * 3);
	}
	id(a, b, c) {
		const { slots, keys } = this;
		const mask = slots.length - 1;
		let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791);
		for (h = (h ^ h >>> 15) & mask; slots[h] >= 0; h = h + 1 & mask) {
			const k = slots[h] * 3;
			if (keys[k] === a && keys[k + 1] === b && keys[k + 2] === c) return slots[h];
		}
		keys.set([
			a,
			b,
			c
		], this.size * 3);
		return slots[h] = this.size++;
	}
};
function rodsOf(index, at, grain) {
	const n = at.length / 3;
	const weld = new Triples(n);
	const joint = new Int32Array(n);
	for (let v = 0; v < n; v++) joint[v] = weld.id(Math.round(at[v * 3] * WELD$1), Math.round(at[v * 3 + 1] * WELD$1), Math.round(at[v * 3 + 2] * WELD$1));
	const up = Int32Array.from({ length: weld.size }, (_, i) => i);
	const root = (v) => {
		let a = joint[v];
		while (up[a] !== a) a = up[a] = up[up[a]];
		return a;
	};
	for (let i = 0; i < index.length; i += 3) {
		const r = root(index[i]);
		up[root(index[i + 1])] = r;
		up[root(index[i + 2])] = r;
	}
	const [lo, hi, area] = [
		new Float32Array(weld.size * 3).fill(1e400),
		new Float32Array(weld.size * 3).fill(-1e400),
		new Float64Array(weld.size)
	];
	for (let v = 0; v < n; v++) for (let k = 0, r = root(v) * 3; k < 3; k++, r++) {
		lo[r] = Math.min(lo[r], at[v * 3 + k]);
		hi[r] = Math.max(hi[r], at[v * 3 + k]);
	}
	const [a, b, c] = [
		new Vector3(),
		new Vector3(),
		new Vector3()
	];
	for (let i = 0; i < index.length; i += 3) {
		a.fromArray(at, index[i] * 3);
		b.fromArray(at, index[i + 1] * 3).sub(a);
		c.fromArray(at, index[i + 2] * 3).sub(a);
		area[root(index[i])] += b.cross(c).length() / 2;
	}
	return Uint8Array.from({ length: n }, (_, v) => {
		const r = root(v);
		const long = Math.hypot(hi[r * 3] - lo[r * 3], hi[r * 3 + 1] - lo[r * 3 + 1], hi[r * 3 + 2] - lo[r * 3 + 2]);
		return +(long > grain * ROD.long && area[r] < 4 * long * grain * ROD.wide);
	});
}
function thin(g, plots, grain) {
	const index = g.getIndex().array;
	const n = g.getAttribute("position").count;
	const from = Object.entries(g.attributes).map(([name, a]) => ({
		name,
		size: a.itemSize,
		array: a.array,
		sum: new Float32Array(n * a.itemSize)
	}));
	const of = (name) => g.getAttribute(name).array;
	const [at, normal, color, owner] = [
		of("position"),
		of("normal"),
		of("aColor"),
		of("aHost")
	];
	const [spots, paints, points] = [
		new Triples(n),
		new Triples(n),
		new Triples(n)
	];
	const spot = new Int32Array(n), point = new Int32Array(n).fill(-1);
	const mass = new Uint32Array(n), many = new Uint32Array(n), head = new Int32Array(n);
	const middle = new Float64Array(n * 3);
	const rods = rodsOf(index, at, grain);
	for (let v = 0; v < n; v++) {
		const fine = rods[v] ? ROD.finer / grain : 1 / grain;
		const s = spot[v] = spots.id(Math.floor(at[v * 3] * fine) + rods[v] * APART, Math.floor(at[v * 3 + 1] * fine), Math.floor(at[v * 3 + 2] * fine));
		mass[s]++;
		for (let k = 0; k < 3; k++) middle[s * 3 + k] += at[v * 3 + k];
	}
	const turn = (x) => Math.round((x + 1) * 2);
	const tone = (x) => Math.round(x * 255);
	const add = (v) => {
		if (point[v] >= 0) return point[v];
		const [a, b, c] = [
			v * 3,
			v * 3 + 1,
			v * 3 + 2
		];
		const way = (turn(normal[a]) * TURNS + turn(normal[b])) * TURNS + turn(normal[c]);
		const p = points.id(spot[v], way * HOSTS + owner[v], paints.id(tone(color[a]), tone(color[b]), tone(color[c])));
		point[v] = p;
		head[p] = spot[v];
		many[p]++;
		for (const { array, size, sum } of from) for (let k = 0; k < size; k++) sum[p * size + k] += array[v * size + k];
		return p;
	};
	const out = new Uint32Array(index.length);
	let to = 0;
	const runs = plots.map((span) => {
		const start = to;
		for (let i = span.start; i < span.start + span.count; i += 3) {
			const [a, b, c] = [
				index[i],
				index[i + 1],
				index[i + 2]
			];
			if (spot[a] === spot[b] || spot[b] === spot[c] || spot[a] === spot[c]) continue;
			out[to++] = add(a);
			out[to++] = add(b);
			out[to++] = add(c);
		}
		return {
			...span,
			start,
			count: to - start
		};
	});
	const shape = new BufferGeometry();
	for (const { name, size, sum } of from) {
		const list = sum.slice(0, points.size * size);
		for (let p = 0; p < points.size; p++) for (let k = 0; k < size; k++) list[p * size + k] = name === "position" ? middle[head[p] * 3 + k] / mass[head[p]] : sum[p * size + k] / many[p];
		shape.setAttribute(name, new BufferAttribute(list, size));
	}
	shape.setIndex(new BufferAttribute(out.slice(0, to), 1));
	return {
		shape,
		plots: runs
	};
}
function lean(g) {
	const at = g.getAttribute("position").array;
	for (let i = 0; i < at.length; i++) at[i] = Math.round(at[i] * SNAP) / SNAP + 0;
	const pack = (name, Kind, most) => {
		const { array, itemSize, count } = g.getAttribute(name);
		const out = new Kind(count * 4);
		for (let v = 0; v < count; v++) for (let k = 0; k < itemSize; k++) out[v * 4 + k] = Math.round(array[v * itemSize + k] * most);
		g.setAttribute(name, new BufferAttribute(out, 4, true));
	};
	pack("normal", Int8Array, 127);
	pack("aColor", Uint16Array, 65535);
	pack("aSurf", Uint8Array, 255);
	pack("aWear", Uint8Array, 255);
	return g;
}
function join(parts) {
	const lined = (arrays) => {
		const out = new arrays[0].constructor(arrays.reduce((n, a) => n + a.length, 0));
		arrays.reduce((at, a) => (out.set(a, at), at + a.length), 0);
		return out;
	};
	const shape = new BufferGeometry();
	for (const [name, { itemSize, normalized }] of Object.entries(parts[0].attributes)) shape.setAttribute(name, new BufferAttribute(lined(parts.map((g) => g.getAttribute(name).array)), itemSize, normalized));
	const starts = [];
	let [at, first] = [0, 0];
	const index = lined(parts.map((g) => {
		const from = first;
		starts.push(at);
		at += g.index.count;
		first += g.getAttribute("position").count;
		return g.index.array.map((v) => v + from);
	}));
	return {
		shape: shape.setIndex(new BufferAttribute(index, 1)),
		starts
	};
}
// src/mech/vec.ts
const sub = (a, b) => [
	a[0] - b[0],
	a[1] - b[1],
	a[2] - b[2]
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const mixv = (a, b, t) => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t
];
const unit = (v) => {
	const l = Math.hypot(...v) || 1;
	return [
		v[0] / l,
		v[1] / l,
		v[2] / l
	];
};
// src/mech/bake.ts
const HARD = Math.cos(24 * Math.PI / 180);
const ROUND = Math.cos(50 * Math.PI / 180);
const GRID$1 = 5e3;
const LEAN = 200;
const KEYS = 6;
const long = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
var Mesh = class {
	p;
	faces;
	from;
	own;
	vert;
	next;
	prev;
	mate;
	hard;
	seams = [];
	normal;
	area;
	constructor(p) {
		this.p = p;
		this.faces = p.faces;
		const n = p.faces.length;
		this.from = new Int32Array(n + 1);
		p.faces.forEach((f, i) => this.from[i + 1] = this.from[i] + f.v.length);
		const corners = this.from[n];
		this.own = new Int32Array(corners);
		this.vert = new Int32Array(corners);
		this.next = new Int32Array(corners);
		this.prev = new Int32Array(corners);
		this.mate = new Int32Array(corners).fill(-1);
		this.hard = new Uint8Array(corners).fill(1);
		this.normal = new Float64Array(n * 3);
		this.area = new Float64Array(n);
		p.faces.forEach((f, i) => this.lay(f, i));
		this.join();
	}
	lay({ v }, f) {
		const { pos } = this.p;
		const at = this.from[f], n = v.length;
		for (let i = 0; i < n; i++) {
			this.own[at + i] = f;
			this.vert[at + i] = v[i];
			this.next[at + i] = at + (i + 1) % n;
			this.prev[at + i] = at + (i + n - 1) % n;
		}
		const o = pos[v[0]];
		let x = 0, y = 0, z = 0;
		for (let i = 1; i + 1 < n; i++) {
			const a = pos[v[i]], b = pos[v[i + 1]];
			const ax = a[0] - o[0], ay = a[1] - o[1], az = a[2] - o[2];
			const bx = b[0] - o[0], by = b[1] - o[1], bz = b[2] - o[2];
			x += ay * bz - az * by;
			y += az * bx - ax * bz;
			z += ax * by - ay * bx;
		}
		const l = long(x, y, z);
		this.area[f] = l / 2;
		this.normal.set(l > 1e-12 ? [
			x * (1 / l),
			y * (1 / l),
			z * (1 / l)
		] : [
			0,
			1,
			0
		], f * 3);
	}
	join() {
		const { vert, next, own, mate, hard, faces, normal } = this;
		const head = new Int32Array(this.p.pos.length).fill(-1);
		const link = [], far = [], first = [], second = [], count = [];
		for (let c = 0; c < vert.length; c++) {
			const a = Math.min(vert[c], vert[next[c]]), b = Math.max(vert[c], vert[next[c]]);
			let e = head[a];
			while (e >= 0 && far[e] !== b) e = link[e];
			if (e < 0) {
				link.push(head[a]);
				head[a] = far.push(b) - 1;
				first.push(c);
				second.push(-1);
				count.push(1);
			} else if (count[e]++ === 1) second[e] = c;
		}
		for (let e = 0; e < far.length; e++) {
			if (count[e] !== 2) continue;
			const a = first[e], b = second[e];
			const f = own[a] * 3, g = own[b] * 3;
			const bend = normal[f] * normal[g] + normal[f + 1] * normal[g + 1] + normal[f + 2] * normal[g + 2];
			mate[a] = b;
			mate[b] = a;
			hard[a] = hard[b] = bend < (faces[own[a]].soft && faces[own[b]].soft ? ROUND : HARD) ? 1 : 0;
			this.seams.push([a, b]);
		}
	}
	sharing(c, f) {
		let q = this.from[f];
		while (this.vert[q] !== this.vert[c]) q++;
		return q;
	}
	face(c) {
		return this.faces[this.own[c]];
	}
	facing(c) {
		const { normal } = this;
		const f = this.own[c] * 3;
		return [
			normal[f],
			normal[f + 1],
			normal[f + 2]
		];
	}
};
function chamfer(m, bevel) {
	const { vert, next, prev, own, mate, hard, normal, faces } = m;
	const { pos } = m.p;
	const out = new Float64Array(vert.length * 3);
	const width = (c) => {
		if (!hard[c]) return 0;
		return faces[own[c]].cav >= 1 || mate[c] >= 0 && m.face(mate[c]).cav >= 1 ? Math.min(bevel, .012) : bevel;
	};
	for (let c = 0; c < vert.length; c++) {
		const f = own[c] * 3;
		const nx = normal[f], ny = normal[f + 1], nz = normal[f + 2];
		const at = pos[vert[c]], o = pos[vert[prev[c]]], q = pos[vert[next[c]]];
		let ax = at[0] - o[0], ay = at[1] - o[1], az = at[2] - o[2];
		let bx = q[0] - at[0], by = q[1] - at[1], bz = q[2] - at[2];
		const la = long(ax, ay, az), lb = long(bx, by, bz);
		if (la > 1e-12) [ax, ay, az] = [
			ax * (1 / la),
			ay * (1 / la),
			az * (1 / la)
		];
		else [ax, ay, az] = [
			0,
			1,
			0
		];
		if (lb > 1e-12) [bx, by, bz] = [
			bx * (1 / lb),
			by * (1 / lb),
			bz * (1 / lb)
		];
		else [bx, by, bz] = [
			0,
			1,
			0
		];
		const ix = ny * az - nz * ay, iy = nz * ax - nx * az, iz = nx * ay - ny * ax;
		const jx = ny * bz - nz * by, jy = nz * bx - nx * bz, jz = nx * by - ny * bx;
		const wa = width(prev[c]), wb = width(c);
		const k = ix * jx + iy * jy + iz * jz;
		const det = 1 - k * k;
		const s = det < .02 ? Math.max(wa, wb) : (wa - k * wb) / det;
		const t = det < .02 ? 0 : (wb - k * wa) / det;
		let ux = ix * s + jx * t, uy = iy * s + jy * t, uz = iz * s + jz * t;
		const l = long(ux, uy, uz);
		const lim = .36 * Math.min(la, lb);
		if (l > lim) {
			ux *= lim / l;
			uy *= lim / l;
			uz *= lim / l;
		}
		out[c * 3] = at[0] + ux;
		out[c * 3 + 1] = at[1] + uy;
		out[c * 3 + 2] = at[2] + uz;
	}
	return out;
}
function smooth$1(m) {
	const { vert, prev, own, mate, hard, normal, area } = m;
	const out = new Float64Array(vert.length * 3);
	const seen = new Int32Array(m.faces.length).fill(-1);
	for (let c = 0; c < vert.length; c++) {
		const f = own[c];
		const w = area[f] + 1e-6;
		let x = normal[f * 3] * w, y = normal[f * 3 + 1] * w, z = normal[f * 3 + 2] * w;
		seen[f] = c;
		for (let way = 0; way < 2; way++) {
			let q = c;
			for (let guard = 0; guard < 24; guard++) {
				const e = way ? q : prev[q];
				if (hard[e]) break;
				const g = own[mate[e]];
				if (seen[g] === c) break;
				seen[g] = c;
				q = m.sharing(c, g);
				x += normal[g * 3] * area[g];
				y += normal[g * 3 + 1] * area[g];
				z += normal[g * 3 + 2] * area[g];
			}
		}
		const l = long(x, y, z);
		out[c * 3] = l > 1e-12 ? x * (1 / l) : 0;
		out[c * 3 + 1] = l > 1e-12 ? y * (1 / l) : 1;
		out[c * 3 + 2] = l > 1e-12 ? z * (1 / l) : 0;
	}
	return out;
}
var Weld = class {
	at;
	lean;
	out = {
		pos: [],
		nor: [],
		info: [],
		idx: []
	};
	keys = [];
	table = (/* @__PURE__ */ new Int32Array(1024)).fill(-1);
	now = new Int32Array(KEYS);
	constructor(at, lean) {
		this.at = at;
		this.lean = lean;
	}
	hash(k, o) {
		let h = 0;
		for (let i = 0; i < KEYS; i++) h = Math.imul(h ^ k[o + i], 0x9e3779b1) ^ h >>> 15;
		return (h ^ h >>> 13) & this.table.length - 1;
	}
	grow() {
		this.table = new Int32Array(this.table.length * 2).fill(-1);
		const { table, keys } = this;
		for (let v = 0; v * KEYS < keys.length; v++) {
			let h = this.hash(keys, v * KEYS);
			while (table[h] >= 0) h = h + 1 & table.length - 1;
			table[h] = v;
		}
	}
	put(c, mat, edge, cav, rnd) {
		const { at, lean, now, keys, out: { pos, nor, info } } = this;
		const o = c * 3;
		for (let i = 0; i < 3; i++) {
			now[i] = Math.round(at[o + i] * GRID$1);
			now[i + 3] = Math.round(lean[o + i] * LEAN);
		}
		let h = this.hash(now, 0);
		for (let v = this.table[h]; v >= 0; v = this.table[h]) {
			const k = v * KEYS;
			if (keys[k] === now[0] && keys[k + 1] === now[1] && keys[k + 2] === now[2] && keys[k + 3] === now[3] && keys[k + 4] === now[4] && keys[k + 5] === now[5] && info[v * 4] === mat && info[v * 4 + 1] === edge && info[v * 4 + 2] === cav) return v;
			h = h + 1 & this.table.length - 1;
		}
		const v = pos.length / 3;
		this.table[h] = v;
		keys.push(now[0], now[1], now[2], now[3], now[4], now[5]);
		pos.push(at[o], at[o + 1], at[o + 2]);
		nor.push(lean[o], lean[o + 1], lean[o + 2]);
		info.push(mat, edge, cav, rnd);
		if (v * 2 > this.table.length) this.grow();
		return v;
	}
	tri(a, b, c, { mat, rnd }, cav, worn, want) {
		const { at } = this;
		const [i, j, k] = [
			a * 3,
			b * 3,
			c * 3
		];
		const ax = at[j] - at[i], ay = at[j + 1] - at[i + 1], az = at[j + 2] - at[i + 2];
		const bx = at[k] - at[i], by = at[k + 1] - at[i + 1], bz = at[k + 2] - at[i + 2];
		const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
		if (long(x, y, z) < 1e-9) return;
		const [p, q, r] = [
			this.put(a, mat, worn, cav, rnd),
			this.put(b, mat, worn, cav, rnd),
			this.put(c, mat, worn, cav, rnd)
		];
		if (x * want[0] + y * want[1] + z * want[2] >= 0) this.out.idx.push(p, q, r);
		else this.out.idx.push(p, r, q);
	}
	convex(from, n) {
		const { at } = this;
		for (let i = 0; i < 4; i++) {
			const a = (from + i) * 3, b = (from + (i + 1) % 4) * 3, c = (from + (i + 2) % 4) * 3;
			const ax = at[b] - at[a], ay = at[b + 1] - at[a + 1], az = at[b + 2] - at[a + 2];
			const bx = at[c] - at[b], by = at[c + 1] - at[b + 1], bz = at[c + 2] - at[b + 2];
			if ((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] < 0) return false;
		}
		return true;
	}
	fill(from, to, face, n) {
		const { at, out: { idx } } = this;
		const ids = [];
		for (let c = from; c < to; c++) ids.push(this.put(c, face.mat, 0, face.cav, face.rnd));
		if (ids.length === 3) idx.push(ids[0], ids[1], ids[2]);
		else if (ids.length === 4 && this.convex(from, n)) idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
		else {
			const [x, y, z] = cross(Math.abs(n[1]) < .9 ? [
				0,
				1,
				0
			] : [
				1,
				0,
				0
			], n);
			const l = 1 / long(x, y, z);
			const ax = [
				x * l,
				y * l,
				z * l
			];
			const ay = cross(n, ax);
			const flat = ids.map((_, i) => {
				const q = [
					at[(from + i) * 3],
					at[(from + i) * 3 + 1],
					at[(from + i) * 3 + 2]
				];
				return new Vector2(dot(q, ax), dot(q, ay));
			});
			for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) if ((flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[c].x - flat[a].x) * (flat[b].y - flat[a].y) >= 0) idx.push(ids[a], ids[b], ids[c]);
			else idx.push(ids[a], ids[c], ids[b]);
		}
	}
};
function strip(m, w) {
	const { vert, next } = m;
	for (const [a, b] of m.seams) {
		const fa = m.face(a), fb = m.face(b);
		const [na, nb] = [m.facing(a), m.facing(b)];
		const [near, far] = vert[b] === vert[a] ? [b, next[b]] : [next[b], b];
		const want = [
			na[0] + nb[0],
			na[1] + nb[1],
			na[2] + nb[2]
		];
		const cav = Math.min(fa.cav, fb.cav);
		const worn = fa.cav >= .5 || fb.cav >= .5 ? 0 : 1;
		const src = fa.cav <= fb.cav ? fa : fb;
		w.tri(a, next[a], far, src, cav, worn, want);
		w.tri(a, far, near, src, cav, worn, want);
	}
}
function fans(m, w) {
	const { vert, prev, own, mate } = m;
	const many = new Int32Array(m.p.pos.length);
	for (const v of vert) many[v]++;
	const met = new Uint8Array(many.length);
	for (let start = 0; start < vert.length; start++) {
		const v = vert[start];
		if (met[v]) continue;
		met[v] = 1;
		if (many[v] < 3) continue;
		const ring = [start];
		for (let q = start; ring.length <= many[v]; ring.push(q)) {
			const o = mate[prev[q]];
			if (o < 0 || own[o] === own[start]) break;
			q = m.sharing(start, own[o]);
		}
		if (ring.length < 3) continue;
		const want = [
			0,
			0,
			0
		];
		for (const q of ring) for (const k of [
			0,
			1,
			2
		]) want[k] += m.facing(q)[k];
		const src = m.face(start);
		const worn = ring.some((q) => m.face(q).cav >= .5) ? 0 : 1;
		for (let i = 1; i + 1 < ring.length; i++) w.tri(start, ring[i], ring[i + 1], src, src.cav, worn, want);
	}
}
function bake(p, bevel) {
	const m = new Mesh(p);
	const w = new Weld(chamfer(m, bevel), smooth$1(m));
	p.faces.forEach((f, i) => w.fill(m.from[i], m.from[i + 1], f, m.facing(m.from[i])));
	strip(m, w);
	fans(m, w);
	return w.out;
}
// src/mech/poly.ts
const add = (a, b) => [
	a[0] + b[0],
	a[1] + b[1],
	a[2] + b[2]
];
const mul = (a, k) => [
	a[0] * k,
	a[1] * k,
	a[2] * k
];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
	const l = len(a);
	return l > 1e-12 ? mul(a, 1 / l) : [
		0,
		1,
		0
	];
};
let seed = 7;
const reseed$6 = (n) => {
	seed = n;
};
const rnd$6 = () => {
	seed = Math.imul(seed, 1664525) + 0x3c6ef35f | 0;
	return (seed >>> 0) / 4294967296;
};
var Poly = class Poly {
	pos = [];
	faces = [];
	sides = 0;
	vert(p) {
		this.pos.push(p);
		return this.pos.length - 1;
	}
	face(v, mat, tag = "", cav = 0) {
		this.faces.push({
			v,
			mat,
			cav,
			rnd: rnd$6(),
			tag
		});
		return this.faces.length - 1;
	}
	cell(ring, side) {
		return this.faces[ring * this.sides + (side % this.sides + this.sides) % this.sides];
	}
	normal(f) {
		let n = [
			0,
			0,
			0
		];
		const p0 = this.pos[f.v[0]];
		for (let i = 1; i + 1 < f.v.length; i++) n = add(n, cross(sub(this.pos[f.v[i]], p0), sub(this.pos[f.v[i + 1]], p0)));
		return norm(n);
	}
	center(f) {
		let c = [
			0,
			0,
			0
		];
		for (const i of f.v) c = add(c, this.pos[i]);
		return mul(c, 1 / f.v.length);
	}
	pick(dir, tag) {
		const d = norm(dir);
		let best = this.faces[0];
		let score = -9;
		for (const f of this.faces) {
			if (tag !== void 0 && f.tag !== tag) continue;
			const s = dot(this.normal(f), d) + dot(this.center(f), d) * 1e-4;
			if (s > score) {
				score = s;
				best = f;
			}
		}
		return best;
	}
	pickAll(dir, min = .8) {
		const d = norm(dir);
		return this.faces.filter((f) => dot(this.normal(f), d) >= min);
	}
	near(p) {
		let best = this.faces[0];
		let score = 1e9;
		for (const f of this.faces) {
			const s = len(sub(this.center(f), p));
			if (s < score) {
				score = s;
				best = f;
			}
		}
		return best;
	}
	inset(f, amount, push = 0) {
		const n = this.normal(f);
		const c = f.v.length;
		const src = f.v.map((i) => this.pos[i]);
		const inner = [];
		for (let i = 0; i < c; i++) {
			const p = src[i];
			const a = norm(sub(p, src[(i + c - 1) % c]));
			const b = norm(sub(src[(i + 1) % c], p));
			const ia = cross(n, a);
			const ib = cross(n, b);
			const k = 1 + dot(ia, ib);
			const u = k > .15 ? mul(add(ia, ib), amount / k) : mul(ia, amount);
			inner.push(this.vert(add(add(p, u), mul(n, push))));
		}
		const outer = f.v.slice();
		for (let i = 0; i < c; i++) {
			const j = (i + 1) % c;
			this.face([
				outer[i],
				outer[j],
				inner[j],
				inner[i]
			], f.mat, "side", push < 0 ? .6 : 0);
		}
		f.v = inner;
		return f;
	}
	extrude(f, h, scale = 0) {
		return this.inset(f, scale, h);
	}
	panel(f, margin, depth = .05, gap = .03, mat) {
		const base = f.mat;
		this.inset(f, margin);
		const rim = this.faces.length;
		this.inset(f, .004, -depth);
		this.inset(f, Math.min(gap, .034));
		this.inset(f, .004, depth);
		for (let i = rim; i < this.faces.length; i++) {
			const g = this.faces[i];
			g.cav = 1;
			g.mat = base;
		}
		if (mat !== void 0) f.mat = mat;
		f.tag = "panel";
		f.cav = 0;
		f.rnd = rnd$6();
		return f;
	}
	recess(f, margin, depth, mat) {
		this.inset(f, margin);
		const wall = this.faces.length;
		this.inset(f, depth * .12, -depth);
		if (mat !== void 0 && depth > .09) for (let i = wall; i < this.faces.length; i++) this.faces[i].mat = mat;
		f.cav = .55;
		if (mat !== void 0) f.mat = mat;
		f.tag = "recess";
		return f;
	}
	clad(f, margin, height, dark) {
		const base = f.mat;
		this.inset(f, margin);
		const wall = this.faces.length;
		this.inset(f, .006, -.12);
		this.inset(f, .05);
		this.inset(f, .006, .12 + height);
		for (let i = wall; i < this.faces.length; i++) {
			const g = this.faces[i];
			g.cav = i < this.faces.length - f.v.length ? 1 : 0;
			g.mat = i < this.faces.length - f.v.length ? dark : base;
		}
		this.inset(f, height * .7, height * .55);
		f.mat = base;
		f.rnd = rnd$6();
		return f;
	}
	plateau(f, margin, height, slope = .5, mat) {
		this.inset(f, margin);
		this.inset(f, height * slope, height);
		if (mat !== void 0) f.mat = mat;
		return f;
	}
	insertOnEdge(a, b, at, skip) {
		for (const g of this.faces) {
			if (g === skip) continue;
			for (let i = 0; i < g.v.length; i++) {
				const p = g.v[i];
				const q = g.v[(i + 1) % g.v.length];
				if (p === a && q === b || p === b && q === a) {
					g.v.splice(i + 1, 0, at);
					return;
				}
			}
		}
	}
	cut(f, point, planeNormal) {
		const d = norm(planeNormal);
		const flat = (k) => Math.abs(k) < 1e-5 ? 0 : k;
		const side = f.v.map((i) => flat(dot(sub(this.pos[i], point), d)));
		const loop = [];
		const c = f.v.length;
		if (!side.some((k) => k > 0) || !side.some((k) => k < 0)) return [f];
		const on = [];
		for (let i = 0; i < c; i++) {
			const j = (i + 1) % c;
			if (side[i] === 0) on.push(i);
			loop.push({
				id: f.v[i],
				s: side[i]
			});
			if (side[i] * side[j] < 0) on.push(i);
		}
		if (on.length !== 2) return [f];
		const next = [];
		for (let i = 0; i < c; i++) {
			const j = (i + 1) % c;
			next.push(loop[i]);
			if (side[i] * side[j] < 0) {
				const t = side[i] / (side[i] - side[j]);
				const m = this.vert(mixv(this.pos[f.v[i]], this.pos[f.v[j]], t));
				this.insertOnEdge(f.v[i], f.v[j], m, f);
				next.push({
					id: m,
					s: 0
				});
			}
		}
		f.v = next.filter((q) => q.s >= 0).map((q) => q.id);
		const g = {
			v: next.filter((q) => q.s <= 0).map((q) => q.id),
			mat: f.mat,
			cav: f.cav,
			rnd: f.rnd,
			tag: f.tag,
			soft: f.soft
		};
		this.faces.push(g);
		return [f, g];
	}
	seam(point, planeNormal, width = .035, mat, filter) {
		const d = norm(planeNormal);
		for (const f of this.faces.slice()) {
			if (f.cav > 0 || filter && !filter(this.normal(f), f)) continue;
			this.cut(f, add(point, mul(d, -width / 2)), d);
			const r = this.cut(f, add(point, mul(d, width / 2)), d);
			if (r.length < 2) continue;
			const band = r[1];
			if (this.reach(band, point, d) > width * .51) continue;
			if (mat === void 0) {
				band.cav = .9;
				band.tag = "seam";
			} else band.mat = mat;
		}
		return this;
	}
	reach(f, point, d) {
		return Math.max(...f.v.map((i) => Math.abs(dot(sub(this.pos[i], point), d))));
	}
	strips(f, dir, n) {
		const d = norm(dir);
		const ds = f.v.map((i) => dot(this.pos[i], d));
		const lo = Math.min(...ds);
		const hi = Math.max(...ds);
		const out = [];
		let rest = f;
		for (let i = 1; i < n; i++) {
			const r = this.cut(rest, mul(d, lo + (hi - lo) * i / n), d);
			if (r.length < 2) break;
			out.push(r[1]);
			rest = r[0];
		}
		out.push(rest);
		return out;
	}
	vent(f, dir, n, depth, matSlat, matDark) {
		this.recess(f, .06, depth, matDark);
		for (const s of this.strips(f, dir, n)) {
			this.inset(s, .035);
			this.inset(s, .03, depth * .62);
			s.mat = matSlat;
			s.cav = .2;
		}
	}
	move(x, y, z) {
		this.pos = this.pos.map((p) => [
			p[0] + x,
			p[1] + y,
			p[2] + z
		]);
		return this;
	}
	wedge(y, side, slope, gap) {
		this.pos = this.pos.map((v) => {
			const far = Math.abs(v[1] - y) * slope + gap;
			return v[2] * side > far ? [
				v[0],
				v[1],
				far * side
			] : v;
		});
		return this;
	}
	scale(x, y = x, z = x) {
		this.pos = this.pos.map((p) => [
			p[0] * x,
			p[1] * y,
			p[2] * z
		]);
		if (x * y * z < 0) for (const f of this.faces) f.v.reverse();
		return this;
	}
	turn(x, y = 0, z = 0) {
		const m = new Matrix4().makeRotationZ(z).multiply(new Matrix4().makeRotationY(y)).multiply(new Matrix4().makeRotationX(x));
		const v = new Vector3();
		this.pos = this.pos.map((p) => {
			v.set(p[0], p[1], p[2]).applyMatrix4(m);
			return [
				v.x,
				v.y,
				v.z
			];
		});
		return this;
	}
	clone() {
		const p = new Poly();
		p.pos = this.pos.slice();
		p.sides = this.sides;
		p.faces = this.faces.map((f) => ({
			...f,
			v: f.v.slice()
		}));
		return p;
	}
	mirror() {
		return this.clone().scale(-1, 1, 1);
	}
	paint(mat, filter) {
		for (const f of this.faces) if (filter(this.normal(f), f)) f.mat = mat;
		return this;
	}
};
function loft(rings, mat, caps = [true, true]) {
	const p = new Poly();
	const n = rings[0].length;
	p.sides = n;
	const ids = rings.map((r) => r.map((v) => p.vert(v)));
	for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		p.face([
			ids[k][i],
			ids[k][j],
			ids[k + 1][j],
			ids[k + 1][i]
		], mat, `r${k}`);
	}
	if (caps[0]) p.face(ids[0].slice().reverse(), mat, "cap0");
	if (caps[1]) p.face(ids[ids.length - 1].slice(), mat, "cap1");
	let volume = 0;
	for (const f of p.faces) volume += dot(p.normal(f), p.center(f)) * area(p, f);
	if (volume < 0) for (const f of p.faces) f.v.reverse();
	return p;
}
function area(p, f) {
	let a = [
		0,
		0,
		0
	];
	const o = p.pos[f.v[0]];
	for (let i = 1; i + 1 < f.v.length; i++) a = add(a, cross(sub(p.pos[f.v[i]], o), sub(p.pos[f.v[i + 1]], o)));
	return len(a) / 2;
}
function octagon(r) {
	const c = r.c ?? .25;
	const [fr, fl, bl, br] = typeof c === "number" ? [
		c,
		c,
		c,
		c
	] : c;
	const w = r.w / 2;
	const d = r.d / 2;
	const x = r.x ?? 0;
	const z = r.z ?? 0;
	const fw = w * (r.front ?? 1);
	const at = (px, pz) => [
		x + px,
		r.y + (r.tilt ?? 0) * pz,
		z + pz
	];
	return [
		at(fw - fr, d),
		at(-fw + fl, d),
		at(-w, d - fl),
		at(-w, -d + bl),
		at(-w + bl, -d),
		at(w - br, -d),
		at(w, -d + br),
		at(w, d - fr)
	];
}
const hull = (rings, mat) => loft(rings.map(octagon), mat);
function offset2(poly, amount) {
	let a = 0;
	poly.forEach((p, i) => {
		const q = poly[(i + 1) % poly.length];
		a += p[0] * q[1] - q[0] * p[1];
	});
	const s = a > 0 ? 1 : -1;
	return poly.map((p, i) => {
		const o = poly[(i + poly.length - 1) % poly.length];
		const q = poly[(i + 1) % poly.length];
		const la = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
		const lb = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
		const ax = -(p[1] - o[1]) / la * s;
		const ay = (p[0] - o[0]) / la * s;
		const bx = -(q[1] - p[1]) / lb * s;
		const by = (q[0] - p[0]) / lb * s;
		const k = Math.max(.35, 1 + ax * bx + ay * by);
		return [p[0] + (ax + bx) * amount / k, p[1] + (ay + by) * amount / k];
	});
}
function slab(profile, thick, mat, o = {}) {
	const inset = o.inset ?? thick * .3;
	const sh = o.shoulder ?? thick * .3;
	const back = o.back ?? inset;
	const bs = o.backShoulder ?? sh;
	const h = thick / 2;
	const axis = o.axis ?? "x";
	const place = (p, k) => axis === "x" ? [
		k,
		p[1],
		p[0]
	] : axis === "z" ? [
		p[0],
		p[1],
		k
	] : [
		p[0],
		k,
		p[1]
	];
	const layers = [];
	if (back > 0) layers.push([offset2(profile, back), -h]);
	layers.push([profile, back > 0 ? -h + bs : -h]);
	layers.push([profile, inset > 0 ? h - sh : h]);
	if (inset > 0) layers.push([offset2(profile, inset), h]);
	return loft(layers.map(([p, k]) => p.map((q) => place(q, k))), mat);
}
function lathe(profile, n, mat, axis = "y", caps = [true, true]) {
	return soften(loft(profile.map(([r, h]) => Array.from({ length: n }, (_, i) => {
		const a = i / n * Math.PI * 2;
		const u = Math.cos(a) * Math.max(r, 5e-4);
		const v = Math.sin(a) * Math.max(r, 5e-4);
		return axis === "y" ? [
			u,
			h,
			v
		] : axis === "x" ? [
			h,
			u,
			v
		] : [
			u,
			v,
			h
		];
	})), mat, caps));
}
function soften(p) {
	for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
	return p;
}
function tube(path, r, mat, n = 8) {
	const rings = [];
	let side = [
		1,
		0,
		0
	];
	path.forEach((p, i) => {
		const t = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
		if (Math.abs(dot(side, t)) > .95) side = Math.abs(t[1]) < .9 ? [
			0,
			1,
			0
		] : [
			0,
			0,
			1
		];
		side = norm(sub(side, mul(t, dot(side, t))));
		const up = cross(t, side);
		rings.push(Array.from({ length: n }, (_, k) => {
			const a = k / n * Math.PI * 2;
			return add(p, add(mul(side, Math.cos(a) * r), mul(up, Math.sin(a) * r)));
		}));
	});
	return soften(loft(rings, mat));
}
// src/mech/build.ts
const MAT = {
	main: 0,
	second: 1,
	accent: 2,
	frame: 3,
	steel: 4,
	rubber: 5,
	eye: 6,
	heat: 7,
	trim: 8,
	brass: 9,
	mark: 10,
	gun: 11,
	edge: 12,
	deep: 13
};
function placed$1(poly, o) {
	if (!o.rot && !o.at) return poly;
	const q = poly.clone();
	if (o.rot) q.turn(...o.rot);
	if (o.at) q.move(...o.at);
	return q;
}
var Builder = class {
	id;
	palette;
	bones = [];
	parts = [];
	pieces = [];
	count = 0;
	constructor(id, palette, seed) {
		this.id = id;
		this.palette = palette;
		reseed$6(seed);
	}
	joint(name, parent, at) {
		this.bones.push({
			name,
			parent,
			at
		});
	}
	frame(bone, poly, o = {}) {
		const bi = this.bones.findIndex((b) => b.name === bone);
		if (bi < 0) throw new Error(`bone ${bone}`);
		const from = this.count;
		const to = this.add(bake(placed$1(poly, o), o.bevel ?? .045), bi);
		this.parts.push({
			bone,
			name: o.name ?? "",
			armor: false,
			from,
			to
		});
	}
	add(of, bone) {
		this.pieces.push({
			of,
			bone
		});
		return this.count += of.pos.length / 3;
	}
	geometry() {
		const n = this.count;
		const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3);
		const surf = new Float32Array(n * 4), wear = new Float32Array(n * 2), look = new Float32Array(n * 4);
		const skin = new Uint32Array(n);
		const index = new Uint32Array(this.pieces.reduce((sum, { of }) => sum + of.idx.length, 0));
		const rest = this.restMatrices();
		const v = new Vector3();
		const paints = /* @__PURE__ */ new Map();
		const paint = (m) => {
			let found = paints.get(m);
			if (!found) {
				const p = this.palette[m];
				paints.set(m, found = {
					c: new Color(p.color),
					p
				});
			}
			return found;
		};
		let at = 0;
		let tri = 0;
		for (const { of: { pos, nor, info, idx }, bone } of this.pieces) {
			position.set(pos, at * 3);
			normal.set(nor, at * 3);
			for (const q of idx) index[tri++] = q + at;
			for (let k = 0; k * 3 < pos.length; k++, at++) {
				const { c, p } = paint(info[k * 4]);
				const edge = info[k * 4 + 1], cav = info[k * 4 + 2];
				color[at * 3] = c.r;
				color[at * 3 + 1] = c.g;
				color[at * 3 + 2] = c.b;
				surf[at * 4] = p.rough;
				surf[at * 4 + 1] = p.metal;
				surf[at * 4 + 2] = p.glow ?? 0;
				surf[at * 4 + 3] = info[k * 4 + 3];
				wear[at * 2] = edge;
				wear[at * 2 + 1] = cav;
				look[at * 4] = 1 - wear[at * 2 + 1] * .7;
				look[at * 4 + 1] = edge;
				look[at * 4 + 2] = p.rust ?? 0;
				look[at * 4 + 3] = p.clear ?? 0;
				v.fromArray(position, at * 3).applyMatrix4(rest[bone]).toArray(position, at * 3);
				skin[at] = bone;
			}
		}
		const g = new BufferGeometry();
		g.setAttribute("position", new BufferAttribute(position, 3));
		g.setAttribute("normal", new BufferAttribute(normal, 3));
		g.setAttribute("aColor", new BufferAttribute(color, 3));
		g.setAttribute("aSurf", new BufferAttribute(surf, 4));
		g.setAttribute("aWear", new BufferAttribute(wear, 2));
		g.setAttribute("aLook", new BufferAttribute(look, 4));
		g.setAttribute("skinIndex", new BufferAttribute(skin, 1));
		g.setIndex(new BufferAttribute(index, 1));
		return g;
	}
	restMatrices() {
		const out = [];
		const one = new Vector3(1, 1, 1);
		this.bones.forEach((b, i) => {
			const m = new Matrix4().compose(new Vector3(...b.at), new Quaternion().setFromEuler(new Euler()), one);
			if (b.parent) m.premultiply(out[this.bones.findIndex((q) => q.name === b.parent)]);
			out[i] = m;
		});
		return out;
	}
};
// src/view/coats.ts
const BANDS = [
	"side",
	"sheer",
	"boot",
	"foot"
];
const SHIPS = [
	{
		side: 4019304,
		sheer: 0xd6cab2,
		boot: 0xd6cab2,
		foot: 0xa2563f
	},
	{
		side: 0xcfc3ab,
		sheer: 4949122,
		boot: 4949122,
		foot: 9719868
	},
	{
		side: 0xb05e42,
		sheer: 3814197,
		boot: 0xd8ccb4,
		foot: 4865852
	},
	{
		side: 5671557,
		sheer: 0xd6cab2,
		boot: 3814197,
		foot: 0xa2563f
	},
	{
		side: 0xc8ab68,
		sheer: 4019304,
		boot: 0xd8ccb4,
		foot: 7031360
	},
	{
		side: 8688538,
		sheer: 0xa8543e,
		boot: 0xd6cab2,
		foot: 9391419
	}
];
const FIRST = 20;
const coat = (ship, band) => FIRST + ship * BANDS.length + BANDS.indexOf(band);
const LIVERIES = Object.fromEntries(SHIPS.flatMap((c, ship) => BANDS.map((band) => [coat(ship, band), {
	color: c[band],
	rough: .8,
	metal: 0,
	rust: 1
}])));
const CRATES = [
	4610408,
	0xc6bca8,
	0x9a6450,
	6458502,
	0xbda674,
	9082264,
	7630938,
	7163717
];
const STOWED = 60;
const CRATE_COATS = CRATES.length;
const crateCoat = (k) => STOWED + k % CRATES.length;
const STOWAGE = Object.fromEntries(CRATES.map((color, k) => [crateCoat(k), {
	color,
	rough: .78,
	metal: 0,
	rust: .4
}]));
const REEF = {
	tube: 50,
	pale: 51,
	lip: 52,
	brain: 53,
	gloom: 54,
	stalk: 55,
	bud: 56,
	silt: 57
};
const CORALS = Object.fromEntries([
	["tube", 0xb49a70],
	["pale", 0xa4b09c],
	["lip", 0xd8ccb2],
	["brain", 8624270],
	["gloom", 5919559],
	["stalk", 0xb39c7c],
	["bud", 0xe2d8c4],
	["silt", 0xa0a899]
].map(([name, color]) => [REEF[name], {
	color,
	rough: .86,
	metal: 0
}]));
const shipOf = (coat) => Math.floor((coat - FIRST) / BANDS.length);
const PALE = 144;
const isPale = (coat) => (STOWAGE[coat].color >> 8 & 255) > PALE;
const YARD = {
	timber: 80,
	weathered: 81,
	tin: 82,
	net: 83,
	canvas: 84,
	warning: 85,
	glass: 86
};
const WORKS = {
	[YARD.timber]: {
		color: 0x9a8570,
		rough: .92,
		metal: 0
	},
	[YARD.weathered]: {
		color: 7694170,
		rough: .94,
		metal: 0
	},
	[YARD.tin]: {
		color: 7312273,
		rough: .7,
		metal: .1,
		rust: .7
	},
	[YARD.net]: {
		color: 7113344,
		rough: .95,
		metal: 0
	},
	[YARD.canvas]: {
		color: 0xc2b69e,
		rough: .95,
		metal: 0
	},
	[YARD.warning]: {
		color: 0xac6f56,
		rough: .7,
		metal: 0,
		rust: .5
	},
	[YARD.glass]: {
		color: 0xf2ead2,
		rough: .2,
		metal: 0,
		glow: .25
	}
};
const COATS = {
	...LIVERIES,
	...STOWAGE,
	...CORALS,
	...WORKS
};
const BY_TAG = {
	saltstack: MAT.trim,
	windpump: YARD.timber,
	salthouse: YARD.weathered,
	scaffold: YARD.net,
	floodlight: YARD.canvas,
	reef: REEF.tube,
	coral: REEF.stalk,
	gantry: MAT.accent,
	bollard: MAT.second
};
function coatsOf(stage) {
	const ships = stage.solids.filter((s) => s.tag === "hull");
	return stage.solids.map((s, i) => {
		if (s.tag === "container") return crateCoat(i * 5 + (i >> 1));
		return s.tag === "hull" ? coat(ships.indexOf(s) % SHIPS.length, "side") : BY_TAG[s.tag] ?? MAT.main;
	});
}
// src/mech/kit.ts
function merge(...list) {
	const out = new Poly();
	for (const p of list) {
		const base = out.pos.length;
		out.pos.push(...p.pos);
		out.faces.push(...p.faces.map((f) => ({
			...f,
			v: f.v.map((i) => i + base)
		})));
	}
	return out;
}
function rod(a, b, r, mat = MAT.steel, n = 12) {
	return tube([a, b], r, mat, n);
}
function bolts(at, r, dir, mat = MAT.steel) {
	return merge(...at.map((p) => lathe([
		[r, -r * .4],
		[r, r * .35],
		[r * .7, r * .6]
	], 6, mat, dir).move(...p)));
}
function grille(w, h, d, n, mat = MAT.frame, slat = MAT.steel) {
	const p = hull([{
		y: -h / 2,
		w,
		d,
		c: Math.min(w, d) * .12
	}, {
		y: h / 2,
		w,
		d,
		c: Math.min(w, d) * .12
	}], mat);
	p.vent(p.pick([
		0,
		0,
		1
	]), [
		0,
		1,
		0
	], n, .14, slat, MAT.deep);
	return p;
}
// src/view/hulk.ts
const { main: main$3, second: second$3, accent: accent$3, frame: frame$4, steel: steel$5, trim: trim$3, deep: deep$5, mark: mark$5, rubber: rubber$3 } = MAT;
const noise = (n) => {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
};
function hulk(b, at, yaw, roll, seed, plate = main$3, pass = false) {
	const H = 46;
	const put = (p, bevel) => b.place(p.turn(roll * .28, 0, roll), at, yaw, { bevel });
	const beam = (z) => {
		const t = (z + 150) / 300;
		return 25 * (t < .14 ? .74 + t / .14 * .26 : t > .66 ? Math.max(.03, 1 - ((t - .66) / .34) ** 1.9) : 1);
	};
	const sheer = (z) => H + 14 * Math.max(0, (z - 40) / 110) ** 1.7 + 5 * Math.max(0, (-z - 90) / 60) ** 2;
	const section = (z) => {
		const w = beam(z);
		const h = sheer(z);
		const rise = Math.max(0, (z - 96) / 54) ** 2 * 15 + Math.max(0, (-z - 108) / 42) ** 2 * 17;
		const flare = Math.max(0, (z - 50) / 100);
		const rake = Math.max(0, z - 110) * .5;
		const right = [
			[w * .42, rise],
			[w * (.86 - flare * .35), rise + 5],
			[w * (1 - flare * .32), rise + 13],
			[w * (1 - flare * .12), h * .62],
			[w, h]
		];
		return [...right.map(([x, y]) => [
			x,
			y,
			z + rake * (y / h)
		]), ...right.slice().reverse().map(([x, y]) => [
			-x,
			y,
			z + rake * (y / h)
		])];
	};
	const skin = (from, to, n, torn) => {
		const p = loft(Array.from({ length: n + 1 }, (_, i) => {
			const z = from + (to - from) * i / n;
			const ragged = torn < 0 ? i === 0 : torn > 0 ? i === n : false;
			return section(z).map((p, k) => ragged ? [
				p[0],
				p[1],
				p[2] + torn * 9 * (noise(k * 3.1 + seed) - .3)
			] : p);
		}), plate);
		for (let k = 0; k < n; k++) for (const i of [
			2,
			3,
			5,
			6
		]) {
			const f = p.cell(k, i);
			const r = noise(k * 7.7 + i * 3.3 + seed);
			if (r < .1 && i !== 5) p.recess(f, 2.2, 3, deep$5);
			else if (r < .75) p.panel(f, .5, .35, .12);
		}
		for (const f of p.faces.slice()) if (f.tag === "cap0" || f.tag === "cap1") {
			if (f.tag === "cap0" && torn < 0 || f.tag === "cap1" && torn > 0) p.recess(f, 1.6, 26, deep$5);
		}
		p.seam([
			0,
			15,
			0
		], [
			0,
			1,
			0
		], 2.2, accent$3, (m) => Math.abs(m[1]) < .7);
		p.seam([
			0,
			6.5,
			0
		], [
			0,
			1,
			0
		], 13, second$3, (m) => Math.abs(m[1]) < .8);
		put(p, .3);
	};
	skin(-150, -18, 9, 1);
	skin(26, 150, 9, -1);
	const bones = [];
	for (let z = -22; z <= 32; z += 5.4) {
		if (pass && z > -17 && z < 25) continue;
		const s = section(z);
		const cut = .45 + .55 * noise(z + seed);
		for (const e of [1, -1]) {
			const pts = s.slice(0, 5).map(([x, y, q]) => [
				x * e * .97,
				y,
				q
			]);
			const keep = Math.max(2, Math.round(pts.length * (e > 0 ? cut : 1)));
			bones.push(tube(pts.slice(0, keep), .62, frame$4, 7));
		}
		bones.push(rod([
			-beam(z) * .42,
			.6,
			z
		], [
			beam(z) * .42,
			.6,
			z
		], .7, frame$4, 7));
		if (noise(z * 2 + seed) > .45) bones.push(rod([
			-beam(z) * .95,
			30,
			z
		], [
			beam(z) * .95,
			29,
			z
		], .5, frame$4, 7));
	}
	if (!pass) for (const x of [
		-20,
		0,
		20
	]) bones.push(rod([
		x,
		x ? 14 : .4,
		-26
	], [
		x,
		x ? 14 : .4,
		34
	], .8, steel$5, 7));
	if (!pass) bones.push(tube([
		[
			-24,
			34,
			-20
		],
		[
			-23,
			31,
			2
		],
		[
			-26,
			24,
			20
		]
	], .7, steel$5, 7), tube([
		[
			24,
			H,
			-20
		],
		[
			25,
			40,
			-8
		],
		[
			29,
			30,
			2
		]
	], .6, steel$5, 7));
	put(merge(...bones), .04);
	const decks = [];
	let y = sheer(-104) - 2;
	for (const [w, d, h] of [
		[
			41,
			46,
			9
		],
		[
			37,
			38,
			8
		],
		[
			33,
			30,
			8
		],
		[
			29,
			21,
			9
		]
	]) {
		const p = hull([{
			y,
			w,
			d,
			z: -106,
			c: 1.4
		}, {
			y: y + h,
			w: w - .6,
			d: d - .6,
			z: -106,
			c: 1.4
		}], mark$5);
		const wheel = w === 29;
		for (const dir of [
			[
				0,
				0,
				1
			],
			[
				1,
				0,
				0
			],
			[
				-1,
				0,
				0
			],
			[
				0,
				0,
				-1
			]
		]) {
			const f = p.pick(dir);
			if (wheel) for (const q of p.strips(f, [
				0,
				1,
				0
			], 3).slice(1, 2)) p.strips(q, dir[2] ? [
				1,
				0,
				0
			] : [
				0,
				0,
				1
			], 7).forEach((g) => p.recess(g, .35, .6, deep$5));
			else p.strips(f, dir[2] ? [
				1,
				0,
				0
			] : [
				0,
				0,
				1
			], Math.round((dir[2] ? w : d) / 4.6)).forEach((g, i) => noise(i * 5.3 + w + dir[0]) < .62 ? p.recess(g, 1.4, .5, deep$5) : p.panel(g, .5, .15));
		}
		decks.push(p, slab([
			[-d / 2 - 1.4, y + h],
			[d / 2 + 1.4, y + h],
			[d / 2 + 1.4, y + h + .7],
			[-d / 2 - 1.4, y + h + .7]
		], w + 3.4, trim$3, { inset: .1 }).move(0, 0, -106));
		const rails = [];
		for (const e of [-1, 1]) {
			for (const u of [1, 1.9]) rails.push(tube([[
				e * (w / 2 + 1.4),
				y + h + .7 + u,
				-106 - d / 2
			], [
				e * (w / 2 + 1.4),
				y + h + .7 + u - (noise(w + e) > .5 ? .8 : 0),
				-106 + d / 2
			]], .11, steel$5, 5));
			for (let q = 0; q <= d; q += 4) rails.push(rod([
				e * (w / 2 + 1.4),
				y + h + .7,
				-106 - d / 2 + q
			], [
				e * (w / 2 + 1.4),
				y + h + 2.6,
				-106 - d / 2 + q
			], .1, steel$5, 5));
		}
		put(merge(...rails), .01);
		y += h + .7;
	}
	const foot = sheer(-138);
	for (const [w, d, from, to] of [[
		23,
		23,
		-2,
		10
	], [
		16,
		21.6,
		10,
		20.8
	]]) {
		const p = hull([{
			y: foot + from,
			w,
			d,
			z: -135.4,
			c: 1.4
		}, {
			y: foot + to,
			w: w - .8,
			d: d - .8,
			z: -135.4,
			c: 1.4
		}], mark$5);
		for (const dir of [
			[
				1,
				0,
				0
			],
			[
				-1,
				0,
				0
			],
			[
				0,
				0,
				-1
			]
		]) p.strips(p.pick(dir), dir[2] ? [
			1,
			0,
			0
		] : [
			0,
			0,
			1
		], dir[2] ? 3 : 4).forEach((g, i) => i % 2 ? p.recess(g, 1.2, .5, deep$5) : p.panel(g, .5, .15));
		decks.push(p);
	}
	put(merge(...decks), .12);
	const funnel = loft([
		0,
		1,
		2,
		3
	].map((k) => Array.from({ length: 18 }, (_, i) => {
		const a = i / 18 * Math.PI * 2;
		return [
			Math.cos(a) * (6.4 - k * .3),
			k * 8,
			Math.sin(a) * (9.4 - k * .5) - k * 1.4
		];
	})), second$3);
	for (const f of funnel.faces) if (f.tag[0] === "r") f.soft = true;
	funnel.seam([
		0,
		17,
		0
	], [
		0,
		1,
		0
	], 5, accent$3);
	funnel.recess(funnel.pick([
		0,
		1,
		0
	], "cap1"), .8, 4, deep$5);
	put(merge(funnel.move(0, foot + 20, -134), rod([
		0,
		y,
		-104
	], [
		1.5,
		y + 30,
		-106
	], .8, frame$4, 8), rod([
		-9,
		y + 19,
		-105
	], [
		10,
		y + 21,
		-105
	], .4, frame$4, 6), hull([{
		y: y + 9,
		w: 11,
		d: 1.4,
		z: -103,
		c: .3
	}, {
		y: y + 11,
		w: 11,
		d: 1.4,
		z: -103,
		c: .3
	}], trim$3)), .08);
	const gear = [];
	for (const z of [-58, 62]) {
		const h = sheer(z);
		const lean = z > 0 ? 9 : 0;
		for (const e of [-1, 1]) gear.push(lathe([
			[1.6, 0],
			[1.3, 34],
			[.8, 38]
		], 12, accent$3, "y").turn(0, 0, -lean * .02).move(e * 13, h - 1, z));
		gear.push(rod([
			-13,
			h + 30,
			z
		], [
			13 + lean * .7,
			h + 30,
			z
		], 1, accent$3, 8), rod([
			-12,
			h + 5,
			z
		], [
			-9,
			h + 24,
			z + 46
		], .7, accent$3, 8), rod([
			13,
			h + 5,
			z
		], [
			21,
			h + 2,
			z - 40
		], .7, accent$3, 8), rod([
			-12,
			h + 32,
			z
		], [
			-9,
			h + 24,
			z + 46
		], .16, rubber$3, 5));
		gear.push(hull([{
			y: h - 1,
			w: 24,
			d: 20,
			z: z + 26 * Math.sign(z + 1),
			c: 1
		}, {
			y: h + 4,
			w: 24,
			d: 20,
			z: z + 26 * Math.sign(z + 1),
			c: 1
		}], trim$3));
	}
	const z0 = 139;
	gear.push(rod([
		0,
		sheer(z0),
		z0
	], [
		0,
		sheer(z0) + 17,
		142
	], .5, steel$5, 7));
	for (const e of [-1, 1]) {
		const x = e * beam(118) * .98;
		const h = sheer(118) - 13;
		gear.push(rod([
			x,
			h,
			122
		], [
			x + e * 1.2,
			h - 15,
			124
		], .9, steel$5, 8), tube([
			[
				x + e * 1.2,
				h - 13,
				117
			],
			[
				x + e * 1.2,
				h - 17,
				124
			],
			[
				x + e * 1.2,
				h - 13,
				131
			]
		], .9, steel$5, 8));
		gear.push(tube([
			[
				x + e,
				h - 2,
				122
			],
			[
				x + e * 3,
				h - 26,
				128
			],
			[
				x + e * 9,
				1,
				137
			],
			[
				x + e * 26,
				0,
				150
			]
		], .42, frame$4, 7));
	}
	for (let q = 0; q < 24; q++) gear.push(rod([
		beam(-70) + .3,
		8 + q * 1.6,
		-71
	], [
		beam(-70) + .3,
		8 + q * 1.6,
		-68.6
	], .12, steel$5, 5));
	put(merge(...gear), .05);
}
function vertebra(b, at, yaw, hx, hz, h) {
	const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
	const soft = (p) => {
		for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
		return p;
	};
	const r = h * .42;
	const spool = soft(loft(Array.from({ length: 13 }, (_, k) => {
		const t = k / 12;
		const w = 1.1 - .26 * Math.sin(t * Math.PI) ** .8 - (k === 0 || k === 12 ? .1 : 0);
		return ring(28, (a) => [
			Math.cos(a) * hx * .98 * w * (1 + .03 * Math.sin(a * 5 + k)),
			r + Math.sin(a) * r * w,
			-hz + 2 * hz * t
		]);
	}), main$3));
	for (const f of spool.faces.slice()) if (f.tag === "cap0" || f.tag === "cap1") {
		spool.recess(f, hx * .16, .6, second$3);
		spool.recess(f, hx * .3, .5, second$3);
	}
	const wing = (e) => soft(loft(Array.from({ length: 10 }, (_, k) => {
		const t = k / 9;
		const w = hz * (.62 - .2 * Math.sin(t * Math.PI) + (t > .8 ? .1 : 0));
		const d = 2.3 * (1 - .62 * t);
		return ring(16, (a) => [
			e * (hx * .7 + t * hx * 1.55),
			r * 1.1 + t * t * h * .22 - t * h * .1 + Math.sin(a) * d * e,
			Math.cos(a) * w - t * hz * .4
		]);
	}), main$3));
	const spine = soft(loft(Array.from({ length: 12 }, (_, k) => {
		const t = k / 11;
		const w = hz * (.72 - .28 * Math.sin(t * Math.PI) + (t > .85 ? .12 : 0));
		const d = 2.6 * (1 - .5 * t);
		return ring(16, (a) => [
			Math.cos(a) * d,
			h * .78 + t * h * .86,
			-Math.sin(a) * w - t * t * hz * .9
		]);
	}), main$3));
	for (const p of [
		spool,
		wing(1),
		wing(-1),
		spine
	]) b.place(p, at, yaw, { bevel: .12 });
}
function shed(b, at, yaw, kind, seed) {
	const list = [];
	const W = 74 + noise(seed) * 34;
	const D = 58;
	if (kind === 0) {
		const h = 23;
		const p = slab([
			[-W / 2, 0],
			[W / 2, 0],
			[W / 2, h],
			[0, 40],
			[-W / 2, h]
		], D, main$3, {
			axis: "z",
			inset: 0
		});
		b.place(p, at, yaw, { bevel: .2 });
		const front = [];
		for (const e of [-1, 1]) {
			const z = e * (D / 2);
			const door = hull([{
				y: 0,
				w: 22,
				d: .8,
				z,
				c: .1
			}, {
				y: 19,
				w: 22,
				d: .8,
				z,
				c: .1
			}], frame$4);
			door.recess(door.pick([
				0,
				0,
				e
			]), 1, .5, deep$5);
			front.push(door, hull([{
				y: 0,
				w: 9,
				d: 1.4,
				x: -7,
				z: z + e * .9,
				c: .1
			}, {
				y: 18.4,
				w: 9,
				d: 1.4,
				x: -7,
				z: z + e * .9,
				c: .1
			}], accent$3));
			for (const x of [
				-W * .36,
				-W * .25,
				W * .25,
				W * .36
			]) {
				const q = hull([{
					y: 9,
					w: 6,
					d: .8,
					x,
					z,
					c: .1
				}, {
					y: 18,
					w: 6,
					d: .8,
					x,
					z,
					c: .1
				}], trim$3);
				q.strips(q.pick([
					0,
					0,
					e
				]), [
					0,
					1,
					0
				], 3).forEach((g) => q.recess(g, .3, .4, deep$5));
				front.push(q);
			}
			front.push(lathe([
				[.4, z - .8],
				[4.4, z - .8],
				[4.4, z + .8],
				[.4, z + .8]
			], 18, deep$5, "z").move(0, 30, 0));
		}
		for (let k = 0; k < 9; k++) for (const e of [-1, 1]) front.push(rod([
			0,
			40.5,
			-29 + k * D / 8
		], [
			e * W / 2 + e * 1.4,
			22.4,
			-29 + k * D / 8
		], .5, k % 4 === 1 ? accent$3 : trim$3, 6));
		front.push(hull([{
			y: 38,
			w: 7,
			d: D * .7,
			c: .4
		}, {
			y: 44,
			w: 7,
			d: D * .7,
			c: .4
		}], second$3));
		b.place(merge(...front), at, yaw, { bevel: .06 });
		return;
	}
	const bays = 4;
	const w = W / bays;
	const h = 21;
	for (let k = 0; k <= bays; k++) for (let j = 0; j <= 4; j++) list.push(rod([
		-W / 2 + k * w,
		0,
		-29 + j * D / 4
	], [
		-W / 2 + k * w,
		h,
		-29 + j * D / 4
	], .75, frame$4, 7));
	for (let j = 0; j <= 4; j++) {
		const z = -29 + j * D / 4;
		list.push(rod([
			-W / 2,
			h,
			z
		], [
			W / 2,
			h,
			z
		], .6, frame$4, 6));
		for (let k = 0; k < bays; k++) {
			const x = -W / 2 + k * w;
			if (kind === 2 && noise(k + j * 2.7 + seed) < .24) continue;
			list.push(rod([
				x,
				h,
				z
			], [
				x + 3,
				33,
				z
			], .55, frame$4, 6), rod([
				x + 3,
				33,
				z
			], [
				x + w,
				h,
				z
			], .55, frame$4, 6), rod([
				x + 3,
				33,
				z
			], [
				x + w * .5,
				h,
				z
			], .32, steel$5, 5), rod([
				x + w * .62,
				26,
				z
			], [
				x + w * .5,
				h,
				z
			], .32, steel$5, 5));
		}
	}
	b.place(merge(...list), at, yaw, { bevel: .04 });
	const cover = [];
	for (let k = 0; k < bays; k++) for (let j = 0; j < 4; j++) {
		const x = -W / 2 + k * w;
		const z = -29 + (j + .5) * D / 4;
		const r = noise(k * 3.7 + j * 1.9 + seed);
		if (r > (kind === 1 ? .24 : .62)) {
			const sag = r < .5 ? -1.6 : 0;
			const s = slab([
				[-(w - 3) / 2 - .4, 0],
				[(w - 3) / 2 + .6, 0],
				[(w - 3) / 2 + .6, .5],
				[-(w - 3) / 2 - .4, .5]
			], D / 4 - .3, second$3, {
				axis: "z",
				inset: 0
			});
			const ang = Math.atan2(12, w - 3);
			cover.push(s.scale(1 / Math.cos(ang), 1, 1).turn(0, 0, -ang).move(x + 3 + (w - 3) / 2, 27.4 + sag, z));
		}
		if (r > .2) cover.push(slab([
			[0, h],
			[.4, h],
			[3.4, 33],
			[3, 33]
		], D / 4 - .6, r > .6 ? trim$3 : deep$5, {
			axis: "z",
			inset: 0
		}).move(x, 0, z));
	}
	for (const e of [-1, 1]) {
		for (let k = 0; k < 8; k++) {
			const r = noise(k * 9.1 + e + seed);
			if (r < (kind === 1 ? .12 : .5)) continue;
			const q = hull([{
				y: 0,
				w: w / 2 - .3,
				d: .7,
				x: -W / 2 + (k + .5) * (w / 2),
				z: e * D / 2,
				c: .08
			}, {
				y: h * (r > .6 ? 1 : .55),
				w: w / 2 - .3,
				d: .7,
				x: -W / 2 + (k + .5) * (w / 2),
				z: e * D / 2,
				c: .08
			}], k % 3 ? main$3 : second$3);
			if (r > .6) q.strips(q.pick([
				0,
				0,
				e
			]), [
				0,
				1,
				0
			], 4).forEach((g, i) => i === 2 ? q.recess(g, .8, .4, deep$5) : q.panel(g, .25, .1));
			cover.push(q);
		}
		for (let j = 0; j < 4; j++) if (noise(j + e * 7 + seed) > .3) cover.push(hull([{
			y: 0,
			w: .7,
			d: D / 4 - .3,
			x: e * W / 2,
			z: -29 + (j + .5) * D / 4,
			c: .08
		}, {
			y: h,
			w: .7,
			d: D / 4 - .3,
			x: e * W / 2,
			z: -29 + (j + .5) * D / 4,
			c: .08
		}], main$3));
	}
	b.place(merge(...cover), at, yaw, { bevel: .04 });
}
// src/view/dice.ts
function dice(seed) {
	let s = seed;
	const rnd = () => {
		s = Math.imul(s, 1664525) + 0x3c6ef35f | 0;
		return (s >>> 0) / 4294967296;
	};
	const span = (a, b) => a + (b - a) * rnd();
	const reseed = (n) => {
		s = n;
	};
	return {
		rnd,
		span,
		reseed
	};
}
// src/view/site.ts
const SITE = {
	cells: 512,
	side: 1024,
	reach: 16,
	layers: 4,
	tall: 90,
	gap: 32
};
const KIND = {
	fresh: 0,
	briny: .7,
	crust: .85,
	raked: 1
};
const FAR = 1e3;
const SPREAD = 34;
const EDGE = 490;
const FOOT = .92;
const { cells, side, reach } = SITE;
const pitch = side / cells;
const centre = (i) => ((i + .5) / cells - .5) * side;
const cellOf = (x) => Math.min(cells, Math.max(0, Math.round((x / side + .5) * cells)));
const chance = (i, k, salt) => {
	let h = Math.imul(i, 374761393) ^ Math.imul(k, 668265263) ^ Math.imul(salt, 0x7fffffed);
	h = Math.imul(h ^ h >>> 13, 0x4bf19f61);
	return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (a, b, x) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));
const roll = (x, z, size, salt) => {
	const [u, v] = [x / size, z / size];
	const [i, k] = [Math.floor(u), Math.floor(v)];
	const [a, b] = [smooth(u - i), smooth(v - k)];
	const top = chance(i, k, salt) * (1 - a) + chance(i + 1, k, salt) * a;
	const foot = chance(i, k + 1, salt) * (1 - a) + chance(i + 1, k + 1, salt) * a;
	return (top * (1 - b) + foot * b) * 2 - 1;
};
const curved = (path) => path.flatMap((p, i) => {
	const [o, q, r] = [
		path[i - 1] ?? p,
		path[i + 1],
		path[i + 2] ?? path[i + 1]
	];
	if (!q || !r) return [p];
	return Array.from({ length: 6 }, (_, k) => {
		const t = k / 6;
		const along = (n) => .5 * (2 * p[n] + (q[n] - o[n]) * t + (2 * o[n] - 5 * p[n] + 4 * q[n] - r[n]) * t * t + (3 * p[n] - o[n] - 3 * q[n] + r[n]) * t ** 3);
		return [along(0), along(1)];
	});
});
const field = () => new Float32Array(cells * cells).fill(FAR);
const lower = (out) => (i, d) => {
	if (d < out[i]) out[i] = d;
};
function press(x0, z0, x1, z1, away, mark) {
	const [i0, i1, k0, k1] = [
		cellOf(x0 - SPREAD),
		cellOf(x1 + SPREAD),
		cellOf(z0 - SPREAD),
		cellOf(z1 + SPREAD)
	];
	for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) mark(k * cells + i, away(centre(i), centre(k)));
}
function pressPath(out, path) {
	path.forEach((b, i) => {
		const a = path[i - 1];
		if (!a) return;
		const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
		const long = dx * dx + dz * dz;
		press(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), (x, z) => {
			const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / long));
			const [u, v] = [x - a[0] - dx * t, z - a[1] - dz * t];
			return Math.sqrt(u * u + v * v);
		}, lower(out));
	});
}
const topOf = (s) => s.t === "ramp" ? Math.max(s.h0, s.h1) : s.y1;
const grounded = (s) => s.t === "ramp" || s.y0 < 1 || s.tag === "ship.house";
const RUSTED = /^(hull|deck|ship\.(stern|bow))$/;
function pressSolid(s, mark) {
	const wide = s.t === "cyl" ? s.r : Math.sqrt(s.hx * s.hx + s.hz * s.hz);
	const [c, n] = s.t === "cyl" ? [1, 0] : [Math.cos(s.yaw), Math.sin(s.yaw)];
	press(s.x - wide, s.z - wide, s.x + wide, s.z + wide, (x, z) => {
		const [dx, dz] = [x - s.x, z - s.z];
		if (s.t === "cyl") return Math.sqrt(dx * dx + dz * dz) - s.r;
		const [u, v] = [Math.abs(dx * c - dz * n) - s.hx, Math.abs(dx * n + dz * c) - s.hz];
		const [p, q] = [Math.max(u, 0), Math.max(v, 0)];
		return Math.sqrt(p * p + q * q) + Math.min(Math.max(u, v), 0);
	}, mark);
}
const PANS = {
	turn: .21,
	across: [
		-600,
		-470,
		-352,
		-246,
		-128,
		-12,
		96,
		208,
		330,
		446,
		600
	],
	shortest: 112,
	longest: 178,
	bank: 3.6,
	wet: .5,
	bed: [27, 43],
	wall: 1.5
};
const HAUL = [[
	[460, -236],
	[300, -214],
	[168, -178],
	[72, -96],
	[-38, -44],
	[-150, -44],
	[-262, -8],
	[-352, -34],
	[-460, -84]
], [
	[104, 460],
	[128, 330],
	[118, 214],
	[52, 96],
	[36, 22],
	[44, -46],
	[72, -96]
]].map(curved);
const [cosine, sine] = [Math.cos(PANS.turn), Math.sin(PANS.turn)];
const column = (i) => {
	const long = PANS.shortest + (PANS.longest - PANS.shortest) * chance(i, 0, 11);
	return {
		left: PANS.across[i],
		right: PANS.across[i + 1],
		from: chance(i, 0, 12) * long,
		long
	};
};
const pan = (i, k) => {
	const { left, right, from, long } = column(i);
	const wet = chance(i, k, 14) < PANS.wet;
	return {
		from,
		long,
		k,
		salted: Math.min(1, Math.max(0, .5 - (left + right) / 2200 + (chance(i, k, 13) - .5) * .7)),
		use: wet ? "wet" : chance(i, k, 15) < .6 ? "raked" : "crust"
	};
};
function rakedBeds() {
	const out = [];
	for (let i = 0; i + 1 < PANS.across.length; i++) {
		const { left, right, from, long } = column(i);
		for (let k = Math.floor((from - EDGE) / long); k * long - from < EDGE; k++) {
			if (pan(i, k).use !== "raked") continue;
			for (let u = left + PANS.bed[0] / 2; u < right - PANS.bed[0] / 2; u += PANS.bed[0]) for (let v = k * long - from + PANS.bed[1] / 2; v < (k + 1) * long - from - PANS.bed[1] / 4; v += PANS.bed[1]) out.push([u * cosine + v * sine, v * cosine - u * sine]);
		}
	}
	return out.filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < 450);
}
const saltworks = () => {
	const walled = (v, long) => {
		const at = v / long - Math.floor(v / long);
		return Math.min(at, 1 - at) * long;
	};
	const known = /* @__PURE__ */ new Map();
	return {
		ways: HAUL,
		spot(x, z, o) {
			const [px, pz] = [x + roll(x, z, 74, 1) * 5 + roll(x, z, 17, 2) * 1.6, z + roll(x, z, 74, 3) * 5 + roll(x, z, 17, 4) * 1.6];
			const [u, v] = [px * cosine - pz * sine, px * sine + pz * cosine];
			const i = PANS.across.findIndex((edge) => u < edge) - 1;
			const { left, right, from, long } = column(i);
			const k = Math.floor((v + from) / long);
			const key = i * 64 + k + 32;
			const { use, salted } = known.get(key) ?? known.set(key, pan(i, k)).get(key);
			const wall = Math.min(u - left, right - u, walled(v + from, long)) - PANS.bank;
			const bed = Math.min(walled(u - left, PANS.bed[0]), walled(v + from, PANS.bed[1])) - PANS.wall;
			return {
				shore: Math.min(use === "raked" ? Math.min(wall, bed) : wall, o.way - 11, o.hill),
				kind: use === "wet" ? KIND.fresh + (KIND.briny - KIND.fresh) * salted : KIND[use],
				way: o.way + roll(x, z, 23, 5) * 1.2,
				stain: Math.exp(-Math.max(0, o.iron + roll(x, z, 9, 6) * 3) / 7),
				strew: 0
			};
		}
	};
};
const PLANS = { saltpan: saltworks };
function survey(stage, hues) {
	const plan = PLANS[stage.id]?.();
	const [ways, hills, solids, irons, shores] = [
		field(),
		field(),
		field(),
		field(),
		field()
	];
	for (const path of plan?.ways ?? []) pressPath(ways, path);
	const [tops, hue] = [new Float32Array(cells * cells), new Uint32Array(cells * cells)];
	stage.solids.forEach((s, own) => {
		if (s.t === "hill") press(s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r, (x, z) => Math.sqrt((x - s.x) ** 2 + (z - s.z) ** 2) - s.r * FOOT, lower(hills));
		if (s.t === "hill" || !grounded(s)) return;
		const [top, rusty] = [topOf(s), RUSTED.test(s.tag)];
		pressSolid(s, (i, d) => {
			if (rusty && d < irons[i]) irons[i] = d;
			const covers = d <= 0 && top >= tops[i];
			if (covers || d < solids[i] && tops[i] === 0) hue[i] = hues[own];
			if (d < solids[i]) solids[i] = d;
			if (covers) tops[i] = top;
		});
	});
	const layer = cells * cells * 4;
	const out = new Uint8Array(layer * SITE.layers);
	const byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
	for (let k = 0, i = 0; k < cells; k++) for (let j = 0; j < cells; j++, i++) {
		const [x, z] = [centre(j), centre(k)];
		const s = plan?.spot(x, z, {
			way: ways[i],
			iron: irons[i],
			hill: hills[i]
		}) ?? {
			shore: -reach,
			kind: 0,
			way: FAR,
			stain: 0,
			strew: 0
		};
		const shore = Math.min(reach, Math.max(-reach, Math.min(s.shore, EDGE - Math.max(Math.abs(x), Math.abs(z)))));
		shores[i] = shore;
		out.set([
			byte(.5 + shore / (2 * reach)),
			byte(s.kind),
			byte(s.way / reach),
			byte(s.stain)
		], i * 4);
		out.set([
			0,
			0,
			byte(ease(9, 0, solids[i])),
			byte(s.strew)
		], layer + i * 4);
		out.set([
			byte(tops[i] / SITE.tall),
			byte(solids[i] / SITE.gap),
			0,
			0
		], layer * 2 + i * 4);
		out.set([
			hue[i] >> 16,
			hue[i] >> 8 & 255,
			hue[i] & 255,
			255
		], layer * 3 + i * 4);
	}
	for (let k = 0; k < cells; k++) for (let j = 0; j < cells; j++) {
		const read = (a, b) => shores[Math.min(cells - 1, Math.max(0, b)) * cells + Math.min(cells - 1, Math.max(0, a))];
		const o = layer + (k * cells + j) * 4;
		out[o] = byte(.5 + (read(j + 1, k) - read(j - 1, k)) / (4 * pitch));
		out[o + 1] = byte(.5 + (read(j, k + 1) - read(j, k - 1)) / (4 * pitch));
	}
	return out;
}
// src/view/dressing.ts
const { main: main$2, second: second$2, accent: accent$2, frame: frame$3, steel: steel$4, rubber: rubber$2, trim: trim$2, mark: mark$4, deep: deep$4, eye } = MAT;
const { rnd: rnd$5, span: span$5, reseed: reseed$5 } = dice(11);
const block = (x, y, z, w, h, d, mat, c = .06) => hull([{
	y,
	w,
	d,
	x,
	z,
	c
}, {
	y: y + h,
	w,
	d,
	x,
	z,
	c
}], mat);
function truck() {
	const cab = slab([
		[2, .7],
		[2, 2],
		[2.3, 3],
		[3.9, 3],
		[4.4, 1.9],
		[4.4, .7]
	], 2.3, accent$2, { inset: .12 });
	for (const d of [1, -1]) cab.panel(cab.pick([
		d,
		0,
		0
	]), .3, .05, .05);
	return [
		cab,
		merge(slab([
			[3.98, 2.86],
			[4.42, 1.98],
			[4.3, 1.94],
			[3.84, 2.82]
		], 1.9, deep$4, { inset: 0 }), block(1.17, 2, 3.1, .04, .75, 1, deep$4, .01), block(-1.17, 2, 3.1, .04, .75, 1, deep$4, .01)),
		merge(block(0, .95, -1, 2.4, .25, 5.8, frame$3), block(1.15, 1.2, -1, .1, .8, 5.8, second$2), block(-1.15, 1.2, -1, .1, .8, 5.8, second$2), block(0, 1.2, -3.85, 2.3, .8, .1, second$2)),
		merge(...[
			3.3,
			-1.6,
			-2.9
		].flatMap((z) => [1.05, -1.05].map((x) => lathe([
			[.3, -.22],
			[.58, -.2],
			[.62, 0],
			[.58, .2],
			[.3, .22]
		], 14, rubber$2, "x").move(x, .6, z)))),
		merge(block(.1, 1.2, .6, 1.6, 1.2, 1.6, trim$2), block(-.2, 1.2, -1.7, 1.8, .9, 1.4, main$2), rod([
			-.8,
			1.5,
			-3.4
		], [
			.9,
			1.5,
			-3.2
		], .3, steel$4, 10))
	];
}
function lamp(h = 9) {
	return [merge(lathe([
		[.45, 0],
		[.45, .5],
		[.2, .7],
		[.12, h]
	], 8, frame$3, "y"), rod([
		0,
		h - .1,
		0
	], [
		1.9,
		h + .35,
		0
	], .08, frame$3, 6), hull([{
		y: h + .15,
		w: 1.1,
		d: .5,
		x: 2.1,
		c: .1
	}, {
		y: h + .45,
		w: .9,
		d: .36,
		x: 2.1,
		c: .1
	}], second$2), block(2.1, h + .1, 0, .8, .06, .3, eye, .02))];
}
function pole(h = 11) {
	return [merge(lathe([[.22, 0], [.16, h]], 7, second$2, "y"), block(0, h - 1.4, 0, 3, .18, .18, second$2, .03), block(0, h - 2.4, 0, 2.2, .16, .16, second$2, .03), ...[
		-1.35,
		-.6,
		.6,
		1.35
	].map((x) => lathe([
		[.1, 0],
		[.13, .12],
		[.06, .3]
	], 7, mark$4, "y").move(x, h - 1.22, 0)))];
}
function drums() {
	const list = [];
	const n = 3 + Math.floor(rnd$5() * 5);
	for (let i = 0; i < n; i++) {
		const d = lathe([
			[.27, 0],
			[.3, .03],
			[.3, .86],
			[.27, .89]
		], 12, [
			accent$2,
			second$2,
			main$2,
			trim$2
		][Math.floor(rnd$5() * 4)], "y");
		if (rnd$5() < .25) d.turn(Math.PI / 2, 0, 0).move(0, .3, 0);
		list.push(d.turn(0, span$5(0, 3), 0).move(span$5(-1.4, 1.4), 0, span$5(-1.2, 1.2)));
	}
	return [merge(...list)];
}
function spool() {
	const r = span$5(.9, 1.5);
	return [merge(lathe([
		[r, -.7],
		[r, -.6],
		[r * .68, -.58],
		[r * .7, .58],
		[r, .6],
		[r, .7]
	], 16, second$2, "x"), lathe([
		[r * .72, -.5],
		[r * .8, -.25],
		[r * .74, 0],
		[r * .82, .25],
		[r * .72, .5]
	], 16, rubber$2, "x")).move(0, r, 0)];
}
function stairs(h) {
	const n = Math.round(h / .32);
	const list = [];
	for (let i = 0; i < n; i++) list.push(block(0, (i + .8) * (h / n), i * .36, 1.1, .05, .32, steel$4, .01));
	for (const x of [-.6, .6]) list.push(rod([
		x,
		0,
		-.2
	], [
		x,
		h,
		n * .36
	], .07, frame$3, 5), rod([
		x,
		1,
		-.2
	], [
		x,
		h + 1,
		n * .36
	], .04, accent$2, 5));
	return [merge(...list)];
}
function shack() {
	const w = span$5(4, 6);
	const d = span$5(3.2, 4.4);
	const body = hull([{
		y: .4,
		w,
		d,
		c: .05
	}, {
		y: 3,
		w,
		d,
		c: .05
	}], second$2);
	for (const q of body.strips(body.pick([
		0,
		0,
		1
	]), [
		1,
		0,
		0
	], 9)) body.panel(q, .03, .04, .03);
	for (const q of body.strips(body.pick([
		1,
		0,
		0
	]), [
		0,
		0,
		1
	], 6)) body.panel(q, .03, .04, .03);
	return [
		body,
		slab([
			[-d / 2 - .5, 3.5],
			[0, 3.75],
			[d / 2 + .8, 3],
			[d / 2 + .8, 2.86],
			[0, 3.58],
			[-d / 2 - .5, 3.34]
		], w + .9, main$2, { inset: 0 }),
		merge(block(-w * .2, .4, d / 2 + .03, 1, 2.1, .08, frame$3), block(w * .24, 1.4, d / 2 + .03, 1.2, .9, .08, deep$4), block(w * .24, 1.3, d / 2 + .1, 1.4, .08, .2, mark$4), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod([
			x * w * .42,
			-.6,
			z * d * .4
		], [
			x * w * .42,
			.45,
			z * d * .4
		], .12, frame$3, 6))), rod([
			w * .4,
			3.2,
			-d * .2
		], [
			w * .4,
			5.4,
			-d * .2
		], .1, steel$4, 7), block(-w * .2, .1, d / 2 + .6, 1.4, .3, .9, trim$2))
	];
}
function pipes(l) {
	const list = [];
	for (const [z, r, m] of [
		[
			0,
			.42,
			trim$2
		],
		[
			.95,
			.3,
			second$2
		],
		[
			-.8,
			.22,
			accent$2
		]
	]) list.push(rod([
		-l / 2,
		.75,
		z
	], [
		l / 2,
		.75,
		z
	], r, m, 10));
	for (let x = -l / 2 + 1; x < l / 2; x += 4.2) list.push(block(x, 0, .1, .3, .4, 2.6, frame$3, .04), lathe([
		[.42, -.1],
		[.56, -.1],
		[.56, .1],
		[.42, .1]
	], 10, frame$3, "x").move(x + 1.8, .75, 0));
	return [merge(...list)];
}
function anchor(k) {
	return [merge(rod([
		0,
		0,
		0
	], [
		0,
		5,
		0
	], .32, frame$3, 8), rod([
		-1.5,
		4.3,
		0
	], [
		1.5,
		4.3,
		0
	], .2, frame$3, 8), tube([
		[
			-2.3,
			1.7,
			0
		],
		[
			-1.5,
			.3,
			0
		],
		[
			0,
			-.3,
			0
		],
		[
			1.5,
			.3,
			0
		],
		[
			2.3,
			1.7,
			0
		]
	], .34, frame$3, 8), slab([
		[-2.8, 1.4],
		[-2.2, 2.7],
		[-1.7, 1.5]
	], .9, frame$3, {
		axis: "z",
		inset: 0
	}), slab([
		[1.7, 1.5],
		[2.2, 2.7],
		[2.8, 1.4]
	], .9, frame$3, {
		axis: "z",
		inset: 0
	}), lathe([
		[.4, -.12],
		[.6, -.12],
		[.6, .12],
		[.4, .12]
	], 12, steel$4, "z").move(0, 5.4, 0)).scale(k).turn(1.25, 0, .2).move(0, .6 * k, 0)];
}
function chain(b, stage, a, c, k) {
	const n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / (1.5 * k));
	const list = [];
	for (let i = 0; i < n; i++) {
		const t = i / n;
		const x = a[0] + (c[0] - a[0]) * t + Math.sin(t * 9) * 2.2;
		const z = a[1] + (c[1] - a[1]) * t + Math.cos(t * 7) * 2.2;
		const yaw = Math.atan2(c[0] - a[0], c[1] - a[1]) + Math.cos(t * 9) * .35;
		const link = tube([
			[
				-.45,
				0,
				-.7
			],
			[
				-.45,
				0,
				.7
			],
			[
				0,
				0,
				1
			],
			[
				.45,
				0,
				.7
			],
			[
				.45,
				0,
				-.7
			],
			[
				0,
				0,
				-1
			],
			[
				-.45,
				0,
				-.7
			]
		], .2, frame$3, 4);
		list.push(link.scale(k).turn(0, 0, i % 2 ? .9 : -.35).turn(0, yaw, 0).move(x, surfaceAt(stage, x, z) + .24 * k, z));
	}
	b.place(merge(...list), [
		0,
		0,
		0
	], 0, { bevel: 0 });
}
function heap(r, h, mat, n = 18) {
	const seed = span$5(0, 9);
	return loft((n < 18 ? [
		0,
		.5,
		1
	] : [
		0,
		.25,
		.5,
		.75,
		.93,
		1
	]).map((t) => Array.from({ length: n }, (_, i) => {
		const u = i / n * Math.PI * 2;
		const q = r * (1 - t ** 1.15 * .96) * (1 + .09 * Math.sin(u * 3 + seed) + .05 * Math.sin(u * 7 + t * 5 + seed));
		return [
			Math.cos(u) * q * 1.25,
			-.3 + h * t,
			Math.sin(u) * q
		];
	})), mat);
}
function harvest() {
	return [merge(...[
		-9,
		0,
		9
	].filter(() => rnd$5() < .8).flatMap((x) => [
		-14,
		-5,
		5,
		14
	].filter(() => rnd$5() < .86).map((z) => heap(span$5(2, 2.9), span$5(1.5, 2.3), mark$4, 10).move(x + span$5(-.6, .6), 0, z + span$5(-.8, .8)))))];
}
function track(b, x, z0, z1) {
	const list = [];
	for (const o of [-2.6, 2.6]) list.push(block(x + o, -.1, (z0 + z1) / 2, .22, .42, z1 - z0, steel$4, .04), block(x + o, -.1, (z0 + z1) / 2, .7, .16, z1 - z0, rubber$2, .04));
	for (let z = z0 + .6; z < z1; z += 1.5) list.push(block(x, -.2, z, 7.2, .32, .55, z % 4 < 1.4 ? frame$3 : second$2, .05));
	b.place(merge(...list), [
		0,
		0,
		0
	], 0, { bevel: .02 });
}
function screw(r) {
	const list = [lathe([
		[r * .1, -r * .2],
		[r * .2, -r * .16],
		[r * .22, r * .14],
		[r * .1, r * .3]
	], 16, accent$2, "z")];
	for (let i = 0; i < 4; i++) {
		const blade = slab([
			[-r * .08, r * .16],
			[r * .1, r * .16],
			[r * .42, r * .55],
			[r * .34, r * .92],
			[0, r],
			[-r * .24, r * .78],
			[-r * .2, r * .42]
		], r * .05, accent$2, {
			axis: "z",
			inset: r * .02
		});
		list.push(blade.turn(0, .42, 0).turn(0, 0, i * Math.PI / 2 + .4));
	}
	return [merge(...list).turn(-.3, 0, 0).move(0, r * .82, 0), merge(block(-r * .5, 0, 0, r * .3, r * .22, r * .9, main$2), block(r * .5, 0, 0, r * .3, r * .22, r * .9, main$2))];
}
function hatch() {
	const n = 1 + Math.floor(rnd$5() * 3);
	return [merge(...Array.from({ length: n }, (_, i) => {
		const p = block(span$5(-.3, .3), i * .44, span$5(-.3, .3), 6.4, .4, 4.2, [
			second$2,
			trim$2,
			accent$2
		][Math.floor(rnd$5() * 3)], .2);
		for (const q of p.strips(p.pick([
			0,
			1,
			0
		]), [
			1,
			0,
			0
		], 5)) p.panel(q, .14, .05, .03);
		return p;
	}))];
}
function vent() {
	return [merge(lathe([
		[.5, 0],
		[.5, .2],
		[.34, .3],
		[.34, 1.1]
	], 12, second$2, "y"), lathe([
		[.36, 0],
		[.62, .5],
		[.58, .52],
		[.3, .06]
	], 14, accent$2, "z").move(0, 1.2, 0))];
}
function dress(b, stage) {
	reseed$5(401 + stage.id.length * 77);
	const k = stage.half / 230;
	const wide = (pts) => pts.map(([x, z]) => [x * k, z * k]);
	const free = (x, z, r) => stage.solids.every((s) => s.t === "hill" ? true : Math.hypot(x - s.x, z - s.z) > r + ("r" in s ? s.r : Math.hypot(s.hx, s.hz))) && stage.spawns.every((q) => Math.hypot(x - q[0], z - q[1]) > r + 7);
	const put = (list, x, z, yaw = span$5(0, 6.28), bevel = .025) => {
		const y = surfaceAt(stage, x, z);
		for (const p of list) b.place(p, [
			x,
			y,
			z
		], yaw, { bevel });
	};
	const near = (n, make, gap) => {
		const hosts = stage.solids.filter((s) => s.t === "box" || s.t === "cyl" && s.r > 5);
		for (let i = 0; i < n; i++) {
			const s = hosts[Math.floor(rnd$5() * hosts.length)];
			if (s.t === "hill" || s.t === "ramp" || s.y0 > 1) continue;
			const g = span$5(...gap);
			if (s.t === "cyl") {
				const u = span$5(0, 6.28);
				put(make(), s.x + Math.cos(u) * (s.r + g), s.z + Math.sin(u) * (s.r + g));
				continue;
			}
			const side = rnd$5() < .7;
			const e = rnd$5() < .5 ? 1 : -1;
			const lx = side ? e * (s.hx + g) : span$5(-s.hx, s.hx);
			const lz = side ? span$5(-s.hz * .9, s.hz * .9) : e * (s.hz + g);
			const c = Math.cos(s.yaw);
			const q = Math.sin(s.yaw);
			const x = s.x + lx * c + lz * q;
			const z = s.z - lx * q + lz * c;
			if (stage.solids.some((o) => o !== s && o.t !== "hill" && Math.hypot(x - o.x, z - o.z) < ("r" in o ? o.r : Math.min(o.hx, o.hz)) + 3)) continue;
			put(make(), x, z, s.yaw + (side ? 0 : Math.PI / 2) + span$5(-.2, .2));
		}
	};
	const loose = (n, make, r, lim = .94) => {
		for (let i = 0, k = 0; i < n && k < n * 6; k++) {
			const x = span$5(-lim, lim) * stage.half;
			const z = span$5(-lim, lim) * stage.half;
			if (!free(x, z, r)) continue;
			put(make(), x, z);
			i++;
		}
	};
	const wire = (pts, h) => {
		const list = [];
		pts.forEach(([x, z], i) => {
			const q = pts[i + 1];
			const p0 = pts[i - 1] ?? [x, z];
			const n = q ?? [x, z];
			put(pole(h), x, z, Math.atan2(n[0] - p0[0], n[1] - p0[1]), .015);
			if (!q) return;
			const yaw = Math.atan2(q[0] - x, q[1] - z);
			for (const o of [
				-1.35,
				.6,
				1.35
			]) {
				const a = [
					x + Math.cos(yaw) * o,
					surfaceAt(stage, x, z) + h - .9,
					z - Math.sin(yaw) * o
				];
				const c = [
					q[0] + Math.cos(yaw) * o,
					surfaceAt(stage, q[0], q[1]) + h - .9,
					q[1] - Math.sin(yaw) * o
				];
				list.push(tube([
					0,
					.2,
					.4,
					.6,
					.8,
					1
				].map((t) => [
					a[0] + (c[0] - a[0]) * t,
					a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.6,
					a[2] + (c[2] - a[2]) * t
				]), .035, rubber$2, 4));
			}
		});
		b.place(merge(...list), [
			0,
			0,
			0
		], 0, { bevel: .004 });
	};
	const bounds = (step, make, bevel = .06) => {
		const e = stage.half + 4;
		let i = 0;
		for (let q = -e; q < e; q += step) for (const [x, z, yaw] of [
			[
				q,
				-e,
				0
			],
			[
				q,
				e,
				0
			],
			[
				-e,
				q,
				Math.PI / 2
			],
			[
				e,
				q,
				Math.PI / 2
			]
		]) put(make(i++), x + span$5(-1.5, 1.5), z + span$5(-1.5, 1.5), yaw, bevel);
	};
	const onto = (tag, n, make, rim = .8) => {
		const hosts = stage.solids.filter((s) => s.t === "box" && s.tag === tag);
		for (let i = 0; i < n * hosts.length; i++) {
			const s = hosts[i % hosts.length];
			const e = rnd$5() < .5 ? 1 : -1;
			const side = rnd$5() < .6;
			const lx = side ? e * s.hx * rim : span$5(-rim, rim) * s.hx;
			const lz = side ? span$5(-rim, rim) * s.hz : e * s.hz * rim;
			const x = s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw);
			const z = s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw);
			const yaw = s.yaw + (side ? 0 : Math.PI / 2);
			b.under(stage.solids.indexOf(s) + 1, () => {
				for (const p of make()) b.place(p, [
					x,
					s.y1,
					z
				], yaw + span$5(-.08, .08), { bevel: .025 });
			});
		}
	};
	if (stage.id === "saltpan") {
		onto("hull", 5, vent, .7);
		for (const [x, z, yaw] of [[
			-252,
			-60,
			1.3
		], [
			250,
			90,
			-1.8
		]]) put(screw(15), x * k, z * k, yaw, .08);
		bounds(19, (i) => i % 9 === 4 ? lamp(10) : [heap(span$5(5, 8.5), span$5(2, 4.2), mark$4, 11)], 0);
		wire(wide([
			[-205, 40],
			[-172, 50],
			[-128, 62],
			[-92, 84],
			[-60, 130],
			[-30, 212]
		]), 11);
		wire(wide([
			[206, -30],
			[190, 8],
			[180, 46],
			[166, 82],
			[140, 128],
			[122, 190]
		]), 11);
		chain(b, stage, [-88, 58], [-30, 40], 1.5);
		chain(b, stage, [196, 24], [120, 62], 1.5);
		chain(b, stage, [-88, -58], [-34, -120], 1.4);
		for (const [x, z] of rakedBeds()) if (rnd$5() < .42 && free(x, z, 22)) put(harvest(), x, z, PANS.turn, 0);
		for (const road of HAUL) for (let i = 9; i + 4 < road.length; i += 13) {
			const [[x, z], next] = [road[i], road[i + 1]];
			const yaw = Math.atan2(next[0] - x, next[1] - z);
			if (free(x, z, 3)) put(truck(), x + Math.cos(yaw) * 1.7, z - Math.sin(yaw) * 1.7, yaw);
		}
		near(3, truck, [2.6, 5]);
		near(15, drums, [1.6, 3.5]);
		near(9, spool, [1.8, 4]);
		near(5, () => stairs(4.4), [1.5, 2]);
		near(4, () => anchor(1.3), [5, 9]);
		loose(4, shack, 9, .9);
		loose(3, () => pipes(17), 13);
		loose(4, drums, 6);
	} else if (stage.id === "drydock") {
		track(b, -110, -420, -190);
		onto("quay", 5, hatch);
		onto("quay", 3, () => pipes(17).map((p) => p.turn(0, Math.PI / 2, 0)));
		onto("quay", 5, spool, .86);
		onto("quay", 5, drums, .86);
		onto("quay", 3, vent, .6);
		for (const [x, z, yaw] of [
			[
				-60,
				232,
				2.9
			],
			[
				64,
				-232,
				.2
			],
			[
				-14,
				236,
				3.3
			]
		]) put(screw(x === -14 ? 11 : 17), x * k, z * k, yaw, .08);
		track(b, 0, -400, -20);
		track(b, 0, 20, 360);
		bounds(24, (i) => i % 4 === 1 ? lamp(11) : [block(0, 0, 0, 14, 1.3, 1.4, i % 2 ? main$2 : trim$2, .2)]);
		chain(b, stage, [-60, -90], [-64, 14], 1.7);
		chain(b, stage, [60, 90], [66, -12], 1.7);
		near(9, truck, [2.6, 4]);
		near(16, drums, [1.5, 3]);
		near(10, spool, [1.8, 3.5]);
		near(6, () => stairs(6), [1.6, 2]);
		near(5, () => [grille(3.4, 2.4, 1.2, 6).move(0, 1.2, 0)], [1.4, 2]);
		loose(4, () => pipes(15), 12);
		loose(4, () => anchor(1.5), 11);
		loose(5, () => [
			block(0, 0, 0, 3.4, 1.5, 1.7, second$2),
			block(.6, 1.5, 0, 2, 1, 1.4, accent$2),
			block(-2.7, 0, .6, 1.4, 1.2, 1.4, trim$2)
		], 7);
	} else {
		bounds(21, () => [lathe([
			[2.2, -1],
			[2.4, .4],
			[1.9, 1.6],
			[2.3, 2.6],
			[1.2, 3.1]
		], 9, rnd$5() < .5 ? main$2 : second$2, "y").scale(span$5(.8, 1.7), span$5(.7, 1.2), 1)]);
		wire(wide([
			[-206, -20],
			[-170, -34],
			[-140, -12],
			[-118, 34],
			[-84, 74],
			[-66, 116],
			[-88, 186]
		]), 10);
		wire(wide([
			[206, 20],
			[172, 34],
			[150, 6],
			[118, -26],
			[84, -74],
			[66, -116],
			[88, -186]
		]), 10);
		loose(7, () => {
			return [shack(), [heap(1, .8, second$2).move(5, 0, 1)]].flat();
		}, 9, .9);
		near(6, () => stairs(5), [1.6, 2.4]);
		near(8, drums, [1.8, 4]);
		loose(9, () => {
			const w = span$5(5, 9);
			const plate = slab([
				[-w, -1],
				[w, -1],
				[w * .8, 2.6],
				[w * .3, 3.4],
				[-w * .2, 2.4],
				[-w * .9, 4.2]
			], .5, MAT.heat, { inset: .1 });
			const ribs = [
				-.6,
				-.2,
				.2,
				.6
			].map((k) => tube([
				[
					k * w,
					-.6,
					.4
				],
				[
					k * w,
					1.4,
					.9
				],
				[
					k * w * .96,
					2.6,
					2.2
				]
			], .22, frame$3, 6));
			return [
				plate.turn(span$5(-.5, -.2), 0, 0),
				...ribs,
				block(w * .4, 0, 3.4, 2.6, .6, 1.8, MAT.heat, .12)
			];
		}, 10);
		loose(5, drums, 6);
		loose(2, truck, 8, .86);
		loose(4, spool, 6);
		loose(10, () => {
			const p = [];
			const n = 3 + Math.floor(rnd$5() * 3);
			for (let i = 0; i < n; i++) p.push(tube([
				[
					i * 1.7,
					-.5,
					0
				],
				[
					i * 1.7 + .2,
					2.4,
					.3
				],
				[
					i * 1.7 + .1,
					4,
					1.4
				],
				[
					i * 1.7,
					4.4,
					2.6
				]
			], span$5(.2, .34), main$2, 7));
			return [merge(...p)];
		}, 7);
	}
}
// src/view/shatter.ts
const WELD = 2e3;
const layers = (cuts, leaf = () => void 0, k = 0) => {
	const cut = cuts[k];
	if (!cut) return leaf(k);
	const [low, high] = [leaf(k), layers(cuts, leaf, k + 1)];
	return {
		...cut,
		...low && { low },
		...high && { high }
	};
};
const leafAt = (plan, p) => {
	if (!plan) return 0;
	return dot(sub(p, plan.at), plan.way) < 0 ? leafAt(plan.low, p) : leavesOf(plan.low) + leafAt(plan.high, p);
};
const leavesOf = (plan) => plan ? leavesOf(plan.low) + leavesOf(plan.high) : 1;
var Shell = class {
	lists;
	at;
	constructor(g, names) {
		this.lists = names.map((name) => ({
			name,
			size: g.getAttribute(name).itemSize,
			array: Array.from(g.getAttribute(name).array)
		}));
		this.at = this.lists.find((l) => l.name === "position").array;
	}
	spot(i) {
		return [
			this.at[i * 3],
			this.at[i * 3 + 1],
			this.at[i * 3 + 2]
		];
	}
	add(value) {
		const i = this.at.length / 3;
		for (const l of this.lists) for (let k = 0; k < l.size; k++) l.array.push(value(l, k));
		return i;
	}
	between(a, b, t) {
		return this.add(({ size, array }, k) => array[a * size + k] + (array[b * size + k] - array[a * size + k]) * t);
	}
	key(i) {
		return this.spot(i).map((v) => Math.round(v * WELD)).join();
	}
	halve(faces, side, rim) {
		const [low, high] = [[], []];
		for (let f = 0; f < faces.length; f += 3) {
			const face = [
				faces[f],
				faces[f + 1],
				faces[f + 2]
			];
			const d = face.map(side);
			const parts = [[], []];
			const cut = [];
			face.forEach((a, k) => {
				const [b, da, db] = [
					face[(k + 1) % 3],
					d[k],
					d[(k + 1) % 3]
				];
				parts[da < 0 ? 0 : 1].push(a);
				if (da < 0 === db < 0) return;
				const m = da < 0 ? this.between(a, b, da / (da - db)) : this.between(b, a, db / (db - da));
				cut[da < 0 ? 0 : 1] = m;
				parts[0].push(m);
				parts[1].push(m);
			});
			parts.forEach((p, i) => {
				for (let k = 1; k + 1 < p.length; k++) (i ? high : low).push(p[0], p[k], p[k + 1]);
			});
			if (cut.length < 2) continue;
			const [out, back] = cut;
			const from = this.key(back);
			if (from !== this.key(out)) rim.set(from, [...rim.get(from) ?? [], out]);
		}
		return [low, high];
	}
	loops(rim) {
		const out = [];
		for (const [first, list] of rim) while (list.length) {
			const loop = [];
			for (let k = first; rim.get(k)?.length; k = this.key(loop.at(-1))) loop.push(rim.get(k).pop());
			if (loop.length > 2) out.push(loop);
		}
		return out;
	}
	cap(loops, way, look) {
		const x = unit(cross(Math.abs(way[1]) < .9 ? [
			0,
			1,
			0
		] : [
			1,
			0,
			0
		], way));
		const y = cross(way, x);
		const flat = loops.map((loop) => ({
			loop,
			line: loop.map((i) => new Vector2(dot(this.spot(i), x), dot(this.spot(i), y)))
		}));
		const rims = flat.filter(({ line }) => ShapeUtils.area(line) > 0);
		const holes = flat.filter(({ line }) => ShapeUtils.area(line) < 0);
		const inside = (p, line) => line.reduce((odd, a, i) => {
			const b = line[(i + 1) % line.length];
			return a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x ? !odd : odd;
		}, false);
		const [low, high] = [[], []];
		for (const { loop, line } of rims) {
			const own = holes.filter((h) => inside(h.line[0], line));
			const all = [loop, ...own.map((h) => h.loop)].flat();
			const lay = (sign) => all.map((i) => {
				const p = this.spot(i);
				return this.add(({ name }, k) => name === "position" ? p[k] : name === "normal" ? way[k] * sign : look[name][k]);
			});
			const [up, down] = [lay(1), lay(-1)];
			for (const [a, b, c] of ShapeUtils.triangulateShape(line, own.map((h) => h.line))) {
				low.push(up[a], up[b], up[c]);
				high.push(down[a], down[c], down[b]);
			}
		}
		return [low, high];
	}
	split(whole, plan, look) {
		if (!plan) return [whole];
		const way = unit(plan.way);
		const side = (i) => dot(sub(this.spot(i), plan.at), way);
		const rim = /* @__PURE__ */ new Map();
		const [skin, core] = [this.halve(whole.skin, side, rim), this.halve(whole.core, side, rim)];
		const caps = this.cap(this.loops(rim), way, look);
		const halves = [0, 1].map((i) => ({
			skin: skin[i],
			core: [...core[i], ...caps[i]]
		}));
		return [...this.split(halves[0], plan.low, look), ...this.split(halves[1], plan.high, look)];
	}
};
// src/view/growth.ts
const { trim: clear, heat: tinged } = MAT;
const { rnd: rnd$4, span: span$4, reseed: reseed$4 } = dice(31);
const SIDES$1 = 6;
const FLAT = .74;
function prism(r, h, mat, tip) {
	const turn = span$4(-.16, .16);
	const ring = (y, wide, deep, cant = 0) => Array.from({ length: SIDES$1 }, (_, i) => {
		const u = (i + (i % 2 ? turn : -turn)) / SIDES$1 * Math.PI * 2;
		const [x, z] = [Math.cos(u) * r * wide, Math.sin(u) * r * FLAT * deep];
		return [
			x,
			y + x * cant,
			z
		];
	});
	const body = [ring(0, 1.05, 1.05), ring(h * .55, 1, 1)];
	return loft(tip === "cleft" ? [
		...body,
		ring(h - r * .06, .98, .98),
		ring(h, .92, .9)
	] : [
		...body,
		ring(h - r * span$4(1.1, 1.7), .97, .97, span$4(-.4, .4)),
		ring(h, span$4(.12, .3), .8, span$4(-.5, .5))
	], mat);
}
const LEVELS = [
	.24,
	.5,
	.76
];
function cloven(x, z, yaw, r, h, levels, halves) {
	const slope = () => span$4(-.42, .42);
	const cuts = levels.map((t) => ({
		at: [
			x,
			h * (t + span$4(-.06, .06)),
			z
		],
		way: [
			slope(),
			1,
			slope()
		]
	}));
	const across = () => {
		const off = r * FLAT * span$4(-.3, .3);
		return {
			at: [
				x + Math.sin(yaw) * off,
				0,
				z + Math.cos(yaw) * off
			],
			way: [
				Math.sin(yaw),
				span$4(-.06, .06),
				Math.cos(yaw)
			]
		};
	};
	return layers(cuts, () => halves ? across() : void 0);
}
function gypsum(s) {
	reseed$4(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
	const from = span$4(0, Math.PI * 2);
	const out = (u, away) => [Math.cos(from + u) * s.r * away, Math.sin(from + u) * s.r * away];
	const columns = [...[
		0,
		1,
		2
	].map((i) => ({
		u: i * 2.1 + span$4(-.2, .2),
		away: .34,
		wide: span$4(.48, .58),
		tall: 1 - i * .012,
		lean: 0
	})), ...[
		0,
		1,
		2,
		3
	].map((i) => ({
		u: i * 1.57 + span$4(.4, 1),
		away: span$4(.6, .68),
		wide: span$4(.26, .4),
		tall: i ? span$4(.44, .9) : span$4(1.08, 1.2),
		lean: span$4(.02, .1)
	}))];
	const stems = columns.map(({ u, away, wide, tall, lean }) => {
		const [x, z] = out(u, away);
		const mat = !lean || rnd$4() < .6 ? clear : tinged;
		const [r, h] = [s.r * wide, s.y1 * tall + 1];
		const shape = prism(r, h, mat, lean ? "chisel" : "cleft");
		const yaw = span$4(0, Math.PI);
		shape.turn(0, yaw, 0).turn(z / s.r * lean, 0, -x / s.r * lean).move(x, -1, z);
		return {
			yaw,
			core: mat,
			parts: [{
				poly: shape,
				bevel: .3
			}],
			plan: () => cloven(x, z, yaw, r, h, lean ? [.36, .7] : LEVELS, !lean)
		};
	});
	const beams = Array.from({ length: 7 }, (_, i) => {
		const [x, z] = out(i / 7 * Math.PI * 2 + span$4(-.3, .3), span$4(.72, .86));
		const lean = span$4(.12, .46);
		const [r, h] = [s.r * span$4(.1, .2), s.y1 * span$4(.42, .88)];
		const mat = rnd$4() < .3 ? tinged : clear;
		const shape = prism(r, h, mat, "chisel");
		const yaw = span$4(0, 3);
		shape.turn(0, yaw, 0).turn(-z / s.r * lean, 0, x / s.r * lean).move(x, -1, z);
		return {
			yaw,
			core: mat,
			parts: [{
				poly: shape,
				bevel: .2
			}],
			plan: () => cloven(x, z, yaw, r, h, [.5], false)
		};
	});
	const shoots = Array.from({ length: 12 }, (_, i) => {
		const [x, z] = out(i / 12 * Math.PI * 2 + span$4(-.2, .2), span$4(.78, 1.02));
		const lean = span$4(.5, 1.15);
		return prism(span$4(.5, 1.3), span$4(3, 8.5), rnd$4() < .4 ? tinged : clear, "chisel").turn(0, span$4(0, 3), 0).turn(z / s.r * lean, 0, -x / s.r * lean).move(x, -.8, z);
	});
	for (let i = 0; i < 9; i++) {
		const trunk = columns[i % 3];
		const [x, z] = out(trunk.u, trunk.away);
		const [u, away] = [span$4(0, Math.PI * 2), s.r * trunk.wide * span$4(.3, .72)];
		const lean = span$4(.1, .7);
		stems[i % 3].parts.push({
			poly: prism(span$4(.3, .8), span$4(1, 2.6), rnd$4() < .35 ? tinged : clear, "chisel").turn(0, span$4(0, 3), 0).turn(Math.sin(u) * lean, 0, -Math.cos(u) * lean).move(x + Math.cos(u) * away, s.y1 - .7, z + Math.sin(u) * away),
			bevel: 0
		});
	}
	const sprays = [
		0,
		3,
		6,
		9
	].map((k) => ({ parts: shoots.slice(k, k + 3).map((poly) => ({
		poly,
		bevel: 0
	})) }));
	return [
		...stems,
		...beams,
		...sprays
	].map(({ plan, ...block }, stem) => ({
		...block,
		stem,
		plan: plan?.()
	}));
}
const SPINE = {
	rows: 26,
	sides: 18
};
const round = (n, at) => Array.from({ length: n }, (_, i) => at(i / n * Math.PI * 2));
const smoothed = (p) => {
	for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
	return p;
};
function rib(s, side) {
	const [h, own] = [s.y1, Math.abs(Math.sin(s.x * 12.7 + s.z * 4.31))];
	const top = h + 4 + own * 13;
	const over = (y) => Math.max(0, y - h * .5) / (h * .5 + 14);
	const axis = (t) => [
		side * (over(t * top) ** 1.8 * 27 - 1.4 * Math.sin(t * 3)) + Math.sin(t * 5 + own * 6) * .35,
		t * top,
		Math.sin(t * 2.2 + own * 4) * 1.5 * t
	];
	const rings = Array.from({ length: SPINE.rows + 1 }, (_, k) => {
		const t = k / SPINE.rows;
		const [cx, at, cz] = axis(t);
		const y = at - (k === 0 ? 1.5 : 0);
		const knob = .42 * Math.exp(-(((t - .03) / .05) ** 2));
		const r = s.r * (1 - .68 * t ** 1.35 + knob - .1 * Math.exp(-(((t - .16) / .07) ** 2)));
		const tip = Math.max(0, (t - .9) / .1);
		return round(SPINE.sides, (u) => {
			const c = Math.cos(u);
			const groove = 1 - .3 * Math.exp(-(((c * side + 1) / .22) ** 2)) * Math.min(1, t * 5);
			const rough = 1 + .05 * Math.sin(u * 3 + k * .9 + own * 9) + .03 * Math.sin(u * 7 - k * 1.7);
			const split = tip * (Math.sin(u * 2.5 + own * 20) * .8 + Math.sin(u * 5 + own * 7) * .5);
			return [
				cx + c * r * .62 * groove * rough,
				y - c * r * over(y) * side + split,
				cz + Math.sin(u) * r * rough
			];
		});
	});
	const poly = smoothed(loft(rings, MAT.main));
	for (const f of poly.faces) {
		const k = Number(f.tag.slice(1));
		if (k < 2 || k > SPINE.rows - 2) f.mat = MAT.second;
	}
	return {
		poly,
		axis
	};
}
function costa(s) {
	reseed$4(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
	const yaw = s.z < 0 ? -Math.PI / 2 : Math.PI / 2;
	const { poly, axis } = rib(s, 1);
	const turned = ([x, y, z]) => [
		x * Math.cos(yaw) + z * Math.sin(yaw),
		y,
		z * Math.cos(yaw) - x * Math.sin(yaw)
	];
	const cuts = [
		.13,
		.27,
		.41,
		.55,
		.69,
		.84
	].map((t) => {
		const at = t + span$4(-.03, .03);
		const along = unit(sub(axis(at + .02), axis(at - .02)));
		return {
			at: turned(axis(at)),
			way: turned([
				along[0] + span$4(-.35, .35),
				along[1],
				along[2] + span$4(-.35, .35)
			])
		};
	});
	return [{
		stem: 0,
		yaw,
		core: MAT.frame,
		parts: [{
			poly: poly.turn(0, yaw, 0),
			bevel: .1
		}],
		plan: layers(cuts)
	}];
}
function pipe({ r, h, mat, lean }) {
	const [sides, phase, lobes] = [
		r > 2 ? 12 : 8,
		span$4(0, 6),
		2 + Math.floor(rnd$4() * 3)
	];
	const rows = Math.max(4, Math.round(h / 3.2));
	const lump = Array.from({ length: 40 }, () => span$4(-.05, .05));
	const ring = (t, wide, drop = 0) => round(sides, (u) => {
		const q = r * wide * (1 + .09 * Math.sin(u * lobes + phase + t * 1.4) + lump[Math.round(u * 5 + t * 97) % lump.length]);
		const y = h * t - drop + (t === 1 ? .35 * Math.sin(u * 2 + phase) : 0);
		return [
			Math.cos(u) * q + lean[0] * t * t,
			y,
			Math.sin(u) * q + lean[2] * t * t
		];
	});
	const outer = Array.from({ length: rows + 1 }, (_, k) => {
		const t = k < rows ? k / (rows - 1) * .95 : 1;
		return ring(t, .84 + .05 * Math.sin(k * 2.2 + phase) + .2 * t ** 5 + .2 * (1 - t) ** 6);
	});
	outer[0] = ring(0, 1.1, 1);
	const p = loft([
		...outer,
		ring(1, .86),
		ring(1, .6, Math.min(r * 1.1, h * .3)),
		ring(1, .5, Math.min(r * 2.4, h * .5))
	], mat);
	for (const f of p.faces) {
		const k = f.tag === "cap1" ? rows + 3 : f.tag[0] === "r" ? Number(f.tag.slice(1)) : 0;
		f.soft = k !== rows && f.tag[0] === "r";
		if (k === rows || k === rows - 1) f.mat = REEF.lip;
		if (k > rows + 1) f.mat = REEF.gloom;
	}
	return p;
}
function brain(r, h) {
	const [phase, sides] = [span$4(0, 6), 16];
	const fold = (u, t) => 1 + .045 * Math.sin(u * 8 + 3 * Math.sin(t * 7 + phase) + phase);
	return smoothed(loft([
		0,
		.16,
		.36,
		.58,
		.8,
		.95
	].map((t) => round(sides, (u) => {
		const q = r * Math.sqrt(1 - t * t * .98) * fold(u, t);
		return [
			Math.cos(u) * q,
			h * t * fold(u + 1, t) - .6,
			Math.sin(u) * q
		];
	})), REEF.brain));
}
function table(r, way) {
	const [phase, sides, from] = [
		span$4(0, 6),
		14,
		Math.atan2(way[2], way[0])
	];
	const ring = (wide, y) => round(sides, (u) => {
		const q = r * wide * (1 + .08 * Math.sin(u * 3 + phase) + .05 * Math.sin(u * 7 + phase * 2)) * (1 + .22 * Math.cos(u - from));
		return [
			Math.cos(u) * q,
			y * r + .1 * r * wide * Math.sin(u * 2 + phase),
			Math.sin(u) * q
		];
	});
	const p = smoothed(loft([
		ring(.16, -.62),
		ring(.3, -.3),
		ring(.94, -.06),
		ring(1, .03),
		ring(.9, .08),
		ring(.4, .02)
	], REEF.pale));
	for (const f of p.faces) {
		if (f.tag === "r2") f.soft = false;
		if (f.tag === "r2" || f.tag === "r3") f.mat = REEF.lip;
	}
	return p;
}
function reef(s) {
	reseed$4(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
	const from = span$4(0, Math.PI * 2);
	const out = (u, away) => [
		Math.cos(from + u) * s.r * away,
		0,
		Math.sin(from + u) * s.r * away
	];
	const organs = [
		{
			u: 0,
			away: .12,
			wide: .42,
			tall: 1,
			mat: REEF.tube
		},
		...Array.from({ length: 5 }, (_, i) => ({
			u: i * 1.257 + span$4(-.16, .16),
			away: span$4(.5, .6),
			wide: span$4(.27, .36),
			tall: i % 2 ? span$4(.72, .94) : span$4(.5, .74),
			mat: i % 3 === 1 ? REEF.pale : REEF.tube
		})),
		...Array.from({ length: 5 }, (_, i) => ({
			u: i * 1.257 + .63 + span$4(-.2, .2),
			away: span$4(.8, .92),
			wide: span$4(.15, .22),
			tall: span$4(.2, .46),
			mat: i % 2 ? REEF.pale : REEF.tube
		}))
	];
	const tubes = organs.map(({ u, away, wide, tall, mat }) => {
		const [x, , z] = out(u, away);
		const [r, h] = [s.r * wide, s.y1 * tall];
		const lean = out(u, away * span$4(.1, .26));
		const poly = pipe({
			r,
			h,
			mat,
			lean
		}).move(x, 0, z);
		const cuts = (tall > .6 ? [
			.3,
			.55,
			.78
		] : [.5]).map((t) => {
			const at = t + span$4(-.06, .06);
			return {
				at: [
					x + lean[0] * at * at,
					h * at,
					z + lean[2] * at * at
				],
				way: [
					span$4(-.5, .5),
					1,
					span$4(-.5, .5)
				]
			};
		});
		return {
			core: REEF.gloom,
			parts: [{
				poly,
				bevel: 0,
				body: true
			}],
			plan: layers(cuts)
		};
	});
	const mounds = Array.from({ length: 5 }, (_, i) => {
		const [x, , z] = out(i * 1.257 + span$4(-.3, .3), span$4(.8, .94));
		const r = s.r * span$4(.26, .42);
		return { parts: [{
			poly: brain(r, r * span$4(.8, 1.15)).move(x, 0, z),
			bevel: 0,
			body: true
		}] };
	});
	const tables = Array.from({ length: 4 }, (_, i) => {
		const { u, away, wide, tall } = organs[1 + i];
		const [x, , z] = out(u, away + wide * .8);
		return { parts: [{
			poly: table(s.r * span$4(.3, .46), out(u, 1)).move(x, s.y1 * tall * span$4(.34, .72), z),
			bevel: 0,
			body: true
		}] };
	});
	return [
		...tubes,
		...mounds,
		...tables
	].map((block, stem) => ({
		...block,
		stem
	}));
}
function limb(path, thick, sides, mat, tip) {
	const phase = span$4(0, 6);
	const p = smoothed(loft(path.map((at, k) => {
		const way = unit(sub(path[Math.min(path.length - 1, k + 1)], path[Math.max(0, k - 1)]));
		const x = unit(cross(Math.abs(way[1]) < .95 ? [
			0,
			1,
			0
		] : [
			1,
			0,
			0
		], way));
		const y = cross(way, x);
		const r = thick(k / (path.length - 1)) * (k === path.length - 1 ? .45 : 1);
		return round(sides, (u) => {
			const q = r * (1 + .12 * Math.sin(u * 2 + phase + k) + .06 * Math.sin(u * 3 + k * 2.1));
			const [c, s] = [Math.cos(u) * q, Math.sin(u) * q];
			return [
				at[0] + x[0] * c + y[0] * s,
				at[1] + x[1] * c + y[1] * s,
				at[2] + x[2] * c + y[2] * s
			];
		});
	}), mat));
	for (const f of p.faces) if (f.tag === "cap1" || f.tag[0] === "r" && Number(f.tag.slice(1)) >= path.length - 3) f.mat = tip;
	return p;
}
function coral(s) {
	reseed$4(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
	const [from, tall] = [span$4(0, Math.PI * 2), s.y1];
	const trunk = (t) => [
		Math.sin(t * 2.4 + from) * s.r * .3 * t,
		tall * t - (t ? 0 : 1),
		Math.cos(t * 2 + from) * s.r * .3 * t
	];
	const girth = (t) => s.r * (.52 - .3 * t + .5 * Math.max(0, .12 - t));
	return [{
		core: REEF.lip,
		parts: [{
			poly: limb([
				0,
				.05,
				.14,
				.26,
				.4,
				.54,
				.68,
				.8,
				.9,
				.96,
				1
			].map(trunk), girth, 9, REEF.stalk, REEF.bud),
			bevel: 0,
			body: true
		}],
		plan: layers([
			.2,
			.42,
			.64,
			.84
		].map((t) => ({
			at: trunk(t + span$4(-.03, .03)),
			way: [
				span$4(-.5, .5),
				1,
				span$4(-.5, .5)
			]
		})))
	}, ...Array.from({ length: 9 }, (_, i) => {
		const t = .18 + i * .076 + span$4(-.02, .02);
		const [u, root] = [from + i * 2.4 + span$4(-.3, .3), trunk(t)];
		const [reach, rise] = [s.r * span$4(.95, 1.5) * (1 - t * .3), Math.min(tall * (1 - t) * .95, tall * span$4(.2, .34))];
		const at = (k) => [
			root[0] + Math.cos(u) * reach * Math.sin(k * 1.4),
			root[1] + rise * k ** 1.7,
			root[2] + Math.sin(u) * reach * Math.sin(k * 1.4)
		];
		const twig = (k, off) => {
			const [p, high] = [at(k), rise * span$4(.26, .42)];
			return limb([
				0,
				.4,
				.75,
				1
			].map((q) => [
				p[0] + Math.cos(u + off) * s.r * .5 * Math.sin(q * 1.4),
				p[1] + high * q ** 1.5,
				p[2] + Math.sin(u + off) * s.r * .5 * Math.sin(q * 1.4)
			]), (q) => s.r * (.12 - .06 * q), 6, REEF.stalk, REEF.bud);
		};
		return { parts: [{
			poly: merge(limb([
				0,
				.25,
				.5,
				.72,
				.88,
				1
			].map(at), (k) => s.r * (.21 - .11 * k), 7, REEF.stalk, REEF.bud), twig(.42, span$4(.8, 1.4)), twig(.62, -span$4(.8, 1.4))),
			bevel: 0,
			body: true
		}] };
	})].map((block) => ({
		...block,
		stem: 0
	}));
}
// src/ui/typeface.ts
const UNIT$1 = 86;
function outline(line, half) {
	const pts = line.filter((p, i) => i === 0 || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > .01);
	const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < .01;
	const left = [];
	const right = [];
	const dir = (a, b) => {
		const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
	};
	pts.forEach((p, i) => {
		const prev = i ? dir(pts[i - 1], p) : closed ? dir(pts.at(-2), p) : null;
		const next = i + 1 < pts.length ? dir(p, pts[i + 1]) : closed ? dir(p, pts[1]) : null;
		const a = prev ?? next;
		const b = next ?? prev;
		const nx = -(a[1] + b[1]);
		const ny = a[0] + b[0];
		const l = Math.hypot(nx, ny) || 1;
		const k = half / Math.max(.42, nx / l * -a[1] + ny / l * a[0]);
		left.push([p[0] + nx / l * k, p[1] + ny / l * k]);
		right.push([p[0] - nx / l * k, p[1] - ny / l * k]);
	});
	return [...left, ...right.reverse()];
}
const BINS = 24;
function profile(g, half) {
	const l = Array.from({ length: BINS }, () => 1e400);
	const r = Array.from({ length: BINS }, () => -1e400);
	for (const s of g.strokes) s.forEach(([x, y], i) => {
		const [px, py] = s[i - 1] ?? [x, y];
		for (let k = 0; k <= 12; k++) {
			const at = px + (x - px) * k / 12;
			const up = py + (y - py) * k / 12;
			for (let b = Math.max(0, Math.ceil((up - half) / 8 * BINS - .5)); b < BINS && (b + .5) / BINS * 8 <= up + half; b++) {
				l[b] = Math.min(l[b], at - half);
				r[b] = Math.max(r[b], at + half);
			}
		}
	});
	return {
		l,
		r
	};
}
function kernPairs(list, half, side) {
	const kin = (c) => c >= 65 && c <= 90 ? 1 : c >= 12449 && c <= 12540 ? 2 : 0;
	const near = (v, pick) => v.map((_, k) => pick(...v.slice(Math.max(0, k - 3), k + 4)));
	const cuts = list.filter(({ g }) => kin(g.code)).map(({ g, id }) => {
		const { l, r } = profile(g, half);
		return {
			id,
			kin: kin(g.code),
			width: g.width,
			l,
			r,
			wideL: near(l, Math.min),
			wideR: near(r, Math.max)
		};
	});
	const pairs = [];
	for (const a of cuts) for (const b of cuts) {
		if (a.kin !== b.kin) continue;
		let sum = 0;
		let least = 1e400;
		for (let k = 0; k < BINS; k++) {
			const gap = a.width - a.r[k] + b.l[k] + side * 2;
			least = Math.min(least, a.width - a.wideR[k] + b.l[k] + side * 2, a.width - a.r[k] + b.wideL[k] + side * 2);
			sum += Math.min(gap, side * 2 + 2.6);
		}
		const loose = sum / BINS - (side * 2 - half * 2) - .5;
		const cut = Math.min(loose * .7, least - half * 1.1);
		if (cut > .2) pairs.push([
			a.id,
			b.id,
			-Math.round(cut * UNIT$1)
		]);
	}
	return pairs;
}
function typeset(text, weight = 132) {
	const half = weight / 2 / UNIT$1;
	const side = weight * .7 / UNIT$1;
	const all = glyphs();
	const list = Array.from(text).map((c, id) => ({
		id,
		g: all.find((g) => g.code === c.codePointAt(0))
	}));
	const pairs = kernPairs(list, half, side);
	let x = 0;
	const marks = list.map(({ g }, i) => {
		const at = x + side;
		x += g.width + side * 2 + (pairs.find(([a, b]) => a === i && b === i + 1)?.[2] ?? 0) / UNIT$1;
		return {
			x: at,
			width: g.width,
			strokes: g.strokes.map((line, k) => {
				const h = k >= g.strokes.length - g.thin ? Math.min(half, .52) * .8 : half;
				return {
					line,
					half: h,
					edge: outline(line, h)
				};
			})
		};
	});
	return {
		width: x,
		marks
	};
}
const COAT = .06;
const turned = (q) => q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0) < 0 ? q.slice().reverse() : q;
function beams(edge, k, grow) {
	const n = edge.length / 2;
	const left = edge.slice(0, n).map((p) => [p[0] * k, p[1] * k]);
	const right = edge.slice(n).reverse().map((p) => [p[0] * k, p[1] * k]);
	const out = [];
	for (let i = 0; i + 1 < n; i++) {
		const q = [
			left[i],
			left[i + 1],
			right[i + 1],
			right[i]
		].map((p) => [p[0], p[1]]);
		const [ux, uy] = [(left[i + 1][0] + right[i + 1][0] - left[i][0] - right[i][0]) / 2, (left[i + 1][1] + right[i + 1][1] - left[i][1] - right[i][1]) / 2];
		const l = Math.hypot(ux, uy) || 1;
		const [dx, dy] = [ux / l * grow, uy / l * grow];
		for (const [j, s, e] of [
			[
				0,
				1,
				i === 0 ? -1 : 0
			],
			[
				1,
				1,
				i + 2 === n ? 1 : 0
			],
			[
				2,
				-1,
				i + 2 === n ? 1 : 0
			],
			[
				3,
				-1,
				i === 0 ? -1 : 0
			]
		]) {
			q[j][0] += -dy * s + dx * e;
			q[j][1] += dx * s + dy * e;
		}
		out.push(turned(q));
	}
	return out;
}
function stencil(word, tall, mat) {
	const k = tall / 8;
	const { marks, width } = typeset(word);
	return merge(...marks.flatMap((m) => m.strokes.flatMap((s, i) => beams(s.edge, k, 0).map((q) => slab(q, COAT, mat, {
		axis: "z",
		inset: 0
	}).move((m.x - width / 2) * k, -tall / 2, i * .012)))));
}
// src/view/wrecks.ts
const { frame: frame$2, steel: steel$3, rubber: rubber$1, trim: trim$1, mark: mark$3, deep: deep$3 } = MAT;
const { rnd: rnd$3, span: span$3, reseed: reseed$3 } = dice(71);
const SLICES = 9;
const SWELL = 1.012;
const HOLD = 5.5;
const LEVEL = {
	bilge: .16,
	turn: .4,
	foot: .27,
	boot: .31,
	name: .62,
	ports: .8,
	sheer: .94
};
const SIDES = [1, -1];
const LETTERED = {
	[1]: [
		5,
		6,
		7
	],
	[-1]: [
		1,
		2,
		3
	]
};
const PLATED = {
	[1]: 2,
	[-1]: 4
};
const zAt = ({ s }, k) => -s.hz + 2 * s.hz * k / SLICES;
const facing = (p, side) => p.turn(0, side * Math.PI / 2, 0);
function shell(w) {
	const { s: { hx, hz }, ship, high, rag, open } = w;
	const section = (z, k) => {
		const half = [
			[hx * .5, 0],
			[hx * .93, high * LEVEL.bilge],
			[hx, high * LEVEL.turn],
			[hx, high]
		];
		return [...half.map(([x, y]) => [
			x * k,
			y,
			z
		]), ...half.toReversed().map(([x, y]) => [
			-x * k,
			y,
			z
		])];
	};
	const [side, sheer, boot, foot] = [
		"side",
		"sheer",
		"boot",
		"foot"
	].map((band) => coat(ship, band));
	const p = loft(Array.from({ length: 10 }, (_, i) => {
		const end = i === 0 ? -1 : i === SLICES ? 1 : 0;
		return section(-hz + 2 * hz * i / SLICES, end ? 1.02 : 1 + .01200000000000001 * Math.sin(i * 2.7 + rag(3))).map(([x, y, z], k) => [
			x,
			y,
			z + end * rag(k + (end + 1) * 9)
		]);
	}), side);
	for (let k = 0; k < SLICES; k++) {
		for (const e of SIDES) {
			const f = p.cell(k, PLATED[e]);
			if (rnd$3() < .34 && !LETTERED[e].includes(k)) {
				p.recess(f, .5, .7, deep$3);
				open.add(`${e}${k}`);
			} else for (const q of p.strips(f, [
				0,
				1,
				0
			], 2)) p.panel(q, .16, .12, .03);
			p.panel(p.cell(k, e > 0 ? 1 : 5), .24, .1, .03);
		}
		if (rnd$3() < .6) p.panel(p.cell(k, 3), .6, .12, .03, frame$2);
	}
	const upright = (n) => Math.abs(n[0]) > .7;
	p.seam([
		0,
		high * LEVEL.boot,
		0
	], [
		0,
		1,
		0
	], high * .08, boot, upright);
	p.seam([
		0,
		high * LEVEL.sheer,
		0
	], [
		0,
		1,
		0
	], high * .05, sheer, upright);
	p.paint(foot, (n, f) => f.mat === side && Math.abs(n[0]) > .3 && p.center(f)[1] < high * LEVEL.foot);
	p.paint(sheer, (n, f) => f.mat === side && upright(n) && p.center(f)[1] > high * LEVEL.sheer);
	for (const f of p.faces.slice()) if (f.tag === "cap0" || f.tag === "cap1") p.recess(f, .9, HOLD, deep$3);
	return p;
}
function hold({ s: { hx, hz }, high }, e) {
	const decks = [.3, .62].map((t) => slab([
		[-4.6, high * t - .25],
		[0, high * t - .25],
		[.6, high * t + .1],
		[-4.6, high * t + .25]
	], hx * 1.8, frame$2, { inset: .1 }).turn(0, e > 0 ? 0 : Math.PI, 0).move(0, 0, e * (hz - .9)));
	const posts = [
		-hx * .55,
		0,
		hx * .5
	].map((x) => hull([{
		y: high * .06,
		w: .6,
		d: .9,
		x,
		z: e * (hz - 2),
		c: .1
	}, {
		y: high - .8,
		w: .6,
		d: .9,
		x,
		z: e * (hz - 2),
		c: .1
	}], steel$3));
	const cables = Array.from({ length: 5 }, () => {
		const [x, y] = [span$3(-hx * .8, hx * .8), span$3(high * .3, high * .95)];
		return tube([
			[
				x,
				y,
				e * (hz - 3)
			],
			[
				x + span$3(-.4, .4),
				y - span$3(.2, 1),
				e * (hz - .4)
			],
			[
				x + span$3(-1, 1),
				y - span$3(1, 3.4),
				e * (hz - .2)
			]
		], .09, rubber$1, 4);
	});
	return merge(...decks, ...posts, ...cables);
}
function rail$1({ s: { hx, hz }, ship, high, rag }, e) {
	const n = Math.round(hz / 2.6);
	const tall = (q) => Math.min(4.6, .7 + (Math.sin(q * .55 + rag(1) * 9 + e) + .6 * Math.sin(q * 1.7 + rag(2) * 9 + e)) * 1.9);
	const lean = e * .35;
	return Array.from({ length: n }, (_, k) => {
		const [z0, z1] = [-hz + 2 * hz * k / n, -hz + 2 * hz * (k + 1) / n];
		const [u, v] = [Math.max(-.2, tall(k)), Math.max(-.2, tall(k + 1))];
		if (u < .3 && v < .3) return [];
		const sheet = loft([[
			[
				e * (hx - .32),
				high - .6,
				z0
			],
			[
				e * (hx + .02),
				high - .6,
				z0
			],
			[
				e * (hx + .02),
				high - .6,
				z1
			],
			[
				e * (hx - .32),
				high - .6,
				z1
			]
		], [
			[
				e * (hx - .3) + lean,
				high + u,
				z0
			],
			[
				e * hx + lean,
				high + u,
				z0
			],
			[
				e * hx + lean,
				high + v,
				z1
			],
			[
				e * (hx - .3) + lean,
				high + v,
				z1
			]
		]].map((r) => e > 0 ? r : r.toReversed()), coat(ship, "sheer"));
		return k % 2 ? [sheet, tube([[
			e * (hx - .5),
			high - .4,
			z0
		], [
			e * (hx - .5) + lean * .8,
			high + u + .7,
			z0 + .3
		]], .17, frame$2, 4)] : [sheet];
	}).flat();
}
function curls({ s: { hx, hz }, ship, high, rag }, e) {
	return Array.from({ length: SLICES }, (_, k) => {
		const side = k % 3 === 2 ? 0 : k % 3 ? 1 : -1;
		const y = side ? high * (.3 + .075 * k) : high - .15;
		const x = side ? side * hx : -hx * .8 + k / SLICES * hx * 1.6;
		const long = 1.8 + Math.abs(rag(k * 3 + e)) * 1.5;
		const curl = .6 + Math.abs(rag(k + 4)) * .7;
		const at = (t, o) => side ? [
			x + side * curl * t * t,
			y + o * 1.5 * (1 - t * .7),
			e * (hz - .4 + long * t)
		] : [
			x + o * 1.5 * (1 - t * .7),
			y + curl * t * t,
			e * (hz - .4 + long * t)
		];
		return loft([
			0,
			.4,
			.75,
			1
		].map((t) => {
			const [a, b] = [at(t, -1), at(t, 1)];
			const [dx, dy] = side ? [side * .22, 0] : [0, .22];
			const ring = [
				a,
				b,
				[
					b[0] - dx,
					b[1] - dy,
					b[2]
				],
				[
					a[0] - dx,
					a[1] - dy,
					a[2]
				]
			];
			return (side ? side * e : -e) > 0 ? ring.toReversed() : ring;
		}), side ? coat(ship, y < high * LEVEL.foot ? "foot" : "side") : frame$2);
	});
}
function frames({ s: { hx, hz }, high }) {
	return Array.from({ length: 17 }, (_, k) => {
		const z = -hz + hz * (k + 1) / SLICES;
		return rnd$3() < .2 ? [] : SIDES.map((e) => tube([
			[
				e * hx * .94,
				high * .18,
				z
			],
			[
				e * hx * 1.005,
				high * LEVEL.turn,
				z
			],
			[
				e * hx * 1.005,
				high * .98,
				z
			]
		], .13, frame$2, 4));
	}).flat();
}
function signs(w) {
	const { s: { hx }, ship, high } = w;
	const off = hx * SWELL + .16;
	const name = `${ship * 37 + 104}`;
	return SIDES.flatMap((e) => {
		const middle = zAt(w, LETTERED[e][1] + .5);
		const cuts = LETTERED[-e].map((k, i) => ({
			z: zAt(w, k + .5),
			word: `${i + 1}`
		})).filter((_, i) => i !== 1);
		return [facing(stencil(name, high * .24, mark$3), e).move(e * off, high * LEVEL.name, middle), ...cuts.flatMap(({ z, word }) => [...Array.from({ length: Math.floor(high * .52 / 1.7) }, (_, i) => facing(slab([
			[-.17, 0],
			[.17, 0],
			[.17, 1.05],
			[-.17, 1.05]
		], .06, mark$3, {
			axis: "z",
			inset: 0
		}), e).move(e * off, high * .41 + i * 1.7, z)), facing(stencil(word, 2.4, mark$3), e).move(e * off, high * LEVEL.name, z + 1.9)])];
	});
}
function ports(w) {
	const { s: { hx }, high, open } = w;
	const [x, y] = [hx * SWELL, high * LEVEL.ports];
	return SIDES.flatMap((e) => Array.from({ length: 18 }, (_, i) => i).filter((i) => !open.has(`${e}${i >> 1}`) && !LETTERED[e].includes(i >> 1)).flatMap((i) => {
		const z = zAt(w, i / 2 + .25);
		const rim = lathe([
			[.86, 0],
			[.86, .2],
			[.5, .24]
		], 9, frame$2, "x");
		rim.pick([
			1,
			0,
			0
		]).mat = deep$3;
		return [(e > 0 ? rim : rim.turn(0, Math.PI, 0)).move(e * x, y, z)];
	}));
}
function gear({ s: { hx, hz }, ship, high }) {
	const [sheer, boot] = [coat(ship, "sheer"), coat(ship, "boot")];
	const hatch = (z, lid) => {
		const p = hull([{
			y: high,
			w: hx * 1.1,
			d: 9,
			z,
			c: .3
		}, {
			y: high + .8,
			w: hx * 1.1,
			d: 9,
			z,
			c: .3
		}], sheer);
		const top = p.pick([
			0,
			1,
			0
		]);
		if (lid) p.strips(top, [
			0,
			0,
			1
		], 4).forEach((q) => p.panel(q, .16, .12, .03, frame$2));
		else p.recess(top, .6, .6, deep$3);
		return p;
	};
	const winch = (z, x) => merge(lathe([
		[.62, -1.3],
		[.62, -1.2],
		[.4, -1.15],
		[.4, 1.15],
		[.62, 1.2],
		[.62, 1.3]
	], 9, steel$3, "x").move(x, high + .68, z), ...[-1.6, 1.6].map((o) => hull([{
		y: high,
		w: .3,
		d: 1.5,
		x: x + o,
		z,
		c: .05
	}, {
		y: high + 1.2,
		w: .3,
		d: .6,
		x: x + o,
		z,
		c: .05
	}], boot)));
	const bitts = SIDES.flatMap((e) => [
		-.62,
		-.1,
		.5
	].flatMap((t) => [-.7, .7].map((o) => lathe([
		[.36, high],
		[.34, high + .8],
		[.5, high + .9],
		[.46, high + 1.05]
	], 7, frame$2, "y").move(e * hx * .84, 0, hz * t + o))));
	const boom = rod([
		-hx * .62,
		high + .5,
		-hz * .42
	], [
		hx * .3,
		high + .9,
		hz * .34
	], .34, trim$1, 8);
	return [
		hatch(-hz * .56, true),
		hatch(hz * .52, false),
		winch(-hz * .12, hx * .5),
		winch(hz * .2, -hx * .5),
		...bitts,
		boom
	];
}
function wreck(b, s, ship) {
	reseed$3(977 + ship * 53);
	const own = ship * 6.1 + 2;
	const w = {
		s,
		ship,
		high: s.y1,
		rag: (k) => Math.sin(k * 5.3 + own) * 1.5 + Math.sin(k * 11.9 + own) * .9,
		open: /* @__PURE__ */ new Set()
	};
	const put = (list, bevel) => b.place(merge(...list), [
		s.x,
		0,
		s.z
	], s.yaw, { bevel });
	put([shell(w)], .09);
	put(gear(w), .05);
	put(SIDES.flatMap((e) => [
		hold(w, e),
		...rail$1(w, e),
		...curls(w, e)
	]), 0);
	put([
		...frames(w),
		...ports(w),
		...signs(w)
	], 0);
}
// src/view/stagebuild.ts
const { main: main$1, second: second$1, accent: accent$1, frame: frame$1, steel: steel$2, rubber, trim, brass, mark: mark$2, deep: deep$2 } = MAT;
const paint = (c) => ({
	...COATS,
	[main$1]: {
		color: c["main"],
		rough: .86,
		metal: 0,
		rust: c["rust"]
	},
	[second$1]: {
		color: c["second"],
		rough: .84,
		metal: 0,
		rust: c["rust"]
	},
	[accent$1]: {
		color: c["accent"],
		rough: .7,
		metal: 0,
		rust: c["rust"] * .8
	},
	[frame$1]: {
		color: c["frame"],
		rough: .8,
		metal: .2
	},
	[steel$2]: {
		color: 8156524,
		rough: .55,
		metal: .6
	},
	[rubber]: {
		color: 2433311,
		rough: .9,
		metal: 0
	},
	[trim]: {
		color: c["trim"],
		rough: .8,
		metal: 0
	},
	[brass]: {
		color: 0xa9864a,
		rough: .5,
		metal: .6
	},
	[mark$2]: {
		color: 0xe6dfcd,
		rough: .8,
		metal: 0
	},
	[deep$2]: {
		color: 5983301,
		rough: .95,
		metal: 0
	},
	[MAT.gun]: {
		color: 4867650,
		rough: .7,
		metal: .4
	},
	[MAT.edge]: {
		color: 0xbab2a4,
		rough: .6,
		metal: .4
	},
	[MAT.eye]: {
		color: 0xffc060,
		rough: .4,
		metal: 0,
		glow: 1
	},
	[MAT.heat]: {
		color: 2761504,
		rough: .6,
		metal: .4,
		glow: 0
	}
});
const LOOKS = {
	saltpan: {
		sky: {
			zenith: 3112860,
			mid: 8831174,
			haze: 0xf4e6d0,
			ground: 0xc9bcad,
			sun: 0xfff1da,
			sunPower: 4.6,
			sunDir: [
				-.62,
				.55,
				.5
			],
			ambient: .4,
			half: 480,
			cloud: .55
		},
		soil: {
			kind: "crust",
			low: 0xa59c93,
			high: 0xc9c2b8,
			patch: 0xb39a8a,
			relief: .75,
			brine: [
				2069660,
				0xcc9a52,
				0xd97a90
			],
			salt: 0xe4dcd0,
			road: 9405044,
			rust: 0xb0664a
		},
		shade: [
			.34,
			.4,
			.5
		],
		dust: 0xe5dfd4,
		palette: {
			...paint({
				main: 0xb0664a,
				second: 6066066,
				accent: 0xd9a648,
				frame: 7166544,
				trim: 0xe8ddd0,
				rust: 1
			}),
			[trim]: {
				color: 0xd3d2cc,
				rough: .2,
				metal: 0,
				clear: 1
			},
			[MAT.heat]: {
				color: 0xd8c6a8,
				rough: .16,
				metal: 0,
				clear: 1
			}
		}
	},
	drydock: {
		sky: {
			zenith: 5996462,
			mid: 0xb7b3c4,
			haze: 0xf4dcc2,
			ground: 0x9a9490,
			sun: 0xffe6c6,
			sunPower: 5.2,
			sunDir: [
				.72,
				.5,
				.38
			],
			ambient: .6,
			half: 480,
			cloud: .7
		},
		soil: {
			kind: "slab",
			low: 0xa3a5a4,
			high: 0xc3c4c0,
			patch: 0xa99e90,
			pool: 6846330,
			relief: .6,
			plots: .06
		},
		shade: [
			.36,
			.4,
			.5
		],
		dust: 0xc9bfb0,
		palette: paint({
			main: 0xbdb9b0,
			second: 5605770,
			accent: 0xb0735a,
			frame: 7236203,
			trim: 0xe0b95a,
			rust: 1
		})
	},
	whalefall: {
		sky: {
			zenith: 4158592,
			mid: 0x9cc6c4,
			haze: 0xf0e7d3,
			ground: 9077362,
			sun: 0xfff0d8,
			sunPower: 5.4,
			sunDir: [
				-.55,
				.48,
				-.5
			],
			ambient: .42,
			half: 480,
			cloud: .9
		},
		soil: {
			kind: "silt",
			low: 8359044,
			high: 0xa9b0a3,
			patch: 0x9c8873,
			pool: 5205866,
			relief: .75
		},
		shade: [
			.34,
			.42,
			.46
		],
		dust: 0xdcd3bd,
		palette: {
			...paint({
				main: 0xf6efdf,
				second: 0xdfd3bd,
				accent: 0xc08a72,
				frame: 0x9c8d76,
				trim: 0xb0826e,
				rust: 0
			}),
			[MAT.heat]: {
				color: 0xa66048,
				rough: .8,
				metal: .1
			}
		}
	}
};
var StageBuilder = class extends Builder {
	spans = [];
	host = "root";
	fine = /* @__PURE__ */ new Set();
	constructor(id, palette, seed, hosts = 0) {
		super(id, palette, seed);
		this.joint("root", null, [
			0,
			0,
			0
		]);
		for (let i = 1; i <= hosts; i++) this.joint(`${i}`, null, [
			0,
			0,
			0
		]);
	}
	under(host, build) {
		this.host = host ? `${host}` : "root";
		build();
		this.host = "root";
	}
	place(p, at, yaw = 0, o = {}) {
		const from = this.parts.length;
		this.frame(this.host, yaw ? p.turn(0, yaw, 0) : p, {
			...o,
			at
		});
		if ((o.bevel ?? 0) < .05) for (const x of this.parts.slice(from)) this.fine.add(x);
	}
	geometry() {
		const g = super.geometry();
		const of = g.getAttribute("skinIndex");
		g.setAttribute("aHost", new BufferAttribute(Float32Array.from({ length: of.count }, (_, i) => of.getX(i)), 1));
		const [wear, look] = [g.getAttribute("aWear"), g.getAttribute("aLook")];
		g.setAttribute("aWear", new BufferAttribute(Float32Array.from({ length: of.count * 4 }, (_, i) => i % 4 < 2 ? wear.array[(i >> 2) * 2 + i % 4] : look.array[i]), 4));
		for (const name of ["skinIndex", "aLook"]) g.deleteAttribute(name);
		this.group(g);
		g.computeBoundingSphere();
		return g;
	}
	group(g) {
		const index = g.getIndex().array;
		let from = 0;
		const runs = this.parts.map((part) => {
			let end = from;
			while (end < index.length && index[end] < part.to) end += 3;
			const run = {
				part,
				tris: index.subarray(from, end)
			};
			from = end;
			return run;
		});
		const out = new Uint32Array(index.length);
		g.setIndex(new BufferAttribute(out, 1));
		let at = 0;
		this.bones.forEach(({ name }, host) => {
			const own = runs.filter((r) => r.part.bone === name).toReversed();
			const lay = (list) => {
				const start = at;
				for (const { tris } of list) {
					out.set(tris, at);
					at += tris.length;
				}
				return start;
			};
			lay(own.filter((r) => this.fine.has(r.part)));
			const start = lay(own.filter((r) => !this.fine.has(r.part)));
			if (host && at > start) this.spans.push(spanOf(g, host, start, at - start));
		});
	}
};
const { rnd: rnd$2, span: span$2, reseed: reseed$2 } = dice(1);
function rail(b, a, c, at, yaw) {
	const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 2.4));
	const parts = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		if (rnd$2() < .14) continue;
		const x = a[0] + (c[0] - a[0]) * t;
		const z = a[2] + (c[2] - a[2]) * t;
		parts.push(tube([[
			x,
			a[1],
			z
		], [
			x,
			a[1] + 1.15,
			z
		]], .05, steel$2, 5));
	}
	parts.push(tube([[
		a[0],
		a[1] + 1.15,
		a[2]
	], [
		c[0],
		c[1] + 1.15,
		c[2]
	]], .05, steel$2, 5), tube([[
		a[0],
		a[1] + .6,
		a[2]
	], [
		c[0],
		c[1] + .6,
		c[2]
	]], .035, steel$2, 5));
	b.place(merge(...parts), at, yaw, { bevel: .005 });
}
function crib(b, s) {
	const cap = 1.5;
	const rows = Math.max(3, Math.round((s.y1 - cap) / 1.5));
	const h = (s.y1 - cap) / rows;
	const logs = [];
	for (let i = 0; i < rows; i++) {
		const along = i % 2 === 0;
		const len = along ? s.hz : s.hx;
		const wide = along ? s.hx : s.hz;
		const n = Math.max(3, Math.round(wide / 1.9));
		for (let k = 0; k < n; k++) {
			const o = -wide + .85 + k * (wide * 2 - 1.7) / (n - 1);
			const w = 1.62 + rnd$2() * .1;
			const l = len * 2 - rnd$2() * .5;
			const ring = (y) => ({
				y,
				w: along ? w : l,
				d: along ? l : w,
				x: along ? o : 0,
				z: along ? 0 : o,
				c: .16
			});
			logs.push(hull([ring(i * h + .02), ring((i + 1) * h - .04)], rnd$2() < .22 ? second$1 : main$1));
		}
	}
	b.place(merge(...logs), [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .06 });
	const top = hull([{
		y: s.y1 - cap,
		w: s.hx * 2,
		d: s.hz * 2,
		c: .4
	}, {
		y: s.y1,
		w: s.hx * 2,
		d: s.hz * 2,
		c: .4
	}], accent$1);
	for (const q of top.strips(top.pick([
		0,
		1,
		0
	]), [
		0,
		0,
		1
	], 5)) top.panel(q, .3, .12, .05);
	for (const d of [
		[
			0,
			0,
			1
		],
		[
			0,
			0,
			-1
		],
		[
			1,
			0,
			0
		],
		[
			-1,
			0,
			0
		]
	]) top.strips(top.pick(d), d[2] ? [
		1,
		0,
		0
	] : [
		0,
		0,
		1
	], 6).forEach((q) => top.recess(q, .2, .4));
	b.place(top, [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .07 });
	const ties = [];
	for (const x of [-1, 1]) for (const z of [-1, 1]) ties.push(tube([[
		x * s.hx * .62,
		s.y1 - cap,
		z * (s.hz + .12)
	], [
		x * s.hx * .62,
		0,
		z * (s.hz + .12)
	]], .16, steel$2, 6), tube([[
		x * (s.hx + .12),
		s.y1 - cap,
		z * s.hz * .6
	], [
		x * (s.hx + .12),
		0,
		z * s.hz * .6
	]], .16, steel$2, 6));
	b.place(merge(...ties), [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .01 });
}
function quay(b, s) {
	const at = [
		s.x,
		0,
		s.z
	];
	const p = hull([
		{
			y: 0,
			w: s.hx * 2,
			d: s.hz * 2,
			c: 1.2
		},
		{
			y: s.y1 * .33,
			w: s.hx * 2,
			d: s.hz * 2,
			c: 1.2
		},
		{
			y: s.y1 * .66,
			w: s.hx * 2,
			d: s.hz * 2,
			c: 1.2
		},
		{
			y: s.y1,
			w: s.hx * 2,
			d: s.hz * 2,
			c: 1.2
		}
	], main$1);
	p.sides = 8;
	for (let k = 0; k < 3; k++) for (const i of [
		0,
		2,
		4,
		6
	]) {
		const f = p.cell(k, i);
		const wide = i === 0 || i === 4;
		p.strips(f, wide ? [
			1,
			0,
			0
		] : [
			0,
			0,
			1
		], wide ? 9 : 11).forEach((q, j) => k === 1 && j % 4 === 2 ? p.recess(q, .9, 1.1, deep$2) : p.panel(q, .12, .12, .03));
	}
	const top = p.pick([
		0,
		1,
		0
	]);
	p.inset(top, 2.2);
	top.mat = second$1;
	p.inset(top, .5);
	top.mat = main$1;
	for (const q of p.strips(top, [
		0,
		0,
		1
	], 7)) for (const r of p.strips(q, [
		1,
		0,
		0
	], 6)) p.panel(r, .1, .1, .03);
	p.seam([
		0,
		s.y1 - 1.2,
		0
	], [
		0,
		1,
		0
	], .7, trim, (n) => Math.abs(n[1]) < .3);
	b.place(p, at, s.yaw, { bevel: .1 });
	const inner = s.x < 0 ? 1 : -1;
	rail(b, [
		-inner * (s.hx - 1),
		s.y1,
		-s.hz + 2
	], [
		-inner * (s.hx - 1),
		s.y1,
		s.hz - 2
	], at, s.yaw);
	const lad = [];
	for (const z of [-s.hz * .5, s.hz * .35]) {
		for (const o of [-.5, .5]) lad.push(tube([[
			inner * (s.hx + .35),
			0,
			z + o
		], [
			inner * (s.hx + .35),
			s.y1 + 1,
			z + o
		]], .07, steel$2, 5));
		for (let y = .5; y < s.y1; y += .7) lad.push(tube([[
			inner * (s.hx + .35),
			y,
			z - .5
		], [
			inner * (s.hx + .35),
			y,
			z + .5
		]], .045, steel$2, 5));
	}
	b.place(merge(...lad), at, s.yaw, { bevel: .005 });
}
function gantry(b, s, other) {
	const h = s.y1;
	const list = [];
	for (const x of [-1, 1]) for (const z of [-1, 1]) list.push(hull([{
		y: 0,
		w: 1.7,
		d: 1.7,
		x: x * 3.4,
		z: z * 3.4,
		c: .25
	}, {
		y: h,
		w: 1.3,
		d: 1.3,
		x: x * 3,
		z: z * 3,
		c: .25
	}], accent$1));
	for (let y = 3; y < h - 4; y += 7) for (const e of [-1, 1]) {
		list.push(rod([
			e * 3.3,
			y,
			-3.2
		], [
			e * 3.2,
			y + 7,
			3.1
		], .28, frame$1, 7), rod([
			-3.2,
			y,
			e * 3.3
		], [
			3.1,
			y + 7,
			e * 3.2
		], .28, frame$1, 7));
		list.push(rod([
			e * 3.3,
			y,
			-3.2
		], [
			e * 3.3,
			y,
			3.2
		], .32, accent$1, 7), rod([
			-3.2,
			y,
			e * 3.3
		], [
			3.2,
			y,
			e * 3.3
		], .32, accent$1, 7));
	}
	const foot = hull([
		{
			y: 0,
			w: 9,
			d: 9,
			c: 1
		},
		{
			y: 2.4,
			w: 9,
			d: 9,
			c: 1
		},
		{
			y: 3.2,
			w: 7.6,
			d: 7.6,
			c: 1
		}
	], main$1);
	foot.panel(foot.pick([
		0,
		0,
		1
	]), .4);
	b.place(merge(...list), [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .06 });
	b.place(foot, [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .1 });
	if (s.x > other.x) return;
	const dx = other.x - s.x;
	const dz = other.z - s.z;
	const len = Math.hypot(dx, dz) + 60;
	const yaw = Math.atan2(dx, dz);
	const at = [
		(s.x + other.x) / 2,
		h,
		(s.z + other.z) / 2
	];
	const g = slab([
		[-len / 2, 0],
		[len / 2, 0],
		[len / 2, 5],
		[len / 2 - 6, 7],
		[-len / 2 + 6, 7],
		[-len / 2, 5]
	], 6, accent$1, { inset: .7 });
	for (const d of [1, -1]) for (const q of g.strips(g.pick([
		d,
		0,
		0
	]), [
		0,
		0,
		1
	], 15)) g.recess(q, .6, 1.6, deep$2);
	g.seam([
		0,
		.8,
		0
	], [
		0,
		1,
		0
	], .7, trim, (n) => Math.abs(n[0]) > .7);
	b.place(g, at, yaw, { bevel: .1 });
	const cab = hull([
		{
			y: -6,
			w: 5,
			d: 6,
			c: .7
		},
		{
			y: -4,
			w: 5.6,
			d: 7,
			c: .7
		},
		{
			y: 0,
			w: 5.6,
			d: 7,
			c: .7
		}
	], second$1);
	for (const f of cab.pickAll([
		0,
		0,
		1
	], .6)) cab.recess(f, .4, .3, deep$2);
	b.place(cab, [
		at[0] + Math.sin(yaw) * 14,
		h,
		at[2] + Math.cos(yaw) * 14
	], yaw, { bevel: .08 });
	const hook = merge(rod([
		0,
		-18,
		0
	], [
		0,
		0,
		0
	], .12, rubber, 6), rod([
		.9,
		-18,
		0
	], [
		.9,
		0,
		0
	], .12, rubber, 6), hull([{
		y: -21,
		w: 2.4,
		d: 1,
		x: .4,
		c: .2
	}, {
		y: -18,
		w: 2.4,
		d: 1,
		x: .4,
		c: .2
	}], trim), tube([
		[
			.4,
			-21,
			0
		],
		[
			.4,
			-23.5,
			0
		],
		[
			-.8,
			-24.6,
			0
		],
		[
			-1.8,
			-23.6,
			0
		],
		[
			-1.7,
			-22.8,
			0
		]
	], .32, frame$1, 8));
	b.place(hook, [
		at[0] - Math.sin(yaw) * 8,
		h,
		at[2] - Math.cos(yaw) * 8
	], yaw, { bevel: .03 });
}
function wedge(b, s) {
	const hi = Math.max(s.h0, s.h1);
	const p = loft([[
		[
			-s.hx,
			0,
			-s.hz
		],
		[
			s.hx,
			0,
			-s.hz
		],
		[
			s.hx,
			0,
			s.hz
		],
		[
			-s.hx,
			0,
			s.hz
		]
	], [
		[
			-s.hx,
			s.h0 + .04,
			-s.hz
		],
		[
			s.hx,
			s.h0 + .04,
			-s.hz
		],
		[
			s.hx,
			s.h1 + .04,
			s.hz
		],
		[
			-s.hx,
			s.h1 + .04,
			s.hz
		]
	]], main$1);
	const top = p.pick([
		0,
		1,
		0
	]);
	p.inset(top, .8);
	for (const q of p.strips(top, [
		0,
		0,
		1
	], 9)) p.panel(q, .1, .08);
	for (const d of [1, -1]) p.panel(p.pick([
		d,
		0,
		0
	]), hi * .06, .12);
	b.place(p, [
		s.x,
		0,
		s.z
	], s.yaw, { bevel: .08 });
}
function drift(b, stage, s, tall) {
	if (s.t === "hill" || s.t === "ramp") return;
	const n = 44;
	const own = s.x * .37 + s.z * .71;
	const narrow = s.t === "cyl" ? s.r : Math.min(s.hx, s.hz);
	const edge = (u, grow) => {
		const c = Math.cos(u);
		const q = Math.sin(u);
		if (s.t === "cyl") return [c * (s.r + grow), q * (s.r + grow)];
		const k = 1 / Math.max(Math.abs(c) / s.hx, Math.abs(q) / s.hz);
		const l = Math.hypot(c * k, q * k);
		return [c * k * (1 + grow / l), q * k * (1 + grow / l)];
	};
	const yaw = s.t === "box" ? s.yaw : 0;
	const ring = (grow, lift) => Array.from({ length: n }, (_, i) => {
		const [x, z] = edge(-i / n * Math.PI * 2, grow(i));
		return [
			x,
			surfaceAt(stage, s.x + x * Math.cos(yaw) + z * Math.sin(yaw), s.z - x * Math.sin(yaw) + z * Math.cos(yaw)) + lift(i),
			z
		];
	});
	const rough = Math.min(1, narrow / 9);
	const heap = (i) => {
		const u = i / n * Math.PI * 2;
		return Math.max(.12, .42 + .4 * Math.sin(u * 2 + own) + rough * (.28 * Math.sin(u * 5 + own * 2.3) + .12 * Math.sin(u * 11 + own)));
	};
	const p = loft([
		ring((i) => 1.6 + heap(i) * tall * 2.6, () => -.35),
		ring((i) => .8 + heap(i) * tall * 1.2, (i) => heap(i) * tall * .34),
		ring((i) => .2 + heap(i) * tall * .4, (i) => heap(i) * tall * .78),
		ring(() => -.7, (i) => heap(i) * tall),
		...s.hp ? [ring((i) => -Math.min(.7 + heap(i) * tall * 1.3, narrow * .85), (i) => heap(i) * tall * .3)] : []
	], stage.id === "saltpan" ? mark$2 : stage.id === "drydock" ? main$1 : REEF.silt, [false, !!s.hp]);
	for (const f of p.faces) f.soft = true;
	b.place(p, [
		s.x,
		0,
		s.z
	], yaw, { bevel: .02 });
}
function skull(b, s) {
	const { hx, hz } = s;
	const h = s.y1;
	const at = [
		s.x,
		0,
		s.z
	];
	const soft = (p) => {
		for (const f of p.faces) f.soft = true;
		return p;
	};
	const round = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
	const dome = loft(Array.from({ length: 19 }, (_, k) => {
		const t = k / 18;
		const z = -hz * 1.15 + t * hz * 2.2;
		const w = hx * (.16 + .86 * Math.sin(Math.min(1, t * 1.3) * Math.PI * .6)) * (t > .9 ? .86 : 1);
		const top = h * (.24 + .76 * Math.sin(Math.min(1, t * 1.2) * Math.PI * .6)) * (t > .9 ? .9 : 1);
		return round(28, (u) => {
			const c = Math.cos(u);
			const q = Math.sin(u);
			const socket = Math.exp(-(((Math.abs(c) - .92) / .2) ** 2) - ((t - .42) / .13) ** 2 - ((q - .05) / .42) ** 2);
			const brow = Math.exp(-(((Math.abs(c) - .75) / .25) ** 2) - ((t - .56) / .12) ** 2) * Math.max(0, q);
			const ridge = .1 * Math.exp(-((c / .12) ** 2)) * Math.max(0, q) * Math.sin(t * Math.PI);
			const k0 = 1 - socket * .6 + brow * .12 + ridge + .012 * Math.sin(u * 6 + k);
			return [
				c * w * k0,
				top * .46 + q * top * .54 * k0,
				z
			];
		});
	}), main$1);
	b.place(soft(dome), at, s.yaw, { bevel: .14 });
	const beam = (path, r, mat) => soft(loft(path.map((v, k) => {
		const [rx, ry] = r(k / (path.length - 1));
		return round(14, (u) => [
			v[0] + Math.cos(u) * rx,
			v[1] + Math.sin(u) * ry,
			v[2] + Math.sin(u) * ry * .2
		]);
	}), mat));
	const list = [];
	for (const e of [-1, 1]) {
		list.push(beam(Array.from({ length: 12 }, (_, k) => [
			e * (hx * .42 - k * .42),
			h * .52 - k * k * .075,
			-hz * .9 - k * 3.1
		]).reverse(), (t) => [.5 + 2.4 * t, .5 + 2.2 * t], main$1));
		list.push(beam(Array.from({ length: 14 }, (_, k) => [
			e * (hx * 1.02 + Math.sin(k / 13 * Math.PI) * 5.5 - k * .72),
			1.4 + (k < 2 ? (2 - k) * 1.6 : 0),
			hz * .3 - k * 3.6
		]).reverse(), (t) => [.6 + 1 * t, .8 + 1.5 * t], second$1));
	}
	for (const p of list) b.place(p, at, s.yaw, { bevel: .08 });
}
function litter(b, stage) {
	const free = (x, z, r) => stage.solids.every((s) => s.t === "hill" ? true : Math.hypot(x - s.x, z - s.z) > r + ("r" in s ? s.r : Math.hypot(s.hx, s.hz) * .9));
	const bone = stage.id === "whalefall";
	const list = [];
	for (let i = 0; i < 340; i++) {
		const x = span$2(-stage.half, stage.half);
		const z = span$2(-stage.half, stage.half);
		if (!free(x, z, 4)) continue;
		const y = surfaceAt(stage, x, z);
		const k = .2 + 1.3 * rnd$2() ** 2.4;
		const t = rnd$2();
		let p;
		if (t < .5) p = lathe([
			[k, -.5],
			[k * .9, k * .3],
			[k * .4, k * .62]
		], 7, bone ? second$1 : main$1, "y").scale(1, .8, span$2(.7, 1.6));
		else if (t < .7) p = slab([
			[-k * 2, 0],
			[k * 2, 0],
			[k * 1.4, k * 1.3],
			[-k * 1.1, k * 1.7]
		], .25, bone ? main$1 : frame$1, { inset: .08 }).turn(span$2(-.6, .6), 0, span$2(.7, 1.4));
		else if (t < .88) p = tube([
			[
				-k * 2,
				.1,
				0
			],
			[
				0,
				k * .7,
				.3
			],
			[
				k * 2,
				.1,
				.8
			]
		], .16 * k, bone ? main$1 : steel$2, 7);
		else p = hull([{
			y: -.3,
			w: 1.6 * k,
			d: 1.1 * k,
			c: .12
		}, {
			y: .9 * k,
			w: 1.6 * k,
			d: 1.1 * k,
			c: .12
		}], accent$1);
		list.push(p.turn(0, span$2(0, 6.28), 0).move(x, y, z));
	}
	b.place(merge(...list), [
		0,
		0,
		0
	], 0, { bevel: bone ? .04 : 0 });
}
function horizon(b, stage) {
	const far = stage.half;
	const k = far / 225;
	if (stage.id === "drydock") {
		hulk(b, [
			-60 * k,
			-10,
			430 * k
		], 1.75, .1, 5);
		for (let i = 0; i < 18; i++) {
			const a = i / 18 * 6.283 + .2;
			const r = far * span$2(1.45, 1.9);
			if (Math.abs(a - 6.15) < .55 || a < .5) continue;
			const at = [
				Math.sin(a) * r,
				rim(stage, Math.sin(a) * r, Math.cos(a) * r) - 6,
				Math.cos(a) * r
			];
			if (i % 3 === 0) {
				const silo = [];
				for (let k = 0; k < 4; k++) {
					const h = 46 + k % 2 * 7;
					const c = lathe([
						[11, 0],
						[11, h],
						[9.6, h + 3.4],
						[3, h + 6.4],
						[2.6, h + 9]
					], 20, k % 2 ? second$1 : main$1, "y");
					for (let q = 1; q < 6; q++) c.seam([
						0,
						h * q / 6,
						0
					], [
						0,
						1,
						0
					], .5);
					silo.push(c.move(-36 + k * 24, 0, 0));
				}
				silo.push(hull([{
					y: 58,
					w: 92,
					d: 5,
					c: .6
				}, {
					y: 64,
					w: 92,
					d: 5,
					c: .6
				}], accent$1), rod([
					-46,
					0,
					0
				], [
					-46,
					74,
					0
				], 2.4, trim, 10));
				b.place(merge(...silo), at, a, { bevel: .2 });
			} else shed(b, at, a, i % 6 === 1 ? 0 : i % 6 === 4 ? 2 : i % 6 === 2 ? 1 : 0, i);
		}
		for (const [x, z] of [
			[-420 * k, -260 * k],
			[380 * k, -390 * k],
			[90 * k, 470 * k]
		]) {
			const p = merge(rod([
				-9,
				0,
				0
			], [
				-3,
				90,
				0
			], 1.6, accent$1, 7), rod([
				9,
				0,
				0
			], [
				3,
				90,
				0
			], 1.6, accent$1, 7), rod([
				-34,
				84,
				0
			], [
				74,
				104,
				0
			], 2.2, accent$1, 7), rod([
				0,
				90,
				0
			], [
				0,
				122,
				0
			], 1.3, accent$1, 7), rod([
				0,
				122,
				0
			], [
				70,
				103,
				0
			], .4, frame$1, 6), rod([
				0,
				122,
				0
			], [
				-32,
				85,
				0
			], .4, frame$1, 6));
			b.place(p, [
				x,
				rim(stage, x, z) - 3,
				z
			], span$2(0, 6), { bevel: .1 });
		}
		return;
	}
	if (stage.id === "saltpan") {
		hulk(b, [
			-90 * k,
			-12,
			440 * k
		], 1.2, .2, 2);
		hulk(b, [
			330 * k,
			-14,
			-400 * k
		], 2.3, -.24, 9);
		hulk(b, [
			-520 * k,
			-14,
			60 * k
		], 2.9, .16, 17);
	} else {
		hulk(b, [
			-520 * k,
			-18,
			-250 * k
		], .5, .26, 21, MAT.heat);
		hulk(b, [
			120 * k,
			-16,
			470 * k
		], 1.9, -.3, 4, MAT.heat);
		for (let i = 0; i < 6; i++) vertebra(b, [
			-150 + i * 52,
			rim(stage, -150 + i * 52, -far - 110 - i * 9) - 3,
			-far - 110 - i * 9
		], 1.4 + i * .05, 12, 12, 26);
		for (let i = 0; i < 11; i++) {
			const t = i / 10;
			for (const e of [-1, 1]) {
				const [x, z] = [far + 130 + e * (30 + 16 * Math.sin(t * 3.1)), -260 + t * 330];
				b.place(rib({
					t: "cyl",
					x,
					z,
					r: 6,
					y0: 0,
					y1: 62 + 34 * Math.sin(t * 3.1),
					tag: "rib"
				}, -e).poly, [
					x,
					0,
					z
				], 0, { bevel: .1 });
			}
		}
	}
}
function rim(stage, x, z) {
	const d = Math.max(Math.abs(x), Math.abs(z)) - (stage.half + 12);
	if (d <= 0) return 0;
	const k = Math.min(1, d / 260);
	return k * k * (12 * Math.sin(x * .007 + 1.3) * Math.cos(z * .006) + 7 * Math.sin(x * .013 + z * .011)) + (d > 700 ? (d - 700) * .045 * (1 + .7 * Math.sin(x * .0021 + z * .0033)) : 0);
}
const huesOf = (stage) => coatsOf(stage).map((coat) => LOOKS[stage.id].palette[coat].color);
function buildStage(stage) {
	reseed$2(97 + stage.id.length * 13);
	const look = LOOKS[stage.id];
	const b = new StageBuilder(stage.id, look.palette, 5, stage.solids.length);
	const gantries = stage.solids.filter((s) => s.tag === "gantry" && s.t === "box");
	const [host, coats] = [hostsOf(stage), coatsOf(stage)];
	stage.solids.forEach((s, i) => b.under(host[i], () => {
		if ("hp" in s) return;
		if (s.t === "ramp") wedge(b, s);
		if (s.t === "cyl") b.place(lathe([
			[s.r * 1.1, s.y0],
			[s.r * 1.1, s.y0 + .8],
			[s.r * .74, s.y0 + 1.2],
			[s.r * .66, s.y0 + 3.4],
			[s.r, s.y0 + 4.2],
			[s.r, s.y1 - .5],
			[s.r * .86, s.y1]
		], 24, second$1, "y"), [
			s.x,
			0,
			s.z
		], 0, { bevel: .1 });
		if (s.t === "box") {
			if (s.tag === "beam" || s.tag.startsWith("ship") && s.tag !== "ship.stern") return;
			if (s.tag === "ship.stern") hulk(b, [
				s.x,
				-1,
				s.z + 84
			], s.yaw, 0, 9, main$1, true);
			else if (s.tag === "hull") wreck(b, s, shipOf(coats[i]));
			else if (s.tag === "quay") quay(b, s);
			else if (s.tag === "gantry") gantry(b, s, gantries.find((g) => g !== s));
			else if (s.tag === "block") crib(b, s);
			else if (s.tag === "skull") skull(b, s);
			else if (s.tag === "vertebra") vertebra(b, [
				s.x,
				0,
				s.z
			], s.yaw, s.hx, s.hz, s.y1);
			else {
				const p = hull([
					{
						y: s.y0,
						w: s.hx * 2,
						d: s.hz * 2,
						c: .5
					},
					{
						y: s.y1 - .7,
						w: s.hx * 2,
						d: s.hz * 2,
						c: .5
					},
					{
						y: s.y1,
						w: s.hx * 2 - 1,
						d: s.hz * 2 - 1,
						c: .5
					}
				], s.tag === "deck" ? main$1 : trim);
				for (const i of [
					0,
					2,
					4,
					6
				]) for (const q of p.strips(p.cell(0, i), i % 4 ? [
					0,
					0,
					1
				] : [
					1,
					0,
					0
				], 4)) p.panel(q, .18, .14);
				for (const q of p.strips(p.pick([
					0,
					1,
					0
				]), [
					1,
					0,
					0
				], 5)) p.panel(q, .14, .1, .03, s.tag === "deck" ? frame$1 : second$1);
				b.place(p, [
					s.x,
					0,
					s.z
				], s.yaw, { bevel: .08 });
				b.place(bolts([
					[
						-s.hx + 1.4,
						s.y1,
						-s.hz + 1.4
					],
					[
						s.hx - 1.4,
						s.y1,
						-s.hz + 1.4
					],
					[
						-s.hx + 1.4,
						s.y1,
						s.hz - 1.4
					],
					[
						s.hx - 1.4,
						s.y1,
						s.hz - 1.4
					]
				], .5, "y", steel$2), [
					s.x,
					0,
					s.z
				], s.yaw, { bevel: .05 });
			}
		}
	}));
	for (const s of stage.solids) if (s.tag !== "beam" && s.tag !== "ship.house") drift(b, stage, s, s.tag === "hull" ? 3.4 : s.tag === "quay" || s.tag === "container" || s.tag === "gantry" ? 1.3 : "r" in s && s.r < 4 ? 1.1 : 2.4);
	dress(b, stage);
	litter(b, stage);
	const distant = new StageBuilder(`${stage.id}-far`, look.palette, 6);
	horizon(distant, stage);
	return {
		near: b.geometry(),
		far: distant.geometry(),
		hosts: b.spans
	};
}
function buildGround(stage) {
	const inner = 150;
	const e = stage.half + 12;
	const coords = [];
	const outer = [];
	for (let r = e + 14; r < 2700; r *= 1.075) outer.push(r);
	for (const r of outer.slice().reverse()) coords.push(-r);
	for (let i = 0; i <= inner; i++) coords.push(-e + 2 * e * i / inner);
	coords.push(...outer);
	const n = coords.length;
	const pos = new Float32Array(n * n * 3);
	const idx = [];
	const hills = stage.solids.filter((s) => s.t === "hill");
	coords.forEach((z, j) => coords.forEach((x, i) => {
		const k = j * n + i;
		pos[k * 3] = x;
		const hill = hills.reduce((h, s) => Math.max(h, hillHeight(s, x, z)), 0);
		pos[k * 3 + 1] = hill + rim(stage, x, z);
		pos[k * 3 + 2] = z;
		if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
	}));
	const g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}
const linear = (hex) => {
	const c = new Color(hex);
	return [
		c.r,
		c.g,
		c.b
	];
};
// src/view/rockfile.ts
const KINDS = {
	Int8Array,
	Uint8Array,
	Uint16Array,
	Float32Array
};
async function openRock(stage, file) {
	const { head: { shape, brittle, cells, site, hosts, plots }, body } = await open(file);
	const cut = ([from, length]) => body.subarray(from, from + length);
	const opened = ({ vertices, corners, index, attributes, at, radius }) => {
		const order = new Uint32Array(corners);
		MeshoptDecoder.decodeIndexSequence(new Uint8Array(order.buffer), corners, 4, cut(index));
		return {
			index: order,
			at,
			radius,
			attributes: attributes.map(({ name, kind, size, normalized, snapped, part }) => {
				const array = new KINDS[kind](vertices * size);
				MeshoptDecoder.decodeVertexBuffer(new Uint8Array(array.buffer), vertices, size * array.BYTES_PER_ELEMENT, cut(part));
				if (snapped) for (let i = 0, steps = new Int32Array(array.buffer); i < steps.length; i++) array[i] = steps[i] / SNAP;
				return [
					name,
					array,
					size,
					normalized
				];
			})
		};
	};
	const map = new Uint8Array(cells * 4);
	MeshoptDecoder.decodeVertexBuffer(map, cells, 4, cut(site));
	return {
		shape: opened(shape),
		ground: slab$1(buildGround(stage)),
		brittle: {
			...brittle,
			shape: opened(brittle.shape)
		},
		hosts,
		plots,
		site: map
	};
}
// src/view/stowage.ts
const { steel: steel$1, deep: deep$1, mark: mark$1, gun } = MAT;
const { rnd: rnd$1, span: span$1, reseed: reseed$1 } = dice(43);
const UNIT = {
	long: 12.2,
	wide: 2.6,
	tall: 2.7
};
const GAP = .08;
const RAIL = .2;
const SUNK = .25;
const NAMED = .08;
const LINES = [
	"SALVOR",
	"DRYLINE",
	"TIDEWAY",
	"HALCYON",
	"LODESTAR",
	"ORVELKA"
];
const box = (w, h, d, mat) => loft([-h / 2, h / 2].map((y) => [
	[
		-w / 2,
		y,
		-d / 2
	],
	[
		w / 2,
		y,
		-d / 2
	],
	[
		w / 2,
		y,
		d / 2
	],
	[
		-w / 2,
		y,
		d / 2
	]
]), mat);
function sheet(line, tall, mat) {
	const p = new Poly();
	const [low, high] = [-tall / 2, tall / 2].map((y) => line.map(([x, z]) => p.vert([
		x,
		y,
		z
	])));
	for (let i = 1; i < line.length; i++) p.face([
		low[i - 1],
		low[i],
		high[i],
		high[i - 1]
	], mat);
	return p;
}
function fluted(long, tall, pitch, depth, mat) {
	const n = Math.max(1, Math.round(long / pitch)) * 2;
	return sheet(Array.from({ length: n + 1 }, (_, i) => [-long / 2 + long * i / n, i % 2 ? depth : 0]), tall, mat);
}
function sunk(shell, way) {
	const f = shell.pick(way);
	shell.inset(f, RAIL);
	shell.inset(f, .02, -.25);
	shell.faces.splice(shell.faces.indexOf(f), 1);
}
const flat = (word, tall, mat) => {
	const p = stencil(word, tall, mat);
	p.faces = p.faces.filter((f) => p.normal(f)[2] > .5);
	return p;
};
function container(l, h, w, mat, { sides, ends, top }) {
	const shell = box(l, h, w, mat);
	const skins = [];
	for (const back of sides) {
		sunk(shell, [
			0,
			0,
			back ? -1 : 1
		]);
		const wall = fluted(l - RAIL * 2, h - RAIL * 2, 1.24, .22, mat).move(0, 0, w / 2 - SUNK);
		skins.push(back ? wall.turn(0, Math.PI, 0) : wall);
		if (rnd$1() < NAMED) {
			const word = flat(LINES[Math.floor(rnd$1() * LINES.length)], 1.35, isPale(mat) ? gun : mark$1).move(span$1(-.12, .12) * l, .05, w / 2 + .01);
			skins.push(back ? word.turn(0, Math.PI, 0) : word);
		}
	}
	for (const back of ends) {
		const [wide, tall] = [w - RAIL * 2, h - RAIL * 2];
		const doors = rnd$1() < .55;
		sunk(shell, [
			back ? -1 : 1,
			0,
			0
		]);
		const wall = doors ? merge(sheet([[-wide / 2, 0], [wide / 2, 0]], tall, mat), sheet([[-.05, .03], [.05, .03]], tall, deep$1), ...[
			-.36,
			-.14,
			.14,
			.36
		].map((x) => sheet([[x * wide - .06, .05], [x * wide + .06, .05]], tall, steel$1))) : fluted(wide, tall, .75, .16, mat);
		skins.push(wall.move(0, 0, l / 2 - SUNK).turn(0, back ? -Math.PI / 2 : Math.PI / 2, 0));
	}
	if (top) {
		sunk(shell, [
			0,
			1,
			0
		]);
		skins.push(fluted(l - RAIL * 2, w - RAIL * 2, 1.7, .14, mat).turn(-Math.PI / 2, 0, 0).move(0, h / 2 - .15, 0));
	}
	return [{
		poly: shell,
		bevel: 0,
		body: true
	}, ...skins.length ? [{
		poly: merge(...skins),
		bevel: 0
	}] : []];
}
function stow(s, own) {
	reseed$1(Math.round(s.x * 131 + s.z * 17 + s.y1 * 1009));
	const along = s.hx >= s.hz;
	const [long, wide, tall] = [
		Math.max(s.hx, s.hz) * 2,
		Math.min(s.hx, s.hz) * 2,
		s.y1 - s.y0
	];
	const [nl, nw, nh] = [
		Math.max(1, Math.round(long / UNIT.long)),
		Math.max(1, Math.round(wide / UNIT.wide)),
		Math.max(1, Math.round(tall / UNIT.tall))
	];
	const [l, w, h] = [
		long / nl,
		wide / nw,
		tall / nh
	];
	const out = [];
	for (let i = 0; i < nl; i++) for (let j = 0; j < nw; j++) for (let k = 0; k < nh; k++) {
		const bare = {
			ends: [0, 1].filter((e) => e ? i === 0 : i === nl - 1),
			sides: [0, 1].filter((e) => e ? j === 0 : j === nw - 1),
			top: k === nh - 1
		};
		if (!bare.top && !bare.ends.length && !bare.sides.length) continue;
		const mat = rnd$1() < .42 ? own : crateCoat(Math.floor(rnd$1() * CRATE_COATS));
		const parts = container(l - GAP, h - .04, w - GAP, mat, bare);
		const [x, y, z] = [
			(i + .5) * l - long / 2 + span$1(-.06, .06),
			(k + .5) * h,
			(j + .5) * w - wide / 2 + span$1(-.05, .05)
		];
		const skew = span$1(-.006, .006);
		for (const { poly } of parts) {
			poly.turn(0, skew, 0).move(x, y, z);
			if (!along) poly.turn(0, Math.PI / 2, 0);
		}
		out.push({
			stem: i * nw + j,
			parts,
			yaw: along ? 0 : Math.PI / 2
		});
	}
	return out;
}
// src/view/yard.ts
const { steel, frame, deep, mark, main, second, accent } = MAT;
const { rnd, span, reseed } = dice(71);
const seeded = ({ x, z, y1 }) => reseed(Math.round(x * 131 + z * 17 + y1 * 1009));
const numbered = (list, stem = (i) => i) => list.map((block, i) => ({
	...block,
	stem: stem(i)
}));
const whole = (...list) => [{
	poly: merge(...list),
	bevel: 0,
	body: true
}];
function bar(a, b, r, mat) {
	const way = unit(sub(b, a));
	const x = unit(cross(Math.abs(way[1]) < .9 ? [
		0,
		1,
		0
	] : [
		1,
		0,
		0
	], way));
	const y = cross(way, x);
	const ring = (p) => [
		[1, 1],
		[-1, 1],
		[-1, -1],
		[1, -1]
	].map(([u, v]) => [
		p[0] + (x[0] * u + y[0] * v) * r,
		p[1] + (x[1] * u + y[1] * v) * r,
		p[2] + (x[2] * u + y[2] * v) * r
	]);
	return loft([ring(a), ring(b)], mat, [false, false]);
}
const twofold = (p) => {
	const back = p.clone();
	for (const f of back.faces) f.v.reverse();
	return merge(p, back);
};
const CORNERS = [
	[1, 1],
	[1, -1],
	[-1, -1],
	[-1, 1]
];
const WIND = -.7;
const VANES = 18;
function windpump(s) {
	seeded(s);
	const top = s.y1 - 7.5;
	const wide = (y) => 3.1 - 2.2 * y / top;
	const levels = [-.5, ...[
		.27,
		.52,
		.76,
		1
	].map((t) => t * top)];
	const at = (i, y) => [
		CORNERS[i % 4][0] * wide(y),
		y,
		CORNERS[i % 4][1] * wide(y)
	];
	const storeys = levels.slice(1).map((high, k) => {
		const low = levels[k];
		const legs = [
			0,
			1,
			2,
			3
		].flatMap((i) => [
			bar(at(i, low), at(i, high), .24, frame),
			bar(at(i, high), at(i + 1, high), .13, steel),
			bar(at(i, Math.max(0, low)), at(i + 1, high), .09, steel),
			bar(at(i + 1, Math.max(0, low)), at(i, high), .09, steel)
		]);
		return { parts: whole(...legs, bar([
			0,
			Math.max(0, low),
			0
		], [
			0,
			high,
			0
		], .1, mark)) };
	});
	const yaw = WIND + span(-.12, .12);
	const turned = (p) => p.turn(0, yaw, 0).move(0, top, 0);
	const deck = merge(box(4.2, .24, 4.2, YARD.timber).move(0, -1.6, 0), ...CORNERS.flatMap(([x, z], i) => [bar([
		x * 2,
		-1.5,
		z * 2
	], [
		x * 2,
		-.4,
		z * 2
	], .07, steel), bar([
		x * 2,
		-.4,
		z * 2
	], [
		CORNERS[(i + 1) % 4][0] * 2,
		-.4,
		CORNERS[(i + 1) % 4][1] * 2
	], .06, steel)]));
	const vane = slab([
		[-10.2, 3.2],
		[-7.4, 2.3],
		[-7.4, .9],
		[-10.2, 0],
		[-9.4, 1.6]
	], .14, second, { inset: 0 });
	const head = turned(merge(box(1.5, 1.8, 3.2, accent).move(0, 1.4, .2), box(.5, 1.6, .5, frame).move(0, .2, 0), deck, bar([
		0,
		1.6,
		-1
	], [
		0,
		1.6,
		-7.6
	], .15, frame), vane));
	const blade = twofold(loft([[1.5, .34], [6.1, 1.02]].map(([y, w]) => [[
		-w * .9,
		y,
		.28 * w
	], [
		w * .9,
		y,
		-.28 * w
	]]), mark, [false, false]));
	blade.faces = blade.faces.filter((_, i) => i % 2 === 0);
	const wheel = merge(...Array.from({ length: VANES }, (_, i) => blade.clone().turn(0, 0, i / VANES * Math.PI * 2)), ...[2.2, 5.1].flatMap((r) => Array.from({ length: VANES }, (_, i) => {
		const spot = (k) => [
			Math.sin(k / VANES * Math.PI * 2) * r,
			Math.cos(k / VANES * Math.PI * 2) * r,
			-.16
		];
		return bar(spot(i), spot(i + 1), .08, steel);
	})), lathe([
		[.55, -.5],
		[.55, .3],
		[.2, .62]
	], 8, accent, "z"));
	const hub = 1.6 + top;
	const facing = [
		Math.sin(yaw),
		0,
		Math.cos(yaw)
	];
	const rotor = wheel.turn(0, yaw, 0).move(facing[0] * 2.4, hub, facing[2] * 2.4);
	return numbered([
		...storeys,
		{
			yaw,
			parts: whole(head)
		},
		{
			yaw,
			parts: whole(rotor),
			turns: facing
		}
	], (i) => i > storeys.length ? 1 : 0);
}
const EAVES = .58;
function salthouse(s) {
	seeded(s);
	const { hx, hz } = s;
	const [ridge, eaves] = [s.y1, s.y1 * EAVES];
	const roofAt = (z) => ridge - Math.abs(z) / hz * (ridge - eaves);
	const planks = (from, to, top, gap = 0) => {
		const n = Math.max(2, Math.round((to - from) / .95));
		const w = (to - from) / n;
		return merge(...Array.from({ length: n }, (_, i) => {
			const u = from + (i + .5) * w;
			const [foot, high] = [rnd() < .14 ? span(.3, 1.6) : gap - .4, top(u) - (rnd() < .12 ? span(.4, 1.8) : .05)];
			return box(w * span(.86, .95), high - foot, .16, rnd() < .3 ? YARD.weathered : YARD.timber).turn(0, 0, span(-.012, .012)).move(u, (high + foot) / 2, span(-.05, .05));
		}));
	};
	const parts = [];
	const bays = 4;
	for (const e of [1, -1]) {
		for (let i = 0; i < bays; i++) {
			const [a, b] = [-hx + i * 2 * hx / bays, -hx + (i + 1) * 2 * hx / bays];
			const open = e > 0 && i === 1;
			const wall = open ? planks(a, b, () => eaves, eaves * .72) : planks(a, b, () => eaves);
			const rails = [.3, .72].filter((t) => !open || t > .7).map((t) => box(b - a, .22, .16, YARD.weathered).move((a + b) / 2, eaves * t, .16));
			const door = open ? [planks(b - .4, b + (b - a) * .7, () => eaves * .74).move(0, 0, .42)] : [];
			parts.push({ parts: whole(merge(wall, ...rails, ...door).move(0, 0, hz - .2).turn(0, e > 0 ? 0 : Math.PI, 0)) });
		}
		for (const half of [-1, 1]) {
			const [a, b] = half < 0 ? [-hz, 0] : [0, hz];
			const gable = merge(planks(a, b, roofAt), box(b - a, .22, .16, YARD.weathered).move((a + b) / 2, eaves, .16), ...half > 0 && e > 0 ? [flat("SALT", 2, mark).move(hz * .02, eaves * .74, .3)] : []);
			parts.push({
				yaw: Math.PI / 2,
				parts: whole(gable.move(0, 0, hx - .15).turn(0, e * (Math.PI / 2), 0))
			});
		}
		const [slope, long] = [Math.atan2(ridge - eaves, hz), Math.hypot(ridge - eaves, hz) + 1];
		for (let i = 0; i < bays; i++) {
			const w = (2 * hx + 1.2) / bays;
			const lost = rnd() < .2 ? span(.5, .7) : 1;
			const tin = twofold(fluted(w - .05, long * lost, .9, .07, rnd() < .3 ? YARD.tin : main)).turn(-Math.PI / 2 + slope, 0, 0);
			const drop = long * (1 - lost) / 2;
			const middle = [
				-hx - .6 + (i + .5) * w,
				(ridge + eaves) / 2 - .1 + Math.sin(slope) * (drop - .4),
				hz / 2 + .4 - Math.cos(slope) * drop
			];
			const purlin = [
				.2,
				.5,
				.8
			].map((t) => box(w, .2, .2, YARD.weathered).move(middle[0], ridge - (ridge - eaves) * t - .3, hz * t));
			parts.push({ parts: whole(merge(tin.move(...middle), ...purlin).turn(0, e > 0 ? 0 : Math.PI, 0)) });
		}
	}
	const posts = [
		-1,
		-.5,
		0,
		.5,
		1
	].flatMap((u) => [1, -1].map((e) => box(.42, eaves + .4, .42, YARD.weathered).move(u * (hx - .4), eaves / 2 - .2, e * (hz - .45))));
	const heap = loft([
		0,
		.3,
		.6,
		.85,
		1
	].map((t) => Array.from({ length: 14 }, (_, i) => {
		const u = i / 14 * Math.PI * 2;
		const q = (1 - t * .94) * (1 + .08 * Math.sin(u * 3 + s.x));
		return [
			Math.cos(u) * q * hx * .86,
			t * eaves * .62 - .3,
			Math.sin(u) * q * hz * .86
		];
	})), mark);
	for (const f of heap.faces) f.soft = true;
	return numbered([
		...parts,
		{ parts: whole(...posts.slice(0, 5)) },
		{ parts: whole(...posts.slice(5)) },
		{ parts: whole(heap) }
	]);
}
const LIFT = 4.5;
const BAY = 5;
function scaffold(s) {
	seeded(s);
	const along = s.hx >= s.hz;
	const [half, deepness, tall] = [
		Math.max(s.hx, s.hz) - .3,
		Math.min(s.hx, s.hz) - .3,
		s.y1 - s.y0
	];
	const [nb, nh] = [Math.round(half * 2 / BAY), Math.round(tall / LIFT)];
	const [b, h] = [half * 2 / nb, tall / nh];
	const out = [];
	for (let k = 0; k < nh; k++) for (let side = 0; side < 2; side++) {
		const [first, last] = side ? [Math.ceil(nb / 2), nb] : [0, Math.ceil(nb / 2)];
		const [y0, y1] = [k * h - (k ? 0 : .6), (k + 1) * h];
		const x = (i) => -half + i * b;
		const list = [];
		for (const z of [-deepness, deepness]) {
			for (let i = first + side; i <= last; i++) list.push(bar([
				x(i),
				y0,
				z
			], [
				x(i),
				y1 + (k === nh - 1 ? 0 : .2),
				z
			], .14, steel));
			for (const y of [y1 - .1, y1 - h * .62]) list.push(bar([
				x(first) - .5,
				y,
				z * 1.02
			], [
				x(last) + .5,
				y,
				z * 1.02
			], .1, steel));
			const i = first + Math.floor(rnd() * (last - first));
			const lean = rnd() < .5 ? 0 : 1;
			list.push(bar([
				x(i + lean),
				k * h,
				z * 1.05
			], [
				x(i + 1 - lean),
				y1,
				z * 1.05
			], .09, accent));
			for (let j = first; j < last; j++) if (rnd() < .55) {
				const drop = span(.55, 1) * h;
				const sag = span(.1, .4);
				const net = loft([y1 - .15, y1 - drop].map((y, r) => [
					0,
					1,
					2,
					3
				].map((q) => [
					x(j) + b * q / 3,
					y + (r ? span(-.5, .5) : 0),
					z + Math.sign(z) * (.24 + (r ? sag : 0) + .08 * (q % 2))
				])), rnd() < .7 ? YARD.net : YARD.canvas, [false, false]);
				net.faces = net.faces.filter((_, f) => f % 4 !== 3);
				list.push(twofold(net));
			}
		}
		for (let i = first + side; i <= last; i++) list.push(bar([
			x(i),
			y1 - .12,
			-deepness
		], [
			x(i),
			y1 - .12,
			deepness
		], .1, steel));
		const boards = k === nh - 1 ? 5 : 3;
		for (let q = 0; q < boards; q++) {
			const w = deepness * 2 / boards;
			if (k < nh - 1 && rnd() < .3) continue;
			list.push(box(x(last) - x(first) + span(-.4, .5), .14, w * .9, q % 2 ? YARD.timber : YARD.weathered).turn(0, span(-.01, .01), 0).move((x(first) + x(last)) / 2, y1 - .07, -deepness + (q + .5) * w));
		}
		out.push({
			yaw: along ? 0 : Math.PI / 2,
			parts: whole(along ? merge(...list) : merge(...list).turn(0, Math.PI / 2, 0))
		});
	}
	return numbered(out, (i) => i % 2);
}
function floodlight(s) {
	seeded(s);
	const tall = s.y1 - s.y0;
	const yaw = Math.atan2(-s.x, -s.z);
	const thick = (y) => 1.15 - .55 * y / tall;
	const cuts = [
		1.6,
		.26,
		.48,
		.7,
		.9
	].map((t, i) => i ? t * tall : t);
	const mast = cuts.slice(1).map((high, k) => {
		const low = cuts[k];
		const tube = lathe([
			[thick(low) + .32, low],
			[thick(low) + .32, low + .4],
			[thick(low), low + .5],
			[thick(high), high]
		], 10, k % 2 ? mark : YARD.warning, "y");
		const rails = [-.35, .35].map((x) => bar([
			x,
			low + .4,
			thick(low) + .42
		], [
			x,
			high,
			thick(high) + .42
		], .06, steel));
		const n = Math.round((high - low) / 1.4);
		const rungs = Array.from({ length: n }, (_, i) => {
			const y = low + (i + .5) * (high - low) / n;
			return twofold(sheet([[-.35, 0], [.35, 0]], .14, steel)).move(0, y, thick(y) + .42);
		});
		return {
			yaw,
			parts: whole(merge(tube, ...rails, ...rungs).turn(0, yaw + Math.PI, 0))
		};
	});
	const lamps = [
		-2.6,
		-.87,
		.87,
		2.6
	].flatMap((x) => [0, 1.9].map((y) => {
		return merge(lathe([
			[.45, -.9],
			[.78, .1],
			[.82, .24]
		], 8, frame, "z", [true, false]), lathe([[.72, .14], [.001, .2]], 8, YARD.glass, "z", [false, false])).turn(.42, 0, 0).move(x, y + .9, .7);
	}));
	const from = cuts.at(-1);
	const head = merge(box(7.4, .3, 2.2, frame).move(0, 0, 0), ...[
		-.2,
		1.75,
		3.6
	].map((y) => bar([
		-3.6,
		y,
		0
	], [
		3.6,
		y,
		0
	], .13, frame)), ...[
		-3.6,
		-1.2,
		1.2,
		3.6
	].map((x) => bar([
		x,
		0,
		0
	], [
		x,
		3.7,
		0
	], .13, frame)), ...lamps, bar([
		0,
		0,
		-.8
	], [
		0,
		5.6,
		-.8
	], .08, steel));
	const foot = loft([
		[0, 2.5],
		[1.2, 2.5],
		[1.7, 1.9]
	].map(([y, r]) => Array.from({ length: 8 }, (_, i) => [
		Math.cos((i + .5) / 8 * Math.PI * 2) * r,
		y - (y ? 0 : .6),
		Math.sin((i + .5) / 8 * Math.PI * 2) * r
	])), main);
	foot.paint(deep, (n) => n[1] < -.5);
	return numbered([
		{ parts: [{
			poly: foot,
			bevel: .08
		}] },
		...mast,
		{
			yaw,
			parts: whole(head.move(0, from, 0).turn(0, yaw, 0))
		}
	], (i) => i ? 0 : 1);
}
// src/view/brittle.ts
const NAMES = [
	"position",
	"normal",
	"aColor",
	"aSurf",
	"aWear"
];
const makers = {
	saltstack: gypsum,
	windpump,
	salthouse,
	container: stow,
	scaffold,
	floodlight,
	rib: costa,
	reef,
	coral
};
const breaks = (s) => "hp" in s && s.tag in makers;
const coreOf = ({ color, rough, metal, clear = 0 }) => ({
	aColor: linear(color),
	aSurf: [
		rough,
		metal,
		0,
		.5
	],
	aWear: [
		0,
		0,
		0,
		clear
	]
});
function boxOf(shell, faces, yaw) {
	const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
	const [lo, hi] = [[
		1e400,
		1e400,
		1e400
	], [
		-1e400,
		-1e400,
		-1e400
	]];
	for (const i of faces) {
		const [x, y, z] = shell.spot(i);
		[
			x * c - z * s,
			y,
			x * s + z * c
		].forEach((v, k) => {
			lo[k] = Math.min(lo[k], v);
			hi[k] = Math.max(hi[k], v);
		});
	}
	const [x, y, z] = lo.map((v, k) => (v + hi[k]) / 2);
	return {
		at: [
			x * c + z * s,
			y,
			z * c - x * s
		],
		half: lo.map((v, k) => (hi[k] - v) / 2)
	};
}
function placed(plan, { x, y0, z }, yaw) {
	if (!plan) return void 0;
	const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
	const turned = ([a, b, d]) => [
		a * c + d * s,
		b,
		d * c - a * s
	];
	const [u, v, w] = turned(plan.at);
	const [low, high] = [plan.low, plan.high].map((p) => placed(p, {
		x,
		y0,
		z
	}, yaw));
	return {
		at: [
			u + x,
			v + y0,
			w + z
		],
		way: turned(plan.way),
		...low && { low },
		...high && { high }
	};
}
function buildBrittle(stage) {
	const { palette } = LOOKS[stage.id];
	const coats = coatsOf(stage);
	const made = stage.solids.flatMap((s, i) => breaks(s) ? [{
		s,
		host: i + 1,
		yaw: "yaw" in s ? s.yaw : 0,
		blocks: makers[s.tag](s, coats[i])
	}] : []);
	const parts = made.flatMap(({ s, yaw, blocks }) => blocks.flatMap((block) => block.parts.map((part) => ({
		s,
		yaw,
		part
	}))));
	const b = new StageBuilder(`${stage.id}-brittle`, palette, 7, parts.length);
	parts.forEach(({ s, yaw, part: { poly, bevel } }, i) => b.under(i + 1, () => b.place(poly, [
		s.x,
		s.y0,
		s.z
	], yaw, { bevel })));
	const baked = b.geometry();
	const [owner, order] = [baked.getAttribute("aHost").array, baked.getIndex().array];
	const faces = new Map(parts.map(({ part }) => [part, []]));
	for (let i = 0; i < order.length; i++) faces.get(parts[owner[order[i]] - 1].part).push(order[i]);
	const shell = new Shell(baked, NAMES);
	const chunks = [];
	const [from, of, index] = [
		[],
		[],
		[]
	];
	const runs = made.map(({ s, host, yaw, blocks }) => {
		const [fine, body] = [[], []];
		for (const { stem, parts: own, yaw: turn = 0, core = MAT.deep, plan: drawn, turns } of blocks) {
			const plan = placed(drawn, s, yaw);
			const lumps = Array.from({ length: leavesOf(plan) }, () => ({
				skin: [],
				core: [],
				fine: []
			}));
			for (const part of own) {
				const all = faces.get(part);
				if (!(part.body ?? part.bevel >= .05)) lumps[leafAt(plan, boxOf(shell, all, 0).at)].fine.push(...all);
				else shell.split({
					skin: all,
					core: []
				}, plan, coreOf(palette[core])).forEach((lump, k) => {
					lumps[k].skin.push(...lump.skin);
					lumps[k].core.push(...lump.core);
				});
			}
			for (const lump of lumps) {
				const solid = lump.skin.length ? [...lump.skin, ...lump.core] : lump.fine;
				if (!solid.length) continue;
				const moved = /* @__PURE__ */ new Map();
				const lay = (list) => list.map((i) => {
					let to = moved.get(i);
					if (to === void 0) {
						moved.set(i, to = from.length);
						from.push(i);
						of.push(chunks.length);
					}
					return to;
				});
				fine.push(...lay(lump.fine), ...lay(lump.core));
				body.push(...lay(lump.skin));
				chunks.push({
					host,
					stem,
					yaw: turn + yaw,
					...boxOf(shell, solid, turn + yaw),
					...turns && { turns }
				});
			}
		}
		const start = index.length;
		for (const list of [fine, body]) for (const i of list) index.push(i);
		return {
			host,
			start,
			fine: fine.length,
			body: body.length
		};
	});
	const shape = new BufferGeometry();
	for (const { name, size, array } of shell.lists) shape.setAttribute(name, new BufferAttribute(Float32Array.from({ length: from.length * size }, (_, k) => array[from[Math.floor(k / size)] * size + k % size]), size));
	shape.setAttribute("aHost", new BufferAttribute(Float32Array.from(of), 1));
	shape.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
	shape.computeBoundingSphere();
	return {
		shape,
		chunks,
		hosts: runs.map(({ host, start, fine, body }) => spanOf(shape, host, start + fine, body)),
		plots: runs.map(({ host, start, fine, body }) => spanOf(shape, host, start, fine + body))
	};
}
// src/view/slabs.ts
const HORIZON = 900;
const stand = (rock) => ({
	...rock,
	near: share(rock.shape, 0, rock.plots.near.reduce((n, p) => n + p.count, 0))
});
function cut(stage) {
	const { near, far, hosts } = buildStage(stage);
	const inner = divide(near, hosts, stage.half);
	const outer = divide(far, [], HORIZON);
	const [low, horizon] = [thin(near, inner.plots, GRAIN.low), thin(far, outer.plots, GRAIN.far)];
	const { shape, starts } = join([
		near,
		low.shape,
		horizon.shape
	].map(lean));
	const [, second, third] = starts;
	const after = (plots, n) => plots.map((p) => ({
		...p,
		start: p.start + n
	}));
	const brittle = buildBrittle(stage);
	return stand({
		shape,
		ground: buildGround(stage),
		brittle: {
			...brittle,
			shape: lean(brittle.shape)
		},
		hosts: inner.hosts,
		plots: {
			near: inner.plots,
			low: after(low.plots, second),
			far: after(horizon.plots, third)
		},
		site: survey(stage, huesOf(stage))
	});
}
const slabsOf = ({ shape, ground, brittle, hosts, plots, site }) => ({
	shape: slab$1(shape),
	ground: slab$1(ground),
	brittle: {
		...brittle,
		shape: slab$1(brittle.shape)
	},
	hosts,
	plots,
	site
});
const buffers = (s) => [...buffersOf([
	s.shape,
	s.ground,
	s.brittle.shape
]), s.site.buffer];
// src/view/quarry.worker.ts
async function rockOf({ id, file }) {
	const stage = STAGES.find((s) => s.id === id);
	try {
		if (file) return await openRock(stage, file);
	} catch (e) {
		console.warn(e);
	}
	return slabsOf(cut(stage));
}
self.onmessage = ({ data }) => void rockOf(data).then((s) => self.postMessage(s, { transfer: buffers(s) })).catch(reportError);
