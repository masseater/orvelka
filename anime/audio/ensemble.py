import functools
import os
import re
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools/audio"))

from band import Lane, cut
from dsp import db, eq, pan, room, seeded, squeeze, stereo, wet
from orch import bloom, speak
from players import Keys
from stock import HOME, SR, catalog, find, hz, level, load, number, octave, onset, raw

FORCE = {"ppp": 0, "pp": 1, "p": 2, "mp": 3, "mf": 4, "f": 5, "ff": 6, "fff": 7}
NOTE = re.compile(r"(?:^|_)([A-G]#?)(\d)(?=_|\.)")
V = "vsco/"
LONG = dict(
    vln=("Strings/Violin Section/susVib", 12), vla=("Strings/Viola Section/susvib", 12), vc=("Strings/Cello Section/susvib", 12), cb=("Strings/Solo Contrabass/SusVib", 12),
    solo=("Strings/Solo Violin/Arco Vib", 0), vlntrem=("Strings/Violin Section/Trem", 12), vlatrem=("Strings/Viola Section/trem", 12), vctrem=("Strings/Cello Section/trem", 12), cbtrem=("Strings/Solo Contrabass/Trem", 12),
    cl=("Woodwinds/Clarinet/susLong", 12), bn=("Woodwinds/Bassoon/vib", 12), bnsus=("Woodwinds/Bassoon/sus", 12), fl=("Woodwinds/Flute/susvib", 12), flx=("Woodwinds/Flute/expvib", 12), ob=("Woodwinds/Oboe/Vib", 12),
    horn=("Brass/F Horn/sus", 12), tpt=("Brass/Trumpet/sus", 12), tbn=("Brass/Tenor Trombone/sus", 12), tba=("Brass/Tuba/sus", 12),
)
SHORT = dict(
    vln=("Strings/Violin Section/Spic", 12), vla=("Strings/Viola Section/spic", 12), vc=("Strings/Cello Section/spic", 12), cb=("Strings/Solo Contrabass/Spic", 12), solo=("Strings/Solo Violin/spic", 12),
    cl=("Woodwinds/Clarinet/stac", 12), bn=("Woodwinds/Bassoon/stac", 12), fl=("Woodwinds/Flute/stac", 12), ob=("Woodwinds/Oboe/Stacc", 12),
    horn=("Brass/F Horn/stac", 12), tpt=("Brass/Trumpet/stac", 12), tbn=("Brass/Tenor Trombone/stac", 12), tba=("Brass/Tuba/stac", 12),
)
PLUCK = dict(
    vlnpizz=("Strings/Violin Section/Pizz", 12), vlapizz=("Strings/Viola Section/pizz", 12), vcpizz=("Strings/Cello Section/pizzT", 12), cbpizz=("Strings/Solo Contrabass/Pizz", 12), solopizz=("Strings/Solo Violin/Pizz", 0),
    harp=("Strings/Harp", 0), glock=("Percussion/Glock", 12), xylo=("Percussion/Xylo", 12), marimba=("Percussion/Marimba", 12),
)
LEAD = dict(vln=0.05, vla=0.05, vc=0.05, cb=0.05, solo=0.035, vlntrem=0.03, vlatrem=0.03, vctrem=0.03, cbtrem=0.03, cl=0.03, bn=0.02, bnsus=0.02, fl=0.03, flx=0.03, ob=0.025, horn=0.02, tpt=0.012, tbn=0.012, tba=0.02)
TAIL = dict(vln=0.24, vla=0.24, vc=0.24, cb=0.22, solo=0.2, vlntrem=0.22, vlatrem=0.22, vctrem=0.22, cbtrem=0.22, cl=0.12, bn=0.12, bnsus=0.12, fl=0.14, flx=0.14, ob=0.11, horn=0.18, tpt=0.13, tbn=0.15, tba=0.16)
BITE = dict(vln=-9, vla=-9, vc=-8, cb=-8, horn=-9, tpt=-9, tbn=-8, tba=-7)


def read(name):
    m = NOTE.search(name)
    if not m or not name.endswith(".wav"):
        return None
    rest = name[m.end() :].lower()
    v = re.search(r"_v(\d)", rest)
    f = re.search(r"_(ppp|pp|p|mp|mf|f|ff|fff)(?=[_.])", rest)
    r = re.search(r"rr(\d+)", rest)
    return number(m[1] + m[2]), int(v[1]) if v else FORCE[f[1]] if f else 0, int(r[1]) if r else 1


