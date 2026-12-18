"use strict";

const ACTIONS = {
  "meow": ["meowing", false, "nya"],
  "pray": ["praying", false, "think"],
  "curse": ["cursing", false, "angry"],
  "pet": ["petting", true, "pat"],
  "sleep": [
    "sleeping",
    false,
    "sleep"
  ],
  "eat": [
    "eating",
    false,
    "nom"
  ],
  "drink": [
    "drinking",
    false,
    "sip"
  ],
  "cook": [
    "cooking",
    false,
    "think"
  ],
  "wake": [
    "waking up",
    false,
    "yawn"
  ],
  "study": [
    "studying",
    false,
    "think"
  ],
  "read": [
    "reading",
    false,
    "think"
  ],
  "write": [
    "writing",
    false,
    "think"
  ],
  "clean": [
    "cleaning",
    false,
    "think"
  ],
  "shower": [
    "taking a shower",
    false,
    "yawn"
  ],
  "swim": [
    "swimming",
    false,
    "sip"
  ],
  "walk": [
    "going for a walk",
    false,
    "run"
  ],
  "exercise": [
    "exercising",
    false,
    "run"
  ],
  "play": [
    "playing",
    false,
    "happy"
  ],
  "run": [
    "running",
    false,
    "run"
  ],
  "travel": [
    "travelling",
    false,
    "run"
  ],
  "sing": [
    "singing",
    false,
    "happy"
  ],
  "dance": [
    "dancing",
    false,
    "dance"
  ],
  "draw": [
    "drawing",
    false,
    "think"
  ],
  "bake": [
    "baking",
    false,
    "nom"
  ],
  "relax": [
    "relaxing",
    false,
    "yawn"
  ],
  "nap": [
    "taking a nap",
    false,
    "sleep"
  ],
  "slap": [
    "slapping",
    true,
    "slap"
  ],
  "hug": [
    "hugging",
    true,
    "hug"
  ],
  "kiss": [
    "kissing",
    true,
    "kiss"
  ],
  "cuddle": [
    "cuddling",
    true,
    "cuddle"
  ],
  "pat": [
    "patting",
    true,
    "pat"
  ],
  "poke": [
    "poking",
    true,
    "poke"
  ],
  "tickle": [
    "tickling",
    true,
    "tickle"
  ],
  "punch": [
    "punching",
    true,
    "punch"
  ],
  "kick": [
    "kicking",
    true,
    "kick"
  ],
  "bonk": [
    "bonking",
    true,
    "bonk"
  ],
  "bite": [
    "biting",
    true,
    "bite"
  ],
  "yeet": [
    "yeeting",
    true,
    "yeet"
  ],
  "highfive": [
    "giving a high five to",
    true,
    "highfive"
  ],
  "fistbump": [
    "fist-bumping",
    true,
    "handshake"
  ],
  "handhold": [
    "holding hands with",
    true,
    "handhold"
  ],
  "wave": [
    "waving at",
    true,
    "wave"
  ],
  "wink": [
    "winking at",
    true,
    "wink"
  ],
  "smile": [
    "smiling at",
    true,
    "smile"
  ],
  "blush": [
    "blushing at",
    true,
    "blush"
  ],
  "cry": [
    "crying with",
    true,
    "cry"
  ],
  "laugh": [
    "laughing",
    false,
    "laugh"
  ],
  "sigh": ["sighing", false, "yawn"],
  "stretch": ["stretching", false, "yawn"],
  "shiver": ["shivering", false, "shocked"],
  "tremble": ["trembling", false, "shocked"],
  "grin": ["grinning", false, "smile"],
  "smirk": ["smirking", false, "smug"],
  "cringe": ["cringing", false, "blush"],
  "breathe": ["taking a deep breath", false, "relax"],
  "ponder": ["pondering", false, "think"],

  "dancewith": [
    "dancing with",
    true,
    "dance"
  ],
  "comfort": [
    "comforting",
    true,
    "hug"
  ],
  "cheer": [
    "cheering for",
    true,
    "happy"
  ],
  "support": [
    "supporting",
    true,
    "thumbsup"
  ],
  "greet": [
    "greeting",
    true,
    "wave"
  ],
  "thank": [
    "thanking",
    true,
    "thumbsup"
  ],
  "apologize": [
    "apologizing to",
    true,
    "nod"
  ],
  "tease": [
    "teasing",
    true,
    "smug"
  ],
  "annoy": [
    "annoying",
    true,
    "poke"
  ],
  "scare": [
    "scaring",
    true,
    "shocked"
  ],
  "roast": [
    "roasting",
    true,
    "smug"
  ],
  "glomp": [
    "glomping",
    true,
    "cuddle"
  ],
  "nuzzle": [
    "nuzzling",
    true,
    "cuddle"
  ],
  "flirt": [
    "flirting with",
    true,
    "blowkiss"
  ],
  "propose": [
    "proposing to",
    true,
    "blowkiss"
  ],
  "marry": [
    "marrying",
    true,
    "happy"
  ],
  "forgive": [
    "forgiving",
    true,
    "hug"
  ],
  "pout": ["pouting",false,"smug"],
  "sob": ["sobbing",false,"cry"],
  "sulk": ["sulking",false,"cry"],
  "hide": ["hiding",false,"sleep"],
  "panic": ["panicking",false,"shocked"],
  "giggle": ["giggling",false,"laugh"],
  "gasp": ["gasping",false,"shocked"],
  "scream": ["screaming",false,"cry"],
  "shy": ["being shy",false,"blush"],
  "faint": ["fainting",false,"sleep"],
  "hungry": ["feeling hungry",false,"nom"],
  "confused": ["looking confused",false,"think"],
  "angry": ["getting angry",false,"smug"],
  "happy": ["feeling happy",false,"happy"],
  "excited": ["getting excited",false,"dance"],
  "facepalm": ["facepalming",false,"smug"],
  "stare": ["staring",false,"think"],
  "glare": ["glaring",false,"smug"],
  "shrug": ["shrugging",false,"think"],
  "beg": ["begging",false,"blush"],
  "plead": ["pleading",false,"cry"],
  "runaway": ["running away",false,"run"],
  "meditate": ["meditating",false,"think"],
  "dream": ["dreaming",false,"sleep"],
  "daydream": ["daydreaming",false,"think"],
  "yawn": ["yawning",false,"yawn"],
  "cling": ["clinging to",true,"cuddle"],
  "snuggle": ["snuggling with",true,"cuddle"],
  "squeeze": ["squeezing",true,"hug"],
  "kisscheek": ["kissing on the cheek",true,"kiss"],
  "headpat": ["giving a headpat to",true,"pat"],
  "boop": ["booping",true,"poke"],
  "adore": ["adoring",true,"blush"],
  "praise": ["praising",true,"happy"],
  "welcome": ["welcoming",true,"wave"],
  "miss": ["missing",true,"cry"],
  "promise": ["making a promise to",true,"handhold"],
  "protect": ["protecting",true,"hug"],
  "carry": ["carrying",true,"happy"],
  "feed": ["feeding",true,"nom"],
  "danceparty": ["having a dance party with",true,"dance"],
};

function resolveAction(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!Object.hasOwn(ACTIONS, key)) return null;
  const [phrase, targetRequired, gif] = ACTIONS[key];
  return { key, phrase, targetRequired, gif };
}

function requiresMemberValidation(action, args) {
  return !!(args[1] && (action?.targetRequired || ["pray", "curse"].includes(action?.key)));
}

function makeResult(action, actorId, targetId) {
  const sentence = targetId
    ? `<@${actorId}> is ${action.key === "pray" ? "praying for" : action.phrase} <@${targetId}>!`
    : `<@${actorId}> is ${action.phrase}!`;
  return {
    completed: false,
    content: sentence,
    presentation: {
      kind: "interaction",
      action: action.key,
      gif: action.gif,
      actorId,
      targetId: targetId || null,
      sentence,
    },
  };
}

module.exports = { ACTIONS, resolveAction, requiresMemberValidation, makeResult };
