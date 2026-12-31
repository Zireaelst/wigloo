"use client";
import { dil, t } from "@/lib/dil";
import { ArrowCounterClockwise, Trash } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { uploadImage, useRoom, useTick } from "@/lib/client";
import { IDEAS_EN } from "@/lib/en-icerik";
import { AMMO, GAMES, IDEAS as IDEAS_TR, HOLES, SECS, SOUNDS, isDraw, vurAt, vurPlan } from "@/lib/oyunlar";
import type { Player, View } from "@/lib/types";
import { Avatar, Emo } from "./bits";
import { Cephane } from "./Firlat";
const IDEAS = dil === "en" ? IDEAS_EN : IDEAS_TR;

type Room = ReturnType<typeof useRoom>;
type P = { view: View; me: Player; room: Room; code: string; token: string };
const Card = ({ e, t, s, hot }: { e?: string; t: string; s?: string; hot?: boolean }) => <section className={"bigmsg" + (hot ? " hot" : "")}>{e && <Emo e={e} />}<h1>{t}</h1>{s && <p>{s}</p>}</section>;

export function GameP(p: P) {
  const { view, me } = p;
  const g = view.room.game;
  if (!g) return null;
  if (g.step === "intro") return <Card e={GAMES[g.kind].emoji} t={GAMES[g.kind].name} s={GAMES[g.kind].rule} />;
  if (g.step === "reveal") {
    const e = g.entries?.find((x) => x.by === me.id);
    const won = g.winners?.includes(me.id);
    const total = <p className="muted">{t("Toplam reytingin: {0} puan", view.scores[me.id] || 0)}</p>;
    if (g.kind === "zincir") return <div className="stack"><Card e="👀" t={t("Zincirler TV'de")} s={t("Kim bozdu, birlikte bulun. Emojiler serbest.")} />{total}</div>;
    if (g.kind === "bomba") return <div className="stack"><Card hot={won} e={won ? "💥" : "😮‍💨"} t={won ? t("Elinde patladı!") : t("Kurtuldun")} s={won ? t("Bu gece seni unutmayacağız.") : t("50 puan senin.")} />{total}</div>;
    if (g.kind === "vur") { const n = g.counts?.[me.id] || 0; return <div className="stack"><Card hot={won} e={won ? "waddly-kupa" : n ? "🎯" : "waddly-sus"} t={won ? t("En keskin nişancı sensin!") : n ? t("{0} sayı yaptın", n) : t("Waddly kaçtı!")} s={n ? t("{0} puan senin.", n * 10) : undefined} />{total}</div>; }
    if (g.kind === "kim") { const hit = view.me?.gvote && g.winners?.includes(view.me.gvote); return <div className="stack"><Card hot={Boolean(hit)} e={won ? "👑" : hit ? "🎯" : "🫵"} t={won ? t("Seni seçtiler") : hit ? t("Çoğunluğu bildin") : t("Sonuç TV'de")} s={hit ? t("100 puan senin.") : undefined} />{total}</div>; }
    return <div className="stack"><Card hot={won} e={won ? "🏆" : "👏"} t={won ? t("Kazandın!") : e?.votes ? t("{0} oy aldın", e.votes) : t("Sonuçlar TV'de")} s={e?.votes ? t("{0} puan senin.", e.votes * 100) : undefined} />{total}</div>;
  }
  if (g.kind === "bomba") return <Bomb {...p} />;
  if (g.kind === "vur") return <Vur key={g.id} {...p} />;
  if (g.kind === "zincir") {
    if (!g.order?.includes(me.id)) return <Card e="👀" t={t("Bu tur izle")} s={t("Oyun sen gelmeden başladı. Bir sonrakine katılırsın.")} />;
    return isDraw(g.round) ? <Draw key={g.id + g.round} {...p} /> : <Chain key={g.id + g.round} {...p} />;
  }
  if (g.kind === "kim" || g.step === "vote") return <Pick key={g.id} {...p} />;
  return g.kind === "laf" ? <Write key={g.id} {...p} /> : <Draw key={g.id} {...p} />;
}

const secs = (view: View, room: Room) => Math.max(0, Math.ceil(((view.room.game?.endAt || 0) - room.serverNow()) / 1000));

