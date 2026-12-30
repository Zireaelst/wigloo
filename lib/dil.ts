import { EN } from "./en";

export type Dil = "tr" | "en";
export const DILLER: Record<Dil, string> = { tr: "Türkçe", en: "English" };
/** Çerez seçimi, yoksa tarayıcının dili; ikisi de değilse İngilizce */
export const dilSec = (cerez?: string, tarayici?: string | null): Dil =>
  cerez === "tr" || cerez === "en" ? cerez : /^tr\b/i.test(tarayici || "") ? "tr" : "en";

/** Bu ekranın dili. Sunucuda her zaman "tr": orada metin çevrilmez, anahtar olarak telefona gider. */
export const dil: Dil = typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "tr";
export const dilDegis = (d: Dil) => { document.cookie = `dil=${d}; path=/; max-age=31536000; samesite=lax`; location.reload(); };

/**
 * Türkçe metin aynı zamanda anahtar. İngilizcesi lib/en.ts içinde; yoksa Türkçesi görünür.
 * {0}, {1}: araya girenler. "tekil|çoğul" yazılırsa {0} bire eşitken ilki seçilir.
 */
export function t(key: string, ...v: unknown[]): string {
  let s = dil === "en" ? EN[key] ?? key : key;
  if (s.includes("|")) { const [one, many] = s.split("|"); s = Number(v[0]) === 1 ? one : many; }
  return v.length ? s.replace(/\{(\d)\}/g, (_, i) => String(v[Number(i)] ?? "")) : s;
}
export const buyuk = (s: string) => s.toLocaleUpperCase(dil);
/** Oyuncu adı ve kelime karşılaştırması: "IŞIL", "ışıl" ve "Isil" aynı */
export const sade = (s: string) => s.trim().toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "");
