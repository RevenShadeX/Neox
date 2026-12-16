"use strict";

const { assert } = require("./errors");

const BUSINESSES = {
  cafe: { name: "Cafe", cost: 10000, rate: 100 },
  mine: { name: "Crystal Mine", cost: 30000, rate: 250 },
  arcade: { name: "Arcade", cost: 50000, rate: 400 },
  hotel: { name: "Hotel", cost: 100000, rate: 900 },
  studio: { name: "Music Studio", cost: 150000, rate: 1200 },
};
const JOBS = {
  barista: { name: "Barista", wage: 100 },
  miner: { name: "Miner", wage: 150 },
  guard: { name: "Guard", wage: 130 },
  artist: { name: "Artist", wage: 120 },
  engineer: { name: "Engineer", wage: 200 },
};
const fmt = value => Number(value || 0).toLocaleString("en-US");

function business(game, args, player, now) {
  const id = player.id;
  const action = String(args[0] || "info").toLowerCase();
  if (action === "list") {
    return Object.entries(BUSINESSES).map(([key, b]) =>
      "**" + key + "** — " + b.name + " • Cost " + fmt(b.cost) + " • " + fmt(b.rate) + "/hour per level"
    ).join("\n");
  }
  if (action === "buy") {
    const key = String(args[1] || "").toLowerCase(), item = BUSINESSES[key];
    assert(item, "Choose cafe, mine, arcade, hotel or studio.");
    assert(!game.sql("SELECT 1 FROM player_businesses WHERE user=? AND business=?").get(id,key), "You already own this business.");
    game.economy.spend(id,item.cost,"business purchase");
    game.sql("INSERT INTO player_businesses(user,business,last_collect,created) VALUES(?,?,?,?)").run(id,key,now,now);
    return "🏢 Purchased **" + item.name + "** for " + fmt(item.cost) + " Neo Coins. It earns " + fmt(item.rate) + " per hour.";
  }
  if (action === "upgrade") {
    const key = String(args[1] || "").toLowerCase(), item = BUSINESSES[key];
    const owned = game.sql("SELECT * FROM player_businesses WHERE user=? AND business=?").get(id,key);
    assert(item && owned, "You do not own that business.");
    assert(owned.level < 10, "This business is already at maximum level.");
    assert(now-owned.last_collect<3600000,"Collect your ready business income before upgrading.");
    const cost = item.cost * owned.level;
    game.economy.spend(id,cost,"business upgrade");
    game.sql("UPDATE player_businesses SET level=level+1 WHERE user=? AND business=?").run(id,key);
    return "⬆️ Upgraded **" + item.name + "** to level " + (owned.level+1) + " for " + fmt(cost) + " coins.";
  }
  if (action === "collect") {
    const owned = game.sql("SELECT * FROM player_businesses WHERE user=? ORDER BY business").all(id);
    assert(owned.length, "You do not own any businesses. Use business list and business buy <type>.");
    const hour = 3600000;
    let total = 0, details = [];
    for (const item of owned) {
      const type = BUSINESSES[item.business];
      const hours = Math.min(72,Math.floor((now-item.last_collect)/hour));
      if (hours < 1) continue;
      const rate = type.rate*item.level;
      const available = game.economy.treasury();
      const payableHours = Math.min(hours,Math.floor(available/rate));
      if (payableHours < 1) continue;
      const payout = rate*payableHours;
      game.economy.treasuryChange(-payout);
      game.economy.adjust(id,payout,"business income");
      game.sql("UPDATE player_businesses SET last_collect=last_collect+?,total_earned=total_earned+? WHERE user=? AND business=?").run(payableHours*hour,payout,id,item.business);
      total += payout;
      details.push(type.name + ": " + fmt(payout) + " (" + payableHours + "h)");
    }
    assert(total > 0, "No business income is ready, or the shared treasury is empty. Income accumulates hourly and caps at 72 hours.");
    return "🏦 Collected " + fmt(total) + " Neo Coins.\n" + details.join("\n");
  }
  if (action === "info") {
    const owned = game.sql("SELECT * FROM player_businesses WHERE user=? ORDER BY business").all(id);
    return owned.map(item => {
      const type = BUSINESSES[item.business];
      return "**" + type.name + "** • Level " + item.level + "/10 • " + fmt(type.rate*item.level) +
        "/hour • Earned " + fmt(item.total_earned) + " • Next collect <t:" +
        Math.floor((item.last_collect+3600000)/1000) + ":R>";
    }).join("\n") || "You own no businesses yet. Use business list to browse.";
  }
  throw Error("Usage: business list | buy <type> | upgrade <type> | collect | info");
}

function career(game, args, player, now) {
  const id = player.id;
  const action = String(args[0] || "info").toLowerCase();
  if (action === "list") {
    return Object.entries(JOBS).map(([key,j]) => "**" + key + "** — " + j.name + " • Base shift pay " + fmt(j.wage)).join("\n");
  }
  if (action === "choose" || action === "change") {
    const key = String(args[1] || "").toLowerCase();
    assert(JOBS[key], "Choose barista, miner, guard, artist or engineer.");
    const current = game.sql("SELECT * FROM player_jobs WHERE user=?").get(id);
    assert(!current || action === "change", "You already have a career. Use career change <job>.");
    assert(!current || current.job !== key, "You already work in that career.");
    game.sql("INSERT INTO player_jobs(user,job,created) VALUES(?,?,?) ON CONFLICT(user) DO UPDATE SET job=excluded.job").run(id,key,now);
    return "🧰 Your career is now **" + JOBS[key].name + "**. Work a shift with career shift.";
  }
  const current = game.sql("SELECT * FROM player_jobs WHERE user=?").get(id);
  assert(current, "Choose a career first with career choose <job>.");
  if (action === "shift") {
    assert(current.last_shift===0 || now-current.last_shift>=3600000,
      "You can work another shift in " + fmt(Math.ceil((3600000-(now-current.last_shift))/60000)) + " minutes.");
    const job = JOBS[current.job], wage = job.wage*current.level;
    const payout = Math.min(wage,game.economy.treasury());
    assert(payout>0,"Neox's shared treasury is empty. Try again after it is funded.");
    game.economy.treasuryChange(-payout);
    game.economy.adjust(id,payout,"career wage");
    const xp = current.xp+10, level = Math.min(50,1+Math.floor(xp/100));
    game.sql("UPDATE player_jobs SET xp=?,level=?,last_shift=? WHERE user=?").run(xp,level,now,id);
    return "🧰 Shift complete as **" + job.name + "**. Earned " + fmt(payout) + " coins and 10 career XP. Career level: " + level + ".";
  }
  if (action === "info") {
    return "**" + JOBS[current.job].name + "** • Level " + current.level + "/50 • " + current.xp +
      " career XP\nShift pay: " + fmt(JOBS[current.job].wage*current.level) + " • " +
      (current.last_shift ? "Next shift <t:" + Math.floor((current.last_shift+3600000)/1000) + ":R>" : "Ready to work") + ".";
  }
  throw Error("Usage: career list | choose <job> | change <job> | shift | info");
}

function execute(game,name,args,player,ctx) {
  const now = game.clock();
  if (name === "business") return business(game,args,player,now);
  if (name === "career") return career(game,args,player,now);
  return null;
}
module.exports = { execute, BUSINESSES, JOBS };
