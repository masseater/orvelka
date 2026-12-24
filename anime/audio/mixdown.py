import json
import os
import sys
import time

import soundfile as sf
import soxr

import foley as F
import waltz as W
from dsp import ceiling
from ensemble import SR, db, eq, loud, np, seeded, space, squeeze, stereo

VOICES = os.environ["ORVELKA_VOICES"]
PLACES = dict(
    street="S01 S05 T01 S48a",
    site="S02a S02b",
    arena="S03a S03b S03c S04 S06a S06b S09a S09b S09c S13a S13b S14 S15b S16a S16b S17 S18a S18b S19 S20a S21a S21c S21d S21e S21f S26a S26c S26e",
    snow="S32a S32b S32c S33a S33b S33c S33d S33e S35a S35b S36 S37 S39a S39b S40a S41a S41b S41c S41d S41e S43a S43b S43c S46a S46b S46c S47a S47c",
    belly="S07a S08a S08b S12b S12c S15a S16c S21b S26b S27b S31 S34 S42a S42b S42c S44c S44e S45b S47b",
    chart="S07b S20b S22 S48b",
    shed="S10 S11a S11b S11c S11d S12a S12d S23a S23b S25a S25b S26d S27c S28a S28b S30a S30b S30c",
    yard="S27a S29a S29b",
    flat="S24a S24b",
    stand="S38a S38b S38c S40b",
    sky="S44a S44b S44d S45a",
    past="S45c S45d S45e",
)
WHERE = {id: k for k, v in PLACES.items() for id in v.split()}
ROOM = dict(
    street=("yarn", -23, 0.9, 0.02, 220, 5000), site=("yarn", -18, 1.4, 0.03, 160, 5500), arena=("far", -15.5, 3.0, 0.03, 160, 6500), snow=("far", -18, 2.6, 0.03, 160, 4200),
    belly=("hull", -12, 0.7, 0.002, 160, 5200), chart=("parlor", -24, 0.6, 0.005, 200, 7000), shed=("yarn", -15, 1.7, 0.012, 170, 6500), yard=("far", -22, 1.6, 0.03, 180, 5000),
    flat=("parlor", -14, 0.8, 0.004, 180, 7000), stand=("far", -15, 3.0, 0.04, 180, 5000), sky=("far", -25, 1.8, 0.02, 200, 5000), past=("hall", -12, 2.6, 0.02, 200, 5000),
)
LEVEL = dict(
    slam=-10, explode=-10.5, hit_wall=-11, hit_ground=-13, hit_metal=-12, fist_fire=-12.5, beam_near=-12.5, jump=-14, jump_foe=-14, jump_soft=-19, boost=-14.5, collapse=-13, rubble=-15, gong=-13, beam=-15.5, beam_slow=-20, crowd_up=-15, stamp=-15,
    swing=-14, hatch_close=-16, hatch_open=-20, paper_slap=-17, paper_rub=-28, paper=-28, page=-27, paper_fall=-26, slap_big=-15, brush=-27, finger_tap=-22, servo=-23, small=-26.5, servo_soft=-23, servo_strain=-20, servo_low=-19,
    foe_servo=-24, foe_step=-15, foe_aim=-19, gun_down=-20, explode_far=-18, yell=-16, yell_far=-20, gulp=-17, rattle=-15, sway=-20, button=-16, fist_away=-18, fist_dock=-19, shutter=-18, cloth=-31, cushion=-22, lamp_on=-23, lamp_off=-21,
    damper=-20, damper_slow=-20, eye_on=-23, hop_toy=-18, toy_fall=-14, squeak_hammer=-19, squeak_step=-20, snore=-20.5, snort=-19, wiper=-23, whoosh=-20, cabin_thud=-14, touch_soft=-20, touch_wet=-20, chalk=-24, pen=-25, land_icon=-19, lock=-18,
    pop_icon=-19, bowl=-20, printer=-18, till=-15, pat=-23, fan_stop=-24, fan_fast=-20, water=-26, chime=-19, needle=-24, snow_spray=-15, skid=-13, rust_creak=-18, rattle_can=-15, siren=-17, tick=-18, antenna=-21, static=-23, screen_on=-19,
    heads_turn=-23, snow_step=-24, breath_ina=-22, rise_air=-15, step_far=-25, step_small=-25, poke=-23,
)
SAME = dict(servo_small="small", thumb="small", fall_air="whoosh")
DRY = {"chalk", "pen", "land_icon", "lock", "pop_icon", "bowl", "printer", "till", "page"}
QUIET = {
    "street", "crowd", "evening", "morning", "dusk_crowd", "cabin_hum", "cabin_fight", "cabin_empty", "room_night", "clock", "fan", "fan_slow", "fan_soft", "rain", "rain_in", "leaves", "night_crowd", "night_garage", "wind", "snow_crowd", "cold_wind", "high_wind",
    "fall_quiet", "hush", "snow_street", "wait_tune", "beep_sad", "twinkle", "fanfare", "title", "snap", "waltz", "waltz_one", "waltz_swell", "waltz_memory", "waltz_end", "fall_chant", "chant_far", "chant_die",
}
TUNES = dict(
    hiring=-25.5, wreck=-22, skirmish=-20, pasting=-23, title=-18.5, galop=-20.5, hold_please=-22, swagger=-24, lost_hand=-20, morning=-24, curt=-24, boarding=-22, fanfare=-19, battle=-19.5, excuses=-23, first_landing=-21, lecture=-22.5, waltz=-18.5, cashier=-21,
    evening=-24.5, autumn=-19.5, teased=-22, parting=-22.5, limp=-19.5, stutter=-19.5, hollow=-24, toppled=-19, recalled=-24, found=-22, roused=-21, running=-20, aboard=-20, ascent=-18.5, sky=-22, memory=-20.5, falling=-21, landed=-20, closing=-21,
)


