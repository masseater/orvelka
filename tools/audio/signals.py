from arms import HEAVY, PUFF
from bank import sound
from dsp import eq
from fx import bend, carry, decay, layer, take, vol
from hits import GOOD, STOMP, blast, debris, iron
from moves import SERVO, WHIP, land, thrust


def thrum(note, seconds, k=1, semi=0.0):
    x = take(f"s:meatbass/Samples/pizz/{note}_vl3_rr{k}.wav", seconds, semi=semi, tail=seconds * 0.6)
    return eq(x, ("hp", 36), ("bell", 1800, 4, 0.8))

WINCH = "o:chain-winch-sounds/x/winch.zip/winch/winch - Marker #{}.wav"
CLICK = "o:87-clickety-clips/x/Click_Clips.zip/Click_Clips/click{}.wav"
PING = [f"o:31-pings-and-metal-filing-sounds/x/pings_and_scrapes.7z/pings and scrapes/pings and scrapes - Marker #{n}.wav" for n in (18, 18, 28)]


def horn(spec, seconds, at, semi, shape):
    return vol(take(spec, seconds, at=at, semi=semi, tail=seconds * 0.3), shape)


@sound(-17, 2, 0.95, glue=1.4, drive=1)
def charge(i, r):
    motor = bend(take("f:364866", 3.4, at=0.2 + 0.4 * i, tail=0.1), [(0, 6), (0.42, 19)], 0.48)
    motor = vol(eq(motor, ("hp", 420), ("lp", 9000)), [(0, -20), (0.4, 0), (0.48, -26)])
    latch = eq(take("f:386196", 0.4, semi=2), ("hp", 200))
    shine = decay(eq(take("f:255659", 0.6, semi=5, tail=0.4), ("hp", 700)), 0.7)
    return layer((motor, -1), (latch, 0, 400), (shine, -5, 405))


@sound(-9.5, 2, 2.6, glue=1.8, drive=3)
def burst(i, r):
    shape = [(0, -26), (0.1, -3), (0.22, 0), (1.3, -2), (1.9, -14), (2.5, -40)]
    low = horn("f:420716", 2.5, 1.0, -2, shape)
    mid = horn("f:208891", 2.5, 1.4, -4, shape)
    top = horn("f:398415", 2.5, 0.8, -2, shape)
    steam = vol(eq(take("f:140036", 2.4, at=0.2, tail=0.6), ("hp", 500)), [(0, 0), (0.3, -4), (2.3, -34)])
    boom = decay(eq(take("f:189778", 1.6, hit=i, semi=-6, tail=0.6), ("lp", 900)), 1.5)
    bell = decay(take("f:353233", 2.4, semi=0, tail=0.8), 2.4)
    hull = iron(GOOD[i], 1.6, -14, 1.0)
    return layer((low, 0, 40), (mid, -2, 40), (top, -5, 40), (steam, -7), (boom, 1), (bell, -7), (hull, -6))


@sound(-9.5, 2, 3.0, glue=1.6, drive=2)
def finisher(i, r):
    gong = take(["f:375557", "f:375554"][i], 3.0, semi=[2, -3][i], tail=1.6)
    boom = blast(i, r)
    chain = vol(eq(take(WINCH.format(8), 1.0, at=0.3, semi=-3), ("hp", 200)), [(0, 0), (0.9, -24)])
    rise = vol(eq(take("f:88532", 1.3, at=0.3, semi=-3), ("hp", 160)), [(0, -20), (0.5, 0), (1.2, -30)])
    return layer((gong, 2), (boom, -4), (chain, -10, 30), (rise, -8))


@sound(-17, 1, 1.5, glue=1.4, drive=1)
def calm(i, r):
    steam = vol(eq(take("f:140036", 1.5, at=1.5, tail=0.6), ("hp", 300)), [(0, -6), (0.1, 0), (1.4, -34)])
    fall = horn("f:261847", 1.2, 1.0, -5, [(0, -20), (0.1, -3), (0.3, -4), (1.1, -40)])
    return layer((steam, 0), (bend(fall, [(0, 0), (1.0, -5)], 1.0), -3))


