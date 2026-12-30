// Testlerin ortak araçları. Her test kendi odasını kurar, birbirini etkilemez.
import { readFileSync } from "node:fs";
export const BASE = process.env.ADRES || "http://localhost:3000";
export const KISILER = [["Ece", "Plan iptal etme uzmanı", "🐢"], ["Mert", "Beş dakikaya oradayım", "🎅"], ["Elif", "Grup şoförü", "🐱"], ["Can", "Kripto mağduru", "🍵"], ["Selin", "Her diziyi bilen", "🐻"], ["Burak", "Halı saha yıldızı", "🦊"], ["Deniz", "Sürpriz konuk", "🦁"], ["Ayşe", "Kahve sponsoru", "🐷"]];
const bad = [];
export const ok = (n, c, not = "") => { if (!c) bad.push(n); console.log(c ? "✓" : "✗", n, c ? "" : not); };
export const bitti = (ad) => { console.log(`${ad}: ${bad.length ? "HATA\n  " + bad.join("\n  ") : "hepsi geçti"}`); process.exit(bad.length ? 1 : 0); };
export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
export async function istek(yol, token, body) {
  const r = await fetch(BASE + "/api/rooms" + yol, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", "x-token": token || "" }, body: body && JSON.stringify(body) });
  return { s: r.status, ...(await r.json()) };
}
export const slayt = (kind, theme, o) => ({ id: Math.random().toString(36).slice(2, 9), kind, theme, anim: "pop", fx: "none", ...o });
/** Oda ve oyuncular; `sunum` kadarına ikişer slayt */
export async function oda(kisi = 8, sunum = 0) {
  const { code, token: host } = await istek("", null, { title: "Bizim Evde Yılbaşı", pin: "2026" });
  const bots = [];
  for (const [i, [name, nick, char]] of KISILER.slice(0, kisi).entries()) {
    const b = await istek("/" + code, null, { op: "join", name, nick });
    bots.push({ ...b, name });
    await istek("/" + code, b.token, { op: "profile", char });
    if (i < sunum) await istek("/" + code, b.token, { op: "saveDeck", deck: { slides: [slayt("cover", "domates", { title: `${name} Wrapped` }), slayt("stat", "hardal", { title: "Bu yıl tam", value: "347" })] } });
  }
  const op = (t, body) => istek("/" + code, t, body), vw = (t) => istek("/" + code, t);
  return { code, host, bots, B: bots.map((b) => b.token), op, vw, nx: async () => op(host, { op: "next", rev: (await vw()).room.rev }),
    up: async (t, dosya) => (await (await fetch(`${BASE}/api/rooms/${code}/upload`, { method: "POST", headers: { "x-token": t, "Content-Type": "image/webp" }, body: readFileSync(dosya) })).json()).url };
}
