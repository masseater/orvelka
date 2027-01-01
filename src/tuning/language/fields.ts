import { Schema } from "effect";
import { HIT_KINDS, REACTIONS } from "#/tuning/reactions.ts";
import { SLIDES } from "#/tuning/slides.ts";
import type { AimKey, BulletKey, VolleyKey } from "./keys.ts";

export const says = <S extends Schema.Top>(s: S, description: string): S["Rebuild"] =>
  s.annotate({ description });
export const opt = <S extends Schema.Top>(
  s: S,
  description?: string,
): Schema.optionalKey<S["Rebuild"]> =>
  Schema.optionalKey(s.annotate(description === undefined ? {} : { description }));
export const flag = (description: string): Schema.optionalKey<Schema.Literal<true>> =>
  opt(Schema.Literal(true), description);
const list = <S extends Schema.Top>(
  s: S,
  description?: string,
): Schema.optionalKey<Schema.$Array<S>> => opt(Schema.Array(s), description);
const keysOf = <T extends object>(table: T): (keyof T & string)[] =>
  Object.keys(table) as (keyof T & string)[];
const oneOf = <const L extends readonly string[]>(...names: L): Schema.Literals<L> =>
  Schema.Literals(names).annotate({ expected: `${names.join("、")} のどれか` });

export const num = Schema.Finite;
export const int = Schema.Int;
export const Frame = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9999 })).annotate({
  identifier: "Frame",
  description: "コマ数（60分の1秒）",
});
export const Rate = num
  .check(Schema.isBetween({ minimum: 0, maximum: 1 }))
  .annotate({ identifier: "Rate", description: "0から1" });
export const V3 = Schema.Tuple([num, num, num]).annotate({
  identifier: "V3",
  description: "右、上、前(m)",
});
const Spot = Schema.Tuple([num, num, num]).annotate({
  identifier: "Spot",
  description:
    "角度(度)、敵からの距離(m)、敵の足元からの高さ(m)。角度は、格闘を出したときに自分がいた側が0で、増えると右へ回る。距離の負は、敵の向こう側",
});
const Span = Schema.Struct({ from: Frame, to: Frame }).annotate({
  identifier: "Span",
  description: "始まりと終わりのコマ",
});
const Launch = Schema.Tuple([num, num]).annotate({
  identifier: "Launch",
  description: "当てた相手を押す速さ(m/コマ)。前、上",
});
const Hit = oneOf(...HIT_KINDS).annotate({
  identifier: "Hit",
  description: `当てた相手の状態。${HIT_KINDS.map((k) => `${k} は${REACTIONS[k].name}`).join("、")}。つかむ技は、grip を書けば掴みになる`,
});
const Look = oneOf(
  "beam",
  "bolt",
  "lance",
  "shell",
  "tracer",
  "missile",
  "lob",
  "mine",
  "hook",
  "blade",
  "fin",
  "wall",
  "drone",
  "laser",
  "lens",
  "float",
  "dart",
  "needle",
  "spear",
  "buoy",
  "wave",
  "fog",
  "barnacle",
  "stone",
  "flare",
  "torpedo",
  "pool",
  "surf",
  "lamp",
  "pulse",
  "blaze",
  "boat",
  "star",
  "net",
  "claw",
  "ray",
).annotate({ identifier: "Look", description: "見た目と音" });
const Grip = Schema.Struct({
  how: oneOf("lift", "skewer", "drag", "grab", "swing"),
  at: V3,
}).annotate({
  identifier: "Grip",
  description:
    "つかんで、次の段まで運ぶ。lift は持ち上げる、skewer は突き刺す、drag は引きずる、grab は手でつかむ、swing は足をつかんで振り回す。at は自分から見た相手の位置",
});
export const Button = oneOf("main", "sub", "spShot", "spMelee", "melee");
export const Lever = oneOf("fore", "side", "back");
export const Key = Schema.String.annotate({
  identifier: "Key",
  description:
    "技の名前。main、spShot.side、n、rush など。sub や melee と書けば、そのボタンの技すべて",
});
export const Form = Schema.String.annotate({
  identifier: "Form",
  description: "形態の名前。modes に書いたもの",
});
export const When = Schema.Union([
  Schema.Literals(["start", "fire", "last", "hit", "never"]),
  Frame,
]).annotate({
  expected: "start、fire、last、hit、never のどれかか、コマ数",
  description:
    "消せるようになる時機。start は出した瞬間、fire は撃つか斬ったあと、last は最後の1発か1段のあと、hit は当てたとき、never は消せない",
});
const Slip = oneOf(...keysOf(SLIDES)).annotate({
  identifier: "Slip",
  description: `足を止めて出すとき、直前の動きの勢いをどれだけ引き継いで滑るか。${Object.entries(
    SLIDES,
  )
    .map(([k, q]) => `${k} は${q.name}`)
    .join("、")}`,
});
const Green = oneOf("turn", "keep").annotate({
  identifier: "Green",
  description:
    "緑ロックで出したときの向き。turn は相手のいた所へ向き直る。keep は機体が向いている方へ、そのまま出る。省くと、格闘と、相手へ突っ込む技は keep。撃つ技、その場で払う技、覚醒技は turn",
});
const without = opt(Schema.Array(Schema.String), "外す既定の名前");

