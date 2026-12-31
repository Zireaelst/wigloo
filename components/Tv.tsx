"use client";
import { t } from "@/lib/dil";
import { List, SpeakerSlash } from "@phosphor-icons/react";
import confetti from "canvas-confetti";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState, memo, type CSSProperties, type RefObject } from "react";
import { api, keep, useRoom, useTick } from "@/lib/client";
import { STAMPS } from "@/lib/defaults";
import { ballots, canPlay, cardOf, findCat, fmt, hasCards, nextLabel, nominees, onPhone, waiting } from "@/lib/flow";
import { MARKA } from "@/lib/marka";
import { SLIDE_SOUNDS } from "@/lib/sahne";
import { playIntro, playSound, setMuted, sfx, unlock } from "@/lib/sound";
import type { Category, Deck, FxEvent, Player, View } from "@/lib/types";
import { AwardArt, Avatar, Bars, Bulbs, Emo, Frame, Logo, listNames } from "./bits";
import { Splats, type Hit } from "./Firlat";
import { Menu } from "./Panel";
import { SlideView } from "./SlideView";
import { GameS } from "./TvGame";

type Room = ReturnType<typeof useRoom>;
const COL = ["#F0C338", "#EA4B37", "#F5EDD6", "#1F69AE", "#62D69D", "#111111"];
const boom = (big = false) => {
  confetti({ particleCount: big ? 160 : 70, spread: 75, startVelocity: 60, origin: { x: 0.08, y: 0.95 }, angle: 60, colors: COL, ticks: 320 });
  confetti({ particleCount: big ? 160 : 70, spread: 75, startVelocity: 60, origin: { x: 0.92, y: 0.95 }, angle: 120, colors: COL, ticks: 320 });
};

/* ---------- Sahne: boyalı stüdyo, perde, uçuşan objeler ---------- */
const Backdrop = memo(({ mood }: { mood: "mavi" | "kirmizi" | "yesil" | "hardal" | "gece" }) => <div className="backdrop" style={{ backgroundImage: `url(/k/z-${mood}.webp)` }} aria-hidden />);
const Curtain = ({ at }: { at: "side" | "closed" | "off" }) => <div className={"curtain c-" + at} aria-hidden><i /><i /><b /></div>;
const SPOTS = [[7, 20, 9], [84, 16, 10], [10, 74, 10], [82, 73, 10], [28, 10, 6], [68, 80, 7]];
const Props = ({ list }: { list: string[] }) => <div className="props" aria-hidden>{list.map((e, i) => <span key={i} style={{ left: SPOTS[i][0] + "%", top: SPOTS[i][1] + "%", "--z": SPOTS[i][2], "--i": i } as CSSProperties}><Emo e={e} /></span>)}</div>;

