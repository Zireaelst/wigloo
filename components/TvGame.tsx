"use client";
import { t } from "@/lib/dil";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useRoom, useTick } from "@/lib/client";
import { inGame } from "@/lib/flow";
import { DON_YOL, GAMES, HOLES, SECS, donPlan, isDraw, vurAt, vurPlan } from "@/lib/oyunlar";
import { sfx } from "@/lib/sound";
import type { Player, View } from "@/lib/types";
import { Splats, type Hit } from "./Firlat";
import { Avatar, Bulbs, Emo, listNames } from "./bits";

type Room = ReturnType<typeof useRoom>;
const css = (o: object) => o as CSSProperties;

type Splat = RefObject<((e: Hit) => void) | null>;
export function GameS({ view, room, party, splat, taps }: { view: View; room: Room; party: () => void; splat: Splat; taps: Record<string, number> }) {
  const g = view.room.game!;
  const act = room.act, rev = view.room.rev;
  const now = room.serverNow();
  useTick(200, g.step === "play" || g.step === "vote");

  // Süre dolunca, herkes bitirince ya da bomba patlayınca kendiliğinden ilerler
  const crew = inGame(g, view.players);
  const all = crew.length > 0 && crew.every((p) => view.played.includes(p.id));
  const allAt = useRef(0);
  if (!all) allAt.current = 0; else if (!allAt.current) allAt.current = Date.now();
  const due = g.boomAt ? now >= g.boomAt : Boolean(g.endAt) && (now > g.endAt! + (g.step === "play" && ["laf", "ciz", "zincir", "yalan"].includes(g.kind) ? 3500 : 600) || (all && Date.now() - allAt.current > 1500));
  // Yarışta ilk üç belli olunca beklemeye gerek yok
  const bitti = g.kind === "don" && g.step === "play" && crew.length > 0 && crew.filter((p) => taps[g.id + p.id] >= DON_YOL).length >= Math.min(3, crew.length);
  const sent = useRef(0);
  useEffect(() => {
    if (!(due || bitti) || Date.now() - sent.current < 2000) return;
    sent.current = Date.now();
    act("next", { rev }).catch(() => {});
  });

  useEffect(() => {
    if (g.step === "intro") sfx.jingle();
    else if (g.step !== "reveal") sfx.whoosh();
    else if (g.kind === "zincir") sfx.jingle();
    else if (g.kind === "bomba") sfx.boom();
    else if (g.winners?.length) { sfx.fanfare(); sfx.applause(3); party(); }
    else sfx.sad();
  }, [g.step, g.kind, g.winners?.length, party]);

  if (g.step === "intro") return (
    <div className="g-intro"><span className="g-art"><Emo e={GAMES[g.kind].emoji} /></span><div><small>{t("Reklam arası")}</small><h1>{GAMES[g.kind].name}</h1><p>{GAMES[g.kind].rule}</p></div></div>
  );
  if (g.kind === "bomba") return <Bomb view={view} room={room} />;
  if (g.kind === "vur" && g.step === "play") return <Vur key={g.id} view={view} room={room} splat={splat} />;
  if (g.kind === "don" && g.step === "play") return <Don key={g.id} view={view} room={room} taps={taps} />;
  if (g.kind === "casus" && g.step === "reveal") return <Spy view={view} />;
  if (g.kind === "casus") return <Clues view={view} left={g.endAt! - now} />;
  if (g.kind === "kim" || g.kind === "vur" || g.kind === "don") return <Who view={view} left={g.endAt ? g.endAt - now : 0} />;
  if (g.kind === "zincir" && g.step === "reveal") return <Chain key={g.show} view={view} party={party} />;
  if (g.kind === "zincir") return (
    <div className="g-play"><Emo e={isDraw(g.round) ? "🎨" : g.round ? "🔍" : "📝"} /><p>{t("{0}. tur / {1}", g.round! + 1, g.rounds)}</p><h1>{isDraw(g.round) ? t("Sana gelen cümleyi çiz") : g.round ? t("Sana gelen çizim ne anlatıyor?") : t("Çizilecek bir cümle yaz")}</h1><Secs left={g.endAt! - now} /><Done view={view} text={t("gönderdi")} /></div>
  );
  if (g.step === "play") return (
    <div className="g-play"><Emo e={GAMES[g.kind].emoji} /><p>{g.kind === "ciz" ? t("Telefonundaki arkadaşını çiz") : g.kind === "yalan" ? t("Telefonundan inandırıcı bir palavra uydur") : t("Telefonundan tamamla")}</p><h1>{g.prompt}</h1><Secs left={g.endAt! - now} /><Done view={view} text={t("gönderdi")} /></div>
  );
  return <Show view={view} left={g.endAt ? g.endAt - now : 0} />;
}

