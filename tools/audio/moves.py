import numpy as np

from arms import PUFF, WIRE
from bank import sound
from dsp import eq, rms
from fx import bend, decay, even, layer, loop, take, vol
from hits import GOOD, STOMP, debris, iron

JET = ["f:187708", "f:187734", "f:162439"]
WHIP = ["f:60003", "f:60004", "f:60005", "f:19312"]
SERVO = ["f:340732", "f:340731", "f:340646", "f:340732"]


def thrust(i, seconds, points, shape, low=120, high=8000, semi=0.0):
    x = take(JET[i % 3], seconds * 2.2 + 0.2, at=5 + 0.9 * i, tail=0.02)
    return vol(eq(bend(x, points, seconds), ("hp", low), ("lp", high)), shape)


@sound(-17, 5, 0.62, glue=1.8, drive=2)
def dash(i, r):
    pop = eq(take(PUFF[i % 4], 0.35, semi=3 - 0.7 * i), ("hp", 50), ("lp", 1600))
    gas = vol(eq(take("f:386384", 0.5, semi=-4 + r.uniform(-1, 1), tail=0.2), ("hp", 500), ("lp", 11000)), [(0, -8), (0.008, 0), (0.07, -5), (0.4, -34)])
    air = thrust(i, 0.55, [(0, 9), (0.06, 6), (0.3, 0), (0.55, -4)], [(0, -22), (0.02, 0), (0.14, -3), (0.55, -36)], 160, 9000)
    valve = eq(take("f:386371", 0.1, semi=1 + i * 0.6, tail=0.05), ("hp", 900))
    return layer((pop, 0), (gas, -4, 2), (air, 0, 4), (valve, -9))


@sound(-18, 4, 0.34, glue=1.8, drive=2)
def step(i, r):
    pop = eq(take(PUFF[(i + 1) % 4], 0.2, semi=8 - i), ("hp", 70), ("lp", 2200))
    gas = vol(eq(take("f:386384", 0.3, semi=3 + r.uniform(-1, 1), tail=0.1), ("hp", 900)), [(0, -4), (0.005, 0), (0.05, -6), (0.22, -36)])
    slide = vol(eq(take(WHIP[i], 0.24, semi=3), ("hp", 300)), [(0, -4), (0.04, 0), (0.22, -30)])
    tick = eq(take(["f:386203", "f:386204", "f:386206", "f:386207"][i], 0.06, semi=-2, tail=0.03), ("hp", 800))
    return layer((pop, 0), (gas, -2), (slide, -3, 4), (tick, -8))


@sound(-16.5, 4, 0.9, glue=1.6, drive=1)
def cancel(i, r):
    base = step(i, r)
    ring = decay(eq(take("f:255659", 0.9, semi=[7, 9, 7, 12][i], tail=0.5), ("hp", 900)), 0.9)
    wire = decay(eq(take(WIRE[[1, 0, 3, 2][i]], 0.5, semi=[4, 6, 4, 9][i]), ("hp", 1100)), 0.5)
    return layer((base, -4), (ring, 1, 2), (wire, -4, 4))


@sound(-18.5, 4, 0.7, glue=1.6, drive=2)
def jump(i, r):
    pop = eq(take(PUFF[i], 0.4, semi=-1 + i * 0.5), ("lp", 1200))
    air = thrust(i, 0.6, [(0, -3), (0.25, 3), (0.6, 7)], [(0, -16), (0.05, -2), (0.2, 0), (0.6, -34)], 140, 7000)
    knee = vol(eq(take(SERVO[i], 0.4, at=0.3 + 0.1 * i, semi=4), ("hp", 300), ("lp", 7000)), [(0, -6), (0.1, 0), (0.35, -30)])
    return layer((pop, 0), (air, 0, 3), (knee, -10))


