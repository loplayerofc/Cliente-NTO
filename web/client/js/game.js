// ============================================================
// Narutibia Web — Lógica do jogo (demo mode + hooks p/ servidor real)
// ============================================================
(function () {
  "use strict";

  var DIRS = {
    north: { x: 0, y: -1 }, south: { x: 0, y: 1 },
    west: { x: -1, y: 0 }, east: { x: 1, y: 0 },
    northwest: { x: -1, y: -1 }, northeast: { x: 1, y: -1 },
    southwest: { x: -1, y: 1 }, southeast: { x: 1, y: 1 }
  };

  var MONSTER_TYPES = [
    { name: "Slime", color: "#3ddc3d", hp: 60, dmg: [2, 8], xp: 20 },
    { name: "Rat", color: "#9a9a9a", hp: 40, dmg: [1, 6], xp: 15 },
    { name: "Wolf", color: "#5a6b7a", hp: 120, dmg: [5, 15], xp: 45 },
    { name: "Bandit", color: "#c0392b", hp: 200, dmg: [8, 22], xp: 80 },
    { name: "Orochimaru", color: "#8e44ad", hp: 800, dmg: [20, 50], xp: 400 }
  ];

  var NPCS = [
    { name: "Hokage", x: 60, y: 56, color: "#f39c12" },
    { name: "Iruka", x: 57, y: 64, color: "#3498db" },
    { name: "Sakura", x: 64, y: 63, color: "#e91e63" }
  ];

  function xpForLevel(level) {
    // Fórmula clássica Tibia: 50/3 * (level^3 - 6*level^2 + 17*level - 12)
    var l = level;
    return Math.floor((50 / 3) * (l * l * l - 6 * l * l + 17 * l - 12));
  }

  function Game() {
    // mundo real (nowo.otbm extraído) tem prioridade sobre o mapa demo
    this.world = (window.NarutibiaWorld && window.NarutibiaWorld.ready) ? window.NarutibiaWorld : null;
    this.npcs = this.world ? [] : NPCS;
    this.map = this.world ? null : new window.NarutibiaMap.DemoMap(window.NARUTIBIA_CONFIG.render.demoMapSize);
    this.player = null;
    this.creatures = [];   // monstros
    this.floaters = [];    // textos flutuantes de dano
    this.chatLog = [];
    this.running = false;
    this.tick = 0;
    this.onEvent = function () {}; // UI assina aqui
  }

  Game.prototype.spawnPlayer = function (name, vocationId, level) {
    var voc = null;
    (window.NARUTIBIA_VOCATIONS || []).forEach(function (v) {
      if (v.id === vocationId) voc = v;
    });
    voc = voc || { name: "Uzumaki Naruto", gainhp: 200, gainmana: 215, gaincap: 20 };
    var baseHp = 185 + (level - 8) * voc.gainhp;
    var baseMp = 90 + (level - 8) * voc.gainmana;
    this.player = {
      id: 1, name: name, vocation: voc, vocationId: vocationId,
      x: 60, y: 60, z: 7, dir: "south",
      level: level, xp: xpForLevel(level),
      hp: baseHp, hpMax: baseHp,
      mp: baseMp, mpMax: baseMp,
      cap: 470 + (level - 8) * voc.gaincap, capUsed: 32,
      soul: 100, stamina: 2520,
      skills: { fist: 10, sword: 10, club: 10, axe: 10, distance: 10, shielding: 10, fishing: 10, magic: 0 },
      inventory: [
        { slot: "head", name: "Protetor de Testa", icon: "🎩" },
        { slot: "necklace", name: "Colar da Aldeia", icon: "📿" },
        { slot: "backpack", name: "Mochila Shinobi", icon: "🎒" },
        { slot: "armor", name: "Colete de Konoha", icon: "🦺" },
        { slot: "right", name: "Kunai", icon: "🗡️" },
        { slot: "left", name: "Escudo de Madeira", icon: "🛡️" },
        { slot: "ring", name: "Anel de Chakra", icon: "💍" },
        { slot: "boots", name: "Sandálias Ninja", icon: "🥾" }
      ]
    };
    if (this.world) {
      var wcfg = window.NARUTIBIA_CONFIG.world || {};
      var spawn = this.world.findSpawn(wcfg.spawnX || 2050, wcfg.spawnY || 1400, wcfg.spawnZ || 7);
      this.player.x = spawn.x;
      this.player.y = spawn.y;
      this.player.z = spawn.z;
    }
    this._spawnMonsters();
    this._pushChat("all", "Sistema", "Bem-vindo ao Narutibia Web (demo)! Use WASD/setas para andar.", "#ffd93d");
    this._pushChat("all", "Sistema", "Conecte o gateway + servidor OT para jogar online.", "#9ecbff");
  };

  Game.prototype._spawnMonsters = function () {
    this.creatures = [];
    var p = this.player;
    var spots;
    if (this.world && p) {
      // anel ao redor do jogador em tiles andáveis
      spots = [];
      var offs = [[6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, -5], [5, -5], [-5, 5], [9, 2], [-9, -2]];
      for (var oi = 0; oi < offs.length; oi++) {
        var s2 = this.world.findSpawn(p.x + offs[oi][0], p.y + offs[oi][1], p.z || 7);
        spots.push([s2.x, s2.y]);
      }
    } else {
      spots = [[52, 40], [70, 42], [42, 72], [76, 66], [30, 36], [90, 88], [40, 28], [82, 30]];
    }
    for (var i = 0; i < spots.length; i++) {
      var t = MONSTER_TYPES[i % MONSTER_TYPES.length];
      this.creatures.push({
        id: 100 + i, name: t.name, color: t.color,
        x: spots[i][0], y: spots[i][1], dir: "south",
        hp: t.hp, hpMax: t.hp, dmg: t.dmg, xp: t.xp,
        wanderTimer: Math.random() * 2000, dead: false, respawnAt: 0
      });
    }
  };

  Game.prototype._pushChat = function (channel, name, text, color) {
    this.chatLog.push({ channel: channel, name: name, text: text, color: color || "#fff", time: Date.now() });
    if (this.chatLog.length > 200) this.chatLog.shift();
    this.onEvent("chat", this.chatLog[this.chatLog.length - 1]);
  };

  Game.prototype.tryMove = function (dir) {
    var p = this.player;
    if (!p || p.hp <= 0) return;
    var d = DIRS[dir];
    if (!d) return;
    p.dir = dir;
    var nx = p.x + d.x, ny = p.y + d.y;
    if (this.isWalkable(nx, ny)) {
      p.x = nx; p.y = ny;
      this.onEvent("moved", p);
      // tenta atacar monstro adjacente ao andar em direção a ele
      this._maybeAttack();
    } else {
      this.onEvent("blocked", p);
    }
  };

  Game.prototype.isWalkable = function (x, y) {
    if (this.world) {
      var z = this.player ? this.player.z : 7;
      return this.world.walkable(x, y, z);
    }
    return this.map.walkable(x, y);
  };

  Game.prototype.colorAt = function (x, y) {
    if (this.world) return this.world.colorAt(x, y, this.player ? this.player.z : 7);
    return "#2d5a22";
  };

  Game.prototype._maybeAttack = function () {
    var p = this.player;
    for (var i = 0; i < this.creatures.length; i++) {
      var c = this.creatures[i];
      if (c.dead) continue;
      var dist = Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y));
      if (dist <= 1) { this.attack(c.id); return; }
    }
  };

  Game.prototype.attack = function (targetId) {
    var p = this.player;
    var target = null;
    for (var i = 0; i < this.creatures.length; i++)
      if (this.creatures[i].id === targetId) target = this.creatures[i];
    if (!target || target.dead || p.hp <= 0) return;
    var dmg = 8 + Math.floor(Math.random() * 18) + (p.skills.sword - 10);
    dmg = Math.max(1, dmg);
    target.hp -= dmg;
    this.floaters.push({ x: target.x, y: target.y, text: "-" + dmg, color: "#ff5252", born: Date.now() });
    this.onEvent("damage", { target: target, dmg: dmg, by: "player" });
    if (target.hp <= 0) {
      target.dead = true;
      target.respawnAt = Date.now() + 8000;
      p.xp += target.xp;
      this.floaters.push({ x: p.x, y: p.y, text: "+" + target.xp + " XP", color: "#ffd93d", born: Date.now() });
      this._pushChat("all", "Sistema", "Você matou um " + target.name + " e ganhou " + target.xp + " de experiência.", "#7CFC00");
      this._checkLevelUp();
    }
  };

  Game.prototype._checkLevelUp = function () {
    var p = this.player;
    var next = xpForLevel(p.level + 1);
    if (p.xp >= next) {
      p.level++;
      p.hpMax += p.vocation.gainhp;
      p.mpMax += p.vocation.gainmana;
      p.hp = p.hpMax; p.mp = p.mpMax;
      this._pushChat("all", "Sistema", "LEVEL UP! Você agora é level " + p.level + ".", "#ffd93d");
      this.onEvent("levelup", p);
    }
  };

  Game.prototype.say = function (text, channel) {
    channel = channel || "all";
    if (!text.trim()) return;
    this._pushChat(channel, this.player.name, text, "#ffffff");
    // eco de NPCs demo
    var self = this;
    if (Math.random() < 0.4) {
      setTimeout(function () {
        var replies = ["Olá, jovem shinobi!", "Cuidado com os bandidos ao norte.", "A Vila da Folha precisa de você!", "Treine suas habilidades antes de lutar."];
        self._pushChat(channel, "Iruka", replies[Math.floor(Math.random() * replies.length)], "#9ecbff");
      }, 1200);
    }
  };

  Game.prototype.update = function (dt) {
    if (!this.player) return;
    this.tick += dt;
    var p = this.player;
    // regen
    if (this.tick % 1000 < dt) {
      if (p.hp > 0 && p.hp < p.hpMax) p.hp = Math.min(p.hpMax, p.hp + Math.ceil(p.hpMax * 0.02));
      if (p.mp < p.mpMax) p.mp = Math.min(p.mpMax, p.mp + Math.ceil(p.mpMax * 0.03));
    }
    // monstros: wander + persegue/ataca
    for (var i = 0; i < this.creatures.length; i++) {
      var c = this.creatures[i];
      if (c.dead) {
        if (Date.now() > c.respawnAt) {
          c.dead = false; c.hp = c.hpMax;
          var spawn = this.world
            ? this.world.findSpawn(p.x + (Math.random() * 20 - 10) | 0, p.y + (Math.random() * 20 - 10) | 0, p.z || 7)
            : { x: 60, y: 60 };
          c.x = spawn.x; c.y = spawn.y;
        }
        continue;
      }
      var dist = Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y));
      if (dist <= 6 && p.hp > 0) {
        // persegue
        if (this.tick % 700 < dt) {
          var dx = Math.sign(p.x - c.x), dy = Math.sign(p.y - c.y);
          var nx = c.x + dx, ny = c.y + dy;
          if (dist > 1 && this.isWalkable(nx, ny)) { c.x = nx; c.y = ny; }
          else if (dist <= 1) {
            var dmg = c.dmg[0] + Math.floor(Math.random() * (c.dmg[1] - c.dmg[0]));
            p.hp -= dmg;
            this.floaters.push({ x: p.x, y: p.y, text: "-" + dmg, color: "#ff9800", born: Date.now() });
            this.onEvent("damage", { target: p, dmg: dmg, by: c.name });
            if (p.hp <= 0) {
              p.hp = 0;
              this._pushChat("all", "Sistema", "Você morreu! Renascendo na vila...", "#ff5252");
              var self = this;
              setTimeout(function () {
                p.x = 60; p.y = 60; p.hp = p.hpMax; p.mp = p.mpMax;
                self.onEvent("respawn", p);
              }, 2000);
            }
          }
        }
      } else {
        // wander
        c.wanderTimer -= dt;
        if (c.wanderTimer <= 0) {
          c.wanderTimer = 1500 + Math.random() * 2500;
          var dirs = ["north", "south", "east", "west"];
          var d = DIRS[dirs[Math.floor(Math.random() * dirs.length)]];
          var wx = c.x + d.x, wy = c.y + d.y;
          if (this.isWalkable(wx, wy)) { c.x = wx; c.y = wy; c.dir = dirs[0]; }
        }
      }
    }
    // limpa floaters antigos
    var now = Date.now();
    this.floaters = this.floaters.filter(function (f) { return now - f.born < 1200; });
  };


  Game.prototype.xpForLevel = xpForLevel;

  window.NarutibiaGame = Game;
})();
