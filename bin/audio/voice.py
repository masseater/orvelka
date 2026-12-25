import functools
import glob
import os

import numpy as np
import soundfile as sf
import soxr
from scipy import signal

from dsp import db, eq, pan, seeded
from fx import clip
from stock import HOME, SR, hz

STEP = {"C": 0, "D": 2, "E": 4, "Fs": 6, "Gs": 8, "As": 10}
VOWEL = dict(a="ah", e="eh", i="ee", o="oh", u="oo")


@functools.lru_cache(maxsize=None)
def shelf():
    out = {}
    for p in sorted(glob.glob(os.path.join(HOME, "choir", "?", "*.wav"))):
        part, vowel, force, name = os.path.basename(p)[:-4].split("_")
        out.setdefault((part, vowel, force), []).append((12 * int(name[-1]) + 12 + STEP[name[:-1]], p))
    return out


@functools.lru_cache(maxsize=None)
def sung(path, note):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = eq(soxr.resample(x, sr, SR, quality="VHQ"), ("hp", 70))
    win = np.hanning(int(0.16 * SR))
    env = np.sqrt(signal.oaconvolve((x**2).mean(axis=1), win / win.sum(), "same").clip(1e-12))
    mid = float(np.median(env[int(1.2 * SR) : int(4.8 * SR)]))
    ready = int(np.argmax(env > mid * db(-8)))
    level = np.clip(mid / env, db(-4), db(7))
    level[:ready] = level[ready]
    return (x / mid * level[:, None]).astype(np.float32), ready


@functools.lru_cache(maxsize=None)
def drift(path, note, start, seconds):
    x, ready = sung(path, note)
    a = ready + int(start * SR)
    seg = x[a : a + int(seconds * SR)].mean(axis=1)
    n = 1 << 19
    s = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n)) ** 2
    f = np.fft.rfftfreq(n, 1 / SR)
    top = bottom = 0.0
    for k in range(1, 7):
        near = (f > hz(note - 0.7) * k) & (f < hz(note + 0.7) * k)
        w = s[near].sum()
        top += w * 12 * np.log2((f[near] * s[near]).sum() / w / (hz(note) * k))
        bottom += w
    return top / bottom


@functools.lru_cache(maxsize=4000)
def pitched(path, note, want, start, seconds):
    x, ready = sung(path, note)
    ratio = 2 ** ((want - note - drift(path, note, start, seconds)) / 12)
    return soxr.resample(x, SR * ratio, SR, quality="HQ").astype(np.float32), int(ready / ratio)


def ramp(n, up=True):
    return np.sin(np.linspace(0, np.pi / 2, n)) if up else np.cos(np.linspace(0, np.pi / 2, n))


def part(out, notes, cast, key):
    who, shift, gain, side, force = cast
    rng = seeded("sing", key, *cast)
    lean = float(rng.normal(0, 0.03))
    books = shelf()
    last = {}
    for i, e in enumerate(notes):
        want = e["note"] + shift
        loud = "!" in e["mods"]
        page = books[who, VOWEL[e.get("vowel", "o")], {"f": "f", "mf": "f" if loud else "mf", "p": "mf" if loud else "p"}[force]]
        near = sorted((abs(m - want), m, p) for m, p in page)
        near = [q for q in near if q[0] <= near[0][0]]
        _, m, path = near[last.get(want, -1) + 1 & len(near) - 1] if len(near) > 1 else near[0]
        last[want] = last.get(want, -1) + 1
        if abs(want - m) > 2:
            continue
        before = notes[i - 1] if i else None
        after = notes[i + 1] if i + 1 < len(notes) else None
        tied = before is not None and "h" in e["mods"] and e["at"] - before["at"] - before["dur"] < 0.03
        flows = after is not None and "h" in after["mods"] and after["at"] - e["at"] - e["dur"] < 0.03
        joins = after is not None and after["at"] - e["at"] - e["dur"] < 0.03
        span = (1.0, 3.0) if tied else (0.05, min((0.7, 1.4, 2.8), key=lambda q: abs(q - e["dur"])))
        x, ready = pitched(path, m, round(want + lean, 3), *span)
        at = e["at"] + float(rng.normal(0, 0.007))
        rise = 0.085 if tied else 0.045
        fall = 0.085 if flows else 0.11 if joins else float(rng.uniform(0.2, 0.3))
        head = ready + int(rng.uniform(0.9, 1.9) * SR) if tied else ready
        lead = 0.05 if tied else 0.03
        n = int((e["dur"] + lead + (0.035 if flows else 0.0) + fall) * SR)
        y = x[head : head + n].copy()
        n = len(y)
        a, b = int(rise * SR), min(n, int(fall * SR))
        shape = np.ones(n)
        if not tied:
            t = np.arange(n) / SR
            shape *= 1 + (0.45 if loud else 0.12) * np.exp(-t / 0.16)
        shape[:a] *= ramp(a)
        shape[n - b :] *= ramp(b, False)
        s = int((at - lead) * SR)
        k = max(0, -s)
        end = min(len(out), s + n)
        if end > s + k:
            out[s + k : end] += y[k : end - s] * shape[k : end - s, None].astype(np.float32) * np.float32(db(gain))


def choir(notes, seconds, cast, key="crew"):
    out = np.zeros((int(seconds * SR), 2), np.float32)
    notes = sorted(notes, key=lambda e: e["at"])
    for c in cast:
        x = np.zeros_like(out)
        part(x, notes, c, key)
        l, r = np.cos((c[3] + 1) * np.pi / 4) * np.sqrt(2), np.sin((c[3] + 1) * np.pi / 4) * np.sqrt(2)
        out += x * np.array([l, r], np.float32)
    return out


HEY = ("f:45603", "f:45604", "f:45605")


@functools.lru_cache(maxsize=None)
def hey(k, semi):
    x = soxr.resample(clip(HEY[k]).mean(axis=1), SR * 2 ** (semi / 12), SR, quality="VHQ")
    e = np.abs(x)
    first = int(np.argmax(e > e.max() * 0.12))
    x = x[max(0, first - 200) :]
    return (x / np.sqrt(np.mean(x[: int(0.25 * SR)] ** 2))).astype(np.float32)


def hail(events, seconds, key="crew"):
    out = np.zeros((int(seconds * SR), 2), np.float32)
    rng = seeded("hail", key)
    for i, e in enumerate(events):
        base = (e["note"] - 62) * 0.35
        for j in range(5):
            x = hey((i + j) % 3, round(base + [-0.6, 1.1, -2.4, 0.4, -4.2][j] + float(rng.normal(0, 0.25)), 2))
            s = int((e["at"] + max(0.0, float(rng.normal(0.008, 0.008)))) * SR)
            n = min(len(x), len(out) - s)
            if n > 0:
                out[s : s + n] += pan(x[:n], [-0.75, 0.75, -0.3, 0.35, 0.0][j]) * db([-1, -1, 0, -2, 1][j])
    return out
