"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { keep } from "@/lib/client";
import { t } from "@/lib/dil";

type Yayin = { code: string; title: string; at: number };
async function istek<T = any>(jwt: string | null, body?: unknown): Promise<T> {
  const r = await fetch("/api/hesap", { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: "Bearer " + jwt } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" }).catch(() => null);
  if (!r) throw new Error(t("Bağlantı koptu. İnternetini kontrol et."));
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(t(d.error || "Bir şeyler ters gitti.", ...(d.vars || [])));
  return d;
}

export function useHesap() {
  const [hazir, setHazir] = useState(false), [giris, setGiris] = useState(false);
  const [jwt, setJwt] = useState<string | null>(null), [eposta, setEposta] = useState("");
  const [yayinlar, setYayinlar] = useState<Yayin[]>([]);
  const [google, setGoogle] = useState(false), [dondu, setDondu] = useState(false), [hata, setHata] = useState("");
  const sb = useRef<SupabaseClient | null>(null);
  useEffect(() => {
    let kapat = () => {}, bitti = false;
    (async () => {
      const h = location.hash;
      const a = await istek(null);
      if (a.giris) {
        const { createClient } = await import("@supabase/supabase-js");
        if (bitti) return;
        // implicit: posta başka bir tarayıcıda açılsa da giriş çalışır
        const c = (sb.current = createClient(a.url, a.key, { auth: { flowType: "implicit" } }));
        const al = (s: any) => { setJwt(s?.access_token ?? null); setEposta(s?.user?.email ?? ""); };
        al((await c.auth.getSession()).data.session);
        const { data } = c.auth.onAuthStateChange((_, s) => al(s));
        kapat = () => data.subscription.unsubscribe();
        fetch(a.url + "/auth/v1/settings", { headers: { apikey: a.key } }).then((r) => r.json()).then((s) => setGoogle(Boolean(s.external?.google))).catch(() => {});
        if (/access_token=|error=/.test(h)) {
          setDondu(true);
          if (/error=/.test(h)) setHata(t("Giriş yapılamadı. Bağlantının süresi dolmuş olabilir, yenisini iste."));
          history.replaceState(null, "", location.pathname);
        }
      }
      setGiris(a.giris); setHazir(true);
    })().catch(() => { setHazir(true); });
    return () => { bitti = true; kapat(); };
  }, []);
  const tazele = useCallback(async () => { if (jwt) setYayinlar((await istek(jwt)).yayinlar); }, [jwt]);
  useEffect(() => { tazele().catch(() => {}); }, [tazele]);
  return { hazir, giris, jwt, eposta, yayinlar, google, dondu, hata, sb, tazele, is: (b: unknown) => istek(jwt, b) };
}
type H = ReturnType<typeof useHesap>;

export function Giris({ h }: { h: H }) {
  const [adres, setAdres] = useState(""), [is, setIs] = useState<"" | "yol" | "gitti">(""), [hata, setHata] = useState("");
  const geri = { redirectTo: location.origin + "/" };
  if (is === "gitti") return (
    <div className="card" role="status"><h2>{t("Postanı kontrol et")}</h2>
      <p>{t("{0} adresine bir bağlantı yolladık. Bu bilgisayarda aç, kaldığın yerden devam edersin.", adres)}</p>
      <button className="btn ghost" onClick={() => setIs("")}>{t("Başka adres dene")}</button></div>
  );
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault(); setHata(""); setIs("yol");
      const { error } = await h.sb.current!.auth.signInWithOtp({ email: adres.trim(), options: { emailRedirectTo: geri.redirectTo } });
      if (error) setHata(t("Bağlantı yollanamadı. Biraz bekleyip yeniden dene."));
      setIs(error ? "" : "gitti");
    }}>
      <h2>{t("Ev sahibi girişi")}</h2>
      <p>{t("Yalnızca yayını kuran giriş yapar. Konukların hesaba ihtiyacı yok.")}</p>
      {h.google && <button type="button" className="btn big" onClick={() => h.sb.current!.auth.signInWithOAuth({ provider: "google", options: geri })}>{t("Google ile devam et")}</button>}
      <label className="field"><span>{t("E-posta adresin")}</span><input type="email" required maxLength={200} autoComplete="email" value={adres} onChange={(e) => setAdres(e.target.value)} /></label>
      {(hata || h.hata) && <p className="err" role="alert">{hata || h.hata}</p>}
      <button className="btn ghost big" disabled={is === "yol"}>{is === "yol" ? t("Yollanıyor…") : t("Giriş bağlantısı yolla")}</button>
    </form>
  );
}

export function Yayinlarim({ h }: { h: H }) {
  const [hata, setHata] = useState("");
  const dene = (f: () => Promise<unknown>) => async () => { setHata(""); try { await f(); } catch (e: any) { setHata(e.message); } };
  return (
    <section className="card hesap">
      <h2>{t("Yayınların")}</h2>
      {!h.yayinlar.length && <p>{t("Henüz yayının yok.")}</p>}
      <ul>{h.yayinlar.map((y) => (
        <li key={y.code}><b>{y.title}<small>{y.code}</small></b>
          <button className="btn ghost" onClick={dene(async () => { keep.set("host:" + y.code, (await h.is({ op: "gir", code: y.code })).token); location.href = "/yonet/" + y.code; })}>{t("Yönet")}</button>
          <button className="btn ghost" aria-label={t("{0} yayınını sil", y.title)} onClick={dene(async () => {
            if (!confirm(t("{0} silinsin mi? Sunumlar, fotoğraflar ve sonuçlar gider, geri alınamaz.", y.title))) return;
            await h.is({ op: "yayinSil", code: y.code }); keep.del("host:" + y.code); await h.tazele();
          })}>{t("Sil")}</button></li>
      ))}</ul>
      {hata && <p className="err" role="alert">{hata}</p>}
      <p className="hesap-a"><span>{h.eposta}</span>
        <button onClick={dene(async () => { await h.sb.current!.auth.signOut({ scope: "local" }); })}>{t("Çıkış yap")}</button>
        <button onClick={dene(async () => {
          if (!confirm(t("Hesabın ve bütün yayınların silinsin mi? Geri alınamaz."))) return;
          await h.is({ op: "hesapSil" }); h.yayinlar.forEach((y) => keep.del("host:" + y.code)); await h.sb.current!.auth.signOut({ scope: "local" });
        })}>{t("Hesabımı sil")}</button></p>
    </section>
  );
}