/** Süre bitince elde ne varsa onu yollar */
function useDeadline(view: View, room: Room, send: () => void) {
  useTick(250);
  const s = secs(view, room);
  const fired = useRef(false);
  useEffect(() => { if (s <= 0 && !fired.current) { fired.current = true; send(); } });
  return s;
}

function Write({ view, room }: P) {
  const g = view.room.game!;
  const [text, setText] = useState(""), [done, setDone] = useState(Boolean(view.me?.sent)), [err, setErr] = useState("");
  const send = () => {
    if (!text.trim() || done) return;
    setDone(true); setErr("");
    room.act("gsub", { game: g.id, text }).catch((e) => { setDone(false); setErr(e.message); });
  };
  const s = useDeadline(view, room, send);
  if (done) return <div className="stack"><Card e="🤫" t={t("Gönderildi")} s={t("Hangisi seninki, belli etme.")} />{s > 3 && text && <button className="link" onClick={() => setDone(false)}>{t("Fikrimi değiştirdim")}</button>}</div>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <Card t={g.prompt} s={t("{0} saniye", s)} />
      <label className="field"><span>{t("Cevabın")}</span><textarea autoFocus rows={3} maxLength={90} value={text} onChange={(e) => setText(e.target.value.replace(/\n/g, " "))} /></label>
      <small className="muted">{t("{0} harf kaldı. Süre bitince yazdığın kadarı gider.", 90 - text.length)}</small>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn big" disabled={!text.trim()}>{t("Gönder")}</button>
    </form>
  );
}

