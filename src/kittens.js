import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { getPartyMembers, getPlayerProfile, getRoomContext } from "./lobby.js";

export const EK_CARDS = {
  exploding_kitten: { id: "exploding_kitten", name: "Exploding Kitten", icon: "💣", color: "#ff7b72", desc: "Explodes when drawn unless you have a Defuse (or Streaking Kitten)." },
  imploding_kitten: { id: "imploding_kitten", name: "Imploding Kitten", icon: "🌀", color: "#d2a8ff", desc: "Face-down: flips face-up into deck. Face-up: IMPLODES immediately (cannot Defuse)!" },
  defuse: { id: "defuse", name: "Defuse", icon: "🔧", color: "#56d364", desc: "Saves you from an Exploding Kitten and lets you hide it back in the deck." },
  streaking_kitten: { id: "streaking_kitten", name: "Streaking Kitten", icon: "🐾", color: "#f2cc60", desc: "Passive: Safely hold 1 Exploding Kitten in your hand!" },
  barking_kitten: { id: "barking_kitten", name: "Barking Kitten", icon: "🐶", color: "#ffa657", desc: "Play to force a target opponent to discard half their hand (or lose a Defuse)!" },
  nope: { id: "nope", name: "Nope", icon: "🚫", color: "#ff7b72", desc: "Cancels any action card (except Exploding/Imploding Kitten & Defuse)." },
  attack: { id: "attack", name: "Attack (2x)", icon: "⚔️", color: "#ffa657", desc: "End your turn without drawing; next player takes 2 turns." },
  targeted_attack: { id: "targeted_attack", name: "Targeted Attack", icon: "🎯", color: "#ff7b72", desc: "End turn without drawing; choose ANY player to take 2 turns." },
  personal_attack: { id: "personal_attack", name: "Personal Attack", icon: "💥", color: "#d2a8ff", desc: "You must take 3 turns in a row!" },
  skip: { id: "skip", name: "Skip", icon: "⏭️", color: "#58a6ff", desc: "End your turn without drawing a card (cancels 1 Attack turn)." },
  super_skip: { id: "super_skip", name: "Super Skip", icon: "⏩", color: "#79c0ff", desc: "End ALL remaining Attack turns without drawing!" },
  favor: { id: "favor", name: "Favor", icon: "🙏", color: "#f2cc60", desc: "Force a chosen opponent to give you 1 card from their hand." },
  shuffle: { id: "shuffle", name: "Shuffle", icon: "🔀", color: "#79c0ff", desc: "Shuffle the Draw Pile thoroughly." },
  see_future_3: { id: "see_future_3", name: "See the Future 3x", icon: "🔮", color: "#d2a8ff", desc: "Privately view the top 3 cards of the Draw Pile." },
  see_future_5: { id: "see_future_5", name: "See the Future 5x", icon: "👁️", color: "#d2a8ff", desc: "Privately view the top 5 cards of the Draw Pile." },
  alter_future_3: { id: "alter_future_3", name: "Alter Future 3x", icon: "✨", color: "#a371f7", desc: "View and reorder the top 3 cards of the Draw Pile." },
  alter_future_now: { id: "alter_future_now", name: "Alter Future NOW", icon: "⚡", color: "#a371f7", desc: "View and reorder the top 3 cards of the Draw Pile." },
  share_future: { id: "share_future", name: "Share the Future", icon: "🤝", color: "#a371f7", desc: "View & reorder top 3 cards, then reveal them to the next player." },
  draw_bottom: { id: "draw_bottom", name: "Draw From Bottom", icon: "⬇️", color: "#58a6ff", desc: "End your turn by drawing the bottom card of the Draw Pile." },
  reverse: { id: "reverse", name: "Reverse", icon: "🔄", color: "#56d364", desc: "Reverse turn direction and end your turn without drawing!" },
  mark: { id: "mark", name: "Mark", icon: "🏷️", color: "#f2cc60", desc: "Reveal 1 random card in an opponent's hand to everyone." },
  bury: { id: "bury", name: "Bury", icon: "🪦", color: "#8b949e", desc: "Look at the top card and bury it anywhere in the Draw Pile without drawing." },
  catomic_bomb: { id: "catomic_bomb", name: "Catomic Bomb", icon: "☢️", color: "#ff7b72", desc: "Move all Exploding Kittens to the TOP of the deck & end turn!" },
  armageddon: { id: "armageddon", name: "Armageddon", icon: "☄️", color: "#ff7b72", desc: "Good vs. Evil: Every opponent discards 1 card & shuffles 1 Exploding Kitten into top 4 cards!" },
  godcat: { id: "godcat", name: "Godcat", icon: "😇", color: "#f2cc60", desc: "Ultimate Card: Acts as a Defuse OR play to skip drawing & steal 1 card from an opponent!" },
  devilcat: { id: "devilcat", name: "Devilcat", icon: "😈", color: "#da3633", desc: "Explodes when drawn (unless Defused/Godcat)!" },
  raising_heck: { id: "raising_heck", name: "Raising Heck", icon: "🔥", color: "#ffa657", desc: "Look at the top 3 cards, bury 1 in the deck, & end turn!" },
  zombie_kitten: { id: "zombie_kitten", name: "Zombie Kitten", icon: "🧟", color: "#56d364", desc: "Defuses an Exploding Kitten & revives a dead player! Or play to revive/steal." },
  dig_deeper: { id: "dig_deeper", name: "Dig Deeper", icon: "🪏", color: "#79c0ff", desc: "Peek at the top card: keep it OR bury it and draw the next card!" },
  feed_the_dead: { id: "feed_the_dead", name: "Feed the Dead", icon: "🍖", color: "#ffa657", desc: "All opponents give 1 card (to a dead player, or to you if all alive)!" },
  clairvoyance: { id: "clairvoyance", name: "Clairvoyance", icon: "🔮", color: "#d2a8ff", desc: "Privately see the exact positions of all Exploding Kittens in the deck!" },
  feral_cat: { id: "feral_cat", name: "Feral Cat", icon: "🐯", color: "#e6edf3", isCat: true, desc: "Wildcard Cat! Pair with any Cat card to steal from an opponent." },
  beard_cat: { id: "beard_cat", name: "Beard Cat", icon: "🧔", color: "#c9d1d9", isCat: true, desc: "Cat Card: Play 2 matching Cats to steal a random card." },
  potato_cat: { id: "potato_cat", name: "Hairy Potato Cat", icon: "🥔", color: "#c9d1d9", isCat: true, desc: "Cat Card: Play 2 matching Cats to steal a random card." },
  cattermelon: { id: "cattermelon", name: "Cattermelon", icon: "🍉", color: "#c9d1d9", isCat: true, desc: "Cat Card: Play 2 matching Cats to steal a random card." },
  rainbow_cat: { id: "rainbow_cat", name: "Rainbow Cat", icon: "🌈", color: "#c9d1d9", isCat: true, desc: "Cat Card: Play 2 matching Cats to steal a random card." },
  tacocat: { id: "tacocat", name: "Tacocat", icon: "🌮", color: "#c9d1d9", isCat: true, desc: "Cat Card: Play 2 matching Cats to steal a random card." },
  voldecat: { id: "voldecat", name: "Voldecat", icon: "🧙‍♂️", color: "#a371f7", unNopable: true, desc: "Ban/curse any card type so nobody can use it! (Can't Nope; only Harry Catter stops it)" },
  harry_catter: { id: "harry_catter", name: "Harry Catter", icon: "⚡", color: "#f2cc60", unNopable: true, desc: "The ONLY card that stops Voldecat! Lifts all Voldecat curses. (Can't Nope)" },
  please: { id: "please", name: "Please", icon: "🥹", color: "#79c0ff", unNopable: true, desc: "Choose ANY card you want from the catalog and add it to your hand! (Can't Nope)" },
  hackercat: { id: "hackercat", name: "Hackercat", icon: "💻", color: "#39c5cf", desc: "Godcat + Devilcat combined (no Armageddon needed): Defuses OR steals 1 card & plants a Devilcat in top 4!" },
  cat_lover: { id: "cat_lover", name: "Cat Lover", icon: "😻", color: "#ff7eb3", desc: "Steals ALL Cat cards from every opponent's hand! (Can be Noped)" },
  unnopable_nope: { id: "unnopable_nope", name: "Unnopable Nope", icon: "🛑", color: "#ff5e7e", unNopable: true, desc: "Cancels any action card (or Nope) and CANNOT be Noped back!" },
  infinite_nope: { id: "infinite_nope", name: "Infinite Nope", icon: "♾️", color: "#d2a8ff", desc: "A Nope card that NEVER runs out of charges — stays in your hand forever!" },
  robin_hood: { id: "robin_hood", name: "Robin Hood", icon: "🏹", color: "#56d364", desc: "Collects all players' hands and redistributes the cards!" },
  twins: { id: "twins", name: "The Twins", icon: "👯", color: "#ffa657", desc: "All other players must look through their hands and give you any pairs!" },
  battle_hamster: { id: "battle_hamster", name: "Battle Hamster", icon: "🐹", color: "#ff7b72", desc: "Choose a player — they must discard their hand down to 1 card!" },
  hip_cat: { id: "hip_cat", name: "Hip-Cat", icon: "🕶️", color: "#39c5cf", desc: "Play Rock-Paper-Scissors with a player! Tie: both take 1 from discard. Win/Lose: winner takes 2!" },
  hip_bat: { id: "hip_bat", name: "Hip-Bat", icon: "🦇", color: "#a371f7", desc: "Curse an opponent for 3 rounds — they discard 1 card at the start of each turn!" },
  amateur_archeology: { id: "amateur_archeology", name: "Amateur Archeology", icon: "🏺", color: "#e9c46a", desc: "Choose any card from the discard pile and shuffle it into the draw pile!" },
  creepy_peeky: { id: "creepy_peeky", name: "Creepy Peeky", icon: "👀", color: "#d2a8ff", desc: "Secretly peek at an opponent's hand & the top card of the deck! (Can be Noped)" },
  plus_plus: { id: "plus_plus", name: "Plus Plus", icon: "➕", color: "#58a6ff", desc: "Play before another card — DOUBLES the next card's effect this turn (e.g. See Future 3x → 6x, Pair → 2 cards)!" },
};

