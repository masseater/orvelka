from arms import HEAVY, PUFF, WIRE, whoosh
from bank import pool, sound
from dsp import eq
from fx import coil, decay, even, layer, take, unit, vol
from stock import reach

CLASH = pool("20-sword-sound-effects-attacks-and-clashes/**/sword_clash.*")
SLASH = pool("20-sword-sound-effects-attacks-and-clashes/**/sword.*")
IRON = pool("33-metal-clang-sounds-cast-iron-pans/**/*.wav")
STOMP = ["f:388553", "f:388552", "f:388553", "f:388552"]


def iron(k, seconds, semi, t60):
    return decay(take(IRON[k % len(IRON)], seconds * 1.4, semi=semi, tail=seconds * 0.7), t60 * 1.8)


def pots(*numbers):
    return [k for k, v in enumerate(IRON) if any(v.endswith(f"#{n}.wav") for n in numbers)]


GOOD = pots(2, 21, 22, 23, 10, 13, 16)


def debris(i, r, seconds, spec="f:263925"):
    x = take(spec, seconds, at=1.2 + 1.7 * i, semi=-4 + i, tail=0.5 * seconds)
    return eq(x, ("hp", 350), ("lp", 7000))


@sound(-12, 5, 1.0, glue=2, drive=3)
def hurt(i, r):
    slam = decay(take("f:406197", 1.0, semi=3 - 0.9 * i, tail=0.5), 1.3)
    ring = iron(GOOD[i % len(GOOD)], 0.9, -9 + i, 0.8)
    bang = decay(eq(take("f:414848", 0.4, semi=2 - i * 0.6), ("hp", 120), ("lp", 7000)), 0.4)
    low = decay(eq(take("f:189778", 0.5, hit=i % 3, semi=-4), ("lp", 220), ("bell", 68, 5, 1)), 0.4)
    crunch = decay(eq(take("f:177959", 0.6, semi=1 - i), ("hp", 700)), 0.5)
    return layer((slam, 0), (ring, -4, 2), (bang, -3), (low, 0), (crunch, -5, 4))


@sound(-10.5, 3, 2.0, glue=2, drive=3)
def maul(i, r):
    base = hurt(i, r)
    boom = decay(eq(take("f:189778", 1.4, hit=i % 3, semi=-3), ("lp", 1600)), 1.1)
    wreck = decay(eq(take("f:177959", 1.9, semi=-3 - i, tail=0.9), ("hp", 120)), 2.2)
    hull = iron(GOOD[(i + 3) % len(GOOD)], 1.6, -15 + i, 1.4)
    glass = decay(eq(take(["f:378285", "f:321139", "f:401619"][i], 0.9, semi=-3), ("hp", 1400)), 0.9)
    return layer((base, 0), (boom, -1), (wreck, -2, 8), (hull, -7, 6), (glass, -12, 40), (debris(i, r, 1.2), -15, 160))


@sound(-15, 5, 0.6, glue=2, drive=4)
def hit(i, r):
    clank = iron(GOOD[(i * 2) % len(GOOD)], 0.4, -4 + 1.2 * i, 0.22)
    strike = decay(take(["f:386116", "f:386117", "f:386119", "f:386120", "f:386108"][i], 0.35, semi=-6 + r.uniform(-1, 1)), 0.18)
    pop = decay(eq(take("f:189778", 0.5, hit=i % 3, semi=5), ("hp", 90), ("lp", 7500)), 0.45)
    bite = decay(eq(take("f:177959", 0.4, semi=4 - i), ("hp", 1200)), 0.3)
    spray = vol(eq(take("f:386221", 0.4, at=0.05 + 0.08 * i, semi=2), ("hp", 2200)), [(0, 0), (0.35, -34)])
    return layer((clank, -7), (strike, -9), (pop, 0), (bite, -3, 2), (spray, -13, 18))


@sound(-13, 4, 1.1, glue=2, drive=4)
def crush(i, r):
    base = hit(i, r)
    slam = decay(take(STOMP[(i + 1) % 4], 0.6, semi=4 - i, tail=0.3), 0.6)
    boom = decay(eq(take("f:187767", 1.0, hit=i % 2, semi=1, skip=0.03), ("lp", 4200)), 0.8)
    return layer((base, -1), (slam, -4), (boom, 0, 4), (debris(i, r, 0.8), -13, 90))


DOORS = [("f:379916", 3), ("f:379916", 2), ("f:173009", 0), ("f:379916", 3), ("f:36834", 0)]
FORGE = ["f:386301", "f:386299", "f:386302", "f:386301", "f:386299"]
SIZZLE = [("f:334674", 0.04), ("f:405753", 0.88), ("f:334674", 3.14), ("f:396240", 3.7), ("f:405753", 4.52)]


