import functools
import glob
import json
import os
import re

import numpy as np
import soundfile as sf
import soxr

SR = 48000
HOME = os.environ["ORVELKA_STOCK"]
CACHE = os.path.join(HOME, "catalog")
os.makedirs(CACHE, exist_ok=True)
STEP = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}


def number(name):
    m = re.fullmatch(r"([a-gA-G])(#|b|s)?(-?\d)", name)
    if not m:
        raise ValueError(name)
    return 12 * (int(m[3]) + 1) + STEP[m[1].lower()] + {"#": 1, "s": 1, "b": -1, None: 0}[m[2]]


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


PITCH = {"bell": 1826.0, "glass": 1296.0, "steam": 409.0, "ping": 4645.0, "ship": 132.0, "buoy": 268.0, "rub": 234.2, "cornet": 524.9, "mute": 442.4, "clock": 1004.4}


def reach(voice, note):
    return float(12 * np.log2(hz(number(note)) / PITCH[voice]))


@functools.lru_cache(maxsize=6000)
def raw(path):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    return x, sr


@functools.lru_cache(maxsize=9000)
def load(path, semi=0.0, limit=0.0):
    x, sr = raw(path)
    if limit:
        x = x[: int(limit * sr)]
    ratio = 2 ** (semi / 12)
    if abs(sr * ratio - SR) > 1e-6:
        x = soxr.resample(x, sr * ratio, SR, quality="HQ")
    return x.astype(np.float32)


def envelope(x, win):
    m = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    n = len(m) // win
    if n == 0:
        return np.array([m.max() if len(m) else 0.0])
    return m[: n * win].reshape(n, win).max(axis=1)


def onset(path, floor=0.12):
    x, sr = raw(path)
    win = max(1, sr // 2000)
    e = envelope(x, win)
    if not len(e) or e.max() <= 0:
        return 0.0
    head = e[: int(0.6 * 2000)]
    hit = np.argmax(head > head.max() * floor)
    return max(0.0, hit * win / sr - 0.0015)


def pitch(path, guess, span=1.6, at=0.12, length=0.5):
    x, sr = raw(path)
    m = x.mean(axis=1)
    s = int((onset(path) + at) * sr)
    seg = m[s : s + int(length * sr)]
    if len(seg) < sr // 12:
        seg = m[int(onset(path) * sr) :]
    if len(seg) < 512:
        return None
    seg = seg - seg.mean()
    n = 1 << int(np.ceil(np.log2(len(seg) * 2)))
    f = np.fft.rfft(seg * np.hanning(len(seg)), n)
    ac = np.fft.irfft(np.abs(f) ** 2)
    f0 = hz(guess)
    lo, hi = int(sr / (f0 * 2 ** (span / 12))), int(np.ceil(sr / (f0 * 2 ** (-span / 12))))
    lo = max(2, lo)
    if hi + 2 >= len(ac) or hi - lo < 1:
        return None
    k = lo + int(np.argmax(ac[lo : hi + 1]))
    if ac[0] <= 0 or ac[k] / ac[0] < 0.15:
        return None
    a, b, c = ac[k - 1], ac[k], ac[k + 1]
    d = 0.5 * (a - c) / (a - 2 * b + c) if a - 2 * b + c else 0.0
    return 12 * np.log2(sr / (k + d) / f0)


def octave(path, guess):
    x, sr = raw(path)
    s = int((onset(path) + 0.12) * sr)
    seg = x[s : s + int(0.7 * sr)].mean(axis=1)
    if len(seg) < 2048:
        return 0.0
    f = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 18)) ** 2
    at = hz(guess) * (1 << 18) / sr
    band = lambda k: f[int(at * k * 0.975) : int(at * k * 1.025) + 2].max() if at * k * 1.03 < len(f) else 0.0
    return round(float(10 * np.log10((sum(band(k) for k in (1, 3, 5, 7)) + 1e-20) / (sum(band(k) for k in (2, 4, 6, 8)) + 1e-20))), 1)


def level(path, length=0.35):
    x, sr = raw(path)
    s = int(onset(path) * sr)
    seg = x[s : s + int(length * sr)]
    return float(20 * np.log10(np.sqrt((seg**2).mean()) + 1e-9)) if len(seg) else -120.0


def catalog(key, build):
    file = os.path.join(CACHE, key + ".json")
    if os.path.exists(file):
        return json.load(open(file))
    out = build()
    json.dump(out, open(file, "w"))
    return out


def tuned(files, parse, shift=0):
    out = []
    for p in sorted(files):
        got = parse(os.path.basename(p))
        if not got:
            continue
        note, vel, rr = got
        note += shift
        off = pitch(p, note)
        x, sr = raw(p)
        out.append(dict(path=p, note=note, vel=vel, rr=rr, cents=None if off is None else round(100 * off, 1), odd=octave(p, note), onset=round(onset(p), 5), db=round(level(p), 2), dur=round(len(x) / sr, 3)))
    return out


def find(pattern):
    return glob.glob(os.path.join(HOME, pattern), recursive=True)
