import { discoverMechs, discoverScenes } from "#/bench/index.catalog.ts";

export type CatalogCategory = "mechs" | "scenes" | "assets";
export type CatalogMode = "single" | "grid";

interface GalleryEntry {
  id: string;
  src: string;
  title: string;
  sub: string;
  tag: string;
  wide?: boolean;
  mechId?: string;
}

const ASSET_SHEETS: readonly { id: string; title: string; sub: string }[] = [
  { id: "munitions", title: "MUNITIONS", sub: "標準弾体・ミサイル・ビット形状" },
  { id: "shots", title: "SHOTS", sub: "射撃・照射・設置系エフェクト" },
  { id: "effects", title: "EFFECTS", sub: "覚醒・命中・爆発・防御・撃墜" },
  { id: "supers", title: "SUPERS", sub: "全機体の覚醒技" },
  { id: "stages", title: "STAGES", sub: "全ステージ全景" },
];

function entriesFor(category: CatalogCategory): GalleryEntry[] {
  if (category === "mechs") {
    return [
      ...discoverMechs().map((m) => ({
        id: m.id,
        src: `./catalog/mechs/${m.id}.webp`,
        title: `${m.name}  ${m.cost}`,
        sub: m.kana,
        tag: String(m.cost),
        mechId: m.id,
      })),
      {
        id: "all",
        src: "./catalog/mechs/all.webp",
        title: "ALL MECHS OVERVIEW",
        sub: "全機体三面図一覧",
        tag: "ALL",
        wide: true,
      },
    ];
  }
  if (category === "scenes") {
    return [
      ...discoverScenes().map((s, i) => ({
        id: s.id,
        src: `./catalog/scenes/${s.id}.webp`,
        title: s.label,
        sub: s.id,
        tag: String(i + 1),
      })),
      {
        id: "all",
        src: "./catalog/scenes/all.webp",
        title: "ALL SCENES OVERVIEW",
        sub: "全象徴シーン一覧",
        tag: "ALL",
        wide: true,
      },
    ];
  }
  return ASSET_SHEETS.map((a, i) => ({
    id: a.id,
    src: `./catalog/assets/${a.id}.webp`,
    title: a.title,
    sub: a.sub,
    tag: String(i + 1),
    wide: true,
  }));
}

function attachSwipe(el: HTMLElement, onStep: (delta: number) => void, onSwiped: () => void): void {
  let start: { id: number; x: number; y: number } | null = null;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  el.addEventListener("pointerup", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      onSwiped();
      onStep(dx < 0 ? 1 : -1);
    }
  });
  el.addEventListener("pointercancel", () => {
    start = null;
  });
}

export class CatalogView {
  private category: CatalogCategory = "mechs";
  private mode: CatalogMode = "single";
  private items: GalleryEntry[] = [];
  private index = 0;
  private swipedAt = 0;
  private mounted = false;
  private gridDirty = true;
  private pendingItemId: string | undefined = undefined;
  private readonly singleEl: HTMLElement;
  private readonly grid: HTMLElement;
  private readonly tabButtons: NodeListOf<HTMLButtonElement>;
  private readonly modeButtons: NodeListOf<HTMLButtonElement>;
  private readonly listEl: HTMLElement;
  private readonly stageEl: HTMLElement;
  private readonly imgEl: HTMLImageElement;
  private readonly titleEl: HTMLElement;
  private readonly subEl: HTMLElement;
  private readonly jumpBtn: HTMLButtonElement;
  private readonly zoomBtn: HTMLButtonElement;
  private readonly prevBtn: HTMLButtonElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly selectEl: HTMLSelectElement;
  private readonly countEl: HTMLElement;
  private readonly lightbox: HTMLElement;
  private readonly lbBody: HTMLElement;
  private readonly lbImg: HTMLImageElement;
  private readonly lbCaption: HTMLElement;
  private readonly lbJump: HTMLButtonElement;
  private readonly onJumpMech: (mechId: string) => void;
  private readonly isVisible: () => boolean;
  private readonly onChange: () => void;

