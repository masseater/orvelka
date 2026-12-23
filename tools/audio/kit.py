import functools
import glob
import os
import re

import numpy as np
from scipy import signal

from band import Lane, cut
from dsp import db, eq, peak, punch, room, seeded, spread, squeeze, stereo, warm, wet
from stock import CACHE, HOME, SR, catalog, envelope, load, raw

PIECES = {
    "K": ("KDrumR", "KDrumL"),
    "S": ("Snare",),
    "R": ("SnareRimShot",),
    "g": ("SnareRest",),
    "c": ("HihatClosed",),
    "h": ("HihatSemiOpen",),
    "o": ("HihatOpen",),
    "p": ("HihatPedal",),
    "r": ("RideR",),
    "b": ("RideRBell",),
    "A": ("CrashL",),
    "B": ("CrashR",),
    "D": ("CrashRXtra",),
    "N": ("ChinaL",),
    "M": ("ChinaR",),
    "z": ("SplashL",),
    "y": ("SplashR",),
    "x": ("CrashLStopped",),
    "1": ("Tom1",),
    "2": ("Tom2",),
    "3": ("FTom1",),
    "4": ("FTom2",),
}
HATS = "chop"
CLOSE = {"K": ("kin", "kout"), "S": ("top", "wire"), "R": ("top", "wire"), "g": ("top", "wire"), "c": ("hat",), "h": ("hat",), "o": ("hat",), "p": ("hat",), "r": ("ride",), "b": ("ride",), "1": ("tom1",), "2": ("tom2",), "3": ("tom3",), "4": ("tom4",)}


