import { t } from "@/lib/dil";
import type { GameKind } from "./types";

export const GAMES: Record<GameKind, { name: string; emoji: string; rule: string; short: string }> = {
  laf: { name: t("Laf Cambazı"), emoji: "cay-el", rule: t("Cümleyi telefonundan tamamla. Kim yazdı bilinmeden en komiğe oy verilir."), short: t("Cümleyi en komik sen tamamla") },
  ciz: { name: t("Sanat Köşesi"), emoji: "kedi-goster", rule: t("Telefonuna gizlice bir arkadaşın düşer. Onu çiz, en iyi eser oylansın."), short: t("Birbirinizi çizin, sergi açılsın") },
  kim: { name: t("Kim Yapar?"), emoji: "noel-goster", rule: t("En çok kime yakışır? Çoğunluğu tutturan puanı kapar."), short: t("Aranızda en olası kişiyi seçin") },
  bomba: { name: t("Bomba Kimde?"), emoji: "ayi-sok", rule: t("Bomba sendeyse konuya uygun bir şey söyle, sonra telefonundan birine at."), short: t("Cevabı bağır, bombayı at") },
  vur: { name: t("Waddly'yi Vur"), emoji: "waddly-sok", rule: t("Waddly TV'de hangi delikten çıkarsa telefonundan oraya at. Kupalı Waddly 3 sayılır, ayıyı vuran 1 kaybeder."), short: t("Deliğinden çıkınca yapıştır") },
  zincir: { name: t("Kulaktan Kulağa"), emoji: "maymun", rule: t("Bir cümle yaz, yanındaki çizsin, sonraki çizime bakıp ne olduğunu yazsın. Sonunda ne çıktığını TV'de görürsünüz."), short: t("Yaz, çiz, tahmin et, zincir kopsun") },
};
/** Kulaktan Kulağa: çift turlarda yazılır, tek turlarda çizilir. Tek sayıda tur, zincir cümleyle bitsin diye. */
export const roundsFor = (n: number) => Math.min(5, n % 2 ? n : n - 1);
export const isDraw = (round = 0) => round % 2 === 1;
export const zSecs = (round: number) => (round === 0 ? 45 : isDraw(round) ? 75 : 40);
export const IDEAS = [
  "Halay başında bir penguen", "Buzdolabında yaşayan kaplumbağa", "Uzayda çay demleyen astronot", "Metroda uyuyan zombi",
  "Kedisinden azar işiten patron", "Spor salonunda baklava yiyen adam", "Tavuktan kaçan dinozor", "Şemsiyeyle uçan dede",
  "Sınavda ağlayan süper kahraman", "Kardan adamla tatil yapan deve", "Diş fırçasıyla savaşan şövalye", "Pizza dağıtan ejderha",
  "Yoldayım yazıp yatakta yatan ayı", "Lahmacundan yapılmış araba", "Düğünde altın kaçıran martı", "Terlik fırlatan anne",
];
/** Ekrana fırlatılanlar; e ve s public/k içindeki çizimler, s çarpınca bıraktığı leke (yoksa kayıp düşer) */
export const AMMO: { e: string; name: string; s?: string }[] = [
  { e: "f-domates", name: t("Domates"), s: "s-domates" }, { e: "f-yumurta", name: t("Yumurta"), s: "s-yumurta" }, { e: "f-kartopu", name: t("Kartopu"), s: "s-kartopu" }, { e: "bomba", name: t("Bomba"), s: "patlama" }, { e: "f-gul", name: t("Gül") },
  { e: "f-terlik", name: t("Terlik") }, { e: "f-balik", name: t("Balık") }, { e: "f-muz", name: t("Muz kabuğu") }, { e: "f-ordek", name: t("Lastik ördek") }, { e: "f-opucuk", name: t("Öpücük") },
];
export const KINDS_G = Object.keys(GAMES) as GameKind[];

