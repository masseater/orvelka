import functools
import re

import numpy as np

import amp
from dsp import ceiling, db, eq, pan, peak, punch, room, seeded, spread, squeeze, stereo, warm, wet
from players import Drums, bass, growly, gtx, vsco
from stock import SR, load, number


class Lane:
    def __init__(self, seconds, channels=1):
        self.x = np.zeros((int(seconds * SR), channels), np.float32)

    def add(self, x, at, gain=1.0):
        s = int(round(at * SR))
        x = x.reshape(len(x), -1)
        if s < 0:
            x, s = x[-s:], 0
        n = min(len(x), len(self.x) - s)
        if n > 0:
            self.x[s : s + n] += x[:n] * gain


def cut(x, seconds, fade=0.012):
    n = int(seconds * SR)
    if n >= len(x):
        return x
    f = min(int(fade * SR), n)
    y = x[:n].copy()
    ramp = np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    y[-f:] *= ramp if y.ndim == 1 else ramp[:, None]
    return y


SHAPE = {"": [0], "5": [0, 7], "8": [0, 7, 12], "4": [0, 5], "3": [0, 4], "k": [0, 3], "6": [0, 8], "9": [0, 9], "o": [0, 12], "2": [0, 2], "7": [0, 7, 10]}


def riff(text, bpm, start=0.0):
    step = 60 / bpm / 4
    at = start
    out = []
    for word in text.replace("|", " ").split():
        m = re.fullmatch(r"(?:([A-G](?:#|b)?\d)([58436o279k]?))?([msxhrb-])(\d+(?:\.\d+)?)(!?)", word)
        if not m:
            raise ValueError(word)
        n = float(m[4]) * step
        if m[3] not in "-r":
            root = number(m[1]) if m[1] else None
            out.append(dict(at=at, dur=n, notes=[root + k for k in SHAPE[m[2]]] if root is not None else [], art=m[3], hard=bool(m[5])))
        at += n
    return out, at


def guitar(events, seconds, side, layer=0):
    rng = seeded("guitar", side, layer)
    kit = {k: gtx(k) for k in ("Sus_Down", "Sus_Up", "Mute_Down", "Mute_Up", "Brush_Down", "Brush_Up", "Picking_Harmonics")}
    lane = Lane(seconds)
    down = True
    for i, e in enumerate(events):
        gap = e["at"] - (events[i - 1]["at"] if i else -9)
        down = True if gap > 0.16 else not down
        drift = float(rng.normal(0, 0.0028)) + layer * 0.0015
        nxt = events[i + 1]["at"] if i + 1 < len(events) else e["at"] + e["dur"]
        dur = max(0.05, min(e["dur"], nxt - e["at"]) + (0.004 if nxt - e["at"] <= e["dur"] + 0.002 else 0.0))
        swing = "Down" if down else "Up"
        if e["art"] == "x":
            x, _ = kit["Brush_" + swing].note(int(rng.integers(40, 52)), 0, rng) if kit["Brush_" + swing].rows else kit["Mute_" + swing].note(45, 0, rng)
            lane.add(cut(x[:, side], dur), e["at"] + drift, 0.6)
            continue
        name = {"m": "Mute_" + swing, "s": "Sus_" + swing, "b": "Sus_" + swing, "h": "Picking_Harmonics"}[e["art"]]
        for k, n in enumerate(e["notes"]):
            x, _ = kit[name].note(n, 0, rng)
            lag = k * float(rng.uniform(0.002, 0.005)) if down else (len(e["notes"]) - 1 - k) * 0.003
            lane.add(cut(x[:, side], dur - lag, 0.018 if e["art"] != "m" else 0.01), e["at"] + drift + lag, (1.0 if k == 0 else 0.86) * db(float(rng.normal(0, 0.5))) * (1.12 if e["hard"] else 1.0))
    return lane.x[:, 0]


def bassline(events, seconds):
    rng = seeded("bass")
    kit = {k: bass(k) for k in ("Sus_Down", "Sus_Up", "Mute_Down", "Mute_Up")}
    lane = Lane(seconds)
    down = True
    for i, e in enumerate(events):
        if e["art"] == "x":
            continue
        gap = e["at"] - (events[i - 1]["at"] if i else -9)
        down = True if gap > 0.16 else not down
        n = e["notes"][0]
        x, _ = kit[("Mute_" if e["art"] == "m" else "Sus_") + ("Down" if down else "Up")].note(n, 0, rng)
        lane.add(cut(x.mean(axis=1), e["dur"], 0.02), e["at"] + float(rng.normal(0.001, 0.0022)), db(float(rng.normal(0, 0.7))))
    return lane.x[:, 0]


