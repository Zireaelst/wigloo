// Gerçek tarayıcı pencereleri: yönetim masası, TV ve telefonlar
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { chromium } from "playwright-core";
import { BASE, KISILER, istek, ok } from "./ortak.mjs";
const kok = homedir() + "/Library/Caches/ms-playwright/";
const hazir = existsSync(kok) ? readdirSync(kok).filter((d) => d.startsWith("chromium_headless_shell-")).map((d) => `${kok}${d}/chrome-headless-shell-mac-arm64/chrome-headless-shell`).filter(existsSync).at(-1) : undefined;
export async function pencereler() {
  const executablePath = process.env.TARAYICI || hazir;
  const b = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
  const hatalar = [];
  const izle = (p, ad) => { p.setDefaultTimeout(12000); p.on("pageerror", (e) => hatalar.push(`${ad}: ${e.message}`)); p.on("console", (m) => m.type() === "error" && !/favicon|vibrate/.test(m.text()) && hatalar.push(`${ad}: ${m.text()} ${m.location().url}`)); return p; };
  const pc = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", permissions: ["clipboard-read", "clipboard-write"] });
  const masaustu = async (ad, ctx = pc) => izle(await ctx.newPage(), ad);
  const telefon = async (ad) => izle(await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "tr-TR" })).newPage(), ad);
  const bilgisayar = async (ad) => masaustu(ad, await b.newContext({ viewport: { width: 1280, height: 860 }, locale: "tr-TR" }));
  const cek = async (p, ad) => { if (process.env.EKRAN === "0") return; mkdirSync("docs/ekran", { recursive: true }); await p.screenshot({ path: `docs/ekran/${ad}.jpg`, type: "jpeg", quality: 82 }); };
  /** Sayfa yana taşıyor mu */
  const tasma = async (p, ad) => { const n = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`yana taşma yok: ${ad}`, n <= 1, n + "px"); };
  return { b, pc, izle, masaustu, telefon, bilgisayar, cek, tasma, hatalar };
}
/** Ana sayfadan yayın kurar; yönetim masası ve TV'yi açar */
export async function yayinKur(W) {
  const masa = await W.masaustu("masa");
  await masa.goto(BASE);
  await masa.getByRole("button", { name: /yeni yayın kur/ }).click();
  await masa.getByLabel("Yayının adı").fill("Bizim Evde Yılbaşı");
  await masa.getByLabel(/Yönetici şifresi/).fill("2026");
  await masa.getByRole("button", { name: "Stüdyoyu kur" }).click();
  await masa.waitForURL(/\/yonet\/[A-Z]{6}$/);
  const code = masa.url().slice(-6);
  const [tv] = await Promise.all([masa.waitForEvent("popup"), masa.getByRole("button", { name: "TV ekranını aç" }).click()]);
  W.izle(tv, "tv"); await tv.setViewportSize({ width: 1600, height: 900 });
  await tv.getByRole("button", { name: "Stüdyoyu aç" }).waitFor();
  await tv.evaluate(() => { document.documentElement.requestFullscreen = () => Promise.resolve(); });
  await tv.getByRole("button", { name: "Stüdyoyu aç" }).click();
  return { masa, tv, code, oku: (t) => istek("/" + code, t) };
}
export async function katil(p, yol, i, char = true) {
  const [name, nick, c] = KISILER[i];
  await p.goto(BASE + yol);
  await p.getByLabel("Adın", { exact: true }).fill(name);
  const unvan = p.getByLabel(/unvanın/); if (await unvan.count()) await unvan.fill(nick);
  await p.locator("form button.big").click();
  await p.locator(".who").waitFor();
  if (char) { await p.getByRole("button", { name: "Karakter " + c, exact: true }).click(); await p.locator(`[aria-label="Karakter ${c}"][aria-pressed=true]`).waitFor(); }
}
