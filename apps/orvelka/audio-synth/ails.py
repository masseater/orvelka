import numpy as np

from bank import sound
from dsp import SR, eq, pan
from fx import decay, layer, take, unit, vol
from hits import GOOD, STOMP, debris, iron
from ruins import ROCK, STONES, spill

ARC = "f:396240"
PLUG = "f:234882"
MAINS = "f:332563"
STRIKES = [(0.775, 4), (2.92, 0), (4.08, 0), (1.585, 3), (3.13, 2), (2.27, 3)]


def snaps(r, bursts, start, span, fall):
    out = []
    for k in range(bursts):
        late = (k + r.uniform(0, 1)) / bursts
        at = start + span * late
        for n in range(int(r.integers(2, 6))):
            x = decay(eq(take(PLUG, 0.12, hit=int(r.integers(0, 24)), semi=r.uniform(-4, 4), tail=0.05), ("hp", 420), ("lp", 11000)), r.uniform(0.05, 0.14))
            out.append((pan(x, r.uniform(-0.6, 0.6)), -fall * late - r.uniform(0, 6) - 1.2 * n, at))
            at += r.uniform(9, 36)
    return out


def ride(x, at, depth):
    arc = np.abs(take(ARC, len(x) / SR, at=at)).max(1)
    k = int(SR * 0.004)
    arc = np.sqrt(np.convolve(arc / arc.max(), np.ones(k) / k, "same").clip(0))
    arc = np.pad(arc, (0, max(0, len(x) - len(arc))), mode="edge")[: len(x)]
    return x * (1 - depth + depth * arc)[:, None]


def mains(at, semi, bed, depth):
    x = eq(take(MAINS, 1.45, at=at, semi=semi, tail=0.2), ("hp", 70), ("lp", 14000))
    return unit(vol(ride(x, bed, depth), [(0, 0), (0.45, -1), (0.95, -4), (1.25, -11), (1.44, -28)]))


@sound(-16, 3, 1.6, glue=1.8, drive=3)
def shock(i, r):
    at, semi, bed, depth, up = [(0.45, 0, 1.55, 0.3, 7), (0.9, -2, 2.9, 0.8, 5), (1.5, 2, 0.75, 0.6, 5)][i]
    arcs = [(unit(decay(eq(take(ARC, 0.5, at=STRIKES[(2 * i + k) % 6][0], semi=STRIKES[(2 * i + k) % 6][1], tail=0.2), ("hp", 200)), 0.45)), up - down, ms * (1 + 0.15 * i)) for k, (down, ms) in enumerate([(0, 0), (3, 260), (6, 560), (10, 900)])]
    return layer((mains(at, semi, bed, depth), 0), (mains(at + 0.02, semi - 12, bed, depth), -3), *arcs, *[(x, g - 9, ms) for x, g, ms in snaps(r, 7, 60, 1250, 8)])


@sound(-12.5, 3, 1.7, glue=2, drive=3)
def pound(i, r):
    slam = decay(take("f:406197", 1.3, semi=-7 - 0.8 * i, tail=0.6), 1.3)
    foot = decay(take(STOMP[(i + 2) % 4], 0.7, hit=i % 2, semi=-6 - 0.6 * i, tail=0.3), 0.7)
    crash = decay(eq(take("f:340495", 0.8, at=[0.79, 1.45, 0.79][i], semi=-7 - 1.5 * i, tail=0.4), ("hp", 60)), 0.8)
    rock = decay(eq(take(ROCK[[1, 2, 0][i]], 0.7, semi=-7 + i, tail=0.3), ("hp", 60)), 0.7)
    hull = iron(GOOD[(i * 3) % len(GOOD)], 1.1, -14 + 1.3 * i, 0.9)
    low = decay(eq(take("f:189778", 0.9, hit=i % 3, semi=-9), ("lp", 230), ("bell", 54, 5, 1)), 0.75)
    grit = vol(eq(take("f:386145", 0.6, semi=-6 + i), ("hp", 350), ("lp", 7000)), [(0, -8), (0.05, 0), (0.6, -32)])
    lumps = spill(r, [(k, None) for k in STONES + ROCK], 9, 90, 1050, -8, rise=5, fall=10, seconds=0.5, t60=0.5, bands=(("hp", 90), ("lp", 8000)))
    return layer((slam, -4), (foot, -1, 3), (crash, -4, 2), (rock, -2, 5), (hull, 0), (low, 2), (grit, -5, 14), (debris(i, r, 1.2), -9, 50), *[(x, g - 3, ms) for x, g, ms in lumps])
