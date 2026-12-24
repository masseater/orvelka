import type { BoutPlan } from "../../net/bout.ts";
import { LETTERS, SIZE, codeIn, isCode, linkTo, newCode } from "../../net/code.ts";
import type { Room } from "../../net/room.ts";
import { type Member, type Rule, type Table, ANY } from "../../net/table.ts";
import type { Slot } from "../../sim/state.ts";
import { type BurstId, BURSTS, CPU, MACHINES } from "../../tuning.ts";
import { type Berth, type Camp, TOLD, crewHtml, rulePanel, tiesPanel, toldPanel } from "../../ui/online.ts";
import { armsPanel, esc } from "../../ui/panels.ts";
import { type Action, DEVICES, type DeviceId } from "../devices.ts";
import { EVERY, type Form } from "../form.ts";
import type { MatchConfig } from "../match.ts";
import type { Page, Row, Spec } from "../menu.ts";
import { type Party, type Trouble, brief, fairDelay, nameOf } from "../party.ts";
import { DELAYS } from "../save.ts";
import { type App, keyOf } from "./app.ts";
import { type Choice, beside, burstRow, deviceRow, drawnPanel, faceOf, levelRow, machineName, machineRow, stageName, stageRow } from "./pickers.ts";

const NAME = 8;
const KANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォッャュョヴー";
const SPELL = `${KANA}ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789`;
const SIDES = ["1組", "2組"];

const WHY: Record<Trouble, string> = {
  relay: "中継サーバーにつながらない。通信を絞っている回線では使えないことがある",
  own: "この PC の回線が直接の通信を通していない。VPN を切る、両方の回線で IPv6 を使えるようにする、別の回線に替える、3人目が部屋に入る、のどれかでつながることがある",
  far: "相手の回線が直接の通信を通していない。相手が VPN を切る、両方の回線で IPv6 を使えるようにする、別の回線に替える、3人目が部屋に入る、のどれかでつながることがある",
  direct: "直接つながらない。どちらかが VPN を切る、両方の回線で IPv6 を使えるようにする、別の回線に替える、3人目が部屋に入る、のどれかでつながることがある",
  nobody: "部屋がまだ見つからない。番号が合っていれば、部屋の人が開いているあいだに入れる",
};
const SIGHTED: readonly (Trouble | null)[] = ["own", "far", "direct"];
const why = (trouble: Trouble, found: string): string => (SIGHTED.includes(trouble) ? `${found}、${WHY[trouble]}` : WHY[trouble]);

export function online(app: App, invited = ""): Page {
  let code = invited;
  const join = (): void => app.enterRoom(code, false);
  return {
    id: "online", make: () => {
      const own = app.save.online;
      const two = own.hands === 2;
      const enter: Row = { id: "join", label: `${code} ニ ハイル`, go: true, lead: `番号 ${code} の部屋につなぐ`, act: join };
      return {
        title: "ツウシンタイセン", fine: true, body: `<p class="warn">${TOLD}</p>`, panel: toldPanel, enter: () => app.pose("setup"),
        rows: [
          ...(isCode(code) ? [enter] : []),
          { id: "make", label: "部屋をつくる", lead: "番号と招待リンクが出る。相手に送ると、同じ部屋に入れる", act: () => app.enterRoom(newCode(), true) },
          { id: "code", label: "番号ではいる", lead: "部屋をつくった人が送ってきた6文字。招待リンクを貼り付けてもよい", act: join, entry: { at: () => code, size: SIZE, letters: LETTERS, set: (v) => (code = v), read: (text) => codeIn(text.slice(text.indexOf("#"))) ?? text }, ...(isCode(code) ? {} : { off: `番号は${SIZE}文字` }) },
          { id: "name", label: "名前", head: "自分", lead: own.name ? "部屋の人に見える名前" : "部屋の人に見える名前。空なら、ゲストと番号になる", entry: { at: () => own.name, size: NAME, letters: SPELL, free: true, set: (v) => {
            own.name = v;
            app.keep();
          } } },
          { id: "hands", label: "この PC で遊ぶ人数", value: () => (two ? "2人" : "1人"), lead: two ? "画面を左右に分けて、二人で部屋に入る" : "二人にすると、画面を左右に分けて部屋に入る", change: () => {
            own.hands = two ? 1 : 2;
            app.keep();
          } },
          ...(two ? [deviceRow(app, "devA", "1P の操作"), deviceRow(app, "devB", "2P の操作")] : []),
          { id: "delay", label: "入力の遅れ", value: () => (own.delay ? `${own.delay}コマ` : "おまかせ"), lead: "1コマは60分の1秒。長くすると操作は遅れ、相手の動きの飛びが減る", change: (d) => {
            own.delay = (own.delay + d + DELAYS + 1) % (DELAYS + 1);
            app.keep();
          } },
        ],
      };
    },
  };
}

