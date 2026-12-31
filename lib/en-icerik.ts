import type { Category, GameKind } from "./types";

/** İngilizce kurulan yayınların ödülleri ve oyun konuları. Çeviri değil: aynı çizime uyan, kendi esprisi olan metinler. */
export const CATEGORIES_EN: Category[] = [
  { id: "bedevi", title: "Unluckiest of the Year", desc: "Would run into a polar bear in the desert", emoji: "🐪", img: "bedevi.png" },
  { id: "sansli", title: "Luckiest of the Year", desc: "A world leader in landing on their feet", emoji: "🍀", img: "sansli.png" },
  { id: "plot", title: "Plot Twist of the Year", desc: "Whoever writes their life should be fired", emoji: "🎬", img: "plot.png" },
  { id: "yoldayim", title: "The “On My Way” Award", desc: "Was still in bed when they texted it", emoji: "🛵", img: "yoldayim.png" },
  { id: "ekonomi", title: "Financial Collapse of the Year", desc: "Payday came, payday went", emoji: "💸", img: "ekonomi.png" },
  { id: "anka", title: "Comeback of the Year", desc: "Everyone said it was over. It wasn't.", emoji: "🔥", img: "anka.png" },
  { id: "sunum", title: "Best Presentation", desc: "The golden mic is looking for its owner", emoji: "🎤", img: "sunum.png", presentersOnly: true },
];
export const JURI_TITLES_EN = [
  "Unsung Hero of the Year", "Fair Play Award", "Best Supporting Friend", "Quiet Achiever of the Year",
  "Hardest Worker of the Year", "Most Promising Talent", "Too Good to Leave Empty-Handed", "People's Champion",
];
export const IDEAS_EN = [
  "A penguin leading a conga line", "A turtle living in the fridge", "An astronaut making tea in space", "A zombie asleep on the subway",
  "A boss getting told off by his cat", "A man eating cake at the gym", "A dinosaur running from a chicken", "A grandpa flying with an umbrella",
  "A superhero crying during an exam", "A camel on vacation with a snowman", "A knight fighting with a toothbrush", "A dragon delivering pizza",
  "A bear in bed texting “on my way”", "A car made of pizza", "A seagull stealing the wedding cake", "A mom throwing a flip-flop",
];
export const PROMPTS_EN: Record<GameKind, string[]> = {
  laf: [
    "This year in one sentence: “It all started with ____.”",
    "What does {ad} say in the first minute of the new year?",
    "What would the documentary about this group be called?",
    "Something you swear you'll never do again, and will do by January 3",
    "What would {ad}'s slogan be in a TV commercial?",
    "If my banking app could talk, what would it say to me?",
    "What should our group chat be called?",
    "What would {ad} do first as mayor?",
    "The worst text to send your mom on New Year's Eve",
    "Leave a one-star review for this year",
    "Make up a proverb about {ad}",
    "Aliens land in this house. What's the first line of their report?",
    "The goodbye letter from my gym membership",
    "Why is {ad} late? The least believable excuse",
  ],
  ciz: [
    "On the worst day of the year", "At 4 a.m. on New Year's Eve", "As a superhero", "At 7:30 on a Monday morning",
    "In the year 2050", "On a soap opera poster", "On payday", "On vacation, having forgotten the sunscreen",
    "As a pet", "Leading the conga line",
  ],
  kim: [
    "Who gets married first?", "Who cries first on a desert island?", "Who goes viral by accident?", "Who falls asleep first tonight?",
    "Who wins the lottery and loses the ticket?", "Who gets bitten first in a zombie outbreak?", "Who quits their job to open a café?",
    "Who is late to their own birthday?", "Who texts their ex “hey you”?", "Who could secretly be famous?",
    "Who gets lost at the supermarket and called over the speakers?", "Who joins a gym in January and quits in February?", "Who turns out to be the killer in a murder mystery?",
    "Who says “I'll do the math” and splits the bill wrong?",
  ],
  bomba: [
    "Name a TV show", "Give an excuse for being late", "Name a holiday dinner dish", "Name something that happened this year",
    "Name a Christmas song", "Name a resolution nobody keeps", "Name something forgotten in the fridge",
    "Say something every mom says", "Name something from the 90s", "Say what our group chat says the most", "Quote a movie",
    "Name something you can't take on a plane",
  ],
  vur: ["Where's Waddly?"],
  don: ["Drum stops, you freeze!"],
  yalan: [
    "The national animal of Scotland is the ____.|Unicorn", "Wombat poop is shaped like a ____.|Cube", "When Nintendo was founded, it sold ____.|Playing cards", "Bubble wrap was first invented to be ____.|Wallpaper",
    "In 1932 Australia went to war against ____ and failed.|Emus", "Sea otters ____ so they don't drift apart while sleeping.|Hold hands", "In the 1830s ketchup was sold as ____.|Medicine", "On hot summer days the Eiffel Tower ____.|Grows taller",
    "In Denmark, people still single at 25 get covered in ____.|Cinnamon", "In Spain people eat 12 ____ as the new year begins.|Grapes", "Many families in Japan eat ____ at Christmas.|Fried chicken", "On New Year's Eve, Danes throw ____ at their friends' doors.|Plates",
    "Some penguins give the one they love a ____.|Pebble", "To travel a lot in the new year, Colombians walk around with an empty ____.|Suitcase", "Octopus blood is ____.|Blue", "In Switzerland it's illegal to keep just one ____.|Guinea pig",
    "The first song played on instruments in space was ____.|Jingle Bells", "A day on Venus is longer than ____.|Its year", "Teaching at Oxford began before the ____ Empire existed.|Aztec", "Italians wear red ____ on New Year's Eve for luck.|Underwear",
  ],
  casus: [
    "Food|Pancake", "Food|Pickle", "Food|Sushi", "Food|Popcorn", "Place|Barber shop", "Place|Airport", "Place|Wedding hall", "Place|Dentist", "Animal|Penguin", "Animal|Camel", "Animal|Hedgehog", "Animal|Parrot",
    "Object|Umbrella", "Object|Flip-flop", "Object|Remote control", "Object|Teapot", "Job|Pilot", "Job|Clown", "Job|Mayor", "Holidays|Snowman", "Holidays|Lottery ticket", "Holidays|Bingo", "Vehicle|Taxi", "Vehicle|Cable car",
  ],
  zincir: ["Write, draw, guess"],
};
