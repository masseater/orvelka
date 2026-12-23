from arms import HEAVY, PUFF, WIRE, launch
from bank import pool, sound
from dsp import eq
from fx import back, bend, coil, decay, even, fade, layer, sweep, swell, take, through, unit, vol
from hits import GOOD, STOMP, blast, iron, pew
from moves import SERVO, WHIP, land, thrust

WINCH = "o:chain-winch-sounds/x/winch.zip/winch/winch - Marker #{}.wav"
CLICK = "o:87-clickety-clips/x/Click_Clips.zip/Click_Clips/click{}.wav"


def horn(spec, seconds, at, semi, shape):
    return vol(take(spec, seconds, at=at, semi=semi, tail=seconds * 0.3), shape)


@sound(-17, 2, 0.7, glue=1.4, drive=1)
def charge(i, r):
    rise = bend(take("f:346108", 0.8, at=0.8 + 0.4 * i, semi=0), [(0, -5), (0.4, 7)], 0.42)
    rise = vol(eq(rise, ("hp", 260), ("lp", 6000)), [(0, -24), (0.3, 0), (0.42, -20)])
    latch = eq(take("f:386196", 0.3, semi=2), ("hp", 200))
    shine = decay(take(WIRE[i], 0.5, semi=7), 0.5)
    return layer((rise, -2), (latch, 0, 330), (shine, -8, 335))


@sound(-9.5, 2, 2.6, glue=1.8, drive=3)
def burst(i, r):
    shape = [(0, -26), (0.1, -3), (0.22, 0), (1.3, -2), (1.9, -14), (2.5, -40)]
    low = horn("f:420716", 2.5, 1.0, -2, shape)
    mid = horn("f:420716", 2.5, 1.3, 5, shape)
    top = horn("f:346108", 2.5, 0.8, 0, shape)
    steam = vol(eq(take("f:140036", 2.4, at=0.2, tail=0.6), ("hp", 500)), [(0, 0), (0.3, -4), (2.3, -34)])
    boom = decay(eq(take("f:189778", 1.6, hit=i, semi=-6, tail=0.6), ("lp", 900)), 1.5)
    bell = decay(take("f:353233", 2.4, semi=0, tail=0.8), 2.4)
    hull = iron(GOOD[i], 1.6, -14, 1.0)
    return layer((low, 0, 40), (mid, -2, 40), (top, -5, 40), (steam, -7), (boom, 1), (bell, -7), (hull, -6))


@sound(-9.5, 2, 2.2, glue=1.8, drive=3)
def finisher(i, r):
    gong = decay(take(["f:375530", "f:375534"][i], 2.2, semi=-4, tail=0.8), 2.4)
    boom = blast(i, r)
    chain = vol(eq(take(WINCH.format(8), 1.0, at=0.3, semi=-3), ("hp", 200)), [(0, 0), (0.9, -24)])
    rise = vol(eq(take("f:349815", 1.0, at=0.5, semi=-3), ("hp", 200)), [(0, -20), (0.55, 0), (0.9, -30)])
    return layer((gong, 0), (boom, -1), (chain, -9, 30), (rise, -7))


@sound(-17, 1, 1.5, glue=1.4, drive=1)
def calm(i, r):
    steam = vol(eq(take("f:140036", 1.5, at=1.5, tail=0.6), ("hp", 300)), [(0, -6), (0.1, 0), (1.4, -34)])
    fall = horn("f:261847", 1.2, 1.0, -5, [(0, -20), (0.1, -3), (0.3, -4), (1.1, -40)])
    return layer((steam, 0), (bend(fall, [(0, 0), (1.0, -5)], 1.0), -3))


@sound(-11, 3, 1.1, glue=1.6, drive=3)
def haul(i, r):
    crank = bend(take(WINCH.format([9, 8, 9][i]), 1.4, at=0.25 + 0.3 * i, semi=0), [(0, -2), (0.42, 9)], 0.46)
    crank = vol(eq(crank, ("hp", 120)), [(0, -4), (0.36, 0), (0.46, -24)])
    rush = vol(eq(take(["f:349815", "f:349817", "f:349815"][i], 0.9, at=[0.72, 0.42, 0.72][i], semi=1 + i), ("hp", 160)), [(0, -20), (0.38, 0), (0.85, -36)])
    lash = eq(take(WHIP[i], 0.3, semi=-5), ("hp", 120))
    snap = decay(take("f:321129", 0.7, semi=7 + i, tail=0.3), 0.5)
    catch = iron(GOOD[(i + 1) % len(GOOD)], 0.7, -5 + i, 0.5)
    kick = decay(eq(take(PUFF[i], 0.4, semi=-3), ("lp", 900)), 0.3)
    return layer((crank, -1), (rush, -2, 10), (lash, -4), (snap, -8), (kick, -1), (catch, -2, 420), (kick, -2, 420))


