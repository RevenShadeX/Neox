"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { open } = require("../src/database");
const { Game } = require("../src/game");
const { ACTIONS } = require("../src/interactions");
const { registry } = require("../src/commands");

const A="100000000000000001", B="100000000000000002", G="100000000000000010", C="100000000000000011";
function fixture(){
  const store=open(":memory:");
  let now=1800000000000;
  const game=new Game(store,{clock:()=>now});
  for(const id of [A,B]) {
    game.player(id);
    store.sql("INSERT INTO agreements(user,accepted_at) VALUES(?,?)").run(id,now);
  }
  const ctx=userId=>({userId,guildId:G,channelId:C,clientUserId:"100000000000000099",displayName:"Test User"});
  const run=(name,args,context)=>{now+=1100;return game.executeResult(name,args,context);};
  return {store,game,ctx,run,tick(ms){now+=ms;},close(){store.close();}};
}

test("expanded action catalogue registers every new solo and member action",()=>{
  for(const name of ["pout","sob","sulk","hide","panic","giggle","gasp","scream","shy","faint","hungry","confused","angry","happy","excited","facepalm","stare","glare","shrug","beg","plead","runaway","meditate","dream","daydream","yawn","cling","snuggle","squeeze","kisscheek","headpat","boop","adore","praise","welcome","miss","promise","protect","carry","feed","danceparty"]){
    assert.ok(ACTIONS[name],name);
    if (["feed","marry"].includes(name)) continue;
    assert.equal(registry.resolve(name),"interact",name);
  }
});

test("relationships, guilds, confessions, polls, suggestions, birthdays and reputation work",()=>{
  const f=fixture();
  try{
    f.run("marry",[`<@${B}>`],f.ctx(A));
    f.run("marry",["accept"],f.ctx(B));
    assert.match(f.run("relationship",[],f.ctx(A)).content,/married/i);
    f.run("divorce",[],f.ctx(B));
    assert.match(f.run("relationship",[],f.ctx(A)).content,/single/i);

    const created=f.run("guild",["create","Night","Owls"],f.ctx(A));
    const guildId=/ID: ([a-f0-9]+)/.exec(created.content)[1];
    f.run("guild",["join",guildId],f.ctx(B));
    f.store.sql("UPDATE players SET wallet=500 WHERE id=?").run(B);
    f.run("guild",["donate","100"],f.ctx(B));
    assert.equal(f.store.sql("SELECT bank FROM player_guilds WHERE id=?").get(guildId).bank,100);
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(B).wallet,400);

    const confession=f.run("confess",["I","like","this","server"],f.ctx(A));
    assert.match(confession.content,/Anonymous confession/);
    const columns=f.store.db.prepare("PRAGMA table_info(confessions)").all().map(x=>x.name);
    assert.ok(!columns.includes("author"));

    const poll=f.run("poll",["create","Best","season?","|","Summer","|","Winter"],f.ctx(A));
    const pollId=/#(\d+)/.exec(poll.content)[1];
    f.run("poll",["vote",pollId,"2"],f.ctx(B));
    assert.match(f.run("poll",["results",pollId],f.ctx(A)).content,/Winter.*1/s);

    const suggestion=f.run("suggest",["add","Add","more","monsters"],f.ctx(A));
    const suggestionId=/#(\d+)/.exec(suggestion.content)[1];
    f.run("suggest",["vote",suggestionId,"up"],f.ctx(B));
    assert.match(f.run("suggest",["list"],f.ctx(A)).content,/score 1/);

    f.run("birthday",["set","02-29"],f.ctx(A));
    assert.match(f.run("birthday",[],f.ctx(A)).content,/02-29/);
    f.run("kudos",[`<@${B}>`],f.ctx(A));
    assert.match(f.run("karma",[`<@${B}>`],f.ctx(A)).content,/1 reputation/);
    assert.throws(()=>f.run("kudos",[`<@${B}>`],f.ctx(A)),/already given/i);

    f.run("customize",["title","Night","Owl"],f.ctx(A));
    f.run("customize",["color","#123abc"],f.ctx(A));
    assert.match(f.run("profile",[],f.ctx(A)).content,/Night Owl/);
    assert.match(f.run("achievements",[],f.ctx(A)).content,/Achievements/);
  }finally{f.close();}
});

