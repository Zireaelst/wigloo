"use client";
import { dil, t } from "@/lib/dil";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DilSec } from "@/components/Kapi";
import { Bars, Logo } from "@/components/bits";
import { Giris, Yayinlarim, useHesap } from "@/components/Hesap";
import { api, keep } from "@/lib/client";
import { MARKA } from "@/lib/marka";

export default function Home() {
  const go = useRouter();
  const [code, setCode] = useState(""), [title, setTitle] = useState(""), [pin, setPin] = useState("");
  const hesap = useHesap();
  const [setup, setSetup] = useState(false);
  // E-postadaki bağlantıdan dönen kişi kaldığı yerden devam etsin
  useEffect(() => { if (hesap.dondu) setSetup(true); }, [hesap.dondu]);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  // Bu bilgisayardan kurulan yayınlar
  const [mine, setMine] = useState<string[]>([]);
  useEffect(() => { try { setMine(Object.keys(localStorage).filter((k) => k.startsWith("k26:host:")).map((k) => k.slice(9)).slice(-4)); } catch {} }, []);
  return (
    <main className="home">
      <Bars />
      <div className="home-l">
        <Logo live /><DilSec />
        <h1>{t("Yılbaşı Özel Yayını")}</h1>
        <p>{t("Herkes yılını sunar, salon oylar, kupalar sahibini bulur.")}</p>
      </div>
      <div className="home-r">
        <form className="card" onSubmit={(e) => { e.preventDefault(); if (code.trim()) go.push("/" + code.trim().toUpperCase()); }}>
          <h2>{t("Yayına katıl")}</h2>
          <label className="field"><span>{t("Yayın kodu")}</span><input className="code-in" maxLength={6} minLength={6} required placeholder="ABCDEF" aria-describedby="kod-ipucu" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
          <small id="kod-ipucu">{t("TV'deki karenin altındaki altı harf. Kareyi okutursan kod gerekmez.")}</small>
          <button className="btn big" disabled={code.length < 6}>{t("Katıl")}</button>
        </form>
        {!setup ? <button className="btn ghost big" onClick={() => setSetup(true)}>{t("Ev sahibiyim, yeni yayın kur")}</button> : !hesap.hazir ? null : hesap.giris && !hesap.jwt ? <Giris h={hesap} /> : <form className="card" onSubmit={async (e) => {
          e.preventDefault(); setErr(""); setBusy(true);
          try { const r = await api("", null, { title, pin, lang: dil }, hesap.jwt); keep.set("host:" + r.code, r.token); go.push("/yonet/" + r.code); }
          catch (x: any) { setErr(x.message); setBusy(false); }
        }}>
          <h2>{t("Yeni yayın kur")}</h2>
          <label className="field"><span>{t("Yayının adı")}</span><input autoFocus maxLength={40} placeholder={t("Bizim Evde Yılbaşı")} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="field"><span>{t("Yönetici şifresi (en az 4 rakam)")}</span><input required inputMode="numeric" pattern="[0-9]{4,12}" maxLength={12} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} autoComplete="off" /></label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn ghost big" disabled={busy}>{busy ? t("Kuruluyor…") : t("Stüdyoyu kur")}</button>
        </form>}
        {hesap.jwt ? <Yayinlarim h={hesap} /> : mine.length > 0 && <p className="home-m">{t("Yayınların:") + " "}{mine.map((c) => <a key={c} href={"/yonet/" + c}>{c}</a>)}</p>}
        <p className="home-f"><a href="/gizlilik">{t("Gizlilik")}</a><a href={MARKA.kaynak}>{t("Açık kaynak")}</a></p>
      </div>
    </main>
  );
}