@sound(-11.5, 3, 1.1, glue=1.8, drive=3)
def snap(i, r):
    crack = decay(take("f:82802", 0.35, semi=-3 + i, floor=-10, tail=0.15), 0.3)
    whip = decay(take(["f:394099", "f:209490", "f:394099"][i], 0.4, semi=-2, tail=0.2), 0.4)
    twang = bend(take("f:321129", 0.9, semi=5 + i, tail=0.3), [(0, 3), (0.15, -4), (0.6, -14)], 0.6)
    twang = vol(twang, [(0, 0), (0.3, -5), (0.6, -40)])
    fall = vol(take(WINCH.format(2), 1.0, at=0.3, semi=-2 + i), [(0, -4), (0.9, -26)])
    bang = decay(eq(take(HEAVY[i % 2], 0.3, semi=-1, tail=0.2), ("hp", 200)), 0.24)
    return layer((crack, 0), (whip, -1), (twang, -3, 6), (fall, -8, 120), (bang, -3))


@sound(-15, 3, 0.95, glue=1.6, drive=2)
def taut(i, r):
    creak = vol(eq(take("f:323558", 0.6, at=[0.5, 1.0, 2.9][i], semi=6), ("hp", 200)), [(0, -20), (0.16, 0), (0.55, -26)])
    twang = decay(take("f:321129", 1.0, semi=2 + 2 * i, tail=0.5), 0.9)
    lock = eq(take("f:386196", 0.3, semi=-2), ("hp", 120))
    return layer((creak, -4), (twang, 0, 110), (lock, -5, 108))


@sound(-12.5, 3, 1.0, glue=1.8, drive=3)
def trip(i, r):
    twang = bend(take("f:321129", 1.0, semi=9 + i, tail=0.4), [(0, 0), (0.05, 5), (0.7, 2)], 0.7)
    slam = decay(take(STOMP[i], 0.6, hit=i % 2, semi=1, tail=0.3), 0.6)
    ring = iron(GOOD[(i + 2) % len(GOOD)], 0.7, -4 + i, 0.4)
    slip = vol(take(WINCH.format(9), 0.5, at=0.4, semi=4), [(0, 0), (0.45, -20)])
    return layer((twang, 0), (slam, -1), (ring, -7), (slip, -9, 30))


@sound(-17, 1, 1.7, glue=0, drive=0)
def ready(i, r):
    return layer((decay(eq(take("f:353232", 1.8, semi=3, tail=0.8), ("hp", 200)), 2.0), 0))


@sound(-15, 3, 1.2, glue=1.3, drive=1)
def splice(i, r):
    bell = decay(eq(take("f:353233", 1.2, semi=[0, 3, 7][i], tail=0.5), ("hp", 200)), 1.4)
    tie = eq(take(["f:386206", "f:386207", "f:386206"][i], 0.3, semi=2), ("hp", 500))
    cloth = eq(take(WHIP[i], 0.25, semi=0), ("hp", 200))
    return layer((bell, -2, 50), (tie, -6), (cloth, -3))


@sound(-14, 2, 1.4, glue=1.6, drive=2)
def spawn(i, r):
    fall = thrust(i, 0.8, [(0, 6), (0.5, -2), (0.8, -6)], [(0, -20), (0.3, 0), (0.6, -4), (0.8, -30)], 100, 7000)
    return layer((fall, -2), (land(i, r), 0, 640), (land(i + 1, r), -6, 700))


@sound(-16, 3, 0.8, glue=1.5, drive=2)
def mode(i, r):
    servo = vol(eq(take(SERVO[i], 0.6, at=0.25, semi=3), ("hp", 200), ("lp", 8000)), [(0, -12), (0.1, 0), (0.45, -20)])
    first = eq(take("f:386182", 0.2, semi=-4 + i), ("hp", 200))
    last = decay(take("f:386196", 0.5, semi=-3 + i), 0.45)
    return layer((first, -3), (servo, -3, 20), (last, 0, 300))


@sound(-16, 2, 0.8, glue=1.5, drive=2)
def tow(i, r):
    chain = take(WINCH.format([3, 5][i]), 0.6, at=0.3, semi=4, tail=0.2)
    last = decay(take("f:386196", 0.5, semi=-1 + i), 0.45)
    return layer((chain, -2), (last, 0, 380))


@sound(-22, 2, 0.4, glue=0, drive=0)
def search(i, r):
    tick = eq(take(CLICK.format([75, 63][i]), 0.12, semi=3), ("hp", 400))
    ping = decay(eq(take("f:383598", 0.35, semi=5 * i - 2, tail=0.2), ("hp", 1200)), 0.25)
    return layer((tick, 0), (ping, -8, 6))


@sound(-20, 2, 0.7, glue=0, drive=0)
def order(i, r):
    a = decay(take("f:206080", 0.3, semi=-3 + 2 * i, tail=0.15), 0.3)
    b = decay(take("f:206080", 0.45, semi=1 + 2 * i, tail=0.25), 0.4)
    return layer((a, 0), (b, 0, 120))


