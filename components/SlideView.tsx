"use client";
import { dil, sade, t } from "@/lib/dil";
import { memo, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { MONTHS } from "@/lib/sahne";
import type { Anim, Fx, LiveData, LiveSlide, Slide, SlideKind } from "@/lib/types";
import { Emo } from "./bits";

export const THEMES = ["kobalt", "domates", "hardal", "nane", "gece", "seker", "krem"];
export const ANIM_NAMES: Record<Anim, string> = { pop: t("Zıpla"), slide: t("Kay"), type: t("Daktilo"), spin: t("Fırıldak"), glitch: t("Cızırtı"), zoom: t("Yaklaş") };
export const FX_NAMES: Record<Fx, string> = { none: t("Yok"), confetti: t("Konfeti"), snow: t("Kar"), hearts: t("Kalp"), money: t("Para"), fire: t("Alev"), tears: t("Gözyaşı") };
export const FX_ICON: Record<Fx, string> = { none: "🚫", confetti: "🎊", snow: "❄️", hearts: "❤️", money: "💸", fire: "🔥", tears: "😭" };
export const KIND_INFO: Record<SlideKind, { name: string; hint: string; icon: string }> = {
  page: { name: t("PDF sayfası"), hint: "", icon: "📄" },
  cover: { name: t("Kapak"), hint: t("Büyük başlık, istersen fotoğraf"), icon: "🎬" },
  stat: { name: t("Büyük sayı"), hint: t("Sayaç gibi artarak çıkar"), icon: "🔢" },
  photo: { name: t("Fotoğraf"), hint: t("Tam ekran, altyazılı"), icon: "📸" },
  collage: { name: t("Kolaj"), hint: t("2-4 fotoğraf, polaroid"), icon: "🖼️" },
  list: { name: t("Top 5"), hint: t("Tek tek açılan liste"), icon: "🏆" },
  quote: { name: t("Yılın sözü"), hint: t("Kocaman bir alıntı"), icon: "💬" },
  versus: { name: t("Beklenti / Gerçek"), hint: t("İki yarı, iki dünya"), icon: "⚔️" },
  poll: { name: t("Canlı anket"), hint: t("Herkes telefondan oy verir"), icon: "🗳️" },
  cloud: { name: t("Kelime bulutu"), hint: t("Salon yazar, ekranda birikir"), icon: "☁️" },
  mystery: { name: t("Gizli fotoğraf"), hint: t("Bulanık başlar, sen açarsın"), icon: "🕵️" },
  chart: { name: t("Yarış grafiği"), hint: t("Çubuklar birbiriyle yarışır"), icon: "📊" },
  months: { name: t("Yılın eğrisi"), hint: t("12 ayda modun nasıl gitti"), icon: "📈" },
  card: { name: t("Oyuncu kartı"), hint: t("Özelliklerin, 100 üzerinden"), icon: "🃏" },
  song: { name: t("Yılın şarkısı"), hint: t("Dönen plak ve kapak"), icon: "🎵" },
};

const cq = (n: number) => `${n.toFixed(2)}cqw`;
/** Uzun yazı küçülür, kısa yazı bağırır; `col` verilirse en uzun kelime o sütuna sığar (kelime ortadan bölünmez) */
const fit = (t: string | undefined, big: number, small: number, room: number, col = 0) => {
  const n = Math.max(1, (t || "").length);
  const size = Math.max(small, big * Math.min(1, Math.sqrt(room / n)));
  const longest = Math.max(1, ...(t || "").split(/\s+/).map((w) => w.length));
  return cq(col ? Math.min(size, col / (longest * 0.8)) : size);
};
const at = (i: number, extra?: CSSProperties) => ({ "--i": i, ...extra }) as CSSProperties;

function Words({ t, anim, still }: { t?: string; anim: Anim; still?: boolean }) {
  if (!t) return null;
  if (anim !== "type" || still) return <>{t}</>;
  let k = 0;
  return <>{t.split(" ").map((w, i) => (
    <span key={i}>{i > 0 && " "}<span className="word">{[...w].map((ch, j) => <span key={j} className="ch" style={{ "--k": k++ } as CSSProperties}>{ch}</span>)}</span></span>
  ))}</>;
}

function CountUp({ value, still }: { value: string; still?: boolean }) {
  const m = value.match(/^(\D*)(\d{1,3}(?:[.,]\d{3})+|\d+)(.*)$/s);
  const target = m ? Number(m[2].replace(/[.,]/g, "")) : NaN;
  const [n, setN] = useState(0);
  const run = !still && Number.isFinite(target);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const t0 = performance.now() + 350;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1700));
      setN(Math.round(target * (1 - Math.pow(1 - k, 4))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return <>{run && m ? m[1] + n.toLocaleString(dil) + m[3] : value}</>;
}

const FX_SET: Partial<Record<Fx, string[]>> = { snow: ["❄️"], hearts: ["❤️", "💖", "💘"], money: ["💸", "💵", "🪙"], fire: ["🔥"], tears: ["💧", "😭"] };
const rnd = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export function FxLayer({ fx, count = 34 }: { fx: Fx; count?: number }) {
  if (fx === "none") return null;
  return (
    <div className={"fx fx-" + fx} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ left: `${rnd(i, 1) * 100}%`, "--d": `${3 + rnd(i, 2) * 4}s`, "--w": `${-rnd(i, 3) * 7}s`, "--s": (0.6 + rnd(i, 4)).toFixed(2), "--h": i % 6, "--x": `${(rnd(i, 5) - 0.5) * 16}cqw` } as CSSProperties}>
          {fx === "confetti" ? null : <Emo e={FX_SET[fx]![i % FX_SET[fx]!.length]} />}
        </i>
      ))}
    </div>
  );
}