BARS = ("glock", "xylo", "marimba")


def heard(path, note, plain):
    x, sr = raw(path)
    a = int((onset(path) + 0.1) * sr)
    seg = x[a : a + int(0.8 * sr)].mean(axis=1)
    if len(seg) < sr // 20:
        seg = x[int(onset(path) * sr) :].mean(axis=1)
    n = 1 << 19
    m = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
    best = None
    for h in (1,) if plain else (1, 2, 3):
        f = hz(note) * h
        lo, hi = (int(f * 2 ** (c / 1200) / sr * n) for c in (-130, 130))
        if hi >= len(m):
            break
        k = lo + int(np.argmax(m[lo:hi]))
        if k in (lo, hi - 1):
            continue
        p, q, r = np.log(m[k - 1 : k + 2] + 1e-12)
        got = (float(m[k]) / (1 + 0.15 * (h - 1)), 1200 * np.log2((k + 0.5 * (p - r) / (p - 2 * q + r + 1e-12)) * sr / n / f))
        if best is None or got[0] > best[0]:
            best = got
    return None if best is None else round(float(best[1]), 1)


def tuned(files, parse, shift=0, plain=False):
    out = []
    for p in sorted(files):
        got = parse(os.path.basename(p))
        if not got:
            continue
        note, vel, rr = got
        note += shift
        cents = heard(p, note, plain)
        if cents is not None and abs(cents) > 60:
            note, cents = note + int(np.sign(cents)), round(cents - 100 * np.sign(cents), 1)
        x, sr = raw(p)
        out.append(dict(path=p, note=note, vel=vel, rr=rr, cents=cents, odd=octave(p, note), onset=round(onset(p), 5), db=round(level(p), 2), dur=round(len(x) / sr, 3)))
    return out


@functools.lru_cache(maxsize=None)
def book(kind, short=False):
    if kind == "piano":
        def parse(n):
            m = re.fullmatch(r"Player_dyn(\d)_rr(\d)_(\d+)\.wav", n)
            return m and (21 + 2 * int(m[3]), int(m[1]), int(m[2]))

        rows = catalog("cine_piano", lambda: tuned(find(V + "Keys/Upright Piano/*.wav"), parse))
    else:
        path, shift = (SHORT if short else LONG).get(kind) or PLUCK[kind]
        rows = catalog("cine_" + kind + ("_short" if short else ""), lambda: tuned(find(V + path + "/*.wav"), read, shift, kind in BARS))
    keys = Keys(rows)
    keys.even = {}
    for v in keys.layers:
        own = sorted((r["note"], r["db"]) for r in keys.rows if r["vel"] == v)
        n, d = np.array([o[0] for o in own], float), np.array([o[1] for o in own])
        for r in keys.rows:
            if r["vel"] == v:
                w = np.exp(-(((n - r["note"]) / 7) ** 2))
                keys.even[r["path"]] = float(np.clip((w * d).sum() / w.sum() - r["db"], -7, 7)) * 0.85
    top = max((r["db"] for r in keys.rows), default=0)
    keys.base = {v: float(np.median([r["db"] for r in keys.rows if r["vel"] == v])) - top for v in keys.layers}
    return keys


def fetch(keys, note, vel, rng, detune=0.0):
    r = keys.choose(note, vel, rng)
    c = r["cents"] if r["cents"] is not None and abs(r["cents"]) < 70 else 0.0
    semi = round(note - r["note"] - c / 100 + detune, 3)
    x = load(r["path"], semi)[int(r["onset"] / 2 ** (semi / 12) * SR) :]
    want = -30 * (1 - vel) ** 1.25
    return stereo(x), r, db(keys.even[r["path"]] + (want - keys.base[r["vel"]]) * 0.75), semi


def shape(points, t):
    return float(np.interp(t, [p[0] for p in points], [p[1] for p in points]))


