import glob
import json
import os

import soundfile as sf
import soxr

from ensemble import SR, db, eq, np, pan, play, pluck, seeded, space, squeeze, stereo, strike
from fx import back, bend, clip, decay, fade, layer, starts, swell, take, vol, wide

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.environ["ORVELKA_GAME"]
CRIES = os.environ["ORVELKA_CRIES"]
SHEET = json.load(open(os.path.join(HERE, "../../public/audio/sfx.json")))
MARK = SHEET["mark"]
STORE = {}


def game(name, i=0, semi=0.0):
    if "sfx" not in STORE:
        STORE["sfx"] = sf.read(os.path.join(GAME, "sfx.wav"), dtype="float32", always_2d=True)[0]
    a, n = SHEET["sounds"][name][i % len(SHEET["sounds"][name])]
    x = STORE["sfx"][int(a * SR) : int((a + n) * SR)]
    x = soxr.resample(x, SR * 2 ** (semi / 12), SR, quality="VHQ") if semi else x
    return np.vstack([np.zeros((int(MARK * SR), 2), np.float32), x])


def cry(name):
    x, sr = sf.read(os.path.join(CRIES, name + ".wav"), dtype="float32", always_2d=True)
    return stereo(soxr.resample(x, sr, SR, quality="VHQ") if sr != SR else x)


def cuts(id, a, b, semi=0.0, tail=None, head=0.0006):
    x = clip("f:" + id)[int(a * SR) : int(b * SR)]
    x = soxr.resample(x, SR * 2 ** (semi / 12), SR, quality="VHQ") if semi else x.copy()
    x = x / max(1e-6, float(np.abs(x).max()))
    return fade(x, head, tail if tail is not None else min(0.25, 0.35 * len(x) / SR))


def low(x, f, slope=2):
    return eq(x, ("lp", f, slope))


def high(x, f, slope=2):
    return eq(x, ("hp", f, slope))


def bed(id, seconds, a=0.0, b=None, semi=0.0, join=0.8, key=""):
    x = clip("f:" + id)
    x = x[int(a * SR) : int(b * SR) if b else len(x)]
    x = soxr.resample(x, SR * 2 ** (semi / 12), SR, quality="VHQ") if semi else x
    rng = seeded("bed", id, key)
    n, j = int(seconds * SR), int(min(join, len(x) / SR / 3) * SR)
    up = np.sin(np.linspace(0, np.pi / 2, j, dtype=np.float32))[:, None]
    piece = x.copy()
    piece[:j] *= up
    piece[-j:] *= up[::-1]
    out = np.zeros((n + 2 * len(x), 2), np.float32)
    at = -int(rng.uniform(0, 0.6) * len(x))
    while at < n:
        a0 = max(0, at)
        p = piece[a0 - at :]
        out[a0 : a0 + len(p)] += p
        at += len(x) - j
    out = out[:n]
    return out / max(1e-6, float(np.sqrt((out**2).mean()))) * 0.1


def mass(x):
    from scipy import signal

    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], stereo(x), axis=0)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
    w = int(0.1 * SR)
    e = np.concatenate([[0], np.cumsum((y**2).sum(axis=1))])
    if len(y) <= w:
        return 10 * np.log10(e[-1] / w + 1e-12)
    s = e[w::480] - e[: len(e) - w : 480]
    return 10 * np.log10(s.max() / w + 1e-12)


def knock(rows, key, seconds=1.6):
    return strike([(0.05 + t, *r) for t, *r in rows], seconds, key)


def tone(kind, notes, key, vel=0.6, ring=None, seconds=2.0):
    from stock import number

    return pluck([dict(at=0.05 + t, dur=0.12, note=number(n), mods="") for t, n in notes], seconds, kind, key, vel, ring=ring)


def servo(i, semi=0.0, long=False):
    k = i % 3
    more = 0.6 if long else 0.0
    motor = [
        lambda: cuts("118210", 0.24, 1.35 + more, -6 + semi, 0.3, 0.05),
        lambda: cuts("340550", 0.0, 1.2 + more, -5 + semi, 0.35, 0.05),
        lambda: cuts("124032", 1.0, 2.1 + more, -6 + semi, 0.3, 0.05),
    ][k]()
    oil = [
        lambda: cuts("340686", 3.7, 5.0 + more, -4 + semi, 0.4, 0.12),
        lambda: cuts("340732", 0.25, 1.55, -4 + semi, 0.35, 0.1),
        lambda: cuts("340686", 8.6, 9.9 + more, -5 + semi, 0.4, 0.12),
    ][k]()
    end = low(cuts("340564", 0.05, 0.3, -9 + semi, 0.2), 2500)
    return layer((eq(motor, ("lp", 5600, 2), ("hp", 150, 2)), -3), (eq(oil, ("lp", 2600, 2), ("hp", 70, 2)), 0), (end, -11, len(motor) / SR * 1000 - 260)), 0.02


