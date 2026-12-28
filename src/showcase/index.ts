import {
  discoverEffects,
  discoverMechs,
  discoverShots,
  discoverStages,
  type EffectEntry,
  type ShotEntry,
} from "#/bench/index.catalog.ts";
import { ROUNDS } from "#/mech/index.server.ts";
import { MACHINES } from "#/tuning/index.ts";
import {
  CatalogView,
  type AssetGroup,
  type CatalogCategory,
  type CatalogJump,
  type CatalogMode,
} from "./catalog.ts";
import { clipsForMachine, type ClipItem } from "./clips.ts";
import { Filming } from "./filming.ts";
import type { CameraPreset } from "./orbit.ts";
import type { StudioStage } from "./stage.ts";

type Tab = "motions" | "effects" | "catalog";
type EffectMode = "effects" | "shots" | "munitions";
type ShotFilter = "all" | "standard" | "unique";

const STANDARD_LOOKS = new Set(["beam", "bolt", "shell", "missile", "lob", "mine", "hook"]);

const mechs = discoverMechs();
const stages = discoverStages();
const effectsList = discoverEffects();
const shotsList = discoverShots();
const roundsList = [...ROUNDS];

const workspace = document.querySelector<HTMLElement>("#workspace")!;
const tabButtons = document.querySelectorAll<HTMLButtonElement>("#tabs button");
const sidebarHead = document.querySelector<HTMLElement>("#sidebar-head")!;
const sidebarList = document.querySelector<HTMLElement>("#sidebar-list")!;
const catalogPane = document.querySelector<HTMLElement>("#catalog-pane")!;
const fallbackEl = document.querySelector<HTMLElement>("#fallback")!;
const loadingEl = document.querySelector<HTMLElement>("#loading")!;
const loadingText = document.querySelector<HTMLElement>("#loading-text")!;
const hudTitle = document.querySelector<HTMLElement>("#hud-title")!;
const hudControls = document.querySelector<HTMLElement>("#hud-controls")!;
const hudInfo = document.querySelector<HTMLElement>("#hud-info")!;
const btnPlay = document.querySelector<HTMLButtonElement>("#btn-play")!;
const btnPrev = document.querySelector<HTMLButtonElement>("#btn-prev")!;
const btnNext = document.querySelector<HTMLButtonElement>("#btn-next")!;
const btnReplay = document.querySelector<HTMLButtonElement>("#btn-replay")!;
const btnLoop = document.querySelector<HTMLButtonElement>("#btn-loop")!;
const btnAuto = document.querySelector<HTMLButtonElement>("#btn-auto")!;
const btnFilm = document.querySelector<HTMLButtonElement>("#btn-film")!;
const btnExpand = document.querySelector<HTMLButtonElement>("#btn-expand")!;
const scrubber = document.querySelector<HTMLInputElement>("#scrubber")!;
const frameReadout = document.querySelector<HTMLElement>("#frame-readout")!;
const speedButtons = document.querySelectorAll<HTMLButtonElement>(
  ".transport-speed button[data-speed]",
);
const camButtons = document.querySelectorAll<HTMLButtonElement>("#cam-bar button[data-cam]");

let currentTab: Tab = "motions";
let currentMachine = MACHINES.indexOf(mechs[0]!);
let currentClips: ClipItem[] = clipsForMachine(currentMachine);
let currentClip: ClipItem = currentClips[0]!;
let currentStage = -1;
let isAir = false;
let effectMode: EffectMode = "effects";
let shotFilter: ShotFilter = "all";
let searchQuery = "";
let currentEffect: EffectEntry = effectsList[0]!;
let currentShot: ShotEntry = shotsList[0]!;
let currentMunition: string = roundsList[0]!;
let gpuReady = false;
let scrubbing = false;
let loopOn = true;
let autoNext = false;
let speedVal = 1;
let stage: StudioStage | null = null;
let stageBoot: Promise<StudioStage | null> | null = null;

function setLoading(text: string | null): void {
  loadingEl.hidden = text === null;
  if (text) loadingText.textContent = text;
}