PIECES = {
    "K": ("kick_24/kick", ("kick", "oh", "sn")),
    "S": ("snare_14/center", ("top", "btm", "oh")),
    "R": ("snare_14/rimshot", ("top", "btm", "oh")),
    "c": ("hihat_14/tc", ("cl", "oh")),
    "C": ("hihat_14/cl", ("cl", "oh")),
    "h": ("hihat_14/ho", ("cl", "oh")),
    "q": ("hihat_14/qo", ("cl", "oh")),
    "o": ("hihat_14/open", ("cl", "oh")),
    "p": ("hihat_14/chik", ("cl", "oh")),
    "1": ("tom_14/center", ("cl", "oh", "sn")),
    "2": ("tom_15/center", ("cl", "oh", "sn")),
    "3": ("tom_18/center", ("cl", "oh", "sn")),
    "4": ("tom_22/center", ("cl", "oh", "sn")),
    "r": ("ride_22/rd", ("cl", "oh")),
    "b": ("ride_22/bl", ("cl", "oh")),
    "A": ("crash_17/cr", ("cl", "oh")),
    "B": ("crash_sizzle_17/cr", ("cl", "oh")),
    "N": ("china_18/cn", ("cl", "oh")),
}
HATS = "cChqop"
BUS = {"K": "kick", "S": "snare", "R": "snare", "1": "tom1", "2": "tom2", "3": "tom3", "4": "tom4", "r": "ride", "b": "ride", "A": "crash", "B": "crash", "N": "crash"}


def beat(rows, bpm, start=0.0, steps=16):
    step = 60 / bpm * 4 / steps
    hits = []
    for piece, line in rows.items():
        cells = line.replace("|", "").replace(" ", "")
        for i, c in enumerate(cells):
            if c == ".":
                continue
            name = piece
            if piece == "H":
                name, vel = {"x": ("C", 0.62), "X": ("C", 0.86), "t": ("c", 0.45), "T": ("c", 0.7), "h": ("h", 0.7), "o": ("o", 0.8), "O": ("o", 0.98), "q": ("q", 0.72), "p": ("p", 0.6), "g": ("c", 0.22)}[c]
            else:
                vel = {"X": 1.0, "x": 0.84, "m": 0.66, "o": 0.5, "g": 0.2, "f": 0.3}.get(c)
                if vel is None:
                    vel = int(c) / 9
            hits.append((start + i * step, name, vel))
    return sorted(hits), start + max(len(l.replace("|", "").replace(" ", "")) for l in rows.values()) * step


def drums(hits, seconds, name="kit"):
    rng = seeded(name)
    kit = Drums()
    out = {}
    lane = lambda k, ch=1: out.setdefault(k, Lane(seconds, ch))
    hats = [at for at, p, _ in hits if p in HATS]
    for at, piece, vel in hits:
        folder, mics = PIECES[piece]
        v = float(np.clip(vel + rng.normal(0, 0.035), 0.02, 1.0))
        got = kit.hit(folder, mics, v, rng)
        when = at + float(rng.normal(0, 0.0022 if piece in "KSR" else 0.0034)) + (0.002 if piece in "SR" else 0.0)
        stop = None
        if piece in HATS:
            later = [h for h in hats if h > at + 0.01]
            stop = later[0] - at + 0.006 if later else None
        for mic, x in got.items():
            x = cut(x, stop, 0.03) if stop else x
            if mic == "oh":
                lane("oh", 2).add(stereo(x), when)
            elif mic == "sn":
                lane("sn").add(x.mean(axis=1), when)
            elif piece in HATS:
                lane("hat").add(x.mean(axis=1), when)
            elif mic == "btm":
                lane("wire").add(x.mean(axis=1), when)
            else:
                lane(BUS[piece]).add(x.mean(axis=1), when)
    return {k: (v.x if v.x.shape[1] == 2 else v.x[:, 0]) for k, v in out.items()}