const HANDS = ["me", "mate"] as const;

export function handsOf({ form: f, lots, menu }: App, count: number): Slot[] {
  const out: Slot[] = [];
  for (const k of HANDS.slice(0, count)) out.push({ machine: f[k] === ANY ? lots.of(k, out.map((s) => s.machine), menu.cell !== null) : f[k], burst: f[`${k}Burst`] as BurstId });
  return out;
}

export function matchHands(app: App): void {
  const { party, menu } = app;
  if (party?.free && !menu.cell) party.hold(handsOf(app, party.hands.length));
}

const quit = (app: App, party: Party): Row => ({
  id: "quit", label: "部屋を出る", act: () => app.leaveRoom(),
  ...(party.playing ? { sure: "途中で出る。あなたの機体は、終わりまで CPU が動かす" } : party.stage === "in" ? { sure: "部屋を出る。戻るには、もう一度番号かリンクが要る" } : {}),
});

const invite = (app: App, party: Party): Row => ({
  id: "copy", label: "招待リンクをコピー", lead: "開いた相手は、この部屋の入口に着く", act: () => void app.desk.copy(linkTo(party.code, app.desk.page)).then((ok) => app.menu.say(ok ? "コピーした。相手に送る" : `コピーできない。番号 ${party.code} を伝える`)),
});

const sideOf = (party: Party): number => {
  const at = [0, 1].map((h) => party.seat(h)).find((n) => n >= 0);
  return at === undefined ? -1 : at >> 1;
};

const alone = (room: Room, t: Table): boolean => t.seats.every((q) => q.no === null || q.no === room.no);

function muster({ ready, grace }: Party, room: Room, t: Table): string {
  if (alone(room, t)) return "席に着いた人がほかにいないので、CPU と始まる";
  const late = [...new Set(t.seats.flatMap((q) => (q.no !== null && !q.ready && q.no !== room.no ? [q.no] : [])))].map((no) => nameOf(room.member(no)!)).join("、");
  if (ready) return `${late} の準備を待っている。あと${grace}秒で、そのまま始まる`;
  const soon = grace >= 0 ? `あと${grace}秒で、いまの機体のまま始まる` : "";
  return late ? soon || "席に着いた全員の準備がそろうと始まる" : `ほかの人は準備ができている。${soon || "決めると始まる"}`;
}

function seeking(app: App, party: Party): Spec {
  const { stage, trouble, room } = party;
  const refused = room?.refused === "full" ? "部屋がいっぱいで入れない。一度に入れるのは8人まで" : "バージョンが違うので入れない。両方がページを読み直すと、同じバージョンにそろう";
  const lead = stage === "failed" ? "通信の部品を読み込めない。ネットワークを確かめて、もう一度入る" : stage === "refused" ? refused : stage === "reaching" ? "つなぐ用意をしている" : party.sighted ? `番号 ${party.code} の部屋の人を見つけた。${trouble ? "つながるまで試し続ける" : "つないでいる"}` : `番号 ${party.code} の部屋を探している`;
  return {
    title: "ヘヤ", rows: [
      { id: "cancel", label: "やめる", act: () => app.leaveRoom() },
      ...(stage === "seeking" && trouble === "nobody" ? [{ id: "go", label: "この番号で部屋を開く", lead: "先に開いておくと、同じ番号で入った人とつながる", act: () => party.found() }] : []),
    ],
    body: trouble ? `<p class="warn">${why(trouble, "相手は見つかったが")}</p>` : "", lead,
  };
}

const titleOf = (machine: number): string => (machine === ANY ? machineName(ANY) : MACHINES[machine]!.name);