const Pic = ({ src, className = "", style, empty = t("Fotoğraf ekle") }: { src?: string; className?: string; style?: CSSProperties; empty?: string }) => (
  <div className={"pic " + className} style={style}>{src ? <img src={src} alt="" /> : <span>{empty}</span>}</div>
);

export type LiveProps = { slide: LiveSlide; data?: LiveData };

/** Gösterge: süre dolunca hedefe varan sayı */
const Num = ({ n, still }: { n: number; still?: boolean }) => <CountUp value={n > 999 ? n.toLocaleString(dil) : String(n)} still={still} />;

/** 12 ayın eğrisi: 0 dipte, 10 zirvede */
function Curve({ nums, items }: { nums: number[]; items: string[] }) {
  const v = MONTHS.map((_, i) => Math.min(10, nums[i] ?? 5));
  const X = (i: number) => 4 + i * 8.36, Y = (n: number) => 36 - n * 3.1;
  let d = `M${X(0)} ${Y(v[0])}`;
  for (let i = 1; i < 12; i++) { const m = (X(i - 1) + X(i)) / 2; d += ` C${m} ${Y(v[i - 1])} ${m} ${Y(v[i])} ${X(i)} ${Y(v[i])}`; }
  const hi = v.indexOf(Math.max(...v)), lo = v.lastIndexOf(Math.min(...v));
  const tag = (i: number, e: string, t: string | undefined, up: boolean) => (
    <div className={"c-tag a " + (up ? "up" : "down")} style={at(8, { left: `${Math.min(84, Math.max(16, X(i)))}%`, top: `${(Y(v[i]) / 40) * 100}%` })}><Emo e={e} />{t && <span>{t}</span>}</div>
  );
  return <div className="curve">
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden><path className="c-area" d={`${d} L${X(11)} 40 L${X(0)} 40Z`} /><path className="c-line" d={d} vectorEffect="non-scaling-stroke" /></svg>
    {hi !== lo && <>{tag(hi, "🤩", items[0], true)}{tag(lo, "😵", items[1], false)}</>}
    <div className="c-m">{MONTHS.map((m) => <span key={m}>{m}</span>)}</div>
  </div>;
}