def small(i, semi=0.0):
    k = i % 5
    x = [
        lambda: cuts("340543", 0.02, 0.66, -4 + semi, 0.12, 0.02),
        lambda: cuts("116608", 2.35, 2.86, -7 + semi, 0.08, 0.01),
        lambda: cuts("340593", 0.14, 0.62, -6 + semi, 0.16, 0.02),
        lambda: cuts("118210", 0.24, 0.84, -7 + semi, 0.12, 0.02),
        lambda: cuts("116608", 2.98, 3.34, -5 + semi, 0.08, 0.01),
    ][k]()
    return eq(x, ("lp", 6200, 2), ("hp", 120, 2)), 0.01


def paper_slap(i, **_):
    s = [2.24, 2.70, 3.14, 3.53, 3.95][i % 5]
    return layer((eq(cuts("164435", s, s + 0.3, -5, 0.2), ("lp", 5200, 2)), -4), (cuts("137084", [0.02, 0.29, 0.555][i % 3], [0.24, 0.5, 0.71][i % 3], -6, 0.12), -1), (cuts("82372", 0.13, 0.42, -2, 0.18), -8, 6)), 0.01


def paper_rub(i, **_):
    a, b = [(0.2, 1.08), (1.14, 1.74)][i % 2]
    return high(cuts("211246", a, b, -4, 0.2, 0.03), 250), 0.05


def brush(i, **_):
    return high(layer((cuts("209657", 4.02, 4.2, -14, 0.1, 0.03), 0), (cuts("211246", 0.36, 0.72, -2, 0.12, 0.05), -7, 30)), 300), 0.02


def finger_tap(i, **_):
    return layer((cuts("137084", 0.02, 0.2, 0, 0.1), 0), (cuts("340564", 0.62, 0.9, -3, 0.2), -9)), 0.012


def poke(i, **_):
    a = [0.045, 0.62, 1.08][i % 3]
    return layer((cuts("340564", a, a + 0.22, 3, 0.16), 0), (cuts("137084", 0.02, 0.16, 5, 0.1), -4)), 0.015


def whoosh(i, seconds=0.45, rise=0, **_):
    x = clip("f:361414")[int(3 * SR) : int((3.4 + seconds * 2.2) * SR)]
    x = bend(x, [(0, 7), (seconds, 15)], seconds)
    y = clip("f:213802")[int(2 * SR) : int((2 + seconds) * SR)]
    n = min(len(x), len(y))
    g = np.linspace(0, 1, n) ** 2.2
    k = int(0.03 * SR)
    g[-k:] *= np.linspace(1, 0, k)
    return ((x[:n] / np.abs(x[:n]).max() * 0.7 + eq(y[:n], ("hp", 300, 2), ("lp", 3800, 2)) / np.abs(y[:n]).max() * 0.6) * g[:, None]).astype(np.float32), seconds


def swing(i, **_):
    return layer((game("heave", i, -3), 0), (game("swing", i, -5), -5)), MARK + 0.06


def rubble(i, seconds=1.6):
    a = [2.2, 3.1, 4.2, 4.9][i % 4]
    return high(cuts("132929", a, a + seconds, -4, 0.6), 90)


def hit_wall(i, **_):
    return layer((game("crush", i, -4), 0), (cuts("321143", 0.02, 1.7, -3, 0.8), -3, 45), (cuts("149899", 0.33, 1.1, -7, 0.4), -2, 40), (knock([(0, "Percussion/BDrumNewhit_v7_*.wav", 0, -3, 1.2)], "wall"), -4)), MARK


def collapse(i, **_):
    return layer((rubble(0, 3.4), -2), (rubble(1, 2.6), -5, 420), (eq(cuts("367622", 1.8, 5.0, -5, 1.6, 0.3), ("lp", 1500, 2)), -4)), 0.05


def hit_metal(i, **_):
    return layer((cuts("340566", 0.105, 1.5, -5, 0.8), 0), (game("clash", i, -4), -3, -0), (game("hit", i, -3), -2)), 0.03


def beam(i, **_):
    return game("beam", i), MARK


def beam_near(i, **_):
    return layer((game("lance", i), 0), (game("whizz", i), -6, 20)), MARK


