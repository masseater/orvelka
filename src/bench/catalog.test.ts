import { describe, expect, it } from "vite-plus/test";
import { ROUNDS } from "#/mech/index.server.ts";
import { BURSTS, CARDS, MACHINES, STAGES, isMelee, type Look } from "#/tuning/index.ts";
import {
  discoverEffects,
  discoverMechs,
  discoverScenes,
  discoverShots,
  discoverStages,
  discoverSupers,
} from "./catalog-discovery.ts";
import { guideLines, layoutViews, type Bounds, type SheetSize } from "./views-layout.ts";

const SHEET: SheetSize = {
  wide: 1920,
  tall: 1080,
  padX: 96,
  padY: 72,
  minGap: 64,
  maxGap: 220,
};

const TALL_NARROW: Bounds = { minX: -5, maxX: 5, minY: 0, maxY: 20, minZ: -3, maxZ: 4 };
const WIDE_WINGED: Bounds = { minX: -12, maxX: 12, minY: 0, maxY: 18, minZ: -5, maxZ: 4 };
const DEEP_BACKPACK: Bounds = { minX: -4, maxX: 5, minY: -0.5, maxY: 19.5, minZ: -11, maxZ: 6 };

describe("layoutViews", () => {
  it("shares identical zoom and vertical baseline across all three views", () => {
    const layout = layoutViews(TALL_NARROW, SHEET);
    const [front, side, back] = layout.slots;
    expect(layout.slots).toHaveLength(3);
    expect(front.y).toBeCloseTo(side.y, 6);
    expect(side.y).toBeCloseTo(back.y, 6);
    expect(front.h).toBeCloseTo(side.h, 6);
    expect(side.h).toBeCloseTo(back.h, 6);
    expect(layout.yPx(TALL_NARROW.minY)).toBeCloseTo(layout.baselineY, 6);
    expect(layout.yPx(TALL_NARROW.maxY)).toBeCloseTo(front.y, 6);
    expect(front.angle).toBe(0);
    expect(side.angle).toBeCloseTo(-Math.PI / 2, 6);
    expect(back.angle).toBeCloseTo(Math.PI, 6);
  });

  it("fits every bounding shape inside padding without overlapping slots", () => {
    for (const bounds of [TALL_NARROW, WIDE_WINGED, DEEP_BACKPACK]) {
      const layout = layoutViews(bounds, SHEET);
      const [front, side, back] = layout.slots;
      for (const slot of layout.slots) {
        expect(slot.x).toBeGreaterThanOrEqual(SHEET.padX - 1e-6);
        expect(slot.x + slot.w).toBeLessThanOrEqual(SHEET.wide - SHEET.padX + 1e-6);
        expect(slot.y).toBeGreaterThanOrEqual(SHEET.padY - 1e-6);
        expect(slot.y + slot.h).toBeLessThanOrEqual(SHEET.tall - SHEET.padY + 1e-6);
      }
      expect(side.x - (front.x + front.w)).toBeGreaterThanOrEqual(SHEET.minGap - 1e-6);
      expect(back.x - (side.x + side.w)).toBeGreaterThanOrEqual(SHEET.minGap - 1e-6);
      expect(layout.guideLeft).toBeLessThan(front.x);
      expect(layout.guideRight).toBeGreaterThan(back.x + back.w);
    }
  });

  it("centers the side view horizontally when front and back widths match", () => {
    const layout = layoutViews(DEEP_BACKPACK, SHEET);
    const [front, side, back] = layout.slots;
    expect(front.w).toBeCloseTo(back.w, 6);
    expect(side.x + side.w / 2).toBeCloseTo(SHEET.wide / 2, 6);
    expect(front.centerX).toBeCloseTo((DEEP_BACKPACK.minX + DEEP_BACKPACK.maxX) / 2, 6);
    expect(side.centerX).toBeCloseTo(-(DEEP_BACKPACK.minZ + DEEP_BACKPACK.maxZ) / 2, 6);
    expect(back.centerX).toBeCloseTo(-(DEEP_BACKPACK.minX + DEEP_BACKPACK.maxX) / 2, 6);
  });
});

describe("guideLines", () => {
  it("deduplicates close landmarks and keeps primary solid lines over secondary dashed lines", () => {
    const lines = guideLines([0, 20, 18.8, 10], [10.4, 15, 0.5, 5], (y) => 1000 - y * 40, 24);
    expect(lines).toEqual([
      { y: 1000, dashed: false },
      { y: 200, dashed: false },
      { y: 248, dashed: false },
      { y: 600, dashed: false },
      { y: 400, dashed: true },
      { y: 800, dashed: true },
    ]);
  });
});

describe("catalog discovery", () => {
  it("covers every mech, stage, burst, super, round, and shot Look automatically", () => {
    expect(
      discoverMechs()
        .map((m) => m.id)
        .sort(),
    ).toEqual(MACHINES.map((m) => m.id).sort());
    expect(
      discoverSupers()
        .map((s) => s.id)
        .sort(),
    ).toEqual(MACHINES.map((m) => m.id).sort());
    expect(discoverStages().map((s) => s.id)).toEqual(STAGES.map((s) => s.id));
    expect(ROUNDS.length).toBeGreaterThan(10);
    expect(ROUNDS).not.toContain("fluke");
    expect(ROUNDS).not.toContain("rocket");

    const usedLooks = new Set<Look>();
    for (const card of CARDS.values()) {
      const spawns = isMelee(card.def)
        ? card.def.stages.flatMap((s) => s.spawns ?? [])
        : [...(card.def.spawns ?? []), ...(card.def.assist ?? []).flatMap((a) => a.spawns ?? [])];
      for (const sp of spawns) {
        usedLooks.add(sp.shot.look);
        if (sp.shot.child) usedLooks.add(sp.shot.child.look);
        if (sp.shot.leave) usedLooks.add(sp.shot.leave.look);
      }
    }
    const foundLooks = new Set(discoverShots().map((s) => s.look));
    for (const look of usedLooks) expect(foundLooks.has(look), look).toBe(true);

    const sceneIds = new Set(discoverScenes().map((s) => s.id));
    for (const b of BURSTS) {
      expect(sceneIds.has(`burst-${b.id}`), `scene burst-${b.id}`).toBe(true);
      expect(discoverEffects().some((e) => e.id === `burst-${b.id}`)).toBe(true);
    }
    for (const s of STAGES)
      expect(sceneIds.has(`battle-${s.id}`), `scene battle-${s.id}`).toBe(true);

    expect(new Set(ROUNDS).size).toBe(ROUNDS.length);
    const shotIds = discoverShots().map((s) => s.id);
    expect(new Set(shotIds).size).toBe(shotIds.length);
    const effectIds = discoverEffects().map((e) => e.id);
    expect(new Set(effectIds).size).toBe(effectIds.length);
    const superIds = discoverSupers().map((s) => s.id);
    expect(new Set(superIds).size).toBe(superIds.length);
    const stageIds = discoverStages().map((s) => s.id);
    expect(new Set(stageIds).size).toBe(stageIds.length);
  });
});
