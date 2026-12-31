"use client";
import { sade, t } from "@/lib/dil";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, keep, shrink, uploadImage, useRoom, useTick } from "@/lib/client";
import { CHARS, EMOJIS, STAMPS, charOf } from "@/lib/defaults";
import { ballots, cardOf, findCat, fmt, nextLabel, nominees } from "@/lib/flow";
import { MARKA } from "@/lib/marka";
import { SLIDE_SOUNDS } from "@/lib/sahne";
import type { Category, Deck, Player, View } from "@/lib/types";
import { DilSec } from "./Kapi";
import { AwardArt, Avatar, Bars, Emo, Logo, emojiSrc } from "./bits";
import { GameP, SoundPad } from "./PhoneGame";
import { Firlat } from "./Firlat";
import { SlideView } from "./SlideView";

type Room = ReturnType<typeof useRoom>;
export type Guest = { code: string; token: string; room: Room; view: View; me: Player };

export const Phone = ({ code }: { code: string }) => <Session code={code}>{(g) => <Show {...g} />}</Session>;

/** Konuğun kimliği: girişi yoksa sorar, varsa içeriği verir. Telefon ve hazırlık sayfası ortak kullanır. */
export function Session({ code, prep, children }: { code: string; prep?: boolean; children: (g: Guest) => ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Hazırlık sayfasındaki kişiye özel kare: # sonrası sunucuya gitmez, okunur okunmaz adresten silinir
    const own = location.hash.match(/^#ben=([0-9a-f]{32})$/)?.[1];
    if (own) { keep.set("me:" + code, own); history.replaceState(null, "", location.pathname); }
    setToken(keep.get("me:" + code)); setReady(true);
  }, [code]);
  if (!ready) return null;
  return <Inner key={token || "-"} code={code} prep={prep} render={children} token={token} setToken={(t) => { t ? keep.set("me:" + code, t) : keep.del("me:" + code); setToken(t); }} />;
}

function Inner({ code, prep, render, token, setToken }: { code: string; prep?: boolean; render: (g: Guest) => ReactNode; token: string | null; setToken: (t: string | null) => void }) {
  const room = useRoom(code, token);
  const { view, error } = room;
  useEffect(() => { if (token && view && !view.me) setToken(null); }, [token, view, setToken]);

  if (!view) return (
    <main className="phone center"><Bars /><Logo />
      {error ? <><p className="err">{error.message}</p><a className="btn" href="/">{t("Ana sayfa")}</a></> : <p>{t("Yayına bağlanılıyor…")}</p>}
    </main>
  );
  const me = view.me && view.players.find((p) => p.id === view.me!.id);
  if (!token || !me) return <Join code={code} prep={prep} view={view} done={setToken} />;
  return <>{render({ code, token, room, view, me })}</>;
}

function Join({ code, prep, view, done }: { code: string; prep?: boolean; view: View; done: (t: string) => void }) {
  const [name, setName] = useState(""), [nick, setNick] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  // Yazdığı ad stüdyoda varsa bu bir geri dönüş: unvan sorma, o olduğunu onaylat
  const old = view.players.find((p) => sade(p.name) === sade(name));
  const here = (list: Player[], title: string, sub: string) => list.length > 0 && <section className="here"><h2>{title}</h2><p>{sub}</p><div>{list.map((p) => <button type="button" key={p.id} aria-pressed={old?.id === p.id} onClick={() => { setName(p.name); setErr(""); }}><Avatar p={p} />{p.name}</button>)}</div></section>;
  return (
    <main className="phone join">
      <Bars />
      <div className="join-h"><Logo /><DilSec /></div>
      <h1>{prep ? t("Sunumunu hazırla") : view.room.title}</h1>
      {here(view.players.filter((p) => p.open), t("Sen kimsin?"), t("Yerin hazır, adına dokun."))}
      <form onSubmit={async (e) => {
        e.preventDefault(); setErr(""); setBusy(true);
        try { done((await api("/" + code, null, { op: "join", name, nick })).token); } catch (x: any) { setErr(x.message); setBusy(false); }
      }}>
        <label className="field"><span>{t("Adın")}</span><input required maxLength={18} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></label>
        {(!old || old.open) && <label className="field"><span>{t("Ekranda çıkacak unvanın (istersen)")}</span><input maxLength={32} placeholder={t("Plan iptal etme uzmanı")} value={nick} onChange={(e) => setNick(e.target.value)} autoComplete="off" /></label>}
        <small>{old?.open ? (old.slideCount ? t("Sunumun hazır, {0} slayt.", old.slideCount) : t("Yerin ayrıldı, katılabilirsin.")) : old ? t("{0} zaten içeride. Sensen ev sahibine “Yeniden girsin” dedirt, değilsen soyadının ilk harfini ekle.", old.name) : prep ? t("Hazırlığın bitince sayfadaki kareyi telefonunla okut, parti gecesi oradan girersin.") : t("Sunumun varsa oradaki adını yaz.")}</small>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn big" disabled={busy || Boolean(old && !old.open)}>{busy ? t("Bağlanıyor…") : old && !old.open ? t("Bu ad dolu") : old ? t("{0} olarak katıl", old.name) : prep ? t("Hazırlığa başla") : t("Yayına katıl")}</button>
      </form>
      {here(view.players.filter((p) => !p.open), t("Stüdyodakiler"), t("Şu an içeride olanlar."))}
    </main>
  );
}

