
from bank import sound
from dsp import eq
from fx import bend, coil, decay, even, layer, sweep, take, unit, vol
from stock import reach

RIFLE = ["g:Tikka/W_29P.wav", "g:AR-15/D_32P.wav", "g:Mosin Nagant/M_21P.wav", "g:SKS/U_14P.wav", "g:1917/B_24P.wav"]
HEAVY = ["g:Nova/O_21P.wav", "g:Mossberg/N_30P.wav"]
WIRE = ["f:386102", "f:386105", "f:386103", "f:386100", "f:386106"]
PUFF = ["f:386163", "f:386162", "f:386164", "f:386165"]
AIR = [("f:72189", 0), ("f:75544", 0), ("f:254871", 0), ("f:75540", 0), ("f:254866", 4)]
ROD = ["f:352719", "f:421094", "f:367182", "f:389590"]


def pew(i, r, seconds, f0, power=1.5, semi=0.0):
    crack = eq(take(RIFLE[i % 5], 0.06, tail=0.04), ("hp", 1100), ("high", 6000, 3))
    seed = even(layer((take(WIRE[i % 5], 0.05, semi=semi + r.uniform(-1, 1), tail=0.03),), (crack, -4)), lo=180, hi=13000)
    return unit(eq(coil(seed, seconds, f0, power), ("hp", 240), ("bell", 420, -3, 1.2)))


def hiss(r, points, seconds, q=5, spec="f:386384"):
    jet = even(take(spec, max(0.3, seconds), semi=r.uniform(-2, 2), tail=0.05), 1, 0.7)
    return unit(sweep(jet, points, q, twice=True))


def whoosh(k, seconds, semi):
    spec, hit = AIR[k % len(AIR)]
    air = take(spec, seconds, hit=hit, semi=semi, tail=seconds / 3, lead=seconds / 6)
    body = take(ROD[k % len(ROD)], seconds, semi=semi - 2, tail=seconds / 3, lead=seconds / 5)
    return layer((eq(air, ("hp", 150)), 0), (eq(body, ("hp", 55)), -3))


def launch(seconds, semi, t60=0.45):
    return decay(take("f:162361", seconds, at=0.02, semi=semi), t60)


@sound(-15, 5, 0.75, glue=1.6, drive=3)
def beam(i, r):
    crack = eq(take(RIFLE[i % 5], 0.06, tail=0.04), ("hp", 1100), ("high", 6000, 3))
    whistle = hiss(r, [(0, 7500), (0.012, 5200), (0.06, 1900), (0.13, 760), (0.3, 420)], 0.3)
    whistle = vol(whistle, [(0, -12), (0.003, 0), (0.05, -1), (0.12, -9), (0.2, -40)])
    thump = decay(eq(take("f:162258", 0.3, at=0.02, semi=-3 - 0.4 * i), ("lp", 260), ("bell", 90, 4, 1)), 0.2, 0.02)
    air = decay(eq(take("f:189778", 0.75, hit=i % 3), ("hp", 500), ("lp", 8000)), 0.9)
    lock = eq(take("f:386182", 0.12, semi=-3), ("hp", 700))
    return layer((crack, -1), (pew(i, r, 0.105, 1150 + 60 * i), 0, 1), (whistle, -4, 2), (thump, -3), (air, -16, 6), (lock, -19, 125 + 9 * i))


@sound(-12.5, 3, 1.7, glue=1.8, drive=4)
def lance(i, r):
    crack = eq(take(RIFLE[(i * 2) % 5], 0.09, tail=0.05), ("hp", 800), ("high", 5000, 3))
    low = unit(bend(pew(i + 1, r, 0.2, 760, 1.35, -5), [(0, 0), (0.25, -3)]))
    whistle = hiss(r, [(0, 9000), (0.02, 6000), (0.1, 2100), (0.24, 640), (0.45, 240)], 0.45, 4)
    whistle = vol(whistle, [(0, -9), (0.004, 0), (0.12, -1), (0.28, -8), (0.45, -40)])
    boom = decay(eq(take("f:189778", 1.4, hit=(i + 1) % 3, semi=-3), ("lp", 700), ("bell", 75, 5, 0.9)), 1.3, 0.05)
    roll = decay(eq(take("f:187767", 1.6, hit=0, semi=-2 + i), ("hp", 180), ("lp", 4200)), 1.6)
    hull = decay(eq(take("f:146257", 1.2, semi=-9 + i), ("hp", 200), ("lp", 5000)), 1.4)
    return layer((crack, -2), (pew(i, r, 0.17, 1000), 0, 1), (low, -2, 3), (whistle, -3, 2), (boom, 1), (roll, -10, 14), (hull, -17, 10))


