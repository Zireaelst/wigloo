// Aynı gece İngilizce: hiçbir ekranda Türkçe metin kalmamalı
import { BASE, bekle, bitti, istek, ok } from "./ortak.mjs";
import { pencereler } from "./pencere.mjs";
const W = await pencereler(), ad = ["Sam", "Alex", "Kim", "Noah"];
const ac = async (n, o) => { const p = W.izle(await (await W.b.newContext({ locale: "en-US", ...o })).newPage(), n); await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); }); return p; };
const tel = (n) => ac(n, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const goruldu = new Set();
const bak = async (p, isim, cek = true) => {
  const kalan = await p.evaluate(() => { const o = [document.body.innerText]; document.querySelectorAll("[aria-label],[placeholder],[title]").forEach((e) => o.push(e.getAttribute("aria-label"), e.getAttribute("placeholder"), e.getAttribute("title"))); return o.filter(Boolean).join("\n").split("\n").filter((l) => /[çğışÇĞİŞ]|\b(oy|puan|slayt|sunum|kişi|sundu|geri|devam)\b/i.test(l) && !/Türkçe|Dil$/.test(l)); });
  ok(`İngilizce: ${isim}`, !kalan.length, kalan.slice(0, 6).join(" | ")); await W.tasma(p, isim); if (cek) await W.cek(p, "en/" + isim); goruldu.add(isim);
};
try {
  const masa = await ac("masa", { viewport: { width: 1440, height: 900 } });
  await masa.goto(BASE); await masa.getByRole("button", { name: "I'm the host" }).waitFor(); await masa.getByRole("button", { name: "I'm the host" }).click(); await bak(masa, "home");
  await masa.getByLabel("Show name").fill("New Year's at Our Place"); await masa.getByLabel(/Host PIN/).fill("2026"); await masa.getByRole("button", { name: "Build the studio" }).click(); await masa.waitForURL(/\/yonet\/[A-Z]{6}$/);
  const code = masa.url().slice(-6), host = await masa.evaluate((c) => localStorage.getItem("k26:host:" + c), code), op = (b, k = host) => istek("/" + code, k, b), oku = (k) => istek("/" + code, k);
  const nx = async () => { const r = await op({ op: "next", rev: (await oku()).room.rev }); await bekle(700); return r; };
  const [tv] = await Promise.all([masa.waitForEvent("popup"), masa.getByRole("button", { name: "Open the TV screen" }).click()]); W.izle(tv, "tv"); await tv.setViewportSize({ width: 1600, height: 900 }); await tv.getByRole("button", { name: "Open the studio" }).click();
  const T = await Promise.all(ad.map(tel)); await T[0].goto(`${BASE}/${code}`); await T[0].getByLabel("Your name", { exact: true }).waitFor(); await bak(T[0], "phone-join");
  await Promise.all(T.map(async (p, i) => { await p.goto(`${BASE}/${code}`); await p.getByLabel("Your name", { exact: true }).fill(ad[i]); await p.locator("form button.big").tap(); await p.locator(".who").waitFor(); }));
  const h = await ac("hazirla", { viewport: { width: 1280, height: 860 } }); await h.goto(BASE + "/" + code); const me = await T[0].evaluate((c) => localStorage.getItem("k26:me:" + c), code); await h.goto(`${BASE}/hazirla/${code}#ben=${me}`);
  await h.getByRole("button", { name: /Start from a template/ }).click(); await bekle(500); await bak(h, "editor-templates"); await h.getByRole("button", { name: /Take on the audience/ }).click(); await h.getByText("6 slides").waitFor(); await bekle(900); await bak(h, "editor");
  await h.getByRole("button", { name: /^Edit slide 2/ }).click(); await bekle(500); for (const s of ["Content", "Look", "Sound and notes"]) { await h.getByRole("button", { name: s, exact: true }).click(); await bekle(200); await bak(h, "slide-" + s.split(" ")[0].toLowerCase(), false); }
  await bekle(900); await bak(tv, "tv-lobby"); await bak(T[1], "phone-lobby"); await bak(masa, "desk"); for (const s of ["Games", "Awards", "News"]) { await masa.getByRole("button", { name: s, exact: true }).first().click(); await bak(masa, "desk-" + s.toLowerCase(), false); }
  ok("ödüller İngilizce kuruldu", (await oku()).room.categories[0].title === "Unluckiest of the Year"); ok("hata mesajı çevrildi", await (async () => { await h.goto(BASE + "/ZZZZZZ"); await h.getByText("No such show").waitFor(); return true; })());
  for (const kind of ["laf", "ciz", "kim", "bomba", "zincir"]) { await op({ op: "game", kind }); await bekle(700); await bak(tv, "game-" + kind); await nx(); await bak(tv, `game-${kind}-play`, false); await bak(T[1], `phone-${kind}`); await op({ op: "jump", to: "lobby" }); }
  await nx(); await bekle(600); await bak(tv, "tv-intro", false); await nx(); await bekle(500); await bak(tv, "tv-wheel"); await nx(); await bekle(5800); await nx();
  for (let i = 0; i < 20 && (await oku()).room.phase === "present"; i++) { if (i < 3) { await bekle(700); await bak(tv, "tv-slide-" + i, i === 1); await bak(T[1], "phone-slide-" + i, i === 1); await bak(T[0], "phone-remote-" + i, false); } await nx(); }
  await bekle(800); await bak(tv, "tv-applause", false); await bak(T[1], "phone-applause", false); await nx(); await bekle(500); await bak(tv, "tv-score-wait", false); await bak(T[1], "phone-score");
  await Promise.all([1, 2, 3].map((i) => T[i].locator(".nums button").nth(6 + i).tap())); await bekle(500); await nx(); await bekle(4500); await bak(tv, "tv-score"); await nx();
  await bekle(400); await bak(tv, "tv-vote-intro", false); await nx(); for (let i = 0; i < 9 && (await oku()).room.phase === "vote"; i++) { if (!i) { await bekle(500); await bak(tv, "tv-vote"); await bak(T[1], "phone-vote"); } await Promise.all([1, 2, 3].map((k) => T[k].locator(".picks button, .names button, .pick button").first().tap({ timeout: 1500 }).catch(() => {}))); await nx(); }
  await bak(tv, "tv-awards-intro", false); await nx(); let v = await oku();
  for (let i = 0; i < 60 && v.room.phase === "award"; i++) { await bekle(300); await bak(tv, `tv-${v.room.award.step}-${v.room.award.id}`, i < 2); if (v.room.award.step === "duel") { await bekle(17500); } await nx(); v = await oku(); }
  await bekle(1500); ok("gece kapanışa vardı", v.room.phase === "finale"); await bak(tv, "tv-finale"); await bak(T[0], "phone-finale");
} catch (e) { ok("yarıda kaldı", false, e.message.slice(0, 700)); }
console.log("  bakılan ekran:", goruldu.size); const hata = W.hatalar.filter((x) => !/404/.test(x)); ok("tarayıcı hatası yok", !hata.length, [...new Set(hata)].slice(0, 6).join("\n   ")); await W.b.close(); bitti("İngilizce gece");