const wound = {
  dmg: opt(num, "威力"),
  corr: opt(Rate, "当てた相手が、次から受ける威力がこの割合だけ減る"),
  down: opt(num, "ダウン値。5たまると強制ダウン"),
  hit: opt(Hit),
};

export const BULLETS = [
  "beam",
  "bolt",
  "lance",
  "ray",
  "shell",
  "tracer",
  "needle",
  "spear",
  "missile",
  "torpedo",
  "flare",
  "lob",
  "mine",
  "hook",
  "boomerang",
  "fin",
  "wall",
  "laser",
  "wave",
  "pulse",
  "surf",
  "buoy",
  "lamp",
  "skim",
  "pool",
  "fog",
  "drone",
  "barnacle",
  "blaze",
  "boat",
  "star",
  "net",
] as const;

const bullet = {
  ...wound,
  look: opt(Look),
  kind: opt(
    oneOf(
      "shot",
      "laser",
      "mine",
      "wall",
      "drone",
      "boomerang",
      "lob",
      "fin",
      "fog",
      "skim",
      "pool",
    ),
    "飛び方。shot は飛んでいく弾、laser は撃つ間つながる光線、mine は近づいた敵に爆発する、wall は弾を止める、drone は浮いて子の弾を撃つ、boomerang は行って戻る、lob は山なり、fin は曲がって寄る、fog は中と向こうの敵を赤ロックできなくする、skim は地面で跳ねる、pool は踏んだ敵を遅くし、味方を跳ねさせる",
  ),
  speed: opt(num, "飛ぶ速さ(m/コマ)"),
  home: opt(num, "敵へ曲がる角度(度/コマ)"),
  radius: opt(num, "当たりの半径(m)"),
  life: opt(Frame, "消えるまでのコマ数"),
  blast: opt(num, "爆風の半径(m)"),
  flinch: opt(
    num,
    "1発でよろけへ近づく割合。よろけるまでは、ひるむだけで動ける。0.34なら3発でよろける",
  ),
  pierce: flag("当たっても消えずに進む"),
  unblockable: flag("盾と、正面だけのバリアを抜く"),
  grow: opt(num, "半径の広がる速さ(m/コマ)"),
  slow: opt(num, "触れた敵が遅くなるコマ数"),
  freeze: opt(
    Frame,
    "当てた相手だけが止まるコマ数。覚醒技では、あとから届く弾があるうちは止めず、最後に当たった1発で止める",
  ),
  every: opt(Frame, "laser が当たる間隔、drone が子の弾を撃つ間隔(コマ)"),
  bend: opt(num, "撃つ間に、レバーで光線を曲げられる角度(度/コマ)"),
  tilt: opt(num, "光線が敵の高さへ、上下にだけ曲がる角度(度/コマ)。左右は home"),
  mirror: flag("光線が地面で跳ね返る"),
  hops: opt(int, "地面で跳ねる回数"),
  hop: opt(num, "地面から跳ね上がる速さ(m/コマ)"),
  soar: opt(
    num,
    "浮いた敵の高さまで跳ね上がるときの、速さの上限(m/コマ)。書かない石は低く跳ねるだけで、浮いた敵には届かない",
  ),
  renew: flag("跳ねるたびに敵を狙い直す"),
  hunts: opt(
    Frame,
    "ステップで見失ってから、敵を狙い直すまでのコマ数。狙い直す前に敵がブーストダッシュしていれば、見失ったままになる",
  ),
  leads: opt(
    Rate,
    "撃つ瞬間に、届くまでの敵の横の動きをどれだけ先読みするか。1 なら、同じ速さで動き続ける敵に当たる",
  ),
  crawl: opt(num, "機雷が敵へ這い寄る速さ(m/コマ)"),
  rope: opt(num, "綱の長さ(m)。1つ前の機雷か、自分に引かれて動く"),
  hp: opt(num, "撃たれて壊れるまでの耐久"),
  run: opt(num, "wall か drone が、出たあとに進む速さ(m/コマ)。進む壁は、触れた敵に当たる"),
  tall: opt(num, "壁の高さ(m)"),
  cling: opt(
    oneOf("owner", "ally", "foe"),
    "くっついて動く相手。owner は自分、ally は相方、foe は当てた敵",
  ),
  delay: opt(Frame, "drone が撃ち始めるまでのコマ数"),
  shots: opt(int, "drone が子の弾を撃つ回数"),
  relay: list(Key, "ここに書いた技を撃つと、drone もいっしょに子の弾を撃つ"),
  wary: opt(num, "敵がこの距離(m)に入ると、drone が子の弾を撃つ"),
  seek: opt(num, "drone が中心から離れて回る距離(m)"),
  dial: opt(
    num,
    "drone が回らずに、敵の頭上の弧へ並ぶときの、真上から傾いた角度(度)。正は撃つ側から見て右",
  ),
  around: opt(oneOf("target", "owner"), "drone が回る中心。target は敵、owner は自分。省くと敵"),
  park: opt(num, "drone が動くのをやめて、その場に留まり始めるコマ"),
  lure: flag("敵の誘導弾を引き寄せる"),
  until: opt(
    oneOf("stun", "down"),
    "持ち主か、着けている機体がこの状態になると消える。stun は痺れとダウン、down はダウンだけ。どちらも撃破を含む。飛び出したあとの弾には効かない",
  ),
  phases: list(
    Schema.Struct({
      for: opt(Frame),
      home: opt(num),
      speed: opt(num),
      seek: flag("この段の始まりに狙い直す"),
    }).annotate({ identifier: "Phase", description: "飛び方の段。for はその段のコマ数" }),
  ),
} satisfies Record<BulletKey, Schema.Top>;
const aim = {
  at: opt(Frame, "撃つコマ。省くと start"),
  from: opt(V3, "砲口。省くと機体の gun。over のときは、敵の位置からのずれ"),
  yaw: opt(num, "横へ外す角度(度)。正は左。左右を入れ替えると逆になる"),
  pitch: opt(num, "上へ外す角度(度)"),
  nose: opt(num, "砲が機首から振れる限り(度)"),
  over: opt(num, "敵の真上、この高さ(m)から落とす"),
  place: opt(
    oneOf("ally", "toward"),
    "撃ち出す所。ally は相方の所、toward は敵の方へ、from の前の長さだけ進んだ所",
  ),
} satisfies Record<AimKey, Schema.Top>;
const volley = {
  ...aim,
  n: opt(int, "撃つ回数"),
  gap: opt(Frame, "撃つ間隔(コマ)。省くと同時"),
  ways: opt(int, "1回に扇に開いて撃つ本数"),
  fan: opt(num, "扇の1本ごとの角度(度)"),
  row: opt(num, "横に並べる間隔(m)"),
  twin: flag("左右から同時に撃つ"),
  swap: flag("左、右と交互に撃つ"),
  step: opt(
    Schema.Struct({
      from: opt(V3),
      yaw: opt(num),
      pitch: opt(num),
      over: opt(num),
      delay: opt(num),
      life: opt(num),
      seek: opt(num),
      dmg: opt(num),
    }).annotate({ identifier: "Step", description: "1発ごとに足す値" }),
  ),
  each: opt(
    Schema.Struct({
      at: list(Frame),
      from: list(V3),
      yaw: list(num),
      pitch: list(num),
      over: list(num),
      delay: list(Frame),
      life: list(Frame),
      seek: list(num),
      dial: list(num),
      every: list(Frame),
      dmg: list(num),
      down: list(num),
      hit: list(Hit),
    }).annotate({
      identifier: "Each",
      description:
        "1発ずつ違う値を、撃つ順に並べる。足りなければ頭から繰り返す。左右の入れ替えはしない",
    }),
  ),
  last: opt(
    Schema.Struct({ ...bullet, ...aim }).annotate({
      identifier: "Last",
      description: "最後の1発だけ違う値",
    }),
  ),
} satisfies Record<AimKey | VolleyKey, Schema.Top>;
const flat = { shot: Schema.Literals(BULLETS), ...bullet, ...volley, without };
type Flat = Schema.Struct.Type<typeof flat>;
export interface Round extends Flat {
  readonly child?: Round;
  readonly leave?: Round;
}
const Round: Schema.Codec<Round> = Schema.suspend((): Schema.Codec<Round> => Whole);
const born = {
  child: opt(
    Round,
    "drone が撃つ子の弾。look が drone と同じなら、最後の1発は drone 自身が飛んでいく。last を書くと、最後に撃つ1発だけ替わる",
  ),
  leave: opt(Round, "当たった所か、消えた所に残す物"),
};
const round = { ...flat, ...born };
const Whole: Schema.Codec<Round> = Schema.Struct(round).annotate({ identifier: "Round" });
const Salvo = Schema.Struct({ ...round, at: opt(int) }).annotate({
  identifier: "Salvo",
  description: "段で撃つ弾。at は当たりから数えたコマで、負は当たる前",
});

