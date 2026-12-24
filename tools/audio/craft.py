import numpy as np

from arms import HEAVY, PUFF, RIFLE, launch, whoosh
from bank import sound
from dsp import eq
from fx import bend, decay, layer, loop, swell, take, vol
from hits import GOOD, STOMP, iron
from moves import SERVO, blend, drone, settle, steady, thrust
from stock import reach

CLICK = ["f:386203", "f:386204", "f:386206", "f:386207"]
SPLASH = ["f:404829", "f:417992", "f:404829", "f:415670"]


def crust(i, seconds, semi=0.0):
    x = take("f:398778", seconds, at=[1.0, 2.05, 3.1, 4.2][i % 4], semi=semi, tail=0.6 * seconds)
    return eq(x, ("hp", 260), ("lp", 9000))


@sound(-17.5, 3, 1.0, glue=1.8, drive=3)
def fold(i, r):
    latch = decay(eq(take("f:386182", 0.12, semi=-3 + i), ("hp", 260)), 0.1)
    servo = vol(eq(bend(take(SERVO[i], 0.5, at=0.3, semi=4), [(0, -4), (0.16, 6), (0.3, 7)], 0.3), ("hp", 240), ("lp", 7000)), [(0, -10), (0.05, 0), (0.14, 0), (0.28, -30)])
    plates = [(iron(GOOD[(i + 2 * k) % len(GOOD)], 0.35, -3 - 2 * k, 0.16), [-12, -4, 1][k], 42 + 44 * k) for k in range(3)]
    lock = decay(take(STOMP[i], 0.5, hit=i % 2, semi=1 - i, tail=0.25), 0.42)
    kick = thrust(i, 0.7, [(0, -5), (0.14, 5), (0.7, 9)], [(0, -20), (0.05, 0), (0.24, -3), (0.7, -34)], 110, 8500)
    return layer((latch, -5), (servo, -9, 8), *plates, (lock, 5, 132), (kick, -4, 138))


@sound(-19.5, 3, 0.8, glue=1.8, drive=2)
def unfold(i, r):
    vent = vol(eq(take("f:386371", 0.4, semi=-2 + i, tail=0.15), ("hp", 420)), [(0, 0), (0.05, -3), (0.35, -30)])
    servo = vol(eq(bend(take(SERVO[i], 0.6, at=0.3, semi=6), [(0, 4), (0.24, -6)], 0.34), ("hp", 220), ("lp", 6000)), [(0, -8), (0.04, 0), (0.32, -30)])
    plates = [(iron(GOOD[(i + 2 * k + 1) % len(GOOD)], 0.35, -5 + 2 * k, 0.18), -4 - k, 26 + 62 * k) for k in range(2)]
    lock = decay(take(STOMP[i], 0.4, hit=(i + 1) % 2, semi=4 - i, tail=0.2), 0.32)
    return layer((vent, -3), (servo, -8), *plates, (lock, -1, 150))


@sound(-15, 4, 0.7, glue=1.8, drive=3)
def skim(i, r):
    slap = decay(take(STOMP[i], 0.3, hit=i % 2, semi=6 - i, tail=0.15), 0.2)
    keel = decay(iron(GOOD[(i + 3) % len(GOOD)], 0.5, 3 - 1.5 * i, 0.3), 0.3)
    grind = vol(eq(take("f:340512", 0.34, at=0.1 + 0.05 * i, semi=3 + i, tail=0.1), ("hp", 400), ("lp", 8000)), [(0, -4), (0.03, 0), (0.3, -30)])
    spray = vol(crust(i, 0.6, 3), [(0, -8), (0.03, 0), (0.55, -30)])
    push = vol(eq(take("f:386384", 0.4, semi=-3 + i, tail=0.15), ("hp", 350)), [(0, -6), (0.02, 0), (0.36, -32)])
    wash = vol(eq(take(SPLASH[i], 0.7, semi=-4 + i, tail=0.25), ("hp", 160)), [(0, 0), (0.16, -3), (0.65, -30)])
    return layer((slap, -3), (wash, 1), (keel, -7), (grind, -11, 6), (spray, -9, 10), (push, -5, 8))


@sound(-14, 4, 0.8, glue=1.8, drive=3)
def bound(i, r):
    ball = decay(eq(take("f:88499", 0.4, at=[1.615, 3.245, 5.665, 7.895][i], semi=-8 - 0.7 * i, tail=0.15), ("hp", 48), ("lp", 1800)), 0.34)
    rubber = decay(eq(take("f:378698", 0.24, at=[1.295, 1.825, 2.375, 2.935][i], semi=-6 + 0.6 * i, tail=0.12), ("hp", 60), ("lp", 1500)), 0.24)
    spring = decay(eq(bend(take("f:82801", 0.9, semi=4, tail=0.2), [(0, -5), (0.12, 0), (0.45, 5 + 0.6 * i)], 0.5), ("hp", 110), ("lp", 3200)), 0.5)
    slam = decay(take(STOMP[i], 0.4, hit=i % 2, semi=-1 - i, tail=0.2), 0.3)
    kick = thrust(i, 0.6, [(0, -3), (0.2, 5), (0.6, 8)], [(0, -26), (0.07, 0), (0.24, -4), (0.6, -36)], 140, 8000)
    return layer((ball, 4), (rubber, -3), (spring, -10, 6), (slam, -1), (kick, -11, 30))