def beam_slow(i, **_):
    x = low(game("lance", i, -20), 1700)
    n = int(0.12 * SR)
    power = np.convolve((x**2).mean(1), np.ones(n) / n, "same")
    x = x / np.sqrt(np.maximum(1e-5, power[:, None]))
    x = vol(x / float(np.abs(x).max()), [(0, -30), (0.5, -14), (1.35, -1), (2.0, 0), (2.7, -9), (len(x) / SR, -44)])
    return x.astype(np.float32), 0.0


def boost(i, seconds=2.0, **_):
    n = int((seconds + 0.5) * SR)
    x = game("boost")[:n]
    e = vol(x, [(0, -1), (0.12, 0), (0.5, -5), (seconds, -13), (seconds + 0.5, -40)])
    return layer((e, 0), (game("dash", i, -4), -1), (low(cuts("187708", 6.0, 6.0 + seconds, 0, 0.6, 0.02), 1400), -7)), MARK


def explode(i, **_):
    return layer((game("boom", i, -1), 0), (rubble(i + 2, 1.3), -13, 380), (knock([(0, "Percussion/BDrumNewhit_v7_*.wav", 0, -4, 1.2)], f"boom{i}"), -6)), MARK


def explode_far(i, **_):
    return space(low(game("boom", i, -2), 420), "far", -3, 3.2), MARK


def wiper(i, soft=0, **_):
    a, b = [(0.6, 1.62), (3.93, 4.86), (5.55, 6.52)][i % 3]
    x = cuts("50903", a, b, -2, 0.12, 0.01)
    return high(x, 220), 0.09


STEP = [("138060", 8.60), ("138060", 9.50), ("138060", 9.88), ("138060", 8.13), ("138060", 2.40)]


def sole(i, semi=0.0):
    id, a = STEP[i % len(STEP)]
    x = clip("f:" + id)
    w = x[int((a - 0.1) * SR) : int((a + 0.35) * SR)]
    k = int(np.argmax(np.abs(w).max(axis=1))) / SR + a - 0.1
    return high(cuts(id, k - 0.045, k + 0.2, semi, 0.12, 0.01), 90)


def step_far(i, **_):
    return low(sole(i, -1), 3400), 0.045


def step_small(i, **_):
    return sole(i, 1), 0.045


def yell(i, **_):
    return cry("X03"), 0.05


def yell_far(i, **_):
    return low(cry("X03"), 1400), 0.05


def rattle(i, **_):
    return layer((cuts("340576", 0.22, 1.9, -5, 0.4), 0), (low(cuts("340574", 0.28, 2.2, -4, 0.6), 2200), -4), (cuts("340504", 0.0, 1.6, -7, 0.4), -9)), 0.02


def sway(i, **_):
    return layer((low(cuts("93782", 2.8, 3.5, -12, 0.4, 0.04), 2400), -6), (low(cuts("340634", 1.2, 3.2, -3, 0.8, 0.2), 500), 0), (low(cuts("93782", 7.2, 8.0, -13, 0.4, 0.04), 2000), -8, 1050)), 0.1


def gulp(i, **_):
    return cry("X02"), 0.04


def button(i, **_):
    return layer((cuts("249931", 0.705, 0.95, -7, 0.12), 0), (cuts("137084", 0.555, 0.71, -5, 0.1), -2, 8), (cuts("249931", 1.06, 1.3, -6, 0.14), -5, 210)), 0.02


def fist_fire(i, **_):
    air = bend(cuts("349788", 0.36, 2.2, 0, 1.2, 0.02), [(0, 0), (0.25, 1), (1.6, -7)], 1.9)
    return layer((game("cannon", i, -3), 0), (cuts("340566", 0.105, 0.9, -2, 0.5), -5, 40), (eq(air, ("lp", 6000, 2)), -5, 60)), MARK


def fist_away(i, **_):
    x = bend(cuts("349786", 0.45, 2.2, 0, 1.2, 0.05), [(0, -2), (1.2, -11)], 1.3)
    return vol(low(x, 3000), [(0, 0), (0.7, -16), (1.3, -40)]), 0.05


def shutter(i, **_):
    return layer((vol(cuts("233064", 0.3, 2.9, -2, 0.3, 0.05), [(0, -8), (0.6, 0), (2.2, -2), (3, -8)]), 0), (cuts("340576", 0.22, 0.75, -8, 0.3), -4, 2650)), 0.05


