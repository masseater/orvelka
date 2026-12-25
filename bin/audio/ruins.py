from arms import PUFF
from bank import pool, sound
from dsp import eq, pan
from fx import decay, layer, take, vol
from hits import GOOD, STOMP, iron

ROCK = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_rock_breaking_*.ogg")
STONES = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_rock_falling_*.ogg")
SPLIT = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_wood_breaking_*.ogg")
KNOCK = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_wood_hit_*.ogg")
SCRAP = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_metal_falling_*.ogg")
PLATE = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_metal_hit_*.ogg")
SHELL = pool("75-cc0-breaking-falling-hit-sfx/**/bfh1_breaking_*.ogg")

ICE = [("f:342546", at) for at in (0.46, 1.315, 2.485, 3.94, 4.54, 4.835, 5.97)] + [("f:267573", at) for at in (0.558, 5.545, 9.435)]
PLANKS = [(f"f:{n}", None) for n in range(349263, 349274)]
FENCE = [("f:400653", at) for at in (0.37, 1.32, 3.06, 5.83, 6.55, 8.41, 8.82, 9.32, 10.615)] + [("f:368621", 1.13), ("f:368621", 2.46), ("f:386222", 3.0), ("f:386222", 12.04)]
JUNK = [("f:386215", 0.0), ("f:386214", 0.0), ("f:340494", 0.115), ("f:340494", 0.5), ("f:340495", 0.79), ("f:340495", 1.45)] + [(k, None) for k in SCRAP[:2] + [PLATE[k] for k in (1, 3, 4, 5)]]
SNAPS = [("f:145363", 0.262), ("f:145363", 0.473), ("f:145361", 0.39), ("f:403642", 0.044), ("f:403645", 0.03), ("f:257926", 0.25), ("f:403644", 0.13), ("f:403643", 0.24)]
HUSKS = [("f:336617", at) for at in (0.02, 0.55, 1.04, 1.6)] + [("f:249319", at) for at in (0.45, 1.95, 2.9, 4.4)] + [(k, None) for k in STONES[3:9]]
CLINKS = [(f"f:{n}", None) for n in range(214186, 214194)]
CLACKS = [("f:197212", at) for at in (0.287, 0.406, 0.757, 0.896, 1.031, 1.407, 1.949, 2.064, 2.387, 2.658)]


def spill(r, grains, count, start, span, semi, rise=4.0, fall=10.0, seconds=0.7, t60=0.7, spread=0.6, bands=(("hp", 90),)):
    order = r.permutation(len(grains))
    out = []
    for k in range(count):
        late = (k + r.uniform(0, 1)) / count
        spec, at = grains[order[k % len(grains)]]
        x = decay(eq(take(spec, seconds, at=at, semi=semi + rise * late + r.uniform(-1.8, 1.8), tail=0.4 * seconds), *bands), t60)
        out.append((pan(x, r.uniform(-spread, spread)), -fall * late - r.uniform(0, 4), start + span * late**1.5))
    return out


def thuds(i, times, semi, top=900):
    return [(decay(eq(take(STOMP[(i + k) % 4], 0.6, hit=k % 2, semi=semi - 1.3 * k + 0.6 * i, tail=0.3), ("lp", top), ("bell", 62, 4, 1)), 0.5), -2.2 * k, ms) for k, ms in enumerate(times)]


def slump(i, seconds, semi, top):
    return vol(eq(take("f:348032", seconds, at=1.13 + 0.06 * i, semi=semi, tail=0.4 * seconds), ("hp", 40), ("lp", top)), [(0, 0), (0.45 * seconds, -5), (seconds, -28)])


