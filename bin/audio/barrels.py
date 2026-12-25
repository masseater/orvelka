from arms import HEAVY, PUFF, RIFLE, WIRE, hiss, launch, pew
from bank import sound
from craft import CLICK, SPLASH
from dsp import eq
from fx import back, bend, decay, layer, swell, take, unit, vol
from hits import GOOD, STOMP, iron
from stock import SR, reach

GLASS = [("f:255651", -5.1), ("f:255654", -3.05), ("f:255650", -4.11)]
SHUTTER = [("f:404844", 1.94), ("f:409093", 2.78), ("f:409094", 3.07)]
CLOTH = [("f:330967", 0.36), ("f:164475", 0.9), ("f:330967", 1.13)]
FLAME = [("f:421589", 6.2), ("f:421589", 9.5)]


def aside(x, pan):
    y = x.copy()
    y[:, 0] *= min(1.0, 1 - pan)
    y[:, 1] *= min(1.0, 1 + pan)
    return y


def ray(i, r, f0, seconds, points, tail):
    crack = eq(take(RIFLE[i % 5], 0.06, tail=0.04), ("hp", 1100), ("high", 6000, 3))
    whistle = vol(hiss(r, points, tail), [(0, -12), (0.003, 0), (0.05, -1), (tail * 0.45, -9), (tail, -40)])
    return layer((crack, -2), (pew(i, r, seconds, f0), 0, 1), (whistle, -4, 2))


@sound(-15, 3, 0.95, glue=1.6, drive=2)
def prism(i, r):
    body = ray(i, r, 860 + 50 * i, 0.14, [(0, 6800), (0.02, 4600), (0.09, 1500), (0.2, 620), (0.36, 340)], 0.36)
    k, semi = GLASS[i]
    bell = decay(eq(take(k, 0.9, semi=semi, tail=0.4), ("hp", 380)), 0.85)
    shine = decay(eq(take(GLASS[(i + 1) % 3][0], 0.6, semi=GLASS[(i + 1) % 3][1] + 7, tail=0.3), ("hp", 900)), 0.5)
    thump = decay(eq(take("f:162258", 0.34, at=0.02, semi=-5 - 0.5 * i), ("lp", 240), ("bell", 78, 4, 1)), 0.26, 0.02)
    air = decay(eq(take("f:189778", 0.75, hit=i % 3, semi=-2), ("hp", 400), ("lp", 7000)), 0.8)
    return layer((body, 0), (bell, -9, 3), (shine, -16, 5), (thump, -1), (air, -13, 6))


@sound(-15.5, 3, 0.7, glue=1.5, drive=2)
def shine(i, r):
    lit = [(0, -10), (0.02, 0), (0.29, -1.5), (0.35, -14), (0.5, -50)]
    k = [2, 1, 4][i]
    head = ray(k, r, 1000 + 60 * i, 0.12, [(0, 7600), (0.02, 5200), (0.09, 2400), (0.2, 1300), (0.36, 700)], 0.36)
    beat = 0.012
    train = [(pew(k + n % 3, r, 0.05, (1500 + 90 * i) * 2 ** (-5 * n * beat / 12)), -1.2 * (n % 2), 1000 * n * beat) for n in range(31)]
    buzz = vol(eq(unit(layer(*train)), ("hp", 420), ("lp", 9000)), lit)
    glass = vol(eq(take("f:256222", 0.6, at=0.3 + 0.5 * i, semi=6), ("hp", 200)), lit)
    torch = vol(eq(take("f:187708", 0.6, at=4.6 + 0.8 * i, semi=7), ("hp", 1400), ("lp", 11000)), lit)
    thump = decay(eq(take("f:162258", 0.34, at=0.02, semi=-4 - 0.5 * i), ("lp", 240), ("bell", 78, 4, 1)), 0.26, 0.02)
    return layer((head, 0), (buzz, -9, 12), (glass, -11, 8), (torch, -18, 6), (thump, 0))