function berths(app: App, party: Party, room: Room, t: Table): Camp[] {
  const own = sideOf(party);
  const plan = t.bout;
  return SIDES.map((name, side) => ({
    name, tone: side === Math.max(0, own) ? "own" : "foe",
    berths: [side * 2, side * 2 + 1].flatMap((n): Berth[] => {
      if (t.rule.duel && n % 2) return [];
      const q = t.seats[n]!;
      const m = q.no === null ? undefined : room.member(q.no);
      if (!m) {
        return [{ machine: titleOf(t.rule.crew[n]!), burst: "", who: `CPU　${CPU.levels[t.rule.level]!.name}`, record: "", bars: null, ready: "", kind: "cpu" }];
      }
      const me = m.no === room.no;
      const k = HANDS[q.hand]!;
      const { machine, burst } = me ? { machine: app.menu.cell && app.form[k] === ANY ? ANY : faceOf(app, k), burst: app.form[`${k}Burst`] } : m.hands[q.hand]!;
      const hidden = own >= 0 && side !== own;
      return [{
        machine: hidden ? "" : titleOf(machine), burst: hidden ? "始まるまで見えない" : BURSTS[burst]!.name, who: nameOf(m, q.hand), record: m.wins + m.losses ? `${m.wins}勝${m.losses}敗` : "",
        bars: me ? null : party.bars(m.no), ready: plan ? (plan.seats.includes(m.no) ? "試合中" : "") : q.ready ? "準備よし" : "", kind: me ? "me" : "man",
      }];
    }),
  }));
}

function seatRow(party: Party, t: Table, me: Member, hand: number, off: Partial<Row>): Row {
  const at = party.seat(hand);
  const { rests } = me.hands[hand]!;
  const now = at >= 0 ? at >> 1 : 2;
  const fit = (side: number): number => {
    const seats = t.rule.duel ? [side * 2] : [side * 2, side * 2 + 1];
    return seats.find((n) => t.seats[n]!.no === null) ?? (at < 0 ? undefined : seats.find((n) => !t.seats[n]!.ready)) ?? -1;
  };
  return {
    id: `side${hand}`, label: "組", ...off, value: () => (at >= 0 ? SIDES[now]! : rests ? "見学" : "席待ち"),
    lead: at < 0 && !rests ? "席が空くと、自動で座る" : "相手の席へ動くと、そこにいた人と入れ替わる。見学は、試合を横から見る",
    change: (d) => {
      for (let k = 1; k < 3; k++) {
        const to = (now + d * k + 6) % 3;
        const seat = to < 2 ? fit(to) : -1;
        if (to === 2) return party.wish({ do: "stand", hand });
        if (seat >= 0) return party.wish({ do: "sit", hand, seat });
      }
    },
  };
}

function readyRow(app: App, party: Party, room: Room, t: Table): Row {
  const { lots } = app;
  const go = { id: "go", go: true, ...(app.form.me === ANY && party.hands.length === 1 ? { panel: () => drawnPanel(app, "me", (i) => armsPanel(i, keyOf(app))) } : {}) } as const;
  if (t.bout) {
    if (party.playing) return { ...go, label: "シアイ ヘ", lead: "試合が始まる", off: "用意をしている" };
    return { ...go, label: "シアイ ヲ ミル", lead: "途中からでも、いまの場面まで早送りで追いつく", act: () => party.watchBout() };
  }
  if (sideOf(party) < 0) return { ...go, label: "ジュンビ", off: room.me!.hands.some((h) => !h.rests) ? "席が空くのを待っている" : "見学している。「組」で席に着くと押せる" };
  const lead = muster(party, room, t);
  if (party.ready) return { ...go, label: "ジュンビ ヲ ヤメル", lead, act: () => party.wish({ do: "ready", ready: false }) };
  return { ...go, label: alone(room, t) ? "シュツゲキ" : "ジュンビ", lead, ...(lots.rolling ? { tone: "ok" } : {}), act: () => (lots.rolling ? lots.land() : party.wish({ do: "ready", ready: true })) };
}

