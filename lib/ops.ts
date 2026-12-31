import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { networkInterfaces } from "node:os";
import { CHARS, COLORS, DEFAULT_CATEGORIES, EMOJIS, JURI_TITLES, STAMPS } from "./defaults";
import { sade } from "./dil";
import { CATEGORIES_EN, IDEAS_EN, JURI_TITLES_EN, PROMPTS_EN } from "./en-icerik";
import { ballots, canPlay, cardOf, findCat, hasCards, lineup, nominees, onPhone, waiting } from "./flow";
import { AMMO, DERECE, DON_YOL, HOLES, IDEAS, KINDS_G, PROMPTS, SECS, SOUNDS, VUR_PUAN, isDraw, roundsFor, vurAt, vurPlan, zSecs } from "./oyunlar";
import { INTROS, SLIDE_SOUNDS } from "./sahne";
import { SB_PUBLIC, SB_URL, store, useSupabase } from "./store";
import type { Anim, Category, Deck, Fx, Game, GameKind, LiveData, Player, Result, RoomState, Slide, SlideKind, Ticker, View } from "./types";

export class Oops extends Error { constructor(msg: string, public status = 400, public vars: string[] = []) { super(msg); } }

type PlayerRow = Player & { token: string };
type HostRow = { token: string; pin: string; uid?: string };
type Rows = Record<string, any>;

/** Yalnızca aylık sayı tutar: kim, ne oynadı yazılmaz. Sayaç takılırsa oyun durmaz. */
const say = (ne: "yayin" | "kisi" | "oyun" | "final") =>
  store().hit(`say:${ne}:${new Date().toISOString().slice(0, 7)}`, 315360000).then(() => {}, (e) => console.error("sayaç", e));
const id = (n = 8) => randomBytes(n).toString("hex");
const hash = (code: string, pin: string) => createHash("sha256").update(code + ":" + pin).digest("hex");
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const checkPin = (v: unknown) => {
  const p = str(v, 12);
  if (!/^\d{4,12}$/.test(p)) throw new Oops("Şifre en az 4 rakam olmalı.");
  return p;
};
const values = <T,>(rows: Rows, prefix: string): T[] =>
  Object.entries(rows).filter(([k]) => k.startsWith(prefix)).map(([, v]) => v as T);
/** "IŞIL ", "ışıl" ve "Isil" aynı kişi */
const nameKey = (name: string) =>
  name.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim() || Buffer.from(name).toString("hex");
const playersOf = (rows: Rows) => values<PlayerRow>(rows, "player:").sort((a, b) => a.joinedAt - b.joinedAt);
const ping = (code: string) => store().emit("room:" + code, { t: "sync" });

function newPlayer(players: Player[], name: string, o: Partial<PlayerRow>): PlayerRow {
  if (players.length >= 24) throw new Oops("Stüdyo doldu.");
  const used = new Set(players.map((p) => p.color));
  return {
    id: id(5), token: id(16), name, nick: "",
    avatar: undefined, char: CHARS.filter((c) => !players.some((x) => x.char === c)).sort(() => Math.random() - 0.5)[0] || CHARS[0], color: COLORS.find((c) => !used.has(c)) || COLORS[players.length % COLORS.length],
    joinedAt: Date.now(), slideCount: 0, hasGuess: false, deckAt: 0, ...o,
  };
}
export async function createRoom(body: any, uid?: string | null) {
  const pin = checkPin(body.pin);
  const lang = body.lang === "en" ? "en" : "tr";
  const title = str(body.title, 40) || (lang === "en" ? "The Holiday Special" : "Yılbaşı Özel");
  const abc = "ABCDEFGHJKLMNPRSTUVYZ";
  let code = "";
  do code = Array.from({ length: 6 }, () => abc[randomInt(abc.length)]).join("");
  while (await store().get(code, "room"));
  const room: RoomState = {
    code, title, lang, createdAt: Date.now(), rev: 1, phase: "lobby", categories: lang === "en" ? CATEGORIES_EN : DEFAULT_CATEGORIES,
    remote: [], presented: [], slide: 0, catIndex: 0, results: {},
  };
  const host: HostRow = { token: id(16), pin: hash(code, pin), ...(uid ? { uid } : {}) };
  await store().set(code, "host", host);
  await store().set(code, "room", room);
  if (uid) await store().set("u:" + uid, "room:" + code, { title, at: room.createdAt });
  await say("yayin");
  return { code, token: host.token };
}

function lanAddress(): string | null {
  if (useSupabase) return null;
  for (const list of Object.values(networkInterfaces()))
    for (const n of list || []) if (n.family === "IPv4" && !n.internal) return n.address;
  return null;
}

async function load(code: string, token: string | null) {
  const rows = await store().all(code);
  const room = rows.room as RoomState | undefined;
  if (!room) throw new Oops("Böyle bir yayın yok. Kodu kontrol et.", 404);
  const players = playersOf(rows);
  const isHost = Boolean(token && rows.host?.token === token);
  const me = token ? players.find((p) => p.token === token) : undefined;
  return { rows, room, players, isHost, me };
}

const answersFor = (rows: Rows, room: RoomState) => {
  const prefix = `guess:${room.presenterId}:`;
  return Object.entries(rows).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => ({ by: k.slice(prefix.length), a: v.a as number }));
};

/* ---------- Reklam arası ---------- */
/** Bu adımda oy mu veriliyor, yoksa bir şey mi hazırlanıyor? */
const isVoting = (g: Game) => g.step === "vote" || (g.step === "play" && g.kind === "kim");
const scoresOf = (rows: Rows) => {
  const total: Record<string, number> = {};
  for (const s of values<Record<string, number>>(rows, "score:")) for (const [p, n] of Object.entries(s)) total[p] = (total[p] || 0) + n;
  return total;
};
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Oyunun telefonlara giden hali: imzalar, kimin kimi çizdiği ve patlama anı gizli */
function gameView(g: Game, isHost: boolean): Game {
  const { about: _a, boomAt, chains, secret, spy, ...pub } = g;
  return {
    ...pub,
    ...(isHost ? { boomAt } : {}),
    ...(g.step === "reveal" ? { secret, spy } : {}),
    ...(chains ? { chains: chains.slice(0, g.show! + 1) } : {}),
    entries: g.step === "reveal" ? g.entries : g.entries?.map(({ by: _b, about: _c, real: _r, ...e }) => e),
  };
}

