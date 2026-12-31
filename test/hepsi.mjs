// Bütün testler. Önce uygulamayı aç (npm run parti), sonra: npm test
// Başka adres için: ADRES=http://localhost:4000 npm test   Ekran görüntüsüz: EKRAN=0 npm test
import { spawn } from "node:child_process";
const kos = (ad) => new Promise((bit) => { let y = ""; const p = spawn(process.execPath, [`test/${ad}.mjs`]); p.stdout.on("data", (d) => (y += d)); p.stderr.on("data", (d) => (y += d)); p.on("close", (k) => { console.log(k ? y : `✓ ${ad}: ${(y.match(/✓/g) || []).length} kontrol`); bit(k); }); });
const a = await Promise.all(["sunum-kurallari", "oyun-kurallari", "karne-kurallari", "dil", "gece"].map(kos));
const h = await kos("hesap");
const b1 = await Promise.all(["toren", "oyunlar", "sira"].map(kos));
const b2 = await Promise.all(["pilot", "guvenlik", "ingilizce", "yeni-oyunlar"].map(kos));
process.exit([...a, h, ...b1, ...b2].some(Boolean) ? 1 : 0);