@sound(-15.5, 3, 0.7, glue=1.6, drive=2)
def sight(i, r):
    k, at = SHUTTER[i]
    shutter = eq(take(k, 0.14, at=at, semi=-2, tail=0.06), ("hp", 700))
    body = ray(i + 1, r, 2100 + 140 * i, 0.07, [(0, 10500), (0.01, 7800), (0.05, 3600), (0.14, 1500)], 0.16)
    wire = decay(eq(take(WIRE[i], 0.5, semi=10 + i), ("hp", 2600)), 0.3)
    thump = decay(eq(take("f:162258", 0.22, at=0.02, semi=1 - 0.4 * i), ("lp", 330)), 0.13)
    return layer((shutter, -5), (body, 0, 4), (wire, -12, 5), (thump, -4, 3))


@sound(-11.5, 3, 2.4, glue=1.8, drive=3)
def snipe(i, r):
    k, at = SHUTTER[i]
    crack = eq(take(["g:Tikka/W_24P.wav", "g:Arisaka/E_18P.wav", "g:Tikka/W_29P.wav"][i], 0.12, semi=1, tail=0.07), ("hp", 1300), ("high", 6000, 4))
    shot = take(["g:Arisaka/E_18P.wav", "g:Tikka/W_24P.wav", "g:Marlin 336/I_17P.wav"][i], 2.4, semi=-6 - 0.5 * i, tail=1.0)
    deep = decay(eq(take("f:251759", 1.3, semi=-2 - 0.5 * i), ("lp", 280), ("bell", 52, 5, 1)), 1.0, 0.05)
    beam = ray(i + 1, r, 1250 + 90 * i, 0.12, [(0, 9800), (0.012, 7200), (0.07, 2800), (0.22, 960), (0.4, 480)], 0.4)
    wire = decay(eq(take(WIRE[i], 1.2, semi=3 + i, tail=0.6), ("hp", 1700)), 1.1)
    roll = vol(eq(take("f:187767", 2.4, hit=i % 2, semi=-2 + i, tail=1.2), ("hp", 150), ("lp", 5200)), [(0, -30), (0.07, -12), (0.3, 0), (0.7, -1), (2.4, -20)])
    shutter = eq(take(k, 0.16, at=at, semi=-4, tail=0.08), ("hp", 500))
    return layer((crack, 1), (shot, 0), (deep, 0), (beam, -4, 1), (wire, -15, 8), (roll, -11, 20), (shutter, -14, 380 + 20 * i))


@sound(-15, 3, 0.8, glue=1.6, drive=2)
def pennant(i, r):
    k, at = CLOTH[i]
    snap = vol(eq(take(k, 0.34, at=at, semi=5 + i, tail=0.12), ("hp", 130), ("lp", 7000)), [(0, -6), (0.03, 0), (0.3, -26)])
    body = ray(i + 2, r, 1500 + 110 * i, 0.085, [(0, 8200), (0.012, 6000), (0.05, 2600), (0.12, 1100), (0.24, 640)], 0.24)
    pole = decay(iron(GOOD[(i + 2) % len(GOOD)], 0.5, 4 + i, 0.34), 0.34)
    thump = decay(eq(take(PUFF[i], 0.24, semi=-1), ("lp", 420)), 0.18)
    return layer((snap, 0), (body, -1, 14), (pole, -13, 16), (thump, -3, 12))


@sound(-16, 3, 0.7, glue=1.5, drive=2)
def glint(i, r):
    drop = vol(eq(take(SPLASH[i], 0.4, semi=5 + 2 * i, tail=0.15), ("hp", 420)), [(0, 0), (0.05, -4), (0.36, -30)])
    seed = pew(i + 1, r, 0.16, 1300 + 90 * i, 1.8)
    whistle = vol(hiss(r, [(0, 5200), (0.02, 6400), (0.08, 3000), (0.2, 1200)], 0.24, 3), [(0, -14), (0.01, 0), (0.1, -5), (0.24, -40)])
    thump = decay(eq(take("f:162258", 0.26, at=0.02, semi=2), ("lp", 280)), 0.16)
    return layer((drop, -5), (seed, 0, 2), (whistle, -4, 2), (thump, -4))