@sound(-12, 2, 3.4, glue=1.8, drive=2)
def saltFall(i, r):
    crack = decay(eq(take("f:267573", 0.9, at=[0.558, 5.545][i], semi=-8, tail=0.4), ("hp", 380), ("lp", 9000)), 0.9)
    stone = decay(eq(take(ROCK[[1, 2][i]], 0.8, semi=-8, tail=0.3), ("hp", 60)), 0.8)
    rubble = vol(eq(take("f:263925", 3.2, at=[2.6, 4.9][i], semi=-6, tail=1.4), ("hp", 150), ("lp", 9000)), [(0, -10), (0.2, 0), (1.2, -3), (3.2, -24)])
    crust = vol(eq(take("f:398768", 2.2, at=[0.0, 0.13][i], semi=-10 - i, tail=1.0), ("hp", 140), ("lp", 7000)), [(0, -6), (0.15, 0), (0.8, -5), (2.2, -28)])
    grains = vol(eq(take("f:382745", 2.6, at=[1.0, 1.7][i], semi=-4, tail=1.2), ("hp", 500), ("lp", 9000)), [(0, -30), (0.6, -4), (1.1, 0), (2.6, -22)])
    lumps = spill(r, [(k, None) for k in STONES + ROCK], 16, 140, 1900, -11, rise=5, fall=8, t60=0.7, bands=(("hp", 60), ("lp", 8000)))
    crystals = spill(r, ICE, 8, 110, 1800, -7, rise=5, fall=12, seconds=0.5, t60=0.45, bands=(("hp", 420), ("lp", 9000)))
    return layer((crack, -3), (stone, 0, 3), (rubble, -2, 50), (crust, -5, 60), (grains, -16, 240), (slump(i, 1.9, -9, 1200), 1, 160), *[(x, g + 1, ms) for x, g, ms in lumps], *[(x, g - 8, ms) for x, g, ms in crystals], *thuds(i, [6, 290, 640, 1060], -6))


@sound(-16.5, 3, 0.6, glue=1.8, drive=2)
def saltChip(i, r):
    crack = decay(eq(take("f:267573", 0.5, at=[0.558, 5.545, 9.435][i], semi=-5 + i, tail=0.2), ("hp", 420)), 0.42)
    stone = decay(eq(take(ROCK[[0, 2, 0][i]], 0.45, semi=-6 + 1.5 * i, tail=0.2), ("hp", 90)), 0.36)
    crust = vol(eq(take("f:398764", 0.55, at=[0.05, 0.3, 0.92][i], semi=-7, tail=0.25), ("hp", 160), ("lp", 9000)), [(0, 0), (0.12, -3), (0.55, -26)])
    low = decay(eq(take(PUFF[i], 0.3, semi=-4), ("lp", 480)), 0.2)
    return layer((crack, 0), (stone, -1, 4), (crust, -5, 14), (low, -3))


@sound(-12, 2, 3.2, glue=1.8, drive=2)
def woodFall(i, r):
    snap = decay(eq(take("f:183453", 0.6, at=[0.06, 0.975][i], semi=-7, tail=0.3), ("hp", 60), ("lp", 9000)), 0.6)
    beam = decay(eq(take("f:386222", 0.8, at=[12.04, 3.0][i], semi=-9, tail=0.3), ("hp", 60)), 0.7)
    creak = vol(eq(take("f:248258", 0.9, at=[0.72, 0.3][i], semi=-7 - i, tail=0.3), ("hp", 130), ("lp", 5000)), [(0, 0), (0.5, -3), (0.9, -20)])
    breaks = spill(r, FENCE + [(k, None) for k in SPLIT], 10, 90, 1000, -9, rise=4, fall=6, seconds=0.6, t60=0.6, bands=(("hp", 80), ("lp", 8000)))
    boards = spill(r, PLANKS, 16, 300, 2100, -7, rise=6, fall=7, seconds=0.9, t60=1.0, bands=(("hp", 55),))
    hall = eq(take("f:104003", 1.6, at=0.25, semi=-7 + i, tail=0.7), ("hp", 90), ("lp", 4000))
    return layer((snap, -1), (beam, 0, 60), (creak, -5, 20), *[(x, g - 3, ms) for x, g, ms in breaks], *[(x, g + 4, ms) for x, g, ms in boards], (hall, -5, 420), *thuds(i, [430, 720, 1120, 1500], -5))