@sound(-13.5, 5, 0.9, glue=2, drive=4)
def shell(i, r):
    shot = take(HEAVY[i % 2], 0.35, semi=-2 - r.uniform(0, 1.5), tail=0.2)
    snap = eq(take(RIFLE[(i + 1) % 5], 0.12, semi=-3, tail=0.08), ("hp", 500))
    low = decay(eq(take("f:162258", 0.35, at=0.02, semi=-6), ("lp", 300), ("bell", 80, 5, 1)), 0.32, 0.03)
    roll = decay(eq(take("f:189778", 0.9, hit=i % 3, semi=2), ("hp", 250), ("lp", 5200)), 0.9)
    bolt = eq(take(["f:386203", "f:386204", "f:386206", "f:386207", "f:386203"][i], 0.16, semi=-5), ("hp", 500), ("lp", 9000))
    return layer((shot, 0), (snap, -3), (low, 0), (roll, -11, 5), (bolt, -17, 210 + 12 * i))


@sound(-12.5, 4, 1.4, glue=2, drive=4)
def bolt(i, r):
    shot = decay(take("f:187767", 1.1, hit=i % 2, semi=-0.5 - 0.7 * i, tail=0.6, skip=0.02), 1.2)
    blast = decay(take(HEAVY[i % 2], 0.5, semi=-2 - 0.5 * i, tail=0.3), 0.55)
    crack = eq(take(RIFLE[(i + 2) % 5], 0.1, semi=-1, tail=0.06), ("hp", 1200), ("high", 5000, 4))
    low = decay(eq(take("f:189778", 0.6, hit=i % 3, semi=-6), ("lp", 260), ("bell", 62, 5, 1)), 0.5, 0.05)
    roll = decay(eq(take("f:189778", 1.1, hit=(i + 1) % 3, semi=-1, tail=0.6), ("hp", 260), ("lp", 5200)), 1.2)
    slide = eq(take("f:340632", 0.5, semi=-2 + i * 0.5), ("hp", 350), ("lp", 6000))
    return layer((shot, 0), (blast, 0), (crack, -1), (low, -3), (roll, -9, 10), (slide, -15, 170 + 10 * i))


@sound(-15, 3, 0.95, drive=3)
def lob(i, r):
    pop = eq(launch(0.7, 1 + 0.9 * i, 0.5), ("hp", 320), ("lp", 7000))
    shot = decay(take("f:187767", 0.9, hit=i % 2, semi=1.5 - i, tail=0.5, skip=0.02), 0.8)
    cork = decay(eq(take("f:434143", 0.4, hit=i, semi=-13 - i, tail=0.2), ("hp", 70)), 0.34)
    low = decay(eq(take("f:189778", 0.5, hit=i, semi=-5), ("lp", 300)), 0.4)
    air = vol(eq(take("f:349817", 0.8, at=0.35, semi=-5), ("hp", 300), ("lp", 5000)), [(0, -30), (0.2, -8), (0.5, -2), (0.8, -30)])
    return layer((shot, 0), (pop, -6), (cork, -6), (low, -5), (air, -19, 110))


@sound(-13.5, 2, 1.6, drive=4)
def wave(i, r):
    horn = take(["f:420716", "f:261847"][i], 1.4, at=[1.0, 0.9][i], semi=reach(["ship", "buoy"][i], ["D3", "D4"][i]), tail=0.4)
    horn = vol(horn, [(0, -16), (0.05, -1), (0.12, 0), (0.75, -1), (1.05, -12), (1.4, -40)])
    push = decay(eq(take("f:189778", 1.0, hit=i, semi=-5), ("lp", 900)), 0.7)
    gust = vol(hiss(r, [(0, 900), (0.1, 2600), (0.7, 500)], 0.8, 1.2, "f:398077"), [(0, -6), (0.1, 0), (0.7, -40)])
    return layer((horn, 0), (push, -9), (gust, -9))