const Way = oneOf(
  "stay",
  "through",
  "around",
  "over",
  "rise",
  "drop",
  "carry",
  "back",
  "cling",
).annotate({
  identifier: "Way",
  description:
    "動き方。書いた段は、spot で斬って exit へ動く。stay はその場、through は斬り抜ける、around は横へ回り込む、over は頭上を越える、rise は下から上へ、drop は上から下へ、carry は押し運ぶ、back は跳び下がる、cling は張り付く。姿勢とカメラもこれで選ぶ",
});
const blow = {
  start: opt(Frame, "当たりが始まるコマ"),
  active: opt(Frame, "当たりが続くコマ数"),
  total: opt(Frame, "動作が終わるコマ"),
  reach: opt(num, "刃が届く長さ(m)。0 なら刃はない"),
  arc: opt(num, "正面から左右へ、何度まで当たるか"),
  lunge: opt(num, "斬りながら踏み込む速さ(m/コマ)"),
  ...wound,
  launch: opt(Launch, "hit の種類が持つ値と変えるときだけ書く"),
  stop: opt(Frame, "当たった瞬間に、両者が止まるコマ数。省くと、威力と段の順番から決まる"),
  freeze: opt(Frame, "自分が動き出したあとも、当てた相手だけが止まり続けるコマ数"),
  grip: opt(Grip),
  hits: opt(int, "当たる回数"),
  every: opt(Frame, "2回目からの当たりの間隔(コマ)"),
  end: opt(
    Schema.Struct({
      dmg: opt(num),
      down: opt(num),
      hit: opt(Hit),
      launch: opt(Launch),
      stop: opt(Frame),
      freeze: opt(Frame),
      grip: opt(Grip),
    }).annotate({ identifier: "End", description: "最後の1回だけ違う値" }),
  ),
  without,
};
const Blow = Schema.Struct(blow).annotate({ identifier: "Blow" });
const Stage = Schema.Struct({
  way: opt(Way),
  spot: opt(Spot, "当たる瞬間に自分がいる所。書き方は Spot"),
  via: opt(
    Schema.Array(Schema.Tuple([int, num, num, num])),
    "途中の点。当たりから数えたコマ(負は当たる前)、続けて Spot の3つ",
  ),
  exit: opt(Spot, "当たったあとに着く所。書き方は Spot"),
  by: opt(Frame, "exit に着くコマ。当たりから数える。省くと leave"),
  leave: opt(Frame, "当たってから、次の段へ移るまでのコマ数。省くと active"),
  speed: opt(num, "当たったあと、離れていく速さ(m/コマ)。exit の代わりに書く"),
  spin: opt(
    num,
    "段のあいだに、その場で回る回数。つかんだ敵も振り回す。回りながら次の段へ続けると、その速さで離すところまで回る",
  ),
  backfire: opt(
    Frame,
    "当たりの何コマ前に、砲を後ろへ撃って勢いを付けるか。見た目と音だけで、当たりも動きも変わらない",
  ),
  far: flag("刃の当たりを、自分ではなく敵の所から測る。離れて撃つ段に付ける"),
  times: opt(int, "同じ段をくり返す数"),
  fire: list(Salvo, "この段で撃つ弾"),
  ...blow,
}).annotate({ identifier: "Stage" });

