"use client";
import { dil, sade, t } from "@/lib/dil";
import { useEffect, useState } from "react";
import { MAX_PAGES, pdfToImages, uploadImage, type useRoom } from "@/lib/client";
import { lineup, waiting } from "@/lib/flow";
import type { View } from "@/lib/types";
import { Avatar } from "./bits";

type Row = { id: string; name: string; file: File };

/** "01 - ece-wrapped.pdf" -> "Ece" */
export function nameOf(file: string) {
  const s = file.normalize("NFC").replace(/\.pdf$/i, "").replace(/[-_.()]+/g, " ").split(/\s+/)
    .filter((w) => w && !/^(\d+|wrapped|sunum|sunumu|presentation|slides|deck|final|son|kopyası|copy)$/i.test(w)).join(" ").slice(0, 18).trim();
  return s && s[0].toLocaleUpperCase(dil) + s.slice(1);
}

/** Ev sahibi herkesin PDF'ini buradan yükler ve sırayı belirler */
export function Sunumlar({ code, token, view, room, say }: { code: string; token: string; view: View; room: ReturnType<typeof useRoom>; say: (m: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [sure, setSure] = useState("");
  const list = lineup(view.room, view.players);
  const inOrder = Boolean(view.room.inOrder);
  const act = (data: object) => room.act("order", data).catch((e) => say(e.message));
  const find = (n: string) => view.players.find((p) => sade(p.name) === sade(n));

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const pick = (files: FileList | null) => {
    const add = [...(files || [])].sort((a, b) => a.name.localeCompare(b.name, dil, { numeric: true }))
      .map((file) => ({ id: Math.random().toString(36).slice(2, 9), name: nameOf(file.name), file }));
    setErr(""); setRows((r) => [...r, ...add]);
  };
  const send = async () => {
    const names = rows.map((r) => sade(r.name));
    if (names.some((n) => !n)) return setErr(t("Her sunumun sahibini yaz."));
    if (new Set(names).size < names.length) return setErr(t("Aynı ad iki kez yazılmış."));
    setErr("");
    const notes: string[] = [];
    for (const r of rows) {
      try {
        setBusy(t("{0}: PDF açılıyor…", r.name));
        const { id } = await room.act("guest", { name: r.name });
        const slides: object[] = [];
        const { skipped } = await pdfToImages(r.file, async (blob, i, total) => {
          setBusy(t("{0}: sayfa {1} / {2}", r.name, i, total));
          const url = await uploadImage(code, token, blob, id);
          slides.push({ id: Math.random().toString(36).slice(2, 9), kind: "page", theme: "gece", anim: "slide", fx: "none", photos: [url] });
        });
        await room.act("saveDeck", { player: id, deck: { slides } });
        if (skipped) notes.push(t("{0}: ilk {1} sayfa alındı, {2} sayfa dışarıda kaldı.", r.name, MAX_PAGES, skipped));
        setRows((x) => x.filter((y) => y.id !== r.id));
      } catch (e: any) { notes.push(`${r.name}: ${e.message}`); }
    }
    setBusy(""); setErr(notes.join(" "));
  };
  const move = (i: number, d: number) => { const ids = list.map((p) => p.id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; act({ ids }); };

  return (
    <section className="card desk-d" aria-label={t("Sunumlar")}>
      <header><h2>{t("Sunumlar")}</h2><div className="chips">
        <button aria-pressed={inOrder} onClick={() => act({ on: true, ids: list.map((p) => p.id) })}>{t("Sırayla")}</button>
        <button aria-pressed={!inOrder} onClick={() => act({ on: false })}>{t("Çarkla")}</button></div></header>
      <p>{t("Sunumlar yalnızca bu yayında durur. Herkes telefondan adıyla girip kendi sunumunu alır.")}</p>
      {list.length > 0 && <ol>{list.map((p, i) => (
        <li key={p.id}><b>{inOrder ? i + 1 : ""}</b><Avatar p={p} /><span>{p.name}<small>{p.slideCount ? t("{0} slayt", p.slideCount) : t("sunum yok")}{view.room.presented.includes(p.id) ? t(", sundu") : p.open ? t(", telefonla girmedi") : ""}</small></span>
          {inOrder && <><button disabled={!i} aria-label={t("{0} yukarı", p.name)} onClick={() => move(i, -1)}>↑</button><button disabled={i === list.length - 1} aria-label={t("{0} aşağı", p.name)} onClick={() => move(i, 1)}>↓</button></>}
          {p.slideCount > 0 && <button className={sure === p.id ? "sure" : ""} aria-label={sure === p.id ? t("{0} silinsin", p.name) : t("{0} sunumunu sil", p.name)} onBlur={() => setSure("")} onClick={() => (sure === p.id ? room.act("kick", { player: p.id }).then(() => setSure(""), (e) => say(e.message)) : setSure(p.id))}>{sure === p.id ? t("Silinsin mi?") : "✕"}</button>}</li>))}</ol>}
      {rows.length > 0 && <ul>{rows.map((r) => (
        <li key={r.id}><label><small>{r.file.name}</small><input aria-label={t("{0} kimin", r.file.name)} placeholder={t("Kimin sunumu?")} maxLength={18} disabled={Boolean(busy)} value={r.name} onChange={(e) => setRows((x) => x.map((y) => (y.id === r.id ? { ...y, name: e.target.value } : y)))} />{(find(r.name)?.slideCount ?? 0) > 0 && !busy && <small>{t("{0} için yüklü sunumun yerine geçer.", r.name)}</small>}</label>
          <button disabled={Boolean(busy)} aria-label={t("{0} vazgeç", r.file.name)} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}>✕</button></li>))}</ul>}
      {err && <p className="err" role="alert">{err}</p>}
      {busy ? <p className="desk-b" role="status">{busy}<small>{t("Bitene kadar bu sekmeyi açık tut.")}</small></p> : <div className="m-row">
        {!rows.length && waiting(view.room, view.players).length > 1 && <button className="btn ghost" onClick={() => act({ shuffle: true })}>{t("Sırayı karıştır")}</button>}
        <label className="btn ghost">{t("PDF seç")}<input type="file" multiple accept="application/pdf,.pdf" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} /></label>
        {rows.length > 0 && <button className="btn" onClick={send}>{t("{0} sunumu yükle", rows.length)}</button>}</div>}
    </section>
  );
}
