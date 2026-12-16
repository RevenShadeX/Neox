"use strict";

function migrationV5(db) {
  if (db.pragma("user_version", { simple: true }) >= 5) return;
  db.transaction(() => {
    db.exec(`
      CREATE TABLE player_businesses(
        user TEXT NOT NULL REFERENCES players(id),
        business TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 10),
        last_collect INTEGER NOT NULL,
        total_earned INTEGER NOT NULL DEFAULT 0 CHECK(total_earned>=0),
        created INTEGER NOT NULL,
        PRIMARY KEY(user,business)
      );
      CREATE INDEX player_businesses_owner ON player_businesses(user);
      CREATE TABLE player_jobs(
        user TEXT PRIMARY KEY REFERENCES players(id),
        job TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 50),
        xp INTEGER NOT NULL DEFAULT 0 CHECK(xp>=0),
        last_shift INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL
      );
      CREATE TABLE guild_raids(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL REFERENCES player_guilds(id) ON DELETE CASCADE,
        boss TEXT NOT NULL,
        hp INTEGER NOT NULL CHECK(hp>=0),
        max_hp INTEGER NOT NULL CHECK(max_hp>0),
        reward_pool INTEGER NOT NULL CHECK(reward_pool>=0),
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','defeated','expired')),
        expires INTEGER NOT NULL,
        created INTEGER NOT NULL
      );
      CREATE INDEX guild_raids_active ON guild_raids(guild_id,status,expires);
      CREATE TABLE guild_raid_hits(
        raid INTEGER NOT NULL REFERENCES guild_raids(id) ON DELETE CASCADE,
        user TEXT NOT NULL REFERENCES players(id),
        damage INTEGER NOT NULL CHECK(damage>0),
        created INTEGER NOT NULL,
        PRIMARY KEY(raid,user)
      );
      PRAGMA user_version=5;
    `);
  }).immediate();
}
module.exports = { migrationV5 };