@sound(-17, 2, 1.8, glue=1.4, drive=0)
def fog(i, r):
    jet = take(["f:398077", "f:90143"][i], 1.7, at=[1.2, 0.0][i], tail=0.6)
    jet = vol(eq(jet, ("hp", 180), ("lp", 7500)), [(0, -14), (0.06, 0), (0.5, -4), (1.7, -34)])
    bed = vol(eq(take("f:386384", 1.4, semi=-9, tail=0.6), ("hp", 140), ("lp", 3200)), [(0, -10), (0.1, 0), (1.4, -34)])
    valve = decay(eq(take("f:386371", 0.4, semi=-6), ("hp", 180), ("lp", 5000)), 0.3)
    puff = decay(eq(take(PUFF[i], 0.4, semi=-7), ("lp", 500)), 0.5)
    return layer((jet, 0), (bed, -3), (valve, -6), (puff, -3))


@sound(-17.5, 5, 0.5, drive=2)
def needle(i, r):
    tick = eq(take(["f:386330", "f:386331", "f:386332", "f:386331", "f:386332"][i], 0.09, semi=3 + 0.5 * i, tail=0.05), ("hp", 700))
    ping = decay(eq(take(WIRE[i], 0.5, semi=9 + r.uniform(-1, 1)), ("hp", 2200)), 0.3)
    dart = vol(eq(take(["f:60004", "f:60005", "f:60003", "f:60004", "f:60005"][i], 0.22, semi=6), ("hp", 1200)), [(0, -6), (0.05, 0), (0.2, -34)])
    low = decay(eq(take("f:386380", 0.2, semi=-2), ("lp", 700)), 0.12)
    return layer((tick, 0), (ping, -9, 2), (dart, -4, 3), (low, -3))


@sound(-14.5, 3, 1.1, drive=3)
def spear(i, r):
    loose = take("f:394180", 0.5, semi=-5 + i, tail=0.2)
    pop = eq(launch(0.5, 0 + i, 0.4), ("lp", 5200))
    snap = decay(eq(take(HEAVY[i % 2], 0.3, semi=1, tail=0.2), ("hp", 300)), 0.3)
    chain = vol(eq(take("f:386172", 0.75, semi=-3 + i), ("hp", 400)), [(0, 0), (0.7, -14)])
    air = vol(eq(take("f:88532", 0.7, at=0.72, semi=1 + i), ("hp", 160)), [(0, -8), (0.05, 0), (0.6, -34)])
    return layer((loose, 0), (pop, -2), (snap, -4), (chain, -7, 60), (air, -4, 6))


@sound(-16, 3, 0.8, drive=2)
def buoy(i, r):
    drum = decay(take("f:340496", 0.6, hit=i, semi=-3, tail=0.3), 0.7)
    tube = decay(eq(take("f:369082", 0.6, semi=9 + 2 * i), ("lp", 2400)), 0.6)
    pop = eq(take("f:386380", 0.3, semi=-8), ("lp", 1300))
    return layer((drum, -4), (tube, 0), (pop, -1))


@sound(-17.5, 3, 1.4, drive=0, glue=1.4)
def lens(i, r):
    ring = decay(eq(take("f:255659", 1.4, semi=reach("glass", ["A5", "C6", "D6"][i]), tail=0.6), ("hp", 200)), 1.4)
    shine = decay(eq(take(WIRE[i], 0.9, semi=4 + i), ("hp", 1500)), 0.7)
    latch = eq(take("f:386182", 0.2, semi=i), ("hp", 500))
    return layer((ring, 0, 24), (shine, -12, 24), (latch, -3))


@sound(-16, 4, 0.6, drive=2)
def dart(i, r):
    snap = decay(take(["f:382735", "f:255716", "f:382735", "f:255716"][i], 0.22, semi=3 + i, tail=0.12), 0.18)
    string = decay(eq(take("f:369094", 0.4, semi=7 + i), ("hp", 150)), 0.2)
    air = vol(eq(take(["f:60005", "f:60004", "f:60003", "f:60005"][i], 0.26, semi=2), ("hp", 600)), [(0, -4), (0.05, 0), (0.24, -30)])
    ping = decay(eq(take(WIRE[i], 0.4, semi=6), ("hp", 1800)), 0.25)
    return layer((snap, 0), (string, -4), (air, -3, 6), (ping, -14, 2))