function Show({ code, token, room, view, me }: Guest) {
  const { phase } = view.room;
  const [tab, setTab] = useState<"me" | "news">("me");
  const [editing, setEditing] = useState(false);
  const remote = view.room.remote.includes(me.id);
  const backstage = phase === "lobby" || editing;
  const canEdit = ["intro", "wheel", "guess", "present", "applause"].includes(phase) && view.room.presenterId !== me.id;
  useEffect(() => { if (editing && !canEdit) setEditing(false); }, [editing, canEdit]);

  // Gece boyunca telefon ekranı kararmasın
  useEffect(() => {
    if (phase === "lobby") return;
    let lock: any;
    const get = () => (navigator as any).wakeLock?.request("screen").then((l: any) => (lock = l)).catch(() => {});
    get();
    const vis = () => document.visibilityState === "visible" && get();
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); lock?.release?.(); };
  }, [phase === "lobby"]);

  return (
    <main className={"phone" + (remote ? " has-remote" : "") + (backstage ? "" : " live")}>
      <header className="top"><Logo live={phase !== "lobby"} /><button className="who" onClick={() => { setTab("me"); if (!backstage && canEdit) setEditing(true); }}><span>{me.name}</span><Avatar p={me} /></button></header>
      {room.error && <p className="err" role="alert">{room.error.message}</p>}
      {backstage ? (
        <>
          {editing && <button className="btn wide" onClick={() => setEditing(false)}>{t("Yayına dön")}</button>}
          {phase === "lobby" && <Waiting code={code} me={me} view={view} />}
          <nav className="tabs">
            {([["me", t("Profilim"), "i-kisi"], ["news", t("Haber"), "i-ses"]] as const).map(([k, n, I]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}><Emo e={I} />{n}</button>)}
          </nav>
          {tab === "me" && <Profile code={code} token={token} me={me} room={room} />}
          {tab === "news" && <section className="card"><h2>{t("Son dakika haberi gönder")}</h2><p>{t("Sunumlar sırasında TV'nin alt bandında akar.")}</p><News room={room} /></section>}
        </>
      ) : (
        <Live view={view} me={me} room={room} code={code} token={token} />
      )}
      {remote && !editing && !(phase === "present" && view.room.presenterId === me.id) && <Remote view={view} room={room} />}
    </main>
  );
}

/** Lobide telefonun tek işi beklemek; sunum hazırlığı ayrı linkte */
function Waiting({ code, me, view }: { code: string; me: Player; view: View }) {
  return (
    <section className="ready">
      <p>{me.slideCount ? t("Hazırsın {0}. Yayını bekle.", me.name) : t("Hoş geldin {0}!", me.name)}</p>
      <small>{t("{0}{1} kişi stüdyoda.", me.slideCount ? t("Sunumun yüklü, {0} slayt. ", me.slideCount) : t("Henüz sunumun yok. "), view.players.length)}</small>
      <a className={"btn" + (me.slideCount ? " ghost" : "")} href={"/hazirla/" + code}>{me.slideCount ? t("Sunumunu düzenle") : t("Sunumunu hazırla")}</a>
    </section>
  );
}

