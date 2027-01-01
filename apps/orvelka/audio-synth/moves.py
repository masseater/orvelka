import numpy as np
from scipy.ndimage import gaussian_filter1d

from arms import PUFF, WIRE
from bank import sound
from dsp import eq, rms
from fx import bend, decay, layer, loop, take, unit, vol
from hits import GOOD, SIZZLE, STOMP, debris, iron
from stock import SR, reach

FIRE, SPIN, ROAR, HUM = "f:387924", "f:386088", "f:162439", "f:394731"
WHIP = ["f:60003", "f:60004", "f:60002", "f:60013"]
FLICK = [("f:427823", 0, 4), ("f:254871", 0, 5), ("f:75540", 0, 5), ("f:254866", 4, 4), ("f:72189", 0, 6)]
RIM = "f:256222"
SERVO = ["f:340732", "f:340731", "f:340646", "f:340732"]


def thrust(i, seconds, points, shape, low=120, high=8000):
    span = seconds * 2.2 + 0.2
    fire = eq(bend(take(FIRE, span, at=1.5 + 0.9 * i, semi=-4, tail=0.02), points, seconds), ("hp", low), ("lp", high))
    spin = eq(bend(take(SPIN, min(1.4, span), at=0.05 + 0.12 * (i % 4), semi=-5, tail=0.02), points, seconds), ("hp", 600), ("lp", 7000))
    roar = eq(take(ROAR, seconds, at=3 + 0.7 * i, semi=-5, tail=0.02), ("lp", 420))
    return vol(unit(layer((unit(fire), 0), (unit(spin), -3), (unit(roar), -4))[: int(seconds * SR)]), shape)


@sound(-21, 5, 0.62, glue=1.8, drive=2)
def dash(i, r):
    pop = eq(take(PUFF[i % 4], 0.35, semi=3 - 0.7 * i), ("hp", 50), ("lp", 1600))
    gas = vol(eq(take("f:386384", 0.5, semi=-4 + r.uniform(-1, 1), tail=0.2), ("hp", 500), ("lp", 11000)), [(0, -8), (0.008, 0), (0.07, -5), (0.4, -34)])
    air = thrust(i, 0.55, [(0, 9), (0.06, 6), (0.3, 0), (0.55, -4)], [(0, -22), (0.02, 0), (0.14, -3), (0.55, -36)], 160, 9000)
    valve = eq(take("f:386371", 0.1, semi=1 + i * 0.6, tail=0.05), ("hp", 900))
    return layer((pop, 4), (gas, -4, 2), (air, -4, 4), (valve, -9))


@sound(-21.5, 4, 0.56, glue=1.8, drive=2)
def step(i, r):
    pop = eq(take(PUFF[(i + 1) % 4], 0.2, semi=8 - i), ("hp", 70), ("lp", 2200))
    gas = vol(eq(take("f:386384", 0.55, semi=3 + r.uniform(-1, 1), tail=0.1), ("hp", 900)), [(0, -4), (0.005, 0), (0.05, -5), (0.3, -9), (0.52, -36)])
    slide = vol(eq(take(WHIP[i], 0.52, semi=-1), ("hp", 300)), [(0, -4), (0.05, 0), (0.24, 0), (0.5, -26)])
    tick = eq(take(["f:386203", "f:386204", "f:386206", "f:386207"][i], 0.06, semi=-2, tail=0.03), ("hp", 800))
    return layer((pop, -8), (gas, 0), (slide, -1, 4), (tick, -6))


@sound(-18.5, 4, 0.9, glue=1.6, drive=1)
def cancel(i, r):
    base = step(i, r)
    ring = decay(eq(take("f:255659", 0.9, semi=reach("glass", ["A6", "D7", "A6", "F7"][i]), tail=0.5), ("hp", 900)), 0.9)
    wire = decay(eq(take(WIRE[[1, 0, 3, 2][i]], 0.5, semi=[4, 6, 4, 9][i]), ("hp", 1100)), 0.5)
    return layer((base, -14), (ring, 1, 2), (wire, -12, 4))