test("auction bids escrow coins and transfer gear to the winning bidder at expiry",()=>{
  const f=fixture();
  try{
    const gearId=f.store.sql("INSERT INTO gear(user,item) VALUES(?,?)").run(A,"sword1").lastInsertRowid;
    f.store.sql("UPDATE players SET wallet=500 WHERE id=?").run(B);
    const listing=f.run("auction",["create",String(gearId),"100","1"],f.ctx(A));
    const auctionId=/#(\d+)/.exec(listing.content)[1];
    f.run("auction",["bid",auctionId,"150"],f.ctx(B));
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(B).wallet,350);
    assert.ok(f.game.locked(gearId));
    f.tick(3600001);
    f.run("auction",["browse"],f.ctx(A));
    assert.equal(f.store.sql("SELECT user FROM gear WHERE id=?").get(gearId).user,B);
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,150);
    assert.equal(f.store.sql("SELECT status FROM auctions WHERE id=?").get(auctionId).status,"sold");
    assert.ok(!f.game.locked(gearId));
  }finally{f.close();}
});


test("businesses and careers pay from the shared treasury without minting coins",()=>{
  const f=fixture();
  try{
    f.store.sql("UPDATE players SET wallet=50000 WHERE id=?").run(A);
    f.run("business",["buy","cafe"],f.ctx(A));
    assert.equal(f.game.economy.treasury(),10000);
    f.tick(3*3600000);
    f.run("business",["collect"],f.ctx(A));
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,40300);
    assert.equal(f.game.economy.treasury(),9700);
    f.run("career",["choose","barista"],f.ctx(A));
    f.run("career",["shift"],f.ctx(A));
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,40400);
    assert.equal(f.game.economy.treasury(),9600);
    assert.equal(f.store.sql("SELECT xp FROM player_jobs WHERE user=?").get(A).xp,10);
  }finally{f.close();}
});

test("guild raids spend guild treasury funds and distribute the reward to raiders",()=>{
  const f=fixture();
  try{
    f.store.sql("UPDATE players SET wallet=6000,global_xp=100000000 WHERE id=?").run(A);
    f.run("guild",["create","Raiders"],f.ctx(A));
    f.run("guild",["donate","5000"],f.ctx(A));
    f.run("guild",["raid","start"],f.ctx(A));
    const raid=f.store.sql("SELECT * FROM guild_raids WHERE status='active'").get();
    assert.equal(raid.reward_pool,5000);
    const result=f.run("guild",["raid","attack"],f.ctx(A));
    assert.match(result.content,/defeated/i);
    assert.equal(f.store.sql("SELECT status FROM guild_raids WHERE id=?").get(raid.id).status,"defeated");
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,6000);
    assert.equal(f.store.sql("SELECT bank FROM player_guilds").get().bank,0);
  }finally{f.close();}
});


test("businesses and careers pay from the shared treasury without minting coins",()=>{
  const f=fixture();
  try{
    f.store.sql("UPDATE players SET wallet=50000 WHERE id=?").run(A);
    f.run("business",["buy","cafe"],f.ctx(A));
    assert.equal(f.game.economy.treasury(),10000);
    f.tick(3*3600000);
    f.run("business",["collect"],f.ctx(A));
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,40300);
    assert.equal(f.game.economy.treasury(),9700);
    f.run("career",["choose","barista"],f.ctx(A));
    f.run("career",["shift"],f.ctx(A));
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,40400);
    assert.equal(f.game.economy.treasury(),9600);
    assert.equal(f.store.sql("SELECT xp FROM player_jobs WHERE user=?").get(A).xp,10);
  }finally{f.close();}
});

test("guild raids spend guild treasury funds and distribute the reward to raiders",()=>{
  const f=fixture();
  try{
    f.store.sql("UPDATE players SET wallet=6000,global_xp=100000000 WHERE id=?").run(A);
    f.run("guild",["create","Raiders"],f.ctx(A));
    f.run("guild",["donate","5000"],f.ctx(A));
    f.run("guild",["raid","start"],f.ctx(A));
    const raid=f.store.sql("SELECT * FROM guild_raids WHERE status='active'").get();
    assert.equal(raid.reward_pool,5000);
    const result=f.run("guild",["raid","attack"],f.ctx(A));
    assert.match(result.content,/defeated/i);
    assert.equal(f.store.sql("SELECT status FROM guild_raids WHERE id=?").get(raid.id).status,"defeated");
    assert.equal(f.store.sql("SELECT wallet FROM players WHERE id=?").get(A).wallet,6000);
    assert.equal(f.store.sql("SELECT bank FROM player_guilds").get().bank,0);
  }finally{f.close();}
});
