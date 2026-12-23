import functools
import glob
import json
import os

import numpy as np
import soundfile as sf
import soxr
from numba import njit
from scipy import signal

from dsp import biquad, ceiling, db, eq, peak, seeded, squeeze, stereo, times, warm, wet
from stock import SR

BASE = os.environ["ORVELKA_CLIPS"]
USED = {}
WHERE = {"f": "fsd/raw/{}.wav", "o": "oga/packs/{}", "g": "guns/Prepared SFX Library/{}", "v": "stock/vsco/{}", "s": "stock/{}", "i": "ir/palimpsest/{}"}


def file(spec):
    kind, name = spec.split(":", 1)
    hit = glob.glob(os.path.join(BASE, glob.escape(WHERE[kind].format(name)) if "*" not in name else WHERE[kind].format(name)), recursive=True)
    if not hit:
        raise FileNotFoundError(spec)
    return sorted(hit)[0]


@functools.lru_cache(maxsize=400)
def clip(spec):
    x, sr = sf.read(file(spec), dtype="float32", always_2d=True)
    x = stereo(x[:, :2] if x.shape[1] > 1 else x)
    x = soxr.resample(x, sr, SR, quality="VHQ") if sr != SR else x
    x = signal.sosfiltfilt(signal.butter(2, 24, "hp", fs=SR, output="sos"), x, axis=0).astype(np.float32)
    return x / max(1e-6, float(np.abs(x).max()))


def envelope(x, ms=1.0):
    w = max(1, int(SR * ms / 1000))
    p = peak(stereo(x))
    n = len(p) // w
    return p[: n * w].reshape(n, w).max(axis=1)


def starts(x, floor=-22, gap=0.12):
    e = envelope(x)
    hot = e > e.max() * db(floor)
    out, last = [], -1e9
    for i in np.flatnonzero(hot):
        if i / 1000 - last > gap:
            out.append(i / 1000)
        last = i / 1000
    return out


def fade(x, head=0.0006, tail=0.02):
    x = x.copy()
    a, b = max(1, int(head * SR)), min(len(x), max(1, int(tail * SR)))
    x[:a] *= np.linspace(0, 1, a, dtype=np.float32)[: len(x[:a]), None]
    x[len(x) - b :] *= (np.cos(np.linspace(0, np.pi / 2, b)) ** 2).astype(np.float32)[:, None]
    return x


def take(spec, dur=None, at=None, semi=0.0, hit=0, floor=-22, lead=0.0015, tail=None, clean=0.0, skip=0.0):
    USED[spec] = USED.get(spec, 0) + 1
    x = clip(spec)
    if at is None:
        s = starts(x, floor)
        at = s[min(hit, len(s) - 1)] - lead + skip
    a = max(0, int(at * SR))
    k = 2 ** (semi / 12)
    x = x[a : a + int((dur or 30) * k * SR) + 64]
    if clean:
        x = hush(x, clean)
    if semi:
        x = soxr.resample(x, SR * k, SR, quality="VHQ")
    x = x[: int(dur * SR)] if dur else x
    x = x / max(1e-6, float(np.abs(x).max()))
    return fade(x, tail=tail if tail is not None else min(0.25, 0.35 * len(x) / SR))