@sound(-22.5, 4, 0.7, glue=1.6, drive=2)
def jump(i, r):
    pop = eq(take(PUFF[i], 0.4, semi=-1 + i * 0.5), ("lp", 1200))
    air = thrust(i, 0.6, [(0, -3), (0.25, 3), (0.6, 7)], [(0, -16), (0.05, -2), (0.2, 0), (0.6, -34)], 140, 7000)
    return layer((pop, 8), (air, 0, 3))


@sound(-14.5, 4, 0.6, glue=1.8, drive=3)
def chop(i, r):
    rivet = decay(take(["f:386331", "f:386332", "f:386331", "f:386332"][i], 0.07, at=[0.1, 0.156, 0.17, 0.294][i], semi=-2 + 0.8 * i, tail=0.02), 0.12)
    slug = decay(eq(take(PUFF[i], 0.2, semi=2 - i), ("hp", 60), ("lp", 1500)), 0.16)
    vent = vol(eq(take("f:386371", 0.34, semi=3 + i, tail=0.1), ("hp", 700)), [(0, 0), (0.03, -3), (0.15, -28)])
    shine = decay(eq(take("f:255659", 0.6, semi=reach("glass", ["D7", "F7", "D7", "F7"][i]), tail=0.4), ("hp", 1200)), 0.55)
    return layer((rivet, 0), (slug, 0), (vent, -5, 8), (shine, -4, 10))


@sound(-20, 4, 0.8, glue=1.8, drive=2)
def vault(i, r):
    pop = eq(take(PUFF[(i + 2) % 4], 0.4, semi=-2 + i * 0.5), ("lp", 1500))
    air = thrust(i, 0.75, [(0, 4), (0.16, 9), (0.75, -5)], [(0, -8), (0.03, 0), (0.22, -2), (0.75, -34)], 140, 9000)
    past = vol(eq(take("f:88532", 0.7, at=0.6, semi=3 + i, tail=0.2), ("hp", 260)), [(0, -6), (0.1, 0), (0.6, -32)])
    knee = decay(eq(take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.12, semi=-4, tail=0.05), ("hp", 260)), 0.14)
    return layer((pop, 4), (air, -4, 2), (past, -5, 6), (knee, -5))


@sound(-20, 5, 0.6, glue=2, drive=3)
def land(i, r):
    foot = decay(take(STOMP[i % 4], 0.5, hit=[0, 1, 0, 1, 0][i], semi=3 - i * 0.8, tail=0.25), 0.5)
    low = decay(eq(take(PUFF[i % 4], 0.25, semi=-5), ("lp", 260)), 0.22)
    knee = vol(eq(take(SERVO[i % 4], 0.45, at=0.3, semi=2), ("hp", 250), ("lp", 6000)), [(0, -30), (0.05, -4), (0.12, 0), (0.42, -32)])
    dust = vol(eq(take("f:386145", 0.4, semi=-3 + i), ("hp", 500), ("lp", 7000)), [(0, -6), (0.04, 0), (0.36, -32)])
    return layer((foot, 0), (low, -4), (knee, -18, 30), (dust, -18, 14))


@sound(-21, 4, 0.36, glue=1.5, drive=1)
def aim(i, r):
    servo = vol(eq(take(SERVO[i % 4], 0.3, at=0.28 + 0.07 * i, semi=6 + i % 2), ("hp", 320), ("lp", 7000)), [(0, -16), (0.05, 0), (0.12, -4), (0.28, -30)])
    latch = decay(eq(take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.2, semi=-3), ("hp", 300)), 0.2)
    return layer((servo, -3), (latch, 0, 110))


@sound(-15.5, 4, 1.3, glue=2, drive=3)
def stomp(i, r):
    slam = decay(take("f:406197", 1.2, semi=-3 - 0.8 * i, tail=0.6), 1.5)
    foot = decay(take(STOMP[(i + 1) % 4], 0.8, hit=i % 2, semi=-2 - 0.7 * i, tail=0.4), 0.9)
    hull = iron(GOOD[i % len(GOOD)], 0.9, -13 + i, 0.7)
    low = decay(eq(take("f:189778", 0.7, hit=i % 3, semi=-7), ("lp", 240), ("bell", 58, 5, 1)), 0.6)
    chain = vol(eq(take("f:386213", 0.6, semi=-3 + i), ("hp", 500)), [(0, -4), (0.6, -30)])
    return layer((slam, 0), (foot, -2), (hull, -5), (low, 1), (chain, -12, 40), (debris(i, r, 0.9), -13, 30))


