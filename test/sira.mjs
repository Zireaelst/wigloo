// Ev sahibi PDF'leri masadan yükler, sırayı kurar; konuklar adına dokunup girer
import { readFileSync } from "node:fs";
import { BASE, bekle, bitti, istek, ok } from "./ortak.mjs";
import { pencereler, yayinKur } from "./pencere.mjs";
const W = await pencereler(), { cek, tasma } = W;
const { masa, tv, code, oku } = await yayinKur(W);
const host = await masa.evaluate((c) => localStorage.getItem("k26:host:" + c), code);
const op = (t, b) => istek("/" + code, t, b), nx = async () => op(host, { op: "next", rev: (await oku()).room.rev });
const faz = async (f, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (f(v.room, v)) return v; } throw new Error("Beklenen sahne gelmedi: " + (await oku()).room.phase); };
try {
  const y = await W.masaustu("pdf");
  const yap = async (ad) => { await y.setContent(`<style>body{margin:0}div{height:100vh;font:900 90px sans-serif;page-break-after:always;background:#fc3}</style><div>${ad}</div><div>Son</div>`); return y.pdf({ width: "1280px", height: "720px", printBackground: true, pageRanges: "1-2" }); };
  const dosya = async (name, ad) => ({ name, mimeType: "application/pdf", buffer: await yap(ad) });
  const ilk = process.env.PDF ? { name: "01-ece-wrapped-2026.pdf", mimeType: "application/pdf", buffer: readFileSync(process.env.PDF) } : await dosya("01-ece-wrapped-2026.pdf", "Ece");
  const kutu = masa.locator(".desk-d");
  await kutu.locator("input[type=file]").setInputFiles([await dosya("10 - ışıl.pdf", "Işıl"), ilk, await dosya("02_mert_sunum.pdf", "Mert")]);
  const adlar = await kutu.locator("ul input").evaluateAll((a) => a.map((i) => i.value)); ok("adlar dosyadan, sıra numaradan", adlar.join() === "Ece,Mert,Işıl", adlar.join());
  await cek(masa, "yonetim-yukle"); await kutu.getByRole("button", { name: "3 sunumu yükle" }).click();
  let kop = 0; await masa.route("**/upload?for=*", (r) => (kop++ === 1 ? r.abort() : r.continue()));
  let v = await faz((r, x) => x.players.filter((p) => p.slideCount).length === 3); ok("yarıda kopan bağlantı yüklemeyi bozmaz", kop >= 6); await kutu.getByText("PDF seç").waitFor();
  ok("sıralı akış açıldı", v.room.inOrder === true && v.players.every((p) => p.open)); console.log("  sayfalar:", v.players.map((p) => p.name + " " + p.slideCount).join(", "));
  await kutu.getByRole("button", { name: "Işıl yukarı" }).click(); await faz((r, x) => r.order.map((i) => x.players.find((p) => p.id === i).name).join() === "Ece,Işıl,Mert"); ok("sıra değişti", true);
  await cek(masa, "yonetim-sira"); await tasma(masa, "sunum kutusu"); await bekle(500); await cek(tv, "tv-lobi-sira");

  const T = await Promise.all(["Ece", "Işıl", "Mert", "Deniz"].map((k) => W.telefon(k)));
  await Promise.all(T.map(async (p, i) => { await p.goto(`${BASE}/${code}`); if (i < 3) await p.getByRole("button", { name: ["Ece", "Işıl", "Mert"][i] }).tap(); else await p.getByLabel("Adın", { exact: true }).fill("Deniz"); if (i === 1) { await cek(p, "telefon-adini-sec"); await tasma(p, "adını seç"); } await p.locator("form button.big").tap(); await p.locator(".who").waitFor(); }));
  v = await oku(); ok("konuklar yüklü sunumlarını aldı", v.players.length === 4 && v.players.every((p) => !p.open) && v.players.filter((p) => p.slideCount).length === 3);
ok("içerideki ada ev sahibi izin vermeden girilmez", (await op(null, { op: "join", name: "mert " })).s === 409 && (await op(null, { op: "join", name: "Mert", again: true })).s === 409);
  const tok = await T[3].evaluate((c) => localStorage.getItem("k26:me:" + c), code), mert = v.players.find((p) => p.name === "Mert").id;
  for (const [ad, b] of [["ekle", { op: "guest", name: "X" }], ["sırala", { op: "order", on: false }], ["başkasına yaz", { op: "saveDeck", player: mert, deck: { slides: [] } }]]) ok(`konuk yapamaz: ${ad}`, (await op(tok, b)).s === 403);

  await nx(); await nx();
  for (const [i, ad] of ["Ece", "Işıl", "Mert"].entries()) {
    v = await faz((r) => r.phase === "wheel" && r.wheel); ok(`${i + 1}. sırada ${ad}`, v.players.find((p) => p.id === v.room.presenterId).name === ad);
    await T[i].getByText("Sahne senin!").waitFor(); if (!i) { await bekle(1200); await cek(tv, "tv-sirada"); ok("isim perdeye taşmıyor", await tv.locator(".siradaki h1").evaluate((h) => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().right < innerWidth * 0.92; })); await cek(masa, "yonetim-sirada"); }
    await nx(); await faz((r) => r.phase === "present"); await T[i].getByText("Yayındasın").waitFor();
    if (!i) { await bekle(1500); await cek(tv, "tv-sunum-sira"); }
    for (let k = 0; k < 45 && (await oku()).room.phase === "present"; k++) await nx();
    await nx(); await faz((r) => r.phase === "score");
    await Promise.all(T.filter((_, k) => k !== i).map((p, k) => p.locator(".nums button").nth(6 + k).tap())); await faz((r, x) => x.scored.length === 3);
    await nx(); await faz((r, x) => r.cards?.[r.presenterId]?.avg === 8); await nx();
  }
  await faz((r) => r.phase === "voteIntro"); ok("sunumlar bitince ödül oylaması", true);
  // Karıştırma: düğme, sunmuş olanın yeri ve yetki
  await op(host, { op: "reset" }); const once = (await oku()).room.order.join();
  await kutu.getByRole("button", { name: "Sırayı karıştır" }).click(); const ucu = (r) => r.order.filter((i) => once.includes(i)); v = await faz((r) => ucu(r).join() !== once); ok("düğme sırayı karıştırır, kimse kaybolmaz", ucu(v.room).sort().join() === once.split(",").sort().join());
  await nx(); await nx(); v = await faz((r) => r.wheel); const ilkK = v.room.presenterId; await nx();
  const gorulen = new Set(); for (let k = 0; k < 12; k++) { await op(host, { op: "order", shuffle: true }); const r = (await oku()).room; gorulen.add(r.order.join()); if (r.presenterId !== ilkK || r.order[0] !== ilkK) gorulen.add("BOZUK"); }
  ok("sahnedeki yerinde kalır, bekleyenler karışır", !gorulen.has("BOZUK") && gorulen.size >= 2);
  ok("konuk karıştıramaz", (await op(tok, { op: "order", shuffle: true })).s === 403);
  // Çarka dönüş ve yarıda sıra değiştirme
  await op(host, { op: "reset" }); await nx(); await nx(); v = await faz((r) => r.wheel); await op(host, { op: "order", ids: [mert] }); v = await oku(); ok("beklerken sıra değişirse yeni kişi çıkar", v.room.presenterId === mert);
  await op(host, { op: "kick", player: mert }); v = await oku(); ok("sıradaki çıkarılırsa diğerine geçer", v.room.wheel && v.room.presenterId !== mert);
  await op(host, { op: "order", on: false }); v = await oku(); ok("çarka dönülür", !v.room.inOrder && !v.room.wheel); await nx(); ok("çark döner", (await oku()).room.wheel.spinAt > 0);
} catch (e) { ok("yarıda kaldı", false, e.message.slice(0, 900)); }
// Testin kendi kopardığı tek yükleme konsola düşer
const hata = W.hatalar.filter((h) => !/ERR_FAILED .*upload\?for=/.test(h));
ok("tarayıcı hatası yok", !hata.length && W.hatalar.length - hata.length <= 1, [...new Set(hata)].slice(0, 8).join("\n   "));
await W.b.close(); bitti("sıra");
