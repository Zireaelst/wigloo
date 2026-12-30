"use client";
import { t } from "@/lib/dil";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { useRoom } from "@/lib/client";
import { AMMO } from "@/lib/oyunlar";
import { sfx } from "@/lib/sound";
import { Emo } from "./bits";

export type Hit = { e: string; x: number; y: number; by: string };
type Shot = Hit & { id: number; r: number };

/** Telefon: mermiyi seç, küçük ekranda nişan al; TV'de aynı yere isabet eder */
export function Firlat({ room }: { room: ReturnType<typeof useRoom> }) {
  const [ammo, setAmmo] = useState<string>(AMMO[0].e);
  const [marks, setMarks] = useState<Shot[]>([]);
  const last = useRef(0), seq = useRef(0);
  return (
    <section className="throw" aria-label={t("Ekrana fırlat")}>
      <div className="throw-a">{AMMO.map((a) => <button key={a.e} aria-label={a.name} aria-pressed={ammo === a.e} onClick={() => setAmmo(a.e)}><Emo e={a.e} /></button>)}</div>
      <div className="throw-t" role="button" tabIndex={0} aria-label={t("TV'ye fırlat")} onPointerDown={(ev) => {
        // Parmak yağmuru TV'yi kapatmasın
        if (Date.now() - last.current < 350) return;
        last.current = Date.now();
        const b = ev.currentTarget.getBoundingClientRect(), id = ++seq.current;
        const m = { id, e: ammo, x: (ev.clientX - b.left) / b.width, y: (ev.clientY - b.top) / b.height, by: "", r: 0 };
        navigator.vibrate?.(20);
        setMarks((x) => [...x.slice(-6), m]);
        setTimeout(() => setMarks((x) => x.filter((y) => y.id !== id)), 900);
        room.act("throw", { e: ammo, x: m.x, y: m.y }).catch(() => {});
      }}><span>{t("Dokun, TV'de oraya yapışsın")}</span>{marks.map((m) => <i key={m.id} style={{ left: m.x * 100 + "%", top: m.y * 100 + "%" }}><Emo e={m.e} /></i>)}</div>
    </section>
  );
}

/** TV: gelen mermi büyükten küçülerek uçar, çarpınca leke bırakır ya da kayıp düşer */
export function Splats({ hit }: { hit: RefObject<((e: Hit) => void) | null> }) {
  const [shots, setShots] = useState<Shot[]>([]);
  const seq = useRef(0), heard = useRef(0);
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (f: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
    hit.current = (e) => {
      const id = ++seq.current;
      setShots((s) => [...s.slice(-23), { ...e, id, r: Math.random() * 60 - 30 }]);
      later(() => { if (Date.now() - heard.current > 120) { heard.current = Date.now(); sfx.splat(); } }, 430);
      later(() => setShots((s) => s.filter((x) => x.id !== id)), 4200);
    };
    return () => { hit.current = null; timers.forEach(clearTimeout); };
  }, [hit]);
  return (
    <div className="beam splats" aria-hidden>{shots.map((s) => {
      const c = AMMO.find((a) => a.e === s.e)?.c;
      return <span key={s.id} className={c ? "wet" : "dry"} style={{ left: s.x * 100 + "%", top: s.y * 100 + "%", "--r": s.r + "deg", "--dx": (0.5 - s.x) * 60 + "vw", "--c": c || "transparent" } as CSSProperties}>
        {c && <svg viewBox="0 0 100 116"><path d="M40 66h9v38a4.500 4.500 0 0 1-9 0zM62 64h7v26a3.500 3.500 0 0 1-7 0z" /><path d="M50 14c7 0 8 12 16 12s15-9 20-2-5 13-4 20 13 9 11 17-14 3-20 8-2 16-10 18-9-10-15-10-10 14-18 11 0-14-6-19-17-1-18-9 12-9 12-16-10-14-4-20 13 4 20 1 9-11 16-11z" /><circle cx="14" cy="24" r="4" /><circle cx="90" cy="82" r="5" /><circle cx="22" cy="88" r="3" /></svg>}
        <Emo e={s.e} /><small>{s.by}</small></span>;
    })}</div>
  );
}