@sound(-14, 4, 1.0, glue=2, drive=3)
def thud(i, r):
    slam = decay(take("f:406197", 0.9, semi=-6 - 0.9 * i, tail=0.5), 1.0)
    lead = iron(GOOD[(i * 2 + 1) % len(GOOD)], 0.7, -16 + 1.3 * i, 0.4)
    low = decay(eq(take("f:189778", 0.6, hit=i % 3, semi=-8), ("lp", 210), ("bell", 62, 4, 1)), 0.45)
    chain = vol(eq(take("f:386213", 0.7, semi=-4 + 1.5 * i), ("hp", 380), ("lp", 9000)), [(0, 0), (0.2, -4), (0.7, -30)])
    salt = vol(eq(take("f:386145", 0.5, semi=-6 + i), ("hp", 350), ("lp", 6500)), [(0, -8), (0.05, 0), (0.45, -32)])
    return layer((slam, 0), (lead, -5), (low, 0), (chain, -7, 25), (salt, -9, 12), (debris(i, r, 0.8), -14, 60))


@sound(-28, 6, 0.42, glue=1.6, drive=1)
def walk(i, r):
    foot = decay(take(STOMP[i % 4], 0.42, hit=i % 2, semi=4 - i * 0.6, tail=0.2), 0.5)
    plate = iron(GOOD[(i + 1) % len(GOOD)], 0.4, -7 + i, 0.3)
    knee = vol(eq(take(SERVO[i % 4], 0.3, at=0.25 + 0.06 * i, semi=5), ("hp", 300), ("lp", 5000)), [(0, -20), (0.05, 0), (0.28, -30)])
    return layer((foot, 0), (plate, -6), (knee, -15))


@sound(-17, 3, 1.4, glue=2, drive=4)
def down(i, r):
    slam = decay(take(STOMP[i], 0.9, hit=i % 2, semi=-5 + i, tail=0.4), 1.0)
    second = decay(take("f:386215", 0.9, semi=-8 + i, tail=0.4), 0.8)
    low = decay(eq(take("f:189778", 0.8, hit=i, semi=-8), ("lp", 220)), 0.7)
    drag = vol(eq(take("f:340512", 0.8, at=0.1, semi=-8 + i), ("hp", 150), ("lp", 5000)), [(0, -10), (0.1, 0), (0.8, -30)])
    return layer((slam, 0), (second, -4, 90), (low, 1), (drag, -7, 60), (debris(i, r, 1.1), -11, 60))


@sound(-23, 2, 0.9, glue=1.4, drive=1)
def wake(i, r):
    servo = vol(eq(take(["f:340646", "f:340732"][i], 0.9, at=0.3, semi=0), ("hp", 140), ("lp", 7000)), [(0, -14), (0.2, 0), (0.8, -30)])
    chain = vol(eq(take("f:386213", 0.6, semi=2 * i), ("hp", 600)), [(0, 0), (0.6, -30)])
    return layer((servo, 0), (chain, 0, 60))


@sound(-18.5, 4, 0.8, glue=1.8, drive=3)
def recover(i, r):
    pop = eq(take(PUFF[(i + 1) % 4], 0.4, semi=1 - i * 0.5), ("lp", 1500))
    air = thrust(i, 0.72, [(0, -5), (0.1, 8), (0.3, 5), (0.72, -5)], [(0, -12), (0.03, 0), (0.26, -2), (0.72, -36)], 150, 9000)
    curl = vol(eq(take(SERVO[i % 4], 0.3, at=0.28, semi=7 + 0.6 * i), ("hp", 300), ("lp", 8000)), [(0, -22), (0.07, 0), (0.16, -5), (0.28, -32)])
    spring = decay(eq(take(WIRE[i % len(WIRE)], 0.5, semi=-2 + i), ("hp", 500)), 0.32)
    lock = decay(eq(take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.16, semi=-4, tail=0.05), ("hp", 240)), 0.16)
    rush = vol(eq(take("f:88532", 0.7, at=0.55, semi=5 + i, tail=0.2), ("hp", 320)), [(0, -10), (0.08, 0), (0.24, -4), (0.6, -34)])
    return layer((pop, -3), (air, 0, 3), (rush, 1, 4), (curl, -6, 6), (spring, -9, 12), (lock, -4, 95))


