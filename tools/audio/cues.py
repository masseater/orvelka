import studio
from bank import sound
from dsp import eq
from stock import SR, number
from fx import back, bend, decay, layer, swell, take, vol, wide
from hits import GOOD, STOMP, boom, debris, iron, maul
from moves import SERVO, WHIP
from signals import WINCH, horn, thrum


@sound(-15, 2, 3.2, glue=1.4, drive=1)
def sweep(i, r):
    gust = vol(eq(take("f:182904", 3.0, at=[2.9, 3.0][i], semi=2 + i, tail=1.0), ("hp", 90)), [(0, -18), (0.5, -2), (1.2, 0), (2.2, -8), (3.0, -30)])
    rush = vol(eq(take("f:88532", 1.4, at=0.05, semi=-7 + i, tail=0.5), ("hp", 80)), [(0, -20), (0.8, 0), (1.4, -26)])
    past = bend(take("f:349786", 1.6, at=0.42, semi=-9, tail=0.8), [(0, 4), (0.5, 0), (1.5, -5)], 1.5)
    chain = vol(eq(take("f:386213", 1.2, semi=-5, tail=0.6), ("hp", 300), ("lp", 5000)), [(0, 0), (1.1, -20)])
    return layer((wide(gust, 1.5), 0), (wide(rush, 1.4), -3, 250), (past, -6, 700), (chain, -18, 1500))


@sound(-10.5, 4, 2.6, glue=1.8, drive=3)
def drop(i, r):
    slam = decay(take("f:406197", 1.6, semi=-4 - 0.8 * i, tail=0.8), 2.2)
    foot = decay(take(STOMP[i % 4], 0.9, hit=i % 2, semi=-6 + 0.6 * i, tail=0.4), 1.2)
    ground = decay(eq(take("f:187767", 2.2, hit=i % 2, semi=-6, tail=1.2), ("hp", 34), ("lp", 1500)), 1.9)
    hull = iron(GOOD[(i + 1) % len(GOOD)], 1.6, -14 + i, 1.3)
    links = vol(eq(take("f:386213", 0.9, semi=-3 + i, tail=0.4), ("hp", 400)), [(0, -3), (0.8, -26)])
    knees = vol(eq(take(SERVO[i % 4], 0.8, at=0.3, semi=-3), ("hp", 180), ("lp", 5000)), [(0, -20), (0.15, 0), (0.7, -30)])
    vent = vol(eq(take("f:140036", 1.4, at=0.3 + 0.3 * i, tail=0.7), ("hp", 500)), [(0, -20), (0.15, 0), (1.3, -34)])
    return layer((slam, 0), (foot, -1), (ground, 0, 4), (hull, -6, 4), (links, -11, 60), (knees, -13, 120), (vent, -13, 260), (debris(i, r, 1.6), -11, 90))


@sound(-13, 2, 2.2, glue=1.6, drive=2)
def moor(i, r):
    links = vol(take(WINCH.format([9, 8][i]), 0.7, at=0.3, semi=-2, tail=0.2), [(0, -6), (0.5, 0), (0.7, -14)])
    creak = vol(eq(take("f:159645", 0.6, at=[4.2, 5.62][i], semi=-7, tail=0.15), ("hp", 80), ("lp", 6000)), [(0, -10), (0.3, 0), (0.6, -14)])
    lock = decay(take("f:386196", 0.8, semi=-5, tail=0.4), 0.8)
    ring = iron(GOOD[i], 1.0, -8, 0.8)
    return layer((eq(links, ("lp", 4200)), -6), (creak, 0, 180), (thrum(["eb1", "gb1"][i], 1.6, 1 + i), 2, 560), (lock, -2, 556), (ring, -7, 560))


@sound(-14.5, 4, 1.2, glue=1.6, drive=2)
def pose(i, r):
    servo = vol(eq(take(SERVO[i % 4], 0.5, at=0.25, semi=1 + i), ("hp", 200), ("lp", 7000)), [(0, -14), (0.12, 0), (0.45, -22)])
    first = take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.3, semi=-5)
    lock = decay(take("f:386196", 0.8, semi=-3 + i, tail=0.4), 0.8)
    ring = iron(GOOD[(i + 2) % len(GOOD)], 1.0, -3 + i, 0.9)
    return layer((servo, -5), (first, -4, 60), (lock, 0, 260), (ring, -5, 262))