@sound(-14.5, 4, 0.6, drive=2)
def barnacle(i, r):
    clank = decay(take("f:340533", 0.4, hit=i, semi=1, tail=0.2), 0.4)
    suck = eq(take("f:386182", 0.2, semi=-5 + i), ("hp", 200))
    pop = eq(take("f:386380", 0.25, semi=-5), ("lp", 900))
    return layer((clank, -3), (suck, -2, 6), (pop, 0))


@sound(-17.5, 6, 0.55, glue=2, drive=3)
def tracer(i, r):
    shot = decay(take(["g:AR-15/D_32P.wav", "g:SKS/U_14P.wav", "g:PPSh/P_30P.wav"][i % 3], 0.55, semi=-0.5 + r.uniform(-1, 1), tail=0.35), 0.8)
    low = decay(eq(take("f:162258", 0.25, at=0.02, semi=2 + 0.4 * i), ("lp", 380)), 0.16)
    port = eq(take("f:386308", 0.05, semi=2 + r.uniform(-1, 1), tail=0.03), ("hp", 1400))
    return layer((shot, 0), (low, -5), (port, -14, 34 + i))


@sound(-16, 5, 1.0, drive=3)
def missile(i, r):
    kick = eq(launch(0.4, 2 + i * 0.6, 0.3), ("lp", 2400))
    motor = eq(take("f:349817", 0.9, at=0.42 + 0.02 * i, semi=1 + 1.2 * i), ("hp", 260))
    motor = vol(motor, [(0, -14), (0.08, -2), (0.3, 0), (0.9, -40)])
    burn = vol(eq(take("f:237974", 0.8, at=1 + i, semi=9), ("hp", 120), ("lp", 2400)), [(0, -20), (0.05, 0), (0.25, -4), (0.8, -40)])
    return layer((kick, -1), (motor, -2, 8), (burn, -3, 8))


@sound(-15.5, 3, 0.5, glue=1.6, drive=2)
def seek(i, r):
    fins = [(decay(eq(take(["f:386206", "f:386207", "f:386203"][(i + k) % 3], 0.12, semi=5 + 2 * k, tail=0.05), ("hp", 900)), 0.08), -3 + k, 44 * k) for k in range(3)]
    whistle = bend(take(["f:186933", "f:140726", "f:140725"][i], 0.9, at=[0.02, 0.03, 0.1][i], tail=0.1), [(0, -13), (0.12, -8), (0.3, 1), (0.42, 3)], 0.42)
    whistle = vol(eq(whistle, ("hp", 600)), [(0, -20), (0.06, -6), (0.24, 0), (0.33, -2), (0.42, -34)])
    turn = vol(eq(bend(take("f:340512", 1.0, at=0.2 + 0.2 * i, tail=0.02), [(0, -4), (0.34, 9), (0.42, 10)], 0.42), ("hp", 420), ("lp", 9000)), [(0, -14), (0.05, -4), (0.28, 0), (0.42, -34)])
    return layer(*fins, (whistle, -1, 14), (turn, -5, 10))


@sound(-15.5, 3, 1.1, drive=2)
def hook(i, r):
    pop = eq(launch(0.4, 3 + i, 0.3), ("lp", 3600))
    links = vol(eq(take("f:386213", 0.9, semi=-3 + i, tail=0.4), ("hp", 250)), [(0, -3), (0.05, 0), (0.9, -16)])
    pulley = vol(eq(take("f:386172", 0.75, semi=1 + i), ("hp", 300)), [(0, 0), (0.6, -8)])
    air = vol(eq(take(["f:60003", "f:60004", "f:60005"][i], 0.4, semi=-4), ("hp", 200)), [(0, -10), (0.1, 0), (0.4, -30)])
    return layer((pop, -2), (links, 0, 14), (pulley, -3, 90), (air, -5, 10))


@sound(-16, 3, 0.9, drive=2, glue=1.4)
def blade(i, r):
    turns = [(whoosh(i, 0.26, 2 - 0.5 * k), -2.5 * k, 135 * k) for k in range(4)]
    edge = decay(eq(take("f:37596", 0.7, semi=-6 + i), ("hp", 1100)), 0.7)
    push = decay(eq(take("f:386380", 0.3, semi=-9), ("lp", 700)), 0.25)
    return layer(*turns, (edge, -13, 30), (push, -9))


