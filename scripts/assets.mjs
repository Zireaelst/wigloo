// pdf.js'in worker ve font dosyalarını public/ altına kopyalar (telefonda PDF -> slayt için).
import { cpSync, existsSync, mkdirSync } from "node:fs";
const src = "node_modules/pdfjs-dist";
const out = "public/pdfjs";
if (existsSync(src)) {
  mkdirSync(out, { recursive: true });
  cpSync(`${src}/legacy/build/pdf.worker.min.mjs`, `${out}/pdf.worker.min.mjs`);
  for (const d of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
    if (existsSync(`${src}/${d}`)) cpSync(`${src}/${d}`, `${out}/${d}`, { recursive: true });
  }
}

// Microsoft Fluent 3D emoji seti (MIT). Ten rengi varyantları hariç hepsi public/e/ altına gider.
import { copyFileSync, readdirSync } from "node:fs";
const emo = "node_modules/@lobehub/fluent-emoji-3d/assets";
if (existsSync(emo) && !existsSync("public/e/1f3c6.webp")) {
  mkdirSync("public/e", { recursive: true });
  for (const f of readdirSync(emo)) if (f.endsWith(".webp") && !/1f3f[b-f]/.test(f)) copyFileSync(`${emo}/${f}`, `public/e/${f.replace(/-fe0f/g, "")}`);
}
