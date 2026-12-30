"use client";
import { useEffect, useState } from "react";
import { DILLER, dil, dilDegis, type Dil } from "@/lib/dil";

/** Metinler tarayıcının diliyle kurulur; sunucunun Türkçe taslağı ekrana hiç gelmez */
export function Kapi({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  return on ? children : null;
}

export const DilSec = () => (
  <div className="dil" role="group" aria-label="Language / Dil">
    {(Object.keys(DILLER) as Dil[]).map((d) => <button key={d} type="button" lang={d} aria-pressed={d === dil} aria-label={DILLER[d]} onClick={() => d !== dil && dilDegis(d)}>{d.toUpperCase()}</button>)}
  </div>
);
