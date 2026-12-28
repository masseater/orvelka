import { discoverMechs, discoverScenes } from "#/bench/index.studio.ts";

export type CatalogCategory = "mechs" | "scenes" | "assets";

interface GalleryEntry {
  src: string;
  title: string;
  sub: string;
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
      {
        src: "./catalog/mechs/all.webp",
        title: "ALL MECHS OVERVIEW",
        sub: "全機体三面図一覧",
        wide: true,
      },
      ...discoverMechs().map((m) => ({
        src: `./catalog/mechs/${m.id}.webp`,
        title: `${m.name}  ${m.cost}`,
        sub: m.kana,
        mechId: m.id,
      })),
    ];
  }
  if (category === "scenes") {
    return [
      {
        src: "./catalog/scenes/all.webp",
        title: "ALL SCENES OVERVIEW",
        sub: "全象徴シーン一覧",
        wide: true,
      },
      ...discoverScenes().map((s) => ({
        src: `./catalog/scenes/${s.id}.webp`,
        title: s.label,
        sub: s.id,
      })),
    ];
  }
  return ASSET_SHEETS.map((a) => ({
    src: `./catalog/assets/${a.id}.webp`,
    title: a.title,
    sub: a.sub,
    wide: true,
  }));
}

export class CatalogView {
  private category: CatalogCategory = "mechs";
  private items: GalleryEntry[] = [];
  private active = -1;
  private readonly grid: HTMLElement;
  private readonly tabButtons: NodeListOf<HTMLButtonElement>;
  private readonly lightbox: HTMLElement;
  private readonly lbImg: HTMLImageElement;
  private readonly lbCaption: HTMLElement;
  private readonly lbJump: HTMLButtonElement;
  private readonly onJumpMech: (mechId: string) => void;

  constructor(onJumpMech: (mechId: string) => void) {
    this.onJumpMech = onJumpMech;
    this.grid = document.querySelector("#catalog-grid")!;
    this.tabButtons = document.querySelectorAll("#catalog-tabs button");
    this.lightbox = document.querySelector("#lightbox")!;
    this.lbImg = document.querySelector("#lb-img")!;
    this.lbCaption = document.querySelector("#lb-caption")!;
    this.lbJump = document.querySelector("#lb-jump")!;
    this.bind();
    this.render("mechs");
  }

  private bind(): void {
    for (const btn of this.tabButtons) {
      btn.addEventListener("click", () => {
        this.render(btn.dataset["cat"] as CatalogCategory);
      });
    }
    document.querySelector("#lb-close")!.addEventListener("click", () => this.close());
    document.querySelector("#lb-close-bg")!.addEventListener("click", () => this.close());
    document.querySelector("#lb-prev")!.addEventListener("click", () => this.step(-1));
    document.querySelector("#lb-next")!.addEventListener("click", () => this.step(1));
    this.lbJump.addEventListener("click", () => {
      const entry = this.items[this.active];
      if (!entry?.mechId) return;
      this.close();
      this.onJumpMech(entry.mechId);
    });
    window.addEventListener("keydown", (e) => {
      if (this.lightbox.hidden) return;
      if (e.key === "Escape") this.close();
      if (e.key === "ArrowLeft") this.step(-1);
      if (e.key === "ArrowRight") this.step(1);
    });
  }

  render(category: CatalogCategory): void {
    this.category = category;
    for (const btn of this.tabButtons) {
      btn.setAttribute("aria-selected", String(btn.dataset["cat"] === this.category));
    }
    this.items = entriesFor(category);
    this.grid.replaceChildren(
      ...this.items.map((item, idx) => {
        const card = document.createElement("article");
        card.className = item.wide ? "cat-card wide" : "cat-card";
        const img = document.createElement("img");
        img.className = "cat-thumb";
        img.src = item.src;
        img.alt = item.title;
        img.loading = item.wide ? "eager" : "lazy";
        img.addEventListener("click", () => this.open(idx));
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

  private open(idx: number): void {
    const item = this.items[idx];
    if (!item) return;
    this.active = idx;
    this.lbImg.src = item.src;
    this.lbImg.alt = item.title;
    this.lbCaption.textContent = `${item.title} — ${item.sub}`;
    this.lbJump.hidden = !item.mechId;
    this.lightbox.hidden = false;
  }

  private step(delta: number): void {
    if (!this.items.length || this.active < 0) return;
    this.open((this.active + delta + this.items.length) % this.items.length);
  }

  private close(): void {
    this.lightbox.hidden = true;
    this.active = -1;
  }
}
