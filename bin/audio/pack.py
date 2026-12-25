import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

from fx import hall
from stock import SR

GAP = 0.09
MARK = 0.05
LAP = 0.12
HALLS = [
    ("02 Tarred Yarn Store/02-TYS-DPA4061*BURST.wav", 1.1, 260),
    ("03 Number 3 Covered Slip/03a-#3Mezz-DPA4061-BURST.wav", 2.0, 150),
    ("03 Number 3 Covered Slip/03b-#3Ground-ST450*Stereo-BURST.wav", 2.4, 170),
]


def encode(x, path, rate="192k"):
    raw = path + ".wav"
    sf.write(raw, x, SR, subtype="PCM_24")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-codec:a", "libmp3lame", "-b:a", rate, "-map_metadata", "-1", path], check=True)
    os.remove(raw)


def decode(path):
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2)


DESK = ["move", "ok", "leave", "no", "join", "muster", "adrift", "depart"]
BOTH = ["count", "gauge"]
MORE = [
    "alertMissile", "alertShot", "anchor", "blaze", "boat", "boneChip", "boneFall", "boulder", "brace", "breech", "brim", "coralChip", "coralFall", "dock", "erupt", "fling", "gather", "hoist", "ironChip", "ironFall", "kindle", "links", "moor", "net", "plunge", "pound", "pulse", "ram", "rouse", "saltChip", "saltFall", "seek", "shine", "shock", "singe", "snare", "snipe", "solenoid", "star", "stick", "torrent", "unleash", "woodChip", "woodFall",
]


WHOOSH = ["swing", "heave"]


def crest(x):
    loud = np.convolve((x**2).sum(axis=1), np.ones(int(0.01 * SR)), "same")
    return int(np.argmax(loud)) / SR


def bind(source, target, stem, table, halls=()):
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
    for name, s in table.items():
        rows = []
        for i in range(s["count"]):
            x, _ = sf.read(os.path.join(source, f"{name}_{i}.wav"), dtype="float32", always_2d=True)
            if s["loop"]:
                n = int(LAP * SR)
                start = put(np.vstack([x[-n:], x, x[:n]])) + LAP
            else:
                start = put(x)
            rows.append([round(t, 5) for t in (start, len(x) / SR, *([crest(x)] if name in WHOOSH else []))])
        sounds[name] = rows
    loops = [n for n, s in table.items() if s["loop"]]
    rooms = []
    for h in halls:
        x = hall(*h)
        top = float(np.abs(x).max())
        rooms.append([round(put(x / top * 0.8), 5), round(len(x) / SR, 5), round(top / 0.8, 5)])
    x = np.vstack(parts)
    path = os.path.join(target, f"{stem}.mp3")
    encode(x, path)
    y = decode(path)
    shift = int(np.argmax(np.abs(y[: int(0.2 * SR)]).max(axis=1))) - int(MARK * SR)
    n = min(len(x), len(y) - shift)
    err = y[shift : shift + n] - x[:n]
    print(f"{stem} {len(sounds)}種 {len(x) / SR:.1f}秒 {os.path.getsize(path) / 1e6:.2f}MB ずれ{shift}標本 差{20 * np.log10(np.sqrt((err**2).mean()) / np.sqrt((x**2).mean())):.1f}dB")
    json.dump(dict(mark=MARK, sounds=sounds, loops=loops, halls=rooms), open(os.path.join(target, f"{stem}.json"), "w"), separators=(",", ":"))


def main():
    from sfx import SOUNDS

    source, target, *only = sys.argv[1:]
    os.makedirs(target, exist_ok=True)
    apart = {*DESK, *MORE}
    tapes = {"cues": (DESK + BOTH, ()), "sfx": ([n for n in SOUNDS if n not in apart], HALLS), "more": (MORE, ())}
    for stem in only or tapes:
        names, halls = tapes[stem]
        bind(source, target, stem, {n: SOUNDS[n] for n in names}, halls)
    names = "".join(f'  "{n}",\n' for n in sorted(SOUNDS))
    with open(os.path.join(os.path.dirname(__file__), "../../src/audio/names.ts"), "w") as f:
        f.write(f"export const SOUNDS = [\n{names}] as const;\nexport type SoundName = (typeof SOUNDS)[number];\n")


if __name__ == "__main__":
    main()
