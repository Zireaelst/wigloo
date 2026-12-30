import "server-only";
import { createHash } from "node:crypto";
import { Oops } from "./ops";
import { store, useSupabase } from "./store";

/** Evde, kendi bilgisayarında oynarken sınır yok. Denemek için: SINIR=1 */
const acik = () => useSupabase || process.env.SINIR === "1";
/** Adresin kendisi saklanmaz, yalnızca özeti */
const kim = (req: Request) =>
  createHash("sha256").update(req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?").digest("hex").slice(0, 20);

async function say(anahtar: string, enCok: number, saniye: number) {
  if (!acik()) return;
  if ((await store().hit(anahtar, saniye)) > enCok) throw new Oops("Çok fazla deneme oldu. Biraz bekleyip yeniden dene.", 429);
}

/* Bir evdeki bütün telefonlar aynı adresten gelir; sınırlar kalabalık bir partiye göre bol tutuldu. */
export const yayinSiniri = (req: Request) => say(`kur:${kim(req)}`, 20, 3600);
export const yokSiniri = (req: Request) => say(`yok:${kim(req)}`, 60, 600);
export const yuklemeSiniri = (code: string) => say(`yukle:${code}`, 1500, 86400);
export async function islemSiniri(req: Request, code: string, op: unknown) {
  if (op === "join") await say(`gir:${code}:${kim(req)}`, 80, 600);
  if (op === "hostLogin") {
    await say(`sifre:${code}:${kim(req)}`, 8, 900);
    // Adres değiştirerek deneyenler için yayının tamamına da sınır
    await say(`sifre:${code}`, 60, 3600);
  }
}
