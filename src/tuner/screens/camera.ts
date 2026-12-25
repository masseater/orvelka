import { CAMERA } from "#/camera/index.ts";
import { dial, screen } from "../screen.ts";

const RUN = "5*20 6C 6 6C 6*70 5*40";

export default screen({
  title: "カメラ",
  about: "自機からの距離、画角、向きを追う速さを、走る、近づかれる、斬り合う場面で決める。",
  dials: [
    dial(CAMERA, "distance", "自機からの距離", "m"),
    dial(CAMERA, "pivot", "見る高さ", "m"),
    dial(CAMERA, "fov", "画角", "度", { span: [30, 90, 1] }),
    dial(CAMERA, "turn", "敵へ向き直る速さ", "", { help: "大きいほど速い" }),
    dial(CAMERA, "tilt", "上下に向き直る速さ", "", { help: "大きいほど速い" }),
    dial(CAMERA, "shake", "揺れの強さ", "倍"),
    dial(CAMERA, "clash", "斬り合いで寄る強さ"),
  ],
  scenes: [
    { name: "横へ走る", far: 150, mine: RUN },
    { name: "走る敵を追う", far: 150, theirs: RUN },
    { name: "すぐ横に立たれる", far: 14, mine: "5*20 6*90 4*90", theirs: "5" },
    { name: "跳んで見下ろす", far: 70, mine: "5*20 5C*80 5*80" },
    { name: "斬りに行く", far: 60, mine: "5*20 8B 5*12 5B 5*12 5B 5*70" },
  ],
});
