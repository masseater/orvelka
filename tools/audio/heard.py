import collections
import json
import os
import subprocess
import sys

import numpy as np

SR = 48000
BOUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bout.mjs")
BOUTS = [("0,1,2,3", 0, 7), ("4,5,6,7", 1, 11), ("8,9,10,11", 2, 13), ("1,6,0,9", 1, 17), ("3,8,5,2", 2, 19), ("10,0,7,4", 0, 23), ("12,13,14,6", 1, 29), ("14,2,13,12", 2, 31)]
SCENES = [
    {"自分が受けた": ("hurt", "maul"), "自分の射撃が当たった": ("hit", "crush", "scorch", "melt", "chip"), "自分の格闘が当たった": ("cut", "bash")},
    {"撃破した、撃破された": ("kill",)},
    {"自分の着地": ("land", "stomp")},
    {"覚醒ゲージが溜まった": ("gauge",)},
    {"自分のダッシュと上昇の噴射": ("ride",)},
    {"狙われた合図": ("warnLock",), "撃たれた警告": ("warnShot",), "ミサイルの警告": ("warnMissile",), "照射の警告": ("warnLaser",), "格闘が来る警告": ("warnMelee",), "機雷の警告": ("warnMine",)},
]
ARMED = [("2,9,3,0", 0, 7), ("9,0,2,3", 1, 11), ("2,1,9,6", 2, 13), ("9,4,2,8", 0, 17), ("2,5,9,11", 1, 19), ("9,10,2,12", 2, 23), ("2,14,9,7", 0, 29), ("9,13,2,4", 1, 31)]
ARMS = [{"装填が始まった": ("breech",), "装填が終わった": ("ram",), "ミサイルが狙い直した": ("seek",), "敵を退ける一発を溜めた": ("gather",), "敵を退ける一発を放った": ("pulse",), "受け身が取れるようになった": ("rouse",)}]
MIGHTY = [("0,10,7,2", 0, 5), ("10,6,3,4", 1, 6), ("7,2,13,0", 2, 7), ("6,4,10,3", 0, 8), ("3,0,2,13", 1, 9), ("2,7,6,10", 2, 10), ("4,13,0,7", 0, 11), ("13,3,4,6", 1, 12)]
MIGHT = [
    {"太い照射を溜めた": ("brim",), "投げ網を撃った": ("net",), "星を放った": ("star",), "大錨を投げた": ("anchor",), "大岩を投げた": ("boulder",)},
    {"太い照射を撃ち始めた": ("unleash",), "火船を出した": ("boat",), "網が掛かった": ("snare",), "止まらない機体に当たった": ("brace",)},
]
LOOPS = {"ride": "boost"}
SPAN = {"gather": 0.6, "brim": 0.72}
BANDS = 63 * 2 ** (np.arange(25) / 3)
PIECE = int(0.06 * SR)


def bout(out, crew, stage, seed, drop=""):
    subprocess.run(["node", BOUT, out, crew, str(stage), str(seed)], env=dict(os.environ, DROP=drop), check=True, stdout=subprocess.DEVNULL)
    path = os.path.join(out, "sound.pcm")
    x = np.fromfile(path, np.int16).reshape(-1, 2).astype(np.float64) / 32768
    os.remove(path)
    return x.mean(axis=1), json.load(open(os.path.join(out, "heard.json"))), np.abs(x).max()


def bands(x):
    f = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 15)) ** 2
    at = np.fft.rfftfreq(1 << 15, 1 / SR)
    return np.array([f[(at >= c / 2 ** (1 / 6)) & (at < c * 2 ** (1 / 6))].sum() for c in BANDS])


def lift(alone, rest, at, seconds):
    i, n = int(at * SR), int(seconds * SR)
    if i + n > len(alone):
        return None
    k = max(range(0, max(1, n - PIECE + 1), PIECE // 4), key=lambda k: (alone[i + k : i + k + PIECE] ** 2).sum())
    a, r = bands(alone[i + k : i + k + PIECE]), bands(rest[i + k : i + k + PIECE])
    loud = a > a.max() * 0.01
    return float((10 * np.log10((a[loud] + 1e-15) / (r[loud] + 1e-15))).max()) if a.sum() > 1e-8 else None


def measure(out, bouts, scenes):
    found, peak = collections.defaultdict(list), 0.0
    for i, (crew, stage, seed) in enumerate(bouts):
        full, heard, top = bout(f"{out}/{i}", crew, stage, seed)
        peak = max(peak, top)
        for scene in scenes:
            names = tuple(n for group in scene.values() for n in group)
            rest, _, _ = bout(f"{out}/{i}", crew, stage, seed, ",".join(LOOPS.get(n, n) for n in names))
            alone = full - rest
            taken = {round(at, 3) for at, name, _ in heard if name in ("hurt", "maul")}
            for title, group in scene.items():
                for at, name, near in heard:
                    if name not in group or not near or (names[0] == "hurt" and name not in ("hurt", "maul") and round(at, 3) in taken):
                        continue
                    v = lift(alone, rest, at, SPAN.get(name, 0.06 if name.startswith("warn") else 0.4))
                    if v is not None:
                        found[title].append(v)
    for title, v in found.items():
        print(f"| {title} | {len(v)} | {np.median(v):.1f}dB | {np.percentile(v, 10):.1f}dB |")
    print(f"最大の振れ {peak:.3f}")


if __name__ == "__main__":
    measure(sys.argv[1], BOUTS, SCENES)
    measure(sys.argv[1], ARMED, ARMS)
    measure(sys.argv[1], MIGHTY, MIGHT)
