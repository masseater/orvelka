import numpy as np

import studio
from arms import PUFF
from bank import sound
from dsp import eq
from fx import bend, carry, decay, layer, take, vol
from hits import GOOD, blast, debris, iron
from moves import SERVO, land, thrust
from stock import SR, hz, number, reach


def thrum(note, seconds, k=1, semi=0.0):
    x = take(f"s:meatbass/Samples/pizz/{note}_vl3_rr{k}.wav", seconds, semi=semi, tail=seconds * 0.6)
    return eq(x, ("hp", 36), ("bell", 1800, 4, 0.8))

WINCH = "o:chain-winch-sounds/x/winch.zip/winch/winch - Marker #{}.wav"
CLICK = "o:87-clickety-clips/x/Click_Clips.zip/Click_Clips/click{}.wav"


def horn(spec, seconds, at, semi, shape):
    return vol(take(spec, seconds, at=at, semi=semi, tail=seconds * 0.3), shape)


TOOT = {"low": (4.752, 741.0, 0.13), "high": (4.952, 834.0, 0.18)}


def toot(blow, note):
    at, hertz, span = TOOT[blow]
    ratio = hz(number(note)) / hertz
    seconds = span / ratio
    x = eq(take("f:407394", seconds, at=at, semi=float(12 * np.log2(ratio)), tail=0.012, clean=14), ("hp", 420))
    return vol(x, [(0, -8), (0.008, 0), (seconds * 0.8, 0), (seconds, -20)])


def bugle(notes, seconds, key):
    x = studio.brass([("tpt", [dict(at=0.05, dur=0.16, note=number(n), mods="!", bend=0) for n in notes], 2, 0.98, 0.1)], 0.8, key)
    x = x[int(0.035 * SR) :][: int(seconds * SR)] / abs(x).max()
    return vol(x, [(0, 0), (seconds * 0.7, -1), (seconds, -28)])


@sound(-18, 2, 0.95, glue=1.4, drive=1)
def charge(i, r):
    motor = bend(take("f:364866", 3.4, at=0.2 + 0.4 * i, tail=0.1), [(0, 6), (0.42, 19)], 0.48)
    motor = vol(eq(motor, ("hp", 420), ("lp", 9000)), [(0, -20), (0.4, 0), (0.48, -26)])
    latch = eq(take("f:386196", 0.4, semi=2), ("hp", 200))
    shine = decay(eq(take("f:255659", 0.6, semi=reach("glass", ["A6", "D6"][i]), tail=0.4), ("hp", 700)), 0.7)
    return layer((motor, -9), (latch, 0, 400), (shine, -5, 405))


@sound(-9.5, 2, 3.0, glue=1.6, drive=2)
def finisher(i, r):
    gong = take(["f:375557", "f:375554"][i], 3.0, semi=[2, -3][i], tail=1.6)
    boom = blast(i, r)
    chain = vol(eq(take(WINCH.format(8), 1.0, at=0.3, semi=-3), ("hp", 200)), [(0, 0), (0.9, -24)])
    rise = vol(eq(take("f:88532", 1.3, at=0.3, semi=-3), ("hp", 160)), [(0, -20), (0.5, 0), (1.2, -30)])
    return layer((gong, 2), (boom, -4), (chain, -10, 30), (rise, -8))


@sound(-18, 4, 0.7, glue=1.4, drive=1)
def sever(i, r):
    cord = decay(eq(take(["f:394185", "f:394178", "f:394185", "f:394180"][i], 0.4, semi=[1, 2, 3, 4][i], tail=0.2), ("hp", 110)), 0.4)
    gut = decay(thrum("a1", 0.5, 1 + i % 4, 5), 0.32)
    slip = vol(eq(take("f:394181", 0.4, semi=2 - i % 2), ("hp", 900)), [(0, -12), (0.06, 0), (0.3, -28)])
    chime = decay(eq(take("f:245858", 0.6, semi=0.3, tail=0.4), ("hp", 700)), 0.5)
    return layer((cord, 0), (gut, -3), (slip, -5, 15), (chime, -15, 25))


