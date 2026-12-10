// ============================================================
// Narutibia Web — Interface (telas, HUD, canvas, chat)
// ============================================================
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  var SKILL_LABELS = {
    fist: "Punho", sword: "Espada", club: "Clava", axe: "Machado",
    distance: "Distância", shielding: "Defesa", fishing: "Pesca", magic: "Magia"
  };

  function UI() {
    this.game = null;
    this.canvas = null;
    this.ctx = null;
    this.minimap = null;
    this.mctx = null;
    this.chatTab = "all";
    this.lastFrame = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._hudTimer = 0;
    this._chatDirty = true;
    this._vocationPick = null;
  }

  // ---------- Telas ----------
  UI.prototype.show = function (screenId) {
    ["screen-login", "screen-chars", "screen-game"].forEach(function (id) {
      $(id).classList.toggle("hidden", id !== screenId);
    });
  };

  UI.prototype.setStatus = function (online, text) {
    var dot = $("status-dot"), label = $("status-label");
    if (!dot) return;
    dot.className = "dot " + (online ? "online" : "offline");
    label.textContent = text;
  };

  UI.prototype.renderCharacters = function (characters, onPlay) {
    var list = $("char-list");
    list.innerHTML = "";
    characters.forEach(function (ch) {
      var card = el("div", "char-card");
      card.appendChild(el("div", "char-name", ch.name));
      card.appendChild(el("div", "char-meta", "Level " + ch.level + " • " + (ch.world || "Wonsr")));
      var btn = el("button", "btn btn-primary", "▶ Jogar");
      btn.onclick = function () { onPlay(ch); };
      card.appendChild(btn);
      list.appendChild(card);
    });
    if (!characters.length) {
      list.appendChild(el("p", "muted", "Nenhum personagem nesta conta. Crie um na AAC ou use o modo demo."));
    }
  };

  UI.prototype.setVocationPicker = function (onPick) {
    this._vocationPick = onPick;
    this.renderVocations();
  };

  UI.prototype.renderVocations = function () {
    var grid = $("vocation-grid");
    var searchEl = $("vocation-search");
    var search = (searchEl && searchEl.value ? searchEl.value : "").toLowerCase();
    var onPick = this._vocationPick || function () {};
    grid.innerHTML = "";
    (window.NARUTIBIA_VOCATIONS || [])
      .filter(function (v) { return v.id !== 0 && v.name.toLowerCase().indexOf(search) >= 0; })
      .forEach(function (v) {
        var card = el("button", "voc-card");
        card.type = "button";
        card.appendChild(el("span", "voc-name", v.name));
        card.appendChild(el("span", "voc-stats", "HP +" + v.gainhp + " • MP +" + v.gainmana + " • Cap +" + v.gaincap));
        card.onclick = function () { onPick(v); };
        grid.appendChild(card);
      });
  };

  // ---------- HUD ----------
  UI.prototype.bindGame = function (game) {
    this.game = game;
    this.canvas = $("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.minimap = $("minimap-canvas");
    this.mctx = this.minimap.getContext("2d");
    this._bindChat();
    this._bindPanels();
    this._bindHotbar();
    this._bindCanvasClick();
    this._resize();
    window.addEventListener("resize", this._resize.bind(this));
    // primeiro HUD imediato (não espera o próximo tick)
    this.refreshHUD();
    this._renderChat();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  };

  UI.prototype._resize = function () {
    var c = this.canvas;
    if (!c || !c.parentElement) return;
    var box = c.parentElement.getBoundingClientRect();
    c.width = Math.max(480, Math.floor(box.width));
    c.height = Math.max(360, Math.floor(box.height));
  };

  UI.prototype._bindChat = function () {
    var self = this;
    Array.prototype.forEach.call(document.querySelectorAll(".chat-tab"), function (tab) {
      tab.onclick = function () {
        self.chatTab = tab.dataset.channel;
        Array.prototype.forEach.call(document.querySelectorAll(".chat-tab"), function (t) {
          t.classList.toggle("active", t === tab);
        });
        self._chatDirty = true;
        self._renderChat();
      };
    });
    $("chat-send").onclick = function () { self._sendChat(); };
    $("chat-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") self._sendChat();
      e.stopPropagation();
    });
  };

  UI.prototype._sendChat = function () {
    var input = $("chat-input");
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    var net = window.NarutibiaNet;
    if (net && !net.demoMode) {
      net.send({ type: "say", text: text, channel: this.chatTab });
    }
    this.game.say(text, this.chatTab);
    this._chatDirty = true;
  };

  UI.prototype._bindPanels = function () {
    $("toggle-inventory").onclick = function () {
      $("panel-inventory").classList.toggle("hidden");
    };
    $("toggle-skills").onclick = function () {
      $("panel-skills").classList.toggle("hidden");
    };
  };

  UI.prototype._bindHotbar = function () {
    var bar = $("hotbar");
    bar.innerHTML = "";
    for (var i = 1; i <= 12; i++) {
      var slot = el("div", "hotbar-slot", "F" + i);
      slot.title = "Slot de atalho F" + i;
      bar.appendChild(slot);
    }
  };

  // ---------- Câmera / conversão tela <-> tile ----------
  UI.prototype.camera = function () {
    var cfg = window.NARUTIBIA_CONFIG.render;
    var p = this.game.player;
    var size = cfg.tileSize;
    var cols = Math.ceil(this.canvas.width / size);
    var rows = Math.ceil(this.canvas.height / size);
    return {
      x: p.x - Math.floor(cols / 2),
      y: p.y - Math.floor(rows / 2),
      cols: cols,
      rows: rows,
      size: size,
    };
  };

  UI.prototype._bindCanvasClick = function () {
    var self = this;
    this.canvas.addEventListener("click", function (e) {
      var p = self.game.player;
      if (!p) return;
      var rect = self.canvas.getBoundingClientRect();
      var scaleX = self.canvas.width / rect.width;
      var scaleY = self.canvas.height / rect.height;
      var cam = self.camera();
      var tx = cam.x + Math.floor(((e.clientX - rect.left) * scaleX) / cam.size);
      var ty = cam.y + Math.floor(((e.clientY - rect.top) * scaleY) / cam.size);
      // atacar criatura clicada, se houver
      var clicked = null;
      self.game.creatures.forEach(function (c) {
        if (!c.dead && c.x === tx && c.y === ty) clicked = c;
      });
      if (clicked) {
        self.game.attack(clicked.id);
        return;
      }
      var dx = Math.sign(tx - p.x), dy = Math.sign(ty - p.y);
      if (!dx && !dy) return;
      var dir = dy < 0 ? (dx < 0 ? "northwest" : dx > 0 ? "northeast" : "north")
        : dy > 0 ? (dx < 0 ? "southwest" : dx > 0 ? "southeast" : "south")
          : (dx < 0 ? "west" : "east");
      var net = window.NarutibiaNet;
      if (net && !net.demoMode) net.send({ type: "move", dir: dir });
      self.game.tryMove(dir);
    });
  };

  UI.prototype._renderChat = function () {
    if (!this._chatDirty) return;
    this._chatDirty = false;
    var box = $("chat-log");
    var self = this;
    box.innerHTML = "";
    this.game.chatLog
      .filter(function (m) { return self.chatTab === "all" ? true : m.channel === self.chatTab; })
      .slice(-60)
      .forEach(function (m) {
        var line = el("div", "chat-line");
        var time = new Date(m.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        line.appendChild(el("span", "chat-time", time + " "));
        line.appendChild(el("span", "chat-name", m.name + ": "));
        var span = el("span", "chat-text", m.text);
        span.style.color = m.color;
        line.appendChild(span);
        box.appendChild(line);
      });
    box.scrollTop = box.scrollHeight;
  };

  UI.prototype.refreshHUD = function () {
    var p = this.game.player;
    if (!p) return;
    $("hud-name").textContent = p.name;
    $("hud-vocation").textContent = p.vocation.name + " • Level " + p.level;
    $("hp-text").textContent = p.hp + " / " + p.hpMax;
    $("hp-fill").style.width = Math.max(0, (100 * p.hp) / p.hpMax) + "%";
    $("mp-text").textContent = p.mp + " / " + p.mpMax;
    $("mp-fill").style.width = Math.max(0, (100 * p.mp) / p.mpMax) + "%";

    var prev = this.game.xpForLevel(p.level);
    var next = this.game.xpForLevel(p.level + 1);
    var pct = next > prev ? (100 * (p.xp - prev)) / (next - prev) : 0;
    $("xp-fill").style.width = Math.max(0, Math.min(100, pct)) + "%";
    $("xp-text").textContent = p.xp.toLocaleString("pt-BR") + " XP";

    $("hud-cap").textContent = "Cap: " + p.capUsed + " / " + p.cap;
    $("hud-soul").textContent = "Soul: " + p.soul;
    $("hud-stamina").textContent = "Stamina: " + Math.floor(p.stamina / 60) + "h";
    var net = window.NarutibiaNet;
    $("hud-ping").textContent = "Ping: " + (!net || net.demoMode ? "demo" : net.pingMs + "ms");
    $("hud-fps").textContent = this.fps + " FPS";

    // Habilidades
    var sk = $("skills-list");
    sk.innerHTML = "";
    Object.keys(p.skills).forEach(function (k) {
      var row = el("div", "skill-row");
      row.appendChild(el("span", "skill-name", SKILL_LABELS[k] || k));
      row.appendChild(el("span", "skill-level", String(p.skills[k])));
      sk.appendChild(row);
    });

    // Inventário
    var inv = $("inventory-grid");
    inv.innerHTML = "";
    p.inventory.forEach(function (item) {
      var slot = el("div", "inv-slot", item.icon);
      slot.title = item.name + " (" + item.slot + ")";
      inv.appendChild(slot);
    });

    // Battle list
    var bl = $("battle-list");
    bl.innerHTML = "";
    var alive = this.game.creatures.filter(function (c) { return !c.dead; });
    if (!alive.length) {
      bl.appendChild(el("div", "battle-row muted", "Nenhuma criatura próxima"));
    }
    alive.forEach(function (c) {
      var row = el("div", "battle-row", c.name + " (" + c.hp + "/" + c.hpMax + ")");
      row.style.color = c.color;
      row.title = "Clique para atacar";
      row.onclick = function () { this.game.attack(c.id); }.bind(this);
      bl.appendChild(row);
    }, this);
  };

  // ---------- Loop ----------
  UI.prototype._loop = function (ts) {
    var dt = this.lastFrame ? ts - this.lastFrame : 16;
    if (dt > 100) dt = 100;
    this.lastFrame = ts;
    this._frameCount++;
    this._fpsTimer += dt;
    if (this._fpsTimer >= 500) {
      this.fps = Math.round((1000 * this._frameCount) / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }
    if (this.game && this.game.player) {
      this.game.update(dt);
      this._draw();
      this._drawMinimap();
      this._hudTimer += dt;
      if (this._hudTimer >= 180) {
        this._hudTimer = 0;
        this.refreshHUD();
      }
      this._renderChat();
    }
    requestAnimationFrame(this._loop);
  };

  UI.prototype._draw = function () {
    var ctx = this.ctx, game = this.game, p = game.player;
    var cam = this.camera();
    var size = cam.size;
    var W = this.canvas.width, H = this.canvas.height;
    var Map = window.NarutibiaMap;

    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, W, H);

    if (game.world) {
      // mundo real extraído do nowo.otbm
      Map.drawRealWorld(ctx, game.world, p, W, H, size);
    } else {
      for (var vy = 0; vy < cam.rows; vy++) {
        for (var vx = 0; vx < cam.cols; vx++) {
          Map.drawTile(ctx, game.map.get(cam.x + vx, cam.y + vy), vx * size, vy * size, size, game.tick);
        }
      }
    }

    function screen(x, y) {
      return { sx: (x - cam.x) * size + size / 2, sy: (y - cam.y) * size + size / 2 };
    }

    // NPCs
    game.npcs.forEach(function (npc) {
      var s = screen(npc.x, npc.y);
      if (s.sx > -size && s.sx < W + size && s.sy > -size && s.sy < H + size) {
        Map.drawCreature(ctx, s.sx, s.sy, size, npc.color, "south", false, npc.name, 1);
      }
    });

    // Criaturas (ordem por y para sobreposição correta)
    game.creatures
      .filter(function (c) { return !c.dead; })
      .sort(function (a, b) { return a.y - b.y; })
      .forEach(function (c) {
        var s = screen(c.x, c.y);
        if (s.sx > -size && s.sx < W + size && s.sy > -size && s.sy < H + size) {
          Map.drawCreature(ctx, s.sx, s.sy, size, c.color, c.dir, false, c.name, Math.max(0, c.hp / c.hpMax));
        }
      });

    // Jogador
    var ps = screen(p.x, p.y);
    Map.drawCreature(ctx, ps.sx, ps.sy, size, "#ff8c1a", p.dir, true, p.name, Math.max(0, p.hp / p.hpMax));

    // Textos flutuantes
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    game.floaters.forEach(function (f) {
      var age = (Date.now() - f.born) / 1200;
      var s = screen(f.x, f.y);
      ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.fillStyle = "#000";
      ctx.fillText(f.text, s.sx + 1, s.sy - 20 - age * 30 + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, s.sx, s.sy - 20 - age * 30);
      ctx.globalAlpha = 1;
    });

    // Vinheta de dano / morte
    if (p.hp > 0 && p.hp / p.hpMax < 0.3) {
      ctx.strokeStyle = "rgba(255,0,0,0.55)";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
    }
    if (p.hp <= 0) {
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ff5252";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText("VOCÊ MORREU", W / 2, H / 2);
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#e6edf5";
      ctx.fillText("Renascendo na vila...", W / 2, H / 2 + 32);
    }

    // Nome do mapa no canto
    ctx.textAlign = "left";
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "rgba(230,237,245,0.55)";
    ctx.fillText(
      (window.NARUTIBIA_CONFIG.server.name || "Wonsr") + " • " +
      (window.NARUTIBIA_CONFIG.server.mapName || "nowo.otbm") + " • z=" + (p.z || 7),
      12, H - 12
    );
  };

  UI.prototype._drawMinimap = function () {
    var ctx = this.mctx, game = this.game, p = game.player;
    var W = this.minimap.width, H = this.minimap.height;
    var range = 30;
    var cell = W / (range * 2);
    var Map = window.NarutibiaMap;
    var T = Map.TILE;
    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, W, H);
    for (var y = -range; y < range; y++) {
      for (var x = -range; x < range; x++) {
        var c;
        if (game.world) {
          var gid = game.world.groundAt(p.x + x, p.y + y, p.z || 7);
          if (!gid) { c = "#070b07"; }
          else {
            c = game.world.colorAt(p.x + x, p.y + y, p.z || 7);
            if (game.world.flagsAt(p.x + x, p.y + y, p.z || 7) & 1) c = "#1b1b1b";
          }
        } else {
          var t = game.map.get(p.x + x, p.y + y);
          c = "#2d5a22";
          if (t === T.WATER) c = "#1f5fa8";
          else if (t === T.TREE) c = "#173f12";
          else if (t === T.PATH) c = "#8a6f4d";
          else if (t === T.SAND) c = "#c2a35c";
          else if (t === T.HOUSE) c = "#a0522d";
          else if (t === T.BRIDGE) c = "#7a5a35";
          else if (t === T.BLOCKED) c = "#111";
        }
        ctx.fillStyle = c;
        ctx.fillRect((x + range) * cell, (y + range) * cell, cell, cell);
      }
    }
    // jogador
    ctx.fillStyle = "#ffd93d";
    ctx.fillRect(range * cell - 2, range * cell - 2, 4, 4);
    // criaturas
    ctx.fillStyle = "#ff5252";
    game.creatures.forEach(function (cr) {
      if (cr.dead) return;
      var mx = (cr.x - p.x + range) * cell;
      var my = (cr.y - p.y + range) * cell;
      if (mx >= 0 && my >= 0 && mx < W && my < H) ctx.fillRect(mx - 1, my - 1, 3, 3);
    });
  };

  window.NarutibiaUI = UI;
})();
