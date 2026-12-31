export type Phase =
  | "lobby" | "intro" | "wheel" | "guess" | "present" | "applause" | "score"
  | "voteIntro" | "vote" | "awardsIntro" | "award" | "finale" | "game";

export type GameKind = "laf" | "ciz" | "kim" | "bomba" | "zincir" | "vur" | "yalan" | "casus" | "don";
/** Oylama sürerken `by` ve `about` istemciye gitmez */
export interface GameEntry { id: string; text?: string; img?: string; by?: string; about?: string; votes?: number; /** Palavra: gerçek cevap; oylama bitince gider */ real?: boolean }
export interface Game {
  id: string;
  kind: GameKind;
  step: "intro" | "play" | "vote" | "reveal";
  prompt: string;
  /** reklam arası bitince dönülecek yer */
  back: Phase;
  endAt?: number;
  /** yalnızca TV bilir */
  boomAt?: number;
  about?: Record<string, string>;
  entries?: GameEntry[];
  /** "kim" oyununda kişi başı oy */
  counts?: Record<string, number>;
  /** Kulaktan Kulağa: oyuncu halkası, tur ve açılan zincir */
  order?: string[];
  round?: number;
  rounds?: number;
  show?: number;
  /** zincir sayısı; içerikleri yalnızca açıldıkça gider */
  total?: number;
  chains?: GameEntry[][];
  /** Palavra'nın gerçek cevabı ya da Casus Kim?'in gizli kelimesi; sonuç açılınca gider */
  secret?: string;
  spy?: string;
  /** kazanan(lar); bombada patlayan kişi */
  winners?: string[];
}

export interface Category {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  /** public/oduller/ altındaki dosya adı; dosya yoksa emoji gösterilir */
  img?: string;
  presentersOnly?: boolean;
}

export interface Result {
  winners: string[];
  /** oyuncu id -> oy (ya da doğru tahmin) sayısı */
  counts: Record<string, number>;
  byDuel?: boolean;
  /** jüri ödülünde kişi başı unvan */
  titles?: Record<string, string>;
}

/** Bir sunumun karnesi: puanlar açılınca odaya yazılır */
export interface Card {
  avg: number;
  /** oyuncu id -> verdiği puan */
  by: Record<string, number>;
  /** damga id -> kaç kişi bastı */
  stamps: Record<string, number>;
}

export interface GuessQ { q: string; options: string[]; answer: number }

export interface RoomState {
  code: string;
  title: string;
  /** yayının dili: hazır ödüller ve oyun konuları buna göre gelir */
  lang?: "tr" | "en";
  createdAt: number;
  rev: number;
  phase: Phase;
  categories: Category[];
  remote: string[];
  presented: string[];
  /** masadan verilen sunum sırası (oyuncu id) */
  order?: string[];
  /** çark yerine bu sırayla çıkılır */
  inOrder?: boolean;
  /** sunum sırasında ekrana emoji fırlatma kapalı */
  noThrow?: boolean;
  presenterId?: string;
  slide: number;
  wheel?: { ids: string[]; winner: string; spinAt: number };
  guess?: { q: string; options: string[]; answer?: number; open: boolean; tally?: number[] };
  catIndex: number;
  /** sunucu id -> karne */
  cards?: Record<string, Card>;
  award?: { id: string; step: "drum" | "duel" | "reveal" };
  duel?: { ids: string[]; startAt: number; endAt: number };
  results: Record<string, Result>;
  game?: Game;
  live?: LiveSlide;
  /** sunum başlangıcı; sunucunun süre sayacı için */
  presentAt?: number;
  /** bu gece çıkmış oyun konuları */
  used?: string[];
}

export type SlideKind = "page" | "cover" | "stat" | "photo" | "collage" | "list" | "quote" | "versus" | "poll" | "cloud" | "chart" | "months" | "mystery" | "song" | "card";
export type Anim = "pop" | "slide" | "type" | "spin" | "glitch" | "zoom";
export type Fx = "none" | "confetti" | "snow" | "hearts" | "money" | "fire" | "tears";

export interface Slide {
  id: string;
  kind: SlideKind;
  theme: string;
  anim: Anim;
  fx: Fx;
  title?: string;
  text?: string;
  value?: string;
  items?: string[];
  photos?: string[];
  /** slayta yapışan 3D çıkartma */
  sticker?: string;
  /** grafik, yıl eğrisi ve oyuncu kartındaki sayılar */
  nums?: number[];
  /** ankette doğru şık; yoksa yalnızca fikir sorulur */
  answer?: number;
  /** slayt açılınca TV'de çalan ses */
  sound?: string;
  /** yalnızca sunucunun telefonunda görünür */
  note?: string;
}

/** Sahnedeki slaytın izleyiciyle konuşan yanı */
export interface LiveSlide {
  id: string;
  kind: "poll" | "cloud" | "mystery";
  q: string;
  options?: string[];
  /** açılacak bir cevabı ya da fotoğrafı var mı */
  secret: boolean;
  open: boolean;
  answer?: number;
}
export interface LiveData { tally: number[]; words: { w: string; n: number }[]; by: string[] }

export interface Deck { slides: Slide[]; guess?: GuessQ; intro?: string }

export interface Player {
  id: string;
  name: string;
  nick: string;
  avatar?: string;
  /** selfie yoksa görünen 3D karakter */
  char?: string;
  color: string;
  joinedAt: number;
  slideCount: number;
  hasGuess: boolean;
  deckAt: number;
  /** sunumunu ev sahibi yükledi, kendisi henüz telefondan girmedi */
  open?: boolean;
}

export interface Ticker { id: string; text: string; by: string; at: number }

export interface View {
  room: RoomState;
  players: Player[];
  tickers: Ticker[];
  voted: string[];
  guessed: string[];
  /** sahnedeki sunuma puan verenler */
  scored: string[];
  taps: Record<string, number>;
  me: { id: string; vote?: string; guess?: number; score?: { n: number; s?: string }; sent?: boolean; task?: { text?: string; img?: string; spy?: boolean }; gvote?: string; own?: string; about?: string; live?: { a?: number; w?: string[] } } | null;
  live?: LiveData;
  /** reklam arası oyununda işini bitirenler */
  played: string[];
  bomb?: { holder: string; from?: string; passes: number };
  /** reyting puanları */
  scores: Record<string, number>;
  isHost: boolean;
  now: number;
  rt: { url: string; key: string } | null;
  /** yerel modda telefonların bağlanacağı ağ adresi */
  lan: string | null;
}

export type FxEvent =
  | { type: "react"; by: string; emojis: Record<string, number> }
  | { type: "throw"; by: string; e: string; x: number; y: number }
  | { type: "laser"; x: number; y: number; t: number }
  | { type: "sound"; id: string; by: string }
  | { type: "taps"; id: string; n: number }
  | { type: "step"; id: string; g: string; n: number; x: boolean };
