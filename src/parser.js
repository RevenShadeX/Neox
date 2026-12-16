"use strict";
const { registry } = require("./commands");
const { ACTIONS } = require("./interactions");
function parseArguments(value) {
  return typeof value === "string"
    ? value.trim().split(/\s+/).filter(Boolean)
    : [];
}
function parsePrefix(content, prefix = "n", aliases = registry) {
  if (
    typeof content !== "string" ||
    typeof prefix !== "string" ||
    !prefix.length
  )
    return null;
  const source = content.trimStart();
  if (source.slice(0, prefix.length).toLowerCase() !== prefix.toLowerCase())
    return null;
  const tokens = parseArguments(source.slice(prefix.length));
  // Exact alias tokens are required even when attached. "nice" is not "n i".
  // The trie remembers the deepest complete alias, e.g. "coin flip" before "coin".
  const petInteraction = tokens[0]?.toLowerCase() === "pet" &&
    (tokens[1]?.match(/^<@!?\d{17,20}>$/) || tokens[1]?.match(/^\d{17,20}$/));
  const match = aliases.match(tokens);
  if (!match) return null;
  const interaction = match.command === "interact" || !!petInteraction;
  const explicitInteract = interaction && tokens[0]?.toLowerCase() === "interact";
  const directAction = interaction && Object.hasOwn(ACTIONS, tokens[0]?.toLowerCase());
  return {
    command: petInteraction ? "interact" : match.command,
    args: petInteraction
      ? tokens.slice(0, 2).concat(tokens.slice(2))
      : tokens.slice(interaction ? (explicitInteract ? 1 : directAction ? 0 : match.consumed) : match.consumed),
  };
}
module.exports = { parsePrefix, parseArguments };