def cloth(i, **_):
    a = [1.25, 5.4, 2.3, 7.15][i % 4]
    return high(cuts("190463", a, a + 0.85, 0, 0.4, 0.05), 260), 0.05


def paper(i, **_):
    a = [0.3, 1.9][i % 2]
    return cuts("10423", a, a + 0.8, 0, 0.35, 0.03), 0.05


def page(i, **_):
    return high(cuts("211246", 0.2, 0.86, 3, 0.2, 0.02), 500), 0.12


def hatch_open(i, **_):
    air = low(cuts("90143", 0.0, 1.1, -5, 0.8, 0.01), 4200)
    return layer((cuts("83507", 0.86, 1.95, -3, 0.35, 0.01), 0), (air, -10, 60), (servo(i, 2)[0], -9, 200)), 0.02


def hatch_close(i, **_):
    return layer((cuts("336888", 5.56, 7.0, -3, 0.9, 0.003), 0), (cuts("260861", 4.47, 4.85, -2, 0.25), -2), (cuts("340577", 0.27, 0.42, -4, 0.08), -9, 190), (cuts("340577", 0.42, 0.6, -5, 0.1), -7, 300)), 0.03


def cushion(i, **_):
    a, b = [("90614", "90623"), ("90615", "90604")][i % 2]
    rub = high(cuts("190463", 1.3, 2.0, -2, 0.4, 0.05), 300)
    return layer((low(cuts(a, 0.0, 0.8, 0, 0.5, 0.004), 1500), 0), (low(cuts(b, 0.0, 0.6, 3, 0.35, 0.004), 1800), -5, 60), (rub, -15, 40)), 0.02


def lamp_on(i, **_):
    return layer((cuts("267909", 0.08, 0.3, -3, 0.15), 0), (tone("glock", [(0, "C7")], "lamp", 0.3, 0.8), -26, -0)), 0.012


def lamp_off(i, **_):
    return layer((cuts("249931", 1.06, 1.4, -5, 0.2), 0), (cuts("267909", 0.32, 0.5, -6, 0.1), -6, 20)), 0.02


def damper(i, **_):
    air = decay(eq(cuts("182359", 3.0, 4.6, -3, 0.8, 0.02), ("lp", 5200, 2), ("hp", 240, 2)), 1.5, 0.12)
    return layer((air, 0), (servo(1, -6)[0], -9), (low(cuts("146977", 0.12, 0.6, -8, 0.3), 260), -4)), 0.03


def damper_slow(i, **_):
    air = eq(cuts("327534", 6.0, 8.4, -8, 1.3, 0.35), ("lp", 2600, 2), ("hp", 160, 2))
    return layer((air, 0), (servo(1, -8, True)[0], -5)), 0.1


def eye_on(i, **_):
    return layer((cuts("267909", 0.32, 0.46, 4, 0.08), 0), (cuts("434344", 2.0, 2.9, 5, 0.6, 0.02), -14)), 0.015


def gong(i, **_):
    return layer((cuts("353232", 0.36, 2.9, -1, 1.4), 0), (cuts("56240", 0.0, 1.5, 0, 0.9), -12)), 0.012


def crowd_up(i, seconds=4.2, **_):
    n = seconds
    roar = vol(bed("130568", n, 0.6, 18.5, key=f"up{i}"), [(0, -26), (0.35, -5), (0.9, 0), (2.0, -4), (n, -26)])
    claps = vol(bed("40719", n, 1.0, 9.0, key=f"up{i}"), [(0, -30), (0.7, -8), (1.6, -4), (n, -24)])
    near = vol(bed("354057", n, 0.6, 10.0, key=f"up{i}"), [(0, -20), (0.3, -4), (1.4, -4), (n, -26)])
    return fade(layer((roar, 0), (claps, -3), (near, -2)), 0.05, 0.5), 0.1


def hit_ground(i, **_):
    return layer((game("thud", i, -2), 0), (rubble(i, 0.9), -7, 40)), MARK


def hop_toy(i, **_):
    a = [1.79, 3.12, 4.0][i % 3]
    return layer((game("hop", i, 3), 0), (cuts("201285", a, a + 0.32, 1, 0.12, 0.01), -9)), MARK


def snore(i, soft=0, **_):
    a = [(0.28, 3.95), (4.16, 7.45)][i % 2]
    x = cuts("429915", *a, 3.0, 0.4, 0.05)
    return eq(x, ("hp", 130, 2), ("lp", 7600, 2)), 0.05


def snort(i, **_):
    return cuts("429915", 4.16, 5.25, 3.0, 0.08, 0.05), 0.05