/** Zincirde c. halkanın r. turu kimde: herkes bir sağa kayar, kimse aynı zincire iki kez düşmez */
const zKey = (r: number, pid: string) => `mg:z:${r}:${pid}`;
const zAuthor = (g: Game, c: number, r: number) => g.order![(c + r) % g.order!.length];
/** Oyuncuya bu tur ne gösterilecek: zincirin son uygun halkası; kimse bir şey bırakmadıysa hazır fikir */
function zTask(rows: Rows, g: Game, pid: string, lang?: string) {
  const i = g.order!.indexOf(pid), n = g.order!.length;
  if (i < 0 || !g.round) return undefined;
  const c = (i - g.round + n) % n, want = isDraw(g.round) ? "text" : "img";
  let text = "";
  for (let r = g.round - 1; r >= 0; r--) {
    const e = rows[zKey(r, zAuthor(g, c, r))];
    if (e?.[want]) return { [want]: e[want] as string };
    text ||= e?.text || "";
  }
  const ideas = lang === "en" ? IDEAS_EN : IDEAS;
  return { text: text || ideas[(c + parseInt(g.id.slice(0, 4), 16)) % ideas.length] };
}

async function startGame(code: string, room: RoomState, players: Player[], kind: GameKind, custom: string) {
  if (!canPlay(room)) throw new Oops("Önce sahnedeki bölüm bitsin.", 409);
  if (onPhone(players).length < 3) throw new Oops("Oyun için en az 3 kişi lazım.");
  const back = room.phase === "game" ? room.game!.back : room.phase;
  const used = room.used || [];
  const all = (room.lang === "en" ? PROMPTS_EN : PROMPTS)[kind];
  const fresh = all.filter((p) => !used.includes(p));
  const pool = fresh.length ? fresh : all;
  const raw = custom || pool[randomInt(pool.length)];
  room.used = [...used.filter((u) => fresh.length || !all.includes(u)), raw].slice(-80);
  await store().del(code, ["mg:"]);
  room.phase = "game";
  room.game = { id: id(4), kind, step: "intro", back, prompt: raw.replaceAll("{ad}", players[randomInt(players.length)].name) };
  if (kind === "yalan" || kind === "casus") [room.game.prompt, room.game.secret] = raw.split("|");
}

async function advanceGame(code: string, room: RoomState, players: Player[], rows: Rows) {
  const g = room.game!;
  const s = store();
  const live = new Set(players.map((p) => p.id)), on = onPhone(players);
  const votes = players.map((p) => ({ by: p.id, t: rows["mg:vote:" + p.id]?.t as string | undefined })).filter((v) => v.t);
  const finish = async (points: Record<string, number>) => {
    g.step = "reveal"; g.endAt = undefined; g.boomAt = undefined;
    if (Object.keys(points).length) await s.set(code, "score:" + g.id, points);
  };
  if (g.kind === "zincir") {
    if (g.step === "intro") { g.step = "play"; g.order = shuffle(on).map((p) => p.id); g.rounds = roundsFor(on.length); g.round = 0; g.endAt = Date.now() + zSecs(0) * 1000; }
    else if (g.step === "play" && g.round! < g.rounds! - 1) { g.round!++; g.endAt = Date.now() + zSecs(g.round!) * 1000; }
    else if (g.step === "play") {
      const all = g.order!.map((_, c) => Array.from({ length: g.rounds! }, (_, r) => { const by = zAuthor(g, c, r), e = rows[zKey(r, by)]; return e && { id: `${c}-${r}`, by, text: e.text, img: e.img }; }).filter(Boolean) as NonNullable<Game["entries"]>);
      g.chains = all.filter((c) => c.length > 1); g.total = g.chains.length; g.show = 0;
      const did = new Set(all.flat().map((e) => e.by!));
      await finish(Object.fromEntries([...did].filter((p) => live.has(p)).map((p) => [p, 50])));
    } else if (g.show! < g.total! - 1) g.show!++;
    else { room.phase = g.back; room.game = undefined; }
    return true;
  }
  if (g.step === "intro") {
    g.step = "play";
    if (g.kind === "bomba") {
      g.boomAt = Date.now() + 20000 + randomInt(25000);
      await s.set(code, "mg:bomb", { holder: on[randomInt(on.length)].id, passes: 0 });
    } else g.endAt = Date.now() + SECS[g.kind] * 1000;
    if (g.kind === "casus") { g.order = shuffle(on).map((p) => p.id); g.spy = g.order[randomInt(on.length)]; }
    // Tek halka: herkes bir sonrakini çizer, kimse kendine düşmez
    if (g.kind === "ciz") { const o = shuffle(on); g.about = Object.fromEntries(o.map((p, i) => [p.id, o[(i + 1) % o.length].id])); }
  } else if (g.step === "play" && g.kind === "bomba") {
    const loser = rows["mg:bomb"]?.holder as string;
    g.winners = live.has(loser) ? [loser] : [];
    await finish(Object.fromEntries(on.filter((p) => p.id !== loser).map((p) => [p.id, 50])));
  } else if (g.step === "play" && g.kind === "casus") {
    g.step = "vote"; g.endAt = Date.now() + SECS.vote * 1000;
  } else if (g.step === "vote" && g.kind === "casus") {
    const counts: Record<string, number> = {};
    for (const v of votes) if (live.has(v.t!)) counts[v.t!] = (counts[v.t!] || 0) + 1;
    const most = top(counts), caught = most.length === 1 && most[0] === g.spy;
    g.counts = counts; g.winners = caught ? votes.filter((v) => v.t === g.spy).map((v) => v.by) : live.has(g.spy!) ? [g.spy!] : [];
    await finish(Object.fromEntries(g.winners.map((p) => [p, caught ? 100 : 200])));
  } else if (g.step === "play" && g.kind === "don") {
    // Önce bitirenler bitiş anına göre, sonra yolda kalanlar aldığı yola göre
    const run = on.map((p) => ({ id: p.id, ...(rows["mg:don:" + p.id] as { n: number; at?: number } | undefined) })).filter((x) => x.n).sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || b.n! - a.n!);
    g.counts = Object.fromEntries(run.slice(0, 3).map((x, i) => [x.id, DERECE[i]]));
    g.winners = run.slice(0, 1).map((x) => x.id);
    await finish(g.counts);
  } else if (g.step === "play" && g.kind === "vur") {
    const counts: Record<string, number> = {};
    for (const p of on) { const n = rows["mg:vur:" + p.id]?.n; if (n) counts[p.id] = n; }
    g.counts = counts; g.winners = top(counts);
    await finish(Object.fromEntries(Object.entries(counts).map(([p, n]) => [p, n * 10])));
  } else if (g.step === "play" && g.kind === "kim") {
    const counts: Record<string, number> = {};
    for (const v of votes) if (live.has(v.t!)) counts[v.t!] = (counts[v.t!] || 0) + 1;
    g.counts = counts; g.winners = top(counts);
    await finish(Object.fromEntries(votes.filter((v) => g.winners!.includes(v.t!)).map((v) => [v.by, 100])));
  } else if (g.step === "play") {
    const subs = players.filter((p) => rows["mg:sub:" + p.id]);
    g.entries = shuffle(subs).map((p) => ({ id: id(3), by: p.id, about: g.about?.[p.id], text: rows["mg:sub:" + p.id].text, img: rows["mg:sub:" + p.id].img }));
    if (g.kind === "yalan" && g.entries.length) g.entries = shuffle([...g.entries, { id: id(3), text: g.secret, real: true }]);
    // Oylanacak en az iki iş yoksa doğrudan göster
    if (g.entries.length < 2) { g.winners = g.entries.map((e) => e.by!); await finish({}); }
    else { g.step = "vote"; g.endAt = Date.now() + SECS.vote * 1000; }
  } else if (g.step === "vote") {
    for (const e of g.entries!) e.votes = votes.filter((v) => v.t === e.id && v.by !== e.by).length;
    const points: Record<string, number> = Object.fromEntries(g.entries!.filter((e) => e.votes && e.by).map((e) => [e.by!, e.votes! * (g.kind === "yalan" ? 50 : 100)]));
    if (g.kind === "yalan") { const real = g.entries!.find((e) => e.real)?.id; for (const v of votes) if (v.t === real) points[v.by] = (points[v.by] || 0) + 100; g.counts = points; }
    g.winners = top(points);
    g.entries!.sort((a, b) => b.votes! - a.votes!);
    await finish(points);
  } else { room.phase = g.back; room.game = undefined; }
  return true;
}

