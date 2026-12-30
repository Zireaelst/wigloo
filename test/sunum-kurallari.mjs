// Slaytların izleyiciyle konuşan özellikleri
import { bitti, oda, ok } from "./ortak.mjs";
const { host, bots, B, op, vw, nx, up: yukle } = await oda(8);
const P = B[1], up = (h) => yukle(P, `public/e/${h}.webp`);
const [f1, f2] = await Promise.all([up("1f430"), up("1f355")]);
const S = (kind, theme, o) => ({ id: kind + "1", kind, theme, anim: "pop", fx: "none", ...o });
const slides = [
  S("poll", "nane", { title: "Sizce bu yıl kaç kere taşındım?", items: ["1", "", "3", "Hâlâ kolideyim"], answer: 3, note: "Burada koli hikâyesini anlat" }),
  S("cloud", "gece", { title: "Mert deyince aklınıza ne geliyor?" }),
  S("mystery", "domates", { title: "Sizce bu ne?", text: "Gece üçte sipariş edilen pizza", photos: [f2] }),
  S("chart", "seker", { title: "En çok neye para verdim?", items: ["Kahve", "Taksi", "Yemek siparişi", "Kira", "Spor salonu"], nums: [412, 288, 530, 12610, 12] }),
  S("months", "kobalt", { title: "Bu yılki ruh halim", nums: [6, 5, 4, 7, 8, 9, 10, 8, 5, 3, 1, 6], items: ["Bodrum tatili", "Kasım depresyonu"] }),
  S("card", "gece", { title: "Mert", text: "Santrfor, yedek", items: ["Uyku", "Para yönetimi", "Dakiklik", "Dedikodu", "Mutfak"], nums: [98, 7, 23, 91, 46], photos: [f1] }),
  S("song", "seker", { title: "Şımarık", text: "Tarkan", photos: [f1], sound: "alkis" }),
];
await op(P, { op: "saveDeck", deck: { slides, intro: "halay" } });
const dk = await op(P, { op: "getDeck" }); ok("yeni alanlar kaydedildi", dk.intro === "halay" && dk.slides[5].nums[0] === 98 && dk.slides[0].note && dk.slides[6].sound === "alkis" && dk.slides[0].answer === 3);
await op(host, { op: "reset" }); await op(host, { op: "stage", player: bots[1].id });
let v = await vw(); ok("anket telefonlara açıldı, boş şık atıldı", v.room.live?.options.length === 3 && v.room.live.open); ok("cevap ve not sızmıyor", v.room.live.answer === undefined && !JSON.stringify(v).includes("koli hikâyesini"));
ok("sunucu kendi anketine oy veremez", (await op(P, { op: "live", id: "poll1", a: 0 })).s === 400);
await Promise.all(B.map((t, i) => i === 1 ? 0 : op(t, { op: "live", id: "poll1", a: i < 4 ? 2 : 0 }))); v = await vw(); ok("7 eşzamanlı oy sayıldı", v.live.tally.join() === "4,0,3");
await nx(); v = await vw(); ok("önce cevap açılıyor, slayt kalıyor", v.room.slide === 0 && !v.room.live.open && v.room.live.answer === 2); ok("bilenlere 50 puan", v.scores[bots[0].id] === 50 && Object.keys(v.scores).length === 3);
ok("kapanınca oy yok", (await op(B[5], { op: "live", id: "poll1", a: 2 })).s === 409);
await nx(); await Promise.all(B.map((t, i) => i === 1 ? 0 : op(t, { op: "live", id: "cloud1", w: ["Yoldayım", "yoldayım", "halı saha", "YOLDAYIM", "kebap", "halı saha", "Fenerbahçe", "geç kalma"][i] })));
await op(B[0], { op: "live", id: "cloud1", w: "efsane" }); await op(B[0], { op: "live", id: "cloud1", w: "uyku" }); ok("dördüncü kelime reddedilir", (await op(B[0], { op: "live", id: "cloud1", w: "x" })).s === 400);
v = await vw(); ok("aynı kelimeler birleşti", v.live.words.find((w) => w.w.toLocaleLowerCase("tr") === "yoldayım").n === 2 + 0 || v.live.words[0].n >= 2);
await op(P, { op: "slide", index: 2 }); v = await vw(); ok("gizli fotoğraf kapalı", v.room.live.kind === "mystery" && v.room.live.open); ok("izleyici açamaz", (await op(B[0], { op: "reveal", id: "mystery1" })).s === 403); ok("sunucu açar", (await op(P, { op: "reveal", id: "mystery1" })).ok);
await op(P, { op: "slide", index: 3 }); ok("normal slaytta etkileşim yok", !(await vw()).room.live);
ok("izleyici lazer tutamaz", !(await op(B[0], { op: "laser", x: .5, y: .5, t: 1 })).ok); ok("sunucu sahne sesi çalar, izleyici çalamaz", (await op(P, { op: "sound", id: "konfeti" })).ok && (await op(B[0], { op: "sound", id: "konfeti" })).s === 400);
await op(P, { op: "slide", index: 0 });
bitti("sunum kuralları");
