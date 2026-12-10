// ============================================================
// Narutibia Web — Mapa demo + renderização em Canvas
// O mapa real (serv/data/world/nowo.otbm, 88MB) será carregado
// via parser OTBM no gateway (roadmap). Até lá, geramos um mapa
// procedural estilo vila shinobi para desenvolver/testar a UI.
// ============================================================
(function () {
  "use strict";

  var TILE = {
    GRASS: 0, GRASS2: 1, SAND: 2, WATER: 3, PATH: 4,
    WOOD: 5, STONE: 6, HOUSE: 7, TREE: 8, FLOWER: 9,
    BRIDGE: 10, BLOCKED: 11
  };

  function DemoMap(size) {
    this.size = size || 120;
    this.tiles = new Uint8Array(this.size * this.size);
    if (window.NARUTIBIA_DEMO_MAP && window.NARUTIBIA_DEMO_MAP.length === this.size) {
      // Mapa pré-gerado (js/demomap.js) — determinístico e estável entre reloads
      for (var y = 0; y < this.size; y++) {
        var row = window.NARUTIBIA_DEMO_MAP[y];
        for (var x = 0; x < this.size; x++) {
          // cada caractere é um dígito 0-9 ou a letra 'a' (10) / 'b' (11)
          var ch = row.charAt(x);
          this.tiles[y * this.size + x] = ch >= "a" ? ch.charCodeAt(0) - 87 : ch.charCodeAt(0) - 48;
        }
      }
    } else {
      this._generate();
    }
  }

  DemoMap.prototype.idx = function (x, y) { return y * this.size + x; };
  DemoMap.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return TILE.BLOCKED;
    return this.tiles[this.idx(x, y)];
  };
  DemoMap.prototype.set = function (x, y, t) {
    if (x >= 0 && y >= 0 && x < this.size && y < this.size) this.tiles[this.idx(x, y)] = t;
  };
  DemoMap.prototype.walkable = function (x, y) {
    var t = this.get(x, y);
    return t !== TILE.WATER && t !== TILE.TREE && t !== TILE.HOUSE && t !== TILE.BLOCKED;
  };

  DemoMap.prototype._generate = function () {
    var s = this.size, i, x, y;
    // Base de grama com variação
    for (i = 0; i < this.tiles.length; i++) {
      this.tiles[i] = Math.random() < 0.85 ? TILE.GRASS : TILE.GRASS2;
    }
    // Lago à esquerda
    for (y = 10; y < 55; y++) {
      for (x = 2; x < 22; x++) {
        var d = Math.hypot(x - 11, (y - 32) / 1.6);
        if (d < 11) this.set(x, y, TILE.WATER);
      }
    }
    // Praia ao redor do lago
    for (y = 0; y < s; y++) {
      for (x = 0; x < s; x++) {
        if (this.get(x, y) === TILE.WATER) {
          var nb = [[1,0],[-1,0],[0,1],[0,-1]];
          for (var k = 0; k < 4; k++) {
            if (this.get(x + nb[k][0], y + nb[k][1]) !== TILE.WATER)
              this.set(x + nb[k][0], y + nb[k][1], TILE.SAND);
          }
        }
      }
    }
    // Caminhos principais (cruz)
    for (x = 0; x < s; x++) { this.set(x, 60, TILE.PATH); this.set(x, 61, TILE.PATH); }
    for (y = 0; y < s; y++) { this.set(60, y, TILE.PATH); this.set(61, y, TILE.PATH); }
    // Praça central
    for (y = 55; y <= 66; y++) for (x = 55; x <= 66; x++) this.set(x, y, TILE.PATH);
    // Casas (blocos 3x3) ao redor da praça
    var houses = [[50,50],[68,50],[50,68],[68,68],[58,44],[58,74],[44,58],[74,58]];
    houses.forEach(function (h) {
      for (var yy = h[1]; yy < h[1] + 3; yy++)
        for (var xx = h[0]; xx < h[0] + 3; xx++) this.set(xx, yy, TILE.HOUSE);
    }, this);
    // Árvores espalhadas
    for (i = 0; i < 260; i++) {
      x = 3 + Math.floor(Math.random() * (s - 6));
      y = 3 + Math.floor(Math.random() * (s - 6));
      if (this.get(x, y) === TILE.GRASS || this.get(x, y) === TILE.GRASS2)
        this.set(x, y, TILE.TREE);
    }
    // Flores
    for (i = 0; i < 120; i++) {
      x = 3 + Math.floor(Math.random() * (s - 6));
      y = 3 + Math.floor(Math.random() * (s - 6));
      if (this.get(x, y) === TILE.GRASS) this.set(x, y, TILE.FLOWER);
    }
    // Ponte sobre o lago
    for (x = 18; x <= 30; x++) { this.set(x, 32, TILE.BRIDGE); this.set(x, 33, TILE.BRIDGE); }
    // Bordas bloqueadas
    for (x = 0; x < s; x++) { this.set(x, 0, TILE.BLOCKED); this.set(x, s - 1, TILE.BLOCKED); }
    for (y = 0; y < s; y++) { this.set(0, y, TILE.BLOCKED); this.set(s - 1, y, TILE.BLOCKED); }
  };

  // ---------- Renderização ----------
  var COLORS = {
    grass: ["#3d7a2e", "#35702a"],
    sand: "#c2a35c",
    water: "#1f5fa8",
    path: "#8a6f4d",
    wood: "#6b4a2b",
    stone: "#7a7a7a",
    house: "#8b5a2b",
    tree: "#1e4d16",
    flower: "#4a8a35",
    bridge: "#7a5a35"
  };

  function drawTile(ctx, t, px, py, size, tick) {
    var c;
    switch (t) {
      case TILE.GRASS: c = COLORS.grass[0]; break;
      case TILE.GRASS2: c = COLORS.grass[1]; break;
      case TILE.SAND: c = COLORS.sand; break;
      case TILE.WATER:
        c = COLORS.water;
        ctx.fillStyle = c; ctx.fillRect(px, py, size, size);
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 1;
        var off = (tick % 8);
        ctx.beginPath();
        ctx.moveTo(px + off, py + size * 0.35); ctx.lineTo(px + off + 10, py + size * 0.35);
        ctx.moveTo(px + size - off - 10, py + size * 0.65); ctx.lineTo(px + size - off, py + size * 0.65);
        ctx.stroke();
        return;
      case TILE.PATH: c = COLORS.path; break;
      case TILE.WOOD: c = COLORS.wood; break;
      case TILE.STONE: c = COLORS.stone; break;
      case TILE.BRIDGE: c = COLORS.bridge; break;
      case TILE.HOUSE:
        ctx.fillStyle = "#a0522d"; ctx.fillRect(px, py, size, size);
        ctx.fillStyle = "#5d3a1a"; ctx.fillRect(px, py, size, size * 0.35);
        ctx.fillStyle = "#ffd27a"; ctx.fillRect(px + size * 0.35, py + size * 0.5, size * 0.3, size * 0.3);
        return;
      case TILE.TREE:
        ctx.fillStyle = COLORS.grass[0]; ctx.fillRect(px, py, size, size);
        ctx.fillStyle = "#5d3a1a"; ctx.fillRect(px + size * 0.45, py + size * 0.55, size * 0.1, size * 0.4);
        ctx.fillStyle = COLORS.tree;
        ctx.beginPath(); ctx.arc(px + size / 2, py + size * 0.4, size * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2a6b1e";
        ctx.beginPath(); ctx.arc(px + size * 0.38, py + size * 0.3, size * 0.18, 0, Math.PI * 2); ctx.fill();
        return;
      case TILE.FLOWER:
        ctx.fillStyle = COLORS.flower; ctx.fillRect(px, py, size, size);
        ctx.fillStyle = "#ff6b9d";
        ctx.beginPath(); ctx.arc(px + size * 0.3, py + size * 0.4, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd93d";
        ctx.beginPath(); ctx.arc(px + size * 0.65, py + size * 0.6, 2.5, 0, Math.PI * 2); ctx.fill();
        return;
      case TILE.BLOCKED:
        ctx.fillStyle = "#222"; ctx.fillRect(px, py, size, size);
        return;
      default: c = COLORS.grass[0];
    }
    ctx.fillStyle = c;
    ctx.fillRect(px, py, size, size);
    // grade sutil
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  }

  // Sprite simples de criatura (vetor, sem assets externos)
  function drawCreature(ctx, cx, cy, size, color, dir, isPlayer, name, hpPct) {
    var r = size * 0.28;
    // sombra
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    // corpo
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isPlayer ? "#ffd93d" : "#111";
    ctx.lineWidth = isPlayer ? 2.5 : 1.5;
    ctx.stroke();
    // olhos conforme direção
    var ex = 0, ey = 0;
    if (dir === "east") ex = r * 0.35; else if (dir === "west") ex = -r * 0.35;
    else if (dir === "south") ey = r * 0.25; else if (dir === "north") ey = -r * 0.25;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx + ex - r * 0.18, cy + ey - r * 0.1, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + ex + r * 0.18, cy + ey - r * 0.1, r * 0.16, 0, Math.PI * 2); ctx.fill();
    // nome + barra de HP
    if (name) {
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillText(name, cx + 1, cy - r - 9);
      ctx.fillStyle = isPlayer ? "#ffd93d" : "#fff";
      ctx.fillText(name, cx, cy - r - 10);
      if (hpPct !== undefined && hpPct < 1) {
        var w = size * 0.7;
        ctx.fillStyle = "#400";
        ctx.fillRect(cx - w / 2, cy - r - 6, w, 4);
        ctx.fillStyle = hpPct > 0.5 ? "#3ddc3d" : hpPct > 0.25 ? "#ffb020" : "#ff4040";
        ctx.fillRect(cx - w / 2, cy - r - 6, w * Math.max(0, hpPct), 4);
      }
    }
  }


// ============================================================
// Renderizado do mundo REAL (nowo.otbm extraído)
// Usa NarutibiaWorld: floors com ground/flags por tile + palette.json
// ============================================================
function drawRealTile(ctx, x, y, z, px, py, size, world) {
  var g = world.groundAt(x, y, z);
  var fl = world.flagsAt(x, y, z);
  var depth = 0;
  if (!g) {
    // sem chão neste andar: enxerga o andar de baixo (escurecido)
    for (var dz = 1; dz <= 3; dz++) {
      g = world.groundAt(x, y, z - dz);
      if (g) { fl = world.flagsAt(x, y, z - dz); depth = dz; break; }
    }
    if (!g) {
      ctx.fillStyle = "#0a0f0a";
      ctx.fillRect(px, py, size, size);
      return;
    }
  }
  var color = world.colorAt(x, y, z - depth);
  ctx.fillStyle = color;
  ctx.fillRect(px, py, size, size);
  if (depth) {
    ctx.fillStyle = "rgba(0,0,0," + (0.25 + depth * 0.18) + ")";
    ctx.fillRect(px, py, size, size);
  }

  // textura sutil determinística
  var h = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
  var shade = ((h >>> 3) & 7) - 3;
  if (shade !== 0) {
    ctx.fillStyle = shade > 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(px, py, size, size);
  }

  // blocked / solid = parede/objeto
  if (fl & 1) {
    ctx.fillStyle = "rgba(20,20,20,0.55)";
    ctx.fillRect(px, py, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(px, py, size, 3);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(px, py + size - 3, size, 3);
  }
  // líquido
  if (fl & 2) {
    ctx.fillStyle = "rgba(40,120,220,0.30)";
    ctx.fillRect(px, py, size, size);
  }
  // grade
  ctx.strokeStyle = "rgba(0,0,0,0.10)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
}

function drawRealWorld(ctx, world, player, canvasW, canvasH, size) {
  var cols = Math.ceil(canvasW / size);
  var rows = Math.ceil(canvasH / size);
  var camX = player.x - Math.floor(cols / 2);
  var camY = player.y - Math.floor(rows / 2);
  for (var vy = 0; vy < rows; vy++) {
    for (var vx = 0; vx < cols; vx++) {
      drawRealTile(ctx, camX + vx, camY + vy, player.z, vx * size, vy * size, size, world);
    }
  }
  return { camX: camX, camY: camY, cols: cols, rows: rows };
}

  window.NarutibiaMap = {
    DemoMap: DemoMap, TILE: TILE, drawTile: drawTile, drawCreature: drawCreature,
    drawRealTile: drawRealTile, drawRealWorld: drawRealWorld,
  };
})();
