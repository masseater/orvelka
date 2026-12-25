const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./main-BHhEU-vR.js","./plan-BBW7xiog.js","./main-CMMT1Wen.css"])))=>i.map(i=>d[i]);
import { $ as Devices, $n as CARDS, $t as armsPanel, A as shotsOf, B as COSTS, Bn as isStray, Bt as LineBasicNodeMaterial, C as Sound, Cn as alpha, Ct as SEATS, D as running, Dn as stepWorld, Dt as createRenderer, E as opensAt, En as hashWorld, Et as createArena, Fn as alive, G as WATCHED, Gt as BufferGeometry, H as PLAYERS, Hn as spec, Ht as mrt, In as bySlot, J as sortie, Jn as BTN, Jt as PerspectiveCamera, K as formOf$1, Kn as surfaceAt, Kt as DynamicDrawUsage, Ln as createFighter, Mn as beat, N as TUNES, Nn as ST, Nt as release, O as seam, On as icon, Ot as isEmulated, Pn as UKEMI, Q as DEVICE_NAME, Qn as CPU, Qt as anyPanel, R as Foundry, Rn as createWorld, Rt as CanvasTarget, Sn as SIDE$1, St as CPU_PLAYS, T as kinsOf, Tn as cloneWorld, Tt as Track, U as ROSTER, Un as stageOf, Ut as vec4, V as EVERY, Vn as meleeOf, Vt as attribute, W as SQUADS, Wn as groundAt, Wt as BufferAttribute, X as ACTION_NAME, Xn as packPad, Xt as loadTypeface, Y as ACTIONS, Yn as NEUTRAL, Yt as Vector3, Z as DEVICES, Zn as unpackPad, Zt as fatal, _n as INK, _t as readyEveryone, a as planOf, an as meters, at as keyName, b as lane, bn as SALT, bt as seatOf, c as timingsOn, cn as stagePanel, cr as meleeBy, ct as applyRequest, d as OPENING, dn as signPaths, dr as SYSTEM, dt as closeBout, en as burstPanel, er as HEAVY$2, et as assign, f as prepare, fn as strokesFor, fr as clamp, ft as isCount, g as Actor, gn as GOLD, gt as notReadyYet, h as Effects, hn as BODY, ht as newTable, i as callOf, in as lineupPanel, ir as forksOf, it as buttonName, j as weigh, jt as LOOKS, k as plumes, kn as Cpu, kt as quarry, l as wide, lr as KIND, lt as callBoutWhenReady, m as createPipeline, mn as ALERT, mr as trunk, mt as isTable, n as PRESS, nn as keysPanel, nr as actionsOf, nt as defaultBindings, o as pressOf, on as namePanel, or as isMelee, ot as COURSES, p as rehearse, pn as trace, pr as wrap, pt as isInUse, q as hand, qn as STAGES, qt as LineSegments, r as SIZE, rn as levelPanel, rr as derived, rt as isPad, s as termsOf, sn as spacing, sr as machineIndex, st as admit, t as GOALS, tn as esc, tr as MACHINES, tt as barred, u as BattleView, ur as BURSTS, ut as cleanName, v as Hud, vn as NEAR$1, vt as removeMember, w as armsOf, wn as markSvg, wt as Timeline, x as Brush, xn as SEA, xt as vacantSeats, yn as ROSE, yt as sameResult, z as crew, zn as isReacting, zt as GPUTimer$1 } from "./plan-BBW7xiog.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/net/ticker.ts
var TICK_AT_60_HZ = "setInterval(() => postMessage(0), 1000 / 60)";
var BackgroundTicker = class {
	worker = null;
	tick;
	constructor(tick) {
		this.tick = tick;
	}
	get running() {
		return !!this.worker;
	}
	set running(run) {
		if (run === this.running) return;
		this.worker?.terminate();
		this.worker = null;
		if (!run) return;
		this.worker = new Worker(`data:text/javascript,${encodeURIComponent(TICK_AT_60_HZ)}`);
		this.worker.onmessage = this.tick;
	}
};
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep, importerUrl) {
	return new URL(dep, importerUrl).href;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/net/code.ts
var CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var UNBIASED_BELOW = 248;
var KEY_STRETCH_ROUNDS = 6e5;
function newCode() {
	let code = "";
	while (code.length < 6) {
		const [b] = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(1));
		if (b < UNBIASED_BELOW) code += CODE_LETTERS[b % 31];
	}
	return code;
}
var isCode = (v) => v.length === 6 && [...v].every((c) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789".includes(c));
function codeFromHash(hash) {
	const code = new URLSearchParams(hash.replace(/^#/, "")).get("room")?.toUpperCase() ?? "";
	return isCode(code) ? code : null;
}
var inviteLink = (code, page) => `${page.split("#")[0]}#room=${code}`;
async function keysOf(code) {
	const bytes = (s) => new TextEncoder().encode(s);
	const base = await crypto.subtle.importKey("raw", bytes(code), "PBKDF2", false, ["deriveBits"]);
	const bits = await crypto.subtle.deriveBits({
		name: "PBKDF2",
		hash: "SHA-256",
		salt: bytes("orvelka"),
		iterations: KEY_STRETCH_ROUNDS
	}, base, 512);
	const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
	return {
		room: hex.slice(0, 64),
		secret: hex.slice(64)
	};
}
// src/app/edition.ts
var ANSWER_WITHIN_MS$2 = 1500;
var thisScript = import.meta.url;
var assets = new URL("./", thisScript);
var homePage = new URL("../", assets);
function hideVersionInAddress() {
	if (location.pathname.startsWith(assets.pathname)) history.replaceState(history.state, "", `${homePage.pathname}${location.search}${location.hash}`);
}
async function openVersion(rev, code) {
	const page = new URL(`${rev}.html`, assets);
	const there = await fetch(page, {
		method: "HEAD",
		cache: "no-store"
	}).then((r) => r.ok, () => false);
	if (there) location.replace(inviteLink(code, `${page.href}${location.search}`));
	return there;
}
async function isOutdated() {
	const entry = document.querySelector("script[type=module][src]").getAttribute("src").split("/").at(-1);
	return !(await fetch(homePage, {
		cache: "no-store",
		signal: AbortSignal.timeout(ANSWER_WITHIN_MS$2)
	}).then((r) => r.ok ? r.text() : entry).catch(() => entry)).includes(entry);
}
// src/app/lots.ts
var PLAYING = {
	tag: PLAYERS,
	pair: PLAYERS,
	solo: ["me", "foeA"],
	training: ["me", "foeA"],
	course: ["me", "mate"],
	watch: WATCHED
};
var KEEP$1 = {
	own: 3,
	rest: 5
};
var HOPS = [
	50,
	100,
	155,
	215,
	285,
	365,
	460,
	575
];
var STAGGER = 130;
var SLOWEST = 50;
var stride = (n) => [
	5,
	7,
	11
].find((k) => n % k);
var Lots = class {
	past;
	random;
	hands = {};
	clock = 0;
	last = 0;
	beat = 0;
	constructor(past, random) {
		this.past = past;
		this.random = random;
	}
	of(seat, not = [], keep = false) {
		const held = this.hands[seat];
		return held && (keep || !not.includes(held.machine)) ? held.machine : this.draw(seat, not);
	}
	draw(seat, not = []) {
		const which = seat === "me" ? "own" : "rest";
		const past = this.past()[which];
		const fresh = () => ROSTER.filter((i) => !past.includes(i) && !not.includes(i));
		if (!fresh().length) past.splice(0, past.length - KEEP$1[which]);
		const pool = fresh();
		const machine = pool[Math.floor(this.random() * pool.length)];
		past.push(machine);
		this.hands[seat] = {
			machine,
			from: null
		};
		return machine;
	}
	cast(kind, f, keep = false) {
		const seats = PLAYING[kind];
		const out = {
			...f,
			lots: seats.some((k) => f[k] === -1)
		};
		for (const k of seats) if (f[k] === -1) out[k] = this.of(k, k === "me" ? [] : seats.flatMap((x) => x === k || out[x] === -1 ? [] : [out[x]]), keep);
		return out;
	}
	get gone() {
		const { me } = this.hands;
		return this.past().own.filter((i) => me?.from !== null || i !== me.machine);
	}
	get drawn() {
		return Object.values(this.hands).map((d) => d.machine);
	}
	choose(seat, v) {
		if (v !== -1) delete this.hands[seat];
		else if (this.hands[seat]?.from !== null) delete this.hands[seat];
	}
	spend() {
		this.hands = {};
	}
	hop(d) {
		if (d.from === null) return 0;
		const n = HOPS.findIndex((t) => this.clock - d.from < t);
		return n < 0 ? HOPS.length : n;
	}
	face(seat) {
		const d = this.hands[seat];
		if (d.from === null) d.from = this.clock + Object.values(this.hands).filter((x) => x.from !== null && x.from >= this.clock).length * STAGGER;
		return ROSTER[(ROSTER.indexOf(d.machine) + (HOPS.length - this.hop(d)) * stride(ROSTER.length)) % ROSTER.length];
	}
	still(seat) {
		const d = this.hands[seat];
		return !d || d.from !== null && this.hop(d) === HOPS.length;
	}
	get rolling() {
		return Object.values(this.hands).some((d) => d.from !== null && this.hop(d) < HOPS.length);
	}
	land() {
		for (const d of Object.values(this.hands)) if (d.from !== null) d.from = -1e400;
		this.beat++;
	}
	tick(now) {
		const shown = Object.values(this.hands).filter((d) => d.from !== null);
		const was = shown.map((d) => this.hop(d));
		this.clock += Math.min(SLOWEST, Math.max(0, now - this.last));
		this.last = now;
		const is = shown.map((d) => this.hop(d));
		if (is.every((n, i) => n === was[i])) return null;
		this.beat++;
		if (is.some((n, i) => n === HOPS.length && was[i] !== n)) return "land";
		const next = shown.reduce((best, d, i) => was[i] < HOPS.length && (best < 0 || d.from < shown[best].from) ? i : best, -1);
		return is[next] === was[next] ? null : "hop";
	}
};
// src/app/dummy.ts
var DUMMY = [
	{
		id: "stand",
		name: "棒立ち"
	},
	{
		id: "walk",
		name: "歩く"
	},
	{
		id: "jump",
		name: "上昇と着地"
	},
	{
		id: "dash",
		name: "ダッシュと着地"
	},
	{
		id: "step",
		name: "ステップ"
	},
	{
		id: "guard",
		name: "盾"
	},
	{
		id: "shoot",
		name: "射撃"
	},
	{
		id: "melee",
		name: "格闘"
	},
	{
		id: "cpu",
		name: "CPU 強風"
	},
	{
		id: "play",
		name: "記録を再生"
	}
];
var defaultTraining = () => ({
	dummy: "stand",
	keys: true,
	stun: true,
	boost: true,
	homing: true,
	boxes: false,
	heal: true,
	ex: false
});
// src/app/rev.ts
var REV = 0x755d947b;
var ROOM_REV = 0x97ac63e;
// src/app/words.ts
var LONGEST = 36e3;
function packWords(tracks) {
	const bytes = [];
	const n = (v) => {
		while (v > 127) {
			bytes.push(v & 127 | 128);
			v >>>= 7;
		}
		bytes.push(v);
	};
	for (const t of tracks) {
		const runs = [];
		for (let i = 0; i < t.length;) {
			let j = i;
			while (j < t.length && t[j] === t[i]) j++;
			runs.push(j - i, t[i]);
			i = j;
		}
		n(runs.length);
		for (const v of runs) n(v);
	}
	let s = "";
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s);
}
function unpackWords(s, longest = LONGEST) {
	const raw = atob(s);
	let at = 0;
	const n = () => {
		let v = 0;
		for (let k = 0; k < 35; k += 7) {
			if (at >= raw.length) break;
			const b = raw.charCodeAt(at++);
			v |= (b & 127) << k;
			if (b < 128) return v;
		}
		throw new Error("入力の記録が途中で切れている");
	};
	return [
		0,
		1,
		2,
		3
	].map(() => {
		const out = [];
		const len = n();
		for (let i = 0; i < len; i += 2) {
			const c = n();
			const v = n();
			if (c < 0 || out.length + c > longest) throw new Error("入力の記録が長すぎる");
			for (let k = 0; k < c; k++) out.push(v);
		}
		return out;
	});
}
// src/app/save.ts
var QUALITIES = [
	"low",
	"mid",
	"high"
];
var SCALES = [
	.5,
	.7,
	.85,
	1,
	0
];
var KEY = "orvelka.save.v1";
var TAG = 16;
var loose = (v) => typeof v === "object" && v !== null && !Array.isArray(v) ? v : {};
var between = (v, lo, hi, or) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
var whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
var flag = (v, or) => typeof v === "boolean" ? v : or;
var freshSettings = () => ({
	quality: "mid",
	scale: 0,
	shake: 1,
	rumble: 1,
	sfx: .8,
	music: .55,
	tune: "",
	alerts: true,
	fps: false
});
function settingsOf(raw, aged) {
	const d = loose(raw);
	const base = freshSettings();
	const want = between(d["scale"], 0, 1, base.scale);
	return {
		quality: QUALITIES.find((x) => x === d["quality"]) ?? base.quality,
		scale: aged && want === 1 ? 0 : [...SCALES].sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0],
		shake: between(d["shake"], 0, 1, base.shake),
		rumble: between(d["rumble"], 0, 1, base.rumble),
		sfx: between(d["sfx"], 0, 1, base.sfx),
		music: between(d["music"], 0, 1, base.music),
		tune: Object.keys(TUNES).find((k) => k === d["tune"]) ?? base.tune,
		alerts: flag(d["alerts"], base.alerts),
		fps: flag(d["fps"], base.fps)
	};
}
function bindingsOf(raw) {
	const base = defaultBindings();
	const saved = loose(raw);
	for (const id of DEVICES) {
		const old = loose(saved[id]);
		const fits = (v) => typeof v === "string" && (v === "" || (isPad(id) ? /^(b\d{1,2}|x\d[+-]|x9:\d)$/.test(v) : /^[A-Za-z][A-Za-z0-9]{0,30}$/.test(v) && !barred(v)));
		const given = ACTIONS.filter((a) => fits(old[a]) && (a === "pause" || old[a] !== "Escape"));
		const set = { ...base[id] };
		for (const a of given) set[a] = old[a];
		const used = /* @__PURE__ */ new Set();
		const settle = (a) => {
			if (used.has(set[a])) set[a] = [base[id][a], base[id].burst].find((c) => !used.has(c) && !given.some((g) => set[g] === c)) ?? "";
			if (set[a]) used.add(set[a]);
		};
		given.forEach(settle);
		ACTIONS.filter((a) => !given.includes(a)).forEach(settle);
		base[id] = set;
	}
	return base;
}
function counts(raw, ids) {
	const d = loose(raw);
	return Object.fromEntries(ids.filter(([id]) => typeof d[id] === "number" && d[id] > 0).map(([id, max]) => [id, Math.round(between(d[id], 0, max, 0))]));
}
function trainingOf(raw) {
	const d = loose(raw);
	const base = defaultTraining();
	const out = {
		...base,
		dummy: DUMMY.find((x) => x.id === d["dummy"] && x.id !== "play")?.id ?? base.dummy
	};
	for (const k of [
		"keys",
		"stun",
		"boost",
		"homing",
		"boxes",
		"heal",
		"ex"
	]) out[k] = flag(d[k], base[k]);
	return out;
}
function lotsOf(raw) {
	const d = loose(raw);
	const list = (v) => [...new Set(Array.isArray(v) ? v.filter((x) => whole(x, 0, MACHINES.length - 1)) : [])];
	return {
		own: list(d["own"]),
		rest: list(d["rest"])
	};
}
function onlineOf(raw) {
	const d = loose(raw);
	return {
		name: cleanName(d["name"]),
		delay: whole(d["delay"], 0, 6) ? d["delay"] : 0,
		hands: d["hands"] === 2 ? 2 : 1
	};
}
function namesOf(raw) {
	const d = loose(raw);
	const names = Object.fromEntries(SEATS.flatMap((n) => typeof d[n] === "string" ? [[n, [...d[n]].slice(0, TAG).join("")]] : []));
	return Object.keys(names).length ? { names } : {};
}
function replayOf(raw) {
	const d = loose(raw);
	const s = loose(d["setup"]);
	const slots = s["slots"];
	if (!whole(s["stage"], 0, STAGES.length - 1) || typeof s["seed"] !== "number" || !Number.isFinite(s["seed"]) || !Array.isArray(slots) || slots.length !== 4) return null;
	const seats = slots.map((x) => {
		if (x === null) return null;
		const m = loose(x);
		return whole(m["machine"], 0, MACHINES.length - 1) && whole(m["burst"], 0, BURSTS.length - 1) ? {
			machine: m["machine"],
			burst: m["burst"]
		} : void 0;
	});
	if (seats.includes(void 0) || !(seats[0] || seats[1]) || !(seats[2] || seats[3])) return null;
	if (typeof d["words"] !== "string" || !whole(d["frames"], 1, 36e3) || typeof d["hash"] !== "number" || !whole(d["winner"], 0, 2)) return null;
	try {
		unpackWords(d["words"]);
	} catch {
		return null;
	}
	const setup = {
		stage: s["stage"],
		seed: s["seed"],
		slots: seats
	};
	if (typeof s["training"] === "boolean") setup.training = s["training"];
	return {
		name: typeof d["name"] === "string" ? d["name"].slice(0, 40) : "リプレイ",
		at: between(d["at"], 0, 864e13, 0),
		setup,
		words: d["words"],
		frames: d["frames"],
		hash: d["hash"],
		winner: d["winner"],
		seat: whole(d["seat"], 0, 3) && seats[d["seat"]] ? d["seat"] : seats.findIndex((x) => x),
		rev: typeof d["rev"] === "number" ? d["rev"] : 0,
		kept: d["kept"] !== false,
		...namesOf(d["names"])
	};
}
function trim(list) {
	let [recent, kept] = [0, 0];
	return list.filter((r) => r.kept ? kept++ < 50 : recent++ < 10);
}
function saveOf(raw) {
	const d = loose(raw);
	const last = loose(d["last"]);
	const fits = loose(d["fits"]);
	const pixels = (v) => Math.round(between(v, 0, 1e9, 0));
	return {
		settings: settingsOf(d["settings"], !("fits" in d)),
		fits: {
			battle: pixels(fits["battle"]),
			room: pixels(fits["room"])
		},
		bindings: bindingsOf(d["bindings"]),
		course: counts(d["course"], COURSES.map((c) => [c.id, c.legs.length])),
		lessons: Object.fromEntries(Object.entries(loose(d["lessons"])).filter(([, v]) => v === 1)),
		replays: (Array.isArray(d["replays"]) ? d["replays"] : []).map(replayOf).filter((r) => r !== null).slice(0, 60),
		last: Object.fromEntries(Object.entries(last).filter(([, v]) => Number.isInteger(v))),
		lots: lotsOf(d["lots"]),
		training: trainingOf(d["training"]),
		online: onlineOf(d["online"])
	};
}
var local = () => {
	try {
		return localStorage;
	} catch {
		return null;
	}
};
function load(shelf = local()) {
	try {
		return saveOf(JSON.parse(shelf?.getItem(KEY) ?? "null"));
	} catch {
		return saveOf(null);
	}
}
function store(d, shelf = local()) {
	const oldest = [...d.replays].reverse();
	const order = [...oldest.filter((r) => !r.kept), ...oldest.filter((r) => r.kept)];
	for (let n = 0; shelf && n <= order.length; n++) {
		const replays = d.replays.filter((r) => order.indexOf(r) >= n);
		try {
			shelf.setItem(KEY, JSON.stringify({
				...d,
				replays
			}));
		} catch {
			continue;
		}
		d.replays = replays;
		return n ? "trimmed" : "kept";
	}
	return "blocked";
}
function wipe(shelf = local()) {
	try {
		shelf?.removeItem(KEY);
	} catch {
		return;
	}
}
function watch(d, changed) {
	addEventListener("storage", (e) => {
		if (e.key !== KEY) return;
		Object.assign(d, load());
		changed();
	});
}
var playable = (r) => r.rev === REV;
// src/app/opening.ts
function dice(seed) {
	if (seed === null) return Math.random;
	let s = Number(seed) | 0;
	return () => {
		s = s + 0x6d2b79f5 | 0;
		const t = Math.imul(s ^ s >>> 15, 1 | s);
		const u = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((u ^ u >>> 14) >>> 0) / 2 ** 32;
	};
}
var Opening = class {
	q;
	save = load();
	form;
	lots;
	foundry = new Foundry();
	constructor(q) {
		this.q = q;
		this.form = formOf$1({
			...this.save.last,
			...Object.fromEntries([...q].map(([k, v]) => [k, Number(v)]))
		});
		this.lots = new Lots(() => this.save.lots, dice(q.get("seed")));
		quarry(STAGES[this.scene]);
		this.foundry.make(this.own).catch(() => void 0);
	}
	get scene() {
		return Math.max(0, this.form.stage);
	}
	get own() {
		return this.form.me === -1 ? this.lots.of("me") : this.form.me;
	}
};
// src/net/nat.ts
function refusesDirect(sdp) {
	const outsidePorts = /* @__PURE__ */ new Map();
	for (const line of sdp.split("\n").filter((l) => l.startsWith("a=candidate:"))) {
		const [socket, , protocol, , address, port, , kind] = line.trim().split(" ");
		if (kind !== "srflx" || protocol?.toLowerCase() !== "udp") continue;
		outsidePorts.set(socket, (outsidePorts.get(socket) ?? /* @__PURE__ */ new Set()).add(`${address} ${port}`));
	}
	const udpNeverGetsOut = !outsidePorts.size;
	const portChangesByDestination = [...outsidePorts.values()].some((ports) => ports.size > 1);
	return udpNeverGetsOut || portChangesByDestination;
}
var refusingSide = (own, far) => refusesDirect(own) ? "own" : refusesDirect(far) ? "far" : null;
// src/net/attempts.ts
var GATHER_AT_MOST_MS = 3e3;
var SLOW_AFTER_MS = 8e3;
var GIVE_UP_AFTER_MS = 25e3;
var REMEMBER_FOR_MS = 1e5;
var Attempts = class {
	lastStartedAt = Number.NEGATIVE_INFINITY;
	lastRefusingSide = null;
	startedAt = /* @__PURE__ */ new Map();
	failedAt = /* @__PURE__ */ new Map();
	get WatchedConnection() {
		const { startedAt } = this;
		const start = (connection) => {
			this.lastStartedAt = performance.now();
			startedAt.set(connection, this.lastStartedAt);
		};
		return class extends RTCPeerConnection {
			constructor(config) {
				super(config);
				setTimeout(() => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")), GATHER_AT_MOST_MS);
				this.addEventListener("connectionstatechange", () => this.connectionState === "connected" && startedAt.delete(this));
			}
			setRemoteDescription(d) {
				start(this);
				setTimeout(() => startedAt.has(this) && this.close(), GIVE_UP_AFTER_MS);
				return super.setRemoteDescription(d);
			}
			close() {
				startedAt.delete(this);
				super.close();
			}
		};
	}
	get foundSomeone() {
		return performance.now() - this.lastStartedAt < REMEMBER_FOR_MS;
	}
	get unconnected() {
		const now = performance.now();
		const failed = [...this.failedAt.values()].filter((at) => now - at < REMEMBER_FOR_MS);
		const slow = [...this.startedAt.values()].filter((at) => now - at > SLOW_AFTER_MS);
		return Math.max(failed.length, slow.length);
	}
	get refusingSide() {
		return this.refusingSideNow() ?? this.lastRefusingSide;
	}
	refusingSideNow() {
		const sides = [...this.startedAt.keys()].map(({ localDescription: own, remoteDescription: far }) => own && far && refusingSide(own.sdp, far.sdp));
		return sides.includes("own") ? "own" : sides.includes("far") ? "far" : null;
	}
	gaveUpOn(peerId) {
		this.failedAt.set(peerId, performance.now());
		this.lastRefusingSide = this.refusingSideNow();
	}
	connectedTo(peerId) {
		this.failedAt.delete(peerId);
	}
};
// src/net/relays.ts
var RELAYS = [
	"wss://yabu.me",
	"wss://relay.ditto.pub",
	"wss://relay.nostr.com",
	"wss://relay.snort.social",
	"wss://relay.primal.net",
	"wss://relay.mostro.network",
	"wss://nostr.overmind.lol",
	"wss://relay.guggero.org"
];
// src/net/relaywatch.ts
var CHECK_EVERY_MS = 500;
var PAGE_WAS_FROZEN_MS$1 = 2e3;
var ANSWER_WITHIN_MS$1 = 4e3;
var SLOWER_EACH_RETRY = 1.25;
var SILENT_TOO_LONG_MS = 13e4;
var RelayWatch = class {
	relays;
	listenedTo = /* @__PURE__ */ new WeakSet();
	heardAt = Number.NEGATIVE_INFINITY;
	askedAt = performance.now();
	checkedAt = this.askedAt;
	answerWithin = ANSWER_WITHIN_MS$1;
	constructor(relays) {
		this.relays = relays;
		this.listen();
	}
	get sockets() {
		return Object.values(this.relays.getRelaySockets());
	}
	get connected() {
		const all = this.sockets;
		return {
			open: all.filter((s) => s.readyState === WebSocket.OPEN).length,
			all: all.length
		};
	}
	listen() {
		const heard = () => {
			this.heardAt = performance.now();
			this.answerWithin = ANSWER_WITHIN_MS$1;
		};
		for (const s of this.sockets) {
			if (this.listenedTo.has(s)) continue;
			this.listenedTo.add(s);
			if (s.readyState === WebSocket.OPEN) heard();
			s.addEventListener("open", heard);
			s.addEventListener("message", heard);
		}
	}
	get awaitsAnswer() {
		return this.heardAt < this.askedAt;
	}
	expectAnswer() {
		this.askedAt = performance.now();
	}
	reopenSilentRelays() {
		const now = performance.now();
		const sinceCheck = now - this.checkedAt;
		if (sinceCheck < CHECK_EVERY_MS) return;
		this.checkedAt = now;
		this.listen();
		if (!navigator.onLine || this.awaitsAnswer && sinceCheck > PAGE_WAS_FROZEN_MS$1) this.askedAt = now;
		if (now < (this.awaitsAnswer ? this.askedAt + this.answerWithin : this.heardAt + SILENT_TOO_LONG_MS)) return;
		this.askedAt = now;
		this.answerWithin *= SLOWER_EACH_RETRY;
		this.relays.setRelayConnectivity("offline");
		this.relays.setRelayConnectivity("auto");
		this.listen();
	}
};
// src/net/site.ts
var ANSWER_WITHIN_MS = 1500;
var pcClockIsBehindBy = 0;
var siteTime = () => Date.now() + pcClockIsBehindBy;
async function reachSite() {
	const answer = await fetch(location.href, {
		method: "HEAD",
		cache: "no-store",
		signal: AbortSignal.timeout(ANSWER_WITHIN_MS)
	}).catch(() => null);
	const siteDate = Date.parse(answer?.headers.get("date") ?? "");
	if (siteDate) pcClockIsBehindBy = siteDate - Date.now();
	return !!answer;
}
// src/net/mesh.ts
var APP_ID = "orvelka";
var TICKET_KEY = "orvelka.seat.v1";
var LOSSY = {
	negotiated: true,
	id: 100,
	ordered: false,
	maxRetransmits: 0
};
var BACKLOG_LIMIT_BYTES = 16384;
var OLD_PAGE_LETS_GO_WITHIN_MS = 1500;
var storages = () => {
	try {
		return [sessionStorage, localStorage];
	} catch {
		return [];
	}
};
function ticketIn(storage) {
	try {
		const t = JSON.parse(storage?.getItem(TICKET_KEY) ?? "null");
		return t && isCode(t.code) && typeof t.key === "string" ? t : null;
	} catch {
		return null;
	}
}
var ticketOfThisTab = () => ticketIn(storages()[0]);
var ticketOfLastTab = () => ticketIn(storages()[1]);
function discardTicket() {
	for (const s of storages()) s.removeItem(TICKET_KEY);
}
function saveTicket(ticket) {
	for (const s of storages()) try {
		s.setItem(TICKET_KEY, JSON.stringify(ticket));
	} catch {
		continue;
	}
}
function rememberBeingAlone() {
	const ticket = ticketOfThisTab();
	if (ticket) saveTicket({
		...ticket,
		wasAlone: true
	});
}
var lockIdentity = (userId) => new Promise((done) => {
	navigator.locks.request(`orvelka.${userId}`, { signal: AbortSignal.timeout(OLD_PAGE_LETS_GO_WITHIN_MS) }, () => new Promise((release) => done(release))).catch(() => done(null));
});
async function identityFor(trystero, code, founder) {
	const keep = (identity, release) => {
		saveTicket({
			code,
			key: trystero.exportUserIdentity(identity),
			founder
		});
		return [identity, release];
	};
	for (const s of storages()) {
		const ticket = ticketIn(s);
		const earlier = ticket?.code === code && await trystero.importUserIdentity(ticket.key).catch(() => null);
		const release = earlier && await lockIdentity(earlier.userId);
		if (release) return keep(earlier, release);
	}
	const fresh = await trystero.createUserIdentity();
	return keep(fresh, await lockIdentity(fresh.userId) ?? (() => void 0));
}
var Mesh = class Mesh {
	me;
	siteTime = siteTime;
	attempts;
	relayWatch;
	room;
	reliable;
	releaseIdentity;
	peers = /* @__PURE__ */ new Map();
	listener = null;
	constructor(room, relayWatch, attempts, me, releaseIdentity) {
		this.room = room;
		this.relayWatch = relayWatch;
		this.attempts = attempts;
		this.me = me;
		this.releaseIdentity = releaseIdentity;
		this.reliable = room.makeAction("note");
	}
	static async enter(code, founder) {
		const [trystero, { room: roomId, secret }] = await Promise.all([
			__vitePreload(() => import("./dist-CX7shHHi.js"), [], import.meta.url),
			keysOf(code),
			reachSite()
		]);
		const [identity, releaseIdentity] = await identityFor(trystero, code, founder);
		const attempts = new Attempts();
		const room = trystero.joinRoom({
			appId: APP_ID,
			password: secret,
			identity,
			rtcPolyfill: attempts.WatchedConnection,
			trickleIce: false,
			relayConfig: {
				urls: RELAYS,
				clock: siteTime,
				warnOnRelayFailure: false
			}
		}, roomId);
		return new Mesh(room, new RelayWatch(trystero), attempts, identity.userId, releaseIdentity);
	}
	get foundSomeone() {
		return this.attempts.foundSomeone;
	}
	get unconnected() {
		return this.attempts.unconnected;
	}
	get refusingSide() {
		return this.attempts.refusingSide;
	}
	get relays() {
		return this.relayWatch.connected;
	}
	reopenSilentRelays() {
		this.relayWatch.reopenSilentRelays();
	}
	listen(listener) {
		this.listener = listener;
		this.room.onError((e) => e.code === "peer-connect-failed" && this.attempts.gaveUpOn(e.peerId));
		this.reliable.onMessage((text, { userId, peerId }) => {
			if (typeof text === "string" && this.peers.get(userId)?.peerId === peerId) listener.receiveReliable(userId, text);
		});
		this.room.onPeerJoin(({ peerId, userId }) => this.addPeer(peerId, userId));
		this.room.onPeerLeave(({ peerId, userId }) => {
			this.relayWatch.expectAnswer();
			const peer = this.peers.get(userId);
			if (peer?.peerId !== peerId) return;
			peer.connection.close();
			this.peers.delete(userId);
			listener.disconnected(userId);
		});
	}
	addPeer(peerId, userId) {
		const connection = this.room.getPeers()[peerId]?.connection;
		if (!connection || userId === this.me) return;
		const lossy = connection.createDataChannel("fast", LOSSY);
		lossy.binaryType = "arraybuffer";
		lossy.onmessage = (e) => {
			if (e.data instanceof ArrayBuffer && this.peers.get(userId)?.lossy === lossy) this.listener?.receiveLossy(userId, new Uint8Array(e.data));
		};
		this.peers.get(userId)?.connection.close();
		this.peers.set(userId, {
			peerId,
			connection,
			lossy
		});
		this.attempts.connectedTo(peerId);
		this.listener?.connected(userId);
	}
	sendLossy(to, bytes) {
		const channel = this.peers.get(to)?.lossy;
		if (channel?.readyState === "open" && channel.bufferedAmount < BACKLOG_LIMIT_BYTES) channel.send(bytes);
	}
	sendReliable(to, text) {
		const target = this.peers.get(to)?.peerId;
		if (target) this.reliable.send(text, { target }).catch(() => void 0);
	}
	probeSite() {
		const probe = { reached: null };
		reachSite().then((reached) => probe.reached = reached);
		return probe;
	}
	close() {
		this.listener = null;
		this.peers.clear();
		this.room.leave().finally(this.releaseIdentity);
	}
};
// src/ui/booth.ts
var LINGER = 3200;
var Booth = class {
	el = document.createElement("nav");
	levers = [];
	drawn = "";
	until = 0;
	stirred = false;
	constructor(after) {
		this.el.className = "booth";
		after.after(this.el);
		const stir = (e) => {
			if (e.type === "pointerdown" || e.movementX || e.movementY) this.wake();
		};
		addEventListener("pointermove", stir);
		addEventListener("pointerdown", stir);
		this.el.addEventListener("click", (e) => {
			const id = e.target.closest("[data-id]")?.dataset["id"];
			this.levers.find((l) => l.id === id)?.act();
		});
	}
	wake() {
		this.stirred = true;
	}
	get open() {
		return this.el.classList.contains("open");
	}
	show(levers, now, stirred) {
		this.levers = levers;
		if (stirred || this.stirred) this.until = now + LINGER;
		this.stirred = false;
		this.el.classList.toggle("open", now < this.until);
		const html = levers.map(({ id, key, text, value }) => `<span data-id="${id}"><kbd>${esc(key)}</kbd>${esc(text)}${value ? `<b>${esc(value)}</b>` : ""}</span>`).join("");
		if (html === this.drawn) return;
		this.drawn = html;
		this.el.innerHTML = html;
	}
	close() {
		if (this.levers.length) this.show([], 0, false);
		this.until = 0;
	}
};
// src/ui/online.ts
var SIGNAL_NAMES = [
	"切れている",
	"弱い",
	"ふつう",
	"良い"
];
var ANTENNA_BARS = [
	"M0 16V10.5h5V16z",
	"M7.5 16V5.5h5V16z",
	"M15 16V0h5v16z"
];
var antenna = (bars) => `<svg class="antenna b${bars}" viewBox="0 0 20 16" role="img" aria-label="電波は${SIGNAL_NAMES[bars]}">${ANTENNA_BARS.map((d, i) => `<path${i < bars ? " class=\"on\"" : ""} d="${d}" />`).join("")}${bars ? "" : "<path class=\"cut\" d=\"M1 15L19 1\" />"}</svg>`;
var HIDDEN_MACHINE = `<i class="veiled" role="img" aria-label="見えない">${icon("veil")}</i>`;
var seatHtml = (b) => `<tr class="${b.kind}"><td>${b.machine === null ? HIDDEN_MACHINE : `<b class="draft">${esc(b.machine)}</b><small>${esc(b.burst)}</small>`}</td><td>${esc(b.who)}</td><td>${esc(b.record)}</td><td>${b.bars === null ? "" : antenna(b.bars)}</td><td>${esc(b.ready)}</td></tr>`;
function seatsHtml(sides, aside) {
	const list = aside.filter(([, names]) => names.length).map(([what, names]) => `<p class="aside"><b>${what}</b>${names.map(esc).join("、")}</p>`).join("");
	return `<table class="crew">${sides.map((s) => `<tbody class="${s.tone}"><tr><th colspan="5">${s.name}</th></tr>${s.seats.map(seatHtml).join("")}</tbody>`).join("")}</table>${list}`;
}
var withIcon = (sign, text) => `${icon(sign)}<span>${esc(text)}</span>`;
var banner = (sign, text, cures = []) => `<div class="warn"><p>${withIcon(sign, text)}</p>${cures.length ? `<ul>${cures.map((c) => `<li>${withIcon(...c)}</li>`).join("")}</ul>` : ""}</div>`;
var searchingHtml = (text) => `<p class="seek"><svg class="antenna" viewBox="0 0 20 16" aria-hidden="true">${ANTENNA_BARS.map((d) => `<path d="${d}" />`).join("")}</svg><span>${esc(text)}</span></p>`;
function linksPanel(ties, delay, auto) {
	const ms = (v) => Number.isFinite(v) ? `${Math.round(v)} ms` : "測っている";
	return {
		kind: "spec ties",
		html: `<header><b>回線</b></header><table><tr><th></th><th></th><th>往復</th><th>揺れ</th></tr>${ties.map((t) => `<tr><th>${esc(t.who)}</th><td>${antenna(t.bars)}</td><td>${t.direct ? ms(t.roundTrip) : "人づて"}</td><td>${t.direct ? ms(t.jitter) : ""}</td></tr>`).join("")}</table><dl><dt>入力の遅れ</dt><dd>${delay}${auto ? "<small>おまかせ</small>" : ""}</dd></dl>`
	};
}
var Signals = class {
	el = document.createElement("div");
	drawn = "";
	lines = [];
	constructor(after) {
		this.el.className = "signals";
		["--own", "--foe"].forEach((name, i) => this.el.style.setProperty(name, SIDE$1[i]));
		this.el.setAttribute("aria-live", "polite");
		after.after(this.el);
	}
	tell(sign, text, now) {
		this.lines = [...this.lines, {
			html: withIcon(sign, text),
			until: now + 5e3
		}].slice(-3);
	}
	clear() {
		this.lines = [];
		this.render([], 0);
	}
	render(lamps, now, wait = null) {
		this.lines = this.lines.filter((l) => l.until > now);
		const html = `${wait ? `<p class="wait">${withIcon(...wait)}</p>` : ""}${lamps.length ? `<ul>${lamps.map((l) => `<li class="${l.own ? "own" : "foe"}">${esc(l.name)}${antenna(l.bars)}</li>`).join("")}</ul>` : ""}${this.lines.map((l) => `<p>${l.html}</p>`).join("")}`;
		if (html === this.drawn) return;
		this.drawn = html;
		this.el.innerHTML = html;
	}
};
// src/app/menu.ts
var AGAIN = 350;
var flat = (t) => t.columns.flat();
var fitting = (text, letters) => Array.from(text.normalize("NFKC"), (c) => [
	c,
	c.toUpperCase(),
	c.toLowerCase()
].find((x) => letters.includes(x)) ?? "").join("");
var plain = (text) => text.normalize("NFC").replace(/\p{C}/gu, "");
var turns = (r) => !!(r.change || r.gauge || r.table);
var Menu = class {
	blip;
	stack = [];
	lane = 0;
	deaf = -1;
	now = 0;
	armedAt = 0;
	seen = "";
	loads = 0;
	spec = null;
	at = 0;
	cell = null;
	typing = null;
	armed = false;
	word = "";
	done = false;
	version = 0;
	constructor(blip) {
		this.blip = blip;
	}
	get row() {
		return this.spec?.rows[this.at];
	}
	get more() {
		return (this.row?.more ?? this.spec?.more)?.() ?? null;
	}
	get page() {
		return this.stack.at(-1)?.page.id ?? null;
	}
	get path() {
		return this.stack.map((f) => f.page.id);
	}
	get loaded() {
		return this.loads;
	}
	put(frames) {
		this.stack = frames.map((f) => "page" in f ? { ...f } : {
			page: f,
			at: ""
		});
		this.load();
	}
	take() {
		const s = this.stack;
		this.stack = [];
		this.load();
		return s;
	}
	open(page, at = "") {
		const from = this.stack.at(-1);
		if (from) from.cell = this.cell;
		this.stack.push({
			page,
			at
		});
		this.load();
	}
	pop(settled = false) {
		this.stack.pop();
		this.load();
		if (!settled && this.row?.table) this.cell = this.stack.at(-1).cell ?? null;
	}
	to(id, at) {
		const k = this.stack.findIndex((f) => f.page.id === id);
		if (k < 0) return;
		this.stack.length = k + 1;
		if (at !== void 0) this.stack[k].at = at;
		this.load();
	}
	load() {
		this.loads++;
		this.cell = null;
		this.typing = null;
		this.armed = false;
		this.word = "";
		const f = this.stack.at(-1);
		this.spec = f ? f.page.make() : null;
		this.seen = this.spec?.live?.() ?? "";
		this.version++;
		if (!f || !this.spec) return;
		const i = this.spec.rows.findIndex((r) => r.id === f.at);
		this.at = Math.max(0, i);
		this.settle();
		this.spec.enter?.();
		this.row?.focus?.();
	}
	settle() {
		const f = this.stack.at(-1);
		f.at = this.row?.id ?? "";
		this.lane = this.row?.col ?? this.lane;
	}
	refresh(at) {
		const f = this.stack.at(-1);
		if (!f) return;
		f.at = at ?? f.at;
		this.spec = f.page.make();
		const i = this.spec.rows.findIndex((r) => r.id === f.at);
		this.at = i >= 0 ? i : Math.max(0, Math.min(this.at, this.spec.rows.length - 1));
		if (i < 0) {
			this.cell = null;
			this.typing = null;
			this.armed = false;
		}
		if (!this.row?.table) this.cell = null;
		if (!this.row?.entry) this.typing = null;
		this.settle();
		this.row?.focus?.();
		this.version++;
	}
	say(text, done = false) {
		this.word = text;
		this.done = done;
		this.version++;
	}
	mute(until) {
		this.deaf = until;
	}
	feed(cues, now) {
		this.now = now;
		const live = this.spec?.live?.() ?? "";
		if (live !== this.seen) {
			this.seen = live;
			this.refresh();
		}
		for (const c of cues) {
			if (!this.spec || now < this.deaf) return;
			const was = this.loads;
			this.obey(c);
			if (this.loads !== was) return;
		}
	}
	obey({ go, again }) {
		if (go === "up" || go === "down" || go === "left" || go === "right") {
			if (this.typing) this.spell(go);
			else if (this.cell) this.browse(go, again);
			else if (go === "up" || go === "down") this.step(go === "down" ? 1 : -1, again);
			else this.turn(go === "right" ? 1 : -1, again);
		} else if (again) return;
		else if (go === "back") this.back();
		else if (go === "more") this.peek();
		else if (go === "start" && this.spec.start && !this.cell && !this.typing) this.launch();
		else this.ok();
	}
	peek() {
		const { more } = this;
		if (!more || this.typing) return;
		this.blip("ok");
		more.act();
	}
	launch() {
		this.blip(this.spec.rows.find((r) => r.go)?.tone ?? "go");
		this.spec.start();
	}
	go(i, loud) {
		if (!this.spec?.rows[i] || i === this.at && !this.armed && !this.word && !this.cell) return;
		const moved = i !== this.at;
		this.at = i;
		this.cell = null;
		this.typing = null;
		this.armed = false;
		this.word = "";
		this.settle();
		if (moved) this.row.focus?.();
		if (loud) this.blip("move");
		this.version++;
	}
	step(d, again) {
		const lane = this.spec.rows.flatMap((r, i) => r.col === void 0 || r.col === this.lane ? [i] : []);
		let n = lane.indexOf(this.at) + d;
		if (n < 0 || n >= lane.length) {
			if (again || lane.length < 2) return;
			n = (n + lane.length) % lane.length;
		}
		this.go(lane[n], true);
	}
	aside(d) {
		const rows = this.spec.rows;
		const of = (c) => rows.flatMap((r, i) => r.col === c ? [i] : []);
		const to = of(this.row.col + d);
		if (to.length) this.go(to[Math.min(to.length - 1, of(this.row.col).indexOf(this.at))], true);
	}
	turn(d, again = false) {
		const r = this.row;
		if (!r) return;
		if (r.off && turns(r)) {
			if (again) return;
			this.blip("no");
			return this.say(r.off);
		}
		if (!turns(r)) {
			if (r.col !== void 0 && !again) this.aside(d);
			return;
		}
		this.cell = null;
		this.armed = false;
		this.word = "";
		if (r.gauge) {
			const { at, steps, set } = r.gauge;
			const v = Math.min(steps, Math.max(0, Math.round(at() * steps) + d)) / steps;
			if (Math.abs(v - at()) < 1e-6) return;
			set(v);
		} else if (r.table) {
			const list = flat(r.table);
			const i = list.indexOf(r.table.at()) + d;
			if (again && (i < 0 || i >= list.length)) return;
			const v = list[(i + list.length) % list.length];
			r.table.pick(v);
			r.table.done?.(v);
		} else if (again) return;
		else r.change(d);
		this.blip("move");
		this.refresh();
	}
	browse(go, again) {
		const t = this.row.table;
		const c = this.cell;
		const n = go === "left" || go === "right" ? t.columns.length : t.columns[c.col].length;
		const d = go === "right" || go === "down" ? 1 : -1;
		const side = go === "left" || go === "right";
		const to = (side ? c.col : c.line) + d;
		if (n < 2 || again && (to < 0 || to >= n)) return;
		const at = (to + n) % n;
		if (side) {
			c.col = at;
			c.line = Math.min(c.want, t.columns[at].length - 1);
		} else c.line = c.want = at;
		t.pick(t.columns[c.col][c.line]);
		this.blip("move");
		this.refresh();
	}
	wrote() {
		this.word = "";
		this.blip("move");
		this.refresh();
	}
	spell(go) {
		const { at, set, size, letters } = this.row.entry;
		const t = this.typing;
		const text = [...at()];
		if (go === "left" || go === "right") {
			const to = t.caret + (go === "right" ? 1 : -1);
			if (to < 0 || to > Math.min(text.length, size - 1)) return;
			t.caret = to;
		} else {
			const now = text[t.caret] ? letters.indexOf(text[t.caret]) : -1;
			const to = now < 0 ? go === "up" ? 0 : letters.length - 1 : (now + (go === "up" ? 1 : -1) + letters.length) % letters.length;
			text[t.caret] = letters[to];
			set(text.join(""));
		}
		this.wrote();
	}
	get filled() {
		const { at, size } = this.row.entry;
		const { caret } = this.typing;
		return caret < Math.min([...at()].length, size - 1);
	}
	advance(off) {
		if (this.filled) return this.spell("right");
		this.blip("no");
		this.say(off);
	}
	type(key) {
		const e = this.row?.entry;
		const t = this.typing;
		if (!e || !t) return;
		const text = e.at();
		if (key === "Backspace" || key === "Delete") {
			const at = key === "Delete" || t.caret === e.size - 1 && text.length === e.size ? t.caret : t.caret - 1;
			if (at < 0 || at >= text.length) return;
			e.set(text.slice(0, at) + text.slice(at + 1));
			t.caret = at;
		} else {
			const fit = fitting(key, e.letters);
			if (!fit) return this.blip("no");
			e.set(text.slice(0, t.caret) + fit + text.slice(t.caret + 1));
			t.caret = Math.min(e.size - 1, t.caret + 1);
		}
		this.wrote();
	}
	write(text) {
		const e = this.row?.entry;
		const t = this.typing;
		if (!e || !t) return;
		const all = [...plain(text)];
		e.set(all.slice(0, e.size).join(""));
		t.caret = Math.min(e.size - 1, all.length);
		this.wrote();
	}
	paste(text) {
		const rows = this.spec?.rows ?? [];
		const i = this.row?.entry ? this.at : rows.findIndex((r) => r.entry);
		const e = rows[i]?.entry;
		if (!e) return;
		const fit = [...e.free ? plain(text).trim() : fitting(e.read?.(text) ?? text, e.letters)].slice(0, e.size);
		if (!fit.length) return this.blip("no");
		this.go(i, false);
		this.typing = {
			caret: Math.min(e.size - 1, fit.length),
			was: this.typing?.was ?? e.at()
		};
		e.set(fit.join(""));
		this.wrote();
	}
	ok() {
		const r = this.row;
		if (!r) return;
		if (this.typing) {
			if (r.off) return this.advance(r.off);
			const { free, at, set } = r.entry;
			if (free) set(at().trim());
			this.typing = null;
			this.refresh();
			this.blip("ok");
			return this.row.act?.();
		}
		if (r.off && !r.entry) {
			this.blip("no");
			return this.say(r.off);
		}
		if (this.cell) {
			this.cell = null;
			r.table.done?.(r.table.at());
			this.blip("ok");
			return this.refresh();
		}
		if (r.entry) {
			const text = r.entry.at();
			this.typing = {
				caret: Math.min([...text].length, r.entry.size - 1),
				was: text
			};
			this.word = "";
			this.blip("ok");
			this.version++;
			return;
		}
		if (r.act) {
			if (r.sure && !this.armed) {
				this.armed = true;
				this.armedAt = this.now;
				this.blip("move");
				this.version++;
				return;
			}
			if (r.sure && this.now - this.armedAt < AGAIN) return;
			this.armed = false;
			this.blip(r.tone ?? (r.go ? "go" : "ok"));
			return r.act();
		}
		if (r.table && flat(r.table).length > 2) {
			const v = r.table.at();
			const col = Math.max(0, r.table.columns.findIndex((c) => c.includes(v)));
			const line = Math.max(0, r.table.columns[col].indexOf(v));
			this.cell = {
				col,
				line,
				want: line,
				was: v
			};
			this.word = "";
			this.blip("ok");
			this.version++;
			return;
		}
		if (!r.gauge && turns(r)) this.turn(1);
	}
	back() {
		const s = this.spec;
		if (!s) return;
		if (this.typing) {
			this.row.entry.set(this.typing.was);
			this.typing = null;
			this.blip("back");
			return this.refresh();
		}
		if (this.cell) {
			const { was } = this.cell;
			this.cell = null;
			this.blip("back");
			if (this.row.table.at() !== was) this.row.table.pick(was);
			return this.refresh();
		}
		if (this.armed) {
			this.armed = false;
			this.blip("back");
			this.version++;
			return;
		}
		if (s.back === null) return;
		this.blip("back");
		if (s.back) s.back();
		else this.pop();
	}
	hover(i) {
		if (!this.cell && !this.typing && i !== this.at) this.go(i, false);
	}
	press(i, part) {
		if (i !== this.at) this.go(i, false);
		if (part === "row") this.ok();
		else this.turn(part === "more" ? 1 : -1);
	}
	slide(i, v) {
		if (i !== this.at) this.go(i, false);
		const g = this.row?.gauge;
		if (!g) return;
		const to = Math.min(g.steps, Math.max(0, Math.round(v * g.steps))) / g.steps;
		if (Math.abs(to - g.at()) < 1e-6) return;
		g.set(to);
		this.blip("move");
		this.refresh();
	}
	choose(v) {
		const t = this.row?.table;
		if (!t || !flat(t).includes(v)) return;
		this.cell = null;
		if (t.at() !== v) t.pick(v);
		t.done?.(v);
		this.blip("ok");
		this.refresh();
	}
	hints() {
		const s = this.spec;
		const r = this.row;
		if (!s) return [];
		const quit = s.asking?.();
		if (quit) return [{
			on: "back",
			text: "やめる",
			key: quit
		}];
		if (this.typing) return [
			{
				on: "all",
				text: "文字と桁",
				pad: !!r.entry.free
			},
			...!r.off ? [{
				on: "ok",
				text: "決める"
			}] : this.filled ? [{
				on: "ok",
				text: "次の桁"
			}] : [],
			{
				on: "back",
				text: "やめる"
			}
		];
		if (this.cell) return [
			{
				on: "all",
				text: "選ぶ"
			},
			{
				on: "ok",
				text: "決める"
			},
			{
				on: "back",
				text: "やめる"
			}
		];
		if (this.armed) return [{
			on: "ok",
			text: "実行する"
		}, {
			on: "back",
			text: "やめる"
		}];
		const out = [];
		if (s.all) out.push({
			on: "all",
			text: s.all
		});
		else if (s.rows.length > 1) out.push({
			on: r?.col !== void 0 && !turns(r) ? "all" : "move",
			text: "選ぶ"
		});
		if (r?.gauge) out.push({
			on: "side",
			text: "変える"
		});
		if (r && (r.entry || !r.off && (r.act || turns(r) && !r.gauge && !s.all))) out.push({
			on: "ok",
			text: r.entry ? "文字を入れる" : r.act ? "決める" : r.table && flat(r.table).length > 2 ? "一覧" : "切り替える"
		});
		if (s.back !== null) out.push({
			on: "back",
			text: s.backLabel ?? "戻る"
		});
		return out;
	}
};
// src/ui/sheet.ts
var written = /* @__PURE__ */ new WeakMap();
function put(el, html) {
	if (written.get(el) === html) return false;
	written.set(el, html);
	el.innerHTML = html;
	return true;
}
var over = (box) => box.scrollHeight > box.clientHeight + 1;
function fit(el, box, least) {
	let k = 1;
	el.style.removeProperty("--k");
	while (k > least && over(box)) {
		k = Math.max(least, k - .03);
		el.style.setProperty("--k", String(Math.ceil(k * 1e3) / 1e3));
	}
}
var LEGIBLE = 9.5;
var SMALL = .89;
function fitPanel(panel, fleet) {
	panel.style.removeProperty("--k");
	panel.style.removeProperty("bottom");
	panel.removeAttribute("data-brief");
	const [p, f] = [panel.getBoundingClientRect(), fleet.getBoundingClientRect()];
	if (f.width && f.right > p.left) panel.style.bottom = `${p.bottom - f.top}px`;
	const legible = Math.min(1, Math.max(.66, LEGIBLE / (SMALL * parseFloat(getComputedStyle(panel).fontSize))));
	fit(panel, panel, legible);
	if (!over(panel)) return;
	panel.setAttribute("data-brief", "");
	fit(panel, panel, legible);
	if (over(panel)) fit(panel, panel, .66);
}
function valueHtml(r, caret, start) {
	const v = r.value?.() ?? "";
	if (r.go && start) return `<span class="value"><kbd>${esc(start)}</kbd></span>`;
	if (r.entry?.free) {
		const size = `class="field" style="--n:${r.entry.size}"`;
		return caret < 0 ? `<span ${size}>${esc(r.entry.at())}</span>` : `<input ${size} aria-label="${esc(r.label)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">`;
	}
	if (r.entry) {
		const text = r.entry.at();
		return `<span class="code">${Array.from({ length: r.entry.size }, (_, i) => `<i${i === caret ? " class=\"on\"" : ""}>${esc(text[i] ?? "")}</i>`).join("")}</span>`;
	}
	if (r.gauge) return `<span class="value"><em>${esc(v)}</em><s class="gauge" style="--v:${(r.gauge.at() * 100).toFixed(0)}%"></s></span>`;
	if (turns(r)) return `<span class="value"><i class="less"></i><em>${esc(v)}</em><i class="more"></i></span>`;
	if (r.value) return `<span class="value">${esc(v)}</span>`;
	return r.sub ? `<small>${esc(r.sub)}</small>` : "<span></span>";
}
function tableHtml(t) {
	const at = t.at();
	const hit = t.hit?.() ?? null;
	return t.columns.map((c, k) => `<ul>${t.heads ? `<li class="draft">${t.heads[k]}</li>` : ""}${c.map((v) => `<li data-v="${v}"${v === at ? " aria-current=\"true\"" : ""}${v === hit ? " class=\"hit\"" : ""}>${esc(t.name(v))}</li>`).join("")}</ul>`).join("");
}
var Sheet = class {
	root;
	menu;
	prompt;
	ink = document.createElement("div");
	side = document.createElement("div");
	el = document.createElement("section");
	panel = document.createElement("aside");
	fleet = document.createElement("div");
	top = document.createElement("header");
	lead = document.createElement("p");
	body = document.createElement("div");
	list = document.createElement("ul");
	help = document.createElement("footer");
	items = [];
	loaded = -1;
	drawn = "";
	shownAt = 0;
	clickedAt = -1;
	mouse = {
		x: NaN,
		y: NaN
	};
	drag = -1;
	composing = false;
	edge = 0;
	constructor(root, menu, prompt) {
		this.root = root;
		this.menu = menu;
		this.prompt = prompt;
		this.ink.className = "ink";
		this.side.className = "ink side";
		this.lead.className = "lead";
		this.lead.setAttribute("aria-live", "polite");
		this.body.className = "body";
		this.list.className = "rows";
		this.list.setAttribute("role", "listbox");
		this.help.className = "help";
		this.fleet.className = "fleet";
		this.el.append(this.top, this.lead, this.body, this.list, this.help);
		root.append(this.ink, this.side, this.el, this.panel, this.fleet);
		addEventListener("pointermove", (e) => this.move(e));
		addEventListener("pointerup", () => this.drag = -1);
		addEventListener("pointercancel", () => this.drag = -1);
		root.addEventListener("pointerdown", (e) => this.press(e));
		root.addEventListener("click", (e) => this.click(e));
		addEventListener("contextmenu", (e) => {
			e.preventDefault();
			menu.back();
		});
		addEventListener("resize", () => this.refit());
		root.addEventListener("compositionstart", () => this.composing = true);
		root.addEventListener("compositionend", (e) => {
			this.composing = false;
			menu.write(e.target.value);
		});
		root.addEventListener("input", (e) => this.composing || menu.write(e.target.value));
		root.addEventListener("focusout", () => setTimeout(() => this.pen()));
	}
	byKeys() {
		document.documentElement.classList.add("keys");
	}
	index(e) {
		const li = e.target.closest?.("[data-i]");
		return li ? Number(li.dataset["i"]) : -1;
	}
	move(e) {
		if (this.drag >= 0) return this.slide(e);
		if (e.screenX === this.mouse.x && e.screenY === this.mouse.y) return;
		const first = Number.isNaN(this.mouse.x);
		this.mouse = {
			x: e.screenX,
			y: e.screenY
		};
		if (first) return;
		document.documentElement.classList.remove("keys");
		const i = this.index(e);
		if (i >= 0 && e.pointerType !== "touch") this.menu.hover(i);
	}
	slide(e) {
		const box = this.items[this.drag]?.querySelector(".gauge")?.getBoundingClientRect();
		if (box) this.menu.slide(this.drag, (e.clientX - box.left) / box.width);
	}
	press(e) {
		if (e.button !== 0 || !e.target.closest(".gauge")) return;
		this.drag = this.index(e);
		this.slide(e);
	}
	click(e) {
		const doubled = e.detail > 1 && this.shownAt > this.clickedAt;
		this.clickedAt = performance.now();
		if (doubled) return;
		const t = e.target;
		const cell = t.closest("[data-v]");
		if (cell) return this.menu.choose(Number(cell.dataset["v"]));
		const on = t.closest("[data-on]")?.dataset["on"];
		if (on === "back") return this.menu.back();
		if (on === "ok") return this.menu.ok();
		if (on === "more") return this.menu.peek();
		const i = this.index(e);
		if (i < 0 || t.closest(".gauge, input")) return;
		const part = t.closest(".less") ? "less" : t.closest(".more") ? "more" : "row";
		if (part === "row" && this.panel.contains(t)) this.menu.hover(i);
		else this.menu.press(i, part);
	}
	render() {
		const { menu } = this;
		const p = this.prompt();
		const now = `${menu.version} ${p.kind}${p.ok}${p.back}${p.start}${p.more}`;
		if (now === this.drawn) return;
		this.drawn = now;
		const s = menu.spec;
		const fresh = menu.loaded !== this.loaded;
		this.loaded = menu.loaded;
		if (fresh) this.shownAt = performance.now();
		const panel = s ? (menu.row?.panel ?? s.panel)?.() ?? null : null;
		const beside = !!s && s.kind !== "wide" && s.kind !== "title" && !!(s.panel || s.rows.some((r) => r.panel));
		const side = panel?.kind.split(" ")[0] ?? "spec";
		this.root.className = !s ? "none" : `${s.kind ?? "page-home"}${beside ? ` beside ${side}-side` : ""}${menu.cell || menu.typing ? " browsing" : ""}${menu.armed ? " armed" : ""}`;
		if (!s) return this.clear();
		if (fresh) {
			this.el.className = `sheet${s.fine ? " fine" : ""}`;
			this.el.getAnimations().forEach((a) => a.cancel());
			if (!matchMedia("(prefers-reduced-motion: reduce)").matches) this.el.animate([{
				transform: "translateX(calc(var(--b) * -2))",
				opacity: 0
			}, {
				transform: "none",
				opacity: 1
			}], {
				duration: 150,
				easing: "cubic-bezier(0.2, 0.9, 0.3, 1)"
			});
			this.list.scrollTop = 0;
		}
		if (s.kind === "title") {
			this.edge = 0;
			put(this.top, `<h1 class="draft">${s.title}</h1><p>何かキーかボタンを押す</p><small>${icon("pad")}キーボードかパッドが要る</small>`);
			for (const e of [
				this.lead,
				this.body,
				this.list,
				this.help,
				this.panel,
				this.fleet
			]) put(e, "");
			this.items = [];
			return;
		}
		let grown = put(this.top, s.top ?? `<h1 class="draft">${esc(s.title)}</h1>`);
		grown = put(this.lead, this.note()) || grown;
		grown = put(this.body, s.body ?? "") || grown;
		grown = this.rows(s.rows, fresh, s.start ? p.start : "") || grown;
		this.pen();
		put(this.help, menu.hints().filter((h) => !h.pad || p.kind === "pad").map((h) => this.hint(h, p)).join(""));
		const table = menu.row?.table;
		const relisted = put(this.fleet, table ? tableHtml(table) : "");
		this.fleet.style.setProperty("--n", String(table?.columns.length ?? 1));
		this.panel.className = `panel ${panel?.kind ?? ""}`;
		const more = panel ? menu.more : null;
		const peek = more?.text ? `<span class="peek" data-on="more">${more.now ? `<b>${esc(more.now)}</b>` : ""}<kbd>${esc(p.more)}</kbd>${esc(more.text)}</span>` : "";
		if (put(this.panel, `${panel?.html ?? ""}${peek}`) || relisted || fresh) fitPanel(this.panel, this.fleet);
		if (grown || fresh) fit(this.el, this.list, .8);
		if (fresh) this.span();
		this.items.forEach((li, i) => li.setAttribute("aria-selected", String(i === menu.at)));
		this.reveal();
		if (table && menu.cell) this.fleet.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
	}
	note() {
		const { armed, word, done, row } = this.menu;
		const grave = armed && row?.sure ? row.sure : word || (row?.entry ? "" : row?.off ?? "");
		return grave ? `${icon(!armed && word && done ? "done" : "warn")}<span>${esc(grave)}</span>` : "";
	}
	rows(list, fresh, start) {
		const shape = list.map((r) => `${r.id}/${r.head ?? ""}/${r.col ?? ""}`).join("\n");
		let grown = false;
		if (fresh || written.get(this.list) !== shape) {
			written.set(this.list, shape);
			grown = true;
			const two = list.some((r) => r.col !== void 0);
			this.list.classList.toggle("two", two);
			this.list.style.setProperty("--lines", String(Math.max(1, list.filter((r) => r.col === 0).length)));
			this.items = [];
			this.list.replaceChildren(...list.flatMap((r, i) => {
				const li = document.createElement("li");
				li.setAttribute("role", "option");
				li.dataset["i"] = String(i);
				this.items.push(li);
				if (!r.head) return [li];
				const h = document.createElement("li");
				h.className = "part";
				h.setAttribute("role", "presentation");
				h.textContent = r.head;
				return [h, li];
			}));
		}
		list.forEach((r, i) => {
			const li = this.items[i];
			const armed = !!r.sure && this.menu.armed && i === this.menu.at;
			li.className = [
				r.go && "go",
				r.apart && "apart",
				armed && "sure"
			].filter(Boolean).join(" ");
			li.toggleAttribute("aria-disabled", !!r.off && !r.entry);
			put(li, armed ? `<b>${esc(r.label)}</b><small>もう一度押す</small>` : `<b>${esc(r.label)}</b>${valueHtml(r, i === this.menu.at && this.menu.typing ? this.menu.typing.caret : -1, start)}`);
		});
		return grown;
	}
	pen() {
		const { row, typing, at } = this.menu;
		const input = typing && row?.entry?.free && this.items[at]?.querySelector("input");
		if (!input) return void (this.composing = false);
		if (this.composing) return;
		const text = [...row.entry.at()];
		const fresh = document.activeElement !== input;
		if (input.value !== text.join("")) input.value = text.join("");
		if (fresh) input.focus({ preventScroll: true });
		if (!fresh && this.prompt().kind === "keys") return;
		const from = text.slice(0, typing.caret).join("").length;
		input.setSelectionRange(from, from + (text[typing.caret]?.length ?? 0));
	}
	hint(h, p) {
		const key = h.key ?? {
			move: p.move,
			all: `${p.move}${p.side}`,
			side: p.side,
			ok: p.ok,
			back: p.back
		}[h.on];
		return `<span data-on="${h.on}"><kbd>${esc(key)}</kbd>${h.text}</span>`;
	}
	reveal() {
		const { at } = this.menu;
		const li = this.items[at];
		if (!li) return;
		if (at === 0) this.list.scrollTop = 0;
		else li.scrollIntoView({ block: "nearest" });
		const { scrollTop, scrollHeight, clientHeight } = this.list;
		this.el.classList.toggle("above", scrollTop > 2);
		this.el.classList.toggle("below", scrollTop + clientHeight < scrollHeight - 2);
	}
	refit() {
		if (!this.menu.spec || this.menu.spec.kind === "title") return;
		fitPanel(this.panel, this.fleet);
		fit(this.el, this.list, .8);
		this.span();
		this.reveal();
	}
	span() {
		this.edge = this.menu.spec?.kind === "wide" ? this.el.offsetWidth * .96 : 0;
	}
	clear() {
		for (const e of [
			this.top,
			this.lead,
			this.body,
			this.help,
			this.panel,
			this.fleet
		]) put(e, "");
		this.list.replaceChildren();
		written.delete(this.list);
		this.items = [];
	}
};
// src/app/autopilot.ts
var HIDDEN_FOR_MS = 1e3;
var UNFOCUSED_FOR_MS = 3e3;
var IN_MENU_FOR_MS = 5e3;
var IDLE_FOR_MS = 15e3;
var Autopilot = class {
	touchedAt = /* @__PURE__ */ new Map();
	flownByCpu = /* @__PURE__ */ new Set();
	cpuLevels;
	attention;
	wasSteered = false;
	constructor(cpuLevels, attention) {
		this.cpuLevels = cpuLevels;
		this.attention = attention;
	}
	get isFlying() {
		return this.flownByCpu.size > 0;
	}
	get wasNeverSteered() {
		return this.isFlying && !this.wasSteered;
	}
	get takesOverAfter() {
		const { attention } = this;
		return attention.hidden() ? HIDDEN_FOR_MS : attention.inMenu() ? IN_MENU_FOR_MS : attention.focused() ? IDLE_FOR_MS : UNFOCUSED_FOR_MS;
	}
	read(slot, word) {
		const now = this.attention.now();
		if (word !== NEUTRAL) this.wasSteered = true;
		if (word !== NEUTRAL || !this.touchedAt.has(slot)) this.touchedAt.set(slot, now);
		if (now - this.touchedAt.get(slot) <= this.takesOverAfter) {
			this.flownByCpu.delete(slot);
			return word;
		}
		this.flownByCpu.add(slot);
		return CPU_PLAYS + this.cpuLevels[slot];
	}
};
// src/app/bench.ts
var Bench = class {
	renderer;
	stopwatch;
	frames;
	gaps = [];
	cpu = [];
	gpu = [];
	last = 0;
	seen = 0;
	constructor(renderer, stopwatch, frames) {
		this.renderer = renderer;
		this.stopwatch = stopwatch;
		this.frames = frames;
	}
	get progress() {
		return Math.min(1, this.seen / (this.frames + Math.min(120, this.frames)));
	}
	skip() {
		this.last = 0;
	}
	tick(m, now) {
		this.seen++;
		const warm = Math.min(120, this.frames);
		if (this.last && this.seen > warm) this.gaps.push(now - this.last);
		this.last = now;
		const t = performance.now();
		m.step(true);
		if (this.seen > warm) this.stopwatch.time(() => m.draw(1), (ms) => this.gpu.push(ms));
		else m.draw(1);
		this.cpu.push(performance.now() - t);
		return this.seen >= this.frames + warm || m.ended !== null;
	}
	report() {
		const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
		const worst = this.gaps.slice().sort((a, b) => b - a).slice(0, Math.max(1, Math.round(this.gaps.length / 100)));
		const meanFps = 1e3 / mean(this.gaps);
		const lowFps = 1e3 / mean(worst);
		const gpuMs = this.gpu.length ? mean(this.gpu) : null;
		const info = this.renderer.backend.device?.adapterInfo;
		const adapter = info ? [
			info.vendor,
			info.architecture,
			info.description
		].filter(Boolean).join(" ") : "不明";
		return {
			meanFps,
			lowFps,
			gpuMs,
			frames: this.gaps.length,
			adapter,
			steady: meanFps >= 58 && lowFps >= 50,
			rows: [
				["平均", `${meanFps.toFixed(1)} FPS`],
				["下位1%", `${lowFps.toFixed(1)} FPS`],
				["GPU", gpuMs === null ? "測れない" : `${gpuMs.toFixed(1)} MS`],
				["CPU", `${mean(this.cpu).toFixed(1)} MS`],
				["コマ数", String(this.gaps.length)]
			]
		};
	}
};
// src/app/desk.ts
var keyboard = () => navigator.keyboard;
async function enter() {
	const root = document.documentElement;
	const plain = { navigationUI: "hide" };
	try {
		await root.requestFullscreen({
			...plain,
			keyboardLock: "browser"
		});
	} catch {
		await root.requestFullscreen(plain);
	}
	await keyboard()?.lock?.(["Escape"]);
}
var desk = {
	get full() {
		return document.fullscreenElement !== null;
	},
	get canFull() {
		return document.fullscreenEnabled === true;
	},
	get page() {
		return location.href;
	},
	gesture: () => navigator.userActivation?.isActive ?? true,
	reload: () => location.reload(),
	fullscreen(on) {
		if (on) enter().catch(() => void 0);
		else {
			keyboard()?.unlock?.();
			document.exitFullscreen().catch(() => void 0);
		}
	},
	download(name, text) {
		const a = document.createElement("a");
		const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
		a.href = url;
		a.download = name;
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1e4);
	},
	pickFile(done) {
		const i = document.createElement("input");
		i.type = "file";
		i.accept = ".json,application/json";
		i.hidden = true;
		document.body.append(i);
		i.addEventListener("change", () => {
			i.files?.[0]?.text().then(done, () => done(""));
			i.remove();
		});
		i.addEventListener("cancel", () => i.remove());
		i.click();
	},
	async copy(text) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			const t = document.createElement("textarea");
			t.value = text;
			document.body.append(t);
			t.select();
			const ok = document.execCommand("copy");
			t.remove();
			return ok;
		}
	}
};
// src/app/fit.ts
var STEPS = [
	1,
	.85,
	.7,
	.6,
	.5
];
var LEAST$1 = STEPS.at(-1);
var WINDOW = {
	ms: 700,
	frames: 8
};
var REST$1 = 8;
var SMOOTH = 1e3 / 60;
var SLOW = 17.3;
var HEAVY$1 = 14;
var BUSY = .8;
var WORTH$1 = {
	paint: .35,
	pace: .5
};
var REACH$1 = 1.5;
var ROUNDING = 1.01;
var empty = () => ({
	frames: 0,
	gap: 0,
	work: 0,
	worst: {
		gap: 0,
		work: 0
	},
	paints: []
});
var middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? NaN;
var both = (a, b) => ({
	gap: (a.gap + b.gap) / 2,
	busy: (a.busy + b.busy) / 2,
	paint: Number.isNaN(a.paint) ? b.paint : (a.paint + b.paint) / 2
});
var slow = ({ gap }) => gap > SLOW;
var heavy = (p) => slow(p) && p.busy < BUSY && !(p.paint <= HEAVY$1);
function helped(from, to, ratio) {
	if (!slow(to)) return true;
	const share = (was, now, goal) => (was - now) / (was - goal);
	const pace = share(from.gap, to.gap, Math.max(SMOOTH, from.gap * ratio));
	const paint = share(from.paint, to.paint, from.paint * ratio);
	return pace > WORTH$1.pace && !(paint <= WORTH$1.paint);
}
var Fit = class {
	saved;
	at = 1;
	blind = true;
	timed = false;
	most;
	proven = false;
	full = 0;
	wait = REST$1;
	sum = empty();
	course = this.begin();
	constructor(saved) {
		this.saved = saved;
		this.most = saved > 0 ? saved * REACH$1 : 1e400;
	}
	get kept() {
		const most = this.proven ? this.most : this.saved;
		return Number.isFinite(most) ? Math.round(most) : 0;
	}
	scale(full) {
		this.full = full;
		return this.at = STEPS.find((s) => full * s * s <= this.most * ROUNDING) ?? LEAST$1;
	}
	forget() {
		this.proven = true;
		this.set(1e400);
		this.course = this.begin();
	}
	rest() {
		this.wait = REST$1;
		this.sum = empty();
	}
	paint(ms) {
		if (!this.wait) this.sum.paints.push(ms);
	}
	feed(gap, work) {
		if (gap <= 0 || this.wait-- > 0) return false;
		this.wait = 0;
		const { sum } = this;
		sum.frames++;
		sum.gap += gap;
		sum.work += work;
		if (gap > sum.worst.gap) sum.worst = {
			gap,
			work
		};
		const [ms, frames] = [sum.gap - sum.worst.gap, sum.frames - 1];
		if (ms < WINDOW.ms || frames < WINDOW.frames) return false;
		this.sum = empty();
		const { most } = this;
		this.course.next({
			gap: ms / frames,
			busy: (sum.work - sum.worst.work) / ms,
			paint: middle(sum.paints)
		});
		return this.most !== most;
	}
	set(most) {
		this.most = most;
		this.rest();
	}
	begin() {
		const course = this.steer();
		course.next();
		return course;
	}
	*steer() {
		for (;;) {
			const was = yield* this.lag();
			const { most, at, full } = this;
			const want = at * Math.sqrt(Number.isNaN(was.paint) ? SMOOTH / was.gap : HEAVY$1 / was.paint);
			const next = STEPS.find((s) => s < at && s <= want) ?? LEAST$1;
			const less = full * next * next;
			const ratio = (next / at) ** 2;
			this.set(less);
			let now = yield;
			if (!helped(was, now, ratio)) now = both(now, yield);
			if (helped(was, now, ratio)) continue;
			this.set(most);
			if (helped(both(yield, yield), now, ratio)) this.set(less);
			else return void (this.timed = false);
		}
	}
	*lag() {
		for (;;) {
			const one = yield;
			this.proven = true;
			this.timed = !this.blind && heavy(one) && this.at > LEAST$1;
			if (!heavy(one) || this.at === LEAST$1) continue;
			const two = yield;
			if (heavy(two)) return both(one, two);
			this.timed = false;
		}
	}
};
// src/app/logbook.ts
var NAME = "orvelka.log";
var SHELF = "matches";
var nameless = ({ names: _names, ...rest }) => rest;
var open = (past) => new Promise((ok, no) => {
	const asked = indexedDB.open(NAME, 1);
	asked.onupgradeneeded = () => {
		const shelf = asked.result.createObjectStore(SHELF, { keyPath: "at" });
		for (const r of past) shelf.put(nameless(r));
	};
	asked.onsuccess = () => {
		asked.result.onversionchange = () => asked.result.close();
		ok(asked.result);
	};
	asked.onerror = () => no(asked.error);
});
var Logbook = class {
	past;
	count = 0;
	blocked = false;
	book = null;
	constructor(past) {
		this.past = past;
		this.change(() => void 0);
	}
	async ask(mode, act) {
		const book = await (this.book ??= open(this.past));
		return new Promise((ok, no) => {
			const t = book.transaction(SHELF, mode);
			const got = act(t.objectStore(SHELF));
			t.commit();
			t.oncomplete = () => ok(got.result);
			t.onabort = () => no(t.error);
		});
	}
	async change(act) {
		try {
			this.count = await this.ask("readwrite", (shelf) => {
				act(shelf);
				return shelf.count();
			});
			this.blocked = false;
		} catch (e) {
			console.warn(e);
			this.book = null;
			this.blocked = true;
		}
	}
	write(e) {
		return this.change((shelf) => shelf.put(nameless(e)));
	}
	burn() {
		return this.change((shelf) => shelf.clear());
	}
	pages() {
		return this.ask("readonly", (shelf) => shelf.getAll());
	}
};
// src/net/bout.ts
var FRAME_MS = 1e3 / 60;
var PAGE_WAS_FROZEN_MS = 100;
var MOST_DECIDED_FRAMES_PER_BEAT = 240;
var MOST_PRESSED_FRAMES_PER_BEAT = 120;
var MOST_PREDICTED_FRAMES = 600;
var DECIDE_AHEAD_OF_HEAD_FRAMES = 30;
var NOT_FOLLOWING_HOST_CLOCK = 99;
var CLOCK_SOURCE_LOST_AFTER_MS = 1e3;
var CLOCK_SNAPS_WHEN_OFF_BY_MS = 60;
var CLOCK_EASES_PER_BEAT = {
	share: .1,
	atMostMs: .2
};
var UNDECIDED = -1;
var Bout = class {
	plan;
	me;
	ownSlots;
	timeline;
	startsAt;
	inputDelay = -1;
	repairs = 0;
	goneMembers = /* @__PURE__ */ new Set();
	heardMembers = /* @__PURE__ */ new Set();
	pressed = SEATS.map(() => new Track());
	arrivedInTime = SEATS.map(() => new Track());
	witnessedUntil = /* @__PURE__ */ new Map();
	decided = SEATS.map(() => new Track());
	decidedUntil = 0;
	hopsToHost;
	clockFrom = -1;
	clockHeardAt = Number.NEGATIVE_INFINITY;
	exchanges = /* @__PURE__ */ new Map();
	chooseInputDelay;
	repairedUntil = 0;
	ownInputsCountUntil = 0;
	lookedAt = Number.POSITIVE_INFINITY;
	blackout = {
		from: 0,
		until: 0
	};
	constructor(plan, me, isHost, startsAt, chooseInputDelay) {
		this.plan = plan;
		this.me = me;
		this.startsAt = startsAt;
		this.chooseInputDelay = chooseInputDelay;
		this.ownSlots = SEATS.filter((slot) => plan.setup.slots[slot] && plan.seats[slot] === me);
		this.hopsToHost = isHost ? 0 : NOT_FOLLOWING_HOST_CLOCK;
		this.timeline = new Timeline(plan.setup, (frame, slot) => this.inputAt(frame, slot));
	}
	get over() {
		return this.timeline.end !== null;
	}
	result() {
		const { winner, hash } = this.timeline.end;
		return {
			bout: this.plan.id,
			winner,
			hash
		};
	}
	frameAt(now) {
		return (now - this.startsAt) / FRAME_MS;
	}
	decidedUntilOf(no) {
		return this.exchanges.get(no)?.theirDecidedUntil ?? 0;
	}
	pressedUntil(slot) {
		const owner = this.plan.seats[slot] ?? null;
		return owner === null || owner === this.me ? Number.POSITIVE_INFINITY : this.pressed[slot].filledUntil(this.decidedUntil);
	}
	advance(now, to, read, jury) {
		if (to > this.timeline.headFrame && !this.over) for (const slot of this.ownSlots) this.press(slot, to, read(slot));
		this.witnessAndDecide(now, jury);
		const seesOnlyDecided = !this.ownSlots.length && !this.over;
		return this.timeline.advance(Math.min(to, this.decidedUntil + (seesOnlyDecided ? 0 : MOST_PREDICTED_FRAMES)), this.decidedUntil);
	}
	settle(now, jury) {
		this.witnessAndDecide(now, jury);
		if (!this.over) this.timeline.advance(this.decidedUntil, this.decidedUntil);
	}
	rewindTo(frame, isHost) {
		this.hopsToHost = isHost ? 0 : NOT_FOLLOWING_HOST_CLOCK;
		this.clockFrom = -1;
		this.exchanges.clear();
		const from = Math.min(frame, this.decidedUntil);
		for (const decided of this.decided) decided.clearFrom(from);
		if (from === this.decidedUntil) return;
		this.decidedUntil = from;
		this.timeline.rewindTo(from);
	}
	countOwnInputs(now) {
		this.ownInputsCountUntil = this.frameAt(now);
	}
	hearNothingSince(since, now) {
		this.blackout = {
			from: since,
			until: now + PAGE_WAS_FROZEN_MS
		};
	}
	press(slot, to, word) {
		const pressed = this.pressed[slot];
		if (this.inputDelay < 0) this.inputDelay = this.chooseInputDelay();
		if (!pressed.end) for (let f = 0; f < this.inputDelay; f++) pressed.put(f, NEUTRAL);
		const skippedFrom = Math.max(pressed.end, this.decidedUntil);
		const newestFrom = Math.max(skippedFrom, to - 1);
		const lastWord = Math.max(pressed.at(skippedFrom - 1), NEUTRAL);
		for (let f = skippedFrom; f < newestFrom; f++) pressed.put(f, f - skippedFrom < 10 ? lastWord : NEUTRAL);
		for (let f = newestFrom; f < to + this.inputDelay; f++) pressed.put(f, word);
	}
	inputAt(frame, slot) {
		if (!this.plan.setup.slots[slot]) return NEUTRAL;
		if (this.plan.seats[slot] === null) return this.cpuWord(slot);
		if (frame < this.decidedUntil) return this.decided[slot].at(frame);
		const word = this.pressed[slot].at(frame);
		return word >= 0 && this.willCount(frame, slot) ? word : this.predict(frame, slot);
	}
	cpuWord(slot) {
		return CPU_PLAYS + this.plan.cpuLevels[slot];
	}
	willCount(frame, slot) {
		return this.plan.seats[slot] === this.me || this.arrivedInTime[slot].at(frame) === 1;
	}
	predict(frame, slot) {
		const pressed = this.pressed[slot];
		const decided = this.decided[slot];
		const counts = (f) => pressed.at(f) >= 0 && (f < this.decidedUntil ? decided.at(f) === pressed.at(f) : this.willCount(f, slot));
		const searchFrom = Math.max(0, frame - 90);
		let last = frame - 1;
		while (last >= searchFrom && !counts(last)) last--;
		const found = last >= searchFrom;
		const word = found ? pressed.at(last) : NEUTRAL;
		if (word >= 1048576) return word;
		const missing = found ? frame - last : frame + 1;
		if (missing > 90) return this.cpuWord(slot);
		if (missing <= 10) return word;
		return this.goneMembers.has(this.plan.seats[slot]) ? this.cpuWord(slot) : NEUTRAL;
	}
	witnessAndDecide(now, jury) {
		const present = this.presentFrame(now);
		this.witness(present);
		if (jury && !this.over) this.decide(present, jury);
	}
	presentFrame(now) {
		if (now - this.lookedAt > PAGE_WAS_FROZEN_MS) this.hearNothingSince(this.lookedAt, now);
		this.lookedAt = now;
		return this.frameAt(now < this.blackout.until ? this.blackout.from : now);
	}
	witness(present) {
		const witnessed = this.witnessedUntilBy(this.me);
		for (const slot of SEATS) {
			const owner = this.plan.seats[slot];
			if (owner === this.me) continue;
			const waitFrames = [...this.heardMembers].some((no) => no !== owner) ? 15 : 90;
			const tooLateBefore = Math.max(0, Math.floor(present - waitFrames) + 1);
			const arrivedUntil = this.pressed[slot].filledUntil(this.decidedUntil);
			for (let f = Math.max(witnessed[slot], tooLateBefore); f < arrivedUntil; f++) this.arrivedInTime[slot].put(f, 1);
			witnessed[slot] = Math.max(witnessed[slot], arrivedUntil, tooLateBefore);
		}
		this.witnessedUntil.set(this.me, witnessed);
	}
	witnessedUntilBy(no) {
		return this.witnessedUntil.get(no) ?? SEATS.map(() => 0);
	}
	decide(present, jury) {
		const until = this.timeline.headFrame + DECIDE_AHEAD_OF_HEAD_FRAMES;
		while (this.decidedUntil < until) {
			const words = SEATS.map((slot) => this.decideInput(this.decidedUntil, slot, present, jury));
			if (words.includes(UNDECIDED)) return;
			words.forEach((word, slot) => this.decided[slot].put(this.decidedUntil, word));
			this.decidedUntil++;
		}
	}
	decideInput(frame, slot, present, jury) {
		const owner = this.plan.seats[slot];
		if (owner === null || !this.plan.setup.slots[slot]) return this.inputAt(frame, slot);
		const word = this.pressed[slot].at(frame);
		const inTime = this.arrivedInTime[slot].at(frame) === 1;
		const needsNoWitness = jury.hostIsAlone || owner === this.me && frame < this.ownInputsCountUntil;
		if (word >= 0 && (inTime || needsNoWitness)) return word;
		if (frame >= present) return UNDECIDED;
		if (this.goneMembers.has(owner)) return this.predict(frame, slot);
		const age = present - frame;
		if (jury.hostIsAlone && age <= 15 || inTime && age < 90) return UNDECIDED;
		return [...jury.witnesses].every((no) => no === owner || this.witnessedUntilBy(no)[slot] > frame) ? this.predict(frame, slot) : UNDECIDED;
	}
	write(w, to) {
		const exchange = this.exchanges.get(to) ?? {
			theirDecidedUntil: 0,
			theirPressedUntil: SEATS.map(() => 0),
			sentDecidedUntil: 0,
			resendNewestPressed: false
		};
		this.exchanges.set(to, exchange);
		w.hash(this.plan.id);
		w.time(this.startsAt);
		w.byte(this.hopsToHost);
		w.count(this.decidedUntil);
		for (const pressed of this.pressed) w.count(pressed.filledUntil(this.decidedUntil));
		this.writeWitnessed(w, Math.max(exchange.theirDecidedUntil, this.decidedUntil));
		const [hashedFrame, hash] = this.timeline.lastHash;
		w.count(hashedFrame);
		w.hash(hash);
		this.writeDecided(w, exchange);
		this.writePressed(w, exchange, to);
	}
	read(r, from, sameReign, clockOffset, now) {
		const theirStart = r.time() - clockOffset;
		const theirHops = r.byte();
		const theirDecidedUntil = r.count();
		const theirPressedUntil = SEATS.map(() => r.count());
		this.readWitnessed(r, from);
		const hashedFrame = r.count();
		const theirHash = r.hash();
		const { sentDecidedUntil = 0, resendNewestPressed = false } = this.exchanges.get(from) ?? {};
		this.exchanges.set(from, {
			theirDecidedUntil: sameReign ? theirDecidedUntil : 0,
			theirPressedUntil,
			sentDecidedUntil,
			resendNewestPressed
		});
		this.readDecided(r, sameReign);
		if (sameReign) {
			if (this.hopsToHost) this.followClock(theirStart, theirHops, from, now);
			if (theirHops < this.hopsToHost || !this.hopsToHost) this.repairIfDifferent(hashedFrame, theirHash);
		}
		this.readPressed(r);
		this.witness(this.presentFrame(now));
	}
	writeWitnessed(w, from) {
		const witnessed = this.witnessedUntilBy(this.me);
		w.count(from);
		for (const slot of SEATS) {
			const known = this.plan.seats[slot] === this.me ? Math.max(...[...this.witnessedUntil.values()].map((by) => by[slot])) : witnessed[slot];
			const until = Math.max(from, Math.min(known, from + MOST_DECIDED_FRAMES_PER_BEAT));
			w.count(until);
			w.runs(from, until, (f) => Math.max(0, this.arrivedInTime[slot].at(f)));
		}
	}
	readWitnessed(r, by) {
		const from = r.count();
		const witnessed = this.witnessedUntilBy(by);
		for (const slot of SEATS) {
			const until = r.count();
			r.runs(from, until, (f, inTime) => inTime && this.arrivedInTime[slot].put(f, 1));
			witnessed[slot] = Math.max(witnessed[slot], until);
		}
		this.witnessedUntil.set(by, witnessed);
	}
	writeDecided(w, exchange) {
		const { theirDecidedUntil, sentDecidedUntil } = exchange;
		const farBehind = this.decidedUntil - theirDecidedUntil > MOST_DECIDED_FRAMES_PER_BEAT;
		const nextPart = sentDecidedUntil >= this.decidedUntil ? 0 : sentDecidedUntil;
		const from = farBehind ? Math.max(theirDecidedUntil, nextPart) : Math.min(theirDecidedUntil, this.decidedUntil);
		const until = Math.min(this.decidedUntil, from + MOST_DECIDED_FRAMES_PER_BEAT);
		exchange.sentDecidedUntil = until;
		w.count(from);
		w.count(until);
		for (const decided of this.decided) w.runs(from, until, (f) => decided.at(f));
	}
	readDecided(r, sameReign) {
		const from = r.count();
		const until = r.count();
		for (const decided of this.decided) r.runs(from, until, (f, word) => sameReign && f >= this.decidedUntil && decided.put(f, word));
		if (sameReign) this.decidedUntil = Math.min(...this.decided.map((decided) => decided.filledUntil(this.decidedUntil)));
	}
	writePressed(w, exchange, to) {
		exchange.resendNewestPressed = !exchange.resendNewestPressed;
		const oldestUseful = this.decidedUntil - 30;
		for (const slot of SEATS) {
			const pressed = this.pressed[slot];
			const theyLackFrom = this.plan.seats[slot] === to ? pressed.end : pressed.nextFilled(Math.max(exchange.theirPressedUntil[slot], oldestUseful));
			const from = exchange.resendNewestPressed ? pressed.nextFilled(Math.max(theyLackFrom, pressed.end - MOST_PRESSED_FRAMES_PER_BEAT)) : theyLackFrom;
			const until = Math.min(pressed.filledUntil(from), from + MOST_PRESSED_FRAMES_PER_BEAT);
			w.count(from);
			w.count(until);
			w.runs(from, until, (f) => pressed.at(f));
		}
	}
	readPressed(r) {
		for (const pressed of this.pressed) {
			const from = r.count();
			const until = r.count();
			r.runs(from, until, (f, word) => pressed.at(f) < 0 && pressed.put(f, word));
		}
	}
	repairIfDifferent(frame, theirHash) {
		const own = this.timeline.hashes.get(frame);
		if (own === void 0 || own === theirHash || frame <= this.repairedUntil) return;
		this.repairs++;
		this.repairedUntil = this.timeline.settledFrame;
		if (this.hopsToHost) this.rewindTo(0, false);
		else this.timeline.recomputeSettled();
	}
	followClock(theirStart, theirHops, from, now) {
		if (Number.isNaN(theirStart)) return;
		const isCloserToHost = theirHops + 1 < this.hopsToHost;
		const sourceIsLost = now - this.clockHeardAt > CLOCK_SOURCE_LOST_AFTER_MS;
		if (from !== this.clockFrom && !isCloserToHost && !sourceIsLost) return;
		this.clockFrom = from;
		this.clockHeardAt = now;
		this.hopsToHost = theirHops + 1;
		const offBy = theirStart - this.startsAt;
		const { share, atMostMs } = CLOCK_EASES_PER_BEAT;
		this.startsAt += Math.abs(offBy) > CLOCK_SNAPS_WHEN_OFF_BY_MS ? offBy : Math.max(-atMostMs, Math.min(atMostMs, offBy * share));
	}
};
// src/net/shown.ts
var JUMPED_FRAMES = 8;
var SAME_EVENT_WITHIN_FRAMES = 12;
var WAIT_FOR_INPUT_AT_MOST_FRAMES = 12;
var TOO_LATE_TO_SHOW_FRAMES = 20;
var SHOWN_EVENTS_KEPT_FRAMES = 120;
var TOO_FAR_TO_GLIDE = 30;
var GLIDE_SHARE = .18;
var GLIDE_AT_MOST = 2;
var YAW_TOO_SMALL_TO_SEE = .01;
var WAITS_FOR = {
	kill: "settled",
	spawn: "settled",
	over: "settled",
	jump: "input",
	land: "input",
	charge: "input",
	mode: "input",
	swing: "input",
	cancel: "input",
	wake: "input",
	empty: "input",
	call: "input",
	morph: "input",
	skip: "input",
	ukemi: "input",
	load: "input",
	shoot: "nothing",
	seek: "nothing",
	hit: "nothing",
	guard: "nothing",
	deflect: "nothing",
	blast: "nothing",
	wall: "nothing",
	step: "nothing",
	dash: "nothing",
	clash: "nothing",
	down: "nothing",
	forced: "nothing",
	burst: "nothing",
	burstEnd: "nothing",
	search: "nothing",
	counter: "nothing",
	tow: "nothing",
	order: "nothing",
	cut: "nothing",
	super: "nothing",
	fizzle: "nothing",
	leave: "nothing",
	recall: "nothing"
};
var identityOf = (e) => `${e.t} ${e.a} ${e.b} ${e.s}`;
var withFramesUntilItLands = (e, framesLate) => e.t === "swing" ? {
	...e,
	v: Math.max(0, e.v - framesLate)
} : e;
var distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
var offsetFrom = (truth, shown) => ({
	x: shown.x - truth.x,
	y: shown.y - truth.y,
	z: shown.z - truth.z,
	yaw: wrap(shown.yaw - truth.yaw)
});
function shrink({ x, y, z, yaw }) {
	const distance = Math.hypot(x, y, z);
	const rest = Math.max(0, distance - Math.min(GLIDE_AT_MOST, distance * GLIDE_SHARE + .01));
	const k = distance > TOO_FAR_TO_GLIDE || distance < 1e-6 ? 0 : rest / distance;
	const restYaw = Math.abs(yaw) < YAW_TOO_SMALL_TO_SEE ? 0 : yaw * .8200000000000001;
	return k || restYaw ? {
		x: x * k,
		y: y * k,
		z: z * k,
		yaw: restYaw
	} : null;
}
var ShownWorld = class {
	world;
	shownEvents = [];
	heldBackFrom = Number.POSITIVE_INFINITY;
	stoppedFrom = Number.NEGATIVE_INFINITY;
	constructor(setup) {
		this.world = createWorld(setup);
	}
	advanceTo(timeline, to, pressedUntil) {
		const at = this.world.frame;
		const jumped = to - at > JUMPED_FRAMES || to < at;
		const { settledWorld } = timeline;
		const next = cloneWorld(timeline.worldAt(to) ?? settledWorld);
		const truth = jumped ? void 0 : timeline.worldAt(at);
		const staysStopped = this.world.halt > 0 && (next.halt === 0 || next.haltBy === this.world.haltBy);
		if (next.halt > 0) this.stoppedFrom = next.frame + next.halt - SYSTEM.ex.halt;
		const revealed = staysStopped ? this.world : settledWorld;
		let hidesDeath = false;
		next.fighters = next.fighters.map((f) => {
			const shown = bySlot(this.world, f.slot);
			const { deaths, st } = bySlot(revealed, f.slot);
			const diesUnrevealed = f.st === ST.dead && shown.st !== ST.dead && deaths < f.deaths;
			const returnsUnrevealed = f.st !== ST.dead && shown.st === ST.dead && st === ST.dead;
			if (diesUnrevealed && !jumped) {
				hidesDeath = true;
				return {
					...shown,
					hp: 0
				};
			}
			if (returnsUnrevealed && !jumped) return { ...shown };
			if (truth) this.glide(next, f, shown, bySlot(truth, f.slot));
			return f;
		});
		if (hidesDeath) next.gauge = [revealed.gauge[0], revealed.gauge[1]];
		if (!settledWorld.over) Object.assign(next, {
			over: 0,
			winner: -1
		});
		next.events = this.eventsToShow(timeline, next.frame, pressedUntil, jumped, staysStopped);
		Object.assign(this.world, next);
	}
	glide(w, f, shown, truth) {
		const isOtherBody = f.st === ST.dead || shown.st === ST.dead || f.deaths !== shown.deaths;
		const offset = offsetFrom(truth, shown);
		const rest = shrink(offset);
		if (isOtherBody || !rest) return;
		const groundAboveFeet = () => groundAt(w.stage, f.x, f.z, f.y) - f.y;
		const isOnFoot = groundAboveFeet() > -.05;
		f.x += rest.x;
		f.y += rest.y;
		f.z += rest.z;
		f.yaw = wrap(f.yaw + rest.yaw);
		const lift = groundAboveFeet();
		const isInAir = lift < (isOnFoot ? -.5 : 0);
		const isInsideWall = lift > SYSTEM.body.stepUp;
		const liftAtMost = GLIDE_AT_MOST - distanceBetween(offset, rest);
		if (!isInAir && !isInsideWall) f.y += clamp(lift, -liftAtMost, liftAtMost);
	}
	framesMovedBetween(from, to) {
		const stopped = Math.min(to, this.stoppedFrom + SYSTEM.ex.halt) - Math.max(from, this.stoppedFrom);
		return to - from - Math.max(0, stopped);
	}
	eventsToShow(timeline, to, pressedUntil, jumped, staysStopped) {
		const redoneFrom = timeline.takeRedoneFrom();
		const from = jumped ? to - 1 : Math.min(redoneFrom, this.heldBackFrom);
		if (jumped) this.shownEvents = [];
		this.heldBackFrom = Number.POSITIVE_INFINITY;
		const unmatched = new Set(this.shownEvents.filter((s) => s.withdrawn || s.frame >= from));
		const takeMatch = (key, withinFrames, frame) => {
			for (const s of unmatched) if (s.key === key && Math.abs(s.frame - frame) <= withinFrames) {
				unmatched.delete(s);
				return Object.assign(s, {
					frame,
					withdrawn: false
				});
			}
		};
		const notShown = [];
		for (let frame = from; frame < to; frame++) for (const e of timeline.eventsAt(frame)) {
			const key = identityOf(e);
			if (!takeMatch(key, 0, frame)) notShown.push({
				e,
				key,
				frame
			});
		}
		for (const s of unmatched) s.withdrawn = true;
		const out = [];
		for (const { e, key, frame } of notShown) {
			if (takeMatch(key, SAME_EVENT_WITHIN_FRAMES, frame)) continue;
			const waitsFor = WAITS_FOR[e.t];
			const isUnsettled = waitsFor === "settled" && frame >= timeline.settledFrame;
			const mayBeTakenBack = waitsFor === "input" && to - frame < WAIT_FOR_INPUT_AT_MOST_FRAMES && pressedUntil(e.a) <= frame;
			const isFromBeforeTheStop = staysStopped && frame < this.stoppedFrom;
			if (isUnsettled || mayBeTakenBack || isFromBeforeTheStop) {
				this.heldBackFrom = Math.min(this.heldBackFrom, frame);
				continue;
			}
			this.shownEvents.push({
				key,
				frame,
				withdrawn: false
			});
			if (waitsFor === "settled" || this.framesMovedBetween(frame, to) <= TOO_LATE_TO_SHOW_FRAMES) out.push(withFramesUntilItLands(e, this.framesMovedBetween(frame + 1, to)));
		}
		this.shownEvents = this.shownEvents.filter((s) => s.frame > to - SHOWN_EVENTS_KEPT_FRAMES);
		return out;
	}
};
// src/net/playback.ts
var SIXTY_HZ_WITHIN_MS = .9;
var MOST_FRAMES_SHOWN_AT_ONCE = 5;
var SPECTATOR_MARGIN_FRAMES = 4;
var SPECTATOR_MARGIN_AT_MOST_FRAMES = 24;
var SPECTATOR_CATCHES_UP_FRAMES_PER_DRAW = .02;
var OVERTURNED_AFTER_MS = 2e3;
function framesDue(shown, present, refresh) {
	const behind = Math.max(0, Math.floor(present) + 1 - shown);
	if (!(Math.abs(refresh - 16.666666666666668) <= SIXTY_HZ_WITHIN_MS)) return {
		steps: behind,
		alpha: refresh > 16.666666666666668 ? 1 : present - Math.floor(present)
	};
	const lead = shown + 1 - present;
	if (lead > 1.25) return {
		steps: 0,
		alpha: 1
	};
	if (lead < -.25) return {
		steps: behind,
		alpha: 1
	};
	return {
		steps: 1,
		alpha: 1
	};
}
var Playback = class {
	plan;
	seats;
	shown;
	room;
	readInput;
	spectatorLag = SPECTATOR_MARGIN_FRAMES;
	shownResult = null;
	doubtedAt = 0;
	constructor(room, plan, readInput) {
		this.room = room;
		this.plan = plan;
		this.readInput = readInput;
		this.seats = plan.seats.flatMap((no, slot) => no === room.no && plan.setup.slots[slot] ? [slot] : []);
		this.shown = new ShownWorld(plan.setup);
	}
	get world() {
		return this.shown.world;
	}
	get bout() {
		return this.room.bout?.plan.id === this.plan.id ? this.room.bout : null;
	}
	get over() {
		return this.world.over > 0;
	}
	frameAt(now) {
		return this.bout?.frameAt(now) ?? Number.NEGATIVE_INFINITY;
	}
	due(now, refresh) {
		const { bout, world } = this;
		if (!bout) return {
			steps: 0,
			alpha: 1
		};
		const present = bout.frameAt(now);
		const wasRewound = world.frame > bout.decidedUntil && !bout.over;
		if (this.seats.length || wasRewound) return framesDue(world.frame, present, refresh);
		this.adjustSpectatorLag(bout, present);
		return framesDue(world.frame, present - this.spectatorLag, refresh);
	}
	adjustSpectatorLag(bout, present) {
		const missing = Math.floor(present - this.spectatorLag) + 1 - bout.decidedUntil;
		if (bout.over) this.spectatorLag = Math.min(this.spectatorLag, SPECTATOR_MARGIN_AT_MOST_FRAMES);
		else if (missing > 0) this.spectatorLag += missing;
		else if (missing < -24) this.spectatorLag += missing + SPECTATOR_MARGIN_FRAMES;
		else if (missing < -4) this.spectatorLag = Math.max(0, this.spectatorLag - SPECTATOR_CATCHES_UP_FRAMES_PER_DRAW);
	}
	advance(steps, frameShown) {
		const { bout, world } = this;
		if (!bout) return;
		const { timeline } = bout;
		const until = world.frame + steps;
		for (let frame = Math.max(world.frame, until - MOST_FRAMES_SHOWN_AT_ONCE) + 1; frame <= until; frame++) {
			timeline.shownFrame = world.frame;
			this.room.advanceBout(frame, this.readInput);
			if (timeline.headFrame <= world.frame && !bout.over) return;
			this.shown.advanceTo(timeline, Math.min(frame, timeline.headFrame), (slot) => bout.pressedUntil(slot));
			if (this.over) this.shownResult ??= bout.result();
			frameShown();
		}
	}
	resultOverturned(now) {
		const { bout, shownResult } = this;
		if (!shownResult || !bout) return false;
		this.room.settleBout();
		if (bout.over) return bout.result().hash !== shownResult.hash;
		this.doubtedAt ||= now;
		return this.room.boutIsRunning && bout.frameAt(now) - bout.decidedUntil < 90 && now - this.doubtedAt > OVERTURNED_AFTER_MS;
	}
};
// src/view/debug.ts
var MAX = 9e3;
var HitBoxes = class {
	pos = new Float32Array(MAX * 3);
	col = new Float32Array(MAX * 3);
	n = 0;
	g = new BufferGeometry();
	mesh;
	constructor(scene) {
		for (const [name, a] of [["position", this.pos], ["aTint", this.col]]) {
			const b = new BufferAttribute(a, 3);
			b.setUsage(DynamicDrawUsage);
			this.g.setAttribute(name, b);
		}
		const m = new LineBasicNodeMaterial({
			depthTest: false,
			transparent: true,
			fog: false
		});
		m.colorNode = attribute("aTint", "vec3");
		m.mrtNode = mrt({ normal: vec4(0, 0, 0, 0) });
		this.mesh = new LineSegments(this.g, m);
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 20;
		scene.add(this.mesh);
	}
	line(a, b, c) {
		if (this.n + 2 > MAX) return;
		for (const p of [a, b]) {
			this.pos.set(p, this.n * 3);
			this.col.set(c, this.n * 3);
			this.n++;
		}
	}
	ring(x, y, z, r, c, from = 0, to = Math.PI * 2, n = 24) {
		for (let i = 0; i < n; i++) {
			const a = from + (to - from) * i / n;
			const b = from + (to - from) * (i + 1) / n;
			this.line([
				x + Math.sin(a) * r,
				y,
				z + Math.cos(a) * r
			], [
				x + Math.sin(b) * r,
				y,
				z + Math.cos(b) * r
			], c);
		}
	}
	update(w, on) {
		this.mesh.visible = on;
		if (!on) return;
		this.n = 0;
		const { radius, height } = SYSTEM.body;
		for (const f of w.fighters) {
			if (!alive(f)) continue;
			const c = f.inv > 0 || f.yellow > 0 ? [
				1,
				.8,
				.1
			] : f.st === ST.land ? [
				1,
				.2,
				.1
			] : [
				.2,
				1,
				.7
			];
			for (const y of [
				0,
				height / 2,
				height
			]) this.ring(f.x, f.y + y, f.z, radius, c);
			for (let i = 0; i < 6; i++) {
				const a = i / 6 * Math.PI * 2;
				this.line([
					f.x + Math.sin(a) * radius,
					f.y,
					f.z + Math.cos(a) * radius
				], [
					f.x + Math.sin(a) * radius,
					f.y + height,
					f.z + Math.cos(a) * radius
				], c);
			}
			const s = stageOf(f) ?? (f.act ? HEAVY$2[f.act.id] : void 0);
			if (s) {
				const k = f.af >= s.start && f.af < s.start + s.active ? [
					1,
					.05,
					.1
				] : [
					.5,
					.3,
					.5
				];
				for (const y of [4, 11]) this.ring(f.x, f.y + y, f.z, s.reach, k, f.yaw - s.arc, f.yaw + s.arc);
				for (const e of [-1, 1]) this.line([
					f.x,
					f.y + 11,
					f.z
				], [
					f.x + Math.sin(f.yaw + s.arc * e) * s.reach,
					f.y + 11,
					f.z + Math.cos(f.yaw + s.arc * e) * s.reach
				], k);
			}
		}
		for (const s of w.shots) {
			const c = s.track ? [
				1,
				.1,
				.1
			] : [
				.75,
				.75,
				.75
			];
			const r = s.spec.radius;
			if (s.spec.kind === "laser") {
				const e = [
					s.x + s.vx * s.length,
					s.y + s.vy * s.length,
					s.z + s.vz * s.length
				];
				for (const [ox, oy] of [
					[r, 0],
					[-r, 0],
					[0, r],
					[0, -r]
				]) this.line([
					s.x + ox,
					s.y + oy,
					s.z
				], [
					e[0] + ox,
					e[1] + oy,
					e[2]
				], c);
				continue;
			}
			if (s.spec.kind === "wall") continue;
			this.ring(s.x, s.y, s.z, r, c, 0, Math.PI * 2, 14);
			this.line([
				s.x,
				s.y - r,
				s.z
			], [
				s.x,
				s.y + r,
				s.z
			], c);
			this.line([
				s.x,
				s.y,
				s.z
			], [
				s.x + s.vx * 5,
				s.y + s.vy * 5,
				s.z + s.vz * 5
			], c);
		}
		this.g.attributes["position"].needsUpdate = true;
		this.g.attributes["aTint"].needsUpdate = true;
		this.g.setDrawRange(0, this.n);
	}
};
// src/app/director.ts
var AHEAD = 300;
var UNIT = 10;
var LEAST = 18;
var SETTLE$1 = 6;
var CUT = 6;
var [LEAD$1, TAIL] = [2, 4];
var GRIEF = 4;
var NEAR = 70;
var WORTH = {
	hit: 2,
	damage: .05,
	hurt: .2,
	kill: 24,
	burst: 6,
	near: .12,
	duel: .05,
	gone: -2
};
var unitOf = (w) => Math.floor(w.frame / UNIT);
var Director = class {
	slot;
	words;
	far;
	worth = /* @__PURE__ */ new Map();
	gone = /* @__PURE__ */ new Map();
	held = 0;
	unit;
	constructor(slot, now, words) {
		this.slot = slot;
		this.words = words;
		this.far = cloneWorld(now);
		this.unit = unitOf(now);
		for (const f of now.fighters) this.worth.set(f.slot, []);
		this.scout(now);
	}
	scout(now) {
		const { far } = this;
		while (far.frame < now.frame + AHEAD && !far.over) {
			stepWorld(far, this.words(far));
			this.read(far);
		}
	}
	sit(slot) {
		this.slot = slot;
		this.held = 0;
	}
	follow(w) {
		const u = unitOf(w);
		if (w.over) this.crown(w);
		else if (u !== this.unit) {
			this.unit = u;
			this.held++;
			const next = this.plan(u);
			if (next !== this.slot) this.sit(next);
		}
		return this.slot;
	}
	crown(w) {
		const won = w.fighters.filter((f) => f.team === w.winner);
		if (!won.length || won.some((f) => f.slot === this.slot)) return;
		const last = w.events.find((e) => e.t === "kill")?.b;
		this.sit((won.find((f) => f.slot === last) ?? won.find(alive) ?? won[0]).slot);
	}
	read(w) {
		const u = unitOf(w);
		const add = (slot, v, from = u, to = u) => {
			const list = this.worth.get(slot);
			for (let k = Math.max(0, from); list && k <= to; k++) list[k] = (list[k] ?? 0) + v / (to - from + 1);
		};
		const show = (slot, v) => add(slot, v, u - LEAD$1, u + TAIL);
		for (const e of w.events) if (e.t === "hit") {
			const v = WORTH.hit + e.v * WORTH.damage;
			show(e.b, v);
			show(e.a, v * WORTH.hurt);
		} else if (e.t === "kill") show(e.b, WORTH.kill);
		else if (e.t === "burst") show(e.a, WORTH.burst);
		if (w.frame % UNIT) return;
		for (const f of w.fighters) {
			const out = f.st === ST.dead ? (this.gone.get(f.slot) ?? 0) + 1 : 0;
			this.gone.set(f.slot, out);
			const foe = bySlot(w, f.target);
			if (out) add(f.slot, out > GRIEF ? WORTH.gone : 0);
			else if (foe && alive(foe) && !isReacting(f)) add(f.slot, (Math.hypot(foe.x - f.x, foe.z - f.z) < NEAR ? WORTH.near : 0) + (foe.target === f.slot ? WORTH.duel : 0));
		}
	}
	plan(from) {
		const seats = [...this.worth.keys()];
		const at = (slot, u) => this.worth.get(slot)[u] ?? 0;
		let paths = [{
			slot: this.slot,
			held: Math.min(this.held, LEAST),
			sum: 0,
			first: this.slot
		}];
		for (let u = from; u <= unitOf(this.far) + TAIL; u++) {
			const next = /* @__PURE__ */ new Map();
			for (const p of paths) {
				const free = p.held >= LEAST || at(p.slot, u) < 0;
				for (const slot of seats) {
					const cut = slot !== p.slot;
					if (cut && !free) continue;
					const held = cut ? 1 : Math.min(LEAST, p.held + 1);
					const v = at(slot, u);
					const sum = p.sum + (v > 0 ? v * Math.min(1, held / SETTLE$1) : v) - (cut ? CUT : 0);
					const id = slot * 100 + held;
					if (sum > (next.get(id)?.sum ?? Number.NEGATIVE_INFINITY)) next.set(id, {
						slot,
						held,
						sum,
						first: u === from ? slot : p.first
					});
				}
			}
			paths = [...next.values()];
		}
		return paths.reduce((a, b) => b.sum > a.sum ? b : a).first;
	}
};
// src/app/drill.ts
var pad$1 = (x, y, btn = 0) => packPad({
	x,
	y,
	btn
});
var good = (note = "") => ({
	ok: true,
	note
});
var bad = (note) => ({
	ok: false,
	note
});
var mine = (w, t, slot = 0) => w.events.find((e) => e.t === t && e.a === slot);
var landed = (w, by = 0) => w.events.find((e) => e.t === "hit" && e.b === by);
var blade = (w) => /^halyard\.([a-z]+)$/.exec(landed(w)?.s.split("|")[0] ?? "")?.[1] ?? "";
var stray = (w, me) => {
	const by = blade(w);
	if (by === "f" || by === "b" || by === "d") return bad("最初はレバーを入れずに押す");
	return (by === "n" || by === "s") && me.mStage === meleeBy(0, by).stages.length - 1 ? bad("最後の段より前に押す") : null;
};
var idle = () => NEUTRAL;
var hop = (d) => {
	const k = d.clock % 300;
	const x = d.clock % 600 < 300 ? 1 : -1;
	return k < 40 || k > 189 ? NEUTRAL : k < 44 ? pad$1(x, 0, BTN.jump) : k < 84 || k > 87 ? pad$1(0, 0, BTN.jump) : NEUTRAL;
};
var shoot = (every, btn = BTN.shot) => (d) => pad$1(0, 0, d.clock % every === 40 ? btn : 0);
var cpu = (level) => (d, w, f) => (d.minds[f.slot] ??= new Cpu(f.slot, level, 11 + f.slot)).think(w);
function folded(text, wide, room) {
	if (wide(text) <= room) return [text];
	const long = (lines) => Math.max(...lines.map(wide));
	const ways = Array.from(text.matchAll(/、/g), ({ index }) => [text.slice(0, index + 1), text.slice(index + 1).trim()]);
	return ways.length ? ways.reduce((a, b) => long(b) <= long(a) ? b : a) : [text];
}
var QUICK = 45;
var LYING = 20;
var HOP = 130;
var HERE = [50, 150];
var ahead = (far, side = 0) => [HERE[0] + side, HERE[1] + far];
var FAR = ahead(84);
var flight = (machine) => ({
	id: "morph",
	reseat: true,
	name: "変形して撃つ",
	why: "撃ちながら長く飛べる",
	need: 3,
	slots: [
		machine,
		null,
		1,
		null
	],
	at: [
		HERE,
		null,
		FAR,
		null
	],
	hands: [
		null,
		null,
		idle,
		null
	],
	goal: (k) => `${k("jump")} を押したまま、レバーを同じ向きへ2回で変形し、飛びながら ${k("shot")} を当てる`,
	judge: (d, w, me) => {
		if (mine(w, "morph")?.v === 1) d.memo.fly = 1;
		if (me.st === ST.morph) d.memo.on = w.frame;
		if (!d.memo.fly) return null;
		const hit = CARDS.get(landed(w)?.s.split("|")[0] ?? "")?.fly;
		if (!hit && w.frame - d.memo.on < 50) return null;
		d.memo.fly = 0;
		return hit ? good("命中") : bad("当てる前に解けた。前へ2回で敵に向き直る");
	}
});
var DRILLS = [
	{
		id: "dash",
		name: "ブーストダッシュ",
		why: "ほとんどの行動を中断できる",
		need: 4,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `レバーを入れたまま ${k("jump")} を2回`,
		judge: (_d, w) => mine(w, "dash") ? good() : null
	},
	{
		id: "land",
		name: "早めに降りる",
		why: "ブーストを使うほど、着地の硬直が伸びる",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: () => "跳ぶかダッシュした後、ブーストを半分以上残して着地",
		judge: (d, _w, me) => {
			if (me.st !== ST.land || d.was.st === ST.land) return null;
			const left = d.was.boost / SYSTEM.boostMax;
			if (d.was.st === ST.ground || left > .97) return null;
			return left >= .5 ? good(`硬直 ${me.sd}F`) : bad(`硬直 ${me.sd}F　残り ${Math.round(left * 100)}%`);
		}
	},
	{
		id: "glide",
		name: "慣性ジャンプ",
		why: "ダッシュの勢いのまま遠くへ跳ぶ",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `ダッシュ中にレバーを離して ${k("jump")} を長めに押し、${HOP}m より遠くへ降りる`,
		judge: (d, w, me, k) => {
			const hop = mine(w, "jump");
			if (me.st === ST.rise && d.was.st !== ST.rise) Object.assign(d.memo, {
				x: me.x,
				z: me.z,
				up: 0
			});
			if (hop) d.memo.up = hop.v === 1 ? 1 : 0;
			if (hop?.v === 2) return bad("レバーを離してから跳ぶ");
			if (!d.memo.up || me.st === ST.rise || me.st === ST.fall) return null;
			d.memo.up = 0;
			const far = Math.round(Math.sqrt((me.x - d.memo.x) ** 2 + (me.z - d.memo.z) ** 2));
			if (far > HOP) return good(`${far}m`);
			return me.st === ST.land || me.st === ST.ground ? bad(`${far}m　${k("jump")} を長めに押し、逆へは入れない`) : null;
		}
	},
	{
		id: "punish",
		name: "着地を取る",
		why: "先に着地した側が撃たれる",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			hop,
			null
		],
		goal: (k) => `相手が着地して動けない間に ${k("shot")} を当てる`,
		judge: (d, w, me) => {
			const foe = bySlot(w, 2);
			if (mine(w, "shoot")) d.memo.shot = w.frame;
			if (foe.st === ST.land) d.memo.down = w.frame;
			if (me.caughtOn > d.memo.caught) {
				delete d.memo.shot;
				return good("着地に命中");
			}
			if (landed(w) && d.fresh(2)) {
				delete d.memo.shot;
				const late = w.frame - (d.memo.down ?? -999);
				return bad(d.was.foe === ST.ground && late < 60 ? `${late}F 遅い` : d.was.foe === ST.ground ? "跳ぶのを待つ" : "早い。降り始めてから撃つ");
			}
			if (d.memo.shot === void 0 || w.frame - d.memo.shot < 46) return null;
			delete d.memo.shot;
			return bad("外れた。降り始めてから撃つ");
		}
	},
	{
		id: "step",
		name: "ステップで誘導を切る",
		why: "踏んだ瞬間、向かってくる弾が曲がらなくなる",
		need: 3,
		slots: [
			0,
			null,
			2,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			shoot(110),
			null
		],
		goal: () => "撃たれたら、レバーを同じ方向へ2回",
		judge: (d, w, me) => {
			const on = w.shots.filter((s) => s.target === 0 && s.track > 0).length;
			const was = d.memo.on ?? 0;
			d.memo.on = on;
			if (me.st === ST.step && me.sf <= 3 && was > on) return good("誘導が切れた");
			return mine(w, "hit") ? bad("弾が届く前に踏む") : null;
		}
	},
	{
		id: "guard",
		name: "盾で受ける",
		why: "正面を守り、ブーストが少し戻る",
		need: 3,
		slots: [
			0,
			null,
			2,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			shoot(130),
			null
		],
		goal: () => "弾が届く前に、レバーを下、上と入れて押さえる",
		judge: (_d, w) => mine(w, "guard") ? good() : mine(w, "hit") ? bad("早めに構える") : null
	},
	{
		id: "ukemi",
		name: "受け身を取る",
		why: "倒れずに立て直し、追撃から離れる",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			shoot(240, BTN.spShot),
			null
		],
		goal: (k) => `大波に飛ばされたら、倒れる前に ${k("jump")}`,
		judge: (d, w, me, k) => {
			const up = mine(w, "ukemi");
			if (up) return good(up.v === UKEMI.spot || up.v === UKEMI.kneel ? "レバーを入れておくと、その方向へ離れる" : "離れた");
			if (me.st === ST.knock) d.memo.early = d.was.st === ST.knock && (d.memo.early || me.rouse > 0) ? 1 : 0;
			return me.st === ST.down && d.was.st === ST.knock ? bad(d.memo.early ? "早い。落ち始めてから押す" : `倒れる前に ${k("jump")}`) : null;
		}
	},
	{
		id: "triple",
		reseat: true,
		name: "射撃、ダッシュ、射撃",
		why: "3発でダウンを奪う",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			ahead(70),
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `${k("shot")}、${k("jump")} を2回、${k("shot")}、${k("jump")} を2回、${k("shot")} を途切れさせずに当てる`,
		judge: (d, w, me) => {
			const foe = bySlot(w, 2);
			if (landed(w)) d.memo.hits = (d.memo.hits ?? 0) + 1;
			if (foe.taken === 0 && !landed(w)) d.memo.hits = 0;
			if (landed(w) && d.memo.hits === 3 && (foe.st === ST.knock || foe.yellow)) return good("ダウン");
			return me.boost <= 0 && d.was.boost > 0 ? bad("ブースト切れ。最初のダッシュを短くする") : null;
		}
	},
	{
		id: "drop",
		name: "落ちながら撃つ",
		why: "着地をずらす",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `空中で ${k("sub")}、すぐに ${k("shot")}`,
		judge: (d, w, me) => {
			if (w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.sub"))) d.memo.sub = w.frame;
			return w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.main")) && w.frame - (d.memo.sub ?? -99) < 30 ? me.grounded ? bad("跳んでから撃つ") : good("落下") : null;
		}
	},
	{
		id: "call",
		name: "支援機を呼んで落ちる",
		why: "支援機に撃たせながら、自分は落ちる",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `空中でレバーを横に入れて ${k("spShot")}、すぐに ${k("shot")}`,
		judge: (d, w, me) => {
			if (mine(w, "call")) d.memo.call = w.frame;
			return w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.main")) && w.frame - (d.memo.call ?? -99) < 34 ? me.grounded ? bad("跳んでから呼ぶ") : good("落下") : null;
		}
	},
	{
		id: "charge",
		name: "溜め撃ちで隙を消す",
		why: "外した後の隙を埋める",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `${k("shot")} を押し続けて溜め、${k("sub")} が出たらすぐ ${k("shot")} を離す`,
		judge: (_d, w) => {
			return !w.events.find((e) => e.t === "charge" && e.a === 0 && e.s === "halyard.cs") ? null : w.events.some((e) => e.t === "cancel" && e.a === 0 && e.v === 1) ? good("打ち切った") : bad("技を出した直後に離す");
		}
	},
	{
		id: "muzzle",
		reseat: true,
		name: "格闘を射撃で終える",
		why: "もう一人の敵に撃たれる前に離れる",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			ahead(34),
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `${k("melee")} が当たったら、すぐ ${k("shot")}`,
		judge: (_d, w, me) => blade(w) === "shot" ? good("強制ダウン") : stray(w, me)
	},
	{
		id: "rush",
		reseat: true,
		name: "乱舞へつなぐ",
		why: "威力は高いが、終わるまで動けない",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			ahead(34),
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `${k("melee")} が当たったら、レバーを前に入れて ${k("melee")}`,
		judge: (_d, w, me) => blade(w) === "rush" ? bySlot(w, 2).yellow ? good(`${bySlot(w, 2).taken} ダメージ`) : null : stray(w, me)
	},
	{
		id: "rainbow",
		reseat: true,
		name: "格闘をステップでつなぐ",
		why: "当てた後の戻りを消す",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			ahead(34),
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `${k("melee")} が当たったら、レバーを同じ方向へ2回、もう一度 ${k("melee")}`,
		judge: (d, w, me) => {
			const hit = w.events.some((e) => e.t === "hit" && e.b === 0 && /\.[nfsbd]$/.test(e.s.split("|")[0]));
			if (me.st === ST.step && me.sf <= 1 && d.memo.blade && w.frame - d.memo.blade < 50) d.memo.via = w.frame;
			if (!hit) return null;
			const chain = d.memo.via !== void 0 && w.frame - d.memo.via < 70 && bySlot(w, 2).corr > .25;
			d.memo.blade = w.frame;
			if (!chain) return null;
			delete d.memo.via;
			return good("つながった");
		}
	},
	{
		id: "turn",
		reseat: true,
		name: "別の格闘へ切り替える",
		why: "跳び上がって、もう一人の敵の弾を避ける",
		need: 3,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			ahead(34),
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		goal: (k) => `レバーを横に入れて ${k("melee")}、当たったら後ろに入れて ${k("melee")}`,
		judge: (d, w, me) => {
			const by = blade(w);
			if (by === "s") {
				d.memo.side = w.frame;
				return me.mStage === meleeBy(0, "s").stages.length - 1 ? bad("最後の段より前に押す") : null;
			}
			if (!by) return null;
			const near = w.frame - (d.memo.side ?? -999) < 90;
			delete d.memo.side;
			return by === "b" && near ? good("切り替えた") : bad("最初はレバーを横に入れて押す");
		}
	},
	{
		id: "burst",
		name: "覚醒",
		why: "ブーストと弾が戻る",
		need: 1,
		slots: [
			0,
			null,
			1,
			null
		],
		at: [
			HERE,
			null,
			FAR,
			null
		],
		hands: [
			null,
			null,
			idle,
			null
		],
		ex: true,
		goal: (k) => `${k("shot")}＋${k("melee")}＋${k("jump")} を同時に押し、覚醒中にもう一度`,
		judge: (_d, w) => mine(w, "super") ? good("大技") : null
	},
	...MACHINES.flatMap((m, i) => m.morph && !m.draft ? [flight(i)] : []).slice(0, 1),
	{
		id: "spar",
		name: "仕上げ",
		why: "相方と組んで、敵2機と戦う",
		need: 3,
		slots: [
			0,
			1,
			2,
			3
		],
		at: [
			HERE,
			ahead(0, 34),
			FAR,
			ahead(84, 34)
		],
		hands: [
			null,
			cpu(3),
			cpu(1),
			cpu(1)
		],
		goal: () => "敵の着地を取る",
		judge: (d, _w, me) => me.caughtOn > d.memo.caught ? good("着地に命中") : null
	}
];
var Drill = class {
	spec;
	key;
	clock = 0;
	count = 0;
	done = 0;
	minds = {};
	memo = { caught: 0 };
	was = {
		st: 0,
		foe: 0,
		boost: 0,
		taken: [
			0,
			0,
			0,
			0
		]
	};
	seat = 0;
	note = "";
	noteOk = false;
	noteAge = 999;
	away = 0;
	cover = 0;
	moved = () => void 0;
	constructor(spec, key) {
		this.spec = spec;
		this.key = key;
	}
	place(w) {
		for (const f of w.fighters) {
			const [x, z] = this.spec.at[f.slot];
			const foe = this.spec.at[f.slot < 2 ? 2 : 0];
			const { input, target, sent, ex, burstLeft, superUsed } = f;
			Object.assign(f, createFighter(f.slot, w.setup.slots[f.slot], w.stage), {
				input,
				target,
				sent,
				ex,
				burstLeft,
				superUsed,
				x,
				z,
				y: groundAt(w.stage, x, z, 60)
			});
			f.yaw = f.slot < 2 ? 0 : Math.PI;
			if (Math.abs(foe[0] - x) > 200) f.yaw = 0;
		}
		w.shots.length = 0;
		w.assists.length = 0;
		this.clock = 0;
		this.seat = 0;
		this.cover = 10;
		this.moved();
	}
	fresh(slot) {
		return this.was.taken[slot] === 0;
	}
	words(w, out) {
		for (const f of w.fighters) {
			const hand = this.spec.hands[f.slot];
			if (hand) out[f.slot] = isReacting(f) ? NEUTRAL : hand(this, w, f);
		}
		this.clock++;
	}
	before(w) {
		const me = bySlot(w, 0);
		this.was = {
			st: me.st,
			foe: bySlot(w, 2).st,
			boost: me.boost,
			taken: [
				0,
				1,
				2,
				3
			].map((s) => bySlot(w, s)?.taken ?? 0)
		};
		this.memo.caught = me.caughtOn;
	}
	after(w) {
		const me = bySlot(w, 0);
		this.noteAge++;
		if (this.cover > 0) this.cover--;
		for (const f of w.fighters) if (!isReacting(f) && f.st !== ST.dead && f.taken === 0) f.hp = f.hpMax;
		if (this.spec.ex && me.burstLeft === 0 && !this.done) me.ex = 100;
		w.gauge[0] = SYSTEM.teamGauge;
		w.gauge[1] = SYSTEM.teamGauge;
		w.timeLeft = 12600;
		if (this.spec.id !== "spar") actionsOf(spec(me)).forEach((a, k) => {
			if (a?.ammo && me.ammo[k] === 0) me.reload[k] = Math.max(me.reload[k], a.ammo.reload - QUICK);
		});
		if (this.done) {
			this.done++;
			return null;
		}
		const foe = bySlot(w, 2);
		const d = Math.sqrt((me.x - foe.x) ** 2 + (me.z - foe.z) ** 2);
		this.away = this.spec.id !== "spar" && (d > 176 || Math.abs(me.x - HERE[0]) > 80) && me.grounded ? this.away + 1 : 0;
		const calm = this.spec.reseat && this.seat > 0 && !isReacting(foe) && foe.st === ST.ground && me.grounded === 1 && me.st !== ST.act;
		const lying = this.spec.reseat && foe.st === ST.down && foe.sf > LYING;
		if (this.away > 50 || lying || calm && --this.seat === 0) {
			this.away = 0;
			this.place(w);
		}
		const v = this.spec.judge(this, w, me, this.key);
		if (this.spec.reseat && !v && landed(w)) this.seat = 34;
		if (!v) return null;
		if (this.spec.reseat) this.seat = 34;
		if (v.note) {
			this.note = v.note;
			this.noteOk = v.ok;
			this.noteAge = 0;
		}
		if (!v.ok) return "bad";
		this.count++;
		if (this.count < this.spec.need) return "count";
		this.done = 1;
		return "done";
	}
	draw(g, width, height) {
		const s = Math.min(height / 1080, width / 1380);
		g.setTransform(s, 0, 0, s, 0, 0);
		if (this.cover > 0) {
			g.fillStyle = alpha(INK, Math.min(1, this.cover / 6));
			g.fillRect(0, 0, width / s, height / s);
		}
		const mid = width / s / 2;
		const y = 94;
		const pad = 68;
		const room = lane(width / s) - pad;
		const say = (px) => `700 ${px}px ${BODY}`;
		g.textAlign = "center";
		g.textBaseline = "alphabetic";
		g.font = say(27);
		const goal = folded(this.spec.goal(this.key), (t) => g.measureText(t).width, room);
		const long = Math.max(...goal.map((t) => g.measureText(t).width));
		const wide = Math.min(room, Math.max(long, 380)) + pad;
		const foot = 130 + goal.length * 34;
		g.fillStyle = alpha(INK, .88);
		g.beginPath();
		g.moveTo(mid - wide / 2 + 14, y);
		g.lineTo(mid + wide / 2 + 14, y);
		g.lineTo(mid + wide / 2 - 14, foot + 34);
		g.lineTo(mid - wide / 2 - 14, foot + 34);
		g.fill();
		g.fillStyle = this.done ? SEA : SALT;
		if (this.done) {
			g.font = "700 40px Orvelka";
			g.fillText("デキタ", mid, (y + foot) / 2 + 13);
		} else {
			g.font = say(27 * Math.min(1, room / long));
			goal.forEach((t, i) => g.fillText(t, mid, 136 + i * 34));
		}
		const n = this.spec.need;
		const gap = 58;
		const x0 = mid - (n - 1) * gap / 2;
		g.strokeStyle = GOLD;
		g.lineWidth = 6;
		g.beginPath();
		g.moveTo(x0 - 40, foot + 6);
		g.lineTo(x0 + (n - 1) * gap + 40, foot + 6);
		g.stroke();
		for (let i = 0; i < n; i++) {
			const x = x0 + i * gap;
			g.fillStyle = i < this.count ? GOLD : INK;
			g.lineWidth = 5;
			g.strokeStyle = GOLD;
			g.beginPath();
			g.moveTo(x - 13, foot + 6);
			g.lineTo(x, foot - 7);
			g.lineTo(x + 13, foot + 6);
			g.lineTo(x, foot + 19);
			g.closePath();
			g.fill();
			g.stroke();
		}
		if (this.noteAge < 150 && this.note) {
			g.globalAlpha = Math.min(1, (150 - this.noteAge) / 20);
			g.font = `700 24px ${BODY}`;
			const w = g.measureText(this.note).width + 44;
			g.fillStyle = this.noteOk ? SEA : ROSE;
			g.fillRect(mid - w / 2, foot + 42, w, 42);
			g.fillStyle = this.noteOk ? INK : SALT;
			g.fillText(this.note, mid, foot + 72);
			g.globalAlpha = 1;
		}
	}
};
// src/app/ledger.ts
var CAUSE$1 = {
	land: {
		name: "着地の硬直",
		advice: "ブーストを残して早めに降りる"
	},
	dry: {
		name: "ブースト切れの落下",
		advice: "使い切る前に降り始める"
	},
	act: {
		name: "足を止めて撃つ間",
		advice: "足の止まる武装は、相手の着地の直後に撃つ"
	},
	melee: {
		name: "格闘の途中",
		advice: "当てたあとは、ステップで離れる"
	},
	fly: {
		name: "変形中",
		advice: "狙われたら変形を解いて、ステップで避ける"
	},
	move: {
		name: "動いている間",
		advice: "ダッシュの終わりにステップを挟む"
	},
	still: {
		name: "立ち止まり、歩き",
		advice: "照準が赤い距離では歩かない"
	}
};
var causeOf = (b) => {
	if (b.st === ST.land) return "land";
	if (b.mk) return "melee";
	if (b.st === ST.morph) return "fly";
	if (b.acting) return "act";
	if ((b.st === ST.fall || b.st === ST.dashEnd || b.st === ST.stepEnd) && b.boost < SYSTEM.boostMax * .06) return "dry";
	return b.st === ST.ground || b.st === ST.slide ? "still" : "move";
};
var Ledger = class {
	wounds = [];
	gauge = [];
	was = /* @__PURE__ */ new Map();
	open = /* @__PURE__ */ new Map();
	before(w) {
		for (const f of w.fighters) this.was.set(f.slot, {
			st: f.st,
			boost: f.boost,
			mk: f.mk,
			acting: f.st === ST.act,
			target: f.target,
			taken: f.taken
		});
	}
	after(w) {
		if (w.frame % 30 === 0) this.gauge.push([w.gauge[0], w.gauge[1]]);
		for (const e of w.events) {
			if (e.t !== "hit" || isStray(w, e)) continue;
			const b = this.was.get(e.a);
			const f = bySlot(w, e.a);
			if (!b || !f) continue;
			let o = this.open.get(e.a);
			if (!o || b.taken <= 0) {
				o = {
					frame: w.frame,
					slot: e.a,
					by: e.b,
					cause: causeOf(b),
					blind: e.b !== b.target,
					damage: 0,
					hits: 0,
					source: e.s,
					last: w.frame,
					dead: false
				};
				this.open.set(e.a, o);
				this.wounds.push(o);
			}
			o.damage += e.v;
			o.hits++;
			o.last = w.frame;
			b.taken = 1;
		}
		for (const e of w.events) if (e.t === "kill") {
			const o = this.open.get(e.a);
			if (o) o.dead = true;
			this.open.delete(e.a);
		}
	}
};
var clock = (frame) => `${Math.floor(frame / 3600)}:${String(Math.floor(frame / 60) % 60).padStart(2, "0")}`;
function lessonOf(l, w, slot, shown = 3) {
	const mine = l.wounds.filter((o) => o.slot === slot);
	const total = mine.reduce((s, o) => s + o.damage, 0);
	const rows = Object.keys(CAUSE$1).map((cause) => {
		const of = mine.filter((o) => o.cause === cause);
		const damage = of.reduce((s, o) => s + o.damage, 0);
		return {
			cause,
			count: of.length,
			damage,
			share: total ? damage / total : 0
		};
	}).filter((r) => r.count).sort((a, b) => b.damage - a.damage);
	const blind = total ? mine.filter((o) => o.blind).reduce((s, o) => s + o.damage, 0) / total : 0;
	const f = bySlot(w, slot);
	const advice = [];
	if (rows[0]) advice.push(CAUSE$1[rows[0].cause].advice);
	if (blind > .45 && w.fighters.length > 2) advice.push("サーチで2機を交互に見る");
	if (f.deaths > 1 && MACHINES[f.machine].cost === 3e3 && w.gauge[f.team] <= 0 && w.fighters.some((q) => q.team === f.team && q !== f)) advice.push("1回目は相方より先に、2回目は後に落ちる");
	return {
		rows,
		total,
		blind,
		advice,
		scenes: [...mine].sort((a, b) => b.damage + (b.dead ? 60 : 0) - a.damage - (a.dead ? 60 : 0)).slice(0, shown).sort((a, b) => a.frame - b.frame)
	};
}
// src/app/recount.ts
var Recount = class {
	ledger = new Ledger();
	world;
	words;
	constructor(setup, words) {
		this.world = createWorld(setup);
		this.words = words;
	}
	get done() {
		return this.world.over > 0;
	}
	run(steps) {
		for (let n = 0; n < steps && !this.done; n++) {
			const { frame } = this.world;
			this.ledger.before(this.world);
			stepWorld(this.world, this.words.map((t) => t[frame] ?? NEUTRAL));
			this.ledger.after(this.world);
		}
	}
};
// src/ui/keylog.ts
var KEEP = 24;
var LATE$1 = 45;
var COMMAND = {
	step: "ステップ",
	dash: "ダッシュ",
	morph: "変形",
	burst: "覚醒",
	ukemi: "受け身",
	load: "装填"
};
var JUMP = [
	"ジャンプ",
	"慣性ジャンプ",
	"低い慣性ジャンプ",
	"起き上がり"
];
var KeyLog = class {
	rungs = [];
	clock = 0;
	was = null;
	left = null;
	joint = null;
	stage = 0;
	guards = false;
	clear() {
		this.rungs.length = 0;
		this.was = this.left = this.joint = null;
	}
	feed(word) {
		const { x, y, btn: all } = unpackPad(word);
		const btn = all & ~BTN.order;
		const top = this.rungs[0];
		if (top && top.x === x && top.y === y && top.btn === btn) {
			top.held++;
			return;
		}
		this.rungs.unshift({
			x,
			y,
			btn,
			held: 1,
			pressed: (btn & ~(top?.btn ?? 0)) > 0,
			feats: []
		});
		if (this.rungs.length > KEEP) this.rungs.pop();
	}
	watch(w, slot) {
		const f = bySlot(w, slot);
		const now = running(f);
		this.clock++;
		if (this.was && this.was !== now) this.left = {
			card: this.was,
			at: this.clock
		};
		for (const e of w.events) if (e.a === slot) this.hear(e);
		const guards = f.st === ST.guard;
		if (guards && !this.guards) this.raise("盾", null, this.since(0) && "leave", true);
		this.guards = guards;
		const stage = f.mk && !meleeOf(f).auto ? f.mStage : 0;
		if (now === this.was && stage > this.stage) this.raise(`${stage + 1}段目`, null, "on");
		this.stage = stage;
		this.was = now;
	}
	since(frames) {
		return this.left && this.clock - this.left.at <= frames ? this.left.card : null;
	}
	hear({ t, s, v }) {
		if (t === "cancel") this.joint = {
			to: s,
			from: this.was,
			at: this.clock
		};
		else if (t === "charge" || t === "super") {
			const card = CARDS.get(s);
			const { joint } = this;
			const from = joint?.to === s && this.clock - joint.at <= 1 ? joint.from : derived(card) || t === "super" ? this.since(1) : null;
			this.raise(card.def.label, card, from && (seam(from, card) ?? "on"), card.weapon === "chargeShot" || card.weapon === "chargeMelee" || card.weapon === "counter");
		} else if (t === "jump") {
			const from = this.since(v === 1 || v === 2 ? SYSTEM.input.hopSettled + 1 : 0);
			if (v || from) this.raise(JUMP[v], null, from && "leave");
		} else if (COMMAND[t] && !(t === "morph" && !v) && !(t === "load" && v)) this.raise(COMMAND[t], null, this.since(0) && (t === "burst" || t === "load" ? "on" : "leave"), t === "step");
	}
	raise(text, card, tie, latest = false) {
		const { rungs } = this;
		let at = 0;
		for (let i = 0, back = 0; !latest && i < rungs.length && back < LATE$1; back += rungs[i++].held) {
			if (rungs[i].pressed) at = i;
			if (rungs[i].pressed || rungs[i].feats.length) break;
		}
		rungs[at]?.feats.push({
			text,
			card,
			tie,
			born: this.clock
		});
	}
	draw(b) {
		const { g } = b;
		const end = TOP + ROWS * STEP$1;
		b.part(0, TOP - 2, 520, end - TOP + 2, () => {
			this.rungs.forEach((r, i) => rung(b, r, TOP + i * STEP$1));
			const feats = this.rungs.flatMap((r, i) => r.feats.map((f, k) => ({
				f,
				k,
				y: TOP + i * STEP$1 + (STEP$1 - GAP$1) / 2
			})).reverse());
			feats.forEach(({ f, y }, i) => {
				const older = feats[i + 1];
				if (!f.tie || older?.y === y) return;
				for (const [wide, color] of [[9, alpha(INK, .8)], [5, TIE[f.tie]]]) {
					g.fillStyle = color;
					g.fillRect(MAST - wide / 2, y, wide, (older?.y ?? end) - y);
				}
			});
			this.rungs.forEach((r, i) => this.flags(b, r.feats, TOP + i * STEP$1));
		});
	}
	flags(b, feats, y) {
		const { g } = b;
		let x = MAST + 14;
		const high = STEP$1 - GAP$1;
		const mid = y + high / 2;
		for (const { text, card, tie, born } of feats) {
			const fresh = this.clock - born < 8;
			const size = card ? 18 : 16;
			const lead = card ? derived(card) ? 44 : 32 : 10;
			const long = Math.min(b.wide(text, size, BODY), 208);
			const ink = fresh ? INK : card ? SALT : alpha(SALT, .86);
			g.fillStyle = fresh ? SALT : alpha(INK, card ? .84 : .56);
			g.fillRect(x, y, lead + long + 10, high);
			if (card) trace(g, strokesFor(card.def), x + lead - 15, mid, .58, ink);
			if (card && derived(card)) b.area([
				[x + 6, mid - 6],
				[x + 15, mid],
				[x + 6, mid + 6]
			], ink);
			b.fit(text, x + lead, mid + size * .36, size, long + 1, ink);
			b.bolts([[MAST, mid]], alpha(INK, .8), 8);
			b.bolts([[MAST, mid]], tie ? TIE[tie] : SALT, 5.5);
			x += lead + long + 14;
		}
	}
};
var [TOP, STEP$1, GAP$1, ROWS, MAST] = [
	112,
	28,
	2,
	15,
	226
];
var TIE = {
	leave: SEA,
	enter: ROSE,
	fall: GOLD,
	on: SALT
};
var DISCS = [
	[
		"A",
		GOLD,
		BTN.shot | BTN.sub | BTN.spShot | BTN.burst
	],
	[
		"B",
		ROSE,
		BTN.melee | BTN.sub | BTN.spMelee | BTN.burst
	],
	[
		"C",
		SEA,
		BTN.jump | BTN.spShot | BTN.spMelee | BTN.burst
	],
	[
		"D",
		SALT,
		BTN.search
	]
];
var ARROW = [
	[-9.5, -3.4],
	[1, -3.4],
	[1, -9],
	[11, 0],
	[1, 9],
	[1, 3.4],
	[-9.5, 3.4]
];
function rung(b, { x, y, btn, held }, top) {
	const { g } = b;
	const mid = top + (STEP$1 - GAP$1) / 2;
	g.fillStyle = alpha(INK, btn ? .8 : .52);
	g.fillRect(22, top, 190, STEP$1 - GAP$1);
	b.text(String(Math.min(99, held)), 60, mid + 7.5, 21, SALT, "right");
	if (x || y) {
		const a = Math.atan2(-y, x);
		b.area(ARROW.map(([u, v]) => [84 + u * Math.cos(a) - v * Math.sin(a), mid + u * Math.sin(a) + v * Math.cos(a)]), SALT);
	} else {
		b.bolts([[84, mid]], alpha(SALT, .22), 10);
		b.text("N", 84, mid + 5.5, 15, SALT, "center");
	}
	DISCS.filter(([, , bits]) => btn & bits).forEach(([name, color], i) => {
		b.bolts([[116 + i * 26, mid]], color, 11);
		b.text(name, 116 + i * 26, mid + 6.3, 17, name === "B" ? SALT : INK, "center");
	});
}
// src/app/training.ts
var pad = (x, y, btn = 0) => packPad({
	x,
	y,
	btn
});
var PAST = 110;
var SHOWN$1 = 4;
var COLOR = {
	free: "#5b4a5e",
	start: GOLD,
	active: ROSE,
	end: "#7e9fd0",
	land: "#e9e2d2",
	hurt: "#ff7a45",
	safe: SEA,
	move: "#8a6f8d"
};
function phaseOf(f) {
	if (f.inv > 0 || f.yellow > 0) return "safe";
	if (f.st === ST.land || f.st === ST.stepEnd || f.st === ST.dashEnd) return "land";
	if (isReacting(f) || f.st === ST.recoil) return "hurt";
	if (f.st === ST.act) {
		const s = f.act?.blow ?? stageOf(f);
		const from = s ? f.mk ? beat(f).at : s.start : f.act?.start ?? 1e400;
		return f.af < from ? "start" : f.af < from + (s?.active ?? SHOWN$1) ? "active" : "end";
	}
	if (f.st === ST.dash || f.st === ST.step || f.st === ST.rise || f.st === ST.morph) return "move";
	return "free";
}
var Training = class {
	me;
	foe;
	options = defaultTraining();
	recording = null;
	tape = [];
	at = 0;
	clock = 0;
	cpu;
	log = new KeyLog();
	rows = [[], []];
	quiet = 0;
	lastStun = 0;
	stunNow = 0;
	constructor(me, foe) {
		this.me = me;
		this.foe = foe;
		this.cpu = new Cpu(foe, 2, 5);
	}
	toggleRecord() {
		if (this.recording) {
			this.tape = this.recording;
			this.recording = null;
			this.at = 0;
			this.options.dummy = "play";
		} else this.recording = [];
	}
	pads(w, human) {
		this.clock++;
		this.log.feed(human);
		if (this.recording) {
			this.recording.push(human);
			if (this.recording.length > 1200) this.toggleRecord();
			return [NEUTRAL, human];
		}
		return [human, this.dummy(w)];
	}
	dummy(w) {
		const f = bySlot(w, this.foe);
		const t = this.clock;
		switch (this.options.dummy) {
			case "walk": return pad(t % 240 < 120 ? 1 : -1, 0);
			case "jump": return f.boost < SYSTEM.boostMax * .5 || f.st === ST.land ? NEUTRAL : pad(0, 0, t % 200 < 44 ? BTN.jump : 0);
			case "dash": {
				const k = t % 150;
				const x = t % 300 < 150 ? 1 : -1;
				return k < 4 ? pad(x, 0, BTN.jump) : k < 7 ? pad(x, 0) : k < 58 ? pad(x, 0, BTN.jump) : NEUTRAL;
			}
			case "step": {
				const k = t % 80;
				const x = t % 160 < 80 ? 1 : -1;
				return k === 0 || k === 3 || k === 4 ? pad(x, 0) : NEUTRAL;
			}
			case "guard": return t % 74 < 3 ? pad(0, -1) : t % 74 < 40 ? pad(0, 1) : NEUTRAL;
			case "shoot": return pad(0, 0, t % 70 === 0 ? BTN.shot : 0);
			case "melee": return pad(0, 0, t % 110 === 0 || f.st === ST.act && f.mHits > 0 && t % 5 === 0 ? BTN.melee : 0);
			case "cpu": return this.cpu.think(w);
			case "play":
				if (!this.tape.length) return NEUTRAL;
				this.at = (this.at + 1) % (this.tape.length + 40);
				return this.tape[this.at] ?? NEUTRAL;
			default: return NEUTRAL;
		}
	}
	rewind() {
		this.at = 0;
		this.clock = 0;
		this.log.clear();
	}
	after(w) {
		const me = bySlot(w, this.me);
		const foe = bySlot(w, this.foe);
		this.log.watch(w, this.recording ? this.foe : this.me);
		if (this.options.heal) {
			for (const f of [me, foe]) if (!isReacting(f) && f.st !== ST.dead) f.hp = f.hpMax;
		}
		if (this.options.ex && me.burstLeft === 0) me.ex = 100;
		w.gauge[0] = SYSTEM.teamGauge;
		w.gauge[1] = SYSTEM.teamGauge;
		const p = [phaseOf(me), phaseOf(foe)];
		if (p[0] === "free" && p[1] === "free") this.quiet++;
		else this.quiet = 0;
		if (this.quiet < 20) this.rows.forEach((r, i) => {
			r.push(p[i]);
			if (r.length > PAST) r.shift();
		});
		if (p[0] === "land" || p[0] === "end" || p[0] === "hurt") this.stunNow++;
		else if (this.stunNow) {
			this.lastStun = this.stunNow;
			this.stunNow = 0;
		}
	}
	draw(g, w, width, height) {
		const s = Math.min(height / 1080, width / 1380);
		g.setTransform(s, 0, 0, s, 0, 0);
		const vw = width / s;
		const o = this.options;
		const text = (t, x, y, c, size = 17, font = BODY) => {
			g.font = `700 ${size}px ${font}`;
			g.textAlign = "left";
			g.fillStyle = c;
			g.fillText(t, x, y);
		};
		const me = bySlot(w, this.me);
		const foe = bySlot(w, this.foe);
		if (o.keys) this.log.draw(new Brush(g));
		if (o.stun) {
			const legend = [
				["start", "出始め"],
				["active", "攻撃"],
				["end", "戻り"],
				["land", "着地硬直"],
				["hurt", "のけぞり"],
				["safe", "無敵"],
				["move", "移動"]
			];
			const long = Math.min(PAST, Math.floor((vw - 392 - 406 - 48) / 8));
			const per = Math.min(legend.length, Math.floor((long * 8 - 176) / 96));
			const deep = Math.ceil(legend.length / per) * 20 + 72;
			const x = 392 + (vw - 392 - 406 - long * 8) / 2;
			const y = height / s - 66 - deep;
			g.fillStyle = alpha(INK, .84);
			g.fillRect(x - 12, y - 8, long * 8 + 28, deep);
			this.rows.forEach((r, i) => r.slice(-long).forEach((p, k) => {
				g.fillStyle = COLOR[p];
				g.fillRect(x + k * 8, y + i * 25, 7, 21);
			}));
			legend.forEach(([p, n], k) => {
				const [lx, ly] = [x + k % per * 96, y + 56 + Math.floor(k / per) * 20];
				g.fillStyle = COLOR[p];
				g.fillRect(lx, ly, 12, 12);
				text(n, lx + 16, ly + 12, SALT, 14);
			});
			text(`直前の硬直 ${this.stunNow || this.lastStun}F`, x + long * 8 - 168, y + 69, GOLD, 16);
		}
		if (o.boost || o.homing) {
			const b = new Brush(g);
			const x = vw - 334;
			let y = 180;
			const line = (label, tone, cells, family = "Orvelka") => {
				g.fillStyle = alpha(INK, .8);
				g.fillRect(x, y, 300, 28);
				b.text(label, x + 12, y + 20, 16, tone, "left", 700, BODY);
				cells.forEach(([side, value], i) => {
					const at = x + 104 + i * 98;
					g.fillStyle = side;
					g.fillRect(at, y + 5, 5, 18);
					b.text(value, at + 14, y + 21, family === "\"Hiragino Sans\",\"Hiragino Kaku Gothic ProN\",\"Yu Gothic UI\",\"Noto Sans JP\",\"IPAPGothic\",sans-serif" ? 16 : 20, SALT, "left", 700, family);
				});
				y += 30;
			};
			const both = (label, read) => line(label, SALT, [me, foe].map((f, i) => [SIDE$1[i], read(f)]));
			if (o.boost) {
				both("ブースト", (f) => `${Math.round(f.boost / SYSTEM.boostMax * 100)}%`);
				both("ダウン値", (f) => f.downValue.toFixed(1));
				both("補正", (f) => `${Math.round((1 - f.corr) * 100)}%`);
			}
			if (o.homing) for (const q of w.shots.slice(0, 6)) line(q.track ? "誘導中" : "直進", q.track ? GOLD : SALT, [[SIDE$1[q.team === me.team ? 0 : 1], CARDS.get(q.source)?.def.label ?? ""]], BODY);
		}
		if (this.recording) {
			g.fillStyle = ROSE;
			g.fillRect(vw / 2 - 120, 230, 240, 40);
			text(`記録中 ${(this.recording.length / 60).toFixed(1)}秒`, vw / 2 - 74, 257, SALT, 20);
		}
	}
};
// src/app/rerun.ts
function restart(w) {
	const { fighters, ...fresh } = createWorld(w.setup);
	Object.assign(w, fresh);
	for (const f of fighters) {
		const now = bySlot(w, f.slot);
		Object.assign(now, f, { input: now.input });
	}
}
// src/app/rumble.ts
var FULL$1 = 130;
var KICK = 85;
var TREMBLE = 30;
var HARD = 110;
var PASSING = .7;
var knock = (strong, weak, ms) => ({
	strong,
	weak,
	ms
});
var share = (dmg) => Math.min(1, dmg / FULL$1);
var TAKEN = {
	hit: (v) => knock(.2 + share(v) * .8, .3 + share(v) * .4, 90 + share(v) * 240),
	guard: (v) => v ? knock(.7, .5, 200) : knock(.3, .5, 110),
	deflect: () => knock(.2, .45, 90),
	counter: () => knock(.5, .8, 160),
	clash: () => knock(.7, .8, 180),
	forced: () => knock(.75, .3, 260),
	down: () => knock(.5, .2, 150),
	kill: () => knock(1, 1, 650),
	land: (v) => v ? knock(.4, .2, 110) : null,
	burst: () => knock(.55, .9, 420),
	super: () => knock(.35, .7, 240)
};
var DEALT = {
	hit: (v) => knock(share(v) * .35, .25 + share(v) * .5, 70 + share(v) * 90),
	guard: () => knock(0, .4, 75),
	deflect: () => knock(0, .35, 70),
	counter: () => knock(.6, .6, 220),
	clash: () => knock(.7, .8, 180),
	kill: () => knock(.5, .8, 260)
};
var SAMPLE = knock(.6, .5, 180);
var RECOIL = knock(.45, .25, 100);
var BEAM = knock(.25, .35, 130);
var READY = knock(0, .5, 80);
var HEAVY = new Set([...CARDS.values()].filter(({ key, def }) => shotsOf(def).some((s) => s.dmg >= KICK || key === "chargeShot" && s.kind !== "laser")).map(({ id }) => id));
var heft = (k) => k.strong + k.weak * .5;
function knockOf(e, slot, v = e.v) {
	if (e.t === "shoot") return e.a === slot && !e.v && HEAVY.has(e.s.split("|")[0]) ? RECOIL : null;
	return (e.a === slot ? TAKEN[e.t]?.(v) : e.b === slot ? DEALT[e.t]?.(v) : null) ?? null;
}
function thump(w, e) {
	if (e.t !== "hit") return e.v;
	const { might, heft: size } = weigh(w, e);
	return size === "heavy" ? Math.max(might, HARD) : size === "light" ? might * PASSING : might;
}
var Rumble = class {
	slot;
	until = 0;
	last = knock(0, 0, 1);
	full = false;
	constructor(slot) {
		this.slot = slot;
	}
	feel(w, at) {
		const f = bySlot(w, this.slot);
		const { charge, actions } = spec(f);
		const { shotHold, meleeHold } = f.input;
		const all = w.events.filter((e) => e.a === this.slot || !isStray(w, e)).map((e) => knockOf(e, this.slot, thump(w, e))).filter((k) => k !== null);
		const full = shotHold >= charge.shot || !!actions.chargeMelee && meleeHold >= charge.melee;
		if (full && !this.full) all.push(READY);
		this.full = full;
		if (this.until - at < TREMBLE && w.shots.some((s) => s.owner === this.slot && s.spec.kind === "laser" && !s.dead)) all.push(BEAM);
		const best = all.reduce((a, b) => a && heft(a) >= heft(b) ? a : b, null);
		const left = Math.max(0, this.until - at) / this.last.ms;
		if (!best || heft(best) < heft(this.last) * left) return null;
		this.last = best;
		this.until = at + best.ms;
		return best;
	}
};
// src/app/match.ts
var STEP = 1e3 / 60;
var AFTER = 150;
var RECOUNT = 60;
var RUSH = 600;
var CATCH = 4;
var WARMED = 6;
var HITCH = 25;
var DRY = 45;
var tape = (t, frames) => SEATS.map((n) => Array.from({ length: frames }, (_, f) => t.settledWords[n].at(f)));
var Match = class {
	renderer;
	cfg;
	devices;
	sound;
	save;
	fit;
	world;
	view;
	huds = [];
	training;
	ledger = new Ledger();
	drill;
	director = null;
	auto = false;
	rumbles;
	minds;
	born = Date.now();
	tracks = [
		[],
		[],
		[],
		[]
	];
	marks = [];
	turns = [];
	told;
	late = 0;
	bout = null;
	play;
	boxes;
	last = 0;
	bank = 0;
	flow = 0;
	part = 1;
	beats = 0;
	struck = false;
	sealed = null;
	recount = null;
	drawn = 0;
	gaps = [];
	refresh = STEP;
	extra = null;
	size = "";
	speed = 1;
	paused = false;
	ended = null;
	steps = 0;
	constructor(renderer, cfg, devices, sound, save, fit, host) {
		this.renderer = renderer;
		this.cfg = cfg;
		this.devices = devices;
		this.sound = sound;
		this.save = save;
		this.fit = fit;
		this.world = cfg.live?.playback.world ?? createWorld(cfg.setup);
		this.play = cfg.replay ? unpackWords(cfg.replay.words) : this.watched ? [
			[],
			[],
			[],
			[]
		] : null;
		this.drill = cfg.drill ? new Drill(DRILLS.find((d) => d.id === cfg.drill), (a) => this.keyName(0, a)) : null;
		this.drill?.place(this.world);
		if (cfg.clip && this.play) while (this.world.frame < cfg.clip.from) stepWorld(this.world, this.words());
		const views = cfg.humans.length ? cfg.humans.map((h) => h.slot) : [cfg.clip?.slot ?? cfg.replay?.seat ?? 0];
		this.minds = cfg.drill || cfg.live ? [] : this.world.fighters.filter((f) => !cfg.humans.some((h) => h.slot === f.slot) || cfg.mode === "bench").map((f) => new Cpu(f.slot, cfg.levels[f.slot] ?? 2, cfg.setup.seed));
		this.rumbles = cfg.mode === "bench" ? [] : cfg.humans.map((h) => new Rumble(h.slot));
		this.training = cfg.mode === "training" && !cfg.drill ? new Training(views[0], 2) : null;
		if (this.training) this.training.options = { ...save.training };
		const targets = [renderer.getCanvasTarget()];
		if (views.length > 1) targets.push(this.extra = new CanvasTarget(document.createElement("canvas")));
		host.replaceChildren(...targets.map((t) => t.domElement));
		views.forEach((slot, i) => {
			const c = document.createElement("canvas");
			c.className = "hud";
			host.append(c);
			this.huds.push(new Hud(c, slot, i));
		});
		const staged = !cfg.clip && !cfg.drill && cfg.mode !== "training" && cfg.mode !== "bench";
		this.view = new BattleView(renderer, this.world, views.map((slot, i) => ({
			slot,
			target: targets[i]
		})), cfg.mode === "bench" ? "high" : save.settings.quality, {
			opening: !staged ? null : cfg.brief || cfg.mode === "replay" ? "brief" : "full",
			ends: staged,
			fixed: !!cfg.live
		});
		const names = cfg.names ?? cfg.replay?.names ?? (views.length > 1 ? Object.fromEntries(views.map((slot, i) => [slot, `${i + 1}P`])) : null);
		if (names) for (const h of this.huds) h.names = names;
		if (cfg.kind === "watch") for (const h of this.huds) h.squads = SQUADS;
		if (cfg.title) for (const h of this.huds) h.heading = {
			mark: `ダイ${(cfg.course?.leg ?? 0) + 1}セン`,
			title: cfg.title
		};
		for (const v of this.view.viewers) v.follow.shake = save.settings.shake;
		if (this.aside) this.view.home = bySlot(this.world, views[0]).team;
		this.boxes = new HitBoxes(this.view.arena.scene);
		if (this.drill) this.drill.moved = () => this.snap();
		if (this.watched) this.guide();
		this.lay();
	}
	async rehearse() {
		const { view } = this;
		const w = cloneWorld(this.world);
		const minds = w.fighters.map((f) => new Cpu(f.slot, this.cfg.levels[f.slot] ?? 2, this.cfg.setup.seed));
		for (let i = 0; i < DRY; i++) {
			const words = [
				NEUTRAL,
				NEUTRAL,
				NEUTRAL,
				NEUTRAL
			];
			for (const m of minds) words[m.slot] = m.think(w);
			stepWorld(w, words);
		}
		const doubles = this.huds.map((h) => h.double());
		view.staging.rehearse(() => {
			for (const h of doubles) {
				h.tick(w);
				h.draw(w, view);
			}
		});
		await view.rehearse();
	}
	get aside() {
		return !this.cfg.humans.length;
	}
	get watched() {
		return this.cfg.kind === "watch";
	}
	guide() {
		const play = this.play;
		this.auto = true;
		this.director ??= new Director(this.huds[0].slot, this.world, (w) => {
			if (this.watched) play.forEach((t, i) => t.push(this.minds.find((m) => m.slot === i)?.think(w) ?? NEUTRAL));
			return play.map((t) => t[w.frame] ?? NEUTRAL);
		});
	}
	get solo() {
		if (this.huds.length < 2) return 0;
		const { ended } = this;
		if (ended) return Math.max(0, this.huds.findIndex((h) => bySlot(this.world, h.slot).team === ended.winner));
		return this.view.staging.whole ? 0 : -1;
	}
	wide(i) {
		return this.solo === i ? innerWidth : Math.floor(innerWidth / 2) - 2;
	}
	lay() {
		const H = innerHeight;
		const bench = this.cfg.mode === "bench";
		const { solo } = this;
		const most = Math.min(devicePixelRatio, Math.max(1, 1440 / H));
		const wide = this.huds.reduce((n, _, i) => n + (solo < 0 || solo === i ? this.wide(i) : 0), 0);
		const scale = bench ? 1 : this.save.settings.scale || this.fit.scale(wide * H * most * most);
		const key = `${innerWidth}x${H}x${most * scale}x${solo}`;
		if (key === this.size) return;
		this.size = key;
		this.view.viewers.forEach((v, i) => {
			const w = this.wide(i);
			if (v.target) this.renderer.setCanvasTarget(v.target);
			if (bench) {
				this.renderer.setPixelRatio(1);
				this.renderer.setSize(2560, 1440, false);
			} else {
				this.renderer.setPixelRatio(most * scale);
				this.renderer.setSize(w, H, false);
			}
			v.pipe.scale = scale;
			const c = v.target.domElement;
			c.className = "world";
			const css = `left:${solo < 0 ? i * (w + 4) : 0}px;width:${w}px;height:${H}px${solo < 0 || solo === i ? "" : ";display:none"}`;
			c.style.cssText = css;
			const hud = this.huds[i].canvas;
			const r = Math.min(devicePixelRatio, 2);
			hud.width = Math.round(w * r);
			hud.height = Math.round(H * r);
			hud.style.cssText = css;
		});
	}
	keyName(i, a) {
		const own = this.cfg.mode === "bench" ? void 0 : this.cfg.humans[i]?.devices;
		const last = this.devices.last();
		const from = last && own?.includes(last) ? last : own?.[0];
		return from ? this.devices.label(from, a) : "";
	}
	words() {
		if (this.recount) return [];
		if (this.play) return this.play.map((t) => t[this.world.frame] ?? NEUTRAL);
		const out = [
			NEUTRAL,
			NEUTRAL,
			NEUTRAL,
			NEUTRAL
		];
		for (const m of this.minds) out[m.slot] = m.think(this.world);
		if (this.cfg.mode !== "bench") for (const h of this.cfg.humans) out[h.slot] = this.devices.read(h.devices);
		this.drill?.words(this.world, out);
		if (this.training) {
			const [a, b] = this.training.pads(this.world, out[this.cfg.humans[0].slot]);
			out[0] = a;
			out[2] = b;
		}
		return out;
	}
	step(show) {
		if (show) return this.beat();
		this.view.staging.close();
		this.advance(false);
	}
	beat(last = true) {
		const s = this.view.staging;
		this.beats++;
		s.beat(this.struck);
		this.struck = false;
		if (s.holds) this.pose();
		else if ((this.flow += s.pace) > .999) {
			this.flow = Math.max(0, this.flow - 1);
			this.advance(true, last || s.pace < 1);
		}
		this.sound.stage(s.cues, s.world, this.ears());
		this.recount?.run(s.done ? RUSH : RECOUNT);
		if (s.done && !this.ended && this.recount?.done !== false) this.finish();
	}
	pose() {
		this.view.tick();
		this.hear({
			...this.view.staging.world,
			events: []
		});
	}
	get account() {
		return this.recount ?? this;
	}
	sail(now, gap) {
		const { playback, clock } = this.cfg.live;
		const s = this.view.staging;
		const at = clock(now);
		const phase = playback.frameAt(at);
		const waits = s.t + 1 - s.span;
		this.bout = playback.bout ?? this.bout;
		if (!playback.bout || s.t < 0 && phase < waits) return this.run(gap, 1, () => {
			this.beats++;
			this.pose();
		});
		this.bank = 0;
		const { steps, alpha } = phase < 0 ? framesDue(waits, phase, this.refresh) : playback.due(at, this.refresh);
		this.part = alpha;
		if (phase < 0) return this.enter(steps);
		s.close();
		const until = this.world.frame + steps;
		playback.advance(steps, () => {
			this.beats++;
			this.steps++;
			this.present(this.world.frame === until);
			this.sound.stage(s.cues, s.world, this.ears());
			s.beat();
		});
		if (!this.world.over) return;
		const { timeline } = playback.bout;
		this.recount = new Recount(this.cfg.setup, tape(timeline, timeline.end.frame));
	}
	enter(steps) {
		const s = this.view.staging;
		for (let left = steps; left > 0; left--) {
			s.beat();
			if (left > CATCH) continue;
			this.beats++;
			this.pose();
			this.sound.stage(s.cues, s.world, this.ears());
		}
	}
	advance(show, last = true) {
		const { world, view } = this;
		const words = this.words();
		const told = JSON.stringify(this.training?.options);
		if (told !== this.told) this.note({ options: JSON.parse(this.told = told) });
		if (!world.over) words.forEach((v, i) => this.tracks[i].push(v));
		this.ledger.before(world);
		this.drill?.before(world);
		stepWorld(world, words);
		this.director?.scout(world);
		this.ledger.after(world);
		if (this.drill) this.practice(this.drill);
		this.steps++;
		this.training?.after(world);
		if (world.over === 1) this.sealed = this.seal(world, this.tracks);
		if (!this.ended && (this.cfg.clip ? world.over === AFTER || world.frame >= this.cfg.clip.until : world.over >= AFTER && !(show && view.staging.ends))) this.finish();
		if (show) this.present(last);
	}
	present(last) {
		const { world, view } = this;
		if (this.director && (this.auto || this.watched && world.over)) this.sit(this.director.follow(world));
		view.staging.watch(world);
		view.tick(last);
		for (const h of this.huds) h.tick(world);
		this.hear(view.staging.world);
	}
	ears() {
		const apart = this.solo < 0;
		return this.huds.map((h, i) => ({
			slot: h.slot,
			heading: this.view.viewers[i].follow.heading,
			bias: apart ? i ? .55 : -.55 : 0
		}));
	}
	hear(w) {
		this.sound.battle(w, this.ears(), this.huds.map((h) => this.save.settings.alerts && !this.watched && !this.view.staging.holds && !this.view.cutin.on ? h.threats : []), this.view.bodies());
		this.rumbles.forEach((r, i) => {
			const k = r.feel(w, performance.now());
			if (k) this.devices.shake(this.cfg.humans[i].devices, k);
		});
	}
	practice(d) {
		const r = d.after(this.world);
		if (r === "count") this.sound.blip("count");
		if (r === "done") this.sound.blip("done");
		if (d.done > 100 && !this.ended) this.finish();
	}
	seal(w, words) {
		const names = w.fighters.length;
		const hash = hashWorld(w);
		return {
			winner: w.winner,
			frames: w.frame,
			hash,
			replay: this.cfg.replay ?? {
				name: `${this.cfg.live ? "通信 " : ""}${names === 2 ? "1対1" : "2対2"} ${w.stage.kana}`,
				at: Date.now(),
				setup: this.cfg.setup,
				words: packWords(words),
				frames: words[0].length,
				hash,
				winner: w.winner,
				seat: this.cfg.humans[0]?.slot ?? (w.fighters.find((f) => f.team === w.winner) ?? w.fighters[0]).slot,
				rev: 0x755d947b,
				kept: false,
				...this.cfg.names ? { names: this.cfg.names } : {}
			},
			fighters: w.fighters.map((f) => ({
				slot: f.slot,
				machine: f.machine,
				dealt: f.dealt,
				kills: f.kills,
				deaths: f.deaths,
				team: f.team
			}))
		};
	}
	note(turn) {
		this.turns.push({
			at: this.tracks[0].length,
			...turn
		});
	}
	mark() {
		this.marks.push(this.cfg.live ? this.world.frame : this.tracks[0].length);
	}
	get entry() {
		const { cfg, world, tracks, marks, turns, late, refresh, devices, bout } = this;
		const { live, levels, drill, course, humans } = cfg;
		if (!humans.length || cfg.mode === "bench") return null;
		const { replay } = this.ended ?? this.sealed ?? (bout ? this.seal(bout.timeline.settledWorld, tape(bout.timeline, bout.timeline.settledFrame)) : this.seal(world, tracks));
		return replay.frames ? {
			...replay,
			at: this.born,
			mode: live ? "online" : drill ? "drill" : cfg.kind ?? cfg.mode,
			over: world.over > 0,
			own: humans.map((h) => h.slot),
			levels,
			pad: devices.lastKind === "pad",
			refresh,
			late,
			marks,
			turns,
			drill,
			course,
			online: live && bout ? {
				people: live.playback.plan.seats.map((no) => no !== null),
				delay: bout.inputDelay,
				auto: bout.decided.map((t) => Array.from({ length: replay.frames }, (_, f) => t.at(f)).filter((k) => k >= CPU_PLAYS).length)
			} : null
		} : null;
	}
	finish() {
		const { recount, world, tracks } = this;
		this.ended = recount ? this.seal(recount.world, recount.words) : this.sealed ?? this.seal(world, tracks);
	}
	lap(now) {
		const gap = this.last ? now - this.last : STEP;
		this.last = now;
		if (gap > HITCH) this.late++;
		if (gap < 60) {
			this.gaps.push(gap);
			if (this.gaps.length > 50) this.gaps.shift();
			if (this.gaps.length > 20) this.refresh = this.gaps.slice().sort((a, b) => a - b)[Math.floor(this.gaps.length / 2)];
		}
		return gap;
	}
	run(gap, speed, beat) {
		if (Math.abs(this.refresh - STEP) < .9 && gap < STEP * 1.5 && speed === 1) {
			beat(true);
			this.bank = 0;
			this.part = 1;
			return;
		}
		this.bank = Math.min(this.bank + gap * speed, STEP * 5);
		while (this.bank >= STEP) {
			this.bank -= STEP;
			beat(this.bank < STEP);
		}
		this.part = speed >= 1 && this.refresh > 17.566666666666666 ? 1 : this.bank / STEP;
	}
	frame(now, mute = false) {
		const { over, winner } = this.world;
		const before = this.beats;
		if (this.paused) this.last = 0;
		else if (this.cfg.live && !this.recount) this.sail(now, this.lap(now));
		else {
			this.struck = this.devices.struck && !this.devices.away;
			const drag = !this.view.staging.ends && over > 0 && over < 40 && winner !== 2;
			this.run(this.lap(now), this.speed * (drag ? .3 : 1), (last) => this.beat(last));
		}
		if (this.beats !== before) this.devices.settle();
		if (!mute) this.draw(this.part);
		if (++this.drawn === WARMED) this.cfg.live?.drawn();
	}
	idle(now, mute = false) {
		const { staging } = this.view;
		if (this.ended && staging.holds) this.run(this.lap(now), 1, () => {
			staging.beat();
			this.view.tick();
		});
		else this.last = 0;
		if (!mute) this.draw(this.part);
	}
	draw(part) {
		this.lay();
		const s = this.view.staging;
		const { solo } = this;
		this.boxes.update(this.world, this.training?.options.boxes ?? false);
		this.view.frame(s.holds ? part : Math.min(1, this.flow + s.pace * part), (i) => this.cfg.mode === "bench" ? 16 / 9 : this.wide(i) / innerHeight, part, (i) => solo < 0 || solo === i);
		this.huds.forEach((h, i) => {
			if (solo >= 0 && solo !== i) return;
			h.draw(this.world, this.view);
			if (i === 0 && !this.ended) this.drill?.draw(h.canvas.getContext("2d"), h.canvas.width, h.canvas.height);
			if (i === 0) this.training?.draw(h.canvas.getContext("2d"), this.world, h.canvas.width, h.canvas.height);
		});
	}
	look(d) {
		const slots = this.world.fighters.map((f) => f.slot);
		const views = this.play ? [null, ...slots] : slots;
		const to = views.at((views.indexOf(this.auto ? null : this.huds[0].slot) + d) % views.length);
		this.auto = false;
		if (typeof to === "number") this.sit(to);
		else this.guide();
	}
	sit(slot) {
		const [h, v] = [this.huds[0], this.view.viewers[0]];
		if (h.slot === slot) return;
		const f = bySlot(this.world, slot);
		this.director?.sit(slot);
		h.sit(slot);
		v.slot = slot;
		v.hurt = 0;
		v.follow.reset();
		v.follow.tick(this.world.stage, f, bySlot(this.world, f.target), []);
		this.view.staging.sit(0, slot);
	}
	resetTraining() {
		restart(this.world);
		this.note({ reset: true });
		this.training?.rewind();
		if (this.drill) this.drill.place(this.world);
		else this.snap();
	}
	snap() {
		this.view.effects.clear();
		for (const a of this.view.actors) a.snap(bySlot(this.world, a.slot));
	}
	dispose() {
		this.view.dispose();
		this.extra?.dispose();
	}
};
// src/net/bytes.ts
var LAST_FRAME = 1e5;
var MOST_FRAMES_AT_ONCE = 1e3;
var Writer = class {
	bytes = /* @__PURE__ */ new Uint8Array(512);
	view = new DataView(this.bytes.buffer);
	at = 0;
	reserve(n) {
		const at = this.at;
		this.at += n;
		if (this.at > this.bytes.length) {
			const wider = new Uint8Array(Math.max(this.bytes.length * 2, this.at));
			wider.set(this.bytes);
			this.bytes = wider;
			this.view = new DataView(wider.buffer);
		}
		return at;
	}
	byte(v) {
		const at = this.reserve(1);
		this.bytes[at] = v;
	}
	hash(v) {
		const at = this.reserve(4);
		this.view.setUint32(at, v);
	}
	time(v) {
		const at = this.reserve(8);
		this.view.setFloat64(at, v);
	}
	count(v) {
		while (v > 127) {
			this.byte(v & 127 | 128);
			v >>>= 7;
		}
		this.byte(v);
	}
	runs(from, until, word) {
		for (let f = from; f < until;) {
			const w = word(f);
			let end = f + 1;
			while (end < until && word(end) === w) end++;
			this.count(w);
			this.count(end - f);
			f = end;
		}
	}
	done() {
		return this.bytes.slice(0, this.at);
	}
};
var Reader = class {
	view;
	at = 0;
	constructor(bytes) {
		this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	}
	get left() {
		return this.view.byteLength - this.at;
	}
	byte() {
		return this.view.getUint8(this.at++);
	}
	hash() {
		this.at += 4;
		return this.view.getUint32(this.at - 4);
	}
	time() {
		this.at += 8;
		return this.view.getFloat64(this.at - 8);
	}
	count() {
		let v = 0;
		for (let k = 0; k < 35; k += 7) {
			const b = this.byte();
			v += (b & 127) * 2 ** k;
			if (b < 128) return v;
		}
		throw new RangeError("長すぎる数");
	}
	runs(from, until, put) {
		if (until > LAST_FRAME || until - from > MOST_FRAMES_AT_ONCE) throw new RangeError("広すぎる範囲");
		for (let f = from; f < until;) {
			const w = this.count();
			const end = f + this.count();
			if (end <= f || end > until) throw new RangeError("範囲の外の入力");
			for (; f < end; f++) put(f, w);
		}
	}
};
// src/net/link.ts
var SAMPLE_EVERY_MS = 500;
var SAMPLES_KEPT = 10;
var CLOCK_JUMPED_MS = 50;
var LONGEST_ROUND_TRIP_MS = 2e4;
var Link = class {
	heardAt = Number.NEGATIVE_INFINITY;
	newestSentAt = 0;
	newestReceivedAt = 0;
	samples = [];
	write(w, now) {
		w.time(now);
		w.time(this.newestSentAt);
		w.time(this.newestSentAt ? now - this.newestReceivedAt : 0);
	}
	read(r, now) {
		const sentAt = r.time();
		const echoOfOurs = r.time();
		const echoHeldFor = r.time();
		const isNewest = sentAt >= this.newestSentAt;
		this.heardAt = now;
		if (isNewest) {
			this.newestSentAt = sentAt;
			this.newestReceivedAt = now;
		}
		if (echoOfOurs > 0) this.measure(now, sentAt, now - echoOfOurs - echoHeldFor);
		return isNewest;
	}
	measure(now, sentAt, roundTrip) {
		if (!(roundTrip >= 0 && roundTrip < LONGEST_ROUND_TRIP_MS)) return;
		const clockOffset = sentAt + roundTrip / 2 - now;
		const { quickest } = this;
		if (quickest && Math.abs(clockOffset - quickest.clockOffset) > (roundTrip + quickest.roundTrip) / 2 + CLOCK_JUMPED_MS) this.samples = [];
		const last = this.samples.at(-1);
		if (!last || now - last.at > SAMPLE_EVERY_MS) {
			this.samples.push({
				at: now,
				roundTrip,
				clockOffset,
				worstRoundTrip: roundTrip
			});
			if (this.samples.length > SAMPLES_KEPT) this.samples.shift();
			return;
		}
		last.worstRoundTrip = Math.max(last.worstRoundTrip, roundTrip);
		if (roundTrip < last.roundTrip) Object.assign(last, {
			roundTrip,
			clockOffset
		});
	}
	get quickest() {
		return this.samples.reduce((best, s) => best && best.roundTrip <= s.roundTrip ? best : s, null);
	}
	get clockOffset() {
		return this.quickest?.clockOffset ?? NaN;
	}
	get oneWay() {
		return (this.quickest?.roundTrip ?? NaN) / 2;
	}
	get jitter() {
		if (!this.samples.length) return 0;
		const spreads = this.samples.map((s) => s.worstRoundTrip - s.roundTrip).sort((a, b) => a - b);
		return spreads[Math.floor(spreads.length / 2)];
	}
};
// src/net/ownline.ts
var SITE_ANSWERS_WITHIN_MS = 600;
var OwnLine = class {
	probe = null;
	probedAt = 0;
	absences = /* @__PURE__ */ new Map();
	transport;
	constructor(transport) {
		this.transport = transport;
	}
	get siteReached() {
		return this.probe?.reached ?? null;
	}
	get isInDoubt() {
		return !!this.probe && !this.siteReached;
	}
	get workedWhileOthersWereAway() {
		const answers = [...this.absences.values()].map((a) => a.ownLineWorked);
		if (answers.includes(false)) return false;
		return !answers.length || answers.includes(null) ? null : true;
	}
	awaitsAnswer(now) {
		return this.probe?.reached === null && now - this.probedAt < SITE_ANSWERS_WITHIN_MS;
	}
	watch(now, { boutCount, boutIsOn, away, isMember }) {
		const { absences } = this;
		for (const [no, a] of absences) {
			const returned = isMember(no) && !away.has(no);
			const removedBeforeThisBout = !away.has(no) && a.boutCount !== boutCount;
			if (returned || removedBeforeThisBout) absences.delete(no);
		}
		const noticed = [...away].filter(([no, { silent }]) => !absences.has(no) || silent && !absences.get(no).silent);
		for (const [no, { silent }] of noticed) absences.set(no, {
			noticedAt: now,
			boutCount,
			silent,
			ownLineWorked: null
		});
		if (!boutIsOn || !away.size) this.probe = null;
		else if (!this.probe || noticed.length) this.askSite(now);
		for (const a of absences.values()) a.ownLineWorked ??= this.siteReached ?? (this.probe && now - a.noticedAt >= SITE_ANSWERS_WITHIN_MS ? false : null);
	}
	askAgain(now) {
		if (this.probe) this.askSite(now);
	}
	forget() {
		this.probe = null;
		this.absences.clear();
	}
	askSite(now) {
		if (this.probe?.reached !== null) this.probedAt = now;
		this.probe = this.transport.probeSite();
	}
};
// src/net/pulses.ts
var COUNT_EVERY_MS = 100;
var COUNT_WRAPS_AT = 2 ** 31;
var Pulses = class {
	pulses = /* @__PURE__ */ new Map();
	pageOpenedAt;
	constructor(pageOpenedAt) {
		this.pageOpenedAt = pageOpenedAt;
	}
	listenTo(others, now) {
		this.pulses = new Map(others.map(({ id }) => [id, this.pulses.get(id) ?? {
			count: 0,
			heardAt: now,
			heardFromHost: null
		}]));
	}
	heardAt(id) {
		return this.pulses.get(id)?.heardAt ?? Number.NEGATIVE_INFINITY;
	}
	hasHeardHost(id, reign, sinceBeat) {
		const heard = this.pulses.get(id)?.heardFromHost;
		return heard?.reign === reign && heard.beat >= sinceBeat;
	}
	skipTime(ms, now) {
		for (const p of this.pulses.values()) p.heardAt = Math.min(now, p.heardAt + ms);
	}
	write(w, now, iHearHost, relayed, hearsHost) {
		const writePulse = (count, heardHost) => w.count(count * 2 + Number(heardHost));
		writePulse(Math.floor((this.pageOpenedAt + now) / COUNT_EVERY_MS) % COUNT_WRAPS_AT, iHearHost);
		w.byte(relayed.length);
		for (const { no, id } of relayed) {
			w.count(no);
			writePulse(this.pulses.get(id).count, hearsHost(id));
		}
	}
	read(r, now, { sender, isNewest, knownByNumber, reign, hostBeat }) {
		const readPulse = () => {
			const packed = r.count();
			return {
				count: packed >>> 1,
				heardAt: now,
				heardFromHost: packed & 1 ? {
					reign,
					beat: hostBeat
				} : null
			};
		};
		const own = readPulse();
		if (isNewest && this.pulses.has(sender)) this.pulses.set(sender, own);
		for (let n = r.byte(); n > 0; n--) {
			const no = r.count();
			const relayed = readPulse();
			const id = knownByNumber.find((m) => m.no === no)?.id ?? "";
			const known = this.pulses.get(id);
			if (known && relayed.count > known.count) this.pulses.set(id, relayed);
		}
	}
};
// src/net/succession.ts
var REIGNS_KEPT = 16;
var mix = (h, v) => {
	const x = Math.imul(h ^ v, 0x9e3779b1);
	return (x ^ x >>> 15) >>> 0;
};
var currentReign = (s) => s.reigns.at(-1);
function firstSuccession(host, roomOpenedAt, roomId) {
	return {
		roomOpenedAt,
		roomId,
		forgotten: 0,
		reigns: [{
			host,
			support: 1,
			nthBout: 0,
			fromFrame: 0,
			id: mix(roomId, roomOpenedAt) || 1
		}]
	};
}
function succeededBy(s, next) {
	const id = [
		next.host,
		next.support,
		next.nthBout,
		next.fromFrame
	].reduce(mix, currentReign(s).id) || 1;
	const reigns = [...s.reigns, {
		...next,
		id
	}];
	const surplus = Math.max(0, reigns.length - REIGNS_KEPT);
	return {
		...s,
		forgotten: s.forgotten + surplus,
		reigns: reigns.slice(surplus)
	};
}
function split(own, other) {
	const bothRememberFrom = Math.max(own.forgotten, other.forgotten);
	let at = Math.max(bothRememberFrom, Math.min(own.forgotten + own.reigns.length, other.forgotten + other.reigns.length));
	while (at > bothRememberFrom && own.reigns[at - 1 - own.forgotten].id !== other.reigns[at - 1 - other.forgotten].id) at--;
	return {
		lastShared: at > bothRememberFrom ? own.reigns[at - 1 - own.forgotten] : void 0,
		own: own.reigns.slice(at - own.forgotten),
		other: other.reigns.slice(at - other.forgotten)
	};
}
var bestSupportSinceSplit = (own, other) => Math.max(...split(own, other).own.map((r) => r.support));
function onlyRenewsReign(claim, current) {
	const { own: added, other: replaced } = split(claim, current);
	return !replaced.length && added.every((r) => r.host === currentReign(current).host);
}
function outranks(a, b) {
	if (a.roomOpenedAt !== b.roomOpenedAt) return a.roomOpenedAt < b.roomOpenedAt;
	if (a.roomId !== b.roomId) return a.roomId < b.roomId;
	const { lastShared, own: [x], other: [y] } = split(a, b);
	if (!x || !y) return !!x;
	const [supportOfA, supportOfB] = [bestSupportSinceSplit(a, b), bestSupportSinceSplit(b, a)];
	if (supportOfA !== supportOfB) return supportOfA > supportOfB;
	if (x.nthBout !== y.nthBout) return x.nthBout > y.nthBout;
	const followedOldHostUntil = (r) => r.host === lastShared?.host ? Number.POSITIVE_INFINITY : r.fromFrame;
	if (followedOldHostUntil(x) !== followedOldHostUntil(y)) return followedOldHostUntil(x) > followedOldHostUntil(y);
	if (x.host !== y.host) return x.host < y.host;
	return x.id < y.id;
}
function frameOfSplit(a, b, nthBout) {
	if (a.roomOpenedAt !== b.roomOpenedAt || a.roomId !== b.roomId) return Number.NEGATIVE_INFINITY;
	const { own, other } = split(a, b);
	const startsAt = (r) => r.nthBout > nthBout ? Number.POSITIVE_INFINITY : r.nthBout < nthBout ? Number.NEGATIVE_INFINITY : r.fromFrame;
	return Math.min(...[...own, ...other].map(startsAt), Number.POSITIVE_INFINITY);
}
function writeSuccession(w, s) {
	w.hash(s.roomOpenedAt);
	w.hash(s.roomId);
	w.count(s.forgotten);
	w.byte(s.reigns.length);
	for (const r of s.reigns) {
		w.count(r.host);
		w.count(r.support);
		w.count(r.nthBout);
		w.count(r.fromFrame);
		w.hash(r.id);
	}
}
function readSuccession(r) {
	const s = {
		roomOpenedAt: r.hash(),
		roomId: r.hash(),
		forgotten: r.count(),
		reigns: []
	};
	const n = r.byte();
	if (!n || n > REIGNS_KEPT) throw new RangeError("まとめ役の記録が読めない");
	for (let i = 0; i < n; i++) s.reigns.push({
		host: r.count(),
		support: r.count(),
		nthBout: r.count(),
		fromFrame: r.count(),
		id: r.hash()
	});
	return s;
}
var isUint32 = (v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 2 ** 32;
var isReign = (r) => !!r && [
	r.host,
	r.support,
	r.nthBout,
	r.fromFrame,
	r.id
].every(isUint32);
function isSuccession(v) {
	const s = v;
	return !!s && [
		s.roomOpenedAt,
		s.roomId,
		s.forgotten
	].every(isUint32) && Array.isArray(s.reigns) && s.reigns.length > 0 && s.reigns.length <= REIGNS_KEPT && s.reigns.every(isReign);
}
// src/net/room.ts
var CHECK_OWN_LINE_AFTER_MS = {
	bout: 200,
	lobby: 2500
};
var HOST_HEARD_WITHIN_MS = {
	bout: 500,
	lobby: 2500
};
var MEMBER_HEARD_WITHIN_MS = {
	bout: 600,
	lobby: 3e3
};
var LOST_AFTER_MS = {
	bout: 1200,
	lobby: 6e3
};
var GONE_AFTER_MS = 8e3;
var SEAT_IS_HELD_FOR_MS = 2e4;
var RELAY_PULSES_WITHIN_MS = 2e3;
var BEAT_EVERY_MS = {
	player: 12,
	spectator: 50,
	lobby: 200
};
var NEXT_IN_LINE_WAITS_MS = 250;
var RESEND_AFTER_MS = 300;
var ASK_AGAIN_AFTER_MS = 1e3;
var ASK_AGAIN_TO_JOIN_AFTER_MS = 2e3;
var LOADING_AT_MOST_MS = 2e4;
var AGREE_ON_RESULT_WITHIN_MS = 5e3;
var GET_READY_WITHIN_MS = 6e4;
var CHEAP_REWIND_FRAMES = 60;
var AFTER_LAST_FRAME = 2 ** 31 - 1;
var MOST_HOPS = 3;
var SPECTATOR_SUPPORT = {
	unproven: 1,
	proven: 2
};
var OUTWEIGHS_WHOLE_ROOM = 8 * SPECTATOR_SUPPORT.proven;
var PLAYER_SUPPORT = {
	unproven: OUTWEIGHS_WHOLE_ROOM,
	proven: OUTWEIGHS_WHOLE_ROOM ** 2
};
var BEAT_FROM = {
	newcomer: 0,
	sameReign: 1,
	otherReign: 2
};
function parseNote(text) {
	try {
		const note = JSON.parse(text);
		return typeof note === "object" ? note : null;
	} catch {
		return null;
	}
}
var isNumberedRequest = (v) => !!v && isCount(v.n, 2 ** 31) && !!v.request && typeof v.request === "object";
var Room = class {
	transport;
	options;
	table = null;
	bout = null;
	refused = null;
	isHost = false;
	createdAt;
	peers = /* @__PURE__ */ new Map();
	farewells = /* @__PURE__ */ new Set();
	pulses;
	ownLine;
	succession = null;
	lacksTable = false;
	tableChangedAt = 0;
	hostBeat = 0;
	hostHeardAt;
	aboutToTakeOver = false;
	claimForwardedAt = Number.NEGATIVE_INFINITY;
	followedAt = 0;
	keepsBeating = false;
	rollCall = {
		startedAt: NaN,
		hostBeat: 0
	};
	openRequests = [];
	requestCount = 0;
	requestsSentAt = Number.NEGATIVE_INFINITY;
	calledBout = -1;
	boutCalledAt = 0;
	loadedBout = 0;
	boutOverAt = 0;
	activeAt;
	wallClockLead;
	wokeAt = NaN;
	hostBeatsCountFrom = 0;
	constructor(transport, options) {
		this.transport = transport;
		this.options = options;
		this.ownLine = new OwnLine(transport);
		this.hostHeardAt = this.activeAt = this.createdAt = options.now();
		this.wallClockLead = options.wallClock() - options.now();
		this.pulses = new Pulses(this.wallClockLead);
		if (!options.openAfterMs) this.openRoom();
		transport.listen({
			connected: (id) => this.peerConnected(id),
			disconnected: (id) => void this.peers.delete(id),
			receiveLossy: (id, bytes) => this.receiveBeat(id, bytes),
			receiveReliable: (id, text) => this.receiveNote(id, text)
		});
	}
	tick() {
		const now = this.options.now();
		this.noticeSleep();
		this.activeAt = now;
		if (!this.table && !this.refused && now - this.createdAt > this.options.openAfterMs) this.openRoom();
		if (this.me) {
			this.watchOwnLine(now);
			this.tellBoutWhoIsHere(now);
			if (this.isHost) this.hostRoom(now);
			else this.takeOverWhenHostIsLost(now);
			this.reportOwnProgress();
			if (now - this.requestsSentAt > ASK_AGAIN_AFTER_MS) this.sendRequests();
			this.sendTableWhereItIsMissing(now);
		} else if (now - this.requestsSentAt > ASK_AGAIN_TO_JOIN_AFTER_MS) {
			this.requestsSentAt = now;
			for (const id of this.peers.keys()) this.askToJoin(id);
		}
		for (const peer of this.peers.values()) this.sendBeat(peer, now);
	}
	leave() {
		for (const id of this.peers.keys()) this.send(id, { k: "bye" });
		this.transport.close();
	}
	get me() {
		return this.memberWithId(this.transport.me);
	}
	get no() {
		return this.me?.no ?? -1;
	}
	get host() {
		return this.succession ? currentReign(this.succession).host : -1;
	}
	get reignCount() {
		return this.succession ? this.succession.forgotten + this.succession.reigns.length : 0;
	}
	get siteReached() {
		return this.ownLine.siteReached;
	}
	member(no) {
		return this.table?.members.find((m) => m.no === no);
	}
	memberWithId(id) {
		return this.table?.members.find((m) => m.id === id);
	}
	get others() {
		return this.table.members.filter((m) => m.id !== this.transport.me);
	}
	plays(no) {
		const { bout, seats } = this.table;
		return (bout?.seats ?? seats.map((seat) => seat.no)).includes(no);
	}
	get readyForNthBout() {
		return this.table?.seats.some((seat) => seat.no === this.no && seat.ready) ? this.table.boutCount + Number(!this.table.bout) : -1;
	}
	link(no) {
		const m = this.member(no);
		return m && this.peers.get(m.id)?.link;
	}
	get mode() {
		return this.boutIsRunning && this.bout.frameAt(this.options.now()) > 0 ? "bout" : "lobby";
	}
	silentFor(no) {
		return no === this.no ? 0 : this.options.now() - this.pulses.heardAt(this.member(no)?.id ?? "");
	}
	isHeard(no) {
		return this.silentFor(no) < LOST_AFTER_MS[this.mode];
	}
	hasLeft(no) {
		const m = this.member(no);
		return !m || this.farewells.has(m.id);
	}
	isGone(no) {
		const m = this.member(no);
		if (!m || this.hasLeft(no)) return true;
		const silence = this.silentFor(no);
		return silence > GONE_AFTER_MS || silence > LOST_AFTER_MS[this.mode] && !this.peers.has(m.id);
	}
	hearsHost(id, sinceBeat = this.hostBeatsCountFrom) {
		return this.pulses.hasHeardHost(id, currentReign(this.succession).id, sinceBeat);
	}
	get heardOthers() {
		return this.others.filter((m) => this.isHeard(m.no) && !this.hasLeft(m.no));
	}
	get hearsNobody() {
		return !this.heardOthers.length && this.others.some((m) => !this.isGone(m.no));
	}
	watchOwnLine(now) {
		const { boutCount, bout } = this.table;
		const away = /* @__PURE__ */ new Map();
		for (const { no, id } of this.others) {
			const silent = this.silentFor(no) > CHECK_OWN_LINE_AFTER_MS[this.mode];
			if (!this.hasLeft(no) && (silent || !this.hearsHost(id))) away.set(no, { silent });
		}
		this.ownLine.watch(now, {
			boutCount,
			boutIsOn: !!bout,
			away,
			isMember: (no) => !!this.member(no)
		});
	}
	send(to, note) {
		this.transport.sendReliable(to, JSON.stringify(note));
	}
	sendTowardHost(note, receivedFrom = "") {
		const host = this.member(this.host);
		const direct = host && this.peers.get(host.id);
		if (direct && this.options.now() - direct.link.heardAt < LOST_AFTER_MS[this.mode]) return this.send(host.id, note);
		if (note.hops >= MOST_HOPS) return;
		for (const id of this.peers.keys()) if (id !== receivedFrom && id !== note.id) this.send(id, {
			...note,
			hops: note.hops + 1
		});
	}
	receiveNote(from, text) {
		this.noticeSleep();
		const peer = this.peers.get(from);
		const note = parseNote(text);
		if (!peer || !note) return;
		if (note.k === "table") this.takeTable(peer, note);
		else if (note.k === "bye") this.hearFarewell(from);
		else if (note.k === "no") this.hearRefusal(note);
		else if (typeof note.id === "string" && isCount(note.hops, 4)) {
			if (this.isHost) this.answerAsHost(note);
			else if (this.me) this.sendTowardHost(note, from);
		}
	}
	answerAsHost(note) {
		if (note.k === "hello") this.admitOrRefuse(note);
		else if (note.k === "wish") this.grantRequests(note);
		else if (note.k === "claim" && isSuccession(note.claim)) this.followIfStronger(note.claim);
	}
	hearFarewell(from) {
		this.farewells.add(from);
		if (this.memberWithId(from)?.no === this.host) this.hostHeardAt = Number.NEGATIVE_INFINITY;
	}
	openRoom() {
		const { name, hands, random } = this.options;
		this.table = newTable(this.transport.me, name, hands);
		this.succession = firstSuccession(this.no, Math.floor(this.transport.siteTime() / 1e3), Math.floor(random() * 2 ** 32));
		this.isHost = true;
		this.applyTable();
	}
	peerConnected(id) {
		const link = new Link();
		link.heardAt = this.options.now();
		this.farewells.delete(id);
		this.peers.set(id, {
			id,
			link,
			reign: 0,
			revision: 0,
			tableSentAt: Number.NEGATIVE_INFINITY,
			beatSentAt: Number.NEGATIVE_INFINITY
		});
		if (!this.me) this.askToJoin(id);
	}
	askToJoin(to) {
		const { rev, name, hands } = this.options;
		this.send(to, {
			k: "hello",
			id: this.transport.me,
			hops: 0,
			rev,
			name,
			hands
		});
	}
	admitOrRefuse(note) {
		const peer = this.peers.get(note.id);
		if (note.rev !== this.options.rev) return this.refuse(note.id, { rev: this.options.rev });
		if (this.memberWithId(note.id)) return peer && this.sendTable(peer);
		if (this.table.members.length >= 8) return this.refuse(note.id, "full");
		admit(this.table, note.id, note.name, note.hands);
		this.publishTable();
	}
	refuse(id, why) {
		const via = this.peers.has(id) ? [id] : [...this.peers.keys()];
		for (const to of via) this.send(to, {
			k: "no",
			id,
			hops: 0,
			why
		});
	}
	hearRefusal(note) {
		if (note.id !== this.transport.me) {
			if (this.peers.has(note.id)) this.send(note.id, note);
			return;
		}
		if (!this.me) this.refused = note.why === "full" ? "full" : { rev: Number(note.why?.rev) };
	}
	meetOtherVersion(rev, theirMembers) {
		const ownMembers = this.table?.members.length ?? 0;
		if (ownMembers > 1 || ownMembers === 1 && theirMembers < 2 && rev > this.options.rev) return;
		this.refused = { rev };
		this.isHost = false;
		this.table = this.succession = this.bout = null;
	}
	publishTable() {
		const { bout } = this.table;
		if (bout && bout.id !== this.calledBout) {
			this.calledBout = bout.id;
			this.boutCalledAt = this.options.now();
		}
		this.table.revision++;
		for (const peer of this.peers.values()) this.sendTable(peer);
		this.applyTable();
	}
	sendTable(peer) {
		const sentAt = this.options.now();
		const t = this.table;
		peer.tableSentAt = sentAt;
		const startsAt = t.startsAt !== null && this.bout?.plan.id === t.bout?.id ? this.bout.startsAt : t.startsAt;
		this.send(peer.id, {
			k: "table",
			rev: this.options.rev,
			succession: this.succession,
			sentAt,
			table: {
				...t,
				startsAt
			}
		});
	}
	sendTableWhereItIsMissing(now) {
		if (this.lacksTable) return;
		const reign = currentReign(this.succession).id;
		for (const peer of this.peers.values()) {
			const wasJustSent = now - Math.max(peer.tableSentAt, this.tableChangedAt) < RESEND_AFTER_MS;
			const isBehind = peer.reign === reign && peer.revision < this.table.revision;
			const isBackFromReload = peer.reign === 0 && !!this.memberWithId(peer.id);
			if (!wasJustSent && (isBehind || isBackFromReload)) this.sendTable(peer);
		}
	}
	takeTable(from, { rev, succession, sentAt, table }) {
		if (rev !== this.options.rev || !isTable(table) || !isSuccession(succession) || !Number.isFinite(sentAt)) return;
		this.followIfStronger(succession, from.id);
		const isMyHostsTable = !this.isHost && currentReign(succession).id === currentReign(this.succession).id;
		const isNews = this.lacksTable || !this.table || table.revision > this.table.revision;
		if (!isMyHostsTable || !isNews) return;
		const now = this.options.now();
		if (table.startsAt !== null) table.startsAt -= Number.isNaN(from.link.clockOffset) ? sentAt - now : from.link.clockOffset;
		const isStillReady = this.lacksTable && !table.bout && this.readyForNthBout === table.boutCount + 1;
		this.table = table;
		this.lacksTable = false;
		this.hostHeardAt = now;
		const grantedUntil = this.me?.grantedUntil ?? 0;
		this.requestCount = Math.max(this.requestCount, grantedUntil);
		this.openRequests = this.openRequests.filter((r) => r.n > grantedUntil);
		this.applyTable();
		const isChangingMind = this.openRequests.some(({ request }) => request.do === "ready");
		if (isStillReady && !isChangingMind) this.request({
			do: "ready",
			ready: true
		});
	}
	applyTable() {
		const { bout: plan, startsAt, lastResult } = this.table;
		const now = this.options.now();
		this.tableChangedAt = now;
		this.pulses.listenTo(this.others, now);
		if (this.bout && ![plan?.id, lastResult?.bout].includes(this.bout.plan.id)) this.bout = null;
		const isInIt = !!this.bout && this.bout.plan.id === plan?.id && this.bout.me === this.no;
		if (!plan || startsAt === null || this.no < 0 || isInIt) return;
		this.bout = new Bout(plan, this.no, this.isHost, startsAt, () => this.options.inputDelay(this));
		this.boutOverAt = 0;
	}
	followIfStronger(claim, from = "") {
		if (!this.succession || outranks(claim, this.succession) && this.agreesToFollow(claim, from)) this.follow(claim);
	}
	agreesToFollow(claim, from) {
		if (!this.me || !this.member(this.host)) return true;
		const now = this.options.now();
		const rewind = this.undecidedFrom - frameOfSplit(this.succession, claim, this.table.boutCount);
		if (this.isHost) return this.canJoinAtOnce(claim, rewind) || this.isOutnumberedBy(claim, now);
		if (!(this.host !== this.no && now - this.hostHeardAt < LOST_AFTER_MS[this.mode])) return rewind <= CHEAP_REWIND_FRAMES;
		const hostMovedItself = [currentReign(claim).host, this.memberWithId(from)?.no].includes(this.host);
		if (!hostMovedItself) this.letHostDecide(claim, now);
		return hostMovedItself;
	}
	letHostDecide(claim, now) {
		if (now - this.claimForwardedAt <= RESEND_AFTER_MS) return;
		this.claimForwardedAt = now;
		this.sendTowardHost({
			k: "claim",
			id: this.transport.me,
			hops: 0,
			claim
		});
	}
	canJoinAtOnce(claim, rewind) {
		const theyAreProven = bestSupportSinceSplit(claim, this.succession) >= PLAYER_SUPPORT.proven;
		return !!this.table.bout && rewind <= 15 && (!this.ownLine.workedWhileOthersWereAway || theyAreProven);
	}
	isOutnumberedBy(claim, now) {
		const answerWithin = LOST_AFTER_MS[this.mode];
		if (!(now - this.rollCall.startedAt < answerWithin * 2)) this.rollCall = {
			startedAt: now,
			hostBeat: this.hostBeat + 1
		};
		const { startedAt, hostBeat } = this.rollCall;
		const unknownOrMine = [0, ...this.succession.reigns.map((r) => r.id)];
		const mayFollowMe = this.others.filter((m) => !this.isGone(m.no) && unknownOrMine.includes(this.peers.get(m.id)?.reign ?? 0));
		const answered = mayFollowMe.filter((m) => this.hearsHost(m.id, hostBeat));
		const renewed = this.claimWith(answered);
		if (outranks(renewed, claim)) {
			this.beginReign(renewed);
			return false;
		}
		return !outranks(this.claimWith(mayFollowMe), claim) || now - startedAt >= answerWithin;
	}
	follow(succession) {
		if (this.succession) this.bout?.rewindTo(Math.max(0, frameOfSplit(this.succession, succession, this.bout.plan.nthBout)), false);
		this.lacksTable ||= !this.succession || !onlyRenewsReign(succession, this.succession);
		this.succession = succession;
		this.isHost = false;
		this.hostBeat = this.hostBeatsCountFrom = 0;
		this.hostHeardAt = this.options.now();
		this.ownLine.forget();
		this.rollCall.startedAt = NaN;
	}
	beginReign(succession) {
		this.succession = succession;
		this.rollCall.startedAt = NaN;
	}
	claimWith(followers) {
		return succeededBy(this.succession, {
			host: this.no,
			support: this.supportFrom(followers),
			nthBout: this.table.boutCount,
			fromFrame: this.undecidedFrom
		});
	}
	get undecidedFrom() {
		const { boutCount, bout } = this.table;
		if (this.bout?.plan.nthBout === boutCount) return this.bout.decidedUntil;
		return bout ? 0 : AFTER_LAST_FRAME;
	}
	supportFrom(followers) {
		const proof = this.ownLine.workedWhileOthersWereAway ?? followers.length > 0 ? "proven" : "unproven";
		const supportOf = (no) => (this.plays(no) ? PLAYER_SUPPORT : SPECTATOR_SUPPORT)[proof];
		const missedTheEnd = !!this.bout && !this.bout.over && this.bout.plan.id !== this.table.bout?.id;
		const justWoke = !Number.isNaN(this.wokeAt);
		return followers.reduce((sum, { no }) => sum + supportOf(no), missedTheEnd || justWoke ? 0 : supportOf(this.no));
	}
	takeOverWhenHostIsLost(now) {
		const isNext = this.isNextHost(now);
		if (isNext && !this.aboutToTakeOver) this.ownLine.askAgain(now);
		this.aboutToTakeOver = isNext;
		const ownLineIsCut = this.hearsNobody && !this.siteReached;
		if (isNext && !this.ownLine.awaitsAnswer(now) && !ownLineIsCut) this.becomeHost(now);
	}
	isNextHost(now) {
		const { bout, heardOthers } = this;
		const lostAfter = LOST_AFTER_MS[this.mode];
		const comesBeforeMe = (m) => m.no !== this.host && (this.plays(m.no) === this.plays(this.no) ? m.no < this.no : this.plays(m.no));
		const hasMoreDecided = (m) => !!bout && now - (this.link(m.no)?.heardAt ?? Number.NEGATIVE_INFINITY) < lostAfter && bout.decidedUntil < bout.decidedUntilOf(m.no);
		const waitMs = lostAfter + heardOthers.filter(comesBeforeMe).length * NEXT_IN_LINE_WAITS_MS;
		return now - this.hostHeardAt >= waitMs && !heardOthers.some(hasMoreDecided);
	}
	becomeHost(now) {
		this.aboutToTakeOver = false;
		this.beginReign(this.claimWith([]));
		this.followedAt = this.heardOthers.length ? now : this.hostHeardAt;
		this.isHost = true;
		this.lacksTable = false;
		this.hostBeat = this.hostBeatsCountFrom = 0;
		this.boutCalledAt = now;
		this.bout?.rewindTo(this.bout.decidedUntil, true);
		this.publishTable();
		this.sendRequests();
	}
	hostRoom(now) {
		const t = this.table;
		this.hostHeardAt = now;
		this.beatWhileFollowed(now);
		this.startBoutWhenLoaded(now);
		this.closeBoutWhenAgreed(now);
		if (this.msUntilReady === 0) {
			readyEveryone(t);
			this.publishTable();
		}
		const mayReturn = ({ no }) => !this.hasLeft(no) && this.silentFor(no) < SEAT_IS_HELD_FOR_MS;
		if (this.others.filter((m) => !mayReturn(m) && removeMember(t, m.no)).length) this.publishTable();
		if (t.seats.every(({ no }) => no === null || this.silentFor(no) < LOST_AFTER_MS.bout) && callBoutWhenReady(t, this.options.random)) this.publishTable();
	}
	beatWhileFollowed(now) {
		this.keepsBeating = this.near.length > 0 || now - this.followedAt < LOST_AFTER_MS[this.mode] || this.nobodyIsLeftToDisagree;
		if (this.keepsBeating) this.hostBeat++;
		const { followers } = this;
		if (!followers.length) return;
		this.followedAt = Math.max(...followers.map((m) => this.pulses.heardAt(m.id)));
		this.wokeAt = NaN;
	}
	get near() {
		return this.others.filter((m) => this.silentFor(m.no) < MEMBER_HEARD_WITHIN_MS[this.mode]);
	}
	get followers() {
		return this.near.filter((m) => this.hearsHost(m.id));
	}
	get nobodyIsLeftToDisagree() {
		const remaining = this.others.filter((m) => !this.isGone(m.no)).length;
		return remaining === 0 || remaining === 1 && !!this.siteReached;
	}
	get msUntilReady() {
		return this.table && notReadyYet(this.table).length ? Math.max(0, this.tableChangedAt + GET_READY_WITHIN_MS - this.options.now()) : NaN;
	}
	startBoutWhenLoaded(now) {
		const t = this.table;
		if (!t.bout || t.startsAt !== null || !t.loaded.length) return;
		if (this.isWaitingForPlayers(t.loaded) && now - this.boutCalledAt < LOADING_AT_MOST_MS) return;
		t.startsAt = now + this.options.leadTime(t.bout);
		this.publishTable();
	}
	closeBoutWhenAgreed(now) {
		const t = this.table;
		if (!t.bout) return;
		if (t.wantToStop.length > 0 && t.bout.seats.every((no) => no === null || t.wantToStop.includes(no) || this.isGone(no))) {
			closeBout(t, null, this.options.random);
			return this.publishTable();
		}
		if (!this.bout?.over || this.bout.plan.id !== t.bout.id) return;
		this.boutOverAt ||= now;
		const result = this.bout.result();
		const agreed = t.results.filter((r) => sameResult(r.result, result)).map((r) => r.no);
		if (this.isWaitingForPlayers(agreed) && now - this.boutOverAt < AGREE_ON_RESULT_WITHIN_MS) return;
		closeBout(t, result, this.options.random);
		this.publishTable();
	}
	isWaitingForPlayers(answered) {
		return this.table.bout.seats.some((no) => no !== null && this.isHeard(no) && !answered.includes(no));
	}
	get hasOpenRequests() {
		return this.openRequests.length > 0;
	}
	request(request) {
		this.openRequests.push({
			n: ++this.requestCount,
			request
		});
		this.sendRequests();
	}
	sendRequests() {
		if (!this.openRequests.length || !this.me) return;
		this.requestsSentAt = this.options.now();
		const note = {
			k: "wish",
			id: this.transport.me,
			hops: 0,
			asked: this.openRequests
		};
		if (!this.isHost) return this.sendTowardHost(note);
		this.openRequests = [];
		this.grantRequests(note);
	}
	grantRequests({ id, asked }) {
		const m = this.memberWithId(id);
		if (!m || !Array.isArray(asked)) return;
		const grantedBefore = m.grantedUntil;
		for (const { n, request } of asked.filter(isNumberedRequest)) {
			if (n <= m.grantedUntil) continue;
			m.grantedUntil = n;
			if (!(request.do === "finish" && request.reign !== currentReign(this.succession).id)) applyRequest(this.table, m, request, this.host);
		}
		if (m.grantedUntil > grantedBefore) this.publishTable();
	}
	reportLoaded(bout) {
		this.loadedBout = bout;
		this.reportOwnProgress();
	}
	reportOwnProgress() {
		const { no, table } = this;
		if (!table?.bout || no < 0) return;
		const { id } = table.bout;
		if (this.loadedBout === id && !table.loaded.includes(no)) this.insist({
			do: "loaded",
			bout: id
		});
		const result = this.bout?.over && this.bout.plan.id === id ? this.bout.result() : null;
		if (!result) this.openRequests = this.openRequests.filter((r) => r.request.do !== "finish");
		else if (!this.table.results.some((r) => r.no === no && sameResult(r.result, result))) this.insist({
			do: "finish",
			result,
			reign: currentReign(this.succession).id
		});
	}
	insist(request) {
		const asked = this.openRequests.find((r) => r.request.do === request.do);
		if (asked && JSON.stringify(asked.request) === JSON.stringify(request)) return;
		this.openRequests = this.openRequests.filter((r) => r !== asked);
		this.request(request);
	}
	get boutIsRunning() {
		return !!this.bout && !this.bout.over && this.bout.plan.id === this.table?.bout?.id;
	}
	advanceBout(to, read) {
		const now = this.options.now();
		if (this.isHost && this.siteReached && !this.followers.some((m) => this.plays(m.no))) this.bout.countOwnInputs(now);
		return this.bout.advance(now, to, read, this.jury(now));
	}
	settleBout() {
		const now = this.options.now();
		this.bout.settle(now, this.jury(now));
	}
	jury(now) {
		if (!(this.isHost && this.bout.plan.nthBout === this.table.boutCount)) return null;
		const witnesses = /* @__PURE__ */ new Set([this.no]);
		let isFollowed = false;
		for (const peer of this.peers.values()) {
			const no = this.memberWithId(peer.id)?.no;
			const silence = now - peer.link.heardAt;
			if (no === void 0 || silence > LOST_AFTER_MS.bout) continue;
			witnesses.add(no);
			isFollowed ||= silence < HOST_HEARD_WITHIN_MS.bout && this.hearsHost(peer.id);
		}
		if (isFollowed) return {
			witnesses,
			hostIsAlone: false
		};
		const hostIsAlone = this.nobodyIsLeftToDisagree && now - this.followedAt > LOST_AFTER_MS.bout;
		return hostIsAlone ? {
			witnesses,
			hostIsAlone
		} : null;
	}
	tellBoutWhoIsHere(now) {
		if (!this.bout) return;
		const otherPlayers = this.bout.plan.seats.filter((no) => no !== null && no !== this.no);
		this.bout.goneMembers = new Set(otherPlayers.filter((no) => this.isGone(no)));
		this.bout.heardMembers = new Set(this.ownLine.isInDoubt ? [] : otherPlayers.filter((no) => this.isHeard(no)));
		if (this.ownLine.isInDoubt && this.hearsNobody) this.bout.hearNothingSince(now - Math.min(...this.others.map((m) => this.silentFor(m.no))), now);
	}
	noticeSleep() {
		const now = this.options.now();
		const wallClockLead = this.options.wallClock() - now;
		const stoodStillFor = now - this.activeAt;
		const pageWasFrozen = stoodStillFor > LOST_AFTER_MS[this.mode];
		const clockStoppedInSleep = wallClockLead - this.wallClockLead > LOST_AFTER_MS.bout;
		this.wallClockLead = wallClockLead;
		if (pageWasFrozen) {
			this.activeAt = now;
			this.pulses.skipTime(stoodStillFor, now);
		}
		if (pageWasFrozen || clockStoppedInSleep) this.forgetWhoFollowed(now);
	}
	forgetWhoFollowed(now) {
		this.wokeAt = now;
		this.hostBeatsCountFrom = this.hostBeat + 1;
		if (!this.isHost) this.hostHeardAt = now;
	}
	sendBeat(peer, now) {
		const to = this.memberWithId(peer.id)?.no;
		if (now - peer.beatSentAt < this.beatEveryMs(to)) return;
		peer.beatSentAt = now;
		const w = new Writer();
		peer.link.write(w, now);
		if (!this.me) w.byte(BEAT_FROM.newcomer);
		else {
			this.writeReign(w, peer);
			w.count(this.hostBeat);
			const iHearHost = this.isHost ? this.keepsBeating : this.host !== this.no && now - this.hostHeardAt < HOST_HEARD_WITHIN_MS[this.mode];
			this.pulses.write(w, now, iHearHost, this.others.filter((m) => this.silentFor(m.no) < RELAY_PULSES_WITHIN_MS), (id) => this.hearsHost(id));
			if (this.bout && to !== void 0) this.bout.write(w, to);
		}
		this.transport.sendLossy(peer.id, w.done());
	}
	beatEveryMs(to) {
		const { bout } = this;
		if (!bout) return BEAT_EVERY_MS.lobby;
		const { id, seats } = bout.plan;
		if (this.table?.bout?.id === id) return seats.includes(this.no) && seats.includes(to) ? BEAT_EVERY_MS.player : BEAT_EVERY_MS.spectator;
		const theirs = bout.decidedUntilOf(to);
		return theirs > 0 && theirs < bout.decidedUntil ? BEAT_EVERY_MS.spectator : BEAT_EVERY_MS.lobby;
	}
	writeReign(w, peer) {
		const { id } = currentReign(this.succession);
		if (peer.reign === id) w.byte(BEAT_FROM.sameReign);
		else {
			w.byte(BEAT_FROM.otherReign);
			w.hash(this.options.rev);
			w.byte(this.table.members.length);
			writeSuccession(w, this.succession);
		}
		w.hash(id);
		w.count(this.lacksTable ? 0 : this.table.revision);
	}
	receiveBeat(from, bytes) {
		const peer = this.peers.get(from);
		if (!peer) return;
		try {
			this.readBeat(peer, new Reader(bytes));
		} catch (e) {
			if (!(e instanceof RangeError)) throw e;
		}
	}
	readBeat(peer, r) {
		this.noticeSleep();
		const now = this.options.now();
		const isNewest = peer.link.read(r, now);
		const beatFrom = r.byte();
		let claim = null;
		if (beatFrom === BEAT_FROM.otherReign) {
			const rev = r.hash();
			const theirMembers = r.byte();
			if (rev !== this.options.rev) return this.meetOtherVersion(rev, theirMembers);
			claim = readSuccession(r);
		}
		const isMember = beatFrom !== BEAT_FROM.newcomer;
		const reign = isMember ? r.hash() : 0;
		const revision = isMember ? r.count() : 0;
		if (isNewest) Object.assign(peer, {
			reign,
			revision
		});
		if (!isMember || !this.me) return;
		if (isNewest && claim) this.followIfStronger(claim, peer.id);
		const sameReign = reign === currentReign(this.succession).id;
		const hostBeat = r.count();
		if (sameReign && !this.isHost && hostBeat > this.hostBeat) this.hearHostBeat(hostBeat, now);
		this.pulses.read(r, now, {
			sender: peer.id,
			isNewest,
			knownByNumber: sameReign ? this.others : [],
			reign,
			hostBeat
		});
		const sender = this.memberWithId(peer.id)?.no;
		if (sender !== void 0 && this.bout && r.left && r.hash() === this.bout.plan.id) this.bout.read(r, sender, sameReign, peer.link.clockOffset, now);
	}
	hearHostBeat(hostBeat, now) {
		this.hostBeat = hostBeat;
		this.hostHeardAt = now;
		if (now - this.wokeAt > LOST_AFTER_MS.bout) this.wokeAt = NaN;
	}
};
// src/app/party.ts
var RELAYS_SILENT_AFTER_MS = 6e3;
var NOBODY_FOUND_AFTER_MS = 12e3;
var START_MARGIN_MS = 900;
var BACK_WHEN_HEARD_WITHIN_MS = 600;
var FULL_BARS = 3;
var FULL_BARS_WITHIN_FRAMES = 2.5;
var TWO_BARS_WITHIN_FRAMES = 4.5;
var nameOf$1 = (m, hand = -1) => `${m.name || `ゲスト${m.no}`}${hand >= 0 && m.hands.length > 1 ? ` ${hand + 1}P` : ""}`;
var framesAway = (room, no) => {
	const link = room.link(no);
	return link ? (link.oneWay + link.jitter) / FRAME_MS : NaN;
};
var isRematch = (plan) => plan.nthBout > 1;
var leadTime = (plan) => START_MARGIN_MS + (isRematch(plan) ? OPENING.brief : OPENING.full) * FRAME_MS;
function fairInputDelay(room) {
	const t = room.table;
	const others = (t.bout?.seats ?? t.seats.map((seat) => seat.no)).filter((no) => no !== null && no !== room.no);
	if (!others.length) return 0;
	const farthest = Math.max(...others.map((no) => framesAway(room, no)));
	return Number.isNaN(farthest) ? 4 : Math.max(1, Math.min(4, Math.ceil(farthest) + 1));
}
var Party = class {
	code;
	hands;
	room = null;
	playback = null;
	resultOverturned = false;
	options;
	connection = null;
	connectedAt = 0;
	failed = false;
	closed = false;
	movingToVersion = null;
	enteredBout = -1;
	boutUnderwayOnArrival = void 0;
	sitsOutNext = false;
	whereabouts = /* @__PURE__ */ new Map();
	constructor(options) {
		this.options = options;
		this.code = options.code;
		this.hands = options.hands.map((h) => ({ ...h }));
		options.connect(options.code, options.founder).then((connection) => this.enterRoom(connection), (e) => {
			console.warn(e);
			this.failed = true;
		});
	}
	enterRoom(connection) {
		if (this.closed) return connection.close();
		const { rev, name, openAfterMs, inputDelay, now, wallClock, random } = this.options;
		this.connection = connection;
		this.connectedAt = now();
		this.room = new Room(connection, {
			rev,
			name,
			hands: this.hands,
			openAfterMs,
			leadTime,
			inputDelay: (room) => inputDelay || fairInputDelay(room),
			now,
			wallClock,
			random
		});
	}
	close() {
		this.closed = true;
		if (this.room) this.room.leave();
		else this.connection?.close();
	}
	tick() {
		const { room, connection } = this;
		if (!room || !connection) return [];
		connection.reopenSilentRelays();
		room.tick();
		this.moveToVersionOfRoom(room);
		this.resultOverturned = !!this.playback?.resultOverturned(this.options.now());
		const { me, table } = room;
		if (!me || !table) return [];
		if (this.boutUnderwayOnArrival === void 0) this.boutUnderwayOnArrival = table.bout?.id ?? null;
		if (this.sitsOutNext && !table.bout) {
			this.sitsOutNext = false;
			me.hands.forEach((_, hand) => this.request({
				do: "watch",
				hand
			}));
		}
		if (!room.hasOpenRequests) me.hands.forEach(({ machine, burst }, i) => this.hands[i] = {
			machine,
			burst
		});
		return this.newsOf(room, table.members);
	}
	moveToVersionOfRoom({ refused }) {
		if (!refused || refused === "full" || this.movingToVersion !== null) return;
		this.movingToVersion = true;
		this.options.moveToVersion(refused.rev).then((moved) => this.movingToVersion = moved);
	}
	newsOf(room, members) {
		const news = [];
		const justArrived = !this.whereabouts.size;
		for (const m of members) {
			const was = this.whereabouts.get(m.id)?.at;
			const isHeard = was === "lost" ? room.silentFor(m.no) < BACK_WHEN_HEARD_WITHIN_MS : room.isHeard(m.no);
			const at = room.hasLeft(m.no) ? "left" : isHeard ? "here" : "lost";
			const name = nameOf$1(m);
			if (was !== at && !justArrived) news.push({
				what: at !== "here" ? at : was === "lost" ? "back" : "join",
				name
			});
			this.whereabouts.set(m.id, {
				name,
				at
			});
		}
		for (const [id, { name, at }] of this.whereabouts) {
			if (members.some((m) => m.id === id)) continue;
			this.whereabouts.delete(id);
			if (at === "here") news.push({
				what: "left",
				name
			});
		}
		return news;
	}
	get stage() {
		const { room } = this;
		if (!room) return this.failed ? "failed" : "reaching";
		if (room.me) return "in";
		if (!room.refused) return "seeking";
		return this.movingToVersion ? "reaching" : "refused";
	}
	get trouble() {
		const { connection, room, stage } = this;
		if (!connection || !room) return null;
		const waited = this.options.now() - this.connectedAt;
		if (waited > RELAYS_SILENT_AFTER_MS && !connection.relays.open) return "relay";
		const reachedThroughOthers = room.table?.members.filter((m) => m.no !== room.no && !room.link(m.no)).length ?? 0;
		if (connection.unconnected > reachedThroughOthers) return connection.refusingSide ?? "direct";
		return stage === "seeking" && waited > NOBODY_FOUND_AFTER_MS && !this.foundSomeone ? "nobody" : null;
	}
	get foundSomeone() {
		return !!this.connection?.foundSomeone;
	}
	get isAlone() {
		return this.room?.table?.members.length === 1;
	}
	openRoomHere() {
		if (this.room) this.room.options.openAfterMs = 0;
	}
	get displayState() {
		const { room } = this;
		return [
			this.stage,
			this.trouble,
			this.foundSomeone,
			this.secondsUntilReady,
			room?.table?.revision,
			room?.hasOpenRequests,
			room?.isHost,
			...(room?.table?.members ?? []).map((m) => `${m.no}:${this.bars(m.no)}`)
		].join();
	}
	get secondsUntilReady() {
		return Math.ceil((this.room?.msUntilReady ?? NaN) / 1e3);
	}
	get countdown() {
		return this.secondsUntilReady >= 0 ? `あと${this.secondsUntilReady}秒` : "";
	}
	get tabTitle() {
		if (this.stage !== "in") return "";
		return !this.isReady && this.countdown || `${this.room.table.members.length}人`;
	}
	bars(no) {
		const { room } = this;
		if (!room || no === room.no) return FULL_BARS;
		if (!room.isHeard(no)) return 0;
		const away = framesAway(room, no);
		return away <= FULL_BARS_WITHIN_FRAMES ? FULL_BARS : away <= TWO_BARS_WITHIN_FRAMES ? 2 : 1;
	}
	names(plan, onlyHeard = false) {
		return Object.fromEntries(SEATS.flatMap((slot) => {
			if (!plan.setup.slots[slot]) return [];
			const no = plan.seats[slot] ?? null;
			const m = no === null ? void 0 : this.room.member(no);
			return [[slot, m && (!onlyHeard || this.bars(m.no)) ? nameOf$1(m, plan.hands[slot]) : "CPU"]];
		}));
	}
	signals() {
		const { playback, room } = this;
		if (!playback || !room) return [];
		const { seats } = playback.plan;
		const ownSide = (playback.seats[0] ?? 0) >> 1;
		return room.table.members.filter((m) => m.no !== room.no && seats.includes(m.no)).map((m) => ({
			name: nameOf$1(m),
			bars: this.bars(m.no),
			own: seats.indexOf(m.no) >> 1 === ownSide
		}));
	}
	request(request) {
		if (request.do === "pick") this.hands[request.hand] = { ...request.pick };
		this.room.request(request);
	}
	showMachines(hands) {
		hands.forEach((pick, hand) => {
			const { machine, burst } = this.hands[hand];
			if (machine !== pick.machine || burst !== pick.burst) this.request({
				do: "pick",
				hand,
				pick
			});
		});
	}
	get canChangeMachines() {
		return this.stage === "in" && !this.isReady && !this.playing;
	}
	get isReady() {
		const { room } = this;
		return !!room?.table?.seats.some((seat) => seat.no === room.no && seat.ready);
	}
	seatOf(hand) {
		const { room } = this;
		return room?.table ? seatOf(room.table, room.no, hand) : -1;
	}
	sitOutAfterBout() {
		this.sitsOutNext = true;
	}
	get plan() {
		return this.room?.table?.bout ?? null;
	}
	get playing() {
		return !!this.plan?.seats.includes(this.room.no);
	}
	get boutToEnter() {
		if (this.resultOverturned) return this.playback.plan;
		const { plan } = this;
		if (!plan || !this.room.me || plan.id === this.enteredBout) return null;
		return this.playing || plan.id !== this.boutUnderwayOnArrival ? plan : null;
	}
	enterBout(plan, read) {
		this.enteredBout = plan.id;
		this.resultOverturned = false;
		this.playback = new Playback(this.room, plan, read);
		return this.playback;
	}
	watchOngoingBout() {
		this.enteredBout = -1;
		this.boutUnderwayOnArrival = null;
	}
	leaveBout() {
		this.playback = null;
		this.resultOverturned = false;
	}
	get calledOff() {
		const { playback, room } = this;
		if (!playback || playback.over || playback.bout || this.plan?.id === playback.plan.id) return null;
		return (room?.table?.boutCount ?? 0) > playback.plan.nthBout ? "missed" : "stopped";
	}
	get isCutOff() {
		const { plan, room } = this;
		const others = this.playing ? room.table.members.filter((m) => m.no !== room.no && plan.seats.includes(m.no) && !room.hasLeft(m.no)) : [];
		if (!others.length || others.some((m) => room.isHeard(m.no))) return false;
		return !(room.siteReached ?? others.length < 2);
	}
	get stillLoading() {
		const { plan } = this;
		const t = this.room?.table;
		if (!plan || !t) return [];
		return t.members.filter((m) => plan.seats.includes(m.no) && !t.loaded.includes(m.no)).map((m) => nameOf$1(m));
	}
};
// src/app/screens/app.ts
var keyOf = (app) => (a) => app.devices.label(app.devices.last() ?? "keysA", a);
var minutes = (frames) => `${Math.floor(frames / 3600)}分${String(Math.floor(frames / 60) % 60).padStart(2, "0")}秒`;
// src/ui/diagram.ts
var SHORT = {
	up: "↑",
	down: "↓",
	left: "←",
	right: "→",
	shot: "射撃",
	melee: "格闘",
	jump: "ジャンプ",
	search: "サーチ",
	sub: "サブ",
	spShot: "特射",
	spMelee: "特格",
	burst: "覚醒",
	order: "指示",
	pause: "ポーズ"
};
var run = (codes) => codes.split(" ").map((c) => [c, 1]);
var MAIN = [
	[["Escape", 1.4], ["", 13.6]],
	[...run("Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal IntlYen"), ["Backspace", 1]],
	[
		["Tab", 1.5],
		...run("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight"),
		["Enter", 1.5]
	],
	[
		["CapsLock", 1.8],
		...run("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash"),
		["", 1.2]
	],
	[
		["ShiftLeft", 2.3],
		...run("KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash IntlRo"),
		["ShiftRight", 1.7]
	],
	[
		["ControlLeft", 1.5],
		["MetaLeft", 1.1],
		["AltLeft", 1.3],
		["NonConvert", 1.3],
		["Space", 3.6],
		["Convert", 1.2],
		["KanaMode", 1.2],
		["AltRight", 1.3],
		["ContextMenu", 1.1],
		["ControlRight", 1.4]
	]
];
var ARROWS = [
	[
		"ArrowUp",
		16.4,
		4
	],
	[
		"ArrowLeft",
		15.4,
		5
	],
	[
		"ArrowDown",
		16.4,
		5
	],
	[
		"ArrowRight",
		17.4,
		5
	]
];
var NUMPAD = [
	[
		"NumLock",
		0,
		1,
		1,
		1
	],
	[
		"NumpadDivide",
		1,
		1,
		1,
		1
	],
	[
		"NumpadMultiply",
		2,
		1,
		1,
		1
	],
	[
		"NumpadSubtract",
		3,
		1,
		1,
		1
	],
	[
		"Numpad7",
		0,
		2,
		1,
		1
	],
	[
		"Numpad8",
		1,
		2,
		1,
		1
	],
	[
		"Numpad9",
		2,
		2,
		1,
		1
	],
	[
		"NumpadAdd",
		3,
		2,
		1,
		2
	],
	[
		"Numpad4",
		0,
		3,
		1,
		1
	],
	[
		"Numpad5",
		1,
		3,
		1,
		1
	],
	[
		"Numpad6",
		2,
		3,
		1,
		1
	],
	[
		"Numpad1",
		0,
		4,
		1,
		1
	],
	[
		"Numpad2",
		1,
		4,
		1,
		1
	],
	[
		"Numpad3",
		2,
		4,
		1,
		1
	],
	[
		"NumpadEnter",
		3,
		4,
		1,
		2
	],
	[
		"Numpad0",
		0,
		5,
		2,
		1
	],
	[
		"NumpadDecimal",
		2,
		5,
		1,
		1
	]
];
function keyboardSvg(b, id, on) {
	const mine = /* @__PURE__ */ new Map();
	const theirs = new Set(Object.values(b[id === "keysA" ? "keysB" : "keysA"]));
	for (const [a, code] of Object.entries(b[id])) if (code) mine.set(code, a);
	const U = 40;
	const drawn = /* @__PURE__ */ new Set();
	const cap = (code, x, y, w, h) => {
		if (!code) return "";
		drawn.add(code);
		const a = mine.get(code);
		const kind = a === void 0 ? theirs.has(code) ? "other" : "" : a === on ? "on" : "used";
		const box = `<rect x="${(x * U + 2).toFixed(1)}" y="${y * U + 2}" width="${(w * U - 4).toFixed(1)}" height="${h * U - 4}" />`;
		const mid = (x + w / 2) * U;
		if (!a) return `<g class="${kind}">${box}</g>`;
		const name = keyName(code).replace("テンキー ", "");
		return `<g class="${kind}">${box}<text class="cap" x="${mid}" y="${y * U + 15}">${esc(name)}</text><text x="${mid}" y="${(y + h) * U - 9}" ${SHORT[a].length > 2 && w < 1.4 ? `textLength="${w * U - 8}" lengthAdjust="spacingAndGlyphs"` : ""}>${SHORT[a]}</text></g>`;
	};
	return `<svg class="board" preserveAspectRatio="xMinYMid" viewBox="-2 -2 916 244" role="img" aria-label="キーの配置">${MAIN.map((line, y) => {
		let x = 0;
		return line.map(([c, w]) => {
			const s = cap(c, x, y, w, 1);
			x += w;
			return s;
		}).join("");
	}).join("")}${[...ARROWS.map(([c, x, y]) => cap(c, x, y, 1, 1)), ...NUMPAD.map(([c, x, y, w, h]) => cap(c, 18.8 + x, y, w, h))].join("")}${[...mine].filter(([code]) => !drawn.has(code)).map(([code, a], i) => `<text class="away" x="${80 + i * 5 * U}" y="26">${esc(keyName(code))} ${SHORT[a]}</text>`).join("")}</svg>`;
}
function padSvg(set, make, on) {
	const swap = make === "playstation";
	const cross = swap ? {
		x: 205,
		y: 96
	} : {
		x: 252,
		y: 158
	};
	const left = swap ? {
		x: 252,
		y: 158
	} : {
		x: 205,
		y: 96
	};
	const spots = {
		b6: {
			x: 205,
			y: 14,
			w: 54,
			h: 16
		},
		b4: {
			x: 205,
			y: 38,
			w: 66,
			h: 12
		},
		b7: {
			x: 455,
			y: 14,
			w: 54,
			h: 16
		},
		b5: {
			x: 455,
			y: 38,
			w: 66,
			h: 12
		},
		b8: {
			x: 296,
			y: 92,
			r: 7
		},
		b9: {
			x: 364,
			y: 92,
			r: 7
		},
		b16: {
			x: 330,
			y: 74,
			r: 8
		},
		b10: {
			...left,
			r: 24
		},
		b11: {
			x: 408,
			y: 158,
			r: 24
		},
		b3: {
			x: 455,
			y: 72,
			r: 11
		},
		b0: {
			x: 455,
			y: 120,
			r: 11
		},
		b2: {
			x: 431,
			y: 96,
			r: 11
		},
		b1: {
			x: 479,
			y: 96,
			r: 11
		},
		b12: {
			x: cross.x,
			y: cross.y - 15,
			w: 13,
			h: 16
		},
		b13: {
			x: cross.x,
			y: cross.y + 15,
			w: 13,
			h: 16
		},
		b14: {
			x: cross.x - 15,
			y: cross.y,
			w: 16,
			h: 13
		},
		b15: {
			x: cross.x + 15,
			y: cross.y,
			w: 16,
			h: 13
		}
	};
	const of = /* @__PURE__ */ new Map();
	for (const [a, code] of Object.entries(set)) if (code) of.set(code, [...of.get(code) ?? [], a]);
	const lit = (code) => on && set[on] === code ? "on" : of.has(code) ? "used" : "";
	const shape = Object.entries(spots).map(([code, s]) => s.r ? `<circle class="${lit(code)}" cx="${s.x}" cy="${s.y}" r="${s.r}" />` : `<rect class="${lit(code)}" x="${s.x - s.w / 2}" y="${s.y - s.h / 2}" width="${s.w}" height="${s.h}" />`).join("");
	const lever = [
		"up",
		"down",
		"left",
		"right"
	].every((a) => /^b1[2-5]$/.test(set[a]));
	const leftSide = [
		"b6",
		"b4",
		...lever ? [] : [
			"b12",
			"b14",
			"b15",
			"b13"
		],
		"b10"
	].filter((c) => of.has(c));
	const rightSide = [
		"b7",
		"b5",
		"b3",
		"b2",
		"b1",
		"b0",
		"b11"
	].filter((c) => of.has(c));
	const call = (list, right) => list.sort((p, q) => spots[p].y - spots[q].y).map((code, i) => {
		const s = spots[code];
		const y = 16 + i * 190 / Math.max(7, list.length);
		const x = right ? 560 : 100;
		const from = right ? s.x + (s.r ?? s.w / 2) : s.x - (s.r ?? s.w / 2);
		const side = right ? "start" : "end";
		const names = of.get(code).map((a) => SHORT[a]).join(" ");
		return `<g class="${lit(code)}"><path d="M${from} ${s.y}L${right ? x - 26 : x + 26} ${y}H${right ? x - 6 : x + 6}" /><text class="${side}" x="${x}" y="${y + 5}">${right ? `<tspan class="cap">${esc(buttonName(code, make))}</tspan> ${names}` : `${names} <tspan class="cap">${esc(buttonName(code, make))}</tspan>`}</text></g>`;
	}).join("");
	const middle = [
		"b8",
		"b9",
		"b16"
	].filter((c) => of.has(c)).map((code) => {
		const { x, y } = spots[code];
		return `<g class="${lit(code)}"><text class="mid" x="${x}" y="${y - 15}">${of.get(code).map((a) => SHORT[a]).join(" ")}</text><text class="mid cap" x="${x}" y="${y + 23}">${esc(buttonName(code, make))}</text></g>`;
	}).join("");
	const way = !!on && [
		"up",
		"down",
		"left",
		"right"
	].includes(on);
	const move = `<text class="end${way ? " on" : ""}" x="100" y="205">レバー 十字か左スティック</text>`;
	return `<svg class="board pad" viewBox="-110 -4 880 222" role="img" aria-label="パッドの配置"><path class="body" d="M172 50Q330 34 488 50Q520 54 532 100L548 184Q552 214 522 212Q496 210 478 184H182Q164 210 138 212Q108 214 112 184L128 100Q140 54 172 50Z" />${shape}<circle class="${lever ? way ? "on" : "used" : ""}" cx="${left.x}" cy="${left.y}" r="14" /><circle cx="408" cy="158" r="14" />${middle}${call(leftSide, false)}${call(rightSide, true)}${lever ? move : ""}</svg>`;
}
// src/ui/follows.ts
var all = [
	[
		{
			"id": "halyard.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.main",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [31],
						"damage": 54
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 41,
						"hits": [49],
						"damage": 53
					}
				],
				"damage": 179,
				"frames": 49,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "halyard.main",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [31],
						"damage": 54
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 40,
						"hits": [52],
						"damage": 32
					},
					{
						"id": "halyard.lift",
						"by": "fork",
						"lead": null,
						"at": 61,
						"hits": [70],
						"damage": 26
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 84,
						"hits": [92],
						"damage": 25
					}
				],
				"damage": 209,
				"frames": 92,
				"reach": 80
			}
		},
		{
			"id": "halyard.main.sail",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.main.sail",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 54
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [39],
						"damage": 53
					}
				],
				"damage": 183,
				"frames": 39,
				"reach": 90
			},
			"full": {
				"beats": [
					{
						"id": "halyard.main.sail",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 54
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 30,
						"hits": [42],
						"damage": 32
					},
					{
						"id": "halyard.lift",
						"by": "fork",
						"lead": null,
						"at": 51,
						"hits": [60],
						"damage": 26
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 74,
						"hits": [82],
						"damage": 25
					}
				],
				"damage": 213,
				"frames": 82,
				"reach": 90
			}
		},
		{
			"id": "halyard.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.sub",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0, 2],
						"damage": 88
					},
					{
						"id": "halyard.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 55
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": "step",
						"at": 35,
						"hits": [49],
						"damage": 34
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 59,
						"hits": [67],
						"damage": 26
					}
				],
				"damage": 203,
				"frames": 67,
				"reach": 130
			},
			"full": null
		},
		{
			"id": "halyard.sub.side",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.sub.side",
						"by": "open",
						"lead": null,
						"at": -70,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 63
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [39],
						"damage": 66
					}
				],
				"damage": 193,
				"frames": 39,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "halyard.sub.side",
						"by": "open",
						"lead": null,
						"at": -70,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 63
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 30,
						"hits": [42],
						"damage": 40
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 53,
						"hits": [64],
						"damage": 46
					},
					{
						"id": "halyard.f",
						"by": "route",
						"lead": null,
						"at": 78,
						"hits": [88],
						"damage": 16
					},
					{
						"id": "halyard.f",
						"by": "chain",
						"lead": null,
						"at": 97,
						"hits": [108],
						"damage": 23
					}
				],
				"damage": 252,
				"frames": 108,
				"reach": 80
			}
		},
		{
			"id": "halyard.sub.sail",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.sub.sail",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 46
					},
					{
						"id": "halyard.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [24],
						"damage": 56
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [42],
						"damage": 63
					}
				],
				"damage": 165,
				"frames": 42,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "halyard.sub.sail",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 46
					},
					{
						"id": "halyard.f",
						"by": "open",
						"lead": null,
						"at": 21,
						"hits": [36],
						"damage": 39
					},
					{
						"id": "halyard.f",
						"by": "chain",
						"lead": null,
						"at": 45,
						"hits": [56],
						"damage": 67
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 70,
						"hits": [82],
						"damage": 40
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 92,
						"hits": [100],
						"damage": 34
					}
				],
				"damage": 226,
				"frames": 100,
				"reach": 110
			}
		},
		{
			"id": "halyard.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.spmelee",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0, 1],
						"damage": 100
					},
					{
						"id": "halyard.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [24],
						"damage": 39
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [42],
						"damage": 37
					}
				],
				"damage": 176,
				"frames": 42,
				"reach": 58
			},
			"full": null
		},
		{
			"id": "halyard.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [21],
						"damage": 52
					},
					{
						"id": "halyard.lift",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [39],
						"damage": 47
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 53,
						"hits": [61],
						"damage": 56
					}
				],
				"damage": 231,
				"frames": 61,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "halyard.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [21],
						"damage": 52
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 32,
						"hits": [43],
						"damage": 63
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 57,
						"hits": [69],
						"damage": 38
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 78,
						"hits": [90],
						"damage": 20
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 99,
						"hits": [111],
						"damage": 19
					}
				],
				"damage": 268,
				"frames": 111,
				"reach": 0
			}
		},
		{
			"id": "halyard.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.f",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 48
					},
					{
						"id": "halyard.f",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [20],
						"damage": 85
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 34,
						"hits": [46],
						"damage": 55
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 56,
						"hits": [64],
						"damage": 55
					}
				],
				"damage": 243,
				"frames": 64,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "halyard.f",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 48
					},
					{
						"id": "halyard.f",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [20],
						"damage": 85
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 34,
						"hits": [46],
						"damage": 55
					},
					{
						"id": "halyard.rush",
						"by": "fork",
						"lead": null,
						"at": 56,
						"hits": [
							64,
							82,
							100,
							118,
							136,
							166
						],
						"damage": 101
					}
				],
				"damage": 289,
				"frames": 166,
				"reach": 0
			}
		},
		{
			"id": "halyard.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.s",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 70
					},
					{
						"id": "halyard.s",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [20],
						"damage": 48
					},
					{
						"id": "halyard.n",
						"by": "open",
						"lead": "step",
						"at": 27,
						"hits": [41],
						"damage": 52
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 51,
						"hits": [59],
						"damage": 51
					}
				],
				"damage": 221,
				"frames": 59,
				"reach": 0
			},
			"full": null
		},
		{
			"id": "halyard.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.b",
						"by": "open",
						"lead": null,
						"at": -32,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 61
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [40],
						"damage": 63
					}
				],
				"damage": 208,
				"frames": 40,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "halyard.b",
						"by": "open",
						"lead": null,
						"at": -32,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 61
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 31,
						"hits": [43],
						"damage": 39
					},
					{
						"id": "halyard.lift",
						"by": "fork",
						"lead": null,
						"at": 52,
						"hits": [61],
						"damage": 33
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 75,
						"hits": [83],
						"damage": 35
					}
				],
				"damage": 252,
				"frames": 83,
				"reach": 0
			}
		},
		{
			"id": "halyard.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "halyard.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 85
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [23],
						"damage": 61
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [41],
						"damage": 63
					}
				],
				"damage": 209,
				"frames": 41,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "halyard.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 85
					},
					{
						"id": "halyard.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [23],
						"damage": 61
					},
					{
						"id": "halyard.n",
						"by": "chain",
						"lead": null,
						"at": 32,
						"hits": [44],
						"damage": 39
					},
					{
						"id": "halyard.lift",
						"by": "fork",
						"lead": null,
						"at": 53,
						"hits": [62],
						"damage": 33
					},
					{
						"id": "halyard.shot",
						"by": "fork",
						"lead": null,
						"at": 76,
						"hits": [84],
						"damage": 35
					}
				],
				"damage": 253,
				"frames": 84,
				"reach": 0
			}
		},
		{
			"id": "halyard.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "halyard.n",
					"by": "open",
					"lead": null,
					"at": -16,
					"hits": [0],
					"damage": 76
				}, {
					"id": "halyard.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						45,
						48,
						51,
						54,
						57,
						60,
						63,
						66,
						69,
						72,
						75,
						78,
						81,
						84,
						87,
						90,
						93,
						96,
						99
					],
					"damage": 275
				}],
				"damage": 351,
				"frames": 99,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "cutwater.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.main",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 42
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [38],
						"damage": 53
					}
				],
				"damage": 167,
				"frames": 38,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.main",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "cutwater.b",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [32],
						"damage": 58
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [53],
						"damage": 30
					},
					{
						"id": "cutwater.n",
						"by": "chain",
						"lead": null,
						"at": 62,
						"hits": [71],
						"damage": 13
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 81,
						"hits": [91],
						"damage": 25
					}
				],
				"damage": 198,
				"frames": 91,
				"reach": 90
			}
		},
		{
			"id": "cutwater.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.sub",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 29
					},
					{
						"id": "cutwater.reel",
						"by": "fork",
						"lead": null,
						"at": 5,
						"hits": [16],
						"damage": 54
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [35],
						"damage": 75
					}
				],
				"damage": 158,
				"frames": 35,
				"reach": 130
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.sub",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 29
					},
					{
						"id": "cutwater.reel",
						"by": "fork",
						"lead": null,
						"at": 5,
						"hits": [16],
						"damage": 54
					},
					{
						"id": "cutwater.rush",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [
							34,
							40,
							46,
							52,
							58,
							64,
							78,
							104,
							136
						],
						"damage": 152
					}
				],
				"damage": 235,
				"frames": 136,
				"reach": 130
			}
		},
		{
			"id": "cutwater.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.spshot",
						"by": "open",
						"lead": null,
						"at": -31,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [23],
						"damage": 42
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [41],
						"damage": 53
					}
				],
				"damage": 171,
				"frames": 41,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.spshot",
						"by": "open",
						"lead": null,
						"at": -31,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "cutwater.b",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [29],
						"damage": 58
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 39,
						"hits": [50],
						"damage": 30
					},
					{
						"id": "cutwater.n",
						"by": "chain",
						"lead": null,
						"at": 59,
						"hits": [68],
						"damage": 13
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 78,
						"hits": [88],
						"damage": 25
					}
				],
				"damage": 202,
				"frames": 88,
				"reach": 70
			}
		},
		{
			"id": "cutwater.spshot.side",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.spshot.side",
						"by": "open",
						"lead": null,
						"at": -42,
						"hits": [
							0,
							9,
							32
						],
						"damage": 103
					},
					{
						"id": "cutwater.spshot.back",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [33],
						"damage": 31
					},
					{
						"id": "cutwater.b",
						"by": "route",
						"lead": null,
						"at": 26,
						"hits": [54],
						"damage": 30
					}
				],
				"damage": 164,
				"frames": 54,
				"reach": 120
			},
			"full": null
		},
		{
			"id": "cutwater.spshot.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.spshot.back",
						"by": "open",
						"lead": null,
						"at": -26,
						"hits": [0, 31],
						"damage": 87
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 48
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [38],
						"damage": 43
					}
				],
				"damage": 178,
				"frames": 38,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "cutwater.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.cs",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 69
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 39
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [38],
						"damage": 47
					}
				],
				"damage": 155,
				"frames": 38,
				"reach": 110
			},
			"full": null
		},
		{
			"id": "cutwater.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.n",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 60
					},
					{
						"id": "cutwater.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [18],
						"damage": 60
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 29,
						"hits": [40],
						"damage": 39
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 50,
						"hits": [59],
						"damage": 48
					}
				],
				"damage": 207,
				"frames": 59,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.n",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 60
					},
					{
						"id": "cutwater.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [18],
						"damage": 34
					},
					{
						"id": "cutwater.rush",
						"by": "fork",
						"lead": null,
						"at": 28,
						"hits": [
							36,
							42,
							48,
							54,
							60,
							66,
							80,
							106,
							138
						],
						"damage": 161
					}
				],
				"damage": 255,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "cutwater.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.f",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 34
					},
					{
						"id": "cutwater.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 54
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [40],
						"damage": 77
					}
				],
				"damage": 165,
				"frames": 40,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.f",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 34
					},
					{
						"id": "cutwater.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [37],
						"damage": 76
					},
					{
						"id": "cutwater.b",
						"by": "route",
						"lead": null,
						"at": 47,
						"hits": [71],
						"damage": 60
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 81,
						"hits": [92],
						"damage": 32
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 102,
						"hits": [110],
						"damage": 34
					}
				],
				"damage": 236,
				"frames": 110,
				"reach": 0
			}
		},
		{
			"id": "cutwater.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.s",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 58
					},
					{
						"id": "cutwater.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [18],
						"damage": 60
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 29,
						"hits": [40],
						"damage": 39
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 50,
						"hits": [59],
						"damage": 48
					}
				],
				"damage": 205,
				"frames": 59,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.s",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 58
					},
					{
						"id": "cutwater.s",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [19],
						"damage": 34
					},
					{
						"id": "cutwater.rush",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							37,
							43,
							49,
							55,
							61,
							67,
							81,
							107,
							139
						],
						"damage": 161
					}
				],
				"damage": 253,
				"frames": 139,
				"reach": 0
			}
		},
		{
			"id": "cutwater.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.b",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 48
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [39],
						"damage": 64
					}
				],
				"damage": 194,
				"frames": 39,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.b",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "cutwater.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 48
					},
					{
						"id": "cutwater.rush",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [
							39,
							45,
							51,
							57,
							63,
							69,
							83,
							109,
							141
						],
						"damage": 126
					}
				],
				"damage": 256,
				"frames": 141,
				"reach": 0
			}
		},
		{
			"id": "cutwater.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "cutwater.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "cutwater.s",
						"by": "route",
						"lead": null,
						"at": 8,
						"hits": [19],
						"damage": 47
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [38],
						"damage": 64
					}
				],
				"damage": 165,
				"frames": 38,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "cutwater.s",
						"by": "route",
						"lead": null,
						"at": 8,
						"hits": [19],
						"damage": 47
					},
					{
						"id": "cutwater.rush",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							37,
							43,
							49,
							55,
							61,
							67,
							81,
							107,
							139
						],
						"damage": 126
					}
				],
				"damage": 227,
				"frames": 139,
				"reach": 0
			}
		},
		{
			"id": "cutwater.n",
			"burst": 0,
			"quick": {
				"beats": [
					{
						"id": "cutwater.n",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "cutwater.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [17],
						"damage": 38
					},
					{
						"id": "cutwater.shot",
						"by": "fork",
						"lead": null,
						"at": 27,
						"hits": [36],
						"damage": 78
					}
				],
				"damage": 184,
				"frames": 36,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "cutwater.n",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "cutwater.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [17],
						"damage": 67
					},
					{
						"id": "cutwater.super",
						"by": "fork",
						"lead": null,
						"at": 22,
						"hits": [
							46,
							70,
							94,
							119,
							160
						],
						"damage": 201
					}
				],
				"damage": 336,
				"frames": 160,
				"reach": 0
			}
		}
	],
	[
		{
			"id": "bollard.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.main",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0, 4],
						"damage": 88
					},
					{
						"id": "bollard.n",
						"by": "open",
						"lead": "step",
						"at": 10,
						"hits": [28],
						"damage": 58
					},
					{
						"id": "bollard.s",
						"by": "route",
						"lead": null,
						"at": 38,
						"hits": [54],
						"damage": 39
					}
				],
				"damage": 185,
				"frames": 54,
				"reach": 28
			},
			"full": {
				"beats": [
					{
						"id": "bollard.main",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0, 4],
						"damage": 88
					},
					{
						"id": "bollard.n",
						"by": "open",
						"lead": null,
						"at": 21,
						"hits": [37],
						"damage": 58
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 47,
						"hits": [
							56,
							80,
							106,
							132,
							134,
							135,
							137,
							141,
							143,
							149
						],
						"damage": 82
					}
				],
				"damage": 228,
				"frames": 149,
				"reach": 28
			}
		},
		{
			"id": "bollard.spshot.side",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "bollard.spshot.side",
					"by": "open",
					"lead": null,
					"at": -78,
					"hits": [0],
					"damage": 140
				}, {
					"id": "bollard.f",
					"by": "open",
					"lead": null,
					"at": 5,
					"hits": [28],
					"damage": 46
				}],
				"damage": 186,
				"frames": 28,
				"reach": 80
			},
			"full": null
		},
		{
			"id": "bollard.spshot.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.spshot.back",
						"by": "open",
						"lead": null,
						"at": -13,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "bollard.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 63
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 35,
						"hits": [51],
						"damage": 53
					}
				],
				"damage": 180,
				"frames": 51,
				"reach": 18
			},
			"full": {
				"beats": [
					{
						"id": "bollard.spshot.back",
						"by": "open",
						"lead": null,
						"at": -13,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "bollard.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 63
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							47,
							71,
							97,
							123,
							125,
							126,
							128,
							132,
							134,
							140
						],
						"damage": 108
					}
				],
				"damage": 235,
				"frames": 140,
				"reach": 18
			}
		},
		{
			"id": "bollard.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 76
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 58
					}
				],
				"damage": 224,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "bollard.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "bollard.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 69
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [
							45,
							69,
							95,
							121,
							123,
							124,
							126,
							130,
							132,
							138
						],
						"damage": 129
					}
				],
				"damage": 288,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "bollard.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 72
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 37,
						"hits": [53],
						"damage": 58
					}
				],
				"damage": 222,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "bollard.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 72
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [
							49,
							73,
							99,
							125,
							127,
							128,
							130,
							134,
							136,
							142
						],
						"damage": 122
					}
				],
				"damage": 286,
				"frames": 142,
				"reach": 0
			}
		},
		{
			"id": "bollard.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 74
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 59
					}
				],
				"damage": 217,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "bollard.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 74
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [
							45,
							69,
							95,
							121,
							123,
							124,
							126,
							130,
							132,
							138
						],
						"damage": 129
					}
				],
				"damage": 287,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "bollard.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [31],
						"damage": 72
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 38,
						"hits": [54],
						"damage": 58
					}
				],
				"damage": 216,
				"frames": 54,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "bollard.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [31],
						"damage": 72
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 41,
						"hits": [
							50,
							74,
							100,
							126,
							128,
							129,
							131,
							135,
							137,
							143
						],
						"damage": 122
					}
				],
				"damage": 280,
				"frames": 143,
				"reach": 0
			}
		},
		{
			"id": "bollard.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "bollard.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [27],
						"damage": 72
					},
					{
						"id": "bollard.f",
						"by": "open",
						"lead": "step",
						"at": 34,
						"hits": [50],
						"damage": 58
					}
				],
				"damage": 214,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "bollard.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "bollard.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [27],
						"damage": 72
					},
					{
						"id": "bollard.rush",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							46,
							70,
							96,
							122,
							124,
							125,
							127,
							131,
							133,
							139
						],
						"damage": 122
					}
				],
				"damage": 278,
				"frames": 139,
				"reach": 0
			}
		},
		{
			"id": "bollard.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "bollard.n",
					"by": "open",
					"lead": null,
					"at": -21,
					"hits": [0],
					"damage": 90
				}, {
					"id": "bollard.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						42,
						46,
						50,
						55,
						56,
						59,
						60,
						64,
						67,
						68,
						71,
						73,
						75,
						77,
						79,
						82,
						83
					],
					"damage": 278
				}],
				"damage": 368,
				"frames": 83,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "kedge.main.a",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.main.a",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [
							0,
							4,
							8
						],
						"damage": 54
					},
					{
						"id": "kedge.main.a",
						"by": "open",
						"lead": null,
						"at": 13,
						"hits": [
							13,
							29,
							33,
							38,
							42
						],
						"damage": 70
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": null,
						"at": 39,
						"hits": [61],
						"damage": 44
					}
				],
				"damage": 168,
				"frames": 61,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "kedge.main.a",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [
							0,
							4,
							8,
							13
						],
						"damage": 70
					},
					{
						"id": "kedge.s",
						"by": "open",
						"lead": "dash",
						"at": 15,
						"hits": [
							36,
							42,
							48
						],
						"damage": 68
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 55,
						"hits": [
							65,
							84,
							94,
							104,
							114,
							140
						],
						"damage": 102
					}
				],
				"damage": 240,
				"frames": 140,
				"reach": 80
			}
		},
		{
			"id": "kedge.main.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.main.b",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "kedge.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [29],
						"damage": 51
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 36,
						"hits": [52],
						"damage": 38
					}
				],
				"damage": 169,
				"frames": 52,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "kedge.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.spshot",
						"by": "open",
						"lead": null,
						"at": -74,
						"hits": [0],
						"damage": 112
					},
					{
						"id": "kedge.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [29],
						"damage": 51
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 36,
						"hits": [52],
						"damage": 38
					}
				],
				"damage": 201,
				"frames": 52,
				"reach": 100
			},
			"full": null
		},
		{
			"id": "kedge.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.n",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 69
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 53
					}
				],
				"damage": 204,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.n",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [
							25,
							31,
							37
						],
						"damage": 73
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 44,
						"hits": [
							54,
							73,
							83,
							93,
							103,
							129
						],
						"damage": 114
					}
				],
				"damage": 269,
				"frames": 129,
				"reach": 0
			}
		},
		{
			"id": "kedge.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [29],
						"damage": 66
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 36,
						"hits": [52],
						"damage": 53
					}
				],
				"damage": 203,
				"frames": 52,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [
							29,
							35,
							41
						],
						"damage": 72
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 48,
						"hits": [
							58,
							77,
							87,
							97,
							107,
							133
						],
						"damage": 110
					}
				],
				"damage": 266,
				"frames": 133,
				"reach": 0
			}
		},
		{
			"id": "kedge.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [
							0,
							6,
							12
						],
						"damage": 91
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 19,
						"hits": [34],
						"damage": 68
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 41,
						"hits": [57],
						"damage": 54
					}
				],
				"damage": 213,
				"frames": 57,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [
							0,
							6,
							12
						],
						"damage": 91
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 19,
						"hits": [34],
						"damage": 68
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 44,
						"hits": [
							54,
							73,
							83,
							93,
							103,
							129
						],
						"damage": 114
					}
				],
				"damage": 273,
				"frames": 129,
				"reach": 0
			}
		},
		{
			"id": "kedge.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.b",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [29],
						"damage": 66
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 36,
						"hits": [52],
						"damage": 53
					}
				],
				"damage": 193,
				"frames": 52,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.b",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [
							29,
							35,
							41
						],
						"damage": 72
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 48,
						"hits": [
							58,
							77,
							87,
							97,
							107,
							133
						],
						"damage": 110
					}
				],
				"damage": 256,
				"frames": 133,
				"reach": 0
			}
		},
		{
			"id": "kedge.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "kedge.d",
						"by": "open",
						"lead": "dash",
						"at": -22,
						"hits": [0],
						"damage": 77
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [26],
						"damage": 66
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 53
					}
				],
				"damage": 196,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.d",
						"by": "open",
						"lead": "dash",
						"at": -22,
						"hits": [0],
						"damage": 77
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [
							26,
							32,
							38
						],
						"damage": 72
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 45,
						"hits": [
							55,
							74,
							84,
							94,
							104,
							130
						],
						"damage": 110
					}
				],
				"damage": 259,
				"frames": 130,
				"reach": 0
			}
		},
		{
			"id": "kedge.n",
			"burst": 0,
			"quick": {
				"beats": [
					{
						"id": "kedge.n",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [
							24,
							30,
							36
						],
						"damage": 82
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [55],
						"damage": 59
					},
					{
						"id": "kedge.f",
						"by": "open",
						"lead": "step",
						"at": 62,
						"hits": [77],
						"damage": 44
					}
				],
				"damage": 277,
				"frames": 77,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "kedge.n",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "kedge.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [
							24,
							30,
							36
						],
						"damage": 82
					},
					{
						"id": "kedge.n",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [55],
						"damage": 59
					},
					{
						"id": "kedge.rush",
						"by": "fork",
						"lead": null,
						"at": 65,
						"hits": [
							74,
							91,
							101,
							111,
							121,
							143
						],
						"damage": 87
					}
				],
				"damage": 320,
				"frames": 143,
				"reach": 0
			}
		}
	],
	[
		{
			"id": "fresnel.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "fresnel.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 59
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [53],
						"damage": 61
					}
				],
				"damage": 196,
				"frames": 53,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "fresnel.n",
						"by": "open",
						"lead": null,
						"at": 15,
						"hits": [36],
						"damage": 62
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 46,
						"hits": [
							57,
							81,
							103,
							127,
							162
						],
						"damage": 109
					}
				],
				"damage": 247,
				"frames": 162,
				"reach": 70
			}
		},
		{
			"id": "fresnel.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.spmelee",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "fresnel.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [27],
						"damage": 59
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [52],
						"damage": 61
					}
				],
				"damage": 186,
				"frames": 52,
				"reach": 28
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.spmelee",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "fresnel.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [27],
						"damage": 59
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							48,
							72,
							94,
							118,
							153
						],
						"damage": 109
					}
				],
				"damage": 234,
				"frames": 153,
				"reach": 28
			}
		},
		{
			"id": "fresnel.cs",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "fresnel.cs",
					"by": "open",
					"lead": null,
					"at": -18,
					"hits": [0],
					"damage": 114
				}, {
					"id": "fresnel.d",
					"by": "open",
					"lead": "dash",
					"at": 7,
					"hits": [29],
					"damage": 47
				}],
				"damage": 161,
				"frames": 29,
				"reach": 110
			},
			"full": null
		},
		{
			"id": "fresnel.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.n",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "fresnel.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [25],
						"damage": 69
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [50],
						"damage": 75
					}
				],
				"damage": 232,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.n",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "fresnel.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [25],
						"damage": 69
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [
							46,
							70,
							92,
							116,
							151
						],
						"damage": 139
					}
				],
				"damage": 296,
				"frames": 151,
				"reach": 0
			}
		},
		{
			"id": "fresnel.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.f",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 71
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [53],
						"damage": 72
					}
				],
				"damage": 225,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.f",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 71
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							49,
							73,
							95,
							119,
							154
						],
						"damage": 136
					}
				],
				"damage": 289,
				"frames": 154,
				"reach": 0
			}
		},
		{
			"id": "fresnel.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 73
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [49],
						"damage": 75
					}
				],
				"damage": 232,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 73
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							45,
							69,
							91,
							115,
							150
						],
						"damage": 139
					}
				],
				"damage": 296,
				"frames": 150,
				"reach": 0
			}
		},
		{
			"id": "fresnel.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.b",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 71
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [53],
						"damage": 72
					}
				],
				"damage": 217,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.b",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 71
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							49,
							73,
							95,
							119,
							154
						],
						"damage": 136
					}
				],
				"damage": 281,
				"frames": 154,
				"reach": 0
			}
		},
		{
			"id": "fresnel.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fresnel.d",
						"by": "open",
						"lead": "dash",
						"at": -22,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [25],
						"damage": 71
					},
					{
						"id": "fresnel.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [50],
						"damage": 72
					}
				],
				"damage": 221,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fresnel.d",
						"by": "open",
						"lead": "dash",
						"at": -22,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "fresnel.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [25],
						"damage": 71
					},
					{
						"id": "fresnel.rush",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [
							46,
							70,
							92,
							116,
							151
						],
						"damage": 136
					}
				],
				"damage": 285,
				"frames": 151,
				"reach": 0
			}
		},
		{
			"id": "fresnel.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "fresnel.n",
					"by": "open",
					"lead": null,
					"at": -19,
					"hits": [0],
					"damage": 88
				}, {
					"id": "fresnel.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						47,
						50,
						53,
						56,
						59,
						62,
						65,
						68,
						71,
						74,
						77,
						80,
						83,
						86,
						89,
						92,
						95,
						98,
						101,
						104
					],
					"damage": 265
				}],
				"damage": 353,
				"frames": 104,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "fid.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.main",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "fid.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [18],
						"damage": 33
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 27,
						"hits": [34],
						"damage": 33
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 44,
						"hits": [55],
						"damage": 50
					}
				],
				"damage": 180,
				"frames": 55,
				"reach": 140
			},
			"full": {
				"beats": [
					{
						"id": "fid.main",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 64
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 45
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [
							38,
							55,
							72,
							89,
							106,
							138
						],
						"damage": 125
					}
				],
				"damage": 234,
				"frames": 138,
				"reach": 100
			}
		},
		{
			"id": "fid.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.sub",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 30
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [19],
						"damage": 51
					},
					{
						"id": "fid.shot",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							36,
							39,
							42
						],
						"damage": 60
					}
				],
				"damage": 141,
				"frames": 42,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "fid.sub",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 30
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [19],
						"damage": 51
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							37,
							54,
							71,
							88,
							105,
							137
						],
						"damage": 155
					}
				],
				"damage": 236,
				"frames": 137,
				"reach": 110
			}
		},
		{
			"id": "fid.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.spshot",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 134
					},
					{
						"id": "fid.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [18],
						"damage": 22
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 27,
						"hits": [34],
						"damage": 21
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 44,
						"hits": [55],
						"damage": 27
					}
				],
				"damage": 204,
				"frames": 55,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "fid.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.cs",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [19],
						"damage": 45
					},
					{
						"id": "fid.shot",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							36,
							39,
							42
						],
						"damage": 49
					}
				],
				"damage": 166,
				"frames": 42,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "fid.cs",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [19],
						"damage": 45
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 29,
						"hits": [
							37,
							54,
							71,
							88,
							105,
							137
						],
						"damage": 125
					}
				],
				"damage": 242,
				"frames": 137,
				"reach": 110
			}
		},
		{
			"id": "fid.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.n",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 58
					},
					{
						"id": "fid.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [18],
						"damage": 52
					},
					{
						"id": "fid.spshot",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [47],
						"damage": 55
					}
				],
				"damage": 165,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.n",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 58
					},
					{
						"id": "fid.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [18],
						"damage": 31
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [
							34,
							51,
							68,
							85,
							102,
							134
						],
						"damage": 184
					}
				],
				"damage": 273,
				"frames": 134,
				"reach": 0
			}
		},
		{
			"id": "fid.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.f",
						"by": "open",
						"lead": null,
						"at": -14,
						"hits": [0],
						"damage": 44
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [16],
						"damage": 45
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 26,
						"hits": [37],
						"damage": 72
					},
					{
						"id": "fid.b",
						"by": "open",
						"lead": "step",
						"at": 47,
						"hits": [61],
						"damage": 41
					}
				],
				"damage": 202,
				"frames": 61,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.f",
						"by": "open",
						"lead": null,
						"at": -14,
						"hits": [0],
						"damage": 44
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [20],
						"damage": 56
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [
							38,
							55,
							72,
							89,
							106,
							138
						],
						"damage": 175
					}
				],
				"damage": 275,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "fid.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.s",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 60
					},
					{
						"id": "fid.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [18],
						"damage": 52
					},
					{
						"id": "fid.spshot",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [47],
						"damage": 55
					}
				],
				"damage": 167,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.s",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 60
					},
					{
						"id": "fid.s",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [17],
						"damage": 34
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 25,
						"hits": [
							33,
							50,
							67,
							84,
							101,
							133
						],
						"damage": 178
					}
				],
				"damage": 272,
				"frames": 133,
				"reach": 0
			}
		},
		{
			"id": "fid.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.b",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "fid.f",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [22],
						"damage": 36
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 31,
						"hits": [38],
						"damage": 35
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 48,
						"hits": [59],
						"damage": 54
					}
				],
				"damage": 193,
				"frames": 59,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.b",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [24],
						"damage": 48
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							42,
							59,
							76,
							93,
							110,
							142
						],
						"damage": 139
					}
				],
				"damage": 255,
				"frames": 142,
				"reach": 0
			}
		},
		{
			"id": "fid.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fid.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "fid.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [17],
						"damage": 36
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 26,
						"hits": [33],
						"damage": 35
					},
					{
						"id": "fid.f",
						"by": "chain",
						"lead": null,
						"at": 43,
						"hits": [54],
						"damage": 54
					}
				],
				"damage": 187,
				"frames": 54,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "fid.s",
						"by": "route",
						"lead": null,
						"at": 7,
						"hits": [17],
						"damage": 48
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 27,
						"hits": [
							35,
							52,
							69,
							86,
							103,
							135
						],
						"damage": 139
					}
				],
				"damage": 249,
				"frames": 135,
				"reach": 0
			}
		},
		{
			"id": "fid.n",
			"burst": 0,
			"quick": {
				"beats": [
					{
						"id": "fid.n",
						"by": "open",
						"lead": null,
						"at": -14,
						"hits": [0],
						"damage": 65
					},
					{
						"id": "fid.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [17],
						"damage": 58
					},
					{
						"id": "fid.spshot",
						"by": "route",
						"lead": null,
						"at": 31,
						"hits": [45],
						"damage": 77
					}
				],
				"damage": 200,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fid.n",
						"by": "open",
						"lead": null,
						"at": -14,
						"hits": [0],
						"damage": 65
					},
					{
						"id": "fid.rush",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [
							17,
							32,
							47,
							62,
							77,
							106
						],
						"damage": 222
					},
					{
						"id": "fid.main",
						"by": "route",
						"lead": null,
						"at": 112,
						"hits": [127],
						"damage": 32
					}
				],
				"damage": 319,
				"frames": 127,
				"reach": 0
			}
		}
	],
	[
		{
			"id": "sextant.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.main",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 70
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [27],
						"damage": 59
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [51],
						"damage": 58
					}
				],
				"damage": 187,
				"frames": 51,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "sextant.main",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 70
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [32],
						"damage": 59
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 42,
						"hits": [
							53,
							74,
							95,
							133
						],
						"damage": 98
					}
				],
				"damage": 227,
				"frames": 133,
				"reach": 80
			}
		},
		{
			"id": "sextant.sub",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "sextant.sub",
					"by": "open",
					"lead": null,
					"at": -56,
					"hits": [0, 29],
					"damage": 77
				}, {
					"id": "sextant.n",
					"by": "open",
					"lead": null,
					"at": 5,
					"hits": [22],
					"damage": 64
				}],
				"damage": 141,
				"frames": 29,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "sextant.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.spmelee",
						"by": "open",
						"lead": null,
						"at": -38,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 8,
						"hits": [30],
						"damage": 59
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [54],
						"damage": 58
					}
				],
				"damage": 197,
				"frames": 54,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "sextant.spmelee",
						"by": "open",
						"lead": null,
						"at": -38,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 8,
						"hits": [30],
						"damage": 59
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [
							51,
							72,
							93,
							131
						],
						"damage": 98
					}
				],
				"damage": 237,
				"frames": 131,
				"reach": 80
			}
		},
		{
			"id": "sextant.spmelee.fore",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.spmelee.fore",
						"by": "open",
						"lead": null,
						"at": -40,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 6,
						"hits": [28],
						"damage": 59
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [53],
						"damage": 58
					}
				],
				"damage": 209,
				"frames": 53,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "sextant.spmelee.fore",
						"by": "open",
						"lead": null,
						"at": -40,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 6,
						"hits": [28],
						"damage": 59
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							49,
							70,
							91,
							129
						],
						"damage": 98
					}
				],
				"damage": 249,
				"frames": 129,
				"reach": 80
			}
		},
		{
			"id": "sextant.spmelee.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.spmelee.back",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "sextant.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [25],
						"damage": 60
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [49],
						"damage": 63
					}
				],
				"damage": 201,
				"frames": 49,
				"reach": 28
			},
			"full": {
				"beats": [
					{
						"id": "sextant.spmelee.back",
						"by": "open",
						"lead": null,
						"at": -15,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "sextant.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [25],
						"damage": 60
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [
							46,
							67,
							88,
							126
						],
						"damage": 108
					}
				],
				"damage": 246,
				"frames": 126,
				"reach": 28
			}
		},
		{
			"id": "sextant.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "sextant.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 66
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [47],
						"damage": 71
					}
				],
				"damage": 221,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "sextant.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [20],
						"damage": 55
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 34,
						"hits": [47],
						"damage": 57
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 57,
						"hits": [
							68,
							89,
							110,
							148
						],
						"damage": 91
					}
				],
				"damage": 287,
				"frames": 148,
				"reach": 0
			}
		},
		{
			"id": "sextant.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [27],
						"damage": 68
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [51],
						"damage": 69
					}
				],
				"damage": 219,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [27],
						"damage": 68
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							48,
							69,
							90,
							128
						],
						"damage": 119
					}
				],
				"damage": 269,
				"frames": 128,
				"reach": 0
			}
		},
		{
			"id": "sextant.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.s",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 69
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [47],
						"damage": 71
					}
				],
				"damage": 220,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.s",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 69
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [
							44,
							65,
							86,
							124
						],
						"damage": 123
					}
				],
				"damage": 272,
				"frames": 124,
				"reach": 0
			}
		},
		{
			"id": "sextant.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.b",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [27],
						"damage": 68
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [51],
						"damage": 69
					}
				],
				"damage": 209,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.b",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [27],
						"damage": 68
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							48,
							69,
							90,
							128
						],
						"damage": 119
					}
				],
				"damage": 259,
				"frames": 128,
				"reach": 0
			}
		},
		{
			"id": "sextant.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "sextant.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [24],
						"damage": 68
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [48],
						"damage": 69
					}
				],
				"damage": 215,
				"frames": 48,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [24],
						"damage": 68
					},
					{
						"id": "sextant.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							45,
							66,
							87,
							125
						],
						"damage": 119
					}
				],
				"damage": 265,
				"frames": 125,
				"reach": 0
			}
		},
		{
			"id": "sextant.n",
			"burst": 0,
			"quick": {
				"beats": [
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 95
					},
					{
						"id": "sextant.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 74
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [45],
						"damage": 71
					}
				],
				"damage": 240,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 95
					},
					{
						"id": "sextant.super",
						"by": "fork",
						"lead": null,
						"at": 5,
						"hits": [
							42,
							46,
							47,
							50,
							51,
							54,
							55,
							58,
							76,
							77,
							80,
							82,
							85,
							86,
							88,
							89,
							106,
							107,
							109,
							112,
							115,
							116,
							118,
							119,
							136,
							137,
							139,
							142,
							145,
							148
						],
						"damage": 205
					},
					{
						"id": "sextant.n",
						"by": "open",
						"lead": null,
						"at": 65,
						"hits": [77],
						"damage": 10
					},
					{
						"id": "sextant.spshot",
						"by": "route",
						"lead": null,
						"at": 87,
						"hits": [104],
						"damage": 21
					},
					{
						"id": "sextant.n",
						"by": "route",
						"lead": null,
						"at": 107,
						"hits": [119],
						"damage": 10
					},
					{
						"id": "sextant.shot",
						"by": "fork",
						"lead": null,
						"at": 129,
						"hits": [142],
						"damage": 11
					}
				],
				"damage": 352,
				"frames": 148,
				"reach": 0
			}
		}
	],
	[
		{
			"id": "harpoon.main.a",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.main.a",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [22],
						"damage": 44
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [40],
						"damage": 59
					}
				],
				"damage": 179,
				"frames": 40,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "harpoon.main.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.main.b",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0, 6],
						"damage": 95
					},
					{
						"id": "harpoon.spshot",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [28],
						"damage": 65
					},
					{
						"id": "harpoon.d",
						"by": "open",
						"lead": "dash",
						"at": 29,
						"hits": [50],
						"damage": 26
					}
				],
				"damage": 186,
				"frames": 50,
				"reach": 70
			},
			"full": null
		},
		{
			"id": "harpoon.sub.a",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.sub.a",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 67
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [24],
						"damage": 47
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [42],
						"damage": 65
					}
				],
				"damage": 179,
				"frames": 42,
				"reach": 90
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.sub.a",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 67
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [24],
						"damage": 47
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							46,
							73,
							100,
							127,
							162
						],
						"damage": 127
					}
				],
				"damage": 241,
				"frames": 162,
				"reach": 90
			}
		},
		{
			"id": "harpoon.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.spshot",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 126
					},
					{
						"id": "harpoon.main.b",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [23, 29],
						"damage": 65
					},
					{
						"id": "harpoon.d",
						"by": "open",
						"lead": "dash",
						"at": 30,
						"hits": [51],
						"damage": 26
					}
				],
				"damage": 217,
				"frames": 51,
				"reach": 160
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.spshot",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 126
					},
					{
						"id": "harpoon.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [25],
						"damage": 42
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [
							47,
							74,
							101,
							128,
							163
						],
						"damage": 113
					}
				],
				"damage": 281,
				"frames": 163,
				"reach": 100
			}
		},
		{
			"id": "harpoon.spshot.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.spshot.back",
						"by": "open",
						"lead": null,
						"at": -70,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "harpoon.main.b",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [26, 33],
						"damage": 65
					},
					{
						"id": "harpoon.d",
						"by": "open",
						"lead": "dash",
						"at": 33,
						"hits": [54],
						"damage": 26
					}
				],
				"damage": 183,
				"frames": 54,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.spshot.back",
						"by": "open",
						"lead": null,
						"at": -70,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "harpoon.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [27],
						"damage": 44
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							49,
							76,
							103,
							130,
							165
						],
						"damage": 113
					}
				],
				"damage": 249,
				"frames": 165,
				"reach": 90
			}
		},
		{
			"id": "harpoon.spmelee.a",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.spmelee.a",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 34
					},
					{
						"id": "harpoon.spshot",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [27],
						"damage": 91
					},
					{
						"id": "harpoon.main.b",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [50, 56],
						"damage": 54
					}
				],
				"damage": 179,
				"frames": 56,
				"reach": 150
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.spmelee.a",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 34
					},
					{
						"id": "harpoon.n",
						"by": "open",
						"lead": null,
						"at": 21,
						"hits": [37],
						"damage": 56
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 47,
						"hits": [
							59,
							86,
							113,
							140,
							175
						],
						"damage": 170
					}
				],
				"damage": 260,
				"frames": 175,
				"reach": 90
			}
		},
		{
			"id": "harpoon.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "harpoon.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [23],
						"damage": 44
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [44],
						"damage": 81
					}
				],
				"damage": 187,
				"frames": 44,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "harpoon.n",
					"by": "open",
					"lead": null,
					"at": -17,
					"hits": [0],
					"damage": 62
				}, {
					"id": "harpoon.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						22,
						49,
						76,
						103,
						138
					],
					"damage": 197
				}],
				"damage": 259,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "harpoon.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.f",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 46
					},
					{
						"id": "harpoon.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 72
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 36,
						"hits": [49],
						"damage": 45
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 59,
						"hits": [67],
						"damage": 62
					}
				],
				"damage": 225,
				"frames": 67,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.f",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 46
					},
					{
						"id": "harpoon.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 72
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 36,
						"hits": [49],
						"damage": 45
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 59,
						"hits": [
							71,
							98,
							125,
							152,
							187
						],
						"damage": 118
					}
				],
				"damage": 281,
				"frames": 187,
				"reach": 0
			}
		},
		{
			"id": "harpoon.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.s",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 60
					},
					{
						"id": "harpoon.s",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [23],
						"damage": 42
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [45],
						"damage": 81
					}
				],
				"damage": 183,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "harpoon.s",
					"by": "open",
					"lead": null,
					"at": -18,
					"hits": [0],
					"damage": 60
				}, {
					"id": "harpoon.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						22,
						49,
						76,
						103,
						138
					],
					"damage": 197
				}],
				"damage": 257,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "harpoon.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.b",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 50
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [41],
						"damage": 71
					}
				],
				"damage": 199,
				"frames": 41,
				"reach": 0
			},
			"full": null
		},
		{
			"id": "harpoon.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "harpoon.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [24],
						"damage": 50
					},
					{
						"id": "harpoon.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [43],
						"damage": 71
					}
				],
				"damage": 197,
				"frames": 43,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "harpoon.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [24],
						"damage": 50
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							46,
							73,
							100,
							127,
							162
						],
						"damage": 141
					}
				],
				"damage": 267,
				"frames": 162,
				"reach": 0
			}
		},
		{
			"id": "harpoon.n",
			"burst": 0,
			"quick": {
				"beats": [{
					"id": "harpoon.n",
					"by": "open",
					"lead": null,
					"at": -16,
					"hits": [0],
					"damage": 70
				}, {
					"id": "harpoon.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [49],
					"damage": 211
				}],
				"damage": 281,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "harpoon.n",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 70
					},
					{
						"id": "harpoon.rush",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [
							21,
							46,
							71,
							96
						],
						"damage": 123
					},
					{
						"id": "harpoon.super",
						"by": "fork",
						"lead": null,
						"at": 116,
						"hits": [159],
						"damage": 160
					}
				],
				"damage": 353,
				"frames": 159,
				"reach": 0
			}
		}
	],
	[
		{
			"id": "fender.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.main",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "fender.spmelee.fore",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [25],
						"damage": 70
					},
					{
						"id": "fender.b",
						"by": "route",
						"lead": null,
						"at": 35,
						"hits": [51],
						"damage": 33
					}
				],
				"damage": 177,
				"frames": 51,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "fender.main",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "fender.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [24],
						"damage": 40
					},
					{
						"id": "fender.throw",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							42,
							61,
							86
						],
						"damage": 100
					}
				],
				"damage": 214,
				"frames": 86,
				"reach": 80
			}
		},
		{
			"id": "fender.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.sub",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 94
					},
					{
						"id": "fender.b",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 50
					},
					{
						"id": "fender.spmelee.fore",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [53],
						"damage": 40
					}
				],
				"damage": 184,
				"frames": 53,
				"reach": 80
			},
			"full": null
		},
		{
			"id": "fender.spshot",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "fender.spshot",
					"by": "open",
					"lead": null,
					"at": -28,
					"hits": [0, 31],
					"damage": 144
				}, {
					"id": "fender.b",
					"by": "open",
					"lead": null,
					"at": 20,
					"hits": [47],
					"damage": 50
				}],
				"damage": 194,
				"frames": 47,
				"reach": 80
			},
			"full": null
		},
		{
			"id": "fender.spmelee.fore",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.spmelee.fore",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 100
					},
					{
						"id": "fender.main",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [31],
						"damage": 52
					},
					{
						"id": "fender.b",
						"by": "route",
						"lead": null,
						"at": 36,
						"hits": [52],
						"damage": 33
					}
				],
				"damage": 185,
				"frames": 52,
				"reach": 90
			},
			"full": {
				"beats": [
					{
						"id": "fender.spmelee.fore",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 100
					},
					{
						"id": "fender.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 40
					},
					{
						"id": "fender.throw",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [
							41,
							60,
							85
						],
						"damage": 100
					}
				],
				"damage": 240,
				"frames": 85,
				"reach": 110
			}
		},
		{
			"id": "fender.n",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "fender.n",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 56
				}, {
					"id": "fender.throw",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						18,
						37,
						62
					],
					"damage": 169
				}],
				"damage": 225,
				"frames": 62,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "fender.n",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 56
				}, {
					"id": "fender.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						16,
						36,
						55,
						71,
						94,
						130,
						148
					],
					"damage": 205
				}],
				"damage": 261,
				"frames": 148,
				"reach": 0
			}
		},
		{
			"id": "fender.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 40
					},
					{
						"id": "fender.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 76
					},
					{
						"id": "fender.spmelee.fore",
						"by": "route",
						"lead": null,
						"at": 40,
						"hits": [51],
						"damage": 72
					}
				],
				"damage": 188,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fender.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 40
					},
					{
						"id": "fender.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 76
					},
					{
						"id": "fender.n",
						"by": "route",
						"lead": null,
						"at": 40,
						"hits": [53],
						"damage": 41
					},
					{
						"id": "fender.throw",
						"by": "fork",
						"lead": null,
						"at": 63,
						"hits": [
							71,
							90,
							115
						],
						"damage": 106
					}
				],
				"damage": 263,
				"frames": 115,
				"reach": 0
			}
		},
		{
			"id": "fender.s",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "fender.s",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 54
				}, {
					"id": "fender.throw",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						18,
						37,
						62
					],
					"damage": 169
				}],
				"damage": 223,
				"frames": 62,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "fender.s",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 54
				}, {
					"id": "fender.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						16,
						36,
						55,
						71,
						94,
						130,
						148
					],
					"damage": 205
				}],
				"damage": 259,
				"frames": 148,
				"reach": 0
			}
		},
		{
			"id": "fender.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.b",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "fender.b",
						"by": "open",
						"lead": "step",
						"at": 10,
						"hits": [28],
						"damage": 66
					},
					{
						"id": "fender.spmelee.fore",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [53],
						"damage": 60
					}
				],
				"damage": 208,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fender.b",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "fender.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [27],
						"damage": 45
					},
					{
						"id": "fender.throw",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [
							45,
							64,
							89
						],
						"damage": 123
					}
				],
				"damage": 250,
				"frames": 89,
				"reach": 0
			}
		},
		{
			"id": "fender.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "fender.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "fender.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 66
					},
					{
						"id": "fender.spmelee.fore",
						"by": "route",
						"lead": null,
						"at": 40,
						"hits": [51],
						"damage": 60
					}
				],
				"damage": 180,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "fender.d",
						"by": "open",
						"lead": "dash",
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "fender.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 44
					},
					{
						"id": "fender.throw",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [
							41,
							60,
							85
						],
						"damage": 123
					}
				],
				"damage": 221,
				"frames": 85,
				"reach": 0
			}
		},
		{
			"id": "fender.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "fender.n",
					"by": "open",
					"lead": null,
					"at": -18,
					"hits": [0],
					"damage": 56
				}, {
					"id": "fender.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						35,
						41,
						46,
						51,
						57,
						62,
						68,
						73,
						79,
						84,
						89,
						95
					],
					"damage": 251
				}],
				"damage": 307,
				"frames": 95,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "foghorn.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.main",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 85
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [29],
						"damage": 67
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 39,
						"hits": [55],
						"damage": 48
					}
				],
				"damage": 200,
				"frames": 55,
				"reach": 80
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.main",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 85
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": null,
						"at": 16,
						"hits": [35],
						"damage": 67
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 49,
						"hits": [65],
						"damage": 36
					},
					{
						"id": "foghorn.rush",
						"by": "fork",
						"lead": null,
						"at": 75,
						"hits": [
							83,
							106,
							130,
							155,
							193
						],
						"damage": 48
					}
				],
				"damage": 236,
				"frames": 193,
				"reach": 80
			}
		},
		{
			"id": "foghorn.sub.fore",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.sub.fore",
						"by": "open",
						"lead": null,
						"at": -68,
						"hits": [0],
						"damage": 24
					},
					{
						"id": "foghorn.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [30],
						"damage": 50
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [51],
						"damage": 61
					}
				],
				"damage": 135,
				"frames": 51,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.sub.fore",
						"by": "open",
						"lead": null,
						"at": -68,
						"hits": [0],
						"damage": 24
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [25],
						"damage": 72
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 35,
						"hits": [51],
						"damage": 53
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 61,
						"hits": [77],
						"damage": 34
					}
				],
				"damage": 183,
				"frames": 77,
				"reach": 80
			}
		},
		{
			"id": "foghorn.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.spshot",
						"by": "open",
						"lead": null,
						"at": -31,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "foghorn.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 53
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [49],
						"damage": 66
					}
				],
				"damage": 191,
				"frames": 49,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.spshot",
						"by": "open",
						"lead": null,
						"at": -31,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "foghorn.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 67
					},
					{
						"id": "foghorn.f",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [55],
						"damage": 57
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 69,
						"hits": [85],
						"damage": 29
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 95,
						"hits": [106],
						"damage": 22
					}
				],
				"damage": 247,
				"frames": 106,
				"reach": 110
			}
		},
		{
			"id": "foghorn.spshot.side",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.spshot.side",
						"by": "open",
						"lead": null,
						"at": -47,
						"hits": [0, 15],
						"damage": 123
					},
					{
						"id": "foghorn.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 53
					},
					{
						"id": "foghorn.f",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [55],
						"damage": 41
					}
				],
				"damage": 217,
				"frames": 55,
				"reach": 70
			},
			"full": null
		},
		{
			"id": "foghorn.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.spmelee",
						"by": "open",
						"lead": null,
						"at": -40,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "foghorn.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [27],
						"damage": 47
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [48],
						"damage": 55
					}
				],
				"damage": 182,
				"frames": 48,
				"reach": 38
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.spmelee",
						"by": "open",
						"lead": null,
						"at": -40,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "foghorn.b",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [30],
						"damage": 61
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 45,
						"hits": [61],
						"damage": 36
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 71,
						"hits": [82],
						"damage": 33
					}
				],
				"damage": 210,
				"frames": 82,
				"reach": 38
			}
		},
		{
			"id": "foghorn.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 76
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 57
					}
				],
				"damage": 205,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "foghorn.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [24],
						"damage": 50
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 31,
						"hits": [47],
						"damage": 65
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 61,
						"hits": [77],
						"damage": 35
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 87,
						"hits": [98],
						"damage": 31
					}
				],
				"damage": 253,
				"frames": 98,
				"reach": 0
			}
		},
		{
			"id": "foghorn.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 95
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 58
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [51],
						"damage": 66
					}
				],
				"damage": 219,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 95
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 10,
						"hits": [26],
						"damage": 76
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 40,
						"hits": [56],
						"damage": 44
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 66,
						"hits": [77],
						"damage": 44
					}
				],
				"damage": 259,
				"frames": 77,
				"reach": 0
			}
		},
		{
			"id": "foghorn.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.s",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 76
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 33,
						"hits": [49],
						"damage": 57
					}
				],
				"damage": 199,
				"frames": 49,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.s",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 76
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 37,
						"hits": [53],
						"damage": 44
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 63,
						"hits": [74],
						"damage": 44
					}
				],
				"damage": 230,
				"frames": 74,
				"reach": 0
			}
		},
		{
			"id": "foghorn.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "foghorn.f",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [29],
						"damage": 76
					},
					{
						"id": "foghorn.f",
						"by": "open",
						"lead": "step",
						"at": 39,
						"hits": [55],
						"damage": 57
					}
				],
				"damage": 219,
				"frames": 55,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "foghorn.f",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [29],
						"damage": 76
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 43,
						"hits": [59],
						"damage": 44
					},
					{
						"id": "foghorn.n",
						"by": "chain",
						"lead": null,
						"at": 68,
						"hits": [83],
						"damage": 25
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 94,
						"hits": [105],
						"damage": 31
					}
				],
				"damage": 262,
				"frames": 105,
				"reach": 0
			}
		},
		{
			"id": "foghorn.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "foghorn.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 83
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 13,
						"hits": [29],
						"damage": 58
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 39,
						"hits": [50],
						"damage": 66
					}
				],
				"damage": 207,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "foghorn.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 83
					},
					{
						"id": "foghorn.f",
						"by": "route",
						"lead": null,
						"at": 13,
						"hits": [27],
						"damage": 76
					},
					{
						"id": "foghorn.n",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [57],
						"damage": 44
					},
					{
						"id": "foghorn.shot",
						"by": "fork",
						"lead": null,
						"at": 67,
						"hits": [78],
						"damage": 44
					}
				],
				"damage": 247,
				"frames": 78,
				"reach": 0
			}
		},
		{
			"id": "foghorn.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "foghorn.n",
					"by": "open",
					"lead": null,
					"at": -21,
					"hits": [0],
					"damage": 72
				}, {
					"id": "foghorn.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						39,
						46,
						54,
						61,
						68,
						76,
						83,
						91,
						98,
						105
					],
					"damage": 279
				}],
				"damage": 351,
				"frames": 105,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "limpet.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.main",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0, 4],
						"damage": 70
					},
					{
						"id": "limpet.n",
						"by": "open",
						"lead": "step",
						"at": 8,
						"hits": [25, 40],
						"damage": 50
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 48,
						"hits": [61],
						"damage": 51
					}
				],
				"damage": 171,
				"frames": 61,
				"reach": 58
			},
			"full": {
				"beats": [
					{
						"id": "limpet.main",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0, 4],
						"damage": 70
					},
					{
						"id": "limpet.n",
						"by": "open",
						"lead": null,
						"at": 18,
						"hits": [33, 48],
						"damage": 50
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 56,
						"hits": [
							66,
							84,
							102,
							120,
							156
						],
						"damage": 93
					}
				],
				"damage": 213,
				"frames": 156,
				"reach": 58
			}
		},
		{
			"id": "limpet.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.sub",
						"by": "open",
						"lead": null,
						"at": -38,
						"hits": [0],
						"damage": 52
					},
					{
						"id": "limpet.s",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [22],
						"damage": 58
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [47],
						"damage": 64
					}
				],
				"damage": 174,
				"frames": 47,
				"reach": 48
			},
			"full": {
				"beats": [
					{
						"id": "limpet.sub",
						"by": "open",
						"lead": null,
						"at": -38,
						"hits": [0],
						"damage": 52
					},
					{
						"id": "limpet.s",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [22],
						"damage": 58
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [
							42,
							60,
							78,
							96,
							132
						],
						"damage": 120
					}
				],
				"damage": 230,
				"frames": 132,
				"reach": 48
			}
		},
		{
			"id": "limpet.sub.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.sub.back",
						"by": "open",
						"lead": null,
						"at": -72,
						"hits": [0, 46],
						"damage": 41
					},
					{
						"id": "limpet.s",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [22],
						"damage": 36
					},
					{
						"id": "limpet.f",
						"by": "open",
						"lead": "step",
						"at": 29,
						"hits": [44],
						"damage": 24
					}
				],
				"damage": 101,
				"frames": 46,
				"reach": 38
			},
			"full": null
		},
		{
			"id": "limpet.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.spshot",
						"by": "open",
						"lead": null,
						"at": -69,
						"hits": [0, 1],
						"damage": 77
					},
					{
						"id": "limpet.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [20, 35],
						"damage": 48
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 43,
						"hits": [56],
						"damage": 48
					}
				],
				"damage": 173,
				"frames": 56,
				"reach": 18
			},
			"full": {
				"beats": [
					{
						"id": "limpet.spshot",
						"by": "open",
						"lead": null,
						"at": -69,
						"hits": [0, 1],
						"damage": 77
					},
					{
						"id": "limpet.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [20, 35],
						"damage": 48
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 43,
						"hits": [
							53,
							71,
							89,
							107,
							143
						],
						"damage": 87
					}
				],
				"damage": 212,
				"frames": 143,
				"reach": 18
			}
		},
		{
			"id": "limpet.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.cs",
						"by": "open",
						"lead": null,
						"at": -58,
						"hits": [0],
						"damage": 38
					},
					{
						"id": "limpet.f",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [24],
						"damage": 60
					},
					{
						"id": "limpet.f",
						"by": "open",
						"lead": "step",
						"at": 34,
						"hits": [49],
						"damage": 45
					}
				],
				"damage": 143,
				"frames": 49,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "limpet.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0, 15],
						"damage": 76
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 23,
						"hits": [40],
						"damage": 60
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 50,
						"hits": [65],
						"damage": 66
					}
				],
				"damage": 202,
				"frames": 65,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "limpet.n",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0, 15],
						"damage": 76
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 23,
						"hits": [40],
						"damage": 60
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 50,
						"hits": [
							60,
							78,
							96,
							114,
							150
						],
						"damage": 127
					}
				],
				"damage": 263,
				"frames": 150,
				"reach": 0
			}
		},
		{
			"id": "limpet.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [31],
						"damage": 58
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 41,
						"hits": [56],
						"damage": 64
					}
				],
				"damage": 196,
				"frames": 56,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "limpet.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [31],
						"damage": 58
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 41,
						"hits": [
							51,
							69,
							87,
							105,
							141
						],
						"damage": 120
					}
				],
				"damage": 252,
				"frames": 141,
				"reach": 0
			}
		},
		{
			"id": "limpet.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.s",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "limpet.s",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [26],
						"damage": 60
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [51],
						"damage": 66
					}
				],
				"damage": 198,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "limpet.s",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "limpet.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [25, 40],
						"damage": 62
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 48,
						"hits": [
							58,
							76,
							94,
							112,
							148
						],
						"damage": 127
					}
				],
				"damage": 261,
				"frames": 148,
				"reach": 0
			}
		},
		{
			"id": "limpet.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.b",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [32],
						"damage": 58
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 42,
						"hits": [57],
						"damage": 64
					}
				],
				"damage": 194,
				"frames": 57,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "limpet.b",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [32],
						"damage": 58
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 42,
						"hits": [
							52,
							70,
							88,
							106,
							142
						],
						"damage": 120
					}
				],
				"damage": 250,
				"frames": 142,
				"reach": 0
			}
		},
		{
			"id": "limpet.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "limpet.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [28],
						"damage": 58
					},
					{
						"id": "limpet.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [53],
						"damage": 64
					}
				],
				"damage": 190,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "limpet.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 68
					},
					{
						"id": "limpet.s",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [28],
						"damage": 58
					},
					{
						"id": "limpet.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							48,
							66,
							84,
							102,
							138
						],
						"damage": 120
					}
				],
				"damage": 246,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "limpet.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "limpet.n",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0, 15],
					"damage": 76
				}, {
					"id": "limpet.super",
					"by": "fork",
					"lead": null,
					"at": 20,
					"hits": [
						55,
						59,
						66,
						70,
						82,
						86,
						90,
						94
					],
					"damage": 221
				}],
				"damage": 297,
				"frames": 94,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "semaphore.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "semaphore.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 30
					},
					{
						"id": "semaphore.spmelee",
						"by": "route",
						"lead": null,
						"at": 30,
						"hits": [44, 47],
						"damage": 58
					}
				],
				"damage": 142,
				"frames": 47,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "semaphore.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 33
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [
							38,
							54,
							70,
							86,
							102,
							123,
							128,
							133,
							134
						],
						"damage": 94
					}
				],
				"damage": 181,
				"frames": 134,
				"reach": 100
			}
		},
		{
			"id": "semaphore.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.sub",
						"by": "open",
						"lead": null,
						"at": -36,
						"hits": [0, 14],
						"damage": 84
					},
					{
						"id": "semaphore.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 27
					},
					{
						"id": "semaphore.spmelee",
						"by": "route",
						"lead": null,
						"at": 30,
						"hits": [44, 47],
						"damage": 51
					}
				],
				"damage": 162,
				"frames": 47,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.sub",
						"by": "open",
						"lead": null,
						"at": -36,
						"hits": [0, 14],
						"damage": 84
					},
					{
						"id": "semaphore.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 30
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [
							38,
							54,
							70,
							86,
							102,
							123,
							128,
							133,
							134
						],
						"damage": 79
					}
				],
				"damage": 193,
				"frames": 134,
				"reach": 100
			}
		},
		{
			"id": "semaphore.sub.side",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.sub.side",
						"by": "open",
						"lead": null,
						"at": -42,
						"hits": [
							0,
							5,
							11,
							31
						],
						"damage": 91
					},
					{
						"id": "semaphore.f",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [20],
						"damage": 34
					},
					{
						"id": "semaphore.f",
						"by": "chain",
						"lead": null,
						"at": 29,
						"hits": [43],
						"damage": 34
					}
				],
				"damage": 159,
				"frames": 43,
				"reach": 70
			},
			"full": null
		},
		{
			"id": "semaphore.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.cs",
						"by": "open",
						"lead": null,
						"at": -34,
						"hits": [0],
						"damage": 42
					},
					{
						"id": "semaphore.f",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [29],
						"damage": 34
					},
					{
						"id": "semaphore.spmelee",
						"by": "route",
						"lead": null,
						"at": 39,
						"hits": [53, 56],
						"damage": 69
					}
				],
				"damage": 145,
				"frames": 56,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.cs",
						"by": "open",
						"lead": null,
						"at": -34,
						"hits": [0],
						"damage": 42
					},
					{
						"id": "semaphore.n",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 37
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [
							47,
							63,
							79,
							95,
							111,
							132,
							137,
							142,
							143
						],
						"damage": 124
					}
				],
				"damage": 203,
				"frames": 143,
				"reach": 100
			}
		},
		{
			"id": "semaphore.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 46
					},
					{
						"id": "semaphore.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [18],
						"damage": 45
					},
					{
						"id": "semaphore.spmelee",
						"by": "route",
						"lead": null,
						"at": 29,
						"hits": [50],
						"damage": 62
					}
				],
				"damage": 153,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "semaphore.n",
					"by": "open",
					"lead": null,
					"at": -17,
					"hits": [0],
					"damage": 46
				}, {
					"id": "semaphore.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						17,
						33,
						49,
						65,
						81,
						102,
						107,
						112,
						113
					],
					"damage": 178
				}],
				"damage": 224,
				"frames": 113,
				"reach": 0
			}
		},
		{
			"id": "semaphore.f",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "semaphore.f",
					"by": "open",
					"lead": null,
					"at": -16,
					"hits": [0],
					"damage": 42
				}, {
					"id": "semaphore.spmelee",
					"by": "route",
					"lead": null,
					"at": 10,
					"hits": [
						24,
						27,
						40,
						47,
						54
					],
					"damage": 130
				}],
				"damage": 172,
				"frames": 54,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.f",
						"by": "open",
						"lead": null,
						"at": -16,
						"hits": [0],
						"damage": 42
					},
					{
						"id": "semaphore.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 39
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [
							39,
							55,
							71,
							87,
							103,
							124,
							129,
							134,
							135
						],
						"damage": 156
					}
				],
				"damage": 237,
				"frames": 135,
				"reach": 0
			}
		},
		{
			"id": "semaphore.s",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "semaphore.s",
					"by": "open",
					"lead": null,
					"at": -17,
					"hits": [0],
					"damage": 42
				}, {
					"id": "semaphore.spmelee",
					"by": "route",
					"lead": null,
					"at": 10,
					"hits": [
						24,
						27,
						40,
						47
					],
					"damage": 100
				}],
				"damage": 142,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "semaphore.s",
					"by": "open",
					"lead": null,
					"at": -17,
					"hits": [0],
					"damage": 42
				}, {
					"id": "semaphore.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						17,
						33,
						49,
						65,
						81,
						102,
						107,
						112,
						113
					],
					"damage": 178
				}],
				"damage": 220,
				"frames": 113,
				"reach": 0
			}
		},
		{
			"id": "semaphore.b",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "semaphore.b",
					"by": "open",
					"lead": null,
					"at": -18,
					"hits": [0],
					"damage": 62
				}, {
					"id": "semaphore.spmelee",
					"by": "route",
					"lead": null,
					"at": 14,
					"hits": [
						28,
						31,
						44,
						51
					],
					"damage": 100
				}],
				"damage": 162,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.b",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "semaphore.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [26],
						"damage": 37
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [
							43,
							59,
							75,
							91,
							107,
							128,
							133,
							138,
							139
						],
						"damage": 124
					}
				],
				"damage": 223,
				"frames": 139,
				"reach": 0
			}
		},
		{
			"id": "semaphore.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "semaphore.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 44
					},
					{
						"id": "semaphore.b",
						"by": "route",
						"lead": null,
						"at": 8,
						"hits": [21],
						"damage": 50
					},
					{
						"id": "semaphore.spmelee",
						"by": "route",
						"lead": null,
						"at": 35,
						"hits": [49, 52],
						"damage": 55
					}
				],
				"damage": 149,
				"frames": 52,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "semaphore.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 44
					},
					{
						"id": "semaphore.s",
						"by": "route",
						"lead": null,
						"at": 8,
						"hits": [20],
						"damage": 34
					},
					{
						"id": "semaphore.rush",
						"by": "fork",
						"lead": null,
						"at": 30,
						"hits": [
							37,
							53,
							69,
							85,
							101,
							122,
							129,
							133
						],
						"damage": 124
					}
				],
				"damage": 202,
				"frames": 133,
				"reach": 0
			}
		},
		{
			"id": "semaphore.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "semaphore.n",
					"by": "open",
					"lead": null,
					"at": -16,
					"hits": [0],
					"damage": 46
				}, {
					"id": "semaphore.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						43,
						51,
						54,
						61,
						71,
						76,
						78,
						86,
						91,
						93,
						106,
						111,
						113,
						118
					],
					"damage": 282
				}],
				"damage": 328,
				"frames": 118,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "ballast.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.main",
						"by": "open",
						"lead": null,
						"at": -10,
						"hits": [
							0,
							5,
							10
						],
						"damage": 44
					},
					{
						"id": "ballast.n",
						"by": "open",
						"lead": "step",
						"at": 17,
						"hits": [33],
						"damage": 54
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 43,
						"hits": [53],
						"damage": 68
					}
				],
				"damage": 166,
				"frames": 53,
				"reach": 38
			},
			"full": {
				"beats": [
					{
						"id": "ballast.main",
						"by": "open",
						"lead": null,
						"at": -10,
						"hits": [
							0,
							5,
							10
						],
						"damage": 44
					},
					{
						"id": "ballast.b",
						"by": "route",
						"lead": null,
						"at": 15,
						"hits": [39],
						"damage": 70
					},
					{
						"id": "ballast.b",
						"by": "route",
						"lead": null,
						"at": 49,
						"hits": [71],
						"damage": 54
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 81,
						"hits": [95],
						"damage": 29
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 105,
						"hits": [115],
						"damage": 28
					}
				],
				"damage": 225,
				"frames": 115,
				"reach": 38
			}
		},
		{
			"id": "ballast.main.aft",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.main.aft",
						"by": "open",
						"lead": null,
						"at": -10,
						"hits": [
							0,
							4,
							8
						],
						"damage": 41
					},
					{
						"id": "ballast.n",
						"by": "open",
						"lead": "step",
						"at": 15,
						"hits": [31],
						"damage": 54
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 41,
						"hits": [51],
						"damage": 68
					}
				],
				"damage": 163,
				"frames": 51,
				"reach": 38
			},
			"full": {
				"beats": [
					{
						"id": "ballast.main.aft",
						"by": "open",
						"lead": null,
						"at": -10,
						"hits": [
							0,
							4,
							8
						],
						"damage": 41
					},
					{
						"id": "ballast.b",
						"by": "route",
						"lead": null,
						"at": 13,
						"hits": [37],
						"damage": 70
					},
					{
						"id": "ballast.b",
						"by": "route",
						"lead": null,
						"at": 47,
						"hits": [69],
						"damage": 54
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 79,
						"hits": [93],
						"damage": 29
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 103,
						"hits": [113],
						"damage": 28
					}
				],
				"damage": 222,
				"frames": 113,
				"reach": 38
			}
		},
		{
			"id": "ballast.main.light",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.main.light",
						"by": "open",
						"lead": null,
						"at": -9,
						"hits": [
							0,
							4,
							8,
							12
						],
						"damage": 43
					},
					{
						"id": "ballast.n",
						"by": "open",
						"lead": "step",
						"at": 19,
						"hits": [35],
						"damage": 51
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 45,
						"hits": [55],
						"damage": 64
					}
				],
				"damage": 158,
				"frames": 55,
				"reach": 38
			},
			"full": {
				"beats": [
					{
						"id": "ballast.main.light",
						"by": "open",
						"lead": null,
						"at": -9,
						"hits": [
							0,
							4,
							8,
							12
						],
						"damage": 43
					},
					{
						"id": "ballast.b",
						"by": "route",
						"lead": null,
						"at": 17,
						"hits": [41],
						"damage": 66
					},
					{
						"id": "ballast.b",
						"by": "open",
						"lead": "step",
						"at": 51,
						"hits": [75],
						"damage": 50
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 85,
						"hits": [99],
						"damage": 27
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 109,
						"hits": [119],
						"damage": 23
					}
				],
				"damage": 209,
				"frames": 119,
				"reach": 58
			}
		},
		{
			"id": "ballast.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.spmelee",
						"by": "open",
						"lead": null,
						"at": -25,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 44
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [44],
						"damage": 51
					}
				],
				"damage": 187,
				"frames": 44,
				"reach": 110
			},
			"full": {
				"beats": [
					{
						"id": "ballast.spmelee",
						"by": "open",
						"lead": null,
						"at": -25,
						"hits": [0],
						"damage": 92
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 44
					},
					{
						"id": "ballast.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							44,
							60,
							74,
							87,
							100,
							127,
							128
						],
						"damage": 90
					}
				],
				"damage": 226,
				"frames": 128,
				"reach": 110
			}
		},
		{
			"id": "ballast.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.cs",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "ballast.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [29],
						"damage": 48
					},
					{
						"id": "ballast.f",
						"by": "open",
						"lead": "step",
						"at": 36,
						"hits": [52],
						"damage": 37
					}
				],
				"damage": 175,
				"frames": 52,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "ballast.cs",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "ballast.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [29],
						"damage": 48
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 40,
						"hits": [54],
						"damage": 28
					},
					{
						"id": "ballast.rush",
						"by": "fork",
						"lead": null,
						"at": 64,
						"hits": [
							74,
							90,
							104,
							117,
							130,
							157,
							158
						],
						"damage": 40
					}
				],
				"damage": 206,
				"frames": 158,
				"reach": 100
			}
		},
		{
			"id": "ballast.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.n",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "ballast.n",
						"by": "chain",
						"lead": null,
						"at": 9,
						"hits": [23],
						"damage": 40
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [47],
						"damage": 70
					}
				],
				"damage": 172,
				"frames": 47,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "ballast.n",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 62
				}, {
					"id": "ballast.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						20,
						36,
						50,
						63,
						76,
						103,
						104
					],
					"damage": 167
				}],
				"damage": 229,
				"frames": 104,
				"reach": 0
			}
		},
		{
			"id": "ballast.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 81
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 50
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [48],
						"damage": 62
					}
				],
				"damage": 193,
				"frames": 48,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "ballast.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 81
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 50
					},
					{
						"id": "ballast.rush",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [
							48,
							64,
							78,
							91,
							104,
							131,
							132
						],
						"damage": 118
					}
				],
				"damage": 249,
				"frames": 132,
				"reach": 0
			}
		},
		{
			"id": "ballast.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.s",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 54
					},
					{
						"id": "ballast.spmelee",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [29],
						"damage": 74
					},
					{
						"id": "ballast.f",
						"by": "route",
						"lead": null,
						"at": 39,
						"hits": [53],
						"damage": 41
					}
				],
				"damage": 169,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [{
					"id": "ballast.s",
					"by": "open",
					"lead": null,
					"at": -22,
					"hits": [0],
					"damage": 54
				}, {
					"id": "ballast.rush",
					"by": "fork",
					"lead": null,
					"at": 10,
					"hits": [
						20,
						36,
						50,
						63,
						76,
						103,
						104
					],
					"damage": 167
				}],
				"damage": 221,
				"frames": 104,
				"reach": 0
			}
		},
		{
			"id": "ballast.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 50
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [44],
						"damage": 62
					}
				],
				"damage": 192,
				"frames": 44,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "ballast.b",
						"by": "open",
						"lead": null,
						"at": -24,
						"hits": [0],
						"damage": 80
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 50
					},
					{
						"id": "ballast.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							44,
							60,
							74,
							87,
							100,
							127,
							128
						],
						"damage": 118
					}
				],
				"damage": 248,
				"frames": 128,
				"reach": 0
			}
		},
		{
			"id": "ballast.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "ballast.d",
						"by": "open",
						"lead": "dash",
						"at": -22,
						"hits": [0],
						"damage": 73
					},
					{
						"id": "ballast.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [25],
						"damage": 50
					},
					{
						"id": "ballast.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [46],
						"damage": 62
					}
				],
				"damage": 185,
				"frames": 46,
				"reach": 0
			},
			"full": null
		},
		{
			"id": "ballast.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "ballast.n",
					"by": "open",
					"lead": null,
					"at": -19,
					"hits": [0],
					"damage": 62
				}, {
					"id": "ballast.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						47,
						60,
						69,
						74
					],
					"damage": 236
				}],
				"damage": 298,
				"frames": 74,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "skipjack.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.main",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 47
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [39],
						"damage": 55
					}
				],
				"damage": 180,
				"frames": 39,
				"reach": 90
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.main",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 47
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [42],
						"damage": 42
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 53,
						"hits": [65],
						"damage": 24
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 75,
						"hits": [84],
						"damage": 17
					}
				],
				"damage": 208,
				"frames": 84,
				"reach": 90
			}
		},
		{
			"id": "skipjack.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.sub",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 52
					},
					{
						"id": "skipjack.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 69
					},
					{
						"id": "skipjack.n",
						"by": "open",
						"lead": "step",
						"at": 31,
						"hits": [45],
						"damage": 40
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 55,
						"hits": [63],
						"damage": 44
					}
				],
				"damage": 205,
				"frames": 63,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.sub",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 52
					},
					{
						"id": "skipjack.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [27],
						"damage": 71
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 38,
						"hits": [50],
						"damage": 40
					},
					{
						"id": "skipjack.rush",
						"by": "fork",
						"lead": null,
						"at": 60,
						"hits": [
							70,
							97,
							120,
							140,
							171
						],
						"damage": 74
					}
				],
				"damage": 237,
				"frames": 171,
				"reach": 70
			}
		},
		{
			"id": "skipjack.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.spshot",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "skipjack.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [27],
						"damage": 58
					},
					{
						"id": "skipjack.f",
						"by": "open",
						"lead": "step",
						"at": 34,
						"hits": [50],
						"damage": 39
					}
				],
				"damage": 193,
				"frames": 50,
				"reach": 150
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.spshot",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "skipjack.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [26],
						"damage": 41
					},
					{
						"id": "skipjack.rush",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [
							46,
							73,
							96,
							116,
							147
						],
						"damage": 85
					}
				],
				"damage": 222,
				"frames": 147,
				"reach": 100
			}
		},
		{
			"id": "skipjack.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.cs",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 108
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 47
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [39],
						"damage": 55
					}
				],
				"damage": 210,
				"frames": 39,
				"reach": 90
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.cs",
						"by": "open",
						"lead": null,
						"at": -23,
						"hits": [0],
						"damage": 108
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 47
					},
					{
						"id": "skipjack.rush",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [
							41,
							68,
							91,
							111,
							142
						],
						"damage": 97
					}
				],
				"damage": 252,
				"frames": 142,
				"reach": 90
			}
		},
		{
			"id": "skipjack.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 68
					},
					{
						"id": "skipjack.s",
						"by": "open",
						"lead": "step",
						"at": 28,
						"hits": [42],
						"damage": 41
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 52,
						"hits": [60],
						"damage": 50
					}
				],
				"damage": 225,
				"frames": 60,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.n",
						"by": "open",
						"lead": null,
						"at": -17,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 68
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [44],
						"damage": 43
					},
					{
						"id": "skipjack.rush",
						"by": "fork",
						"lead": null,
						"at": 54,
						"hits": [
							64,
							91,
							114,
							134,
							165
						],
						"damage": 85
					}
				],
				"damage": 262,
				"frames": 165,
				"reach": 0
			}
		},
		{
			"id": "skipjack.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [26],
						"damage": 53
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [45],
						"damage": 66
					}
				],
				"damage": 205,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [26],
						"damage": 53
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 36,
						"hits": [47],
						"damage": 51
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 58,
						"hits": [70],
						"damage": 30
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 80,
						"hits": [89],
						"damage": 28
					}
				],
				"damage": 248,
				"frames": 89,
				"reach": 0
			}
		},
		{
			"id": "skipjack.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.s",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 68
					},
					{
						"id": "skipjack.s",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [44],
						"damage": 41
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 54,
						"hits": [63],
						"damage": 50
					}
				],
				"damage": 221,
				"frames": 63,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.s",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 62
					},
					{
						"id": "skipjack.pass",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [21],
						"damage": 68
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [44],
						"damage": 43
					},
					{
						"id": "skipjack.rush",
						"by": "fork",
						"lead": null,
						"at": 54,
						"hits": [
							64,
							91,
							114,
							134,
							165
						],
						"damage": 85
					}
				],
				"damage": 258,
				"frames": 165,
				"reach": 0
			}
		},
		{
			"id": "skipjack.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "skipjack.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [23],
						"damage": 53
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [42],
						"damage": 66
					}
				],
				"damage": 207,
				"frames": 42,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "skipjack.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "skipjack.f",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [25],
						"damage": 69
					},
					{
						"id": "skipjack.n",
						"by": "route",
						"lead": null,
						"at": 39,
						"hits": [51],
						"damage": 40
					},
					{
						"id": "skipjack.shot",
						"by": "fork",
						"lead": null,
						"at": 61,
						"hits": [70],
						"damage": 44
					}
				],
				"damage": 241,
				"frames": 70,
				"reach": 0
			}
		},
		{
			"id": "skipjack.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "skipjack.n",
					"by": "open",
					"lead": null,
					"at": -16,
					"hits": [0],
					"damage": 66
				}, {
					"id": "skipjack.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						31,
						32,
						37,
						42,
						48,
						53,
						58,
						59,
						64,
						69,
						70,
						80
					],
					"damage": 269
				}],
				"damage": 335,
				"frames": 80,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "outrigger.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.main",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 56
					},
					{
						"id": "outrigger.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 60
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [49],
						"damage": 50
					}
				],
				"damage": 166,
				"frames": 49,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.main",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 56
					},
					{
						"id": "outrigger.n",
						"by": "open",
						"lead": null,
						"at": 14,
						"hits": [35],
						"damage": 66
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 40,
						"hits": [
							51,
							69,
							87,
							105,
							133,
							136,
							139
						],
						"damage": 121
					}
				],
				"damage": 243,
				"frames": 139,
				"reach": 70
			}
		},
		{
			"id": "outrigger.main.away",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.main.away",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 51
					},
					{
						"id": "outrigger.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 60
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [49],
						"damage": 50
					}
				],
				"damage": 161,
				"frames": 49,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.main.away",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 51
					},
					{
						"id": "outrigger.n",
						"by": "open",
						"lead": null,
						"at": 12,
						"hits": [34],
						"damage": 66
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 39,
						"hits": [
							50,
							68,
							86,
							104,
							132,
							135,
							138
						],
						"damage": 121
					}
				],
				"damage": 238,
				"frames": 138,
				"reach": 70
			}
		},
		{
			"id": "outrigger.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.spmelee",
						"by": "open",
						"lead": null,
						"at": -13,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 69
					},
					{
						"id": "outrigger.lift",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [42],
						"damage": 39
					},
					{
						"id": "outrigger.f",
						"by": "route",
						"lead": null,
						"at": 47,
						"hits": [62],
						"damage": 40
					}
				],
				"damage": 222,
				"frames": 62,
				"reach": 18
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.spmelee",
						"by": "open",
						"lead": null,
						"at": -13,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [26],
						"damage": 69
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 31,
						"hits": [
							42,
							60,
							78,
							96,
							124,
							127,
							130
						],
						"damage": 133
					}
				],
				"damage": 276,
				"frames": 130,
				"reach": 18
			}
		},
		{
			"id": "outrigger.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.n",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "outrigger.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 64
					},
					{
						"id": "outrigger.lift",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [37],
						"damage": 40
					},
					{
						"id": "outrigger.f",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [57],
						"damage": 42
					}
				],
				"damage": 232,
				"frames": 57,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.n",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 86
					},
					{
						"id": "outrigger.s",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 64
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [
							37,
							55,
							73,
							91,
							119,
							122,
							125
						],
						"damage": 137
					}
				],
				"damage": 287,
				"frames": 125,
				"reach": 0
			}
		},
		{
			"id": "outrigger.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 69
					},
					{
						"id": "outrigger.s",
						"by": "route",
						"lead": null,
						"at": 35,
						"hits": [51],
						"damage": 49
					}
				],
				"damage": 202,
				"frames": 51,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.f",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 84
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [30],
						"damage": 69
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [
							46,
							64,
							82,
							100,
							128,
							131,
							134
						],
						"damage": 133
					}
				],
				"damage": 286,
				"frames": 134,
				"reach": 0
			}
		},
		{
			"id": "outrigger.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.s",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 71
					},
					{
						"id": "outrigger.lift",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [37],
						"damage": 40
					},
					{
						"id": "outrigger.f",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [57],
						"damage": 42
					}
				],
				"damage": 231,
				"frames": 57,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.s",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 71
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [
							37,
							55,
							73,
							91,
							119,
							122,
							125
						],
						"damage": 137
					}
				],
				"damage": 286,
				"frames": 125,
				"reach": 0
			}
		},
		{
			"id": "outrigger.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.b",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 69
					},
					{
						"id": "outrigger.lift",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [37],
						"damage": 39
					},
					{
						"id": "outrigger.f",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [57],
						"damage": 40
					}
				],
				"damage": 222,
				"frames": 57,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.b",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 74
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 69
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 26,
						"hits": [
							37,
							55,
							73,
							91,
							119,
							122,
							125
						],
						"damage": 133
					}
				],
				"damage": 276,
				"frames": 125,
				"reach": 0
			}
		},
		{
			"id": "outrigger.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "outrigger.d",
						"by": "open",
						"lead": "dash",
						"at": -23,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [27],
						"damage": 69
					},
					{
						"id": "outrigger.lift",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [43],
						"damage": 39
					},
					{
						"id": "outrigger.f",
						"by": "route",
						"lead": null,
						"at": 48,
						"hits": [63],
						"damage": 40
					}
				],
				"damage": 224,
				"frames": 63,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "outrigger.d",
						"by": "open",
						"lead": "dash",
						"at": -23,
						"hits": [0],
						"damage": 76
					},
					{
						"id": "outrigger.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [27],
						"damage": 69
					},
					{
						"id": "outrigger.rush",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [
							43,
							61,
							79,
							97,
							125,
							128,
							131
						],
						"damage": 133
					}
				],
				"damage": 278,
				"frames": 131,
				"reach": 0
			}
		},
		{
			"id": "outrigger.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "outrigger.n",
					"by": "open",
					"lead": null,
					"at": -19,
					"hits": [0],
					"damage": 86
				}, {
					"id": "outrigger.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						38,
						48,
						58,
						67,
						77,
						87,
						97,
						104
					],
					"damage": 298
				}],
				"damage": 384,
				"frames": 104,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "capstan.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.main",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [28],
						"damage": 68
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [50],
						"damage": 65
					}
				],
				"damage": 223,
				"frames": 50,
				"reach": 80
			},
			"full": null
		},
		{
			"id": "capstan.main.one",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.main.one",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 114
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [29],
						"damage": 68
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 39,
						"hits": [51],
						"damage": 65
					}
				],
				"damage": 247,
				"frames": 51,
				"reach": 70
			},
			"full": null
		},
		{
			"id": "capstan.main.two",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.main.two",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 138
					},
					{
						"id": "capstan.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 62
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 35,
						"hits": [51],
						"damage": 44
					}
				],
				"damage": 244,
				"frames": 51,
				"reach": 120
			},
			"full": null
		},
		{
			"id": "capstan.main.three",
			"burst": null,
			"quick": {
				"beats": [{
					"id": "capstan.main.three",
					"by": "open",
					"lead": null,
					"at": -20,
					"hits": [0],
					"damage": 166
				}, {
					"id": "capstan.n",
					"by": "open",
					"lead": "step",
					"at": 7,
					"hits": [35],
					"damage": 58
				}],
				"damage": 224,
				"frames": 35,
				"reach": 70
			},
			"full": null
		},
		{
			"id": "capstan.main.reverse",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.main.reverse",
						"by": "open",
						"lead": null,
						"at": -14,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [27],
						"damage": 68
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 37,
						"hits": [49],
						"damage": 65
					}
				],
				"damage": 223,
				"frames": 49,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "capstan.sub.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.sub.back",
						"by": "open",
						"lead": null,
						"at": -9,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 77
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [46],
						"damage": 77
					}
				],
				"damage": 226,
				"frames": 46,
				"reach": 18
			},
			"full": {
				"beats": [
					{
						"id": "capstan.sub.back",
						"by": "open",
						"lead": null,
						"at": -9,
						"hits": [0],
						"damage": 72
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 77
					},
					{
						"id": "capstan.rush",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							44,
							63,
							73,
							83,
							93,
							103,
							128
						],
						"damage": 120
					}
				],
				"damage": 269,
				"frames": 128,
				"reach": 18
			}
		},
		{
			"id": "capstan.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.spshot",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 48
					},
					{
						"id": "capstan.s",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 77
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [51],
						"damage": 84
					}
				],
				"damage": 209,
				"frames": 51,
				"reach": 70
			},
			"full": {
				"beats": [
					{
						"id": "capstan.spshot",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 48
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": null,
						"at": 22,
						"hits": [41],
						"damage": 82
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 48,
						"hits": [64],
						"damage": 65
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 74,
						"hits": [86],
						"damage": 61
					}
				],
				"damage": 256,
				"frames": 86,
				"reach": 70
			}
		},
		{
			"id": "capstan.spshot.side",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.spshot.side",
						"by": "open",
						"lead": null,
						"at": -66,
						"hits": [0],
						"damage": 44
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [24],
						"damage": 82
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [46],
						"damage": 84
					}
				],
				"damage": 210,
				"frames": 46,
				"reach": 90
			},
			"full": null
		},
		{
			"id": "capstan.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.cs",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 122
					},
					{
						"id": "capstan.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 62
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 35,
						"hits": [51],
						"damage": 44
					}
				],
				"damage": 228,
				"frames": 51,
				"reach": 120
			},
			"full": null
		},
		{
			"id": "capstan.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.n",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "capstan.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [25],
						"damage": 74
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [48],
						"damage": 80
					}
				],
				"damage": 250,
				"frames": 48,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "capstan.n",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "capstan.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [19],
						"damage": 58
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [47],
						"damage": 65
					},
					{
						"id": "capstan.rush",
						"by": "fork",
						"lead": null,
						"at": 57,
						"hits": [
							67,
							86,
							96,
							106,
							116,
							126,
							151
						],
						"damage": 92
					}
				],
				"damage": 311,
				"frames": 151,
				"reach": 0
			}
		},
		{
			"id": "capstan.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.f",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 36
					},
					{
						"id": "capstan.n",
						"by": "open",
						"lead": "step",
						"at": 7,
						"hits": [23],
						"damage": 89
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [45],
						"damage": 92
					}
				],
				"damage": 217,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "capstan.f",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 36
					},
					{
						"id": "capstan.d",
						"by": "open",
						"lead": "dash",
						"at": 7,
						"hits": [28],
						"damage": 87
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 39,
						"hits": [53],
						"damage": 70
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 63,
						"hits": [75],
						"damage": 67
					}
				],
				"damage": 260,
				"frames": 75,
				"reach": 0
			}
		},
		{
			"id": "capstan.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.s",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 79
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [46],
						"damage": 80
					}
				],
				"damage": 249,
				"frames": 46,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "capstan.s",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 90
					},
					{
						"id": "capstan.lift",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [19],
						"damage": 58
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [47],
						"damage": 65
					},
					{
						"id": "capstan.rush",
						"by": "fork",
						"lead": null,
						"at": 57,
						"hits": [
							67,
							86,
							96,
							106,
							116,
							126,
							151
						],
						"damage": 92
					}
				],
				"damage": 305,
				"frames": 151,
				"reach": 0
			}
		},
		{
			"id": "capstan.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.b",
						"by": "open",
						"lead": null,
						"at": -21,
						"hits": [0],
						"damage": 82
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 14,
						"hits": [28],
						"damage": 77
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 38,
						"hits": [50],
						"damage": 77
					}
				],
				"damage": 236,
				"frames": 50,
				"reach": 0
			},
			"full": null
		},
		{
			"id": "capstan.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "capstan.d",
						"by": "open",
						"lead": "dash",
						"at": -21,
						"hits": [0],
						"damage": 94
					},
					{
						"id": "capstan.n",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [25],
						"damage": 77
					},
					{
						"id": "capstan.shot",
						"by": "fork",
						"lead": null,
						"at": 35,
						"hits": [47],
						"damage": 77
					}
				],
				"damage": 248,
				"frames": 47,
				"reach": 0
			},
			"full": null
		},
		{
			"id": "capstan.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "capstan.n",
					"by": "open",
					"lead": null,
					"at": -18,
					"hits": [0],
					"damage": 96
				}, {
					"id": "capstan.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						38,
						47,
						57,
						66,
						76,
						86,
						95,
						104
					],
					"damage": 282
				}],
				"damage": 378,
				"frames": 104,
				"reach": 0
			},
			"full": null
		}
	],
	[
		{
			"id": "davit.main",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [21],
						"damage": 40
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 31,
						"hits": [44],
						"damage": 60
					}
				],
				"damage": 166,
				"frames": 44,
				"reach": 100
			},
			"full": {
				"beats": [
					{
						"id": "davit.main",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.n",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [23],
						"damage": 47
					},
					{
						"id": "davit.slam",
						"by": "fork",
						"lead": null,
						"at": 33,
						"hits": [
							42,
							61,
							67,
							73,
							79,
							85,
							91,
							105
						],
						"damage": 90
					}
				],
				"damage": 203,
				"frames": 105,
				"reach": 90
			}
		},
		{
			"id": "davit.sub",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.sub",
						"by": "open",
						"lead": null,
						"at": -51,
						"hits": [0],
						"damage": 87
					},
					{
						"id": "davit.b",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [32],
						"damage": 67
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [55],
						"damage": 54
					}
				],
				"damage": 208,
				"frames": 55,
				"reach": 100
			},
			"full": null
		},
		{
			"id": "davit.spshot",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.spshot",
						"by": "open",
						"lead": null,
						"at": -47,
						"hits": [0, 25],
						"damage": 115
					},
					{
						"id": "davit.sub",
						"by": "open",
						"lead": null,
						"at": 5,
						"hits": [25],
						"damage": 62
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 30,
						"hits": [48],
						"damage": 20
					}
				],
				"damage": 197,
				"frames": 48,
				"reach": 120
			},
			"full": null
		},
		{
			"id": "davit.spshot.back",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.spshot.back",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 40
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [18],
						"damage": 82
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 28,
						"hits": [49],
						"damage": 49
					}
				],
				"damage": 171,
				"frames": 49,
				"reach": 150
			},
			"full": {
				"beats": [
					{
						"id": "davit.spshot.back",
						"by": "open",
						"lead": null,
						"at": -22,
						"hits": [0],
						"damage": 40
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [32],
						"damage": 75
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 42,
						"hits": [66],
						"damage": 58
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 76,
						"hits": [89],
						"damage": 44
					}
				],
				"damage": 217,
				"frames": 89,
				"reach": 150
			}
		},
		{
			"id": "davit.spmelee",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.spmelee",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [31],
						"damage": 62
					},
					{
						"id": "davit.main",
						"by": "route",
						"lead": null,
						"at": 41,
						"hits": [54],
						"damage": 33
					}
				],
				"damage": 191,
				"frames": 54,
				"reach": 120
			},
			"full": {
				"beats": [
					{
						"id": "davit.spmelee",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 96
					},
					{
						"id": "davit.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 47
					},
					{
						"id": "davit.slam",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [
							41,
							60,
							66,
							72,
							78,
							84,
							90,
							104
						],
						"damage": 90
					}
				],
				"damage": 233,
				"frames": 104,
				"reach": 120
			}
		},
		{
			"id": "davit.cs",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.cs",
						"by": "open",
						"lead": null,
						"at": -19,
						"hits": [0],
						"damage": 126
					},
					{
						"id": "davit.f",
						"by": "route",
						"lead": null,
						"at": 5,
						"hits": [16],
						"damage": 30
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 26,
						"hits": [39],
						"damage": 43
					}
				],
				"damage": 199,
				"frames": 39,
				"reach": 38
			},
			"full": null
		},
		{
			"id": "davit.n",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.n",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.drag",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 56
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [50],
						"damage": 63
					}
				],
				"damage": 185,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "davit.n",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.rush",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [
							18,
							39,
							58,
							80,
							101,
							122
						],
						"damage": 146
					},
					{
						"id": "davit.f",
						"by": "open",
						"lead": "step",
						"at": 149,
						"hits": [162],
						"damage": 30
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 172,
						"hits": [185],
						"damage": 44
					}
				],
				"damage": 286,
				"frames": 185,
				"reach": 0
			}
		},
		{
			"id": "davit.f",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 56
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 89
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [54],
						"damage": 55
					}
				],
				"damage": 200,
				"frames": 54,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "davit.f",
						"by": "open",
						"lead": null,
						"at": -18,
						"hits": [0],
						"damage": 56
					},
					{
						"id": "davit.s",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [24],
						"damage": 61
					},
					{
						"id": "davit.slam",
						"by": "fork",
						"lead": null,
						"at": 34,
						"hits": [
							43,
							62,
							68,
							74,
							80,
							86,
							92,
							106
						],
						"damage": 139
					}
				],
				"damage": 256,
				"frames": 106,
				"reach": 0
			}
		},
		{
			"id": "davit.s",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.s",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.drag",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 56
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [50],
						"damage": 63
					}
				],
				"damage": 185,
				"frames": 50,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "davit.s",
						"by": "open",
						"lead": null,
						"at": -20,
						"hits": [0],
						"damage": 66
					},
					{
						"id": "davit.rush",
						"by": "fork",
						"lead": null,
						"at": 10,
						"hits": [
							18,
							39,
							58,
							80,
							101,
							122
						],
						"damage": 146
					},
					{
						"id": "davit.f",
						"by": "open",
						"lead": "step",
						"at": 149,
						"hits": [162],
						"damage": 30
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 172,
						"hits": [185],
						"damage": 44
					}
				],
				"damage": 286,
				"frames": 185,
				"reach": 0
			}
		},
		{
			"id": "davit.b",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.b",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [23],
						"damage": 77
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 33,
						"hits": [53],
						"damage": 44
					}
				],
				"damage": 209,
				"frames": 53,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "davit.b",
						"by": "open",
						"lead": null,
						"at": -27,
						"hits": [0],
						"damage": 88
					},
					{
						"id": "davit.n",
						"by": "route",
						"lead": null,
						"at": 10,
						"hits": [22],
						"damage": 53
					},
					{
						"id": "davit.slam",
						"by": "fork",
						"lead": null,
						"at": 32,
						"hits": [
							41,
							60,
							66,
							72,
							78,
							84,
							90,
							104
						],
						"damage": 111
					}
				],
				"damage": 252,
				"frames": 104,
				"reach": 0
			}
		},
		{
			"id": "davit.d",
			"burst": null,
			"quick": {
				"beats": [
					{
						"id": "davit.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "davit.f",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [22],
						"damage": 45
					},
					{
						"id": "davit.spmelee",
						"by": "route",
						"lead": null,
						"at": 32,
						"hits": [45],
						"damage": 70
					}
				],
				"damage": 193,
				"frames": 45,
				"reach": 0
			},
			"full": {
				"beats": [
					{
						"id": "davit.d",
						"by": "open",
						"lead": "dash",
						"at": -20,
						"hits": [0],
						"damage": 78
					},
					{
						"id": "davit.b",
						"by": "route",
						"lead": null,
						"at": 11,
						"hits": [34],
						"damage": 71
					},
					{
						"id": "davit.n",
						"by": "route",
						"lead": null,
						"at": 44,
						"hits": [56],
						"damage": 40
					},
					{
						"id": "davit.slam",
						"by": "fork",
						"lead": null,
						"at": 66,
						"hits": [
							75,
							94,
							100,
							106,
							112,
							118,
							124,
							138
						],
						"damage": 67
					}
				],
				"damage": 256,
				"frames": 138,
				"reach": 0
			}
		},
		{
			"id": "davit.n",
			"burst": 1,
			"quick": {
				"beats": [{
					"id": "davit.n",
					"by": "open",
					"lead": null,
					"at": -17,
					"hits": [0],
					"damage": 66
				}, {
					"id": "davit.super",
					"by": "fork",
					"lead": null,
					"at": 5,
					"hits": [
						36,
						41,
						57,
						63,
						68,
						73,
						78,
						94,
						99,
						102
					],
					"damage": 250
				}],
				"damage": 316,
				"frames": 102,
				"reach": 0
			},
			"full": null
		}
	]
];
var followsOf = (machine) => all[machine];
// src/ui/routes.ts
var TITLE = 44;
var focusOn = (arms, at) => ({
	arm: arms[at - 1] ?? null,
	exit: GOALS[at - 1 - arms.length]?.exit ?? null
});
var leads = (l, a) => l.into.some((c) => c.key === a.key);
var cls = (...names) => ` class="${names.filter(Boolean).join(" ")}"`;
var note = (x, y, text, more = "") => `<text class="note" x="${x}" y="${y}"${more}>${text}</text>`;
function shape(w, exit) {
	const [half, mid] = [SIZE.chip / 2, w / 2];
	if (exit === "leave") return `M0 ${half}V${-half}H${mid - 7}L${mid} ${-half - 7}L${mid + 7} ${-half}H${w}V${half}Z`;
	if (exit === "fall") return `M0 ${-half}V${half}H${mid - 7}L${mid} ${half + 7}L${mid + 7} ${half}H${w}V${-half}Z`;
	return `M0 ${-half}V${half}H${w}${exit ? `L${w + 7} 0L${w} ${-half}` : `V${-half}`}Z`;
}
function chipSvg({ link: { exit }, terms, text, x, y, w, k }, off, loose = false) {
	return `<g${cls("chip", exit, terms && "if", off && "off")} transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${k < 1 ? ` scale(${k})` : ""}"><path d="${shape(w / k, loose ? null : exit)}"/><text x="${(w / k / 2).toFixed(1)}" y="${SIZE.code * .36}">${terms ? `<tspan class="terms">${terms}</tspan> ` : ""}${text}</text></g>`;
}
function lineSvg$1(c, exit, bend, port, off, k) {
	const mid = (c.x + c.w / 2) * k;
	const y = c.y * k;
	const side = exit === "leave" ? -1 : exit === "fall" ? 1 : 0;
	const level = y + side * bend * k;
	const start = side ? `M${mid} ${y + side * (SIZE.chip / 2 + 7) * c.k * k}Q${mid} ${level} ${mid + 12} ${level}` : `M${(c.x + c.w + 7 * c.k) * k} ${y}`;
	return `<path${cls(exit, c.terms && "if", off && "off")} d="${start}H${SIZE.edge}C${SIZE.edge + 40} ${level} ${SIZE.port - 44} ${port} ${SIZE.port - 10} ${port}"/>`;
}
function tagSvg(x, y, text) {
	const w = wide(text) * SIZE.note + 12;
	return `<g class="tag"><path d="M${x} ${y - 11}h${w}v22h${-w}Z"/>${note(x + 6, y + 6, text)}</g>`;
}
var timingSvg = (x, y, text, off) => `<g${cls("timing", off && "off")}><rect x="${(x - 3).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="${(wide(text) * SIZE.note + 6).toFixed(1)}" height="12"/>${note(Math.round(x), y, text)}</g>`;
function trackSvg(track, i, above, fire, edge, focus) {
	const { arm, top: ceiling, y, tall, from, to, chips, only, notes, name } = track;
	const def = arm.cards[0].def;
	const own = focus.arm === arm;
	const lit = (c) => own || (focus.arm ? leads(c.link, focus.arm) : focus.exit ? c.link.exit === focus.exit : true);
	const off = !own && !chips.some(lit) && !!(focus.arm ?? focus.exit);
	const top = y + 7 - notes.length * 12;
	const box = SIZE.label + 22 + Math.max(108, name, ...notes.map((t) => wide(t) * SIZE.note));
	const high = Math.min(tall, 56);
	const press = `${arm.fork ? `<path class="stem" d="M9 ${above + 16}V${y}H20"/>` : ""}<text class="press" x="${arm.fork ? 28 : 0}" y="${y + 7}">${callOf(arm)}</text>`;
	return `<g${cls("arm", own && "on", off && "off")} data-i="${i + 1}"><rect class="hit" x="-10" y="${ceiling}" width="${edge + 10}" height="${tall}"/>${own ? `<rect class="pick" x="-10" y="${y - high / 2}" width="${box}" height="${high}"/>` : ""}
${press}<g class="sign" transform="translate(${SIZE.sign + 15} ${y})">${signPaths(def)}</g><text class="name" x="${SIZE.label}" y="${top}">${def.label}</text>${only ? tagSvg(SIZE.label + wide(def.label) * SIZE.name + 12, top - 7, only) : ""}${notes.map((t, k) => note(SIZE.label, top + 22 + k * 20, t)).join("")}
<rect class="wind" x="${from}" y="${y - 5}" width="${fire - from}" height="10"/><rect${cls("rest", chips.some((c) => c.link.when !== "start") && "cut")} x="${fire}" y="${y - 5}" width="${to - fire}" height="10"/>${timingsOn(track, focus.exit, edge).map((q) => timingSvg(q.x, q.y, q.text, !off && !q.of.some(lit))).join("")}${chips.map((c) => chipSvg(c, !lit(c) && !off)).join("")}</g>`;
}
function blockSvg({ exit, name, y, k, tall, words, chips }, i, arms, focus) {
	const own = focus.exit === exit;
	const reached = (a) => a.links.some((l) => l.exit === exit);
	const lit = (c) => own || (focus.arm ? leads(c.link, focus.arm) : focus.exit ? c.link.exit === focus.exit : true);
	const off = !own && !chips.some(lit) && !!(focus.arm ? !reached(focus.arm) : focus.exit);
	const some = arms.some(reached);
	return `<g${cls("goal", exit, own && "on", off && "off", !some && "shut")} data-i="${i}" transform="translate(0 ${y.toFixed(1)})"><rect class="hit" x="${SIZE.port - 12}" y="${-SIZE.ceiling}" width="${SIZE.wide - SIZE.port + 12}" height="${tall + SIZE.ceiling}"/>${some ? `<path class="tip" d="M${SIZE.port - 13} -8L${SIZE.port - 2} 0L${SIZE.port - 13} 8Z"/>` : ""}${own ? `<rect class="pick" x="${SIZE.port + 2}" y="-23" width="${name.length * TITLE * .66 + 8}" height="44"/>` : ""}
<text class="exit" x="${SIZE.port + 5}" y="16">${name}</text><g transform="translate(${SIZE.port} ${SIZE.body})${k < 1 ? ` scale(${k})` : ""}">${words.map((t) => t.big ? `<text class="name" x="${t.x}" y="${t.y}">${t.text}</text>` : note(t.x, t.y, t.text)).join("")}${chips.map((c) => chipSvg(c, !lit(c) && !off, true)).join("")}</g></g>`;
}
function figure(machine, at) {
	const { k, fire, tracks, blocks } = planOf(machine);
	const arms = tracks.map((t) => t.arm);
	const focus = focusOn(arms, at);
	const lines = tracks.flatMap((t) => t.chips.flatMap((c) => {
		const { exit } = c.link;
		if (!exit) return [];
		const off = focus.arm ? focus.arm !== t.arm : focus.exit !== null && focus.exit !== exit;
		return [{
			off,
			svg: lineSvg$1(c, exit, t.bend, blocks.find((b) => b.exit === exit).y, off, k)
		}];
	})).sort((a, b) => Number(b.off) - Number(a.off));
	const axis = fire * k;
	const rows = tracks.map((t, i) => trackSvg(t, i, tracks[i - 1]?.y ?? 0, fire, SIZE.edge / k, focus)).join("");
	return `<svg class="routes" viewBox="-10 0 ${SIZE.wide + 10} ${SIZE.tall}" role="img" aria-label="${MACHINES[machine].kana}の技のつながり">${note(axis - 10, 14, "出してすぐ", " text-anchor=\"end\"")}${note(axis + 10, 14, "撃ってから")}<path class="axis" d="M${axis} 0V${SIZE.tall}"/><g class="lines">${lines.map((l) => l.svg).join("")}</g>${k < 1 ? `<g transform="scale(${k})">${rows}</g>` : rows}${blocks.map((b, i) => blockSvg(b, arms.length + 1 + i, arms, focus)).join("")}</svg>`;
}
// src/ui/chains.ts
var LEAD = {
	step: "ステップ",
	dash: "ダッシュ"
};
var BRIEF = {
	step: "ステ",
	dash: LEAD.dash
};
var HEAD = 34;
var BAND = 22;
var LINE = 26;
var GAP = 10;
var AIR = 46;
var SWELL = 1.35;
var LEFT = 300;
var RATE = 8;
var SCORE = 72;
var PAD = 7;
var SNUG = .85;
var TIGHT = .8;
var REACH = 62;
var SHRINK = [
	1,
	.95,
	.9,
	.85,
	.8,
	.75,
	.7
];
var startOf = ({ key }) => callOf({
	fork: null,
	key
});
function cueOf(beat, last, lead = LEAD) {
	const c = CARDS.get(beat.id);
	if (!last) return startOf(c);
	if (beat.by === "chain") return callOf({
		fork: null,
		key: "melee.n"
	});
	const fork = beat.lead ? void 0 : forksOf(c.machine, CARDS.get(last.id).key).find((q) => q.to.id === beat.id);
	return `${beat.lead && c.key !== "melee.d" ? lead[beat.lead] : ""}${callOf({
		fork: fork ?? (derived(c) ? c.forks[0] : null),
		key: c.key
	})}`;
}
function kindOf({ id }) {
	const { def, weapon } = CARDS.get(id);
	return weapon === "super" ? "burst" : isMelee(def) || def.weapon === "melee" ? "slash" : "shot";
}
function formOf({ burst }, { machine, mode }) {
	const { modes } = MACHINES[machine];
	return burst !== null ? `覚醒 ${BURSTS[burst].name}` : mode >= 0 && modes.length > 1 ? modes[mode].name : "";
}
var nameOf = ({ card, form }) => wide(card.def.label) * SIZE.name + (form ? wide(form) * SIZE.note + 24 : 0);
var combosOf = ({ quick, full }) => full ? [quick, full] : [quick];
function lineOf({ beats, damage, frames, reach }, left, rate, y) {
	const said = (lead) => beats.map((b, i) => i ? cueOf(b, beats[i - 1], lead) : "");
	const since = (i) => i ? beats[i]?.at ?? frames : 0;
	const from = (i) => left + since(i) * rate;
	const fit = (texts) => Math.min(1, ...texts.slice(1, -1).map((t, i) => (from(i + 2) - from(i + 1) - PAD - 4) / (wide(t) * SIZE.code)));
	const plain = said();
	const texts = fit(plain) < SNUG ? said(BRIEF) : plain;
	const k = Math.max(TIGHT, fit(texts));
	const spans = [];
	let free = left;
	for (const [i, beat] of beats.entries()) {
		const text = texts[i];
		const x = Math.max(free, from(i));
		free = Math.max(x + (text ? wide(text) * SIZE.code * k + PAD + 4 : 0), from(i + 1));
		spans.push({
			beat,
			since: since(i),
			text,
			x,
			w: free - x - (i < beats.length - 1 ? 2 : 0)
		});
	}
	return {
		damage,
		reach,
		spans,
		y,
		k
	};
}
var endOf = ({ spans }) => spans.at(-1).x + spans.at(-1).w;
function scoreOf(machine) {
	const list = followsOf(machine).map((follow) => {
		const card = CARDS.get(follow.id);
		return {
			follow,
			card,
			press: startOf(card),
			form: formOf(follow, card),
			combos: combosOf(follow)
		};
	});
	const lines = list.reduce((n, l) => n + l.combos.length, 0);
	const longest = Math.max(...list.flatMap((l) => l.combos.map((c) => c.frames)));
	const room = SIZE.tall - HEAD;
	const k = Math.min(SWELL, room / (lines * LINE + list.length * GAP));
	const air = Math.min(AIR, (room - lines * LINE * k) / list.length);
	const x = Math.max(LEFT, SIZE.label + Math.max(...list.map((l) => nameOf(l) + (l.combos.some((c) => c.reach) ? REACH : 0))) + 26);
	const edge = SIZE.wide - SCORE;
	const ends = (rate) => list.flatMap((l) => l.combos.map((c) => endOf(lineOf(c, x, rate, 0))));
	const rates = SHRINK.map((s) => Math.min(RATE, (edge - x) / longest) * s);
	const rate = rates.find((r) => ends(r).every((e) => e <= edge + 1)) ?? rates.at(-1);
	let top = HEAD;
	const lanes = list.map(({ combos, ...l }) => {
		const tall = combos.length * LINE * k + air;
		const at = top;
		top += tall;
		return {
			...l,
			top: at,
			tall,
			lines: combos.map((c, i) => lineOf(c, x, rate, at + air / 2 + (i + .5) * LINE * k))
		};
	});
	return {
		x,
		rate,
		band: BAND * k,
		longest,
		lanes
	};
}
var RIGHT = " text-anchor=\"end\"";
var box = (x, y, w, h) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`;
function lineSvg(line, { x: axis, rate, band }) {
	const { damage, reach, spans, y, k } = line;
	const [top, foot] = [y - band / 2, y + band / 2];
	const bands = spans.map(({ beat, since, text, x: left, w }) => {
		const cuts = beat.hits.filter(Boolean).map((h) => box(left + (h - since) * rate - 1, foot - 5, 2, 5)).join("");
		return `<g${cls("beat", kindOf(beat))}><path d="${box(left, top, w, band)}"/>${cuts ? `<path class="cuts" d="${cuts}"/>` : ""}${text ? `${beat.lead ? `<path class="leap" d="${box(left, top, 4, band)}"/>` : ""}<text x="${(left + PAD).toFixed(1)}" y="${(y + SIZE.code * k * .36).toFixed(1)}"${k < 1 ? ` style="font-size:${(SIZE.code * k).toFixed(1)}px"` : ""}>${text}</text>` : ""}</g>`;
	});
	return `${reach ? note(Math.round(axis) - 12, Math.round(y) + 6, `〜${reach}`, RIGHT) : ""}${bands.join("")}<text class="score" x="${(endOf(line) + 9).toFixed(1)}" y="${(y + 9.5).toFixed(1)}">${damage}</text>`;
}
function laneSvg(lane, i, at, score) {
	const { card, press, form, top, tall, lines } = lane;
	const own = at === i + 1;
	const y = top + tall / 2;
	return `<g${cls("arm", own && "on", at > 0 && !own && "off")} data-i="${i + 1}"><rect class="hit" x="-10" y="${top.toFixed(1)}" width="${SIZE.wide + 10}" height="${tall.toFixed(1)}"/>${own ? `<path class="pick" d="${box(-10, y - 24, score.x + 8, 48)}"/>` : ""}
<text class="press" x="0" y="${(y + 7).toFixed(1)}">${press}</text><g class="sign" transform="translate(${SIZE.sign + 15} ${y.toFixed(1)})">${signPaths(card.def)}</g><text class="name" x="${SIZE.label}" y="${(y + 7).toFixed(1)}">${card.def.label}</text>${form ? tagSvg(SIZE.label + wide(card.def.label) * SIZE.name + 12, y, form) : ""}
${lines.map((l) => lineSvg(l, score)).join("")}</g>`;
}
function chainsFigure(machine, at) {
	const score = scoreOf(machine);
	const { x, rate, longest, lanes } = score;
	const step = longest > 150 ? 60 : 30;
	const ticks = Array.from({ length: Math.floor(longest / step) }, (_, i) => (i + 1) * step);
	const tick = (t) => `<path class="tick" d="M${(x + t * rate).toFixed(1)} 26V${SIZE.tall}"/>${note(Math.round(x + t * rate), 16, `${t / 60}秒`, " text-anchor=\"middle\"")}`;
	return `<svg class="routes chains" viewBox="-10 0 ${SIZE.wide + 10} ${SIZE.tall}" role="img" aria-label="${MACHINES[machine].kana}のコンボ"><path class="axis" d="M${x.toFixed(1)} 26V${SIZE.tall}"/>${lanes.some((l) => l.lines.some((q) => q.reach)) ? note(Math.round(x) - 12, 16, "距離", RIGHT) : ""}${ticks.map(tick).join("")}${lanes.map((l, i) => laneSvg(l, i, at, score)).join("")}</svg>`;
}
var startsOf = (machine) => followsOf(machine).map(({ id, burst }) => {
	const { key, mode, def } = CARDS.get(id);
	return {
		id: burst !== null ? "burst" : mode > 0 ? `${key}@${mode}` : key,
		label: def.label
	};
});
function chainPart(machine, at) {
	return combosOf(followsOf(machine)[at - 1]).map(({ beats, damage, frames }) => {
		const cells = beats.map((b, n) => `<li><span>${cueOf(b, beats[n - 1])}</span><b>${CARDS.get(b.id).def.label}</b><em>${b.damage}</em></li>`);
		return `<section class="chain" style="--n:${Math.max(3, Math.ceil(beats.length / 2))}"><h2 class="draft">${damage}</h2><p>${(frames / 60).toFixed(1)}秒</p><ol>${cells.join("")}</ol></section>`;
	}).join("");
}
// src/ui/dossier.ts
var KEYS = {
	main: "shot",
	melee: "melee",
	sub: "sub",
	spShot: "spShot",
	spMelee: "spMelee",
	chargeShot: "shot",
	chargeMelee: "melee"
};
var say = (name, help = "") => `<b>${name}</b>${help}`;
var brief = (text = "") => text.replace(/^(変形中|覚醒中の一度きり|[^。]{1,5}のとき)。/, "");
var section = (head, lines, more = "") => `<section><h2 class="draft">${head}</h2><ul${lines.length > 3 ? " class=\"two\"" : ""}>${lines.map((t) => `<li>${t}</li>`).join("")}</ul>${more}</section>`;
function rivals(head, ids) {
	const known = ids.map((id) => MACHINES[machineIndex(id)]).filter((m) => !m.draft);
	return known.length ? `<h3>${head}</h3><p>${known.map((m) => m.kana).join("、")}</p>` : "";
}
function movePart(machine, arm, tap) {
	const { cards, key, fork } = arm;
	const { modes } = MACHINES[machine];
	const def = cards[0].def;
	const form = (mode, label) => {
		const { name } = modes[Math.max(0, mode)];
		return (mode > 0 || mode === 0 && cards.length === 1) && !label.startsWith(name) ? `${name} ` : "";
	};
	const helps = cards.map((c) => say(`${form(c.mode, c.def.label)}${c.def.label}`, brief(c.def.help)));
	return `${section(`${callOf(arm)}${tap ? `<kbd>${esc(tap(KEYS[fork?.press ?? trunk(key)]))}</kbd>` : ""}`, helps)}<dl class="pace"><dt>発生</dt><dd>${opensAt(def, "fire")}F</dd><dt>全体</dt><dd>${def.total}F</dd></dl>`;
}
function forksPart(machine, arms) {
	const all = [...arms, ...kinsOf(machine).kins.flatMap((k) => k.strings)].flatMap((a) => a.links.flatMap((l) => {
		if (!l.fork || l.exit !== "enter" && !a.key.startsWith("melee")) return [];
		return [[l.fork.to.id, say(`${termsOf(machine, a, l)} ${pressOf(l)}`.trim(), l.fork.to.help)]];
	}));
	return section("ハセイ", [...new Map(all).values()]);
}
function partOf(machine, at, tap) {
	const { morph, character: { strong, weak, beats, fears } } = MACHINES[machine];
	const arms = armsOf(machine);
	const { arm, exit } = focusOn(arms, at);
	if (arm) return movePart(machine, arm, tap);
	if (exit === "leave" && morph) return section("ヘンケイ", Object.entries(morph.arms).map(([k, d]) => say(`${PRESS[k]} ${d.label}`, brief(d.help))));
	if (exit === "enter") return forksPart(machine, arms);
	return section("ツヨミ", strong, rivals("有利", beats)) + section("ヨワミ", weak, rivals("不利", fears));
}
function entriesOf(machine, view = "cancel") {
	const arms = view === "combo" ? startsOf(machine) : [...armsOf(machine).map((a) => ({
		id: a.key,
		label: a.cards[0].def.label
	})), ...GOALS.map((g) => ({
		id: g.exit,
		label: g.name
	}))];
	return [{
		id: "self",
		label: MACHINES[machine].kana
	}, ...arms];
}
var SLASH = /^(melee|burst|enter)/;
function twinOf(machine, id, view) {
	const [key] = id.split("@");
	const ids = entriesOf(machine, view).map((e) => e.id);
	return ids.find((x) => x.split("@")[0] === key) ?? (SLASH.test(id) ? ids.find((x) => SLASH.test(x)) : void 0) ?? "self";
}
function dossierPanel(machine, at = 0, tap, view = "cancel") {
	const m = MACHINES[machine];
	const { label, help } = m.actions.super;
	return {
		kind: `dossier ${view}`,
		html: `<header><div><h1 class="draft" style="--n:${m.name.length}"><span data-i="0">${m.name}<small>${m.cost}</small></span><i class="less" data-i="${at}"></i><i class="more" data-i="${at}"></i></h1><p>${m.character.plan}</p></div><div><b>${m.kana}　${KIND[m.kind].name}</b>${meters(machine)}<b class="burst"><small>覚醒中 A+B+C</small>${label}</b><p>${brief(help)}</p></div>${spacing(machine)}</header>${view === "combo" ? chainsFigure(machine, at) : figure(machine, at)}<div class="part">${at && view === "combo" ? chainPart(machine, at) : partOf(machine, at, tap)}</div>`
	};
}
// src/app/screens/dossier.ts
var NAMES = {
	cancel: "キャンセル",
	combo: "コンボ"
};
function dossier(app, { list, at, keys, pick }) {
	let shown = at;
	let view = "cancel";
	const flip = () => {
		const next = view === "cancel" ? "combo" : "cancel";
		return {
			now: NAMES[view],
			text: NAMES[next],
			act: () => {
				view = next;
				app.menu.refresh(twinOf(shown, app.menu.row.id, next));
			}
		};
	};
	return {
		id: "dossier",
		make: () => ({
			title: MACHINES[shown].name,
			kind: "wide",
			all: "技と機体",
			more: flip,
			enter: () => app.pose("dossier"),
			rows: entriesOf(shown, view).map(({ id, label }, i) => ({
				id,
				label,
				panel: () => dossierPanel(shown, i, keys, view),
				focus: () => app.show(shown),
				change: (d) => {
					shown = list[(list.indexOf(shown) + d + list.length) % list.length];
				},
				...pick ? { act: () => {
					pick(shown);
					app.menu.pop(true);
				} } : {}
			}))
		})
	};
}
// src/app/screens/pickers.ts
var line = (list) => list.map((v) => [v]);
var upTo = (n) => Array.from({ length: n }, (_, i) => i);
var machineName = (v) => v === -1 ? "ランダム" : MACHINES[v].kana;
var stageName = (v) => v === -1 ? "ランダム" : STAGES[v].kana;
var burstName = (v) => `${BURSTS[v].name} ${BURSTS[v].reading}`;
var row = ({ at: _at, set: _set, ...own }, more) => ({
	...more,
	...own
});
var faceOf = ({ form, lots }, seat) => form[seat] === -1 ? lots.face(seat) : form[seat];
var beside = (app, seat) => () => app.show(app.form[seat] === -1 && !app.lots.still(seat) ? -1 : faceOf(app, seat));
function drawnPanel(app, seat, show) {
	const i = app.lots.face(seat);
	return app.lots.still(seat) ? show(i) : namePanel(i);
}
function machineRow(app, c, { seat, keys } = {}) {
	const open = () => !!app.menu.cell && app.menu.row?.id === c.id;
	const drawn = () => c.at() === -1 && seat && !open() ? seat : null;
	const text = (i) => `${MACHINES[i].kana} ${MACHINES[i].cost}`;
	const settle = (v) => {
		if (seat) app.lots.choose(seat, v);
	};
	const pick = (v) => {
		c.set(v);
		settle(v);
	};
	return row(c, {
		more: () => {
			const k = drawn();
			if (k ? !app.lots.still(k) : c.at() === -1) return null;
			const at = k ? app.lots.face(k) : c.at();
			return {
				text: "機体の紹介",
				act: () => app.menu.open(dossier(app, {
					list: ROSTER,
					at,
					keys,
					...c.off ? {} : { pick }
				}))
			};
		},
		value: () => {
			const k = drawn();
			return k ? `?\u2009${text(app.lots.face(k))}` : c.at() === -1 ? machineName(-1) : text(c.at());
		},
		focus: () => {
			const k = drawn();
			app.show(!k ? c.at() : app.lots.still(k) ? app.lots.face(k) : -1);
		},
		panel: () => {
			const k = drawn();
			if (k) return drawnPanel(app, k, (i) => armsPanel(i, keys));
			if (c.at() !== -1) return armsPanel(c.at(), keys);
			return anyPanel(ROSTER.map(machineName), seat === "me" ? app.lots.gone.map(machineName) : []);
		},
		table: {
			heads: [...COSTS.map(String), "?"],
			columns: [...COSTS.map((x) => ROSTER.filter((i) => MACHINES[i].cost === x)), [-1]],
			name: machineName,
			at: c.at,
			pick: c.set,
			done: settle,
			hit: () => {
				const k = drawn();
				return k && app.lots.face(k);
			}
		}
	});
}
function burstRow(c) {
	return row(c, {
		value: () => burstName(c.at()),
		panel: () => burstPanel(c.at()),
		table: {
			columns: line(upTo(BURSTS.length)),
			name: burstName,
			at: c.at,
			pick: c.set
		}
	});
}
function stageRow(c, lock) {
	const v = c.at();
	return row(c, {
		value: () => stageName(c.at()),
		panel: () => v === -1 ? anyPanel(STAGES.map((s) => s.kana)) : stagePanel(v, lock),
		table: {
			columns: line([...upTo(STAGES.length), -1]),
			name: stageName,
			at: c.at,
			pick: c.set
		}
	});
}
function levelRow(c) {
	return row(c, {
		value: () => CPU.levels[c.at()].name,
		panel: () => levelPanel(c.at()),
		table: {
			columns: line(upTo(CPU.levels.length)),
			name: (v) => CPU.levels[v].name,
			at: c.at,
			pick: c.set
		}
	});
}
var unplugged = (id) => `${DEVICE_NAME[id]} をつないで、ボタンを押す`;
function deviceRow(app, k, label, head = "") {
	const f = app.form;
	const id = DEVICES[f[k]];
	return {
		id: k,
		label,
		...head ? { head } : {},
		value: () => `${DEVICE_NAME[id]}${app.devices.ready(id) ? "" : "　未接続"}`,
		panel: () => keysPanel(DEVICE_NAME[id], !isPad(id) ? "" : app.devices.padName(id) || unplugged(id), ACTIONS.map((a) => [ACTION_NAME[a], app.devices.label(id, a)])),
		change: (d) => {
			hand(f, k, (f[k] + d + DEVICES.length) % DEVICES.length);
			app.keep();
		}
	};
}
// src/app/screens/settings.ts
var GRADE = {
	low: "軽い",
	mid: "標準",
	high: "高い"
};
var percent = (x) => `${Math.round(x * 100)}%`;
var CHOICES = ["", ...Object.keys(TUNES)];
var settings = (app) => ({
	id: "settings",
	make: () => {
		const s = app.save.settings;
		const level = (k, label, more = {}) => ({
			id: k,
			label,
			...more,
			value: () => percent(s[k]),
			gauge: {
				steps: 20,
				at: () => s[k],
				set: (v) => {
					s[k] = v;
					app.volume();
					app.keep();
					if (k === "rumble") app.devices.shake(["pad0", "pad1"], SAMPLE);
				}
			}
		});
		const flag = (k, label, on, off) => ({
			id: k,
			label,
			value: () => s[k] ? on : off,
			change: () => {
				s[k] = !s[k];
				app.keep();
			}
		});
		return {
			title: "セッテイ",
			fine: true,
			enter: () => app.pose("home"),
			live: () => `${app.desk.full}${app.scale}${DEVICES.map((d) => app.devices.padName(d)).join()}`,
			rows: [
				{
					id: "quality",
					label: "画質",
					head: "画面",
					value: () => GRADE[s.quality],
					change: (d) => {
						s.quality = QUALITIES[(QUALITIES.indexOf(s.quality) + d + QUALITIES.length) % QUALITIES.length];
						app.regrade();
						app.keep();
					}
				},
				{
					id: "scale",
					label: "描画の細かさ",
					value: () => s.scale ? percent(s.scale) : app.scale < 1 ? `おまかせ ${percent(app.scale)}` : "おまかせ",
					change: (d) => {
						s.scale = SCALES[(SCALES.indexOf(s.scale) + d + SCALES.length) % SCALES.length];
						app.keep();
					}
				},
				{
					id: "full",
					label: "全画面",
					value: () => app.desk.full ? "する" : "しない",
					...app.desk.canFull ? {} : { off: "このブラウザでは全画面にできない" },
					change: () => {
						if (app.desk.full || app.desk.gesture()) return app.desk.fullscreen(!app.desk.full);
						app.menu.say("Enter かクリックで切り替える");
					}
				},
				level("shake", "画面の揺れ"),
				flag("fps", "fps の表示", "出す", "出さない"),
				level("sfx", "効果音", { head: "音" }),
				level("music", "音楽"),
				{
					id: "tune",
					label: "戦闘の曲",
					value: () => s.tune ? TUNES[s.tune] : "ステージごと",
					change: (d) => {
						s.tune = CHOICES[(CHOICES.indexOf(s.tune) + d + CHOICES.length) % CHOICES.length];
						app.volume();
						app.keep();
						app.sample();
					}
				},
				flag("alerts", "攻撃の警告音", "鳴らす", "鳴らさない"),
				...DEVICES.map((d, i) => ({
					id: d,
					label: DEVICE_NAME[d],
					...i ? {} : { head: "操作の配置" },
					value: () => isPad(d) ? app.devices.padName(d) || "未接続" : "",
					act: () => app.menu.open(binds(app, d))
				})),
				level("rumble", "パッドの振動", app.devices.shakes ? {} : { off: "このブラウザでは震えない" }),
				{
					id: "wipe",
					label: "保存した内容を全て消す",
					apart: true,
					sure: "設定もリプレイも対戦ログも消える。元に戻せない",
					act: () => app.wipe()
				}
			]
		};
	}
});
var WHY = {
	cancel: "",
	late: "時間切れ",
	lost: "パッドの接続が切れた",
	barred: "ブラウザが使うキーは割り当てられない"
};
function binds(app, id) {
	const { devices, menu } = app;
	const pad = isPad(id);
	const take = (a) => devices.ask(id, a, (code) => {
		const other = assign(app.save.bindings[id], a, code);
		app.keep();
		app.blip("ok");
		menu.refresh();
		if (!other) return;
		const kept = app.save.bindings[id][other] !== "";
		menu.say(kept ? `${ACTION_NAME[other]} は ${devices.label(id, other)} に移した` : `${ACTION_NAME[other]} の${pad ? "ボタン" : "キー"}が無くなった`, kept);
	}, (why) => {
		app.blip(why === "cancel" ? "back" : "no");
		menu.refresh();
		menu.say(WHY[why]);
	});
	return {
		id: "binds",
		make: () => {
			const wait = devices.waiting;
			const off = pad && !devices.ready(id) ? { off: unplugged(id) } : {};
			const rows = ACTIONS.map((a, i) => ({
				id: a,
				label: ACTION_NAME[a],
				col: i < 8 ? 0 : 1,
				value: () => wait?.action === a ? `押す… ${wait.left}` : devices.label(id, a),
				act: () => take(a),
				...off
			}));
			rows.push({
				id: "reset",
				label: "初めの配置に戻す",
				col: 1,
				sure: "今の割り当てが消える",
				act: () => {
					Object.assign(app.save.bindings[id], defaultBindings()[id]);
					app.keep();
					menu.refresh();
				}
			});
			const on = menu.page === "binds" ? ACTIONS[menu.at] ?? null : null;
			const make = devices.makeOf(id);
			const draw = !pad ? keyboardSvg(app.save.bindings, id, on) : make === "plain" ? `<p>${esc(devices.padName(id))}</p>` : padSvg(app.save.bindings[id], make, on);
			return {
				title: pad ? "パッド" : "キーボード",
				top: `<h1 class="draft">${pad ? "パッド" : "キーボード"}<small>${{
					keysA: "左の配置",
					keysB: "右の配置",
					pad0: "1台目",
					pad1: "2台目"
				}[id]}</small></h1>`,
				kind: "wide",
				fine: true,
				rows,
				asking: () => devices.waiting && (!pad && devices.waiting.action === "pause" ? "クリック" : "Esc"),
				live: () => `${devices.waiting?.action}${devices.waiting?.left}${devices.padName(id)}${menu.at}`,
				body: `<div class="figure">${draw}</div>`
			};
		}
	};
}
// src/app/screens/bench.ts
var measured = (app, r) => ({
	id: "bench",
	make: () => ({
		title: "ケイソク",
		fine: true,
		back: () => app.leave("home", "bench"),
		body: `<p class="fact">${r.steady ? `${icon("done")}60fps を保てている` : `${icon("warn")}60fps に届かない`}</p><table><tr><th>2560×1440 画質 高い</th><th></th></tr>${r.rows.map(([k, v]) => `<tr><td>${k}</td><td><span class="draft">${v}</span></td></tr>`).join("")}</table>`,
		rows: [
			{
				id: "copy",
				label: "結果をコピー",
				act: () => void app.desk.copy(JSON.stringify(r, null, 1)).then((ok) => app.menu.say(ok ? "コピーした" : "コピーできなかった", ok))
			},
			...r.steady ? [] : [{
				id: "settings",
				label: "画質を変える",
				act: () => app.menu.open(settings(app), "quality")
			}],
			{
				id: "again",
				label: "もう一度測る",
				act: () => app.measure()
			},
			{
				id: "home",
				label: "メニューへ",
				act: () => app.leave("home", "bench")
			}
		]
	})
});
// src/app/screens/drills.ts
var practice = (id) => {
	return {
		setup: {
			stage: 0,
			seed: 11,
			slots: DRILLS.find((x) => x.id === id).slots.map((m, i) => m === null ? null : {
				machine: m,
				burst: i % 2
			}),
			training: true
		},
		humans: [{
			slot: 0,
			devices: EVERY
		}],
		levels: [],
		mode: "training",
		drill: id
	};
};
function goal(app, d) {
	return {
		kind: "spec goal",
		html: `<header><b>${d.name}</b><small>${MACHINES[d.slots[0]].kana}<i></i>${d.need}回</small></header><p>${d.goal((a) => `<kbd>${keyOf(app)(a)}</kbd>`)}</p><p class="gain">${d.why}</p>`
	};
}
var nextDrill = (app) => (DRILLS.find((d) => !app.save.lessons[d.id]) ?? DRILLS[0]).id;
var drills = (app) => ({
	id: "drills",
	make: () => ({
		title: "ケイコ",
		top: `<h1 class="draft">ケイコ<small>${DRILLS.filter((d) => app.save.lessons[d.id]).length} / ${DRILLS.length}</small></h1>`,
		fine: true,
		enter: () => {
			app.pose("setup");
			app.stand(practice(DRILLS[0].id).setup.stage);
		},
		live: () => app.devices.last() ?? "",
		rows: DRILLS.map((d) => ({
			id: d.id,
			label: d.name,
			value: () => app.save.lessons[d.id] ? "できた" : "",
			act: () => app.play(practice(d.id)),
			panel: () => goal(app, d),
			focus: () => app.show(d.slots[0])
		}))
	})
});
function drilled(app, id) {
	const at = DRILLS.findIndex((d) => d.id === id);
	const to = DRILLS.find((d, i) => i > at && !app.save.lessons[d.id]) ?? DRILLS.find((d) => !app.save.lessons[d.id]);
	return {
		id: "drilled",
		make: () => ({
			title: "デキタ",
			top: `<h1 class="draft verdict win">デキタ</h1>`,
			kind: "result",
			fine: true,
			...to ? {} : { body: `<p class="fact">${icon("done")}${DRILLS.length} / ${DRILLS.length}</p>` },
			back: () => app.leave("drills", id),
			backLabel: "一覧へ",
			rows: [
				...to ? [{
					id: "next",
					label: `次へ　${to.name}`,
					act: () => app.play(practice(to.id))
				}] : [],
				{
					id: "again",
					label: "もう一度",
					act: () => app.play(practice(id))
				},
				{
					id: "list",
					label: "一覧へ",
					act: () => app.leave("drills", id)
				}
			]
		})
	};
}
// src/app/screens/setup.ts
var KIND_NAME = {
	tag: "2×2 タッグ",
	solo: "1×1",
	pair: "フタリ",
	training: "トレーニング",
	course: "コース",
	watch: "カンセン"
};
function launch(app, kind, more = {}, brief = false) {
	const cast = app.lots.cast(kind, app.form);
	app.lots.spend();
	app.keep();
	app.play({
		...sortie(kind, cast, {
			seed: app.seed(),
			...more
		}),
		...brief ? { brief } : {}
	});
}
function setup(app, kind, courseId = COURSES[0].id, from = -1) {
	const f = app.form;
	const course = COURSES.find((c) => c.id === courseId);
	const { lots } = app;
	const lead = kind === "watch" ? "oneA" : "me";
	const site = kind === "watch" ? "site" : "stage";
	const leg = {
		at: from,
		done: from < 0 ? -1 : app.save.course[courseId] ?? 0
	};
	const depart = () => lots.rolling ? lots.land() : launch(app, kind, kind === "course" ? { course: {
		id: courseId,
		leg: leg.at
	} } : {});
	const of = (k, label, more = {}) => ({
		id: k,
		label,
		...more,
		at: () => f[k],
		set: (v) => {
			f[k] = v;
			app.keep();
		}
	});
	const keys = (k) => {
		if (kind !== "pair") return keyOf(app);
		return k === "me" || k === "mate" ? (a) => app.devices.label(DEVICES[f[k === "me" ? "devA" : "devB"]], a) : void 0;
	};
	const face = (k) => faceOf(app, k);
	const machine = (k, label, head) => machineRow(app, of(k, label, head ? { head } : {}), {
		seat: k,
		keys: keys(k)
	});
	const burst = (k, label) => ({
		...burstRow(of(k, label)),
		focus: beside(app, k === "meBurst" ? "me" : "mate")
	});
	const device = (k, label, head) => ({
		...deviceRow(app, k, label, head),
		focus: beside(app, k === "devA" ? "me" : "mate")
	});
	return {
		id: "setup",
		make: () => {
			const versus = kind === "pair" && f.two === 1;
			const cast = lots.cast(kind, f, app.menu.cell !== null);
			const progress = app.save.course[courseId] ?? 0;
			if (leg.done !== progress) Object.assign(leg, {
				at: progress < course.legs.length ? progress : 0,
				done: progress
			});
			const to = course.legs[leg.at];
			const chair = (m, b, who, mind) => ({
				who,
				machine: MACHINES[m].kana,
				cost: MACHINES[m].cost,
				burst: b === null ? "" : BURSTS[b].name,
				mind
			});
			const mind = CPU.levels[kind === "course" ? to.level : f.level].name;
			const lineup = () => {
				const place = kind === "course" ? STAGES[to.stage].kana : f[site] === -1 ? `ステージ ${stageName(-1)}` : stageName(f[site]);
				if (kind === "watch") {
					const crew = (seats, level) => seats.map((k) => chair(face(k), null, "CPU", CPU.levels[level].name));
					return lineupPanel(crew(["oneA", "oneB"], f.mindA), crew(["twoA", "twoB"], f.mindB), place, SQUADS);
				}
				if (versus) return lineupPanel([chair(face("me"), f.meBurst, "1P", ""), chair(face("foeA"), null, "CPU", mind)], [chair(face("mate"), f.mateBurst, "2P", ""), chair(face("foeB"), null, "CPU", mind)], place);
				const own = [chair(face("me"), f.meBurst, kind === "pair" ? "1P" : "自分", "")];
				if (kind === "solo" || kind === "training") return lineupPanel(own, [chair(face("foeA"), null, kind === "solo" ? "CPU" : "練習の相手", kind === "solo" ? mind : "")], place);
				own.push(chair(face("mate"), f.mateBurst, kind === "pair" ? "2P" : "相方", ""));
				const foes = kind === "course" ? to.foes : [face("foeA"), face("foeB")];
				return lineupPanel(own, foes.map((m) => chair(m, null, "CPU", mind)), place);
			};
			const missing = kind === "pair" ? ["devA", "devB"].map((k) => DEVICES[f[k]]).find((id) => !app.devices.ready(id)) : void 0;
			const surprise = kind !== "pair" && kind !== "watch" && f.me === -1;
			const go = {
				id: "go",
				label: kind === "watch" ? "ミル" : "シュツゲキ",
				go: true,
				act: depart,
				...lots.rolling ? { tone: "ok" } : {},
				panel: surprise ? () => drawnPanel(app, "me", (i) => armsPanel(i, keys("me"))) : lineup,
				...missing ? { off: unplugged(missing) } : {}
			};
			const both = [
				machine("me", "自分の機体", "自軍"),
				burst("meBurst", "自分の覚醒"),
				machine("mate", "相方の機体"),
				burst("mateBurst", "相方の覚醒")
			];
			const stage = stageRow({
				...of(site, "ステージ", { head: "試合" }),
				set: (v) => {
					f[site] = v;
					app.stand(v);
					app.keep();
				}
			}, kind === "watch" ? void 0 : MACHINES[cast.me].lock);
			const level = levelRow(of("level", "CPU の強さ"));
			const rows = {
				tag: () => [
					...both,
					machine("foeA", "敵 1", "敵軍"),
					machine("foeB", "敵 2"),
					stage,
					level,
					go
				],
				course: () => [
					...progress > 0 ? [{
						id: "leg",
						label: "始める戦い",
						value: () => `第${leg.at + 1}戦`,
						table: {
							columns: line(upTo(Math.min(course.legs.length, progress + 1))),
							name: (v) => `第${v + 1}戦`,
							at: () => leg.at,
							pick: (v) => {
								leg.at = v;
								app.stand(course.legs[v].stage);
							}
						},
						panel: lineup
					}] : [],
					...both,
					go
				],
				solo: () => [
					machine("me", "自分の機体", "自軍"),
					burst("meBurst", "自分の覚醒"),
					machine("foeA", "相手の機体", "敵軍"),
					stage,
					level,
					go
				],
				training: () => [
					machine("me", "自分の機体", "自軍"),
					burst("meBurst", "自分の覚醒"),
					machine("foeA", "相手の機体", "敵軍"),
					stage,
					go
				],
				pair: () => [
					{
						id: "two",
						label: "遊び方",
						value: () => versus ? "対戦" : "協力",
						change: () => {
							f.two = 1 - f.two;
							app.keep();
						},
						panel: lineup
					},
					device("devA", "1P の操作", "1P"),
					machine("me", "1P の機体"),
					burst("meBurst", "1P の覚醒"),
					device("devB", "2P の操作", "2P"),
					machine("mate", "2P の機体"),
					burst("mateBurst", "2P の覚醒"),
					machine("foeA", versus ? "1P の相方" : "敵 1", "CPU"),
					machine("foeB", versus ? "2P の相方" : "敵 2"),
					stage,
					level,
					go
				],
				watch: () => [
					machine("oneA", "機体 1", SQUADS[0]),
					machine("oneB", "機体 2"),
					levelRow(of("mindA", "CPU の強さ")),
					machine("twoA", "機体 1", SQUADS[1]),
					machine("twoB", "機体 2"),
					levelRow(of("mindB", "CPU の強さ")),
					stage,
					go
				]
			}[kind]();
			return {
				title: kind === "course" ? course.name : KIND_NAME[kind],
				rows: rows.map((r) => ({
					focus: beside(app, lead),
					...r
				})),
				fine: true,
				enter: () => {
					app.pose("setup");
					app.stand(kind === "course" ? to.stage : f[site]);
				},
				start: go.off ? void 0 : depart,
				live: () => `${lots.beat}${kind === "pair" ? DEVICES.map((d) => app.devices.padName(d)).join() : ""}`
			};
		}
	};
}
// src/app/screens/courses.ts
function legs(c, done) {
	const line = c.legs.map((l, i) => `<li class="${i < done ? "won" : i === done ? "next" : ""}"><span class="draft">${i < done ? icon("done") : i + 1}</span><b>${l.foes.map((m) => MACHINES[m].kana).join("・")}</b><small>${STAGES[l.stage].kana}　${CPU.levels[l.level].name}</small></li>`).join("");
	return {
		kind: "spec legs",
		html: `<header><b class="draft">${c.name}</b><small>${c.sub}</small></header><ol>${line}</ol>`
	};
}
var courses = (app) => ({
	id: "courses",
	make: () => ({
		title: "コース",
		enter: () => app.pose("setup"),
		rows: COURSES.map((c) => {
			const done = app.save.course[c.id] ?? 0;
			return {
				id: c.id,
				label: c.name,
				sub: `${done} / ${c.legs.length}`,
				panel: () => legs(c, done),
				focus: () => app.stand((c.legs[done] ?? c.legs[0]).stage),
				act: () => app.menu.open(setup(app, "course", c.id))
			};
		})
	})
});
// src/app/guide.ts
var pct = (v) => `${Math.round(v * 100)}%`;
var table = (...rows) => `<table>${rows.map((r) => `<tr>${r.map((t, i) => i ? `<td>${t}</td>` : `<th>${t}</th>`).join("")}</tr>`).join("")}</table>`;
var pictured = (...rows) => `<table class="signs">${rows.map(([svg, name, when]) => `<tr><td>${svg}</td><th>${name}</th><td>${when}</td></tr>`).join("")}</table>`;
var ring = (color, dash = "") => `<svg class="ring" viewBox="-19 -19 38 38" aria-hidden="true"><circle r="13" fill="none" stroke="${color}" stroke-width="5" ${dash && `stroke-dasharray="${dash}"`} /></svg>`;
var LEVERS = `<svg class="ring" viewBox="-19 -19 38 38" aria-label="上下左右の三角">${[
	0,
	90,
	180,
	270
].map((a) => `<path transform="rotate(${a})" d="M0 -17L6.5 -7H-6.5Z" />`).join("")}</svg>`;
var fact = (text) => `<p class="fact">${icon("warn")}${text}</p>`;
var LEAN = {
	fore: "前＋",
	side: "横＋",
	back: "後ろ＋"
};
var PUSH = {
	main: "shot",
	melee: "melee",
	sub: "sub",
	spShot: "spShot",
	spMelee: "spMelee"
};
var common = [
	[
		"乱舞",
		"melee",
		"fore",
		"威力が高い。終わるまで動けない"
	],
	[
		"打ち上げ",
		"melee",
		"back",
		"すぐ終わり、続けて当てられる"
	],
	[
		"斬り抜け",
		"melee",
		"side",
		"敵の後ろへ抜ける"
	],
	[
		"接射",
		"main",
		void 0,
		"すぐ終わる強制ダウン"
	],
	[
		"大技",
		"spMelee",
		void 0,
		"いちばん重い。終わるまで動けない"
	]
].filter(([, press, lever]) => MACHINES.some((m, i) => !m.draft && forksOf(i, "melee.n").some((b) => b.press === press && b.lever === lever)));
function guidePages(label, kind) {
	const k = (a) => `<kbd>${esc(label(a))}</kbd>`;
	const { landing, damage } = SYSTEM;
	const warning = (m, name, when) => [
		markSvg(m),
		name,
		when
	];
	return [
		{
			name: "操作",
			html: table([
				"移動",
				kind === "pad" ? "十字ボタンか左スティック" : `${k("up")}${k("left")}${k("down")}${k("right")}`,
				"前は、狙っている敵の方"
			], [
				"射撃 A",
				k("shot"),
				"溜めて離すと、別の一撃"
			], [
				"格闘 B",
				k("melee"),
				"レバーの向きで技が変わる"
			], [
				"ジャンプ C",
				k("jump"),
				""
			], [
				"サーチ D",
				k("search"),
				"狙う敵を変える"
			], [
				"サブ射撃 A+B",
				k("sub"),
				""
			], [
				"特殊射撃 A+C",
				k("spShot"),
				""
			], [
				"特殊格闘 B+C",
				k("spMelee"),
				""
			], [
				"覚醒 A+B+C",
				k("burst"),
				"ゲージが半分から。覚醒中にもう一度で大技"
			], [
				"指示",
				k("order"),
				"相方の動き方を変える"
			], [
				"ポーズ",
				k("pause"),
				""
			], [
				"印",
				`<kbd>${kind === "pad" ? "R3" : "M"}</kbd>`,
				"対戦ログに、その瞬間を残す"
			])
		},
		{
			name: "動き",
			html: table([
				"ブーストダッシュ",
				`${k("jump")}${k("jump")}`,
				"レバーを入れると伸びる"
			], [
				"ステップ",
				"同じ方向へ2回",
				"弾と格闘の誘導を切る"
			], [
				"慣性ジャンプ",
				`ダッシュ中に ${k("jump")}`,
				"レバーを離すと遠くへ跳ぶ"
			], [
				"盾",
				"下、上",
				"正面を守り、ブーストが戻る"
			], [
				"受け身",
				`吹き飛び、落ち始めたら ${k("jump")}`,
				"レバーの方向へ跳ぶか滑る"
			], [
				"起き上がり",
				`倒れて ${k("jump")}`,
				"攻撃するまで無敵"
			], [
				"着地の硬直",
				`${landing.base}F 〜 ${landing.overheat}F`,
				"ブーストを使うほど長い"
			]) + fact("強制ダウンでは、受け身を取れない") + fact("ブーストが切れると、射撃と格闘と盾しか出ない")
		},
		{
			name: "技",
			html: `<h3>つなぎ</h3>${table([
				"落ちながら撃つ",
				"足の止まる技から、止まらない技へ",
				"着地をずらす"
			], [
				"隙を消す",
				`${k("shot")} を溜めておき、技の途中で離す`,
				"戻りを打ち切る"
			], [
				"格闘を続ける",
				"当てた格闘をステップで切る",
				"別の格闘か射撃へつながる"
			], [
				"格闘を切り替える",
				`当てている途中に、レバー＋${k("melee")}`,
				"行き先は機体ごとに違う"
			])}${fact(`つないだ射撃は、威力が ${pct(1 - damage.cancelRate)} 下がる`)}<h3>格闘を当てている途中</h3>${table(...common.map(([name, press, lever, what]) => [
				name,
				`${lever ? LEAN[lever] : ""}${k(PUSH[press])}`,
				what
			]))}`
		},
		...MACHINES.some((m) => m.morph && !m.draft) ? [{
			name: "変形",
			html: table([
				"変形",
				`${k("jump")} を押したまま、同じ方向へ2回`,
				"ダッシュより長く飛ぶ"
			], [
				"向き直る",
				"前へ2回",
				"狙っている敵へ急に曲がる"
			], [
				"昇る",
				`${k("jump")} を押し続ける`,
				""
			], [
				"降りる",
				`${k("jump")} を2回、押し続ける`,
				""
			], [
				"解く",
				`レバーと ${k("jump")} を放す`,
				"勢いのまま滑る"
			]) + fact("変形中は、ダッシュもステップも盾も出ない")
		}] : [],
		{
			name: "照準と警告",
			html: `<h3>照準の色</h3>${pictured([
				ring(ALERT),
				"赤",
				"弾が誘導する"
			], [
				ring(NEAR$1),
				"緑",
				"弾が誘導しない"
			], [
				ring(GOLD),
				"黄",
				"攻撃が当たらない"
			], [
				ring(SALT, "8 5.6"),
				"点線",
				"物に隠れている"
			])}${fact("誘導は、撃った瞬間の色で決まる")}<h3>自分へ向かう攻撃</h3>${pictured(warning("lock", "狙われている", "敵の弾が誘導する距離"), warning("shot", "射撃", "弾が向かってくる"), warning("laser", "照射", "太い光"), warning("missile", "ミサイル", "曲がって追ってくる"), warning("melee", "格闘", "斬り込んでくる"), warning("mine", "機雷", "すぐ近くに浮いている"))}<h3>印の色と警告音</h3>${pictured([
				ring(ALERT),
				"赤",
				"いまの動きのままだと当たる"
			], [
				ring(GOLD),
				"黄",
				"狙われている。止まると当たる"
			], [
				icon("loud"),
				"高い音が2回",
				"避けるならいま"
			], [
				icon("loud"),
				"ベル",
				"敵の2機に同時に狙われた"
			])}`
		},
		{
			name: "画面の言葉",
			html: `<h3>試合</h3>${table(["ムテキ", "攻撃が当たらない"], ["オトリ", "誘導する弾が、残した像へ曲がる"], ["シャヘイ", "物に隠れている"], ["ドンソク", "足が鈍っている"], ["ラスト", "落とすと決着"], [LEVERS, "その向きへ入れると、別の技"])}<h3>機体選択の図</h3>${table(["点の並び", "0.1秒ごとの位置。間が広いほど速い"], ["点線", "動きが変わる、ほかの形態"], ["薄い線", "ほかの機体"], ["黄の帯", "得意な距離"], ["赤い印", "赤ロックが届く距離"])}`
		},
		{
			name: "戦力と相方",
			html: `<h3>戦力</h3>${table(["始まり", `両軍とも ${SYSTEM.teamGauge}`], ["撃墜されたとき", "機体のコストだけ減る"], ["残りがコストより少ないとき", "減った耐久で再出撃する"], ["0になったとき", "負け"], ["時間切れ", "多く残した方の勝ち"])}<h3>相方への指示</h3>${table([
				"マエへ",
				`${k("up")}＋${k("order")}`,
				"近くで戦う"
			], [
				"サガレ",
				`${k("down")}＋${k("order")}`,
				"離れて戦う"
			], [
				"ジユウ",
				`${k("left")}＋${k("order")}`,
				"得意な間合いで戦う"
			], [
				"ネライ",
				k("order"),
				"同じ敵を狙う"
			])}`
		}
	];
}
// src/app/screens/guide.ts
var guide = (app) => ({
	id: "guide",
	make: () => {
		const { devices } = app;
		const id = devices.last() ?? "keysA";
		return {
			title: "アソビカタ",
			kind: "wide",
			fine: true,
			enter: () => app.pose("home"),
			live: () => `${devices.last()}${ids(app)}`,
			rows: guidePages((a) => devices.label(id, a), devices.lastKind).map((p, i) => ({
				id: String(i),
				label: p.name,
				panel: () => ({
					kind: "page",
					html: `<h2>${p.name}</h2>${p.html}`
				})
			}))
		};
	}
});
var ids = (app) => app.devices.padName("pad0") + app.devices.padName("pad1");
// src/app/screens/online.ts
var NAME_LENGTH = 8;
var NAME_LETTERS = `アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォッャュョヴーABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789`;
var WAITING_FOR_RESULTS = "ほかの人の決着を待っている";
var CAUSE = {
	own: (who) => `この PC の回線が、${who}との通信を通さない`,
	far: (who) => `${who}の回線が、通信を通さない`,
	direct: (who) => `${who}とつながらない`
};
var CHANGE_LINE = ["swap", "別の回線に替える"];
var CURES = [
	["shield", "VPN を切る"],
	CHANGE_LINE,
	["link", "両方の回線で IPv6 を使う"],
	["invite", "3人目を招く"]
];
var troubleHtml = (trouble, who) => trouble === "nobody" ? banner("warn", "この番号の部屋は開いていない") : trouble === "relay" ? banner("cut", "中継サーバーにつながらない", [CHANGE_LINE]) : banner("cut", CAUSE[trouble](who), CURES);
function online(app, invited = "") {
	let code = invited;
	const join = () => app.enterRoom(code, false);
	const pose = () => app.pose(app.save.online.hands === 2 ? "setup" : "home");
	return {
		id: "online",
		make: () => {
			const own = app.save.online;
			const two = own.hands === 2;
			const { lastRoom } = app;
			const devices = two ? [deviceRow(app, "devA", "1P の操作"), deviceRow(app, "devB", "2P の操作")] : [];
			return {
				title: "ツウシンタイセン",
				fine: true,
				body: banner("eye", "IP アドレスが、部屋の人、中継サーバー、Google、Cloudflare に見える"),
				enter: pose,
				...two ? { panel: devices[0].panel } : {},
				rows: [
					...isCode(code) ? [{
						id: "join",
						label: `${code} ニ ハイル`,
						go: true,
						act: join
					}] : lastRoom ? [{
						id: "back",
						label: `${lastRoom} ニ モドル`,
						go: true,
						act: () => app.returnRoom()
					}] : [],
					{
						id: "make",
						label: "部屋をつくる",
						act: () => app.enterRoom(code = newCode(), true)
					},
					{
						id: "code",
						label: "番号ではいる",
						act: join,
						entry: {
							at: () => code,
							size: 6,
							letters: CODE_LETTERS,
							set: (v) => code = v,
							read: (text) => codeFromHash(text.slice(text.indexOf("#"))) ?? text
						},
						...isCode(code) ? {} : { off: `番号は6文字` }
					},
					{
						id: "name",
						label: "名前",
						head: "自分",
						entry: {
							at: () => own.name,
							size: NAME_LENGTH,
							letters: NAME_LETTERS,
							free: true,
							set: (v) => {
								own.name = v;
								app.keep();
							}
						}
					},
					{
						id: "hands",
						label: "この PC で遊ぶ人数",
						value: () => two ? "2人" : "1人",
						change: () => {
							own.hands = two ? 1 : 2;
							app.keep();
							pose();
						}
					},
					...devices,
					{
						id: "delay",
						label: "入力の遅れ",
						value: () => own.delay ? `${own.delay}コマ` : "おまかせ",
						change: (d) => {
							own.delay = (own.delay + d + 6 + 1) % 7;
							app.keep();
						}
					}
				]
			};
		}
	};
}
var HANDS = ["me", "mate"];
function handsOf({ form: f, lots, menu }, count) {
	const out = [];
	for (const k of HANDS.slice(0, count)) out.push({
		machine: f[k] === -1 ? lots.of(k, out.map((s) => s.machine), menu.cell !== null) : f[k],
		burst: f[`${k}Burst`]
	});
	return out;
}
function matchHands(app) {
	const { party, menu } = app;
	if (party?.canChangeMachines && !menu.cell) party.showMachines(handsOf(app, party.hands.length));
}
var quit = (app, party) => ({
	id: "quit",
	label: "部屋を出る",
	act: () => app.leaveRoom(),
	...party.playing ? { sure: "機体は、終わりまで CPU が動かす" } : {}
});
var invite = (app, party) => ({
	id: "copy",
	label: "招待リンクをコピー",
	act: () => void app.desk.copy(inviteLink(party.code, app.desk.page)).then((ok) => app.menu.say(ok ? "コピーした" : "コピーできない", ok))
});
var sideOf = (party) => {
	const at = [0, 1].map((h) => party.seatOf(h)).find((n) => n >= 0);
	return at === void 0 ? -1 : at >> 1;
};
var alone = (room, t) => t.seats.every((q) => q.no === null || q.no === room.no);
var topOf = (name, party, code = "") => `<h1 class="draft">${name}${code && `<span>${esc(code)}</span>`}${party.countdown && `<small>${icon("clock")}${party.countdown}</small>`}</h1>`;
function seeking(app, party) {
	const { stage, trouble, room, code, foundSomeone } = party;
	const cure = (label, act) => ({
		id: "cure",
		label,
		act
	});
	const cancel = {
		id: "go",
		label: "やめる",
		act: () => app.leaveRoom()
	};
	const reload = cure("ページを読み直す", () => app.desk.reload());
	if (stage === "failed") return {
		title: "ヘヤ",
		body: banner("cut", "通信の部品を読み込めない"),
		rows: [reload, cancel]
	};
	if (stage === "refused") return room.refused === "full" ? {
		title: "ヘヤ",
		body: banner("warn", "部屋が満員"),
		rows: [cure("もう一度入る", () => {
			app.leaveRoom();
			app.enterRoom(code, false);
		}), cancel]
	} : {
		title: "ヘヤ",
		body: banner("warn", "ゲームのバージョンが、部屋の人と違う", [["swap", "両方のページを読み直す"]]),
		rows: [reload, cancel]
	};
	const way = !trouble || trouble === "relay" ? [] : trouble === "nobody" ? [cure("この番号で部屋を開く", () => party.openRoomHere())] : [invite(app, party)];
	return {
		title: "ヘヤ",
		body: `${searchingHtml(stage === "reaching" || foundSomeone ? "つないでいる" : trouble === "nobody" ? "開くのを待っている" : "部屋を探している")}${trouble ? troubleHtml(trouble, "部屋の人") : ""}`,
		rows: [...way, cancel]
	};
}
var titleOf = (machine) => machine === -1 ? machineName(-1) : MACHINES[machine].name;
function sidesOf(app, party, room, t) {
	const own = sideOf(party);
	const plan = t.bout;
	return SQUADS.map((name, side) => ({
		name,
		tone: side === Math.max(0, own) ? "own" : "foe",
		seats: [side * 2, side * 2 + 1].filter((n) => isInUse(t, n)).map((n) => {
			const q = t.seats[n];
			const m = q.no === null ? void 0 : room.member(q.no);
			if (!m) return {
				machine: titleOf(t.rule.cpuMachines[n]),
				burst: "",
				who: `CPU　${CPU.levels[t.rule.cpuLevel].name}`,
				record: "",
				bars: null,
				ready: "",
				kind: "cpu"
			};
			const me = m.no === room.no;
			const k = HANDS[q.hand];
			const { machine, burst } = me ? {
				machine: app.menu.cell && app.form[k] === -1 ? -1 : faceOf(app, k),
				burst: app.form[`${k}Burst`]
			} : m.hands[q.hand];
			return {
				machine: !plan && side !== own ? null : titleOf(machine),
				burst: BURSTS[burst].name,
				who: nameOf$1(m, q.hand),
				record: m.wins + m.losses ? `${m.wins}勝${m.losses}敗` : "",
				bars: me ? null : party.bars(m.no),
				ready: plan ? plan.seats.includes(m.no) ? "試合中" : "" : q.ready ? "準備よし" : "",
				kind: me ? "me" : "man"
			};
		})
	}));
}
function seatRow(party, t, me, hand, off) {
	const at = party.seatOf(hand);
	const { watches } = me.hands[hand];
	const fit = (side) => {
		const seats = [side * 2, side * 2 + 1].filter((n) => isInUse(t, n));
		return seats.find((n) => t.seats[n].no === null) ?? (at < 0 ? void 0 : seats.find((n) => !t.seats[n].ready)) ?? -1;
	};
	const sit = (seat) => ({
		do: "sit",
		hand,
		seat
	});
	const places = [
		...SQUADS.flatMap((name, side) => side === at >> 1 ? [[name, null]] : fit(side) < 0 ? [] : [[name, sit(fit(side))]]),
		...at >= 0 || vacantSeats(t).length ? [] : [["席待ち", watches ? sit(0) : null]],
		["見学", at < 0 && watches ? null : {
			do: "watch",
			hand
		}]
	];
	const now = places.findIndex(([, move]) => !move);
	return {
		id: `side${hand}`,
		label: "組",
		...off,
		value: () => places[now][0],
		change: (d) => party.request(places[(now + d + places.length) % places.length][1])
	};
}
function sitDown(party, t) {
	const free = vacantSeats(t);
	const pair = free.find((n) => free.includes(n ^ 1));
	const seats = party.hands.length > 1 && pair !== void 0 ? [pair, pair ^ 1] : free;
	party.hands.forEach((_, hand) => party.request({
		do: "sit",
		hand,
		seat: seats[hand] ?? 0
	}));
}
function readyRow(app, party, room, t) {
	const { lots } = app;
	const go = {
		id: "go",
		go: true,
		...app.form.me === -1 && party.hands.length === 1 ? { panel: () => drawnPanel(app, "me", (i) => armsPanel(i, keyOf(app))) } : {}
	};
	if (t.bout) return !party.playing ? {
		...go,
		label: "シアイ ヲ ミル",
		act: () => party.watchOngoingBout()
	} : room.bout?.over ? {
		...go,
		label: "ジュンビ",
		off: WAITING_FOR_RESULTS
	} : {
		...go,
		label: "シアイ ヘ",
		off: "用意をしている"
	};
	if (sideOf(party) < 0) {
		if (room.me.hands.some((h) => !h.watches)) return {
			...go,
			label: "ジュンビ",
			off: "席が空くのを待っている"
		};
		return {
			...go,
			label: vacantSeats(t).length ? "セキ ニ ツク" : "セキ ヲ マツ",
			act: () => sitDown(party, t)
		};
	}
	if (party.isReady) return {
		...go,
		label: "ジュンビ ヲ ヤメル",
		act: () => party.request({
			do: "ready",
			ready: false
		})
	};
	return {
		...go,
		label: alone(room, t) ? "シュツゲキ" : "ジュンビ",
		...lots.rolling ? { tone: "ok" } : {},
		act: () => lots.rolling ? lots.land() : party.request({
			do: "ready",
			ready: true
		})
	};
}
function handRows(app, party, t, me) {
	const off = t.bout && party.playing ? { off: "試合が終わると変えられる" } : party.isReady ? { off: "準備をやめると変えられる" } : {};
	const f = app.form;
	const two = me.hands.length > 1;
	return HANDS.slice(0, me.hands.length).flatMap((k, hand) => {
		const own = (id, label, of, more = {}) => ({
			id: `${id}${hand}`,
			label,
			at: () => f[of],
			set: (v) => {
				f[of] = v;
				app.keep();
			},
			...off,
			...more
		});
		const keys = two ? (a) => app.devices.label(DEVICES[f[hand ? "devB" : "devA"]], a) : keyOf(app);
		return [machineRow(app, own("machine", "機体", k, two ? { head: `${hand + 1}P` } : {}), {
			seat: k,
			keys
		}), ...[burstRow(own("burst", "覚醒", `${k}Burst`)), seatRow(party, t, me, hand, off)].map((r) => ({
			...r,
			focus: beside(app, k)
		}))];
	});
}
var lockOf = (party) => MACHINES[party.hands[0].machine].lock;
var groundOf = (party, stage) => stageRow({
	id: "",
	label: "",
	at: () => stage,
	set: () => void 0
}, lockOf(party)).panel;
function room(app) {
	let stood = NaN;
	return {
		id: "room",
		make: () => {
			const { party } = app;
			if (!party) return {
				title: "ヘヤ",
				rows: [{
					id: "quit",
					label: "メニューへ",
					act: () => app.leave("home")
				}],
				back: () => app.leave("home")
			};
			handsOf(app, party.hands.length);
			const head = {
				kind: "room",
				fine: true,
				top: topOf("ヘヤ", party, party.code),
				live: () => `${party.displayState} ${app.lots.beat}`,
				backLabel: party.stage === "in" ? "部屋を出る" : "やめる",
				back: () => party.stage === "in" ? app.menu.to("room", "quit") : app.leaveRoom(),
				enter: () => {
					app.pose("room");
					beside(app, "me")();
				}
			};
			const { room: r } = party;
			const t = r?.table;
			if (!r?.me || !t) return {
				...seeking(app, party),
				...head
			};
			if (t.rule.stage !== stood) app.stand(stood = t.rule.stage);
			const { me } = r;
			const watching = t.members.filter((m) => m.hands.some((h) => h.watches)).map((m) => nameOf$1(m));
			const standing = t.members.filter((m) => m.hands.some((h, i) => !h.watches && !t.seats.some((q) => q.no === m.no && q.hand === i))).map((m) => nameOf$1(m));
			const ties = t.members.filter((m) => m.no !== r.no).map((m) => {
				const link = r.link(m.no);
				return {
					who: nameOf$1(m),
					bars: party.bars(m.no),
					roundTrip: link ? link.oneWay * 2 : NaN,
					jitter: link?.jitter ?? NaN,
					direct: !!link
				};
			});
			const { delay } = app.save.online;
			const go = readyRow(app, party, r, t);
			const told = `${party.trouble ? troubleHtml(party.trouble, "入ろうとしている人") : ""}${t.lastResult?.disputed ? banner("warn", "前の試合の結果が、人によって違った") : ""}`;
			return {
				title: "ヘヤ",
				...head,
				...go.off ? {} : { start: go.act },
				body: `${told}${seatsHtml(sidesOf(app, party, r, t), [["見学", watching], ["席待ち", standing]])}`,
				panel: ties.length ? () => linksPanel(ties, `${delay || fairInputDelay(r)}コマ`, !delay) : groundOf(party, t.rule.stage),
				rows: [
					go,
					...handRows(app, party, t, me),
					{
						...invite(app, party),
						head: "部屋"
					},
					{
						id: "rules",
						label: "試合の決まり",
						value: () => `${t.rule.duel ? "1対1" : "2対2"}　${stageName(t.rule.stage)}`,
						act: () => app.menu.open(rules(app))
					},
					{
						id: "guide",
						label: "アソビカタ",
						act: () => app.menu.open(guide(app))
					},
					{
						id: "settings",
						label: "セッテイ",
						act: () => app.menu.open(settings(app))
					},
					quit(app, party)
				].map((row) => ({
					focus: beside(app, "me"),
					...row
				}))
			};
		}
	};
}
function rules(app) {
	return {
		id: "rules",
		make: () => {
			const party = app.party;
			const r = party?.room;
			const t = r?.table;
			if (!party || !r || !t) return {
				title: "シアイノキマリ",
				rows: [{
					id: "back",
					label: "戻る",
					act: () => app.menu.pop()
				}]
			};
			const host = r.member(r.host);
			const off = r.isHost ? t.bout ? { off: "試合が終わると変えられる" } : {} : { off: `決めるのは ${host ? nameOf$1(host) : "まとめ役"}` };
			const set = (rule) => party.request({
				do: "rule",
				rule
			});
			const pick = (id, label, at, to, more = {}) => ({
				id,
				label,
				at: () => at,
				set: to,
				...more,
				...off
			});
			const { duel, stage, shuffle, cpuLevel, cpuMachines } = t.rule;
			return {
				title: "シアイノキマリ",
				top: topOf("シアイノキマリ", party),
				kind: "room",
				fine: true,
				panel: groundOf(party, stage),
				live: () => party.displayState,
				enter: () => app.stand(stage),
				rows: [
					{
						id: "duel",
						label: "人数",
						value: () => duel ? "1対1" : "2対2",
						change: () => set({ duel: !duel }),
						...off
					},
					{
						id: "shuffle",
						label: "組",
						value: () => shuffle ? "シャッフル" : "固定",
						change: () => set({ shuffle: !shuffle }),
						...off
					},
					stageRow(pick("stage", "ステージ", stage, (v) => {
						set({ stage: v });
						app.stand(v);
					}), lockOf(party)),
					levelRow(pick("level", "強さ", cpuLevel, (v) => set({ cpuLevel: v }), { head: "CPU" })),
					...vacantSeats(t).sort().map((n) => machineRow(app, pick(`crew${n}`, `${SQUADS[n >> 1]}の機体`, cpuMachines[n], (v) => set({ cpuMachines: cpuMachines.map((c, i) => i === n ? v : c) }))))
				]
			};
		}
	};
}
function exits(app, party) {
	const t = party.room?.table;
	const no = party.room?.no ?? -1;
	if (!party.playing || !t?.bout) return [{
		id: "room",
		label: "部屋へ戻る",
		act: () => app.leave("room")
	}];
	const people = new Set(t.bout.seats.filter((n) => n !== null));
	const mine = t.wantToStop.includes(no);
	return [{
		id: "stop",
		label: mine ? "切り上げを取り消す" : "試合を切り上げる",
		value: () => `${t.wantToStop.length} / ${people.size}人`,
		act: () => party.request({
			do: "stop",
			bout: t.bout.id,
			on: !mine
		})
	}];
}
function rows(app, party) {
	const { room: r, hands } = party;
	const t = r?.table;
	const back = {
		id: "room",
		label: "部屋へ戻る",
		act: () => app.leave("room")
	};
	const side = sideOf(party);
	if (!r?.me || !t || side < 0) return [back];
	if (t.bout) return [{
		id: "again",
		label: "もう一度戦う",
		off: WAITING_FOR_RESULTS
	}, back];
	const said = (...text) => [...text, party.countdown].filter(Boolean).join("　");
	if (party.isReady) {
		const late = [...new Set(t.seats.flatMap((q) => q.no !== null && !(q.ready && party.bars(q.no)) ? [q.no] : []))];
		return [{
			id: "again",
			label: "準備をやめる",
			value: () => said(late.length === 1 ? `${nameOf$1(r.member(late[0]))} を待っている` : late.length ? `${late.length}人を待っている` : ""),
			act: () => party.request({
				do: "ready",
				ready: false
			})
		}, back];
	}
	const drawn = HANDS.flatMap((k, i) => hands[i] && app.form[k] === -1 ? [machineName(hands[i].machine)] : []);
	return [{
		id: "again",
		label: "もう一度戦う",
		value: () => said(`次は${SQUADS[side]}`, ...drawn),
		act: () => party.request({
			do: "ready",
			ready: true
		})
	}, back];
}
function onlineMatch(app, party, plan, read) {
	const { form } = app;
	const own = (slot) => party.hands.length === 1 ? EVERY : [DEVICES[plan.hands[slot] ? form.devB : form.devA]];
	const playback = party.enterBout(plan, (slot) => read(slot, own(slot)));
	if (playback.seats.length) app.lots.spend();
	return {
		setup: plan.setup,
		levels: plan.cpuLevels,
		mode: "battle",
		brief: isRematch(plan),
		names: party.names(plan),
		humans: playback.seats.map((slot) => ({
			slot,
			devices: own(slot)
		})),
		live: {
			playback,
			state: () => party.displayState,
			rows: () => rows(app, party),
			exits: () => exits(app, party),
			leave: () => quit(app, party),
			drawn: () => party.room?.reportLoaded(plan.id),
			clock: (now) => Math.abs(now - performance.now()) < 100 ? now : performance.now()
		}
	};
}
// src/app/screens/replays.ts
var replayId = (r) => `${r.at}.${r.hash}`;
var when = (r) => new Date(r.at).toLocaleString("ja-JP", {
	month: "numeric",
	day: "numeric",
	hour: "2-digit",
	minute: "2-digit"
});
var side = (r) => r.seat >> 1;
var word = (r) => r.winner === 2 ? "引き分け" : r.winner === side(r) ? "勝ち" : "負け";
var leader = (r) => r.setup.slots[r.seat].machine;
var OLD = "前のバージョンの試合は再生できない";
var SAVED = "書き出した";
var FULL = `残せるのは50件まで`;
var fileName = (at, kind = "") => `orvelka-${kind}${new Date(at).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json`;
function sheet(r) {
	const team = (n) => r.setup.slots.slice(n * 2, n * 2 + 2).flatMap((s, i) => s ? [{
		who: r.names?.[n * 2 + i] ?? "",
		machine: MACHINES[s.machine].kana,
		cost: MACHINES[s.machine].cost,
		burst: BURSTS[s.burst].name,
		mind: ""
	}] : []);
	const p = lineupPanel(team(side(r)), team(1 - side(r)), `${STAGES[r.setup.stage].kana}　${minutes(r.frames)}`);
	return {
		kind: p.kind,
		html: `<header><b>${word(r)}</b><small>${when(r)}</small></header>${p.html}${playable(r) ? r.kept ? "" : `<p class="fact">${icon("clock")}10試合を過ぎると消える</p>` : `<p class="fact">${icon("warn")}${OLD}</p>`}`
	};
}
var toReplay = (r) => ({
	setup: r.setup,
	humans: [],
	levels: [],
	mode: "replay",
	replay: r
});
function retain(app, r) {
	const { save } = app;
	if (r.kept) return "";
	if (save.replays.filter((x) => x.kept).length >= 50) return FULL;
	r.kept = true;
	const own = save.replays.find((x) => replayId(x) === replayId(r));
	if (own) own.kept = true;
	else save.replays.unshift(r);
	app.keep();
	return "";
}
var newest = ({ save }) => save.replays[0] ? replayId(save.replays[0]) : "file";
var log = ({ logbook, desk, menu }) => ({
	id: "log",
	label: "対戦ログを書き出す",
	value: () => `${logbook.count}件`,
	...logbook.count ? {} : { off: logbook.blocked ? "このブラウザでは試合を記録できない" : "まだ記録が無い" },
	act: () => void logbook.pages().then((list) => {
		desk.download(fileName(Date.now(), "log-"), JSON.stringify(list));
		menu.say(SAVED, true);
	}, () => menu.say("記録を読み出せなかった。ページを読み直す"))
});
var replays = (app) => ({
	id: "replays",
	make: () => {
		const { save, menu, desk } = app;
		const read = (text) => {
			let raw = null;
			try {
				raw = JSON.parse(text);
			} catch {
				raw = null;
			}
			const r = replayOf(raw);
			const same = r && save.replays.find((x) => replayId(x) === replayId(r));
			const why = !r ? "ORVELKA のリプレイではないファイル" : !playable(r) ? OLD : !same && save.replays.filter((x) => x.kept).length >= 50 ? FULL : "";
			if (!r || why) {
				app.blip("no");
				menu.say(why);
				return;
			}
			if (!same) save.replays = trim([{
				...r,
				kept: true
			}, ...save.replays]);
			app.keep();
			app.blip("ok");
			menu.to("replays", replayId(r));
			menu.open(replay(app, replayId(r)));
			menu.say(same ? "同じ試合がもうあった" : "読み込んだ", true);
		};
		return {
			title: "リプレイ",
			fine: true,
			enter: () => app.pose(save.replays.length ? "setup" : "home"),
			live: () => `${app.logbook.count}`,
			rows: [
				log(app),
				...save.replays.map((r, i) => ({
					id: replayId(r),
					...i ? {} : { head: "試合" },
					label: `${r.kept ? "◆ " : ""}${word(r)}　${MACHINES[leader(r)].kana}`,
					value: () => playable(r) ? when(r) : "前のバージョン",
					panel: () => sheet(r),
					act: () => menu.open(replay(app, replayId(r))),
					focus: () => {
						app.show(leader(r));
						app.stand(r.setup.stage);
					}
				})),
				{
					id: "file",
					label: "ファイルから読む",
					...save.replays.length ? { apart: true } : {},
					act: () => {
						if (desk.gesture()) return desk.pickFile(read);
						app.blip("no");
						menu.say("Enter かクリックで開く");
					}
				}
			]
		};
	}
});
function replay(app, id) {
	return {
		id: "replay",
		make: () => {
			const { save, menu, desk } = app;
			const r = save.replays.find((x) => replayId(x) === id);
			if (!r) return {
				title: "リプレイ",
				fine: true,
				rows: [{
					id: "list",
					label: "一覧へ",
					act: () => menu.pop()
				}]
			};
			return {
				title: "リプレイ",
				fine: true,
				panel: () => sheet(r),
				rows: [
					{
						id: "see",
						label: "見る",
						...playable(r) ? {} : { off: OLD },
						act: () => app.play(toReplay(r))
					},
					{
						id: "keep",
						label: "残しておく",
						value: () => r.kept ? "残す" : "残さない",
						change: () => {
							if (r.kept) r.kept = false;
							else menu.say(retain(app, r));
							app.keep();
						}
					},
					{
						id: "write",
						label: "ファイルに書き出す",
						act: () => {
							desk.download(fileName(r.at), JSON.stringify({
								...r,
								kept: true
							}));
							menu.say(SAVED, true);
						}
					},
					{
						id: "drop",
						label: "消す",
						sure: "元に戻せない",
						act: () => {
							const at = save.replays.indexOf(r);
							save.replays = save.replays.filter((x) => x !== r);
							app.keep();
							const near = save.replays[Math.min(at, save.replays.length - 1)];
							menu.to("replays", near ? replayId(near) : "file");
						}
					}
				]
			};
		}
	};
}
// src/app/screens/home.ts
var title = (app) => ({
	id: "title",
	make: () => ({
		title: "ORVELKA",
		kind: "title",
		rows: [],
		back: null,
		enter: () => app.pose("title")
	})
});
function home(app) {
	const open = (page) => () => app.menu.open(page(app));
	return {
		id: "home",
		make: () => {
			const { save } = app;
			const learned = DRILLS.filter((d) => save.lessons[d.id]).length;
			const won = COURSES.reduce((n, c) => n + Math.min(c.legs.length, save.course[c.id] ?? 0), 0);
			const legs = COURSES.reduce((n, c) => n + c.legs.length, 0);
			return {
				title: "メニュー",
				back: () => app.menu.put([title(app)]),
				enter: () => app.pose("home"),
				live: () => `${app.silent}${app.blocked}`,
				body: `${app.emulated ? `<p class="warn">${icon("warn")}GPU を使えていない。ブラウザの設定で、アクセラレーションを有効にする</p>` : ""}${app.silent ? `<p class="warn">${icon("mute")}クリックで音を出す</p>` : ""}${app.blocked ? `<p class="warn">${icon("warn")}タブを閉じると、設定とリプレイが消える</p>` : ""}`,
				rows: [
					{
						id: "tag",
						label: "2×2 タッグ",
						sub: "CPU戦",
						act: () => app.menu.open(setup(app, "tag"))
					},
					{
						id: "solo",
						label: "1×1",
						sub: "CPU戦",
						act: () => app.menu.open(setup(app, "solo"))
					},
					{
						id: "courses",
						label: "コース",
						sub: `${won} / ${legs}`,
						act: open(courses)
					},
					{
						id: "pair",
						label: "フタリ",
						sub: "画面分割",
						apart: true,
						act: () => app.menu.open(setup(app, "pair"))
					},
					{
						id: "online",
						label: "ツウシンタイセン",
						sub: "8人まで",
						act: () => app.menu.open(online(app, codeFromHash(app.desk.page.split("#")[1] ?? "") ?? ""))
					},
					{
						id: "drills",
						label: "ケイコ",
						sub: `${learned} / ${DRILLS.length}`,
						apart: true,
						act: () => app.menu.open(drills(app), nextDrill(app))
					},
					{
						id: "training",
						label: "トレーニング",
						act: () => app.menu.open(setup(app, "training"))
					},
					{
						id: "replays",
						label: "リプレイ",
						sub: `${save.replays.length}件`,
						act: () => app.menu.open(replays(app), newest(app))
					},
					{
						id: "watch",
						label: "カンセン",
						sub: "CPU同士",
						act: () => app.menu.open(setup(app, "watch"), "go")
					},
					{
						id: "guide",
						label: "アソビカタ",
						apart: true,
						act: open(guide)
					},
					{
						id: "settings",
						label: "セッテイ",
						act: open(settings)
					},
					{
						id: "bench",
						label: "ケイソク",
						sub: "1440p　約40秒",
						act: () => app.measure()
					}
				]
			};
		}
	};
}
var firstRow = (app) => Object.keys(app.save.lessons).length + Object.keys(app.save.course).length + app.save.replays.length ? "tag" : "drills";
// src/app/screens/pause.ts
var SPEEDS = [
	.25,
	.5,
	1,
	2,
	4
];
function pause(app, m, why = "") {
	const { cfg } = m;
	const { live } = cfg;
	const humans = cfg.humans.map((h) => h.slot);
	const crew = cfg.setup.slots.flatMap((s) => s ? [s.machine] : []);
	const arms = (slot) => {
		const own = cfg.humans.find((h) => h.slot === slot).devices;
		const { machine } = cfg.setup.slots[slot];
		const keys = own.length === 1 ? (a) => app.devices.label(own[0], a) : keyOf(app);
		return {
			panel: () => armsPanel(machine, keys),
			more: () => ({
				text: "機体の紹介",
				act: () => app.menu.open(dossier(app, {
					list: [.../* @__PURE__ */ new Set([machine, ...crew])],
					at: machine,
					keys
				}))
			})
		};
	};
	const t = m.training;
	const flag = (k, label, on, off, head) => ({
		id: k,
		label,
		hud: true,
		...head ? { head } : {},
		value: () => t.options[k] ? on : off,
		change: () => {
			t.options[k] = !t.options[k];
			app.save.training = { ...t.options };
			app.keep();
		}
	});
	const drill = (x) => {
		const list = DUMMY.flatMap((d, i) => d.id !== "play" || x.tape.length ? [i] : []);
		const half = Math.ceil(list.length / 2);
		return [
			{
				id: "dummy",
				label: "相手の行動",
				head: "相手",
				value: () => DUMMY.find((d) => d.id === x.options.dummy).name,
				table: {
					columns: [list.slice(0, half), list.slice(half)],
					name: (v) => DUMMY[v].name,
					at: () => DUMMY.findIndex((d) => d.id === x.options.dummy),
					pick: (v) => {
						x.options.dummy = DUMMY[v].id;
						app.save.training = { ...x.options };
						app.keep();
					}
				}
			},
			{
				id: "record",
				label: x.recording ? "記録を終えて再生する" : "相手を動かして記録する",
				act: () => {
					x.toggleRecord();
					app.resume();
				}
			},
			{
				id: "place",
				label: "位置を戻す",
				act: () => {
					m.resetTraining();
					app.resume();
				}
			},
			flag("heal", "耐久", "すぐ戻る", "減ったまま"),
			flag("ex", "覚醒ゲージ", "すぐ溜まる", "ふつう"),
			flag("keys", "入力と技", "出す", "出さない", "表示"),
			flag("stun", "硬直", "出す", "出さない"),
			flag("boost", "ブースト残量", "出す", "出さない"),
			flag("homing", "誘導", "出す", "出さない"),
			flag("boxes", "当たり判定", "出す", "出さない")
		];
	};
	const watching = !humans.length && !live;
	const replayed = cfg.mode === "replay";
	const speed = {
		id: "speed",
		label: "速さ",
		value: () => `×${m.speed}`,
		change: (d) => {
			m.speed = SPEEDS[(SPEEDS.indexOf(m.speed) + d + SPEEDS.length) % SPEEDS.length];
		}
	};
	const sure = !watching && (cfg.mode === "battle" || cfg.mode === "course") ? { sure: "今の試合を捨てる" } : {};
	const list = cfg.drill ? "drills" : replayed ? "replays" : "home";
	return {
		id: "pause",
		make: () => ({
			title: t ? "トレーニング" : live ? "メニュー" : "ポーズ",
			fine: true,
			body: why ? `<p class="warn">${icon("cut")}${esc(why)}</p>` : live ? `<p class="warn">${icon("clock")}試合は進んでいる</p>` : "",
			back: () => app.resume(),
			backLabel: "続ける",
			start: () => app.resume(),
			live: () => `${app.devices.last()} ${live?.state()}`,
			...humans.length === 1 ? arms(humans[0]) : {},
			rows: [
				{
					id: "resume",
					label: "続ける",
					act: () => app.resume()
				},
				...t ? drill(t) : [],
				...watching ? [speed] : [],
				...humans.length > 1 ? humans.map((s, i) => ({
					id: `arms${i}`,
					label: `${i + 1}P の武装`,
					value: () => MACHINES[cfg.setup.slots[s].machine].kana,
					...arms(s)
				})) : [],
				{
					id: "guide",
					label: "アソビカタ",
					...t ? { head: "ほか" } : {},
					act: () => app.menu.open(guide(app))
				},
				{
					id: "settings",
					label: "セッテイ",
					act: () => app.menu.open(settings(app))
				},
				...t || live ? [] : [{
					id: "again",
					label: watching ? "最初から見る" : "最初からやり直す",
					...sure,
					act: () => app.again()
				}],
				...replayed || cfg.drill || live ? [] : [{
					id: "setup",
					label: "編成を変える",
					...sure,
					act: () => app.leave("setup")
				}],
				...live?.exits() ?? [],
				live ? live.leave() : {
					id: "quit",
					label: {
						drills: "ケイコの一覧へ",
						replays: "リプレイの一覧へ",
						home: "やめてメニューへ"
					}[list],
					...sure,
					act: () => app.leave(list, cfg.drill)
				}
			]
		})
	};
}
// src/ui/why.ts
var W = 420;
var APART = 50;
function spread(at) {
	const out = at.map((x) => Math.min(400, Math.max(20, x)));
	for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + APART);
	for (let i = out.length - 1, top = 400; i >= 0; i--, top = out[i + 1] - APART) out[i] = Math.min(out[i], top);
	return out;
}
function tide(l, team, scenes, sides) {
	const n = Math.max(2, l.gauge.length);
	const x = (frame) => frame / 30 / n * W;
	const y = (v) => 14 + (1 - v / SYSTEM.teamGauge) * 88;
	const step = (side) => {
		let d = "";
		let was = -1;
		l.gauge.forEach((g, i) => {
			const v = g[side];
			if (v === was) return;
			d += d ? `H${(i / n * W).toFixed(1)}V${y(v).toFixed(1)}` : `M0 ${y(v).toFixed(1)}`;
			was = v;
		});
		return `${d}H${W}`;
	};
	const end = (side) => l.gauge.at(-1)?.[side] ?? 0;
	const ya = y(end(team));
	let yb = y(end(1 - team));
	if (Math.abs(ya - yb) < 24) yb = ya + (yb >= ya && ya < y(0) - 20 ? 24 : -24);
	const spots = spread(scenes.map((o) => x(o.frame)));
	const marks = scenes.map((o, i) => `<path d="M${x(o.frame).toFixed(1)} 106v8L${spots[i].toFixed(1)} 126" /><text x="${spots[i].toFixed(1)}" y="146">${clock(o.frame)}</text>`).join("");
	return `<svg class="tide" viewBox="-4 0 542 150" role="img" aria-label="両軍の戦力の移り変わり">
<path class="base" d="M0 ${y(0)}H${W}" /><path d="${step(1 - team)}" stroke="${SIDE$1[1]}" /><path d="${step(team)}" stroke="${SIDE$1[0]}" />
<text class="end" x="428" y="${ya + 7}">${sides[0]} ${end(team)}</text><text class="end" x="428" y="${yb + 7}">${sides[1]} ${end(1 - team)}</text><g class="marks">${marks}</g></svg>`;
}
function whyHtml(l, w, slot, lesson, sides, who = "") {
	const f = bySlot(w, slot);
	const top = lesson.rows[0]?.damage ?? 1;
	const causes = lesson.rows.map((r) => `<li style="--v:${Math.max(2, r.damage / top * 100).toFixed(0)}%"><b>${CAUSE$1[r.cause].name}</b><span>${r.count}回</span><em class="draft">${r.damage}</em></li>`).join("");
	const landings = `<dl><div><dt>敵の着地を取った</dt><dd class="draft">${f.caughtOn}</dd></div><div><dt>着地を取られた</dt><dd class="draft">${f.caught}</dd></div></dl>`;
	return `<aside class="why"><h2>戦力の移り変わり</h2>${tide(l, f.team, lesson.scenes, sides)}
<h2>${who}どこで撃たれたか <span class="draft">${lesson.total}</span></h2>${causes && `<ul>${causes}</ul>`}
${lesson.advice.slice(0, 2).map((t) => `<p class="fact">${icon("aim")}${t}</p>`).join("")}${landings}</aside>`;
}
function fallsHtml(l, w, falls, sides) {
	const lost = falls.map((o) => {
		const [f, by] = [bySlot(w, o.slot), bySlot(w, o.by)];
		const { kana, cost } = spec(f);
		return `<li class="${f.team ? "" : "own"}" style="--v:${(cost / 30).toFixed(0)}%"><b>${kana}</b><span>${clock(o.last)}${by ? ` ${spec(by).kana}に` : ""}</span><em class="draft">${cost}</em></li>`;
	}).join("");
	return `<aside class="why"><h2>戦力の移り変わり</h2>${tide(l, 0, falls.slice(-7), sides)}<h2>撃墜</h2><ul>${lost}</ul></aside>`;
}
// src/app/screens/result.ts
function result(app, { cfg, ended: r, seats, ledger, world }) {
	const team = (slot) => r.fighters.find((f) => f.slot === slot).team;
	const mine = team(seats[0]);
	const watching = cfg.mode === "replay";
	const versus = seats.length > 1 && team(seats[1]) !== mine;
	const won = r.winner === mine;
	const aside = !cfg.humans.length && !watching;
	const word = r.winner === 2 ? "ヒキワケ" : aside ? `${r.winner + 1}クミ ノ カチ` : versus ? won ? "1P ノ カチ" : "2P ノ カチ" : won ? "カチ" : "マケ";
	const tone = r.winner === 2 ? "" : aside || versus || won ? "win" : "lose";
	const names = cfg.names ?? cfg.replay?.names;
	const who = (s) => names?.[s] && (aside || watching || !seats.includes(s)) ? esc(names[s]) : aside ? SQUADS[team(s)] : seats.includes(s) && !watching ? seats.length > 1 ? `${seats.indexOf(s) + 1}P` : "自分" : versus ? `${team(s) === mine ? 1 : 2}P の相方` : team(s) === mine ? watching && s === seats[0] ? "自分" : "相方" : "敵";
	const body = `${watching && r.hash !== cfg.replay.hash ? `<p class="warn">${icon("warn")}記録した試合と違う結果になった</p>` : ""}<table><tr><th colspan="2">${world.stage.kana}　${minutes(r.frames)}</th><th>与えたダメージ</th><th>撃墜</th><th>被撃墜</th></tr>${r.fighters.map((f) => `<tr class="${seats.includes(f.slot) && !aside ? "me" : ""}"><td><span class="draft">${MACHINES[f.machine].name}</span></td><td>${who(f.slot)}</td><td><span class="draft">${f.dealt}</span></td><td><span class="draft">${f.kills}</span></td><td><span class="draft">${f.deaths}</span></td></tr>`).join("")}</table>`;
	const many = seats.length > 1;
	const views = seats.map((slot, k) => {
		const lesson = lessonOf(ledger, world, slot, many ? 2 : 3);
		const sides = versus ? [`${k + 1}P 側`, `${2 - k}P 側`] : ["自軍", "敵軍"];
		return {
			slot,
			name: many ? `${k + 1}P ` : "",
			lesson,
			html: whyHtml(ledger, world, slot, lesson, sides, many ? `${k + 1}P が` : "")
		};
	});
	const why = (v) => () => ({
		kind: "why",
		html: v.html
	});
	const clip = (o, slot) => () => app.play({
		setup: r.replay.setup,
		humans: [],
		levels: [],
		mode: "replay",
		replay: r.replay,
		clip: {
			from: Math.max(1, o.frame - 170),
			until: Math.min(r.frames + 140, o.last + 70),
			slot
		}
	});
	const scene = (v) => (o, i) => ({
		id: `scene${v.slot}.${i}`,
		label: `${v.name}${clock(o.frame)} の被弾を見る`,
		panel: why(v),
		value: () => `${CAUSE$1[o.cause].name} ${o.damage}`,
		act: clip(o, v.slot)
	});
	const falls = ledger.wounds.filter((o) => o.dead);
	const fall = (o, i) => ({
		id: `fall${i}`,
		label: `${clock(o.last)} の撃墜を見る`,
		value: () => MACHINES[r.fighters.find((f) => f.slot === o.slot).machine].kana,
		act: clip(o, o.by)
	});
	const scenes = aside ? falls.slice(-3).map(fall) : views.flatMap((v) => v.lesson.scenes.map(scene(v)));
	const saved = {
		id: "keep",
		label: "リプレイを残す",
		value: () => r.replay.kept ? "残した" : "",
		act: () => {
			const full = retain(app, r.replay);
			app.menu.refresh();
			if (full) app.menu.say(full);
		}
	};
	const home = {
		id: "home",
		label: "メニューへ",
		act: () => app.leave("home")
	};
	const refit = {
		id: "setup",
		label: "編成を変える",
		act: () => app.leave("setup")
	};
	const rerun = () => app.play({
		...cfg,
		setup: {
			...cfg.setup,
			seed: app.seed()
		},
		brief: true
	});
	const course = cfg.course && COURSES.find((c) => c.id === cfg.course.id);
	if (course && won) {
		app.save.course[course.id] = Math.max(app.save.course[course.id] ?? 0, cfg.course.leg + 1);
		app.keep();
	}
	const rows = () => {
		if (cfg.kind === "watch") return [
			{
				id: "next",
				label: "次の試合を見る",
				value: () => app.encore ? `あと${app.encore}秒` : "",
				act: () => launch(app, "watch", {}, !cfg.lots)
			},
			refit,
			...scenes,
			saved,
			home
		];
		if (cfg.live) return [
			...cfg.live.rows(),
			...scenes,
			saved,
			cfg.live.leave()
		];
		if (course) {
			const leg = cfg.course.leg;
			const go = (to) => () => {
				if (!cfg.lots) return app.play({
					...sortie("course", app.lots.cast("course", app.form), {
						seed: app.seed(),
						course: {
							id: course.id,
							leg: to
						}
					}),
					...to === leg ? { brief: true } : {}
				});
				app.leave("courses");
				app.menu.open(setup(app, "course", course.id, to), "go");
			};
			const next = course.legs[leg + 1];
			if (!won && cfg.lots) return [
				{
					id: "anew",
					label: "引き直して挑む",
					act: go(leg)
				},
				{
					id: "retry",
					label: "同じ機体で挑む",
					act: rerun
				},
				...scenes,
				saved,
				home
			];
			return [
				!won ? {
					id: "retry",
					label: "もう一度挑む",
					act: go(leg)
				} : next ? {
					id: "next",
					label: "次の戦いへ",
					value: () => `第${leg + 2}戦　${next.foes.map((m) => MACHINES[m].kana).join("・")}`,
					act: go(leg + 1)
				} : {
					id: "end",
					label: "コースを終える",
					act: () => app.leave("courses")
				},
				refit,
				...scenes,
				saved,
				home
			];
		}
		if (watching) return [
			{
				id: "again",
				label: "もう一度見る",
				act: () => app.play(cfg)
			},
			...scenes,
			{
				id: "list",
				label: "リプレイの一覧へ",
				act: () => app.leave("replays")
			},
			home
		];
		const again = {
			id: "again",
			label: "同じ組で再戦",
			act: rerun
		};
		return [
			...cfg.lots ? [{
				id: "anew",
				label: "引き直して再戦",
				act: () => app.leave("setup", "go")
			}, again] : [again, refit],
			...scenes,
			saved,
			home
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
			panel: aside ? () => ({
				kind: "why",
				html: fallsHtml(ledger, world, falls, SQUADS)
			}) : why(views[0]),
			...cfg.live ? {
				back: () => app.leave("room"),
				backLabel: "部屋へ",
				live: cfg.live.state
			} : {
				live: () => `${app.encore}`,
				back: () => app.leave(watching ? "replays" : "setup"),
				backLabel: watching ? "一覧へ" : "編成へ"
			}
		})
	};
}
// src/app/showroom.ts
var SPOTS = {
	saltpan: {
		x: 24,
		z: 48,
		yaw: .5
	},
	drydock: {
		x: -20,
		z: -90,
		yaw: 1.77
	},
	whalefall: {
		x: 20,
		z: 100,
		yaw: -.92
	}
};
var SIDE = .62;
var SLIM = .3;
var LEFT_ARMED = /* @__PURE__ */ new Set([1]);
var FADE = 130;
var rest = (ms) => new Promise((r) => setTimeout(r, ms));
var discard = (m) => m ? release(m.actor.rig.mesh, () => true) : void 0;
var Showroom = class {
	renderer;
	save;
	fit;
	host;
	ready;
	camera = new PerspectiveCamera(24, 1, 1, 5e3);
	place = null;
	model = null;
	rehearsed = null;
	want;
	work = null;
	lit = false;
	closed = false;
	clock = 0;
	bank = 0;
	last = 0;
	turn = .5;
	key = "";
	vantage = {
		shift: .21,
		rise: 0,
		near: 62
	};
	edge = 0;
	constructor(renderer, save, fit, stage, host) {
		this.renderer = renderer;
		this.save = save;
		this.fit = fit;
		this.host = host;
		this.want = {
			stage,
			machine: null
		};
		host.classList.add("dim");
		this.ready = rest(0).then(() => this.move());
		this.work = this.settle();
	}
	get stage() {
		return this.place?.index ?? -1;
	}
	get machine() {
		return this.model?.machine ?? null;
	}
	stand(stage) {
		this.ask({ stage });
	}
	show(machine) {
		this.ask({ machine });
	}
	grade() {
		this.ask({});
	}
	ask(want) {
		Object.assign(this.want, want);
		this.work ??= this.settle();
	}
	async settle() {
		try {
			await this.ready;
			while (!this.closed) {
				const { stage, machine } = this.want;
				if (stage !== this.stage) await this.move();
				else if (machine !== this.machine) await this.swap();
				else if (this.save.settings.quality !== this.place.quality) await this.tune();
				else break;
			}
		} finally {
			this.work = null;
		}
	}
	light(on) {
		this.lit = on;
		this.host.classList.toggle("dim", !on);
	}
	raise(index) {
		const { quality } = this.save.settings;
		const stage = STAGES[index];
		const spot = SPOTS[stage.id];
		const arena = createArena(this.renderer, stage, 2048);
		arena.tighten(spot.x, spot.z, 34);
		return {
			index,
			home: new Vector3(spot.x, groundAt(stage, spot.x, spot.z, 200), spot.z),
			spot,
			arena,
			effects: new Effects(arena, LOOKS[stage.id]),
			quality,
			pipe: createPipeline(this.renderer, arena.scene, this.camera, quality)
		};
	}
	async move() {
		if (this.place) {
			this.light(false);
			await rest(FADE);
		}
		const { stage, machine } = this.want;
		if (stage !== this.stage && !this.closed) {
			this.raze();
			const place = this.place = this.raise(stage);
			this.put(machine === null ? null : this.pose(machine));
			this.fill(innerWidth, innerHeight);
			await rehearse(this.renderer, place.arena.scene, [{
				target: null,
				pipe: place.pipe
			}]);
			this.drop();
			plumes(this.renderer);
		}
		this.light(true);
	}
	async swap() {
		const { machine } = this.want;
		const { arena: { scene }, pipe } = this.place;
		const next = machine === null ? null : this.pose(machine);
		if (next) {
			const { mesh } = next.actor.rig;
			scene.add(mesh);
			const work = pipe.prepare();
			scene.remove(mesh);
			await work;
		}
		if (this.want.machine === machine) this.put(next);
		else discard(next);
	}
	async tune() {
		const place = this.place;
		const { quality } = this.save.settings;
		const pipe = createPipeline(this.renderer, place.arena.scene, this.camera, quality);
		await prepare(place.arena.scene, [pipe]);
		place.pipe.dispose();
		Object.assign(place, {
			quality,
			pipe
		});
	}
	pose(machine) {
		const { index, spot: { x, z, yaw: front } } = this.place;
		const yaw = front + (LEFT_ARMED.has(machine) ? 1.12 : 0);
		const world = createWorld({
			stage: index,
			seed: 1,
			slots: [
				{
					machine,
					burst: 0
				},
				null,
				{
					machine: machine === 0 ? 1 : 0,
					burst: 0
				}
			],
			training: true
		});
		const [f, g] = world.fighters;
		Object.assign(f, {
			x,
			z,
			yaw,
			y: groundAt(world.stage, x, z, 200),
			grounded: 1,
			st: 0
		});
		Object.assign(g, {
			x: x + 160 * Math.sin(yaw),
			z: z + 160 * Math.cos(yaw)
		});
		const actor = new Actor(0, f);
		for (let i = 0; i < 40; i++) actor.motion.tick(world, f);
		return {
			machine,
			world,
			actor
		};
	}
	put(next) {
		const { arena: { scene }, effects } = this.place;
		if (this.model) {
			scene.remove(this.model.actor.rig.mesh);
			if (this.rehearsed) discard(this.model);
			else this.rehearsed = this.model;
		}
		if (next) scene.add(next.actor.rig.mesh);
		this.model = next;
		this.clock = 0;
		effects.clear();
	}
	drop() {
		discard(this.rehearsed);
		this.rehearsed = null;
	}
	raze() {
		if (!this.place) return;
		this.put(null);
		this.place.pipe.dispose();
		this.place.arena.dispose();
		this.place = null;
	}
	async close() {
		this.closed = true;
		await Promise.allSettled([this.work]);
	}
	dispose() {
		this.raze();
		this.drop();
		this.host.classList.remove("dim");
	}
	framing(w, h) {
		if (!this.edge) return this.vantage;
		const room = (w - this.edge) / h;
		return room < SLIM ? {
			shift: .1,
			rise: 0,
			near: 62
		} : {
			shift: this.edge / w / 2,
			rise: -.05,
			near: Math.min(this.vantage.far ?? 130, Math.max(62, 46 / room))
		};
	}
	fill(w, h) {
		const c = this.renderer.domElement;
		const most = Math.min(devicePixelRatio, 2);
		const scale = this.save.settings.scale || this.fit.scale(w * h * most * most);
		const ratio = most * scale;
		this.place.pipe.scale = scale;
		if (c.width === Math.floor(w * ratio) && c.height === Math.floor(h * ratio)) return;
		this.renderer.setPixelRatio(ratio);
		this.renderer.setSize(w, h, false);
		c.style.cssText = `left:0;width:${w}px;height:${h}px`;
	}
	frame(now) {
		if (!this.lit || !this.place) return;
		const w = innerWidth;
		const h = innerHeight;
		this.fill(w, h);
		const { shift, rise, near } = this.framing(w, h);
		const key = `${w}x${h}x${shift}x${rise}`;
		if (key !== this.key) {
			this.key = key;
			this.camera.aspect = w / h;
			this.camera.setViewOffset(w, h, -w * shift, h * rise, w, h);
			this.camera.updateProjectionMatrix();
		}
		const { index, home, spot, effects, pipe } = this.place;
		const { model } = this;
		const gap = Math.min(80, this.last ? now - this.last : 16);
		this.last = now;
		this.bank += gap;
		while (this.bank >= 1e3 / 60) {
			this.bank -= 1e3 / 60;
			this.turn += .0011;
			if (!model) continue;
			const { world, actor } = model;
			this.clock++;
			const pad = this.clock % 420 === 170 ? packPad({
				x: 0,
				y: 0,
				btn: BTN.shot
			}) : NEUTRAL;
			stepWorld(world, [
				pad,
				NEUTRAL,
				NEUTRAL,
				NEUTRAL
			]);
			actor.tick(world, world.fighters[0]);
			effects.tick(world, [actor]);
		}
		const alpha = this.bank / (1e3 / 60);
		const f = model?.world.fighters[0];
		if (f) model.actor.place(model.world, f, alpha);
		const { x, y, z } = f ?? home;
		const a = spot.yaw + SIDE + Math.sin(this.turn) * .42;
		const at = new Vector3(x + Math.sin(a) * near, 0, z + Math.cos(a) * near);
		at.y = Math.max(y + 7.2, surfaceAt(STAGES[index], at.x, at.z) + 3);
		this.camera.position.copy(at);
		this.camera.lookAt(new Vector3(x, y + 9.4, z));
		this.camera.updateMatrixWorld(true);
		if (model) effects.frame(model.world, [model.actor], alpha, this.camera.position);
		pipe.hurt.value = 0;
		pipe.render();
	}
};
// src/app/stopwatch.ts
var GPUTimer = GPUTimer$1;
var Stopwatch = class {
	able;
	busy = false;
	timer;
	constructor(renderer) {
		this.able = renderer.backend.hasTimestamp;
		this.timer = new GPUTimer(renderer);
	}
	time(run, tell) {
		if (this.busy || !this.able) return run();
		this.busy = true;
		this.timer.begin();
		try {
			run();
		} finally {
			this.timer.end().then((v) => {
				this.busy = false;
				if (v && v.delta > 0) tell(v.delta);
			}, () => this.able = false);
		}
	}
};
// src/app/wakelock.ts
var RETRY_AFTER_MS = 5e3;
var NOBODY_THERE_AFTER_MS = 18e5;
var ScreenWakeLock = class {
	lock = null;
	requestedAt = Number.NEGATIVE_INFINITY;
	touchedAt = 0;
	touch(now) {
		this.touchedAt = now;
	}
	nobodyIsThere(now) {
		return now - this.touchedAt > NOBODY_THERE_AFTER_MS;
	}
	hold(wanted, now) {
		if (!wanted || this.nobodyIsThere(now)) {
			this.lock?.release();
			this.lock = null;
		} else if (this.lock?.released !== false && now - this.requestedAt > RETRY_AFTER_MS) {
			this.requestedAt = now;
			navigator.wakeLock?.request("screen").then((lock) => this.lock = lock, () => void 0);
		}
	}
};
// src/app/shell.ts
var POSE = {
	title: {
		shift: .31,
		near: 66,
		rise: 0
	},
	home: {
		shift: .21,
		near: 62,
		rise: 0
	},
	setup: {
		shift: .04,
		near: 68,
		rise: .085
	},
	room: {
		shift: .1,
		near: 74,
		rise: .085
	},
	dossier: {
		shift: .21,
		near: 62,
		rise: 0,
		far: 88
	}
};
var SAID = {
	join: ["invite", "が部屋に入った"],
	back: ["link", "が戻った"],
	lost: ["cut", "の接続が切れた"],
	left: ["exit", "が部屋を出た"]
};
var REST = 400;
var SETTLE = 220;
var LATE = 300;
var GUARD = 600;
var BASE = "base";
var HELD = "held";
var HASTE = 10;
var JOT = 1e4;
var SHOWN = 900;
var NEXT = 12e3;
var Shell = class {
	renderer;
	stage;
	opening;
	save;
	logbook;
	form;
	lots;
	devices;
	sound = new Sound();
	menu;
	desk = desk;
	sheet;
	fits;
	fit = null;
	stopwatch;
	drawn = 0;
	match = null;
	blocked = false;
	silent = false;
	emulated;
	party = null;
	autopilot = null;
	signals;
	booth;
	room = null;
	probe = null;
	loading = false;
	lobby = [];
	report = null;
	foundry;
	wakeLock = new ScreenWakeLock();
	veil = document.createElement("div");
	note = document.createElement("p");
	now = 0;
	dirty = 0;
	hush = 0;
	jotted = 0;
	marked = 0;
	due = 0;
	stay = false;
	hasty = false;
	begun = false;
	quick = false;
	warming = false;
	scene;
	moving = 0;
	calling = 0;
	wanted = -1;
	canvas;
	q;
	constructor(renderer, stage, ui, opening) {
		this.renderer = renderer;
		this.stage = stage;
		this.opening = opening;
		const { save } = opening;
		this.q = opening.q;
		this.save = save;
		this.form = opening.form;
		this.lots = opening.lots;
		this.foundry = opening.foundry;
		this.scene = opening.scene;
		this.logbook = new Logbook(save.replays);
		this.fits = {
			battle: new Fit(save.fits.battle),
			room: new Fit(save.fits.room)
		};
		this.canvas = renderer.getCanvasTarget();
		this.emulated = isEmulated(renderer);
		this.stopwatch = new Stopwatch(renderer);
		for (const f of Object.values(this.fits)) f.blind = !this.stopwatch.able;
		this.devices = new Devices(save.bindings);
		this.devices.touch = () => {
			this.sound.start();
			this.wakeLock.touch(this.now);
		};
		this.devices.paste = (text) => this.menu.paste(text);
		this.menu = new Menu((k) => this.blip(k));
		const page = document.createElement("div");
		this.veil.className = "load";
		this.note.className = "note";
		ui.replaceChildren(page);
		ui.append(this.note);
		this.sheet = new Sheet(page, this.menu, () => this.devices.prompt());
		ui.after(this.veil);
		this.signals = new Signals(ui);
		this.booth = new Booth(ui);
		this.veil.remove();
		this.note.hidden = true;
		this.quick = this.q.has("short");
		this.volume();
		this.listen();
		this.flush();
	}
	listen() {
		document.addEventListener("visibilitychange", () => {
			if (!document.hidden) return;
			this.probe?.skip();
			this.flush();
			this.jot();
			if (this.playing && !this.match?.cfg.live) this.halt();
		});
		addEventListener("blur", () => this.playing && !this.match?.cfg.live && this.halt());
		addEventListener("pagehide", () => {
			this.flush();
			if (this.party?.isAlone) rememberBeingAlone();
		});
		addEventListener("beforeunload", (e) => {
			const m = this.match;
			if (!this.stay) this.jot();
			if (!m || m.ended || m.aside || m.cfg.mode !== "battle" && m.cfg.mode !== "course" || this.stay) return;
			e.preventDefault();
			if (m.cfg.live) e.stopImmediatePropagation();
		});
		addEventListener("hashchange", () => this.invited());
		document.addEventListener("fullscreenchange", () => {
			if (!this.desk.full && this.playing && !this.match?.cfg.live) this.halt();
		});
		let spent = false;
		addEventListener("pointerdown", () => {
			spent = this.devices.waiting !== null;
			this.devices.refuse("cancel");
		}, true);
		for (const type of ["click", "contextmenu"]) addEventListener(type, (e) => {
			if (!spent) return;
			e.preventDefault();
			e.stopImmediatePropagation();
		}, true);
		if (history.state !== HELD) history.replaceState(BASE, "");
		addEventListener("popstate", ({ state }) => {
			if (state === HELD) return;
			if (state !== BASE) return history.replaceState(BASE, "");
			if (!this.begun || this.menu.page === "title") return history.back();
			history.pushState(HELD, "");
			if (this.devices.waiting) this.devices.refuse("cancel");
			else if (this.menu.spec) this.menu.back();
			else if (this.probe) this.abandon();
			else this.halt();
		});
		watch(this.save, () => {
			this.devices.bindings = this.save.bindings;
			this.volume();
			this.menu.refresh();
		});
	}
	get playing() {
		return !!this.match && !this.menu.spec && !this.probe && !this.match.aside;
	}
	get mode() {
		return this.match?.cfg.mode ?? "menu";
	}
	blip(tone) {
		this.sound.blip(tone);
	}
	volume() {
		const s = this.save.settings;
		this.sound.volume = {
			sfx: s.sfx,
			music: s.music
		};
		this.sound.apply();
		this.sound.music.choice = s.tune;
		this.devices.force = s.rumble;
		for (const v of this.match?.view.viewers ?? []) v.follow.shake = s.shake;
	}
	sample() {
		this.sound.music.sample();
	}
	regrade() {
		for (const fit of Object.values(this.fits)) fit.forget();
		this.room?.grade();
		this.match?.view.grade(this.save.settings.quality);
	}
	get encore() {
		return this.due ? Math.max(1, Math.ceil((this.due - this.now) / 1e3)) : 0;
	}
	keep() {
		this.save.last = { ...this.form };
		this.dirty = this.now || 1;
	}
	flush() {
		this.dirty = 0;
		this.save.fits = {
			battle: this.fits.battle.kept,
			room: this.fits.room.kept
		};
		if (!this.stay) this.blocked = store(this.save) === "blocked";
	}
	wipe() {
		this.stay = true;
		wipe();
		this.logbook.burn().finally(() => location.reload());
	}
	jot(last = false) {
		const { match } = this;
		this.jotted = this.now;
		const entry = match && (last || !match.ended) ? match.entry : null;
		if (entry) this.logbook.write(entry);
	}
	seed() {
		return this.q.has("seed") ? Number(this.q.get("seed")) : Math.random() * 1e9 | 0;
	}
	pose(at) {
		this.sound.music.settle();
		if (this.room) this.room.vantage = POSE[at];
	}
	get own() {
		return this.opening.own;
	}
	show(machine) {
		this.wanted = machine;
		if (!this.room) return;
		clearTimeout(this.calling);
		if (machine === -1) return this.room.show(null);
		if (this.foundry.has(machine)) return this.room.show(machine);
		this.calling = window.setTimeout(() => {
			const show = (who) => () => {
				if (this.wanted === machine) this.room?.show(who);
			};
			const late = setTimeout(show(null), LATE);
			this.foundry.make(machine).then(show(machine), (e) => {
				console.warn(e);
				this.menu.say("機体を読み込めなかった");
			}).finally(() => clearTimeout(late));
		}, SETTLE);
	}
	stand(stage) {
		if (stage < 0 || !this.room) return;
		this.scene = stage;
		clearTimeout(this.moving);
		if (stage === this.room.stage) return this.room.stand(stage);
		this.moving = window.setTimeout(() => void this.move(stage), SETTLE);
	}
	async move(stage) {
		await quarry(STAGES[stage]);
		if (this.scene === stage) this.room?.stand(stage);
	}
	async forge(list, label, stage, fine, last) {
		this.loading = true;
		const ground = quarry(STAGES[stage]);
		this.veil.innerHTML = `<b class="draft">${label}</b><i></i>`;
		this.stage.after(this.veil);
		const bar = this.veil.querySelector("i");
		let done = 0;
		const step = () => bar.style.setProperty("--v", `${(done++ + .4) / (list.length * (fine ? 2 : 1) + 2.4) * 100}%`);
		step();
		await Promise.all([ground.then(step), ...list.map((i) => this.foundry.make(i).then(step))]);
		if (fine) await Promise.all(list.map((i) => this.foundry.sharpen(i).then(step)));
		const paint = () => new Promise((r) => setTimeout(r, 20));
		await paint();
		const made = await last();
		step();
		await paint();
		return made;
	}
	unveil() {
		this.veil.remove();
		this.loading = false;
	}
	async open() {
		const kind = this.q.get("auto");
		const lastTicket = kind ? null : ticketOfThisTab();
		const ticket = lastTicket?.code === codeFromHash(location.hash) ? lastTicket : null;
		if (ticket) this.reconnect(ticket);
		await this.forge([this.own], "ORVELKA", this.scene, false, () => this.enter().ready);
		this.unveil();
		if (kind) {
			this.menu.put([home(this), setup(this, kind)]);
			this.play(sortie(kind, this.lots.cast(kind, this.form), {
				seed: this.seed(),
				cpu: this.q.has("cpu"),
				...kind === "course" ? { course: {
					id: "shoal",
					leg: 0
				} } : {}
			}));
		} else if (ticket) {
			this.begun = true;
			if (!history.state) history.pushState(HELD, "");
			this.menu.put([
				home(this),
				online(this, ticket.code),
				room(this)
			]);
			this.warm();
		} else this.menu.put([title(this)]);
	}
	get lastRoom() {
		return ticketOfLastTab()?.code ?? "";
	}
	returnRoom() {
		this.reconnect(ticketOfLastTab());
		this.menu.open(room(this));
	}
	invited() {
		const code = codeFromHash(location.hash);
		if (this.party) {
			if (code === this.party.code) return;
			this.mark(this.party.code);
			this.menu.say("いまの部屋を出ると、招待された部屋に入れる");
		} else if (code && this.begun && !this.match && !this.loading && !this.probe) this.menu.put([home(this), online(this, code)]);
	}
	mark(code) {
		const page = location.href.split("#")[0];
		history.replaceState(history.state, "", code ? inviteLink(code, page) : page);
	}
	enterRoom(code, founder) {
		this.connect(code, founder, founder ? 0 : Number.POSITIVE_INFINITY);
		this.menu.open(room(this));
	}
	reconnect({ code, founder, wasAlone }) {
		this.connect(code, founder, wasAlone ? 0 : founder ? 4e3 : 8e3);
	}
	connect(code, founder, openAfterMs) {
		const { name, hands, delay } = this.save.online;
		this.party?.close();
		const party = new Party({
			code,
			founder,
			openAfterMs,
			name,
			inputDelay: delay,
			rev: ROOM_REV,
			hands: handsOf(this, hands),
			connect: async (at, first) => {
				const [connection, old] = await Promise.all([Mesh.enter(at, first), openAfterMs ? false : isOutdated()]);
				if (!old || this.party !== party) return connection;
				this.desk.reload();
				return new Promise(() => void 0);
			},
			moveToVersion: (rev) => openVersion(rev, code),
			now: () => performance.now(),
			wallClock: () => Date.now(),
			random: Math.random
		});
		this.party = party;
		this.mark(code);
	}
	leaveRoom() {
		this.party?.close();
		this.party = null;
		discardTicket();
		this.mark("");
		if (this.match) this.leave("online");
		else this.menu.to("online");
	}
	board(p, plan) {
		const { devices } = this;
		const autopilot = new Autopilot(plan.cpuLevels, {
			now: () => performance.now(),
			hidden: () => document.hidden,
			focused: () => document.hasFocus(),
			inMenu: () => devices.away
		});
		this.autopilot = autopilot;
		devices.refuse("cancel");
		this.signals.clear();
		this.blip("ready");
		this.play(onlineMatch(this, p, plan, (slot, own) => autopilot.read(slot, devices.read(own))));
	}
	crew(p, now) {
		for (const n of p.tick()) this.hail(n, now);
		if (this.loading) return;
		if (p.boutToEnter) {
			const { resultOverturned } = p;
			this.board(p, p.boutToEnter);
			if (resultOverturned) this.signals.tell("link", "つながり直した", now);
			return;
		}
		matchHands(this);
		const hasty = !p.isReady && p.secondsUntilReady <= HASTE && p.hands.some((_, hand) => p.seatOf(hand) >= 0);
		if (hasty && !this.hasty) this.blip("ready");
		this.hasty = hasty;
		const m = this.match;
		const live = m?.cfg.live && !m.ended ? m : null;
		const { calledOff } = p;
		if (live && calledOff) {
			this.leave("room");
			return this.menu.say(calledOff === "missed" ? "切れているあいだに、試合が終わった" : "試合を切り上げた", calledOff === "stopped");
		}
		const late = live?.cfg.live.playback.bout ? [] : p.stillLoading;
		if (live) for (const h of live.huds) h.names = p.names(live.cfg.live.playback.plan, true);
		if (live && !this.menu.spec) this.signals.render(live.view.staging.hud ? p.signals() : [], now, late.length ? ["clock", `${late.join("、")} を待っている`] : p.isCutOff ? ["cut", "回線が切れている。つなぎ直している"] : null);
		else this.signals.clear();
	}
	hail({ what, name }, now) {
		const [sign, text] = SAID[what];
		this.blip(what === "join" || what === "back" ? "join" : "lost");
		this.signals.tell(sign, `${name} ${text}`, now);
	}
	clear() {
		this.sound.quiet();
		this.renderer.setCanvasTarget(this.canvas);
		this.stage.replaceChildren(this.renderer.domElement);
	}
	enter() {
		const { match } = this;
		this.jot();
		if (match) this.scene = match.cfg.setup.stage;
		this.match = null;
		this.clear();
		const room = this.room ??= new Showroom(this.renderer, this.save, this.fits.room, this.scene, this.stage);
		room.ready.finally(() => match?.dispose());
		this.show(this.own);
		this.sound.music.play("menu");
		return room;
	}
	start() {
		this.begun = true;
		if (history.state !== HELD) history.pushState(HELD, "");
		this.sound.blip("go");
		const code = codeFromHash(location.hash);
		this.menu.put(code ? [home(this), online(this, code)] : [home(this)]);
		if (!code) this.menu.to("home", firstRow(this));
		this.devices.hush();
		this.warm();
	}
	warm() {
		if (this.warming) return;
		this.warming = true;
		const soon = () => crew([
			...this.lots.drawn,
			this.form.me,
			this.form.mate,
			this.form.foeA,
			this.form.foeB
		].filter((i) => i !== -1));
		setTimeout(() => this.watchOver(this.foundry.warm(() => !this.match && !this.loading, soon)), 900);
	}
	watchOver(work) {
		work.catch((e) => {
			console.error(e);
			fatal("トマッタ", ["試合を用意できなかった"], e instanceof Error ? e.stack ?? e.message : String(e));
		});
	}
	play(cfg) {
		if (this.loading) return;
		if (!this.due || this.now < this.due) this.booth.wake();
		this.due = 0;
		const frames = this.menu.take();
		if (cfg.clip) this.report ??= frames;
		else {
			this.report = null;
			if (this.room) this.lobby = frames;
		}
		this.watchOver(this.begin(cfg));
	}
	async launch(cfg, label) {
		const { room, match } = this;
		this.jot();
		const next = await this.forge(crew(cfg.setup.slots.flatMap((s) => s ? [s.machine] : [])), label, cfg.setup.stage, true, async () => {
			await room?.close();
			this.clear();
			const made = new Match(this.renderer, cfg, this.devices, this.sound, this.save, this.fits.battle, this.stage);
			await made.rehearse();
			return made;
		});
		this.room = null;
		this.match = next;
		room?.dispose();
		match?.dispose();
		this.unveil();
		this.devices.hush();
		return next;
	}
	async begin(cfg) {
		this.flush();
		const mood = cfg.mode === "training" ? "menu" : `battle${cfg.setup.stage}`;
		this.sound.music.prepare(mood);
		const m = await this.launch(cfg, cfg.clip ? "リプレイ" : "シュツゲキ");
		this.sound.music.play(mood);
		this.sound.blip("go");
		if (cfg.clip) m.speed = .5;
		if (this.playing && !cfg.live && !document.hasFocus()) this.halt();
	}
	again() {
		if (this.match) this.play({
			...this.match.cfg,
			brief: true
		});
	}
	resume() {
		if (!this.match) return;
		this.sound.music.settle();
		this.match.paused = false;
		this.menu.take();
		this.devices.hush();
	}
	leave(page, at = "") {
		if (this.loading) return;
		this.due = 0;
		const k = this.lobby.findIndex((f) => f.page.id === page);
		const frames = k >= 0 ? this.lobby.slice(0, k + 1) : [{
			page: home(this),
			at: page
		}];
		if (at) frames.at(-1).at = at;
		this.party?.leaveBout();
		this.report = null;
		this.probe = null;
		this.note.hidden = true;
		this.enter();
		this.menu.put(frames);
		this.devices.hush();
	}
	measure() {
		if (this.loading) return;
		const frames = this.menu.take();
		if (this.room) this.lobby = frames;
		this.watchOver(this.gauge());
	}
	async gauge() {
		await this.launch({
			setup: {
				stage: 0,
				seed: 7,
				slots: [
					{
						machine: 0,
						burst: 0
					},
					{
						machine: 1,
						burst: 1
					},
					{
						machine: 2,
						burst: 1
					},
					{
						machine: 3,
						burst: 2
					}
				]
			},
			humans: [{
				slot: 0,
				devices: []
			}],
			levels: [
				3,
				3,
				3,
				3
			],
			mode: "bench"
		}, "ケイソク");
		this.probe = new Bench(this.renderer, this.stopwatch, this.quick ? 6 : 2400);
		this.note.hidden = false;
	}
	halt(why = "") {
		const m = this.match;
		if (!m || m.ended || this.menu.spec || this.loading || this.probe) return;
		m.paused = !m.cfg.live;
		if (m.paused) this.sound.quiet();
		this.devices.hush();
		if (m.cfg.clip) return this.recall();
		this.menu.put([{
			page: pause(this, m, why),
			at: m.training?.recording ? "record" : ""
		}]);
	}
	recall() {
		this.sound.quiet();
		this.menu.put(this.report ?? [home(this)]);
		this.report = null;
		this.menu.mute(this.now + GUARD);
		this.devices.hush();
	}
	finish(m) {
		const { cfg } = m;
		const r = m.ended;
		this.jot(true);
		if (cfg.clip) return this.recall();
		let page;
		if (cfg.drill) {
			this.save.lessons[cfg.drill] = 1;
			page = drilled(this, cfg.drill);
		} else {
			if (!m.aside) this.save.replays = trim([r.replay, ...this.save.replays]);
			page = result(this, {
				cfg,
				ended: r,
				seats: m.huds.map((h) => h.slot),
				...m.account
			});
		}
		this.keep();
		this.sound.quiet();
		this.devices.refuse("cancel");
		if (cfg.kind === "watch" && !this.wakeLock.nobodyIsThere(this.now)) this.due = this.now + NEXT;
		this.menu.put([page]);
		if (cfg.live && this.autopilot?.wasNeverSteered) {
			this.party?.sitOutAfterBout();
			this.menu.say("操作がなかったので、席を空けた");
		}
		this.menu.mute(this.now + GUARD);
		this.devices.hush();
	}
	get scale() {
		return this.save.settings.scale || (this.match ? this.fits.battle : this.fits.room).at;
	}
	pace(gap, work, mute) {
		const { match, menu, room, fits } = this;
		const fit = mute || this.loading || this.probe || this.save.settings.scale ? null : !match ? room && fits.room : menu.spec ? null : fits.battle;
		if (fit !== this.fit) {
			this.fit = fit;
			fit?.rest();
		} else if (fit?.feed(gap, work)) this.keep();
	}
	tick(now, mute = false) {
		const from = performance.now();
		const { fit } = this;
		if (fit?.timed && !mute) this.stopwatch.time(() => this.turn(now, mute), (ms) => fit.paint(ms));
		else this.turn(now, mute);
		this.pace(now - this.drawn, performance.now() - from, mute);
		this.drawn = now;
		if (this.party) this.crew(this.party, now);
		this.wakeLock.hold(!!this.party || this.due > 0 || !!this.match && !this.menu.spec, now);
		const title = `${this.party?.tabTitle ?? ""} ORVELKA`.trim();
		if (document.title !== title) document.title = title;
	}
	turn(now, mute) {
		const { devices, menu, sound } = this;
		if (this.dirty && now - this.dirty > REST) this.flush();
		this.now = now;
		devices.poll(now);
		if (sound.state !== "suspended") this.hush = now;
		this.silent = now - this.hush > 1200;
		if (devices.cues.length) this.sheet.byKeys();
		devices.away = !!menu.spec;
		if (this.loading) return devices.settle();
		if (this.probe) this.measuring(this.probe, now);
		else if (menu.spec) this.browse(now, mute);
		else if (this.match) this.fight(this.match, now, mute);
		const m = this.match;
		if (!m?.aside || menu.spec || this.loading) this.booth.close();
		document.documentElement.classList.toggle("playing", !menu.spec && !!m && !this.booth.open);
		this.stage.classList.toggle("bare", !!menu.spec && !!m && !(m.cfg.live && !m.ended) && !menu.row?.hud);
		devices.writing = !!menu.typing && !!menu.row?.entry?.free;
		devices.sink = menu.typing && !devices.writing ? (letter) => menu.type(letter) : null;
		this.sheet.render();
	}
	browse(now, mute) {
		const { devices, menu } = this;
		if (this.due && (devices.cues.length || devices.struck || menu.at)) this.due = 0;
		else if (this.due && now >= this.due) return menu.row.act();
		const beat = this.lots.tick(now);
		if (beat) this.blip(beat === "land" ? "ok" : "move");
		if (menu.page !== "title") menu.feed(devices.cues, now);
		else if (devices.struck) this.start();
		devices.settle();
		if (this.loading) return;
		const m = this.match;
		if (m?.cfg.live && !m.ended) {
			m.frame(now, mute);
			if (m.ended) this.finish(m);
		} else if (m) m.idle(now, mute);
		else if (this.room && !mute) {
			this.room.edge = this.sheet.edge;
			this.room.frame(now);
		}
	}
	abandon() {
		this.sound.blip("back");
		this.leave("home", "bench");
	}
	measuring(b, now) {
		if (this.devices.cues.some((c) => c.go === "back")) return this.abandon();
		const done = b.tick(this.match, now);
		const text = `1440p　${Math.floor(b.progress * 100)}%　${this.devices.prompt().back} やめる`;
		if (this.note.textContent !== text) this.note.innerHTML = `<span>${text}</span>`;
		if (!done) return;
		const r = b.report();
		window.orvelkaBench = r;
		this.probe = null;
		this.note.hidden = true;
		this.menu.put([measured(this, r)]);
	}
	fight(m, now, mute) {
		const { devices } = this;
		const lost = devices.lost.find((id) => m.cfg.humans.some((h) => h.devices.includes(id) && (h.devices.length === 1 || devices.lastKind === "pad")));
		if (lost) return this.halt(`${DEVICE_NAME[lost]}の接続が切れた`);
		if (devices.hit("pause")) return this.halt();
		for (const h of m.huds) h.hint = m.cfg.live && !m.aside && this.autopilot?.isFlying ? "CPU が操縦している" : "";
		if (m.aside) this.attend(m, now);
		else {
			if (m.cfg.mode === "training") this.training(m);
			this.marking(m, now);
		}
		if (now - this.jotted > JOT) this.jot();
		const warp = m.cfg.live ? 0 : Number(this.q.get("warp") ?? 0);
		for (let i = 0; i < warp && !m.ended; i++) m.step(false);
		m.frame(now, mute);
		if (m.ended) this.finish(m);
	}
	marking(m, now) {
		if (this.devices.marked) {
			m.mark();
			this.sound.blip("count");
			this.marked = now + SHOWN;
		}
		if (now < this.marked) for (const h of m.huds) h.hint = "印を付けた";
	}
	training(m) {
		const { devices } = this;
		const key = keyOf(this);
		if (devices.hit("order") || devices.tapped("KeyT")) m.resetTraining();
		if (m.training && devices.tapped("KeyR")) m.training.toggleRecord();
		const keys = devices.lastKind === "keys";
		m.huds[0].hint = m.drill ? `${key("order")} 位置を戻す   ${key("pause")} メニュー` : m.training?.recording ? `${keys ? "R" : key("pause")} 記録を終える` : `${key("pause")} メニュー   ${key("order")} 位置を戻す${keys ? "   R 記録する" : ""}`;
	}
	attend(m, now) {
		const { devices } = this;
		const { live, clip } = m.cfg;
		const p = devices.prompt();
		const hold = () => void (m.paused = !m.paused);
		const pace = (d, round = false) => {
			const n = SPEEDS.length;
			const to = SPEEDS.indexOf(m.speed) + d;
			m.speed = SPEEDS[round ? (to + n) % n : Math.max(0, Math.min(n - 1, to))];
		};
		for (const { go, again } of devices.cues) {
			const d = go === "right" || go === "down" ? 1 : -1;
			const across = go === "left" || go === "right";
			if (across && m.paused && d > 0) m.step(true);
			else if (again) continue;
			else if (go === "up" || go === "down" || live && across) m.look(d);
			else if (across && !m.paused) pace(d);
			else if (go === "ok" && !live) hold();
		}
		if (devices.hit("search")) m.look(1);
		const view = {
			id: "view",
			key: p.move,
			text: "視点",
			value: m.auto ? "おまかせ" : MACHINES[m.world.fighters.find((f) => f.slot === m.huds[0].slot).machine].kana,
			act: () => m.look(1)
		};
		const menu = {
			id: "menu",
			key: keyOf(this)("pause"),
			text: clip ? "結果へ戻る" : "メニュー",
			act: () => this.halt()
		};
		const tempo = m.paused ? {
			id: "step",
			key: "→",
			text: "1コマ進める",
			act: () => m.step(true)
		} : {
			id: "speed",
			key: p.side,
			text: "速さ",
			value: `×${m.speed}`,
			act: () => pace(1, true)
		};
		this.booth.show(live ? [view, menu] : [
			view,
			tempo,
			{
				id: "hold",
				key: p.ok,
				text: m.paused ? "再開" : "止める",
				act: hold
			},
			menu
		], now, devices.cues.length > 0 || devices.struck || m.paused);
	}
};
// src/app/main.ts
hideVersionInAddress();
var q = new URLSearchParams(location.search);
var manual = q.has("manual");
var filming = q.has("film");
var GIVE_UP = 40;
async function boot() {
	const opening = new Opening(q);
	const [made] = await Promise.allSettled([createRenderer(false, q.has("gl")), loadTypeface()]);
	try {
		if (made.status === "rejected") throw made.reason;
		const renderer = made.value;
		renderer.domElement.className = "world";
		renderer.onDeviceLost = (info) => {
			if (info.reason !== "destroyed") fatal("ビョウガ テイシ", ["GPU との接続が切れた"], String(info.message ?? ""));
		};
		return new Shell(renderer, document.querySelector("#stage"), document.querySelector("#ui"), opening);
	} catch (e) {
		console.warn(e);
		fatal("エガケナイ", ["新しい Chrome、Edge、Firefox、Safari で開く", "ブラウザの設定で、アクセラレーションを有効にする"], e instanceof Error ? e.message : String(e));
		return null;
	}
}
var opened = (shell) => shell.open().then(() => true, (e) => {
	console.warn(e);
	fatal("トドカナイ", ["機体を読み込めなかった"], e instanceof Error ? e.message : String(e));
	return false;
});
var handle = (shell, drive) => ({
	get match() {
		return shell.match;
	},
	get sheet() {
		return shell.menu.spec && shell.menu.page !== "title" ? shell.menu : null;
	},
	get mode() {
		return shell.mode;
	},
	shell,
	sound: shell.sound,
	save: shell.save,
	SYSTEM,
	drive,
	pilot: (slot, level, seed) => new Cpu(slot, level, seed)
});
if (filming) __vitePreload(() => import("./main-BHhEU-vR.js"), __vite__mapDeps([0,1,2]), import.meta.url);
var shell = filming ? null : await boot();
if (!filming) document.querySelector("#boot")?.remove();
if (shell) {
	const isOpen = opened(shell);
	let failed = 0;
	const prints = document.createElement("div");
	prints.className = "fps";
	const times = [];
	const speedometer = (now) => {
		if (!shell.save.settings.fps) return prints.remove();
		times.push(now);
		if (times.length > 61) times.shift();
		if (!prints.isConnected) document.body.append(prints);
		const ms = (now - times[0]) / Math.max(1, times.length - 1);
		if (Math.floor(now / 250) !== Math.floor((times.at(-2) ?? 0) / 250)) prints.textContent = `${(1e3 / ms).toFixed(0)} fps  ${ms.toFixed(1)} ms${shell.scale < 1 ? `  ${Math.round(shell.scale * 100)}%` : ""}`;
	};
	const turn = (now, mute = false) => {
		try {
			shell.tick(now, mute);
			failed = 0;
		} catch (e) {
			failed++;
			if (failed <= 3) console.error(e);
			if (failed === GIVE_UP) fatal("トマッタ", ["エラーが続いた"], e instanceof Error ? e.stack ?? e.message : String(e));
		}
		speedometer(now);
	};
	const loop = (now) => {
		if (failed < GIVE_UP) requestAnimationFrame(loop);
		turn(now);
	};
	const pulse = new BackgroundTicker(() => {
		if (keep()) turn(performance.now(), true);
	});
	const keep = () => pulse.running = document.hidden && shell.party !== null && failed < GIVE_UP;
	document.addEventListener("visibilitychange", keep);
	let fake = 0;
	const drive = (n, show = true) => {
		for (let i = 0; i < n; i++) {
			fake += 1e3 / 60;
			turn(fake, !show || i < n - 1);
		}
	};
	if (!manual) requestAnimationFrame(loop);
	if (await isOpen) {
		window.orvelka = handle(shell, drive);
		if (manual) drive(2);
	}
}