class Mix:
    def __init__(self, seconds):
        self.n = int(seconds * SR)
        self.dry = np.zeros((self.n, 2), np.float32)
        self.sends = {}

    def lay(self, x, at, bus=None):
        out = self.dry if bus is None else self.sends.setdefault(bus, np.zeros((self.n, 2), np.float32))
        a = int(round(at * SR))
        x = stereo(x)[max(0, -a) :]
        a = max(0, a)
        x = x[: max(0, self.n - a)]
        out[a : a + len(x)] += x

    def put(self, x, at, place=None, extra=0.0):
        self.lay(x, at)
        if place:
            self.lay(x * db(extra), at, place)

    def out(self):
        y = self.dry
        for place, x in self.sends.items():
            name, gain, *rest = ROOM[place]
            y = y + space(x, name, gain, *rest)
        return y


def lean(x, p):
    return stereo(x) * np.array([min(1.0, 1 - p), min(1.0, 1 + p)], np.float32)


def effects(f, score):
    m = Mix(score["total"] / score["fps"])
    count, kept = {}, {}
    cues = score["cue"]
    for c in cues:
        name = SAME.get(c["name"], c["name"])
        if c["name"] in QUIET:
            continue
        i = count[name] = count.get(name, -1) + 1
        more = {k: v for k, v in c.items() if k not in ("cut", "name", "at", "gain", "pan")}
        end = f.end(c["cut"])
        if name == "whoosh":
            more["seconds"] = min([q["at"] for q in cues if q["at"] > c["at"] and q["name"] in ("slam", "damper_slow", "touch_soft", "servo_strain")] + [end]) - c["at"]
        if name == "boost":
            more["seconds"] = min(2.6, max(1.2, end - c["at"] + 0.3))
        if name == "siren":
            more["seconds"] = end - c["at"] + 0.2
        if name == "static" and c["cut"] == "S39a":
            more["seconds"] = end - c["at"]
        key = (name, i % 30, tuple(sorted(more.items())))
        if name == "servo_low":
            x, mark = F.servo(1, -5, True)
        elif key in kept:
            x, mark = kept[key]
        else:
            x, mark = kept[key] = getattr(F, name)(i, **more)
        x = stereo(x)
        x = x * db(LEVEL[name] - F.mass(x)) * c["gain"]
        place = WHERE[c["cut"]]
        m.put(lean(x, c["pan"] or 0.0), c["at"] - mark, "chart" if name in DRY and place == "chart" else place)
    chorus(m, f)
    return m