@sound(-14.5, 4, 0.6, glue=1.8, drive=3)
def chop(i, r):
    rivet = decay(take(["f:386331", "f:386332", "f:386331", "f:386332"][i], 0.07, at=[0.1, 0.156, 0.17, 0.294][i], semi=-2 + 0.8 * i, tail=0.02), 0.12)
    slug = decay(eq(take(PUFF[i], 0.2, semi=2 - i), ("hp", 60), ("lp", 1500)), 0.16)
    vent = vol(eq(take("f:386371", 0.34, semi=3 + i, tail=0.1), ("hp", 700)), [(0, 0), (0.03, -3), (0.15, -28)])
    shine = decay(eq(take("f:255659", 0.6, semi=[10, 12, 10, 14][i], tail=0.4), ("hp", 1200)), 0.55)
    return layer((rivet, 0), (slug, 0), (vent, -5, 8), (shine, -4, 10))


@sound(-16, 4, 0.8, glue=1.8, drive=2)
def vault(i, r):
    pop = eq(take(PUFF[(i + 2) % 4], 0.4, semi=-2 + i * 0.5), ("lp", 1500))
    air = thrust(i, 0.75, [(0, 4), (0.16, 9), (0.75, -5)], [(0, -8), (0.03, 0), (0.22, -2), (0.75, -34)], 140, 9000)
    past = vol(eq(take("f:88532", 0.7, at=0.6, semi=3 + i, tail=0.2), ("hp", 260)), [(0, -6), (0.1, 0), (0.6, -32)])
    knee = decay(eq(take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.12, semi=-4, tail=0.05), ("hp", 260)), 0.14)
    return layer((pop, 0), (air, 0, 2), (past, -5, 6), (knee, -5))


@sound(-17, 5, 0.6, glue=2, drive=3)
def land(i, r):
    foot = decay(take(STOMP[i % 4], 0.5, hit=[0, 1, 0, 1, 0][i], semi=3 - i * 0.8, tail=0.25), 0.5)
    low = decay(eq(take(PUFF[i % 4], 0.25, semi=-5), ("lp", 260)), 0.22)
    knee = vol(eq(take(SERVO[i % 4], 0.45, at=0.3, semi=2), ("hp", 250), ("lp", 6000)), [(0, -30), (0.05, -4), (0.12, 0), (0.42, -32)])
    dust = vol(eq(take("f:386145", 0.4, semi=-3 + i), ("hp", 500), ("lp", 7000)), [(0, -6), (0.04, 0), (0.36, -32)])
    return layer((foot, 0), (low, 0), (knee, -10, 30), (dust, -14, 14))


@sound(-21, 4, 0.36, glue=1.5, drive=1)
def aim(i, r):
    servo = vol(eq(take(SERVO[i % 4], 0.3, at=0.28 + 0.07 * i, semi=6 + i % 2), ("hp", 320), ("lp", 7000)), [(0, -16), (0.05, 0), (0.12, -4), (0.28, -30)])
    latch = decay(eq(take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.2, semi=-3), ("hp", 300)), 0.2)
    return layer((servo, -3), (latch, 0, 110))


@sound(-13, 4, 1.3, glue=2, drive=3)
def stomp(i, r):
    slam = decay(take("f:406197", 1.2, semi=-3 - 0.8 * i, tail=0.6), 1.5)
    foot = decay(take(STOMP[(i + 1) % 4], 0.8, hit=i % 2, semi=-2 - 0.7 * i, tail=0.4), 0.9)
    hull = iron(GOOD[i % len(GOOD)], 0.9, -13 + i, 0.7)
    low = decay(eq(take("f:189778", 0.7, hit=i % 3, semi=-7), ("lp", 240), ("bell", 58, 5, 1)), 0.6)
    chain = vol(eq(take("f:386213", 0.6, semi=-3 + i), ("hp", 500)), [(0, -4), (0.6, -30)])
    return layer((slam, 0), (foot, -2), (hull, -5), (low, 1), (chain, -12, 40), (debris(i, r, 0.9), -13, 30))


@sound(-24, 6, 0.42, glue=1.6, drive=1)
def walk(i, r):
    foot = decay(take(STOMP[i % 4], 0.42, hit=i % 2, semi=4 - i * 0.6, tail=0.2), 0.5)
    plate = iron(GOOD[(i + 1) % len(GOOD)], 0.4, -7 + i, 0.3)
    knee = vol(eq(take(SERVO[i % 4], 0.3, at=0.25 + 0.06 * i, semi=5), ("hp", 300), ("lp", 5000)), [(0, -20), (0.05, 0), (0.28, -30)])
    return layer((foot, 0), (plate, -6), (knee, -15))