function Secs({ left }: { left: number }) {
  const s = Math.max(0, Math.ceil(left / 1000));
  useEffect(() => { if (s <= 5 && s > 0) sfx.tick(); }, [s]);
  return <b className={"g-secs" + (s <= 5 ? " hot" : "")}>{s}</b>;
}
/** Bir zincir, halka halka açılır */
function Chain({ view, party }: { view: View; party: () => void }) {
  const g = view.room.game!, list = g.chains?.[g.show!] || [];
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n) sfx.pop();
    if (n >= list.length) { if (n) { sfx.applause(2); party(); } return; }
    const t = setTimeout(() => setN(n + 1), n ? (list[n - 1].img ? 3000 : 2400) : 900);
    return () => clearTimeout(t);
  }, [n, list.length]); // eslint-disable-line
  if (!list.length) return <div className="title"><h1><span>{t("Zincir kurulamadı")}</span></h1><p>{t("Kimse bir şey göndermedi.")}</p></div>;
  return (
    <div className="g-chain">
      <header><h1>{t("{0} başlattı", view.players.find((p) => p.id === list[0].by)?.name || t("Biri"))}</h1><b>{g.show! + 1} / {g.total}</b></header>
      <ol style={css({ "--n": list.length })}>{list.map((e, i) => { const p = view.players.find((x) => x.id === e.by); return (
        <li key={e.id} className={(i < n ? "on" : "") + (i === list.length - 1 && i ? " last" : "")}><div>{e.img ? <img src={e.img} alt="" /> : <q className={e.text!.length > 40 ? "long" : ""}>{e.text}</q>}</div><footer><Avatar p={p} /><span>{p?.name || t("Kayıp halka")}</span></footer></li>); })}</ol>
    </div>
  );
}

const Done = ({ view, text }: { view: View; text: string }) => { const crew = inGame(view.room.game, view.players); return (
  <footer className="voters">{crew.map((p) => <Avatar key={p.id} p={p} className={view.played.includes(p.id) ? "in" : ""} />)}<p>{view.played.length >= crew.length ? t("Herkes tamam!") : t("{0} / {1} kişi {2}", view.played.length, crew.length, text)}</p></footer>
); };

/** Cümleler ve çizimler: önce imzasız sergi, sonra sahipleri */
function Show({ view, left }: { view: View; left: number }) {
  const g = view.room.game!;
  const who = (id?: string) => view.players.find((p) => p.id === id);
  const open = g.step === "reveal", list = g.entries || [];
  if (!list.length) return <div className="title"><h1><span>{t("Kimseden ses yok")}</span></h1><p>{t("Reklam arası erken bitti.")}</p></div>;
  const cols = g.kind === "ciz" ? (list.length > 10 ? 6 : list.length > 8 ? 5 : list.length > 4 ? 4 : list.length) : list.length > 8 ? 3 : 2;
  return (
    <div className={`g-show k-${g.kind === "yalan" ? "laf" : g.kind}${list.length > 8 ? " many" : ""}`}>
      <header><h1>{g.prompt}</h1>{!open && <Secs left={left} />}</header>
      <ul style={css({ "--n": cols })}>{list.map((e, i) => (
        <li key={e.id} className={open && (g.kind === "yalan" ? e.real : e.votes && g.winners?.includes(e.by!)) ? "best" : ""} style={css({ "--i": i })}>
          {e.img ? <img src={e.img} alt="" /> : <q>{e.text}</q>}
          {open && <div>{e.real ? <Emo e="i-tamam" /> : <Avatar p={who(e.by)} />}<span>{e.real ? t("Gerçek cevap") : who(e.by)?.name}{e.about && <small>{t(" çizdi: ")}{who(e.about)?.name}</small>}</span><b>{t("{0} oy", e.votes || 0)}</b></div>}
        </li>))}</ul>
      {!open && <Done view={view} text={t("oy verdi")} />}
    </div>
  );
}

