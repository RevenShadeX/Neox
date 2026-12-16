"use strict";

function migrationV4(db) {
  if (db.pragma("user_version", { simple: true }) >= 4) return;
  db.transaction(() => {
    db.exec(`
      ALTER TABLE players ADD COLUMN pet_name TEXT;
      CREATE TABLE relationships(
        id TEXT PRIMARY KEY,
        proposer TEXT NOT NULL REFERENCES players(id),
        recipient TEXT NOT NULL REFERENCES players(id),
        status TEXT NOT NULL CHECK(status IN('pending','married','declined','divorced')),
        created INTEGER NOT NULL,
        updated INTEGER NOT NULL
      );
      CREATE INDEX relationships_pending ON relationships(recipient,status,created DESC);
      CREATE TABLE relationship_members(
        user TEXT PRIMARY KEY REFERENCES players(id),
        relationship_id TEXT NOT NULL UNIQUE REFERENCES relationships(id) ON DELETE CASCADE
      );
      CREATE TABLE player_cosmetics(
        user TEXT PRIMARY KEY REFERENCES players(id),
        title TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#b91c32'
      );
      CREATE TABLE player_guilds(
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL COLLATE NOCASE UNIQUE,
        leader TEXT NOT NULL REFERENCES players(id),
        level INTEGER NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 1000),
        xp INTEGER NOT NULL DEFAULT 0 CHECK(xp>=0),
        bank INTEGER NOT NULL DEFAULT 0 CHECK(bank>=0),
        created INTEGER NOT NULL
      );
      CREATE TABLE player_guild_members(
        user TEXT PRIMARY KEY REFERENCES players(id),
        guild_id TEXT NOT NULL REFERENCES player_guilds(id) ON DELETE CASCADE,
        role TEXT NOT NULL DEFAULT 'member' CHECK(role IN('leader','officer','member')),
        joined INTEGER NOT NULL
      );
      CREATE INDEX player_guild_rank ON player_guilds(level DESC,xp DESC);
      CREATE TABLE confessions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild TEXT NOT NULL,
        channel TEXT NOT NULL,
        message TEXT NOT NULL,
        created INTEGER NOT NULL
      );
      CREATE INDEX confessions_recent ON confessions(guild,id DESC);
      CREATE TABLE suggestions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild TEXT NOT NULL,
        channel TEXT NOT NULL,
        author TEXT NOT NULL REFERENCES players(id),
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK(status IN('open','accepted','rejected')),
        created INTEGER NOT NULL
      );
      CREATE TABLE suggestion_votes(
        suggestion INTEGER NOT NULL REFERENCES suggestions(id) ON DELETE CASCADE,
        user TEXT NOT NULL REFERENCES players(id),
        vote INTEGER NOT NULL CHECK(vote IN(-1,1)),
        PRIMARY KEY(suggestion,user)
      );
      CREATE TABLE polls(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild TEXT NOT NULL,
        channel TEXT NOT NULL,
        creator TEXT NOT NULL REFERENCES players(id),
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        expires INTEGER NOT NULL,
        created INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK(status IN('open','closed'))
      );
      CREATE TABLE poll_votes(
        poll INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
        user TEXT NOT NULL REFERENCES players(id),
        option_index INTEGER NOT NULL CHECK(option_index BETWEEN 0 AND 4),
        PRIMARY KEY(poll,user)
      );
      CREATE INDEX polls_recent ON polls(guild,id DESC);
      CREATE TABLE birthdays(
        user TEXT PRIMARY KEY REFERENCES players(id),
        month INTEGER NOT NULL CHECK(month BETWEEN 1 AND 12),
        day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 31)
      );
      CREATE TABLE reputation(
        giver TEXT NOT NULL REFERENCES players(id),
        target TEXT NOT NULL REFERENCES players(id),
        day INTEGER NOT NULL,
        PRIMARY KEY(giver,target,day),
        CHECK(giver!=target)
      );
      CREATE TABLE reputation_scores(
        user TEXT PRIMARY KEY REFERENCES players(id),
        score INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE auctions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        seller TEXT NOT NULL REFERENCES players(id),
        gear INTEGER NOT NULL UNIQUE REFERENCES gear(id),
        starting_price INTEGER NOT NULL CHECK(starting_price BETWEEN 1 AND 1000000000000),
        highest_bid INTEGER NOT NULL DEFAULT 0 CHECK(highest_bid>=0),
        highest_bidder TEXT REFERENCES players(id),
        expires INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK(status IN('open','sold','expired','cancelled')),
        created INTEGER NOT NULL
      );
      CREATE INDEX auctions_open ON auctions(status,expires,id);
      CREATE TABLE auction_bids(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        auction INTEGER NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
        bidder TEXT NOT NULL REFERENCES players(id),
        amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 1000000000000),
        created INTEGER NOT NULL
      );
      PRAGMA user_version=4;
    `).immediate();
  });
}
module.exports = { migrationV4 };
