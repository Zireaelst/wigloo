import { dil, t } from "@/lib/dil";
import { isDraw } from "./oyunlar";
import type { Category, Game, Player, RoomState, View } from "./types";
import { JURI, KAHIN, REYTING } from "./defaults";

/** Masadaki sıra; listede olmayanlar katılma sırasıyla sona eklenir */
export const lineup = (room: RoomState, players: Player[]) => {
  const at = (p: Player) => { const i = room.order?.indexOf(p.id) ?? -1; return i < 0 ? 999 : i; };
  return [...players].sort((a, b) => at(a) - at(b));
};
/** Sahne bekleyenler: sunumu hazır olup henüz çıkmayanlar */
export const waiting = (room: RoomState, players: Player[]) =>
  lineup(room, players).filter((p) => p.slideCount > 0 && !room.presented.includes(p.id));
/** Şu an oyunda hamle yapması beklenenler; zincirde tur başındaki halka */
export const inGame = (g: Game | undefined, players: Player[]) => (g?.order ? players.filter((p) => g.order!.includes(p.id)) : onPhone(players));
/** Telefonuyla içeride olanlar */
export const onPhone = (players: Player[]) => players.filter((p) => !p.open);

export const findCat = (room: RoomState, id?: string): Category | undefined =>
  id === "kahin" ? KAHIN : id === "juri" ? JURI : id === "reyting" ? REYTING : room.categories.find((c) => c.id === id);

/** Puanlanmış en az bir sunum var mı */
export const hasCards = (room: RoomState) => Object.values(room.cards || {}).some((c) => c.avg > 0);
/** Telefondan oylanacak ödüller. En iyi sunum, karnelerden çıktığı için ayrıca oylanmaz. */
export const ballots = (room: RoomState) => room.categories.filter((c) => !(c.id === "sunum" && hasCards(room)));
export const cardOf = (room: RoomState) => (room.presenterId ? room.cards?.[room.presenterId] : undefined);
export const fmt = (n: number) => n.toLocaleString(dil, { maximumFractionDigits: 2 });

/** Bir kategoride oy alabilecek kişiler */
export const nominees = (room: RoomState, players: Player[], cat?: Category) => {
  if (!cat?.presentersOnly) return players;
  const on = players.filter((p) => room.presented.includes(p.id));
  return on.length ? on : players;
};

/** Reklam arası, sunumun ya da oylamanın ortasına giremez */
export const canPlay = (room: RoomState) =>
  ["lobby", "applause", "voteIntro", "awardsIntro", "finale"].includes(room.phase) || (room.phase === "wheel" && (!room.wheel || Boolean(room.inOrder))) || (room.phase === "score" && Boolean(cardOf(room))) || (room.phase === "game" && room.game?.step === "reveal");

/** Tek "ileri" düğmesinin o an ne yapacağını söyler */
export function nextLabel(v: View): string {
  const { room, players } = v;
  const presenter = players.find((p) => p.id === room.presenterId);
  switch (room.phase) {
    case "lobby": return t("Yayını başlat");
    case "intro": return room.inOrder ? t("İlk sunucu") : t("Çarka geç");
    case "wheel":
      if (!room.wheel) return waiting(room, players).length ? (room.inOrder ? t("Sıradaki sunucu") : t("Çarkı çevir")) : t("Oylamaya geç");
      return presenter?.hasGuess ? t("Tahmin sorusu") : t("Sahneye al");
    case "guess": return room.guess?.open ? t("Cevabı göster") : t("Sunumu başlat");
    case "present": if (room.live?.secret && room.live.open) return room.live.kind === "poll" ? t("Cevabı göster") : t("Fotoğrafı aç"); return room.slide < (presenter?.slideCount ?? 0) - 1 ? t("Sonraki slayt") : t("Sunumu bitir");
    case "applause": if (players.length > 1) return t("Puanlamaya geç"); return waiting(room, players).length ? t("Sıradaki sunucu") : t("Oylamaya geç");
    case "score": if (!cardOf(room)) return t("Puanları aç"); return waiting(room, players).length ? t("Sıradaki sunucu") : t("Oylamaya geç");
    case "voteIntro": return t("İlk kategori");
    case "vote": return room.catIndex < ballots(room).length - 1 ? t("Sonraki kategori") : t("Oylamayı kapat");
    case "awardsIntro": return t("İlk ödül");
    case "award":
      if (room.award?.step === "drum") return t("Zarfı aç");
      if (room.award?.step === "duel") return t("Kazananı açıkla");
      return t("Devam");
    case "finale": return t("Gece bitti");
    case "game": if (room.game?.kind === "zincir" && room.game.step === "reveal" && room.game.show! < room.game.total! - 1) return t("Sonraki zincir"); return ({ intro: t("Oyunu başlat"), play: room.game?.kind === "casus" ? t("Oylamaya geç") : room.game?.kind === "bomba" ? t("Şimdi patlat") : t("Süreyi bitir"), vote: t("Oylamayı bitir"), reveal: t("Yayına dön") } as const)[room.game!.step];
  }
}

/** Yönetim ekranındaki "şu an" satırı */
export function nowLabel({ room, players }: View): string {
  const who = players.find((p) => p.id === room.presenterId)?.name || "";
  switch (room.phase) {
    case "lobby": return t("Lobi, konuklar toplanıyor");
    case "intro": return t("Açılış jeneriği");
    case "wheel": if (room.inOrder) return who && room.wheel ? t("Sırada {0}", who) : t("Sunumlar bitti"); return room.wheel ? t("Çark {0} dedi", who) : t("Çark bekliyor");
    case "guess": return t("{0} için tahmin sorusu", who);
    case "present": return t("{0} sahnede, slayt {1}", who, room.slide + 1);
    case "applause": return t("{0} alkışlanıyor", who);
    case "score": return cardOf(room) ? t("{0} karnesini aldı", who) : t("{0} puanlanıyor", who);
    case "voteIntro": return t("Oylama başlamak üzere");
    case "vote": return t("Oylama: {0}", ballots(room)[room.catIndex]?.title);
    case "awardsIntro": return t("Ödül töreni başlamak üzere");
    case "award": return findCat(room, room.award?.id)?.title || t("Ödül");
    case "finale": return t("Kapanış");
    case "game": return room.game?.kind === "zincir" && room.game.step === "play" ? t("Kulaktan Kulağa, {0}. tur: {1}", room.game.round! + 1, isDraw(room.game.round) ? t("çizim") : t("yazı")) : t("Reklam arası oyunu");
  }
}
/** Şu an telefonundan bir şey yapması beklenenler; beklenen yoksa null */
export function lateOnes(v: View): Player[] | null {
  const { room } = v, players = onPhone(v.players);
  const rest = players.filter((p) => p.id !== room.presenterId);
  if (room.phase === "guess" && room.guess?.open) return rest.filter((p) => !v.guessed.includes(p.id));
  if (room.phase === "score" && !cardOf(room)) return rest.filter((p) => !v.scored.includes(p.id));
  if (room.phase === "vote") return players.filter((p) => !v.voted.includes(p.id));
  const g = room.phase === "game" ? room.game : undefined;
  if (g && g.kind !== "bomba" && g.kind !== "vur" && g.kind !== "don" && !(g.kind === "casus" && g.step === "play") && (g.step === "play" || g.step === "vote")) return inGame(g, players).filter((p) => !v.played.includes(p.id));
  return null;
}