async function ensureStage(): Promise<StudioStage | null> {
  if (stage) return gpuReady ? stage : null;
  stageBoot ??= (async () => {
    setLoading("LOADING 3D");
    const { StudioStage: StageCtor } = await import("./stage.ts");
    const s = new StageCtor(
      document.querySelector<HTMLElement>("#viewport")!,
      setLoading,
      (t) => {
        if (!scrubbing) {
          scrubber.max = String(t.total);
          scrubber.value = String(t.frame);
        }
        frameReadout.textContent = `${t.frame} / ${t.total}F`;
        hudInfo.replaceChildren(
          ...t.stats.map(([label, value]) => {
            const el = document.createElement("div");
            el.className = "stat";
            const lb = document.createElement("label");
            lb.textContent = label;
            const val = document.createElement("b");
            val.textContent = value;
            el.append(lb, val);
            return el;
          }),
        );
        syncPlayButton();
      },
      () => {
        if (autoNext) advanceNext();
        else syncPlayButton();
      },
    );
    s.setLoop(loopOn);
    s.setSpeed(speedVal);
    const ok = await s.init(currentTab === "motions" ? currentMachine : 0);
    stage = s;
    gpuReady = ok;
    fallbackEl.hidden = ok;
    if (!ok) setLoading(null);
    return ok ? s : null;
  })();
  return stageBoot;
}

function syncPlayButton(): void {
  const playing = stage?.isPlaying ?? false;
  btnPlay.textContent = playing ? "PAUSE" : "PLAY";
  btnPlay.setAttribute("aria-pressed", String(!playing));
}

function setHudTitle(title: string, sub: string): void {
  const strong = document.createElement("strong");
  strong.textContent = title;
  const span = document.createElement("span");
  span.textContent = sub;
  hudTitle.replaceChildren(strong, span);
}

function handleCatalogJump(jump: CatalogJump): void {
  if (jump.kind === "mech") {
    const idx = MACHINES.findIndex((m) => m.id === jump.mechId);
    if (idx >= 0) {
      currentMachine = idx;
      currentClips = clipsForMachine(idx);
      currentClip = currentClips[0]!;
    }
    switchTab("motions");
    return;
  }
  if (jump.kind === "super") {
    currentMachine = jump.machine;
    currentClips = clipsForMachine(jump.machine);
    currentClip =
      currentClips.find((c) => c.id.includes(".super") || c.tag === "SUPER") ?? currentClips[0]!;
    switchTab("motions");
    return;
  }
  if (jump.kind === "stage") {
    currentStage = jump.stage;
    switchTab("motions");
    return;
  }
  if (jump.kind === "munition") {
    effectMode = "munitions";
    searchQuery = "";
    currentMunition = jump.id;
    switchTab("effects");
    return;
  }
  if (jump.kind === "shot") {
    effectMode = "shots";
    shotFilter = "all";
    searchQuery = "";
    const found = shotsList.find((x) => x.id === jump.id);
    if (found) currentShot = found;
    switchTab("effects");
    return;
  }
  effectMode = "effects";
  searchQuery = "";
  const found = effectsList.find((x) => x.id === jump.id);
  if (found) currentEffect = found;
  switchTab("effects");
}

const catalog = new CatalogView(
  handleCatalogJump,
  () => currentTab === "catalog",
  () => {
    if (currentTab === "catalog") writeHash();
  },
);

function writeHash(): void {
  const p = new URLSearchParams();
  p.set("tab", currentTab);
  if (currentTab === "motions") {
    p.set("mech", MACHINES[currentMachine]!.id);
    p.set("clip", currentClip.id);
  } else if (currentTab === "effects") {
    p.set("kind", effectMode);
    if (effectMode === "effects") p.set("id", currentEffect.id);
    else if (effectMode === "shots") p.set("id", currentShot.id);
    else p.set("id", currentMunition);
  } else {
    const st = catalog.getState();
    p.set("cat", st.category);
    if (st.category === "assets") p.set("group", st.assetGroup);
    p.set("view", st.mode);
    if (st.mode === "single" && st.itemId) p.set("item", st.itemId);
  }
  history.replaceState(null, "", `#${p.toString()}`);
}

