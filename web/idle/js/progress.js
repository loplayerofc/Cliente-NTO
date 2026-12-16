// Um slot por origem. O espelho síncrono cobre o fechamento antes do commit do IndexedDB.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./elemental.js"),require("./boss-core.js"),require("./shinobi-system.js"));
  else root.IdleProgress = factory(root.Elemental,root.BossCore,root.ShinobiSystem);
})(typeof self !== "undefined" ? self : this, function (EL, BC, S) {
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

  function object(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function time(v) { return Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER; }
  function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
  function item(v) {
    return object(v) && natural(v.sid) && v.sid > 0 && natural(v.count) && v.count > 0 &&
      ["normal","comum","incomum","uncommon","raro","rare","epico","epic","lendario","legendary"].includes(v.rarity);
  }
  function decode(raw) {
    try {
      if (typeof raw !== "string" || raw.length > 2000000) return null;
      var s = JSON.parse(raw), c=s.character, t=c.tree, g=s.game, inv=s.inv;
      if (s.version !== 1 || !natural(s.time) || !object(s.positions) ||
          typeof c.name !== "string" || !c.name.trim() || c.name.length > 100 ||
          !S.RANKS.includes(c.rank) || !Array.isArray(c.addons) || !c.addons.every(natural) ||
          (c.level !== undefined && (!natural(c.level) || c.level < 8)) ||
          (c.xp !== undefined && (!natural(c.xp) || c.xp >= 100 + ((c.level || 8)-8)*35)) ||
          !object(t.counters) || !["etapas","sagas","ranks"].every(function(k){return natural(t.counters[k]);}) ||
          !natural(t.spent) || !natural(t.pp) || !natural(t.respecs) ||
          !object(t.unlocked) || !Object.keys(t.unlocked).every(function(k){
            return own(S.NODE_BY_ID,k) && typeof t.unlocked[k] === "boolean";
          }) ||
          !Array.isArray(t.elements) || t.elements.length !== 2 || t.elements[0] === t.elements[1] ||
          !t.elements.every(function(e){return S.ELEMENTS.includes(e);}) ||
          !["ativa","passiva"].every(function(type){
            var ids=t.equipped[type];
            return Array.isArray(ids) && ids.length <= S.EQUIP_SLOTS[type] &&
              new Set(ids).size===ids.length && ids.every(function(id){
                return typeof id === "string" && own(S.NODE_BY_ID,id) &&
                  S.NODE_BY_ID[id].kind==="fusao" && S.NODE_BY_ID[id].type===type && t.unlocked[id]===true;
              });
          }) ||
          !natural(inv.capacity) || inv.capacity < 1 || inv.capacity > 1000 ||
          !Array.isArray(inv.slots) || inv.slots.length !== inv.capacity ||
          !inv.slots.every(function(v){return v===null || item(v);}) || !natural(inv.gold) ||
          (inv.gear !== undefined && (!object(inv.gear) || !Object.keys(inv.gear).every(function(k){
            return ["arma","armadura","acessorio"].includes(k) && item(inv.gear[k]) && inv.gear[k].count===1;
          }))) ||
          ![g.run.sagaIndex,g.run.missionIndex,g.run.count,g.kills,g.deaths].every(natural) ||
          g.run.missionIndex>=5 ||
          ![g.hp,g.now,g.nextMoveAt,g.nextSpawnAt,g.nextAttackAt,g.nextRegenAt].every(time) ||
          !object(g.skillReadyAt) || !Object.keys(g.skillReadyAt).every(function(k){return own(S.NODE_BY_ID,k)&&time(g.skillReadyAt[k]);}) ||
          typeof g.hunt !== "boolean" || (g.buffPending !== undefined && typeof g.buffPending !== "boolean")) return null;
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

  var BACKUP=KEY+".backup.", LATEST=KEY+".backup-latest";
  async function readCopies() {
    var copies=[];
    try { copies.push(localStorage.getItem(KEY)); } catch (_) {}
    if(db){
      try {
        copies.push(await new Promise(function(resolve,reject){
          var req=db.transaction("saves").objectStore("saves").get(KEY);
          req.onsuccess=function(){resolve(req.result);};req.onerror=reject;
        }));
      } catch (_) { db=null; }
    }
    return copies.filter(function(raw){return typeof raw==="string";});
  }
  async function persist(entries){
    var mirrored=false,committed=false;
    try {
      entries.forEach(function(entry){localStorage.setItem(entry[0],entry[1]);});
      mirrored=true;
    } catch (_) {}
    if(db){
      try {
        await new Promise(function(resolve,reject){
          var tx=db.transaction("saves","readwrite"), store=tx.objectStore("saves");
          tx.oncomplete=resolve;tx.onabort=tx.onerror=reject;
          entries.forEach(function(entry){store.put(entry[1],entry[0]);});
        });
        committed=true;
      } catch (_) {}
    }
    return mirrored||committed;
  }
  // Cópias exatas, inclusive ilegíveis, em chaves históricas nunca apagadas.
  async function archive(previous) {
    var copies=await readCopies();
    if(previous)copies.unshift(snapshot(previous));
    copies=Array.from(new Set(copies));
    if(!copies.length)return;
    var raw=JSON.stringify({time:Date.now(),copies:copies});
    var key=BACKUP+Date.now()+"."+Math.random().toString(36).slice(2);
    if(!await persist([[key,raw],[LATEST,key]]))
      throw new Error("Não foi possível preservar o backup. A partida atual não foi substituída.");
  }
  async function latestBackup(){
    var records=[];
    try{
      records.push(localStorage.getItem(localStorage.getItem(LATEST)));
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i);
        if(k&&k.indexOf(BACKUP)===0)records.push(localStorage.getItem(k));
      }
    }catch(_){}
    if(db){
      try{
        records.push(await new Promise(function(resolve,reject){
          var store=db.transaction("saves").objectStore("saves"), req=store.get(LATEST);
          req.onerror=reject;
          req.onsuccess=function(){
            if(!req.result)return resolve(null);
            var r=store.get(req.result);r.onsuccess=function(){resolve(r.result);};r.onerror=reject;
          };
        }));
      }catch(_){}
    }
    var record=records.flatMap(function(raw){
      try{var r=JSON.parse(raw);return r&&natural(r.time)&&Array.isArray(r.copies)?[r]:[];}catch(_){return [];}
    }).sort(function(a,b){return b.time-a.time;})[0];
    return record ? record.copies.find(function(raw){return decode(raw);}) || record.copies[0] : null;
  }
  async function load() {
    await open();
    var copies=await readCopies();
    var best=copies.map(decode).filter(Boolean).sort(function(a,b){return b.time-a.time;})[0];
    if(!best&&copies.length)throw new Error("Partida ilegível. O original foi preservado.");
    if(best&&copies.some(function(raw){return !decode(raw);}))await archive();
    return best;
  }
  async function replace(g,previous) {
    var raw=snapshot(g);
    if(!decode(raw))throw new Error("Partida inválida após restauração.");
    await archive(previous);
    if(!await persist([[KEY,raw]]))throw new Error("Não foi possível gravar a partida importada.");
  }

  function save(g, warn) {
    var raw = snapshot(g), mirrored = false;
    if(!decode(raw))return warn();
    try { localStorage.setItem(KEY, raw); mirrored = true; } catch (_) {}
    function failed() { if (!mirrored) warn(); }
    if (!db) return failed();
    try {
      var tx = db.transaction("saves", "readwrite");
      tx.onabort = failed;
      tx.objectStore("saves").put(raw, KEY);
    } catch (_) { failed(); }
  }

  return { snapshot: snapshot, decode: decode, restore: restore, load: load, save: save, replace: replace, latestBackup: latestBackup };
});