@sound(-17.5, 3, 1.0, glue=2, drive=3)
def skid(i, r):
    foot = decay(take(STOMP[(i + 2) % 4], 0.45, hit=i % 2, semi=1 - i, tail=0.2), 0.4)
    low = decay(eq(take(PUFF[i], 0.3, semi=-5), ("lp", 260)), 0.24)
    scrape = vol(eq(take(["f:340510", "f:340512", "f:340510"][i], 0.95, at=[0.2, 0.12, 0.17][i], semi=[-4, -5, -8][i]), ("hp", 170), ("lp", 9000)), [(0, -6), (0.03, 0), (0.4, 0), (0.95, -30)])
    grit = vol(eq(take("f:340522", 0.7, at=[0.5, 1.5, 2.9][i], semi=-7), ("hp", 200), ("lp", 8000)), [(0, -8), (0.04, 0), (0.25, -4), (0.7, -34)])
    air = thrust(i + 1, 0.6, [(0, 6), (0.12, 3), (0.6, -5)], [(0, -14), (0.03, 0), (0.18, -4), (0.6, -36)], 150, 8000)
    return layer((foot, -4), (low, -6), (unit(scrape), 0, 14), (unit(grit), -3, 20), (air, -8, 6), (debris(i, r, 0.7), -11, 60))


@sound(-18.5, 3, 0.8, glue=2, drive=3)
def kneel(i, r):
    foot = decay(take(STOMP[i], 0.5, hit=(i + 1) % 2, semi=-1 - i * 0.6, tail=0.25), 0.5)
    knee = decay(eq(take(["f:386215", "f:386196", "f:386215"][i], 0.45, semi=-4 + i, tail=0.2), ("hp", 120)), 0.4)
    low = decay(eq(take(PUFF[i], 0.3, semi=-6), ("lp", 240)), 0.26)
    fold = vol(eq(take(SERVO[i % 4], 0.45, at=0.3, semi=1), ("hp", 220), ("lp", 6500)), [(0, -24), (0.05, -2), (0.14, 0), (0.44, -32)])
    air = thrust(i + 2, 0.42, [(0, 5), (0.42, -4)], [(0, -10), (0.02, 0), (0.12, -4), (0.42, -36)], 160, 8000)
    return layer((foot, 0), (low, -1), (knee, -4, 85), (fold, -12, 20), (air, -6))


@sound(-17, 2, 0.9, glue=1.6, drive=2)
def empty(i, r):
    crank = take("f:141534", 0.62, at=[0.35, 1.6][i], semi=-2 - i, tail=0.12)
    crank = vol(eq(crank, ("hp", 110), ("lp", 6000)), [(0, 0), (0.35, -3), (0.6, -24)])
    vent = vol(eq(take("f:386371", 0.4, semi=-7), ("hp", 200)), [(0, 0), (0.4, -30)])
    knock = decay(take("f:386196", 0.4, semi=-8), 0.3)
    return layer((crank, 0), (vent, -9, 30), (knock, -6, 480))


@sound(-15, 2, 0.95, glue=1.6, drive=2)
def spent(i, r):
    rotor = eq(take("f:320474", 0.95, at=0.78 + 0.05 * i, semi=7 + i, tail=0.3), ("hp", 130), ("lp", 5200))
    rotor = vol(rotor, [(0, -3), (0.3, 0), (0.9, -14)])
    latch = decay(eq(take("f:386196", 0.3, semi=-3 - i), ("hp", 160)), 0.22)
    drop = decay(eq(iron(GOOD[i], 0.5, -7, 0.35), ("hp", 90)), 0.4)
    vent = vol(eq(take("f:388565", 0.5, at=0.08, semi=1 + i, tail=0.2), ("hp", 1200)), [(0, 0), (0.12, -4), (0.45, -30)])
    return layer((rotor, -7), (latch, 1, 0), (drop, 2, 95), (vent, -5, 102))


