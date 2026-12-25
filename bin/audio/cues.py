import studio
from bank import sound
from dsp import eq
from stock import SR, number, reach
from fx import back, bend, decay, layer, loop, take, vol, wide
from hits import GOOD, STOMP, boom, debris, iron, maul
from moves import FIRE, HUM, ROAR, SERVO, blend, drone, settle, steady
from signals import horn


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


@sound(-14.5, 4, 1.2, glue=1.6, drive=2)
def pose(i, r):
    servo = vol(eq(take(SERVO[i % 4], 0.5, at=0.25, semi=1 + i), ("hp", 200), ("lp", 7000)), [(0, -14), (0.12, 0), (0.45, -22)])
    first = take(["f:386206", "f:386207", "f:386203", "f:386204"][i], 0.3, semi=-5)
    lock = decay(take("f:386196", 0.8, semi=-3 + i, tail=0.4), 0.8)
    ring = iron(GOOD[(i + 2) % len(GOOD)], 1.0, -3 + i, 0.9)
    return layer((servo, -5), (first, -4, 60), (lock, 0, 260), (ring, -5, 262))


@sound(-12, 1, 2.4, glue=1.3, drive=1)
def yoi(i, r):
    bell = lambda: decay(eq(take("f:353233", 2.2, semi=reach("bell", "C6"), tail=1.2), ("bell", 260, 4, 1.0)), 2.6)
    tie = lambda: decay(take("f:386196", 0.3, semi=-5), 0.3)
    return layer((bell(), 0), (tie(), -8), (bell(), 0, 230), (tie(), -8, 230))


def shout(note, dur, key):
    x = studio.yell([dict(at=0.05, dur=dur, note=number(note), mods="!v", bend=0, vowel="o")], 2.6, key)
    return x[int(0.03 * SR) :] / abs(x).max()


HOME = ["D3", "B2", "E3"]


def stab(i, dur, key):
    n = number(HOME[i])
    chair = [("tba", [n - 12], 1, 0.0), ("tbn", [n - 5, n], 3, 0.35), ("horn", [n + 7, n + 12], 3, -0.35), ("tpt", [n + 12, n + 19], 2, 0.1)]
    x = studio.brass([(kind, [dict(at=0.05, dur=dur, note=q, mods="!", bend=0) for q in notes], players, 0.98, side) for kind, notes, players, side in chair], dur + 1.85, f"{key}{i}")
    x = x[int(0.03 * SR) :] / abs(x).max()
    return vol(x, [(0, 0), (0.5, -2), (dur, -5), (dur + 0.45, -22), (dur + 1.5, -50)])


def held(i, chair, key):
    n = number(HOME[i])
    x = studio.brass([(kind, [dict(at=0.05, dur=9.5, note=n + q, mods="", bend=0) for q in notes], players, 0.98, side) for kind, notes, players, side in chair], 10.5, f"{key}{i}")
    return steady(loop(x[int(1.2 * SR) : int(8.6 * SR)], 6, 1.0))


KNELL = [38, 47, 40]


@sound(-13, 3, 1.2, glue=1.6, drive=2)
def topple(i, r):
    head = studio.drumhead(KNELL[i], 1.0)
    head = decay(head / abs(head).max(), 0.95)
    slam = decay(take(STOMP[i], 0.7, hit=i % 2, semi=-4 + i, tail=0.3), 0.6)
    fold = decay(eq(take("f:386215", 0.8, semi=-3 + i, tail=0.4), ("hp", 160)), 0.6)
    links = vol(eq(take("f:386213", 0.8, semi=-2 + i, tail=0.3), ("hp", 420)), [(0, -8), (0.06, 0), (0.7, -28)])
    return layer((head, 0), (slam, -3), (fold, -5, 25), (links, -12, 70))


@sound(0, 3, 6, loop=True)
def beamLoop(i, r):
    low = held(i, [("tba", [-12], 1, 0.0), ("tbn", [-12, -5], 2, 0.3)], "beamlow")
    top = held(i, [("tpt", [12, 19], 2, 0.1), ("horn", [7, 12], 2, -0.3)], "beamtop")
    fire = drone(FIRE, 2, -9, ("hp", 70), ("lp", 7000))
    roar = drone(ROAR, 3, -5, ("lp", 420))
    high = drone(HUM, 3, [14, 11, 11][i], ("hp", 120), ("lp", 9000))
    return settle(blend((low, 0), (top, -4), (high, -4), (fire, -4), (roar, -2)), -15.8)


