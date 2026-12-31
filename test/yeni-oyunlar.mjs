// Palavra, Casus Kim? ve Kıpırdama!: önce kurallar, sonra aynı oyunlar gerçek ekranlarda.
import { KISILER, bekle, bitti, oda, ok } from "./ortak.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";
import { SECS, donPlan } from "./vur-plan.mjs";
const kurallar = async () => {
  const { host, bots, B, op, vw, nx } = await oda(5), id = (i) => bots[i].id;
  await op(host, { op: "game", kind: "yalan" }); await nx(); let v = await vw(host), g = v.room.game, on = { ...v.scores };
  ok("palavra: gerçek cevap yazma sırasında TV'ye bile gitmez", !g.secret && !g.prompt.includes("|"));
  for (let i = 0; i < 4; i++) await op(B[i], { op: "gsub", game: g.id, text: `palavra ${i}.` });
  await nx(); v = await vw(host); g = v.room.game; ok("palavra: dört yalan bir gerçek, imza ve işaret yok", g.entries.length === 5 && g.entries.every((e) => !("by" in e) && !("real" in e)) && !g.secret);
  const gercek = g.entries.find((e) => !/^Palavra \d$/.test(e.text)), yalan0 = g.entries.find((e) => e.text === "Palavra 0"); ok("palavra: baş harf ve nokta eşitlendi", Boolean(gercek && yalan0));
  ok("palavra: kendi yalanına oy yok", (await op(B[0], { op: "gvote", game: g.id, target: yalan0.id })).s === 400);
  await op(B[0], { op: "gvote", game: g.id, target: gercek.id }); await op(B[1], { op: "gvote", game: g.id, target: yalan0.id }); await op(B[4], { op: "gvote", game: g.id, target: yalan0.id });
  await nx(); v = await vw(); ok("palavra: bilen 100, kandıran kişi başı 50", v.scores[id(0)] === 200 && !v.scores[id(1)] && v.room.game.winners.join() === id(0) && v.room.game.entries.find((e) => e.real)?.text === gercek.text, JSON.stringify([v.scores, on]));
  await op(host, { op: "game", kind: "yalan" }); await nx(); g = (await vw()).room.game; await op(B[0], { op: "gsub", game: g.id, text: "x" }); await nx(); const c = (await vw()).room.game.entries.find((e) => e.text !== "X").text; await nx(); ok("palavra: tek yalanla da oynanır", Boolean(c));

  await op(host, { op: "game", kind: "casus" }); await nx(); v = await vw(host); g = v.room.game; ok("casus: kelime ve casus TV'ye gitmez", !g.secret && !g.spy && g.order.length === 5);
  const gor = await Promise.all(B.map(async (t) => (await vw(t)).me.task)), ca = gor.findIndex((x) => x.spy), kelime = gor.find((x) => x.text).text; ok("casus: tek casus var, kalanlar aynı kelimeyi görüyor", gor.filter((x) => x.spy).length === 1 && gor.filter((x) => x.text === kelime).length === 4 && !gor[ca].text);
  const b4 = (await vw()).scores; await nx(); g = (await vw()).room.game; const obur = [0, 1, 2, 3, 4].filter((i) => i !== ca); ok("casus: kendine oy yok", (await op(B[ca], { op: "gvote", game: g.id, target: id(ca) })).s === 400);
  await op(B[ca], { op: "gvote", game: g.id, target: id(obur[0]) }); for (const i of obur.slice(0, 3)) await op(B[i], { op: "gvote", game: g.id, target: id(ca) }); await nx(); v = await vw();
  ok("casus: yakalanınca bilenler 100 alır", v.room.game.spy === id(ca) && v.room.game.secret === kelime && obur.slice(0, 3).every((i) => v.scores[id(i)] - (b4[id(i)] || 0) === 100) && (v.scores[id(ca)] || 0) === (b4[id(ca)] || 0));
  await op(host, { op: "game", kind: "casus" }); await nx(); const g2 = await Promise.all(B.map(async (t) => (await vw(t)).me.task)), c2 = g2.findIndex((x) => x.spy), o2 = [0, 1, 2, 3, 4].filter((i) => i !== c2), b5 = (await vw()).scores; await nx(); g = (await vw()).room.game;
  await op(B[o2[0]], { op: "gvote", game: g.id, target: id(c2) }); await op(B[o2[1]], { op: "gvote", game: g.id, target: id(o2[0]) }); await nx(); v = await vw(); ok("casus: eşitlikte casus kaçar, 200 alır", v.room.game.winners.join() === id(c2) && v.scores[id(c2)] - (b5[id(c2)] || 0) === 200);

  await op(host, { op: "game", kind: "don" }); await nx(); g = (await vw()).room.game; const plan = donPlan(g.id); ok("kıpırdama: koşma ve durma sırayla, süreyi doldurur", !plan[0].bak && plan.every((c, i) => !i || c.bak !== plan[i - 1].bak) && plan.at(-1).at + plan.at(-1).d === SECS.don * 1000);
  const hile = await op(B[0], { op: "gstep", game: g.id, n: 100 }); ok("kıpırdama: ilk saniyede yolu bitiremez", hile.n < 60, String(hile.n));
  const b6 = (await vw()).scores; await bekle(600); /* ilk anlarda hile sınırı 5 adımı bile kırpar */ await op(B[1], { op: "gstep", game: g.id, n: 5 }); await op(B[2], { op: "gstep", game: g.id, n: 3 }); await op(B[3], { op: "gstep", game: g.id, n: 2 }); await op(B[0], { op: "gstep", game: g.id, n: 0, x: true }); await nx(); v = await vw();
  ok("kıpırdama: ilk üç 200, 150, 100", [200, 150, 100].every((p, i) => v.scores[id(i + 1)] - (b6[id(i + 1)] || 0) === p) && v.room.game.winners.join() === id(1));
};
const ekranlar = async () => {
  const W = await pencereler(), { cek, tasma } = W, { masa, tv, code, oku } = await yayinKur(W), T = await Promise.all(KISILER.slice(0, 5).map((k) => W.telefon(k[0])));
  const adim = async (s, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (v.room.game?.step === s) return v; } throw new Error(`"${s}" adımı gelmedi`); };
  const ileri = () => masa.locator(".desk-go .hot").click(), ac = async (ad) => { await masa.getByRole("button", { name: "Oyunlar" }).click(); await masa.locator(".g-cards button", { hasText: ad }).click(); await masa.getByRole("button", { name: `${ad} oyununu aç` }).click(); await adim("intro"); await masa.locator(".desk-go .hot", { hasText: "Oyunu başlat" }).waitFor(); await bekle(900); };
  await Promise.all(T.map((p, i) => katil(p, "/" + code, i)));
  await ac("Palavra"); await cek(masa, "yonetim-oyunlar"); await cek(tv, "oyun-palavra-tanitim"); await ileri(); await adim("play"); await bekle(1900); await cek(tv, "oyun-palavra-yaz");
  await Promise.all(T.map(async (p, i) => { await p.getByLabel("Palavran").fill(["pamuk şeker", "eski gazete", "üç kilo fındık", "dans eden ayı", "nane şekeri"][i]); await p.getByRole("button", { name: "Gönder" }).tap(); }));
  let v = await adim("vote"); await bekle(1100); await cek(tv, "oyun-palavra-oylama"); await cek(T[0], "telefon-palavra"); await tasma(T[0], "telefon palavra"); await Promise.all(T.map((p) => p.locator(".opts button").first().tap())); v = await adim("reveal"); ok("palavra: herkes oylayınca kendiliğinden açıldı", v.room.game.entries.some((e) => e.real)); await bekle(1300); await cek(tv, "oyun-palavra"); await cek(T[1], "telefon-palavra-sonuc"); await ileri();
  await ac("Casus Kim?"); await ileri(); await adim("play"); await bekle(1900); await cek(tv, "oyun-casus"); let casus = -1;
  for (const [i, p] of T.entries()) { const b = p.locator(".kelime button"); const k = await b.boundingBox(); await p.mouse.move(k.x + k.width / 2, k.y + k.height / 2); await p.mouse.down(); await bekle(150); if (await p.getByText("Casus sensin!").count()) casus = i; if (i === 0) { await cek(p, "telefon-casus"); await tasma(p, "telefon casus"); } await p.mouse.up(); await bekle(80); if (!i) ok("casus: parmak kalkınca kelime gizleniyor", (await p.getByText("Basılı tut, gör").count()) === 1); }
  ok("casus: telefonda casus kendini görüyor", casus >= 0); await masa.locator(".desk-go .hot", { hasText: "Oylamaya geç" }).waitFor(); await ileri(); await adim("vote"); await bekle(700); await cek(tv, "oyun-casus-oylama");
  await Promise.all(T.map((p, i) => p.locator(".ballot button", { hasText: KISILER[i === casus ? (casus + 1) % 5 : casus][0] }).tap())); await adim("reveal"); await bekle(1300); await cek(tv, "oyun-casus-sonuc"); await cek(T[casus], "telefon-casus-sonuc"); await ileri();
  await ac("Kıpırdama!"); await ileri(); v = await adim("play"); const g = v.room.game, plan = donPlan(g.id), bas = g.endAt - SECS.don * 1000 - (v.now - Date.now()); let foto = 0;
  // İlk dördü kurala uyar, Selin Waddly bakarken de basar
  const kos = T.map((p, i) => p.evaluate(([plan, bas, son, i]) => new Promise((bit) => { const t = setInterval(() => {
    const ms = Date.now() - bas, c = plan.find((x) => ms >= x.at && ms < x.at + x.d), b = document.querySelector(".don-p > button"); if (ms > son || (!b && ms > 3000)) { clearInterval(t); bit(); return; }
    if (b && c && (!c.bak ? c.at + c.d - ms > 250 : i === 4 && ms - c.at > 700)) b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  }, 110 + i * 25); }), [plan, bas, SECS.don * 1000, i]));
  const cekim = (async () => { const c = plan.find((x) => x.bak && x.at > 5000), d = plan.find((x) => !x.bak && x.at > 5000); for (const [ad, x] of [["dur", c], ["kos", d]].sort((a, b) => a[1].at - b[1].at)) { await bekle(Math.max(0, bas + x.at + 1250 - Date.now())); await Promise.all([cek(tv, "oyun-don-" + ad), cek(T[4], "telefon-don-" + ad)]); foto++; } await tasma(tv, "tv kıpırdama"); await tasma(T[4], "telefon kıpırdama"); })();
  v = await adim("reveal", 50000); const erken = Date.now() - bas < SECS.don * 1000; await Promise.all([...kos, cekim]); ok("kıpırdama: ilk üç varınca süre beklemeden bitti", erken && Object.values(v.room.game.counts).sort().join() === "100,150,200"); ok("kıpırdama: Waddly bakarken basan ilk üçe giremedi", !v.room.game.counts[v.players.find((p) => p.name === "Selin").id]);
  await bekle(1300); await cek(tv, "oyun-don-sonuc"); await ileri(); ok("tarayıcı hatası yok", !W.hatalar.length, [...new Set(W.hatalar)].slice(0, 6).join("\n   ")); await W.b.close();
};
await Promise.all([kurallar, ekranlar].map((f) => f().catch((e) => ok(f.name + " yarıda kaldı", false, e.message.slice(0, 700)))));
bitti("yeni oyunlar");