@sound(-16.5, 3, 0.6, glue=1.8, drive=2)
def woodChip(i, r):
    snap = decay(eq(take(["f:183453", "f:351422", "f:183450"][i], 0.4, at=[0.06, 1.66, 1.33][i], semi=-4, tail=0.2), ("hp", 80), ("lp", 9000)), 0.3)
    spec, at = FENCE[[1, 3, 6][i]]
    split = decay(eq(take(spec, 0.45, at=at, semi=-7 + i, tail=0.2), ("hp", 100), ("lp", 9000)), 0.42)
    board = decay(eq(take(PLANKS[[7, 4, 9][i]][0], 0.55, semi=-3 + i, tail=0.2), ("hp", 90)), 0.6)
    return layer((snap, -2), (split, -3, 6), (board, 0, 8))


@sound(-11.5, 2, 3.4, glue=1.8, drive=3)
def ironFall(i, r):
    bang = decay(eq(take("f:340495", 0.8, at=[0.79, 1.45][i], semi=-9, tail=0.4), ("hp", 50)), 0.9)
    slam = decay(take("f:406197", 1.1, semi=-8 + i, tail=0.5), 0.9)
    groan = vol(eq(take("f:73257", 1.5, at=[6.5, 9.09][i], semi=-10 + i, tail=0.6), ("hp", 220), ("lp", 5000)), [(0, -10), (0.2, 0), (0.8, -4), (1.5, -24)])
    wreck = decay(eq(take("f:177959", 2.4, at=0.24, semi=-9 - i, tail=1.0), ("hp", 80), ("lp", 4200)), 2.4)
    drums = spill(r, [("f:340498", None), ("f:340496", None), ("f:340533", None)], 5, 160, 1300, -9, rise=3, fall=7, seconds=0.9, t60=0.8, bands=(("hp", 60), ("lp", 5000)))
    junk = spill(r, JUNK, 18, 120, 2200, -11, rise=6, fall=7, seconds=0.9, t60=0.8, bands=(("hp", 80), ("lp", 9000)))
    bells = [(pan(iron(GOOD[(i + 2 * n) % len(GOOD)], 1.6, -17 + 2.4 * n + i, 1.2), [-0.4, 0.5, -0.1, 0.3, -0.5][n]), -1 - 1.6 * n, 90 + 380 * n) for n in range(5)]
    return layer((bang, 0), (slam, -2), (groan, -9, 60), (wreck, -7), *[(x, g - 2, ms) for x, g, ms in drums], *[(x, g + 1, ms) for x, g, ms in junk], *bells, *thuds(i, [4, 300, 720, 1150], -7))


@sound(-16.5, 3, 0.6, glue=1.8, drive=3)
def ironChip(i, r):
    sheet = decay(eq(take("f:340494", 0.45, at=[0.115, 0.5, 1.17][i], semi=-5 + i, tail=0.2), ("hp", 90)), 0.34)
    plate = decay(eq(take(PLATE[[1, 2, 3][i]], 0.45, semi=-5 + i, tail=0.2), ("hp", 70)), 0.4)
    ring = iron(GOOD[(2 * i + 1) % len(GOOD)], 0.55, -11 + 1.5 * i, 0.34)
    junk = decay(eq(take(["f:386218", "f:386213", "f:386215"][i], 0.45, at=[0.0, 0.04, 0.0][i], semi=-6 + i, tail=0.2), ("hp", 250), ("lp", 9000)), 0.4)
    return layer((sheet, -2), (plate, -2), (ring, 0), (junk, -6, 24))


@sound(-12.5, 2, 3.0, glue=1.8, drive=2)
def boneFall(i, r):
    snap = decay(eq(take("f:257926", 0.7, at=0.25, semi=-11 + i, tail=0.3), ("hp", 90)), 0.6)
    crack = decay(eq(take(["f:403644", "f:403643"][i], 0.6, at=[0.13, 0.24][i], semi=-9, tail=0.3), ("hp", 90)), 0.6)
    grind = vol(eq(take("f:249811", 1.5, at=[0.62, 0.84][i], semi=-9, tail=0.5), ("hp", 120)), [(0, 0), (0.5, -4), (1.4, -26)])
    clack = spill(r, CLACKS, 18, 160, 2100, -9, rise=8, fall=8, seconds=0.4, t60=0.42, bands=(("hp", 70), ("lp", 7000)))
    knock = spill(r, [(k, None) for k in KNOCK], 6, 220, 1300, -9, rise=5, fall=8, seconds=0.5, t60=0.4, bands=(("hp", 60), ("bell", 240, 5, 1.2)))
    splinters = spill(r, SNAPS, 12, 70, 1500, -9, rise=5, fall=10, seconds=0.5, t60=0.45, bands=(("hp", 150),))
    return layer((snap, 0), (crack, -2, 14), (grind, -6, 60), *[(x, g + 2, ms) for x, g, ms in clack], *knock, *[(x, g - 3, ms) for x, g, ms in splinters], *thuds(i, [6, 340, 800], -5))


