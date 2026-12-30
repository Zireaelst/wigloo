// Her metnin İngilizcesi var mı, yer tutucular tutuyor mu? Uygulama açık olmadan çalışır.
import { readFileSync, readdirSync } from "node:fs";
import { bitti, ok } from "./ortak.mjs";
const EN = new Function("return " + readFileSync("lib/en.ts", "utf8").replace(/^[\s\S]*?= \{/, "{").replace(/;\s*$/, ""))();
const src = ["app/page.tsx", ...["components", "lib"].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`))].filter((f) => !/lib\/en|lib\/dil/.test(f)).map((f) => [f, readFileSync(f, "utf8")]);
const lit = '("(?:[^"\\\\]|\\\\.)*")', bul = (re) => src.flatMap(([, s]) => [...s.matchAll(re)].map((m) => JSON.parse(m[1])));
const keys = new Set([...bul(new RegExp(`\\bt\\(${lit}`, "g")), ...bul(new RegExp(`\\bd\\.error \\|\\| ${lit}`, "g")), ...bul(new RegExp(`new Oops\\(${lit}`, "g"))]);
const eksik = [...keys].filter((k) => !(k in EN)); ok(`${keys.size} metnin İngilizcesi var`, !eksik.length, eksik.join("\n   "));
const yer = (s) => [...new Set(s.match(/\{\d\}/g) || [])].sort().join(); const bozuk = Object.entries(EN).filter(([k, v]) => v.split("|").some((x) => yer(x) !== yer(k))); ok("araya girenler iki dilde aynı", !bozuk.length, bozuk.map((x) => x.join(" -> ")).join("\n   "));
const fazla = Object.keys(EN).filter((k) => !keys.has(k)); ok("kullanılmayan çeviri yok", !fazla.length, fazla.join("\n   "));
const ham = src.flatMap(([f, s]) => s.split("\n").flatMap((l, i) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? [] : [...l.replace(/\/\/ .*$/, "").replace(/\/\*.*?\*\//g, "").matchAll(/>([^<>{}]*[çğışÇĞİŞ][^<>{}]*)</g)].map((m) => `${f}:${i + 1} ${m[1]}`)))); ok("ekranda çevrilmemiş metin yok", !ham.length, ham.join("\n   "));
bitti("dil");
