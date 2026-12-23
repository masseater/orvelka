import functools
import glob
import os

import numpy as np
import soundfile as sf
import soxr
from numba import njit
from scipy import signal

from dsp import db, eq, pan, seeded
from stock import CACHE, HOME, SR, hz

VOWELS = "aeiou"


@njit(cache=True)
def yin(x, sr, hop, win, lo, hi):
    n = max(1, (len(x) - win - hi) // hop)
    f = np.zeros(n)
    a = np.ones(n)
    d = np.zeros(hi + 1)
    for k in range(n):
        s = k * hop
        c = 0.0
        d[0] = 1.0
        for t in range(1, hi + 1):
            e = 0.0
            for i in range(0, win, 2):
                v = x[s + i] - x[s + i + t]
                e += v * v
            c += e
            d[t] = e * t / c if c > 0 else 1.0
        best = -1
        for t in range(lo, hi):
            if d[t] < 0.12 and d[t] <= d[t + 1]:
                best = t
                break
        if best < 0:
            best = lo + int(np.argmin(d[lo:hi]))
        den = d[best - 1] - 2 * d[best] + d[best + 1]
        o = 0.5 * (d[best - 1] - d[best + 1]) / den if den != 0 else 0.0
        f[k] = sr / (best + o)
        a[k] = d[best]
    return f, a


def track(x):
    y = signal.resample_poly(x, 1, 4).astype(np.float64)
    return yin(y, SR / 4, SR // 400, int(SR * 0.0075), int(SR / 4 / 620), int(SR / 4 / 62))


def tones(path):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    x = soxr.resample(x, sr, SR, quality="VHQ") if sr != SR else x
    x = signal.sosfiltfilt(signal.butter(3, 70, "hp", fs=SR, output="sos"), x).astype(np.float32)
    f, a = track(x)
    hop = SR // 100
    e = np.sqrt(np.array([np.mean(x[i * hop : i * hop + hop] ** 2) for i in range(len(f))]) + 1e-12)
    loud = 20 * np.log10(e)
    ok = (a < 0.2) & (loud > loud.max() - 24)
    m = 69 + 12 * np.log2(np.maximum(f, 1) / 440)
    out = []
    s = None
    for i in range(len(f) + 1):
        if i < len(f) and ok[i] and (s is None or abs(m[i] - np.median(m[s : i + 1][-25:])) < 1.6):
            s = i if s is None else s
        else:
            if s is not None and i - s > 60:
                mid = float(np.median(m[s + 12 : i - 8]))
                if 43 < mid < 70:
                    a0, b0 = s * hop, i * hop
                    seg = x[a0:b0].copy()
                    out.append((mid, seg / np.sqrt(np.mean(seg**2)), f[s:i].copy(), float(np.std(m[s + 12 : i - 8]))))
            s = i if i < len(f) and ok[i] else None
    return out


@njit(cache=True)
def marks(x, f, hop, sr):
    out = []
    n = len(x)
    p = int(sr / f[min(20, len(f) - 1)])
    lo = min(n - 1, 12 * hop)
    at = lo + int(np.argmax(x[lo : lo + p]))
    while at < n - 2 * p:
        out.append(at)
        p = int(sr / f[min(len(f) - 1, at // hop)])
        a, b = at + int(p * 0.82), at + int(p * 1.18)
        if b >= n:
            break
        at = a + int(np.argmax(x[a:b]))
    return np.array(out)


@functools.lru_cache(maxsize=None)
def singers(style):
    out = {}
    for p in sorted(glob.glob(os.path.join(HOME, "vocal", f"m*_long_{style}_?.wav"))):
        who, _, _, v = os.path.basename(p)[:-4].split("_")
        rows = []
        for mid, x, f, wob in tones(p):
            low = signal.sosfiltfilt(signal.butter(2, 900, "lp", fs=SR, output="sos"), x)
            k = marks(low.astype(np.float64), f, SR // 100, SR)
            if len(k) > 40:
                rows.append((mid, x, f / hz(mid), k))
        if rows:
            out.setdefault(who, {})[v] = rows
    return out


@njit(cache=True)
def grains(out, x, k, wob, hop, f, start, sr, gain, seed, a, b):
    t = 0.0
    n = len(f)
    j = seed % (b - a - 2) + a
    step = 1
    pos = float(k[j])
    while t < n - 1:
        i = int(t)
        near = j
        while near + 1 < b and abs(k[near + 1] - pos) < abs(k[near] - pos):
            near += 1
        while near - 1 >= a and abs(k[near - 1] - pos) < abs(k[near] - pos):
            near -= 1
        j = near
        c = k[j]
        w = k[j + 1] - k[j] if j + 1 < len(k) else k[j] - k[j - 1]
        p = sr / (f[i] * wob[min(len(wob) - 1, c // hop)])
        g = gain[i] * np.sqrt(p / w)
        for q in range(-w, w):
            s = start + i + q
            if 0 <= s < len(out) and 0 <= c + q < len(x):
                out[s] += x[c + q] * g * (0.5 + 0.5 * np.cos(np.pi * q / w))
        t += p
        pos += p * step
        if pos >= k[b - 1]:
            pos = 2.0 * k[b - 1] - pos
            step = -1
        elif pos <= k[a]:
            pos = 2.0 * k[a] - pos
            step = 1


def whisper(x, rng):
    n = 1024
    f, t, z = signal.stft(x, SR, nperseg=n, noverlap=n * 3 // 4)
    _, y = signal.istft(np.abs(z) * np.exp(2j * np.pi * rng.random(z.shape)), SR, nperseg=n, noverlap=n * 3 // 4)
    y = signal.sosfilt(signal.butter(2, 500, "hp", fs=SR, output="sos"), y[: len(x)])
    return (y / (np.sqrt(np.mean(y**2)) + 1e-9)).astype(np.float32)


def smooth(points, n, ease=0.5):
    out = np.empty(n)
    for (t0, a), (t1, b) in zip(points[:-1], points[1:]):
        i, j = int(t0), min(n, int(t1))
        if j > i:
            u = np.linspace(0, 1, j - i)
            out[i:j] = a + (b - a) * (0.5 - 0.5 * np.cos(np.pi * u))
    last = min(n, int(points[-1][0]))
    out[last:] = points[-1][1]
    return out


def sing(out, bank, who, notes, rng, detune=0.0, late=0.0, level=1.0, breath=0.35):
    mine = bank[who]
    groups = []
    for e in notes:
        if groups and e["at"] - (groups[-1][-1]["at"] + groups[-1][-1]["dur"]) < 0.03 and "h" not in e["mods"]:
            groups[-1].append(e)
        else:
            groups.append([e])
    for g in groups:
        begin = g[0]["at"] + late + float(rng.normal(0, 0.008))
        end = g[-1]["at"] + g[-1]["dur"] + late + float(rng.normal(0, 0.02))
        n = int((end - begin) * SR)
        if n < 2400:
            continue
        line = []
        shout = "!" in g[0]["mods"]
        for i, e in enumerate(g):
            at = (e["at"] + late - begin) * SR
            slide = float(rng.uniform(0.045, 0.085)) * SR
            if i == 0:
                line += [(0, e["note"] - (float(rng.uniform(0.3, 1.1)) if not shout else -1.0)), (float(rng.uniform(0.06, 0.11)) * SR, e["note"])]
            else:
                line += [(max(line[-1][0] + 1, at - slide * 0.6), g[i - 1]["note"]), (at + slide * 0.4 + 2, e["note"])]
        if "v" in g[-1]["mods"]:
            line += [(max(line[-1][0] + 1, n - 0.16 * SR), g[-1]["note"]), (n, g[-1]["note"] - 4)]
        f = hz(smooth(line, n) + detune / 100)
        for i, e in enumerate(g):
            v = e.get("vowel", "o")
            rows = mine.get(v) or mine.get("o") or next(iter(mine.values()))
            row = min(rows, key=lambda r: abs(r[0] - e["note"]) + float(rng.uniform(0, 0.5)))
            _, x, wob, k = row
            s0 = 0 if i == 0 else int((e["at"] + late - begin - 0.02) * SR)
            s1 = n if i == len(g) - 1 else int((e["at"] + e["dur"] + late - begin + 0.02) * SR)
            s0, s1 = max(0, s0), min(n, s1)
            amp = np.ones(s1 - s0)
            a = int((0.035 if i == 0 else 0.04) * SR)
            b = int((0.07 if i == len(g) - 1 else 0.04) * SR)
            amp[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[: len(amp)] if a <= len(amp) else 1
            amp[-b:] *= np.cos(np.linspace(0, np.pi / 2, min(b, len(amp))))
            soft = 0.72 + 0.28 * np.minimum(1, np.arange(len(amp)) / (0.12 * SR)) if not shout else 1.18 - 0.4 * np.minimum(1, np.arange(len(amp)) / (0.22 * SR))
            amp = amp * soft * level * (1.0 if "!" not in e["mods"] else 1.25)
            lo, hi = int(len(k) * 0.08), int(len(k) * 0.9)
            grains(out, x, k, wob, SR // 100, f[s0:s1], int(begin * SR) + s0, SR, amp, int(rng.integers(1 << 30)), lo, hi)
            if i == 0 and breath:
                m = int(0.11 * SR)
                c = int(k[lo])
                w = whisper(x[c : c + m * 3], rng)[:m]
                env = np.interp(np.arange(m) / SR, [0, 0.022, 0.05, 0.11], [0, 1, 0.65, 0])
                p = int((begin - 0.045) * SR)
                if p > 0:
                    out[p : p + m] += (w * env * breath * level)[: max(0, len(out) - p)]


def choir(notes, seconds, style="forte", key="crew", take=0, shift=0, who=None, detune=9.0, late=0.012, breath=0.35, width=0.85, near=None):
    bank = singers(style)
    names = who or sorted(bank, key=lambda w: int(w[1:]))
    out = np.zeros((int(seconds * SR), 2), np.float32)
    moved = [dict(e, note=e["note"] + shift) for e in sorted(notes, key=lambda e: e["at"])]
    drift = seeded("drift", key, take).normal(0, detune, len(names))
    drift -= drift.mean()
    for i, w in enumerate(names):
        rng = seeded("sing", key, w, take)
        x = np.zeros(len(out))
        sing(x, bank, w, moved, rng, detune=float(drift[i]), late=float(rng.normal(0.004, late)), breath=breath)
        x = eq(x.astype(np.float32), ("hp", 110))
        side = (i / max(1, len(names) - 1) * 2 - 1) * width if len(names) > 1 else 0.0
        side = side if take % 2 == 0 else -side * 0.8
        out += pan(x, side) * db(float(rng.normal(0, 1.2)))
    return out / np.sqrt(len(names))