@sound(-16.5, 3, 0.55, glue=1.8, drive=2)
def boneChip(i, r):
    spec, at = SNAPS[[5, 2, 6][i]]
    snap = decay(eq(take(spec, 0.45, at=at, semi=-8 + i, tail=0.2), ("hp", 100)), 0.36)
    second = decay(eq(take("f:145363", 0.3, at=[0.262, 0.473, 0.262][i], semi=-6 + i, tail=0.15), ("hp", 150)), 0.24)
    spec, at = CLACKS[[0, 3, 7][i]]
    clack = decay(eq(take(spec, 0.4, at=at, semi=-7 + 1.5 * i, tail=0.15), ("hp", 70)), 0.4)
    return layer((snap, 0), (second, -5, 46), (clack, 0, 2))


@sound(-13, 2, 2.8, glue=1.8, drive=2)
def coralFall(i, r):
    burst = decay(eq(take(SHELL[[1, 2][i]], 0.7, semi=-7, tail=0.3), ("hp", 60), ("lp", 8000)), 0.7)
    pot = decay(eq(take("f:172000", 1.0, at=0.598, semi=-13, tail=0.4), ("hp", 140), ("lp", 4500)), 0.8)
    crush = vol(eq(take("f:355052", 1.6, at=[0.14, 0.3][i], semi=-10, tail=0.6), ("hp", 200), ("lp", 7000)), [(0, 0), (0.35, -5), (1.0, -14), (1.6, -30)])
    brittle = vol(eq(take("f:336617", 2.4, at=[0.02, 0.4][i], semi=-9, tail=0.9), ("hp", 160), ("lp", 8000)), [(0, -4), (0.2, 0), (1.0, -5), (2.4, -28)])
    husks = spill(r, HUSKS, 14, 130, 1700, -8, rise=5, fall=9, seconds=0.5, t60=0.45, bands=(("hp", 200), ("lp", 8500)))
    clinks = spill(r, CLINKS, 13, 110, 1900, -14, rise=6, fall=9, seconds=0.4, t60=0.3, bands=(("hp", 160), ("lp", 6000)))
    return layer((burst, 0), (pot, -5, 4), (crush, -4, 10), (brittle, -5, 90), *[(x, g - 1, ms) for x, g, ms in husks], *[(x, g - 6, ms) for x, g, ms in clinks], (slump(i, 1.3, -4, 900), -5, 200), *thuds(i, [4, 310, 690], -3))


@sound(-16.5, 3, 0.55, glue=1.8, drive=2)
def coralChip(i, r):
    snap = decay(eq(take(["f:336615", "f:336619", "f:336621"][i], 0.45, at=[0.07, 0.3, 0.02][i], semi=-9 + i, tail=0.2), ("hp", 140), ("lp", 8500)), 0.4)
    burst = decay(eq(take(SHELL[[2, 1, 0][i]], 0.4, semi=-5 + i, tail=0.2), ("hp", 90), ("lp", 7000)), 0.3)
    husk = decay(eq(take("f:249319", 0.5, at=[0.45, 1.95, 2.9][i], semi=-8 + i, tail=0.2), ("hp", 300), ("lp", 8000)), 0.45)
    clink = decay(eq(take(CLINKS[[2, 4, 7][i]][0], 0.35, semi=-11 + i, tail=0.15), ("hp", 160), ("lp", 7500)), 0.3)
    low = decay(eq(take(PUFF[i], 0.3, semi=-2), ("lp", 520)), 0.18)
    return layer((snap, 0), (burst, -2, 2), (husk, -6, 30), (clink, -5, 4), (low, -4))
