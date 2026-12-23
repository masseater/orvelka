import glob
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

from bank import SOUNDS
from dsp import db, eq, peak
from fx import BASE, fade
from stock import SR

GAP = 0.09
MARK = 0.05
LAP = 0.12
HALLS = [
    ("02 Tarred Yarn Store/02-TYS-DPA4061*BURST.wav", 1.1, 260),
    ("03 Number 3 Covered Slip/03a-#3Mezz-DPA4061-BURST.wav", 2.0, 150),
    ("03 Number 3 Covered Slip/03b-#3Ground-ST450*Stereo-BURST.wav", 2.4, 170),
]


def hall(pattern, seconds, low):
    path = glob.glob(os.path.join(BASE, "ir/palimpsest/*", pattern))[0]
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    assert sr == SR
    at = int(np.argmax(peak(x)))
    x = x[at + int(0.004 * SR) :][: int(seconds * SR)]
    t = np.linspace(0, 1, len(x))
    x = eq(x, ("hp", low), ("lp", 7500)) * (np.cos(t * np.pi / 2) ** 1.2)[:, None]
    return (x / np.sqrt((x**2).sum(axis=0).mean())).astype(np.float32)


def encode(x, path, rate="192k"):
    raw = path + ".wav"
    sf.write(raw, x, SR, subtype="PCM_24")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-codec:a", "libmp3lame", "-b:a", rate, "-map_metadata", "-1", path], check=True)
    os.remove(raw)


def decode(path):
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2)


def main():
    source, target = sys.argv[1:3]
    os.makedirs(target, exist_ok=True)
    parts, sounds, at = [], {}, 0

    def put(x):
        nonlocal at
        start = at / SR
        gap = np.zeros((int(GAP * SR), 2), np.float32)
        parts.extend([x.astype(np.float32), gap])
        at += len(x) + len(gap)
        return start

    head = np.zeros((int(0.3 * SR), 2), np.float32)
    head[int(MARK * SR)] = 0.9
    put(head)
    for name, s in SOUNDS.items():
        rows = []
        for i in range(s["count"]):
            x, _ = sf.read(os.path.join(source, f"{name}_{i}.wav"), dtype="float32", always_2d=True)
            if s["loop"]:
                n = int(LAP * SR)
                start = put(np.vstack([x[-n:], x, x[:n]])) + LAP
            else:
                start = put(x)
            rows.append([round(start, 5), round(len(x) / SR, 5)])
        sounds[name] = rows
    loops = [n for n, s in SOUNDS.items() if s["loop"]]
    rooms = []
    for h in HALLS:
        x = hall(*h)
        top = float(np.abs(x).max())
        rooms.append([round(put(x / top * 0.8), 5), round(len(x) / SR, 5), round(top / 0.8, 5)])
    x = np.vstack(parts)
    path = os.path.join(target, "sfx.mp3")
    encode(x, path)
    y = decode(path)
    shift = int(np.argmax(np.abs(y[: int(0.2 * SR)]).max(axis=1))) - int(MARK * SR)
    n = min(len(x), len(y) - shift)
    err = y[shift : shift + n] - x[:n]
    print(f"{len(x) / SR:.1f}秒 {os.path.getsize(path) / 1e6:.2f}MB ずれ{shift}標本 差{20 * np.log10(np.sqrt((err**2).mean()) / np.sqrt((x**2).mean())):.1f}dB")
    json.dump(dict(mark=MARK, sounds=sounds, loops=loops, halls=rooms), open(os.path.join(target, "sfx.json"), "w"), separators=(",", ":"))
    names = "".join(f'  "{n}",\n' for n in sorted(sounds))
    with open(os.path.join(os.path.dirname(__file__), "../../src/audio/names.ts"), "w") as f:
        f.write(f"export const SOUNDS = [\n{names}] as const;\nexport type SoundName = (typeof SOUNDS)[number];\n")


if __name__ == "__main__":
    import sfx

    main()