@sound(-17, 1, 1.5, glue=1.4, drive=1)
def calm(i, r):
    steam = vol(eq(take("f:140036", 1.5, at=1.5, tail=0.6), ("hp", 300)), [(0, -6), (0.1, 0), (1.4, -34)])
    fall = horn("f:261847", 1.2, 1.0, reach("buoy", "A3"), [(0, -20), (0.1, -3), (0.3, -4), (1.1, -40)])
    return layer((steam, 0), (bend(fall, [(0, 0), (1.0, -5)], 1.0), -7))


@sound(-17, 2, 1.4, glue=1.6, drive=2)
def spawn(i, r):
    fall = thrust(i, 0.8, [(0, 6), (0.5, -2), (0.8, -6)], [(0, -20), (0.3, 0), (0.6, -4), (0.8, -30)], 100, 7000)
    return layer((fall, -6), (land(i, r), 0, 640), (land(i + 1, r), -14, 700))


@sound(-15, 3, 1.3, glue=1.6, drive=1)
def call(i, r):
    fall = thrust(i, 0.5, [(0, 7), (0.33, 0), (0.5, -4)], [(0, -22), (0.28, 0), (0.5, -28)], 120, 8000)
    return layer((toot("low", "A5"), 0), (toot("high", "D6"), 0, 120), (fall, -11, 60), (land(i, r), -7, 330), (land(i + 1, r), -14, 385))


@sound(-18, 3, 0.8, glue=1.5, drive=1)
def gone(i, r):
    latch = eq(take("f:386182", 0.2, semi=-2 + i), ("hp", 260))
    rise = thrust(i, 0.75, [(0, -4), (0.4, 3), (0.75, 8)], [(0, -12), (0.12, 0), (0.75, -36)], 160, 8000)
    return layer((latch, -7), (rise, 0, 20))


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
    bell = decay(eq(take("f:353233", 1.0, semi=reach("bell", "F7"), tail=0.5), ("hp", 300)), 0.9)
    return layer((carry(layer((toot("low", "D5"), 0), (toot("high", "A5"), 1, 235)), -8), 0), (bell, -7, 235), (hull, -4, 560))


@sound(-16, 1, 1.8, glue=1.3, drive=1)
def muster(i, r):
    bell = decay(eq(take("f:353233", 1.3, semi=reach("bell", "C7"), tail=0.6), ("hp", 200)), 1.6)
    links = vol(take(WINCH.format(8), 0.6, at=0.3, semi=1, tail=0.15), [(0, -4), (0.55, -8)])
    lock = decay(take("f:386196", 0.6, semi=-3), 0.5)
    return layer((carry(layer((bell, 0), (bell, 1, 190)), -14), 0), (links, -9, 60), (lock, -2, 640))


@sound(-15, 1, 2.0, glue=1.4, drive=2)
def adrift(i, r):
    part = decay(take("f:82802", 0.3, semi=-4, floor=-10, tail=0.12), 0.26)
    string = vol(bend(thrum("eb2", 1.4, 1, 0), [(0, 2), (0.2, -5), (0.8, -12)], 0.95), [(0, 0), (0.45, -4), (0.9, -40)])
    moan = horn("f:261847", 1.3, 1.0, reach("buoy", "F3"), [(0, -24), (0.2, -3), (0.5, -4), (1.3, -40)])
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


@sound(-19, 2, 0.4, glue=0, drive=0)
def search(i, r):
    tick = eq(take(CLICK.format([75, 63][i]), 0.12, semi=3), ("hp", 400))
    ping = decay(eq(take("f:383598", 0.35, semi=reach("ping", ["D8", "F8"][i]), tail=0.2), ("hp", 1200)), 0.25)
    return layer((tick, 0), (ping, -8, 6))


@sound(-20, 2, 0.7, glue=0, drive=0)
def order(i, r):
    a = decay(take("f:206080", 0.3, semi=-3 + 2 * i, tail=0.15), 0.3)
    b = decay(take("f:206080", 0.45, semi=1 + 2 * i, tail=0.25), 0.4)
    return layer((a, 0), (b, 0, 120))