def survey(name):
    out = []
    for p in sorted(glob.glob(os.path.join(HOME, "crocell", name, "samples", "*.flac"))):
        x, sr = raw(p)
        k = 5 if x.shape[1] > 5 else 0
        e = envelope(signal.sosfilt(signal.butter(4, 1800, "hp", fs=sr, output="sos"), x[:, k : k + 1] if k else x[:, :2], axis=0), sr // 2000)
        top = float(e.max())
        head = int(np.argmax(e > top * 0.08))
        loud = float(20 * np.log10(np.sqrt((x[int(head / 2000 * sr) :][: sr // 12, k:] ** 2).mean()) + 1e-9)) if k else float(20 * np.log10(np.sqrt((x[int(head / 2000 * sr) :][: sr // 4, :2] ** 2).mean()) + 1e-9))
        out.append(dict(path=p, onset=max(0.0, head / 2000 - 0.001), lead=min(0.001, head / 2000), db=round(loud, 2)))
    return sorted(out, key=lambda r: r["db"])


class Kit:
    def __init__(self):
        self.last = {}

    @functools.lru_cache(maxsize=None)
    def rows(self, name):
        rows = catalog("crocell_lead_" + name, lambda: survey(name))
        top = np.percentile([r["db"] for r in rows], 92)
        return [dict(r, rel=r["db"] - top) for r in rows]

    def pick(self, name, vel, rng):
        rows = self.rows(name)
        want = 24 * np.log10(np.clip(vel, 0.03, 1.0))
        near = sorted(range(len(rows)), key=lambda i: abs(rows[i]["rel"] - want))[:5]
        used = self.last.get(name, [])
        free = [i for i in near if i not in used] or near
        i = free[int(rng.integers(min(3, len(free))))]
        self.last[name] = (used + [i])[-3:]
        r = rows[i]
        return r, db(float(np.clip(want - r["rel"], -9, 5)))


def perform(hits, seconds, key="kit"):
    rng = seeded(key)
    kit = Kit()
    out = {}
    lane = lambda k, ch=1: out.setdefault(k, Lane(seconds, ch))
    hats = [at for at, p, _ in hits if p in HATS]
    foot = 0
    lastkick = -9.0
    for at, piece, vel in hits:
        names = PIECES[piece]
        name = names[0]
        if piece == "K":
            foot = 1 - foot if at - lastkick < 0.16 else 0
            lastkick = at
            name = names[foot]
        v = float(np.clip(vel * (1 + rng.normal(0, 0.03)), 0.03, 1.0))
        row, gain = kit.pick(name, v, rng)
        x = load(row["path"])[int(row["onset"] * SR) :]
        loose = 0.0011 if piece in "KSR" else 0.002
        when = at - row["lead"] + float(np.clip(rng.normal(0, loose), -2.5 * loose, 2.5 * loose))
        stop = None
        if piece in HATS:
            later = [h for h in hats if h > at + 0.01]
            stop = later[0] - at + 0.004 if later else None
        elif piece in "1234":
            stop = 0.75 if piece in "12" else 1.1
        x = cut(x, stop, 0.03 if piece in HATS else 0.3) if stop else x
        lane("oh", 2).add(x[:, :2], when, gain)
        lane("amb", 2).add(x[:, 2:4], when, gain)
        lane("ohc").add(x[:, 4], when, gain)
        for c, bus in enumerate(CLOSE.get(piece, ())):
            y = x[:, 5 + c]
            if piece in "SRgK" or piece in "1234":
                y = cut(y, 0.42 if piece in "SRg" else 0.36 if piece == "K" else 0.9, 0.2)
            lane(bus).add(y, when, gain)
    return {k: (v.x if v.x.shape[1] == 2 else v.x[:, 0]) for k, v in out.items()}


def beat(song, bar, rows):
    out = []
    for piece, text in rows.items():
        cells = text.replace("|", "").replace(" ", "")
        if len(cells) != 16:
            raise ValueError(f"{piece}: {len(cells)} {text}")
        for i, c in enumerate(cells):
            if c == ".":
                continue
            name, vel = piece, None
            if piece == "H":
                name, vel = {"x": ("h", 0.62), "X": ("h", 0.9), "t": ("c", 0.55), "T": ("c", 0.85), "o": ("o", 0.75), "O": ("o", 1.0), "g": ("c", 0.3), "p": ("p", 0.7)}[c]
            elif c == "d":
                out.append((song.at(bar, i + 0.5), name, 0.5))
                vel = 0.6
            else:
                vel = {"X": 1.0, "x": 0.8, "m": 0.62, "o": 0.45, "g": 0.2}[c] if not c.isdigit() else int(c) / 9
            out.append((song.at(bar, i), name, vel))
    return out


def lag(a, b, most=0.006):
    n = int(most * SR)
    c = signal.correlate(b, a, "full")
    mid = len(a) - 1
    w = c[mid - n : mid + n + 1]
    k = int(np.argmax(np.abs(w))) - n
    return k, float(np.sign(w[k + n]))


def shift(x, n):
    if n == 0:
        return x
    y = np.zeros_like(x)
    if n > 0:
        y[n:] = x[:-n]
    else:
        y[:n] = x[-n:]
    return y


def settle(d):
    n = len(d["oh"])
    get = lambda k: d.get(k, np.zeros(n, np.float32))
    top = get("top")
    p = int(np.argmax(np.abs(top)))
    a, b = max(0, p - 200), p + 3000
    out = dict(d)
    if np.abs(top).max() > 0:
        for k in ("oh", "ohc"):
            m = d[k][a:b].mean(axis=1) if d[k].ndim == 2 else d[k][a:b]
            sos = signal.butter(2, [150, 2500], "bp", fs=SR, output="sos")
            t, s = lag(signal.sosfilt(sos, top[a:b]), signal.sosfilt(sos, m))
            out[k] = shift(d[k], -t) * s
        t, s = lag(top[a:b], get("wire")[a:b], 0.002)
        out["wire"] = get("wire") * -1.0 if s < 0 else get("wire")
    return out


def mix(d, wood=None, dry=1.0):
    n = len(d["oh"])
    d = settle(d)
    get = lambda k: d.get(k, np.zeros(n, np.float32))
    level = lambda x, want: x * db(want) / max(1e-6, float(np.percentile(peaks(x), 85)))
    kick = get("kin") * 1.0 + get("kout") * 0.8
    kick = eq(kick, ("hp", 50, 4), ("bell", 72, 4.5, 1.2), ("bell", 125, -2.0, 1.2), ("bell", 360, -9.0, 0.8), ("bell", 1000, -3.0, 1.0), ("bell", 3800, 6.0, 0.9), ("high", 7500, 4.0))
    kick = squeeze(punch(kick, 5, -3), -20, 4, 0.006, 0.07)
    snare = get("top") + get("wire") * 0.55
    snare = eq(snare, ("hp", 125), ("bell", 205, 3.5, 1.3), ("bell", 480, -4.0, 1.1), ("bell", 950, -2.5, 1.2), ("bell", 4300, 4.0, 0.8), ("high", 9000, 4.0))
    snare = squeeze(punch(snare, 4, 3), -22, 4, 0.005, 0.09)
    snare = warm(level(snare, -6), 4) * 1.0
    toms = np.zeros((n, 2), np.float32)
    for k, side, low, box in (("tom1", -0.45, 135, 430), ("tom2", -0.1, 110, 400), ("tom3", 0.35, 82, 360), ("tom4", 0.6, 66, 330)):
        if k not in d:
            continue
        x = eq(d[k], ("hp", 56, 4), ("bell", low, 5.0, 1.2), ("bell", box, -8.0, 0.8), ("bell", 4200, 6.0, 0.8), ("high", 9000, 2.0))
        x = level(squeeze(x, -22, 3, 0.008, 0.12), -7)
        toms += np.stack([x * (1 - max(0, side)), x * (1 + min(0, side))], axis=1)
    over = eq(get("oh") if "oh" in d else np.zeros((n, 2), np.float32), ("hp", 420, 4), ("bell", 1100, -2.0, 1.0), ("bell", 3200, -1.5, 1.2), ("high", 9000, 2.5))
    over = squeeze(over, -26, 2.2, 0.012, 0.14)
    hall = eq(d["amb"], ("hp", 90), ("bell", 420, -5.0, 0.8), ("high", 7000, 1.0))
    hall = squeeze(level(hall, -8), -26, 8, 0.004, 0.13)
    hat = eq(get("hat"), ("hp", 700, 4), ("bell", 7500, 2.0, 0.8))
    ride = eq(get("ride"), ("hp", 500, 4), ("bell", 5200, 2.0, 0.8))
    snare2 = np.stack([snare, snare], axis=1)
    parts = {
        "kick": np.stack([level(kick, -5.5)] * 2, axis=1),
        "snare": snare2 * db(-0.5),
        "toms": toms,
        "over": level(over, -10.5),
        "room": level(hall, -14.0),
        "hat": level(np.stack([hat * 0.62, hat], axis=1), -24) if np.abs(hat).max() > 0 else np.zeros((n, 2), np.float32),
        "ride": level(np.stack([ride, ride * 0.7], axis=1), -22) if np.abs(ride).max() > 0 else np.zeros((n, 2), np.float32),
    }
    if wood is not None:
        send = parts["snare"] * 0.5 + parts["toms"] * 0.35
        parts["plate"] = wet(eq(send, ("hp", 260), ("lp", 7500)), wood) * db(-19)
    return parts


def peaks(x):
    p = peak(x)
    w = SR // 20
    m = p[: len(p) // w * w].reshape(-1, w).max(axis=1)
    return m[m > m.max() * 0.1] if m.max() > 0 else np.array([1.0])


def bus(parts, crush=0.35):
    x = sum(parts.values())
    x = squeeze(x, -13, 2.0, 0.02, 0.12)
    hard = squeeze(x, -26, 8, 0.003, 0.09)
    hard = hard / max(1e-6, float(np.abs(hard).max())) * float(np.abs(x).max())
    return x + hard * crush * 0.6
