"use strict";

const crypto = require("node:crypto");
const { assert } = require("./errors");
const { cleanName, markdownName } = require("./text");
const { execute: executeBusiness } = require("./business");
const { execute: executeGuildRaid } = require("./guild-raids");

function discordId(value) {
  const id = String(value || "").replace(/^<@!?(\d+)>$/, "$1");
  assert(/^\d{5,22}$/.test(id), "Mention a valid server member.");
  return id;
}
const fmt = value => Number(value || 0).toLocaleString("en-US");
const safe = value => String(value || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 500);

function execute(game, name, args, player, ctx) {
  const id = player.id, now = game.clock();
  const member = () => game.sql("SELECT guild_id,role FROM player_guild_members WHERE user=?").get(id);
  const guild = guildId => game.sql("SELECT * FROM player_guilds WHERE id=?").get(guildId);
  switch (name) {
    case "marry": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "accept") {
        const proposal = game.sql("SELECT * FROM relationships WHERE recipient=? AND status='pending' ORDER BY created DESC LIMIT 1").get(id);
        assert(proposal, "You have no pending proposal.");
        assert(!game.sql("SELECT 1 FROM relationship_members WHERE user IN (?,?)").get(id, proposal.proposer), "One of you is already in a relationship.");
        game.sql("UPDATE relationships SET status='married',updated=? WHERE id=? AND status='pending'").run(now, proposal.id);
        game.sql("INSERT INTO relationship_members(user,relationship_id) VALUES(?,?),(?,?)").run(id, proposal.id, proposal.proposer, proposal.id);
        return "💍 Proposal accepted. You are now married in Neox!";
      }
      if (action === "decline") {
        const proposal = game.sql("UPDATE relationships SET status='declined',updated=? WHERE id=(SELECT id FROM relationships WHERE recipient=? AND status='pending' ORDER BY created DESC LIMIT 1)").run(now,id);
        assert(proposal.changes, "You have no pending proposal.");
        return "Proposal declined.";
      }
      const target = discordId(args[0]);
      assert(ctx.guildId, "Relationships can only be started in a server.");
      assert(target !== id, "You cannot propose to yourself.");
      assert(target !== ctx.clientUserId, "The bot cannot accept a proposal.");
      assert(!game.sql("SELECT 1 FROM relationship_members WHERE user IN (?,?)").get(id,target), "One of you is already in a relationship.");
      assert(!game.sql("SELECT 1 FROM relationships WHERE status='pending' AND ((proposer=? AND recipient=?) OR (proposer=? AND recipient=?))").get(id,target,target,id), "A proposal between you already exists.");
      const targetExists = game.sql("SELECT 1 FROM players WHERE id=?").get(target);
      assert(targetExists, "That member must start Neox before receiving a proposal.");
      const proposalId = crypto.randomBytes(12).toString("hex");
      game.sql("INSERT INTO relationships(id,proposer,recipient,status,created,updated) VALUES(?,?,?,'pending',?,?)").run(proposalId,id,target,now,now);
      return `💌 <@${id}> proposed to <@${target}>! They can accept with n marry accept or decline with n marry decline.`;
    }
    case "divorce": {
      const relation = game.sql("SELECT relationship_id FROM relationship_members WHERE user=?").get(id);
      assert(relation, "You are not currently married.");
      game.sql("UPDATE relationships SET status='divorced',updated=? WHERE id=?").run(now,relation.relationship_id);
      game.sql("DELETE FROM relationship_members WHERE relationship_id=?").run(relation.relationship_id);
      return "The relationship has ended. Both players keep all their existing progress and items.";
    }
    case "relationship": {
      const target = args[0] ? discordId(args[0]) : id;
      const relation = game.sql("SELECT r.*,CASE WHEN r.proposer=? THEN r.recipient ELSE r.proposer END AS partner FROM relationship_members m JOIN relationships r ON r.id=m.relationship_id WHERE m.user=?").get(target,target);
      if (relation) return `💍 <@${target}> is married to <@${relation.partner}>.`;
      const pending = game.sql("SELECT proposer,recipient FROM relationships WHERE status='pending' AND (proposer=? OR recipient=?) ORDER BY created DESC LIMIT 1").get(target,target);
      return pending ? `💌 <@${target}> has a pending proposal.` : `<@${target}> is currently single.`;
    }
    case "guild": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "raid") return executeGuildRaid(game,args.slice(1),player,ctx);
      if (action === "create") {
        const name = cleanName(args.slice(1).join(" ")).slice(0,32);
        assert(name.length >= 3, "Guild names must contain 3–32 characters.");
        assert(!member(), "Leave your current guild first.");
        assert(!game.sql("SELECT 1 FROM player_guilds WHERE name=? COLLATE NOCASE").get(name), "That guild name is already taken.");
        const guildId = crypto.randomBytes(4).toString("hex");
        game.sql("INSERT INTO player_guilds(id,name,leader,created) VALUES(?,?,?,?)").run(guildId,name,id,now);
        game.sql("INSERT INTO player_guild_members(user,guild_id,role,joined) VALUES(?,?,'leader',?)").run(id,guildId,now);
        return `🏰 Guild **${name}** created. ID: ${guildId}. Invite members with n guild join ${guildId}.`;
      }
      if (action === "join") {
        assert(args[1], "Usage: guild join guild-id");
        assert(!member(), "You already belong to a guild.");
        const g = guild(args[1]);
        assert(g, "Guild not found.");
        game.sql("INSERT INTO player_guild_members(user,guild_id,role,joined) VALUES(?,?,'member',?)").run(id,g.id,now);
        return `Joined guild **${g.name}**.`;
      }
      if (action === "leave") {
        const current = member();
        assert(current, "You are not in a guild.");
        assert(current.role !== "leader", "Guild leaders must transfer leadership or disband the guild before leaving.");
        game.sql("DELETE FROM player_guild_members WHERE user=?").run(id);
        return "You left your guild.";
      }
      if (action === "info" || !action) {
        const current = args[1] ? guild(args[1]) : (member() && guild(member().guild_id));
        assert(current, "Guild not found. Use guild create <name> or guild join <id>.");
        const count = game.sql("SELECT COUNT(*) AS n FROM player_guild_members WHERE guild_id=?").get(current.id).n;
        return `🏰 **${current.name}** • Level ${current.level}\nID: ${current.id}\nLeader: <@${current.leader}>\nMembers: ${count} • Guild XP: ${fmt(current.xp)} • Treasury: ${fmt(current.bank)} coins`;
      }
      if (action === "top") {
        const rows = game.sql("SELECT id,name,level,xp FROM player_guilds ORDER BY level DESC,xp DESC,name LIMIT 10").all();
        return "🏆 Guild rankings\n" + (rows.map((g,i)=>`${i+1}. **${g.name}** • Lv.${g.level} • ${fmt(g.xp)} XP • ${g.id}`).join("\n") || "No guilds yet.");
      }
      if (action === "donate") {
        const current = member();
        assert(current, "Join a guild first.");
        const amount = Number(args[1]);
        assert(Number.isSafeInteger(amount) && amount > 0 && amount <= player.wallet, "Provide a valid amount within your wallet.");
        game.economy.adjust(id,-amount,"guild donation");
        game.sql("UPDATE player_guilds SET bank=bank+?,xp=xp+? WHERE id=?").run(amount,Math.max(1,Math.floor(Math.sqrt(amount))),current.guild_id);
        const guildXp=game.sql("SELECT xp FROM player_guilds WHERE id=?").get(current.guild_id).xp;
        game.sql("UPDATE player_guilds SET level=? WHERE id=?").run(Math.min(1000,1+Math.floor(Math.sqrt(guildXp/100))),current.guild_id);
        return `Donated ${fmt(amount)} Neo Coins to your guild treasury.`;
      }
      throw Error("Usage: guild create <name> | join <id> | leave | info | top | donate <amount>");
    }
    case "confess": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "list" && !ctx.privateConfession) {
        assert(ctx.guildId, "Use this in a server.");
        const rows = game.sql("SELECT id,message FROM confessions WHERE guild=? ORDER BY id DESC LIMIT 5").all(ctx.guildId);
        return rows.map(x=>`#${x.id} • ${x.message}`).join("\n") || "No confessions have been posted.";
      }
      assert(ctx.privateConfession, "To submit privately, use /confess submit. The prefix command is not private.");
      assert(ctx.guildId && ctx.channelId, "Confessions are only available in servers.");
      const message = safe(args.join(" "));
      assert(message.length >= 3 && message.length <= 500, "Write a confession between 3 and 500 characters.");
      const result = game.sql("INSERT INTO confessions(guild,channel,message,created) VALUES(?,?,?,?)").run(ctx.guildId,ctx.channelId,message,now);
      return `🕯️ **Anonymous confession #${result.lastInsertRowid}**\n> ${message}`;
    }
    case "suggest": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "list" || !action) {
        assert(ctx.guildId, "Use this in a server.");
        const rows = game.sql("SELECT s.id,s.message,s.status,COALESCE(SUM(v.vote),0) AS score FROM suggestions s LEFT JOIN suggestion_votes v ON v.suggestion=s.id WHERE s.guild=? GROUP BY s.id ORDER BY s.id DESC LIMIT 10").all(ctx.guildId);
        return rows.map(s=>`#${s.id} [${s.status}] • score ${s.score}\n${s.message}`).join("\n\n") || "No suggestions yet.";
      }
      if (action === "vote") {
        const sid = Number(args[1]), vote = String(args[2] || "").toLowerCase();
        assert(Number.isSafeInteger(sid) && sid > 0 && ["up","down"].includes(vote), "Usage: suggest vote id up|down");
        const item = game.sql("SELECT * FROM suggestions WHERE id=? AND guild=?").get(sid,ctx.guildId);
        assert(item, "Suggestion not found in this server.");
        game.sql("INSERT INTO suggestion_votes(suggestion,user,vote) VALUES(?,?,?) ON CONFLICT(suggestion,user) DO UPDATE SET vote=excluded.vote").run(sid,id,vote==="up"?1:-1);
        return `Vote recorded on suggestion #${sid}.`;
      }
      assert(action === "add" && args.length > 1, "Usage: suggest add <idea> | suggest list | suggest vote id up|down");
      const message = safe(args.slice(1).join(" "));
      assert(message.length >= 5, "Suggestion must contain at least 5 characters.");
      const result = game.sql("INSERT INTO suggestions(guild,channel,author,message,created) VALUES(?,?,?,?,?)").run(ctx.guildId,ctx.channelId,id,message,now);
      return `💡 Suggestion #${result.lastInsertRowid} submitted. Members can vote with n suggest vote ${result.lastInsertRowid} up or down.`;
    }
    case "poll": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "create") {
        assert(ctx.guildId && args.length >= 4, "Usage: poll create question | option 1 | option 2 [| option 3 ...]");
        const raw = args.slice(1).join(" ");
        const parts = raw.split("|").map(s=>safe(s)).filter(Boolean);
        assert(parts.length >= 3 && parts.length <= 6, "Provide a question and 2–5 options separated by |.");
        const [question,...options] = parts;
        assert(question.length <= 180 && options.every(o=>o.length<=80), "Question or option is too long.");
        const result = game.sql("INSERT INTO polls(guild,channel,creator,question,options,expires,created) VALUES(?,?,?,?,?,?,?)").run(ctx.guildId,ctx.channelId,id,question,JSON.stringify(options),now+86400000,now);
        return `📊 Poll #${result.lastInsertRowid}: **${question}**\n${options.map((o,i)=>`${i+1}. ${o}`).join("\n")}\nVote with n poll vote ${result.lastInsertRowid} <number>. Closes in 24 hours.`;
      }
      if (action === "vote") {
        const pollId = Number(args[1]), choice = Number(args[2])-1;
        const poll = game.sql("SELECT * FROM polls WHERE id=? AND guild=?").get(pollId,ctx.guildId);
        assert(poll && poll.status==="open" && poll.expires>now, "Poll is missing or closed.");
        const options = JSON.parse(poll.options);
        assert(Number.isInteger(choice) && choice>=0 && choice<options.length, "Choose a valid option number.");
        game.sql("INSERT INTO poll_votes(poll,user,option_index) VALUES(?,?,?) ON CONFLICT(poll,user) DO UPDATE SET option_index=excluded.option_index").run(pollId,id,choice);
        return `Vote saved for **${options[choice]}** in poll #${pollId}.`;
      }
      if (action === "results") {
        const pollId = Number(args[1]);
        const poll = game.sql("SELECT * FROM polls WHERE id=? AND guild=?").get(pollId,ctx.guildId);
        assert(poll, "Poll not found.");
        const options = JSON.parse(poll.options);
        const votes = game.sql("SELECT option_index,COUNT(*) AS n FROM poll_votes WHERE poll=? GROUP BY option_index").all(pollId);
        const total = votes.reduce((s,v)=>s+v.n,0);
        return `📊 **${poll.question}** • ${total} votes\n`+options.map((o,i)=>`${i+1}. ${o} — ${votes.find(v=>v.option_index===i)?.n||0}`).join("\n");
      }
      throw Error("Usage: poll create ... | poll vote id number | poll results id");
    }
    case "birthday": {
      const action = String(args[0] || "").toLowerCase();
      if (action === "set") {
        const match = /^(\d{2})-(\d{2})$/.exec(args[1] || "");
        assert(match, "Use birthday set MM-DD.");
        const month = Number(match[1]), day = Number(match[2]);
        const valid = [31,29,31,30,31,30,31,31,30,31,30,31];
        assert(month>=1 && month<=12 && day>=1 && day<=valid[month-1], "That date is not valid.");
        game.sql("INSERT INTO birthdays(user,month,day) VALUES(?,?,?) ON CONFLICT(user) DO UPDATE SET month=excluded.month,day=excluded.day").run(id,month,day);
        return `🎂 Birthday saved as ${match[1]}-${match[2]}.`;
      }
      if (action === "list") {
        const date = new Date(now), month = date.getUTCMonth()+1, day = date.getUTCDate();
        const rows = game.sql("SELECT user FROM birthdays WHERE month=? AND day=? ORDER BY user LIMIT 50").all(month,day);
        return rows.length ? `🎉 Birthdays today: ${rows.map(r=>`<@${r.user}>`).join(", ")}` : "No birthdays recorded for today.";
      }
      const record = game.sql("SELECT month,day FROM birthdays WHERE user=?").get(id);
      return record ? `Your birthday is saved as ${String(record.month).padStart(2,"0")}-${String(record.day).padStart(2,"0")}.` : "Set your birthday with birthday set MM-DD.";
    }
    case "kudos": {
      const target = discordId(args[0]);
      assert(target!==id, "You cannot give reputation to yourself.");
      assert(game.sql("SELECT 1 FROM players WHERE id=?").get(target), "That member must start Neox first.");
      const day = Math.floor(now/86400000);
      assert(!game.sql("SELECT 1 FROM reputation WHERE giver=? AND target=? AND day=?").get(id,target,day), "You have already given this member reputation today.");
      game.sql("INSERT INTO reputation(giver,target,day) VALUES(?,?,?)").run(id,target,day);
      game.sql("INSERT INTO reputation_scores(user,score) VALUES(?,1) ON CONFLICT(user) DO UPDATE SET score=score+1").run(target);
      return `+1 reputation given to <@${target}>.`;
    }
    case "karma": {
      const target = args[0] ? discordId(args[0]) : id;
      const score = game.sql("SELECT score FROM reputation_scores WHERE user=?").get(target)?.score || 0;
      return `⭐ <@${target}> has ${fmt(score)} reputation.`;
    }
    case "customize": {
      const action = String(args[0] || "").toLowerCase();
      const current = game.sql("SELECT * FROM player_cosmetics WHERE user=?").get(id) || {title:"",color:"#b91c32"};
      if (action === "title") {
        const title = safe(args.slice(1).join(" ")).slice(0,24);
        game.sql("INSERT INTO player_cosmetics(user,title,color) VALUES(?,?,?) ON CONFLICT(user) DO UPDATE SET title=excluded.title").run(id,title,current.color);
        return title ? `Profile title set to **${title}**.` : "Profile title cleared.";
      }
      if (action === "color") {
        const color = String(args[1] || "");
        assert(/^#[0-9a-fA-F]{6}$/.test(color), "Use a hex color such as #b91c32.");
        game.sql("INSERT INTO player_cosmetics(user,title,color) VALUES(?,?,?) ON CONFLICT(user) DO UPDATE SET color=excluded.color").run(id,current.title,color.toLowerCase());
        return `Profile accent color set to ${color.toLowerCase()}.`;
      }
      if (action === "reset") {
        game.sql("DELETE FROM player_cosmetics WHERE user=?").run(id);
        return "Profile customization reset.";
      }
      return "Usage: customize title <text> | color #hex | reset";
    }
    case "achievements": {
      const target = args[0] ? discordId(args[0]) : id;
      const stats = game.sql("SELECT * FROM players WHERE id=?").get(target);
      assert(stats, "That player has not started Neox.");
      const discovered = game.sql("SELECT COUNT(*) AS n FROM discoveries WHERE user=?").get(target).n;
      const rows = [
        [stats.hunts>=1,"First Hunt","Complete your first hunt"],
        [stats.hunts>=100,"Hunter","Complete 100 hunts"],
        [stats.global_xp>=1000,"Rising Star","Earn 1,000 global XP"],
        [stats.wins>=10,"Gladiator","Win 10 battles"],
        [discovered>=25,"Collector","Discover 25 monsters"],
        [stats.wallet+stats.bank>=100000,"Wealthy","Hold 100,000 Neo Coins"],
        [stats.streak>=10,"On a Roll","Reach a 10-hunt streak"],
      ];
      const unlocked=rows.filter(x=>x[0]).map(x=>`🏅 **${x[1]}** — ${x[2]}`);
      const locked=rows.filter(x=>!x[0]).map(x=>`🔒 ${x[1]} — ${x[2]}`);
      return `🏆 Achievements for <@${target}> • ${unlocked.length}/${rows.length}\n${unlocked.join("\n")||"No achievements unlocked yet."}\n\n${locked.join("\n")}`;
    }
    case "business": case "career": {
      const result=executeBusiness(game,name,args,player,ctx);
      assert(result!==null,"This progression feature is unavailable.");
      return result;
    }
    case "auction": {
      const action=String(args[0]||"browse").toLowerCase();
      if(action==="create"){
        const gearId=Number(args[1]), start=Number(args[2]), hours=Number(args[3]||24);
        const gear=game.sql("SELECT * FROM gear WHERE id=? AND user=?").get(gearId,id);
        assert(gear && !gear.slot && !game.locked(gearId),"Only your owned, unequipped, unlisted gear can be auctioned.");
        assert(Number.isSafeInteger(start)&&start>0&&start<=1000000000000,"Enter a valid starting bid.");
        assert(Number.isInteger(hours)&&hours>=1&&hours<=168,"Auction duration must be 1–168 hours.");
        const result=game.sql("INSERT INTO auctions(seller,gear,starting_price,expires,created) VALUES(?,?,?,?,?)").run(id,gearId,start,now+hours*3600000,now);
        return `🔨 Auction #${result.lastInsertRowid} created. Starting bid ${fmt(start)} • Ends in ${hours}h.`;
      }
      if(action==="bid"){
        const auctionId=Number(args[1]), amount=Number(args[2]);
        const item=game.sql("SELECT * FROM auctions WHERE id=? AND status='open'").get(auctionId);
        assert(item && item.expires>now,"Auction is missing or closed.");
        assert(item.seller!==id,"You cannot bid on your own auction.");
        if(item.highest_bidder!==id) assert(game.sql("SELECT COUNT(*) AS n FROM gear WHERE user=?").get(id).n<200,"Your equipment inventory is full.");
        const minimum=Math.max(item.starting_price,item.highest_bid+1);
        assert(Number.isSafeInteger(amount)&&amount>=minimum&&amount<=player.wallet,"Bid must be at least "+fmt(minimum)+" and within your wallet.");
        game.economy.adjust(id,-amount,"auction bid escrow");
        if(item.highest_bidder) game.economy.adjust(item.highest_bidder,item.highest_bid,"auction outbid refund");
        game.sql("UPDATE auctions SET highest_bid=?,highest_bidder=? WHERE id=? AND status='open'").run(amount,id,auctionId);
        game.sql("INSERT INTO auction_bids(auction,bidder,amount,created) VALUES(?,?,?,?)").run(auctionId,id,amount,now);
        return `Bid of ${fmt(amount)} Neo Coins placed on auction #${auctionId}. Previous highest bid refunded.`;
      }
      if(action==="cancel"){
        const auctionId=Number(args[1]);
        const result=game.sql("UPDATE auctions SET status='cancelled' WHERE id=? AND seller=? AND status='open' AND highest_bidder IS NULL").run(auctionId,id);
        assert(result.changes,"Only the seller can cancel an auction with no bids.");
        return `Auction #${auctionId} cancelled.`;
      }
      const expired=game.sql("SELECT * FROM auctions WHERE status='open' AND expires<=? ORDER BY id LIMIT 20").all(now);
      for(const item of expired){
        if(item.highest_bidder){
          game.sql("UPDATE gear SET user=?,slot=NULL WHERE id=?").run(item.highest_bidder,item.gear);
          game.economy.adjust(item.seller,item.highest_bid,"auction sale");
          game.sql("UPDATE auctions SET status='sold' WHERE id=? AND status='open'").run(item.id);
        }else game.sql("UPDATE auctions SET status='expired' WHERE id=? AND status='open'").run(item.id);
      }
      const rows=game.sql("SELECT a.*,g.item FROM auctions a JOIN gear g ON g.id=a.gear WHERE a.status='open' AND a.expires>? ORDER BY a.expires LIMIT 10").all(now);
      return rows.map(x=>`#${x.id} • ${x.item} • Start ${fmt(x.starting_price)} • Highest ${fmt(x.highest_bid)} • <t:${Math.floor(x.expires/1000)}:R> • seller <@${x.seller}>`).join("\n")||"No active auctions. Create one with auction create gear-id starting-bid hours.";
    }
    default: return null;
  }
}
module.exports = { execute };