  constructor(
    onJumpMech: (mechId: string) => void,
    isVisible: () => boolean,
    onChange: () => void,
  ) {
    this.onJumpMech = onJumpMech;
    this.isVisible = isVisible;
    this.onChange = onChange;
    this.singleEl = document.querySelector("#catalog-single")!;
    this.grid = document.querySelector("#catalog-grid")!;
    this.tabButtons = document.querySelectorAll("#catalog-tabs button");
    this.modeButtons = document.querySelectorAll("#catalog-modes button");
    this.listEl = document.querySelector("#cat-list")!;
    this.stageEl = document.querySelector("#cat-stage")!;
    this.imgEl = document.querySelector("#cat-img")!;
    this.titleEl = document.querySelector("#cat-title")!;
    this.subEl = document.querySelector("#cat-sub")!;
    this.jumpBtn = document.querySelector("#cat-jump")!;
    this.zoomBtn = document.querySelector("#cat-zoom")!;
    this.prevBtn = document.querySelector("#cat-prev")!;
    this.nextBtn = document.querySelector("#cat-next")!;
    this.selectEl = document.querySelector("#cat-select")!;
    this.countEl = document.querySelector("#cat-count")!;
    this.lightbox = document.querySelector("#lightbox")!;
    this.lbBody = document.querySelector(".lb-body")!;
    this.lbImg = document.querySelector("#lb-img")!;
    this.lbCaption = document.querySelector("#lb-caption")!;
    this.lbJump = document.querySelector("#lb-jump")!;
    this.imgEl.decoding = "async";
    this.bind();
    this.setState("mechs", "single", undefined, true);
  }

  mount(): void {
    if (this.mounted) return;
    this.mounted = true;
    this.render(this.category, this.pendingItemId, true);
  }

  getState(): { category: CatalogCategory; mode: CatalogMode; itemId: string } {
    return {
      category: this.category,
      mode: this.mode,
      itemId: this.mounted ? (this.items[this.index]?.id ?? "") : (this.pendingItemId ?? ""),
    };
  }

  setState(category: CatalogCategory, mode: CatalogMode, itemId?: string, silent = false): void {
    this.mode = mode;
    this.applyMode(true);
    this.render(category, itemId, silent);
  }

  private bind(): void {
    for (const btn of this.tabButtons) {
      btn.addEventListener("click", () => {
        this.render(btn.dataset["cat"] as CatalogCategory);
      });
    }
    for (const btn of this.modeButtons) {
      btn.addEventListener("click", () => {
        this.setMode(btn.dataset["mode"] as CatalogMode);
      });
    }
    this.prevBtn.addEventListener("click", () => this.step(-1));
    this.nextBtn.addEventListener("click", () => this.step(1));
    this.selectEl.addEventListener("change", () => {
      const next = Number(this.selectEl.value);
      this.selectEl.blur();
      this.selectIndex(next);
    });
    this.jumpBtn.addEventListener("click", () => {
      const entry = this.items[this.index];
      if (entry?.mechId) this.onJumpMech(entry.mechId);
    });
    this.zoomBtn.addEventListener("click", () => this.open(this.index));
    this.stageEl.addEventListener("click", () => {
      if (performance.now() - this.swipedAt > 350) this.open(this.index);
    });
    attachSwipe(
      this.stageEl,
      (delta) => this.step(delta),
      () => {
        this.swipedAt = performance.now();
      },
    );
    attachSwipe(
      this.lbBody,
      (delta) => this.stepLightbox(delta),
      () => {
        this.swipedAt = performance.now();
      },
    );
    document.querySelector("#lb-close")!.addEventListener("click", () => this.close());
    document.querySelector("#lb-close-bg")!.addEventListener("click", () => this.close());
    document.querySelector("#lb-prev")!.addEventListener("click", () => this.stepLightbox(-1));
    document.querySelector("#lb-next")!.addEventListener("click", () => this.stepLightbox(1));
    this.lbJump.addEventListener("click", () => {
      const entry = this.items[this.index];
      if (!entry?.mechId) return;
      this.close();
      this.onJumpMech(entry.mechId);
    });
    window.addEventListener("keydown", (e) => {
      if (!this.lightbox.hidden) {
        if (e.key === "Escape") this.close();
        if (e.key === "ArrowLeft") this.stepLightbox(-1);
        if (e.key === "ArrowRight") this.stepLightbox(1);
        return;
      }
      if (!this.isVisible() || this.mode !== "single") return;
      if ((e.target as HTMLElement).matches("input, select, textarea")) return;
      if (e.key === "ArrowLeft") this.step(-1);
      if (e.key === "ArrowRight") this.step(1);
    });
  }