function readHash(): void {
  const raw = location.hash.slice(1);
  if (!raw) return;
  const p = new URLSearchParams(raw);
  const tab = p.get("tab");
  if (tab === "motions" || tab === "effects" || tab === "catalog") currentTab = tab;
  const mechId = p.get("mech");
  if (mechId) {
    const idx = MACHINES.findIndex((m) => m.id === mechId);
    if (idx >= 0) {
      currentMachine = idx;
      currentClips = clipsForMachine(idx);
      currentClip = currentClips[0]!;
    }
  }
  const clipId = p.get("clip");
  if (clipId) {
    const found = currentClips.find((c) => c.id === clipId);
    if (found) currentClip = found;
  }
  const kind = p.get("kind");
  if (kind === "effects" || kind === "shots" || kind === "munitions") effectMode = kind;
  const id = p.get("id");
  if (id) {
    if (effectMode === "effects") {
      const e = effectsList.find((x) => x.id === id);
      if (e) currentEffect = e;
    } else if (effectMode === "shots") {
      const s = shotsList.find((x) => x.id === id);
      if (s) currentShot = s;
    } else if (roundsList.includes(id)) {
      currentMunition = id;
    }
  }
  const cat = p.get("cat");
  const view = p.get("view");
  const item = p.get("item");
  const grp = p.get("group");
  const nextCat: CatalogCategory =
    cat === "mechs" || cat === "scenes" || cat === "assets" ? cat : "mechs";
  const nextMode: CatalogMode = view === "grid" ? "grid" : "single";
  const nextGroup: AssetGroup =
    grp === "munitions" ||
    grp === "shots" ||
    grp === "effects" ||
    grp === "supers" ||
    grp === "stages" ||
    grp === "sheets"
      ? grp
      : "all";
  catalog.setState(nextCat, nextMode, item ?? undefined, true, nextGroup);
}

function makeItemButton(
  label: string,
  tag: string,
  active: boolean,
  onClick: () => void,
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = active ? "item-btn active" : "item-btn";
  const lbl = document.createElement("span");
  lbl.className = "item-label";
  lbl.textContent = label;
  const tg = document.createElement("span");
  tg.className = "item-tag";
  tg.textContent = tag;
  btn.append(lbl, tg);
  btn.addEventListener("click", onClick);
  return btn;
}

function renderMotionControls(): void {
  const airBtn = document.createElement("button");
  airBtn.type = "button";
  airBtn.textContent = isAir ? "AIR" : "GROUND";
  airBtn.setAttribute("aria-pressed", String(isAir));
  airBtn.disabled = !currentClip.supportsAir;
  airBtn.addEventListener("click", () => {
    isAir = !isAir;
    renderMotionControls();
    void playCurrent();
  });

  const stageSel = document.createElement("select");
  stageSel.setAttribute("aria-label", "ステージ");
  const studioOpt = document.createElement("option");
  studioOpt.value = "-1";
  studioOpt.textContent = "STUDIO";
  stageSel.append(studioOpt);
  for (const s of stages) {
    const opt = document.createElement("option");
    opt.value = String(s.stage);
    opt.textContent = s.label;
    stageSel.append(opt);
  }
  stageSel.value = String(currentStage);
  stageSel.addEventListener("change", () => {
    currentStage = Number(stageSel.value);
    stageSel.blur();
    void playCurrent();
  });
  hudControls.replaceChildren(airBtn, stageSel);
}