@sound(-12, 1, 2.4, glue=1.3, drive=1)
def yoi(i, r):
    bell = lambda: decay(eq(take("f:353233", 2.2, semi=-8, tail=1.2), ("bell", 260, 4, 1.0)), 2.6)
    tie = lambda: decay(take("f:386196", 0.3, semi=-5), 0.3)
    return layer((bell(), 0), (tie(), -8), (bell(), 0, 230), (tie(), -8, 230))


@sound(-9, 1, 2.8, glue=1.7, drive=2)
def kakare(i, r):
    shape = [(0, -24), (0.08, -2), (0.2, 0), (1.1, -2), (1.7, -14), (2.6, -40)]
    low = horn("f:420716", 2.6, 1.0, 0, shape)
    high = horn("f:420716", 2.6, 1.3, 7, shape)
    drum = decay(eq(take("v:Percussion/BDrumNewhit_v7_rr1_Sum.wav", 2.2, tail=1.2), ("lp", 1800)), 2.0)
    slam = decay(take("f:406197", 1.2, semi=-4, tail=0.6), 1.4)
    crew = shout("D4", 0.62, "kakare")
    return layer((low, -3, 10), (high, -8, 10), (drum, 1), (slam, -4), (crew, 1, 20))


def shout(note, dur, key):
    x = studio.yell([dict(at=0.05, dur=dur, note=number(note), mods="!v", bend=0, vowel="o")], 2.6, key)
    return x[int(0.03 * SR) :] / abs(x).max()


@sound(-8, 2, 5.5, glue=1.8, drive=3)
def final(i, r):
    core = maul(i, r)
    burst = boom(i, r)
    gong = take(["f:375557", "f:375554"][i], 5.4, semi=[-5, -8][i], tail=3.0)
    toll = take("v:Percussion/BDrumNewhit_v7_rr2_Sum.wav", 3.0, semi=-3, tail=1.8)
    tail = decay(eq(take("f:187767", 5.0, hit=i % 2, semi=-12, tail=3.0), ("hp", 32), ("lp", 1200)), 4.6)
    groan = vol(eq(take("f:73257", 4.0, at=2 + 4 * i, semi=-6, tail=1.6), ("hp", 90), ("lp", 2200)), [(0, -30), (1.2, 0), (4.0, -30)])
    return layer((core, 0), (burst, -1, 20), (gong, 1), (toll, 1), (tail, -1, 60), (groan, -9, 1000))


@sound(-12, 3, 4.0, glue=1.8, drive=2)
def fall(i, r):
    groan = vol(take("f:399449", 1.3, at=[0.0, 0.05, 2.1][i], semi=-6 + i, tail=0.3), [(0, -8), (0.3, 0), (1.2, -18)])
    knee = decay(take("f:406197", 1.0, semi=-1 - i, tail=0.5), 1.0)
    slam = decay(take("f:177959", 2.4, semi=-7 - i, tail=1.2), 2.6)
    ground = decay(eq(take("f:187767", 1.8, hit=i % 2, semi=-7, tail=1.0), ("lp", 1000)), 1.6)
    roll = decay(take("f:386215", 1.2, semi=-9 + i, tail=0.6), 1.2)
    links = vol(eq(take("f:386213", 1.0, semi=-5, tail=0.4), ("hp", 300)), [(0, -3), (0.9, -24)])
    steam = vol(eq(take("f:140036", 1.8, at=0.4 + 0.5 * i, tail=0.9), ("hp", 300)), [(0, -14), (0.2, 0), (1.7, -34)])
    return layer((groan, -5), (knee, -5, 620), (slam, 0, 1150), (ground, 0, 1150), (roll, -6, 1700), (links, -11, 1300), (steam, -12, 1900), (debris(i, r, 1.8), -12, 1250))
