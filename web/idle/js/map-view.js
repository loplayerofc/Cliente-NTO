/* Narutibia Idle — visualização do mapa em canvas (Konoha) e minimapa.
 * Usa MapCore para ler a região e desenhar. O canvas ocupa a tela inteira
 * (estilo cliente Tibia); o zoom muda o tamanho do tile.
 * O personagem anda com WASD/setas. */
(function () {
  "use strict";

  var MC = window.MapCore;
  // Tile de 64 px: escala da arte de sprites (SPRITES-NOVAS.md, D3). Zoom de 32 a 96 px.
  var TILE_DEFAULT = 64;
  var TILE_MIN = 32;
  var TILE_MAX = 96;
  var TILE_STEP = 8;
  var MINI_TILE = 3;
  var STEP_MS = 110;
  var REDRAW_MS = 100;

  // Konoha (town 1), conforme web/idle/data/world/towns.json
  var SPAWN = { x: 2051, y: 2038, z: 5 };

  // Cor do personagem por rank (provisória)
  var RANK_COLOR = {
    aluno: "#9aa0a6",
    genin: "#f08a24",
    chunin: "#3aa0ff",
    jounin: "#d7263d"
  };

  var DIRS = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0]
  };

  var st = {
    loaded: null,
    region: null,
    palette: null,
    canvas: null,
    ctx: null,
    mini: null,
    miniCtx: null,
    char: null,
    pos: null,
    tile: TILE_DEFAULT,
    onInfo: null,
    lastStep: 0,
    timer: null
  };

  function load() {
    if (!st.loaded) {
      st.loaded = Promise.all([
        fetch("data/world/z" + SPAWN.z + ".bin").then(function (r) {
          if (!r.ok) throw new Error("mapa não encontrado (" + r.status + ")");
          return r.arrayBuffer();
        }),
        fetch("data/palette.json").then(function (r) {
          if (!r.ok) throw new Error("paleta não encontrada (" + r.status + ")");
          return r.json();
        })
      ]).then(function (res) {
        st.region = MC.parseRegion(res[0]);
        st.palette = res[1];
        st.pos = MC.findWalkableNear(st.region, SPAWN.x, SPAWN.y, 20) || { x: SPAWN.x, y: SPAWN.y };
      });
    }
    return st.loaded;
  }

  function info(text) {
    if (st.onInfo) st.onInfo(text);
  }

  function rankColor(rank) {
    return RANK_COLOR[rank] || "#ffffff";
  }

  // Ajusta o canvas ao tamanho real exibido (tela cheia).
  function fitCanvas() {
    var c = st.canvas;
    var w = c.clientWidth || window.innerWidth;
    var h = c.clientHeight || window.innerHeight;
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
  }

  function drawMain() {
    fitCanvas();
    var c = st.canvas;
    var ctx = st.ctx;
    var T = st.tile;
    var cols = Math.ceil(c.width / T) + 1;
    var rows = Math.ceil(c.height / T) + 1;
    var left = st.pos.x - Math.floor(cols / 2);
    var top = st.pos.y - Math.floor(rows / 2);

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);

    for (var cy = 0; cy < rows; cy++) {
      for (var cx = 0; cx < cols; cx++) {
        var t = MC.tileAt(st.region, left + cx, top + cy);
        ctx.fillStyle = MC.tileColor(st.palette, t);
        ctx.fillRect(cx * T, cy * T, T, T);
        if (t && (t.flags & MC.FLAG_BLOCK)) {
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(cx * T, cy * T, T, T);
        }
      }
    }

    // Luz de noite: escurecimento leve com vinheta, como no cliente de referência.
    var grad = ctx.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.25,
      c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.7);
    grad.addColorStop(0, "rgba(10,8,20,0)");
    grad.addColorStop(1, "rgba(10,8,20,0.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Personagem no centro da tela, com nome e barra de vida fictícia (sem combate ainda).
    var px = Math.floor(cols / 2) * T + T / 2;
    var py = Math.floor(rows / 2) * T + T / 2;
    ctx.beginPath();
    ctx.arc(px, py, T * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = rankColor(st.char.rank);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    var label = st.char.name;
    ctx.font = "bold 12px Verdana, Tahoma, sans-serif";
    ctx.textAlign = "center";
    var w = ctx.measureText(label).width + 10;
    var ly = py - T * 0.9;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(px - w / 2, ly - 14, w, 16);
    ctx.fillStyle = "#f6d55c";
    ctx.fillText(label, px, ly - 2);
  }

  function drawMini() {
    if (!st.miniCtx) return;
    var c = st.mini;
    var ctx = st.miniCtx;
    var cols = Math.floor(c.width / MINI_TILE);
    var rows = Math.floor(c.height / MINI_TILE);
    var left = st.pos.x - Math.floor(cols / 2);
    var top = st.pos.y - Math.floor(rows / 2);

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    for (var cy = 0; cy < rows; cy++) {
      for (var cx = 0; cx < cols; cx++) {
        var t = MC.tileAt(st.region, left + cx, top + cy);
        ctx.fillStyle = MC.tileColor(st.palette, t);
        ctx.fillRect(cx * MINI_TILE, cy * MINI_TILE, MINI_TILE, MINI_TILE);
      }
    }
    ctx.fillStyle = "#ff3b3b";
    ctx.fillRect(Math.floor(cols / 2) * MINI_TILE - 1, Math.floor(rows / 2) * MINI_TILE - 1, MINI_TILE + 2, MINI_TILE + 2);
  }

  function draw() {
    if (!st.region || !st.ctx) return;
    drawMain();
    drawMini();
  }

  function move(dx, dy) {
    var now = Date.now();
    if (now - st.lastStep < STEP_MS) return;
    st.lastStep = now;
    var nx = st.pos.x + dx;
    var ny = st.pos.y + dy;
    if (MC.isWalkable(st.region, nx, ny)) {
      st.pos = { x: nx, y: ny };
      info("x " + nx + " • y " + ny + " • z " + SPAWN.z);
    } else {
      info("Caminho bloqueado");
    }
    draw();
  }

  function onKey(e) {
    if (e.key === "+" || e.key === "=") { zoom(1); e.preventDefault(); return; }
    if (e.key === "-" || e.key === "_") { zoom(-1); e.preventDefault(); return; }
    var d = DIRS[e.key];
    if (!d) return;
    e.preventDefault();
    move(d[0], d[1]);
  }

  // Muda o zoom: delta +1 aproxima, -1 afasta.
  function zoom(delta) {
    st.tile = Math.max(TILE_MIN, Math.min(TILE_MAX, st.tile + delta * TILE_STEP));
    draw();
  }

  // Abre o mapa com o personagem informado. `mini` é opcional (minimapa).
  function open(canvas, character, onInfo, mini) {
    st.canvas = canvas;
    st.ctx = canvas.getContext("2d");
    st.mini = mini || null;
    st.miniCtx = mini ? mini.getContext("2d") : null;
    st.char = character;
    st.onInfo = onInfo;
    info("Carregando mapa de Konoha…");
    load().then(function () {
      info("x " + st.pos.x + " • y " + st.pos.y + " • z " + SPAWN.z);
      draw();
    }).catch(function (err) {
      info("Erro: " + err.message);
    });
    document.addEventListener("keydown", onKey);
    if (!st.timer) st.timer = setInterval(draw, REDRAW_MS);
  }

  function close() {
    document.removeEventListener("keydown", onKey);
    if (st.timer) {
      clearInterval(st.timer);
      st.timer = null;
    }
  }

  window.MapView = { open: open, close: close, zoom: zoom, SPAWN: SPAWN };
})();