def jump(i, **_):
    return layer((game("vault", i, -3), 0), (game("stomp", i, -2), -4), (low(cuts("90143", 0, 1.0, -8, 0.7), 2600), -8)), MARK


def jump_foe(i, **_):
    return game("vault", i, -1), MARK


def jump_soft(i, **_):
    return layer((low(game("vault", i, -4), 1600), 0), (low(cuts("90143", 0, 0.9, -9, 0.6), 2200), -5)), MARK


def slam(i, **_):
    return (
        layer(
            (game("drop", i, -4), 0),
            (game("stomp", i, -5), -1),
            (cuts("340632", 0.25, 1.6, -5, 0.9), -4, 30),
            (cuts("149899", 0.34, 1.4, -8, 0.5), -3, 44),
            (rubble(i, 1.7), -9, 90),
            (knock([(0, "Percussion/BDrumNewhit_v7_*.wav", 0, -5, 1.5)], f"slam{i}"), -4),
        ),
        MARK,
    )


def servo_strain(i, seconds=1.0, **_):
    x = cuts(["340712", "340713"][i % 2], 0.06, 1.0, -2, 0.35, 0.05)
    return layer((x, 0), (low(cuts("93782", 7.2, 8.0, -14, 0.4, 0.05), 1800), -8, 180)), 0.04


def cabin_thud(i, **_):
    return layer((low(cuts("149899", 0.34, 1.5, -5, 0.6), 1500), 0), (cuts("340504", 0.0, 0.8, -3, 0.4), -13, 20), (low(knock([(0, "Percussion/BDrumNewhit_v6_*.wav", 0, -4, 1.0)], "cabin"), 300), -3)), 0.03


def squeak_hammer(i, **_):
    return layer((cuts("201285", 1.79, 2.12, 2, 0.1, 0.004), 0), (cuts("137084", 0.02, 0.2, 2, 0.1), -4)), 0.02


def servo_soft(i, **_):
    x, m = servo(1, -3, True)
    return low(x, 2600), m


def touch_soft(i, **_):
    thump = low(cuts("146977", 0.125, 0.62, -9, 0.35, 0.004), 380)
    pad = low(cuts("90604", 0.0, 0.8, -2 - i % 3, 0.5, 0.004), 620)
    foot = low(cuts("137084", [0.02, 0.29, 0.555][i % 3], [0.25, 0.52, 0.71][i % 3], -12, 0.14), 900)
    air = decay(eq(cuts("182359", 3.0 + i % 4, 4.2 + i % 4, -5, 0.7, 0.05), ("lp", 3000, 2), ("hp", 300, 2)), 1.1, 0.05)
    return layer((thump, -1), (pad, -2), (foot, -4), (air, -17, 25)), 0.02


def touch_wet(i, **_):
    a, m = touch_soft(i)
    return layer((a, 0), (cuts("143257", 0.13, 1.0, -3, 0.5), -5), (cuts("50623", 1.75, 2.3, -4, 0.3), -9, 90)), m


def stamp(i, **_):
    return layer((cuts("146977", 0.125, 0.6, -2, 0.3), 0), (cuts("164435", 2.70, 2.9, -7, 0.1), -7), (cuts("137084", 0.555, 0.71, -7, 0.1), -2)), 0.015


def chalk(i, seconds=1.3, **_):
    return high(cuts("91484", 2.62, 2.62 + seconds, 0, 0.1, 0.01), 700), 0.05


def pen(i, **_):
    a, b = [(0.52, 1.0), (4.68, 5.1), (3.68, 3.98), (11.45, 11.75), (12.6, 12.98)][i % 5]
    return high(cuts("46624", a, b, -2, 0.08, 0.01), 300), 0.04


def land_icon(i, **_):
    return knock([(0, "Percussion/LogDrumLo_MedM_v3_*.wav", 0, 0, 0.6)], "icon"), 0.05


def lock(i, **_):
    return layer((tone("xylo", [(0, "A6"), (0.085, "A6"), (0.17, "A6")], "lock", 0.62, 0.12, 0.7), 0), (knock([(0, "Percussion/Claves1_Hit_v2_*.wav", 0, 4, 0.12), (0.085, "Percussion/Claves1_Hit_v2_*.wav", 0, 4, 0.12), (0.17, "Percussion/Claves1_Hit_v2_*.wav", 1, 4, 0.12)], "lock", 0.6), -7)), 0.05


def pop_icon(i, **_):
    return tone("vlnpizz", [(0, "C6")], "pop", 0.7, 0.4, 0.8), 0.05


