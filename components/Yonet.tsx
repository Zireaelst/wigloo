"use client";
import { t } from "@/lib/dil";
import { useCallback, useEffect, useRef, useState } from "react";
import { keep, useRoom } from "@/lib/client";
import { lateOnes, nextLabel, nowLabel } from "@/lib/flow";
import { MARKA } from "@/lib/marka";
import { SLIDE_SOUNDS } from "@/lib/sahne";
import { Avatar, Emo, Logo } from "./bits";
import { Panel } from "./Panel";
import { Sunumlar } from "./Sunumlar";
import { Login } from "./Tv";

/** Ev sahibinin bilgisayarı: TV'yi buradan izler ve yönetir */
export function Yonet({ code }: { code: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setToken(keep.get("host:" + code)); setReady(true); }, [code]);
  if (!ready) return null;
  return token ? <Desk code={code} token={token} /> : <Login code={code} done={setToken} />;
}

function Desk({ code, token }: { code: string; token: string }) {
  const room = useRoom(code, token);
  const { view } = room;
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const say = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(""), 3500); }, []);
  const go = useCallback(async (op: "next" | "back") => {
    if (!view || lock.current) return;
    lock.current = true; setBusy(true);
    try { await room.act(op, { rev: view.room.rev }); } catch (e: any) { say(e.message); }
    setTimeout(() => { lock.current = false; setBusy(false); }, 250);
  }, [view, room, say]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.repeat || (e.target as HTMLElement).closest("input,textarea")) return;
      if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go("next"); }
      if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go("back"); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);
  useEffect(() => { if (view && !view.isHost) { keep.del("host:" + code); location.reload(); } }, [view, code]);

  if (!view) return <main className="phone center"><Logo /><p>{room.error?.message || t("Yayına bağlanılıyor…")}</p></main>;
  const late = lateOnes(view);
  return (
    <main className="desk">
      <header className="desk-h"><Logo /><h1>{view.room.title}</h1><b>{code}</b>
        <button className="btn" onClick={() => window.open("/tv/" + code, MARKA.slug + "-tv", "popup,width=1280,height=720")}>{t("TV ekranını aç")}</button></header>
      {room.error && <p className="err" role="alert">{room.error.message}</p>}
      <section className="desk-l">
        <div className="desk-tv"><iframe src={`/tv/${code}?onizleme`} title={t("TV'de şu an görünen")} tabIndex={-1} /></div>
        <div className="desk-now"><p><small>{t("TV'de şu an")}</small><b>{nowLabel(view)}</b></p>
          {late && <p className="desk-late" role="status"><small>{late.length ? t("{0} kişi bekleniyor", late.length) : t("Telefonlar")}</small>{late.length ? <span>{late.map((p) => <span key={p.id}><Avatar p={p} />{p.name}</span>)}</span> : <b>{t("Herkes tamam")}</b>}</p>}</div>
        <div className="desk-go">
          <button className="btn ghost" disabled={busy} onClick={() => go("back")}>{t("Geri")}</button>
          <button className="btn hot" disabled={busy || view.room.phase === "finale"} onClick={() => go("next")}>{nextLabel(view)}</button>
        </div>
        <label className="desk-t"><input type="checkbox" checked={!view.room.noThrow} onChange={(e) => room.act("throwing", { on: e.target.checked }).catch((x) => say(x.message))} />{t("Sunum sırasında ekrana domates, gül fırlatılabilsin")}</label>
        <div className="desk-s" aria-label={t("Ses efektleri")}>{SLIDE_SOUNDS.map((s) => <button key={s.id} onClick={() => room.act("sound", { id: s.id }).catch((e) => say(e.message))}><Emo e={s.emoji} />{s.name}</button>)}</div>
      </section>
      <section className="desk-r">
        <Links code={code} lan={view.lan} open={view.room.phase === "lobby"} />
        <Sunumlar code={code} token={token} view={view} room={room} say={say} />
        <div className="card desk-p"><Panel first="flow" view={view} room={room} say={say} close={() => {}} /></div>
      </section>
      {toast && <p className="toast" role="alert">{toast}</p>}
    </main>
  );
}

function Links({ code, lan, open }: { code: string; lan: string | null; open: boolean }) {
  const [root, setRoot] = useState(""), [done, setDone] = useState("");
  useEffect(() => {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    setRoot(local && lan ? `http://${lan}:${location.port || 80}` : location.origin);
  }, [lan]);
  const rows = [
    { t: t("Sunum hazırlama linki"), s: t("Sunumunu kendi hazırlayacaklara at. PDF'leri sen yükleyeceksen gerek yok."), u: `${root}/hazirla/${code}` },
    { t: t("Telefon linki"), s: t("Parti gecesi oy ve oyunlar için. TV'deki kare de buraya götürür."), u: `${root}/${code}` },
  ];
  return (
    <details className="card desk-k" open={open}><summary>{t("Davet linkleri")}</summary>
      {rows.map((r) => <div key={r.u}><p><b>{r.t}</b><small>{r.s}</small><a href={r.u} target="_blank" rel="noreferrer">{r.u.replace(/^https?:\/\//, "")}</a></p>
        <button className="btn" onClick={() => navigator.clipboard.writeText(r.u).then(() => { setDone(r.u); setTimeout(() => setDone(""), 2000); }, () => setDone(""))}>{done === r.u ? t("Kopyalandı") : t("Kopyala")}</button></div>)}
    </details>
  );
}
