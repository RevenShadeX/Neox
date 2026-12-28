"use strict";

const commands = {
  ownersmoney: { usage: "[default amount|approve server-id [amount]|set server-id amount|pause server-id|resume server-id|history [server-id]]", description: "Bot-owner-only monthly server giveaway funding controls" },
  giveawayfund: { description: "Server owner or Administrator: view the restricted monthly giveaway fund" },
  giveaway: { usage: "[total-coins duration [winners]|cancel giveaway-id]", description: "Server owner or Administrator: start a random giveaway using the restricted fund" },
  disable: { description: "Disable Neox commands in this channel (channel managers)" },
  enable: { description: "Enable Neox commands in this channel (channel managers)" },
  ping: { description: "Check bot response time and Discord Gateway latency" },
  rules: { description: "Read Neox game rules and currency policy" },
  agree: { description: "Accept the game rules to start playing" },
  decline: { description: "Decline game rules and keep gameplay locked" },
  duel: {
    usage: "@user amount|random amount|accept|decline|cancel",
    description: "Challenge a server member to a fair dice duel",
  },
  help: { usage: "[command|category]", description: "Browse commands, aliases and usage examples" },
  cash: {
    aliases: ["balance", "bal", "wallet"],
    description: "Wallet and bank",
  },
  deposit: {
    aliases: ["dep"],
    usage: "amount|all",
    description: "Move Neo Coins into your bank",
  },
  withdraw: {
    aliases: ["with"],
    usage: "amount|all",
    description: "Withdraw banked coins",
  },
  pay: {
    usage: "@user amount",
    description: "Send Neo Coins to another player with confirmation",
  },
  weekly: { description: "Claim randomized weekly supplies that scale with global level" },
  work: { description: "Work for companion supplies" },
  treasury: {
    usage: "[fund amount]",
    description: "View the legacy treasury; not required for gambling",
  },
  roleshop: { aliases: ["rs", "rolesh"], description: "Open this server role shop" },
  roleshopadmin: {
    aliases: ["rsa"],
    description: "Manage server role shop (Manage Server and Manage Roles)",
  },
  rolepurchases: {
    aliases: ["rp"],
    description: "Your recent role purchase and recovery statuses",
  },
  refunds: { aliases: ["rf"], description: "Claim role-purchase refunds held for wallet space" },
  daily: { aliases: ["d"], description: "Claim random Neo Coins and Daily Caches, scaled by global level" },
  history: { usage: "[page]", description: "Recent wallet transactions" },
  economy: { description: "Global economy totals" },
  leaderboard: {
    aliases: ["lb", "top"],
    usage: "[wealth|hunt|battle|xp] [page]",
    description: "Global player rankings",
  },
  hunt: {
    aliases: ["h"],
    description: "Hunt monsters and earn Neo Coins and XP",
  },
  zoo: {
    aliases: ["monsters"],
    usage: "[page]",
    description: "Your monster collection",
  },
  animals: {
    aliases: ["bestiary"],
    usage: "[page|monster-id]",
    description: "Monster catalogue and probabilities",
  },
  sacrifice: { aliases: ["sc", "nsc"], usage: "monster-id|all|rarity [quantity]", description: "Sacrifice duplicate monsters for Rift Essence" },
  repair: { usage: "gear-id|all", description: "Restore damaged equipment using Neo Coins" },
  infuse: { usage: "armor-gear-id [essence]", description: "Use Rift Essence to increase armor defense (max +200)" },
  sellanimals: {
    aliases: ["release", "sellmonsters", "sm", "sa"],
    usage: "monster-id|all|rarity [quantity]",
    description: "Release monsters without coin rewards; bulk keeps one of each",
  },
  huntstats: { description: "Hunting progression" },
  collection: {
    usage: "[claim]",
    description: "Discover species and claim milestones",
  },
  inventory: {
    aliases: ["inv", "i"],
    usage: "[page]",
    description: "Items and equipment",
  },
  gems: { description: "Gem inventory and active bonuses" },
  activate: { usage: "gem-id", description: "Activate one gem per category" },
  craft: {
    usage: "gem-id|equipment-id",
    description: "Craft gems or equipment",
  },
  upgrade: {
    usage: "gem-id|gear-id",
    description: "Combine gems or level equipment",
  },
  enhance: { usage: "gear-id", description: "Enhance equipment with gems" },
  equipment: { aliases: ["eq"], description: "Equipped stats" },
  armors: { aliases: ["armor", "armour", "armours", "ar", "ac"], description: "See every armor and which ones you own" },
  weapons: { aliases: ["wp", "weps", "weapon", "w", "wc"], description: "See all weapons and which ones you own" },
  equip: { usage: "gear-id", description: "Equip owned gear" },
  unequip: { usage: "weapon|armor|accessory", description: "Remove equipment" },
  compare: { usage: "gear-id gear-id", description: "Compare two owned items" },
  shop: {
    aliases: ["sh"],
    usage: "[page]",
    description: "Browse boxes, gems and equipment",
  },
  buy: { usage: "item-id [quantity]", description: "Purchase items" },
  sell: { aliases: ["s"], usage: "gear-id|weapons [rarity]|armors [rarity]|monster-id|all|rarity [quantity]", description: "Bulk dispose of all or one rarity of unequipped weapons or armor, or release monsters; no coin payout" },
  boxes: { description: "Box inventory" },
  open: {
    usage: "box-id|all [quantity|all]",
    description: "Open up to 50 boxes",
  },
  boxinfo: { usage: "box-id", description: "Published reward probabilities" },
  pet: {
    usage: "[monster-id|rename name]",
    description: "Bond with, inspect or rename your monster companion; use n pet @user to pet a member",
  },
  feed: { usage: "[quantity]", description: "Train your companion with food" },
  battle: {
    usage: "[@user]",
    description: "Fight an expedition or a ranked rival",
  },
  trade: {
    usage: "@user gear-id price",
    description: "Offer equipment for Neo Coins (10 minutes)",
  },
  trades: { description: "Your incoming and outgoing offers" },
  accept: { usage: "trade-id", description: "Accept an equipment offer" },
  cancel: { usage: "trade-id", description: "Cancel your outgoing offer" },
  cf: {
    aliases: ["coinflip", "coin flip", "flip"],
    usage: "[amount|all|half h|t|heads|tails]",
    description: "50/50 coin flip; 2× total payout",
  },
  slots: { usage: "amount", description: "Spin three reels" },
  dice: {
    aliases: ["highlow"],
    usage: "amount|all|half high|low",
    description: "Guess a six-sided dice roll: high 4–6 or low 1–3",
  },
  prefix: {
    usage: "new-prefix",
    description: "Set server prefix (Manage Server)",
  },
  profile: {
    usage: "[@user]",
    description: "Global profile card and progression",
  },
  level: { usage: "[@user]", description: "Global level and XP card" },
  rank: { usage: "[@user]", description: "Global rank and level profile card" },
  levels: {
    aliases: ["leveltop", "xptop"],
    usage: "[page]",
    description: "Global XP leaderboard",
  },
  levelannouncements: {
    usage: "on|off",
    description: "Toggle public level-up announcements (Manage Server)",
  },
  levelrewards: {
    description: "Collect pending level rewards when your wallet has room",
  },
  quest: {
    aliases: ["quests"],
    usage: "[claim hunt|cf|battle|all]",
    description: "Daily gameplay quests and rewards",
  },
  boss: { description: "Challenge the Sovereign of the Rift" },
  event: { description: "Current global hunting event" },
  marry: { usage: "@user|accept|decline", description: "Propose, accept or decline a relationship" },
  divorce: { description: "End your current Neox relationship" },
  relationship: { usage: "[@user]", description: "Check relationship status" },
  guild: { usage: "create <name>|join <id>|leave|info|top|donate <amount>|raid start|attack|status", description: "Create and join player guilds" },
  confess: { description: "Submit an anonymous confession privately or browse recent confessions" },
  suggest: { usage: "add <idea>|list|vote id up|down", description: "Submit and vote on server suggestions" },
  poll: { usage: "create question | option 1 | option 2|vote id number|results id", description: "Create polls and vote" },
  birthday: { usage: "set MM-DD|list", description: "Save your birthday and see today's birthdays" },
  kudos: { aliases: ["kud"], usage: "@user", description: "Give one member reputation once per day" },
  karma: { usage: "[@user]", description: "Check reputation score" },
  customize: { usage: "title <text>|color #hex|reset", description: "Customize your profile title and accent color" },
  achievements: { usage: "[@user]", description: "View unlocked and locked achievements" },
  auction: { usage: "create gear-id starting-bid hours|bid id amount|browse|cancel id", description: "Auction equipment for Neo Coins" },
  business: { aliases: ["biz"], usage: "list|buy <type>|upgrade <type>|collect|info", description: "Own and upgrade businesses that earn passive income from the shared treasury" },
  career: { aliases: ["job"], usage: "list|choose <job>|change <job>|shift|info", description: "Choose a career, work shifts and earn career XP" },
  interact: {
    aliases: ["meow","pray","curse","sleep","eat","drink","cook","wake","study","read","write","clean","shower","swim","walk","exercise","travel","sing","dance","draw","bake","relax","nap","slap","hug","kiss","cuddle","pat","poke","tickle","punch","kick","bonk","bite","yeet","highfive","fistbump","handhold","wave","wink","smile","blush","cry","laugh","sigh","stretch","shiver","tremble","grin","smirk","cringe","breathe","ponder","dancewith","comfort","cheer","support","greet","thank","apologize","tease","annoy","scare","roast","glomp","nuzzle","flirt","propose","forgive","play","run","pout","sob","sulk","hide","panic","giggle","gasp","scream","shy","faint","hungry","confused","angry","happy","excited","facepalm","stare","glare","shrug","beg","plead","runaway","meditate","dream","daydream","yawn","cling","snuggle","squeeze","kisscheek","headpat","boop","adore","praise","welcome","miss","promise","protect","carry","danceparty"],
    usage: "action [@user]",
    description: "Anime-style solo activities and friendly interactions (meow, slap, hug, sleep, eat, dance and many more)",
  },
};
// Explicit shortcuts keep parsing predictable; the shared registry rejects collisions.
const shortcuts = {
  ownersmoney: "om", giveawayfund: "gf", giveaway: "gw",
  disable: "dis", enable: "ena", ping: "p", rules: "r", agree: "ag", decline: "dec", duel: "dl", help: "he",
  cash: "c", deposit: "dep", withdraw: "wd", pay: "py", weekly: "wk", work: "wo",
  treasury: "trsy", roleshop: "rs", roleshopadmin: "rsa", rolepurchases: "rp",
  refunds: "rf", daily: "d", history: "hi", economy: "eco", leaderboard: "lb",
  hunt: "h", zoo: "z", animals: "an", sacrifice: "sc", repair: "rep", infuse: "inf",
  sellanimals: "sa", huntstats: "hs", collection: "col", inventory: "i", gems: "g",
  activate: "act", craft: "cr", upgrade: "up", enhance: "en", equipment: "eq",
  armors: "ar", weapons: "w", equip: "e", unequip: "uneq", compare: "cmp", shop: "sh",
  buy: "b", sell: "s", boxes: "bx", open: "o", boxinfo: "bi", pet: "pt", feed: "fd",
  battle: "bt", trade: "tr", trades: "tls", accept: "acc", cancel: "can", cf: "f",
  slots: "sl", dice: "di", prefix: "px", profile: "pr", level: "lvl", rank: "rk",
  levels: "ls", levelannouncements: "la", levelrewards: "lr", quest: "q", boss: "bs", event: "ev", interact: "ix", marry: "mry", divorce: "dv", relationship: "rel", guild: "gl", confess: "cfess", suggest: "sug", poll: "pl", birthday: "bd", kudos: "kud", business: "biz", career: "job", karma: "kr", customize: "cust", achievements: "ach", auction: "auc",
};
for (const [name, shortcut] of Object.entries(shortcuts)) {
  commands[name].aliases = [...new Set([...(commands[name].aliases || []), shortcut])];
}
const argumentCounts = {
  ownersmoney: [0, 3], giveawayfund: [0, 0], giveaway: [0, 5],
  disable: [0, 0],
  enable: [0, 0],
  ping: [0, 0],
  rules: [0, 0],
  agree: [0, 0],
  decline: [0, 0],
  duel: [1, 2],
  help: [0, 1],
  cash: [0, 0],
  deposit: [1, 1],
  withdraw: [1, 1],
  daily: [0, 0],
  pay: [2, 2],
  weekly: [0, 0],
  work: [0, 0],
  treasury: [0, 2],
  roleshop: [0, 0],
  roleshopadmin: [0, 0],
  rolepurchases: [0, 0],
  refunds: [0, 0],
  history: [0, 1],
  economy: [0, 0],
  leaderboard: [0, 2],
  hunt: [0, 0],
  zoo: [0, 1],
  animals: [0, 1],
  sacrifice: [1, 2],
  repair: [1, 1],
  infuse: [1, 2],
  sellanimals: [1, 2],
  huntstats: [0, 0],
  collection: [0, 1],
  inventory: [0, 1],
  gems: [0, 0],
  activate: [1, 1],
  craft: [1, 1],
  upgrade: [1, 1],
  enhance: [1, 1],
  equipment: [0, 0],
  weapons: [0, 0],
  armors: [0, 0],
  equip: [1, 1],
  unequip: [1, 1],
  compare: [2, 2],
  shop: [0, 1],
  buy: [1, 2],
  sell: [1, 2],
  boxes: [0, 0],
  open: [1, 2],
  boxinfo: [1, 1],
  pet: [0, 2],
  feed: [0, 1],
  battle: [0, 1],
  trade: [3, 3],
  trades: [0, 0],
  accept: [1, 1],
  cancel: [1, 1],
  cf: [0, 2],
  slots: [1, 1],
  dice: [2, 2],
  prefix: [1, 1],
  event: [0, 0],
  profile: [0, 1],
  level: [0, 1],
  rank: [0, 1],
  levels: [0, 1],
  levelannouncements: [1, 1],
  levelrewards: [0, 0],
  quest: [0, 2],
  boss: [0, 0],
  interact: [1, 2],
  marry: [1, 2], divorce: [0, 0], relationship: [0, 1], guild: [1, 10],
  confess: [0, 20], suggest: [0, 20], poll: [1, 30], birthday: [0, 2],
  kudos: [1, 1], karma: [0, 1], customize: [1, 10], achievements: [0, 1], auction: [0, 4], business: [0, 2], career: [0, 2],
};
// One registry feeds the parser, help, slash definitions, and game dispatch.
// Collisions are configuration errors; never silently replace a handler.
function normalizeAlias(value) {
  return typeof value === "string"
    ? value.trim().toLowerCase().replace(/\s+/g, " ")
    : "";
}
function buildAliasRegistry(definitions) {
  const lookup = new Map();
  const root = { children: new Map() };
  for (const [command, definition] of Object.entries(definitions)) {
    for (const raw of [command, ...(definition.aliases || [])]) {
      const name = normalizeAlias(raw);
      if (!/^[a-z][a-z0-9]*( [a-z][a-z0-9]*)*$/.test(name))
        throw new Error(`Invalid command alias: ${raw}`);
      if (lookup.has(name)) throw new Error(`Command alias collision: ${name}`);
      lookup.set(name, command);
      let node = root;
      for (const word of name.split(" ")) {
        if (!node.children.has(word))
          node.children.set(word, { children: new Map() });
        node = node.children.get(word);
      }
      node.command = command;
    }
  }
  return {
    lookup,
    resolve: (name) => lookup.get(normalizeAlias(name)),
    match(tokens) {
      let node = root,
        match = null;
      for (let i = 0; i < tokens.length; i++) {
        node = node.children.get(tokens[i].toLowerCase());
        if (!node) break;
        if (node.command) match = { command: node.command, consumed: i + 1 };
      }
      return match;
    },
  };
}
const registry = buildAliasRegistry(commands);
const alias = registry.lookup; // Compatibility for existing integrations.
function normalizeArguments(command, args) {
  // Prefix strings are user configuration, not case-insensitive game keywords.
  if (["prefix", "confess", "suggest", "poll", "customize", "guild"].includes(command)) return [...args];
  const normalized = args.map((arg) => arg.toLowerCase());
  if (
    ["open", "boxinfo", "buy"].includes(command) &&
    normalized[0] === "monster"
  )
    normalized[0] = "animal";
  if (command === "help" && normalized.length) return [normalized.join(" ")];
  return normalized;
}
module.exports = {
  commands,
  shortcuts,
  argumentCounts,
  registry,
  alias,
  buildAliasRegistry,
  normalizeAlias,
  normalizeArguments,
};