export function Tv({ code }: { code: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState(false);
  // Yönetim ekranındaki küçük TV: sessiz, düğmesiz, yalnızca bakılır
  const [mini, setMini] = useState(false);
  useEffect(() => { setMini(new URLSearchParams(location.search).has("onizleme")); setToken(keep.get("host:" + code)); setReady(true); }, [code]);
  if (!ready) return null;
  if (mini) return token ? <Studio code={code} token={token} mini /> : null;
  if (!token) return <Login code={code} done={setToken} />;
  if (!on) return (
    <main className="tv gate"><Backdrop mood="mavi" /><Curtain at="side" /><Props list={["waddly-el", "kedi-goster", "ayi-davul", "cay-el", "⭐", "⭐"]} /><Logo />
      <button className="tv-btn hot" autoFocus onClick={() => { unlock(); sfx.jingle(); document.documentElement.requestFullscreen?.().catch(() => {}); setOn(true); }}>{t("Stüdyoyu aç")}</button>
      <p>{t("Bu ekranı televizyona yansıt. Sesi de açmayı unutma.")}</p>
    </main>
  );
  return <Studio code={code} token={token} />;
}

/** Yönetici şifresini sorar, anahtarı bu tarayıcıda saklar */
export function Login({ code, done }: { code: string; done: (t: string) => void }) {
  const [pin, setPin] = useState(""), [err, setErr] = useState("");
  return (
    <main className="phone join"><Bars /><Logo /><h1>{t("Yönetici girişi")}</h1>
      <form onSubmit={async (e) => { e.preventDefault(); try { const { token } = await api("/" + code, null, { op: "hostLogin", pin }); keep.set("host:" + code, token); done(token); } catch (x: any) { setErr(x.message); } }}>
        <label className="field"><span>{t("{0} yayınının yönetici şifresi", code)}</span><input autoFocus inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn big">{t("Stüdyoya gir")}</button>
      </form>
    </main>
  );
}

type Floaty = { id: number; e: string; x: number; s: number; d: number };

function Studio({ code, token, mini }: { code: string; token: string; mini?: boolean }) {
  const [floats, setFloats] = useState<Floaty[]>([]);
  const [taps, setTaps] = useState<Record<string, number>>({});
  const seq = useRef(0);
  const lastSound = useRef(0);
  const clap = useRef(0);
  const splat = useRef<((e: Hit) => void) | null>(null);
  const [laser, setLaser] = useState<{ x: number; y: number; t: number } | null>(null);
  useEffect(() => { if (!laser) return; const t = setTimeout(() => setLaser(null), 1400); return () => clearTimeout(t); }, [laser]);
  const [dj, setDj] = useState<{ k: number; t: string; e: string } | null>(null);
  useEffect(() => { if (!dj) return; const t = setTimeout(() => setDj(null), 2200); return () => clearTimeout(t); }, [dj]);
  const onFx = useCallback((e: FxEvent) => {
    if (e.type === "taps") { setTaps((t) => ({ ...t, [e.id]: Math.max(t[e.id] || 0, e.n) })); return; }
    // Yarış: oyuncu başına yol; "!" yakalandığı an
    if (e.type === "step") { const k = e.g + e.id; setTaps((t) => ({ ...t, [k]: e.n, ...(e.x ? { [k + "!"]: Date.now() } : {}) })); return; }
    if (e.type === "laser") { setLaser((l) => (l && l.t > e.t ? l : e)); return; }
    if (e.type === "throw") { splat.current?.(e); return; }
    if (e.type === "react") clap.current += Object.values(e.emojis).reduce((a, b) => a + b, 0);
    if (e.type === "sound") {
      const s = SLIDE_SOUNDS.find((x) => x.id === e.id);
      // Sekiz telefon birden basarsa stüdyo sirene dönmesin
      if (!s || Date.now() - lastSound.current < 900) return;
      lastSound.current = Date.now();
      playSound(s.id);
      if (s.id === "konfeti") boom(true);
      setDj({ k: Date.now(), t: e.by, e: s.emoji });
      return;
    }
    const add: Floaty[] = [];
    for (const [emo, n] of Object.entries(e.emojis)) for (let i = 0; i < n; i++) add.push({ id: ++seq.current, e: emo, x: Math.random() * 100, s: 0.8 + Math.random() * 0.8, d: Math.random() * 0.6 });
    setFloats((f) => [...f, ...add].slice(-60));
    const ids = new Set(add.map((a) => a.id));
    setTimeout(() => setFloats((f) => f.filter((x) => !ids.has(x.id))), 4200);
  }, []);
  const room = useRoom(code, token, onFx);
  const { view } = room;
  const [menu, setMenu] = useState<false | "flow" | "game">(false);
  const party = useCallback(() => boom(true), []);
  const [toast, setToast] = useState("");
  const [bar, setBar] = useState(true);
  const [mute, setMute] = useState(false);
  const lock = useRef(false);

  const say = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(""), 3500); }, []);
  const go = useCallback(async (op: "next" | "back") => {
    if (!view || lock.current) return;
    lock.current = true;
    try { await room.act(op, { rev: view.room.rev }); } catch (e: any) { say(e.message); }
    setTimeout(() => (lock.current = false), 150);
  }, [view, room, say]);

  useEffect(() => {
    if (mini) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea")) return;
      if (e.key === "Escape") return setMenu(false);
      if (e.key.toLowerCase() === "m") return setMenu((x) => (x ? false : "flow"));
      if (menu || e.repeat) return;
      if ([" ", "ArrowRight", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); go("next"); }
      if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go("back"); }
      if (e.key.toLowerCase() === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, menu, mini]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const show = () => { setBar(true); clearTimeout(t); t = setTimeout(() => setBar(false), 3000); };
    show();
    window.addEventListener("mousemove", show);
    return () => { clearTimeout(t); window.removeEventListener("mousemove", show); };
  }, []);
  useEffect(() => { if (view?.room.phase === "awardsIntro" || view?.room.award?.step === "drum") setTaps({}); }, [view?.room.phase, view?.room.award?.step, view?.room.award?.id]);
  useEffect(() => { if (view && !view.isHost) { keep.del("host:" + code); location.reload(); } }, [view, code]);

  if (!view) return <main className="tv gate"><Backdrop mood="mavi" /><Curtain at="side" /><Logo /><p>{room.error?.message || t("Yayına bağlanılıyor…")}</p></main>;
  const { phase } = view.room;
  const key = phase === "vote" ? "vote" + view.room.catIndex : phase === "award" ? "award" + view.room.award?.id : phase === "game" ? "game" + view.room.game?.id + view.room.game?.step + (view.room.game?.round ?? "") + (view.room.game?.show ?? "") : phase;
  return (
    <main className={`tv p-${phase}${view.room.award?.step === "reveal" ? " s-reveal" : ""}${bar || menu ? "" : " quiet"}`}>
      {phase !== "present" && <Backdrop mood={phase.startsWith("vote") ? "kirmizi" : phase === "guess" || phase === "score" ? "yesil" : phase === "game" ? "hardal" : phase.startsWith("award") || phase === "finale" ? "gece" : "mavi"} />}
      <Curtain at={phase === "present" ? "off" : view.room.award?.step === "drum" && phase === "award" ? "closed" : "side"} />
      <div className="wipe" key={"w" + key} aria-hidden>{COL.map((c) => <i key={c} style={{ background: c }} />)}</div>
      <div className="scene" key={key}>
        {phase === "lobby" && <Lobby view={view} />}
        {phase === "intro" && <Intro view={view} />}
        {phase === "wheel" && (view.room.inOrder ? <NextUp view={view} /> : <Wheel view={view} room={room} />)}
        {phase === "guess" && <Guess view={view} />}
        {phase === "present" && <Present view={view} code={code} token={token} laser={laser} splat={splat} />}
        {phase === "applause" && <Applause view={view} clap={clap} />}
        {phase === "score" && <Score key={view.room.presenterId} view={view} />}
        {phase === "voteIntro" && <Title t={t("Oylama başlıyor")} s={t("Telefonlar ele. Oylar gizli, kendine oy vermek yok.")} />}
        {phase === "vote" && <Vote view={view} />}
        {phase === "awardsIntro" && <Title t={t("Ve şimdi ödül töreni")} s={t("Zarflar mühürlü, jüri tarafsız, kupalar parlak.")} drum />}
        {phase === "award" && <Award view={view} room={room} taps={taps} />}
        {phase === "game" && view.room.game && <GameS view={view} room={room} party={party} splat={splat} taps={taps} />}
        {phase === "finale" && <Finale view={view} />}
      </div>
      {phase !== "score" && <div className="floats" aria-hidden>{floats.map((f) => <i key={f.id} style={{ left: phase === "present" ? `${f.x < 50 ? f.x * 0.12 : 89 + (f.x - 50) * 0.13}%` : `${f.x}%`, "--s": f.s, animationDelay: f.d + "s" } as CSSProperties}><Emo e={f.e} /></i>)}</div>}
      {phase !== "lobby" && phase !== "present" && <Corner />}
      <Midnight />
      {dj && <p className="dj" key={dj.k}><Emo e={dj.e} />{dj.t}</p>}
      {toast && <p className="toast" role="alert">{toast}</p>}
      {!mini && <div className="ctl">
        <button aria-label={t("Geri")} onClick={() => go("back")}><Emo e="i-geri" /></button>
        <button className="hot" onClick={() => go("next")}>{nextLabel(view)}</button>
        {phase === "game" && view.room.game?.step === "reveal" && <button onClick={() => room.act("game", { kind: view.room.game!.kind }).catch((e) => say(e.message))}>{t("Bir tur daha")}</button>}
        {canPlay(view.room) && <button onClick={() => setMenu("game")}><Emo e="🎮" />{t("Oyun")}</button>}
        <button aria-label={t("Menü")} onClick={() => setMenu("flow")}><List weight="bold" size={22} /></button>
        <button aria-label={mute ? t("Sesi aç") : t("Sesi kapat")} onClick={() => { setMuted(!mute); setMute(!mute); }}>{mute ? <SpeakerSlash weight="fill" size={22} /> : <Emo e="🔊" />}</button>
      </div>}
      {menu && <Menu first={menu} view={view} room={room} close={() => setMenu(false)} say={say} />}
    </main>
  );
}