/** {ad}: o an stüdyodaki rastgele biri. İsme ek getirmeyen cümleler yaz. */
export const PROMPTS: Record<GameKind, string[]> = {
  laf: [
    "Bu yılı tek cümleyle anlat: “Her şey ____ ile başladı.”",
    "{ad} yeni yılın ilk dakikasında ne der?",
    "Bu grubun belgeseli çekilse adı ne olurdu?",
    "Yeni yılda asla yapmayacağım dediğin ama 3 Ocak'ta yapacağın şey",
    "{ad} bir reklam filminde oynasa sloganı ne olurdu?",
    "Banka uygulamam konuşabilse bana ne derdi?",
    "Grup sohbetimizin yeni adı ne olmalı?",
    "{ad} mahalleye muhtar olsa ilk icraatı ne olurdu?",
    "Yılbaşı gecesi annene atılacak en kötü mesaj",
    "Bu yıla bir yıldızlı yorum yaz",
    "{ad} için bir atasözü uydur",
    "Uzaylılar bu eve inse ilk raporlarında ne yazardı?",
    "Spor salonu üyeliğimin bana yazdığı veda mektubu",
    "{ad} neden geç kaldı? En inandırıcı olmayan bahane",
  ],
  ciz: [
    "Yılın en kötü gününde", "Yılbaşı gecesi saat 04.00'te", "Süper kahraman olarak", "Pazartesi sabahı 07.30'da",
    "2050 yılında", "Bir Türk dizisinin afişinde", "Maaş gününde", "Tatilde güneş kremi sürmeyi unutmuşken",
    "Evcil hayvan olsaydı", "Halay başındayken",
  ],
  kim: [
    "Yeni yılda ilk kim evlenir?", "Issız adada ilk kim ağlar?", "Kim yanlışlıkla viral olur?", "Bu gece ilk kim uyuyakalır?",
    "Kim piyangoyu kazanıp bileti kaybeder?", "Kim zombi istilasında ilk ısırılır?", "Kim yeni yılda işi gücü bırakıp kafe açar?",
    "Kim kendi doğum gününe geç kalır?", "Kim eski sevgilisine “nasılsın” yazar?", "Kim gizlice ünlü biri olabilir?",
    "Kim markette kaybolup anons edilir?", "Kim ocak ayında spora yazılıp şubatta bırakır?", "Kim cinayet romanında katil çıkar?",
    "Kim “ben hesaplarım” deyip hesabı yanlış böler?",
  ],
  bomba: [
    "Bir Türk dizisi söyle", "Geç kalma bahanesi söyle", "Yılbaşı sofrasından bir yemek söyle", "Bu yıl olan bir olay söyle",
    "Bir Tarkan ya da Sezen Aksu şarkısı söyle", "Tutulmayacak bir yeni yıl kararı söyle", "Buzdolabında unutulan bir şey söyle",
    "Anne lafı söyle", "Bir 90'lar çocuk klasiği söyle", "Grup sohbetinde en çok geçen lafı söyle", "Bir Türk filmi repliği söyle",
    "Uçağa alınmayacak bir şey söyle",
  ],
  vur: ["Waddly nerede?"],
  zincir: ["Yaz, çiz, tahmin et"],
};
export const SECS = { laf: 60, ciz: 80, kim: 25, vote: 35, vur: 40 };
/** Waddly'yi Vur: deliklerin sırası oyunun kimliğinden çıkar; TV, telefon ve sunucu aynı planı görür */
export type Cikis = { at: number; d: number; hole: number; kim: "waddly" | "kupa" | "ayi" };
export const HOLES = 6;
export const VUR_PUAN = { waddly: 1, kupa: 3, ayi: -1 } as const;
export function vurPlan(id: string): Cikis[] {
  let s = parseInt(id, 16) || 1;
  const r = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const out: Cikis[] = [];
  for (let at = 1200; at < SECS.vur * 1000 - 900;) {
    const i = out.length, d = Math.min(Math.max(1500, 2600 - i * 70), SECS.vur * 1000 - at), z = r();
    // Aynı delikten art arda çıkmaz
    const hole = i ? (out[i - 1].hole + 1 + Math.floor(r() * (HOLES - 1))) % HOLES : Math.floor(r() * HOLES);
    out.push({ at, d, hole, kim: i && z < 0.2 ? "ayi" : i && z < 0.36 ? "kupa" : "waddly" });
    at += d;
  }
  return out;
}
export const vurAt = (plan: Cikis[], ms: number) => plan.findIndex((c) => ms >= c.at && ms < c.at + c.d);
/** Kendi konusu yazılamayan oyunlar */
export const KONUSUZ: GameKind[] = ["zincir", "vur"];
export const SOUNDS = [
  { id: "davul", emoji: "ayi-davul", name: t("Ba dum tss") },
  { id: "trombon", emoji: "cay-sok", name: t("Hüsran") },
  { id: "korna", emoji: "i-ses", name: t("Korna") },
  { id: "cirtlak", emoji: "kedi-sus", name: t("Sessizlik") },
] as const;
