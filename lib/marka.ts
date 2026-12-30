/** Oyunun adı ve sahnedeki sunucusu. Ad değişirse yalnızca burası değişir. */
export const MARKA = {
  /** logonun ilk parçası */
  ad: "WIGLOO",
  /** logonun ikinci parçası: oyunun türü */
  tema: "PARTY",
  /** cümle içinde ve sekme başlığında */
  tam: "Wigloo",
  /** dosya ve pencere adlarında */
  slug: "wigloo",
  /** maskotun adı */
  sunucu: "Waddly",
  /** public/k altındaki maskot çizimi */
  maskot: "penguen",
  kaynak: "https://github.com/Zireaelst/wigloo",
} as const;
/** Son kullanımdan kaç gün sonra yayın ve fotoğrafları silinir */
export const SAKLAMA = 30;
