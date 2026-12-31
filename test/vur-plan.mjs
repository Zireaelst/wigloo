// Waddly'yi Vur ile Kıpırdama!'nın planını uygulamanın kendi kodundan alır; testte ikinci bir kopya tutulmaz.
import { readFileSync } from "node:fs";
import ts from "typescript";
const src = readFileSync("lib/oyunlar.ts", "utf8"), bas = src.indexOf("export const SECS"), son = src.indexOf("/** Kendi konusu");
const js = ts.transpile(src.slice(bas, son), { target: "ES2022", module: "ESNext" });
export const { SECS, VUR_PUAN, vurPlan, donPlan } = await import("data:text/javascript," + encodeURIComponent(js));