@sound(-20.5, 1, 0.4, glue=0, drive=0)
def warnLock(i, r):
    a = decay(eq(take("f:383598", 0.12, semi=-7, tail=0.06), ("hp", 500)), 0.16)
    b = decay(eq(take("f:383598", 0.2, semi=-12, tail=0.1), ("hp", 400)), 0.2)
    return layer((a, 0), (b, 0, 85))


@sound(-16.5, 1, 0.13, glue=1.5, drive=2)
def warnShot(i, r):
    return layer((decay(eq(take("f:353233", 0.14, semi=9, tail=0.05), ("hp", 500), ("bell", 2300, 5, 1)), 0.22), 0), (eq(take(CLICK.format(75), 0.05), ("hp", 1500)), -8))


@sound(-16.5, 1, 0.17, glue=1.5, drive=1)
def warnMissile(i, r):
    toot = bend(take("f:162802", 0.4, at=1.0), [(0, 7), (0.15, 15)], 0.165)
    return vol(eq(toot, ("hp", 500)), [(0, -14), (0.012, 0), (0.12, 0), (0.165, -24)])


@sound(-17, 1, 0.16, glue=1.5, drive=2)
def warnLaser(i, r):
    return vol(eq(take("f:419086", 0.18, at=1.0, semi=2, tail=0.02), ("hp", 300)), [(0, -10), (0.006, 0), (0.11, 0), (0.16, -26)])


@sound(-15, 1, 0.2, glue=1.6, drive=3)
def warnMelee(i, r):
    growl = bend(take("f:253580", 0.5, at=0.6), [(0, 2), (0.18, 8)], 0.19)
    return vol(eq(growl, ("hp", 120), ("bell", 1200, 5, 0.7)), [(0, -12), (0.01, 0), (0.13, 0), (0.19, -26)])


@sound(-18, 1, 0.2, glue=1.4, drive=1)
def warnMine(i, r):
    a = eq(take("f:13985", 0.08, semi=10, tail=0.04), ("hp", 400))
    return layer((a, 0), (a, 0, 70))


@sound(-16, 1, 0.3, glue=1.4, drive=2)
def warnLine(i, r):
    return vol(eq(take("f:321129", 0.32, semi=14, tail=0.1), ("hp", 200)), [(0, 0), (0.3, -20)])


@sound(-24, 4, 0.18, glue=0, drive=0)
def move(i, r):
    return eq(take(CLICK.format([75, 57, 63, 17][i]), 0.16, semi=-2 + i * 0.5, tail=0.06), ("hp", 180))


@sound(-18, 2, 0.8, glue=1.3, drive=1)
def ok(i, r):
    latch = decay(take("f:386196", 0.5, semi=-4 + i), 0.4)
    ring = decay(eq(take("f:353233", 0.8, semi=5, tail=0.4), ("hp", 300)), 0.7)
    return layer((latch, 0), (ring, -9, 10))


@sound(-20, 2, 0.5, glue=1.3, drive=1)
def leave(i, r):
    return layer((eq(take("f:386403", 0.4, semi=-1 - i, tail=0.2), ("hp", 90), ("lp", 7000)), 0))


@sound(-11, 1, 2.6, glue=1.7, drive=3)
def depart(i, r):
    gate = decay(take("f:214232", 2.0, hit=1, semi=-5, tail=0.8), 2.2)
    blow = horn("f:420716", 2.4, 1.0, 0, [(0, -20), (0.08, 0), (1.0, -2), (1.6, -14), (2.3, -40)])
    chain = vol(take(WINCH.format(8), 1.6, at=0.3, semi=-2), [(0, -2), (1.5, -20)])
    low = decay(eq(take("f:189778", 1.4, hit=0, semi=-7), ("lp", 260)), 1.2)
    return layer((gate, 0), (blow, -4, 60), (chain, -9, 100), (low, 0))


@sound(-13, 2, 1.8, glue=1.3, drive=1)
def count(i, r):
    bell = decay(take("f:353233", 1.8, semi=[-5, 0][i], tail=0.9), 1.8)
    return layer((bell, 0), (decay(take("f:386196", 0.3, semi=-5), 0.3), -7))


@sound(-13, 1, 1.4, glue=1.5, drive=2)
def gauge(i, r):
    toot = horn("f:71778", 1.0, 1.2, 5, [(0, -20), (0.04, 0), (0.22, -2), (0.4, -14), (0.9, -40)])
    bell = decay(take("f:353232", 1.4, semi=5, tail=0.6), 1.4)
    return layer((toot, -2), (bell, 0))


@sound(-14.5, 1, 1.6, glue=1.3, drive=1)
def time(i, r):
    a = decay(take("f:353232", 1.6, semi=-2, tail=0.8), 1.6)
    return layer((a, 0), (iron(GOOD[2], 1.0, -8, 0.6), -9))