@sound(-13.5, 5, 0.75, glue=2, drive=4)
def scorch(i, r):
    k, at = SIZZLE[i]
    arc = decay(eq(take("f:396240", 0.5, hit=[0, 3, 4, 1, 2][i], semi=-4 + r.uniform(-1, 1)), ("hp", 500)), 0.36)
    pop = decay(eq(take("f:386380", 0.4, semi=-5 - 0.8 * i), ("hp", 80), ("lp", 5000)), 0.3)
    fizz = vol(eq(take(k, 0.7, at=at, semi=-3 + 0.7 * i), ("hp", 1500)), [(0, 0), (0.12, -6), (0.7, -36)])
    clank = iron(GOOD[(i * 2 + 1) % len(GOOD)], 0.45, -7 + 1.1 * i, 0.26)
    low = decay(eq(take("f:189778", 0.4, hit=i % 3, semi=2), ("lp", 900)), 0.3)
    return layer((arc, 0), (pop, -1), (fizz, -10, 4), (clank, -8), (low, -1))


@sound(-13, 4, 1.4, glue=2, drive=4)
def melt(i, r):
    base = scorch(i, r)
    slam = decay(take(STOMP[i % 4], 0.6, semi=2 - i, tail=0.3), 0.55)
    boom = decay(eq(take("f:187767", 1.1, hit=i % 2, semi=-1, skip=0.03), ("lp", 3600)), 0.9)
    run = vol(eq(take("f:334674", 1.3, at=0.2 + 0.6 * i, semi=-5 + i), ("hp", 900)), [(0, -10), (0.05, 0), (1.3, -36)])
    hull = iron(GOOD[(i + 2) % len(GOOD)], 1.1, -14 + i, 0.9)
    return layer((base, 0), (slam, -4), (boom, 0, 4), (run, -9, 40), (hull, -7, 6))


@sound(-14, 5, 0.8, glue=2, drive=4)
def bash(i, r):
    k, n = DOORS[i]
    slam = decay(take(k, 0.5, hit=n, semi=-6 + 0.7 * i, tail=0.3), 0.36)
    forge = decay(take(FORGE[i], 0.4, semi=-4 + 0.7 * i, tail=0.2), 0.24)
    fold = decay(eq(take("f:177959", 0.6, semi=-4 + i, tail=0.3), ("hp", 300), ("lp", 7000)), 0.44)
    low = decay(eq(take(STOMP[i % 4], 0.5, semi=-1 - i, tail=0.3), ("lp", 700)), 0.42)
    ring = iron(GOOD[(i + 1) % len(GOOD)], 0.7, -10 + i, 0.5)
    return layer((slam, -1), (forge, -2), (fold, -11, 4), (low, 3), (ring, -3, 2))


JAWS = [-7, -9, -8]
STAB = [1, 3, 0]


@sound(-14, 3, 0.7, glue=2, drive=4)
def clinch(i, r):
    deep = JAWS[i]
    jaw = decay(take("f:386196", 0.5, semi=deep, tail=0.25), 0.4)
    hiss = decay(eq(take("f:386182", 0.6, at=0.0, semi=deep + 5, tail=0.3), ("hp", 160), ("lp", 8000)), 0.4)
    low = decay(eq(take(STOMP[i], 0.45, semi=0, tail=0.25), ("lp", 900)), 0.35)
    lock = decay(take("f:386196", 0.4, hit=1, semi=deep + 1, tail=0.2), 0.3)
    servo = vol(eq(take(["f:340732", "f:340731", "f:340731"][i], 0.6, at=0.2 + 0.25 * i, semi=1, tail=0.2), ("hp", 200), ("lp", 6000)), [(0, -10), (0.12, 0), (0.6, -28)])
    pawl = [(decay(eq(take("f:171510", 0.1, at=[4.0, 5.2, 7.0][i], semi=-6 + 0.8 * k, tail=0.05), ("hp", 180), ("lp", 8000)), 0.1), -5 - k, 170 + 56 * k) for k in range(4)]
    return layer((jaw, 0), (hiss, -5, 20), (low, 0), (lock, -2, 110), (servo, -4, 60), *pawl)


