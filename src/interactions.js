"use strict";

const ACTIONS = {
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
    "laughing with",
    true,
    "laugh"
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
  ]
};

function resolveAction(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!Object.hasOwn(ACTIONS, key)) return null;
  const [phrase, targetRequired, gif] = ACTIONS[key];
  return { key, phrase, targetRequired, gif };
}

function makeResult(action, actorId, targetId) {
  const sentence = targetId
    ? `<@${actorId}> is ${action.phrase} <@${targetId}>!`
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

module.exports = { ACTIONS, resolveAction, makeResult };
