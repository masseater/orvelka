import numpy as np

from bank import sound
from dsp import eq, rms
from fx import loop, take
from moves import settle


def bed(x):
    return x / 10 ** (rms(x) / 20)


def far(spec, seconds, at, semi, ms, side):
    x = eq(take(spec, seconds, at=at, semi=semi, tail=0.5), ("hp", 90), ("lp", 2600))
    out = np.zeros((int(ms / 1000 * 48000) + len(x), 2), np.float32)
    out[-len(x) :] = bed(x) * np.array([1 - max(0, side), 1 + min(0, side)], np.float32)
    return out


def put(base, *parts):
    y = base.copy()
    for x, g in parts:
        n = min(len(x), len(y))
        y[:n] += x[:n] * 10 ** (g / 20)
    return y


def both(spec, dur, at, semi, cut, seconds, cross=1.4):
    a = loop(eq(take(spec, dur, at=at[0], semi=semi, tail=0.01), *cut), seconds, cross)
    b = loop(eq(take(spec, dur, at=at[1], semi=semi - 0.7, tail=0.01), *cut), seconds, cross)
    return bed(np.stack([a.mean(axis=1), b.mean(axis=1)], axis=1).astype(np.float32))


@sound(0, 1, 9, loop=True)
def air0(i, r):
    wind = both("f:344887", 10.6, (0.2, 8.6), 0, (("hp", 90), ("lp", 7000)), 9)
    gust = both("f:182912", 10.6, (0.3, 4.2), -3, (("hp", 700), ("lp", 8000)), 9)
    whistle = both("f:361414", 10.6, (0.4, 6.2), -3, (("hp", 200), ("lp", 5200)), 9)
    return settle(put(wind, (gust, -12), (whistle, -13)), -27)


@sound(0, 1, 9, loop=True)
def air1(i, r):
    duct = both("f:395881", 10.6, (1.0, 11.5), -4, (("hp", 70), ("lp", 3000)), 9)
    crane = far("f:340633", 6.5, 0.6, -5, 900, 0.45)
    chain = far("f:386213", 1.6, 0.0, -4, 6900, -0.6)
    return settle(put(duct, (crane, -9), (chain, -14)), -28)


@sound(0, 1, 9, loop=True)
def air2(i, r):
    deep = both("f:361414", 10.6, (2.0, 7.0), -11, (("hp", 60), ("lp", 1800)), 9)
    groan = far("f:73257", 7.0, 2.0, -3, 1100, -0.5)
    sea = both("f:424870", 10.6, (0.2, 3.6), -6, (("hp", 80), ("lp", 1300)), 9)
    return settle(put(deep, (sea, -5), (groan, -8)), -27)