export function Profile({ code, token, me, room }: { code: string; token: string; me: Player; room: Room }) {
  const [name, setName] = useState(me.name), [nick, setNick] = useState(me.nick);
  const [msg, setMsg] = useState("");
  const photo = async (f?: File) => {
    if (!f) return;
    setMsg(t("Fotoğraf yükleniyor…"));
    try { await room.act("profile", { avatar: await uploadImage(code, token, await shrink(f, 640, true)) }); setMsg(t("Fotoğrafın yayında.")); }
    catch (e: any) { setMsg(e.message); }
  };
  return (
    <section className="card profile">
      <label className="ava-pick"><Avatar p={me} className="xl" /><span className="btn ghost">{me.avatar ? t("Fotoğrafı değiştir") : t("Selfie ekle")}</span>
        <input type="file" accept="image/*" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ""; }} /></label>
      <div className="field"><span>{t("Ya da karakterini seç")}</span><div className="chars">{CHARS.map((c) => <button key={c} aria-label={t("Karakter ") + c} aria-pressed={!me.avatar && charOf(me) === c} onClick={() => room.act("profile", { char: c }).catch((e) => setMsg(e.message))}><Emo e={c} /></button>)}</div></div>
      <label className="field"><span>{t("Adın")}</span><input maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>{t("Unvanın")}</span><input maxLength={32} value={nick} onChange={(e) => setNick(e.target.value)} /></label>
      <button className="btn" onClick={() => room.act("profile", { name, nick }).then(() => setMsg(t("Kaydedildi.")), (e) => setMsg(e.message))}>{t("Kaydet")}</button>
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}

function News({ room }: { room: Room }) {
  const [text, setText] = useState(""), [msg, setMsg] = useState("");
  return (
    <form className="news" onSubmit={async (e) => {
      e.preventDefault();
      if (!text.trim()) return;
      try { await room.act("ticker", { text }); setText(""); setMsg(t("Haber merkeze ulaştı.")); } catch (x: any) { setMsg(x.message); }
    }}>
      <input aria-label={t("Son dakika haberi")} maxLength={90} placeholder={t("Mutfakta çiğ köfte krizi")} value={text} onChange={(e) => { setText(e.target.value); setMsg(""); }} />
      <button className="btn">{t("Gönder")}</button>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}

function EmojiPad({ room }: { room: Room }) {
  const box = useRef<Record<string, number>>({});
  const [pops, setPops] = useState<{ id: number; e: string; x: number }[]>([]);
  const act = room.act;
  useEffect(() => {
    const t = setInterval(() => {
      if (!Object.keys(box.current).length) return;
      const emojis = box.current;
      box.current = {};
      act("react", { emojis }).catch(() => {});
    }, 700);
    return () => clearInterval(t);
  }, [act]);
  return (
    <div className="pad-e">
      {EMOJIS.map((e) => (
        <button key={e} aria-label={t("{0} gönder", e)} onPointerDown={() => {
          box.current[e] = (box.current[e] || 0) + 1;
          navigator.vibrate?.(8);
          const id = Math.random();
          setPops((p) => [...p.slice(-14), { id, e, x: Math.random() * 40 - 20 }]);
          setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 900);
        }}><Emo e={e} />{pops.filter((p) => p.e === e).map((p) => <i key={p.id} style={{ marginLeft: p.x }}><Emo e={e} /></i>)}</button>
      ))}
    </div>
  );
}