@sound(-12.5, 3, 1.7, glue=2, drive=4)
def longgun(i, r):
    shot = take(["g:Mosin Nagant/M_21P.wav", "g:Mosin Nagant/M_26P.wav", "g:1917/B_24P.wav"][i], 1.2, semi=-4 - 0.7 * i, tail=0.7)
    crack = eq(take(RIFLE[(i * 2) % 5], 0.08, semi=1, tail=0.05), ("hp", 1500), ("high", 6000, 3))
    low = decay(eq(take("f:189778", 0.8, hit=i % 3, semi=-4), ("lp", 420), ("bell", 66, 5, 1)), 0.7, 0.04)
    roll = decay(eq(take("f:187767", 1.6, hit=i % 2, semi=3 - i, tail=0.8), ("hp", 260), ("lp", 4600)), 1.7)
    bolt = eq(take(CLICK[i], 0.2, semi=-6, tail=0.08), ("hp", 400), ("lp", 9000))
    latch = eq(take(CLICK[i + 1], 0.16, semi=-3, tail=0.08), ("hp", 500))
    return layer((decay(shot, 1.3), 0), (crack, -3), (low, 0), (roll, -11, 20), (bolt, -14, 330 + 20 * i), (latch, -15, 450 + 24 * i))


@sound(-12.5, 3, 1.5, glue=2, drive=4)
def broadside(i, r):
    def one(k, pan):
        shot = decay(take("f:187767", 1.1, hit=(i + k) % 2, semi=-1.5 - 0.7 * i + 1.4 * k, tail=0.6, skip=0.02), 1.3)
        blast = decay(take(HEAVY[(i + k) % 2], 0.5, semi=-3 + k, tail=0.3), 0.6)
        crack = eq(take(RIFLE[(i + 2 + k) % 5], 0.1, semi=-2, tail=0.06), ("hp", 1200), ("high", 5000, 4))
        return aside(layer((shot, 0), (blast, 0), (crack, -1)), pan)

    low = decay(eq(take("f:189778", 0.8, hit=i % 3, semi=-8), ("lp", 240), ("bell", 55, 5, 1)), 0.8, 0.05)
    slide = eq(take("f:340632", 0.5, semi=-4 + i * 0.5), ("hp", 320), ("lp", 6000))
    roll = decay(eq(take("f:189778", 1.4, hit=(i + 1) % 3, semi=-2, tail=0.8), ("hp", 240), ("lp", 5000)), 1.5)
    return layer((one(0, -0.55), 0), (one(1, 0.55), -1, 27 + 6 * i), (low, -2), (roll, -8, 20), (slide, -14, 190 + 10 * i))


@sound(-12, 3, 1.9, glue=2, drive=4)
def cannon(i, r):
    pawl = decay(eq(take("f:171510", 0.14, at=[4.0, 5.2, 7.0][i], semi=-8, tail=0.06), ("hp", 180), ("lp", 7500)), 0.12)
    drum = decay(iron(GOOD[(i + 1) % len(GOOD)], 0.8, -13 + i, 0.7), 0.7)
    shot = decay(take("f:187767", 1.5, hit=i % 2, semi=-6 - 0.6 * i, tail=0.8, skip=0.02), 1.5)
    snap = eq(take(HEAVY[i % 2], 0.2, semi=-6, tail=0.12), ("hp", 260), ("high", 3500, 4))
    low = decay(eq(take("f:251759", 1.2, semi=-5), ("lp", 320), ("bell", 52, 5, 1)), 1.0, 0.05)
    roll = decay(eq(take("f:189778", 1.7, hit=(i + 1) % 3, semi=-7, tail=0.9), ("hp", 160), ("lp", 3200)), 1.8)
    return layer((pawl, -6), (drum, -8, 8), (shot, 0, 12), (snap, -1, 12), (low, 1, 12), (roll, -9, 40))


