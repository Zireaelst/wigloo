"use client";
import { t } from "@/lib/dil";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { Player } from "@/lib/types";
import { Avatar, Emo, Logo } from "./bits";
import { Editor } from "./Editor";
import { Profile, Session, type Guest } from "./Phone";

/** Arkadaşlara atılan link: partiden önce sunum hazırlama sayfası */
export const Hazirla = ({ code }: { code: string }) => <Session code={code} prep>{(g) => <Prep {...g} />}</Session>;

function Prep({ code, token, room, view, me }: Guest) {
  const onStage = view.room.presenterId === me.id && ["guess", "present"].includes(view.room.phase);
  return (
    <main className="phone prep">
      <header className="top"><Logo /><span className="who"><span>{me.name}</span><Avatar p={me} /></span></header>
      {room.error && <p className="err" role="alert">{room.error.message}</p>}
      <Ready me={me} go={(id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })} />
      <div className="prep-in">
        <section id="sunum" aria-label={t("Sunumun")}>{onStage ? <div className="card"><h2>{t("Şu an sahnedesin")}</h2><p>{t("Sunumun bitene kadar düzenleme kapalı. Kumanda telefonunda.")}</p></div> : <Editor code={code} token={token} me={me} />}</section>
        <aside id="profil"><h2>{t("Profilin")}</h2><Profile code={code} token={token} me={me} room={room} /><Move code={code} token={token} lan={view.lan} /></aside>
      </div>
    </main>
  );
}

/** Bilgisayarda hazırlanan, parti gecesi telefonda kendi yerinden devam eder */
function Move({ code, token, lan }: { code: string; token: string; lan: string | null }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    const root = local && lan ? `http://${lan}:${location.port || 80}` : location.origin;
    QRCode.toString(`${root}/${code}#ben=${token}`, { type: "svg", margin: 1, color: { dark: "#0C1033", light: "#FFF3DC" } }).then(setQr);
  }, [code, token, lan]);
  return (
    <details className="card move"><summary>{t("Telefonunda devam et")}</summary>
      <p>{t("Kareyi telefonunla okut, parti gecesi bu sunumla girersin. Yalnızca sana özel, kimseyle paylaşma.")}</p>
      <div className="move-qr" role="img" aria-label={t("Telefonuna geçiş karesi")} dangerouslySetInnerHTML={{ __html: qr }} />
    </details>
  );
}

/** "Şimdi ne yapacağım?" sorusunun cevabı */
function Ready({ me, go }: { me: Player; go: (id: string) => void }) {
  const steps = [
    { ok: me.slideCount > 0, t: t("Sunum"), e: "i-perde", to: "sunum" },
    { ok: Boolean(me.avatar), t: t("Selfie"), e: "i-kamera", to: "profil" },
    { ok: me.hasGuess, t: t("Tahmin sorusu"), e: "i-kalem", to: "tahmin" },
  ] as const;
  const left = steps.filter((s) => !s.ok);
  return (
    <section className="ready" aria-label={t("Hazırlık listesi")}>
      <p>{!left.length ? t("Her şey hazır. Parti gecesi telefonundan gir.") : me.slideCount ? t("Sunumun hazır. İstersen bunları da ekle:") : t("Hoş geldin {0}! PDF'ini yükle ya da burada hazırla.", me.name)}</p>
      {left.length > 0 && <ol>{steps.map((s) => <li key={s.t}><button disabled={s.ok} onClick={() => go(s.to)}><Emo e={s.ok ? "✅" : s.e} />{s.t}</button></li>)}</ol>}
    </section>
  );
}
