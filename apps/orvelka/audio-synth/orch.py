import functools
import glob
import os

import numpy as np

from band import Lane, cut
from dsp import db, pan, seeded, stereo
from players import vsco
from stock import HOME, SR, envelope, load, onset, raw

KINDS = {
    "horn": ("Brass/F Horn/sus", "Brass/F Horn/stac", 0.02, 0.18),
    "tbn": ("Brass/Tenor Trombone/sus", "Brass/Tenor Trombone/stac", 0.01, 0.14),
    "tpt": ("Brass/Trumpet/sus", "Brass/Trumpet/stac", 0.01, 0.12),
    "tba": ("Brass/Tuba/sus", "Brass/Tuba/stac", 0.02, 0.16),
    "vln": ("Strings/Violin Section/susVib", "Strings/Violin Section/Spic", 0.05, 0.22),
    "vla": ("Strings/Viola Section/susvib", "Strings/Viola Section/spic", 0.05, 0.22),
    "vc": ("Strings/Cello Section/susvib", "Strings/Cello Section/spic", 0.05, 0.22),
    "cb": ("Strings/Solo Contrabass/SusVib", "Strings/Solo Contrabass/Spic", 0.05, 0.2),
    "vlntrem": ("Strings/Violin Section/Trem", "Strings/Violin Section/Spic", 0.03, 0.2),
    "vctrem": ("Strings/Cello Section/trem", "Strings/Cello Section/spic", 0.03, 0.2),
    "solo": ("Strings/Solo Violin/Arco Vib", "Strings/Violin Section/Spic", 0.03, 0.2),
}


@functools.lru_cache(maxsize=None)
def book(kind):
    sus, short, _, _ = KINDS[kind]
    return vsco(sus, kind), vsco(short, short.split("/")[1].replace(" ", "").lower() + "short")


@functools.lru_cache(maxsize=None)
def bloom(path):
    x, sr = raw(path)
    e = envelope(x, sr // 200)
    s = int(onset(path) * 200)
    top = e[s : s + 160].max()
    return float(np.argmax(e[s:] > top * 0.5)) / 200


@functools.lru_cache(maxsize=None)
def speak(path):
    x, sr = raw(path)
    e = envelope(x, sr // 1000)
    s = int(onset(path) * 1000)
    head = e[s : s + 400]
    return float(np.argmax(head > head.max() * db(-8))) / 1000


def section(events, seconds, kind, key="", players=2, vel=0.8, bite=-7.0, where=0.0, width=0.5, swell=None):
    rng = seeded("orch", kind, key)
    long, short = book(kind)
    lead, tail = KINDS[kind][2:]
    out = np.zeros((int(seconds * SR), 2), np.float32)
    for p in range(players):
        lane = Lane(seconds, 2)
        detune = float(rng.normal(0, 0.05)) if players > 1 else 0.0
        side = where + (p - (players - 1) / 2) * width / max(1, players - 1)
        for i, e in enumerate(sorted(events, key=lambda e: e["at"])):
            v = min(0.999, vel * (1.18 if "!" in e["mods"] else 1.0) * float(rng.uniform(0.94, 1.04)))
            at = e["at"] + float(rng.normal(0.002, 0.007))
            quick = e["dur"] < 0.24 or "'" in e["mods"]
            hop = [0, 1, -1, 2][p % 4]
            if quick or bite > -40:
                x, r = short.note(e["note"] + hop, v, rng)
                pace = 2 ** ((e["note"] - r["note"]) / 12)
                x = load(r["path"], round(e["note"] - r["note"] - (r["cents"] or 0) / 100 + detune, 3))[int(r["onset"] / pace * SR) :]
                lane.add(stereo(cut(x, max(0.28, min(0.9, e["dur"] + 0.25)), 0.12)), at - min(0.07, speak(r["path"]) / pace), db(0 if quick else bite))
            if quick:
                continue
            x, r = long.note(e["note"] + hop, v, rng)
            c = r["cents"] if r["cents"] is not None and abs(r["cents"]) < 60 else 0.0
            semi = round(e["note"] - r["note"] - c / 100 + detune, 3)
            x = load(r["path"], semi)[int(r["onset"] / 2 ** (semi / 12) * SR) :]
            early = min(0.11, bloom(r["path"]) * 0.75) + lead * 0.3
            y = stereo(cut(x, e["dur"] + early + tail * 0.7, tail)).copy()
            joined = i and "h" in e["mods"]
            if joined:
                y = y[int(0.05 * SR) :]
                n = int(0.05 * SR)
                y[:n] *= np.linspace(0, 1, n, dtype=np.float32)[:, None]
            if swell:
                y *= db(np.interp(np.arange(len(y)) / max(1, len(y)), [0, 0.35, 1], swell)).astype(np.float32)[:, None]
            lane.add(y, at - early + (0.05 if joined else 0))
        out += np.stack([lane.x[:, 0] * (1 - max(0, side)), lane.x[:, 1] * (1 + min(0, side))], axis=1) if players > 1 else pan(lane.x, side)
    return out / np.sqrt(players)


@functools.lru_cache(maxsize=None)
def rack(pattern):
    found = sorted(glob.glob(os.path.join(HOME, pattern), recursive=True))
    if not found:
        raise FileNotFoundError(pattern)
    return found


def hits(events, seconds, key=""):
    rng = seeded("hits", key)
    lane = Lane(seconds, 2)
    last = {}
    for at, pattern, vel, semi, length in events:
        files = rack(pattern)
        k = int(rng.integers(len(files)))
        if len(files) > 1 and last.get(pattern) == k:
            k = (k + 1) % len(files)
        last[pattern] = k
        x = load(files[k], semi + round(float(rng.normal(0, 0.06)), 2))[int(onset(files[k]) / 2 ** (semi / 12) * SR) :]
        x = x / max(1e-6, float(np.abs(x).max()))
        lane.add(stereo(cut(x, length, min(0.3, length * 0.5))), at + float(rng.normal(0, 0.002)), vel * db(float(rng.normal(0, 0.5))))
    return lane.x
