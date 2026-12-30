// Gecenin ikinci yarısı, düğmelere basarak: oylama, düello, ödüller, kapanış
import { KISILER, bekle, bitti, istek, ok, slayt } from "./ortak.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";
const W = await pencereler(), { cek, tasma } = W, { masa, tv, code, oku } = await yayinKur(W);
const T = await Promise.all(KISILER.map((k) => W.telefon(k[0])));
const ileri = () => masa.locator(".desk-go .hot").click();
const faz = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await bekle(120)) { const v = await oku(); if (f(v.room, v)) return v; } throw new Error(`Beklenen sahne gelmedi, şu an: ${(await oku()).room.phase}`); };
try {
  await Promise.all(T.map((p, i) => katil(p, "/" + code, i)));
  const v0 = await faz((r, v) => v.players.length === 8), tel = (id) => T[KISILER.findIndex((k) => k[0] === v0.players.find((p) => p.id === id).name)];
  // Sunumlar ve karneler kısa yoldan; onları gece.mjs düğmelerle deniyor
  const host = await masa.evaluate((c) => localStorage.getItem("k26:host:" + c), code), B = await Promise.all(T.map((p) => p.evaluate((c) => localStorage.getItem("k26:me:" + c), code)));
  const op = (t, b) => istek("/" + code, t, b), git = async () => op(host, { op: "next", rev: (await oku()).room.rev });
  for (const [i, puan] of [[0, 9], [1, 7], [2, 10]]) { const id = v0.players.find((p) => p.name === KISILER[i][0]).id; await op(B[i], { op: "saveDeck", deck: { slides: [slayt("cover", "domates", { title: KISILER[i][0] })] } }); await op(host, { op: "stage", player: id }); await git(); await git(); await Promise.all(B.map((t, k) => k !== i && op(t, { op: "score", player: id, n: puan - (k % 2), s: "yakti" }))); await git(); }
  await op(host, { op: "jump", to: "voteIntro" }); await faz((r) => r.phase === "voteIntro"); await masa.locator(".desk-go .hot", { hasText: "İlk kategori" }).waitFor();
  await ileri(); let cat = 0;
  for (;;) {
    const v = await faz((r) => r.phase !== "voteIntro"); if (v.room.phase !== "vote") break;
    const i = v.room.catIndex; await Promise.all(T.map(async (p, k) => { await p.getByText(`${i + 1} / 6`).waitFor(); const hedef = i === 1 ? KISILER[k % 2 ? 2 : 3][0] : KISILER[(i + 3) % 8][0]; const d = p.locator(".ballot button", { hasText: hedef }); await ((await d.count()) ? d : p.locator(".ballot button").first()).tap(); }));
    await faz((r, x) => x.voted.length === 8); if (!i) { await bekle(600); await cek(tv, "tv-oylama"); await cek(T[5], "telefon-oy"); await tasma(T[5], "telefon oy"); }
    cat++; await ileri(); await faz((r) => r.phase !== "vote" || r.catIndex !== i);
  }
  ok("altı ödül oylandı, en iyi sunum karneden", cat === 6);
  await ileri(); await faz((r) => r.phase === "award");
  const gor = new Set();
  for (;;) {
    const v = await oku(), a = v.room.award; if (v.room.phase === "finale") break;
    if (a.step === "drum" && !gor.has("drum")) { gor.add("drum"); await bekle(1500); await cek(tv, "tv-zarf"); }
    if (a.step === "duel") { gor.add("duel"); const iki = v.room.duel.ids.map((id) => tel(id)); await bekle(Math.max(0, v.room.duel.startAt - v.now) + 200); for (let k = 0; k < 40; k++) { await iki[0].locator(".duel-p button").dispatchEvent("pointerdown"); if (k % 2) await iki[1].locator(".duel-p button").dispatchEvent("pointerdown"); if (k === 25) { await cek(tv, "tv-duello"); await cek(iki[0], "telefon-duello"); } await bekle(60); } const x = await oku(); await bekle(Math.max(0, x.room.duel.endAt - x.now) + 1200); }
    if (a.step === "reveal" && ["bedevi", "sunum", "juri"].includes(a.id)) { await bekle(1900); await cek(tv, { bedevi: "tv-odul", sunum: "tv-en-iyi-sunum", juri: "tv-juri" }[a.id]); }
    const rev = v.room.rev; await bekle(300); await ileri(); await faz((r) => r.rev !== rev);
  }
  ok("eşitlikte düello yapıldı", gor.has("duel"));
  const v = await oku(), enIyi = Object.entries(v.room.cards).sort((a, b) => b[1].avg - a[1].avg)[0]; ok("en iyi sunum en yüksek karne", v.room.results.sunum.winners.includes(enIyi[0]) || v.room.results.sunum.byDuel);
  await bekle(2600); await cek(tv, "tv-final"); await cek(T[0], "telefon-kart"); await tasma(T[0], "telefon kart"); ok("herkes ödüllü", v.players.every((p) => Object.values(v.room.results).some((r) => r.winners.includes(p.id))));
} catch (e) { ok("tören yarıda kaldı", false, e.message.slice(0, 900)); }
ok("tarayıcı hatası yok", !W.hatalar.length, [...new Set(W.hatalar)].slice(0, 8).join("\n   "));
await W.b.close(); bitti("ödül töreni");
