"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { open } = require("../src/database");
const { Game, GameError } = require("../src/game");
const { parsePrefix } = require("../src/parser");
const { ACTIONS, resolveAction, requiresMemberValidation } = require("../src/interactions");
const { registry } = require("../src/commands");
const { definitions } = require("../src/discord");

const ACTOR = "100000000000000001";
const TARGET = "100000000000000002";
const GUILD = "100000000000000010";
const CHANNEL = "100000000000000011";

function fixture() {
  const store = open(":memory:");
  let now = 1800000000000;
  const game = new Game(store, { clock: () => now });
  const ctx = {
    userId: ACTOR,
    guildId: GUILD,
    channelId: CHANNEL,
    requestId: "900000000000000001",
  };
  return {
    store, game, ctx,
    tick(ms = 1000) { now += ms; },
    close() { store.close(); },
  };
}

test("every interaction alias parses as a normal command with its action argument", () => {
  for (const [action, [, targetRequired]] of Object.entries(ACTIONS)) {
    const target = targetRequired ? " <@100000000000000002>" : "";
    if (["feed", "marry", "pet"].includes(action)) {
      assert.deepEqual(parsePrefix(`n interact ${action}${target}`), {
        command: "interact",
        args: [action, ...(targetRequired ? ["<@100000000000000002>"] : [])],
      });
      continue;
    }
    assert.equal(registry.resolve(action), "interact", action);
    assert.deepEqual(parsePrefix(`n ${action}${target}`), {
      command: "interact",
      args: [action, ...(targetRequired ? ["<@100000000000000002>"] : [])],
    });
  }
  assert.deepEqual(parsePrefix("n meow"), { command: "interact", args: ["meow"] });
  assert.deepEqual(parsePrefix("n interact meow"), { command: "interact", args: ["meow"] });
  assert.deepEqual(parsePrefix("n interact sleep"), {
    command: "interact",
    args: ["sleep"],
  });
  assert.deepEqual(parsePrefix("n interact slap <@!100000000000000002>"), {
    command: "interact",
    args: ["slap", "<@!100000000000000002>"],
  });
  assert.deepEqual(parsePrefix("n pet <@100000000000000002>"), {
    command: "interact",
    args: ["pet", "<@100000000000000002>"],
  });
  assert.deepEqual(parsePrefix("n pet 100000000000000002"), {
    command: "interact",
    args: ["pet", "100000000000000002"],
  });
  assert.deepEqual(parsePrefix("n pet a001"), {
    command: "pet",
    args: ["a001"],
  });
  assert.deepEqual(parsePrefix("n pet rename Fluffy"), {
    command: "pet",
    args: ["rename", "Fluffy"],
  });
  assert.deepEqual(parsePrefix("nix slap <@100000000000000002>"), {
    command: "interact",
    args: ["slap", "<@100000000000000002>"],
  });
});

test("all 103 actions run without requiring rules or creating/changing any database records", () => {
  const f = fixture();
  try {
    f.game.player(ACTOR);
    f.store.sql("UPDATE players SET wallet=12345, global_xp=9876 WHERE id=?").run(ACTOR);
    const beforePlayer = f.store.sql("SELECT * FROM players WHERE id=?").get(ACTOR);
    const beforeVersion = f.store.db.pragma("user_version", { simple: true });
    for (const [action, [, targetRequired]] of Object.entries(ACTIONS)) {
      f.tick();
      const args = targetRequired ? [action, TARGET] : [action];
      const result = f.game.executeResult("interact", args, f.ctx);
      assert.equal(result.completed, false, action);
      assert.equal(result.presentation.action, action);
      assert.equal(result.presentation.targetId, targetRequired ? TARGET : null);
    }
    assert.deepEqual(f.store.sql("SELECT * FROM players WHERE id=?").get(ACTOR), beforePlayer);
    assert.equal(f.store.sql("SELECT COUNT(*) AS n FROM players WHERE id=?").get(TARGET).n, 0);
    assert.equal(f.store.sql("SELECT COUNT(*) AS n FROM processed").get().n, 0);
    assert.equal(f.store.sql("SELECT COUNT(*) AS n FROM cooldowns").get().n, 0);
    assert.equal(f.store.sql("SELECT COUNT(*) AS n FROM economy_events").get().n, 0);
    assert.equal(f.store.db.pragma("user_version", { simple: true }), beforeVersion);
  } finally { f.close(); }
});

