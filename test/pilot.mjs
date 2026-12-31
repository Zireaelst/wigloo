// Pilot: Kulaktan Kulağa oyunu ve sunumda ekrana fırlatma
import { BASE, KISILER, bekle, bitti, istek, oda, ok } from "./ortak.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";

// Kurallar: dört kişi, üç tur
{
  const { host, bots, B, op, vw, nx, up } = await oda(4, 1);
  await op(host, { op: "game", kind: "zincir" }); await nx(); let v = await vw(), g = v.room.game; const O = g.order, tok = (id) => bots.find((b) => b.id === id).token;
  ok("4 kişiyle 3 tur, herkes halkada", g.rounds === 3 && new Set(O).size === 4);
  ok("boş cümle ve ilk turda resim reddedilir", (await op(B[0], { op: "gsub", game: g.id, round: 0, text: " " })).s === 400 && (await op(B[0], { op: "gsub", game: g.id, round: 0, img: "/api/files/x.png" })).s === 400);
  await Promise.all(O.map((p, i) => op(tok(p), { op: "gsub", game: g.id, round: 0, text: "cumle" + i }))); v = await vw(host); ok("eşzamanlı dört cümle, hiçbiri sızmıyor", v.played.length === 4 && !JSON.stringify(v).includes("cumle"));
  const gec = await istek("/" + v.room.code, null, { op: "join", name: "Geç" });
  await nx(); const is = await Promise.all(O.map(async (p) => (await vw(tok(p))).me.task?.text)); ok("herkes solundakinin cümlesini çiziyor", is.join() === O.map((_, i) => "cumle" + ((i + 3) % 4)).join(), is.join());
  ok("geç gelen oynayamaz, akışı da bekletmez", (await op(gec.token, { op: "gsub", game: g.id, round: 1, img: "/api/files/x.png" })).s === 400);
  ok("önceki turun cevabı kabul edilmez", (await op(tok(O[0]), { op: "gsub", game: g.id, round: 0, text: "geç" })).s === 409);
  const url = await Promise.all(O.slice(0, 3).map((p) => up(tok(p), "public/e/1f98a.webp"))); await Promise.all(url.map((img, i) => op(tok(O[i]), { op: "gsub", game: g.id, round: 1, img })));
  await nx(); const t2 = await Promise.all(O.map(async (p) => (await vw(tok(p))).me.task)); ok("çizim sıradakine gider; çizmeyenin yerine cümle", t2[1].img === url[0] && t2[2].img === url[1] && t2[3].img === url[2] && t2[0].text === "cumle2", JSON.stringify(t2));
  await Promise.all(O.map((p, i) => op(tok(p), { op: "gsub", game: g.id, round: 2, text: "son" + i }))); await nx(); v = await vw(); g = v.room.game;
  ok("yalnızca açılan zincir gönderilir", g.step === "reveal" && g.total === 4 && g.chains.length === 1 && g.chains[0].map((e) => e.text || "çizim").join() === "cumle0,çizim,son2", JSON.stringify(g.chains));
  ok("oynayan herkese 50 puan", O.every((p) => v.scores[p] === 50) && !v.scores[gec.id]);
  for (let k = 0; k < 3; k++) await nx(); ok("dört zincir de açıldı", (await vw()).room.game.chains.length === 4); await nx(); ok("oyun bitince lobiye", (await vw()).room.phase === "lobby");
  await op(host, { op: "game", kind: "zincir" }); for (let k = 0; k < 6; k++) await nx(); v = await vw(); ok("kimse oynamazsa çökmez", v.room.game.step === "reveal" && v.room.game.total === 0); await nx(); ok("boş oyundan çıkılır", (await vw()).room.phase === "lobby");
  const at = (t, o) => op(t, { op: "throw", e: "f-domates", x: .5, y: .5, ...o }); ok("sunum yokken fırlatılmaz", !(await at(B[1])).ok);
  await op(host, { op: "stage", player: bots[0].id }); ok("izleyen fırlatır; sunan, girişsiz ve uydurma emoji fırlatamaz", (await at(B[1])).ok && !(await at(B[0])).ok && (await at(null)).s === 401 && !(await at(B[1], { e: "🚀" })).ok);
  ok("kapatmayı yalnızca yönetici yapar", (await op(B[1], { op: "throwing", on: false })).s === 403); await op(host, { op: "throwing", on: false }); ok("kapalıyken fırlatılmaz", !(await at(B[1])).ok);
}