@sound(-14, 3, 0.8, glue=2, drive=4)
def skewer(i, r):
    stab = decay(take("f:259559", 0.4, hit=STAB[i], semi=-7 + i, tail=0.2), 0.26)
    edge = decay(eq(take(SLASH[(i * 3 + 1) % len(SLASH)], 0.6, semi=-5 + i, tail=0.3), ("hp", 400)), 0.45)
    crunch = decay(eq(take("f:177959", 0.6, semi=-3 + i, tail=0.3), ("hp", 300), ("lp", 9000)), 0.42)
    low = decay(eq(take("f:189778", 0.45, hit=i, semi=-1), ("lp", 700)), 0.32)
    tear = vol(eq(take(["f:399453", "f:399449", "f:399453"][i], 0.7, at=[0.2, 0.1, 1.5][i], semi=3 + i, tail=0.2), ("hp", 220), ("lp", 7000)), [(0, -10), (0.1, 0), (0.7, -28)])
    return layer((stab, 0), (edge, -3), (crunch, -5), (low, -1), (tear, -6, 50))


@sound(-18, 6, 0.32, drive=3)
def chip(i, r):
    ping = decay(take(["f:386108", "f:386117", "f:386119", "f:386108", "f:386120", "f:386116"][i], 0.3, semi=-3 + 1.1 * i, tail=0.12), 0.09)
    dent = decay(eq(take("f:275681", 0.2, hit=2 + i, semi=-7 + i, tail=0.1), ("hp", 500)), 0.14)
    case = decay(eq(take("f:337235", 0.12, hit=[0, 1, 2, 4, 5, 6][i], semi=-9 + i, tail=0.06), ("hp", 900)), 0.1)
    low = decay(eq(take(PUFF[i % 4], 0.16, semi=2), ("lp", 700)), 0.12)
    return layer((ping, -4), (dent, -3), (case, -8, 3), (low, -9))


@sound(-17.5, 5, 0.6, drive=2)
def tick(i, r):
    slap = decay(take(["f:257875", "f:388556", "f:257875", "f:67465", "f:388556"][i], 0.4, semi=[2, 3, 0, 2, 0][i], tail=0.2), 0.28)
    dirt = decay(eq(take("f:263925", 0.5, at=1.4 + 0.9 * i, semi=-2), ("hp", 180), ("lp", 7000)), 0.45)
    low = decay(eq(take(PUFF[i % 4], 0.2, semi=-2), ("lp", 420)), 0.16)
    return layer((slap, 0), (dirt, -5, 4), (low, -5))


@sound(-13.5, 5, 1.5, glue=1.6, drive=1)
def guard(i, r):
    shield = iron(GOOD[i % len(GOOD)], 1.5, -8 + 0.7 * i, 1.6)
    second = iron(GOOD[(i + 2) % len(GOOD)], 1.3, -12 + i, 1.4)
    edge = decay(eq(take(WIRE[i % 5], 0.9, semi=-3 + i), ("hp", 900)), 0.8)
    push = decay(eq(take("f:414848", 0.3, semi=0), ("lp", 1800)), 0.2)
    return layer((shield, 0), (second, -1), (edge, -9), (push, -7))


def pew(i, r):
    seed = even(take(WIRE[i], 0.06, semi=3, tail=0.03), lo=500, hi=14000)
    return unit(eq(coil(seed, 0.16, 1900, 1.6, rising=True), ("hp", 900)))


@sound(-15, 3, 0.8, drive=2)
def deflect(i, r):
    skid = decay(take(["f:388556", "f:257875", "f:388556"][i], 0.6, semi=4 + 2 * i, tail=0.3), 0.5)
    ring = iron(GOOD[(i + 4) % len(GOOD)], 0.8, 5 + 2 * i, 0.6)
    return layer((skid, 0), (ring, -3), (pew(i, r), -9, 2))


@sound(-13, 5, 1.6, glue=1.8, drive=3)
def blast(i, r):
    head = take(["f:189778", "f:187767", "f:189778", "f:187767", "f:189778"][i], 1.5, hit=[0, 0, 1, 1, 2][i], semi=1.5 - i * 0.7, tail=0.8)
    snap = eq(take(HEAVY[i % 2], 0.12, semi=-2, tail=0.08), ("hp", 400))
    low = decay(eq(take("f:251759", 0.9, semi=-3 + i * 0.4), ("lp", 300)), 0.7)
    return layer((decay(head, 1.5), 0), (snap, -5), (low, 0), (debris(i % 4, r, 1.1), -15, 140))


@sound(-10.5, 4, 3.0, glue=1.8, drive=3)
def boom(i, r):
    head = blast(i, r)
    body = decay(take(["f:251759", "f:189778", "f:187767", "f:251759"][i], 2.2, hit=[0, 2, 0, 0][i], semi=-5, tail=1.2), 2.0)
    roll = decay(eq(take("f:187767", 2.8, hit=i % 2, semi=-9 - i, tail=1.6), ("hp", 40), ("lp", 1800)), 2.6)
    air = decay(eq(take("f:414050", 2.6, at=2.0, semi=3, tail=1.6), ("hp", 220), ("lp", 6000)), 2.0)
    return layer((head, 0), (body, 0, 14), (roll, -2, 20), (air, -13, 60), (debris(i, r, 2.0), -14, 260))


