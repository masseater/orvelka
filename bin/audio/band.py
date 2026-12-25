import re

import numpy as np

from dsp import db, seeded
from players import bass, gtx
from stock import SR, number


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
        m = re.fullmatch(r"(?:([A-G](?:#|b)?\d)([58436o279k]?))?(!?)([msxhrb-])(\d+(?:\.\d+)?)", word)
        if not m:
            raise ValueError(word)
        n = float(m[5]) * step
        if m[4] not in "-r":
            root = number(m[1]) if m[1] else None
            out.append(dict(at=at, dur=n, notes=[root + k for k in SHAPE[m[2]]] if root is not None else [], art=m[4], hard=bool(m[3])))
        at += n
    return out, at


HOPS = (0, 1, -1)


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
            x, _ = kit[name].note(n, 0, rng, 0.0, int(rng.choice(HOPS)))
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
        x, _ = kit[("Mute_" if e["art"] == "m" else "Sus_") + ("Down" if down else "Up")].note(n, 0, rng, 0.0, int(rng.choice(HOPS)))
        lane.add(cut(x.mean(axis=1), e["dur"], 0.02), e["at"] + float(rng.normal(0.001, 0.0022)), db(float(rng.normal(0, 0.7))))
    return lane.x[:, 0]