def bowl(i, **_):
    return layer((cuts("123008", 2.78, 3.05, 2, 0.12), 0), (cuts("123008", 3.05, 3.6, 2, 0.3), -1, 190)), 0.02


def fist_dock(i, **_):
    return layer((cuts("334683", 0.79, 1.4, -4, 0.4, 0.002), 0), (cuts("340577", 0.12, 0.27, -5, 0.08), -5, 140), (small(1, -2)[0], -8, 160)), 0.02


def printer(i, **_):
    return layer((cuts("143290", 1.8, 2.92, 0, 0.05, 0.01), 0), (cuts("143290", 4.92, 6.34, 0, 0.08, 0.02), 0, 1130)), 0.02


def till(i, **_):
    return cuts("209578", 0.06, 2.6, 0, 0.8), 0.33


def pat(i, **_):
    a = [0.425, 0.845, 1.26, 1.735][i % 4]
    return layer((low(cuts("340567", a, a + 0.34, 3, 0.2), 3000), 0), (cuts("137084", 0.02, 0.2, 2, 0.1), -3)), 0.012


def fan_stop(i, **_):
    return vol(cuts("330264", 5.35, 11.5, 0, 2.0, 0.02), [(0, 0), (6, 0)]), 0.05


def fan_fast(i, **_):
    x = clip("f:406448")[int(4 * SR) : int(10 * SR)]
    y = bend(x, [(0, -7), (0.5, 0), (2.0, 5)], 1.6)
    return fade(vol(y, [(0, -30), (0.35, -4), (1.0, 0), (1.6, 0)]), 0.02, 0.12), 0.05


def slap_big(i, **_):
    a = clip("f:280205")[int(4.0 * SR) : int(5.6 * SR)]
    return layer((paper_slap(1)[0], 0), (a / np.abs(a).max() * 0.6, -4, 60)), 0.02


def chime(i, **_):
    x = tone("glock", [(0, "F5"), (0.42, "A5"), (0.84, "C6"), (1.26, "F6")], "chime", 0.55, 1.6, 3.6)
    return speaker(x), 0.05


def paper_fall(i, **_):
    return high(layer((cuts("211246", 1.14, 1.74, 1, 0.3, 0.08), 0), (cuts("10423", 3.0, 3.6, 1, 0.3, 0.05), -5, 460)), 400), 0.05


def needle(i, **_):
    return layer((cuts("340577", 0.12, 0.27, 5, 0.08), 0), (cuts("340577", 0.27, 0.42, 6, 0.08), -3, 110), (cuts("340577", 0.42, 0.6, 7, 0.1), -7, 200)), 0.015


def snow_spray(i, **_):
    return layer((high(cuts("262699", 3.08, 3.5, -3, 0.25), 200), 0), (low(game("gust", i, -2), 3000), -2), (high(cuts("94345", 1.0, 2.2, 0, 0.8, 0.02), 300), -6)), MARK


def skid(i, **_):
    drag = vol(cuts("188204", 23.0, 25.6, -5, 1.0, 0.02), [(0, 0), (1.0, -3), (3.0, -30)])
    return layer((game("skid", i, -4), 0), (low(drag, 2600), -1), (high(cuts("94345", 2.0, 3.6, -2, 1.0, 0.02), 200), -7)), MARK


def rust_creak(i, **_):
    return layer((low(cuts("93782", 7.2, 8.05, -10, 0.4, 0.03), 3800), 0), (low(cuts("104097", 0.72, 1.3, -17, 0.3, 0.05), 2500), -4, 350)), 0.1


def rattle_can(i, **_):
    a = cuts("118073", 0.56, 2.1, -4, 0.5, 0.002)
    return layer((a, 0), (cuts("259553", 0.14, 1.1, -5, 0.4), -8, 500)), 0.02


def toy_fall(i, **_):
    squeak = bend(cuts("201285", 1.79, 2.2, 0, 0.1), [(0, 2), (0.4, -5)], 0.5)
    return layer((game("topple", i, 3), 0), (squeak, -6, 30), (cuts("259553", 0.14, 1.1, -2, 0.4), -9, 120)), MARK


def siren(i, seconds=4.6, **_):
    x = cuts("117120", 0.7, 0.7 + seconds, -4, 0.9, 0.05)
    return eq(x, ("lp", 2200, 2), ("hp", 220, 2)), 0.05


def tick(i, **_):
    return knock([(0, "Percussion/LogDrumHi_MedM_v3_*.wav", 0, 0, 0.4), (0, "Percussion/Claves1_Hit_v2_*.wav", -6, -3, 0.2)], "tick", 0.8), 0.05