@sound(-11, 3, 1.25, glue=1.6, drive=2)
def haul(i, r):
    crank = vol(take("f:386172", 0.75, semi=-2 + 1.5 * i, tail=0.2), [(0, -3), (0.36, 0), (0.7, -12)])
    under = vol(take("f:386172", 0.7, semi=-9 + i, tail=0.2), [(0, -3), (0.36, 0), (0.7, -12)])
    rush = vol(eq(take("f:88532", 0.9, at=0.34, semi=1 + i), ("hp", 160)), [(0, -16), (0.38, 0), (0.85, -36)])
    lash = eq(take(WHIP[i], 0.3, semi=-5), ("hp", 120))
    catch = decay(take("f:406197", 0.8, semi=4 + i, tail=0.4), 0.8)
    ring = iron(GOOD[(i + 1) % len(GOOD)], 0.7, -5 + i, 0.5)
    kick = decay(eq(take(PUFF[i], 0.4, semi=-3), ("lp", 900)), 0.3)
    return layer((crank, 0), (under, -3, 6), (rush, -4, 10), (lash, -6), (kick, -3), (catch, -1, 415), (ring, -4, 420))


@sound(-11.5, 3, 1.1, glue=1.8, drive=3)
def snap(i, r):
    crack = decay(take("f:82802", 0.35, semi=-3 + i, floor=-10, tail=0.15), 0.3)
    whip = decay(take("f:394099", 0.4, semi=[-2, -5, 1][i], tail=0.2), 0.4)
    twang = bend(take("f:321129", 0.9, semi=5 + i, tail=0.3), [(0, 3), (0.15, -4), (0.6, -14)], 0.6)
    twang = vol(twang, [(0, 0), (0.3, -5), (0.6, -40)])
    fall = vol(take(WINCH.format(2), 1.0, at=0.3, semi=-2 + i), [(0, -4), (0.9, -26)])
    bang = decay(eq(take(HEAVY[i % 2], 0.3, semi=-1, tail=0.2), ("hp", 200)), 0.24)
    return layer((crack, 0), (whip, -1), (twang, -3, 6), (fall, -8, 120), (bang, -3))


@sound(-15, 3, 1.2, glue=1.6, drive=2)
def taut(i, r):
    creak = vol(eq(take("f:159645", 0.5, at=[0.68, 4.2, 5.62][i], semi=-4, tail=0.1), ("hp", 110), ("lp", 7000)), [(0, -8), (0.1, 0), (0.45, -16)])
    cable = decay(eq(take(PING[i], 1.0, at=[0.02, 3.68, 0.05][i], semi=-7 + 2 * i, tail=0.5), ("hp", 140)), 1.1)
    string = thrum(["a1", "c2", "eb2"][i], 1.0, i + 1)
    lock = eq(take("f:386196", 0.4, semi=-2), ("hp", 120))
    return layer((creak, 0), (string, 1, 150), (cable, -7, 150), (lock, -2, 148))


@sound(-12.5, 3, 1.1, glue=1.8, drive=2)
def trip(i, r):
    twang = thrum(["eb2", "gb2", "a2"][i], 1.0, i + 1, 2.0)
    slam = decay(take("f:406197", 0.8, semi=1 + i, tail=0.4), 0.8)
    foot = decay(take(STOMP[i], 0.6, hit=i % 2, semi=1, tail=0.3), 0.6)
    ring = iron(GOOD[(i + 2) % len(GOOD)], 0.7, -4 + i, 0.5)
    links = vol(take("f:386213", 0.7, semi=1 + i), [(0, 0), (0.6, -20)])
    return layer((twang, 0), (slam, 0, 6), (foot, -3, 4), (ring, -6, 6), (links, -8, 40))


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


TOOT = [(4.8, 0.115), (5.012, 0.17)]


