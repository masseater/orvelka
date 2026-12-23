import importlib
import json
import os
import sys
import time

import numpy as np
import soundfile as sf

import check
import press
import studio
from dsp import peak, stereo
from stock import SR

SLOW = ("choir", "strings", "brass", "front")
EARLY = int(0.012 * SR)


def blend(name, only=None):
    song = importlib.import_module("songs." + name)
    t = time.time()
    parts = song.stems(studio)
    n = min(len(x) for x in parts.values())
    out = {}
    for k, x in parts.items():
        x = stereo(x)[:n]
        if k in SLOW:
            x = np.concatenate([x[EARLY:], np.zeros((EARLY, 2), x.dtype)])
            x[: EARLY // 2] *= np.linspace(0, 1, EARLY // 2, dtype=x.dtype)[:, None]
        if k in song.RIDE:
            x = studio.ride(x, song.RIDE[k], song.song)
        out[k] = studio.seat(x, song.LEVEL[k]) if k in song.LEVEL else x
    print("演奏", round(time.time() - t, 1), {k: round(studio.loud(v), 1) for k, v in out.items()}, flush=True)
    return song, out


def mixdown(song, parts):
    n = len(next(iter(parts.values())))
    zero = np.zeros((n, 2), np.float32)
    voice = parts.get("lead", zero) + parts.get("front", zero) + parts.get("choir", zero) + parts.get("shout", zero) * 0.6
    bed = dict(parts)
    for k in ("guitars", "strings", "brass"):
        if k in bed:
            bed[k] = studio.duck(bed[k], voice, depth=3.5 if k == "guitars" else 2.0)
    kick = parts["drums"] if "drums" in parts else zero
    if "bass" in bed and "drums" in parts:
        bed["bass"] = studio.squeeze(bed["bass"], -18, 2.2, 0.004, 0.09, key=studio.eq(kick, ("lp", 110)), mix=0.8)
    x = sum(bed.values())
    return studio.ride(x, song.SHAPE, song.song) if getattr(song, "SHAPE", None) else x


def make(name, out, target, beats):
    t = time.time()
    song, parts = blend(name)
    x, curve = studio.master(mixdown(song, parts), getattr(song, "LOUD", -12.5), amount=getattr(song, "MATCH", 0.75))
    print("仕上げ", round(time.time() - t, 1), "LUFS", round(studio.loud(x), 1), "山", round(20 * np.log10(peak(x).max()), 2), "補正", curve.round(1).tolist())
    sf.write(os.path.join(out, name + ".wav"), x, SR, subtype="PCM_24")
    np.savez(os.path.join(out, name + "-parts.npz"), **{k: v.astype(np.float32) for k, v in parts.items()})
    bad, note = check.inspect(name, song, parts, x, beats)
    print(name, "不合格" if bad else "合格", json.dumps(note, ensure_ascii=False), *bad, sep="\n   ", flush=True)
    json.dump(note, open(os.path.join(out, name + "-check.json"), "w"), ensure_ascii=False, indent=1)
    if bad:
        return False
    press.press(name, song, x, target)
    return True


if __name__ == "__main__":
    out, target = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    beats = check.Beats()
    done = [make(name, out, target, beats) for name in sys.argv[3:] or press.FILES]
    sys.exit(0 if all(done) else 1)
