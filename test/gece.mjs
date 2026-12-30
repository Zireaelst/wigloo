// Gecenin ilk yarısı, düğmelere basarak: yayın kurma, evde hazırlık, sunumlar ve karneler
import { BASE, KISILER, bekle, bitti, ok } from "./ortak.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";
const W = await pencereler(), { cek, tasma } = W;
const ev = await W.masaustu("ev"); await ev.goto(BASE); await bekle(600); await cek(ev, "ana-sayfa"); await tasma(ev, "ana sayfa"); await ev.close();
const { masa, tv, code, oku } = await yayinKur(W);
const ileri = () => masa.locator(".desk-go .hot").click();
const faz = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (f(v.room, v)) return v; } const v = await oku(); throw new Error(`Beklenen sahne gelmedi, şu an: ${v.room.phase}`); };
try {
  // Davet linkini kopyala
  await masa.locator(".desk-k .btn").first().click(); await masa.getByText("Kopyalandı").waitFor();
  ok("hazırlık linki kopyalandı", (await masa.evaluate(() => navigator.clipboard.readText())).endsWith("/hazirla/" + code));

  // Evde hazırlık: şablon, PDF, seyircili şablon
  const pdfYap = await W.masaustu("pdf"); await pdfYap.setContent(["Mert Wrapped 2026", "412 kere “yoldayım” dedim", "Teşekkürler"].map((t, i) => `<div style="height:100vh;display:grid;place-items:center;font:900 90px sans-serif;text-align:center;page-break-after:always;color:#f5edd6;background:${["#dd4430", "#23765d", "#1b203e"][i]}">${t}</div>`).join("") + "<style>body{margin:0}</style>");
  const pdf = await pdfYap.pdf({ width: "1280px", height: "720px", printBackground: true, pageRanges: "1-3" }); await pdfYap.close();
  const [h0, h1, h2] = await Promise.all([0, 1, 2].map((i) => W.bilgisayar("hazırlık " + KISILER[i][0])));
  await h0.goto(`${BASE}/hazirla/${code}`); await bekle(500); await cek(h0, "hazirlik-giris");
  await Promise.all([
    (async () => { await katil(h0, "/hazirla/" + code, 0); await h0.getByRole("button", { name: /Hazır şablonla/ }).click(); await h0.getByRole("button", { name: /Klasik Wrapped/ }).click(); await h0.getByText("8 slayt").waitFor(); })(),
    (async () => { await katil(h1, "/hazirla/" + code, 1); await cek(h1, "hazirlik-bos"); await h1.locator(".starts input[type=file]").setInputFiles({ name: "mert.pdf", mimeType: "application/pdf", buffer: pdf }); await h1.getByText("3 slayt").waitFor(); })(),
    (async () => { await katil(h2, "/hazirla/" + code, 2); await h2.getByRole("button", { name: /Hazır şablonla/ }).click(); await h2.getByRole("button", { name: /Seyirciyle/ }).click(); await h2.getByText("6 slayt").waitFor(); })(),
  ]);
  await faz((r, v) => v.players.filter((p) => p.slideCount).length === 3); ok("üç sunum kaydedildi (şablon, PDF, seyircili)", true);
  await h0.bringToFront(); await bekle(500); await h0.evaluate(() => scrollTo(0, 0)); await cek(h0, "hazirlik"); await tasma(h0, "hazırlık");
  await h0.setViewportSize({ width: 390, height: 844 }); await bekle(300); await tasma(h0, "hazırlık, telefonda");

  // Parti: sekiz telefon
  const T = await Promise.all(KISILER.map((k) => W.telefon(k[0])));
  await T[3].goto(`${BASE}/${code}`); await bekle(400); await cek(T[3], "telefon-katil");
  // Sunumunu bilgisayarda hazırlayanlar telefona kişiye özel kareyle geçer
  const H = [h0, h1, h2], kare = async (h) => "/" + code + "#ben=" + (await h.evaluate((c) => localStorage.getItem("k26:me:" + c), code));
  await h0.getByText("Telefonunda devam et").click(); await h0.locator(".move-qr svg").waitFor(); await cek(h0, "hazirlik-telefona"); await W.tasma(h0, "telefona geçiş");
  await Promise.all(T.map(async (p, i) => { if (i > 2) return katil(p, "/" + code, i); await p.goto(BASE + (await kare(H[i]))); await p.locator(".who").waitFor(); }));
  ok("kare adresten silindi, kimse iki kez girmedi", !T[0].url().includes("#") && (await oku()).players.length === T.length);
  await Promise.all(H.map((h) => h.close()));
  const v0 = await faz((r, v) => v.players.length === 8); ok("sekiz telefon içeride, hazırlayanlar aynı kişi", v0.players.filter((p) => p.slideCount).length === 3);
  ok("telefonda sunum düzenleyici yok", (await T[0].locator(".editor, .starts").count()) === 0);
  const at = (id, v) => v.players.findIndex((p) => p.id === id), sira = v0.players.map((p) => KISILER.findIndex((k) => k[0] === p.name)), tel = (id, v) => T[sira[at(id, v)]];
  await bekle(700); await cek(tv, "tv-lobi"); await cek(T[0], "telefon-lobi"); await cek(masa, "yonetim"); await tasma(masa, "yönetim"); await tasma(T[0], "telefon lobi");

  await ileri(); await faz((r) => r.phase === "intro"); await bekle(4600); await cek(tv, "tv-acilis"); await ileri(); await faz((r) => r.phase === "wheel");
  await bekle(1200); await cek(tv, "tv-cark");
  for (let tur = 0; tur < 3; tur++) {
    await ileri(); let v = await faz((r) => r.wheel); const kim = v.room.presenterId, ad = v.players[at(kim, v)].name, sunan = tel(kim, v), izleyen = T.filter((p) => p !== sunan);
    await bekle(5900); if (!tur) await cek(tv, "tv-cark-kazanan");
    await ileri(); v = await faz((r) => r.phase === "present");
    await sunan.getByText("Yayındasın").waitFor(); const n = v.players[at(kim, v)].slideCount;
    await bekle(1900);
    if (ad === "Mert") { await cek(tv, "tv-pdf"); ok("PDF sayfası TV'de resim olarak", await tv.locator(".present img").first().evaluate((i) => i.naturalWidth > 1000)); }
    if (ad === "Ece") { await cek(sunan, "telefon-kumanda"); await tasma(sunan, "kumanda"); }
    if (!tur) { for (const p of izleyen.slice(0, 4)) await p.locator(".pad-e button").nth(3).tap(); await izleyen[0].getByLabel("Son dakika haberi").fill("Mutfakta çiğ köfte krizi"); await izleyen[0].getByRole("button", { name: "Gönder", exact: true }).tap(); await izleyen[0].getByText("Haber merkeze ulaştı").waitFor(); await bekle(600); await cek(tv, "tv-sunum"); await cek(izleyen[0], "telefon-tepki"); await cek(masa, "yonetim-sunum"); }
    // Sunucu slaytları kendi telefonundan geçer
    for (let s = 0; s < n; s++) {
      v = await faz((r) => r.phase === "present" && r.slide === s);
      const l = v.room.live;
      if (l?.kind === "cloud") { await Promise.all(izleyen.map(async (p, i) => { await p.getByLabel("Kelimen").fill(["yoldayım", "kebap", "yoldayım", "kahve", "geç kalma", "kaos", "kahve"][i]); await p.getByRole("button", { name: "Yolla" }).tap(); })); await faz((r, x) => x.live?.by.length === 7); await bekle(900); await cek(tv, "tv-bulut"); }
      if (l?.kind === "poll" && l.secret) { await Promise.all(izleyen.map((p, i) => p.locator(".opts button").nth(i % 4).tap())); await faz((r, x) => x.live?.by.length === 7); await bekle(500); await cek(izleyen[1], "telefon-anket"); await sunan.getByRole("button", { name: /Cevabı göster/ }).tap(); await faz((r) => !r.live.open); await bekle(900); await cek(tv, "tv-anket"); }
      if (l?.kind === "mystery") { await sunan.getByRole("button", { name: "Fotoğrafı aç" }).tap(); await faz((r) => !r.live.open); }
      await bekle(200);
      await sunan.getByRole("button", { name: s === n - 1 ? "Sunumu bitir" : "İleri", exact: true }).tap();
    }
    await faz((r) => r.phase === "applause"); await Promise.all(izleyen.map(async (p) => { for (let k = 0; k < 9; k++) await p.locator(".pad-e button").nth(1).tap(); })); await bekle(1600); if (!tur) await cek(tv, "tv-alkis");
    // Karne: damga + puan
    await ileri(); await faz((r) => r.phase === "score"); await Promise.all(izleyen.map((p) => p.locator(".nums").waitFor()));
    await Promise.all(izleyen.slice(0, 5).map(async (p, i) => { await p.locator(".stamps button").nth([0, 0, 3, 0, 1][i]).tap(); await p.locator(".nums button").nth([8, 6, 9, 7, 5][i] - (ad === "Mert" ? 2 : 0)).tap(); }));
    await faz((r, x) => x.scored.length === 5); await bekle(1400);
    if (!tur) { ok("masada bekleyen iki kişi görünüyor", (await masa.locator(".desk-late > span > span").count()) === 2); await cek(tv, "tv-karne-bekliyor"); await cek(izleyen[0], "telefon-karne"); await tasma(izleyen[0], "telefon karne"); await cek(sunan, "telefon-karne-sunucu"); await cek(masa, "yonetim-karne"); }
    await Promise.all(izleyen.slice(5).map((p) => p.locator(".nums button").nth(ad === "Mert" ? 4 : 9).tap())); await faz((r, x) => x.scored.length === 7);
    await ileri(); v = await faz((r) => r.cards?.[kim]); ok(`${ad} karnesini aldı: ${v.room.cards[kim].avg}`, v.room.cards[kim].avg > 0);
    await tv.locator(".score strong").waitFor({ timeout: 12000 }); await bekle(900); if (tur === 1) await cek(tv, "tv-karne");
    await ileri(); await faz((r) => r.phase === (tur < 2 ? "wheel" : "voteIntro"));
  }
} catch (e) { ok("gece yarıda kaldı", false, e.message.slice(0, 900)); await tv.screenshot({ path: (process.env.TMPDIR || "/tmp") + "/parti-hata.png" }).catch(() => {}); }
ok("tarayıcı hatası yok", !W.hatalar.length, [...new Set(W.hatalar)].slice(0, 8).join("\n   "));
await W.b.close(); bitti("sunum gecesi");
