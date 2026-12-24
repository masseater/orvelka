import glob
import json
import os
import re
import sys

import numpy as np
import pyopenjtalk
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
TAKES = sys.argv[1]
OUT = sys.argv[2]
FPS = 24
PITCH = dict(ore=(92, 9.0), ina=(200, 3.0), usa=(None, 0), ana=(None, 0), gaku=(None, 0), pa=(None, 0))
FORCED = json.load(open(os.path.join(HERE, "chosen.json"))) if os.path.exists(os.path.join(HERE, "chosen.json")) else {}


def table(name):
    out = {}
    for folder in ("ore", "rest", "more"):
        p = os.path.join(TAKES, "out", folder, "measure.json")
        if name == "measure" and os.path.exists(p):
            out |= {k[:-4]: v for k, v in json.load(open(p)).items()}
        p = os.path.join(TAKES, f"taste_{folder}.json")
        if name == "taste" and os.path.exists(p):
            out |= {os.path.basename(k)[:-4]: v for k, v in json.load(open(p)).items()}
    return out


def kana(t):
    return len(re.sub(r"[^ァ-ヴー]", "", pyopenjtalk.g2p(t, kana=True)))


def pace(path, text):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    d = frames(x.mean(axis=1), sr)
    return kana(text) / max(0.1, float((d > max(d.max() - 30, -56)).sum()) * 0.01)


def cost(take, who, heard, taste, speed=0.0, size=9):
    m, a = heard.get(take), taste.get(take)
    c = 14 * max(0.0, abs(speed) - 0.16) * min(1.0, size / 9) ** 2
    if m:
        c += (m["cer"] or 0) * 60
        mid, weight = PITCH[who]
        if mid and m["f0"]:
            c += weight * max(0.0, abs(np.log2(m["f0"] / mid)) - 0.12)
    if a:
        c -= 2.2 * (a["PQ"] - 7) + 1.4 * (a["CE"] - 5)
    return c + (0 if m else 3)


def frames(x, sr, ms=10):
    w = int(sr * ms / 1000)
    n = len(x) // w
    return 20 * np.log10(np.sqrt((x[: n * w].reshape(n, w) ** 2).mean(axis=1)) + 1e-7)


def trim(x, sr):
    d = frames(x, sr)
    live = np.flatnonzero(d > max(d.max() - 36, -56))
    a, b = max(0, int((live[0] * 0.01 - 0.03) * sr)), min(len(x), int((live[-1] * 0.01 + 0.13) * sr))
    y = x[a:b].copy()
    up, down = int(0.012 * sr), int(0.06 * sr)
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.cos(np.linspace(0, np.pi / 2, down)) ** 2
    return y


def rests(x, sr):
    d = frames(x, sr)
    quiet = d < d.max() - 27
    out, a = [], None
    for i, q in enumerate(np.r_[quiet, False]):
        if q and a is None:
            a = i
        if not q and a is not None:
            if i - a >= 6 and a > 4 and i < len(d) - 4:
                out.append((a * 0.01, i * 0.01))
            a = None
    return out


def seams(x, sr, parts):
    if len(parts) < 2:
        return []
    size = np.array([kana(p) + 1.6 * len(re.findall(r"[、。…!！?？]", p)) for p in parts], float)
    want = np.cumsum(size)[:-1] / size.sum() * len(x) / sr
    gaps = rests(x, sr)
    out, low = [], -1
    for k, w in enumerate(want):
        left = len(want) - k - 1
        best = max(range(low + 1, len(gaps) - left), key=lambda i: min(0.5, gaps[i][1] - gaps[i][0]) * 3.0 - abs((gaps[i][0] + gaps[i][1]) / 2 - w) * 1.3, default=None)
        if best is None:
            raise ValueError(f"切れ目が足りない {parts} {gaps}")
        low = best
        out.append(gaps[best])
    return out


def loud(x, sr):
    d = 10 ** (frames(x, sr, 50) / 10)
    return 10 * np.log10(d[d > d.max() * 0.02].mean() + 1e-12)


def envelope(x, sr, n):
    w = sr // FPS
    y = np.pad(x, (0, max(0, n * w - len(x))))[: n * w].reshape(n, w)
    e = np.sqrt((y**2).mean(axis=1))
    e = e / (np.percentile(e, 92) + 1e-9)
    return np.clip(e, 0, 1) ** 0.7


def main():
    script = json.load(open(os.path.join(HERE, "script.json")))
    heard, taste = table("measure"), table("taste")
    os.makedirs(OUT, exist_ok=True)
    book, notes = {}, {}
    for s in script:
        name = "_".join(s["ids"])
        takes = sorted({os.path.basename(p)[:-4] for f in ("ore", "rest", "more") for p in glob.glob(os.path.join(TAKES, "out", f, name + "_*.wav")) if re.fullmatch(re.escape(name) + r"(_r\d+)?_\d+", os.path.basename(p)[:-4])})
        if not takes:
            continue
        where = {t: next(p for f in ("ore", "rest", "more") for p in glob.glob(os.path.join(TAKES, "out", f, t + ".wav"))) for t in takes}
        words = "".join(s["sub"]).replace("/", "")
        speed = {t: pace(where[t], words) for t in takes}
        mid = float(np.median(list(speed.values())))
        speed = {t: float(np.log2(max(v, 0.1) / mid)) if mid > 0 else 0.0 for t, v in speed.items()}
        take = FORCED.get(name) or min(takes, key=lambda t: cost(t, s["who"], heard, taste, speed[t], kana(words)))
        path = where[take]
        x, sr = sf.read(path, dtype="float32", always_2d=True)
        x = trim(x.mean(axis=1), sr)
        x *= 10 ** ((-21 - loud(x, sr)) / 20)
        flat = [p for sub in s["sub"] for p in sub.split("/")]
        cuts = seams(x, sr, flat)
        at, k = 0, 0
        for i, (id, sub) in enumerate(zip(s["ids"], s["sub"])):
            n = len(sub.split("/"))
            inner = cuts[k : k + n - 1]
            end = cuts[k + n - 1] if i + 1 < len(s["ids"]) else None
            y = trim(x[at : int((end[0] + 0.1) * sr) if end else len(x)], sr)
            lost = 0.0
            a = at / sr
            sf.write(os.path.join(OUT, id + ".wav"), y, sr, subtype="FLOAT")
            size = len(y) / sr
            book[id] = dict(len=round(size, 3), at=[0] + [round(max(0.0, g[1] - a - 0.06 - lost), 3) for g in inner], env=[round(float(v), 2) for v in envelope(y, sr, int(np.ceil(size * FPS)))])
            k += n
            at = int((end[1] - 0.05) * sr) if end else len(x)
        notes[name] = dict(take=take, cost=round(cost(take, s["who"], heard, taste, speed[take], kana(words)), 2), speed=round(speed[take], 2), **{k: v for k, v in (heard.get(take) or {}).items() if k in ("cer", "f0", "hyp")}, **{k: v for k, v in (taste.get(take) or {}).items() if k in ("PQ", "CE")})
    json.dump(book, open(os.path.join(HERE, "lines.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(notes, open(os.path.join(OUT, "notes.json"), "w"), ensure_ascii=False, indent=0)
    for k, v in notes.items():
        print(k, v)
    print(len(book), round(sum(v["len"] for v in book.values()), 1))


main()
