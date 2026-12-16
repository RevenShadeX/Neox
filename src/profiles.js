"use strict";
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
const path = require("node:path");
const { cleanName } = require("./text");
const { fetchImage } = require("./http");
GlobalFonts.registerFromPath(
  path.resolve(__dirname, "../assets/fonts/NeoxSans.ttf"),
  "NeoxSans",
);
class BoundedCache {
  constructor(limit = 64, clock = Date.now) {
    this.limit = limit;
    this.clock = clock;
    this.values = new Map();
  }
  get(key) {
    const item = this.values.get(key);
    if (!item) return undefined;
    if (item.expires <= this.clock()) {
      this.values.delete(key);
      return undefined;
    }
    this.values.delete(key);
    this.values.set(key, item);
    return item.value;
  }
  set(key, value, ttl) {
    this.values.delete(key);
    this.values.set(key, { value, expires: this.clock() + ttl });
    while (this.values.size > this.limit)
      this.values.delete(this.values.keys().next().value);
  }
}
function background() {
  const canvas = createCanvas(900, 360),
    c = canvas.getContext("2d");
  c.fillStyle = "#0b0b0f";
  c.fillRect(0, 0, 900, 360);
  const g = c.createLinearGradient(0, 0, 900, 360);
  g.addColorStop(0, "#240c12");
  g.addColorStop(0.5, "#111014");
  g.addColorStop(1, "#1a0b10");
  c.fillStyle = g;
  c.fillRect(0, 0, 900, 360);
  c.strokeStyle = "#48212a";
  c.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(660 + i * 45, 0);
    c.lineTo(420 + i * 45, 300);
    c.stroke();
  }
  c.fillStyle = "#b91c32";
  c.fillRect(0, 0, 900, 4);
  c.fillRect(0, 356, 900, 4);
  c.fillStyle = "#e04455";
  c.font = "bold 16px NeoxSans";
  c.fillText("N E O X  /  PROFILE", 30, 35);
  return canvas;
}
const sharedBackground = background();
function avatarURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      ["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}
class ProfileRenderer {
  constructor({
    fetcher = fetchImage,
    clock = Date.now,
    cacheSize = 64,
    maxConcurrent = 2,
    timeout = 2500,
  } = {}) {
    this.fetcher = fetcher;
    this.cache = new BoundedCache(cacheSize, clock);
    this.inflight = new Map();
    this.active = 0;
    this.maxConcurrent = maxConcurrent;
    this.timeout = timeout;
  }
  async avatar(value) {
    const url = avatarURL(value);
    if (!url) return null;
    const key = url.href,
      cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    if (this.inflight.has(key)) return this.inflight.get(key);
    if (this.inflight.size >= this.maxConcurrent) return null;
    const promise = (async () => {
      try {
        const response = await this.fetcher(key, {
          signal: AbortSignal.timeout(this.timeout),
          redirect: "error",
        });
        if (
          !response.ok ||
          !/^image\/(png|jpeg|webp|gif)(;|$)/i.test(
            response.headers.get("content-type") || "",
          )
        )
          throw Error("Avatar unavailable");
        if (Number(response.headers.get("content-length")) > 262144)
          throw Error("Avatar too large");
        const chunks = [];
        let size = 0;
        const reader = response.body.getReader();
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 262144) throw Error("Avatar too large");
            chunks.push(Buffer.from(value));
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
        const image = await loadImage(Buffer.concat(chunks, size));
        if (image.width > 512 || image.height > 512)
          throw Error("Avatar dimensions too large");
        this.cache.set(key, image, 600000);
        return image;
      } catch {
        this.cache.set(key, null, 30000);
        return null;
      }
    })();
    this.inflight.set(key, promise);
    try {
      return await promise;
    } finally {
      this.inflight.delete(key);
    }
  }
  async render(profile, identity = {}) {
    if (this.active >= this.maxConcurrent) return null;
    this.active++;
    let canvas;
    try {
      const avatar = await this.avatar(identity.avatarURL);
      canvas = createCanvas(900, 360);
      const c = canvas.getContext("2d");
      c.drawImage(sharedBackground, 0, 0);
      const glow = c.createRadialGradient(108, 157, 10, 108, 157, 160);
      glow.addColorStop(0, "rgba(224,68,85,.20)"); glow.addColorStop(1, "rgba(224,68,85,0)");
      c.fillStyle = glow; c.fillRect(0, 0, 300, 320);
      const name = cleanName(identity.displayName || profile.displayName);
      c.save();
      c.beginPath();
      c.arc(108, 157, 76, 0, Math.PI * 2);
      c.clip();
      if (avatar) c.drawImage(avatar, 32, 81, 152, 152);
      else {
        c.fillStyle = "#32131b";
        c.fillRect(32, 81, 152, 152);
        c.font = "bold 54px NeoxSans";
        c.fillStyle = "#ffe1e5";
        c.textAlign = "center";
        c.fillText([...name][0] || "N", 108, 176);
      }
      c.restore();
      c.strokeStyle = /^#[0-9a-f]{6}$/i.test(profile.accentColor || "") ? profile.accentColor : (profile.rank <= 3 || profile.level >= 50 ? "#d6ad65" : "#b91c32");
      c.lineWidth = 3;
      c.beginPath();
      c.arc(108, 157, 78, 0, Math.PI * 2);
      c.stroke();
      const text = (value, x, y, size = 16, color = "#e3dde0") => {
        c.fillStyle = color;
        c.font = `${size}px NeoxSans`;
        const label = String(value);
        const maxWidth = x === 215 ? (y === 194 ? 370 : y === 226 ? 280 : 640) : y === 348 && x === 30 && profile.pendingRewards ? 600 : 870 - x;
        let fontSize = size;
        while (c.measureText(label).width > maxWidth && fontSize > 9) { fontSize--; c.font = `${fontSize}px NeoxSans`; }
        c.fillText(label, x, y, maxWidth);
      };
      c.font = "bold 30px NeoxSans";
      let label = profile.title ? `${name} • ${cleanName(profile.title)}` : name;
      while (c.measureText(label).width > 490 && label.length > 1)
        label = label.slice(0, -2) + "…";
      c.fillStyle = "#fff1f2";
      c.fillText(label, 215, 78);
      text(`LEVEL ${profile.level}`, 730, 35, 20, "#f2a4ae");
      text(
        `${profile.current.toLocaleString("en-US")} / ${profile.required.toLocaleString("en-US")} XP`,
        215,
        118,
        17,
      );
      text(
        `${profile.percent.toFixed(2)}% complete${profile.capped ? " • XP CAP" : ""}`,
        650,
        118,
        14,
        "#bda4a9",
      );
      c.fillStyle = "#332025";
      c.fillRect(215, 137, 645, 18);
      const width = 645 * Math.max(0, Math.min(1, profile.percent / 100));
      if (width > 0) {
        const glow = c.createLinearGradient(215, 0, 860, 0);
        glow.addColorStop(0, "#861529");
        glow.addColorStop(1, "#e04455");
        c.fillStyle = glow;
        c.fillRect(215, 137, width, 18);
        c.fillStyle = "rgba(255,255,255,.22)";
        c.fillRect(215, 137, width, 4);
      }
      text(
        `Neo Coins: ${profile.wallet.toLocaleString("en-US")}`,
        215,
        194,
        21,
        "#fff0f1",
      );
      text(
        `Bank: ${profile.bank.toLocaleString("en-US")}`,
        605,
        194,
        16,
        "#bfaeb1",
      );
      text(
        `Global Rank: #${profile.rank.toLocaleString("en-US")}`,
        215,
        226,
        16,
      );
      text(
        `Total XP: ${profile.total.toLocaleString("en-US")}`,
        510,
        226,
        16,
        "#cda8af",
      );
      text(
        `Hunts: ${profile.hunts.toLocaleString("en-US")}   |   Battles: ${profile.battles.toLocaleString("en-US")}   |   Wins: ${(profile.wins || 0).toLocaleString("en-US")}`,
        215,
        263,
        14,
        "#b9a9ad",
      );
      c.fillStyle = "#1d151d"; c.beginPath(); c.roundRect(215, 283, 645, 51, 12); c.fill();
      c.strokeStyle = "#69303c"; c.lineWidth = 1; c.stroke();
      text("NEXT LEVEL", 233, 302, 12, "#a5a1b1");
      text(profile.capped ? "MAX LEVEL" : (Math.max(0, profile.required - profile.current).toLocaleString("en-US") + " XP TO GO"), 233, 322, 18, "#fff1f2");
      text("RANK  #" + profile.rank.toLocaleString("en-US"), 696, 315, 18, "#f2a4ae");
      const equipped = profile.equipment || [];
      text(["weapon", "armor"].map(slot => `${slot.toUpperCase()}: ${equipped.find(g => g.slot === slot)?.name || "None"}`).join("  •  "), 30, 348, 11, "#cda8af");
      if (profile.pendingRewards)
        text(
          `Pending rewards: ${profile.pendingRewards.toLocaleString("en-US")}`,
          650,
          348,
          11,
          "#e47786",
        );
      return await canvas.encode("png");
    } finally {
      if (canvas) {
        canvas.width = 1;
        canvas.height = 1;
      }
      this.active--;
    }
  }
}
module.exports = { ProfileRenderer, BoundedCache, avatarURL };