  private applyMode(silent: boolean): void {
    for (const btn of this.modeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset["mode"] === this.mode));
    }
    this.singleEl.hidden = this.mode !== "single";
    this.grid.hidden = this.mode !== "grid";
    if (!silent) this.onChange();
  }

  private setMode(mode: CatalogMode): void {
    this.mode = mode;
    this.applyMode(false);
    if (!this.mounted) return;
    if (mode === "grid" && this.gridDirty) this.buildGrid();
    if (mode === "single") this.syncSingle(false);
  }

  private buildGrid(): void {
    this.gridDirty = false;
    this.grid.replaceChildren(
      ...this.items.map((item, idx) => {
        const card = document.createElement("article");
        card.className = item.wide ? "cat-card wide" : "cat-card";
        const img = document.createElement("img");
        img.className = "cat-thumb";
        img.src = item.src;
        img.alt = item.title;
        img.loading = "lazy";
        img.decoding = "async";
        img.addEventListener("click", () => {
          this.index = idx;
          this.setMode("single");
        });
        const foot = document.createElement("div");
        foot.className = "cat-foot";
        const left = document.createElement("div");
        const title = document.createElement("span");
        title.className = "cat-title";
        title.textContent = item.title;
        const sub = document.createElement("span");
        sub.className = "cat-sub";
        sub.textContent = item.sub;
        left.append(title, sub);
        foot.append(left);
        if (item.mechId) {
          const jump = document.createElement("button");
          jump.type = "button";
          jump.className = "cat-jump";
          jump.textContent = "3Dで再生 →";
          jump.addEventListener("click", () => this.onJumpMech(item.mechId!));
          foot.append(jump);
        }
        card.append(img, foot);
        return card;
      }),
    );
  }

  render(category: CatalogCategory, itemId?: string, silent = false): void {
    this.category = category;
    for (const btn of this.tabButtons) {
      btn.setAttribute("aria-selected", String(btn.dataset["cat"] === this.category));
    }
    if (!this.mounted) {
      this.pendingItemId = itemId;
      return;
    }
    this.items = entriesFor(category);
    const found = itemId ? this.items.findIndex((item) => item.id === itemId) : 0;
    this.index = found >= 0 ? found : 0;

    this.listEl.replaceChildren(
      ...this.items.map((item, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = idx === this.index ? "item-btn active" : "item-btn";
        const lbl = document.createElement("span");
        lbl.className = "item-label";
        lbl.textContent = item.title;
        const tg = document.createElement("span");
        tg.className = "item-tag";
        tg.textContent = item.tag;
        btn.append(lbl, tg);
        btn.addEventListener("click", () => this.selectIndex(idx));
        return btn;
      }),
    );

    this.selectEl.replaceChildren(
      ...this.items.map((item, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = `${idx + 1}/${this.items.length}  ${item.title}`;
        return opt;
      }),
    );

    this.grid.replaceChildren();
    this.gridDirty = true;
    if (this.mode === "grid") {
      this.buildGrid();
      if (!silent) this.onChange();
    } else {
      this.syncSingle(silent);
    }
  }

  private selectIndex(idx: number): void {
    if (!this.items.length) return;
    this.index = (idx + this.items.length) % this.items.length;
    this.syncSingle(false);
  }

  private step(delta: number): void {
    this.selectIndex(this.index + delta);
  }

  private syncSingle(silent: boolean): void {
    const item = this.items[this.index];
    if (!item) return;
    this.pendingItemId = item.id;
    this.imgEl.src = item.src;
    this.imgEl.alt = item.title;
    this.titleEl.textContent = item.title;
    this.subEl.textContent = item.sub;
    this.jumpBtn.hidden = !item.mechId;
    this.selectEl.value = String(this.index);
    this.countEl.textContent = `${this.index + 1} / ${this.items.length}`;
    const buttons = this.listEl.querySelectorAll<HTMLButtonElement>(".item-btn");
    for (let i = 0; i < buttons.length; i++) {
      const active = i === this.index;
      buttons[i]!.classList.toggle("active", active);
      if (active) buttons[i]!.scrollIntoView({ block: "nearest" });
    }
    if (!silent) this.onChange();
  }

  private open(idx: number): void {
    const item = this.items[idx];
    if (!item) return;
    this.index = idx;
    this.lbImg.src = item.src;
    this.lbImg.alt = item.title;
    this.lbCaption.textContent = `${item.title} — ${item.sub}`;
    this.lbJump.hidden = !item.mechId;
    this.lightbox.hidden = false;
  }

  private stepLightbox(delta: number): void {
    if (!this.items.length) return;
    const next = (this.index + delta + this.items.length) % this.items.length;
    this.open(next);
    this.syncSingle(false);
  }

  private close(): void {
    this.lightbox.hidden = true;
  }
}
