import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Result } from "#/match/index.ts";
import type { Page, Panel, Row } from "#/menu/index.ts";
import {
  CAUSE,
  clock,
  fallsHtml,
  lessonOf,
  whyHtml,
  type Ledger,
  type Wound,
} from "#/records/index.ts";
import type { World } from "#/sim/index.ts";
import { COURSES, SQUADS, sortie, type MatchConfig } from "#/sortie/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { minutes, type App } from "./app.ts";
import { filmed, retain } from "./replays.ts";
import { launch, setup } from "./setup.ts";

const LAST = 3;

export interface Outcome {
  cfg: MatchConfig;
  ended: Result;
  seats: number[];
  ledger: Ledger;
  world: World;
}

export function result(app: App, { cfg, ended: r, seats, ledger, world }: Outcome): Page {
  const team = (slot: number): number => r.fighters.find((f) => f.slot === slot)!.team;
  const mine = team(seats[0]!);
  const watching = cfg.mode === "replay";
  const versus = seats.length > 1 && team(seats[1]!) !== mine;
  const won = r.winner === mine;
  const aside = !cfg.humans.length && !watching;
  const word =
    r.winner === 2
      ? "ヒキワケ"
      : aside
        ? `${r.winner + 1}クミ ノ カチ`
        : versus
          ? won
            ? "1P ノ カチ"
            : "2P ノ カチ"
          : won
            ? "カチ"
            : "マケ";
  const tone = r.winner === 2 ? "" : aside || versus || won ? "win" : "lose";
  const names = cfg.names ?? cfg.replay?.names;
  const who = (s: number): string =>
    names?.[s] && (aside || watching || !seats.includes(s))
      ? esc(names[s])
      : aside
        ? SQUADS[team(s) as 0 | 1]
        : seats.includes(s) && !watching
          ? seats.length > 1
            ? `${seats.indexOf(s) + 1}P`
            : "自分"
          : versus
            ? `${team(s) === mine ? 1 : 2}P の相方`
            : team(s) === mine
              ? watching && s === seats[0]
                ? "自分"
                : "相方"
              : "敵";
  const strayed =
    watching && r.hash !== cfg.replay!.hash
      ? `<p class="warn">${icon("warn")}記録した試合と違う結果になった</p>`
      : "";
  const body = `${strayed}<table><tr><th colspan="2">${world.stage.kana}　${minutes(r.frames)}</th><th>与えたダメージ</th><th>撃墜</th><th>被撃墜</th></tr>${r.fighters.map((f) => `<tr class="${seats.includes(f.slot) && !aside ? "me" : ""}"><td><span class="draft">${MACHINES[f.machine]!.name}</span></td><td>${who(f.slot)}</td><td><span class="draft">${f.dealt}</span></td><td><span class="draft">${f.kills}</span></td><td><span class="draft">${f.deaths}</span></td></tr>`).join("")}</table>`;
  const many = seats.length > 1;
  const views = seats.map((slot, k) => {
    const lesson = lessonOf(ledger, world, slot, many ? 2 : 3);
    const sides: [string, string] = versus ? [`${k + 1}P 側`, `${2 - k}P 側`] : ["自軍", "敵軍"];
    return {
      slot,
      name: many ? `${k + 1}P ` : "",
      lesson,
      html: whyHtml(ledger, world, slot, lesson, sides, many ? `${k + 1}P が` : ""),
    };
  });
  type View = (typeof views)[number];
  const why = (v: View) => (): Panel => ({ kind: "why", html: v.html });
  const clip = (o: Wound, slot: number) => (): void =>
    app.play({
      setup: r.replay.setup,
      humans: [],
      levels: [],
      mode: "replay",
      replay: r.replay,
      clip: {
        from: Math.max(1, o.frame - 170),
        until: Math.min(r.frames + 140, o.last + 70),
        slot,
      },
    });
  const scene =
    (v: View) =>
    (o: Wound, i: number): Row => ({
      id: `scene${v.slot}.${i}`,
      label: `${v.name}${clock(o.frame)} の被弾を見る`,
      panel: why(v),
      value: () => `${CAUSE[o.cause].name} ${o.damage}`,
      act: clip(o, v.slot),
    });
  const falls = ledger.wounds.filter((o) => o.dead);
  const fall = (o: Wound, i: number): Row => ({
    id: `fall${i}`,
    label: `${clock(o.last)} の撃墜を見る`,
    value: () => MACHINES[r.fighters.find((f) => f.slot === o.slot)!.machine]!.kana,
    act: clip(o, o.by),
  });
  const scenes = aside
    ? falls.slice(-LAST).map(fall)
    : views.flatMap((v) => v.lesson.scenes.map(scene(v)));
  const saved: Row = {
    id: "keep",
    label: "リプレイを残す",
    value: () => (r.replay.kept ? "残した" : ""),
    act: () => {
      const full = retain(app, r.replay);
      app.menu.refresh();
      if (full) app.menu.say(full);
    },
  };
  const shot = filmed(app, r.replay);
  const home: Row = { id: "home", label: "メニューへ", act: () => app.leave("home") };
  const refit: Row = { id: "setup", label: "編成を変える", act: () => app.leave("setup") };
  const rerun = (): void =>
    app.play({ ...cfg, setup: { ...cfg.setup, seed: app.seed() }, brief: true });

  const course = cfg.course && COURSES.find((c) => c.id === cfg.course!.id);
  if (course && won) {
    app.save.course[course.id] = Math.max(app.save.course[course.id] ?? 0, cfg.course!.leg + 1);
    app.keep();
  }
  const rows = (): Row[] => {
    if (cfg.kind === "watch")
      return [
        {
          id: "next",
          label: "次の試合を見る",
          value: () => (app.encore ? `あと${app.encore}秒` : ""),
          act: () => launch(app, "watch", {}, !cfg.lots),
        },
        refit,
        ...scenes,
        saved,
        shot,
        home,
      ];
    if (cfg.live) return [...cfg.live.rows(), ...scenes, saved, cfg.live.leave()];
    if (course) {
      const leg = cfg.course!.leg;
      const go = (to: number) => (): void => {
        if (!cfg.lots)
          return app.play({
            ...sortie("course", app.lots.cast("course", app.form), {
              seed: app.seed(),
              course: { id: course.id, leg: to },
            }),
            ...(to === leg ? { brief: true } : {}),
          });
        app.leave("courses");
        app.menu.open(setup(app, "course", course.id, to), "go");
      };
      const next = course.legs[leg + 1];
      if (!won && cfg.lots)
        return [
          { id: "anew", label: "引き直して挑む", act: go(leg) },
          { id: "retry", label: "同じ機体で挑む", act: rerun },
          ...scenes,
          saved,
          shot,
          home,
        ];
      const first: Row = !won
        ? { id: "retry", label: "もう一度挑む", act: go(leg) }
        : next
          ? {
              id: "next",
              label: "次の戦いへ",
              value: () => `第${leg + 2}戦　${next.foes.map((m) => MACHINES[m]!.kana).join("・")}`,
              act: go(leg + 1),
            }
          : { id: "end", label: "コースを終える", act: () => app.leave("courses") };
      return [first, refit, ...scenes, saved, shot, home];
    }
    if (watching) {
      return [
        { id: "again", label: "もう一度見る", act: () => app.play(cfg) },
        ...scenes,
        shot,
        { id: "list", label: "リプレイの一覧へ", act: () => app.leave("replays") },
        home,
      ];
    }
    const again: Row = { id: "again", label: "同じ組で再戦", act: rerun };
    return [
      ...(cfg.lots
        ? [{ id: "anew", label: "引き直して再戦", act: () => app.leave("setup", "go") }, again]
        : [again, refit]),
      ...scenes,
      saved,
      shot,
      home,
    ];
  };
  return {
    id: "result",
    make: () => ({
      title: word,
      kind: "result",
      fine: true,
      top: `<h1 class="draft verdict ${tone}" style="--n:${word.length}">${word}</h1>`,
      body,
      rows: rows(),
      panel: aside
        ? () => ({ kind: "why", html: fallsHtml(ledger, world, falls, SQUADS) })
        : why(views[0]!),
      ...(cfg.live
        ? { back: () => app.leave("room"), backLabel: "部屋へ", live: cfg.live.state }
        : {
            live: () => `${app.encore}`,
            back: () => app.leave(watching ? "replays" : "setup"),
            backLabel: watching ? "一覧へ" : "編成へ",
          }),
    }),
  };
}
