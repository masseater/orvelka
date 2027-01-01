from arms import HEAVY, PUFF, RIFLE, hiss, launch, pew, whoosh
from bank import sound
from craft import crust
from dsp import eq
from fx import back, bend, decay, fade, layer, loop, swell, take, unit, vol
from hits import GOOD, STOMP, debris, iron
from moves import SERVO, blend, drone, settle
from signals import WINCH
from stock import SR

JET = "f:187708"
FLAME = "f:182121"
MESH = "f:189223"
SHACKLE = "f:405043"
CLOTH = "f:280205"
PETROL = "f:376834"
DIESEL = "f:244926"
MATCH = "f:149831"


def prompt(x, ms, head=0.004):
    return fade(x[int(ms * SR / 1000) :], head=head, tail=0.02)


def ignite(i, seconds, semi):
    diesel = vol(eq(take(DIESEL, seconds, at=0.16 + 0.02 * i, semi=semi + 5, tail=0.3 * seconds), ("hp", 60), ("lp", 5000)), [(0, -3), (0.04, 0), (0.3 * seconds, -5), (seconds, -32)])
    match = vol(eq(take(MATCH, seconds, at=0.1, semi=semi, tail=0.3 * seconds), ("hp", 160)), [(0, 0), (0.4 * seconds, -5), (seconds, -30)])
    petrol = vol(eq(take(PETROL, 0.8 * seconds, at=[0.9, 2.76, 4.66][i], semi=semi - 1, tail=0.3 * seconds), ("hp", 90)), [(0, -4), (0.08, 0), (0.7 * seconds, -26)])
    burst = vol(eq(take(FLAME, 0.5, at=[0.33, 0.82, 1.19][i], semi=semi + 1, tail=0.25), ("hp", 70)), [(0, 0), (0.18, -4), (0.5, -28)])
    return layer((diesel, 0), (match, -2), (petrol, -4), (burst, -1))


@sound(-12, 2, 0.84, glue=1.8, drive=3)
def brim(i, r):
    span = 0.72
    rotor = vol(eq(bend(take("f:320474", 1.8, at=0.78 + 0.05 * i, tail=0.004), [(0, -12), (0.5, 4), (span, 9)], span), ("hp", 160), ("lp", 8000)), [(0, -20), (0.4, -4), (span, 0)])
    draw = vol(hiss(r, [(0, 260), (0.4, 1100), (span, 4600)], span, 1.0, FLAME), [(0, -24), (0.4, -7), (span, 0)])
    gong = swell(back(take("f:194432", 1.6, at=0.3, semi=-6 - i, tail=0.8))[-int(span * SR) :], span, 1.8)
    low = swell(eq(take("f:387924", span, at=3 + 2 * i, semi=-4, tail=0.004), ("lp", 360)), span, 2.0)
    return layer((rotor, -2), (draw, -1), (gong, -4), (low, 0))


@sound(-11, 2, 2.2, glue=2, drive=4)
def unleash(i, r):
    crack = eq(take(RIFLE[(i * 2) % 5], 0.1, tail=0.06), ("hp", 700))
    shot = decay(take("f:187767", 1.6, hit=i % 2, semi=-6 - i, tail=0.9, skip=0.02), 1.6)
    slam = decay(take(HEAVY[i % 2], 0.6, semi=-7, tail=0.35), 0.6)
    whoomp = vol(eq(take(FLAME, 0.7, at=[0.33, 1.19][i], semi=-7, tail=0.3), ("hp", 60)), [(0, 0), (0.25, -3), (0.7, -26)])
    jet = vol(eq(take(JET, 2.1, at=4.6 + 0.8 * i, semi=-3, tail=0.8), ("hp", 200)), [(0, -10), (0.08, 0), (0.7, -5), (2.0, -34)])
    arc = vol(eq(take("f:396240", 1.2, at=1.62 + 1.1 * i, semi=-6), ("hp", 200)), [(0, 0), (0.3, -4), (1.2, -40)])
    low = decay(eq(take("f:189778", 1.8, hit=i, semi=-8, tail=0.9), ("lp", 420), ("bell", 62, 5, 1)), 1.5)
    return layer((crack, -5), (shot, 0), (slam, -3), (whoomp, 0, 10), (jet, -2, 20), (arc, -11), (low, 1))


@sound(0, 1, 6, loop=True)
def torrent(i, r):
    jet = drone(JET, 4.6, -4, ("hp", 240), ("lp", 11000))
    flame = drone("f:176724", 0.05, -4, ("hp", 60), ("lp", 5000))
    spit = drone("f:376848", 6, -3, ("hp", 1500), ("lp", 12000))
    low = drone("f:387924", 4, -7, ("lp", 300))
    return settle(blend((jet, 0), (flame, -2), (spit, -9), (low, 0)), -14.5)


