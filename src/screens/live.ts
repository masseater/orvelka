import { DEVICES, type DeviceId } from "#/controls/index.ts";
import type { Row } from "#/menu/index.ts";
import { ANY, type BoutPlan } from "#/net/index.ts";
import { isRematch, nameOf, type Party } from "#/online/index.ts";
import { EVERY, type MatchConfig } from "#/sortie/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { machineName } from "./names.ts";
import { HANDS, SETTLING, quit, sideOf } from "./room.ts";

const SAYS = words(
  {
    rematch: "再戦",
    unready: "取り消す",
    room: "部屋へ戻る",
    stop: "試合を切り上げる",
    keep: "切り上げを取り消す",
    awaits: (who: string) => `${who} を待っている`,
    crowd: (n: number) => `${n}人`,
  },
  {
    rematch: "Rematch",
    unready: "Cancel",
    room: "Back to room",
    stop: "End match early",
    keep: "Keep playing",
    awaits: (who) => `Waiting for ${who}`,
    crowd: (n) => `${n} players`,
  },
);

const toRoom = (app: App): Row => ({
  id: "room",
  label: SAYS.room,
  act: () => app.leave("room"),
});

function exits(app: App, party: Party): Row[] {
  const t = party.room?.table;
  const no = party.room?.no ?? -1;
  if (!party.playing || !t?.bout) return [toRoom(app)];
  const people = new Set(t.bout.seats.filter((n) => n !== null));
  const mine = t.wantToStop.includes(no);
  return [
    {
      id: "stop",
      label: mine ? SAYS.keep : SAYS.stop,
      value: () => `${t.wantToStop.length} / ${people.size}`,
      act: () => party.request({ do: "stop", bout: t.bout!.id, on: !mine }),
    },
  ];
}

function rows(app: App, party: Party): Row[] {
  const { room: r, hands } = party;
  const t = r?.table;
  const back = toRoom(app);
  if (!r?.me || !t || sideOf(party) < 0) return [back];
  if (t.bout) return [{ id: "again", label: SAYS.rematch, off: SETTLING }, back];
  const told = (...text: string[]) => ({
    value: () => [...text, party.countdown].filter(Boolean).join("　"),
  });
  if (party.isReady) {
    const late = [
      ...new Set(
        t.seats.flatMap((q) => (q.no !== null && !(q.ready && party.bars(q.no)) ? [q.no] : [])),
      ),
    ];
    const [one, ...more] = late;
    return [
      {
        id: "again",
        label: SAYS.unready,
        ...told(
          one === undefined
            ? ""
            : SAYS.awaits(more.length ? SAYS.crowd(late.length) : nameOf(r.member(one)!)),
        ),
        act: () => party.request({ do: "ready", ready: false }),
      },
      back,
    ];
  }
  const drawn = HANDS.flatMap((k, i) =>
    hands[i] && app.form[k] === ANY ? [machineName(hands[i].machine)] : [],
  );
  return [
    {
      id: "again",
      label: SAYS.rematch,
      ...told(drawn.length ? `${machineName(ANY)}: ${drawn.join(" / ")}` : ""),
      act: () => party.request({ do: "ready", ready: true }),
    },
    back,
  ];
}

export function onlineMatch(
  app: App,
  party: Party,
  plan: BoutPlan,
  read: (slot: number, own: readonly DeviceId[]) => number,
): MatchConfig {
  const { form } = app;
  const own = (slot: number): DeviceId[] =>
    party.hands.length === 1 ? EVERY : [DEVICES[plan.hands[slot] ? form.devB : form.devA]!];
  const playback = party.enterBout(plan, (slot) => read(slot, own(slot)));
  if (playback.seats.length) app.lots.spend();
  return {
    setup: plan.setup,
    levels: plan.cpuLevels,
    mode: "battle",
    brief: isRematch(plan),
    names: party.names(plan),
    humans: playback.seats.map((slot) => ({ slot, devices: own(slot) })),
    live: {
      playback,
      state: () => party.displayState,
      rows: () => rows(app, party),
      exits: () => exits(app, party),
      leave: () => quit(app, party),
      drawn: () => party.room?.reportLoaded(plan.id),
      clock: (now) => (Math.abs(now - performance.now()) < 100 ? now : performance.now()),
    },
  };
}
