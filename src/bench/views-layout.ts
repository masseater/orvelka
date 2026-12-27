export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface SheetSize {
  wide: number;
  tall: number;
  padX: number;
  padY: number;
  minGap: number;
  maxGap: number;
}

interface ViewSlot {
  name: "front" | "side" | "back";
  angle: number;
  centerX: number;
  worldW: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ViewsLayout {
  slots: readonly [ViewSlot, ViewSlot, ViewSlot];
  zoom: number;
  baselineY: number;
  guideLeft: number;
  guideRight: number;
  yPx: (worldY: number) => number;
}

interface GuideLine {
  y: number;
  dashed: boolean;
}

const GUIDE_PAD = 48;
const GUIDE_EDGE = 0.55;

export function layoutViews(bounds: Bounds, sheet: SheetSize): ViewsLayout {
  const tallWorld = Math.max(1e-4, bounds.maxY - bounds.minY);
  const wFront = Math.max(1e-4, bounds.maxX - bounds.minX);
  const wSide = Math.max(1e-4, bounds.maxZ - bounds.minZ);
  const wBack = wFront;
  const zoom = Math.min(
    (sheet.tall - 2 * sheet.padY) / tallWorld,
    (sheet.wide - 2 * sheet.padX - 2 * sheet.minGap) / (wFront + wSide + wBack),
  );
  const pxFront = wFront * zoom;
  const pxSide = wSide * zoom;
  const pxBack = wBack * zoom;
  const pxTall = tallWorld * zoom;
  const gap = Math.min(sheet.maxGap, (sheet.wide - 2 * sheet.padX - pxFront - pxSide - pxBack) / 2);
  const totalW = pxFront + pxSide + pxBack + 2 * gap;
  const startX = (sheet.wide - totalW) / 2;
  const topY = (sheet.tall - pxTall) / 2;
  const baselineY = topY + pxTall;
  const midX = (bounds.minX + bounds.maxX) / 2;
  const midZ = (bounds.minZ + bounds.maxZ) / 2;
  const slots: readonly [ViewSlot, ViewSlot, ViewSlot] = [
    {
      name: "front",
      angle: 0,
      centerX: midX,
      worldW: wFront,
      x: startX,
      y: topY,
      w: pxFront,
      h: pxTall,
    },
    {
      name: "side",
      angle: -Math.PI / 2,
      centerX: -midZ,
      worldW: wSide,
      x: startX + pxFront + gap,
      y: topY,
      w: pxSide,
      h: pxTall,
    },
    {
      name: "back",
      angle: Math.PI,
      centerX: -midX,
      worldW: wBack,
      x: startX + pxFront + gap + pxSide + gap,
      y: topY,
      w: pxBack,
      h: pxTall,
    },
  ];
  return {
    slots,
    zoom,
    baselineY,
    guideLeft: Math.max(sheet.padX * GUIDE_EDGE, startX - GUIDE_PAD),
    guideRight: Math.min(sheet.wide - sheet.padX * GUIDE_EDGE, startX + totalW + GUIDE_PAD),
    yPx: (worldY: number) => baselineY - (worldY - bounds.minY) * zoom,
  };
}

export function guideLines(
  primaryYs: readonly number[],
  secondaryYs: readonly number[],
  yPx: (worldY: number) => number,
  minGapPx = 24,
): GuideLine[] {
  const lines: GuideLine[] = [];
  const place = (ys: readonly number[], dashed: boolean): void => {
    for (const worldY of ys) {
      if (!Number.isFinite(worldY)) continue;
      const y = yPx(worldY);
      if (lines.every((line) => Math.abs(line.y - y) >= minGapPx)) lines.push({ y, dashed });
    }
  };
  place(primaryYs, false);
  place(secondaryYs, true);
  return lines;
}