/* ---------- Yeni yıl saati ---------- */
const newYear = () => { const n = new Date(); return new Date(n.getMonth() < 6 ? n.getFullYear() : n.getFullYear() + 1, 0, 1).getTime(); };
function Clock() {
  useTick(1000);
  const left = newYear() - Date.now();
  const p = (n: number) => String(Math.floor(n)).padStart(2, "0");
  if (left <= 0 || left > 86400000) return null;
  return <div className="clock"><small>{t("Yeni yıla")}</small><b>{p(left / 3600000)}:{p((left / 60000) % 60)}:{p((left / 1000) % 60)}</b></div>;
}
const Corner = () => <div className="corner"><Clock /><Logo live /></div>;
function Midnight() {
  useTick(200);
  const left = newYear() - Date.now();
  const s = Math.ceil(left / 1000);
  const count = left > 0 && s <= 10;
  const party = left <= 0 && left > -20000;
  useEffect(() => { if (count) sfx.ding(); }, [count, s]);
  useEffect(() => {
    if (!party) return;
    sfx.fanfare(); sfx.applause(5);
    const t = setInterval(() => boom(true), 900);
    return () => clearInterval(t);
  }, [party]);
  if (!count && !party) return null;
  return <div className="midnight">{count ? <b key={s}>{s}</b> : <><h1>{t("Hoş geldin")}</h1><b>{new Date().getFullYear()}</b></>}</div>;
}