@sound(-15, 4, 0.85, glue=1.8, drive=3)
def tubes(i, r):
    shot = decay(take(HEAVY[i % 2], 0.5, semi=3 - 0.7 * i, tail=0.3), 0.6)
    crack = eq(take(RIFLE[(i + 1) % 5], 0.1, semi=2, tail=0.06), ("hp", 1300), ("high", 5000, 3))
    pipe = decay(eq(take("f:434143", 0.4, hit=i % 3, semi=-7 - i, tail=0.2), ("hp", 90)), 0.3)
    push = eq(launch(0.5, 5 - i, 0.4), ("hp", 160), ("lp", 7000))
    low = decay(eq(take("f:162258", 0.26, at=0.02, semi=-1), ("lp", 280)), 0.16)
    roll = decay(eq(take("f:189778", 0.8, hit=i % 3, semi=5), ("hp", 380), ("lp", 7000)), 0.8)
    return layer((shot, 0), (crack, -2), (pipe, -5), (push, -6), (low, -5), (roll, -9, 5))


@sound(-15, 2, 1.2, glue=1.5, drive=1)
def halo(i, r):
    k, semi = GLASS[i]
    rim = swell(decay(eq(take(k, 1.2, semi=semi, tail=0.6), ("hp", 380)), 1.2), 0.05, 1.2)
    over = swell(decay(eq(take(GLASS[i + 1][0], 1.0, semi=GLASS[i + 1][1] - 5, tail=0.5), ("hp", 300)), 0.9), 0.08, 1.2)
    gust = vol(hiss(r, [(0, 900), (0.09, 4200), (0.3, 1500), (0.7, 600)], 0.7, 1.4, "f:398077"), [(0, -10), (0.07, 0), (0.6, -40)])
    push = decay(eq(take("f:189778", 0.7, hit=i, semi=-2), ("lp", 700)), 0.45)
    return layer((rim, -3), (over, -7), (gust, 0), (push, -4))


@sound(-14.5, 3, 0.95, glue=1.8, drive=2)
def gust(i, r):
    k, at = CLOTH[i]
    sweep = vol(eq(take(["f:59995", "f:60003", "f:60004"][i], 0.6, semi=-7 + i, tail=0.2), ("hp", 110)), [(0, -6), (0.06, 0), (0.55, -26)])
    storm = vol(hiss(r, [(0, 380), (0.1, 1900), (0.32, 900), (0.75, 320)], 0.75, 1.2, "f:398077"), [(0, -10), (0.08, 0), (0.3, -5), (0.75, -40)])
    flap = vol(eq(take(k, 0.5, at=at + 0.04, semi=-1 + i, tail=0.2), ("hp", 160), ("lp", 6500)), [(0, -20), (0.08, 0), (0.45, -24)])
    pole = decay(iron(GOOD[i], 0.5, 2 + i, 0.3), 0.3)
    return layer((sweep, 0), (storm, 0), (flap, -5, 10), (pole, -14))


@sound(-15.5, 2, 1.5, glue=1.5, drive=1)
def lantern(i, r):
    k, at = FLAME[i]
    light = vol(eq(take("f:386379", 0.7, semi=-4 + 2 * i, tail=0.3), ("hp", 60), ("lp", 5000)), [(0, 0), (0.6, -20)])
    flame = vol(eq(take(k, 1.3, at=at, semi=-5, tail=0.5), ("hp", 180), ("lp", 7000)), [(0, -8), (0.1, 0), (1.25, -30)])
    bowl = swell(decay(eq(take(GLASS[1 - i][0], 1.4, semi=GLASS[1 - i][1] - 12, tail=0.7), ("hp", 200)), 1.4), 0.12, 1.3)
    drift = vol(hiss(r, [(0, 1600), (0.2, 900), (1.1, 420)], 1.1, 2, "f:398077"), [(0, -8), (0.1, 0), (1.1, -36)])
    return layer((light, 0), (flame, -2, 20), (bowl, -11, 16), (drift, -4, 10))


