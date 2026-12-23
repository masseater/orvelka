import glob
import os
import sys

import soundfile as sf

from dsp import seeded
from fx import BASE, credits, finish, level
from stock import SR

SOUNDS = {}


def sound(want, count, seconds, loop=False, **rest):
    def add(make):
        SOUNDS[make.__name__] = dict(make=make, want=want, count=count, seconds=seconds, loop=loop, rest=rest)
        return make

    return add


def pool(pattern):
    found = sorted(p[len(BASE) + 1 :] for p in glob.glob(os.path.join(BASE, "oga/packs", pattern), recursive=True) if p.lower().endswith((".wav", ".ogg", ".flac", ".mp3")) and os.path.isfile(p))
    if not found:
        raise FileNotFoundError(pattern)
    return ["o:" + p[len("oga/packs/") :] for p in found]


def render(names, out, key="orvelka"):
    os.makedirs(out, exist_ok=True)
    done = []
    for name in names:
        s = SOUNDS[name]
        for i in range(s["count"]):
            x = s["make"](i, seeded(key, name, i))
            x = x if s["loop"] else finish(x, s["want"], s["seconds"], **s["rest"])
            path = os.path.join(out, f"{name}_{i}.wav")
            sf.write(path, x, SR, subtype="PCM_24")
            done.append(path)
    return done


def main():
    out = sys.argv[1]
    names = sys.argv[2:] or list(SOUNDS)
    for p in render(names, out):
        x, _ = sf.read(p, dtype="float32", always_2d=True)
        print(os.path.basename(p)[:-4], f"{len(x) / SR:.2f}s {level(x):.1f}", end="  ")
    print()
    credits(os.path.join(out, "used.json"))