function Body({ s, still, live }: { s: Slide; still?: boolean; live?: LiveProps }): ReactNode {
  const W = (t?: string) => <Words t={t} anim={s.anim} still={still} />;
  const ph = s.photos || [];
  const items = s.items || [];
  const nums = s.nums || [];
  const l = live?.slide.id === s.id ? live : undefined;
  switch (s.kind) {
    case "poll": {
      const opts = items.map((t, i) => ({ t, i })).filter((o) => o.t).slice(0, 4);
      const tally = l?.data?.tally ?? (still ? [5, 2, 3, 1] : []);
      const total = opts.reduce((n, _, k) => n + (tally[k] || 0), 0);
      const shown = l && !l.slide.open;
      return <div className="poll">
        <h3 className="a" style={at(0, { fontSize: fit(s.title, 6.4, 3, 40, 80) })}>{W(s.title || t("Sorun nedir?"))}</h3>
        <ul>{opts.map((o, k) => (
          <li key={o.i} className={"a" + (shown && l.slide.answer !== undefined ? (l.slide.answer === k ? " right" : " wrong") : "")} style={at(k + 1, { "--v": total ? (tally[k] || 0) / total : 0, "--k": k } as CSSProperties)}>
            <i /><b>{"ABCD"[k]}</b><span style={{ fontSize: fit(o.t, 3.4, 2.2, 32) }}>{o.t}</span><em>{tally[k] || 0}</em></li>))}</ul>
        <p className="a" style={at(6)}>{l && !l.slide.open ? t("Cevap açıklandı") : total ? t("{0} oy geldi", total) : t("Telefonundan oy ver")}</p>
      </div>;
    }
    case "cloud": {
      const words = l?.data?.words ?? (still ? [t("efsane"), t("yorgun"), t("kahve"), t("taşınma"), t("bitse de gitsek"), t("aşk")].map((w, i) => ({ w, n: [4, 3, 2, 2, 1, 1][i] })) : []);
      const max = Math.max(1, ...words.map((w) => w.n));
      const grow = (n: number) => 0.7 + (n / max) * 0.75;
      // Bulutun alanı sabit: kelime arttıkça hepsi birlikte küçülür
      const base = Math.min(5, Math.sqrt(2500 / Math.max(1, words.reduce((n, w) => n + (w.w.length * 0.85 + 2.4) * 2.5 * grow(w.n) ** 2, 0))));
      return <div className="cloud">
        <h3 className="a" style={at(0, { fontSize: fit(s.title, 5.4, 2.8, 40, 80) })}>{W(s.title || t("Tek kelimeyle?"))}</h3>
        <div>{words.map((w, i) => <span key={sade(w.w)} className={"cw c" + (i % 4)} style={{ fontSize: cq(base * grow(w.n)), rotate: `${[-3, 2, 0, 3, -2][i % 5]}deg` }}>{w.w}</span>)}{!words.length && <p>{t("Telefonundan bir kelime yaz")}</p>}</div>
      </div>;
    }
    case "mystery": {
      const open = l ? !l.slide.open : false;
      return <div className={"mystery" + (open ? " open" : "")}>
        <Pic src={ph[0]} empty={t("Gizli fotoğrafı ekle")} />
        <Emo e="🕵️" />
        <div className="kj a" style={at(1)} key={open ? "o" : "k"}>
          <strong style={{ fontSize: fit(open ? s.text || s.title : s.title, 4.6, 2.6, 34) }}>{open ? s.text || s.title : s.title || t("Sence bu ne?")}</strong>
        </div>
      </div>;
    }
    case "chart": {
      const rows = items.map((t, i) => ({ t, n: nums[i] || 0 })).filter((r) => r.t).sort((a, b) => b.n - a.n);
      const max = Math.max(1, ...rows.map((r) => r.n));
      return <div className="chart">
        <h3 className="a" style={at(0, { fontSize: fit(s.title, 5.6, 3, 34, 84) })}>{W(s.title || t("Yılın yarışı"))}</h3>
        <ul>{rows.map((r, i) => <li key={i} style={{ "--v": r.n / max, "--k": i } as CSSProperties}><span style={{ fontSize: fit(r.t, 2.9, 1.9, 22) }}>{r.t}</span><div><i>{i === 0 && <Emo e="👑" />}</i></div><b><Num n={r.n} still={still} /></b></li>)}</ul>
        {s.text && <p className="a" style={at(12)}>{s.text}</p>}
      </div>;
    }
    case "months":
      return <div className="months"><h3 className="a" style={at(0, { fontSize: fit(s.title, 5.2, 2.8, 36, 84) })}>{W(s.title || t("Yılın eğrisi"))}</h3><Curve nums={nums} items={items} /></div>;
    case "card": {
      const st = items.map((t, i) => ({ t, n: Math.min(99, nums[i] || 0) })).filter((r) => r.t);
      const avg = st.length ? Math.round(st.reduce((n, r) => n + r.n, 0) / st.length) : 0;
      return <div className="pcard">
        <div className="pc a" style={at(0)}><b><Num n={avg} still={still} /></b><Pic src={ph[0]} /><h3 style={{ fontSize: fit(s.title, 3.6, 1.8, 11, 24) }}>{s.title || t("İsim")}</h3><span>{s.text}</span></div>
        <ul>{st.map((r, i) => <li key={i} className="a" style={at(i + 2, { "--v": r.n / 100, "--k": i } as CSSProperties)}><span>{r.t}</span><b><Num n={r.n} still={still} /></b><div><i /></div></li>)}</ul>
      </div>;
    }
    case "song":
      return <div className="song">
        <div className="disc a" style={at(0)}><i /><Pic src={ph[0]} empty="🎵" /></div>
        <div><p className="a" style={at(1)}>{t("Yıl boyunca başa sardım")}</p><h3 className="a" style={at(2, { fontSize: fit(s.title, 7, 3, 20, 44) })}>{W(s.title || t("Şarkı adı"))}</h3>
          <span className="a" style={at(3, { fontSize: fit(s.text, 3.2, 2, 40) })}>{s.text}</span>
          <div className="eq a" style={at(4)} aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--k": rnd(i, 7).toFixed(2) } as CSSProperties} />)}</div></div>
      </div>;
    case "page":
      return <>
        <div className="page-bg" style={{ backgroundImage: ph[0] ? `url("${ph[0]}")` : undefined }} />
        <img className="page a" style={at(0)} src={ph[0]} alt={s.title || t("PDF sayfası")} />
      </>;
    case "cover":
      return <div className={"cover" + (ph[0] ? " with-pic" : "")}>
        <div className="cover-t">
          <h2 className="a" style={at(0, { fontSize: fit(s.title, ph[0] ? 9 : 12.5, 4, ph[0] ? 16 : 20, ph[0] ? 42 : s.sticker ? 53 : 86) })}>{W(s.title || t("Başlık"))}</h2>
          {s.text && <p className="a" style={at(2, { fontSize: fit(s.text, 3.2, 2, 90) })}>{W(s.text)}</p>}
        </div>
        {ph[0] && <Pic src={ph[0]} className="a tilt" style={at(1)} />}
      </div>;
    case "stat":
      return <div className="stat">
        <h3 className="a" style={at(0, { fontSize: fit(s.title, 4.4, 2.6, 40) })}>{W(s.title)}</h3>
        <div className="num a" style={at(1, { fontSize: fit(s.value, 27, 6, 4.2, 88) })}><CountUp value={s.value || "0"} still={still} /></div>
        <p className="a" style={at(3, { fontSize: fit(s.text, 3.6, 2, 70) })}>{W(s.text)}</p>
      </div>;
    case "photo":
      return <div className="photo">
        <Pic src={ph[0]} className="burns" />
        {(s.title || s.text) && <div className="kj a" style={at(1)}>
          {s.title && <strong style={{ fontSize: fit(s.title, 4.6, 2.6, 34) }}>{W(s.title)}</strong>}
          {s.text && <span style={{ fontSize: fit(s.text, 2.5, 1.7, 80) }}>{W(s.text)}</span>}
        </div>}
      </div>;
    case "collage": {
      const n = Math.max(2, ph.length);
      return <div className="collage">
        {s.title && <h3 className="a" style={at(0, { fontSize: fit(s.title, 5.4, 3, 30) })}>{W(s.title)}</h3>}
        <div className={"polas n" + n}>{Array.from({ length: n }, (_, i) => (
          <div key={i} className="pola a" style={at(i + 1, { "--r": `${[-5, 4, -3, 6][i]}deg` } as CSSProperties)}><Pic src={ph[i]} /></div>
        ))}</div>
      </div>;
    }
    case "list":
      return <div className="list">
        <h3 className="a" style={at(0, { fontSize: fit(s.title, 7, 3.2, 22, 33) })}>{W(s.title || t("Top 5"))}</h3>
        <ol>{items.filter(Boolean).map((t, i, all) => (
          // Beşinciden birinciye doğru açılır
          <li key={i} className="a" style={at((all.length - i) * 3)}><b>{i + 1}</b><span style={{ fontSize: fit(t, 3.6, 2.1, 30) }}>{t}</span></li>
        ))}</ol>
      </div>;
    case "quote":
      return <div className="quote">
        <blockquote className="a" style={at(0, { fontSize: fit(s.text, 9, 3.4, 40, 82) })}>“{W(s.text || t("Yılın sözü"))}”</blockquote>
        {s.title && <cite className="a" style={at(3)}>{s.title}</cite>}
      </div>;
    case "versus":
      return <div className="versus">
        {[t("Beklenti"), t("Gerçek")].map((h, i) => (
          <section key={h} className="a" style={at(i * 4)}>
            {ph[i] && <Pic src={ph[i]} />}
            <h3>{h}</h3>
            {items[i] && <p style={{ fontSize: fit(items[i], ph[i] ? 3 : 5.4, 2.2, ph[i] ? 40 : 30, 42) }}>{items[i]}</p>}
          </section>
        ))}
      </div>;
  }
}

/** Aynı bileşen telefondaki minik önizlemede de TV'de de çalışır: her ölçü slaytın kendi genişliğine göre. */
export const SlideView = memo(function SlideView({ slide: s, still, live, className = "" }: { slide: Slide; still?: boolean; live?: LiveProps; className?: string }) {
  return (
    <div className={`slide th-${s.theme} k-${s.kind} ${still ? "still" : "an-" + s.anim} ${className}`}>
      <div className="slide-in">
        {s.kind !== "page" && s.kind !== "photo" && s.kind !== "mystery" && <div className="deco" aria-hidden><i /><i /><i /><i /></div>}
        <Body s={s} still={still} live={live} />
        {s.sticker && <div className="sticker a" style={at(4)}><Emo e={s.sticker} /></div>}
        {!still && <FxLayer fx={s.fx} />}
      </div>
    </div>
  );
});
