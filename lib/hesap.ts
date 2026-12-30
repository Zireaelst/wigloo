import "server-only";
import { Oops } from "./ops";
import { SB_PUBLIC, SB_URL, store, useSupabase } from "./store";

/** Yalnızca yayın kuran giriş yapar; oyuncular kodla girer. Kendi bilgisayarında ya da HESAP=0 iken hesap yok. */
export const hesapAcik = useSupabase && process.env.HESAP !== "0";
export const hesapAyar = () => (hesapAcik ? { giris: true, url: SB_URL, key: SB_PUBLIC } : { giris: false });

const raf = (uid: string) => "u:" + uid;
export async function kimlik(req: Request): Promise<string | null> {
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  return hesapAcik && jwt ? store().user(jwt) : null;
}
export async function girisSart(req: Request): Promise<string | null> {
  if (!hesapAcik) return null;
  const uid = await kimlik(req);
  if (!uid) throw new Oops("Önce giriş yap.", 401);
  return uid;
}
export async function yayinlarim(uid: string) {
  return Object.entries(await store().all(raf(uid)))
    .map(([k, v]) => ({ code: k.replace("room:", ""), title: v.title as string, at: v.at as number }))
    .sort((a, b) => b.at - a.at);
}
async function benim(uid: string, code: string) {
  const host = await store().get<{ token: string; uid?: string }>(code, "host");
  if (!host || host.uid !== uid) throw new Oops("Böyle bir yayın yok. Kodu kontrol et.", 404);
  return host;
}
export async function yayinSil(code: string) {
  const host = await store().get<{ uid?: string }>(code, "host");
  await store().drop(code);
  if (host?.uid) await store().del(raf(host.uid), ["room:" + code]);
}
export async function hesapIslem(uid: string, body: any) {
  const code = typeof body?.code === "string" ? body.code : "";
  switch (body?.op) {
    case "gir": return { token: (await benim(uid, code)).token };
    case "yayinSil": await benim(uid, code); await yayinSil(code); return { ok: true };
    case "hesapSil":
      for (const y of await yayinlarim(uid)) await yayinSil(y.code);
      await store().dropUser(uid);
      return { ok: true };
  }
  throw new Oops("Bilinmeyen işlem.");
}