function liveData(rows: Rows, room: RoomState, players: Player[]): LiveData | undefined {
  if (!room.live || room.phase !== "present") return undefined;
  const got = players.map((p) => ({ id: p.id, r: rows[liveKey(room) + p.id] })).filter((x) => x.r);
  const words = new Map<string, { w: string; n: number }>();
  for (const w of got.flatMap((x) => (x.r.w || []) as string[])) {
    const k = sade(w);
    const old = words.get(k);
    if (old) old.n++; else words.set(k, { w, n: 1 });
  }
  return { tally: (room.live.options || []).map((_, i) => got.filter((x) => x.r.a === i).length), words: [...words.values()].slice(0, 40), by: got.map((x) => x.id) };
}

export async function getView(code: string, token: string | null): Promise<View> {
  const { rows, room, players, isHost, me } = await load(code, token);
  const cat = room.phase === "vote" ? ballots(room)[room.catIndex] : undefined;
  const notes = room.phase === "score" ? `note:${room.presenterId}:` : "";
  const prefix = cat ? `vote:${cat.id}:` : "";
  const guess = room.guess && { ...room.guess, answer: room.guess.open ? undefined : room.guess.answer };
  const taps: Record<string, number> = {};
  const g = room.phase === "game" ? room.game : undefined;
  const step = g && (g.kind === "zincir" ? `mg:z:${g.round ?? 0}:` : isVoting(g) ? "mg:vote:" : "mg:sub:");
  if (room.duel) for (const p of room.duel.ids) taps[p] = rows[`taps:${room.award?.id}:${p}`]?.n ?? 0;
  return {
    room: { ...room, guess, used: undefined, game: g && gameView(g, isHost) },
    players: players.map(({ token: _t, ...p }: PlayerRow) => p),
    tickers: values<Ticker>(rows, "ticker:").sort((a, b) => a.at - b.at).slice(-30),
    // Kimin oy verdiği görünür, kime verdiği asla
    voted: cat ? players.filter((p) => rows[prefix + p.id]).map((p) => p.id) : [],
    guessed: room.guess ? answersFor(rows, room).map((g) => g.by) : [],
    scored: notes ? players.filter((p) => rows[notes + p.id]).map((p) => p.id) : [],
    taps,
    live: liveData(rows, room, players),
    me: me ? { id: me.id, live: room.live && rows[liveKey(room) + me.id], vote: cat && rows[prefix + me.id]?.t, guess: rows[`guess:${room.presenterId}:${me.id}`]?.a, score: notes ? rows[notes + me.id] : undefined,
      ...(g && { sent: Boolean(rows[(g.kind === "zincir" ? step : "mg:sub:") + me.id]), task: g.kind === "zincir" && g.step === "play" ? zTask(rows, g, me.id, room.lang) : g.kind === "casus" && g.order?.includes(me.id) ? (g.spy === me.id ? { spy: true } : { text: g.secret }) : undefined, gvote: rows["mg:vote:" + me.id]?.t, own: g.entries?.find((e) => e.by === me.id)?.id, about: g.about?.[me.id] }) } : null,
    played: step ? players.filter((p) => rows[step + p.id]).map((p) => p.id) : [],
    bomb: g?.kind === "bomba" ? rows["mg:bomb"] : undefined,
    scores: scoresOf(rows),
    isHost,
    now: Date.now(),
    rt: useSupabase ? { url: SB_URL, key: SB_PUBLIC } : null,
    lan: lanAddress(),
  };
}

/* ---------- Sunum temizliği ---------- */
const KINDS: SlideKind[] = ["page", "cover", "stat", "photo", "collage", "list", "quote", "versus", "poll", "cloud", "chart", "months", "mystery", "song", "card"];
const ANIMS: Anim[] = ["pop", "slide", "type", "spin", "glitch", "zoom"];
const FXS: Fx[] = ["none", "confetti", "snow", "hearts", "money", "fire", "tears"];
const okUrl = (u: unknown): u is string =>
  typeof u === "string" && u.length < 500 && (u.startsWith("/api/files/") || (useSupabase && u.startsWith(SB_URL + "/storage/")));

function cleanDeck(d: any): Deck {
  const slides: Slide[] = (Array.isArray(d?.slides) ? d.slides : []).slice(0, 80).map((s: any) => ({
    id: str(s.id, 24) || id(4),
    kind: KINDS.includes(s.kind) ? s.kind : "cover",
    theme: /^[a-z]{2,12}$/.test(s.theme) ? s.theme : "kobalt",
    anim: ANIMS.includes(s.anim) ? s.anim : "pop",
    fx: FXS.includes(s.fx) ? s.fx : "none",
    title: str(s.title, 90),
    text: str(s.text, 260),
    value: str(s.value, 14),
    sticker: str(s.sticker, 14) || undefined,
    items: (Array.isArray(s.items) ? s.items : []).slice(0, 5).map((x: unknown) => str(x, 60)),
    nums: Array.isArray(s.nums) ? s.nums.slice(0, 12).map((x: unknown) => Math.max(0, Math.min(9_999_999, Math.round(Number(x) || 0)))) : undefined,
    answer: s.kind === "poll" && Number.isInteger(s.answer) && s.answer >= 0 && s.answer < 4 ? s.answer : undefined,
    sound: SLIDE_SOUNDS.some((x) => x.id === s.sound) ? s.sound : undefined,
    note: str(s.note, 400) || undefined,
    photos: (Array.isArray(s.photos) ? s.photos : []).filter(okUrl).slice(0, 4),
  }));
  let guess: Deck["guess"];
  const options = (Array.isArray(d?.guess?.options) ? d.guess.options : []).slice(0, 4).map((x: unknown) => str(x, 40));
  if (d?.guess) guess = { q: str(d.guess.q, 120), options, answer: Math.max(0, Math.min(options.length - 1, Number(d.guess.answer) || 0)) };
  return { slides, guess, intro: INTROS.some((x) => x.id === d?.intro) ? d.intro : undefined };
}
const guessReady = (d: Deck | null) => Boolean(d?.guess?.q && d.guess.options.filter(Boolean).length >= 2 && d.guess.options[d.guess.answer]);

