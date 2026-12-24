import json
import os
import sys

from fx import BASE

PACKS = [
    ("VSCO 2 Community Edition", "https://github.com/sgossner/VSCO-2-CE", "Sam Gossner ほか", "弦、金管、ハープ、大太鼓、ティンパニ、金床、鉄琴、木琴", "CC0"),
    ("CrocellKit", "https://drumgizmo.org/wiki/doku.php?id=kits:crocellkit", "Drum samples provided by DrumGizmo.org", "ドラム", "CC BY 4.0"),
    ("epic-choir", "https://github.com/thepok/epic-choir", "thepok。Choir samples derived from VocalSet https://doi.org/10.5281/zenodo.1442513 (Wilkins, Seetharaman, Wahl, Pardo 2018), CC BY 4.0", "合唱", "CC BY 4.0"),
    ("METAL-GTX、Standard Bass V2", "https://unreal-instruments.wixsite.com/unreal-instruments", "Unreal Instruments", "歪ませたギター、ベース", "作品への利用は自由、音源の再配布は禁止"),
    ("Black And Green Guitars", "https://github.com/sfzinstruments/karoryfer.black-and-green-guitars", "Karoryfer Samples", "メニューと負けの曲のギター", "CC0"),
    ("Meatbass", "https://github.com/sfzinstruments/karoryfer.meatbass", "Karoryfer Samples", "コントラバス、綱の鳴り", "CC0"),
    ("Virtuosity Drums", "https://github.com/sfzinstruments/virtuosity_drums", "Versilian Studios、Karoryfer Samples", "メニューの軽い打楽器", "CC0"),
    ("Sonic Palimpsest の残響", "https://research.kent.ac.uk/sonic-palimpsest/impulse-responses/", "University of Kent", "船渠、帆布の作業場、地下室の響き", "CC BY 4.0"),
    ("The Free Firearm Sound Library", "https://opengameart.org/content/the-free-firearm-sound-library", "bart", "射撃と爆発", "CC0"),
    ("NAM の機材モデル", "https://github.com/pelennor2170/nam_models", "各作者", "ギターアンプの歪みの計算", "GPLv3(モデルは配布物に含まない)"),
]
SONGS = [
    ("45603", "曲の掛け声"),
    ("45604", "曲の掛け声"),
    ("45605", "曲の掛け声"),
    ("386213", "曲の鎖"),
    ("353233", "曲の衝撃"),
    ("424870", "メニューの波"),
    ("361414", "メニューの風"),
    ("323558", "メニューの汽笛"),
]


def main():
    used, out = sys.argv[1:3]
    names = json.load(open(used))
    about = {}
    for part in ("dev", "eval"):
        about.update(json.load(open(os.path.join(BASE, "fsd", f"{part}_clips_info_FSD50K.json"))))
    ids = sorted({n[2:] for n in names if n.startswith("f:")} | {k for k, _ in SONGS}, key=int)
    odd = [k for k in ids if "publicdomain/zero" not in about[k]["license"]]
    if odd:
        raise SystemExit(f"CC0 ではない録音 {odd}")
    packs = json.load(open(os.path.join(BASE, "oga", "packs", "index.json")))
    art = [packs[k] for k in sorted({n[2:].split("/")[0] for n in names if n.startswith("o:")})]
    credits = {
        "packs": [dict(zip(("title", "url", "by", "used", "license"), p)) for p in PACKS],
        "collections": [{"title": p["title"], "url": p["url"], "by": p["author"], "license": "CC0"} for p in art],
        "recordings": [{"title": about[k]["title"], "url": f"https://freesound.org/s/{k}/", "by": about[k]["uploader"], "license": "CC0"} for k in ids],
    }
    with open(out, "w") as f:
        json.dump(credits, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(len(ids), len(art))


if __name__ == "__main__":
    main()
