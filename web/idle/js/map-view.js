/* Narutibia Idle — desenho do mundo em canvas (só renderização).
 * Lê o estado da partida (GameCore) e o mapa de Konoha (MapCore).
 * Mundo em tiles de 32 px. Zoom só em múltiplos de 32 (32, 64, 96), para a arte
 * ficar com pixels inteiros (sem serrilhado). O personagem (arte 64 px) ocupa 2×2 tiles,
 * com os pés no fim do tile.
 * Sem sprites ainda: monstros, NPCs e jogador são formas provisórias. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./map-core.js"), require("./combat-core.js"));
  } else {
    root.MapView = factory(root.MapCore, root.CombatCore);
  }
})(typeof self !== "undefined" ? self : this, function (MC, CC) {
  "use strict";

  var TILE_DEFAULT = 32;   // 1 tile = 32 px (escala 1:1 da arte de tile)
  var TILE_MIN = 32;
  var TILE_MAX = 96;
  var TILE_STEP = 32;      // zoom sempre múltiplo de 32: escala inteira
  var MINI_TILE = 3;

  // PLACEHOLDER: cor do personagem por rank.
  var RANK_COLOR = {
    aluno: "#9aa0a6",
    genin: "#f08a24",
    chunin: "#3aa0ff",
    jounin: "#d7263d"
  };

  // Cria uma vista ligada a dois canvas (mundo e minimapa).
  function create(canvas, mini, palette) {
    var spriteRenderer = null;
    // PNGs próprios têm prioridade; o TileArt procedural continua como fallback.
    if (typeof window !== "undefined" && window.SpriteRenderer && typeof fetch === "function") {
      fetch("data/sprite-manifest.json").then(function (r) {
        if (!r.ok) throw new Error("manifesto de sprites indisponível");
        return r.json();
      }).then(function (manifest) {
        spriteRenderer = window.SpriteRenderer.create({ manifest: manifest });
      }).catch(function () {
        spriteRenderer = null;
      });
    }

    var st = {
      canvas: canvas,
      ctx: canvas.getContext("2d"),
      mini: mini || null,
      miniCtx: mini ? mini.getContext("2d") : null,
      palette: palette || {},
      tile: TILE_DEFAULT
    };

    function fit(c) {
      var w = c.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 800);
      var h = c.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 600);
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
    }

    // O mapa usa somente sprites exportados do DAT/SPR 8.60.
    // Sem PNG disponível, a cor da paleta é fallback técnico, nunca textura inventada.
    function drawTiles(game, T, cols, rows, left, top) {
      var ctx = st.ctx;
      ctx.imageSmoothingEnabled = false;
      var padX = spriteRenderer && spriteRenderer.maxObjectWidth
        ? Math.max(0, spriteRenderer.maxObjectWidth() - 1) : 0;
      var padY = spriteRenderer && spriteRenderer.maxObjectHeight
        ? Math.max(0, spriteRenderer.maxObjectHeight() - 1) : 0;
      for (var cy = -padY; cy < rows; cy++) {
        for (var cx = -padX; cx < cols; cx++) {
          var worldX = left + cx;
          var worldY = top + cy;
          var t = MC.tileAt(game.world.region, worldX, worldY);
          var neighborAt = function (dx, dy) {
            var neighbor = MC.tileAt(game.world.region, worldX + dx, worldY + dy);
            return neighbor ? neighbor.cid : null;
          };
          var spriteDrawn = t && spriteRenderer
            ? (spriteRenderer.drawAutotile
              ? spriteRenderer.drawAutotile(ctx, t.cid, neighborAt, cx * T, cy * T, T)
              : spriteRenderer.drawTile(ctx, t.cid, cx * T, cy * T, T))
            : false;
          if (!spriteDrawn) {
            ctx.fillStyle = MC.tileColor(st.palette, t);
            ctx.fillRect(cx * T, cy * T, T, T);
          }
          var objectDrawn = false;
          if (spriteRenderer && spriteRenderer.drawObject && game.world.region.objects) {
            MC.objectsAt(game.world.region.objects, game.world.region, worldX, worldY)
              .forEach(function (object) {
                if (spriteRenderer.drawObject(ctx, object, cx * T, cy * T, T)) {
                  objectDrawn = true;
                }
              });
          }
          if (t && (t.flags & MC.FLAG_BLOCK) && !objectDrawn) {
            // Parede/obstáculo: topo claro e base escura, para dar volume.
            var e = Math.max(2, Math.round(T * 0.08));
            ctx.fillStyle = "rgba(0,0,0,0.30)";
            ctx.fillRect(cx * T, cy * T, T, T);
            ctx.fillStyle = "rgba(255,255,255,0.14)";
            ctx.fillRect(cx * T, cy * T, T, e);
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(cx * T, cy * T + T - e * 2, T, e * 2);
          }
        }
      }
    }

    function label(ctx, text, x, y, color) {
      ctx.font = "bold 12px Verdana, Tahoma, sans-serif";
      ctx.textAlign = "center";
      var w = ctx.measureText(text).width + 10;
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(x - w / 2, y - 14, w, 16);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y - 2);
    }

    // ---------- Personagem em camadas (catálogo em data/personagem) ----------
    var pers = null;          // catálogo validado
    var persImgs = {};        // arquivo -> HTMLImageElement

    // Camadas do personagem na ordem de desenho; vazio se o catálogo não estiver pronto.
    function camadasDo(ch) {
      var PC = window.PersonagemCore;
      if (!pers || !PC || !ch) return [];
      try {
        return PC.montarCamadas(pers, {
          cabelo: ch.hairStyle,
          corCabelo: ch.hairColor,
          addons: ch.addons || [],
          rank: ch.rank,
          olhos: ch.eyeStyle,
          corOlhos: ch.eyeColor
        });
      } catch (e) {
        return []; // escolha antiga ou inválida: sem camadas
      }
    }

    // true se o corpo do rank já carregou (aí o círculo provisório não é desenhado).
    function temCorpo(ch) {
      return camadasDo(ch).some(function (c) {
        return c.camada === "corpo" && persImgs[c.arquivo] && persImgs[c.arquivo].naturalWidth;
      });
    }

    // Desenha o personagem com canto superior esquerdo (x0, y0) e lado `size` (64 px × escala).
    function drawLayers(ctx, ch, x0, y0, size) {
      var PR = window.PersonagemRender;
      if (!PR) return;
      PR.desenhar(ctx, camadasDo(ch), persImgs, x0, y0, size);
    }

    function drawEntities(game, T, left, top) {
      var ctx = st.ctx;
      var px = function (x) { return (x - left) * T + T / 2; };
      var py = function (y) { return (y - top) * T + T / 2; };

      game.world.npcs.forEach(function (n) {
        var x = px(n.x) - T * 0.3;
        var y = py(n.y) - T * 0.3;
        ctx.fillStyle = "#f6d55c";
        ctx.fillRect(x, y, T * 0.6, T * 0.6);
        ctx.strokeStyle = "#1b1b1b";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, T * 0.6, T * 0.6);
        label(ctx, n.name, px(n.x), py(n.y) - T * 0.4, "#f6d55c");
      });

      game.world.monsters.forEach(function (m) {
        var def = CC.monsterDef(m.id);
        var cx = px(m.x);
        var cy = py(m.y);
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.33, 0, Math.PI * 2);
        ctx.fillStyle = def.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#000";
        ctx.stroke();
        var bw = T * 0.7;
        ctx.fillStyle = "#300";
        ctx.fillRect(cx - bw / 2, cy - T * 0.5, bw, 4);
        ctx.fillStyle = "#3ddc84";
        ctx.fillRect(cx - bw / 2, cy - T * 0.5, bw * (m.hp / m.hpMax), 4);
      });

      var p = game.world.player;
      var ppx = px(p.x);
      var ppy = py(p.y);
      if (!temCorpo(game.character)) {
        // Corpo provisório (círculo por rank) enquanto o sprite do rank não carregou.
        ctx.beginPath();
        ctx.arc(ppx, ppy, T * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = RANK_COLOR[game.character.rank] || "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
      // Personagem: 2×2 tiles, pés no fim do tile do jogador, coordenadas inteiras.
      var size = T * 2;
      var x0 = Math.round(ppx - size / 2);
      var y0 = Math.round(ppy + T / 2 - size);
      drawLayers(ctx, game.character, x0, y0, size);
      label(ctx, game.character.name, ppx, y0 - 4, "#f6d55c");
    }

    function drawMain(game) {
      fit(st.canvas);
      var c = st.canvas;
      var ctx = st.ctx;
      var T = st.tile;
      var cols = Math.ceil(c.width / T) + 1;
      var rows = Math.ceil(c.height / T) + 1;
      var p = game.world.player;
      var left = p.x - Math.floor(cols / 2);
      var top = p.y - Math.floor(rows / 2);

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, c.width, c.height);
      drawTiles(game, T, cols, rows, left, top);
      drawEntities(game, T, left, top);

      // Luz de noite: vinheta leve.
      var grad = ctx.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.25,
        c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.7);
      grad.addColorStop(0, "rgba(10,8,20,0)");
      grad.addColorStop(1, "rgba(10,8,20,0.55)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);
    }

    function drawMini(game) {
      if (!st.miniCtx) return;
      var c = st.mini;
      var ctx = st.miniCtx;
      var cols = Math.floor(c.width / MINI_TILE);
      var rows = Math.floor(c.height / MINI_TILE);
      var p = game.world.player;
      var left = p.x - Math.floor(cols / 2);
      var top = p.y - Math.floor(rows / 2);

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      for (var cy = 0; cy < rows; cy++) {
        for (var cx = 0; cx < cols; cx++) {
          var t = MC.tileAt(game.world.region, left + cx, top + cy);
          var miniNeighborAt = function (dx, dy) {
            var neighbor = MC.tileAt(game.world.region, left + cx + dx, top + cy + dy);
            return neighbor ? neighbor.cid : null;
          };
          var spriteDrawn = t && spriteRenderer
            ? (spriteRenderer.drawAutotile
              ? spriteRenderer.drawAutotile(ctx, t.cid, miniNeighborAt, cx * MINI_TILE, cy * MINI_TILE, MINI_TILE)
              : spriteRenderer.drawTile(ctx, t.cid, cx * MINI_TILE, cy * MINI_TILE, MINI_TILE))
            : false;
          if (!spriteDrawn) {
            ctx.fillStyle = MC.tileColor(st.palette, t);
            ctx.fillRect(cx * MINI_TILE, cy * MINI_TILE, MINI_TILE, MINI_TILE);
          }
        }
      }
      ctx.fillStyle = "#f6d55c";
      game.world.npcs.forEach(function (n) {
        ctx.fillRect((n.x - left) * MINI_TILE, (n.y - top) * MINI_TILE, MINI_TILE + 1, MINI_TILE + 1);
      });
      ctx.fillStyle = "#ff3b3b";
      game.world.monsters.forEach(function (m) {
        ctx.fillRect((m.x - left) * MINI_TILE, (m.y - top) * MINI_TILE, MINI_TILE, MINI_TILE);
      });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.floor(cols / 2) * MINI_TILE - 1, Math.floor(rows / 2) * MINI_TILE - 1, MINI_TILE + 2, MINI_TILE + 2);
    }

    return {
      // Retrato do personagem (dataURL) com as camadas atuais, ou null se não estiver pronto.
      retrato: function (ch, tamanho) {
        if (!pers || !ch || typeof document === "undefined") return null;
        var s = tamanho || 128;
        var c = document.createElement("canvas");
        c.width = c.height = s;
        var g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        var camadas = camadasDo(ch);
        if (!camadas.some(function (k) { return k.camada === "corpo" && persImgs[k.arquivo]; })) return null;
        drawLayers(g, ch, 0, 0, s);
        return c.toDataURL("image/png");
      },
      setPersonagem: function (catalog, images) {
        pers = catalog;
        persImgs = images || {};
        if (window.PersonagemRender) window.PersonagemRender.limparCache();
      },
      draw: function (game) {
        if (!game || !st.ctx) return;
        drawMain(game);
        drawMini(game);
      },
      zoom: function (delta) {
        st.tile = Math.max(TILE_MIN, Math.min(TILE_MAX, st.tile + delta * TILE_STEP));
        return st.tile;
      },
      tile: function () { return st.tile; }
    };
  }

  return {
    create: create,
    TILE_DEFAULT: TILE_DEFAULT,
    TILE_MIN: TILE_MIN,
    TILE_MAX: TILE_MAX,
    TILE_STEP: TILE_STEP,
    RANK_COLOR: RANK_COLOR
  };
});