const W = await pencereler(), { cek, tasma } = W, { masa, tv, code, oku } = await yayinKur(W), N = 5;
const T = await Promise.all(KISILER.slice(0, N).map((k) => W.telefon(k[0])));
const tur = async (f, ms = 12000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (f(v.room.game, v)) return v; } throw new Error("adım gelmedi: " + JSON.stringify((await oku()).room.game).slice(0, 200)); };
const ileri = () => masa.locator(".desk-go .hot").click();
try {
  await Promise.all(T.map((p, i) => katil(p, "/" + code, i)));
  await masa.getByRole("button", { name: "Oyunlar" }).click(); await masa.locator(".g-cards button", { hasText: "Kulaktan Kulağa" }).click(); await cek(masa, "yonetim-pilot"); await masa.getByRole("button", { name: "Kulaktan Kulağa oyununu aç" }).click(); await tur((g) => g?.step === "intro"); await bekle(1200); await cek(tv, "zincir-tanitim"); await ileri();
  await tur((g) => g.round === 0 && g.step === "play");
  await T[0].getByRole("button", { name: "Fikir ver" }).tap(); ok("fikir düğmesi doldurur", (await T[0].getByLabel("Cümlen").inputValue()).length > 5); await cek(T[0], "telefon-zincir-yaz"); await tasma(T[0], "zincir yazı");
  const C = ["Halay başında bir penguen", "Yoldayım yazıp yatakta yatan ayı", "Uzayda çay demleyen astronot", "Pizza dağıtan ejderha", "Terlik fırlatan anne"];
  await Promise.all(T.map(async (p, i) => { await p.getByLabel("Cümlen").fill(C[i]); await p.getByRole("button", { name: "Gönder", exact: true }).tap(); }));
  const ciz = async () => { await Promise.all(T.map(async (p, i) => { await p.locator(".draw canvas").waitFor(); const k = await p.locator(".draw canvas").boundingBox(); await p.locator(".inks button").nth(i + 1).tap(); await p.getByRole("button", { name: "Kalın" }).tap(); await p.mouse.move(k.x + k.width * .75, k.y + k.height * .45); await p.mouse.down(); for (let a = 0; a < 6.6; a += .35) await p.mouse.move(k.x + k.width * (.5 + .25 * Math.cos(a)), k.y + k.height * (.45 + .25 * Math.sin(a * (1 + i % 3)))); await p.mouse.up(); })); };
  const yaz = async (r) => { await Promise.all(T.map(async (p, i) => { await p.getByLabel("Gördüğünü yaz").fill(["Sinirli bir patates", "Dans eden çaydanlık", "Uyuyan bir uzaylı", "Annemin eski arabası", "Yılbaşı ağacına çarpan martı ve yanında duran çok şaşkın bir amca"][(i + r) % 5]); })); if (r === 2) { await cek(T[1], "telefon-zincir-tarif"); await tasma(T[1], "zincir tarif"); } await Promise.all(T.map((p) => p.getByRole("button", { name: "Gönder", exact: true }).tap())); };
  for (let r = 1; r < N; r++) { ok(`${r + 1}. tur kendiliğinden açıldı`, Boolean(await tur((g) => g.round === r))); if (r % 2) { await ciz(); if (r === 1) { await bekle(700); await cek(tv, "zincir-ciz"); await cek(T[1], "telefon-zincir-ciz"); await tasma(T[1], "zincir çizim"); } await Promise.all(T.map((p) => p.getByRole("button", { name: "Bitti" }).tap())); } else await yaz(r); }
  await tur((g) => g.step === "reveal"); await T[0].getByText("Zincirler TV'de").waitFor(); await T[0].locator(".pad-e button").first().tap();
  await tv.locator(".g-chain li.last.on").waitFor({ timeout: 20000 }); await bekle(900); await cek(tv, "zincir-sonuc");
  ok("zincirdeki çizimler TV'de yüklendi, kart taşmıyor", await tv.locator(".g-chain").evaluate((c) => [...c.querySelectorAll("li > div img")].length === 2 && [...c.querySelectorAll("li > div img")].every((i) => i.naturalWidth > 0) && [...c.querySelectorAll("li > div")].every((d) => d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1) && c.getBoundingClientRect().bottom < innerHeight));
  ok("düğme sonraki zinciri söylüyor", (await masa.locator(".desk-go .hot").textContent()) === "Sonraki zincir"); await ileri(); await tur((g) => g.show === 1); for (let k = 2; k < 6; k++) { await bekle(500); await ileri(); await tur((g) => (k < 5 ? g?.show === k : !g)); }

  // Fırlatma
  const S = (kind, theme, o) => ({ id: "s" + theme, kind, theme, anim: "pop", fx: "none", ...o }), ece = await T[0].evaluate((c) => localStorage.getItem("k26:me:" + c), code);
  await istek("/" + code, ece, { op: "saveDeck", deck: { slides: [S("cover", "kobalt", { title: "Ece Wrapped", text: "Domatesler hazır mı?" }), S("stat", "gece", { title: "Bu yıl", value: "347" })] } });
  await masa.getByRole("button", { name: "Yayın akışı" }).click(); await masa.locator(".m-list li", { hasText: "Ece" }).getByRole("button", { name: "Sahneye al" }).click(); await T[0].getByText("Yayındasın").waitFor(); await T[1].locator(".throw-t").waitFor();
  ok("sunanın telefonunda fırlatma yok", (await T[0].locator(".throw").count()) === 0); await bekle(1500);
  const vur = async (p, ad, x, y) => { await p.getByRole("button", { name: ad, exact: true }).tap(); const k = await p.locator(".throw-t").boundingBox(); await p.locator(".throw-t").tap({ position: { x: k.width * x, y: k.height * y } }); };
  await vur(T[1], "Domates", .25, .3); const kare = tv.locator(".splats > span").first(); await kare.waitFor({ state: "attached" });
  const yer = await tv.evaluate(() => { const s = document.querySelector(".splats").getBoundingClientRect(), p = document.querySelector(".splats > span").getBoundingClientRect(); return [(p.left - s.left) / s.width, (p.top - s.top) / s.height]; }); ok("nişan alınan yere isabet", Math.abs(yer[0] - .25) < .03 && Math.abs(yer[1] - .3) < .04, yer.join());
  await Promise.all([vur(T[1], "Domates", .3, .7), vur(T[2], "Yumurta", .7, .3), vur(T[3], "Gül", .55, .75), vur(T[4], "Terlik", .85, .65)]); await bekle(650); ok("gül ve terlik ekranda duruyor", await tv.locator(".splats .dry .emo-i").evaluateAll((a) => a.length === 2 && a.every((i) => { const r = i.getBoundingClientRect(); return i.naturalWidth > 0 && r.width > 40 && r.top > 0 && r.bottom < innerHeight && getComputedStyle(i).opacity === "1"; }))); await cek(tv, "firlatma"); await cek(T[1], "telefon-firlat"); await tasma(T[1], "fırlatma");
  await bekle(4600); ok("lekeler temizleniyor", (await tv.locator(".splats > span").count()) === 0);
  await masa.getByLabel(/fırlatılabilsin/).click(); await T[1].locator(".throw-t").waitFor({ state: "detached" }); ok("masadan kapatılınca telefondan kalkıyor", true); await cek(masa, "yonetim-firlat"); await tasma(masa, "yönetim");
} catch (e) { ok("yarıda kaldı", false, e.message.slice(0, 900)); }
ok("tarayıcı hatası yok", !W.hatalar.length, [...new Set(W.hatalar)].slice(0, 8).join("\n   "));
await W.b.close(); bitti("pilot");
