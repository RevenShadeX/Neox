"use strict";
// Keep startup diagnostics local to runtime so a stale deployment missing
// src/startup.js cannot prevent the bot process from booting.
function connectionFailure(error) {
  const candidate = error?.cause?.code || error?.code || error?.name;
  const code = /^[A-Za-z0-9_]{1,64}$/.test(String(candidate || "")) ? candidate : "UNKNOWN";
  const status = Number.isInteger(error?.status) ? ` HTTP ${error.status}` : "";
  return `${code}${status}`;
}
function observeLogin(client, logger) {
  let stage = "Discord REST gateway discovery/authentication";
  const listeners = [
    ["debug", message => {
      if (String(message).includes("Fetched Gateway Information")) {
        stage = "Gateway WebSocket connection/identification";
        logger.log("Discord authenticated gateway discovery succeeded; opening WebSocket.");
      }
    }],
    ["shardReady", id => {
      stage = "Discord guild readiness";
      logger.log(`Discord shard ${id} is ready.`);
    }],
    ["shardError", error => logger.error("Discord Gateway connection error:", connectionFailure(error))],
    ["shardDisconnect", event => {
      const explanations = {
        4004: "Discord rejected the bot token. Configure a valid bot token securely.",
        4013: "Discord rejected the configured Gateway intents.",
        4014: "Enable Message Content Intent in Discord Developer Portal > Bot > Privileged Gateway Intents.",
      };
      logger.error(`Discord Gateway closed (${Number(event.code) || 0}).`, explanations[event.code] || "Check outbound WSS connectivity and Discord availability.");
    }],
  ];
  for (const [event, listener] of listeners) client.on?.(event, listener);
  return {
    stage: () => stage,
    stop: () => { for (const [event, listener] of listeners) client.off?.(event, listener); },
  };
}
const { ownerId } = require("./giveaways");
const path = require("node:path");
const { validPrefix } = require("./prefix");
const { open } = require("./database");
const { Game } = require("./game");
const { createClient } = require("./discord");
const { closeHTTP } = require("./http");
const { readMaxBet } = require("./config");
const { readLevelingConfig } = require("./leveling");
const { startConsole } = require("./console");
function runtimeConfig(env = process.env, nodeVersion = process.versions.node) {
  if (Number(nodeVersion.split(".")[0]) !== 24)
    throw Error("Neox requires Node.js 24 LTS.");
  if (!env.DISCORD_TOKEN?.trim())
    throw Error(
      "DISCORD_TOKEN is missing. Configure it securely in Wispbyte or an ignored .env file.",
    );
  const prefix = env.DEFAULT_PREFIX || "n";
  if (!validPrefix(prefix))
    throw Error(
      "DEFAULT_PREFIX must be 1–16 non-space characters without invisible/control characters.",
    );
  if (env.DATABASE_PATH === ":memory:")
    throw Error("Production requires a persistent SQLite file, not :memory:.");
  const seconds = Number(env.MAINTENANCE_INTERVAL_SECONDS || 300);
  if (!Number.isInteger(seconds) || seconds < 30 || seconds > 3600)
    throw Error("MAINTENANCE_INTERVAL_SECONDS must be 30–3600.");
  return {
    token: env.DISCORD_TOKEN.trim(),
    botOwnerId: ownerId(env.BOT_OWNER_ID || ""),
    database: path.resolve(env.DATABASE_PATH || "./data/neox.sqlite"),
    maintenance: seconds * 1000,
    maxBet: readMaxBet(env.MAX_BET || "100000"),
    leveling: readLevelingConfig(env),
  };
}
async function start({
  env = process.env,
  openStore = open,
  makeGame = (s, o) => new Game(s, o),
  makeClient = createClient,
  logger = console,
  handleSignals = true,
} = {}) {
  const config = runtimeConfig(env);
  let store, client, timer, stopping, diagnostics, consoleInput;
  const onSignal = () =>
    shutdown().catch((error) => {
      logger.error("Neox shutdown failed:", error.code || error.name);
      process.exitCode = 1;
    });
  const shutdown = () =>
    (stopping ||= (async () => {
      clearInterval(timer);
      diagnostics?.stop();
      consoleInput?.close();
      if (handleSignals) {
        process.removeListener("SIGINT", onSignal);
        process.removeListener("SIGTERM", onSignal);
      }
      try {
        await client?.neoxStop?.();
        await client?.destroy();
        await closeHTTP();
      } finally {
        if (store) {
          store.db.pragma("wal_checkpoint(TRUNCATE)");
          store.close();
          store = null;
        }
        logger.log("Neox stopped; SQLite checkpoint complete.");
      }
    })());
  try {
    store = openStore(config.database);
    if (config.botOwnerId)
      store.sql("INSERT OR IGNORE INTO luck_users(user_id,added_at) VALUES(?,?)").run(config.botOwnerId, Date.now());
    const game = makeGame(store, {
      botOwnerId: config.botOwnerId,
      maxBet: config.maxBet,
      leveling: config.leveling,
    });
    client = makeClient(game);
    consoleInput = startConsole({ store, logger });
    store.maintenance();
    logger.log(
      "Neox starting • Node 24 • SQLite WAL • no real-money currency • treasury is funded by existing coins only.",
    );
    timer = setInterval(() => {
      try {
        store?.maintenance();
      } catch (e) {
        logger.error("Database maintenance failed:", e.code || e.name);
      }
    }, config.maintenance);
    timer.unref();
    if (handleSignals) {
      process.once("SIGINT", onSignal);
      process.once("SIGTERM", onSignal);
    }
    diagnostics = observeLogin(client, logger);
    logger.log("Neox connecting to Discord gateway...");
    try {
      await client.login(config.token);
      logger.log("Neox Discord login completed.");
    } catch (error) {
      logger.error("Discord login failed:", connectionFailure(error), `Stage: ${diagnostics.stage()}.`,
        "Check host outbound HTTPS/WSS, the bot token and Message Content Intent. HTTPS_PROXY alone does not configure Discord.js REST or its WebSocket transport.");
      throw error;
    } finally {
      diagnostics.stop();
    }
    return { client, game, shutdown };
  } catch (error) {
    await shutdown();
    throw error;
  }
}
module.exports = { runtimeConfig, start };
