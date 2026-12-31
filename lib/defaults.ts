import { t } from "@/lib/dil";
import type { Category } from "./types";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "bedevi", title: "Yılın Bahtsız Bedevisi", desc: "Çölde kutup ayısına denk gelen o kişi", emoji: "🐪", img: "bedevi.png" },
  { id: "sansli", title: "Yılın Şanslısı", desc: "Dört ayak üstüne düşmekte dünya markası", emoji: "🍀", img: "sansli.png" },
  { id: "plot", title: "Yılın Plot Twist'i", desc: "Senaristi kovulması gereken yılı yaşayan", emoji: "🎬", img: "plot.png" },
  { id: "yoldayim", title: "Yılın “Yoldayım”cısı", desc: "Yazdığında hâlâ yataktaydı", emoji: "🛵", img: "yoldayim.png" },
  { id: "ekonomi", title: "Yılın Ekonomik Çöküşü", desc: "Maaş yattı, maaş kalktı", emoji: "💸", img: "ekonomi.png" },
  { id: "anka", title: "Yılın Küllerinden Doğanı", desc: "Bitti dediler, geri geldi", emoji: "🔥", img: "anka.png" },
  { id: "sunum", title: "Gecenin En İyi Sunumu", desc: "Altın mikrofon sahibini arıyor", emoji: "🎤", img: "sunum.png", presentersOnly: true },
];

export const KAHIN: Category = { id: "kahin", title: t("Gecenin Kâhini"), desc: t("En çok doğru tahmini yapan"), emoji: "🔮", img: "kahin.png" };
export const REYTING: Category = { id: "reyting", title: t("Reyting Rekortmeni"), desc: t("Reklam aralarında en çok puanı toplayan"), emoji: "📈", img: "reyting.png" };
export const JURI: Category = { id: "juri", title: t("Jüri Özel Ödülü"), desc: t("Kupa almadan eve gitmek yok"), emoji: "🎖️", img: "juri.png" };

export const JURI_TITLES = [
  "Yılın Gizli Kahramanı",
  "Yılın Fair Play Ödülü",
  "Yılın En İyi Yardımcı Oyuncusu",
  "Yılın Sessiz ve Derinden Gideni",
  "Yılın Emektarı",
  "Yılın Umut Vadeden Yeteneği",
  "Yılın Ödülsüz Bırakılamayanı",
  "Yılın Gönüllerin Birincisi",
];

export const COLORS = ["#FFC81E", "#FF5A3C", "#19B8A6", "#FF8FB8", "#7FC8FF", "#B7E04A", "#FF9F1C", "#C9A7FF", "#F4F1DE", "#5BE3C0"];

export const CHARS = ["🐢", "🎅", "🐱", "🍵", "🐻", "🦊", "🐼", "🐯", "🐸", "🦄", "🦉", "🐨", "🦁", "🐵", "🐷", "🐔", "🐧",
  "🐻‍❄️", "🦌", "⛄", "🍪", "🦭", "🦎", "🐶", "🤖", "🐦", "🕊️", "🦔", "🐫", "🦝", "🦥", "🦩", "🍕"];
export const charOf = (p: { id: string; char?: string }) => p.char || CHARS[parseInt(p.id.slice(0, 6), 16) % CHARS.length] || CHARS[0];
/** Kadronun pozları; adları public/k içindeki dosyalar */
export const POSES = ["waddly", "noel", "kedi", "cay", "ayi"].flatMap((c) => ["el", "goster", "sok", "kupa", "sus", "davul"].map((p) => `${c}-${p}`));
export const STICKERS = [...POSES, "🎉", "🏆", "👑", "💸", "🔥", "💀", "😭", "😂", "🤡", "😱", "🥳", "😴", "💔", "❤️", "✈️", "🏠", "🚗", "💻", "📱", "☕", "🍕", "🍻", "🐪", "🍀", "🎮", "📚", "🏋️", "🎸", "💍", "🚀"];

/** Karnedeki damgalar */
export const STAMPS = [
  { id: "guldurdu", emoji: "😂", name: t("Güldürdü") },
  { id: "sok", emoji: "😱", name: t("Şok etti") },
  { id: "aglatti", emoji: "😭", name: t("Ağlattı") },
  { id: "yakti", emoji: "🔥", name: t("Yaktı geçti") },
  { id: "kalp", emoji: "❤️", name: t("Kalp çaldı") },
  { id: "yalan", emoji: "🤡", name: t("İnanmadım") },
] as const;

export const EMOJIS = ["😂", "👏", "😱", "🔥", "💀", "😭", "❤️", "🤡"];