def play(events, seconds, kind, key="", players=1, vel=0.6, where=0.0, width=0.5, dyn=None, bite=None, loose=0.007):
    rng = seeded("ensemble", kind, key)
    long, short = book(kind), book(kind, True) if kind in SHORT else None
    lead, tail = LEAD[kind], TAIL[kind]
    nip = BITE.get(kind, -90) if bite is None else bite
    out = np.zeros((int(seconds * SR), 2), np.float32)
    rows = sorted(events, key=lambda e: e["at"])
    for p in range(players):
        lane = Lane(seconds, 2)
        detune = float(rng.normal(0, 0.045)) if players > 1 else 0.0
        side = where + (p - (players - 1) / 2) * width / max(1, players - 1) if players > 1 else where
        for i, e in enumerate(rows):
            v = vel if dyn is None else shape(dyn, e["at"])
            v = float(np.clip(v * (1.16 if "!" in e["mods"] else 1.0) * rng.uniform(0.95, 1.04), 0.02, 0.995))
            at = e["at"] + float(np.clip(rng.normal(0.0, loose), -0.02, 0.02))
            quick = short is not None and (e["dur"] < 0.2 or "'" in e["mods"])
            if quick or (nip > -40 and "h" not in e["mods"]):
                x, r, g, semi = fetch(short, e["note"], v, rng, detune)
                pace = 2 ** (semi / 12)
                lane.add(cut(x, max(0.25, min(0.9, e["dur"] + 0.22)), 0.12), at - min(0.06, speak(r["path"]) / pace), g * db(0 if quick else nip))
            if quick:
                continue
            x, r, g, semi = fetch(long, e["note"], v, rng, detune)
            slur = i > 0 and "h" in e["mods"]
            early = min(0.1, bloom(r["path"]) * 0.7) + lead * 0.3
            hold = e["dur"] + early + tail * 0.6
            y = cut(x, hold, tail).copy()
            if slur:
                skip = int(min(0.09, 0.03 + bloom(r["path"]) * 0.5) * SR)
                y = y[skip:]
                n = int(0.055 * SR)
                y[:n] *= np.sin(np.linspace(0, np.pi / 2, n, dtype=np.float32))[:, None]
            if e.get("arc"):
                y *= db(np.interp(np.linspace(0, 1, len(y)), [0, 0.45, 1], e["arc"])).astype(np.float32)[:, None]
            lane.add(y, at - (0.03 if slur else early), g)
        out += pan(lane.x, side) if players == 1 else np.stack([lane.x[:, 0] * (1 - max(0, side)), lane.x[:, 1] * (1 + min(0, side))], axis=1)
    return out / np.sqrt(players)


RING = dict(vlnpizz=0.5, vlapizz=0.6, vcpizz=0.9, cbpizz=1.0, solopizz=0.5, harp=2.6, glock=2.2, xylo=0.8, marimba=1.0, piano=0.35)


def pluck(events, seconds, kind, key="", vel=0.6, where=0.0, spread=0.0, dyn=None, ring=None, loose=0.006, roll=0.0):
    rng = seeded("pluck", kind, key)
    keys = book(kind)
    out = np.zeros((int(seconds * SR), 2), np.float32)
    ring = RING[kind] if ring is None else ring
    lanes = {}
    group = {}
    for e in events:
        group.setdefault(round(e["at"], 4), []).append(e)
    for at in sorted(group):
        for k, e in enumerate(sorted(group[at], key=lambda e: e["note"])):
            v = vel if dyn is None else shape(dyn, e["at"])
            v = float(np.clip(v * (1.18 if "!" in e["mods"] else 1.0) * rng.uniform(0.92, 1.06), 0.02, 0.995))
            x, r, g, _ = fetch(keys, e["note"], v, rng)
            hold, tail = e["dur"] + ring, min(ring * 0.9, 1.6)
            if e.get("till") and e["till"] - e["at"] + 0.09 < hold:
                hold = e["till"] - e["at"] + 0.09
                tail = min(tail, hold * 0.6, 0.3)
            y = cut(x, hold, tail)
            side = float(np.clip(where + spread * (e["note"] - 62) / 24, -0.9, 0.9))
            lane = lanes.setdefault(round(side, 1), Lane(seconds, 2))
            lane.add(y, e["at"] + k * roll + float(np.clip(rng.normal(0, loose), -0.015, 0.015)), g)
    for side, lane in lanes.items():
        out += np.stack([lane.x[:, 0] * (1 - max(0, side)), lane.x[:, 1] * (1 + min(0, side))], axis=1)
    return out