function handRows(app: App, party: Party, t: Table, me: Member): Row[] {
  const off = party.ready ? { off: "準備をやめると変えられる" } : t.bout && party.playing ? { off: "試合が終わると変えられる" } : {};
  const f = app.form;
  const two = me.hands.length > 1;
  return HANDS.slice(0, me.hands.length).flatMap((k, hand) => {
    const own = (id: string, label: string, of: keyof Form, more: Partial<Choice> = {}): Choice => ({ id: `${id}${hand}`, label, at: () => f[of], set: (v) => {
      f[of] = v;
      app.keep();
    }, ...off, ...more });
    const keys = two ? (a: Action): string => app.devices.label(DEVICES[f[hand ? "devB" : "devA"]]!, a) : keyOf(app);
    return [machineRow(app, own("machine", "機体", k, two ? { head: `${hand + 1}P` } : {}), { seat: k, keys }), ...[burstRow(own("burst", "覚醒", `${k}Burst`)), seatRow(party, t, me, hand, off)].map((r) => ({ ...r, focus: beside(app, k) }))];
  });
}

export function room(app: App): Page {
  let stood = Number.NaN;
  return {
    id: "room", make: () => {
      const { party } = app;
      if (!party) return { title: "ヘヤ", rows: [{ id: "quit", label: "メニューへ", act: () => app.leave("home") }], back: () => app.leave("home") };
      handsOf(app, party.hands.length);
      const head: Partial<Spec> = {
        kind: "room", fine: true, top: `<h1 class="draft">ヘヤ<span>${esc(party.code)}</span></h1>`, live: () => `${party.state} ${app.lots.beat}`, backLabel: "部屋を出る",
        back: () => (party.stage === "in" ? app.menu.to("room", "quit") : app.leaveRoom()),
        enter: () => {
          app.pose("room");
          beside(app, "me")();
        },
      };
      const { room: r } = party;
      const t = r?.table;
      if (!r?.me || !t) return { ...seeking(app, party), ...head };
      if (t.rule.stage !== stood) app.stand((stood = t.rule.stage));
      const { me } = r;
      const host = r.member(r.host);
      const watching = t.members.filter((m) => m.hands.some((h) => h.rests)).map((m) => nameOf(m));
      const standing = t.members.filter((m) => m.hands.some((h, i) => !h.rests && !t.seats.some((q) => q.no === m.no && q.hand === i))).map((m) => nameOf(m));
      const ties = t.members.filter((m) => m.no !== r.no).map((m) => {
        const link = r.link(m.no);
        return { who: nameOf(m), bars: party.bars(m.no), trip: link ? link.oneWay * 2 : NaN, sway: link?.sway ?? NaN, direct: !!link };
      });
      const { delay } = app.save.online;
      const auto = fairDelay(r);
      const go = readyRow(app, party, r, t);
      return {
        title: "ヘヤ", ...head, ...(go.off ? {} : { start: go.act }), body: crewHtml(berths(app, party, r, t), [["見学", watching], ["席待ち", standing]], party.trouble ? why(party.trouble, "入ろうとしている人がいるが") : ""),
        panel: () => tiesPanel(ties, delay ? `${delay}コマ` : `${auto}コマ<small>おまかせ。回線に合わせて試合ごとに決まる</small>`, [`まとめ役は${r.hosting ? "自分" : esc(host ? nameOf(host) : "")}。抜けても、ほかの人が引き継ぐ`]),
        rows: [
          go, ...handRows(app, party, t, me),
          { id: "rules", label: "試合の決まり", head: "部屋", value: () => `${t.rule.duel ? "1対1" : "2対2"}　${stageName(t.rule.stage)}`, lead: r.hosting ? "人数、ステージ、組の決め方、CPU を決める" : `決めるのは ${host ? nameOf(host) : ""}`, act: () => app.menu.open(rules(app)) },
          invite(app, party), quit(app, party),
        ].map((row) => ({ focus: beside(app, "me"), ...row })),
      };
    },
  };
}