@sound(0, 1, 6, loop=True)
def blaze(i, r):
    snap = loop(eq(take("f:418274", 7.6, at=0.3, semi=-6, tail=0.01), ("hp", 380), ("lp", 8000)), 6, 1.0)
    pop = loop(eq(take("f:264312", 7.6, at=4.8, semi=-4, tail=0.01), ("hp", 300), ("lp", 8000)), 6, 1.0)
    bed = drone("f:86342", 6, -4, ("hp", 110), ("lp", 9000))
    lick = drone("f:317832", 0.05, -6, ("hp", 90), ("lp", 5000))
    burn = drone(FLAME, 1.62, -10, ("hp", 90), ("lp", 7000))
    return settle(blend((snap, 3), (pop, 3), (bed, -4), (lick, 0), (burn, -2)), -18)


@sound(-14.5, 3, 1.3, glue=1.8, drive=3)
def boat(i, r):
    wave = vol(eq(take("f:124372", 1.1, at=0.62, semi=1 - i, tail=0.4), ("hp", 80)), [(0, -10), (0.3, 0), (1.1, -24)])
    slip = vol(eq(take(["f:417992", "f:404829", "f:417992"][i], 1.0, semi=-4 + i, tail=0.4), ("hp", 160), ("lp", 9000)), [(0, -10), (0.1, 0), (0.9, -28)])
    keel = decay(eq(take(STOMP[i], 0.4, hit=i % 2, semi=-3 - i, tail=0.2), ("lp", 2400)), 0.34)
    return layer((ignite(i, 1.2, -3 + i), 0), (wave, -3, 60), (slip, -6, 60), (keel, -7))


@sound(-15, 3, 1.05, glue=1.7, drive=2)
def kindle(i, r):
    snap = decay(eq(take("f:418274", 0.5, at=[1.0, 11.0, 14.8][i], semi=-5, tail=0.25), ("hp", 700)), 0.4)
    return layer((ignite((i + 1) % 3, 1.0, -7 + 1.5 * i), 0), (snap, -13, 60))


@sound(-12, 3, 0.95, glue=1.5, drive=2)
def net(i, r):
    swirl = prompt(whoosh(i, 0.5, 1 + i), 60)
    wide = prompt(whoosh(i + 2, 0.7, -4 + i), 80)
    flaps = [(vol(eq(take("f:389170", 0.4, at=0.14, semi=-2 + 0.8 * k + 0.6 * i, tail=0.15), ("hp", 260)), [(0, 0), (0.12, -3), (0.4, -28)]), -6 - 2 * k, 60 + 105 * k) for k in range(4)]
    cloth = vol(eq(take(CLOTH, 0.7, at=[2.5, 4.05, 3.4][i], semi=-1, tail=0.25), ("hp", 220)), [(0, -6), (0.12, 0), (0.65, -28)])
    mesh = vol(eq(take(MESH, 0.7, at=[2.38, 4.0, 5.2][i], semi=-7 + i, tail=0.3), ("hp", 500), ("lp", 7000)), [(0, -14), (0.1, 0), (0.35, -6), (0.7, -32)])
    return layer((swirl, 0), (wide, 0, 40), (cloth, 1, 40), (mesh, -7, 40), *flaps)


@sound(-13, 3, 0.95, glue=1.8, drive=3)
def snare(i, r):
    slap = decay(take(STOMP[i], 0.4, hit=i % 2, semi=-1 + i, tail=0.2), 0.32)
    flap = vol(eq(take("f:389170", 0.4, at=0.15, semi=-3 + i, tail=0.2), ("hp", 90)), [(0, 0), (0.15, -4), (0.4, -28)])
    links = [(eq(take("f:386213", 0.5, semi=-12 + 1.5 * k, tail=0.2), ("hp", 160), ("lp", 5500)), -3 - 2 * k, 14 + 75 * k) for k in range(3)]
    twang = decay(eq(bend(take("f:82801", 1.2, semi=7 + i, tail=0.2), [(0, -5), (0.12, 2), (0.6, 1)], 0.6), ("hp", 120), ("lp", 3600)), 0.5)
    arc = vol(eq(take("f:396240", 0.8, at=1.62 + 1.1 * i, semi=-4), ("hp", 300), ("lp", 9000)), [(0, -8), (0.05, 0), (0.3, -4), (0.8, -36)])
    low = decay(eq(take("f:414848", 0.3, semi=-5), ("lp", 900)), 0.22)
    return layer((slap, 0), (flap, -2), (twang, -5, 18), (arc, -4, 24), (low, -2), *links)


