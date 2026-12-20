"use strict";
const readline = require("node:readline");
const DISCORD_ID = /^\d{5,22}$/;
function startConsole({ store, logger = console, input = process.stdin, output = process.stdout } = {}) {
  if (!store?.sql || !input || input.destroyed || !input.readable) return { close() {} };
  const rl = readline.createInterface({ input, output, terminal: false });
  logger.log("Neox console ready. Type 'luck help' for owner-luck controls.");
  rl.on("line", (line) => {
    const parts = String(line).trim().split(/[\s,]+/).filter(Boolean);
    if (!parts.length) return;
    if (parts[0].toLowerCase() !== "luck") {
      if (["help", "console help"].includes(parts.join(" ").toLowerCase()))
        logger.log("Console: luck add <userID...> | luck disable <userID...> | luck enable <userID...> | luck remove <userID...> | luck list | luck clear | luck help");
      return;
    }
    const action = (parts[1] || "help").toLowerCase();
    const ids = parts.slice(2);
    try {
      if (action === "help") {
        logger.log("Luck controls (persistent across restarts):\n  luck add <userID...>\n  luck disable <userID...>  (temporarily turn luck off)\n  luck enable <userID...>   (turn luck back on)\n  luck remove <userID...>   (remove user completely)\n  luck list\n  luck clear");
        return;
      }
      if (action === "list") {
        const rows = store.sql("SELECT user_id,enabled FROM luck_users ORDER BY added_at,user_id").all();
        logger.log(rows.length ? "Lucky users:\n" + rows.map((r, i) => `  ${i + 1}. ${r.user_id} — ${r.enabled ? "ENABLED" : "DISABLED"}`).join("\n") : "No lucky users configured.");
        return;
      }
      if (action === "clear") {
        const result = store.sql("DELETE FROM luck_users").run();
        logger.log(`Removed ${result.changes} lucky user(s).`);
        return;
      }
      if (!["add", "remove", "enable", "disable"].includes(action)) {
        logger.log("Unknown luck action. Type 'luck help'.");
        return;
      }
      if (!ids.length || ids.some((id) => !DISCORD_ID.test(id))) {
        logger.log("Provide one or more valid Discord user IDs (5–22 digits). Example: luck add 123456789012345678 234567890123456789");
        return;
      }
      const unique = [...new Set(ids)];
      if (action === "add") {
        const insert = store.sql("INSERT OR IGNORE INTO luck_users(user_id,added_at) VALUES(?,?)");
        let added = 0;
        const tx = store.db.transaction(() => { for (const id of unique) added += insert.run(id, Date.now()).changes; });
        tx();
        logger.log(`Added ${added} lucky user(s). Total: ${store.sql("SELECT COUNT(*) AS count FROM luck_users").get().count}.`);
      } else if (action === "remove") {
        const remove = store.sql("DELETE FROM luck_users WHERE user_id=?");
        let removed = 0;
        const tx = store.db.transaction(() => { for (const id of unique) removed += remove.run(id).changes; });
        tx();
        logger.log(`Removed ${removed} lucky user(s).`);
      } else {
        const enabled = action === "enable" ? 1 : 0;
        const update = store.sql("UPDATE luck_users SET enabled=? WHERE user_id=?");
        let changed = 0;
        const tx = store.db.transaction(() => { for (const id of unique) changed += update.run(enabled, id).changes; });
        tx();
        logger.log(`${action === "enable" ? "Enabled" : "Disabled"} luck for ${changed} user(s).`);
      }
    } catch (error) {
      logger.error("Luck console command failed:", error.code || error.message);
    }
  });
  return { close: () => rl.close() };
}
module.exports = { startConsole };