function Who({ view, left }: { view: View; left: number }) {
  const g = view.room.game!;
  if (g.step === "play") return <div className="g-play"><Emo e={GAMES.kim.emoji} /><p>{t("Telefonundan bir isim seç")}</p><h1>{g.prompt}</h1><Secs left={left} /><Done view={view} text={t("seçti")} /></div>;
  const rows = Object.entries(g.counts || {}).map(([id, n]) => ({ p: view.players.find((x) => x.id === id), n })).filter((r) => r.p).sort((a, b) => b.n - a.n);
  const wins = rows.filter((r) => g.winners?.includes(r.p!.id)).map((r) => r.p as Player);
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length && g.kind === "vur") return <div className="title"><h1><span>{t("Waddly kaçtı!")}</span></h1><p>{t("Kimse isabet ettiremedi.")}</p></div>;
  if (!rows.length && g.kind === "don") return <div className="title"><h1><span>{t("Kimse koşmadı")}</span></h1><p>{t("Waddly boşuna çaldı.")}</p></div>;
  if (!rows.length) return <div className="title"><h1><span>{t("Kimse kimseyi satmadı")}</span></h1><p>{t("Bu grupta dostluk var.")}</p></div>;
  return (
    <div className="g-who">
      <div className={"win-a n" + Math.min(3, wins.length)}>{wins.map((p) => <Avatar key={p.id} p={p} />)}</div>
      <div><p>{g.kind === "vur" ? t("En keskin nişancı") : g.kind === "don" ? t("Yarışı kazanan") : g.prompt}</p><h1 className={wins.length > 1 ? "multi" : ""}>{listNames(wins.map((p) => p.name))}</h1>
        <ul>{rows.slice(0, 6).map((r) => <li key={r.p!.id} style={css({ "--c": r.p!.color, "--v": r.n / max })}><Avatar p={r.p} /><span className="lane"><i /></span><b>{r.n}</b></li>)}</ul></div>
    </div>
  );
}

/** Kıpırdama!: herkes kendi şeridinde Waddly'ye koşar */
function Don({ view, room, taps }: { view: View; room: Room; taps: Record<string, number> }) {
  const g = view.room.game!, plan = useMemo(() => donPlan(g.id), [g.id]);
  useTick(80);
  const left = g.endAt! - room.serverNow(), i = vurAt(plan, SECS.don * 1000 - left), bak = Boolean(plan[i]?.bak);
  useEffect(() => {
    if (i < 0) return;
    if (bak) { sfx.whoosh(); return; }
    const t = setInterval(() => sfx.tick(), 210);
    return () => clearInterval(t);
  }, [i, bak]);
  const crew = inGame(g, view.players);
  return (
    <div className={"g-don" + (bak ? " bak" : "")}>
      <header><h1>{i < 0 ? t("Hazır ol") : bak ? t("KIPIRDAMA!") : t("KOŞ!")}</h1><Secs left={left} /></header>
      <ul style={css({ "--n": Math.max(4, crew.length) })}>{crew.map((p) => { const n = taps[g.id + p.id] || 0, x = Date.now() - (taps[g.id + p.id + "!"] || 0) < 1600; return (
        <li key={p.id} className={x ? "yandi" : ""} style={css({ "--c": p.color, "--v": n / DON_YOL })}><i /><span><Avatar p={p} /><b>{x ? t("Yakalandı!") : p.name}</b></span></li>); })}</ul>
      <Emo key={bak ? "b" : "d"} e={bak ? "o-kim" : "waddly-davul"} />
    </div>
  );
}

/** Casus Kim?: önce ipucu sırası, sonra oylama */
function Clues({ view, left }: { view: View; left: number }) {
  const g = view.room.game!, vote = g.step === "vote";
  return (
    <div className="g-play g-casus">{vote && <span className="g-art"><Emo e="waddly-buyutec" /></span>}<p>{vote ? t("Telefonundan casusu seç") : t("Sırayla tek kelimelik ipucu verin, kelimeyi söylemeyin")}</p><h1>{vote ? t("Casus kim?") : g.prompt}</h1><Secs left={left} />
      {vote ? <Done view={view} text={t("oy verdi")} /> : <ol>{g.order!.map((id) => view.players.find((p) => p.id === id)).filter(Boolean).map((p, i) => <li key={p!.id}><Avatar p={p} /><b>{i + 1}. {p!.name}</b></li>)}</ol>}</div>
  );
}
function Spy({ view }: { view: View }) {
  const g = view.room.game!, spy = view.players.find((p) => p.id === g.spy), kacti = Boolean(g.winners?.includes(g.spy!));
  return <div className="g-boom g-spy"><span className="g-art">{spy ? <Avatar p={spy} /> : <Emo e="o-casus" />}</span><h1>{!spy ? t("Casus stüdyoyu terk etti") : kacti ? t("{0} casustu ve kaçtı!", spy.name) : t("{0} casustu, yakalandı!", spy.name)}</h1><p>{t("Gizli kelime: {0}", g.secret)}. {kacti ? t("200 puan casusun.") : t("Onu bilen herkese 100 puan.")}</p></div>;
}