@sound(-17, 4, 0.4, glue=1.8, drive=3)
def hop(i, r):
    rock = decay(eq(take(STOMP[i], 0.2, hit=i % 2, semi=10 - 1.2 * i, tail=0.1), ("hp", 160)), 0.12)
    clack = decay(eq(take("f:389692", 0.12, at=[1.62, 3.75, 4.75, 5.0][i], semi=-14 + i, tail=0.06), ("hp", 300), ("lp", 7000)), 0.1)
    spray = vol(crust(i + 1, 0.3, 6 + i), [(0, -4), (0.02, 0), (0.28, -32)])
    drip = vol(eq(take(SPLASH[0], 0.34, semi=3 + 1.5 * i, tail=0.12), ("hp", 260)), [(0, 0), (0.32, -30)])
    return layer((rock, 0), (clack, -5), (drip, -2, 2), (spray, -9, 6))


@sound(-15, 3, 0.8, glue=1.6, drive=2)
def stone(i, r):
    arm = vol(eq(take(["f:60003", "f:60004", "f:60005"][i], 0.34, semi=-5), ("hp", 160)), [(0, -16), (0.07, 0), (0.3, -30)])
    release = decay(take("f:394180", 0.3, semi=-2 + i, tail=0.15), 0.25)
    pop = eq(launch(0.4, 1 + i, 0.3), ("lp", 3400))
    spin = vol(eq(whoosh(i, 0.5, 4, [(0, 2), (0.45, -4)], 0.45), ("hp", 260)), [(0, -6), (0.05, 0), (0.45, -34)])
    return layer((arm, -3), (release, 0, 20), (pop, -1, 20), (spin, -5, 40))


@sound(-16, 3, 1.1, glue=1.6, drive=2)
def flare(i, r):
    strike = vol(eq(take("f:348767", 0.9, at=0.3 + 0.1 * i, semi=2 * i, tail=0.3), ("hp", 380)), [(0, 0), (0.12, -3), (0.85, -30)])
    pop = eq(launch(0.5, 0 + i, 0.35), ("lp", 3000))
    tube = decay(eq(take("f:369082", 0.5, semi=8 + i), ("hp", 90), ("lp", 3000)), 0.4)
    climb = vol(eq(bend(take("f:349817", 1.0, at=0.42, semi=3), [(0, -2), (0.7, 5)], 0.7), ("hp", 400)), [(0, -18), (0.1, -2), (0.3, 0), (0.7, -36)])
    return layer((strike, -8, 6), (pop, -10), (tube, 1), (climb, -1, 10))


@sound(-16, 2, 1.6, glue=1.6, drive=2)
def pool(i, r):
    toss = eq(launch(0.4, -2 + i, 0.3), ("lp", 2600))
    burst = vol(eq(take(["f:417992", "f:415670"][i], 1.3, semi=-5, tail=0.5), ("hp", 110), ("lp", 9000)), [(0, 0), (0.3, -3), (1.25, -30)])
    sheet = vol(eq(take("f:417752", 1.4, at=0.25, semi=-7 + 2 * i, tail=0.5), ("hp", 140), ("lp", 7000)), [(0, -18), (0.25, -2), (0.7, -8), (1.4, -34)])
    mirror = swell(decay(eq(take("f:255659", 1.3, semi=reach("glass", ["A5", "D6"][i]), tail=0.7), ("hp", 240)), 1.4), 0.2, 1.5)
    return layer((toss, -2), (burst, 0, 60), (sheet, -3, 90), (mirror, -9, 110))


@sound(-15.5, 4, 1.1, glue=1.8, drive=3)
def torpedo(i, r):
    slug = eq(launch(0.6, -5 + i, 0.45), ("lp", 2400))
    puff = decay(eq(take(PUFF[i], 0.5, semi=-6 + i), ("lp", 1400)), 0.45)
    vent = vol(eq(take("f:386384", 0.6, semi=-7 + i, tail=0.2), ("hp", 240), ("lp", 7000)), [(0, 0), (0.06, -4), (0.55, -32)])
    screw = vol(eq(take("f:187684", 0.95, at=1.0 + 1.5 * i, semi=7 + i, tail=0.3), ("hp", 220), ("lp", 7000)), [(0, -24), (0.12, -2), (0.35, 0), (0.95, -36)])
    lid = decay(iron(GOOD[i], 0.3, -4, 0.2), 0.2)
    return layer((slug, 0), (puff, 4), (vent, -5, 4), (screw, -6, 40), (lid, -9))