@sound(-14, 3, 1.7, glue=1.5, drive=2)
def star(i, r):
    gong = decay(eq(take("f:194432", 1.7, at=0.27, semi=[-6, -11, -6][i], tail=0.9), ("hp", 60)), 2.2)
    glass = vol(eq(take("f:256222", 1.5, at=[1.0, 4.2, 9.1][i], semi=[-1.07 + 12, 4 - 0.07, 6.93][i], tail=0.7), ("hp", 180)), [(0, -16), (0.12, 0), (0.6, -5), (1.5, -30)])
    dust = vol(eq(take(["f:375626", "f:375627", "f:375626"][i], 1.6, at=[0.7, 1.0, 1.2][i], semi=-3, tail=0.8), ("hp", 1500), ("lp", 11000)), [(0, -6), (0.15, 0), (0.7, -8), (1.6, -34)])
    push = vol(eq(take(JET, 0.9, at=5 + i, semi=-8, tail=0.4), ("lp", 1400)), [(0, -6), (0.07, 0), (0.3, -7), (0.9, -36)])
    pop = eq(launch(0.6, -7 + i, 0.4), ("lp", 1500))
    return layer((gong, 0), (glass, -8), (dust, -8, 10), (push, -3), (pop, 0))


@sound(-14, 2, 1.4, glue=1.8, drive=3)
def anchor(i, r):
    heft = eq(prompt(whoosh(i, 0.8, -9 + i), 130), ("lp", 1600))
    chain = vol(eq(take(MESH, 1.3, at=[4.0, 1.5][i], semi=-10 - i, tail=0.5), ("hp", 110)), [(0, -3), (0.05, 0), (0.7, -3), (1.3, -26)])
    links = vol(eq(take(SHACKLE, 1.3, at=[6.0, 14.0][i], semi=-9 - i, tail=0.5), ("hp", 140), ("lp", 6500)), [(0, -4), (0.08, 0), (0.6, -4), (1.3, -26)])
    drum = vol(eq(take(WINCH.format([7, 3][i]), 1.1, at=[0.28, 0.42][i], semi=-9 + i, tail=0.4), ("hp", 60), ("lp", 1200)), [(0, 0), (0.5, -5), (1.1, -24)])
    foot = decay(take(STOMP[i], 0.5, hit=i, semi=-5, tail=0.25), 0.42)
    return layer((heft, -3), (chain, 1, 12), (links, 0, 26), (drum, -5, 40), (foot, -2))


@sound(-11, 2, 1.9, glue=2, drive=3)
def moor(i, r):
    forge = decay(take("f:146257", 1.1, at=0.0, semi=-6 - 2 * i, tail=0.5), 1.3)
    gate = decay(eq(take("f:214232", 1.6, hit=1, semi=-8 + i, tail=0.8), ("lp", 5200)), 1.6)
    bell = iron(GOOD[(i + 1) % len(GOOD)], 1.5, -15 + i, 1.1)
    slam = decay(take("f:406197", 1.1, semi=-8 - i, tail=0.6), 1.1)
    chain = vol(eq(take("f:386215", 1.2, semi=-7 + i, tail=0.6), ("hp", 250), ("lp", 8000)), [(0, -10), (0.1, 0), (0.4, -5), (1.2, -30)])
    low = decay(eq(take("f:189778", 1.0, hit=i, semi=-9), ("lp", 240), ("bell", 55, 5, 1)), 0.8)
    return layer((forge, 0), (gate, -4), (bell, -3), (slam, 0), (chain, -7, 90), (low, 1), (debris(i, r, 1.2), -13, 60))


@sound(-16, 3, 0.95, glue=1.5, drive=2)
def links(i, r):
    run = vol(eq(take(SHACKLE, 0.95, at=[6.0, 9.0, 7.15][i], semi=[-4, -4, -6][i], tail=0.4), ("hp", 130), ("lp", 5000)), [(0, -3), (0.04, 0), (0.35, -3), (0.95, -28)])
    mesh = vol(eq(take(MESH, 0.9, at=[4.0, 3.1, 4.15][i], semi=[-7, -7, -9][i], tail=0.4), ("hp", 120), ("lp", 5000)), [(0, -3), (0.04, 0), (0.3, -4), (0.9, -30)])
    iron = decay(eq(take(WINCH.format([7, 3, 5][i]), 0.7, at=0.3, semi=-9, tail=0.3), ("hp", 90), ("lp", 1600)), 0.5)
    return layer((run, 2), (mesh, 1, 10), (iron, -8, 30))


