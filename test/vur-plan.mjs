// Waddly'yi Vur'un planını uygulamanın kendi kodundan alır; testte ikinci bir kopya tutulmaz.
import { readFileSync } from "node:fs";
import ts from "typescript";
const src = readFileSync("lib/oyunlar.ts", "utf8"), bas = src.indexOf("export const SECS"), son = src.indexOf("export const vurAt");
const js = ts.transpile(src.slice(bas, son), { target: "ES2022", module: "ESNext" });
export const { SECS, VUR_PUAN, vurPlan } = await import("data:text/javascript," + encodeURIComponent(js));
