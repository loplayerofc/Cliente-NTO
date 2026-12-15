/* Narutibia Idle — desenho do mundo em canvas (só renderização).
 * Lê o estado da partida (GameCore) e o mapa de Konoha (MapCore).
 * Mundo em tiles de 32 px. Zoom só em múltiplos de 32 (32, 64, 96), para a arte
 * ficar com pixels inteiros (sem serrilhado). O personagem (arte 64 px) ocupa 2×2 tiles,
 * com os pés no fim do tile.
 * Entidades provisórias usam ordenação de profundidade até receberem sprites próprios. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./map-core.js"), require("./combat-core.js"), require("./world-art.js"));
  } else {
    root.MapView = factory(root.MapCore, root.CombatCore, root.WorldArt);
  }
})(typeof self !== "undefined" ? self : this, function (MC, CC, WA) {
  "use strict";

  var TILE_DEFAULT = 32;   // 1 tile = 32 px (escala 1:1 da arte de tile)
  var TILE_MIN = 32;
  var TILE_MAX = 96;
  var TILE_STEP = 32;      // zoom sempre múltiplo de 32: escala inteira
  var MINI_TILE = 3;

  // Ordem de pintura estável: profundidade (Y), X e ordem explícita.
  function compareDepth(a, b) {
    return a.depth - b.depth || a.x - b.x ||
      (a.order || 0) - (b.order || 0) || a.sequence - b.sequence;
  }

  // Geometria original, genérica e explicitamente provisória. Não tenta
  // identificar o objeto sem a sprite correspondente, mas sinaliza colisão.
  function drawBlockingPlaceholder(ctx, x, y, T) {
    var e = Math.max(1, Math.round(T / 16));
    ctx.fillStyle = "#1c2b29";
    ctx.fillRect(x + e, y + e * 2, T - e * 2, T - e * 2);
    ctx.fillStyle = "#53635a";
    ctx.fillRect(x + e * 2, y + e, T - e * 4, T - e * 5);
    ctx.fillStyle = "#869484";
    ctx.fillRect(x + e * 2, y + e, T - e * 4, e * 2);
    ctx.fillStyle = "#34453c";
    ctx.fillRect(x + e * 2, y + T - e * 5, T - e * 4, e * 3);
    ctx.fillStyle = "#2a3a31";
    ctx.fillRect(x + Math.floor(T / 2), y + e * 4, e, T - e * 9);
  }

  // PLACEHOLDER: cor do personagem por rank.
  var RANK_COLOR = {
    aluno: "#9aa0a6",
    genin: "#f08a24",
    chunin: "#3aa0ff",
    jounin: "#d7263d"
  };

  // Cria uma vista ligada a dois canvas (mundo e minimapa).
  function create(canvas, mini, palette, artCatalog) {
    // A arte procedural original é o caminho padrão, inclusive no HTML portátil.
    // Não consulta o manifesto/PNGs ausentes e não depende de atlas externo.
    var catalog = artCatalog && artCatalog.version === 1 ? artCatalog : {};
    var lastArt = {ground:{}, objects:{}, unknownSolid:0, unknownDecor:0};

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

    // Cache de rasters originais em resolução lógica. A chave de variação é
    // ancorada no mundo; zoom, câmera e redimensionamento não mudam o desenho.
    var textureCache = new Map();
    function cached(key,w,h,paint) {
      if (!textureCache.has(key)) {
        var c=document.createElement("canvas");c.width=w;c.height=h;
        var g=c.getContext("2d");
        g.imageSmoothingEnabled=false;
        paint(g);
        textureCache.set(key,c);
        if(textureCache.size>768)textureCache.delete(textureCache.keys().next().value);
      }
      return textureCache.get(key);
    }
    function groundSpec(region,x,y) {return WA.ground(catalog,MC.tileAt(region,x,y));}
    function drawTerrain(ctx,region,wx,wy,x,y,T) {
      var spec=groundSpec(region,wx,wy), v=WA.variantAt(wx,wy);
      var mask=WA.edgeMask(spec,function(dx,dy){return groundSpec(region,wx+dx,wy+dy);});
      var key="g:"+WA.groundKey(spec,v)+":"+mask;
      var c=cached(key,32,32,function(g){WA.drawTerrain(g,spec,v);WA.drawEdges(g,mask,v);});
      ctx.drawImage(c,x,y,T,T);
      lastArt.ground[spec[0]]=(lastArt.ground[spec[0]]||0)+1;
    }
    function objectAt(region,x,y) {return MC.objectsAt(region.objects,region,x,y);}
    function drawProp(ctx,entry,T) {
      var spec=entry.spec, o=entry.object, blocked=!!(o.flags&MC.FLAG_BLOCK);
      if(spec[0]==="unknown") {
        if(blocked) {
          drawBlockingPlaceholder(ctx,entry.screenX,entry.screenY,T);
          lastArt.unknownSolid++;
        } else lastArt.unknownDecor++;
        return;
      }
      // Uma margem transparente preserva copas e objetos altos, sem
      // ampliar a colisão além da célula original.
      var v=WA.variantAt(entry.x,entry.depth), mask=entry.mask;
      var key="o:"+spec[0]+":"+spec[1]+":"+mask+":"+Number(blocked)+":"+v;
      var c=cached(key,48,56,function(g){
        g.translate(8,24);WA.drawObject(g,spec,mask,blocked,v);
      });
      ctx.drawImage(c,entry.screenX-T/4,entry.screenY-T*3/4,T*1.5,T*1.75);
      lastArt.objects[spec[0]]=(lastArt.objects[spec[0]]||0)+1;
    }
    // Três passagens: chão opaco, decoração rasteira, objetos em profundidade.
    // Tapetes e plantas baixas nunca encobrem o personagem; árvores ficam no
    // mesmo painter das entidades. As camadas de colisão não são modificadas.
    function drawTiles(game, T, cols, rows, left, top) {
      var ctx=st.ctx, region=game.world.region;
      ctx.imageSmoothingEnabled=false;
      var objects=[], overlays=[],sequence=0;
      lastArt={ground:{},objects:{},unknownSolid:0,unknownDecor:0};
      for(var cy=0;cy<rows;cy++)for(var cx=0;cx<cols;cx++){
        var wx=left+cx,wy=top+cy,t=MC.tileAt(region,wx,wy);
        drawTerrain(ctx,region,wx,wy,cx*T,cy*T,T);
        if(t&&t.cid&&(t.flags&MC.FLAG_BLOCK)&&!objectAt(region,wx,wy).some(function(o){return o.flags&MC.FLAG_BLOCK;})){
          // Sombra de relevo quando o próprio solo tem flag de bloqueio;
          // água/gelo/lava já possuem material visual evidente.
          var material=WA.ground(catalog,t)[0];
          if(["water","ice","lava"].indexOf(material)<0){
            ctx.fillStyle="rgba(16,24,20,.35)";ctx.fillRect(cx*T,cy*T,T,T);
            ctx.fillStyle="rgba(16,24,20,.30)";ctx.fillRect(cx*T,cy*T+T*0.85,T,T*0.15);
          }
        }
      }
      if(region.objects){
        for(var oy=0;oy<rows+1;oy++)for(var ox=-1;ox<cols+1;ox++){
          var ax=left+ox,ay=top+oy;
          objectAt(region,ax,ay).forEach(function(o,stackIndex){
            var spec=WA.object(catalog,o);
            var mask=WA.isWall(spec)?WA.wallMask(function(dx,dy){
              return objectAt(region,ax+dx,ay+dy).some(function(n){
                return (n.flags&MC.FLAG_BLOCK)&&WA.isWall(WA.object(catalog,n));
              });
            }):spec[0]==="carpet"?WA.wallMask(function(dx,dy){
              return objectAt(region,ax+dx,ay+dy).some(function(n){
                var other=WA.object(catalog,n);
                return other[0]==="carpet"&&other[1]===spec[1];
              });
            }):0;
            var entry={kind:"object",depth:ay,x:ax,order:0,sequence:sequence++,
              object:o,spec:spec,mask:mask,screenX:ox*T,screenY:oy*T,stackIndex:stackIndex};
            if(WA.isOverlay(spec,o))overlays.push(entry);else objects.push(entry);
          });
        }
      }
      overlays.forEach(function(entry){drawProp(ctx,entry,T);});
      return objects;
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

    // Silhuetas originais em pixel art para as entidades sem sprites finais.
    function drawCreature(ctx,e,npc,color,x,y,T,now) {
      var scale=Math.max(1,Math.round(T/20)), originX=Math.round(x-8*scale), originY=Math.round(y-15*scale);
      var step=Math.floor(now/360)%2, animal=!npc&&/mouse|wolf|bear|snake|tiger|spider|fish|insect/i.test(e.id);
      ctx.save();
      ctx.fillStyle="#0a141877";ctx.fillRect(originX+2*scale,originY+17*scale,13*scale,3*scale);
      function r(a,b,w,h,c){ctx.fillStyle=c;ctx.fillRect(originX+a*scale,originY+b*scale,w*scale,h*scale);}
      if(animal){
        var mouse=e.id==="mouse", fur=color;
        r(2,7,12,8,"#14191c");r(3,8,10,6,fur);
        r(10,5,6,7,"#14191c");r(11,6,4,5,fur);
        r(11,4,2,3,fur);r(14,4,2,3,fur);r(14,8,1,1,"#fff0af");
        r(3,13,3,4+step,"#252927");r(10,13,3,5-step,"#252927");
        r(0,10,4,2,mouse?"#c99b8a":fur);
        r(3,8,6,1,"#d5cdac55");
      }else{
        // Ninja, lutador ou aldeão estilizado; tons diferentes por espécie.
        r(5,1,7,7,"#182022");r(6,2,5,5,"#dbb88d");r(5,1,7,3,npc?"#42413b":"#293237");
        r(6,5,1,1,"#212526");r(9,5,1,1,"#212526");
        r(4,8,9,7,"#171e21");r(5,8,7,6,color);r(3,8,2,5,color);r(12,8,2,5,color);
        r(5,12,7,2,"#2d3336");r(5,14,3,4+step,"#313a3b");r(9,14,3,5-step,"#313a3b");
        r(4,18+step,4,1,"#121b1d");r(9,19-step,4,1,"#121b1d");
        if(!npc){r(13,5,1,9,"#9ca9aa");r(12,12,3,1,"#c7a66a");}
      }
      ctx.restore();
    }

    function drawEntities(game, T, left, top, objects) {
      var ctx = st.ctx;
      var px = function (x) { return (x - left) * T + T / 2; };
      var py = function (y) { return (y - top) * T + T / 2; };
      var commands = (objects || []).slice();
      var sequence = commands.length;

      game.world.npcs.forEach(function (n) {
        commands.push({ kind: "npc", entity: n, depth: n.y, x: n.x,
          order: 1, sequence: sequence++ });
      });
      game.world.monsters.forEach(function (m) {
        commands.push({ kind: "monster", entity: m, depth: m.y, x: m.x,
          order: 1, sequence: sequence++ });
      });
      var p = game.world.player;
      commands.push({ kind: "player", entity: p, depth: p.y, x: p.x,
        order: 2, sequence: sequence++ });

      commands.sort(compareDepth);
      commands.forEach(function (entry) {
        if (entry.kind === "object") {
          drawProp(ctx,entry,T);
          return;
        }
        var entity = entry.entity;
        var cx = px(entity.x);
        var cy = py(entity.y);

        if (cx < -T*2 || cy < -T*2 || cx > st.canvas.width+T*2 || cy > st.canvas.height+T*2) return;
        if (entry.kind === "npc" || entry.kind === "monster") {
          var npc=entry.kind==="npc", def=npc?{name:entity.name,color:"#c0a477"}:CC.monsterDef(entity.id);
          drawCreature(ctx,entity,npc,def.color,cx,cy,T,game.now);
          label(ctx,def.name,cx,cy-T*.78,npc?"#f6d55c":"#ffd4bb");
          if(!npc){
            var bw=T*.72;
            ctx.fillStyle="#321e20";ctx.fillRect(cx-bw/2,cy-T*.55,bw,4);
            ctx.fillStyle="#80d9a2";ctx.fillRect(cx-bw/2,cy-T*.55,bw*entity.hp/entity.hpMax,4);
          }
          return;
        }

        if (!temCorpo(game.character)) {
          // Fallback temporário enquanto o sprite do rank não carregou.
          ctx.beginPath();
          ctx.arc(cx, cy, T * 0.38, 0, Math.PI * 2);
          ctx.fillStyle = RANK_COLOR[game.character.rank] || "#ffffff";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
        }
        // Personagem: 2×2 tiles, com os pés no tile lógico.
        var size = T * 2;
        var x0 = Math.round(cx - size / 2);
        var y0 = Math.round(cy + T / 2 - size);
        drawLayers(ctx, game.character, x0, y0, size);
        label(ctx, game.character.name, cx, y0 - 4, "#f6d55c");
      });
    }

    var hits = [];
    function drawHits(game,T,left,top) {
      var now = performance.now(), ctx = st.ctx;
      hits = hits.filter(function (h) { return now - h.time < 650 && h.floor === game.world.floorId; });
      hits.forEach(function (h) {
        var t = (now-h.time)/650;
        var x = (h.x-left+.5)*T, y = (h.y-top+.5)*T - t*T*.8;
        ctx.save();
        ctx.globalAlpha = 1-t;
        ctx.strokeStyle = h.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x,(h.y-top+.5)*T,T*(.12+t*.36),0,Math.PI*2);ctx.stroke();
        ctx.font = "bold " + Math.max(12, Math.min(22,T*.46)) + "px monospace";
        ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#14191b";
        var label = "-" + h.dmg;
        ctx.strokeText(label,x,y);ctx.fillStyle=h.color;ctx.fillText(label,x,y);
        ctx.restore();
      });
    }

    // Marcadores discretos nos tiles com passagem realmente disponível.
    function drawPassages(game, T, cols, rows, left, top) {
      var index = game.world.transitions && game.world.transitions[game.world.floorId];
      if (!index) return;
      var ctx = st.ctx;
      ctx.save();
      ctx.font = "bold " + Math.max(12, Math.round(T * .44)) + "px monospace";
      ctx.textAlign = "left";
      for (var cy = 0; cy < rows; cy++) {
        for (var cx = 0; cx < cols; cx++) {
          var edge = index.get((left + cx) + "," + (top + cy));
          if (!edge) continue;
          var x = cx * T + 2, y = cy * T + Math.round(T * .44);
          ctx.fillStyle = "rgba(15,25,29,.85)";
          ctx.fillRect(x, cy * T + 1, Math.round(T * .44), Math.round(T * .48));
          ctx.fillStyle = edge.up ? "#f6d383" : "#91d5f0";
          ctx.fillText(edge.up ? "↑" : "↓", x, y);
        }
      }
      ctx.restore();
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
      var objectCommands = drawTiles(game, T, cols, rows, left, top);
      drawEntities(game, T, left, top, objectCommands);
      drawPassages(game,T,cols,rows,left,top);
      drawHits(game,T,left,top);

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
          var material=WA.ground(catalog,t);
          ctx.fillStyle=WA.color(material);
          if(t&&t.cid&&!MC.isWalkable(game.world.region,left+cx,top+cy)&&
             ["water","ice","lava"].indexOf(material[0])<0)ctx.fillStyle="#464c45";
          ctx.fillRect(cx*MINI_TILE,cy*MINI_TILE,MINI_TILE,MINI_TILE);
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
      hit: function (ev, floor) {
        if (!Number.isFinite(ev.x) || !Number.isFinite(ev.y)) return;
        hits.push({ x:ev.x, y:ev.y, dmg:ev.dmg, floor:ev.floor || floor, time:performance.now(),
          color:ev.type === "dano" ? "#ff7b7b" : ev.strong ? "#f9d47c" : "#f2eee2" });
        if (hits.length > 32) hits.shift();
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
      tile: function () { return st.tile; },
      artStats: function () { return JSON.parse(JSON.stringify(lastArt)); }
    };
  }

  return {
    create: create,
    TILE_DEFAULT: TILE_DEFAULT,
    TILE_MIN: TILE_MIN,
    TILE_MAX: TILE_MAX,
    TILE_STEP: TILE_STEP,
    RANK_COLOR: RANK_COLOR,
    compareDepth: compareDepth, drawBlockingPlaceholder: drawBlockingPlaceholder
  };
});
