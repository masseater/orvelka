import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { CAUSE, clock } from "#/records/index.ts";
import { COURSES, sortie, type MatchConfig } from "#/sortie/index.ts";
import { BOT, words } from "#/words.ts";
import type { App } from "./app.ts";
import { billing, type Billed } from "./billing.ts";
import { closing } from "./closing.ts";
import { machineName, portrait, stageName } from "./names.ts";
import { filmed, retain } from "./replays.ts";
import { angleOf, fallsOf, review, type Played } from "./review.ts";
import { launch, setup } from "./setup.ts";
import "./result.css";

const SAYS = words(
  {
    dealt: "ダメージ",
    combo: "最大コンボ",
    kills: "撃墜",
    deaths: "被撃墜",
    rematch: "再戦",
    retry: "再挑戦",
    anew: "引き直す",
    same: "同じ機体で",
    next: "次へ",
    replay: "もう一度",
    setup: "編成",
    review: "振り返り",
    keep: "リプレイ保存",
    kept: "保存した",
    film: "動画",
    home: "ホーム",
    list: "一覧へ",
    worst: (cause: string, share: string) => `被弾の${share} ${cause}`,
    strayed: "記録した試合と違う結果になった",
  },
  {
    dealt: "DAMAGE",
    combo: "MAX COMBO",
    kills: "KILLS",
    deaths: "DEATHS",
    rematch: "Rematch",
    retry: "Retry",
    anew: "Reroll",
    same: "Same machines",
    next: "Next",
    replay: "Replay",
    setup: "Setup",
    review: "Review",
    keep: "Save replay",
    kept: "Saved",
    film: "Video",
    home: "Home",
    list: "List",
    worst: (cause, share) => `${share} of hits: ${cause}`,
    strayed: "This replay no longer matches the original match",
  },
);

export interface Outcome extends Played {
  cfg: MatchConfig;
}

type Scored = Billed & Record<(typeof COLUMNS)[number], number>;
const COLUMNS = ["dealt", "combo", "kills", "deaths"] as const;

function scored({ cfg, ended, ledger }: Outcome): readonly [readonly Scored[], readonly Scored[]] {
  const score = (o: Billed): Scored => {
    const { dealt, kills, deaths } = ended.fighters.find((f) => f.slot === o.slot)!;
    const combo = Math.max(0, ...ledger.wounds.flatMap((w) => (w.by === o.slot ? w.damage : [])));
    return { ...o, dealt, combo, kills, deaths };
  };
  const [own, foe] = billing(cfg);
  return [own.map(score), foe.map(score)];
}

function boardHtml(sides: readonly (readonly Scored[])[]): string {
  const all = sides.flat();
  const most = (k: (typeof COLUMNS)[number]): number => Math.max(1, ...all.map((o) => o[k]));
  const best = { dealt: most("dealt"), combo: most("combo"), kills: most("kills"), deaths: -1 };
  const row = (o: Scored, foe: boolean): string =>
    `<li class="${foe ? "foe" : "own"}${o.chip && o.chip !== BOT ? " mine" : ""}" style="--tint:${tintOf(o.machine)};--v:${(o.dealt / best.dealt).toFixed(3)};--i:${all.indexOf(o) + 1}"><span class="cut">${portrait(o.machine, false)}</span><div class="who"><span>${o.chip ? `<i class="chip fig"><b class="flat">${o.chip}</b></i>` : ""}${o.user ? `<small class="flat">${esc(o.user)}</small>` : ""}</span><b class="flat">${esc(machineName(o.machine))}</b></div>${COLUMNS.map((k) => `<i class="fig flat ${k}${o[k] === best[k] ? " best" : ""}">${o[k]}</i>`).join("")}<i class="sweep"></i></li>`;
  return `<ol class="board"><li class="heads">${COLUMNS.map((k) => `<b class="flat">${SAYS[k]}</b>`).join("")}</li>${sides.flatMap((side, k) => side.map((o) => row(o, k > 0))).join("")}</ol>`;
}