function renderMotionSidebar(): void {
  const select = document.createElement("select");
  select.className = "mech-select";
  select.setAttribute("aria-label", "機体");
  for (const m of mechs) {
    const idx = MACHINES.indexOf(m);
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = `${m.cost}  ${m.name} (${m.kana})`;
    select.append(opt);
  }
  select.value = String(currentMachine);
  select.addEventListener("change", () => {
    currentMachine = Number(select.value);
    currentClips = clipsForMachine(currentMachine);
    currentClip = currentClips.find((c) => c.id === currentClip.id) ?? currentClips[0]!;
    select.blur();
    renderMotionSidebar();
    renderMotionControls();
    void playCurrent();
  });
  const spec = MACHINES[currentMachine]!;
  const meta = document.createElement("div");
  meta.className = "mech-meta";
  const cost = document.createElement("strong");
  cost.textContent = `${spec.cost}`;
  const movesCount = document.createElement("span");
  movesCount.textContent = `${currentClips.length} CLIPS`;
  meta.append(cost, movesCount);
  sidebarHead.replaceChildren(select, meta);

  const groups: ClipItem["group"][] = ["検査", "演出", "基本動作", "武装・格闘"];
  sidebarList.replaceChildren(
    ...groups.map((group) => {
      const box = document.createElement("div");
      const title = document.createElement("div");
      title.className = "group-title";
      title.textContent = group;
      const items = document.createElement("div");
      items.className = "group-items";
      for (const clip of currentClips.filter((c) => c.group === group)) {
        items.append(
          makeItemButton(clip.label, clip.tag, clip.id === currentClip.id, () => {
            currentClip = clip;
            if (!clip.supportsAir) isAir = false;
            renderMotionSidebar();
            renderMotionControls();
            void playCurrent();
          }),
        );
      }
      box.append(title, items);
      return box;
    }),
  );
}

function renderEffectsSidebar(): void {
  const chips = document.createElement("div");
  chips.className = "chip-row";
  for (const [key, label] of [
    ["effects", "EFFECTS"],
    ["shots", "SHOTS"],
    ["munitions", "MUNITIONS"],
  ] as const) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(effectMode === key));
    b.addEventListener("click", () => {
      effectMode = key;
      searchQuery = "";
      renderEffectsSidebar();
      void playCurrent();
    });
    chips.append(b);
  }
  const headNodes: HTMLElement[] = [chips];

  if (effectMode === "shots") {
    const filterRow = document.createElement("div");
    filterRow.className = "chip-row";
    for (const [key, label] of [
      ["all", "ALL"],
      ["standard", "STANDARD"],
      ["unique", "UNIQUE"],
    ] as const) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.setAttribute("aria-pressed", String(shotFilter === key));
      b.addEventListener("click", () => {
        shotFilter = key;
        renderEffectsSidebar();
      });
      filterRow.append(b);
    }
    headNodes.push(filterRow);
  }

  const search = document.createElement("input");
  search.type = "search";
  search.className = "search-input";
  search.placeholder = "絞り込み...";
  search.value = searchQuery;
  search.addEventListener("input", () => {
    searchQuery = search.value.trim().toLowerCase();
    populateEffectsList();
  });
  headNodes.push(search);
  sidebarHead.replaceChildren(...headNodes);
  hudControls.replaceChildren();
  populateEffectsList();
}

function visibleEffects(): EffectEntry[] {
  const match = (s: string) => !searchQuery || s.toLowerCase().includes(searchQuery);
  return effectsList.filter((entry) => match(`${entry.id} ${entry.label}`));
}

function visibleShots(): ShotEntry[] {
  const match = (s: string) => !searchQuery || s.toLowerCase().includes(searchQuery);
  return shotsList.filter((entry) => {
    const standard = STANDARD_LOOKS.has(entry.look) && !entry.spec.lure;
    if (shotFilter === "standard" && !standard) return false;
    if (shotFilter === "unique" && standard) return false;
    return match(`${entry.id} ${entry.label} ${entry.cardId}`);
  });
}

function visibleMunitions(): string[] {
  const match = (s: string) => !searchQuery || s.toLowerCase().includes(searchQuery);
  return roundsList.filter((name) => match(name));
}

function scrollActiveSidebarItem(): void {
  sidebarList.querySelector(".item-btn.active")?.scrollIntoView({ block: "nearest" });
}