/* ---------- Sahneler ---------- */
function Title({ t, s, drum }: { t: string; s?: string; drum?: boolean }) {
  useEffect(() => { if (!drum) { sfx.jingle(); return; } const stop = sfx.drumroll(); const x = setTimeout(stop, 2200); return () => { clearTimeout(x); stop(); }; }, [drum]);
  return <div className="title"><Props list={drum ? ["waddly-kupa", "✉️", "ayi-davul", "kedi-kupa", "⭐", "⭐"] : ["🗳️", "kedi-sus", "cay-sus", "🗳️", "⭐", "⭐"]} /><h1>{t.split(" ").map((w, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>)}</h1>{s && <p>{s}</p>}</div>;
}

function Lobby({ view }: { view: View }) {
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const n = useRef(view.players.length);
  useEffect(() => {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    const origin = local && view.lan ? `http://${view.lan}:${location.port || 80}` : location.origin;
    const u = `${origin}/${view.room.code}`;
    setUrl(u);
    QRCode.toString(u, { type: "svg", margin: 1, color: { dark: "#0C1033", light: "#FFF3DC" } }).then(setQr);
  }, [view.lan, view.room.code]);
  useEffect(() => { if (view.players.length > n.current) sfx.pop(); n.current = view.players.length; }, [view.players.length]);
  const readyN = view.players.filter((p) => p.slideCount).length;
  return (
    <div className="lobby">
      <header><Logo /><h1>{view.room.title}</h1></header>
      <div className="lobby-l">
        <div className="qr-w"><Bulbs x={11} y={11} /><div className="qr" dangerouslySetInnerHTML={{ __html: qr }} /></div>
        <p className="lobby-u">{url.replace(/^https?:\/\//, "")}</p>
      </div>
      <div className="lobby-r">
        <div className="lobby-h"><h2>{view.players.length ? t("Bu gecenin konukları") : t("Kodu okut, sahneye çık")}</h2>{view.players.length > 0 && <p className="lobby-n">{readyN === view.players.length ? t("Bütün sunumlar hazır") : t("{0} / {1} sunum hazır", readyN, view.players.length)}</p>}</div>
        {!view.players.length && <div className="lobby-e"><Emo e="grup" /></div>}
        <ul className={"cast" + (view.players.length > 8 ? " many" : "") + (view.players.length > 12 ? " cok" : "")}>{view.players.map((p) => (
          <li key={p.id} style={{ "--c": p.color } as CSSProperties}><Avatar p={p} />{p.slideCount > 0 && <em><Emo e="✅" /></em>}<div><b>{p.name}</b><span>{p.open ? t("Telefonu bekleniyor") : p.nick || t("Sürpriz konuk")}</span></div></li>
        ))}</ul>
      </div>
    </div>
  );
}

function Intro({ view }: { view: View }) {
  const [i, setI] = useState(-1);
  const n = view.players.length;
  useEffect(() => {
    if (i < 0) sfx.jingle(); else if (i < n) sfx.whoosh(); else { sfx.fanfare(); boom(); }
    if (i >= n) return;
    const t = setTimeout(() => setI(i + 1), i < 0 ? 3200 : 2100);
    return () => clearTimeout(t);
  }, [i, n]);
  const p = view.players[i];
  if (i < 0) return <div className="title pre"><Props list={["waddly-goster", "cay-goster", "kedi-el", "ayi-goster", "⭐", "⭐"]} /><p>{t("{0} iftiharla sunar", MARKA.tam)}</p><h1><span>{view.room.title}</span></h1></div>;
  if (p) return <div className={"roll r" + (i % 2)} key={p.id} style={{ "--c": p.color } as CSSProperties}><Avatar p={p} /><div><h1>{p.name}</h1><p>{p.nick || t("Sürpriz konuk")}</p></div></div>;
  return <div className="title"><h1><span>{t("Yayındayız")}</span></h1><div className="row-a">{view.players.map((q, k) => <Avatar key={q.id} p={q} style={{ "--i": k } as CSSProperties} />)}</div></div>;
}

const SPIN = 5000;
/** Sırayla gidilen gecede çarkın yerine: sıradaki sunucu */
function NextUp({ view }: { view: View }) {
  const list = waiting(view.room, view.players), p = list[0];
  useEffect(() => { if (p) sfx.fanfare(); }, [p?.id]);
  if (!p) return <div className="title"><h1><span>{t("Herkes sahneye çıktı")}</span></h1><p>{t("Şimdi oylama zamanı.")}</p></div>;
  return (
    <div className="siradaki">
      <div className="roll r0" style={{ "--c": p.color } as CSSProperties}><Avatar p={p} /><div><p>{t("{0}. sunum", view.room.presented.length + 1)}</p><h1>{p.name}</h1>{p.nick && <p>{p.nick}</p>}</div></div>
      {list.length > 1 && <p className="siradaki-q">{t("Sonra {0}", list[1].name)}{list.length > 2 && t(", ardından {0} sunum daha", list.length - 2)}</p>}
    </div>
  );
}

function Wheel({ view, room }: { view: View; room: Room }) {
  const w = view.room.wheel;
  const list = (w ? w.ids : waiting(view.room, view.players).map((p) => p.id)).map((id) => view.players.find((p) => p.id === id)).filter(Boolean) as Player[];
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const n = Math.max(1, list.length), a = 360 / n;
  const { serverNow } = room;
  const spinAt = w?.spinAt, win = w?.ids.indexOf(w.winner) ?? 0;
  useEffect(() => {
    if (!spinAt) { setDone(false); return; }
    const jitter = ((spinAt % 100) / 100 - 0.5) * a * 0.7;
    const end = 360 * 6 - (win + 0.5) * a + jitter;
    let raf = 0, last = 0;
    const step = () => {
      const k = Math.min(1, Math.max(0, (serverNow() - spinAt) / SPIN));
      const rot = end * (1 - Math.pow(1 - k, 3.4));
      if (ref.current) ref.current.style.setProperty("--rot", rot + "deg");
      const cell = Math.floor(rot / (n > 3 ? a : 45));
      if (cell !== last && k < 1) { last = cell; sfx.tick(); }
      if (k < 1) raf = requestAnimationFrame(step); else { setDone(true); sfx.ding(); boom(); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [spinAt, win, a, n, serverNow]);
  const winner = done && view.players.find((p) => p.id === w?.winner);
  const bg = `conic-gradient(${list.map((p, i) => `${p.color} ${i * a}deg ${(i + 1) * a}deg`).join(",") || "#FFC81E 0 360deg"})`;
  return (
    <div className="wheel-s">
      <div className="wheel-w"><span className="pin" /><span className="ring">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 15}deg)` }} />)}</span>
        <div className="wheel" ref={ref} style={{ background: bg }}>
          {list.map((p, i) => <div key={p.id} className="wseg" style={{ transform: `rotate(${(i + 0.5) * a}deg)` }}><Avatar p={p} /><b>{p.name}</b></div>)}
        </div>
        <span className="gloss" /><span className="hub"><Emo e="⭐" /></span>
      </div>
      <div className="wheel-t">
        {winner ? <div className="wwin" key="win"><p>{t("Sahne senin")}</p><h1>{winner.name}</h1><span>{winner.nick}</span></div>
          : <div><h1>{w ? t("Dönüyor…") : list.length ? t("Sıradaki kim?") : t("Herkes sahneye çıktı")}</h1><p>{list.length ? t("{0} sunum bekliyor", list.length) : t("Şimdi oylama zamanı.")}</p></div>}
      </div>
    </div>
  );
}

function Guess({ view }: { view: View }) {
  const g = view.room.guess!;
  const p = view.players.find((x) => x.id === view.room.presenterId);
  const others = view.players.filter((x) => x.id !== p?.id);
  useEffect(() => { g.open ? sfx.whoosh() : (sfx.ding(), boom()); }, [g.open]);
  return (
    <div className="guess-s">
      <header><Avatar p={p} /><div><p>{t("{0} hakkında ne biliyorsun?", p?.name)}</p><h1>{g.q}</h1></div></header>
      <div className={"gopts n" + g.options.length}>{g.options.map((o, i) => (
        <div key={i} className={g.open ? "" : i === g.answer ? "right" : "wrong"}><i>{"ABCD"[i]}</i><span>{o}</span>{g.tally && <b>{t("{0} kişi", g.tally[i])}</b>}</div>
      ))}</div>
      <Voters all={others} done={view.guessed} text={g.open ? t("tahmin etti") : ""} />
    </div>
  );
}

const Voters = ({ all, done, text }: { all: Player[]; done: string[]; text: string }) => (
  <footer className="voters">{all.map((p) => <Avatar key={p.id} p={p} className={done.includes(p.id) ? "in" : ""} />)}
    {text && <p>{all.length > 0 && done.length >= all.length ? t("Herkes tamam!") : t("{0} / {1} kişi {2}", done.length, all.length, text)}</p>}</footer>
);

const FILLER = [
  t("Stüdyoda çerez stokları kritik seviyede"),
  t("Tepkinizi telefonunuzdan yollayın, ekranda uçuşsun"),
  t("Uzmanlar uyardı: yeni yılda spora başlama kararı bulaşıcı"),
  t("Son dakika haberi göndermek için telefonunuza bakın"),
];
function Band({ view }: { view: View }) {
  const texts = useMemo(() => {
    const t = view.tickers.slice(-10).reverse().map((x) => `${x.text} (${x.by})`);
    return t.length >= 3 ? t : [...t, ...FILLER];
  }, [view.tickers]);
  const latest = useRef(texts);
  latest.current = texts;
  // Yeni haber, akan yazı turunu tamamlayınca devreye girer; ortada zıplamaz
  const [shown, setShown] = useState(texts);
  const len = shown.join("").length + shown.length * 6;
  return (
    <div className="band"><b>{t("Son dakika")}</b>
      <div className="band-w"><p style={{ animationDuration: `${Math.max(14, len * 0.17)}s` }} onAnimationIteration={() => setShown(latest.current)}>{shown.map((t, i) => <span key={i}>{t}</span>)}</p></div>
      <Clock />
    </div>
  );
}

function Present({ view, code, token, laser, splat }: { view: View; code: string; token: string; laser: { x: number; y: number } | null; splat: RefObject<((e: Hit) => void) | null> }) {
  const p = view.players.find((x) => x.id === view.room.presenterId);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [err, setErr] = useState("");
  const pid = p?.id;
  useEffect(() => {
    if (!pid) return;
    api<Deck>("/" + code, token, { op: "getDeck", player: pid }).then((d) => {
      setDeck(d);
      d.slides.flatMap((s) => s.photos || []).forEach((u) => { new Image().src = u; });
    }).catch((e) => setErr(e.message));
  }, [pid, code, token, p?.deckAt]);
  const s = deck?.slides[Math.min(view.room.slide, deck.slides.length - 1)];
  const first = useRef(true);
  useEffect(() => {
    if (!deck) return;
    if (first.current) { first.current = false; if (view.room.slide > 0 || !playIntro(deck.intro)) sfx.applause(2); return; }
    sfx.whoosh();
    if (s?.sound) { playSound(s.sound); if (s.sound === "konfeti") boom(true); }
  }, [s?.id, Boolean(deck)]); // eslint-disable-line
  const live = view.room.live?.id === s?.id ? view.room.live : undefined;
  const opened = Boolean(live && !live.open), got = view.live?.by.length || 0, had = useRef(0);
  useEffect(() => { if (opened) { sfx.ding(); sfx.applause(2); boom(); } }, [opened]);
  useEffect(() => { if (got > had.current) sfx.pop(); had.current = got; }, [got]);
  return (
    <div className="present">
      <div className="frame">
        {s ? <SlideView key={s.id} slide={s} live={live && { slide: live, data: view.live }} /> : <div className="title"><h1><span>{err || (deck ? t("Serbest kürsü") : t("Hazırlanıyor…"))}</span></h1>{deck && <p>{t("{0} slaytsız geldi, doğaçlama yapıyor.", p?.name)}</p>}</div>}
        <Splats hit={splat} />
        {laser && <div className="beam" aria-hidden><i style={{ left: laser.x * 100 + "%", top: laser.y * 100 + "%" }} /></div>}
      </div>
      {deck && deck.slides.length > 1 && <div className="steps" aria-hidden>{deck.slides.map((x, i) => <i key={x.id} className={i <= view.room.slide ? "on" : ""} />)}</div>}
      {!live && <div className="lower"><Avatar p={p} /><div><b>{p?.name}</b><span>{p?.nick || t("Sürpriz konuk")}</span></div></div>}
      <Band view={view} />
    </div>
  );
}

const LEVELS = [t("Biraz canlanın"), t("Isınıyoruz"), t("Komşular uyandı"), t("Stüdyo sallanıyor"), t("Tarihi alkış!")];
function Applause({ view, clap }: { view: View; clap: { current: number } }) {
  // Alkış ölçer: telefonlardan gelen tepkiler ibreyi doldurur
  const from = useRef(clap.current);
  useTick(200);
  const v = Math.min(1, (clap.current - from.current) / Math.max(20, view.players.length * 14));
  const full = v >= 1;
  useEffect(() => { if (full) { sfx.fanfare(); boom(true); } }, [full]);
  const p = view.players.find((x) => x.id === view.room.presenterId);
  useEffect(() => { sfx.applause(4); boom(); }, []);
  return <div className="roll clap" style={{ "--c": p?.color } as CSSProperties}><Avatar p={p} /><div><p>{t("Kocaman bir alkış")}</p><h1>{p?.name}</h1><div className="meter" style={{ "--v": v } as CSSProperties}><i /></div><p>{LEVELS[Math.min(4, Math.floor(v * 4))]}</p></div></div>;
}

/** Karne: puan levhaları küçükten büyüğe tek tek açılır, sonra ortalama */
function Score({ view }: { view: View }) {
  const { room, players } = view;
  const p = players.find((x) => x.id === room.presenterId);
  const card = cardOf(room), open = Boolean(card), jury = onPhone(players).filter((x) => x.id !== p?.id);
  const rows = Object.entries(card?.by || {}).map(([id, n]) => ({ p: players.find((x) => x.id === id), n })).sort((a, b) => a.n - b.n);
  const total = rows.length;
  const [shown, setShown] = useState(0);
  const heard = useRef(view.scored.length);
  useEffect(() => { sfx.whoosh(); }, []);
  useEffect(() => { if (view.scored.length > heard.current) sfx.pop(); heard.current = view.scored.length; }, [view.scored.length]);
  useEffect(() => {
    if (!open) { setShown(0); return; }
    if (!total) { sfx.sad(); return; }
    if (shown > total) { sfx.fanfare(); boom(true); return; }
    const t = setTimeout(() => { sfx.ding(); setShown(shown + 1); }, shown === 0 ? 500 : shown === total ? 1100 : 650);
    return () => clearTimeout(t);
  }, [open, total, shown]);
  if (!card) return (
    <div className="score">
      <header><Avatar p={p} /><div><h1>{t("{0} kaç puan?", p?.name)}</h1><p>{t("Telefonundan 1 ile 10 arası puan ver, istersen damga bas.")}</p></div></header>
      <ul className="pads">{jury.map((x) => <li key={x.id} className={view.scored.includes(x.id) ? "in" : ""}><b>?</b><Avatar p={x} /></li>)}</ul>
      <p className="score-n">{view.scored.length >= jury.length ? t("Bütün levhalar hazır!") : t("{0} / {1} levha hazır", view.scored.length, jury.length)}</p>
    </div>
  );
  if (!total) return <div className="title"><h1><span>{t("Jüri sustu")}</span></h1><p>{t("Kimse puan vermedi. {0} alkışla yetinecek.", p?.name)}</p></div>;
  const done = shown > total;
  const best = Math.max(0, ...Object.values(card.stamps)), stamp = STAMPS.find((s) => best > 0 && card.stamps[s.id] === best);
  const all = Object.values(room.cards || {}).filter((c) => c.avg > 0), rank = all.filter((c) => c.avg > card.avg).length + 1;
  return (
    <div className="score open">
      <header><Avatar p={p} /><div><h1>{p?.name}</h1><p>{done ? (all.length < 2 ? t("Gecenin ilk karnesi") : rank === 1 ? t("Gecenin zirvesinde!") : t("Şu an {0}. sırada", rank)) : t("Levhalar açılıyor…")}</p></div>
        {done && <strong key="avg">{fmt(card.avg)}{stamp && <em><Emo e={stamp.emoji} />{stamp.name}</em>}</strong>}</header>
      <ul className="pads">{rows.map((r, i) => <li key={r.p?.id || i} className={i < shown ? "up" : ""}><b>{i < shown ? r.n : "?"}</b><Avatar p={r.p} /></li>)}</ul>
    </div>
  );
}

function Vote({ view }: { view: View }) {
  const list = ballots(view.room), cat = list[view.room.catIndex];
  const n = useRef(view.voted.length);
  useEffect(() => { sfx.whoosh(); }, []);
  useEffect(() => { if (view.voted.length > n.current) sfx.pop(); n.current = view.voted.length; }, [view.voted.length]);
  return (
    <div className="vote-s">
      <Frame cat={cat} text={t("{0}. ödül", view.room.catIndex + 1)} />
      <div><small>{t("Kategori {0} / {1}", view.room.catIndex + 1, list.length)}</small><h1>{cat.title}</h1><p>{cat.desc}</p></div>
      <Voters all={onPhone(view.players)} done={view.voted} text={t("oy verdi")} />
    </div>
  );
}

/* ---------- Ödül ---------- */
function Award({ view, room, taps }: { view: View; room: Room; taps: Record<string, number> }) {
  const aw = view.room.award!;
  const cat = findCat(view.room, aw.id)!;
  if (aw.step === "drum") return <Drum view={view} cat={cat} />;
  if (aw.step === "duel") return <DuelS view={view} room={room} taps={taps} cat={cat} />;
  return <Reveal view={view} cat={cat} />;
}

function Drum({ view, cat }: { view: View; cat: Category }) {
  const list = nominees(view.room, view.players, cat);
  const [hot, setHot] = useState(0);
  useEffect(() => {
    let stop = () => {};
    const a = setTimeout(() => { stop = sfx.drumroll(); }, 1100);
    const t = setInterval(() => setHot((h) => (list.length < 2 ? 0 : (h + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length)), 130);
    return () => { clearTimeout(a); clearInterval(t); stop(); };
  }, [list.length]);
  return (
    <div className="drum">
      <Bulbs x={26} y={12} />
      <Frame cat={cat} text={t("Zarf açılıyor")} />
      <h1>{cat.title}</h1><p>{cat.desc}</p>
      <div className="row-a">{list.map((p, i) => <Avatar key={p.id} p={p} className={i === hot ? "hot" : ""} />)}</div>
    </div>
  );
}

function DuelS({ view, room, taps, cat }: { view: View; room: Room; taps: Record<string, number>; cat: Category }) {
  useTick(100);
  const d = view.room.duel!;
  const now = room.serverNow();
  const s = now < d.startAt ? Math.ceil((d.startAt - now) / 1000) : Math.max(0, Math.ceil((d.endAt - now) / 1000));
  const on = now >= d.startAt && now < d.endAt;
  const get = (id: string) => Math.max(taps[id] || 0, view.taps[id] || 0);
  const max = Math.max(40, ...d.ids.map(get));
  useEffect(() => { on ? sfx.tick() : sfx.ding(); }, [s, on]);
  return (
    <div className="duel-s">
      <header><p>{cat.title}</p><h1>{now < d.startAt ? t("Eşitlik! Telefonlar hazır") : on ? t("Bas bas bas!") : t("Süre doldu")}</h1></header>
      <div className="lanes">{d.ids.map((id) => {
        const p = view.players.find((x) => x.id === id);
        return <div key={id} style={{ "--c": p?.color, "--v": get(id) / max } as CSSProperties}><Avatar p={p} /><span className="lane"><i /></span><b>{get(id)}</b></div>;
      })}</div>
      <b className="secs">{on || now < d.startAt ? s : t("Zarf geliyor")}</b>
    </div>
  );
}

function Reveal({ view, cat }: { view: View; cat: Category }) {
  const r = view.room.results[cat.id];
  const wins = (r?.winners || []).map((id) => view.players.find((p) => p.id === id)).filter(Boolean) as Player[];
  const none = !wins.length;
  useEffect(() => {
    if (none) { sfx.sad(); return; }
    sfx.fanfare(); sfx.applause(4);
    boom(true);
    const a = setTimeout(() => boom(), 900), b = setTimeout(() => boom(), 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [none]);
  if (none) return <div className="title"><h1><span>{t("Jüri kararsız kaldı")}</span></h1><p>{t("Kimse oy vermedi. {0} seneye devrediyor.", cat.title)}</p></div>;
  if (cat.id === "juri") return (
    <div className="jury"><h1>{cat.title}</h1><p>{cat.desc}</p>
      <ul>{wins.map((p, i) => <li key={p.id} style={{ "--i": i } as CSSProperties}><Avatar p={p} /><div><b>{p.name}</b><span>{r.titles?.[p.id]}</span></div></li>)}</ul>
    </div>
  );
  const unit = cat.id === "kahin" ? t("doğru") : cat.id === "reyting" || (cat.id === "sunum" && hasCards(view.room)) ? t("puan") : t("oy");
  const rest = Object.entries(r.counts).sort((a, b) => b[1] - a[1]);
  return (
    <div className="reveal">
      <div className="spot" aria-hidden />
      <div className={"win-a n" + Math.min(3, wins.length)}><Frame cat={cat} text={cat.title}><span className="frm-w">{wins.map((p) => <Avatar key={p.id} p={p} />)}</span></Frame><AwardArt cat={cat} /></div>
      <div className="win-t">
        <p>{cat.title}</p>
        <h1 className={wins.length > 1 ? "multi" : ""}>{listNames(wins.map((p) => p.name))}</h1>
        {wins.length === 1 && wins[0].nick && <span>{wins[0].nick}</span>}
        {r.byDuel && <em><Emo e="kedi-kupa" />{t("Düelloyu kazandı")}</em>}
        <ul>{rest.map(([id, n]) => { const p = view.players.find((x) => x.id === id); return p && <li key={id}><Avatar p={p} />{fmt(n)} {unit}</li>; })}</ul>
      </div>
    </div>
  );
}

function Finale({ view }: { view: View }) {
  useEffect(() => { sfx.fanfare(); sfx.applause(6); boom(true); const t = setInterval(() => boom(), 4500); return () => clearInterval(t); }, []);
  const ids = [...view.room.categories.map((c) => c.id), "kahin", "reyting", "juri"];
  const rows = ids.flatMap((id) => {
    const r = view.room.results[id], c = findCat(view.room, id)!;
    return (r?.winners || []).flatMap((w) => { const p = view.players.find((x) => x.id === w); return p ? [{ k: id + w, c, p, t: r.titles?.[w] || c.title }] : []; });
  });
  return (
    <div className="finale">
      <img className="fin-g" src="/k/grup.webp" alt="" />
      <h1>{rows.length ? t("Yılın kazananları") : t("İyi ki geldiniz")}</h1>
      <ul className={rows.length > 8 ? "many" : ""}>{rows.map((r, i) => <li key={r.k} style={{ "--i": i } as CSSProperties}><Avatar p={r.p} /><div><b>{r.p.name}</b><span>{r.t}</span></div><AwardArt cat={r.c} /></li>)}</ul>
      <p>{t("Kartınız telefonunuzda. Mutlu yıllar!")}</p>
    </div>
  );
}