export function result(app: App, outcome: Outcome): Page {
  const { cfg, ended: r, ledger, world } = outcome;
  const sides = scored(outcome);
  const mine = sides[0][0]!.slot >> 1;
  const watching = cfg.mode === "replay";
  const seats = cfg.humans.length ? cfg.humans.map((h) => h.slot) : [sides[0][0]!.slot];
  const versus = seats.some((s) => s >> 1 !== mine);
  const won = r.winner === mine;
  const drew = r.winner === 2;

  const angles = (
    cfg.humans.length || watching ? seats.map((s) => angleOf(ledger, world, s)) : [fallsOf(ledger)]
  ).filter((a) => a.moments.length);
  const worst = seats.length > 1 ? undefined : angles[0]?.lesson?.rows[0];
  const look: Row[] = angles.length
    ? [
        {
          id: "review",
          label: SAYS.review,
          ...(worst
            ? { sub: SAYS.worst(CAUSE[worst.cause].name, `${Math.round(worst.share * 100)}%`) }
            : {}),
          act: () => app.menu.open(review(app, outcome, angles)),
        },
      ]
    : [];
  const keep = (): Row =>
    r.replay.kept
      ? { id: "keep", label: SAYS.kept }
      : {
          id: "keep",
          label: SAYS.keep,
          act: () => {
            const full = retain(app, r.replay);
            app.menu.refresh();
            if (full) app.menu.say(full);
          },
        };
  const film = filmed(app, r.replay);
  const shot: Row[] = film.off ? [] : [{ ...film, label: SAYS.film }];
  const leave = (id: string, label: string, page: string, at = ""): Row => ({
    id,
    label,
    act: () => app.leave(page, at),
  });
  const refit = leave("setup", SAYS.setup, "setup");
  const rest = (): Row[] => [...look, keep(), ...shot, leave("home", SAYS.home, "home")];
  const rerun = (id: string, label: string): Row => ({
    id,
    label,
    act: () => app.play({ ...cfg, setup: { ...cfg.setup, seed: app.seed() }, brief: true }),
  });

  const course = cfg.course && COURSES.find((c) => c.id === cfg.course!.id);
  const leg = cfg.course?.leg ?? 0;
  const next = won ? course?.legs[leg + 1] : undefined;
  if (course && won) {
    app.save.course[course.id] = Math.max(app.save.course[course.id] ?? 0, leg + 1);
    app.keep();
  }
  const go = (id: string, label: string, to: number): Row => ({
    id,
    label,
    act: () => {
      if (!cfg.lots)
        return app.play({
          ...sortie("course", app.lots.cast("course", app.form), {
            seed: app.seed(),
            course: { id: course!.id, leg: to },
          }),
          ...(to === leg ? { brief: true } : {}),
        });
      app.leave("courses");
      app.menu.open(setup(app, "course", course!.id, to), "go");
    },
  });
  const rows = (): [Row, ...Row[]] => {
    if (cfg.live) {
      const [first, ...others] = cfg.live.rows();
      return [first!, ...others, ...look, keep(), cfg.live.leave()];
    }
    if (cfg.kind === "watch")
      return [
        {
          id: "next",
          label: SAYS.next,
          value: () => (app.encore ? String(app.encore) : ""),
          act: () => launch(app, "watch", {}, !cfg.lots),
        },
        refit,
        ...rest(),
      ];
    if (watching)
      return [
        { id: "again", label: SAYS.replay, act: () => app.play(cfg) },
        leave("list", SAYS.list, "replays"),
        ...look,
        ...shot,
        leave("home", SAYS.home, "home"),
      ];
    if (next) return [go("next", SAYS.next, leg + 1), refit, ...rest()];
    if (course && won) return [leave("end", SAYS.list, "courses"), refit, ...rest()];
    if (course)
      return cfg.lots
        ? [go("anew", SAYS.anew, leg), rerun("retry", SAYS.same), ...rest()]
        : [go("retry", SAYS.retry, leg), refit, ...rest()];
    return cfg.lots
      ? [leave("anew", SAYS.anew, "setup", "go"), rerun("again", SAYS.same), ...rest()]
      : [rerun("again", SAYS.rematch), refit, ...rest()];
  };

  const place = course ? course.name : stageName(cfg.setup.stage);
  const count = course ? `${leg + 1}/${course.legs.length}` : clock(r.frames);
  const strayed =
    watching && r.hash !== cfg.replay!.hash
      ? `<p class="strayed flat">${icon("warn")}${SAYS.strayed}</p>`
      : "";
  const ahead = next
    ? `<ol class="ahead">${next.foes.map((m) => `<li style="--tint:${tintOf(m)}"><span class="cut">${portrait(m, false)}</span></li>`).join("")}</ol>`
    : "";
  return {
    id: "result",
    make: () => ({
      ...closing(app, {
        name: "result",
        word: drew ? "DRAW" : won || versus || !(cfg.humans.length || watching) ? "WIN" : "LOSE",
        ...(versus && !drew ? { lead: won ? "1P" : "2P" } : {}),
        tone: drew ? "even" : won ? "own" : "foe",
        body: `<div class="site"><b class="flat">${esc(place)}</b><i class="fig flat">${count}</i>${strayed}</div>${boardHtml(sides)}`,
        ahead,
        rows: rows(),
      }),
      live: () => `${app.encore}${cfg.live?.state()}`,
      back: () => app.leave(cfg.live ? "room" : watching ? "replays" : "setup"),
    }),
  };
}
