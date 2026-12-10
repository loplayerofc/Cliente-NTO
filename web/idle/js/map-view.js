/* Narutibia Idle — visualização do mapa em canvas (Konoha) e minimapa.
 * Usa MapCore para ler a região e desenhar; o personagem anda com WASD/setas. */
(function () {
  "use strict";

  var MC = window.MapCore;
  var TILE = 32;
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

  function drawMain() {
    var c = st.canvas;
    var ctx = st.ctx;
    var cols = Math.ceil(c.width / TILE);
    var rows = Math.ceil(c.height / TILE);
    var left = st.pos.x - Math.floor(cols / 2);
    var top = st.pos.y - Math.floor(rows / 2);

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);

    for (var cy = 0; cy < rows; cy++) {
      for (var cx = 0; cx < cols; cx++) {
        var t = MC.tileAt(st.region, left + cx, top + cy);
        ctx.fillStyle = MC.tileColor(st.palette, t);
        ctx.fillRect(cx * TILE, cy * TILE, TILE, TILE);
        if (t && (t.flags & MC.FLAG_BLOCK)) {
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(cx * TILE, cy * TILE, TILE, TILE);
        }
      }
    }

    var px = Math.floor(cols / 2) * TILE + TILE / 2;
    var py = Math.floor(rows / 2) * TILE + TILE / 2;
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fillStyle = rankColor(st.char.rank);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.strokeText(st.char.name, px, py - 18);
    ctx.fillText(st.char.name, px, py - 18);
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
    var d = DIRS[e.key];
    if (!d) return;
    e.preventDefault();
    move(d[0], d[1]);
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

  window.MapView = { open: open, close: close, SPAWN: SPAWN };
})();