@sound(-19, 1, 0.4, glue=0, drive=0)
def warnLock(i, r):
    a = decay(eq(take("f:383598", 0.12, semi=reach("ping", "G7"), tail=0.06), ("hp", 500)), 0.16)
    b = decay(eq(take("f:383598", 0.2, semi=reach("ping", "D7"), tail=0.1), ("hp", 400)), 0.2)
    return layer((a, 0), (b, 0, 85))


@sound(-18.5, 1, 0.22, glue=1.5, drive=1)
def warnShot(i, r):
    return decay(take("v:Percussion/Glock/glock_medium_C6.wav", 0.22, semi=reach("glock", "D7"), tail=0.06), 0.4)


@sound(-19.5, 1, 0.17, glue=1.5, drive=1)
def warnMissile(i, r):
    return layer((toot("high", "D7"), 0), (toot("high", "D6"), -6))


@sound(-15, 1, 0.17, glue=1.5, drive=1)
def warnLaser(i, r):
    x = take("v:Brass/Trumpet/straightM-sus/Sum_SHTrumpet_straightM-sus_D3_v3_rr1.wav", 0.17, lead=-0.03, tail=0.02)
    return vol(x, [(0, -8), (0.01, 0), (0.12, -1), (0.17, -26)])


@sound(-14, 1, 0.22, glue=1.5, drive=1)
def warnMelee(i, r):
    return bugle(["A4", "D5"], 0.22, "melee")


@sound(-14.3, 1, 0.2, glue=1.4, drive=1)
def warnMine(i, r):
    a = decay(take("v:Percussion/Xylo/Xylo_Medium_C6_ff_01_far.wav", 0.1, semi=reach("xylo", "D7"), tail=0.04), 0.15)
    return layer((a, 0), (a, 0, 70))


@sound(-24, 4, 0.18, glue=0, drive=0)
def move(i, r):
    return eq(take(CLICK.format([75, 57, 63, 17][i]), 0.16, semi=-2 + i * 0.5, tail=0.06), ("hp", 180))


@sound(-18, 2, 0.8, glue=1.3, drive=1)
def ok(i, r):
    latch = decay(take("f:386196", 0.5, semi=-4 + i), 0.4)
    ring = decay(eq(take("f:353233", 0.8, semi=reach("bell", ["C7", "F7"][i]), tail=0.4), ("hp", 300)), 0.7)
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
    blow = horn("f:420716", 2.4, 1.0, reach("ship", "D3"), [(0, -20), (0.08, 0), (1.0, -2), (1.6, -14), (2.3, -40)])
    chain = vol(take(WINCH.format(8), 1.6, at=0.3, semi=-2), [(0, -2), (1.5, -20)])
    low = decay(eq(take("f:189778", 1.4, hit=0, semi=-7), ("lp", 260)), 1.2)
    return layer((gate, 0), (blow, -4, 60), (chain, -9, 100), (low, 0))


@sound(-13, 2, 1.8, glue=1.3, drive=1)
def count(i, r):
    bell = decay(take("f:353233", 1.8, semi=reach("bell", ["F6", "C7"][i]), tail=0.9), 1.8)
    return layer((bell, 0), (decay(take("f:386196", 0.3, semi=-5), 0.3), -7))


@sound(-13, 2, 1.9, glue=1.5, drive=2)
def gauge(i, r):
    toot = horn("f:71778", 1.0, 1.2, reach("steam", "A4"), [(0, -20), (0.04, 0), (0.22, -2), (0.4, -14), (0.9, -40)])
    bell = lambda note: decay(take("f:353232", 1.7, semi=reach("bell", note), tail=0.7), 1.6)
    if not i:
        return layer((toot, -2), (bell("C7"), 0))
    rise = horn("f:71778", 1.3, 1.2, reach("steam", "D5"), [(0, -20), (0.04, 0), (0.5, -1), (0.8, -14), (1.2, -40)])
    return layer((toot, -4), (bell("C7"), -2), (rise, -1, 170), (bell("F7"), 0, 170), (iron(GOOD[2], 0.9, -5, 0.7), -8, 172))


@sound(-14.5, 1, 1.6, glue=1.3, drive=1)
def time(i, r):
    a = decay(take("f:353232", 1.6, semi=reach("bell", "F6"), tail=0.8), 1.6)
    return layer((a, 0), (iron(GOOD[2], 1.0, -8, 0.6), -9))