@sound(-15, 3, 0.75, glue=1.7, drive=2)
def stick(i, r):
    thunk = decay(take("f:125531", 0.4, hit=[0, 2, 5][i], semi=-6 - i, tail=0.2), 0.3)
    soil = decay(eq(take("f:386007", 0.3, hit=i % 2, semi=-6, tail=0.15), ("lp", 1500)), 0.22)
    head = iron(GOOD[(i + 3) % len(GOOD)], 0.5, -7 - i, 0.14)
    shaft = decay(eq(bend(take("f:82801", 1.0, semi=4 - i, tail=0.2), [(0, 1), (0.5, 0)], 0.65), ("hp", 90), ("lp", 2600)), 0.6)
    return layer((thunk, 0), (soil, 0), (head, -7), (shaft, -4, 6), (debris(i, r, 0.5), -12, 14))


@sound(-13, 4, 0.7, glue=2, drive=4)
def brace(i, r):
    plate = decay(eq(iron(GOOD[(2 * i) % len(GOOD)], 0.6, -14 + i, 0.24), ("lp", 4200)), 0.3)
    forge = decay(eq(take("f:146257", 0.4, at=0.0, semi=-3 - i, tail=0.25), ("hp", 90), ("lp", 6500)), 0.3)
    foot = decay(take(STOMP[i], 0.4, hit=i % 2, semi=-4 + 0.7 * i, tail=0.2), 0.3)
    strain = vol(eq(take(SERVO[i], 0.4, at=0.3, semi=-5 + i, tail=0.1), ("hp", 160), ("lp", 3600)), [(0, -8), (0.05, 0), (0.4, -28)])
    low = decay(eq(take(PUFF[i], 0.3, semi=-6), ("lp", 420)), 0.2)
    return layer((plate, 0), (forge, -4), (foot, 0), (strain, -11, 40), (low, 0))


@sound(-12, 2, 1.1, glue=1.7, drive=3)
def boulder(i, r):
    heft = eq(prompt(whoosh(i, 0.9, -12 + i), 150), ("lp", 1100))
    lift = vol(eq(take("f:340512", 0.5, at=0.2 + 0.2 * i, semi=-9 + i, tail=0.2), ("hp", 90), ("lp", 4000)), [(0, 0), (0.12, -3), (0.45, -28)])
    rip = decay(eq(take(["f:381155", "f:83740"][i], 0.6, at=[4.9, 3.27][i], semi=-9, tail=0.3), ("hp", 70), ("lp", 5000)), 0.5)
    push = eq(launch(0.6, -8 + i, 0.42), ("lp", 1000))
    turn = [(eq(prompt(whoosh(i + k, 0.45, -12 + k), 60), ("lp", 900)), -5 - 3 * k, 280 + 220 * k) for k in range(2)]
    return layer((heft, 0), (lift, -5), (rip, 0), (push, 0), (debris(i, r, 0.8), -6, 10), *turn)


@sound(-12.5, 3, 1.1, glue=1.8, drive=3)
def plunge(i, r):
    slam = decay(take("f:406197", 0.7, semi=-7 - i, tail=0.4), 0.6)
    rock = decay(eq(take(["f:83740", "f:378262", "f:381155"][i], 0.5, at=[3.27, 1.03, 4.9][i], semi=-7, tail=0.25), ("hp", 60)), 0.45)
    sheet = vol(eq(take("f:148317", 0.95, at=0.34, semi=-3 - 1.5 * i, tail=0.35), ("hp", 120)), [(0, -4), (0.2, 0), (0.95, -26)])
    spill = vol(eq(take(["f:417992", "f:404829", "f:417992"][i], 0.9, semi=-6 + i, tail=0.4), ("hp", 140), ("lp", 9000)), [(0, 0), (0.15, -2), (0.9, -30)])
    low = decay(eq(take("f:189778", 0.6, hit=i, semi=-8), ("lp", 230), ("bell", 60, 4, 1)), 0.5)
    return layer((slam, 0), (rock, -1), (sheet, -3, 20), (spill, -4, 12), (low, 0), (crust(i, 0.7, -2), -10, 14))


