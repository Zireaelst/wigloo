"use client";
import { buyuk, t } from "@/lib/dil";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { charOf } from "@/lib/defaults";
import { MARKA } from "@/lib/marka";
import type { Category, Player } from "@/lib/types";

/** Kendi çizimimiz olan emojiler (public/k). Harfle başlayan adlar da doğrudan oradan gelir. */
const K: Record<string, string> = {
  "😂": "gulme", "👏": "alkis", "😱": "sok", "🔥": "ates", "💀": "kurukafa", "😭": "aglama", "❤️": "kalp", "🤡": "palyaco",
  "🐢": "kaplumbaga", "🎅": "noel-sus", "🐱": "kedi-sus", "🍵": "cay-sus", "🐻": "ayi-sus",
  "🦊": "tilki", "🐼": "panda", "🐯": "kaplan", "🐸": "kurbaga", "🦄": "unicorn", "🦉": "baykus", "🐨": "koala", "🦁": "aslan", "🐵": "maymun", "🐷": "domuz", "🐔": "tavuk", "🐧": "penguen",
  "🐻‍❄️": "kutup", "🦌": "geyik", "⛄": "kardanadam", "🍪": "kurabiye", "🦭": "fok", "🦎": "aksolot", "🐶": "corgi", "🤖": "robot", "🐦": "marti", "🕊️": "guvercin", "🦔": "kirpi", "🐫": "deve", "🦝": "rakun", "🦥": "tembel", "🦩": "flamingo", "🍕": "pizza",
  "🥳": "waddly-kupa", "🏠": "i-ev", "🏆": "i-kupa", "🗳️": "i-sandik", "🎮": "i-oyun", "✅": "i-tamam", "📝": "i-kalem", "📸": "i-kamera", "📄": "i-yukle", "🔊": "i-ses", "⭐": "yildiz", "✉️": "zarf", "💣": "bomba", "💥": "patlama",
};
export const emojiSrc = (e: string) => K[e] || /^[a-z]/.test(e) ? `/k/${K[e] || e}.webp` : "/e/" + [...e].map((c) => c.codePointAt(0)!.toString(16).padStart(4, "0")).filter((c) => c !== "fe0f").join("-") + ".webp";

/** 3D emoji; sette yoksa sistemin emojisine düşer */
export function Emo({ e, className = "" }: { e: string; className?: string }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [e]);
  return bad ? <span className={"emo-t " + className}>{e}</span> : <img className={"emo-i " + className} src={emojiSrc(e)} alt={/^[a-z]/.test(e) ? "" : e} draggable={false} onError={() => setBad(true)} />;
}

/** Sahne çerçevesi: sırayla yanan ampuller */
export function Bulbs({ x = 22, y = 12 }: { x?: number; y?: number }) {
  return <div className="bulbs" aria-hidden>{([["t", x], ["r", y], ["b", x], ["l", y]] as const).map(([k, n]) => <span key={k} className={"bl-" + k}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>)}</div>;
}

export const Bars = () => <div className="bars" aria-hidden>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>;

export const Logo = ({ live }: { live?: boolean }) => (
  <div className="logo"><Emo e={MARKA.maskot} /><span className="logo-k">{MARKA.ad}</span><span className="logo-n">{MARKA.tema}</span>{live && <span className="logo-live">{t("CANLI")}</span>}</div>
);

export function Avatar({ p, className = "", style }: { p?: Player; className?: string; style?: CSSProperties }) {
  return (
    <span className={"ava " + className} style={{ "--c": p?.color, ...style } as CSSProperties}>
      {p?.avatar ? <img src={p.avatar} alt="" /> : p && <Emo e={charOf(p)} />}
    </span>
  );
}

/** Gemini görseli varsa onu, yoksa emojiyi kürsüye koyar */
export function AwardArt({ cat, className = "" }: { cat: Category; className?: string }) {
  const [ok, setOk] = useState(false);
  const src = cat.img ? "/oduller/" + cat.img : "";
  useEffect(() => {
    setOk(false);
    if (!src) return;
    let on = true;
    const i = new Image();
    i.onload = () => on && setOk(true);
    i.src = src;
    return () => { on = false; };
  }, [src]);
  return <span className={"art " + (ok ? "has-img " : "") + className}>{ok ? <img src={src} alt="" /> : <Emo e={cat.emoji} />}</span>;
}

/** Boş ödül çerçeveleri: ar en/boy, hole deliğin yeri (sol, üst, en, boy, yüzde) */
const FRAMES: [name: string, ar: number, hole: [number, number, number, number], bg: string][] = [
  ["c-rozet", 0.9, [18.9, 16.8, 62.2, 56.2], "#bfe0ea"], ["c-yildiz", 0.939, [13.1, 11.8, 73.6, 59], "#8fc9a8"], ["c-barok", 0.851, [15.5, 12.4, 68.5, 65.9], "#8a6fb0"],
  ["c-halka", 0.9, [15.1, 11.9, 69.6, 61.6], "#27406f"], ["c-catlak", 0.881, [9.8, 8.5, 80.2, 63.2], "#8fb9c4"], ["c-gunes", 0.957, [17.4, 15.8, 65.1, 60.8], "#f5a623"],
];
const ORDER = ["bedevi", "sansli", "plot", "yoldayim", "ekonomi", "anka", "sunum", "kahin", "reyting", "juri"];
/** Ödül çerçevesi: içinde ödülün çizimi ya da kazanan, şeridinde yazı */
export function Frame({ cat, text, children, className = "" }: { cat: Category; text: string; children?: ReactNode; className?: string }) {
  const at = ORDER.indexOf(cat.id), [name, ar, h, bg] = FRAMES[(at < 0 ? [...cat.id].reduce((a, c) => a + c.charCodeAt(0), 0) : at) % FRAMES.length];
  return (
    <span className={"frm " + className} style={{ aspectRatio: ar, "--n": Math.max(9, text.length) } as CSSProperties}>
      <span className="frm-in" style={{ left: h[0] - 1 + "%", top: h[1] - 1 + "%", width: h[2] + 2 + "%", height: h[3] + 8 + "%", background: bg }}>{children || <AwardArt cat={cat} />}</span>
      <img src={`/k/${name}.webp`} alt="" />
      <b className={"frm-t f-" + name}>{buyuk(text)}</b>
    </span>
  );
}

export const listNames = (names: string[]) =>
  names.length < 2 ? names[0] || "" : names.slice(0, -1).join(", ") + " ve " + names[names.length - 1];

/** Alttan açılan sayfa: Esc ve dışına dokunma kapatır, arkadaki sayfa kaymaz, odak içeri girer ve geri döner */
export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return shut.current();
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled),input,textarea,a[href]")];
      const a = document.activeElement;
      if (e.shiftKey && (a === f[0] || a === box.current)) { e.preventDefault(); f[f.length - 1]?.focus(); }
      else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0]?.focus(); }
    };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = old; before?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet-in" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="x" aria-label={t("Kapat")} onClick={close}>✕</button></header>
        {children}
      </div>
    </div>
  );
}