/** Delikler, içinden çıkanlar ve atılanlar. Kim nerede, plandan okunur; isabeti sunucu söyler. */
function Vur({ view, room, splat }: { view: View; room: Room; splat: Splat }) {
  const g = view.room.game!, plan = useMemo(() => vurPlan(g.id), [g.id]);
  useTick(80);
  const left = g.endAt! - room.serverNow(), i = vurAt(plan, SECS.vur * 1000 - left), c = plan[i];
  const [hits, setHits] = useState<number[]>([]), [skor, setSkor] = useState<Record<string, number>>({});
  const at = useRef<((e: Hit) => void) | null>(null);
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    splat.current = (e) => {
      // Aynı deliğe atılanlar üst üste binmesin
      at.current?.({ ...e, x: e.x + (Math.random() - 0.5) * 0.12, y: e.y + (Math.random() - 0.5) * 0.14 });
      const t = setTimeout(() => { timers.delete(t); if (e.h !== undefined) setHits((x) => [...x, e.h!]); if (e.pid) setSkor((x) => ({ ...x, [e.pid!]: e.n || 0 })); }, 430);
      timers.add(t);
    };
    return () => { splat.current = null; timers.forEach(clearTimeout); };
  }, [splat]);
  useEffect(() => { if (i >= 0) sfx.pop(); }, [i]);
  const vuruldu = hits.includes(i);
  const list = Object.entries(skor).map(([id, n]) => ({ p: view.players.find((x) => x.id === id), n })).filter((x) => x.p).sort((a, b) => b.n - a.n).slice(0, 8);
  return (
    <div className="g-vur">
      <header><h1>{g.prompt}</h1><Secs left={left} /></header>
      <div className="vur-b">
        {Array.from({ length: HOLES }, (_, h) => <div key={h} className="vur-h">{c?.hole === h && <span key={i} className={vuruldu ? "vuruldu" : ""}><Emo e={c.kim === "ayi" ? (vuruldu ? "ayi-sok" : "ayi-el") : vuruldu ? "waddly-sok" : c.kim === "kupa" ? "waddly-kupa" : "waddly-el"} /></span>}</div>)}
        <Splats hit={at} />
      </div>
      <footer className="vur-s">{list.length ? list.map(({ p, n }) => <span key={p!.id}><Avatar p={p} />{p!.name}<b>{n}</b></span>) : <span>{t("Telefonundan aynı deliğe dokun")}</span>}</footer>
    </div>
  );
}

function Bomb({ view, room }: { view: View; room: Room }) {
  const g = view.room.game!, b = view.bomb, open = g.step === "reveal";
  const n = view.players.length;
  const at = (i: number) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return { left: 50 + Math.cos(a) * 43 + "%", top: 50 + Math.sin(a) * 40 + "%" }; };
  const hi = view.players.findIndex((p) => p.id === b?.holder);
  const start = useRef(Date.now());
  const passes = b?.passes ?? 0;
  useEffect(() => { if (passes) sfx.whoosh(); }, [passes]);
  // Tik takların hızı yalnızca geçen süreye bağlı; ne zaman patlayacağını ele vermez
  useEffect(() => {
    if (open) return;
    let t: ReturnType<typeof setTimeout>;
    const beat = () => { sfx.tick(); t = setTimeout(beat, Math.max(170, 900 - (Date.now() - start.current) / 45)); };
    beat();
    return () => clearTimeout(t);
  }, [open]);
  const loser = view.players.find((p) => p.id === g.winners?.[0]);
  if (open) return <div className="g-boom"><span className="g-art"><Emo e="💥" />{loser && <Avatar p={loser} />}</span><h1>{loser ? t("{0} patladı!", loser.name) : t("Bomba patladı!")}</h1><p>{t("Bomba {0} kez el değiştirdi. Kalan herkese 50 puan.", passes)}</p></div>;
  return (
    <div className="g-bomb">
      <div className="g-mid"><Bulbs x={14} y={6} /><p>{t("Söyle ve at")}</p><h1>{g.prompt}</h1></div>
      {view.players.map((p, i) => <span key={p.id} className={"g-seat" + (i === hi ? " hot" : "")} style={at(i)}><Avatar p={p} /><b>{p.name}</b></span>)}
      {hi >= 0 && <span className="g-b" style={at(hi)}><Emo e="💣" /></span>}
    </div>
  );
}