@sound(-9, 3, 2.8, glue=1.7, drive=2)
def kakare(i, r):
    shape = [(0, -24), (0.08, -2), (0.2, 0), (1.1, -2), (1.7, -14), (2.6, -40)]
    low = horn("f:420716", 2.6, 1.0, reach("ship", HOME[i]), shape)
    high = horn("f:420716", 2.6, 1.3, reach("ship", HOME[i]) + 7, shape)
    drum = decay(eq(take("v:Percussion/BDrumNewhit_v7_rr1_Sum.wav", 2.2, tail=1.2), ("lp", 3000)), 2.0)
    slam = decay(take("f:406197", 1.2, semi=-4, tail=0.6), 1.4)
    crash = decay(take(f"v:Percussion/cymbal-crash1_ff_rr{2 - i % 2}.wav", 2.6, tail=1.4), 2.6)
    crew = shout(["D4", "B3", "E4"][i], 0.62, f"kakare{i}")
    return layer((stab(i, 1.35, "kakare"), 0), (drum, 1), (crew, 0), (low, -6), (high, -11), (slam, -6), (crash, -12))


@sound(-9.5, 3, 2.8, glue=1.8, drive=2)
def burst(i, r):
    crash = decay(take(f"v:Percussion/cymbal-crash1_ff_rr{1 + i % 2}.wav", 2.6, tail=1.4), 2.6)
    drum = decay(eq(take(f"v:Percussion/BDrumNewhit_v7_rr{1 + i % 2}_Sum.wav", 2.4, tail=1.2), ("lp", 3000)), 2.0)
    bang = decay(eq(take("f:189778", 1.8, hit=i, semi=-5, tail=0.8), ("lp", 2600)), 1.6)
    rise = vol(eq(take("f:88532", 1.5, at=0.1, semi=-2, tail=0.6), ("hp", 200)), [(0, -14), (0.55, 0), (1.4, -30)])
    whistle = horn("f:420716", 2.4, 1.0, reach("ship", HOME[i]), [(0, -26), (0.1, -3), (0.22, 0), (1.2, -4), (1.7, -18), (2.4, -40)])
    crew = shout(["D4", "B3", "E4"][i], 0.5, f"burst{i}")
    return layer((stab(i, 1.15, "burst"), 1), (drum, 1), (bang, -1), (crash, -10), (crew, -5), (whistle, -5), (rise, -14))


@sound(-12.5, 2, 0.5, glue=1.6, drive=2)
def hoist(i, r):
    drum = decay(eq(take(f"v:Percussion/BDrumNewhit_v7_rr{2 - i % 2}_Sum.wav", 0.5, semi=3 - i, tail=0.3), ("lp", 1600)), 0.4)
    whip = eq(take("f:254871", 0.3, semi=-3 + 2 * i, tail=0.1), ("hp", 200))
    snap = decay(eq(take("f:389170", 0.35, semi=-2 + 2 * i, tail=0.2), ("hp", 120)), 0.4)
    climb = back(decay(take(f"v:Percussion/cymbal-crash1_ff_rr{2 - i % 2}.wav", 0.2, semi=2, tail=0.03), 0.16))
    return layer((drum, 0), (whip, -4), (snap, -2, 20), (climb, 3))


@sound(-11.5, 2, 1.9, glue=1.8, drive=3)
def erupt(i, r):
    bang = decay(take("f:251759", 1.3, semi=-5 + i, tail=0.7), 1.2)
    low = decay(eq(take("f:187767", 1.4, hit=i % 2, semi=-8, tail=0.7), ("lp", 900)), 1.3)
    fire = vol(eq(take("f:244926", 1.1, semi=-5 + i, tail=0.5), ("hp", 110)), [(0, 0), (0.3, -4), (1.1, -32)])
    gust = vol(eq(take("f:60002", 1.2, semi=-6 + i, tail=0.6), ("hp", 90)), [(0, -6), (0.12, 0), (1.2, -30)])
    flag = vol(eq(take("f:280205", 1.5, semi=-3 + i, tail=0.7), ("hp", 140)), [(0, -10), (0.2, 0), (1.5, -28)])
    return layer((bang, 0), (low, -1), (fire, -4, 10), (wide(gust, 1.4), -5, 20), (flag, -7, 80))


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