def chorus(m, f):
    first, sunk, till = f.at("S36"), f.at("S37"), f.at("S37", 3.6)
    beats = [first + k / 1.5 for k in range(-1, 60)]
    near = [t for t in beats if t < till - 0.1]
    grow = [1.0 if t >= first + 1.2 else 0.5 + 0.2 * k for k, t in enumerate(near)]
    x, o = F.chant(near, [20 + 22 * k if k < 3 else 84 for k in range(len(near))], grow)
    x = x * db(-11.5 - F.mass(x))
    t = np.arange(len(x)) / SR + o
    k = np.clip((t - sunk) / (till - sunk), 0, 1)
    dark = eq(x, ("lp", 380, 4), ("bell", 170, 4, 0.8))
    out = x * (db(-9 * k) * (1 - k) ** 1.1)[:, None] + dark * (np.sin(np.pi * np.minimum(1, k * 1.25) ** 0.7) * 0.8)[:, None]
    m.put(out.astype(np.float32), o, "snow", 3)
    a, b = f.at("S38a"), f.hit("S39b", "chant_die")
    far = [t for t in beats if a - 0.6 <= t < b - 0.2]
    x, o = F.chant(far, 84)
    x = eq(x, ("lp", 1500, 2), ("hp", 160, 2))
    x = x * db(-24 - F.mass(x))
    t = np.arange(len(x)) / SR + o
    x = x * np.clip(np.minimum((t - a + 0.02) / 0.04, (b + 0.6 - t) / 0.5), 0, 1).astype(np.float32)[:, None]
    m.put(x, o, "stand", 6)
    rest = [t for t in beats if t >= b - 0.2][:4]
    x, o = F.chant([rest[0], rest[1], rest[2], rest[3] + 0.12], [30, 14, 5, 1], [1.0, 0.75, 0.55, 0.42])
    x = eq(x, ("lp", 2600, 2)) * db(-19 - F.mass(x))
    m.put(x, o, "stand", 5)


