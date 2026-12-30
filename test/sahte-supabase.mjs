// Supabase'in kullandığımız kadarı, bellekte. Yalnızca test için: giriş, tablo, dosya ve sayaç yollarını anahtarsız denetir.
import { createServer } from "node:http";
export function sahteSupabase(port) {
  const kv = new Map(), hits = new Map(), dosya = new Map(), kisi = new Map(), posta = [];
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const jwt = (id) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600, role: "authenticated" })}.imza`;
  const uye = (email) => { const v = [...kisi.values()].find((k) => k.email === email); if (v) return v; const k = { id: crypto.randomUUID(), aud: "authenticated", email, user_metadata: {}, app_metadata: {} }; kisi.set(k.id, k); return k; };
  const uyar = (q, r) => ["room", "key"].every((a) => q.getAll(a).every((f) => {
    if (f.startsWith("eq.")) return r[a] === f.slice(3);
    const [, ters, d] = f.match(/^(not\.)?like\.(.*)$/); return r[a].startsWith(d.replace(/[%*]$/, "")) !== Boolean(ters);
  }));
  const s = createServer(async (q, y) => {
    const parca = []; for await (const c of q) parca.push(c);
    const ham = Buffer.concat(parca), u = new URL(q.url, "http://x"), yol = decodeURIComponent(u.pathname), json = () => (ham.length ? JSON.parse(ham) : {});
    const don = (k, v) => { y.writeHead(k, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); y.end(v === undefined ? "" : JSON.stringify(v)); };
    if (q.method === "OPTIONS") return don(200, {});
    const gizli = q.headers.apikey === "gizli";
    if (yol === "/auth/v1/settings") return don(200, { external: { google: true, email: true } });
    if (yol === "/auth/v1/otp") { const k = uye(json().email); posta.push({ kime: k.email, link: `${u.searchParams.get("redirect_to")}#access_token=${jwt(k.id)}&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink` }); return don(200, {}); }
    if (yol === "/auth/v1/user") { const t = (q.headers.authorization || "").slice(7).split("."); let id; try { id = t[2] === "imza" && JSON.parse(Buffer.from(t[1], "base64url")).sub; } catch {} return kisi.has(id) ? don(200, kisi.get(id)) : don(403, { msg: "bad jwt" }); }
    if (yol === "/auth/v1/logout") return don(204);
    if (!gizli && !yol.startsWith("/storage/v1/object/public/")) return don(401, { message: "gizli anahtar yok" });
    if (yol.startsWith("/auth/v1/admin/users/")) { kisi.delete(yol.split("/").pop()); return don(200, {}); }
    if (yol === "/rest/v1/wigloo_kv") {
      const bul = [...kv.entries()].filter(([, r]) => uyar(u.searchParams, r));
      if (q.method === "GET") { const l = bul.map(([, r]) => r); return don(200, /pgrst.object/.test(q.headers.accept) ? l[0] ?? null : l); }
      if (q.method === "DELETE") { bul.forEach(([k]) => kv.delete(k)); return don(204); }
      for (const r of [json()].flat()) kv.set(r.room + "\n" + r.key, r); return don(201);
    }
    if (yol === "/rest/v1/wigloo_hits") { for (const [k, h] of hits) if (h.ends < Date.now()) hits.delete(k); return don(204); }
    if (yol === "/rest/v1/rpc/wigloo_hit") { const { p_key: k, p_seconds: n } = json(), e = hits.get(k), h = e && e.ends > Date.now() ? e : { n: 0, ends: Date.now() + n * 1000 }; h.n++; hits.set(k, h); return don(200, h.n); }
    if (yol === "/rest/v1/rpc/wigloo_eski") { const son = {}; for (const r of kv.values()) if (/^[A-Z]{6}$/.test(r.room)) son[r.room] = Math.max(son[r.room] || 0, Date.parse(r.updated_at)); return don(200, Object.keys(son).filter((k) => son[k] < Date.now() - json().p_days * 864e5)); }
    if (yol.startsWith("/storage/v1/object/list/")) {
      const { prefix = "" } = json(), on = prefix.replace(/\/?$/, "/"), ad = new Map();
      for (const k of dosya.keys()) if (k.startsWith(on)) { const [ilk, ...geri] = k.slice(on.length).split("/"); ad.set(ilk, geri.length ? null : "id-" + k); }
      return don(200, [...ad].map(([name, id]) => ({ name, id })));
    }
    if (yol.startsWith("/storage/v1/object/public/wigloo/")) { const d = dosya.get(yol.slice(33)); if (!d) return don(404, {}); y.writeHead(200, { "Content-Type": "image/webp" }); return y.end(d); }
    if (yol === "/storage/v1/object/wigloo" && q.method === "DELETE") { const l = json().prefixes; l.forEach((p) => dosya.delete(p)); return don(200, l.map((name) => ({ name }))); }
    if (yol.startsWith("/storage/v1/object/wigloo/")) { dosya.set(yol.slice(26), ham); return don(200, { Key: yol, Id: "1" }); }
    if (yol.startsWith("/realtime/")) return don(202, {});
    console.error("sahte Supabase bilmiyor:", q.method, q.url); don(404, { message: "bilinmiyor" });
  });
  return new Promise((ok) => s.listen(port, () => ok({ kv, hits, dosya, kisi, posta, kapat: () => { s.closeAllConnections(); s.close(); } })));
}
