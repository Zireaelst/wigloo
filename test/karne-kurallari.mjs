// Sunum sonrası karne, yönetici yetkileri ve en iyi sunum ödülü
import { bekle, bitti, oda, ok } from "./ortak.mjs";
const { host, bots, B, op, vw, nx } = await oda(6, 2);
const ver = (i, player, n, s) => op(B[i], { op: "score", player: bots[player].id, n, s });
const sahne = async (i) => { await op(host, { op: "stage", player: bots[i].id }); for (let k = 0; k < 9 && (await vw()).room.phase !== "score"; k++) await nx(); };

ok("puanlama kapalıyken puan yok", (await ver(1, 0, 9)).s === 409);
await sahne(0); let v = await vw(); ok("alkıştan sonra puanlama açılır", v.room.phase === "score");
ok("sunucu kendine puan veremez", (await ver(0, 0, 10)).s === 400);
for (const n of [0, 11, 7.5, "x"]) ok(`geçersiz puan reddedilir: ${n}`, (await ver(1, 0, n)).s === 400);
ok("başka sunuma puan yok", (await ver(1, 2, 9)).s === 409);
await Promise.all([ver(1, 0, 9, "guldurdu"), ver(2, 0, 7, "guldurdu"), ver(3, 0, 10, "sok"), ver(4, 0, 4, "uydurma")]);
await ver(4, 0, 6); v = await vw(host);
ok("eşzamanlı 4 puan sayıldı", v.scored.length === 4); ok("puanlar açılmadan sızmaz (TV dahil)", !JSON.stringify(v).includes('"n":9') && !v.room.cards?.[bots[0].id]);
v = await vw(B[4]); ok("puan değiştirilebilir, bilinmeyen damga atılır", v.me.score.n === 6 && !v.me.score.s);
ok("puanlama sürerken oyun açılamaz", (await op(host, { op: "game", kind: "kim" })).s === 409);
await nx(); v = await vw(); let c = v.room.cards[bots[0].id]; ok("ortalama ve damgalar doğru", v.room.phase === "score" && c.avg === 8 && c.stamps.guldurdu === 2 && c.stamps.sok === 1 && Object.keys(c.by).length === 4);
ok("karne açılınca puan kapanır", (await ver(5, 0, 1)).s === 409);
await op(host, { op: "back" }); ok("geri: puanlama yeniden açılır", !(await vw()).room.cards[bots[0].id] && (await ver(5, 0, 8)).ok);
await nx(); await op(host, { op: "game", kind: "kim" }); ok("karneden oyuna geçilir", (await vw()).room.phase === "game");
await nx(); await nx(); await nx(); v = await vw(); ok("oyundan sonra karneye dönülür", v.room.phase === "score" && v.room.cards[bots[0].id].avg === 8);
await nx(); ok("sırada bekleyen varken çarka döner", (await vw()).room.phase === "wheel");

await sahne(1); await Promise.all([0, 2, 3].map((i) => ver(i, 1, 9))); await nx();
await nx(); v = await vw(); ok("sunumlar bitince oylama", v.room.phase === "voteIntro"); await nx();
const cats = []; for (let k = 0; k < 20; k++) { v = await vw(); if (v.room.phase !== "vote") break; const cat = v.room.categories.filter((x) => x.id !== "sunum")[v.room.catIndex]; cats.push(cat.id); ok(`oy kabul: ${cat.id}`, (await op(B[0], { op: "vote", cat: cat.id, target: bots[2].id })).ok); await nx(); }
ok("en iyi sunum ayrıca oylanmaz", cats.length === 6 && !cats.includes("sunum"));
for (let k = 0; k < 40 && (await vw()).room.phase !== "finale"; k++) await nx();
v = await vw(); ok("en iyi sunum karneden seçildi", v.room.results.sunum?.winners.join() === bots[1].id && v.room.results.sunum.counts[bots[1].id] === 9);
ok("herkes en az bir ödül aldı", bots.every((b) => Object.values(v.room.results).some((r) => r.winners.includes(b.id))));

await op(host, { op: "reset" }); v = await vw(); ok("sıfırlama karneleri siler", !Object.keys(v.room.cards || {}).length);
await sahne(0); await nx(); v = await vw(); ok("kimse puan vermezse çökmez", v.room.cards[bots[0].id].avg === 0); await nx(); ok("puansız karneden devam edilir", (await vw()).room.phase === "wheel");
// Hiç karne yoksa en iyi sunum eskisi gibi telefondan oylanır
await op(host, { op: "jump", to: "voteIntro" }); await nx(); for (let k = 0; k < 6; k++) await nx(); v = await vw(); ok("karne yoksa en iyi sunum oylanır", v.room.phase === "vote" && v.room.catIndex === 6 && (await op(B[2], { op: "vote", cat: "sunum", target: bots[0].id })).ok);

for (const [ad, b] of [["ileri", { op: "next", rev: 1 }], ["sahneye al", { op: "stage", player: bots[0].id }], ["ödülleri değiştir", { op: "categories", categories: [] }], ["çıkar", { op: "kick", player: bots[0].id }], ["sıfırla", { op: "reset" }]]) ok(`konuk yönetemez: ${ad}`, (await op(B[2], b)).s === 403);
ok("başkasının sunumu açılmaz", (await op(B[2], { op: "getDeck", player: bots[0].id })).s === 403);
ok("yönetmen ses çalar, girişsiz çalamaz", (await op(host, { op: "sound", id: "konfeti" })).ok && (await op(null, { op: "sound", id: "konfeti" })).s === 401);
ok("yanlış yönetici şifresi", (await op(null, { op: "hostLogin", pin: "1111" })).s === 403); ok("doğru yönetici şifresi", (await op(null, { op: "hostLogin", pin: "2026" })).token === host);
v = await vw(); await Promise.all([1, 2, 3].map(() => op(host, { op: "next", rev: v.room.rev }))); await bekle(50); ok("çift basış bir kez sayılır", (await vw()).room.phase === "awardsIntro");
bitti("karne kuralları");
