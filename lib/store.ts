import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { EventEmitter } from "node:events";
import { promises as fs, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Tek tablo, anahtar-değer: herkes kendi satırını yazar, bu yüzden
 * sekiz kişi aynı anda oy verse de kimse kimsenin oyunu ezmez.
 */
export interface Store {
  get<T>(room: string, key: string): Promise<T | null>;
  /** deck:* dışındaki tüm satırlar */
  all(room: string): Promise<Record<string, any>>;
  set(room: string, key: string, value: unknown): Promise<void>;
  del(room: string, prefixes: string[]): Promise<void>;
  putFile(name: string, data: Buffer, type: string): Promise<string>;
  emit(topic: string, payload: unknown): Promise<void>;
  /** Son hareketi bu kadar günden eski yayınların kodları */
  stale(days: number): Promise<string[]>;
  /** Yayını bütün dosyalarıyla siler */
  drop(room: string): Promise<void>;
  /** Oturum anahtarının sahibi; geçersizse null */
  user(jwt: string): Promise<string | null>;
  dropUser(id: string): Promise<void>;
  /** Sayacı artırır, süre içindeki sayıyı döner */
  hit(key: string, seconds: number): Promise<number>;
}

const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) || "";
export const SB_URL = env("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
export const SB_PUBLIC = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY");
const SB_SECRET = env("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");
export const useSupabase = Boolean(SB_URL && SB_SECRET && SB_PUBLIC);

const BUCKET = "wigloo";
const TABLE = "wigloo_kv";

function supabaseStore(): Store {
  const sb: SupabaseClient = createClient(SB_URL, SB_SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
  const ok = <T,>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error("Supabase: " + r.error.message);
    return r.data;
  };
  return {
    async get(room, key) {
      const d = ok(await sb.from(TABLE).select("value").eq("room", room).eq("key", key).maybeSingle());
      return (d as any)?.value ?? null;
    },
    async all(room) {
      const d = ok(await sb.from(TABLE).select("key,value").eq("room", room).not("key", "like", "deck:%").limit(1000)) as any[];
      return Object.fromEntries(d.map((r) => [r.key, r.value]));
    },
    async set(room, key, value) {
      ok(await sb.from(TABLE).upsert({ room, key, value, updated_at: new Date().toISOString() }));
    },
    async del(room, prefixes) {
      for (const p of prefixes) ok(await sb.from(TABLE).delete().eq("room", room).like("key", p + "%"));
    },
    async putFile(name, data, type) {
      const up = () => sb.storage.from(BUCKET).upload(name, data, { contentType: type, cacheControl: "31536000" });
      let r = await up();
      if (r.error && /bucket/i.test(r.error.message)) {
        await sb.storage.createBucket(BUCKET, { public: true });
        r = await up();
      }
      if (r.error) throw new Error("Supabase dosya: " + r.error.message);
      return sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
    },
    async stale(days) {
      // Süresi geçmiş deneme sayaçları da burada temizlenir
      ok(await sb.from("wigloo_hits").delete().lt("ends", new Date().toISOString()));
      return (ok(await sb.rpc("wigloo_eski", { p_days: days })) as any[] || []).map((r) => (typeof r === "string" ? r : r.wigloo_eski));
    },
    async drop(room) {
      // Önce dosyalar: yarıda kalırsa satırlar durur, ertesi gün yeniden denenir
      const kova = sb.storage.from(BUCKET);
      const bosalt = async (yol: string): Promise<void> => {
        for (let tur = 0; tur < 50; tur++) {
          const r = await kova.list(yol, { limit: 1000 });
          if (r.error) { if (/not found/i.test(r.error.message)) return; throw new Error("Supabase dosya: " + r.error.message); }
          if (!r.data.length) return;
          // id'si olmayanlar klasör: her oyuncunun kendi klasörü var
          for (const f of r.data.filter((x) => !x.id)) await bosalt(`${yol}/${f.name}`);
          const dosya = r.data.filter((x) => x.id).map((f) => `${yol}/${f.name}`);
          if (dosya.length) { const d = await kova.remove(dosya); if (d.error) throw new Error("Supabase dosya: " + d.error.message); }
        }
        throw new Error("Supabase dosya: silinemedi " + yol);
      };
      await bosalt(room);
      ok(await sb.from(TABLE).delete().eq("room", room));
    },
    async user(jwt) { const { data, error } = await sb.auth.getUser(jwt); return error ? null : data.user?.id ?? null; },
    async dropUser(id) { const { error } = await sb.auth.admin.deleteUser(id); if (error) throw new Error("Supabase hesap: " + error.message); },
    async hit(key, seconds) { return Number(ok(await sb.rpc("wigloo_hit", { p_key: key, p_seconds: seconds }))); },
    async emit(topic, payload) {
      // Canlı bildirim kaçsa bile istemciler birkaç saniyede bir kendileri de yokluyor.
      await fetch(`${SB_URL}/realtime/v1/api/broadcast`, {
        method: "POST",
        headers: { apikey: SB_SECRET, "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ topic, event: "m", payload, private: false }] }),
      }).catch((e) => console.error("broadcast", e));
    },
  };
}

type Local = { data: Record<string, Record<string, any>>; bus: EventEmitter; hits: Map<string, { n: number; end: number }>; timer?: NodeJS.Timeout };
const g = globalThis as unknown as { __wigloo?: Local };
export const DATA_DIR = path.join(process.cwd(), ".data");

export function local(): Local {
  if (!g.__wigloo) {
    let data = {};
    try { data = JSON.parse(readFileSync(path.join(DATA_DIR, "db.json"), "utf8")); } catch {}
    const bus = new EventEmitter();
    bus.setMaxListeners(0);
    g.__wigloo = { data, bus, hits: new Map() };
  }
  return g.__wigloo;
}

function localStore(): Store {
  const L = local();
  const save = () => {
    clearTimeout(L.timer);
    L.timer = setTimeout(async () => {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmp = path.join(DATA_DIR, "db.tmp");
      await fs.writeFile(tmp, JSON.stringify(L.data));
      await fs.rename(tmp, path.join(DATA_DIR, "db.json"));
    }, 150);
  };
  const clone = (v: any) => (v === undefined ? null : structuredClone(v));
  return {
    async get(room, key) { return clone(L.data[room]?.[key]); },
    async all(room) {
      return clone(Object.fromEntries(Object.entries(L.data[room] || {}).filter(([k]) => !k.startsWith("deck:"))));
    },
    async set(room, key, value) { (L.data[room] ||= {})[key] = clone(value); save(); },
    async del(room, prefixes) {
      for (const k of Object.keys(L.data[room] || {})) if (prefixes.some((p) => k.startsWith(p))) delete L.data[room][k];
      save();
    },
    async putFile(name, data) {
      const f = path.join(DATA_DIR, "files", name);
      await fs.mkdir(path.dirname(f), { recursive: true });
      await fs.writeFile(f, data);
      return "/api/files/" + name;
    },
    async stale(days) {
      const eski = Date.now() - days * 86400000;
      return Object.keys(L.data).filter((r) => L.data[r].room?.createdAt < eski);
    },
    async drop(room) { delete L.data[room]; save(); await fs.rm(path.join(DATA_DIR, "files", room), { recursive: true, force: true }); },
    async user() { return null; },
    async dropUser() {},
    async hit(key, seconds) {
      const now = Date.now(), old = L.hits.get(key), h = old && old.end > now ? old : { n: 0, end: now + seconds * 1000 };
      h.n++; L.hits.set(key, h);
      return h.n;
    },
    async emit(topic, payload) { L.bus.emit(topic, payload); },
  };
}

let cached: Store | null = null;
export function store(): Store {
  if (!useSupabase && process.env.VERCEL) {
    throw new Error("Supabase ayarları eksik. Vercel projesine Supabase anahtarlarını ekleyip yeniden deploy et.");
  }
  return (cached ||= useSupabase ? supabaseStore() : localStore());
}