def toot(i, semi):
    at, seconds = TOOT[i % 2]
    seconds = seconds / 2 ** (semi / 12)
    x = eq(take("f:407394", seconds, at=at, semi=semi, tail=0.03, clean=14), ("hp", 420))
    return vol(x, [(0, -6), (0.012, 0), (seconds, -3)])


@sound(-14, 3, 1.3, glue=1.6, drive=2)
def call(i, r):
    pipe = toot(i + 1, -4 + 2 * i)
    fall = thrust(i, 0.5, [(0, 7), (0.33, 0), (0.5, -4)], [(0, -22), (0.28, 0), (0.5, -28)], 120, 8000)
    return layer((pipe, -2), (fall, -4, 60), (land(i, r), 0, 330), (land(i + 1, r), -7, 385))


@sound(-18, 3, 0.8, glue=1.5, drive=1)
def gone(i, r):
    latch = eq(take("f:386182", 0.2, semi=-2 + i), ("hp", 260))
    rise = thrust(i, 0.75, [(0, -4), (0.4, 3), (0.75, 8)], [(0, -12), (0.12, 0), (0.75, -36)], 160, 8000)
    return layer((latch, -4), (rise, 0, 20))


@sound(-13.5, 3, 1.3, glue=1.9, drive=3)
def wreck(i, r):
    slam = decay(take("f:340566", 1.1, semi=[-4, -1, -7][i], tail=0.5), 0.9)
    plate = decay(eq(take("f:386215", 0.9, semi=-5 + 2 * i, tail=0.4), ("lp", 6000)), 0.8)
    low = decay(eq(take(PUFF[i], 0.3, semi=-6), ("lp", 420)), 0.24)
    links = vol(eq(take("f:386213", 0.8, semi=-2 + i, tail=0.3), ("hp", 400)), [(0, -4), (0.7, -28)])
    return layer((slam, 0), (plate, -4, 40), (low, 0), (links, -10, 90), (debris(i, r, 1.0), -14, 60))


@sound(-13.5, 3, 1.3, glue=1.6, drive=2)
def shatter(i, r):
    pane = decay(take("f:173601", 1.3, at=0, semi=[-3, 0, -5][i], tail=0.6), 1.3)
    crack = decay(take("f:389804", 0.5, semi=[-4, -2, 1][i], tail=0.3), 0.4)
    bits = decay(eq(take(["f:401619", "f:378285", "f:401619"][i], 0.9, hit=[0, 0, 1][i], semi=2 - i, tail=0.4), ("hp", 900)), 0.9)
    knock = decay(eq(take(PUFF[i], 0.2, semi=0), ("lp", 700)), 0.14)
    return layer((pane, 0), (crack, -3), (bits, -6, 30), (knock, -3))


@sound(-17, 1, 1.5, glue=1.3, drive=1)
def join(i, r):
    hull = decay(eq(take("f:386196", 0.5, semi=-5), ("hp", 120)), 0.4)
    bell = decay(eq(take("f:353233", 1.0, semi=7, tail=0.5), ("hp", 300)), 0.9)
    return layer((carry(layer((toot(0, -5), 0), (toot(1, -5), 1, 235)), -8), 0), (bell, -7, 235), (hull, -4, 560))


@sound(-16, 1, 1.8, glue=1.3, drive=1)
def muster(i, r):
    bell = decay(eq(take("f:353233", 1.3, semi=2, tail=0.6), ("hp", 200)), 1.6)
    links = vol(take(WINCH.format(8), 0.6, at=0.3, semi=1, tail=0.15), [(0, -4), (0.55, -8)])
    lock = decay(take("f:386196", 0.6, semi=-3), 0.5)
    return layer((carry(layer((bell, 0), (bell, 1, 190)), -14), 0), (links, -9, 60), (lock, -2, 640))


