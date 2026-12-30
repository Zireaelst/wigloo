// Herkese açık sitede kimse başkasının yayınına, sunumuna ya da adına ulaşamaz
import { BASE, bitti, istek, ok, slayt } from "./ortak.mjs";
import { katil, pencereler, yayinKur } from "./pencere.mjs";
const kur = async () => { const { code, token } = await istek("", null, { title: "Güvenlik", pin: "2026" }); return { code, h: token, op: (b, t = token) => istek("/" + code, t, b), vw: (t) => istek("/" + code, t) }; };
const deste = { slides: [slayt("cover", "gece", { title: "gizli başlık" })] };
const A = await kur(), B = await kur();
ok("kod altı harf", /^[A-Z]{6}$/.test(A.code));
const { id } = await A.op({ op: "guest", name: "Işıl" }); await A.op({ op: "saveDeck", player: id, deck: deste });
const C = await kur(); ok("sunum başka yayına geçmez", !(await B.vw()).players.length && !(await C.vw()).players.length);
ok("bir yayının yöneticisi ötekinde yetkisiz", (await A.op({ op: "getDeck", player: id }, B.h)).s === 403 && (await A.op({ op: "kick", player: id }, B.h)).s === 403);
const g = await A.op({ op: "join", name: "ISIL" }, null); ok("yüklenen sunumun sahibi adıyla girer", g.id === id);
ok("içeridekinin yerine geçilemez", (await A.op({ op: "join", name: "Işıl" }, null)).s === 409 && (await A.op({ op: "join", name: "ışıl", again: true }, null)).s === 409);
const m = await A.op({ op: "join", name: "Mert" }, null);
ok("başkasının adı alınamaz", (await A.op({ op: "profile", name: "Işıl" }, m.token)).s === 409); ok("kendi adı düzeltilebilir", (await A.op({ op: "profile", name: "MERT" }, m.token)).ok);
ok("sunum yalnızca sahibine ve ev sahibine açık", (await A.op({ op: "getDeck", player: id }, m.token)).s === 403 && (await A.op({ op: "getDeck" }, g.token)).slides.length === 1);
ok("konuk yer açamaz", (await A.op({ op: "release", player: id }, m.token)).s === 403);
await A.op({ op: "release", player: id }); ok("eski telefonun girişi düşer", (await A.vw(g.token)).me === null);
const g2 = await A.op({ op: "join", name: "Işıl" }, null); ok("aynı adla sunumuna döner", g2.id === id && g2.token !== g.token && (await A.op({ op: "getDeck" }, g2.token)).slides[0].title === "gizli başlık");
const v = JSON.stringify(await A.vw()); ok("anahtarlar ve sunum içeriği dışarı çıkmaz", ![A.h, g2.token, m.token, "gizli başlık", '"token"', '"pin"'].some((x) => v.includes(x)));

if (process.env.SINIR === "1") {
  const ip = () => "10.9." + Math.floor(Math.random() * 250) + "." + Math.floor(Math.random() * 250) + Math.random();
  const at = (yol, adres, body) => fetch(BASE + "/api/rooms" + yol, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", "x-real-ip": adres }, body: body && JSON.stringify(body) }).then((r) => r.status);
  const cok = async (n, f) => { const s = []; for (let i = 0; i < n; i++) s.push(await f(i)); return s; };
  const x = ip(), s = await cok(9, () => at("/" + A.code, x, { op: "hostLogin", pin: "0000" })); ok("dokuzuncu şifre denemesi durur", s.slice(0, 8).every((k) => k === 403) && s[8] === 429, s.join());
  ok("durdurulan doğru şifreyle de giremez, başka adres girer", (await at("/" + A.code, x, { op: "hostLogin", pin: "2026" })) === 429 && (await at("/" + A.code, ip(), { op: "hostLogin", pin: "2026" })) === 200);
  const y = ip(), k = await cok(61, () => at("/QQQQQQ", y)); ok("kod tarayan durur", k[59] === 404 && k[60] === 429, k.slice(-3).join()); ok("tarayanı durdurmak oynayanı durdurmaz", (await at("/" + A.code, y)) === 200);
  const z = ip(), r = await cok(21, () => at("", z, { title: "x", pin: "2026" })); ok("yirmiden sonra yayın kurulmaz", r[19] === 200 && r[20] === 429, r.slice(-3).join());
  const parti = await kur(), w = ip(), n = await cok(24, (i) => at("/" + parti.code, w, { op: "join", name: "Kişi " + i })); ok("aynı evden 24 kişi takılmadan girer", n.every((q) => q === 200), n.join());
} else console.log("  sınırlar denenmedi (uygulamayı ve testi SINIR=1 ile aç)");

const W = await pencereler();
try {
  const { masa, code, oku } = await yayinKur(W), T = await Promise.all([0, 1].map((i) => W.telefon("tel" + i)));
  await katil(T[0], "/" + code, 1, false); await T[1].goto(`${BASE}/${code}`); await T[1].getByLabel("Adın", { exact: true }).fill("mert");
  ok("dolu adla katıl düğmesi kapalı", await T[1].getByRole("button", { name: "Bu ad dolu" }).isDisabled()); await W.tasma(T[1], "dolu ad");
  await masa.getByRole("button", { name: "Yeniden girsin" }).click(); await W.tasma(masa, "yeniden girsin"); await masa.getByRole("button", { name: "Eski telefonu düşsün mü?" }).click();
  await T[1].getByRole("button", { name: "Mert olarak katıl" }).last().tap(); await T[1].locator(".who").waitFor(); await T[0].getByLabel("Adın", { exact: true }).waitFor();
  ok("yeni telefon içeride, eskisi giriş ekranında", (await oku()).players.length === 1);
} catch (e) { ok("yarıda kaldı", false, e.message.slice(0, 600)); }
ok("tarayıcı hatası yok", !W.hatalar.length, [...new Set(W.hatalar)].slice(0, 6).join("\n   "));
await W.b.close(); bitti("güvenlik");
