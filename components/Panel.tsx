"use client";
import { t } from "@/lib/dil";
import { useState } from "react";
import type { useRoom } from "@/lib/client";
import { canPlay } from "@/lib/flow";
import { GAMES, KINDS_G, KONUSUZ } from "@/lib/oyunlar";
import type { Category, GameKind, View } from "@/lib/types";
import { Avatar, Emo } from "./bits";

type Room = ReturnType<typeof useRoom>;
export type PanelTab = "flow" | "game" | "cats" | "news";
type P = { first: PanelTab; view: View; room: Room; say: (m: string) => void; close: () => void };

/** TV'nin üstünde açılan menü; tek ekranla oynayanlar için */
export function Menu(p: P) {
  return (
    <div className="menu" onClick={(e) => e.target === e.currentTarget && p.close()}>
      <div className="menu-in" role="dialog" aria-label={t("Yönetici menüsü")}><Panel {...p} shut /></div>
    </div>
  );
}

/** Yönetim sekmeleri: hem TV menüsünde hem /yonet ekranında */
export function Panel({ first, view, room, close, say, shut: canShut }: P & { shut?: boolean }) {
  const [tab, setTab] = useState<PanelTab>(first);
  const [cats, setCats] = useState<Category[]>(view.room.categories);
  const [sure, setSure] = useState("");
  const [kind, setKind] = useState<GameKind>("laf"), [own, setOwn] = useState("");
  const rank = view.players.filter((p) => view.scores[p.id]).sort((a, b) => view.scores[b.id] - view.scores[a.id]);
  const run = (op: string, data: object = {}, shut = false) => room.act(op, data).then(() => { setSure(""); if (shut) close(); }, (e) => say(e.message));
  const edit = (i: number, p: Partial<Category>) => setCats((c) => c.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <>
      <header><nav className="tabs">{([["flow", t("Yayın akışı")], ["game", t("Oyunlar")], ["cats", t("Ödüller")], ["news", t("Haberler")]] as const).map(([k, t]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</nav>{canShut && <button className="x" aria-label={t("Kapat")} onClick={close}>✕</button>}</header>
      {tab === "flow" && <>
        <div className="chips">{([["lobby", t("Lobi")], ["wheel", view.room.inOrder ? t("Sunumlar") : t("Çark")], ["voteIntro", t("Oylama")], ["awardsIntro", t("Ödül töreni")], ["finale", t("Kapanış")]] as const).map(([k, t]) => <button key={k} onClick={() => run("jump", { to: k }, true)}>{t}</button>)}</div>
        <ul className="m-list">{view.players.map((p) => (
          <li key={p.id}><Avatar p={p} /><b>{p.name}</b><small>{view.room.presented.includes(p.id) ? t("sundu") : p.slideCount ? t("{0} slayt", p.slideCount) : t("slayt yok")}</small>
            <button onClick={() => run("stage", { player: p.id }, true)}>{t("Sahneye al")}</button>
            <button aria-pressed={view.room.remote.includes(p.id)} onClick={() => run("remote", { player: p.id })}>{view.room.remote.includes(p.id) ? t("Kumandayı al") : t("Kumanda ver")}</button>
            {!p.open && <button onClick={() => (sure === "r" + p.id ? run("release", { player: p.id }) : setSure("r" + p.id))}>{sure === "r" + p.id ? t("Eski telefonu düşsün mü?") : t("Yeniden girsin")}</button>}
            <button onClick={() => (sure === p.id ? run("kick", { player: p.id }) : setSure(p.id))}>{sure === p.id ? t("Bu yayından çıksın mı?") : t("Çıkar")}</button>
          </li>))}</ul>
        {!view.players.length && <p>{t("Henüz kimse katılmadı.")}</p>}
        <p className="m-help">{canShut ? t("Boşluk veya sağ ok ilerletir, sol ok geri alır. F tam ekran, M bu menü.") : t("Sağ ok ilerletir, sol ok geri alır. “Kumanda ver” dediğin kişi de telefonundan ilerletebilir.")}</p>
        <button className="btn ghost" onClick={() => (sure === "reset" ? run("reset", {}, true) : setSure("reset"))}>{sure === "reset" ? t("Oylar ve sonuçlar silinecek, sunumlar kalacak. Emin misin?") : t("Provayı sıfırla")}</button>
      </>}
      {tab === "game" && <>
        <div className="g-cards">{KINDS_G.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}><Emo e={GAMES[k].emoji} /><b>{GAMES[k].name}</b><span>{GAMES[k].short}</span></button>)}</div>
        {!KONUSUZ.includes(kind) && <label className="field"><span>{t("Kendi konun (istersen)")}</span><input maxLength={110} value={own} onChange={(e) => setOwn(e.target.value)} placeholder={({ laf: t("Mert'in otobiyografisinin adı ne olurdu?"), ciz: t("Halı sahada gol kaçırırken"), kim: t("Kim ilk çocuğuna bizim adımızı verir?"), bomba: t("Grubun gittiği bir mekân söyle") } as Partial<Record<GameKind, string>>)[kind]} /></label>}
        {!canPlay(view.room) && <p>{t("Oyunu sunum ve oylama bitince başlatabilirsin.")}</p>}
        <button className="btn" disabled={!canPlay(view.room)} onClick={() => run("game", { kind, prompt: KONUSUZ.includes(kind) ? "" : own }, true)}>{t("{0} oyununu aç", GAMES[kind].name)}</button>
        {rank.length > 0 && <ul className="g-rank">{rank.map((p) => <li key={p.id}><Avatar p={p} />{p.name}<b>{view.scores[p.id]}</b></li>)}</ul>}
      </>}
      {tab === "cats" && <>
        <ul className="m-cats">{cats.map((c, i) => (
          <li key={c.id}><input aria-label={t("Emoji")} className="emo" value={c.emoji} onChange={(e) => edit(i, { emoji: e.target.value })} />
            <input aria-label={t("Ödül adı")} maxLength={44} value={c.title} onChange={(e) => edit(i, { title: e.target.value })} />
            <input aria-label={t("Açıklama")} maxLength={70} value={c.desc} onChange={(e) => edit(i, { desc: e.target.value })} />
            <button aria-label={t("Ödülü sil")} onClick={() => setCats(cats.filter((_, j) => j !== i))}>✕</button></li>))}</ul>
        <div className="m-row">
          {cats.length < 15 && <button className="btn ghost" onClick={() => setCats([...cats, { id: Math.random().toString(36).slice(2, 9), title: "", desc: "", emoji: "🏆" }])}>{t("Ödül ekle")}</button>}
          <button className="btn" onClick={() => run("categories", { categories: cats }, true)}>{t("Ödülleri kaydet")}</button>
        </div>
      </>}
      {tab === "news" && <ul className="m-list">{view.tickers.map((n) => <li key={n.id}><b>{n.text}</b><small>{n.by}</small><button onClick={() => run("delTicker", { id: n.id })}>{t("Sil")}</button></li>)}{!view.tickers.length && <li>{t("Henüz haber gelmedi.")}</li>}</ul>}
    </>
  );
}