const Assist = Schema.Struct({
  unit: says(Schema.String, "呼ぶ機体の id"),
  style: says(
    oneOf("shoot", "rush", "guard", "follow"),
    "shoot は撃つ。rush は走って斬り、fire があれば先に撃つ。guard は盾になる。follow は付いてくる",
  ),
  act: says(Schema.String, "攻撃するときの姿勢。機体の id と技の名前"),
  draw: opt(Schema.String, "攻撃するまでの姿勢。機体の id と技の名前"),
  from: says(V3, "現れる位置。自分から見て、右、上、前(m)"),
  twin: flag("左右に1機ずつ呼ぶ"),
  hp: says(num, "撃たれて消えるまでの耐久"),
  stay: says(Frame, "居るコマ数"),
  speed: opt(num, "走る速さ(m/コマ)"),
  bend: opt(num, "走りながら曲がる角度(度/コマ)"),
  approach: opt(num, "敵がこの距離(m)に入ると斬る"),
  shield: flag("盾を構える。受け止める幅が広がり、貫く弾も止める"),
  fire: list(Round, "現れてから撃つ弾"),
  with: list(Key, "ここに書いた技を撃つと、支援機もいっしょに shot を撃つ"),
  shots: opt(int, "いっしょに撃つ回数"),
  shot: opt(Round, "いっしょに撃つ弾"),
  blow: opt(Blow, "斬り"),
}).annotate({ identifier: "Assist", description: "呼び出す支援機" });