@sound(-18, 2, 0.75, glue=1.6, drive=2)
def breech(i, r):
    lever = decay(eq(take("f:340636", 0.2, at=0.066, semi=-6 - 2 * i, tail=0.08), ("hp", 170), ("lp", 9000)), 0.2)
    latch = decay(eq(take(["f:386203", "f:386206"][i], 0.12, semi=-2 + i, tail=0.05), ("hp", 420)), 0.1)
    slide = vol(eq(take("f:340632", 0.24, at=[0.26, 0.72][i], semi=2 + i, tail=0.05), ("hp", 320), ("lp", 7500)), [(0, -16), (0.05, -6), (0.17, 0), (0.24, -10)])
    vent = vol(eq(take("f:386371", 0.36, semi=-1 + i, tail=0.2), ("hp", 900), ("lp", 10000)), [(0, 0), (0.07, -5), (0.34, -34)])
    stop = decay(take(STOMP[i], 0.4, hit=i, semi=1 + i, tail=0.2), 0.3)
    case = [(decay(eq(iron(GOOD[(i + 2 + 3 * k) % len(GOOD)], 0.3, 3 - 2 * k + i, 0.2), ("hp", 420), ("bell", 1050, -4, 1.4)), 0.24), -11 - 4 * k, 330 + 92 * k) for k in range(2)]
    return layer((lever, 2), (latch, -5, 24), (slide, -7, 70), (stop, 1, 238), (vent, -8, 250), *case)


@sound(-15.5, 2, 0.8, glue=1.8, drive=3)
def ram(i, r):
    knock = decay(eq(take("f:386196", 0.24, at=0.12, semi=-7 + i, tail=0.1), ("hp", 140)), 0.16)
    push = vol(eq(take("f:340632", 0.14, at=[0.3, 0.75][i], semi=2 + i, tail=0.04), ("hp", 220), ("lp", 7000)), [(0, -14), (0.08, 0), (0.14, -8)])
    slam = decay(take("f:48980", 0.8, at=0.035, semi=-2 - i, tail=0.4), 0.7)
    foot = decay(take(STOMP[i], 0.5, hit=i, semi=-4 - i, tail=0.25), 0.5)
    low = decay(eq(take("f:189778", 0.5, hit=i, semi=-7), ("lp", 230), ("bell", 62, 4, 1)), 0.34)
    ring = iron(GOOD[(i * 2 + 1) % len(GOOD)], 0.7, -8 + i, 0.45)
    lock = decay(eq(take(["f:386206", "f:386203"][i], 0.2, semi=-4, tail=0.08), ("hp", 380)), 0.16)
    return layer((knock, -4), (push, -8, 24), (slam, 0, 96), (foot, -1, 96), (low, 0, 96), (ring, -7, 98), (lock, -5, 205))


@sound(-16, 3, 0.42, glue=1.6, drive=3)
def rouse(i, r):
    spark = decay(eq(take(["f:386206", "f:386207", "f:386203"][i], 0.08, semi=6 - i, tail=0.03), ("hp", 1200)), 0.06)
    lit = vol(eq(take("f:421589", 0.36, at=[6.2, 9.5, 6.2][i], semi=6 - i, tail=0.16), ("hp", 500), ("lp", 9000)), [(0, 0), (0.08, -3), (0.34, -30)])
    pop = decay(eq(take(PUFF[i % 4], 0.3, semi=5 - i, tail=0.12), ("hp", 90), ("lp", 2600)), 0.2)
    jet = thrust(i, 0.34, [(0, -2), (0.07, 9), (0.34, 5)], [(0, -26), (0.06, 0), (0.14, -4), (0.34, -34)], 700, 10000)
    return layer((spark, -3), (pop, -3, 34), (lit, 0, 34), (jet, 0, 40))


def bed(x):
    return x / 10 ** (rms(x) / 20)


def blend(*parts):
    n = min(len(x) for x, _ in parts)
    return sum(bed(x)[:n] * 10 ** (g / 20) for x, g in parts)


def steady(x, ms=160):
    slow = np.sqrt(gaussian_filter1d((x**2).mean(axis=1), ms / 2000 * SR, mode="wrap") + 1e-9)
    return (x / slow[:, None]).astype(np.float32)


def drone(spec, at, semi, *cut):
    return steady(loop(eq(take(spec, 7.6, at=at, semi=semi, tail=0.01), *cut), 6, 1.0))