export const EK_RECIPES = [
  {
    id: "custom_deck",
    name: "Custom Starting Deck (Build Your Own)",
    desc: "Exclusive Deck Builder: Choose exact counts for every card in your starting deck!",
    isCustom: true,
    cards: { nope: 5, attack: 4, skip: 4, favor: 4, shuffle: 4, see_future_3: 5, feral_cat: 4, tacocat: 4, beard_cat: 4 },
  },
  {
    id: "ddss_deck",
    name: "DDSS Deck (Original + 1 of Each Special)",
    desc: "Original Edition deck + 1 of every DDSS special card (Voldecat, Harry Catter, Please, Hackercat, Cat Lover, Unnopable & Infinite Nope, Robin Hood, Twins, Battle Hamster, Hip-Cat, Hip-Bat, Amateur Archeology, Creepy Peeky, Plus Plus).",
    cards: {
      attack: 4, skip: 4, favor: 4, shuffle: 4, see_future_3: 5, nope: 5,
      beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4,
      voldecat: 1, harry_catter: 1, please: 1, hackercat: 1, cat_lover: 1,
      unnopable_nope: 1, infinite_nope: 1, robin_hood: 1, twins: 1,
      battle_hamster: 1, hip_cat: 1, hip_bat: 1, amateur_archeology: 1,
      creepy_peeky: 1, plus_plus: 1,
    },
  },
  {
    id: "original_edition",
    name: "Original Edition",
    desc: "The classic 56-card Exploding Kittens base deck.",
    cards: { attack: 4, skip: 4, favor: 4, shuffle: 4, see_future_3: 5, nope: 5, beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4 },
  },
  {
    id: "nsfw_edition",
    name: "NSFW Edition",
    desc: "Classic 56-card chaotic edition with extra Attacks & Nopes.",
    cards: { attack: 4, skip: 4, favor: 4, shuffle: 4, see_future_3: 5, nope: 5, beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4 },
  },
  {
    id: "party_pack",
    name: "Party Pack (Mega Base)",
    desc: "Expanded 120-card party deck with Double Slaps (Attacks) & Reverse.",
    cards: { attack: 7, targeted_attack: 3, skip: 6, favor: 6, shuffle: 6, see_future_3: 6, nope: 8, reverse: 6, draw_bottom: 4, feral_cat: 4, beard_cat: 6, potato_cat: 6, cattermelon: 6, rainbow_cat: 6, tacocat: 6 },
  },
  {
    id: "imploding_kittens",
    name: "Imploding Kittens Expansion",
    desc: "Adds Imploding Kittens, Reverse, Draw From Bottom, Feral Cat & Targeted Attack!",
    implodingCount: 2,
    cards: { reverse: 4, draw_bottom: 4, feral_cat: 4, targeted_attack: 4, alter_future_3: 4, attack: 3, skip: 4, favor: 3, shuffle: 3, see_future_3: 4, nope: 5, tacocat: 4, beard_cat: 4 },
  },
  {
    id: "streaking_kittens",
    name: "Streaking Kittens Expansion",
    desc: "Adds Streaking Kitten, Super Skip, See Future 5x, Catomic Bomb & Mark!",
    extraKittens: 1,
    cards: { streaking_kitten: 1, super_skip: 2, see_future_5: 2, alter_future_3: 2, catomic_bomb: 1, mark: 3, attack: 3, skip: 4, favor: 3, shuffle: 3, nope: 5, feral_cat: 3, rainbow_cat: 4 },
  },
  {
    id: "barking_kittens",
    name: "Barking Kittens Expansion",
    desc: "Adds Barking Kittens, Bury, Share the Future, Personal Attack & Alter Future NOW!",
    cards: { barking_kitten: 2, bury: 4, share_future: 2, alter_future_now: 2, personal_attack: 2, super_skip: 2, nope: 5, skip: 3, favor: 3, shuffle: 3, feral_cat: 3, cattermelon: 4 },
  },
  {
    id: "good_vs_evil",
    name: "Good vs. Evil Edition",
    desc: "Includes Armageddon, Godcat, Devilcat, Raising Heck & Imploding Kittens!",
    implodingCount: 1,
    cards: { armageddon: 2, godcat: 1, devilcat: 1, raising_heck: 3, alter_future_now: 2, targeted_attack: 3, skip: 4, nope: 6, mark: 3, favor: 3, feral_cat: 4, tacocat: 4 },
  },
  {
    id: "zombie_kittens",
    name: "Zombie Kittens Edition",
    desc: "Includes Zombie Kitten, Dig Deeper, Feed the Dead & Clairvoyance!",
    extraKittens: 1,
    startsWithZombie: true,
    cards: { zombie_kitten: 3, dig_deeper: 4, feed_the_dead: 3, clairvoyance: 3, attack: 4, skip: 4, super_skip: 2, nope: 5, reverse: 3, draw_bottom: 3, feral_cat: 4, potato_cat: 4 },
  },
  {
    id: "nope_sauce",
    name: "Nope Sauce",
    desc: "Classic starter recipe packed with Nopes, Skips & Attacks.",
    cards: { nope: 5, attack: 3, skip: 4, favor: 3, shuffle: 3, see_future_3: 4, reverse: 3, draw_bottom: 3, feral_cat: 2, tacocat: 4, beard_cat: 4 },
  },
  {
    id: "mind_games",
    name: "Mind Games",
    desc: "Heavy foresight: See/Alter/Share the Future & Bury.",
    cards: { see_future_3: 3, see_future_5: 2, alter_future_3: 3, share_future: 2, bury: 4, mark: 3, shuffle: 3, nope: 4, skip: 3, draw_bottom: 3, feral_cat: 2, rainbow_cat: 4 },
  },
  {
    id: "card_hoarders",
    name: "Card Hoarders",
    desc: "Massive hands, Favors, Marks & Barking Kittens.",
    cards: { favor: 4, mark: 4, barking_kitten: 2, streaking_kitten: 1, feral_cat: 4, tacocat: 4, potato_cat: 4, cattermelon: 4, nope: 4, skip: 3, draw_bottom: 3 },
  },
  {
    id: "cat_fight",
    name: "Cat Fight",
    desc: "All 5 Cat types + Feral Cats for nonstop stealing!",
    cards: { feral_cat: 4, beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4, nope: 4, attack: 2, skip: 2, favor: 2 },
  },
  {
    id: "attack_attacks",
    name: "Attack of the Attacks",
    desc: "Relentless stacking Attacks, Targeted Attacks & Super Skips.",
    cards: { attack: 4, targeted_attack: 4, personal_attack: 2, super_skip: 3, skip: 3, reverse: 4, nope: 5, see_future_3: 3, shuffle: 2 },
  },
  {
    id: "black_hole",
    name: "Black Hole",
    desc: "Imploding Kittens + Draw From Bottom + Bury chaos.",
    implodingCount: 2,
    cards: { draw_bottom: 4, bury: 4, reverse: 4, alter_future_now: 2, see_future_5: 2, nope: 4, skip: 3, attack: 2, feral_cat: 2, tacocat: 4 },
  },
  {
    id: "danger_mode",
    name: "Danger Mode",
    desc: "Extra Exploding Kittens, Catomic Bomb & Imploding Kittens!",
    extraKittens: 2,
    implodingCount: 2,
    cards: { catomic_bomb: 1, streaking_kitten: 1, alter_future_3: 3, see_future_3: 3, skip: 4, super_skip: 2, nope: 4, reverse: 3, draw_bottom: 3 },
  },
  {
    id: "classic_mode",
    name: "Classic Mode",
    desc: "Recreates the original Exploding Kittens core experience.",
    cards: { attack: 4, skip: 4, favor: 4, shuffle: 4, see_future_3: 5, nope: 5, beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4 },
  },
  {
    id: "eye_for_eye",
    name: "Eye for an Eye",
    desc: "Retribution: Targeted Attacks, Barking Kittens & Marks.",
    cards: { targeted_attack: 4, barking_kitten: 2, mark: 4, favor: 4, nope: 5, reverse: 3, see_future_3: 3, feral_cat: 3, cattermelon: 4 },
  },
  {
    id: "lightning_kittens",
    name: "Lightning Kittens",
    desc: "Fast 2-minute rounds with small deck & high lethality!",
    extraKittens: 1,
    cards: { skip: 3, attack: 3, targeted_attack: 2, shuffle: 3, see_future_3: 3, nope: 3, draw_bottom: 2 },
  },
  {
    id: "power_play",
    name: "Power Play",
    desc: "High-impact Alter Future NOW, Super Skip & Catomic Bomb.",
    cards: { alter_future_now: 2, share_future: 2, super_skip: 3, catomic_bomb: 1, personal_attack: 2, targeted_attack: 3, nope: 5, streaking_kitten: 1, feral_cat: 3, rainbow_cat: 4 },
  },
  {
    id: "sharing_caring",
    name: "Sharing is Caring",
    desc: "Share the Future, Favor, Mark & Barking Kittens.",
    cards: { share_future: 2, favor: 4, mark: 4, barking_kitten: 2, skip: 4, reverse: 3, nope: 4, feral_cat: 3, potato_cat: 4, beard_cat: 4 },
  },
  {
    id: "the_purrrge",
    name: "The Purrrge",
    desc: "Brutal elimination: Imploding Kittens, Catomic Bomb & Attacks.",
    implodingCount: 2,
    cards: { catomic_bomb: 1, barking_kitten: 2, targeted_attack: 3, attack: 3, bury: 3, nope: 5, skip: 3, draw_bottom: 3, alter_future_3: 2 },
  },
  {
    id: "all_cards",
    name: "Every Card Ever Existed (MEGA)",
    desc: "All decks & expansions combined into one massive chaotic deck!",
    implodingCount: 4,
    extraKittens: 2,
    cards: {
      nope: 8, attack: 6, targeted_attack: 5, personal_attack: 3, skip: 6, super_skip: 4,
      favor: 5, shuffle: 5, see_future_3: 5, see_future_5: 3, alter_future_3: 4,
      alter_future_now: 3, share_future: 3, draw_bottom: 5, reverse: 5, mark: 4,
      bury: 5, catomic_bomb: 2, streaking_kitten: 1, barking_kitten: 2, feral_cat: 5,
      beard_cat: 4, potato_cat: 4, cattermelon: 4, rainbow_cat: 4, tacocat: 4,
    },
  },
];

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function startExplodingKittens({ onBackToMenu }) {
  const setupModal = document.getElementById("ek-setup-modal");
  const usernameInput = document.getElementById("ek-username-input");
  const cancelBtn = document.getElementById("ek-cancel-btn");
  const botBtnsWrap = document.getElementById("ek-bot-btns");
  const recipeListEl = document.getElementById("ek-recipe-list");
  const startMatchBtn = document.getElementById("ek-start-match-btn");

  const gameScreen = document.getElementById("ek-game-screen");
  const recipeTitleEl = document.getElementById("ek-recipe-title");
  const turnBadgeEl = document.getElementById("ek-turn-badge");
  const newGameBtn = document.getElementById("ek-new-game-btn");
  const exitBtn = document.getElementById("ek-exit-btn");
  const opponentsEl = document.getElementById("ek-opponents");
  const drawBtn = document.getElementById("ek-draw-btn");
  const deckCountEl = document.getElementById("ek-deck-count");
  const discardPileEl = document.getElementById("ek-discard-pile");
  const logEl = document.getElementById("ek-log");
  const handEl = document.getElementById("ek-hand");
  const handCountEl = document.getElementById("ek-hand-count");
  const streakingBadge = document.getElementById("ek-streaking-badge");
  const topDeckCountEl = document.getElementById("ek-top-deck-count");
  const realPlayersSetupEl = document.getElementById("ek-real-players-setup");
  const realPlayersHudEl = document.getElementById("ek-real-players-hud");
  const chatMessagesEl = document.getElementById("ek-chat-messages");
  const chatInputEl = document.getElementById("ek-chat-input");
  const chatSendBtn = document.getElementById("ek-chat-send");
  const slapHandEl = document.getElementById("ek-slap-hand");
  const slapLabelEl = document.getElementById("ek-slap-label");
  const customDeckPanel = document.getElementById("ek-custom-deck-panel");
  const customGridEl = document.getElementById("ek-custom-grid");
  const customTotalEl = document.getElementById("ek-custom-total");
  const playBarEl = document.getElementById("ek-play-bar");
  const playSelectedBtn = document.getElementById("ek-play-selected-btn");
  const clearSelectedBtn = document.getElementById("ek-clear-selected-btn");

  const choiceModal = document.getElementById("ek-choice-modal");
  const choiceTitleEl = document.getElementById("ek-choice-title");
  const choiceSubEl = document.getElementById("ek-choice-sub");
  const choiceOptionsEl = document.getElementById("ek-choice-options");

  const prof = getPlayerProfile();
  const partyList = getPartyMembers();
  const roomCtx = getRoomContext();
  const isRemoteClient = Boolean(roomCtx && !roomCtx.isHost);
  let roomChannel = null;
  try {
    if (typeof BroadcastChannel !== "undefined") roomChannel = new BroadcastChannel("eb_room_sync");
  } catch {
    // ignore
  }
  const logHistory = [];
  const chatHistory = [];
  let clientSnapshot = null;
  let syncInterval = null;
  let username = prof.username || localStorage.getItem("eb_ek_username_v1") || "";
  if (usernameInput) usernameInput.value = username;
  let numBots = partyList.length > 0 ? Math.min(14, partyList.length) : 2;
  let selectedRecipe = EK_RECIPES[0];
  let players = [];
  let deck = []; // array of { id, faceUp? }
  let discard = [];
  let currentIdx = 0;
  let direction = 1;
  let turnsLeft = 1;
  let gameOver = false;
  let busy = false;
  let botTimer = null;
  let selectedIndices = new Set();
  let bannedCardIds = new Set();
  let plusPlusMult = 1;
  const customDeckCounts = {
    nope: 5, attack: 4, targeted_attack: 2, skip: 4, super_skip: 1, favor: 4,
    shuffle: 4, see_future_3: 5, alter_future_3: 2, reverse: 3, draw_bottom: 3,
    feral_cat: 4, tacocat: 4, beard_cat: 4, streaking_kitten: 1, barking_kitten: 2,
  };

  function renderCustomDeckEditor() {
    if (!customDeckPanel) return;
    customDeckPanel.classList.toggle("hidden", !selectedRecipe.isCustom);
    if (!selectedRecipe.isCustom) return;

    const total = Object.values(customDeckCounts).reduce((a, b) => a + b, 0);
    customTotalEl.textContent = `${total} cards (+ Defuses & Kittens)`;
    customGridEl.innerHTML = "";
    Object.values(EK_CARDS).forEach((def) => {
      if (def.id === "exploding_kitten" || def.id === "defuse") return;
      const count = customDeckCounts[def.id] || 0;
      const row = document.createElement("div");
      row.style.cssText = "display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.3);padding:4px 8px;border-radius:6px;font-size:11px;";
      row.innerHTML = `<span style="color:${def.color};">${def.icon} ${def.name}</span><div style="display:flex;align-items:center;gap:6px;"><button type="button" class="mini-btn" style="padding:2px 7px;">-</button><strong>${count}</strong><button type="button" class="mini-btn" style="padding:2px 7px;">+</button></div>`;
      const btns = row.querySelectorAll("button");
      btns[0].onclick = () => {
        customDeckCounts[def.id] = Math.max(0, count - 1);
        renderCustomDeckEditor();
      };
      btns[1].onclick = () => {
        customDeckCounts[def.id] = Math.min(10, count + 1);
        renderCustomDeckEditor();
      };
      customGridEl.appendChild(row);
    });
  }

  function renderSetup() {
    const activeParty = getPartyMembers();
    if (realPlayersSetupEl) {
      realPlayersSetupEl.textContent =
        activeParty.length > 0
          ? `Party Mode: ${1 + activeParty.length} / 15 Players`
          : `1 Real Player (Private) • ${numBots} Bot${numBots > 1 ? "s" : ""} (Max 15P)`;
    }
    botBtnsWrap.querySelectorAll("button").forEach((btn) => {
      const b = Number(btn.dataset.bots);
      btn.classList.toggle("active", b === numBots);
      btn.onclick = () => {
        numBots = b;
        renderSetup();
      };
    });

    recipeListEl.innerHTML = "";
    EK_RECIPES.forEach((r) => {
      const card = document.createElement("button");
      card.className = "tele-btn";
      card.style.cssText = `text-align:left;padding:10px;border-color:${selectedRecipe.id === r.id ? "#ffa657" : "rgba(255,255,255,0.15)"};background:${selectedRecipe.id === r.id ? "rgba(255,166,87,0.15)" : "rgba(255,255,255,0.03)"};`;
      card.innerHTML = `<strong style="color:#ffa657;display:block;font-size:13px;">${r.name}</strong><span style="font-size:11px;color:#c9d1d9;">${r.desc}</span>`;
      card.onclick = () => {
        selectedRecipe = r;
        renderSetup();
      };
      recipeListEl.appendChild(card);
    });
    renderCustomDeckEditor();
  }

  function log(msg, color = "#c9d1d9") {
    logHistory.unshift({ msg, color });
    if (logHistory.length > 40) logHistory.pop();
    const line = document.createElement("div");
    line.style.color = color;
    line.textContent = msg;
    logEl.prepend(line);
  }

  function logPrivate(msg, color = "#79c0ff") {
    const line = document.createElement("div");
    line.style.color = color;
    line.textContent = msg;
    logEl.prepend(line);
  }

  function pushHostState() {
    if (!roomCtx || !roomCtx.isHost || isRemoteClient) return;
    const topCard = deck[deck.length - 1];
    const topFaceUp = Boolean(topCard && topCard.id === "imploding_kitten" && topCard.faceUp);
    const snap = {
      recipeName: selectedRecipe.name,
      players: players.map((p) => ({ ...p })),
      deckCount: deck.length,
      topFaceUp,
      discardTop: discard[discard.length - 1] || null,
      discardCount: discard.length,
      currentIdx,
      turnsLeft,
      gameOver,
      logs: logHistory.slice(0, 25),
      chats: chatHistory.slice(-25),
    };
    fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "state", state: snap }),
    }).catch(() => {});
    if (roomChannel) roomChannel.postMessage({ type: "state", roomId: roomCtx.roomId, state: snap });
  }

  function sendRemoteAction(action) {
    if (!roomCtx) return;
    fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "action", action }),
    }).catch(() => {});
    if (roomChannel) roomChannel.postMessage({ type: "action", roomId: roomCtx.roomId, action });
  }

  async function processRemoteAction(act) {
    if (!act || isRemoteClient || gameOver) return;
    if (act.kind === "chat") {
      addChat(act.sender || "Player", act.text || "", "#79c0ff");
      pushHostState();
      return;
    }
    let actorIdx = players.findIndex((p) => p.id === act.playerId);
    if (actorIdx === -1 && act.playerName) {
      actorIdx = players.findIndex((p) => p.name === act.playerName);
    }
    if (actorIdx === -1 || actorIdx !== currentIdx) return;
    const actor = players[actorIdx];
    if (act.kind === "draw") {
      if (deck.length > 0) {
        const card = deck.pop();
        await handleDrawnCard(actor, card);
      } else {
        gameOver = true;
      }
      renderTable();
    } else if (act.kind === "play" && typeof act.cardIdx === "number" && actor.hand[act.cardIdx]) {
      await playCard(actor, act.cardIdx);
      renderTable();
    }
  }

  function alivePlayers() {
    return players.filter((p) => p.alive);
  }

  function nextAliveIdx(fromIdx, dir = direction) {
    let idx = fromIdx;
    for (let i = 0; i < players.length; i++) {
      idx = (idx + dir + players.length) % players.length;
      if (players[idx].alive) return idx;
    }
    return fromIdx;
  }

  function startMatch() {
    if (botTimer) clearTimeout(botTimer);
    const activeProf = getPlayerProfile();
    const activeParty = getPartyMembers();
    const entered = usernameInput ? usernameInput.value.trim() : "";
    username = entered || activeProf.username || username || "Player";
    localStorage.setItem("eb_ek_username_v1", username);
    setupModal.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    choiceModal.classList.add("hidden");

    const totalPlayers = Math.min(15, Math.max(1 + activeParty.length, 1 + numBots));
    recipeTitleEl.textContent = `${selectedRecipe.name.toUpperCase()} (${totalPlayers} PLAYERS)`;
    if (realPlayersHudEl) {
      realPlayersHudEl.textContent =
        activeParty.length > 0
          ? `PARTY: ${totalPlayers} / 15 PLAYERS`
          : `1 REAL PLAYER (PRIVATE) • ${numBots} BOT${numBots > 1 ? "S" : ""}`;
    }
    logEl.innerHTML = "";
    chatMessagesEl.innerHTML = "";
    discard = [];
    direction = 1;
    currentIdx = 0;
    turnsLeft = 1;
    gameOver = false;
    busy = false;

    const botNames = ["Whiskers", "Mittens", "Shadow", "Biscuit", "Simba", "Cleo", "Oreo", "Ginger", "Mocha", "Luna", "Felix", "Nala", "Jasper", "Coco"];
    players = [
      { id: activeProf.id || "you", name: username, nickname: activeProf.nickname || username, isBot: false, isRemote: false, alive: true, hand: [], marked: [] },
    ];
    for (let i = 0; i < totalPlayers - 1; i++) {
      const member = activeParty[i];
      if (member) {
        players.push({ id: member.id, name: member.username, nickname: member.nickname, isBot: false, isRemote: true, alive: true, hand: [], marked: [] });
      } else {
        players.push({ id: `bot_${i}`, name: botNames[i % botNames.length], nickname: "Bot", isBot: true, isRemote: false, alive: true, hand: [], marked: [] });
      }
    }

    // Build initial non-kitten deck & auto-scale for up to 15 players in the same deck
    const basePool = [];
    const deckSource = selectedRecipe.isCustom ? customDeckCounts : selectedRecipe.cards;
    for (const [cardId, count] of Object.entries(deckSource)) {
      for (let i = 0; i < count; i++) basePool.push({ id: cardId, faceUp: false });
    }
    if (basePool.length === 0) basePool.push({ id: "skip", faceUp: false }, { id: "nope", faceUp: false });
    const pool = [...basePool];
    const minNeeded = players.length * 7 + 14;
    while (pool.length < minNeeded) {
      for (const c of basePool) pool.push({ ...c });
    }
    selectedIndices.clear();
    bannedCardIds.clear();
    plusPlusMult = 1;
    shuffle(pool);

    // Deal 7 cards + 1 Defuse (or Zombie Kitten in Zombie Kittens Edition) to each player
    for (const p of players) {
      p.hand.push({ id: selectedRecipe.startsWithZombie ? "zombie_kitten" : "defuse" });
      for (let i = 0; i < 7; i++) {
        if (pool.length > 0) p.hand.push(pool.pop());
      }
    }

    // Add remaining Defuses + Exploding Kittens + Imploding Kittens
    const extraDefuses = Math.max(1, 8 - players.length);
    for (let i = 0; i < Math.min(3, extraDefuses); i++) pool.push({ id: "defuse", faceUp: false });

    const ekCount = Math.max(1, players.length - 1 + (selectedRecipe.extraKittens || 0));
    for (let i = 0; i < ekCount; i++) pool.push({ id: "exploding_kitten", faceUp: false });

    const ikCount = selectedRecipe.implodingCount || 0;
    for (let i = 0; i < ikCount; i++) pool.push({ id: "imploding_kitten", faceUp: false });

    deck = shuffle(pool);
    log(`Game started with ${selectedRecipe.name}! ${ekCount} Exploding Kittens in deck.`, "#ffa657");
    botChat("start");
    renderTable();
  }

  function triggerHandSlap(fromBot, label = "NOPE!", color = "#ff7b72") {
    if (!slapHandEl) return;
    slapLabelEl.textContent = label;
    slapLabelEl.style.background = color;
    slapHandEl.classList.remove("slap-player", "slap-bot");
    void slapHandEl.offsetWidth;
    slapHandEl.classList.add(fromBot ? "slap-bot" : "slap-player");
  }

  function addChat(sender, text, color = "#e6edf3") {
    chatHistory.push({ sender, text, color });
    if (chatHistory.length > 40) chatHistory.shift();
    const row = document.createElement("div");
    row.innerHTML = `<strong style="color:${color};"></strong> <span></span>`;
    row.querySelector("strong").textContent = sender + ":";
    row.querySelector("span").textContent = text;
    chatMessagesEl.appendChild(row);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function botChat(eventType) {
    const aliveBots = players.slice(1).filter((b) => b.alive);
    if (aliveBots.length === 0) return;
    const bot = aliveBots[Math.floor(Math.random() * aliveBots.length)];
    const lines = {
      start: ["Good luck everyone! Try not to explode 😼", "I've got a Defuse... maybe 👀", "Let's see who blows up first!"],
      defuse: ["Whoa, that was close!!", "Nice Defuse, where did you hide it? 🤨", "Phew, glad it wasn't me!"],
      explode: ["BOOM!! Rest in pieces 💣", "One less cat at the table! 😹", "See ya!"],
      attack: ["Hey!! Why are you attacking?! 😾", "Double turns? Rude!", "Don't look at me!"],
      nope: ["NOPE!! Denied! 🚫", "Haha, nice try!", "Not today!"],
      reply: ["Meow! Watch your back 😼", "I'm totally innocent...", "Careful, the next card might explode!", "Haha good one!", "Let's play!"],
    };
    const pool = lines[eventType] || lines.reply;
    addChat(bot.name, pool[Math.floor(Math.random() * pool.length)], "#ffa657");
  }

  function showChoiceModal(title, sub, options) {
    return new Promise((resolve) => {
      choiceTitleEl.textContent = title;
      choiceSubEl.textContent = sub;
      choiceOptionsEl.innerHTML = "";
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = opt.primary ? "primary-btn" : "tele-btn";
        btn.style.textAlign = "left";
        btn.textContent = opt.label;
        btn.onclick = () => {
          choiceModal.classList.add("hidden");
          resolve(opt.value);
        };
        choiceOptionsEl.appendChild(btn);
      });
      choiceModal.classList.remove("hidden");
    });
  }

  function renderTable() {
    if (isRemoteClient) {
      if (!clientSnapshot) return;
      const snap = clientSnapshot;
      const myProf = getPlayerProfile();
      let myIdx = snap.players.findIndex((p) => p.id === roomCtx.myId);
      if (myIdx === -1 && myProf.username) {
        myIdx = snap.players.findIndex((p) => p.name === myProf.username);
      }
      const me = snap.players[myIdx] || snap.players[0];
      const cur = snap.players[snap.currentIdx] || snap.players[0];
      const isMyTurn = snap.currentIdx === myIdx && !snap.gameOver;

      recipeTitleEl.textContent = `${(snap.recipeName || "EXPLODING KITTENS").toUpperCase()} (${snap.players.length} PLAYERS)`;
      if (realPlayersHudEl) realPlayersHudEl.textContent = `PARTY: ${snap.players.length} / 15 REAL PLAYERS`;
      turnBadgeEl.textContent = snap.gameOver
        ? "GAME OVER"
        : isMyTurn
          ? `YOUR TURN (${snap.turnsLeft} DRAW${snap.turnsLeft > 1 ? "S" : ""})`
          : `${cur.name}'S TURN (${snap.turnsLeft} DRAW${snap.turnsLeft > 1 ? "S" : ""})`;
      turnBadgeEl.style.color = isMyTurn ? "#56d364" : "#ffa657";

      opponentsEl.innerHTML = "";
      snap.players.forEach((p, idx) => {
        if (idx === myIdx) return;
        const isCur = snap.currentIdx === idx && !snap.gameOver;
        const box = document.createElement("div");
        box.style.cssText = `background:rgba(255,255,255,0.05);border:2px solid ${!p.alive ? "#30363d" : isCur ? "#ffa657" : "rgba(255,255,255,0.14)"};border-radius:12px;padding:10px 14px;min-width:150px;opacity:${p.alive ? "1" : "0.45"};`;
        box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong style="color:${p.alive ? "#e6edf3" : "#ff7b72"};">${p.name} ${!p.alive ? "💀" : ""}</strong><span style="font-size:12px;color:#ffa657;">🃏 ${p.hand.length}</span></div><div style="font-size:10px;color:#79c0ff;">NickName: ${p.nickname || p.name}</div>`;
        opponentsEl.appendChild(box);
      });

      deckCountEl.textContent = `${snap.deckCount} left${snap.topFaceUp ? " (🌀 TOP!)" : ""}`;
      topDeckCountEl.textContent = `DECK: ${snap.deckCount} CARDS${snap.topFaceUp ? " (🌀 TOP!)" : ""}`;
      drawBtn.disabled = !isMyTurn;
      drawBtn.style.opacity = drawBtn.disabled ? "0.55" : "1";

      if (snap.discardTop && EK_CARDS[snap.discardTop]) {
        const topDisc = EK_CARDS[snap.discardTop];
        discardPileEl.innerHTML = `<span style="font-size:32px;">${topDisc.icon}</span><strong style="color:${topDisc.color};margin-top:6px;">${topDisc.name}</strong><span style="font-size:10px;margin-top:4px;">${snap.discardCount} in discard</span>`;
      }

      logEl.innerHTML = "";
      (snap.logs || []).forEach((l) => {
        const d = document.createElement("div");
        d.style.color = l.color;
        d.textContent = l.msg;
        logEl.appendChild(d);
      });
      chatMessagesEl.innerHTML = "";
      (snap.chats || []).forEach((c) => {
        const d = document.createElement("div");
        d.innerHTML = `<strong style="color:${c.color};"></strong> <span></span>`;
        d.querySelector("strong").textContent = c.sender + ":";
        d.querySelector("span").textContent = c.text;
        chatMessagesEl.appendChild(d);
      });

      handCountEl.textContent = String(me.hand.length);
      handEl.innerHTML = "";
      me.hand.forEach((c, idx) => {
        const def = EK_CARDS[c.id];
        const btn = document.createElement("button");
        btn.className = "ek-fan-card";
        btn.style.cssText = `min-width:118px;max-width:118px;height:158px;border-radius:12px;border:2px solid ${def.color};background:linear-gradient(160deg,rgba(26,32,44,0.98),rgba(13,17,23,0.98));box-shadow:0 8px 18px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.08);color:#e6edf3;padding:7px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;cursor:pointer;flex-shrink:0;text-align:center;`;
        btn.innerHTML = `
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:10px;opacity:0.9;">
            <span>${def.icon}</span>
            <span style="font-size:8px;font-weight:800;letter-spacing:0.5px;color:${def.color};">${def.isCat ? "CAT" : def.unNopable ? "NO-NOPE" : "ACTION"}</span>
          </div>
          <span style="font-size:30px;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.6));">${def.icon}</span>
          <strong style="font-size:11px;color:${def.color};line-height:1.15;">${def.name}</strong>
          <span style="font-size:9px;color:#9ca3af;line-height:1.2;">${def.desc.slice(0, 48)}${def.desc.length > 48 ? "..." : ""}</span>
        `;
        btn.onclick = () => {
          if (isMyTurn) sendRemoteAction({ kind: "play", playerId: roomCtx.myId, playerName: getPlayerProfile().username, cardIdx: idx });
        };
        handEl.appendChild(btn);
      });
      return;
    }

    const cur = players[currentIdx];
    const me = players[0];
    pushHostState();

    if (gameOver) {
      const winner = alivePlayers()[0];
      turnBadgeEl.textContent = winner ? `${winner.name} WINS!` : "GAME OVER";
      turnBadgeEl.style.color = winner && !winner.isBot ? "#56d364" : "#ff7b72";
    } else {
      turnBadgeEl.textContent = `${cur.name}'S TURN (${turnsLeft} DRAW${turnsLeft > 1 ? "S" : ""})`;
      turnBadgeEl.style.color = cur.isBot ? "#ffa657" : "#56d364";
    }

    // Opponents
    opponentsEl.innerHTML = "";
    players.slice(1).forEach((bot) => {
      const isCur = players[currentIdx] === bot && !gameOver;
      const box = document.createElement("div");
      const miniBacks = Array.from({ length: Math.min(5, bot.hand.length) }, (_, i) =>
        `<span style="display:inline-block;width:12px;height:17px;border-radius:3px;background:linear-gradient(135deg,#b91c1c,#111827);border:1px solid #f87171;margin-left:${i === 0 ? 0 : -5}px;box-shadow:0 1px 3px rgba(0,0,0,0.5);"></span>`
      ).join("");
      box.style.cssText = `background:linear-gradient(160deg,rgba(22,27,34,0.92),rgba(13,17,23,0.92));border:2px solid ${!bot.alive ? "#30363d" : isCur ? "#ffa657" : "rgba(255,255,255,0.14)"};box-shadow:${isCur ? "0 0 16px rgba(255,166,87,0.35)" : "0 4px 12px rgba(0,0,0,0.35)"};border-radius:12px;padding:10px 14px;min-width:160px;opacity:${bot.alive ? "1" : "0.45"};`;
      const markedNames = bot.marked.map((id) => EK_CARDS[id]?.name || id).join(", ");
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="color:${bot.alive ? "#e6edf3" : "#ff7b72"};">${bot.name} ${!bot.alive ? "💥" : isCur ? "▶" : ""}</strong>
          <span style="display:flex;align-items:center;gap:6px;font-size:12px;color:#ffa657;"><span>${miniBacks}</span><strong>${bot.hand.length}</strong></span>
        </div>
        <div style="font-size:10px;color:#79c0ff;">NickName: ${bot.nickname || bot.name}${bot.hipBatTurns > 0 ? ` • 🦇${bot.hipBatTurns}` : ""}</div>
        ${markedNames ? `<div style="font-size:10px;color:#f2cc60;margin-top:4px;">🏷️ Marked: ${markedNames}</div>` : ""}
      `;
      opponentsEl.appendChild(box);
    });

    // Deck & Top Imploding Kitten indicator
    const topCard = deck[deck.length - 1];
    const topFaceUp = topCard && topCard.id === "imploding_kitten" && topCard.faceUp;
    deckCountEl.textContent = `${deck.length} left${topFaceUp ? " (🌀 TOP!)" : ""}`;
    topDeckCountEl.textContent = `DECK: ${deck.length} CARDS${topFaceUp ? " (🌀 TOP!)" : ""}`;
    drawBtn.disabled = gameOver || currentIdx !== 0;
    drawBtn.style.opacity = drawBtn.disabled ? "0.55" : "1";

    if (discard.length > 0) {
      const topDisc = EK_CARDS[discard[discard.length - 1]];
      discardPileEl.style.borderColor = topDisc.color;
      discardPileEl.style.boxShadow = "3px 3px 0 rgba(255,255,255,0.08), 6px 6px 0 rgba(255,255,255,0.05), 0 10px 22px rgba(0,0,0,0.5)";
      discardPileEl.innerHTML = `<span style="font-size:34px;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.6));">${topDisc.icon}</span><strong style="color:${topDisc.color};margin-top:6px;font-size:12px;">${topDisc.name}</strong><span style="font-size:10px;margin-top:4px;color:#8b949e;">${discard.length} in discard</span>`;
    } else {
      discardPileEl.innerHTML = `<span>DISCARD PILE</span>`;
    }

    // Player hand (popped-up cards for pairing/tripling)
    handCountEl.textContent = String(me.hand.length);
    const hasStreaking = me.hand.some((c) => c.id === "streaking_kitten");
    streakingBadge.classList.toggle("hidden", !hasStreaking);

    // Clean stale indices
    for (const idx of [...selectedIndices]) {
      if (idx >= me.hand.length) selectedIndices.delete(idx);
    }
    if (playBarEl) {
      const showBar = selectedIndices.size > 0 && currentIdx === 0 && !gameOver;
      playBarEl.classList.toggle("hidden", !showBar);
      if (showBar) {
        const count = selectedIndices.size;
        playSelectedBtn.textContent =
          count === 1 ? "PLAY SELECTED (1)" : count === 2 ? "PLAY PAIR (PICK CARD!)" : "PLAY TRIPLE (NAME A CARD!)";
      }
    }

    handEl.innerHTML = "";
    const total = me.hand.length;
    const mid = (total - 1) / 2;
    me.hand.forEach((c, idx) => {
      const def = EK_CARDS[c.id];
      const offset = idx - mid;
      const angle = Math.max(-18, Math.min(18, offset * 3.2));
      const dropY = Math.abs(offset) * Math.abs(offset) * 1.1;
      const isSel = selectedIndices.has(idx);
      const btn = document.createElement("button");
      btn.className = "ek-fan-card" + (isSel ? " selected" : "");
      btn.style.cssText = `min-width:118px;max-width:118px;height:158px;border-radius:12px;border:2px solid ${def.color};background:linear-gradient(160deg,rgba(26,32,44,0.98),rgba(13,17,23,0.98));box-shadow:0 8px 18px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.08);color:#e6edf3;padding:7px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;cursor:pointer;flex-shrink:0;text-align:center;transform:rotate(${angle}deg) translateY(${dropY}px);z-index:${idx + 1};`;
      btn.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:10px;opacity:0.9;">
          <span>${def.icon}</span>
          <span style="font-size:8px;font-weight:800;letter-spacing:0.5px;color:${def.color};">${def.isCat ? "CAT" : def.unNopable ? "NO-NOPE" : "ACTION"}</span>
        </div>
        <span style="font-size:30px;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.6));">${def.icon}</span>
        <strong style="font-size:11px;color:${def.color};line-height:1.15;">${def.name}</strong>
        <span style="font-size:9px;color:#9ca3af;line-height:1.2;">${def.desc.slice(0, 48)}${def.desc.length > 48 ? "..." : ""}</span>
      `;
      btn.onclick = () => onPlayerCardClick(idx);
      handEl.appendChild(btn);
    });
  }

  function isNopeCard(id) {
    return id === "nope" || id === "unnopable_nope" || id === "infinite_nope";
  }

  async function checkNope(actor, actionName, unNopable = false) {
    if (unNopable) return false;
    // Chainable Nopes: you can Nope a Nope ("YUP!") back and forth!
    const me = players[0];
    let nopeCount = 0;
    let waitingOnPlayer = actor !== me;

    while (true) {
      if (waitingOnPlayer) {
        const myNopes = me.hand.filter((c) => isNopeCard(c.id));
        if (!me.alive || myNopes.length === 0) break;
        const promptTitle =
          nopeCount === 0
            ? `${actor.name} played ${actionName}!`
            : `A Bot NOPE'd it! (${nopeCount} Nope${nopeCount > 1 ? "s" : ""})`;
        const promptSub =
          nopeCount % 2 === 0
            ? "Play NOPE to cancel it?"
            : "Play NOPE on their NOPE to make it happen (YUP!)?";
        const choices = [];
        if (me.hand.some((c) => c.id === "unnopable_nope")) {
          choices.push({ label: "🛑 Unnopable Nope!", value: "unnopable_nope", primary: true });
        }
        if (me.hand.some((c) => c.id === "infinite_nope")) {
          choices.push({ label: "♾️ Infinite Nope (Free!)", value: "infinite_nope", primary: !choices.length });
        }
        if (me.hand.some((c) => c.id === "nope")) {
          choices.push({ label: nopeCount % 2 === 0 ? "🚫 Play NOPE!" : "🚫 NOPE THE NOPE (YUP!)", value: "nope", primary: !choices.length });
        }
        choices.push({ label: "Pass", value: null });
        const chosenNope = await showChoiceModal(promptTitle, promptSub, choices);
        if (!chosenNope) break;
        if (chosenNope !== "infinite_nope") {
          const nIdx = me.hand.findIndex((c) => c.id === chosenNope);
          me.hand.splice(nIdx, 1);
          discard.push(chosenNope);
        }
        nopeCount++;
        const label = chosenNope === "unnopable_nope"
          ? "UNNOPABLE NOPE!"
          : chosenNope === "infinite_nope"
          ? "INFINITE NOPE!"
          : nopeCount % 2 === 1 ? "NOPE!" : "YUP! (NOPE)";
        triggerHandSlap(false, label, "#ff7b72");
        sfx.hit();
        log(`YOU played ${label} (${nopeCount} in chain)!`, "#ff7b72");
        if (chosenNope === "unnopable_nope") break;
        waitingOnPlayer = false;
      } else {
        let botNoped = false;
        const chance = nopeCount === 0 ? 0.28 : 0.22;
        for (const bot of players.slice(1)) {
          if (!bot.alive || bot === actor && nopeCount === 0) continue;
          const nIdx = bot.hand.findIndex((c) => isNopeCard(c.id));
          if (nIdx !== -1 && Math.random() < chance) {
            const botCardId = bot.hand[nIdx].id;
            if (botCardId !== "infinite_nope") {
              bot.hand.splice(nIdx, 1);
              discard.push(botCardId);
            }
            nopeCount++;
            const label = botCardId === "unnopable_nope"
              ? `${bot.name.toUpperCase()} UNNOPABLE NOPE!`
              : botCardId === "infinite_nope"
              ? `${bot.name.toUpperCase()} INFINITE NOPE!`
              : nopeCount % 2 === 1 ? `${bot.name.toUpperCase()} NOPE!` : `${bot.name.toUpperCase()} YUP!`;
            triggerHandSlap(true, label, "#ff7b72");
            sfx.hit();
            log(`${bot.name} played ${EK_CARDS[botCardId].name}! (${nopeCount} in chain)`, "#ff7b72");
            botNoped = true;
            if (botCardId === "unnopable_nope") return nopeCount % 2 === 1;
            waitingOnPlayer = true;
            break;
          }
        }
        if (!botNoped) break;
      }
    }

    return nopeCount % 2 === 1;
  }

  function advanceTurn(endAllTurns = false) {
    if (alivePlayers().length <= 1) {
      gameOver = true;
      const winner = alivePlayers()[0];
      if (winner && !winner.isBot) incrementStat("ekWins", 1);
      log(`🏆 ${winner ? winner.name : "Nobody"} wins the game!`, "#56d364");
      sfx.levelUp();
      renderTable();
      return;
    }

    if (endAllTurns) turnsLeft = 0;
    else turnsLeft--;

    if (turnsLeft <= 0) {
      currentIdx = nextAliveIdx(currentIdx);
      turnsLeft = 1;
      plusPlusMult = 1;
      const curP = players[currentIdx];
      if (curP && curP.hipBatTurns > 0) {
        curP.hipBatTurns--;
        if (curP.hand.length > 0) {
          const drop = curP.hand.splice(Math.floor(Math.random() * curP.hand.length), 1)[0];
          discard.push(drop.id);
          log(`🦇 Hip-Bat forced ${curP.name} to discard 1 card! (${curP.hipBatTurns} rounds left)`, "#a371f7");
        }
      }
    }

    renderTable();
    if (!gameOver && players[currentIdx].isBot) {
      botTimer = setTimeout(runBotTurn, 850);
    }
  }

  async function handleDrawnCard(player, card) {
    if (card.id === "imploding_kitten") {
      if (!card.faceUp) {
        card.faceUp = true;
        const pos = Math.floor(Math.random() * (deck.length + 1));
        deck.splice(pos, 0, card);
        log(`${player.name} drew Imploding Kitten FACE-DOWN and put it back FACE-UP!`, "#d2a8ff");
        sfx.pickup();
        advanceTurn();
        return;
      } else {
        player.alive = false;
        discard.push("imploding_kitten");
        log(`🌀 ${player.name} drew a FACE-UP Imploding Kitten and IMPLODED! (Cannot Defuse)`, "#d2a8ff");
        sfx.kill();
        advanceTurn(true);
        return;
      }
    }

    if (card.id === "exploding_kitten" || card.id === "devilcat") {
      const hasStreaking = card.id === "exploding_kitten" && player.hand.some((c) => c.id === "streaking_kitten");
      const alreadyHoldingEK = player.hand.some((c) => c.id === "exploding_kitten");
      if (hasStreaking && !alreadyHoldingEK) {
        player.hand.push(card);
        log(`${player.name} drew a card.`);
        if (!player.isBot && !player.isRemote) {
          logPrivate("(Private) Your Streaking Kitten safely holds the Exploding Kitten!", "#f2cc60");
          sfx.pickup();
        }
        advanceTurn();
        return;
      }

      const dIdx = player.hand.findIndex((c) => c.id === "defuse" || c.id === "zombie_kitten" || c.id === "godcat" || c.id === "hackercat");
      if (dIdx !== -1) {
        const savedBy = player.hand.splice(dIdx, 1)[0];
        discard.push(savedBy.id);
        sfx.shieldDrink();
        let insertIdx = Math.floor(Math.random() * (deck.length + 1));
        if (!player.isBot && !player.isRemote) {
          insertIdx = await showChoiceModal(
            `${card.id === "devilcat" ? "😈 YOU DREW DEVILCAT!" : "💣 YOU DREW AN EXPLODING KITTEN!"}`,
            `Your ${EK_CARDS[savedBy.id].name} saved you! Choose where to hide it in the Draw Pile:`,
            [
              { label: "Top of Deck (Next card!)", value: deck.length, primary: true },
              { label: "2nd from Top", value: Math.max(0, deck.length - 1) },
              { label: "Middle of Deck", value: Math.floor(deck.length / 2) },
              { label: "Bottom of Deck", value: 0 },
              { label: "Random Position", value: Math.floor(Math.random() * (deck.length + 1)) },
            ]
          );
        }
        deck.splice(insertIdx, 0, card);
        log(`${EK_CARDS[savedBy.id].icon} ${player.name} used ${EK_CARDS[savedBy.id].name} to stop ${EK_CARDS[card.id].name}!`, "#56d364");
        if (savedBy.id === "zombie_kitten") {
          const dead = players.filter((p) => !p.alive && p !== player);
          if (dead.length > 0) {
            const revived = dead[0];
            revived.alive = true;
            log(`🧟 ${revived.name} was REVIVED by Zombie Kitten!`, "#56d364");
          }
        }
        if (Math.random() < 0.7) botChat("defuse");
        advanceTurn();
      } else {
        player.alive = false;
        discard.push(card.id);
        log(`💥 ${player.name} drew ${EK_CARDS[card.id].name} with NO Defuse and EXPLODED!`, "#ff7b72");
        botChat("explode");
        sfx.kill();
        advanceTurn(true);
      }
      return;
    }

    player.hand.push(card);
    // Shared log NEVER reveals what card a real player drew!
    log(`${player.name} drew a card.`);
    if (!player.isBot && !player.isRemote) {
      logPrivate(`(Private) You drew ${EK_CARDS[card.id].name}.`, "#79c0ff");
      sfx.pickup();
    }
    advanceTurn();
  }

  async function pickTarget(actor, prompt, includeSelf = false) {
    const candidates = includeSelf ? alivePlayers() : alivePlayers().filter((p) => p !== actor);
    if (candidates.length === 0) return null;
    if (actor.isBot || actor.isRemote) {
      const opps = candidates.filter((p) => p !== actor);
      const pool = opps.length > 0 ? opps : candidates;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return showChoiceModal(
      prompt,
      includeSelf ? "Select ANY player (including yourself):" : "Select an opponent:",
      candidates.map((o) => ({ label: `${o.name} (${o.hand.length} cards)`, value: o }))
    );
  }

  async function stealFromTargetHand(actor, target, count = 1, title = "PAIR STEAL: PICK A CARD!") {
    let stolenCount = 0;
    for (let k = 0; k < count && target.hand.length > 0; k++) {
      let pickIdx = Math.floor(Math.random() * target.hand.length);
      if (!actor.isBot && !actor.isRemote) {
        const remainingMarked = [...(target.marked || [])];
        const choices = target.hand.map((c, i) => {
          const mIdx = remainingMarked.indexOf(c.id);
          if (mIdx !== -1) {
            remainingMarked.splice(mIdx, 1);
            return { label: `🏷️ ${EK_CARDS[c.id].icon} ${EK_CARDS[c.id].name} (Marked!)`, value: i, primary: true };
          }
          return { label: `🂠 Card #${i + 1}`, value: i };
        });
        pickIdx = await showChoiceModal(
          title,
          `Choose a card to steal from ${target.name} (${k + 1}/${count}):`,
          choices
        );
      }
      const stolen = target.hand.splice(pickIdx, 1)[0];
      const mkIdx = (target.marked || []).indexOf(stolen.id);
      if (mkIdx !== -1) target.marked.splice(mkIdx, 1);
      actor.hand.push(stolen);
      stolenCount++;
    }
    return stolenCount;
  }

  async function playCard(actor, cardIdx) {
    const card = actor.hand[cardIdx];
    const def = EK_CARDS[card.id];
    if (!def) return;

    if (bannedCardIds.has(card.id) && card.id !== "harry_catter") {
      if (!actor.isBot) log(`🧙‍♂️ Voldecat cursed ${def.name}! Play Harry Catter to lift the curse!`, "#a371f7");
      return "banned";
    }
    if (card.id === "exploding_kitten" || card.id === "devilcat" || card.id === "defuse" || card.id === "streaking_kitten" || card.id === "nope" || card.id === "unnopable_nope" || card.id === "infinite_nope") {
      if (!actor.isBot) log(`${def.name} cannot be played as a normal turn action.`, "#8b949e");
      return;
    }

    // Cat Card 2-of-a-kind check
    if (def.isCat) {
      const partnerIdx = actor.hand.findIndex(
        (c, i) => i !== cardIdx && (c.id === card.id || c.id === "feral_cat" || card.id === "feral_cat")
      );
      if (partnerIdx === -1) {
        if (!actor.isBot) log(`Need 2 matching Cat cards (or a Feral Cat) to steal!`, "#f2cc60");
        return;
      }
      const partner = actor.hand[partnerIdx];
      // Remove higher index first
      const hi = Math.max(cardIdx, partnerIdx);
      const lo = Math.min(cardIdx, partnerIdx);
      actor.hand.splice(hi, 1);
      actor.hand.splice(lo, 1);
      discard.push(card.id, partner.id);

      if (await checkNope(actor, `${def.name} Combo`)) {
        plusPlusMult = 1;
        renderTable();
        return;
      }
      const mult = plusPlusMult;
      plusPlusMult = 1;
      const target = await pickTarget(actor, `Cat Combo! Steal ${mult} card${mult > 1 ? "s" : ""}`);
      if (target && target.hand.length > 0) {
        const got = await stealFromTargetHand(actor, target, mult, "CAT COMBO: PICK CARD TO STEAL!");
        log(`🐱 ${actor.name} played a Cat Combo and stole ${got} card${got > 1 ? "s" : ""} from ${target.name}!`, "#f2cc60");
        sfx.pickup();
      }
      renderTable();
      return;
    }

    actor.hand.splice(cardIdx, 1);
    discard.push(card.id);
    triggerHandSlap(actor.isBot, def.name.toUpperCase(), def.color);

    if (await checkNope(actor, def.name, Boolean(def.unNopable))) {
      plusPlusMult = 1;
      renderTable();
      return "noped";
    }

    const mult = card.id === "plus_plus" ? 1 : plusPlusMult;
    if (card.id !== "plus_plus") plusPlusMult = 1;

    if (card.id === "skip") {
      log(`⏭️ ${actor.name} played Skip.`, "#58a6ff");
      advanceTurn();
    } else if (card.id === "super_skip") {
      log(`⏩ ${actor.name} played Super Skip!`, "#79c0ff");
      advanceTurn(true);
    } else if (card.id === "reverse") {
      direction *= -1;
      log(`🔄 ${actor.name} reversed turn direction!`, "#56d364");
      advanceTurn();
    } else if (card.id === "attack") {
      const extra = turnsLeft > 1 ? turnsLeft : 0;
      turnsLeft = 0;
      currentIdx = nextAliveIdx(currentIdx);
      turnsLeft = 2 * mult + extra;
      log(`⚔️ ${actor.name} attacked ${players[currentIdx].name} (${turnsLeft} turns)!`, "#ffa657");
      renderTable();
      if (players[currentIdx].isBot) botTimer = setTimeout(runBotTurn, 850);
    } else if (card.id === "targeted_attack") {
      const target = await pickTarget(actor, `Targeted Attack (${2 * mult}x)`, true);
      if (target) {
        const extra = turnsLeft > 1 ? turnsLeft : 0;
        currentIdx = players.indexOf(target);
        turnsLeft = 2 * mult + extra;
        log(`🎯 ${actor.name} Targeted Attacked ${target.name} (${turnsLeft} turns)!`, "#ff7b72");
        renderTable();
        if (players[currentIdx].isBot) botTimer = setTimeout(runBotTurn, 850);
      }
    } else if (card.id === "personal_attack") {
      turnsLeft += 2 * mult;
      log(`💥 ${actor.name} played Personal Attack (+${2 * mult} turns)!`, "#d2a8ff");
      renderTable();
    } else if (card.id === "shuffle") {
      shuffle(deck);
      log(`🔀 ${actor.name} shuffled the Draw Pile.`, "#79c0ff");
      renderTable();
    } else if (card.id === "see_future_3" || card.id === "see_future_5") {
      const n = (card.id === "see_future_5" ? 5 : 3) * mult;
      log(`🔮 ${actor.name} peeked at the top ${n} cards.`, "#d2a8ff");
      if (!actor.isBot && !actor.isRemote) {
        const top = deck.slice(-n).reverse().map((c, i) => `${i + 1}. ${EK_CARDS[c.id].icon} ${EK_CARDS[c.id].name}`).join("  |  ");
        await showChoiceModal(`SEE THE FUTURE (${n}x)`, top || "Deck empty", [{ label: "Got it", value: true, primary: true }]);
      }
      renderTable();
    } else if (card.id === "alter_future_3" || card.id === "alter_future_now" || card.id === "share_future") {
      log(`✨ ${actor.name} altered the top 3 cards!`, "#a371f7");
      if (!actor.isBot && !actor.isRemote && deck.length > 0) {
        const count = Math.min(3, deck.length);
        const topSlice = deck.splice(deck.length - count, count).reverse(); // [top, 2nd, 3rd]
        const rotated = await showChoiceModal(
          def.name.toUpperCase(),
          `Current top order: ${topSlice.map((c, i) => `${i + 1}:${EK_CARDS[c.id].name}`).join(" → ")}`,
          [
            { label: "Keep Current Order", value: topSlice, primary: true },
            { label: "Reverse Top Order", value: [...topSlice].reverse() },
            { label: "Move Top Card to 3rd", value: topSlice.length > 1 ? [...topSlice.slice(1), topSlice[0]] : topSlice },
          ]
        );
        deck.push(...rotated.reverse());
      } else if (actor.isBot && deck.length >= 2) {
        // Bot puts Exploding Kitten deeper if on top
        const top = deck[deck.length - 1];
        if (top.id === "exploding_kitten") {
          deck.pop();
          deck.splice(Math.max(0, deck.length - 2), 0, top);
        }
      }
      renderTable();
    } else if (card.id === "draw_bottom") {
      log(`⬇️ ${actor.name} drew from the bottom!`, "#58a6ff");
      if (deck.length > 0) {
        const bottomCard = deck.shift();
        await handleDrawnCard(actor, bottomCard);
      } else {
        advanceTurn();
      }
    } else if (card.id === "bury") {
      log(`🪦 ${actor.name} buried the top card.`, "#8b949e");
      if (deck.length > 0) {
        const topCard = deck.pop();
        let pos = Math.floor(Math.random() * (deck.length + 1));
        if (!actor.isBot && !actor.isRemote) {
          pos = await showChoiceModal(
            `BURY: ${EK_CARDS[topCard.id].icon} ${EK_CARDS[topCard.id].name}`,
            "Choose where to bury this card:",
            [
              { label: "Middle of Deck", value: Math.floor(deck.length / 2), primary: true },
              { label: "Bottom of Deck", value: 0 },
              { label: "Keep on Top", value: deck.length },
            ]
          );
        }
        deck.splice(pos, 0, topCard);
      }
      renderTable();
    } else if (card.id === "catomic_bomb") {
      const eks = deck.filter((c) => c.id === "exploding_kitten");
      deck = deck.filter((c) => c.id !== "exploding_kitten");
      shuffle(deck);
      deck.push(...eks);
      log(`☢️ ${actor.name} played CATOMIC BOMB! All ${eks.length} Exploding Kittens moved to TOP!`, "#ff7b72");
      sfx.kill();
      advanceTurn(true);
    } else if (card.id === "armageddon") {
      for (const opp of alivePlayers()) {
        if (opp !== actor && opp.hand.length > 0) {
          const dropIdx = Math.floor(Math.random() * opp.hand.length);
          const dropped = opp.hand.splice(dropIdx, 1)[0];
          discard.push(dropped.id);
        }
      }
      const ekIdx = deck.findIndex((c) => c.id === "exploding_kitten");
      if (ekIdx !== -1) {
        const [ek] = deck.splice(ekIdx, 1);
        const nearTop = Math.max(0, deck.length - Math.floor(Math.random() * 4));
        deck.splice(nearTop, 0, ek);
      }
      log(`☄️ ${actor.name} unleashed ARMAGEDDON! Opponents discarded a card & an Exploding Kitten moved near the top!`, "#ff7b72");
      sfx.kill();
      advanceTurn(true);
    } else if (card.id === "godcat") {
      const target = await pickTarget(actor, "Godcat: Choose an opponent to steal 1 card from");
      if (target && target.hand.length > 0) {
        const stolen = target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0];
        actor.hand.push(stolen);
      }
      log(`😇 ${actor.name} played GODCAT! Stole a card & skipped drawing!`, "#f2cc60");
      sfx.victory();
      advanceTurn();
    } else if (card.id === "raising_heck") {
      if (deck.length > 0) {
        const topCard = deck.pop();
        deck.splice(Math.floor(Math.random() * Math.max(1, deck.length)), 0, topCard);
      }
      log(`🔥 ${actor.name} played RAISING HECK! Buried the top card & ended turn.`, "#ffa657");
      advanceTurn();
    } else if (card.id === "zombie_kitten") {
      const dead = players.filter((p) => !p.alive);
      if (dead.length > 0) {
        const revived = dead[0];
        revived.alive = true;
        log(`🧟 ${actor.name} played ZOMBIE KITTEN and REVIVED ${revived.name}!`, "#56d364");
      } else {
        const target = await pickTarget(actor, "Zombie Kitten: Steal 1 card from an opponent");
        if (target && target.hand.length > 0) {
          actor.hand.push(target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0]);
        }
        log(`🧟 ${actor.name} played ZOMBIE KITTEN!`, "#56d364");
      }
      renderTable();
    } else if (card.id === "dig_deeper") {
      if (deck.length > 0) {
        const topCard = deck.pop();
        let keep = true;
        if (!actor.isBot) {
          keep = await showChoiceModal(
            `🪏 DIG DEEPER: Top card is ${EK_CARDS[topCard.id].icon} ${EK_CARDS[topCard.id].name}`,
            "Keep it, or bury it and draw the next card?",
            [
              { label: "Keep this card", value: true, primary: true },
              { label: "Bury it & Draw Next", value: false },
            ]
          );
        } else if (topCard.id === "exploding_kitten" || topCard.id === "devilcat") {
          keep = false;
        }
        if (keep) {
          await handleDrawnCard(actor, topCard);
        } else {
          deck.splice(Math.floor(deck.length / 2), 0, topCard);
          log(`🪏 ${actor.name} dug deeper past the top card!`, "#79c0ff");
          if (deck.length > 0) await handleDrawnCard(actor, deck.pop());
          else advanceTurn();
        }
      } else {
        advanceTurn();
      }
    } else if (card.id === "feed_the_dead") {
      const dead = players.filter((p) => !p.alive);
      const receiver = dead.length > 0 ? dead[0] : actor;
      for (const opp of alivePlayers()) {
        if (opp !== actor && opp.hand.length > 0) {
          receiver.hand.push(opp.hand.splice(Math.floor(Math.random() * opp.hand.length), 1)[0]);
        }
      }
      log(`🍖 ${actor.name} played FEED THE DEAD! Opponents gave 1 card to ${receiver.name}.`, "#ffa657");
      renderTable();
    } else if (card.id === "clairvoyance") {
      if (!actor.isBot) {
        const ekPositions = [];
        for (let i = deck.length - 1; i >= 0; i--) {
          if (deck[i].id === "exploding_kitten" || deck[i].id === "devilcat") {
            ekPositions.push(`#${deck.length - i} from top`);
          }
        }
        logPrivate(
          `🔮 Clairvoyance: Kittens at ${ekPositions.length > 0 ? ekPositions.join(", ") : "None in deck!"}`,
          "#d2a8ff"
        );
      }
      log(`🔮 ${actor.name} used Clairvoyance to sense Exploding Kittens!`, "#d2a8ff");
      renderTable();
    } else if (card.id === "favor") {
      const target = await pickTarget(actor, "Favor: Choose who gives you a card");
      if (target && target.hand.length > 0) {
        let giftIdx = Math.floor(Math.random() * target.hand.length);
        if (!target.isBot && !target.isRemote) {
          giftIdx = await showChoiceModal(
            `🙏 ${actor.name.toUpperCase()} PLAYED FAVOR ON YOU!`,
            "Choose which card from your hand to give them:",
            target.hand.map((c, i) => ({
              label: `${EK_CARDS[c.id].icon} ${EK_CARDS[c.id].name}`,
              value: i,
            }))
          );
        }
        const gift = target.hand.splice(giftIdx, 1)[0];
        actor.hand.push(gift);
        log(`🙏 ${target.name} gave ${actor.name} a card (Favor).`, "#f2cc60");
        sfx.pickup();
      }
      renderTable();
    } else if (card.id === "mark") {
      const target = await pickTarget(actor, "Mark: Reveal 1 card in opponent's hand");
      if (target && target.hand.length > 0) {
        const pick = target.hand[Math.floor(Math.random() * target.hand.length)];
        target.marked.push(pick.id);
        log(`🏷️ ${actor.name} marked ${target.name}'s ${EK_CARDS[pick.id].name}!`, "#f2cc60");
      }
      renderTable();
    } else if (card.id === "barking_kitten") {
      const target = await pickTarget(actor, "Barking Kitten! Target discards half their hand");
      if (target && target.hand.length > 0) {
        const dropCount = Math.floor(target.hand.length / 2);
        for (let i = 0; i < dropCount; i++) {
          const d = target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0];
          discard.push(d.id);
        }
        log(`🐶 ${actor.name} played Barking Kitten on ${target.name} (${dropCount} cards discarded)!`, "#ffa657");
      }
      renderTable();
    } else if (card.id === "plus_plus") {
      plusPlusMult *= 2;
      log(`➕ ${actor.name} played PLUS PLUS! Next card effect is ${plusPlusMult}x this turn!`, "#58a6ff");
      renderTable();
    } else if (card.id === "voldecat") {
      const bannable = Object.values(EK_CARDS).filter((d) => d.id !== "harry_catter" && d.id !== "exploding_kitten" && d.id !== "imploding_kitten" && d.id !== "devilcat");
      let banId = bannable[Math.floor(Math.random() * bannable.length)].id;
      if (!actor.isBot && !actor.isRemote) {
        banId = await showChoiceModal(
          "🧙‍♂️ VOLDECAT: CURSE A CARD!",
          "Choose a card type — nobody can use it until Harry Catter stops it! (Can't Nope)",
          bannable.map((d) => ({ label: `${d.icon} ${d.name}`, value: d.id }))
        );
      }
      bannedCardIds.add(banId);
      log(`🧙‍♂️ ${actor.name} played VOLDECAT! ${EK_CARDS[banId].name} is CURSED & unusable!`, "#a371f7");
      sfx.kill();
      renderTable();
    } else if (card.id === "harry_catter") {
      const count = bannedCardIds.size;
      bannedCardIds.clear();
      log(`⚡ ${actor.name} played HARRY CATTER! (${count} Voldecat curse${count === 1 ? "" : "s"} lifted!)`, "#f2cc60");
      sfx.levelUp();
      renderTable();
    } else if (card.id === "please") {
      const pickable = Object.values(EK_CARDS).filter((d) => d.id !== "exploding_kitten" && d.id !== "imploding_kitten" && d.id !== "devilcat");
      for (let k = 0; k < mult; k++) {
        let chosenId = "defuse";
        if (!actor.isBot && !actor.isRemote) {
          chosenId = await showChoiceModal(
            `🥹 PLEASE: CHOOSE CARD ${k + 1}/${mult}!`,
            "Pick ANY card you want to add straight to your hand! (Can't Nope)",
            pickable.map((d) => ({ label: `${d.icon} ${d.name}`, value: d.id }))
          );
        } else {
          const botPicks = ["defuse", "infinite_nope", "attack", "skip", "hackercat"];
          chosenId = botPicks[Math.floor(Math.random() * botPicks.length)];
        }
        actor.hand.push({ id: chosenId, faceUp: false });
      }
      log(`🥹 ${actor.name} played PLEASE and received ${mult} chosen card${mult > 1 ? "s" : ""}!`, "#79c0ff");
      sfx.levelUp();
      renderTable();
    } else if (card.id === "hackercat") {
      const target = await pickTarget(actor, `Hackercat: Steal ${mult} card${mult > 1 ? "s" : ""} & plant Devilcat in top 4!`);
      if (target && target.hand.length > 0) {
        await stealFromTargetHand(actor, target, mult, "💻 HACKERCAT: PICK CARD TO STEAL!");
      }
      for (let k = 0; k < mult; k++) {
        const topPos = Math.max(0, deck.length - Math.floor(Math.random() * 4));
        deck.splice(topPos, 0, { id: "devilcat", faceUp: false });
      }
      log(`💻 ${actor.name} played HACKERCAT! Stole ${mult} card${mult > 1 ? "s" : ""} & hacked ${mult} Devilcat into top 4!`, "#39c5cf");
      sfx.levelUp();
      advanceTurn();
    } else if (card.id === "cat_lover") {
      let totalStolen = 0;
      for (const opp of alivePlayers()) {
        if (opp === actor) continue;
        for (let i = opp.hand.length - 1; i >= 0; i--) {
          if (EK_CARDS[opp.hand[i].id]?.isCat) {
            actor.hand.push(opp.hand.splice(i, 1)[0]);
            totalStolen++;
          }
        }
      }
      log(`😻 ${actor.name} played CAT LOVER and stole ${totalStolen} Cat card${totalStolen === 1 ? "" : "s"}!`, "#ff7eb3");
      sfx.pickup();
      renderTable();
    } else if (card.id === "robin_hood") {
      const pool = [];
      const alive = alivePlayers();
      for (const p of alive) {
        while (p.hand.length > 0) pool.push(p.hand.pop());
      }
      shuffle(pool);
      let idx = 0;
      const startAt = alive.indexOf(actor);
      while (pool.length > 0) {
        alive[(startAt + idx) % alive.length].hand.push(pool.pop());
        idx++;
      }
      log(`🏹 ${actor.name} played ROBIN HOOD! All hands collected & redistributed!`, "#56d364");
      sfx.pickup();
      renderTable();
    } else if (card.id === "twins") {
      let pairsGiven = 0;
      for (const opp of alivePlayers()) {
        if (opp === actor) continue;
        const counts = {};
        for (const c of opp.hand) counts[c.id] = (counts[c.id] || 0) + 1;
        for (const [cid, cnt] of Object.entries(counts)) {
          const pairCards = Math.floor(cnt / 2) * 2;
          let left = pairCards;
          for (let i = opp.hand.length - 1; i >= 0 && left > 0; i--) {
            if (opp.hand[i].id === cid) {
              actor.hand.push(opp.hand.splice(i, 1)[0]);
              left--;
              pairsGiven++;
            }
          }
        }
      }
      log(`👯 ${actor.name} played THE TWINS! Opponents handed over ${pairsGiven} paired card${pairsGiven === 1 ? "" : "s"}!`, "#ffa657");
      sfx.pickup();
      renderTable();
    } else if (card.id === "battle_hamster") {
      const target = await pickTarget(actor, "Battle Hamster: Target discards down to 1 card!");
      if (target) {
        while (target.hand.length > 1) {
          const d = target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0];
          discard.push(d.id);
        }
        log(`🐹 ${actor.name} unleashed BATTLE HAMSTER on ${target.name} (down to 1 card)!`, "#ff7b72");
        sfx.hit();
      }
      renderTable();
    } else if (card.id === "hip_cat") {
      const target = await pickTarget(actor, "Hip-Cat: Play Rock-Paper-Scissors!");
      if (target) {
        const takeFromDiscard = async (picker, count, modalTitle) => {
          const taken = [];
          for (let i = 0; i < count; i++) {
            const validIndices = [];
            for (let dIdx = 0; dIdx < discard.length; dIdx++) {
              const cid = discard[dIdx];
              if (cid !== "exploding_kitten" && cid !== "imploding_kitten" && cid !== "devilcat") {
                validIndices.push(dIdx);
              }
            }
            if (validIndices.length === 0) break;
            let chosenDiscardIdx = validIndices[Math.floor(Math.random() * validIndices.length)];
            if (!picker.isBot && !picker.isRemote) {
              const seenIds = new Set();
              const choices = [];
              for (const dIdx of validIndices) {
                const cid = discard[dIdx];
                if (seenIds.has(cid)) continue;
                seenIds.add(cid);
                const defCard = EK_CARDS[cid];
                if (defCard) choices.push({ label: `${defCard.icon} ${defCard.name}`, value: dIdx });
              }
              if (choices.length > 0) {
                chosenDiscardIdx = await showChoiceModal(
                  modalTitle,
                  `Pick card ${i + 1}/${count} from the Discard Pile:`,
                  choices
                );
              }
            }
            const [pickedId] = discard.splice(chosenDiscardIdx, 1);
            if (pickedId) {
              picker.hand.push({ id: pickedId, faceUp: false });
              taken.push(EK_CARDS[pickedId]?.name || pickedId);
            }
          }
          return taken;
        };

        const rps = ["Rock", "Paper", "Scissors"];
        let myPick = rps[Math.floor(Math.random() * 3)];
        if (!actor.isBot && !actor.isRemote) {
          myPick = await showChoiceModal(
            `🕶️ HIP-CAT RPS vs ${target.name}!`,
            "Tie: both choose 1 from discard. Win/Lose: winner chooses 2!",
            rps.map((v) => ({ label: v, value: v, primary: v === "Rock" }))
          );
        }
        const oppPick = rps[Math.floor(Math.random() * 3)];
        const takeCount = 2 * mult;
        if (myPick === oppPick) {
          await takeFromDiscard(actor, mult, `🕶️ HIP-CAT TIE! (${actor.name})`);
          await takeFromDiscard(target, mult, `🕶️ HIP-CAT TIE! (${target.name})`);
          log(`🕶️ Hip-Cat TIE (${myPick} vs ${oppPick})! Both took ${mult} from discard!`, "#39c5cf");
        } else {
          const actorWon =
            (myPick === "Rock" && oppPick === "Scissors") ||
            (myPick === "Paper" && oppPick === "Rock") ||
            (myPick === "Scissors" && oppPick === "Paper");
          const winner = actorWon ? actor : target;
          const got = await takeFromDiscard(winner, takeCount, `🕶️ HIP-CAT WINNER: ${winner.name.toUpperCase()}!`);
          log(`🕶️ Hip-Cat: ${myPick} vs ${oppPick} — ${winner.name} won & took ${got.length} from discard!`, "#39c5cf");
        }
      }
      renderTable();
    } else if (card.id === "hip_bat") {
      const target = await pickTarget(actor, `Hip-Bat: Discard 1 card/turn for ${3 * mult} rounds!`);
      if (target) {
        target.hipBatTurns = (target.hipBatTurns || 0) + 3 * mult;
        log(`🦇 ${actor.name} attached HIP-BAT to ${target.name} (${target.hipBatTurns} rounds)!`, "#a371f7");
        sfx.hit();
      }
      renderTable();
    } else if (card.id === "amateur_archeology") {
      const validIds = [...new Set(discard.filter((id) => id !== "exploding_kitten" && id !== "imploding_kitten" && id !== "devilcat"))];
      if (validIds.length > 0) {
        let pickId = validIds[Math.floor(Math.random() * validIds.length)];
        if (!actor.isBot && !actor.isRemote) {
          pickId = await showChoiceModal(
            "🏺 AMATEUR ARCHEOLOGY",
            "Choose any card from the discard pile to shuffle into the Draw Pile:",
            validIds.map((id) => ({ label: `${EK_CARDS[id].icon} ${EK_CARDS[id].name}`, value: id }))
          );
        }
        const dIdx = discard.lastIndexOf(pickId);
        if (dIdx !== -1) discard.splice(dIdx, 1);
        deck.splice(Math.floor(Math.random() * (deck.length + 1)), 0, { id: pickId, faceUp: false });
        log(`🏺 ${actor.name} excavated ${EK_CARDS[pickId].name} and shuffled it into the deck!`, "#e9c46a");
        sfx.pickup();
      } else {
        log(`🏺 ${actor.name} played Amateur Archeology, but the discard pile had no valid cards.`, "#8b949e");
      }
      renderTable();
    } else if (card.id === "creepy_peeky") {
      const target = await pickTarget(actor, "Creepy Peeky: Secretly peek at an opponent's hand!");
      if (target && !actor.isBot && !actor.isRemote) {
        const handText = target.hand.map((c) => `${EK_CARDS[c.id].icon} ${EK_CARDS[c.id].name}`).join("  |  ") || "Empty hand";
        const topDeck = deck.length > 0 ? `${EK_CARDS[deck[deck.length - 1].id].icon} ${EK_CARDS[deck[deck.length - 1].id].name}` : "Empty";
        await showChoiceModal(
          `👀 CREEPY PEEKY: ${target.name.toUpperCase()}'S HAND`,
          `Hand: ${handText}\n\nTop of Deck: ${topDeck}`,
          [{ label: "Sneaky!", value: true, primary: true }]
        );
      }
      log(`👀 ${actor.name} used Creepy Peeky to spy on ${target ? target.name : "an opponent"}!`, "#d2a8ff");
      renderTable();
    }
  }

  function cardsMatchCombo(cards) {
    const nonFeral = cards.filter((c) => c.id !== "feral_cat");
    if (nonFeral.length === 0) return true; // all Feral Cats
    const baseId = nonFeral[0].id;
    // Feral Cat can pair with any Cat card; otherwise all cards must share the exact same id
    const allSameId = nonFeral.every((c) => c.id === baseId);
    if (!allSameId) return false;
    if (cards.some((c) => c.id === "feral_cat")) {
      return Boolean(EK_CARDS[baseId]?.isCat);
    }
    return true;
  }

  async function onPlayerCardClick(idx) {
    if (gameOver || busy || currentIdx !== 0) return;
    if (selectedIndices.has(idx)) {
      selectedIndices.delete(idx);
    } else if (selectedIndices.size < 3) {
      selectedIndices.add(idx);
    }
    renderTable();
  }

  async function onPlaySelectedClick() {
    if (gameOver || busy || currentIdx !== 0 || selectedIndices.size === 0) return;
    const me = players[0];
    const indices = [...selectedIndices].sort((a, b) => b - a);
    const chosen = indices.map((i) => me.hand[i]).filter(Boolean);
    if (chosen.length === 0) return;

    if (chosen.length === 1) {
      selectedIndices.clear();
      busy = true;
      try {
        await playCard(me, indices[0]);
      } finally {
        busy = false;
        renderTable();
      }
      return;
    }

    if (!cardsMatchCombo(chosen)) {
      log("Selected cards must match (or pair Cat cards with Feral Cat)!", "#f2cc60");
      return;
    }

    selectedIndices.clear();
    busy = true;
    try {
      for (const i of indices) {
        const removed = me.hand.splice(i, 1)[0];
        discard.push(removed.id);
      }
      const comboName = chosen.length === 2 ? "2-of-a-Kind Pair" : "3-of-a-Kind Triple";
      triggerHandSlap(false, chosen.length === 2 ? "PAIR STEAL!" : "TRIPLE STEAL!", "#f2cc60");

      if (await checkNope(me, comboName)) {
        plusPlusMult = 1;
        return;
      }

      const mult = plusPlusMult;
      plusPlusMult = 1;
      const target = await pickTarget(me, `${comboName}: Choose an opponent`);
      if (!target) return;

      if (chosen.length === 2) {
        if (target.hand.length > 0) {
          const got = await stealFromTargetHand(me, target, mult, "PAIR STEAL: PICK A CARD!");
          log(`🐱 ${me.name} played a Pair and stole ${got} card${got > 1 ? "s" : ""} from ${target.name}!`, "#f2cc60");
          sfx.pickup();
        } else {
          log(`${target.name} has no cards to steal!`, "#8b949e");
        }
      } else {
        // 3-of-a-kind: Name any card in the whole deck to steal (wasted if they don't have it)!
        const nameChoices = Object.values(EK_CARDS)
          .filter((d) => d.id !== "exploding_kitten" && d.id !== "imploding_kitten" && d.id !== "devilcat")
          .map((d) => ({ label: `${d.icon} ${d.name}`, value: d.id }));
        for (let k = 0; k < mult; k++) {
          const wantedId = await showChoiceModal(
            `TRIPLE COMBO: NAME A CARD! (${k + 1}/${mult})`,
            `Ask ${target.name} for ANY card in the whole deck (if they don't have it, it's wasted!):`,
            nameChoices
          );
          const foundIdx = target.hand.findIndex((c) => c.id === wantedId);
          if (foundIdx !== -1) {
            const stolen = target.hand.splice(foundIdx, 1)[0];
            me.hand.push(stolen);
            log(`🌟 ${me.name} TRIPLED ${target.name} and stole ${EK_CARDS[wantedId].name}!`, "#56d364");
            sfx.levelUp();
          } else {
            log(`💨 ${target.name} didn't have ${EK_CARDS[wantedId].name} — Triple wasted!`, "#8b949e");
          }
        }
      }
    } finally {
      busy = false;
      renderTable();
    }
  }

  async function onDrawClick() {
    if (isRemoteClient) {
      if (clientSnapshot && !clientSnapshot.gameOver) {
        sendRemoteAction({ kind: "draw", playerId: roomCtx.myId, playerName: getPlayerProfile().username });
      }
      return;
    }
    if (gameOver || currentIdx !== 0) return;
    if (busy && !choiceModal.classList.contains("hidden")) return;
    if (deck.length === 0) {
      log("Deck is empty! Match ended in a draw.", "#f2cc60");
      gameOver = true;
      renderTable();
      return;
    }
    busy = true;
    try {
      const card = deck.pop();
      await handleDrawnCard(players[0], card);
    } finally {
      busy = false;
      renderTable();
    }
  }

  async function runBotTurn() {
    if (gameOver) return;
    const bot = players[currentIdx];
    if (!bot || !bot.isBot || !bot.alive) return;
    busy = true;
    try {
      const playableIdx = bot.hand.findIndex((c) =>
        !bannedCardIds.has(c.id) &&
        ["see_future_3", "skip", "attack", "targeted_attack", "favor", "shuffle", "reverse", "draw_bottom", "cat_lover", "twins", "battle_hamster", "harry_catter", "voldecat", "please", "creepy_peeky"].includes(c.id)
      );
      if (playableIdx !== -1 && Math.random() < 0.55) {
        const playedId = bot.hand[playableIdx].id;
        const playResult = await playCard(bot, playableIdx);
        if (playResult === "noped") {
          if (Math.random() < 0.7) botChat("nope");
        } else {
          if (["attack", "targeted_attack"].includes(playedId) && Math.random() < 0.6) botChat("attack");
          // If card was NOT Noped and ended the turn (or switched players), stop here
          const turnEndedCards = ["skip", "super_skip", "reverse", "attack", "targeted_attack", "draw_bottom", "catomic_bomb", "hackercat"];
          if (turnEndedCards.includes(playedId) || gameOver || players[currentIdx] !== bot) {
            return;
          }
        }
      }

      if (deck.length > 0 && !gameOver && players[currentIdx] === bot) {
        const card = deck.pop();
        await handleDrawnCard(bot, card);
      } else if (deck.length === 0) {
        gameOver = true;
      }
    } finally {
      busy = false;
      renderTable();
    }
  }

  function sendPlayerChat() {
    const text = chatInputEl.value.trim();
    if (!text) return;
    chatInputEl.value = "";
    if (isRemoteClient) {
      sendRemoteAction({ kind: "chat", sender: username, text });
      return;
    }
    addChat(username, text, "#56d364");
    pushHostState();
    if (players.slice(1).some((p) => p.isBot && p.alive)) {
      setTimeout(() => botChat("reply"), 450);
    }
  }

  function cleanup() {
    if (botTimer) clearTimeout(botTimer);
    if (syncInterval) clearInterval(syncInterval);
    setupModal.classList.add("hidden");
    gameScreen.classList.add("hidden");
    choiceModal.classList.add("hidden");
  }

  drawBtn.onclick = onDrawClick;
  if (playSelectedBtn) playSelectedBtn.onclick = onPlaySelectedClick;
  if (clearSelectedBtn) {
    clearSelectedBtn.onclick = () => {
      selectedIndices.clear();
      renderTable();
    };
  }
  chatSendBtn.onclick = sendPlayerChat;
  chatInputEl.onkeydown = (e) => {
    if (e.key === "Enter") sendPlayerChat();
  };
  startMatchBtn.onclick = startMatch;
  newGameBtn.onclick = () => {
    if (botTimer) clearTimeout(botTimer);
    gameScreen.classList.add("hidden");
    renderSetup();
    setupModal.classList.remove("hidden");
  };
  cancelBtn.onclick = () => {
    cleanup();
    onBackToMenu();
  };
  exitBtn.onclick = () => {
    cleanup();
    onBackToMenu();
  };

  if (roomChannel) {
    roomChannel.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || !roomCtx || msg.roomId !== roomCtx.roomId) return;
      if (msg.type === "state" && isRemoteClient) {
        clientSnapshot = msg.state;
        renderTable();
      } else if (msg.type === "action" && roomCtx.isHost) {
        processRemoteAction(msg.action);
      }
    };
  }

  if (roomCtx) {
    syncInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}${roomCtx.isHost ? "&consume=1" : ""}`);
        if (!res.ok) return;
        const data = await res.json();
        if (isRemoteClient && data.room && data.room.state) {
          clientSnapshot = data.room.state;
          const gm = document.getElementById("guest-party-modal");
          if (gm) gm.classList.add("hidden");
          const ss = document.getElementById("start-screen");
          if (ss) ss.classList.add("hidden");
          setupModal.classList.add("hidden");
          gameScreen.classList.remove("hidden");
          renderTable();
        } else if (roomCtx.isHost && data.room && data.room.actions) {
          for (const act of data.room.actions) {
            await processRemoteAction(act);
          }
        }
      } catch {
        // ignore
      }
    }, 600);
  }

  if (isRemoteClient) {
    const gm = document.getElementById("guest-party-modal");
    if (gm) gm.classList.add("hidden");
    setupModal.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    turnBadgeEl.textContent = "WAITING FOR HOST TO DEAL...";
  } else {
    renderSetup();
    setupModal.classList.remove("hidden");
  }
  return cleanup;
}