TOKEN = re.compile(r"(-|(?:[A-G](?:#|b)?\d)(?:\+[A-G](?:#|b)?\d)*)([!'h]*):(\d+(?:\.\d+)?)")


class Sheet:
    def __init__(self, bars, steps=12):
        self.bars, self.steps = list(bars), steps

    @classmethod
    def steady(cls, start, bars, seconds=1.5, steps=12):
        return cls([start + i * seconds for i in range(bars + 1)], steps)

    def at(self, bar, step=0.0):
        b = bar + step / self.steps
        i = int(np.clip(np.floor(b + 1e-9), 0, len(self.bars) - 2))
        return self.bars[i] + (b - i) * (self.bars[i + 1] - self.bars[i])

    def line(self, text, bar=0, shift=0, **more):
        out = []
        for i, cell in enumerate(c for c in text.split("|") if c.strip()):
            pos = 0.0
            for word in cell.split():
                m = TOKEN.fullmatch(word)
                if not m:
                    raise ValueError(f"{word} in {cell}")
                n = float(m[3])
                if m[1] != "-":
                    a = self.at(bar + i, pos)
                    for q in m[1].split("+"):
                        out.append(dict(at=a, dur=self.at(bar + i, pos + n) - a, note=number(q) + shift, mods=m[2], **more))
                pos += n
            if abs(pos - self.steps) > 1e-6:
                raise ValueError(f"小節 {i} の長さ {pos}: {cell}")
        return out


ROOMS = dict(hall="03a-#3Mezz-DPA4061-BURST.wav", far="03b-#3Ground-ST450*Stereo-BURST.wav", yarn="02b-TYS-ST450-Stereo-BURST.wav", parlor="06e_CHouse-2ndFl_LargeBedRoom_DPA4061-Stereo-48K-BURST.wav", hull="05a_Ocelot_Front-DPA4061-Stereo-48K-BURST.wav", mess="04a-Cavalier_RearMess01-DPA4061-BURST.wav", ropery="01-Ropery-ST450-Stereo-BURST.wav", shelter="07a-AirRaidShelterCentre-DPA 4061-Stereo-48K-BURST.wav", landing="06d_CHouse-2ndFl_Landing_DPA4061-Stereo-48K-BURST.wav")


def space(x, name, gain, seconds=0.0, pre=0.012, low=180, high=8000):
    return wet(x, room(ROOMS[name], seconds, pre, low, high)) * db(gain)


def loud(x):
    from scipy import signal

    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], stereo(x), axis=0)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
    n, h = 19200, 4800
    s = np.vstack([np.zeros((1, 2)), np.cumsum(y**2, axis=0)])
    a = np.arange(0, max(1, len(y) - n), h)
    p = ((s[np.minimum(a + n, len(y))] - s[a]) / n).sum(axis=1)
    p = p[p > 10 ** ((-70 + 0.691) / 10)]
    if not len(p):
        return -99.0
    p = p[p > p.mean() / 10]
    return float(-0.691 + 10 * np.log10(p.mean()))


def seat(x, want):
    now = loud(x)
    return stereo(x) * db(want - now) if now > -90 else stereo(x)


@functools.lru_cache(maxsize=None)
def files(pattern):
    got = sorted(find(V + pattern))
    if not got:
        raise FileNotFoundError(pattern)
    return got


def strike(rows, seconds, key=""):
    rng = seeded("strike", key)
    lane = Lane(seconds, 2)
    last = {}
    for at, pattern, gain, semi, length in rows:
        got = files(pattern)
        k = int(rng.integers(len(got)))
        if len(got) > 1 and last.get(pattern) == k:
            k = (k + 1) % len(got)
        last[pattern] = k
        x = load(got[k], round(semi + float(rng.normal(0, 0.05)), 2))[int(onset(got[k]) / 2 ** (semi / 12) * SR) :]
        x = x / max(1e-6, float(np.abs(x).max()))
        lane.add(stereo(cut(x, length, min(0.4, length * 0.5))), at + float(np.clip(rng.normal(0, 0.003), -0.008, 0.008)), db(gain + float(rng.normal(0, 0.4))))
    return lane.x


__all__ = ["HOME", "SR", "Sheet", "book", "cut", "db", "eq", "np", "pan", "loud", "play", "pluck", "seat", "seeded", "space", "squeeze", "stereo", "strike"]