@sound(-15, 3, 1.1, glue=1.5, drive=1)
def surge(i, r):
    sweep = vol(eq(take(["f:59995", "f:60004", "f:59995"][i], 0.6, semi=[-3, -2, -1][i], tail=0.2), ("hp", 160)), [(0, -6), (0.06, 0), (0.5, -26)])
    sheet = decay(eq(take(["f:316568", "f:316574", "f:316570"][i], 1.0, semi=-3 + i, tail=0.4), ("hp", 90)), 0.9)
    spill = vol(eq(take(["f:417992", "f:404829", "f:417992"][i], 1.0, semi=[-3, -2, 1][i], tail=0.4), ("hp", 160), ("lp", 11000)), [(0, -4), (0.06, 0), (0.9, -28)])
    bow = vol(eq(take("f:376799", 1.0, at=[0.8, 12.0, 6.2][i], semi=-2 - i, tail=0.4), ("hp", 90), ("lp", 9000)), [(0, -14), (0.12, 0), (0.4, -7), (1.0, -34)])
    return layer((sweep, -4), (sheet, 0, 20), (spill, -3, 35), (bow, -9, 25))


@sound(-16, 2, 0.66, glue=1.6, drive=2)
def gather(i, r):
    span = 0.567
    air = vol(hiss(r, [(0, 380), (0.3, 1200), (span, 3900)], span, 0.8, "f:398077"), [(0, -26), (0.3, -9), (span, 0)])
    bronze = swell(back(take(["f:375551", "f:375552"][i], 1.2, semi=-5 - i, tail=0.6))[-int(span * SR):], span, 1.6)
    horn = swell(take(["f:99630", "f:420716"][i], span, at=[1.0, 1.4][i], semi=[-9, reach("ship", "D3") - 3][i], tail=0.004), span, 2.2)
    draw = vol(eq(take("f:386371", span, semi=-9 - i, tail=0.004)[::-1], ("hp", 260), ("lp", 6000)), [(0, -20), (span, 0)])
    return layer((air, 0), (draw, -5), (eq(horn, ("lp", 900)), -11), (bronze, -13))


@sound(-12, 2, 1.9, glue=2, drive=4)
def pulse(i, r):
    crack = eq(take(HEAVY[i], 0.2, semi=-6, tail=0.12), ("hp", 220), ("high", 3500, 3))
    boom = decay(take("f:187767", 1.6, hit=i, semi=-7, tail=0.8, skip=0.02), 1.5)
    low = decay(eq(take("f:251759", 1.4, semi=-7 + i), ("lp", 260), ("bell", 46, 5, 1)), 1.2, 0.06)
    horn = bend(take(["f:99630", "f:420716"][i], 1.6, at=[1.0, 1.4][i], semi=[-6, reach("ship", "D3")][i], tail=0.3), [(0, 1.5), (0.09, 0), (0.7, 0), (1.3, -4)], 1.3)
    horn = vol(eq(horn, ("lp", 3400)), [(0, -10), (0.03, 0), (0.5, -3), (1.3, -34)])
    gong = decay(eq(take("f:375557", 1.7, at=0.05, semi=-8 + i, tail=0.8), ("lp", 4200)), 1.7)
    ring = vol(hiss(r, [(0, 3600), (0.2, 1900), (0.6, 800), (1.1, 300)], 1.1, 1.3, "f:398077"), [(0, -14), (0.03, 0), (0.4, -4), (1.1, -36)])
    foot = decay(take(STOMP[i], 0.5, hit=i, semi=-6, tail=0.25), 0.5)
    return layer((crack, -5), (boom, 0), (low, 1), (horn, 0, 8), (gong, -5), (ring, -3, 6), (foot, -4))