@sound(-16, 6, 0.5, glue=2, drive=4)
def gun(i, r):
    shot = decay(take(["g:AR-15/D_32P.wav", "g:SKS/U_14P.wav", "g:Mosin Nagant/M_21P.wav"][i % 3], 0.5, semi=-2 + r.uniform(-0.8, 0.8), tail=0.32), 0.75)
    snap = decay(eq(take(HEAVY[i % 2], 0.24, semi=1, tail=0.14), ("hp", 420)), 0.2)
    low = decay(eq(take("f:162258", 0.22, at=0.02, semi=-3 + 0.5 * i), ("lp", 320), ("bell", 95, 4, 1)), 0.15)
    feed = eq(take(CLICK[i % 4], 0.05, semi=1 + r.uniform(-1, 1), tail=0.03), ("hp", 1200))
    return layer((shot, 0), (snap, -4), (low, -5), (feed, -12, 40))


@sound(-13.5, 4, 0.95, glue=2, drive=4)
def battery(i, r):
    shot = decay(take("f:187767", 0.95, hit=i % 2, semi=1 - 0.6 * i, tail=0.55, skip=0.02), 1.0)
    blast = decay(take(HEAVY[i % 2], 0.45, semi=-1 - 0.6 * i, tail=0.25), 0.5)
    roll = decay(eq(take("f:189778", 0.9, hit=(i + 1) % 3, semi=1, tail=0.5), ("hp", 300), ("lp", 6000)), 0.95)
    crack = eq(take(RIFLE[(i + 3) % 5], 0.1, semi=0, tail=0.06), ("hp", 1300), ("high", 5000, 4))
    low = decay(eq(take("f:189778", 0.45, hit=i % 3, semi=-3), ("lp", 300), ("bell", 70, 5, 1)), 0.3, 0.03)
    slide = eq(take("f:340632", 0.3, semi=1 + i * 0.5), ("hp", 420), ("lp", 7000))
    return layer((shot, 0), (blast, -2), (crack, -1), (low, -7), (roll, -7, 8), (slide, -14, 95))


@sound(-15, 3, 1.0, glue=1.8, drive=2)
def winch(i, r):
    pawl = []
    for k, ms in enumerate([0, 118, 216, 304, 384, 458]):
        tooth = decay(eq(take("f:171510", 0.1, at=[4.0, 5.2, 7.0][i], hit=0, semi=-7 + 0.4 * k, tail=0.05), ("hp", 180), ("lp", 7500)), 0.1)
        clank = decay(eq(take(CLICK[(i + k) % 4], 0.09, semi=-9 + 0.5 * k, tail=0.05), ("hp", 160)), 0.09)
        drum = decay(iron(GOOD[(i + k) % len(GOOD)], 0.2, -10 + 0.6 * k, 0.12), 0.12)
        pawl += [(tooth, -4, ms), (clank, 0, ms), (drum, -5, ms)]
    groan = vol(eq(take("f:141534", 0.6, at=[0.35, 1.6, 0.7][i], semi=-5, tail=0.1), ("hp", 90), ("lp", 3000)), [(0, -8), (0.2, 0), (0.6, -20)])
    lock = decay(take(STOMP[i], 0.4, hit=i % 2, semi=-1, tail=0.2), 0.36)
    return layer(*pawl, (groan, -6), (lock, -1, 536))


@sound(-14, 2, 1.2, glue=1.8, drive=3)
def unwind(i, r):
    trip = decay(take(STOMP[i], 0.45, hit=i, semi=-2, tail=0.25), 0.4)
    rotor = bend(take("f:320474", 1.6, at=0.78 + 0.05 * i, semi=0, tail=0.05), [(0, -7), (0.55, 8), (0.95, 10)], 0.95)
    rotor = vol(eq(rotor, ("hp", 130), ("lp", 7000)), [(0, -12), (0.3, 0), (0.6, -2), (0.95, -30)])
    pawl, at = [], 40.0
    for k in range(13):
        clank = decay(eq(take(CLICK[(i + k) % 4], 0.07, semi=-8 + 0.8 * k, tail=0.04), ("hp", 180)), 0.06)
        pawl.append((clank, -2 - 0.5 * k, at))
        at += max(26, 96 * 0.86**k)
    ring = decay(iron(GOOD[(i + 2) % len(GOOD)], 0.8, -8, 0.6), 0.6)
    return layer((trip, 0), (rotor, -3), *pawl, (ring, -6))


def fan(seconds, semi, *cut):
    x = loop(eq(take("f:361212", seconds + 1, at=0.0, semi=semi, tail=0.01), *cut), seconds, 0.9)
    return steady(np.tile(x, (int(6 / seconds), 1)))


@sound(0, 1, 6, loop=True)
def cruise(i, r):
    engine = fan(3, -7, ("hp", 60), ("lp", 9000))
    deep = fan(6, -12, ("hp", 40), ("lp", 7000))
    hull = drone("f:187684", 1, 0, ("hp", 300), ("lp", 8000))
    return settle(blend((engine, 0), (deep, -4), (hull, -16)))