/* ---------- Oy sayımı ---------- */
function tally(rows: Rows, room: RoomState, players: Player[], cat: Category): Record<string, number> {
  const can = new Set(nominees(room, players, cat).map((p) => p.id));
  const counts: Record<string, number> = {};
  for (const p of players) {
    const t = rows[`vote:${cat.id}:${p.id}`]?.t;
    if (t && t !== p.id && can.has(t)) counts[t] = (counts[t] || 0) + 1;
  }
  return counts;
}
function oracle(rows: Rows, players: Player[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(rows)) {
    const [t, , by] = k.split(":");
    if (t === "guess" && v.ok && players.some((p) => p.id === by)) counts[by] = (counts[by] || 0) + 1;
  }
  return counts;
}
/** Bir ödülün sayımı: kimi tahminden, kimi oyun puanından, en iyi sunum karnelerden, kalanı oylardan */
function countsOf(rows: Rows, room: RoomState, players: Player[], cat: Category): Record<string, number> {
  if (cat.id === "kahin") return oracle(rows, players);
  if (cat.id === "reyting") return liveScores(rows, players);
  if (cat.id === "sunum" && hasCards(room)) return Object.fromEntries(players.filter((p) => room.cards?.[p.id]?.avg).map((p) => [p.id, room.cards![p.id].avg]));
  return tally(rows, room, players, cat);
}
/** Puan levhaları açılırken karneyi hesaplar */
function makeCard(rows: Rows, room: RoomState, players: Player[]) {
  const got = players.map((p) => ({ id: p.id, r: rows[`note:${room.presenterId}:${p.id}`] as { n: number; s?: string } | undefined })).filter((x) => x.r && x.id !== room.presenterId);
  const stamps: Record<string, number> = {};
  for (const x of got) if (x.r!.s) stamps[x.r!.s] = (stamps[x.r!.s] || 0) + 1;
  const sum = got.reduce((a, x) => a + x.r!.n, 0);
  return { avg: got.length ? Math.round((sum / got.length) * 100) / 100 : 0, by: Object.fromEntries(got.map((x) => [x.id, x.r!.n])), stamps };
}
const liveScores = (rows: Rows, players: Player[]) => Object.fromEntries(Object.entries(scoresOf(rows)).filter(([p]) => players.some((x) => x.id === p)));
const top = (c: Record<string, number>) => {
  const m = Math.max(0, ...Object.values(c));
  return m ? Object.keys(c).filter((k) => c[k] === m) : [];
};
const unawarded = (room: RoomState, players: Player[]) => {
  const has = new Set(Object.values(room.results).flatMap((r) => r.winners));
  return players.filter((p) => !has.has(p.id));
};

async function stage(room: RoomState, playerId: string) {
  room.presenterId = playerId;
  room.slide = 0;
  room.guess = undefined;
}
async function toGuessOrPresent(code: string, room: RoomState) {
  const deck = await store().get<Deck>(code, "deck:" + room.presenterId);
  if (guessReady(deck)) {
    const g = deck!.guess!;
    // Boş bırakılan şıkları at, doğru cevabın yerini koru
    const kept = g.options.map((o, i) => ({ o, i })).filter((x) => x.o);
    room.phase = "guess";
    room.guess = { q: g.q, options: kept.map((x) => x.o), answer: kept.findIndex((x) => x.i === g.answer), open: true };
  } else toPresent(room);
}
/** Sırayla gidilen gecede çark yerine sıradaki kişiyi bekletir */
async function lineNext(room: RoomState, players: Player[]) {
  if (room.phase !== "wheel" || !room.inOrder) return;
  const p = waiting(room, players)[0];
  if (!p) { room.wheel = undefined; return; }
  if (room.wheel?.winner === p.id && !room.wheel.spinAt) return;
  room.wheel = { ids: [p.id], winner: p.id, spinAt: 0 };
  await stage(room, p.id);
}
const toPresent = (room: RoomState) => { room.phase = "present"; room.presentAt = Date.now(); };

/** Sahnedeki slayt anket, bulut ya da gizli fotoğrafsa telefonlara haber verir */
async function syncLive(code: string, room: RoomState) {
  room.live = undefined;
  if (room.phase !== "present") return;
  const deck = await store().get<Deck>(code, "deck:" + room.presenterId);
  const s = deck?.slides[room.slide];
  if (s?.kind === "poll") {
    // Boş şıklar atılınca doğru cevabın sırası kayabilir; açılırken yeniden hesaplanır
    room.live = { id: s.id, kind: "poll", q: s.title || "", options: (s.items || []).filter(Boolean).slice(0, 4), secret: s.answer !== undefined && Boolean(s.items?.[s.answer]), open: true };
  } else if (s?.kind === "cloud") room.live = { id: s.id, kind: "cloud", q: s.title || "", secret: false, open: true };
  else if (s?.kind === "mystery") room.live = { id: s.id, kind: "mystery", q: s.title || "", secret: true, open: true };
}
const liveKey = (room: RoomState) => `live:${room.presenterId}:${room.live?.id}:`;
async function revealLive(code: string, room: RoomState, players: Player[], rows: Rows) {
  const l = room.live;
  if (!l?.secret || !l.open) return false;
  l.open = false;
  if (l.kind === "poll") {
    const s = (await store().get<Deck>(code, "deck:" + room.presenterId))?.slides.find((x) => x.id === l.id);
    if (s?.answer !== undefined) l.answer = (s.items || []).slice(0, s.answer).filter(Boolean).length;
    const right = players.filter((p) => rows[liveKey(room) + p.id]?.a === l.answer);
    if (right.length) await store().set(code, "score:live-" + l.id, Object.fromEntries(right.map((p) => [p.id, 50])));
  }
  return true;
}

