import functools
import glob
import os

import numpy as np
import soundfile as sf
from numba import njit
from scipy import signal

from stock import HOME, SR


def db(x):
    return 10 ** (x / 20)


def seeded(*key):
    n = 1469598103934665603
    for c in "|".join(map(str, key)).encode():
        n = ((n ^ c) * 1099511628211) % (1 << 64)
    return np.random.default_rng(n)


def biquad(kind, f, gain=0.0, q=0.707):
    a = 10 ** (gain / 40)
    w = 2 * np.pi * min(f, SR * 0.49) / SR
    c, s = np.cos(w), np.sin(w)
    al = s / (2 * q)
    r = 2 * np.sqrt(a) * al
    if kind == "bell":
        b, d = [1 + al * a, -2 * c, 1 - al * a], [1 + al / a, -2 * c, 1 - al / a]
    elif kind == "hp":
        b, d = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == "lp":
        b, d = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == "low":
        b = [a * ((a + 1) - (a - 1) * c + r), 2 * a * ((a - 1) - (a + 1) * c), a * ((a + 1) - (a - 1) * c - r)]
        d = [(a + 1) + (a - 1) * c + r, -2 * ((a - 1) + (a + 1) * c), (a + 1) + (a - 1) * c - r]
    elif kind == "high":
        b = [a * ((a + 1) + (a - 1) * c + r), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - r)]
        d = [(a + 1) - (a - 1) * c + r, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - r]
    else:
        raise ValueError(kind)
    return np.r_[np.array(b) / d[0], 1.0, d[1] / d[0], d[2] / d[0]]


def eq(x, *bands):
    sos = []
    for kind, f, *rest in bands:
        if kind in ("hp", "lp"):
            sos += [biquad(kind, f, q=0.5412), biquad(kind, f, q=1.3066)] if rest and rest[0] == 4 else [biquad(kind, f)]
        else:
            sos.append(biquad(kind, f, *rest))
    return signal.sosfilt(np.array(sos), x, axis=0).astype(np.float32)


@njit(cache=True)
def follow(level, attack, release):
    out = np.empty_like(level)
    y = 0.0
    for i in range(len(level)):
        v = level[i]
        y = v + (y - v) * (attack if v > y else release)
        out[i] = y
    return out


def peak(x):
    return np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)


def times(x, g):
    return (x * (g[:, None] if x.ndim == 2 else g)).astype(np.float32)


def squeeze(x, threshold, ratio, attack=0.01, release=0.12, knee=6.0, key=None, mix=1.0, makeup=0.0):
    over = 20 * np.log10(peak(x if key is None else key).astype(np.float64) + 1e-7) - threshold
    soft = np.where(over <= -knee / 2, 0.0, np.where(over >= knee / 2, over, (over + knee / 2) ** 2 / (2 * knee)))
    cut = follow(soft * (1 - 1 / ratio), np.exp(-1 / (attack * SR)), np.exp(-1 / (release * SR)))
    return times(x, db(makeup - cut) * mix + 1 - mix)


def punch(x, attack=0.0, sustain=0.0, fast=0.002, slow=0.04):
    p = peak(x).astype(np.float64)
    hold = np.exp(-1 / (0.12 * SR))
    a = 20 * np.log10((follow(p, np.exp(-1 / (fast * SR)), hold) + 1e-5) / (follow(p, np.exp(-1 / (slow * SR)), hold) + 1e-5))
    b = 20 * np.log10((follow(p, 0.0, np.exp(-1 / (0.4 * SR))) + 1e-5) / (follow(p, 0.0, hold) + 1e-5))
    g = np.clip(a, 0, 12) / 12 * attack + np.clip(b, 0, 24) / 24 * sustain
    return times(x, db(g))


def warm(x, drive):
    g = db(drive)
    y = signal.resample_poly(x, 4, 1, axis=0) * g
    y = np.tanh(y + 0.08 * y * np.abs(y))
    return (signal.resample_poly(y, 1, 4, axis=0)[: len(x)] / np.tanh(g) if g > 1 else signal.resample_poly(y, 1, 4, axis=0)[: len(x)] / g).astype(np.float32)


def ceiling(x, top=-1.0, ahead=0.004, release=0.08):
    p = peak(signal.resample_poly(x, 4, 1, axis=0))[: len(x) * 4].reshape(-1, 4).max(axis=1)
    need = np.minimum(1.0, db(top) / np.maximum(np.maximum(p, peak(x)), 1e-9))
    n = int(ahead * SR)
    low = np.lib.stride_tricks.sliding_window_view(np.r_[np.ones(n), need, np.ones(n)], 2 * n + 1).min(axis=1)
    ease = 1 - follow((1 - low).astype(np.float64), 0.0, np.exp(-1 / (release * SR)))
    w = np.hanning(n + 2)[1:-1]
    smooth = signal.fftconvolve(np.r_[np.ones(n), ease, np.full(n, ease[-1])], w / w.sum(), "same")[n : n + len(x)]
    return times(x, smooth)


@functools.lru_cache(maxsize=None)
def room(name, seconds=0.0, pre=0.0, low=180, high=9000):
    x, sr = sf.read(glob.glob(os.path.join(HOME, "rooms", "**", name), recursive=True)[0], dtype="float32", always_2d=True)
    assert sr == SR
    p = int(np.argmax(peak(x)))
    x = x[max(0, p - 48) :]
    x = x[: int(seconds * SR)] if seconds else x
    fade = min(len(x), SR // 4)
    x = x * np.r_[np.ones(len(x) - fade), np.cos(np.linspace(0, np.pi / 2, fade)) ** 2][:, None]
    x = eq(x, ("hp", low), ("lp", high))
    x = x / np.sqrt((x**2).sum(axis=0).mean())
    return np.vstack([np.zeros((int(pre * SR), 2), np.float32), x]).astype(np.float32)


def stereo(x):
    return x if x.ndim == 2 and x.shape[1] == 2 else np.repeat(x.reshape(len(x), 1), 2, axis=1)


def wet(x, ir):
    x = stereo(x)
    return np.stack([signal.oaconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], axis=1).astype(np.float32)


def pan(x, p):
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    m = x.mean(axis=1) if x.ndim == 2 else x
    return np.stack([m * np.cos(a), m * np.sin(a)], axis=1).astype(np.float32) * np.float32(np.sqrt(2) * 0.7071)


def spread(x, width):
    x = stereo(x)
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * width
    return np.stack([m + s, m - s], axis=1).astype(np.float32)


def rms(x):
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)