@sound(-13.5, 3, 1.0, glue=1.7, drive=2)
def fling(i, r):
    clasp = decay(eq(take("f:146257", 0.4, at=0.0, semi=1 + 2 * i, tail=0.2), ("hp", 160)), 0.22)
    hinge = decay(eq(take("f:340636", 0.24, at=0.066, semi=-6 + i, tail=0.1), ("hp", 200), ("lp", 9000)), 0.18)
    plate = iron(GOOD[(2 * i + 1) % len(GOOD)], 0.6, -9 + i, 0.26)
    kick = decay(eq(launch(0.4, -2 + i, 0.2), ("lp", 1300)), 0.2)
    jet = vol(eq(bend(take(JET, 2.1, at=4.6 + 0.8 * i, semi=1, tail=0.02), [(0, -4), (0.16, 7), (0.85, 1)], 0.85), ("hp", 420), ("lp", 12000)), [(0, -18), (0.06, -2), (0.16, 0), (0.4, -7), (0.85, -36)])
    heft = eq(prompt(whoosh(i, 0.8, -4 + i), 90), ("hp", 130))
    wide = eq(prompt(whoosh(i + 2, 0.7, -9 + i), 70), ("hp", 110), ("lp", 1800))
    return layer((clasp, 1), (hinge, 0), (plate, -5), (kick, 0, 8), (jet, 0, 30), (heft, -1, 40), (wide, -3, 40))


@sound(-14.5, 3, 0.8, glue=1.8, drive=3)
def dock(i, r):
    slam = decay(take(STOMP[i], 0.5, hit=i % 2, semi=-3 - i, tail=0.25), 0.36)
    jaw = decay(take("f:386196", 0.5, hit=i % 2, semi=-8 + i, tail=0.25), 0.4)
    plate = iron(GOOD[(2 * i) % len(GOOD)], 0.7, -14 + 1.5 * i, 0.34)
    low = decay(eq(take("f:189778", 0.5, hit=i, semi=-8), ("lp", 220), ("bell", 60, 4, 1)), 0.3)
    bolt = decay(take("f:386196", 0.4, hit=1, semi=-5 + i, tail=0.2), 0.28)
    latch = decay(eq(take(["f:386206", "f:386203", "f:386207"][i], 0.2, semi=-5 + i, tail=0.08), ("hp", 300)), 0.16)
    servo = vol(eq(take(SERVO[i], 0.5, at=0.2 + 0.25 * i, semi=-1 + i, tail=0.2), ("hp", 180), ("lp", 6000)), [(0, -8), (0.06, 0), (0.5, -28)])
    vent = vol(eq(take("f:386371", 0.42, semi=-3 + i, tail=0.2), ("hp", 700), ("lp", 9000)), [(0, -6), (0.05, 0), (0.4, -32)])
    return layer((slam, -2), (jaw, 0), (plate, -8, 2), (low, 0), (bolt, -1, 120), (latch, -4, 128), (servo, -6, 60), (vent, -11, 140))


SPARK = ["f:215842", "f:215847", "f:215843"]


@sound(-12.5, 3, 1.8, glue=1.6, drive=2)
def solenoid(i, r):
    spark = unit(decay(eq(take(SPARK[i], 0.09, semi=3 - i, tail=0.05), ("hp", 1900), ("high", 6000, 4)), 0.06))
    bolt = vol(pew(2 * i, r, 0.27, 760 + 60 * i, 1.5, -3), [(0, 0), (0.16, 0), (0.55, -24)])
    shaft = vol(pew(2 * i + 1, r, 0.2, 400 + 30 * i, 1.4, -7), [(0, 0), (0.14, 0), (0.5, -24)])
    shot = unit(decay(eq(take("f:187767", 1.4, hit=i % 2, semi=-4 - 0.6 * i, tail=0.8, skip=0.02), ("lp", 700)), 1.0))
    low = unit(decay(eq(take("f:251759", 1.2, semi=-4), ("lp", 300), ("bell", 54, 5, 1)), 1.0, 0.05))
    barrel = unit(decay(eq(take(["f:194432", "f:375557", "f:194432"][i], 1.8, at=[0.3, 0.05, 0.3][i], semi=[-3, -2, -5][i], tail=0.8), ("hp", 180), ("lp", 7000)), 1.9))
    roll = unit(decay(eq(take("f:189778", 1.6, hit=(i + 1) % 3, semi=-3, tail=0.9), ("hp", 200), ("lp", 4200)), 1.7))
    ember = unit(vol(eq(take("f:386221", 0.42, at=0.05 + 0.08 * i, semi=4), ("hp", 3000)), [(0, -8), (0.03, 0), (0.4, -30)]))
    pawl = unit(decay(eq(take("f:171510", 0.14, at=[4.0, 5.2, 7.0][i], semi=-8, tail=0.06), ("hp", 180), ("lp", 7500)), 0.12))
    return layer((spark, -5), (bolt, 0, 3), (shaft, -1, 3), (shot, -8, 8), (low, -7, 8), (barrel, -23, 6), (roll, -15, 24), (ember, -22, 30), (pawl, -19, 290 + 20 * i))