@sound(-9, 3, 4.6, glue=2, drive=4)
def kill(i, r):
    first = maul(i, r)
    rip = vol(eq(take("f:367438", 0.6, at=1.2 + 0.7 * i, semi=-7), ("hp", 250)), [(0, -20), (0.2, 0), (0.6, -20)])
    second = boom(i, r)
    wreck = decay(eq(take("f:177959", 2.6, at=0.24, semi=[-7, -4, -10][i], tail=1.2), ("lp", 5200)), 2.6)
    drop = decay(eq(take("f:386215", 1.4, semi=-9, tail=0.6), ("lp", 4500)), 1.2)
    sigh = vol(eq(take("f:73257", 2.4, at=2 + 4 * i, semi=-3), ("hp", 120), ("lp", 2600)), [(0, -30), (0.7, 0), (2.4, -34)])
    return layer((first, -2), (rip, -8, 130), (second, 0, 300), (wreck, -7, 420), (drop, -9, 1150), (sigh, -11, 900))


@sound(-14.5, 5, 0.85, glue=1.8, drive=3)
def cut(i, r):
    slash = decay(take(SLASH[[0, 5, 7, 4, 3][i] % len(SLASH)], 0.5, semi=-5 + 0.7 * i, tail=0.2), 0.6)
    tear = vol(eq(take("f:340510", 0.5, at=0.1 + 0.08 * i, semi=-2), ("hp", 500)), [(0, -4), (0.04, 0), (0.4, -34)])
    bite = decay(take(STOMP[i % 4], 0.4, semi=5 - i, tail=0.2), 0.36)
    ring = iron(GOOD[i % len(GOOD)], 0.6, -4 + i, 0.45)
    return layer((slash, 0), (tear, -13, 4), (bite, 2, 6), (ring, -11, 6))


@sound(-12.5, 4, 1.4, glue=1.6, drive=2)
def clash(i, r):
    blades = decay(take(CLASH[(i * 3 + 1) % len(CLASH)], 1.0, semi=-5 + 0.6 * i, tail=0.5), 1.3)
    under = decay(take(CLASH[(i * 3 + 2) % len(CLASH)], 1.0, semi=-12 + i, tail=0.5), 1.0)
    hull = iron(GOOD[i], 1.0, -7 + i, 0.8)
    push = decay(eq(take("f:414848", 0.4, semi=-3), ("lp", 1500)), 0.3)
    sparks = vol(eq(take("f:386136", 0.6, at=0.2 + 0.2 * i, semi=1), ("hp", 1800)), [(0, 0), (0.5, -34)])
    return layer((blades, 0), (under, -4), (hull, -5), (push, -2), (sparks, -13, 12))


@sound(-17, 4, 0.5, glue=1.4, drive=1)
def swing(i, r):
    jet = vol(eq(take("f:349817", 0.4, at=0.62, semi=-1 + i), ("hp", 300)), [(0, -20), (0.09, 0), (0.35, -40)])
    return layer((whoosh([0, 2, 4, 3][i], 0.42, -3), 0), (jet, -9))


@sound(-14.5, 3, 0.8, glue=1.6, drive=2)
def heave(i, r):
    jet = vol(eq(take("f:349815", 0.8, at=0.72, semi=-4 + i), ("hp", 120)), [(0, -20), (0.2, 0), (0.7, -40)])
    low = vol(eq(take("f:187708", 0.6, at=5 + i, semi=-4), ("lp", 500)), [(0, -30), (0.2, 0), (0.6, -40)])
    return layer((whoosh(i, 0.7, -8), 0), (jet, -9), (low, -8))


@sound(-13, 2, 1.7, glue=1.5, drive=1)
def counter(i, r):
    edge = decay(take(CLASH[(i * 4) % len(CLASH)], 0.8, semi=3, tail=0.4), 0.9)
    bell = decay(take("f:353233", 1.6, semi=reach("bell", ["C7", "F7"][i]), tail=0.9), 1.8)
    glass = decay(eq(take("f:255659", 1.4, semi=reach("glass", ["A6", "D7"][i]), tail=0.8), ("hp", 400)), 1.4)
    push = decay(eq(take("f:414848", 0.3, semi=2), ("lp", 2200)), 0.2)
    return layer((edge, -4), (bell, 0), (glass, -2, 4), (push, -4))