async function advance(code: string, room: RoomState, players: Player[], rows: Rows) {
  const toWheelOrVote = () => {
    room.wheel = undefined;
    room.phase = waiting(room, players).length ? "wheel" : "voteIntro";
  };
  switch (room.phase) {
    case "lobby":
      if (!players.length) throw new Oops("Önce en az bir kişi katılsın.");
      room.phase = "intro"; break;
    case "intro": room.wheel = undefined; room.phase = "wheel"; break;
    case "wheel": {
      if (!room.wheel) {
        const ids = waiting(room, players).map((p) => p.id);
        if (!ids.length) { room.phase = "voteIntro"; break; }
        if (room.inOrder) break; // sıradakini lineNext seçer
        const winner = ids[randomInt(ids.length)];
        room.wheel = { ids, winner, spinAt: Date.now() };
        await stage(room, winner);
      } else {
        if (Date.now() < room.wheel.spinAt + 5500) return false;
        await toGuessOrPresent(code, room);
      }
      break;
    }
    case "guess": {
      const g = room.guess!;
      if (g.open) {
        g.open = false;
        const answers = answersFor(rows, room);
        g.tally = g.options.map((_, i) => answers.filter((x) => x.a === i).length);
        await Promise.all(answers.map((x) => store().set(code, `guess:${room.presenterId}:${x.by}`, { a: x.a, ok: x.a === g.answer })));
      } else toPresent(room);
      break;
    }
    case "present": {
      const n = players.find((p) => p.id === room.presenterId)?.slideCount ?? 0;
      if (await revealLive(code, room, players, rows)) break;
      if (room.slide < n - 1) room.slide++;
      else {
        room.phase = "applause";
        if (room.presenterId && !room.presented.includes(room.presenterId)) room.presented.push(room.presenterId);
      }
      break;
    }
    case "applause": if (players.length > 1) room.phase = "score"; else toWheelOrVote(); break;
    case "score":
      if (cardOf(room)) toWheelOrVote();
      else if (room.presenterId) room.cards = { ...room.cards, [room.presenterId]: makeCard(rows, room, players) };
      break;
    case "voteIntro": room.phase = ballots(room).length ? "vote" : "awardsIntro"; room.catIndex = 0; break;
    case "vote":
      if (room.catIndex < ballots(room).length - 1) room.catIndex++;
      else room.phase = "awardsIntro";
      break;
    case "awardsIntro":
      room.phase = "award"; room.results = {}; room.duel = undefined;
      await store().del(code, ["taps:"]);
      room.award = { id: room.categories[0].id, step: "drum" }; break;
    case "award": {
      const aw = room.award!;
      const cat = findCat(room, aw.id)!;
      const settle = (r: Result) => { room.results[aw.id] = r; aw.step = "reveal"; room.duel = undefined; };
      if (aw.step === "drum") {
        if (aw.id === "juri") {
          const list = unawarded(room, players);
          const pool = [...(room.lang === "en" ? JURI_TITLES_EN : JURI_TITLES)].sort(() => Math.random() - 0.5);
          settle({ winners: list.map((p) => p.id), counts: {}, titles: Object.fromEntries(list.map((p, i) => [p.id, pool[i % pool.length]])) });
        } else {
          const counts = countsOf(rows, room, players, cat);
          const winners = top(counts);
          if (winners.length > 1 && !["kahin", "reyting"].includes(aw.id)) {
            aw.step = "duel";
            const startAt = Date.now() + 6000;
            room.duel = { ids: winners, startAt, endAt: startAt + 10000 };
          } else settle({ winners, counts });
        }
      } else if (aw.step === "duel") {
        if (Date.now() < room.duel!.endAt + 900) return false;
        const taps = Object.fromEntries(room.duel!.ids.map((p) => [p, (rows[`taps:${aw.id}:${p}`]?.n ?? 0) + 1]));
        const best = top(taps);
        settle({ winners: [best[randomInt(best.length)]], counts: countsOf(rows, room, players, cat), byDuel: true });
      } else {
        const seq = room.categories.map((c) => c.id);
        if (top(oracle(rows, players)).length) seq.push("kahin");
        if (top(liveScores(rows, players)).length) seq.push("reyting");
        const i = seq.indexOf(aw.id);
        if (i >= 0 && i < seq.length - 1) room.award = { id: seq[i + 1], step: "drum" };
        else if (aw.id !== "juri" && unawarded(room, players).length) room.award = { id: "juri", step: "drum" };
        else { room.phase = "finale"; room.award = undefined; await say("final"); }
      }
      break;
    }
    case "finale": return false;
    case "game": return advanceGame(code, room, players, rows);
  }
  return true;
}

function goBack(room: RoomState) {
  if (room.phase === "present" && room.slide > 0) room.slide--;
  else if (room.phase === "applause") { room.phase = "present"; room.presented = room.presented.filter((p) => p !== room.presenterId); }
  else if (room.phase === "score") {
    // Açılmış karne kapanıp yeniden puana açılır; açılmadıysa alkışa dönülür
    if (cardOf(room)) delete room.cards![room.presenterId!]; else room.phase = "applause";
  }
  else if (room.phase === "vote" && room.catIndex > 0) room.catIndex--;
  else if (room.phase === "awardsIntro") room.phase = "vote";
  else return false;
  return true;
}