/** Kulaktan Kulağa'nın yazı turları: ilk cümle ya da çizimi tarif */
function Chain({ view, room }: P) {
  const g = view.room.game!, task = view.me?.task;
  const [text, setText] = useState(""), [done, setDone] = useState(Boolean(view.me?.sent)), [err, setErr] = useState("");
  const send = () => {
    if (!text.trim() || done) return;
    setDone(true); setErr("");
    room.act("gsub", { game: g.id, round: g.round, text }).catch((e) => { setDone(false); setErr(e.message); });
  };
  const s = useDeadline(view, room, send);
  if (done) return <Card e="🤫" t={t("Gönderildi")} s={t("Diğerleri bitirince yeni tur açılır.")} />;
  return (
    <form className="stack chain" onSubmit={(e) => { e.preventDefault(); send(); }}>
      {task?.img ? <figure><img src={task.img} alt={t("Sana gelen çizim")} /><figcaption>{t("Bu ne?") + " "}<b>{s}</b></figcaption></figure> : <Card t={task?.text ? `“${task.text}”` : t("Çizilecek bir şey yaz")} s={task?.text ? t("Bunu kendi cümlenle anlat. {0} saniye", s) : t("Yanındaki bunu çizecek. {0} saniye", s)} />}
      <label className="field"><span>{task?.img ? t("Gördüğünü yaz") : t("Cümlen")}</span><textarea rows={2} maxLength={90} value={text} onChange={(e) => setText(e.target.value.replace(/\n/g, " "))} /></label>
      {!g.round && <button type="button" className="btn ghost" onClick={() => setText(IDEAS[Math.floor(Math.random() * IDEAS.length)])}>{t("Fikir ver")}</button>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn big" disabled={!text.trim()}>{t("Gönder")}</button>
    </form>
  );
}

const INKS: [string, string][] = [["#1b0b33", t("Siyah")], ["#e8391f", t("Kırmızı")], ["#ff9f1c", t("Turuncu")], ["#ffd23a", t("Sarı")], ["#45b935", t("Yeşil")], ["#2b6bff", t("Mavi")], ["#a05cf0", t("Mor")], ["#ff8fb8", t("Pembe")], ["#8a5a34", t("Kahverengi")], ["#ffffff", t("Silgi")]];
type Stroke = { c: string; w: number; pts: [number, number][] };
const W = 800, H = 800;

function Draw({ view, room, code, token }: P) {
  const g = view.room.game!;
  const who = view.players.find((p) => p.id === view.me?.about);
  const ref = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const cur = useRef<Stroke | null>(null);
  const [ink, setInk] = useState(INKS[0][0]), [size, setSize] = useState(12);
  const [n, setN] = useState(0);
  const [state, setState] = useState<"" | "busy" | "done">(view.me?.sent ? "done" : ""), [err, setErr] = useState("");
  const paint = useCallback(() => {
    const x = ref.current?.getContext("2d");
    if (!x) return;
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
    x.lineCap = x.lineJoin = "round";
    for (const s of [...strokes.current, ...(cur.current ? [cur.current] : [])]) {
      x.strokeStyle = s.c; x.lineWidth = s.w;
      x.beginPath(); x.moveTo(...s.pts[0]);
      for (const p of s.pts) x.lineTo(...p);
      x.stroke();
    }
  }, []);
  useEffect(() => { paint(); }, [paint, state]);
  const pos = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const end = () => { if (!cur.current) return; strokes.current.push(cur.current); cur.current = null; setN(strokes.current.length); };
  const send = async () => {
    end();
    if (state || !strokes.current.length || !ref.current) return;
    paint();
    setState("busy"); setErr("");
    try {
      const blob = await new Promise<Blob | null>((ok) => ref.current!.toBlob(ok, "image/jpeg", 0.85));
      if (!blob) throw new Error(t("Çizim kaydedilemedi. Tekrar dene."));
      await room.act("gsub", { game: g.id, round: g.round, img: await uploadImage(code, token, blob) });
      setState("done");
    } catch (e: any) { setState(""); setErr(e.message); }
  };
  const s = useDeadline(view, room, send);
  const zincir = g.kind === "zincir";
  if (state === "done" && zincir) return <Card e="🖼️" t={t("Çizimin yola çıktı")} s={t("Sıradaki bakıp ne olduğunu yazacak.")} />;
  if (state === "done") return <Card e="🖼️" t={t("Eserin sergide")} s={t("Kimi çizdiğini kimseye söyleme.")} />;
  return (
    <section className="draw">
      <header>{who && <Avatar p={who} />}<div>{zincir ? <><p>{t("Bunu çiz, yazı yazmak yok")}</p><h1>{view.me?.task?.text}</h1></> : <><h1>{who ? who.name : t("Kendini çiz")}</h1><p>{g.prompt}</p></>}</div><b className={s <= 10 ? "hot" : ""}>{s}</b></header>
      <canvas ref={ref} width={W} height={H} aria-label={t("Çizim alanı")}
        onPointerDown={(e) => { if (state) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} cur.current = { c: ink, w: ink === "#ffffff" ? size * 2.5 : size, pts: [pos(e)] }; paint(); }}
        onPointerMove={(e) => { if (cur.current) { cur.current.pts.push(pos(e)); paint(); } }} onPointerUp={end} onPointerCancel={end} />
      <div className="inks">{INKS.map(([c, name]) => <button key={c} aria-label={name} aria-pressed={ink === c} style={{ background: c }} onClick={() => setInk(c)}>{name === t("Silgi") && <Emo e="🧽" />}</button>)}</div>
      <div className="draw-b">
        {([[6, t("İnce")], [14, t("Orta")], [34, t("Kalın")]] as const).map(([w, name]) => <button key={w} aria-label={name} aria-pressed={size === w || (w === 14 && size === 12)} onClick={() => setSize(w)}><i style={{ width: 6 + w * 0.6, height: 6 + w * 0.6 }} /></button>)}
        <button aria-label={t("Geri al")} disabled={!n} onClick={() => { strokes.current.pop(); setN(strokes.current.length); paint(); }}><ArrowCounterClockwise weight="bold" size={22} /></button>
        <button aria-label={t("Hepsini sil")} disabled={!n} onClick={() => { strokes.current = []; setN(0); paint(); }}><Trash weight="fill" size={22} /></button>
        <button className="btn" disabled={!n || state === "busy"} onClick={send}>{state === "busy" ? t("Gidiyor…") : t("Bitti")}</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

function Pick({ view, room }: P) {
  const g = view.room.game!;
  useTick(500);
  const [pick, setPick] = useState<{ step: string; id: string } | null>(null), [err, setErr] = useState("");
  const mine = pick?.step === g.step ? pick.id : view.me?.gvote;
  const vote = (id: string) => { setPick({ step: g.step, id }); setErr(""); navigator.vibrate?.(15); room.act("gvote", { game: g.id, target: id }).catch((e) => { setPick(null); setErr(e.message); }); };
  return (
    <section className="stack">
      <Card t={g.prompt} s={t("{0} saniye", secs(view, room))} />
      {g.kind === "kim" ? <div className="ballot">{view.players.map((p) => <button key={p.id} aria-pressed={mine === p.id} onClick={() => vote(p.id)}><Avatar p={p} /><span>{p.name}</span></button>)}</div>
        : <div className={g.kind === "ciz" ? "gallery" : "opts"}>{g.entries?.filter((e) => e.id !== view.me?.own).map((e, i) => <button key={e.id} aria-label={e.img ? t("{0}. çizim", i + 1) : undefined} aria-pressed={mine === e.id} onClick={() => vote(e.id)}>{e.img ? <img src={e.img} alt="" /> : e.text}</button>)}</div>}
      <p className="muted" role="status">{err || (mine ? t("Tamamdır. Süre bitene kadar değiştirebilirsin.") : g.kind === "kim" ? t("Bir isme dokun.") : t("Favorine dokun. Seninki listede yok."))}</p>
    </section>
  );
}

/** TV'deki altı deliğin aynısı; her çıkışta tek atış hakkı var */
function Vur({ view, room }: P) {
  const g = view.room.game!, plan = useMemo(() => vurPlan(g.id), [g.id]);
  useTick(120);
  const i = vurAt(plan, SECS.vur * 1000 - (g.endAt! - room.serverNow()));
  const [ammo, setAmmo] = useState(AMMO[0].e), [son, setSon] = useState({ h: -1, hole: -1 }), [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(""), [n, setN] = useState(0);
  const bos = i < 0 || i <= son.h;
  const at = async (hole: number) => {
    setBusy(true); setSon({ h: i, hole }); navigator.vibrate?.(20);
    try {
      const r = await room.act("gthrow", { game: g.id, hole, e: ammo });
      if (!r.ok) return;
      setSon({ h: r.h, hole }); setN(r.n);
      setMsg(r.kim === "kupa" ? t("Kupalıyı vurdun, 3 sayı!") : r.kim === "waddly" ? t("Tam isabet!") : r.kim === "ayi" ? t("Eyvah, ayıyı vurdun!") : t("Iska!"));
      if (r.pts > 0) navigator.vibrate?.([30, 40, 30]);
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <section className="stack vur">
      <Card t={t("{0} sayı", n)} s={t("{0} saniye", secs(view, room))} />
      <div className="vur-p">{Array.from({ length: HOLES }, (_, h) => <button key={h} className={bos && son.hole === h ? "son" : ""} aria-label={t("{0}. delik", h + 1)} disabled={bos || busy} onClick={() => at(h)}>{bos && son.hole === h && <Emo e={ammo} />}</button>)}</div>
      <p className="muted" role="status">{msg || t("TV'ye bak, Waddly'nin çıktığı deliğe dokun.")}</p>
      <Cephane ammo={ammo} set={setAmmo} />
    </section>
  );
}

function Bomb({ view, me, room }: P) {
  const g = view.room.game!, b = view.bomb;
  const mine = b?.holder === me.id;
  const [busy, setBusy] = useState(false);
  const act = room.act;
  useEffect(() => { setBusy(false); if (mine) navigator.vibrate?.([90, 50, 90]); }, [mine, b?.passes]);
  if (!mine) return <Card e="👀" t={t("Bomba: {0}", view.players.find((p) => p.id === b?.holder)?.name || t("ortada"))} s={t("Hazırlan: {0}", g.prompt)} />;
  return (
    <section className="stack bomb">
      <Card hot e="💣" t={t("Bomba sende!")} s={g.prompt} />
      <p>{t("Cevabı yüksek sesle söyle, sonra birine at.")}</p>
      <div className="ballot">{view.players.filter((p) => !p.open && p.id !== me.id && p.id !== b?.from).map((p) => <button key={p.id} disabled={busy} onClick={() => { setBusy(true); act("gpass", { game: g.id, to: p.id }).catch(() => {}).finally(() => setBusy(false)); }}><Avatar p={p} /><span>{p.name}</span></button>)}</div>
    </section>
  );
}

/** Telefondan TV'ye ses efekti; art arda basılmasın diye kısa bir bekleme var */
export function SoundPad({ room }: { room: Room }) {
  const [wait, setWait] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <div className="pad-s">{SOUNDS.map((s) => <button key={s.id} disabled={wait} onClick={() => { setWait(true); navigator.vibrate?.(12); t.current = setTimeout(() => setWait(false), 4000); room.act("sound", { id: s.id }).catch(() => {}); }}><Emo e={s.emoji} /><span>{s.name}</span></button>)}</div>
  );
}
