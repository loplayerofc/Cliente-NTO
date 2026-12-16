// Um slot por origem. O espelho síncrono cobre o fechamento antes do commit do IndexedDB.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./elemental.js"),require("./boss-core.js"));
  else root.IdleProgress = factory(root.Elemental,root.BossCore);
})(typeof self !== "undefined" ? self : this, function (EL, BC) {
  "use strict";

  var KEY = "narutibia.idle.v1";
  var fields = ["run", "hp", "hunt", "kills", "deaths", "now", "nextAttackAt",
    "nextMoveAt", "nextSpawnAt", "nextRegenAt", "skillReadyAt", "buffPending"];

  function snapshot(g) {
    var w = g.adventureWorld || g.world;
    var data = { version: 1, time: Date.now(), character: g.character, inv: g.inv,
      floor: w.floorId, resource:g.resource || null, positions: {}, game: {} };
    Object.keys(w.floors).forEach(function (id) {
      data.positions[id] = (id === w.floorId ? w : w.floors[id]).player;
    });
    fields.forEach(function (key) { data.game[key] = g[key]; });
    data.game.elemental = g.elemental;
    if(g.recoveryUntil)data.game.recoveryUntil=g.recoveryUntil;
    if(BC&&g.boss)data.game.boss=BC.snapshot(g);
    if (g.wonsr) {
      data.cooldown = {};
      Object.keys(g.wonsr.cooldown).forEach(function (key) {
        if (g.wonsr.cooldown[key] > g.now) data.cooldown[key] = g.wonsr.cooldown[key];
      });
    }
    return JSON.stringify(data);
  }

  function natural(n) { return Number.isSafeInteger(n) && n >= 0; }

  function decode(raw) {
    try {
      var s = JSON.parse(raw);
      var t = s.character.tree, g = s.game, inv = s.inv;
      if (s.version !== 1 || !natural(s.time) || !s.positions ||
          typeof s.character.name !== "string" || !Array.isArray(s.character.addons) ||
          !t.counters || !t.unlocked || !Array.isArray(t.elements) ||
          !Array.isArray(t.equipped.ativa) || !Array.isArray(t.equipped.passiva) ||
          !Array.isArray(inv.slots) || inv.slots.length !== inv.capacity || !natural(inv.gold) ||
          ![g.run.sagaIndex, g.run.missionIndex, g.run.count, g.kills, g.deaths].every(natural) ||
          ![g.hp, g.now, g.nextMoveAt, g.nextSpawnAt, g.nextAttackAt, g.nextRegenAt].every(Number.isFinite) ||
          !g.skillReadyAt || typeof g.hunt !== "boolean") return null;
      return s;
    } catch (_) { return null; }
  }

  function restore(g, s, MC, WC) {
    fields.forEach(function (key) { g[key] = s.game[key]; });
    g.hp = Math.max(1, Math.min(g.hpMax, g.hp));
    // O campo é opcional: partidas v1 anteriores mantêm o comportamento original.
    g.elemental=EL.restore(s.game.elemental,g.now,g.hpMax);
    if (s.resource && g.wonsr && g.wonsr.points.some(function(p){return p.id===s.resource.id && p.floor===s.resource.floor;})) g.resource = s.resource;
    var w = g.world;
    if (g.wonsr && s.cooldown) {
      g.wonsr.points.forEach(function (point) {
        var until = s.cooldown[point.key];
        if (Number.isFinite(until) && until > g.now) g.wonsr.cooldown[point.key] = until;
      });
    }
    Object.keys(w.floors).forEach(function (id) {
      var f = id === w.floorId ? w : w.floors[id];
      var p = s.positions[id];
      if (p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
          MC.isWalkable(f.region, p.x, p.y) && (g.wonsr || MC.componentAt(f.region, p.x, p.y) === f.comp) &&
          !WC.occupied(f, p.x, p.y)) {
        f.player = { x: p.x, y: p.y };
        f.comp = MC.componentAt(f.region, p.x, p.y);
      }
    });
    if (Object.prototype.hasOwnProperty.call(w.floors, s.floor)) WC.changeFloor(w, s.floor);
    if(BC)BC.restore(g,s.game.boss);
    var rest=s.game.recoveryUntil;
    if(g.hunt&&w.floorId==="z7"&&WC.isSafeZone(w,w.player.x,w.player.y)&&
       Number.isFinite(rest)&&rest>0)g.recoveryUntil=Math.min(rest,g.now+12000);
    else g.recoveryUntil=0;
  }

  var db;
  function open() {
    return new Promise(function (resolve) {
      var request;
      try { request = indexedDB.open("narutibia-idle", 1); }
      catch (_) { resolve(); return; }
      request.onupgradeneeded = function () { request.result.createObjectStore("saves"); };
      request.onerror = request.onblocked = function () { resolve(); };
      request.onsuccess = function () {
        db = request.result;
        db.onversionchange = function () { db.close(); db = null; };
        resolve();
      };
    });
  }

  async function load() {
    await open();
    var copies = [];
    try { copies.push(localStorage.getItem(KEY)); } catch (_) {}
    if (db) {
      try {
        copies.push(await new Promise(function (resolve, reject) {
          var req = db.transaction("saves").objectStore("saves").get(KEY);
          req.onsuccess = function () { resolve(req.result); };
          req.onerror = reject;
        }));
      } catch (_) { db = null; }
    }
    var best = copies.map(decode).filter(Boolean).sort(function (a, b) { return b.time - a.time; })[0];
    if (!best && copies.some(Boolean)) throw new Error("Partida ilegível. O original foi preservado.");
    return best;
  }

  function save(g, warn) {
    var raw = snapshot(g), mirrored = false;
    try { localStorage.setItem(KEY, raw); mirrored = true; } catch (_) {}
    function failed() { if (!mirrored) warn(); }
    if (!db) return failed();
    try {
      var tx = db.transaction("saves", "readwrite");
      tx.onabort = failed;
      tx.objectStore("saves").put(raw, KEY);
    } catch (_) { failed(); }
  }

  return { snapshot: snapshot, decode: decode, restore: restore, load: load, save: save };
});
