import json
import os
import sys

import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d

import plan
import studio
from dsp import peak, stereo
from stock import SR, hz

BEAT = os.environ.get("ORVELKA_BEAT", os.path.join(os.path.dirname(studio.HOME), "beat"))
VOICES = {
    "guitars": ("guitars",), "bass": ("bass",), "lead": ("lead-a",), "harmony": ("lead-b",), "front": ("front",), "choir": ("choir", "choir-low"),
    "brass": ("horn", "tbn", "tba", "tpt"), "horn": ("horn", "tbn", "tba"), "strings": ("vln", "vla", "vc", "solo"), "pluck": ("pluck",),
    "green": ("green",), "black": ("black",), "upright": ("upright",),
}
CLOSE = {"K": "kin", "S": "top", "c": "hat", "h": "hat", "o": "hat", "r": "ride", "1": "tom1", "2": "tom2", "3": "tom3", "4": "tom4"}


EDGE = signal.butter(4, 1800, "hp", fs=SR, output="sos")


def shape(x):
    e = peak(x) if x.ndim == 2 else np.abs(x)
    w = 24
    return e[: len(e) // w * w].reshape(-1, w).max(axis=1), w / SR


def arrival(env, hop, at, back=0.012, ahead=0.02):
    a, m, b = (int(round(v / hop)) for v in (at - back, at, at + ahead))
    if a < 0 or b >= len(env):
        return None
    top = int(np.argmax(env[a:b])) + a
    rest = float(np.median(env[max(0, a - 8) : a + 4]))
    if env[top] < rest * 1.6 or env[top] < 1e-4:
        return None
    lift = rest + (env[top] - rest) * 0.08
    k = top
    while k > a and env[max(a, k - 4) : k].max() > lift:
        k -= 1
    return k * hop - at


def timing(raw, hits):
    out = {}
    for piece, mic in CLOSE.items():
        if mic not in raw:
            continue
        env, hop = shape(signal.sosfilt(EDGE, raw[mic]))
        same = sorted(at for at, p, _ in hits if CLOSE.get(p) == mic)
        for at, p, vel in hits:
            if p != piece:
                continue
            if any(0 < at - q < 0.12 for q in same):
                continue
            late = arrival(env, hop, at)
            out.setdefault(piece, []).append(late)
    return out


def tuning(x, notes, least=0.22):
    m = stereo(x).mean(axis=1)
    out = []
    for e in notes:
        if e["dur"] < least or e["bent"]:
            continue
        a, b = int((e["at"] + 0.07) * SR), int((e["at"] + min(e["dur"], 1.2) * 0.94) * SR)
        if b > len(m) or b - a < 0.12 * SR:
            continue
        w = m[a:b] * np.hanning(b - a)
        n = 1 << 18
        f = np.abs(np.fft.rfft(w, n))
        near = [q["note"] for q in notes if q is not e and min(e["at"] + e["dur"], q["at"] + q["dur"]) - max(e["at"], q["at"]) > 0.05]
        best = None
        for h in (1, 2, 3, 4):
            want = hz(e["note"]) * h
            if want < 60 or want > 5000:
                continue
            crowd = [12 * np.log2(hz(q) * k / want) for q in near for k in range(1, 9)]
            if any(0.08 < abs(c) < 1.3 for c in crowd):
                continue
            lo, hi = (int(want * 2 ** (s / 12) / SR * n) for s in (-0.6, 0.6))
            if hi - lo < 4:
                continue
            k = int(np.argmax(f[lo:hi])) + lo
            if k in (lo, hi - 1):
                continue
            power = f[lo:hi] ** 2
            v = float(f[k])
            power = np.where(power > power.max() / 16, power, 0)
            k = lo + float((np.arange(hi - lo) * power).sum() / power.sum())
            if best is None or v > best[0]:
                best = (v, 1200 * np.log2(k * SR / n / want))
        if best:
            out.append((e["at"], e["note"], best[1]))
    return out


class Beats:
    def __init__(self):
        import onnxruntime as ort

        ort.set_default_logger_severity(3)
        self.net = ort.InferenceSession(os.path.join(BEAT, "beat_this.onnx"), providers=["CPUExecutionProvider"])
        self.bank = np.fromfile(os.path.join(BEAT, "mel-filterbank.bin"), np.float32).reshape(513, 128)

    def look(self, x):
        m = signal.resample_poly(stereo(x).mean(axis=1), 147, 320)
        p = np.pad(m, 512, "reflect")
        frames = np.lib.stride_tricks.sliding_window_view(p, 1024)[::441]
        s = np.abs(np.fft.rfft(frames * signal.get_window("hann", 1024), axis=1)) / 32.0
        return np.log1p(1000 * (s @ self.bank)).astype(np.float32)

    def hear(self, x):
        s = self.look(x)
        n, size, edge = len(s), 1500, 6
        starts = list(range(-edge, n - edge, size - 2 * edge))
        if n > size - 2 * edge:
            starts[-1] = n - (size - edge)
        marks = np.full((2, n), -1000.0, np.float32)
        for a in reversed(starts):
            w = np.zeros((size, 128), np.float32)
            lo, hi = max(0, a), min(n, a + size)
            w[lo - a : hi - a] = s[lo:hi]
            y = self.net.run(None, {"spect": w[None]})
            for k in (0, 1):
                v = np.asarray(y[k])[0]
                u, t = max(0, a + edge), min(n, a + size - edge)
                marks[k, u:t] = v[u - a : t - a]
        out = []
        for v in marks:
            top = maximum_filter1d(v, 7)
            at = np.flatnonzero((v == top) & (v > 0))
            keep = [k for i, k in enumerate(at) if i == 0 or k - at[i - 1] > 1]
            out.append(np.array(keep) / 50.0)
        beats, downs = out
        if len(beats):
            downs = np.unique([beats[np.argmin(np.abs(beats - d))] for d in downs])
        return beats, downs


def grid(beats, downs, song, start=0.0, bars=None):
    q = song.bar / 4
    b = beats[beats > start - q / 2] - start
    d = downs[downs > start - q / 2] - start
    if bars:
        b, d = b[b < bars * song.bar - q / 2], d[d < bars * song.bar - q / 2]
    off = b - np.round(b / q) * q
    where = np.round(d / q).astype(int) % 4
    return dict(beats=len(b), late=float(np.median(off)) if len(b) else 9.0, spread=float(np.median(np.abs(off))) if len(b) else 9.0, downs=len(d), first=float((where == 0).mean()) if len(d) else 0.0)


def ceilings(x):
    up = signal.resample_poly(x, 4, 1, axis=0)
    return float(20 * np.log10(np.abs(up).max() + 1e-12)), int((np.abs(x) >= 1).sum())


def frame(p, song, end):
    stop = {}
    on = lambda name, b: any(abs(e["at"] - song.at(b)) < 0.004 for e in p.parts.get(name, ()))
    low = "bass" if "bass" in p.parts else "upright" if "upright" in p.parts else None
    chord = next((n for n in ("guitars", "green") if n in p.parts), None)
    cushion = [n for n in p.parts if n.startswith(("pluck", "vla", "vc", "vln", "horn", "tbn", "choir", "black"))]
    for b in range(end):
        miss = []
        if p.hits and not any(abs(at - song.at(b)) < 0.004 and k in "Kk" for at, k, _ in p.hits):
            miss.append("kick")
        if low and not on(low, b):
            miss.append("bass")
        if chord and not on(chord, b) and not any(on(n, b) for n in cushion):
            miss.append("chord")
        if miss:
            stop[b] = miss
    over = [(n, round(e["at"] / song.bar, 2)) for n in (low, chord) if n for e in p.parts[n] if int((e["at"] + 1e-4) / song.bar) != int((e["at"] + e["dur"] - 1e-3) / song.bar)]
    return stop, over


def silence(x, p):
    n = int(0.1 * SR)
    ats = sorted({round(at, 4) for at, _, _ in p.hits} | {round(e["at"], 4) for v in p.parts.values() for e in v})
    return [round(a, 2) for a in ats if int(a * SR) + n < len(x) and 10 * np.log10((x[int(a * SR) : int(a * SR) + n] ** 2).mean() + 1e-14) < -60]


def inspect(name, module, parts, x, beats=None):
    song = module.song
    p = plan.read(module)
    end = module.END
    bad, note = [], {}
    c = plan.clashes(p, song)
    note["半音のぶつかり"] = len(c)
    if c:
        bad.append(f"半音のぶつかり {c[:4]}")
    stop, over = frame(p, song, end)
    note["1拍目の欠け"] = {k: len([1 for v in stop.values() if k in v]) for k in ("kick", "bass", "chord")}
    note["小節線をまたぐ低音と和音"] = len(over)
    if over:
        bad.append(f"小節線またぎ {over[:4]}")
    if name not in ("win", "lose", "draw", "menu") and any(6 <= b < end - 1 for b in stop):
        bad.append(f"1拍目の欠け {[(b, v) for b, v in stop.items() if 6 <= b < end - 1][:6]}")
    raw = p.close() if p.hits and "drums" in parts else None
    if raw:
        for k, v in timing(raw, p.hits).items():
            got = np.array([t for t in v if t is not None]) * 1000
            if not len(got):
                continue
            mid, most = float(np.median(np.abs(got))), float(np.abs(got).max())
            note[f"{k} のずれ ms"] = [round(mid, 2), round(most, 2), len(got), len(v)]
            if k in "KS" and (mid >= 1 or most >= 5):
                bad.append(f"{k} のずれ {mid:.2f}/{most:.2f}ms")
    for stem, keys in VOICES.items():
        if stem not in parts:
            continue
        rows = [e for k, v in p.parts.items() if k.startswith(keys) for e in v]
        got = tuning(parts[stem], rows)
        if len(got) < 3:
            continue
        v = np.array([g[2] for g in got])
        note[f"{stem} の音程 セント"] = [round(float(np.median(v)), 1), round(float(np.percentile(np.abs(v), 90)), 1), len(v)]
        if abs(np.median(v)) > 10:
            bad.append(f"{stem} の音程 {np.median(v):.1f}")
    top, clipped = ceilings(x)
    note["ピーク dBTP"], note["クリップ"], note["LUFS"] = round(top, 2), clipped, round(studio.loud(x), 2)
    if top > -1.0 or clipped:
        bad.append(f"ピーク {top:.2f}")
    quiet = silence(x, p)
    note["無音"] = len(quiet)
    if quiet:
        bad.append(f"無音 {quiet[:5]}")
    if getattr(module, "MATCH", 1):
        d = studio.balance(x) - studio.TARGET
        inside = (studio.CENTERS > 60) & (studio.CENTERS < 9000)
        note["帯域差の最大 dB"] = round(float(np.abs(d[inside] - d[inside].mean()).max()), 1)
        if note["帯域差の最大 dB"] > 7:
            bad.append(f"帯域 {note['帯域差の最大 dB']}")
    if beats:
        b, d = beats.hear(x)
        g = grid(b, d, song, 0.0, end)
        note["拍"] = {k: round(v, 4) if isinstance(v, float) else v for k, v in g.items()}
        if end >= 16 and (g["spread"] > 0.015 or g["first"] < 0.95):
            bad.append(f"拍 {note['拍']}")
    return bad, note


def main():
    import importlib

    import soundfile as sf

    out = sys.argv[1]
    beats = Beats()
    for name in sys.argv[2:]:
        module = importlib.import_module("songs." + name)
        x, _ = sf.read(os.path.join(out, name + ".wav"), dtype="float32", always_2d=True)
        parts = dict(np.load(os.path.join(out, name + "-parts.npz")))
        bad, note = inspect(name, module, parts, x, beats)
        print(name, "不合格" if bad else "合格", json.dumps(note, ensure_ascii=False))
        for b in bad:
            print("   ", b)


if __name__ == "__main__":
    main()
