import { createHash, timingSafeEqual } from "node:crypto";
import { yayinSil } from "@/lib/hesap";
import { SAKLAMA } from "@/lib/marka";
import { store } from "@/lib/store";
export const maxDuration = 300;
const oz = (s: string) => createHash("sha256").update(s).digest();
/** Her gün çalışır (vercel.json): uzun süredir kullanılmayan yayınları fotoğraflarıyla siler */
export async function GET(req: Request) {
  const sir = process.env.CRON_SECRET;
  if (!sir || !timingSafeEqual(oz(req.headers.get("authorization") || ""), oz("Bearer " + sir))) return new Response(null, { status: 401 });
  let silinen = 0, kalan = 0;
  for (const code of await store().stale(SAKLAMA)) {
    try { await yayinSil(code); silinen++; } catch (e) { kalan++; console.error("temizlik", e); }
  }
  return Response.json({ silinen, kalan }, { status: kalan ? 500 : 200 });
}
