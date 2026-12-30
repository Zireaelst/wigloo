import { t } from "@/lib/dil";
/** Slayta girerken ya da sunucu düğmeye basınca TV'de çalan sesler */
export const SLIDE_SOUNDS = [
  { id: "davul", emoji: "ayi-davul", name: t("Ba dum tss") },
  { id: "alkis", emoji: "👏", name: t("Alkış") },
  { id: "gerilim", emoji: "noel-sok", name: t("Gerilim") },
  { id: "konfeti", emoji: "kedi-kupa", name: t("Konfeti") },
  { id: "trombon", emoji: "cay-sok", name: t("Hüsran") },
  { id: "korna", emoji: "i-ses", name: t("Korna") },
  { id: "cirtlak", emoji: "kedi-sus", name: t("Sessizlik") },
] as const;
export const INTROS = [
  { id: "rock", emoji: "🎸", name: t("Rock yıldızı") },
  { id: "halay", emoji: "cay-davul", name: t("Düğün girişi") },
  { id: "dram", emoji: "🎻", name: t("Büyük dram") },
  { id: "uzay", emoji: "🚀", name: t("Uzay çağı") },
] as const;
export const MONTHS = [t("Oca"), t("Şub"), t("Mar"), t("Nis"), t("May"), t("Haz"), t("Tem"), t("Ağu"), t("Eyl"), t("Eki"), t("Kas"), t("Ara")];