@sound(-13, 3, 1.4, glue=2, drive=4)
def down(i, r):
    slam = decay(take(STOMP[i], 0.9, hit=i % 2, semi=-5 + i, tail=0.4), 1.0)
    second = decay(take("f:386215", 0.9, semi=-8 + i, tail=0.4), 0.8)
    low = decay(eq(take("f:189778", 0.8, hit=i, semi=-8), ("lp", 220)), 0.7)
    drag = vol(eq(take("f:340512", 0.8, at=0.1, semi=-8 + i), ("hp", 150), ("lp", 5000)), [(0, -10), (0.1, 0), (0.8, -30)])
    return layer((slam, 0), (second, -4, 90), (low, 1), (drag, -7, 60), (debris(i, r, 1.1), -11, 60))


@sound(-18, 2, 0.9, glue=1.4, drive=1)
def wake(i, r):
    servo = vol(eq(take(["f:340646", "f:340732"][i], 0.9, at=0.3, semi=0), ("hp", 140), ("lp", 7000)), [(0, -14), (0.2, 0), (0.8, -30)])
    chain = vol(eq(take("f:386213", 0.6, semi=2 * i), ("hp", 600)), [(0, 0), (0.6, -30)])
    return layer((servo, 0), (chain, -10, 60))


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


@sound(0, 1, 6, loop=True)
def boost(i, r):
    a = loop(eq(take("f:187734", 8, at=6, tail=0.01), ("hp", 90), ("lp", 9000)), 6, 1.0)
    b = loop(eq(even(take("f:386354", 0.9, tail=0.01), 1, 0.5, 200, 9000), ("hp", 300)), 0.7, 0.15)
    b = np.tile(b, (10, 1))[: len(a)]
    c = loop(eq(take("f:162439", 8, at=3, semi=-5, tail=0.01), ("lp", 420)), 6, 1.0)
    return settle(a * 1.0 + c / 10 ** (rms(c) / 20) * 10 ** (rms(a) / 20) * 0.7)


def settle(x, want=-20):
    x = x * 10 ** ((want - rms(x)) / 20)
    peak = float(np.abs(x).max())
    return (np.tanh(x / 0.7) * 0.7 if peak > 0.7 else x).astype(np.float32)


@sound(0, 1, 6, loop=True)
def beamLoop(i, r):
    snap = loop(eq(take("f:396240", 2.75, at=1.6, tail=0.01), ("hp", 400)), 2, 0.6)
    burr = loop(eq(take("f:396240", 4.0, at=1.6, semi=-7, tail=0.01), ("hp", 90), ("lp", 5000)), 3, 0.9)
    arc = np.tile(snap, (3, 1)) / 10 ** (rms(snap) / 20) * 0.6 + np.tile(burr, (2, 1)) / 10 ** (rms(burr) / 20)
    fire = loop(eq(take("f:348767", 7.2, at=0.9, semi=-8, tail=0.01), ("hp", 90), ("lp", 5000)), 6, 0.8)
    jet = loop(eq(take("f:162439", 8, at=6, semi=-2, tail=0.01), ("hp", 60), ("lp", 1400)), 6, 1.0)
    parts = [(arc, -5), (fire, -1), (jet, 1)]
    return settle(sum(x / 10 ** (rms(x) / 20) * 10 ** (g / 20) for x, g in parts), -17)


@sound(0, 1, 2, loop=True)
def strain(i, r):
    rope = loop(eq(take("f:323558", 5.5, at=0.5, semi=5, tail=0.01), ("hp", 200), ("lp", 6000)), 3.4, 0.6)
    hum = loop(eq(take("f:399453", 5.5, at=0.3, semi=-14, tail=0.01), ("hp", 60), ("lp", 1600)), 3.4, 0.6)
    return settle(rope / 10 ** (rms(rope) / 20) + hum / 10 ** (rms(hum) / 20) * 0.6, -20)