function Live({ view, me, room, code, token }: { view: View; me: Player; room: Room; code: string; token: string }) {
  const r = view.room;
  const presenter = view.players.find((p) => p.id === r.presenterId);
  const mine = presenter?.id === me.id;
  const spinning = Boolean(r.wheel && room.serverNow() < r.wheel.spinAt + 5400);
  useTick(300, r.phase === "wheel");

  switch (r.phase) {
    case "intro": return <Big e="waddly-el" t={t("Yayın başlıyor")} s={t("Gözler TV'ye.")} />;
    case "wheel":
      if (r.inOrder && !r.wheel) return <Big e="👏" t={t("Sunumlar bitti")} s={t("Sırada oylama var.")} />;
      if (!r.wheel) return <Big e="waddly-davul" t={t("Çark dönmek üzere")} s={t("Sıradaki sunucu sen olabilirsin.")} />;
      if (spinning) return <Big e="waddly-davul" t={t("Çark dönüyor…")} s={t("Nefesini tut.")} />;
      return mine ? <Big hot e="kedi-el" t={t("Sahne senin!")} s={t("Telefonun kumandan olacak. TV'nin önüne geç.")} /> : <Big e="👏" t={t("Sırada {0}", presenter?.name)} s={t("Emojiler hazır olsun.")} />;
    case "guess": return <Guess view={view} mine={mine} room={room} presenter={presenter} />;
    case "present": return mine
      ? <Clicker view={view} room={room} code={code} token={token} />
      : <div className="stack">{r.live ? <LiveCard key={r.live.id} view={view} room={room} /> : <Big t={presenter?.name || ""} s={t("Sahnede. Tepkini TV'ye yolla.")} />}{!r.noThrow && <Firlat room={room} />}<EmojiPad room={room} /><SoundPad room={room} /><News room={room} /></div>;
    case "applause": return <div className="stack"><Big e={mine ? "waddly-kupa" : "👏"} t={mine ? t("Efsaneydin!") : t("Alkışlar {0} için", presenter?.name || "")} s={mine ? t("Derin nefes. Artık izleyicisin.") : t("Biraz gürültü yap.")} /><EmojiPad room={room} /><SoundPad room={room} /></div>;
    case "score": return <Score key={r.presenterId} view={view} mine={mine} room={room} presenter={presenter} />;
    case "voteIntro": return <Big e="🗳️" t={t("Oylama başlıyor")} s={t("Oylar gizli. Kime verdiğini kimse görmez.")} />;
    case "vote": return <Vote view={view} me={me} room={room} />;
    case "awardsIntro": return <Big e="✉️" t={t("Zarflar mühürlendi")} s={t("Ödül töreni TV'de.")} />;
    case "award": {
      const cat = findCat(r, r.award?.id);
      if (r.award?.step === "duel" && r.duel) return <Duel view={view} me={me} room={room} />;
      const win = r.award?.step === "reveal" && r.results[r.award.id];
      const won = win && win.winners.includes(me.id);
      return <div className="stack">
        {won ? <Big hot e="waddly-kupa" t={t("Kazandın!")} s={win.titles?.[me.id] || cat?.title || ""} /> : <Big cat={cat} t={cat?.title || ""} s={win ? t("Kazanan TV'de.") : t("Zarf açılıyor…")} />}
        <EmojiPad room={room} /><SoundPad room={room} />
      </div>;
    }
    case "game": return <div className="stack"><GameP view={view} me={me} room={room} code={code} token={token} />{r.game?.kind === "zincir" && r.game.step === "reveal" && <EmojiPad room={room} />}</div>;
    case "finale": return <Finale view={view} me={me} />;
    default: return null;
  }
}

const Big = ({ t, s, hot, e, cat }: { t: string; s?: string; hot?: boolean; e?: string; cat?: Category }) => <section className={"bigmsg" + (hot ? " hot" : "")}>{cat ? <AwardArt cat={cat} /> : e && <Emo e={e} />}<h1>{t}</h1>{s && <p>{s}</p>}</section>;