@sound(0, 1, 6, loop=True)
def boost(i, r):
    fire = drone(FIRE, 2, -4, ("hp", 70), ("lp", 9000))
    roar = drone(ROAR, 3, -5, ("lp", 420))
    high = drone(HUM, 9, 7, ("hp", 120), ("lp", 8000))
    deep = drone(HUM, 12, -5, ("hp", 120), ("lp", 8000))
    return settle(blend((fire, -7), (roar, 0), (high, -2), (deep, -4)))


def settle(x, want=-20):
    x = x * 10 ** ((want - rms(x)) / 20)
    peak = float(np.abs(x).max())
    return (np.tanh(x / 0.7) * 0.7 if peak > 0.7 else x).astype(np.float32)


@sound(-20, 3, 1.1, glue=1.6, drive=1)
def verge(i, r):
    span = 1.2
    fall = [(0, 5), (0.06, 1), (0.2, 0), (span, -1)]
    fade = [(0, -20), (0.02, 0), (0.12, -3), (0.5, -14), (span, -44)]
    chord = [(vol(bend(take(RIM, span, at=4 * i + 4 + 1.1 * k, semi=reach("rub", note), tail=0.5, lead=0.01), fall, span), fade), -3 * k, 6 * k) for k, note in enumerate(["D4", "A4", "D5"])]
    arc = vol(eq(take("f:396240", 0.9, at=1.62 + 1.1 * i, semi=-5), ("hp", 900)), [(0, -6), (0.04, 0), (0.3, -8), (0.9, -40)])
    drum = decay(eq(take("v:Percussion/BDrumNewhit_v7_rr1_Sum.wav", 0.9, semi=3, tail=0.5), ("lp", 500)), 0.4)
    return layer(*chord, (arc, -6), (drum, -4))


def flick(i, more=0):
    spec, hit, semi = FLICK[i % 5]
    return unit(bend(take(spec, 0.36, hit=hit, semi=semi + more, tail=0.12, lead=0.07), [(0, 5), (0.06, 3), (0.12, -2), (0.36, -7)], 0.36))


@sound(-20, 5, 0.6, drive=1)
def whizz(i, r):
    shape = [(0, -14), (0.05, -2), (0.075, 0), (0.13, -4), (0.4, -36)]
    return layer((vol(eq(flick(i), ("hp", 300)), shape), 0), (vol(eq(flick(i + 2, 3), ("hp", 700)), shape), -5, 25))


@sound(-20, 5, 0.75, drive=1)
def sear(i, r):
    shape = [(0, -24), (0.06, 0), (0.15, -4), (0.55, -36)]
    drop = [(0, 8), (0.06, 5), (0.13, -1), (0.55, -9)]
    gas = eq(bend(take(["f:349790", "f:349786", "f:349790", "f:349786", "f:349790"][i], 0.8, at=[0.24, 0.42, 0.28, 1.44, 0.33][i], semi=-2 + 0.6 * i, tail=0.1), drop, 0.6), ("hp", 260), ("lp", 10000))
    fire = eq(bend(take(FIRE, 1.4, at=1.2 + 0.8 * i, tail=0.02), drop, 0.6), ("hp", 70), ("lp", 2600))
    arc = eq(bend(take(SPIN, 1.2, at=0.1 + 0.14 * i, semi=2, tail=0.02), drop, 0.55), ("hp", 500), ("lp", 9000))
    return layer((vol(unit(gas), shape), 0), (vol(unit(fire), shape), -1), (vol(unit(arc), shape), -7))


@sound(-18, 5, 0.5, glue=1.5, drive=2)
def singe(i, r):
    k, at = SIZZLE[i]
    grain = [(0, -9), (0.012, 0), (0.06, -2), (0.12, -13), (0.24, -40)]
    arc = vol(eq(take("f:396240", 0.24, at=1.62 + 0.23 * i, semi=-3 + 0.8 * (i % 3)), ("hp", 420), ("lp", 9000)), grain)
    fizz = vol(eq(take(k, 0.24, at=at + 0.06 + 0.05 * i, semi=-4 + 0.6 * i), ("hp", 900), ("lp", 10000)), grain)
    return layer((eq(sear(i, r)[int(0.03 * SR) :], ("hp", 120)), 0), (arc, -4), (fizz, -9))