function advanceNext(): void {
  if (currentTab === "motions") {
    const idx = currentClips.findIndex((c) => c.id === currentClip.id);
    const next = currentClips[(idx + 1) % currentClips.length];
    if (!next) return;
    currentClip = next;
    if (!next.supportsAir) isAir = false;
    renderMotionSidebar();
    renderMotionControls();
    scrollActiveSidebarItem();
    void playCurrent();
  } else if (currentTab === "effects") {
    if (effectMode === "effects") {
      const list = visibleEffects();
      if (!list.length) return;
      const idx = list.findIndex((e) => e.id === currentEffect.id);
      currentEffect = list[(idx + 1) % list.length]!;
    } else if (effectMode === "shots") {
      const list = visibleShots();
      if (!list.length) return;
      const idx = list.findIndex((s) => s.id === currentShot.id);
      currentShot = list[(idx + 1) % list.length]!;
    } else {
      const list = visibleMunitions();
      if (!list.length) return;
      const idx = list.indexOf(currentMunition);
      currentMunition = list[(idx + 1) % list.length]!;
    }
    populateEffectsList();
    scrollActiveSidebarItem();
    void playCurrent();
  }
}

function populateEffectsList(): void {
  const items = document.createElement("div");
  items.className = "group-items";
  if (effectMode === "effects") {
    for (const entry of visibleEffects()) {
      items.append(
        makeItemButton(entry.label, entry.kind.toUpperCase(), entry.id === currentEffect.id, () => {
          currentEffect = entry;
          populateEffectsList();
          void playCurrent();
        }),
      );
    }
  } else if (effectMode === "shots") {
    for (const entry of visibleShots()) {
      items.append(
        makeItemButton(
          entry.id.toUpperCase(),
          entry.look.toUpperCase(),
          entry.id === currentShot.id,
          () => {
            currentShot = entry;
            populateEffectsList();
            void playCurrent();
          },
        ),
      );
    }
  } else {
    for (const name of visibleMunitions()) {
      items.append(
        makeItemButton(name.toUpperCase(), "3D", name === currentMunition, () => {
          currentMunition = name;
          populateEffectsList();
          void playCurrent();
        }),
      );
    }
  }
  sidebarList.replaceChildren(items);
}

async function playCurrent(): Promise<void> {
  writeHash();
  const s = await ensureStage();
  if (!s || currentTab === "catalog") return;
  s.setActive(true);
  if (currentTab === "motions") {
    const spec = MACHINES[currentMachine]!;
    setHudTitle(currentClip.label, `${spec.name}  ·  ${currentClip.tag}`);
    s.setPlaying(true);
    syncPlayButton();
    await s.loadMotion(currentMachine, currentClip, currentStage, isAir);
  } else if (currentTab === "effects") {
    s.setPlaying(true);
    syncPlayButton();
    if (effectMode === "effects") {
      setHudTitle(currentEffect.label, "COMBAT EFFECT");
      await s.loadEffect(currentEffect);
    } else if (effectMode === "shots") {
      setHudTitle(currentShot.label, `LOOK: ${currentShot.look.toUpperCase()}`);
      await s.loadShot(currentShot);
    } else {
      setHudTitle(currentMunition.toUpperCase(), "MUNITION TURNTABLE");
      await s.loadMunition(currentMunition);
    }
  }
}

function switchTab(tab: Tab): void {
  currentTab = tab;
  for (const btn of tabButtons) {
    btn.setAttribute("aria-selected", String(btn.dataset["tab"] === tab));
  }
  const isCatalog = tab === "catalog";
  workspace.classList.toggle("catalog-mode", isCatalog);
  if (isCatalog) {
    workspace.classList.remove("stage-expanded");
    btnExpand.setAttribute("aria-pressed", "false");
    btnExpand.textContent = "FULL";
    catalog.mount();
  }
  catalogPane.hidden = !isCatalog;
  if (stage) stage.setActive(!isCatalog && gpuReady);
  if (tab === "motions") {
    renderMotionSidebar();
    renderMotionControls();
  } else if (tab === "effects") {
    renderEffectsSidebar();
  }
  writeHash();
  if (!isCatalog) void playCurrent();
}