@sound(-17.5, 4, 0.75, drive=1)
def fin(i, r):
    kick = eq(take(["f:386245", "f:386242", "f:386304", "f:386308"][i], 0.1, semi=1, tail=0.06), ("hp", 200))
    air = take(["f:349786", "f:349790", "f:349786", "f:349790"][i], 0.6, at=[0.5, 0.24, 0.52, 0.27][i], semi=2 + 1.1 * i, tail=0.2)
    air = vol(eq(bend(air, [(0, 0), (0.1, 3), (0.6, -3)], 0.55), ("hp", 350)), [(0, -8), (0.03, 0), (0.18, -4), (0.55, -32)])
    return layer((kick, -4), (air, 0, 6))


@sound(-18, 3, 0.7, drive=2)
def mine(i, r):
    drop = decay(take("f:340533", 0.3, hit=2 + i, semi=-2, tail=0.15), 0.3)
    arm = eq(take(["f:386202", "f:386205", "f:386202"][i], 0.34, semi=3 + i, tail=0.05), ("hp", 1200))
    puff = eq(take("f:386380", 0.2, semi=-9), ("lp", 600))
    return layer((drop, 0), (arm, -9, 150), (puff, -1))


@sound(-13, 2, 1.7, drive=3)
def wall(i, r):
    slam = decay(eq(take("f:340566", 0.9, semi=-7 + i), ("bell", 120, 4, 1)), 1.2)
    gate = decay(eq(take("f:214232", 1.5, hit=1, semi=-4 + i), ("lp", 5200)), 1.5)
    ram = vol(eq(take("f:340686", 0.7, at=2 + i, semi=-3), ("hp", 200), ("lp", 5000)), [(0, -6), (0.1, 0), (0.6, -30)])
    low = decay(eq(take("f:189778", 0.9, hit=i, semi=-7), ("lp", 300)), 0.8)
    return layer((slam, -4, 60), (gate, -3, 62), (ram, -10), (low, 4, 60))


@sound(-18, 3, 0.9, drive=1)
def drone(i, r):
    latch = eq(take("f:386182", 0.2, semi=-2 + i), ("hp", 300))
    servo = vol(eq(take("f:116608", 0.75, at=[2.52, 10.25, 12.4][i], semi=[-3, -4, -2][i], clean=14), ("hp", 180), ("lp", 11000)), [(0, -14), (0.05, 0), (0.55, -2), (0.75, -34)])
    motor = vol(eq(take("f:124032", 0.7, at=1.0 + 0.45 * i, semi=-2 + i, clean=12), ("hp", 200), ("lp", 9000)), [(0, -18), (0.1, 0), (0.45, -3), (0.7, -34)])
    puff = decay(eq(take("f:386370", 0.4, semi=-3), ("hp", 160), ("lp", 6000)), 0.24)
    return layer((latch, 0), (servo, -3, 30), (motor, -5, 40), (puff, -9))


@sound(-13, 2, 1.2, glue=1.8, drive=4)
def laserOn(i, r):
    crack = eq(take(RIFLE[(i * 2) % 5], 0.09, tail=0.05), ("hp", 700))
    rise = pew(i, r, 0.12, 1000)
    burst = vol(hiss(r, [(0, 600), (0.12, 3200), (0.5, 1500), (1.0, 700)], 1.0, 1.5), [(0, -12), (0.05, 0), (0.4, -6), (1.0, -40)])
    low = decay(eq(take("f:189778", 1.1, hit=i, semi=-4), ("lp", 900)), 1.1)
    arc = vol(eq(take("f:396240", 1.0, at=1.62 + 1.1 * i, semi=-3), ("hp", 160)), [(0, 0), (0.3, -4), (1.0, -40)])
    return layer((crack, -2), (rise, -2), (burst, -3), (low, 0), (arc, -8))


@sound(-18, 2, 1.1, drive=2)
def laserOff(i, r):
    fall = vol(hiss(r, [(0, 2600), (0.3, 700), (1.0, 220)], 1.0, 2), [(0, 0), (0.2, -5), (1.0, -45)])
    arc = bend(take("f:396240", 1.0, at=2.2 + i), [(0, 0), (0.7, -14)], 0.7)
    arc = vol(arc, [(0, 0), (0.7, -45)])
    vent = vol(eq(take("f:386182", 0.7, semi=-6, tail=0.4), ("hp", 300)), [(0, -20), (0.06, 0), (0.7, -34)])
    return layer((fall, 0), (arc, -6), (vent, -9, 120))