@sound(-15, 1, 2.0, glue=1.4, drive=2)
def adrift(i, r):
    part = decay(take("f:82802", 0.3, semi=-4, floor=-10, tail=0.12), 0.26)
    string = vol(bend(thrum("eb2", 1.4, 1, 0), [(0, 2), (0.2, -5), (0.8, -12)], 0.95), [(0, 0), (0.45, -4), (0.9, -40)])
    moan = horn("f:261847", 1.3, 1.0, -7, [(0, -24), (0.2, -3), (0.5, -4), (1.3, -40)])
    return layer((carry(part, -9), 0), (string, -1, 6), (carry(bend(moan, [(0, 0), (1.2, -4)], 1.2), -10), -4, 180))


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


@sound(-19, 1, 0.4, glue=0, drive=0)
def warnLock(i, r):
    a = decay(eq(take("f:383598", 0.12, semi=-7, tail=0.06), ("hp", 500)), 0.16)
    b = decay(eq(take("f:383598", 0.2, semi=-12, tail=0.1), ("hp", 400)), 0.2)
    return layer((a, 0), (b, 0, 85))


@sound(-14.5, 1, 0.22, glue=1.5, drive=2)
def warnShot(i, r):
    return layer((decay(eq(take("f:353233", 0.22, semi=9, tail=0.06), ("hp", 500), ("bell", 2300, 5, 1)), 0.4), 0), (eq(take(CLICK.format(75), 0.05), ("hp", 1500)), -8))


@sound(-17, 1, 0.17, glue=1.5, drive=1)
def warnMissile(i, r):
    toot = bend(take("f:162802", 0.6, at=1.0), [(0, 15), (0.15, 24)], 0.165)
    return vol(eq(toot, ("hp", 1100)), [(0, -14), (0.012, 0), (0.12, 0), (0.165, -24)])


@sound(-17, 1, 0.16, glue=1.5, drive=2)
def warnLaser(i, r):
    return vol(eq(take("f:407637", 0.18, at=14.2, semi=-1, tail=0.02), ("hp", 380), ("bell", 2600, 4, 0.7)), [(0, -10), (0.006, 0), (0.11, 0), (0.16, -26)])


@sound(-14.5, 1, 0.2, glue=1.6, drive=4)
def warnMelee(i, r):
    body = bend(take("f:371833", 0.4, at=0.18), [(0, -6), (0.03, -2), (0.2, -2)], 0.2)
    edge = bend(take("f:331540", 0.4, at=11.4), [(0, -8.2), (0.03, -4.2), (0.2, -4.2)], 0.2)
    honk = layer((eq(body, ("hp", 200)), 0), (eq(edge, ("hp", 1500)), -2))
    return vol(honk, [(0, -10), (0.008, 0), (0.15, 0), (0.2, -28)])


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


@sound(-19, 1, 0.4, glue=1.3, drive=1)
def no(i, r):
    knock = lambda semi: decay(eq(take("f:388553", 0.25, semi=semi, tail=0.12), ("hp", 110), ("lp", 2600)), 0.17)
    bolt = decay(eq(take("f:386206", 0.1, semi=-5), ("hp", 300), ("lp", 6000)), 0.1)
    return layer((knock(-1), 0), (bolt, -7), (knock(-5), 0, 100), (bolt, -10, 100))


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


@sound(-13, 2, 1.9, glue=1.5, drive=2)
def gauge(i, r):
    toot = horn("f:71778", 1.0, 1.2, 5, [(0, -20), (0.04, 0), (0.22, -2), (0.4, -14), (0.9, -40)])
    bell = lambda semi: decay(take("f:353232", 1.7, semi=semi, tail=0.7), 1.6)
    if not i:
        return layer((toot, -2), (bell(5), 0))
    rise = horn("f:71778", 1.3, 1.2, 9, [(0, -20), (0.04, 0), (0.5, -1), (0.8, -14), (1.2, -40)])
    return layer((toot, -4), (bell(5), -2), (rise, -1, 170), (bell(10), 0, 170), (iron(GOOD[2], 0.9, -5, 0.7), -8, 172))


@sound(-14.5, 1, 1.6, glue=1.3, drive=1)
def time(i, r):
    a = decay(take("f:353232", 1.6, semi=-2, tail=0.8), 1.6)
    return layer((a, 0), (iron(GOOD[2], 1.0, -8, 0.6), -9))