export async function runOp(code: string, token: string | null, body: any): Promise<unknown> {
  const s = store();
  const op = String(body?.op || "");
  const { rows, room, players, isHost, me } = await load(code, token);

  const saveRoom = async (list = players) => { await lineNext(room, list); room.rev++; await s.set(code, "room", room); await ping(code); return { ok: true }; };
  const needMe = () => { if (!me) throw new Oops("Önce yayına katıl.", 401); return me; };
  const needHost = () => { if (!isHost) throw new Oops("Bunu yalnızca yönetici yapabilir.", 403); };
  const canRemote = isHost || Boolean(me && room.remote.includes(me.id));
  const needRemote = () => { if (!canRemote) throw new Oops("Kumanda sende değil.", 403); };

  const named = (name: string) => players.find((p) => nameKey(p.name) === nameKey(name));
  const addPlayer = async (name: string, o: Partial<PlayerRow>) => {
    const p = newPlayer(players, name, o);
    await s.set(code, "player:" + p.id, p);
    await ping(code);
    return p;
  };

  switch (op) {
    case "join": {
      const name = str(body.name, 18);
      if (!name) throw new Oops("Adını yaz.");
      const old = named(name);
      if (old?.open) {
        // Sunumu hazır bekliyor: ilk gelen adını alır
        const { open: _o, ...mine } = old;
        await s.set(code, "player:" + old.id, { ...mine, nick: str(body.nick, 32) || old.nick });
        await say("kisi");
        await ping(code);
        return { id: old.id, token: old.token };
      }
      // Kodu bilen biri başkasının yerine geçmesin: geri dönüşe ev sahibi izin verir (release)
      if (old) throw new Oops("{0} zaten içeride. Sensen ev sahibine “Yeniden girsin” dedirt, değilsen soyadının ilk harfini ekle.", 409, [old.name]);
      const p = await addPlayer(name, { nick: str(body.nick, 32) });
      await say("kisi");
      return { id: p.id, token: p.token };
    }
    case "release": {
      // Telefonu değişen ya da çıkan konuk aynı adla geri gelebilsin; eski telefonun girişi düşer
      needHost();
      const p = players.find((x) => x.id === body.player);
      if (!p) throw new Oops("Oyuncu yok.");
      await s.set(code, "player:" + p.id, { ...p, open: true, token: id(16) });
      await ping(code);
      return { ok: true };
    }
    case "guest": {
      needHost();
      const name = str(body.name, 18);
      if (!name) throw new Oops("Sunumun sahibini yaz.");
      const p = named(name) || (await addPlayer(name, { open: true }));
      room.order = [...new Set([...(room.order || []), p.id])];
      // İlk yüklemede sıraya geçilir; sonra masadan çarka dönülebilir
      room.inOrder ??= true;
      await saveRoom([...players.filter((x) => x.id !== p.id), p]);
      return { id: p.id };
    }
    case "order": {
      needHost();
      if (Array.isArray(body.ids)) room.order = body.ids.filter((x: unknown) => players.some((p) => p.id === x));
      if (body.shuffle) {
        // Sunmuş ya da sahnede olan yerinde kalır, bekleyenler karışır
        const all = lineup(room, players), live = ["guess", "present", "applause", "score"].includes(room.phase) ? room.presenterId : undefined;
        const free = waiting(room, players).filter((p) => p.id !== live).map((p) => p.id);
        let mix = shuffle(free);
        while (free.length > 1 && mix.join() === free.join()) mix = shuffle(free);
        room.order = all.map((p) => (free.includes(p.id) ? mix.shift()! : p.id));
        if (!room.inOrder) { room.inOrder = true; if (room.phase === "wheel") room.wheel = undefined; }
      }
      if (typeof body.on === "boolean" && body.on !== Boolean(room.inOrder)) { room.inOrder = body.on; if (room.phase === "wheel") room.wheel = undefined; }
      return saveRoom();
    }
    case "hostLogin":
      if (rows.host?.pin !== hash(code, str(body.pin, 12))) throw new Oops("Yönetici şifresi yanlış.", 403);
      return { token: rows.host.token };
    case "profile": {
      const p = needMe();
      if (body.name !== undefined) {
        const name = str(body.name, 18) || p.name, same = named(name);
        if (same && same.id !== p.id) throw new Oops("Bu ad stüdyoda var. Soyadının ilk harfini ekle.", 409);
        p.name = name;
      }
      if (body.nick !== undefined) p.nick = str(body.nick, 32);
      if (okUrl(body.avatar)) p.avatar = body.avatar;
      // Karakter seçmek selfieyi kaldırır
      if (CHARS.includes(body.char)) { p.char = body.char; p.avatar = undefined; }
      await s.set(code, "player:" + p.id, p);
      await ping(code);
      return { ok: true };
    }
    case "getDeck": {
      const pid = str(body.player, 24) || me?.id;
      if (!pid) throw new Oops("Sunum bulunamadı.", 404);
      if (!isHost && me?.id !== pid) throw new Oops("Sürprizi bozma!", 403);
      return (await s.get<Deck>(code, "deck:" + pid)) || { slides: [] };
    }
    case "saveDeck": {
      const p = body.player ? (needHost(), players.find((x) => x.id === body.player)) : needMe();
      if (!p) throw new Oops("Oyuncu yok.");
      if (body.player && room.presenterId === p.id && ["guess", "present"].includes(room.phase)) throw new Oops("Şu an sahnede, sunumu değişemez.", 409);
      const deck = cleanDeck(body.deck);
      // Masadan yalnızca slaytlar değişir; kişinin tahmin sorusu ve müziği kalır
      if (body.player) { const was = await s.get<Deck>(code, "deck:" + p.id); deck.guess = was?.guess; deck.intro = was?.intro; }
      await s.set(code, "deck:" + p.id, deck);
      Object.assign(p, { slideCount: deck.slides.length, hasGuess: guessReady(deck), deckAt: Date.now() });
      await s.set(code, "player:" + p.id, p);
      await ping(code);
      return { ok: true };
    }
    case "vote": {
      const p = needMe();
      const cat = ballots(room)[room.catIndex];
      if (room.phase !== "vote" || cat?.id !== body.cat) throw new Oops("Bu kategori kapandı.", 409);
      if (body.target === p.id) throw new Oops("Kendine oy yok, ayıp.");
      if (!nominees(room, players, cat).some((x) => x.id === body.target)) throw new Oops("Bu kişi aday değil.");
      await s.set(code, `vote:${cat.id}:${p.id}`, { t: body.target });
      await ping(code);
      return { ok: true };
    }
    case "score": {
      const p = needMe();
      if (room.phase !== "score" || cardOf(room) || body.player !== room.presenterId) throw new Oops("Puanlama kapandı.", 409);
      if (p.id === room.presenterId) throw new Oops("Kendi karneni dolduramazsın.");
      const n = Number(body.n);
      if (!Number.isInteger(n) || n < 1 || n > 10) throw new Oops("1 ile 10 arası bir puan ver.");
      await s.set(code, `note:${room.presenterId}:${p.id}`, { n, s: STAMPS.some((x) => x.id === body.s) ? body.s : undefined });
      await ping(code);
      return { ok: true };
    }
    case "guess": {
      const p = needMe();
      if (room.phase !== "guess" || !room.guess?.open) throw new Oops("Tahminler kapandı.", 409);
      if (p.id === room.presenterId) throw new Oops("Cevabı zaten biliyorsun.");
      const a = Number(body.a);
      if (!(a >= 0 && a < room.guess.options.length)) throw new Oops("Geçersiz seçenek.");
      await s.set(code, `guess:${room.presenterId}:${p.id}`, { a });
      await ping(code);
      return { ok: true };
    }
    case "ticker": {
      const p = needMe();
      const text = str(body.text, 90);
      if (!text) throw new Oops("Haber boş olmaz.");
      const t: Ticker = { id: id(5), text, by: p.name, at: Date.now() };
      await s.set(code, "ticker:" + t.id, t);
      await ping(code);
      return { ok: true };
    }
    case "react": {
      const p = needMe();
      const emojis: Record<string, number> = {};
      for (const e of EMOJIS) { const n = Math.min(12, Number(body.emojis?.[e]) || 0); if (n > 0) emojis[e] = n; }
      await s.emit("fx:" + code, { type: "react", by: p.name, emojis });
      return { ok: true };
    }
    case "sound": {
      const p = isHost ? { id: "", name: room.lang === "en" ? "Director" : "Yönetmen" } : needMe();
      const onStage = isHost || (room.phase === "present" && p.id === room.presenterId);
      if (!(onStage ? SLIDE_SOUNDS : SOUNDS).some((x) => x.id === body.id)) throw new Oops("Böyle bir ses yok.");
      await s.emit("fx:" + code, { type: "sound", id: body.id, by: p.name });
      return { ok: true };
    }
    case "throw": {
      const p = needMe();
      if (room.noThrow || room.phase !== "present" || p.id === room.presenterId || !AMMO.some((a) => a.e === body.e)) return { ok: false };
      const n = (v: unknown) => Math.max(0.03, Math.min(0.97, Number(v) || 0));
      await s.emit("fx:" + code, { type: "throw", by: p.name, e: body.e, x: n(body.x), y: n(body.y) });
      return { ok: true };
    }
    case "throwing":
      needHost();
      room.noThrow = !body.on;
      return saveRoom();
    case "laser": {
      const p = needMe();
      if (room.phase !== "present" || p.id !== room.presenterId) return { ok: false };
      const n = (v: unknown) => Math.max(0, Math.min(1, Number(v) || 0));
      await s.emit("fx:" + code, { type: "laser", x: n(body.x), y: n(body.y), t: Number(body.t) || 0 });
      return { ok: true };
    }
    case "reveal":
      if (!canRemote && me?.id !== room.presenterId) throw new Oops("Sahne senin değil.", 403);
      if (room.phase !== "present" || room.live?.id !== body.id) return { ok: false };
      return (await revealLive(code, room, players, rows)) ? saveRoom() : { ok: false };
    case "live": {
      const p = needMe();
      const l = room.phase === "present" ? room.live : undefined;
      if (!l || l.id !== body.id || !l.open || l.kind === "mystery") throw new Oops("Bu slayt geçti.", 409);
      if (p.id === room.presenterId) throw new Oops("Sen sahnedesin, izleyici cevaplasın.");
      const key = liveKey(room) + p.id;
      if (l.kind === "poll") {
        const a = Number(body.a);
        if (!Number.isInteger(a) || a < 0 || a >= l.options!.length) throw new Oops("Geçersiz seçenek.");
        await s.set(code, key, { a });
      } else {
        const w = str(body.w, 22).replace(/\s+/g, " ");
        const had: string[] = rows[key]?.w || [];
        if (!w) throw new Oops("Bir kelime yaz.");
        if (had.length >= 3) throw new Oops("Üç hakkını da kullandın.");
        await s.set(code, key, { w: [...had, w] });
      }
      await ping(code);
      return { ok: true };
    }
    case "game":
      needRemote();
      if (!KINDS_G.includes(body.kind)) throw new Oops("Böyle bir oyun yok.");
      await startGame(code, room, players, body.kind, str(body.prompt, 110)); await say("oyun");
      return saveRoom();
    case "gsub": {
      const p = needMe();
      const g = room.phase === "game" ? room.game : undefined;
      if (!g || g.id !== body.game || g.step !== "play" || !["laf", "ciz", "zincir", "yalan"].includes(g.kind) || Date.now() > g.endAt! + 6000) throw new Oops("Süre doldu.", 409);
      const text = str(body.text, 90);
      const img = okUrl(body.img) ? body.img : undefined;
      if (g.kind === "zincir") {
        // Geç kalan çizim bir sonraki tura düşmesin
        if (body.round !== g.round) throw new Oops("Süre doldu.", 409);
        if (!g.order!.includes(p.id)) throw new Oops("Bu oyun sen gelmeden başladı, bir sonrakine katıl.");
        if (isDraw(g.round) ? !img : !text) throw new Oops("Boş gönderilmez.");
        await s.set(code, zKey(g.round!, p.id), isDraw(g.round) ? { img } : { text });
        await ping(code);
        return { ok: true };
      }
      if (g.kind !== "ciz" ? !text : !img) throw new Oops("Boş gönderilmez.");
      // Baş harf ve nokta, hangisinin gerçek olduğunu ele vermesin
      const lie = text.charAt(0).toLocaleUpperCase(room.lang === "en" ? "en" : "tr") + text.slice(1).replace(/[.\s]+$/, "");
      if (g.kind === "yalan" && sade(lie) === sade(g.secret!)) throw new Oops("Bu gerçek cevap! Bir palavra uydur.");
      await s.set(code, "mg:sub:" + p.id, g.kind === "yalan" ? { text: lie } : g.kind === "laf" ? { text } : { img });
      await ping(code);
      return { ok: true };
    }
    case "gvote": {
      const p = needMe();
      const g = room.phase === "game" ? room.game : undefined;
      if (!g || g.id !== body.game || !isVoting(g)) throw new Oops("Oylama kapandı.", 409);
      if (g.kind === "kim") { if (!players.some((x) => x.id === body.target)) throw new Oops("Oyuncu yok."); }
      else if (g.kind === "casus") {
        if (!g.order!.includes(p.id)) throw new Oops("Bu oyun sen gelmeden başladı, bir sonrakine katıl.");
        if (body.target === p.id) throw new Oops("Kendine oy yok, ayıp.");
        if (!g.order!.includes(body.target)) throw new Oops("Oyuncu yok.");
      } else {
        const e = g.entries!.find((x) => x.id === body.target);
        if (!e) throw new Oops("Böyle bir seçenek yok.");
        if (e.by === p.id) throw new Oops("Kendine oy yok, ayıp.");
      }
      await s.set(code, "mg:vote:" + p.id, { t: body.target });
      await ping(code);
      return { ok: true };
    }
    case "gpass": {
      const p = needMe();
      const g = room.phase === "game" ? room.game : undefined;
      const b = rows["mg:bomb"];
      if (!g || g.id !== body.game || g.kind !== "bomba" || g.step !== "play" || b?.holder !== p.id) return { ok: false };
      if (Date.now() >= g.boomAt!) return { ok: false };
      if (body.to === p.id || !onPhone(players).some((x) => x.id === body.to)) throw new Oops("Ona atamazsın.");
      if (body.to === b.from) throw new Oops("Sana atana geri atamazsın.");
      await s.set(code, "mg:bomb", { holder: body.to, from: p.id, passes: b.passes + 1 });
      await ping(code);
      return { ok: true };
    }
    case "gstep": {
      const p = needMe();
      const g = room.phase === "game" ? room.game : undefined, now = Date.now(), key = "mg:don:" + p.id;
      if (!g || g.id !== body.game || g.kind !== "don" || g.step !== "play" || now > g.endAt! + 900) return { ok: false };
      const had = rows[key] as { n: number; at?: number } | undefined;
      if (had?.at) return { ok: false };
      // Saniyede 15 dokunuştan fazlası insan işi değil
      const n = Math.max(0, Math.min(DON_YOL, Math.floor(Number(body.n) || 0), Math.ceil(((now - g.endAt!) / 1000 + SECS.don) * 15)));
      await s.set(code, key, n >= DON_YOL ? { n, at: now } : { n });
      await s.emit("fx:" + code, { type: "step", id: p.id, g: g.id, n, x: Boolean(body.x) });
      return { ok: true, n };
    }
    case "gthrow": {
      const p = needMe();
      const g = room.phase === "game" ? room.game : undefined;
      const now = Date.now(), hole = Number(body.hole);
      if (!g || g.id !== body.game || g.kind !== "vur" || g.step !== "play" || now > g.endAt! + 400 || !AMMO.some((a) => a.e === body.e) || !(Number.isInteger(hole) && hole >= 0 && hole < HOLES)) return { ok: false };
      const plan = vurPlan(g.id), ms = now - (g.endAt! - SECS.vur * 1000), key = "mg:vur:" + p.id;
      const had = (rows[key] || { h: -1, n: 0 }) as { h: number; n: number };
      // Her çıkışta tek atış; ağ gecikmesi yüzünden az önce inene de yarım saniye tanınır
      const can = [vurAt(plan, ms - 500), vurAt(plan, ms)].filter((i) => i > had.h);
      if (!can.length) return { ok: false };
      const hit = can.find((i) => plan[i].hole === hole), h = hit ?? can[0];
      const pts = hit === undefined ? 0 : VUR_PUAN[plan[hit].kim], n = Math.max(0, had.n + pts);
      await s.set(code, key, { h, n });
      await s.emit("fx:" + code, { type: "throw", by: p.name, e: body.e, x: ((hole % 3) + 0.5) / 3, y: (Math.floor(hole / 3) + 0.5) / 2, pid: p.id, h: hit, pts, n });
      return { ok: true, h, pts, n, kim: hit === undefined ? undefined : plan[hit].kim };
    }
    case "taps": {
      const p = needMe();
      const d = room.duel;
      const now = Date.now();
      if (!d || !d.ids.includes(p.id) || now < d.startAt || now > d.endAt + 800) return { ok: false };
      // Saniyede 15 dokunuştan fazlası insan işi değil
      const n = Math.max(0, Math.min(Number(body.n) || 0, Math.ceil(((Math.min(now, d.endAt) - d.startAt) / 1000) * 15) + 5));
      await s.set(code, `taps:${room.award!.id}:${p.id}`, { n });
      await s.emit("fx:" + code, { type: "taps", id: p.id, n });
      return { ok: true };
    }
    case "slide": {
      if (!canRemote && me?.id !== room.presenterId) throw new Oops("Sahne senin değil.", 403);
      if (room.phase !== "present") return { ok: false };
      const n = players.find((p) => p.id === room.presenterId)?.slideCount ?? 1;
      room.slide = Math.max(0, Math.min(n - 1, Math.floor(Number(body.index) || 0)));
      await syncLive(code, room);
      return saveRoom();
    }
    case "next": {
      if (!canRemote && !(room.phase === "present" && me?.id === room.presenterId)) throw new Oops("Kumanda sende değil.", 403);
      // İki kişi aynı anda basarsa ikinci basış yok sayılır
      if (body.rev !== room.rev) return { ok: false };
      const was = `${room.phase}:${room.slide}`;
      if (!(await advance(code, room, players, rows))) return { ok: false };
      if (was !== `${room.phase}:${room.slide}`) await syncLive(code, room);
      return saveRoom();
    }
    case "back": needRemote(); if (!goBack(room)) return { ok: false }; await syncLive(code, room); return saveRoom();
    case "stage": {
      needRemote();
      if (!players.some((p) => p.id === body.player)) throw new Oops("Oyuncu yok.");
      room.wheel = undefined; room.game = undefined;
      await stage(room, body.player);
      await s.del(code, [`guess:${body.player}:`, `live:${body.player}:`, `note:${body.player}:`]);
      if (room.cards) delete room.cards[body.player];
      await toGuessOrPresent(code, room);
      await syncLive(code, room);
      return saveRoom();
    }
    case "jump": {
      needRemote();
      if (!["lobby", "wheel", "voteIntro", "awardsIntro", "finale"].includes(body.to)) throw new Oops("Oraya gidilmez.");
      room.phase = body.to; room.live = undefined; room.game = undefined; room.wheel = undefined; room.duel = undefined;
      return saveRoom();
    }
    case "categories": {
      needHost();
      const list = (Array.isArray(body.categories) ? body.categories : []).slice(0, 15).map((c: any): Category => ({
        id: /^[a-z0-9]{2,16}$/.test(c.id) && !["kahin", "juri", "reyting"].includes(c.id) ? c.id : id(4),
        title: str(c.title, 44), desc: str(c.desc, 70), emoji: str(c.emoji, 8) || "🏆",
        img: /^[\w-]+\.(png|webp|gif|jpg)$/.test(c.img || "") ? c.img : undefined, presentersOnly: Boolean(c.presentersOnly),
      })).filter((c: Category) => c.title);
      if (!list.length) throw new Oops("En az bir kategori lazım.");
      room.categories = list;
      return saveRoom();
    }
    case "remote":
      needHost();
      room.remote = room.remote.includes(body.player) ? room.remote.filter((x) => x !== body.player) : [...room.remote, body.player];
      return saveRoom();
    case "kick": {
      needHost();
      const gone = players.find((p) => p.id === body.player);
      if (!gone) throw new Oops("Oyuncu yok.");
      await s.del(code, ["player:" + body.player, "deck:" + body.player]);
      room.remote = room.remote.filter((x) => x !== body.player);
      room.presented = room.presented.filter((x) => x !== body.player);
      if (room.cards) delete room.cards[body.player];
      room.order = room.order?.filter((x) => x !== body.player);
      return saveRoom(players.filter((x) => x.id !== body.player));
    }
    case "delTicker":
      needRemote();
      await s.del(code, ["ticker:" + str(body.id, 24)]);
      await ping(code);
      return { ok: true };
    case "reset":
      needHost();
      await s.del(code, ["vote:", "guess:", "taps:", "ticker:", "mg:", "score:", "live:", "note:"]);
      Object.assign(room, { phase: "lobby", presented: [], presenterId: undefined, slide: 0, wheel: undefined, guess: undefined, catIndex: 0, award: undefined, duel: undefined, results: {}, game: undefined, live: undefined, used: [], cards: {} });
      return saveRoom();
  }
  throw new Oops("Bilinmeyen işlem.");
}

export async function upload(code: string, token: string | null, data: Buffer, type: string, owner?: string | null) {
  const { me: self, isHost, players } = await load(code, token);
  const me = isHost && owner ? players.find((p) => p.id === owner) : self;
  if (!me) throw new Oops("Önce yayına katıl.", 401);
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[type];
  if (!ext) throw new Oops("Yalnızca fotoğraf yüklenebilir.");
  if (data.length > 4_200_000) throw new Oops("Fotoğraf çok büyük.");
  return { url: await store().putFile(`${code}/${me.id}/${id(10)}.${ext}`, data, type) };
}
