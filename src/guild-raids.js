"use strict";

const { assert } = require("./errors");
const { cleanName } = require("./text");
const fmt = value => Number(value || 0).toLocaleString("en-US");

function execute(game,args,player,ctx) {
  const id=player.id, now=game.clock();
  const current=game.sql("SELECT guild_id,role FROM player_guild_members WHERE user=?").get(id);
  assert(current,"Join a guild before participating in raids.");
  const sub=String(args[0]||"status").toLowerCase();
  const getActive=()=>game.sql("SELECT * FROM guild_raids WHERE guild_id=? AND status='active' ORDER BY id DESC LIMIT 1").get(current.guild_id);
  if(sub==="start"){
    assert(current.role==="leader"||current.role==="officer","Only guild leaders and officers can start a raid.");
    assert(!getActive(),"Your guild already has an active raid.");
    const g=game.sql("SELECT * FROM player_guilds WHERE id=?").get(current.guild_id);
    assert(g.bank>=5000,"Your guild needs 5,000 coins in its treasury to start a raid.");
    const boss=cleanName(args.slice(1).join(" ")||"Rift Behemoth").slice(0,40);
    const maxHp=1000+g.level*500;
    game.sql("UPDATE player_guilds SET bank=bank-5000 WHERE id=?").run(current.guild_id);
    const raid=game.sql("INSERT INTO guild_raids(guild_id,boss,hp,max_hp,reward_pool,expires,created) VALUES(?,?,?,?,5000,?,?)").run(current.guild_id,boss,maxHp,maxHp,now+86400000,now);
    return "⚔️ Guild raid #"+raid.lastInsertRowid+" started: **"+boss+"** • "+fmt(maxHp)+" HP • 5,000-coin reward pool • 24 hours.";
  }
  const raid=getActive();
  assert(raid,"Your guild has no active raid. A leader can start one with guild raid start.");
  if(raid.expires<=now){
    game.sql("UPDATE guild_raids SET status='expired' WHERE id=?").run(raid.id);
    game.sql("UPDATE player_guilds SET bank=bank+? WHERE id=?").run(raid.reward_pool,current.guild_id);
    return "The guild raid expired. Its reward pool was returned to the guild treasury.";
  }
  if(sub==="attack"){
    assert(!game.sql("SELECT 1 FROM guild_raid_hits WHERE raid=? AND user=?").get(raid.id,id),"You have already attacked this raid.");
    const gear=game.sql("SELECT COALESCE(SUM(level+enhancement*3),0) AS score FROM gear WHERE user=? AND slot IS NOT NULL").get(id).score;
    const damage=Math.min(5000,25+Math.floor(Math.sqrt(Math.max(0,player.global_xp)/25))+gear*8);
    game.sql("INSERT INTO guild_raid_hits(raid,user,damage,created) VALUES(?,?,?,?)").run(raid.id,id,damage,now);
    game.sql("UPDATE guild_raids SET hp=MAX(0,hp-?) WHERE id=?").run(damage,raid.id);
    const updated=game.sql("SELECT * FROM guild_raids WHERE id=?").get(raid.id);
    if(updated.hp===0){
      const hits=game.sql("SELECT user,damage FROM guild_raid_hits WHERE raid=? ORDER BY damage DESC,user").all(raid.id);
      const total=hits.reduce((sum,hit)=>sum+hit.damage,0);
      let paid=0;
      hits.forEach((hit,index)=>{
        const reward=index===hits.length-1?raid.reward_pool-paid:Math.floor(raid.reward_pool*hit.damage/total);
        if(reward>0) game.economy.adjust(hit.user,reward,"guild raid reward");
        paid+=reward;
      });
      game.sql("UPDATE guild_raids SET status='defeated' WHERE id=?").run(raid.id);
      return "🏆 **"+raid.boss+" defeated!** <@"+id+"> dealt "+fmt(damage)+" damage. The "+fmt(raid.reward_pool)+"-coin reward pool was distributed among "+hits.length+" guild raiders.";
    }
    return "⚔️ <@"+id+"> dealt "+fmt(damage)+" damage to **"+raid.boss+"**. Remaining HP: "+fmt(updated.hp)+"/"+fmt(updated.max_hp)+".";
  }
  if(sub==="status"){
    const hits=game.sql("SELECT COUNT(*) AS n,COALESCE(SUM(damage),0) AS damage FROM guild_raid_hits WHERE raid=?").get(raid.id);
    return "⚔️ **"+raid.boss+"** • "+fmt(raid.hp)+"/"+fmt(raid.max_hp)+" HP\nRaiders: "+hits.n+" • Damage dealt: "+fmt(hits.damage)+" • Reward pool: "+fmt(raid.reward_pool)+"\nExpires <t:"+Math.floor(raid.expires/1000)+":R>\nAttack with guild raid attack.";
  }
  throw Error("Usage: guild raid start [boss name] | guild raid attack | guild raid status");
}
module.exports = { execute };