test("prayer and curse accept solo or targeted use and validate targeted members", () => {
  const f = fixture();
  try {
    for (const action of ["pray", "curse"]) {
      assert.equal(requiresMemberValidation(resolveAction(action), [action]), false);
      assert.equal(requiresMemberValidation(resolveAction(action), [action, TARGET]), true);
      const solo = f.game.executeResult("interact", [action], f.ctx);
      assert.equal(solo.presentation.targetId, null);
      f.tick();
      const directed = f.game.executeResult("interact", [action, TARGET], f.ctx);
      assert.equal(directed.presentation.targetId, TARGET);
      assert.match(directed.content, new RegExp(action === "pray" ? "praying for" : "cursing"));
      f.tick();
    }
  } finally { f.close(); }
});

test("meowing is a solo anime interaction using the nya GIF category", () => {
  assert.deepEqual(ACTIONS.meow, ["meowing", false, "nya"]);
  const f = fixture();
  try {
    const result = f.game.executeResult("interact", ["meow"], f.ctx);
    assert.equal(result.presentation.action, "meow");
    assert.equal(result.presentation.gif, "nya");
    assert.equal(result.presentation.targetId, null);
  } finally { f.close(); }
});

test("petting requires a valid target and remains separate from companion adoption", () => {
  assert.deepEqual(ACTIONS.pet, ["petting", true, "pat"]);
  const f = fixture();
  try {
    const result = f.game.executeResult("interact", ["pet", TARGET], f.ctx);
    assert.equal(result.presentation.action, "pet");
    assert.equal(result.presentation.targetId, TARGET);
    f.tick(1000);
    assert.throws(() => f.game.executeResult("interact", ["pet"], f.ctx), GameError);
  } finally { f.close(); }
});

test("interaction validation rejects missing targets, extra solo targets, self-targeting and unknown actions", () => {
  const f = fixture();
  try {
    assert.throws(() => f.game.executeResult("interact", ["slap"], f.ctx), GameError);
    assert.throws(() => f.game.executeResult("interact", ["sleep", TARGET], f.ctx), GameError);
    assert.throws(() => f.game.executeResult("interact", ["hug", ACTOR], f.ctx), /yourself|another/i);
    assert.throws(() => f.game.executeResult("interact", ["notreal"], f.ctx), /Unknown interaction/);
    assert.throws(() => f.game.executeResult("interact", ["slap", "abc"], f.ctx), /Discord user ID/);
  } finally { f.close(); }
});

test("interactions have a short in-memory cooldown and do not persist cooldown state", () => {
  const f = fixture();
  try {
    f.game.executeResult("interact", ["sleep"], f.ctx);
    assert.throws(() => f.game.executeResult("interact", ["eat"], f.ctx), /Wait a moment/);
    f.tick(1000);
    assert.equal(f.game.executeResult("interact", ["eat"], f.ctx).presentation.action, "eat");
    assert.equal(f.store.sql("SELECT COUNT(*) AS n FROM cooldowns").get().n, 0);
  } finally { f.close(); }
});

test("confess slash command offers private submission and private browsing actions", () => {
  const command = definitions().find((item) => item.name === "confess");
  assert.ok(command);
  assert.equal(command.options[0].name, "action");
  assert.equal(command.options[0].required, true);
  assert.deepEqual(command.options[0].choices.map(({ value }) => value), ["submit", "list"]);
});

test("the registered slash command uses a required action and optional native user target", () => {
  const command = definitions().find((item) => item.name === "interact");
  assert.ok(command);
  assert.deepEqual(command.options.map(({ name, type, required = false }) => ({ name, type, required })), [
    { name: "action", type: 3, required: true },
    { name: "target", type: 6, required: false },
  ]);
});
