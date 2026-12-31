// Beş mini oyun, düğmelere basarak. Süreler ve patlama kendiliğinden işler; kimse "ileri" demez.
import { KISILER, bekle, bitti, ok } from "./ortak.mjs";
import { SECS, VUR_PUAN, vurPlan } from "./vur-plan.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";
const W = await pencereler(), { cek, tasma } = W, { masa, tv, code, oku } = await yayinKur(W);
const T = await Promise.all(KISILER.map((k) => W.telefon(k[0])));
const adim = async (s, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (v.room.game?.step === s) return v; } throw new Error(`"${s}" adımı gelmedi: ${(await oku()).room.game?.step}`); };
const ac = async (ad) => { await masa.getByRole("button", { name: "Oyunlar" }).click(); await masa.locator(".g-cards button", { hasText: ad }).click(); await masa.getByRole("button", { name: `${ad} oyununu aç` }).click(); await adim("intro"); await masa.locator(".desk-go .hot", { hasText: "Oyunu başlat" }).waitFor(); await bekle(1300); };
const ileri = () => masa.locator(".desk-go .hot").click();
try {
  await katil(T[0], "/" + code, 0); await katil(T[1], "/" + code, 1);
  await masa.getByRole("button", { name: "Oyunlar" }).click(); await masa.getByRole("button", { name: /oyununu aç/ }).click(); await masa.getByText("en az 3 kişi").waitFor(); ok("iki kişiyle oyun açılmaz, sebebi yazıyor", true);
  await Promise.all(T.slice(2).map((p, i) => katil(p, "/" + code, i + 2)));

  await ac("Laf Cambazı"); await cek(tv, "oyun-laf-tanitim"); await cek(masa, "yonetim-oyun"); await ileri(); await adim("play");
  const L = ["Her şey bir tostla başladı", "Beş dakikaya oradayım", "Ben hesaplarım, siz rahat olun", "Şarjım bitiyor", "Uyumadım, gözümü dinlendiriyordum", "Pazartesi başlıyorum", "Valla bu sefer yoldayım", "Bakarız"];
  await T[2].getByLabel("Cevabın").fill(L[2]); await bekle(700); await cek(T[2], "telefon-laf"); await tasma(T[2], "telefon laf");
  await Promise.all(T.map(async (p, i) => { await p.getByLabel("Cevabın").fill(L[i]); await p.getByRole("button", { name: "Gönder" }).tap(); })); ok("laf: herkes yollayınca oylama kendiliğinden açıldı", Boolean(await adim("vote")));
  await bekle(1200); await cek(tv, "oyun-laf-oylama");
  const say = await Promise.all(T.map((p) => p.locator(".opts button").count())); ok("laf: kendi cümlesi listede yok", say.every((n) => n === 7), say.join());
  await Promise.all(T.map((p, i) => p.locator(".opts button", { hasText: i === 4 ? L[0] : L[4] }).tap())); let v = await adim("reveal"); ok("laf: kazanan doğru", v.players.find((p) => p.id === v.room.game.winners[0])?.name === "Selin" && v.scores[v.room.game.winners[0]] === 700);
  await bekle(1500); await cek(tv, "oyun-laf"); await ileri();

  await ac("Sanat Köşesi"); await ileri(); await adim("play");
  await Promise.all(T.map(async (p, i) => {
    const k = await p.locator(".draw canvas").boundingBox(), ciz = async (pts) => { await p.mouse.move(k.x + pts[0][0] * k.width, k.y + pts[0][1] * k.height); await p.mouse.down(); for (const [x, y] of pts.slice(1)) await p.mouse.move(k.x + x * k.width, k.y + y * k.height, { steps: 2 }); await p.mouse.up(); };
    const yay = (cx, cy, rx, ry, a = 0, b = 6.4) => Array.from({ length: 17 }, (_, j) => { const t = a + ((b - a) * j) / 16; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
    await p.locator(".inks button").nth(1 + (i % 7)).tap(); await p.getByRole("button", { name: "Kalın" }).tap(); await ciz(yay(.5, .42, .24 + (i % 3) * .03, .26)); await ciz([[.5, .7], [.5, .95], [.3, .8]]); await ciz([[.5, .76], [.74, .84 - (i % 4) * .05]]);
    await p.locator(".inks button").first().tap(); await p.getByRole("button", { name: "Orta" }).tap(); await ciz(yay(.41, .36, .03, .04)); await ciz(yay(.59, .36, .03, .04)); await ciz(yay(.5, i % 2 ? .47 : .6, .12, .08, i % 2 ? .2 : 3.4, i % 2 ? 2.9 : 6));
    for (let s = 0; s < 3 + (i % 4); s++) await ciz([[.34 + s * .06, .2], [.3 + s * .08, .08 + (i % 2) * .05]]);
  }));
  await cek(T[1], "telefon-ciz"); await tasma(T[1], "telefon çiz"); await Promise.all(T.map((p) => p.getByRole("button", { name: "Bitti" }).tap()));
  await adim("vote", 15000); ok("çiz: sekiz eser sergide", (await oku()).room.game.entries.length === 8); await bekle(1200); await cek(T[0], "telefon-galeri");
  ok("çiz: çizimler TV'de yüklendi", await tv.locator(".g-show img").evaluateAll((a) => a.filter((i) => /files|storage/.test(i.src)).length === 8 && a.every((i) => i.naturalWidth > 0)));
  await Promise.all(T.map((p, i) => p.locator(".gallery button").nth(i % 3).tap())); await adim("reveal"); await bekle(1500); await cek(tv, "oyun-ciz"); await ileri();

  await ac("Kim Yapar?"); await ileri(); await adim("play"); await Promise.all(T.map((p, i) => p.locator(".ballot button", { hasText: ["Can", "Can", "Can", "Can", "Ece", "Ece", "Burak", "Can"][i] }).tap()));
  v = await adim("reveal"); ok("kim: çoğunluk doğru", v.players.find((p) => p.id === v.room.game.winners[0])?.name === "Can"); await bekle(1500); await cek(tv, "oyun-kim"); await ileri();

  await ac("Bomba Kimde?"); await ileri(); await adim("play"); const t0 = Date.now(); let atis = 0;
  for (let k = 0; k < 6; k++) { v = await oku(); if (v.room.game?.step !== "play") break; const p = T[KISILER.findIndex((x) => x[0] === v.players.find((q) => q.id === v.bomb.holder).name)]; await p.getByText("Bomba sende!").waitFor(); if (k === 1) { await bekle(1300); await cek(tv, "oyun-bomba"); await cek(p, "telefon-bomba"); await tasma(p, "telefon bomba"); } await p.locator(".ballot button").nth(k % 5).tap(); atis++; const eski = v.bomb.passes; for (let j = 0; j < 30 && (await oku()).bomb?.passes === eski; j++) await bekle(100); await bekle(400); }
  ok("bomba elden ele gezdi", atis === 6 && (await oku()).bomb.passes === 6); v = await adim("reveal", 50000); ok(`bomba kendiliğinden patladı (${Math.round((Date.now() - t0) / 1000)} sn)`, v.room.game.winners.length === 1); await bekle(1200); await cek(tv, "oyun-bomba-patladi");
  await ileri(); ok("lobiye dönüldü", (await oku()).room.phase === "lobby" || (await bekle(600), (await oku()).room.phase === "lobby"));

  await ac("Waddly'yi Vur"); await cek(tv, "oyun-vur-tanitim"); await ileri(); v = await adim("play"); const g = v.room.game, plan = vurPlan(g.id), bas = g.endAt - SECS.vur * 1000 - (v.now - Date.now());
  // Ece hep doğru deliğe, Mert hep yanlışa, Elif ayıya da vurur
  let beklenen = 0, elif = 0;
  for (const [i, c] of plan.entries()) {
    if (i > 13) break;
    await bekle(Math.max(0, bas + c.at + 650 - Date.now()));
    const vur = (p, h) => p.getByLabel(`${h + 1}. delik`).tap({ timeout: 1200 });
    const is = [vur(T[1], (c.hole + 1) % 6)];
    if (c.kim !== "ayi") { is.push(vur(T[0], c.hole)); beklenen += VUR_PUAN[c.kim]; }
    is.push(vur(T[2], c.hole)); elif = Math.max(0, elif + VUR_PUAN[c.kim]); await Promise.all(is);
    if (i === 3) { await bekle(500); await Promise.all([cek(tv, "oyun-vur"), cek(T[0], "telefon-vur")]); await tasma(T[0], "telefon vur"); await tasma(tv, "tv vur"); }
  }
  v = await adim("reveal", 30000); const kim = (ad) => v.players.find((p) => p.name === ad).id;
  ok("vur: süre bitince kapandı, sayılar tuttu", v.room.game.counts[kim("Ece")] === beklenen && (v.room.game.counts[kim("Elif")] || 0) === elif && !v.room.game.counts[kim("Mert")], JSON.stringify([v.room.game.counts, beklenen, elif]));
  await bekle(1500); await cek(tv, "oyun-vur-sonuc"); await cek(T[0], "telefon-vur-sonuc"); await ileri(); await bekle(600);
  await masa.getByRole("button", { name: "Oyunlar" }).click(); await bekle(300); ok("puan tablosu masada", (await masa.locator(".g-rank li").count()) >= 5);
} catch (e) { ok("oyunlar yarıda kaldı", false, e.message.slice(0, 900)); }
// İki kişiyle açma denemesinin reddi beklenen tek hata
const H = W.hatalar.filter((h) => !/^masa: .*status of 400/.test(h)); ok("tarayıcı hatası yok", !H.length, [...new Set(H)].slice(0, 8).join("\n   "));
await W.b.close(); bitti("mini oyunlar");
