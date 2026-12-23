import json
import os

import numpy as np

from pack import MARK, decode, encode
from stock import SR

HEAD = 0.3
SEAM = 0.03
FILES = {"menu": "menu", "saltpan": "battle0", "drydock": "battle1", "whalefall": "battle2", "win": "win", "lose": "lose", "draw": "draw"}


def tape(module, x):
    song, loop = module.song, module.LOOP
    at = lambda bar: int(round(song.at(bar) * SR))
    y = x.copy()
    if loop:
        a, b, n = at(loop[0]), at(loop[1]), int(SEAM * SR)
        w = np.sin(np.linspace(0, np.pi / 2, n))[:, None].astype(np.float32) ** 2
        y[b - n : b] = y[b - n : b] * (1 - w) + x[a - n : a] * w
        y = y[: b + int(0.25 * SR)]
        y[-int(0.2 * SR) :] *= np.linspace(1, 0, int(0.2 * SR), dtype=np.float32)[:, None]
    else:
        live = np.flatnonzero(np.abs(y).max(axis=1) > 10 ** (-66 / 20))
        y = y[: min(len(y), live[-1] + int(0.05 * SR))]
        n = min(len(y), int(0.4 * SR))
        y[-n:] *= np.linspace(1, 0, n, dtype=np.float32)[:, None]
    head = np.zeros((int(HEAD * SR), 2), np.float32)
    head[int(MARK * SR)] = 0.95
    return np.vstack([head, y])


def wrap(y, start, loop, song):
    a, b = (int(round((start + song.at(k)) * SR)) for k in loop)
    n = int(0.02 * SR)
    joined = np.vstack([y[b - n : b], y[a : a + n]])
    step = np.abs(np.diff(joined, axis=0)).max(axis=1)
    return float(step[n - 1]), float(np.percentile(np.abs(np.diff(y[a - SR : a + SR], axis=0)).max(axis=1), 99.9))


def press(name, module, x, target, rate="192k"):
    os.makedirs(target, exist_ok=True)
    song = module.song
    y = tape(module, x)
    file = f"{name}.mp3"
    path = os.path.join(target, file)
    encode(y, path, rate)
    z = decode(path)
    slip = int(np.argmax(np.abs(z[: int(0.2 * SR)]).max(axis=1))) - int(MARK * SR)
    n = min(len(y), len(z) - slip)
    gap = 20 * np.log10(np.sqrt(((z[slip : slip + n] - y[:n]) ** 2).mean()) / np.sqrt((y**2).mean()))
    if gap > -12:
        raise ValueError(f"{name}: 圧縮後のずれが大きい {gap:.1f}dB")
    row = dict(file=file, mark=MARK, start=HEAD, bar=round(song.bar, 6), loop=None, hot=None, enter=None)
    if module.LOOP:
        row["loop"] = [round(HEAD + song.at(k), 6) for k in module.LOOP]
        step, usual = wrap(z[slip:], HEAD, module.LOOP, song)
        if step > usual * 1.5:
            raise ValueError(f"{name}: つなぎ目が跳ねる {step:.3f}/{usual:.3f}")
    if name in ("saltpan", "drydock", "whalefall"):
        row["enter"] = round(HEAD + song.at(module.SECTIONS[1][1]), 6)
    if module.HOT:
        row["hot"] = [round(HEAD + song.at(k), 6) for k in module.HOT]
    book = os.path.join(target, "music.json")
    old = json.load(open(book)) if os.path.exists(book) else {}
    old[FILES[name]] = row
    json.dump({k: old[k] for k in FILES.values() if k in old}, open(book, "w"), separators=(",", ":"))
    print(f"{name} {len(y) / SR:.1f}秒 {os.path.getsize(path) / 1e6:.2f}MB 先頭のずれ{slip}標本 差{gap:.1f}dB")
