"use strict";
const ACTIONS = {
  "sleep": [
    "sleeping",
    false,
    "waifu"
  ],
  "eat": [
    "eating",
    false,
    "nom"
  ],
  "drink": [
    "drinking",
    false,
    "nom"
  ],
  "cook": [
    "cooking",
    false,
    "waifu"
  ],
  "wake": [
    "waking up",
    false,
    "happy"
  ],
  "study": [
    "studying",
    false,
    "waifu"
  ],
  "read": [
    "reading",
    false,
    "waifu"
  ],
  "write": [
    "writing",
    false,
    "waifu"
  ],
  "clean": [
    "cleaning",
    false,
    "waifu"
  ],
  "shower": [
    "taking a shower",
    false,
    "waifu"
  ],
  "swim": [
    "swimming",
    false,
    "waifu"
  ],
  "walk": [
    "going for a walk",
    false,
    "waifu"
  ],
  "exercise": [
    "exercising",
    false,
    "waifu"
  ],
  "play": [
    "playing",
    false,
    "happy"
  ],
  "run": [
    "running",
    false,
    "waifu"
  ],
  "travel": [
    "travelling",
    false,
    "waifu"
  ],
  "sing": [
    "singing",
    false,
    "waifu"
  ],
  "dance": [
    "dancing",
    false,
    "dance"
  ],
  "draw": [
    "drawing",
    false,
    "waifu"
  ],
  "bake": [
    "baking",
    false,
    "waifu"
  ],
  "relax": [
    "relaxing",
    false,
    "waifu"
  ],
  "nap": [
    "taking a nap",
    false,
    "waifu"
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
    "waifu"
  ],
  "punch": [
    "punching",
    true,
    "waifu"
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
    "highfive"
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
    "laughing with",
    true,
    "happy"
  ],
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
    "hug"
  ],
  "greet": [
    "greeting",
    true,
    "wave"
  ],
  "thank": [
    "thanking",
    true,
    "happy"
  ],
  "apologize": [
    "apologizing to",
    true,
    "hug"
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
    "waifu"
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
    "blush"
  ],
  "propose": [
    "proposing to",
    true,
    "blush"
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
  ]
};
function resolveAction(value) {
  const key = String(value || "").trim().toLowerCase();
  return Object.hasOwn(ACTIONS, key) ? { key, phrase: ACTIONS[key][0], targetRequired: ACTIONS[key][1], gif: ACTIONS[key][2] } : null;
}
function makeResult(action, actorId, targetId) {
  const sentence = targetId ? `<@${actorId}> is ${action.phrase} <@${targetId}>!` : `<@${actorId}> is ${action.phrase}!`;
  return { completed: false, content: sentence, presentation: { kind: "interaction", action: action.key, gif: action.gif, actorId, targetId: targetId || null, sentence } };
}
module.exports = { ACTIONS, resolveAction, makeResult };