btnExpand.addEventListener("click", () => {
  const expanded = workspace.classList.toggle("stage-expanded");
  btnExpand.setAttribute("aria-pressed", String(expanded));
  btnExpand.textContent = expanded ? "LIST" : "FULL";
});

for (const btn of tabButtons) {
  btn.addEventListener("click", () => switchTab(btn.dataset["tab"] as Tab));
}
btnPlay.addEventListener("click", () => {
  if (!stage) return;
  stage.setPlaying(!stage.isPlaying);
  syncPlayButton();
});
btnPrev.addEventListener("click", () => {
  if (!stage) return;
  stage.nudge(-1);
  syncPlayButton();
});
btnNext.addEventListener("click", () => {
  if (!stage) return;
  stage.nudge(1);
  syncPlayButton();
});
btnReplay.addEventListener("click", () => {
  if (!stage) return;
  stage.replay();
  syncPlayButton();
});
function setLoopMode(loop: boolean, auto: boolean): void {
  loopOn = loop;
  autoNext = auto;
  btnLoop.setAttribute("aria-pressed", String(loopOn));
  btnAuto.setAttribute("aria-pressed", String(autoNext));
  stage?.setLoop(loopOn);
}

btnLoop.addEventListener("click", () => {
  setLoopMode(!loopOn, false);
});
btnAuto.addEventListener("click", () => {
  const next = !autoNext;
  setLoopMode(false, next);
  if (next && stage && !stage.isPlaying) {
    stage.setPlaying(true);
    syncPlayButton();
  }
});
const filming = new Filming(document.querySelector<HTMLElement>("#viewport")!);
function filmed(): string[] {
  if (currentTab === "motions") return [MACHINES[currentMachine]!.kana, currentClip.label];
  if (effectMode === "effects") return [currentEffect.label];
  if (effectMode === "shots") return [currentShot.id];
  return [currentMunition];
}
btnFilm.addEventListener("click", () => {
  if (stage && gpuReady) void filming.shoot(stage, ...filmed());
});
scrubber.addEventListener("pointerdown", () => {
  scrubbing = true;
});
scrubber.addEventListener("input", () => {
  if (!stage) return;
  stage.setPlaying(false);
  stage.seek(Number(scrubber.value));
  syncPlayButton();
});
window.addEventListener("pointerup", () => {
  scrubbing = false;
});
for (const btn of speedButtons) {
  btn.addEventListener("click", () => {
    speedVal = Number(btn.dataset["speed"]);
    stage?.setSpeed(speedVal);
    for (const b of speedButtons) b.setAttribute("aria-pressed", String(b === btn));
  });
}
for (const btn of camButtons) {
  btn.addEventListener("click", () => stage?.setCameraPreset(btn.dataset["cam"] as CameraPreset));
}
window.addEventListener("keydown", (e) => {
  if (currentTab === "catalog") return;
  if ((e.target as HTMLElement).matches("input, select, textarea")) return;
  if (e.code === "Space") {
    e.preventDefault();
    if (!stage) return;
    stage.setPlaying(!stage.isPlaying);
    syncPlayButton();
  } else if (e.key === "r" || e.key === "R") {
    if (!stage) return;
    stage.replay();
    syncPlayButton();
  } else if (e.key === "a" || e.key === "A") {
    const next = !autoNext;
    setLoopMode(false, next);
    if (next && stage && !stage.isPlaying) {
      stage.setPlaying(true);
      syncPlayButton();
    }
  } else if (e.key === ",") {
    if (!stage) return;
    stage.nudge(-1);
    syncPlayButton();
  } else if (e.key === ".") {
    if (!stage) return;
    stage.nudge(1);
    syncPlayButton();
  }
});

window.addEventListener("pagehide", () => stage?.dispose());

readHash();
switchTab(currentTab);