def hush(x, depth=18.0, n=1024):
    f, t, z = signal.stft(x.T, SR, nperseg=n, noverlap=n * 3 // 4)
    m = np.abs(z)
    floor = np.percentile(m, 12, axis=2, keepdims=True) * 2.2
    g = np.clip((m - floor) / (m + 1e-12), db(-depth), 1)
    _, y = signal.istft(z * g, SR, nperseg=n, noverlap=n * 3 // 4)
    y = y.T[: len(x)].astype(np.float32)
    return np.vstack([y, np.zeros((len(x) - len(y), 2), np.float32)]) if len(y) < len(x) else y


def curve(points, n):
    t = np.arange(n) / SR
    return np.interp(t, [p[0] for p in points], [p[1] for p in points])


def bend(x, points, dur=None):
    x = stereo(x)
    top = 2 ** (max(p[1] for p in points) / 12)
    up = soxr.resample(x, SR, SR * 4, quality="HQ")
    n = int((dur or len(x) / SR * 4) * SR)
    pos = np.cumsum(2 ** (curve(points, n) / 12)) * 4
    keep = pos < len(up) - 2
    pos = pos[keep]
    if top > 1:
        up = signal.sosfiltfilt(signal.butter(6, 0.46 * SR / top, "lp", fs=SR * 4, output="sos"), up, axis=0)
    i = pos.astype(int)
    f = (pos - i)[:, None]
    return (up[i] * (1 - f) + up[i + 1] * f).astype(np.float32)


def vol(x, points):
    return times(stereo(x), db(curve(points, len(x))))


def decay(x, t60, hold=0.0):
    t = np.maximum(0, np.arange(len(x)) / SR - hold)
    return times(stereo(x), 10 ** (-3 * t / t60))


def swell(x, seconds, power=2.0):
    n = min(len(x), int(seconds * SR))
    g = np.ones(len(x))
    g[:n] = np.linspace(0, 1, n) ** power
    return times(stereo(x), g)


def back(x):
    return stereo(x)[::-1].copy()


def pad(x, seconds):
    n = int(seconds * SR)
    x = stereo(x)
    return np.vstack([x, np.zeros((n - len(x), 2), np.float32)]) if len(x) < n else x[:n]


def unit(x):
    x = stereo(x)
    return x / max(1e-6, float(np.abs(x).max()))


def layer(*parts):
    parts = [(stereo(p[0]), p[1] if len(p) > 1 else 0.0, p[2] if len(p) > 2 else 0.0) for p in parts]
    n = max(len(x) + int(ms * SR / 1000) for x, _, ms in parts)
    out = np.zeros((n, 2), np.float32)
    for x, g, ms in parts:
        a = int(ms * SR / 1000)
        out[a : a + len(x)] += x * db(g)
    return out


def through(x, body, mix=1.0, length=0.6):
    b = stereo(body)[: int(length * SR)]
    f = np.fft.rfft(b, 1 << 17, axis=0)
    b = b / np.sqrt((np.abs(f) ** 2).mean(axis=0).max())
    x = stereo(x)
    w = np.stack([signal.oaconvolve(x[:, c], b[:, c]) for c in (0, 1)], axis=1)
    w = w / max(1e-6, np.abs(w).max()) * np.abs(x).max()
    out = np.zeros_like(w)
    out[: len(x)] = x * (1 - mix)
    return (out + w * mix).astype(np.float32)


def hall(pattern, seconds, low):
    path = glob.glob(os.path.join(BASE, "ir/palimpsest/*", pattern))[0]
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    assert sr == SR
    at = int(np.argmax(peak(x)))
    x = x[at + int(0.004 * SR) :][: int(seconds * SR)]
    t = np.linspace(0, 1, len(x))
    x = eq(x, ("hp", low), ("lp", 7500)) * (np.cos(t * np.pi / 2) ** 1.2)[:, None]
    return (x / np.sqrt((x**2).sum(axis=0).mean())).astype(np.float32)


def carry(x, gain=-11.0, seconds=1.1, low=280):
    x = stereo(x)
    far = wet(pad(x, len(x) / SR + seconds), hall("03 Number 3 Covered Slip/03b-#3Ground-ST450*Stereo-BURST.wav", seconds, low))
    return layer((x, 0), (far, gain))


def tight(x, f=140):
    sos = signal.butter(4, f, "lp", fs=SR, output="sos")
    low = signal.sosfiltfilt(sos, x, axis=0)
    return (x - low + low.mean(axis=1, keepdims=True)).astype(np.float32)


def wide(x, k):
    x = stereo(x)
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * k
    return np.stack([m + s, m - s], axis=1).astype(np.float32)


def scatter(x, ms=9.0, key=0):
    x = stereo(x)
    r = seeded("scatter", key)
    n = int(ms * SR / 1000)
    kernel = np.zeros((n, 2), np.float32)
    for c in (0, 1):
        for _ in range(9):
            kernel[r.integers(0, n), c] += r.choice([-1, 1]) * r.uniform(0.2, 0.5)
        kernel[0, c] += 1
    return np.stack([signal.oaconvolve(x[:, c], kernel[:, c])[: len(x)] for c in (0, 1)], axis=1).astype(np.float32)


def coil(x, seconds=0.1, f0=900.0, power=1.2, rising=False):
    x = stereo(x)
    n = 1 << int(np.ceil(np.log2(len(x) + seconds * SR * 1.6)))
    f = np.fft.rfftfreq(n, 1 / SR)
    lag = seconds / (1 + (f / f0) ** power)
    lag = seconds - lag if rising else lag
    turn = np.exp(-2j * np.pi * np.cumsum(lag) * (f[1] - f[0]))
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * turn[:, None], n, axis=0)[: len(x) + int(seconds * SR * 1.1)].astype(np.float32)


@njit(cache=True)
def sieve(x, f, k, sr):
    out = np.empty((x.shape[0], x.shape[1], 3), np.float32)
    for c in range(x.shape[1]):
        a, b = 0.0, 0.0
        for i in range(x.shape[0]):
            g = np.tan(np.pi * min(f[i], 0.45 * sr) / sr)
            r = 1 / (1 + g * (g + k[i]))
            v3 = x[i, c] - b
            v1 = r * a + r * g * v3
            v2 = b + g * v1
            a, b = 2 * v1 - a, 2 * v2 - b
            out[i, c, 0] = v2
            out[i, c, 1] = v1
            out[i, c, 2] = x[i, c] - k[i] * v1 - v2
    return out


def sweep(x, points, q=2.0, kind="band", twice=False):
    x = stereo(x)
    f = np.exp(curve([(t, np.log(v)) for t, v in points], len(x)))
    k = np.full(len(x), 1 / q)
    pick = dict(low=0, band=1, high=2)[kind]
    y = sieve(x, f, k, SR)[:, :, pick]
    if kind == "band":
        y = y / q**0.5
    return sieve(y.copy(), f, k, SR)[:, :, pick] / (q**0.5 if kind == "band" else 1) if twice else y


def even(x, smooth=1 / 3, amount=1.0, lo=60, hi=14000):
    x = stereo(x)
    n = 1 << int(np.ceil(np.log2(len(x) * 2)))
    z = np.fft.rfft(x, n, axis=0)
    f = np.fft.rfftfreq(n, 1 / SR)
    m = np.sqrt((np.abs(z) ** 2).mean(axis=1))
    e = np.r_[0, np.cumsum(m**2)]
    a = np.clip((f * 2 ** (-smooth / 2) / f[1]).astype(int), 0, len(m) - 1)
    b = np.clip((f * 2 ** (smooth / 2) / f[1]).astype(int) + 1, 1, len(m))
    s = np.sqrt((e[b] - e[a]) / np.maximum(1, b - a)) + 1e-9
    band = (f > lo) & (f < hi)
    g = np.where(band, (1 / s) ** amount, 0)
    ease = np.clip(np.log2(np.maximum(f, 1) / lo), 0, 1) * np.clip(np.log2(hi / np.maximum(f, 1)) * 2, 0, 1)
    y = np.fft.irfft(z * (g * ease)[:, None], n, axis=0)[: len(x)]
    return (y / max(1e-9, np.abs(y).max())).astype(np.float32)


def loop(x, seconds, cross=0.4):
    x = stereo(x)
    n, c = int(seconds * SR), int(cross * SR)
    x = x[: n + c]
    if len(x) < n + c:
        raise ValueError("短い")
    w = np.sin(np.linspace(0, np.pi / 2, c))[:, None].astype(np.float32)
    head = x[:c] * w + x[n : n + c] * np.sqrt(1 - w**2)
    return np.vstack([head, x[c:n]]).astype(np.float32)


def level(x):
    k = np.array([biquad("high", 1500, 4.0, 0.707), biquad("hp", 38, q=0.5)])
    y = signal.sosfilt(k, stereo(x), axis=0)
    w = int(0.1 * SR)
    p = np.convolve((y**2).sum(axis=1), np.ones(w) / w)
    return float(10 * np.log10(p.max() + 1e-12))


def finish(x, want=-16.0, seconds=None, glue=2.0, drive=2.0, top=-1.5, low=30):
    x = eq(stereo(x), ("hp", low))
    x = x / max(1e-6, np.abs(x).max()) * db(-3)
    if glue:
        x = squeeze(x, -16, glue, attack=0.008, release=0.09)
    x = tight(x)
    if drive:
        x = warm(x * db(-3), drive)
    if seconds:
        x = x[: int(seconds * SR)]
    e = envelope(x, 5)
    live = np.flatnonzero(e > e.max() * db(-58))
    x = x[: min(len(x), int((live[-1] + 2) * 0.005 * SR))]
    x = fade(x, tail=min(0.12, 0.3 * len(x) / SR))
    for _ in range(3):
        x = ceiling(x * db(want - level(x)), top)
    return x


def credits(path):
    json.dump(dict(sorted(USED.items())), open(path, "w"), indent=0)