export interface Word {
  readonly _tag: string;
}
const table: { move?: Schema.Codec<Word> } = {};
export const nameMoves = (move: Schema.Codec<Word>): void => {
  table.move = move;
};
export const Move: Schema.Codec<Word> = Schema.suspend(() => table.move!).annotate({
  identifier: "Move",
});

const Ammo = Schema.Struct({
  max: says(int, "弾数"),
  reload: says(Frame, "戻るまでのコマ数"),
  mode: opt(
    oneOf("each", "all", "land", "hand"),
    "戻り方。each は1発ずつ、all は撃ち切ってから全部、land は着地すると全部、hand は撃ち切ってから押すと込め始めて全部",
  ),
  start: opt(int, "出撃したときの弾数。省くと max"),
  regain: opt(
    Schema.Record(Schema.String, int),
    "出すと弾が戻る技と、戻る数。melee は格闘を当てたとき、block は攻撃を防いだとき",
  ),
}).annotate({ identifier: "Ammo" });
const Barrier = Schema.Struct({
  from: Frame,
  to: Frame,
  around: flag("全周を守る。省くと正面だけ"),
  dome: opt(num, "この半径(m)の中へ来た射撃を、すべて弾く。相方も守れる"),
  split: opt(Round, "弾くたびに、左右へ撃ち返す弾"),
}).annotate({ identifier: "Barrier", description: "from から to のコマに射撃を弾く" });
const Mode = Schema.Struct({
  set: opt(Form, "この形態にする"),
  toggle: flag("形態を切り替える"),
  wind: opt(Form, "この形態まで、1段ずつ上げる"),
  release: opt(Form, "撃つ間だけ、この形態になる"),
  frames: opt(Frame, "続くコマ数。省くと、次に変えるまで"),
  recall: flag(
    "腕の武装を敵の所へ送り出している形態。時間が切れるか、ダウンするか、変形、格闘、docks が call の技を出すと、送り出した drone ごと戻る",
  ),
}).annotate({ identifier: "Mode", description: "形態を変える" });
const Loop = Schema.Struct({
  from: Frame,
  to: Frame,
  least: opt(int, "少なくともくり返す回数"),
  max: opt(int, "押し続けてくり返せる回数"),
  swap: flag("くり返すたびに左右を入れ替える"),
}).annotate({
  identifier: "Loop",
  description: "ボタンを押している間、from から to のコマをくり返す",
});
const Use = Schema.Struct({
  for: says(
    oneOf("poke", "punish", "ward", "enter", "setup", "flee", "cover", "aid", "power"),
    "poke は牽制、punish は隙に当てる、ward は近づく敵を止める、enter は踏み込む、setup は置いておく、flee は離れる、cover は相方をかばう、aid は相方を助ける、power は強化",
  ),
  at: says(Schema.Tuple([num, num]), "使う距離の範囲(m)"),
  weight: says(num, "選びやすさ"),
}).annotate({ identifier: "Use", description: "CPU の使いどころ" });
const more = {
  ammo: opt(Ammo),
  feed: opt(Key, "この技と弾を分け合う"),
  cost: opt(num, "使うブースト。満タンは8400"),
  weapon: opt(
    oneOf("shot", "special", "melee"),
    "種類。shot は撃つ技、special は動く技や呼ぶ技、melee は斬る技",
  ),
  move: opt(oneOf("free", "stop"), "free は動きながら出す。stop は足を止めて出す"),
  slip: opt(Slip),
  face: opt(
    oneOf("snap", "follow", "keep", "lever", "arc"),
    "向き。snap は出した瞬間に敵へ向く。follow は撃つまで敵を向き続ける。keep は変えない。lever はレバーの方を向く。arc は動きながら撃ち、敵が arc の角度より外なら、止まって振り向いて撃つ",
  ),
  arc: opt(num, "振り向かずに撃てる角度。正面から左右へ何度まで"),
  aimUp: opt(
    num.check(Schema.isBetween({ minimum: 0, maximum: 90 })),
    "銃口が上へ向く限り(度)。敵がこれより上にいても、この角度で撃つ。書かなければ、照射、足を止める技、動きながら撃つ技ごとに決まる",
  ),
  aimDown: opt(num.check(Schema.isBetween({ minimum: 0, maximum: 90 })), "銃口が下へ向く限り(度)"),
  aimTurn: opt(
    num.check(Schema.isBetween({ minimum: 0, maximum: 180 })),
    "撃つ瞬間まで、敵を追って狙いを回す速さ。1コマに何度まで。敵がこれより速く横切ると、狙いが遅れて外れる。書かなければ12",
  ),
  sight: opt(Frame, "狙いの線を出し、撃つ何コマ前に光り切るか"),
  green: opt(Green),
  rehome: flag("撃つたびに敵を狙い直す"),
  inRow: opt(
    int,
    "撃った瞬間から、同じボタンを押し直して続けられる数。3 なら3連射。2発目からは、あいだにステップされても狙い直す",
  ),
  opens: opt(
    Frame,
    "ここからほかの武装へキャンセルできる。技の動きが出切ったコマを書く。省くと、弾が出るコマか、当たり始めるコマ",
  ),
  evade: opt(Span, "敵の誘導を切るコマ"),
  armor: opt(Span, "撃たれても斬られてもよろけないコマ"),
  counter: opt(Span, "格闘を受けると返し技を出すコマ"),
  barrier: opt(Barrier),
  kick: opt(num, "撃つたびに後ろへ押される速さ(m/コマ)"),
  pace: opt(num, "変形中に出したとき、飛ぶ速さに掛ける倍率"),
  ground: flag("空中で出すと、地面へ降りる"),
  loop: opt(Loop),
  mode: opt(Mode),
  docks: opt(
    oneOf("call", "wait"),
    "送り出す腕の武装を使う技。call は呼び戻してから出す。wait は戻るまで出せない",
  ),
  aid: opt(
    Schema.Struct({
      boost: says(num, "相方のブーストが戻る割合"),
      ammo: says(num, "相方の主射が戻る数"),
    }).annotate({ identifier: "Aid", description: "相方を助ける" }),
  ),
  tow: flag("よろけている相方を、自分の所へ引き寄せる"),
  fire: list(Round, "撃つ弾"),
  blow: opt(Blow, "斬り"),
  assist: opt(Assist),
  join: opt(Key, "いる支援機を帰さずに、この技の支援機をもう1機、反対の側へ呼ぶ"),
  cuts: opt(Schema.Record(Schema.String, When), "このチャージで消せる動作と、消せるようになる時機"),
  noDash: flag("終わるまで、ほかの動作で消せない"),
  use: opt(Use),
  without,
};
const deed = {
  start: says(Frame, "撃つか、斬り始めるコマ"),
  total: says(Frame, "動作が終わるコマ"),
  ...more,
  fore: opt(Move, "レバーを前に入れて押した技"),
  side: opt(Move, "レバーを横に入れて押した技"),
  back: opt(Move, "レバーを後ろに入れて押した技"),
  glide: opt(
    Schema.Struct({
      from: Frame,
      to: Frame,
      speed: says(num, "進む速さ(m/コマ)"),
      toward: says(
        oneOf("enemy", "lever", "ally", "away"),
        "進む先。敵、レバーの方向、相方、敵の反対",
      ),
      lift: says(num, "上へ進む速さ(m/コマ)"),
      bend: opt(num, "進みながら曲がる角度(度/コマ)"),
    }).annotate({ identifier: "Glide", description: "from から to のコマに、滑るように動く" }),
  ),
  dive: opt(
    Schema.Struct({
      from: says(Frame, "落ち始めるコマ"),
      over: opt(num, "落ち始めに前へ進む速さ(m/コマ)。省くと speed"),
      speed: says(num, "落ちきるときに前へ進む速さ(m/コマ)"),
      sink: says(num, "落ちる速さ(m/コマ)"),
      gather: opt(Frame, "いちばん速く落ちるまでのコマ数"),
      gap: opt(num, "相手のどれだけ手前に降りるか(m)"),
      bounce: opt(num, "地面で弾んで、もう一度跳ね上がる速さ(m/コマ)"),
    }).annotate({ identifier: "Dive", description: "空から、相手のいた所へ落ちて斬る" }),
  ),
};
const leap = {
  ...more,
  rise: says(num, "跳び上がる高さ。自分の背の何倍か"),
  up: says(Frame, "跳んでから頂点までのコマ数"),
  hold: opt(Frame, "頂点に留まるコマ数"),
  fall: says(Frame, "頂点から、跳んだ高さへ戻るまでのコマ数"),
  gather: opt(
    Frame,
    "落ち始めてから、いちばん速くなるまでのコマ数。省くと fall と同じで、地面まで速くなり続ける",
  ),
  along: says(
    Schema.Tuple([num, num, num]),
    "前へ進む速さ(m/コマ)。跳んだとき、頂点、落ちきったとき。負は後ろ。相手が近ければ、そこへ降りるように縮む",
  ),
  toward: opt(
    Schema.Literal("lever"),
    "レバーの方向へ跳ぶ。省くと、跳んだ瞬間に相手のいた所へ跳ぶ。跳んだあとは追わない。追うのは、のけぞっている相手だけ",
  ),
  gap: opt(num, "相手のどれだけ手前に降りるか(m)"),
  bounce: opt(num, "地面で弾んで、もう一度跳ね上がる速さ(m/コマ)"),
};
export const act = { shoot: { ...deed, ...bullet, ...volley, ...born }, deed, leap };
export const swing = {
  stages: Schema.NonEmptyArray(Stage),
  stretch: opt(num, "届く長さ(m)。省くと種別の値"),
  track: opt(num, "敵を追い続ける距離(m)。その先はまっすぐ進む。省くと種別の値"),
  early: opt(num, "駆け寄りの、出始めの速さ(m/コマ)"),
  ramp: opt(Frame, "いちばん速くなるまでのコマ数"),
  speed: opt(num, "駆け寄る速さ(m/コマ)。省くと種別の値"),
  bend: opt(num, "駆け寄りながら曲がる角度(度/コマ)"),
  around: opt(
    Schema.Tuple([num, num]),
    "敵へ向かう向きから、レバーを入れた側へ外して走る角度(度)と、その角度を0へ戻し始める、斬る間合いまでの残り(m)",
  ),
  hold: opt(num, "1段目を斬る間合い(m)"),
  brace: opt(Frame, "駆け出す前に、敵へ向き直って構えるコマ数"),
  green: opt(Green),
  auto: flag("1回押せば、最後の段まで出る"),
  noDash: flag("終わるまで、ほかの動作で消せない"),
  armor: flag("1段目が当たり終わるまで、撃たれてもよろけない"),
  barrier: flag("1段目が当たり終わるまで、正面の射撃を弾く"),
  without,
};