def foe_step(i, **_):
    return layer((game("stomp", i, -1), 0), (small(i, -5)[0], -11, 60)), MARK


def foe_aim(i, **_):
    return layer((servo(0, 3)[0], -3), (cuts("340577", 0.12, 0.6, -5, 0.15), 0, 420)), 0.02


def foe_servo(i, **_):
    return low(servo(i, 1)[0], 2400), 0.02


def gun_down(i, **_):
    return layer((servo(2, 1)[0], -3), (cuts("334683", 3.45, 4.0, -6, 0.35, 0.003), -4, 760)), 0.02


def antenna(i, **_):
    n = [layer((cuts("340577", a, b, 2 + k, 0.06), 0), (cuts("340564", 0.05, 0.16, 7 + k, 0.08), -9)) for k, (a, b) in enumerate([(0.12, 0.27), (0.27, 0.42), (0.42, 0.6), (0.12, 0.27)])]
    return layer(*[(x, -1 + 0.6 * k, 95 * k) for k, x in enumerate(n)], (cuts("340564", 1.45, 1.8, 6, 0.25), -4, 400)), 0.015


def static(i, seconds=0.9, **_):
    x = clip("f:36746")[int((2.0 + i * 3) * SR) : int((2.0 + i * 3 + seconds) * SR)]
    rng = seeded("static", i)
    g = np.repeat(rng.uniform(0.25, 1.0, int(seconds * 30) + 2), SR // 30)[: len(x)]
    y = eq(x, ("hp", 700, 2), ("lp", 5200, 2)) * np.convolve(g, np.ones(200) / 200, "same")[:, None]
    return fade((y / np.abs(y).max()).astype(np.float32), 0.01, 0.08), 0.02


def screen_on(i, **_):
    hum = vol(cuts("434344", 1.0, 3.6, 0, 1.2, 0.02), [(0, -12), (0.1, 0), (2.5, -14)])
    return layer((cuts("249931", 0.705, 1.0, -9, 0.15), 0), (hum, -8, 30), (static(1, 0.35)[0], -10, 20)), 0.02


def heads_turn(i, **_):
    rng = seeded("heads")
    parts = []
    for k in range(26):
        a = float(rng.uniform(1.2, 8.0))
        parts.append((pan(high(cuts("190463", a, a + 0.6, float(rng.uniform(-2, 2)), 0.3, 0.12), 300), float(rng.uniform(-0.9, 0.9))), float(rng.uniform(-9, 0)), float(rng.normal(260, 110)) + 200))
    for k, f in enumerate(sorted(glob.glob(os.path.join(CRIES, "C02_*.wav")))):
        x = cry(os.path.basename(f)[:-4])
        parts.append((pan(low(x, 2600), float(rng.uniform(-0.8, 0.8))), float(rng.uniform(-9, -3)), float(rng.uniform(620, 1250))))
    x = layer(*parts)
    return x / np.abs(x).max(), 0.35


def snow_step(i, **_):
    a = 0.18 + 0.4045 * (i % 13)
    return high(cuts("94347", a, a + 0.36, 1.5, 0.12, 0.03), 160), 0.1


def breath_ina(i, **_):
    return high(cuts("18631", 5.15, 8.6, 1.5, 0.3, 0.06), 200), 0.05


def rise_air(i, **_):
    x = clip("f:361414")[int(2 * SR) : int(9 * SR)]
    y = bend(x, [(0, 6), (1.7, 13), (3, 14)], 2.4)
    return fade(layer((vol(y / np.abs(y).max(), [(0, -3), (1.2, 0), (2.4, -12)]), 0), (vol(game("boost")[: int(2.4 * SR)], [(0, -3), (2.4, -18)]), -3)), 0.05, 0.6), 0.05


def squeak_step(i, **_):
    return layer(*[(cuts("201285", a, a + 0.3, 3, 0.1, 0.01), -4, 260 * k) for k, a in enumerate((3.12, 4.0, 1.79))], *[(cuts("137084", 0.02, 0.2, -4, 0.1), -2, 260 * k) for k in range(3)]), 0.03


def water(i, **_):
    return cuts("138073", 2.1, 3.6, 0, 0.5, 0.05), 0.05


def shouts():
    if "shout" not in STORE:
        from scipy import signal

        got = []
        band = signal.butter(4, [3500, 11000], "band", fs=SR, output="sos")
        for f in sorted(glob.glob(os.path.join(CRIES, "C01_*.wav"))):
            x = cry(os.path.basename(f)[:-4]).mean(axis=1)
            w = 240
            n = len(x) // w * w
            e = 20 * np.log10(np.sqrt((x[:n].reshape(-1, w) ** 2).mean(axis=1)) + 1e-7)
            h = np.sqrt((signal.sosfiltfilt(band, x)[:n].reshape(-1, w) ** 2).mean(axis=1))
            live = np.flatnonzero(e > e.max() - 24)
            a, b = max(0, live[0] * w - 480), min(len(x), live[-1] * w + 4800)
            k = int(np.flatnonzero(h > h.max() * 0.4)[0]) * w - a
            if not 0.08 * SR < k < 0.42 * SR:
                continue
            y = x[a:b]
            got.append(((y / np.sqrt((y**2).mean()) * 0.1).astype(np.float32), k))
        STORE["shout"] = got
    return STORE["shout"]


def shout(k, crowd=84, spread=0.026, f=5600):
    rng = seeded("shout", k)
    all = shouts()
    out = np.zeros((int(1.9 * SR), 2), np.float32)
    for n in range(crowd):
        x, hit = all[int(rng.integers(len(all)))]
        semi = float(rng.normal(0, 1.1))
        x = soxr.resample(x, SR * 2 ** (semi / 12), SR, quality="HQ")
        a = int((0.32 + float(np.clip(rng.normal(0, spread), -0.07, 0.09))) * SR - hit / 2 ** (semi / 12))
        x, a = x[max(0, -a) :], max(0, a)
        g, side = 10 ** (float(rng.uniform(-9, 0)) / 20), float(rng.uniform(-1, 1))
        n1 = min(len(x), len(out) - a)
        th = (side + 1) * np.pi / 4
        out[a : a + n1, 0] += x[:n1] * g * np.cos(th)
        out[a : a + n1, 1] += x[:n1] * g * np.sin(th)
    out = low(out / np.sqrt(crowd) * 2.2, f)
    if crowd < 24:
        return out
    e = np.sqrt(np.convolve((out**2).mean(axis=1), np.hanning(2400) / np.hanning(2400).sum(), "same"))
    mass = clip("f:214147")[int((1.0 + (k % 5) * 0.9) * SR) :][: len(out)]
    mass = high(mass / np.sqrt((mass**2).mean()), 260)
    return out + mass * (e * 0.8)[:, None]


def stomps(k, crowd=60):
    rng = seeded("stomp", k)
    out = np.zeros((int(1.2 * SR), 2), np.float32)
    for n in range(crowd):
        i = int(rng.integers(5))
        x = cuts("164435", [2.24, 2.70, 3.14, 3.53, 3.95][i], [2.24, 2.70, 3.14, 3.53, 3.95][i] + 0.12, float(rng.uniform(-9, 1)), 0.08)
        a = int((0.12 + float(np.clip(rng.normal(0, 0.024), -0.08, 0.1))) * SR)
        x = pan(x * 10 ** (float(rng.uniform(-10, 0)) / 20), float(rng.uniform(-0.95, 0.95)))
        out[a : a + len(x)] += x
    foot = knock([(0, "Percussion/BDrumNewhit_v4_*.wav", 0, -2, 0.8)], f"foot{k}", 1.0)
    out /= max(1e-6, float(np.abs(out).max()))
    out[int(0.07 * SR) : int(0.07 * SR) + len(foot)] += (foot / np.abs(foot).max())[: len(out) - int(0.07 * SR)] * 0.9
    return low(out * 0.5, 5000)


def chant(beats, crowd, gains=None):
    o = min(beats) - 0.4
    out = np.zeros((int((max(beats) - o + 2.4) * SR), 2), np.float32)
    for k, t in enumerate(beats):
        c = crowd[k] if isinstance(crowd, (list, tuple)) else crowd
        g = 1.0 if gains is None else gains[k]
        parts = [(shout(k, c), t + 0.16 - 0.32, 1.0)] + ([(stomps(k, max(3, c * 2 // 3)), t - 0.12, 0.5)] if c >= 12 else [])
        for x, a, h in parts:
            a = int((a - o) * SR)
            x = x[: len(out) - a]
            out[a : a + len(x)] += x * g * h
    return out, o


def speaker(x):
    y = eq(x, ("hp", 420, 4), ("lp", 4200, 4), ("bell", 1500, 5, 1.0), ("bell", 2700, 3, 1.4))
    y = np.tanh(y / max(1e-6, float(np.abs(y).max())) * 1.7) * 0.6
    return y.astype(np.float32)
