// Sahte oyuncularla prova. Kullanım:
//   node scripts/prova.mjs kur  http://localhost:3000            -> 8 oyunculu oda kurar
//   node scripts/prova.mjs oyna http://localhost:3000 KOD        -> sahte oyuncular TV'yi izleyip oy verir, tahmin eder, tepki atar
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [, , cmd, base = "http://localhost:3000", codeArg] = process.argv;
const call = async (path, token, body) => {
  const r = await fetch(base + "/api/rooms" + path, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", ...(token ? { "x-token": token } : {}) }, body: body && JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw new Error(`${path} ${body?.op || ""}: ${d.error}`);
  return d;
};
const file = (c) => `.data/prova-${c}.json`;
const people = [["Ece", "Plan iptal etme uzmanı"], ["Mert", "Beş dakikaya oradayım"], ["Elif", "Grup şoförü"], ["Can", "Kripto mağduru"], ["Selin", "Her diziyi bilen"], ["Burak", "Halı saha yıldızı"], ["Deniz", ""], ["Ayşe", "Kahve sponsoru"]];
const S = (kind, theme, anim, fx, o) => ({ id: Math.random().toString(36).slice(2, 9), kind, theme, anim, fx, ...o });
if (cmd === "kur") {
  const room = await call("", null, { title: "Bizim Evde Yılbaşı", pin: "2026" });
  const bots = [];
  for (const [i, [name, nick]] of people.entries()) {
    const p = await call("/" + room.code, null, { op: "join", name, nick });
    bots.push(p);
    if (i === 7) continue; // Ayşe slaytsız gelir
    const slides = [
      S("cover", ["domates", "kobalt", "gece"][i % 3], "pop", "confetti", { title: `${name} Wrapped`, text: "Bu yıl neler oldu neler" }),
      S("stat", "hardal", "pop", "none", { title: "Bu yıl tam", value: String(120 + i * 331), text: "kez “beş dakikaya oradayım” dedim" }),
      S("list", "nane", "slide", "none", { title: "En çok yaptığım 5 şey", items: ["Uyumak", "Uyuyamamak", "Kahve", "Plan iptal etmek", "Pişman olmak"] }),
      S("versus", "kobalt", "glitch", "none", { items: ["Haftada 3 gün spor", "Üyelik kartımı kaybettim"] }),
      S("quote", "krem", "type", "tears", { text: "Bir daha asla", title: `${name}, her pazartesi` }),
    ].map((s, k) => ({ ...s, sticker: ["🥳", "🛵", "🏆", "💔", "🤡"][k] }));
    const guess = i % 2 ? undefined : { q: `${name} bu yıl kaç kere telefonunu kaybetti?`, options: ["1", "3", "Hâlâ kayıp"], answer: 2 };
    await call("/" + room.code, p.token, { op: "saveDeck", deck: { slides, guess } });
  }
  if (!existsSync(".data")) mkdirSync(".data");
  writeFileSync(file(room.code), JSON.stringify({ host: room.token, bots }));
  console.log(JSON.stringify({ code: room.code, host: room.token, ece: bots[0].token }));
} else {
  const { bots } = JSON.parse(readFileSync(file(codeArg)));
  console.log("Sahte oyuncular yayında. Durdurmak için Ctrl+C.");
  const taps = {};
  for (;;) {
    const v = await call("/" + codeArg, null).catch(() => null);
    if (v) for (const [i, b] of bots.entries()) {
      const r = v.room, others = bots.filter((x) => x.id !== b.id);
      const go = (body) => call("/" + codeArg, b.token, body).catch((e) => console.log(e.message));
      if (r.phase === "guess" && r.guess?.open && b.id !== r.presenterId && !v.guessed.includes(b.id)) await go({ op: "guess", a: Math.floor(Math.random() * r.guess.options.length) });
      const g = r.phase === "game" && r.game;
      if (g && g.step === "play" && g.kind === "laf" && !v.played.includes(b.id)) await go({ op: "gsub", game: g.id, text: ["Her şey bir tostla başladı", "Beş dakikaya oradayım", "Ben hesaplarım, siz rahat olun", "Şarjım bitiyor", "Uyumadım, gözümü dinlendiriyordum", "Pazartesi başlıyorum", "Valla bu sefer yoldayım", "Bakarız"][i] });
      if (g && g.step === "play" && g.kind === "ciz" && !v.played.includes(b.id)) {
        const u = await fetch(`${base}/api/rooms/${codeArg}/upload`, { method: "POST", headers: { "x-token": b.token, "Content-Type": "image/webp" }, body: readFileSync(`public/e/${["1f98a", "1f43c", "1f42f", "1f438", "1f984", "1f989", "1f428", "1f981"][i]}.webp`) }).then((x) => x.json());
        await go({ op: "gsub", game: g.id, img: u.url });
      }
      if (g && !v.played.includes(b.id) && (g.step === "vote" || (g.step === "play" && g.kind === "kim"))) {
        const mine = (await call("/" + codeArg, b.token)).me.own;
        const list = g.kind === "kim" ? bots : g.entries.filter((e) => e.id !== mine);
        await go({ op: "gvote", game: g.id, target: list[Math.floor(Math.random() * Math.min(3, list.length))].id });
      }
      if (g && g.step === "play" && g.kind === "bomba" && v.bomb?.holder === b.id && Math.random() < 0.5) { const to = others.filter((x) => x.id !== v.bomb.from); await go({ op: "gpass", game: g.id, to: to[Math.floor(Math.random() * to.length)].id }); break; }
      if (r.phase === "present" && Math.random() < 0.4) await go({ op: "react", emojis: { "😂": 2, "🔥": 1 } });
      if (r.phase === "vote" && !v.voted.includes(b.id)) {
        // İkinci kategori bilerek berabere: düello denensin
        const t = r.catIndex === 1 ? bots[i % 2 ? 2 : 3] : others[Math.floor(Math.random() * others.length)];
        await go({ op: "vote", cat: r.categories[r.catIndex].id, target: t.id === b.id ? bots[i === 2 ? 3 : 2].id : t.id });
      }
      if (r.duel?.ids.includes(b.id) && v.now >= r.duel.startAt && v.now < r.duel.endAt) { taps[b.id] = (taps[b.id] || 0) + 2 + Math.floor(Math.random() * 5); await go({ op: "taps", n: taps[b.id] }); }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}