function Guess({ view, mine, room, presenter }: { view: View; mine: boolean; room: Room; presenter?: Player }) {
  const g = view.room.guess!;
  const [pick, setPick] = useState<number | undefined>(view.me?.guess);
  const [err, setErr] = useState("");
  const mineA = pick ?? view.me?.guess;
  if (mine) return <Big e="cay-sus" t={t("Soru senin hakkında")} s={g.open ? t("Belli etme. Herkes tahmin yapıyor.") : t("Cevap açıklandı. Birazdan sahnedesin.")} />;
  return (
    <section className="stack">
      <Big t={g.q} s={g.open ? t("{0} hakkında tahminin?", presenter?.name) : mineA === g.answer ? t("Bildin! Kâhinlik puanı senin.") : t("Olmadı, bir dahakine.")} />
      <div className="opts">{g.options.map((o, i) => (
        <button key={i} disabled={!g.open} aria-pressed={mineA === i} className={!g.open && g.answer === i ? "right" : ""}
          onClick={() => { const old = pick; setPick(i); setErr(""); room.act("guess", { a: i }).catch((e) => { setPick(old); setErr(e.message); }); }}>{o}</button>
      ))}</div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

/** Sunum bitince salonun verdiği karne */
function Score({ view, mine, room, presenter }: { view: View; mine: boolean; room: Room; presenter?: Player }) {
  const card = cardOf(view.room), got = view.me?.score;
  const [n, setN] = useState<number | undefined>(got?.n), [s, setS] = useState<string | undefined>(got?.s);
  const [err, setErr] = useState("");
  if (card) return <Big hot={mine && card.avg > 0} e={mine ? "ayi-kupa" : "noel-goster"} t={card.avg ? `${mine ? t("Karnen") : presenter?.name}: ${fmt(card.avg)}` : t("Jüri sustu")} s={mine ? t("Levhalar TV'de. Kimin kaç verdiğini not al.") : t("Levhalar TV'de açılıyor.")} />;
  if (mine) return <Big e="kedi-sus" t={t("Karnen dolduruluyor")} s={t("Soğukkanlı dur, kimseye rüşvet teklif etme.")} />;
  const send = (num?: number, stamp?: string) => {
    setN(num); setS(stamp); setErr("");
    if (!num) return;
    navigator.vibrate?.(15);
    room.act("score", { player: view.room.presenterId, n: num, s: stamp }).catch((e) => setErr(e.message));
  };
  return (
    <section className="stack score-p">
      <header className="card"><Avatar p={presenter} /><div><h1>{t("{0} kaç puan?", presenter?.name)}</h1><p>{t("Puanın TV'de adınla açılır.")}</p></div></header>
      <div className="nums" role="group" aria-label={t("Puan")}>{Array.from({ length: 10 }, (_, i) => i + 1).map((k) => <button key={k} aria-pressed={n === k} onClick={() => send(k, s)}>{k}</button>)}</div>
      <div className="stamps" role="group" aria-label={t("Damga")}>{STAMPS.map((x) => <button key={x.id} aria-pressed={s === x.id} onClick={() => send(n, s === x.id ? undefined : x.id)}><Emo e={x.emoji} />{x.name}</button>)}</div>
      <p className="muted" role="status">{err || (n ? t("Levhan hazır. Puanlar açılana kadar değiştirebilirsin.") : s ? t("Damga tamam, bir de puan ver.") : t("Bir puana dokun. Damga isteğe bağlı."))}</p>
    </section>
  );
}

/** Sahnedeki slayt izleyiciye soru soruyorsa */
function LiveCard({ view, room }: { view: View; room: Room }) {
  const l = view.room.live!;
  const [pick, setPick] = useState<number | undefined>(undefined), [w, setW] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const mine = pick ?? view.me?.live?.a, words = view.me?.live?.w || [];
  if (l.kind === "mystery") return <Big e={l.open ? "kedi-sus" : "😱"} t={l.open ? l.q || t("Sence bu ne?") : t("Fotoğraf açıldı")} s={l.open ? t("Tahminini bağır.") : t("TV'ye bak.")} />;
  if (l.kind === "cloud") return (
    <section className="card">
      <h2>{l.q || t("Tek kelimeyle?")}</h2>
      {words.length > 0 && <p className="sent">{words.map((x, i) => <span key={i}>{x}</span>)}</p>}
      {words.length < 3 ? <form className="news" onSubmit={async (e) => {
        e.preventDefault(); if (!w.trim() || busy) return; setBusy(true); setErr("");
        try { await room.act("live", { id: l.id, w }); setW(""); } catch (x: any) { setErr(x.message); } setBusy(false);
      }}><input aria-label={t("Kelimen")} maxLength={22} placeholder={t("Bir kelime yaz")} value={w} onChange={(e) => setW(e.target.value)} /><button className="btn" disabled={busy || !w.trim()}>{t("Yolla")}</button></form> : <p>{t("Üç kelimen de ekranda.")}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
  const right = !l.open && l.answer !== undefined && mine === l.answer;
  return (
    <section className="stack">
      <Big t={l.q} s={l.open ? t("Oyunu ver.") : right ? t("Bildin! 50 puan senin.") : mine === undefined ? t("Bu sefer kaçırdın.") : t("Olmadı.")} hot={right} />
      <div className="opts">{l.options!.map((o, i) => <button key={i} disabled={!l.open} aria-pressed={mine === i} className={!l.open && l.answer === i ? "right" : ""} onClick={() => { const old = pick; setPick(i); setErr(""); room.act("live", { id: l.id, a: i }).catch((e) => { setPick(old); setErr(e.message); }); }}>{o}</button>)}</div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

function Clicker({ view, room, code, token }: { view: View; room: Room; code: string; token: string }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [i, setI] = useState(view.room.slide);
  const [done, setDone] = useState(false);
  const touched = useRef(0);
  useEffect(() => { api<Deck>("/" + code, token, { op: "getDeck" }).then(setDeck).catch(() => {}); }, [code, token]);
  // TV'den ya da kumandadan geçilirse telefon da ona uyar
  useEffect(() => { if (Date.now() - touched.current > 1500) setI(view.room.slide); }, [view.room.slide]);
  const n = deck?.slides.length || 0;
  // Hızlı basınca istekler sırayla gider; aradakiler atlanıp son slayta varılır
  const want = useRef<number | null>(null), flying = useRef(false);
  const go = async (k: number) => {
    if (k < 0 || k >= n) return;
    touched.current = Date.now(); setI(k); want.current = k;
    if (flying.current) return;
    flying.current = true;
    while (want.current !== null) { const x = want.current; want.current = null; await room.act("slide", { index: x }).catch(() => {}); touched.current = Date.now(); }
    flying.current = false;
  };
  const s = deck?.slides[i], live = view.room.live?.id === s?.id ? view.room.live : undefined;
  const canOpen = Boolean(live?.secret && live.open);
  const [opening, setOpening] = useState(false);
  useTick(1000);
  const sec = Math.max(0, Math.floor((room.serverNow() - (view.room.presentAt || room.serverNow())) / 1000));
  const spot = useRef(0), beam = useRef<{ x: number; y: number } | null>(null);
  const act = room.act;
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    beam.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    if (Date.now() - spot.current < 160) return;
    spot.current = Date.now();
    api("/" + code, token, { op: "laser", ...beam.current, t: Date.now() }).catch(() => {});
  };
  const [cool, setCool] = useState(false);
  const last = i >= n - 1;
  return (
    <section className="clicker">
      <p className="onair">{t("Yayındasın") + " "}<span>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</span>{n > 0 && <b>{i + 1} / {n}</b>}</p>
      {s && <div className="aim" onPointerDown={point} onPointerMove={(e) => { if (e.buttons || e.pointerType === "touch") point(e); }}><SlideView slide={s} still live={live && { slide: live, data: view.live }} /></div>}
      <small className="muted">{t("Slayta parmağını sürersen TV'de ışık gezer.")}</small>
      {s?.note && <p className="note"><Emo e="📝" />{s.note}</p>}
      {canOpen && <button className="btn hot big" disabled={opening} onClick={() => { setOpening(true); act("reveal", { id: live!.id }).catch(() => {}).finally(() => setOpening(false)); }}>{live!.kind === "poll" ? t("Cevabı göster ({0} oy)", view.live?.by.length || 0) : t("Fotoğrafı aç")}</button>}
      <div className="clicks">
        <button className="btn ghost" onClick={() => go(i - 1)} disabled={i === 0}>{t("Geri")}</button>
        {last ? <button className="btn hot" disabled={done} onClick={() => { setDone(true); room.act("next", { rev: view.room.rev }).finally(() => setTimeout(() => setDone(false), 1500)); }}>{t("Sunumu bitir")}</button>
          : <button className="btn" onClick={() => go(i + 1)}>{t("İleri")}</button>}
      </div>
      <div className="pad-s">{SLIDE_SOUNDS.slice(0, 4).map((x) => <button key={x.id} disabled={cool} onClick={() => { setCool(true); setTimeout(() => setCool(false), 1500); act("sound", { id: x.id }).catch(() => {}); }}><Emo e={x.emoji} /><span>{x.name}</span></button>)}</div>
      {deck?.slides[i + 1] && <div className="nextup"><small>{t("Sıradaki")}</small><SlideView slide={deck.slides[i + 1]} still /></div>}
    </section>
  );
}

function Vote({ view, me, room }: { view: View; me: Player; room: Room }) {
  const cats = ballots(view.room), cat = cats[view.room.catIndex];
  const [pick, setPick] = useState<{ cat: string; id: string } | null>(null);
  const [err, setErr] = useState("");
  const mine = pick?.cat === cat.id ? pick.id : view.me?.vote;
  const list = nominees(view.room, view.players, cat).filter((p) => p.id !== me.id);
  return (
    <section className="vote">
      <header><AwardArt cat={cat} /><div><small>{view.room.catIndex + 1} / {cats.length}</small><h1>{cat.title}</h1><p>{cat.desc}</p></div></header>
      <div className="ballot">{list.map((p) => (
        <button key={p.id} aria-pressed={mine === p.id} onClick={() => {
          setErr(""); setPick({ cat: cat.id, id: p.id }); navigator.vibrate?.(15);
          room.act("vote", { cat: cat.id, target: p.id }).catch((e) => { setPick(null); setErr(e.message); });
        }}><Avatar p={p} /><span>{p.name}</span></button>
      ))}</div>
      {!list.length && <p>{t("Bu kategoride oy verebileceğin kimse yok.")}</p>}
      <p className="muted" role="status">{err || (mine ? t("Oyun sandıkta. Kategori kapanana kadar değiştirebilirsin.") : t("Bir isme dokun."))}</p>
    </section>
  );
}

function Duel({ view, me, room }: { view: View; me: Player; room: Room }) {
  const d = view.room.duel!;
  useTick(100);
  const n = useRef(0);
  const [, draw] = useState(0);
  const now = room.serverNow();
  const act = room.act;
  const on = now >= d.startAt && now < d.endAt;
  const inIt = d.ids.includes(me.id);
  useEffect(() => {
    if (!inIt) return;
    let sent = 0;
    const t = setInterval(() => { if (n.current !== sent) { sent = n.current; act("taps", { n: sent }).catch(() => {}); } }, 350);
    return () => clearInterval(t);
  }, [inIt, act]);
  if (!inIt) return <div className="stack"><Big e="ayi-davul" t={t("Eşitlik var!")} s={t("Dokunma düellosu. Tarafını seç, gaza getir.")} /><EmojiPad room={room} /></div>;
  return (
    <section className="duel-p">
      <h1>{now < d.startAt ? t("Hazır ol") : on ? t("BAS BAS BAS") : t("Bitti!")}</h1>
      <button disabled={!on} onPointerDown={() => { if (on) { n.current++; draw((x) => x + 1); navigator.vibrate?.(6); } }}>
        {now < d.startAt ? Math.ceil((d.startAt - now) / 1000) : n.current}
      </button>
      <p>{on ? t("{0} saniye", Math.ceil((d.endAt - now) / 1000)) : now < d.startAt ? t("En çok dokunan ödülü kapar.") : t("Sonuç TV'de.")}</p>
    </section>
  );
}

function Remote({ view, room }: { view: View; room: Room }) {
  const [busy, setBusy] = useState(false);
  const go = (op: string) => { setBusy(true); room.act(op, { rev: view.room.rev }).catch(() => {}).finally(() => setTimeout(() => setBusy(false), 350)); };
  return (
    <div className="remote" role="toolbar" aria-label={t("Yayın kumandası")}>
      <button className="btn ghost" disabled={busy} onClick={() => go("back")}>{t("Geri")}</button>
      <button className="btn hot" disabled={busy || view.room.phase === "finale"} onClick={() => go("next")}>{nextLabel(view)}</button>
    </div>
  );
}

const awardsOf = (view: View, me: Player) =>
  [...view.room.categories.map((c) => c.id), "kahin", "reyting", "juri"].flatMap((id) => {
    const r = view.room.results[id];
    return r?.winners.includes(me.id) ? [{ cat: findCat(view.room, id)!, title: r.titles?.[me.id] || findCat(view.room, id)!.title }] : [];
  });

function Finale({ view, me }: { view: View; me: Player }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [msg, setMsg] = useState("");
  const won = awardsOf(view, me);
  const key = won.map((w) => w.title).join("|") + me.name + me.avatar + me.char;
  const paint = useCallback(async () => {
    const c = ref.current;
    if (!c) return;
    await document.fonts.ready;
    const x = c.getContext("2d")!;
    const W = 1080, H = 1920;
    const css = getComputedStyle(document.body);
    const disp = css.getPropertyValue("--f-disp") || "sans-serif", body = css.getPropertyValue("--f-body") || "sans-serif";
    const pic = async (src: string) => { const i = new Image(); i.crossOrigin = "anonymous"; i.src = src; try { await i.decode(); return i; } catch { return null; } };
    x.fillStyle = "#1f69ae"; x.fillRect(0, 0, W, H);
    const bg = await pic("/k/z-telefon.webp"); if (bg) x.drawImage(bg, 0, 0, W, H);
    x.textAlign = "center";
    const text = (t: string, y: number, size: number, color: string, font = disp) => {
      x.fillStyle = color;
      do x.font = `${font === disp ? 400 : 700} ${size}px ${font}`; while (x.measureText(t).width > W - 130 && (size -= 3) > 20);
      x.fillText(t, W / 2, y);
    };
    text(`${MARKA.ad} ${MARKA.tema}`, 200, 60, "#F0C338");
    x.save();
    x.beginPath(); x.arc(W / 2, 530, 280, 0, 7); x.fillStyle = "#111"; x.fill(); x.beginPath(); x.arc(W / 2, 530, 270, 0, 7); x.fillStyle = "#F0C338"; x.fill();
    x.beginPath(); x.arc(W / 2, 530, 250, 0, 7); x.fillStyle = "#111"; x.fill(); x.beginPath(); x.arc(W / 2, 530, 240, 0, 7); x.fillStyle = me.color; x.fill(); x.clip();
    let img: HTMLImageElement | null = null;
    img = await pic(me.avatar || emojiSrc(charOf(me)));
    if (img) { const m = me.avatar ? 480 : 440 / Math.max(img.width, img.height) * img.width, h = (m * img.height) / img.width; x.drawImage(img, W / 2 - m / 2, 770 - h, m, h); }
    x.restore();
    text(me.name, 960, 120, "#FFF3DC");
    if (me.nick) text(me.nick, 1030, 44, "#FFF3DC", body);
    for (const [i, w] of won.slice(0, 5).entries()) {
      const y = 1110 + i * 138;
      const ic = (w.cat.img && await pic("/oduller/" + w.cat.img)) || await pic(emojiSrc(w.cat.emoji));
      for (const [dx, c] of [[10, "#111"], [0, i % 2 ? "#EA4B37" : "#F0C338"]] as const) { x.fillStyle = c; x.beginPath(); x.roundRect(70 + dx, y + dx, W - 140, 112, 26); x.fill(); } x.lineWidth = 8; x.strokeStyle = "#111"; x.stroke();
      if (ic) { const k = 100 / Math.max(ic.width, ic.height); x.drawImage(ic, 142 - ic.width * k / 2, y + 56 - ic.height * k / 2, ic.width * k, ic.height * k); }
      text(w.title, y + 76, 46, i % 2 ? "#F5EDD6" : "#111", body);
    }
    if (won.length < 3) { const g = await pic("/k/grup.webp"); if (g) x.drawImage(g, 110, 1400, 860, (860 * g.height) / g.width); }
    text(t("Mutlu yıllar"), 1846, 44, "#F5EDD6");
  }, [key]); // eslint-disable-line
  useEffect(() => { paint(); }, [paint]);

  const share = () => ref.current?.toBlob(async (b) => {
    if (!b) return;
    const f = new File([b], `${MARKA.slug}-${me.name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e: any) { if (e.name === "AbortError") return; } }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = f.name; a.click();
    setMsg(t("Kart indirildi."));
  }, "image/png");
  return (
    <section className="finale-p">
      <h1>{won.length > 1 ? t("{0} ödülle eve dönüyorsun", won.length) : won.length ? t("Bir ödülle eve dönüyorsun") : t("İyi ki geldin")}</h1>
      <canvas ref={ref} width={1080} height={1920} aria-label={t("Paylaşım kartın")} />
      <button className="btn big" onClick={share}>{t("Kartımı paylaş")}</button>
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}
