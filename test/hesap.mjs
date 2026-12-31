// Ev sahibi hesabı, sayaçlar, eski yayın temizliği. Kendi sunucusunu sahte bir Supabase ile açar; önce `npm run build` gerekir.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
const P = 4021, S = 4022, BASE = (process.env.ADRES = `http://localhost:${P}`);
const { bekle, bitti, istek, ok, slayt } = await import("./ortak.mjs");
const { pencereler } = await import("./pencere.mjs");
const { sahteSupabase } = await import("./sahte-supabase.mjs");
const sb = await sahteSupabase(S);
const app = spawn("node_modules/.bin/next", ["start", "-p", String(P)], { env: { ...process.env, SUPABASE_URL: `http://localhost:${S}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "acik", SUPABASE_SERVICE_ROLE_KEY: "gizli", CRON_SECRET: "cop" }, stdio: ["ignore", "ignore", "inherit"] });
const hesap = async (jwt, body) => { const r = await fetch(BASE + "/api/hesap", { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + jwt }, body: body && JSON.stringify(body) }); return { s: r.status, ...(await r.json()) }; };
const cop = (a) => fetch(BASE + "/api/temizlik", { headers: a ? { Authorization: a } : {} });
const kur = async (jwt, title) => { const r = await fetch(BASE + "/api/rooms", { method: "POST", headers: { Authorization: "Bearer " + jwt }, body: JSON.stringify({ title, pin: "2026" }) }); return { s: r.status, ...(await r.json()) }; };
const varMi = (c) => [...sb.kv.values()].some((r) => r.room === c), dosyaVar = (c) => [...sb.dosya.keys()].some((k) => k.startsWith(c + "/"));
const W = await pencereler();
try {
  for (let i = 0; i < 60; i++) { try { await fetch(BASE); break; } catch { await bekle(250); } }
  ok("girişsiz yayın kurulmaz", (await istek("", null, { title: "x", pin: "2026" })).s === 401); ok("uydurma anahtarla kurulmaz", (await kur("a.b.c", "x")).s === 401);
  const m = await W.masaustu("masa"); await m.goto(BASE); await m.getByRole("button", { name: /yeni yayın kur/ }).click();
  await m.getByRole("button", { name: "Google ile devam et" }).waitFor(); await W.cek(m, "giris"); await W.tasma(m, "giriş");
  await m.getByLabel("E-posta adresin").fill("ece@ornek.test"); await m.getByRole("button", { name: "Giriş bağlantısı yolla" }).click(); await m.getByText("Postanı kontrol et").waitFor();
  await m.goto("about:blank"); await m.goto(sb.posta.at(-1).link);
  await m.getByLabel("Yayının adı").fill("Ece'nin Yılbaşısı"); ok("adresten anahtar silindi", !m.url().includes("access_token"));
  await m.getByLabel(/Yönetici şifresi/).fill("2026"); await m.getByRole("button", { name: "Stüdyoyu kur" }).click(); await m.waitForURL(/\/yonet\/[A-Z]{6}$/); const A = m.url().slice(-6);
  const ev = (k) => { sb.posta.length = 0; return fetch(`http://localhost:${S}/auth/v1/otp?redirect_to=x`, { method: "POST", body: JSON.stringify({ email: k }) }).then(() => sb.posta[0].link.match(/access_token=([^&]+)/)[1]); };
  const ece = await ev("ece@ornek.test"), mert = await ev("mert@ornek.test"), B = (await kur(mert, "Mert'in Gecesi")).code;
  ok("herkes yalnızca kendi yayınını görür", (await hesap(ece)).yayinlar.map((y) => y.code).join() === A && (await hesap(mert)).yayinlar.map((y) => y.code).join() === B);
  ok("başkasının yayınına girilmez", (await hesap(mert, { op: "gir", code: A })).s === 404); ok("başkasının yayını silinmez", (await hesap(mert, { op: "yayinSil", code: A })).s === 404 && varMi(A));
  // Oyuncu hesapsız katılır, sunum ve fotoğraf yükler
  const o = await istek("/" + A, null, { op: "join", name: "Can" }); ok("oyuncu hesapsız katılır", o.s === 200);
  const yukle = async (c, t) => (await (await fetch(`${BASE}/api/rooms/${c}/upload`, { method: "POST", headers: { "x-token": t, "Content-Type": "image/webp" }, body: readFileSync("public/k/penguen.webp") })).json()).url;
  const url = await yukle(A, o.token); ok("fotoğraf açılıyor", (await fetch(url)).ok);
  ok("sunum kaydoldu", (await istek("/" + A, o.token, { op: "saveDeck", deck: { slides: [slayt("photo", "domates", { images: [url] })] } })).s === 200);
  const v = JSON.stringify(await istek("/" + A, o.token)); ok("hesap bilgisi odaya sızmaz", ![...sb.kisi.values()].some((k) => v.includes(k.id) || v.includes(k.email)));
  // Başka bir bilgisayardan geri dönüş
  const n = await W.bilgisayar("yeni"); await n.goto(BASE + "/#access_token=" + ece + "&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink"); await n.getByRole("button", { name: "Yönet", exact: true }).click(); await n.waitForURL(/\/yonet\//); await n.getByRole("button", { name: "Yayını başlat" }).waitFor(); ok("başka bilgisayardan yönetilir", true);
  await n.goto(BASE); await n.getByText("Ece'nin Yılbaşısı").waitFor(); await bekle(500); await W.cek(n, "yayinlarim"); await W.tasma(n, "yayınlarım");
  const ay = new Date().toISOString().slice(0, 7); ok("sayaçlar tutuyor", sb.hits.get("say:yayin:" + ay)?.n === 2 && sb.hits.get("say:kisi:" + ay)?.n === 1); ok("sayaçta isim ya da kod yok", [...sb.hits.keys()].filter((k) => k.startsWith("say:")).every((k) => /^say:[a-z]+:\d{4}-\d\d$/.test(k)));
  // Temizlik
  ok("temizlik şifresiz çalışmaz", (await cop()).status === 401 && (await cop("Bearer yanlis")).status === 401); await cop("Bearer cop"); ok("yeni yayın durur", varMi(A) && varMi(B) && dosyaVar(A));
  const bt = (await istek("/" + B, null, { op: "join", name: "Naz" })).token; await yukle(B, bt); for (const r of sb.kv.values()) if (r.room === B) r.updated_at = new Date(Date.now() - 31 * 864e5).toISOString();
  const c = await (await cop("Bearer cop")).json(); ok("30 gündür kullanılmayan yayın dosyalarıyla silinir", c.silinen === 1 && !varMi(B) && !dosyaVar(B)); ok("listeden de düşer", !(await hesap(mert)).yayinlar.length); ok("ötekine dokunmaz", varMi(A) && dosyaVar(A));
  // Hesap silme, ekrandan
  // Silinecek yayının açık kalan yönetim sayfası 404 alır; hata sayılmasın diye önce kapanır
  ok("açık sayfa silinecek yayının", m.url().endsWith(A)); await m.close();
  n.on("dialog", (d) => d.accept()); await n.getByRole("button", { name: "Hesabımı sil" }).click(); await n.getByRole("heading", { name: "Yayınların" }).waitFor({ state: "detached" });
  ok("hesap silinince her şeyi gider", !varMi(A) && !dosyaVar(A) && ![...sb.kisi.values()].some((k) => k.email === "ece@ornek.test")); ok("silinen hesabın anahtarı geçmez", (await kur(ece, "x")).s === 401);
  const g = await W.telefon("gizlilik"); await g.goto(BASE + "/gizlilik"); await g.getByRole("heading", { name: "Ne saklanır?" }).waitFor(); await W.cek(g, "gizlilik"); await W.tasma(g, "gizlilik");
} catch (e) { ok("yarıda kaldı", false, e.message.slice(0, 600)); }
const hata = W.hatalar.filter((x) => !/WebSocket|realtime/.test(x)); ok("tarayıcı hatası yok", !hata.length, hata.slice(0, 5).join("\n   "));
await W.b.close(); app.kill(); sb.kapat(); bitti("hesap");