def voices(f, score):
    m = Mix(score["total"] / score["fps"])
    cuts = score["cuts"]
    for s in score["say"]:
        x, sr = sf.read(os.path.join(VOICES, s["id"] + ".wav"), dtype="float32", always_2d=True)
        x = stereo(soxr.resample(x, sr, SR, quality="VHQ") if sr != SR else x)
        x = np.vstack([x, np.zeros((SR // 4, 2), np.float32)])
        cut = next(c["id"] for c in cuts if c["from"] - 1e-6 <= s["at"] < c["from"] + c["len"] - 1e-6)
        place, kind = WHERE[cut], s["id"][0]
        if kind == "N":
            x = eq(x, ("hp", 72, 2), ("bell", 210, 1.4, 0.8), ("bell", 3400, 1.2, 0.9), ("high", 7500, 1.5))
            x = squeeze(x, -25, 2.4, 0.006, 0.14)
            m.put(x * db(-21 - loud(x)), s["at"], "flat", -13)
        elif kind in "SR":
            y = eq(x, ("hp", 210 if kind == "S" else 380, 4), ("lp", 5400, 2), ("bell", 1500, 3.5, 0.9), ("bell", 2900, 2.5, 1.2))
            y = squeeze(y, -26, 3, 0.004, 0.12)
            p = float(np.abs(y).max())
            y = (np.tanh(y / p * 1.5) * p * 0.75).astype(np.float32)
            y = y + eq(x, ("hp", 110, 2), ("lp", 420, 2)) * (0.45 if kind == "S" else 0.0)
            m.put(y * db(-20.5 - loud(y)), s["at"], place, 2)
        elif kind == "A":
            y = F.speaker(squeeze(x, -26, 3, 0.004, 0.12))
            y = y * db(-20.5 - loud(y))
            m.put(y, s["at"], "arena", 5 if s["id"] != "A02" else 7)
            for k, (d, g) in enumerate(((0.21, -11), (0.43, -17))):
                m.lay(lean(eq(y, ("lp", 2400 - 700 * k, 2)), (-0.5, 0.5)[k]) * db(g), s["at"] + d)
        else:
            y = eq(x, ("hp", 110, 2), ("bell", 300, -1.5, 0.9), ("bell", 3600, 1.2, 0.9))
            y = squeeze(y, -25, 2.2, 0.006, 0.14)
            m.put(y * db(-21 - loud(y)), s["at"], place, {"stand": 4}.get(place, 0))
    return m


def airs(f, score):
    total = score["total"] / score["fps"]
    m = Mix(total)

    def lay(id, a, b, level, head=0.05, tail=0.08, span=(0.0, None), semi=0.0, tone=(), ride=None, key="", place=None):
        a, b = a - head / 2, min(total, b + tail / 2)
        x = F.bed(id, b - a, span[0], span[1], semi, key=key or f"{a:.1f}")
        x = eq(x, *tone) if tone else x
        x = x * db(level - loud(x))
        t = np.arange(len(x)) / SR
        g = np.sin(np.clip(np.minimum(t / head, (len(x) / SR - t) / tail), 0, 1) * np.pi / 2)
        if ride:
            g = g * db(np.interp(t + a, [p[0] for p in ride], [p[1] for p in ride]))
        m.put(x * g[:, None].astype(np.float32), a, place)

    near, wall = (("hp", 90, 2), ("lp", 9000, 2)), (("hp", 60, 2), ("lp", 430, 4))
    A, E = f.at, f.end

    def crowd(a, b, level, tone=near, **k):
        lay("130568", a, b, level, span=(0.6, 18.5), tone=tone, **k)
        lay("266191", a, b, level - 5, span=(0.5, None), tone=tone, **k)

    def hum(a, b, level, **k):
        lay("433860", a, b, level, tone=(("lp", 900, 2), ("hp", 45, 2)), **k)

    lay("197916", A("S01"), E("S01"), -41, head=0.5)
    lay("154858", A("S01"), E("S02b"), -44, head=0.5)
    lay("340727", A("S02a"), E("S02b"), -37, tone=(("lp", 1600, 2),))
    crowd(A("S03a"), E("S03c"), -30)
    crowd(A("S04"), E("S04"), -34)
    lay("243044", A("S05"), E("S05"), -37, tail=0.6)
    lay("154858", A("S05"), E("S05"), -44)
    lay("243044", A("T01"), E("T01"), -45, head=0.4, tail=0.3)
    crowd(A("S06a"), E("S06b"), -33)
    crowd(A("S07a"), E("S07a"), -38, wall)
    crowd(A("S08a"), E("S08b"), -39, wall)
    hum(A("S07a"), E("S07a"), -41)
    hum(A("S08a"), E("S08b"), -40)
    crowd(A("S09a"), E("S09c"), -33)

    lay("344678", A("S10"), E("S11d"), -40, head=0.6)
    lay("344678", A("S12a"), E("S12a"), -42)
    lay("344678", A("S12b"), E("S12c"), -50, tone=(("lp", 1500, 2),))
    hum(A("S12b"), E("S12c"), -43)
    lay("344678", A("S12d"), E("S12d"), -42)

    crowd(A("S13a"), E("S14"), -32, ride=[(A("S13a"), 0), (A("S13b", 1.6), -2), (A("S13b", 2.6), 3), (E("S14"), 0)])
    crowd(A("S15a"), E("S15a"), -39, wall)
    hum(A("S15a"), E("S15a"), -41)
    crowd(A("S15b"), E("S16b"), -33)
    crowd(A("S16c"), E("S16c"), -39, wall)
    hum(A("S16c"), E("S16c"), -41)
    crowd(A("S17"), E("S20a"), -35, ride=[(A("S17"), 0), (A("S18a"), -3), (A("S18b"), -8), (E("S18b"), -4), (A("S19", 0.4), 1), (E("S20a"), 0)])
    crowd(A("S21a"), E("S21a"), -37)
    crowd(A("S21b"), E("S21b"), -43, wall)
    crowd(A("S21c"), E("S21e"), -36, ride=[(A("S21c"), 0), (A("S21e", 1.4), 0), (A("S21e", 1.9), 5)])
    crowd(A("S21f"), E("S21f"), -30)

    lay("197916", A("S23a"), E("S23b"), -42)
    lay("197916", A("S24a"), E("S24b"), -50, tone=(("lp", 5000, 2),))
    lay("434344", A("S24a"), E("S24b"), -50, tone=(("lp", 500, 2),))
    clock(m, f)
    lay("330265", A("S25a"), f.hit("S25b", "fan_stop"), -37, tail=0.12, tone=(("lp", 5000, 2),))
    lay("197916", A("S25a"), E("S25b"), -48)

    lay("50057", A("S26a"), E("S26a"), -32)
    crowd(A("S26a"), E("S26a"), -38)
    lay("50057", A("S26b"), E("S26b"), -40, tone=(("lp", 900, 2),))
    lay("390849", A("S26c"), E("S26c"), -35)
    crowd(A("S26c"), E("S26c"), -39)
    lay("146033", A("S26d"), E("S26d"), -46)
    crowd(A("S26e"), E("S26e"), -35)
    lay("146033", A("S27a"), E("S27a"), -40)
    lay("146033", A("S27b"), E("S27b"), -52, tone=(("lp", 1500, 2),))
    hum(A("S27b"), E("S27b"), -43)
    lay("146033", A("S27c"), E("S27c"), -45)
    lay("369546", A("S28a"), E("S28b"), -44)

    lay("113173", A("S29a"), E("S29b"), -37, head=0.3)
    lay("154858", A("S29a"), E("S29b"), -46)
    lay("56234", A("S30a"), E("S30a"), -40, tail=0.6)
    lay("113173", A("S30a"), E("S30c"), -44, tone=(("lp", 1800, 2),), tail=0.5)
    lay("330265", A("S31"), f.hit("S31", "fan_stop"), -40, tail=0.12, semi=-4, tone=(("lp", 3000, 2),))

    S = [(A("S32a"), 0), (A("S33c"), 0), (A("S33d"), -2), (A("S33e", 0.6), 2), (E("S33e"), 1)]
    crowd(A("S32a"), E("S33e"), -33, ride=S)
    lay("214147", A("S33b", 0.5), E("S33e"), -38, head=0.4, tone=near, ride=[(A("S33b"), -4), (E("S33e"), 1)])
    lay("113175", A("S32a"), E("S33e"), -39)
    crowd(A("S34"), E("S34"), -42, wall)
    lay("113175", A("S34"), E("S34"), -46, tone=(("lp", 700, 2),))
    crowd(A("S35a"), E("S35b"), -33)
    lay("214147", A("S35a"), E("S35b"), -34, tone=near)
    sink = [(A("S37"), 0), (A("S37", 1.8), -9), (A("S37", 3.6), -30)]
    lay("214147", A("S36"), A("S37", 3.6), -35, tone=near, ride=sink)
    lay("113175", A("S36"), A("S37", 3.6), -41, ride=sink)
    lay("337692", A("S37", 1.5), E("S37"), -52, head=1.5)
    crowd(A("S38a"), A("S39b", 3.4), -43, (("hp", 120, 2), ("lp", 2400, 2)), ride=[(A("S38a"), 0), (A("S39b"), 0), (A("S39b", 1.2), -2), (A("S39b", 3.4), -16)], tail=0.6)
    lay("337692", A("S38a"), E("S40b"), -48, head=0.2)

    lay("337692", A("S41a"), E("S41e"), -44, head=0.4)
    lay("113175", A("S41a"), E("S41e"), -50, head=0.4)
    hum(A("S42a"), E("S42c"), -44, ride=[(A("S42a"), -4), (E("S42c"), 2)])
    lay("113175", A("S43a"), E("S43c"), -41)
    crowd(A("S43a"), E("S43c"), -42)
    for id in ("S44a", "S44b", "S44d", "S45a"):
        lay("180328", A(id), E(id), -45, head=0.8 if id == "S44a" else 0.1)
    for id in ("S44c", "S44e", "S45b"):
        hum(A(id), E(id), -46)
    lay("50056", A("S45d"), E("S45d"), -44)
    lay("361414", A("S46a"), E("S46c"), -41, tone=(("lp", 1500, 2),), ride=[(A("S46a"), 0), (A("S46c"), 1), (E("S46c"), -3)])
    lay("361414", A("S47a"), A("S47a", 3.6), -46, tail=1.6, tone=(("lp", 800, 2),))
    lay("337692", A("S47a"), E("S47c"), -54, head=1.0, tail=0.6)
    lay("154858", A("S48a"), E("S48a"), -50, head=1.0)
    lay("337692", A("S48a"), E("S48a"), -47, head=0.6)
    return m


def clock(m, f):
    x = F.cuts("253658", 0.03, 0.3, 0, 0.2)
    y = F.cuts("253658", 1.03, 1.3, 0, 0.2)
    a, b = f.at("S24a"), f.at("S25a")
    for k in range(6):
        z = (x, y)[k % 2]
        m.put(z * db(-29 - F.mass(z)), a + (b - a) * k / 6 - 0.02, "flat")


def tunes(f, score):
    m = Mix(score["total"] / score["fps"])
    for name, parts in W.perform(score).items():
        whole = loud(np.vstack([x for _, x in parts]))
        for o, x in parts:
            m.lay(x * db(TUNES[name] - whole), o)
    return m


def hold(n, spans, ahead=0.2, back=0.45):
    t = np.arange(0, n, 480) / SR
    k = np.zeros(len(t))
    for a, b, depth in spans:
        w = np.clip(np.minimum((t - a + ahead) / ahead, (b + back - t) / back), 0, 1)
        k = np.maximum(k, depth * w * w * (3 - 2 * w))
    return np.interp(np.arange(n), t * SR, db(-k)).astype(np.float32)[:, None]


def speechband(x):
    return eq(x, ("hp", 320, 4), ("lp", 5600, 4))


def short(x):
    return loud(np.vstack([x, np.zeros((max(0, SR // 2 - len(x)), 2), np.float32)]))


CLEAR = dict(N=9.5, S=10.0, R=10.0, I=10.5, A=9.0, D=10.0)
BASE = dict(effects=1.5, airs=2.0, tunes=5.0)
MOST = dict(effects=14.0, airs=8.0, tunes=13.0)
CLEARER = dict(N08=(13.0, 24.0), N18=(14.0, 20.0), N37=(13.0, 16.0), I10=(14.0, 17.0))


def deepest(id, k):
    return MOST[k] if id not in CLEARER else max(MOST[k], CLEARER[id][1])


def clearing(stems, score):
    band = {k: speechband(x) for k, x in stems.items()}
    spans = {k: [] for k in BASE}
    for s in score["say"]:
        a, b = int(s["at"] * SR), int((s["at"] + s["len"]) * SR)
        voice = short(band["voices"][a:b])
        want = CLEARER[s["id"]][0] if s["id"] in CLEARER else CLEAR[s["id"][0]]
        lost = 0.0
        while lost < 24:
            rest = sum(band[k][a:b] * db(-min(deepest(s["id"], k), BASE[k] + lost)) for k in BASE)
            if voice - short(rest) >= want:
                break
            lost += 0.5
        for k in BASE:
            spans[k].append((s["at"], s["at"] + s["len"], min(deepest(s["id"], k), BASE[k] + lost)))
    return spans


def carve(x, spans):
    low = eq(x, ("lp", 300, 2))
    return low * hold(len(x), [(a, b, d * 0.5) for a, b, d in spans]) + (x - low) * hold(len(x), spans)


def blend(stems, score):
    stems = dict(stems, airs=stems["airs"] * db(2.5))
    spans = clearing(stems, score)
    return dict(voices=stems["voices"], **{k: carve(stems[k], spans[k]) for k in BASE}), spans


def master(stems, f, score):
    parts, _ = blend(stems, score)
    parts["effects"] = ceiling(squeeze(parts["effects"], -11, 2.5, 0.002, 0.09), -6.0)
    parts["tunes"] = ceiling(parts["tunes"], -6.5)
    x = sum(parts.values())
    x = eq(x, ("hp", 27, 2))
    x = squeeze(x, -13, 1.7, 0.012, 0.22)
    gain = -16 - loud(x)
    y = ceiling(x * db(gain), -2.0)
    drop = 20 * np.log10((np.abs(x * db(gain)).max(axis=1)[: len(y) // 4800 * 4800].reshape(-1, 4800).max(axis=1) + 1e-6) / (np.abs(y).max(axis=1)[: len(y) // 4800 * 4800].reshape(-1, 4800).max(axis=1) + 1e-6))
    hot = np.argsort(-drop)[:12]
    print("gain", round(float(gain), 1), "limiter", [(round(float(i) / 10, 1), round(float(drop[i]), 1)) for i in sorted(hot)])
    return y


def main():
    score = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    parts = sys.argv[3].split(",") if len(sys.argv) > 3 else ["voices", "effects", "airs", "tunes", "master"]
    f = W.Film(score)
    os.makedirs(out, exist_ok=True)
    t = time.time()
    for name in parts:
        if name == "master":
            continue
        x = globals()[name](f, score).out()
        sf.write(os.path.join(out, name + ".wav"), x, SR, subtype="FLOAT")
        print(name, round(loud(x), 1), "LUFS", "peak", round(float(np.abs(x).max()), 3), round(time.time() - t, 1), flush=True)
    if "master" in parts:
        stems = {k: sf.read(os.path.join(out, k + ".wav"), dtype="float32", always_2d=True)[0] for k in ("voices", "effects", "airs", "tunes")}
        x = master(stems, f, score)
        sf.write(os.path.join(out, "film.wav"), x, SR, subtype="PCM_24")
        print("film", round(loud(x), 1), "LUFS", "peak", round(float(np.abs(x).max()), 3), round(time.time() - t, 1), flush=True)


if __name__ == "__main__":
    main()