function rules(app: App): Page {
  return {
    id: "rules", make: () => {
      const party = app.party;
      const r = party?.room;
      const t = r?.table;
      if (!party || !r || !t) return { title: "シアイノキマリ", rows: [{ id: "back", label: "戻る", act: () => app.menu.pop() }] };
      const host = r.member(r.host);
      const off = r.hosting ? (t.bout ? { off: "試合が終わると変えられる" } : {}) : { off: `決めるのは ${host ? nameOf(host) : "まとめ役"}` };
      const set = (rule: Partial<Rule>): void => party.wish({ do: "rule", rule });
      const pick = (id: string, label: string, at: number, to: (v: number) => void, more: Partial<Choice> = {}): Choice => ({ id, label, at: () => at, set: to, ...more, ...off });
      const { duel, stage, shuffle, level, crew } = t.rule;
      const empty = t.seats.flatMap((q, n) => (q.no === null && !(duel && n % 2) ? [n] : []));
      return {
        title: "シアイノキマリ", kind: "room", fine: true, lead: "決まりを変えると、全員の準備が外れる", panel: () => rulePanel(duel, shuffle), live: () => party.state, enter: () => app.stand(stage),
        rows: [
          { id: "duel", label: "人数", value: () => (duel ? "1対1" : "2対2"), lead: "席に着く人が足りないところには CPU が入る", change: () => set({ duel: !duel }), ...off },
          stageRow(pick("stage", "ステージ", stage, (v) => {
            set({ stage: v });
            app.stand(v);
          }), MACHINES[party.hands[0]!.machine]!.lock),
          { id: "shuffle", label: "組の決め方", value: () => (shuffle ? "毎試合くじ" : "そのまま"), lead: shuffle ? "試合が終わるたびに組み直す。待っていた人から先に座る" : "席を動くまで、同じ組で続ける", change: () => set({ shuffle: !shuffle }), ...off },
          levelRow(pick("level", "CPU の強さ", level, (v) => set({ level: v }), empty.length ? { head: "CPU" } : { head: "CPU", lead: "切断した人の代わりも、この強さで動く" })),
          ...empty.map((n) => machineRow(app, pick(`crew${n}`, `${SIDES[n >> 1]}の CPU`, crew[n]!, (v) => set({ crew: crew.map((c, i) => (i === n ? v : c)) })))),
        ],
      };
    },
  };
}

function exits(app: App, party: Party): Row[] {
  const t = party.room?.table;
  const no = party.room?.no ?? -1;
  if (!party.playing || !t?.bout) return [{ id: "room", label: "部屋へ戻る", lead: "試合は続く。部屋からまた見られる", act: () => app.leave("room") }];
  const people = new Set(t.bout.seats.filter((n) => n !== null));
  const mine = t.dropped.includes(no);
  return [{
    id: "drop", label: mine ? "切り上げを取り消す" : "試合を切り上げる", value: () => `${t.dropped.length} / ${people.size}人`, lead: "遊んでいる全員が選ぶと、勝ち負けなしで部屋へ戻る", act: () => party.wish({ do: "drop", bout: t.bout!.id, on: !mine }),
  }];
}

function rows(app: App, party: Party): Row[] {
  const { room: r } = party;
  const t = r?.table;
  const split = t?.last?.split ? "結果が人によって違った。まとめ役の結果で数えた。" : "";
  const back: Row = { id: "room", label: "部屋へ戻る", lead: `${split}機体、組、試合の決まりを変える`, act: () => app.leave("room") };
  const side = sideOf(party);
  if (!r?.me || !t || t.bout || side < 0) return [back];
  const next = [`次は${SIDES[side]}`, ...HANDS.flatMap((k, i) => (party.hands[i] && app.form[k] === ANY ? [machineName(party.hands[i].machine)] : []))].join("　");
  const again: Row = party.ready
    ? { id: "again", label: "もう一度をやめる", value: () => next, lead: muster(party, r, t), act: () => party.wish({ do: "ready", ready: false }) }
    : { id: "again", label: "もう一度戦う", value: () => next, lead: `${split}${muster(party, r, t)}`, act: () => party.wish({ do: "ready", ready: true }) };
  return [again, back];
}

export function embark(app: App, party: Party, plan: BoutPlan, read: (slot: number, own: readonly DeviceId[]) => number): MatchConfig {
  const { form } = app;
  const own = (slot: number): DeviceId[] => (party.hands.length === 1 ? EVERY : [DEVICES[plan.hands[slot] ? form.devB : form.devA]!]);
  const voyage = party.board(plan, (slot) => read(slot, own(slot)));
  if (voyage.seats.length) app.lots.spend();
  return {
    setup: plan.setup, levels: plan.levels, mode: "battle", brief: brief(plan), names: party.names(plan), humans: voyage.seats.map((slot) => ({ slot, devices: own(slot) })),
    live: {
      voyage, state: () => party.state, rows: () => rows(app, party), exits: () => exits(app, party), leave: () => quit(app, party), drawn: () => party.room?.loaded(plan.id),
      clock: (now) => (Math.abs(now - performance.now()) < 100 ? now : performance.now()),
    },
  };
}
