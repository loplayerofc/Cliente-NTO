/* Narutibia Idle — desenho do mundo em canvas (só renderização).
 * Lê o estado da partida (GameCore) e o mapa de Konoha (MapCore).
 * Mundo em tiles de 32 px. Zoom só em múltiplos de 32 (32, 64, 96), para a arte
 * ficar com pixels inteiros (sem serrilhado). O quadro do personagem ocupa 1,5×1,5 tiles,
 * com os pés no fim do tile.
 * Entidades originais usam a mesma ordenação de profundidade dos objetos. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./map-core.js"), require("./combat-core.js"), require("./world-art.js"), require("./entity-art.js"), require("./elemental.js"), require("./element-fx.js"),require("./boss-core.js"));
  } else {
    root.MapView = factory(root.MapCore, root.CombatCore, root.WorldArt, root.EntityArt, root.Elemental, root.ElementFX, root.BossCore);
  }
})(typeof self !== "undefined" ? self : this, function (MC, CC, WA, EA, EL, FX, BC) {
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

  // Rótulos têm uma passagem própria: não pintar em cima de atores, barras
  // de HP ou outros nomes. O alvo de combate tem prioridade. Se não couber,
  // mantém o sprite/barra de HP e omite somente o nome secundário.
  function intersects(a,b){
    return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  }
  function placeLabels(requests, reserved, width, height) {
    var placed=[],occupied=reserved.slice(),margin=2;
    requests.slice().sort(function(a,b){return a.priority-b.priority||a.distance-b.distance||a.cy-b.cy||a.cx-b.cx;}).forEach(function(r){
      if(r.cx<0||r.cx>width||r.cy<0||r.cy>height||r.w>width-2*margin)return;
      // Move apenas para cima e poucos pixels na horizontal: associação
      // visual ao ator permanece clara mesmo com vários inimigos adjacentes.
      for(var dy=0;dy<=36;dy+=18){
        var box={x:Math.round(Math.max(margin,Math.min(width-r.w-margin,r.cx-r.w/2))),
          y:Math.round(r.top-dy),w:r.w,h:r.h};
        if(box.y<margin||box.y+box.h>height-margin||occupied.some(function(o){return intersects(box,o);}))continue;
        occupied.push(box);placed.push(Object.assign({},r,box));break;
      }
    });
    return placed;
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

    var labelFont = "bold 12px Verdana, Tahoma, sans-serif";
    function renderLabels(ctx, labels){
      ctx.save();ctx.font=labelFont;ctx.textAlign="center";ctx.textBaseline="alphabetic";
      labels.forEach(function(r){
        ctx.fillStyle="rgba(15,21,24,.88)";
        ctx.fillRect(r.x,r.y,r.w,r.h);
        ctx.fillStyle=r.color;ctx.fillText(r.text,r.x+r.w/2,r.y+r.h-4);
      });
      ctx.restore();
    }

    var pers = null, motion = EA.createMotion();
    var lastEntities = {player:null, monsters:[], npcs:[], labels:[]}, portraitCache = null;
    function drawActor(ctx, appearance, pose, cx, cy, T) {
      var size=T*(appearance.glow?2.0:1.5);
      EA.draw(ctx,appearance,pose,Math.round(cx-size/2),Math.round(cy+T/2-size*44/48),size);
    }

    function drawEntities(game, T, left, top, objects) {
      var ctx = st.ctx;
      var px = function (x) { return (x - left) * T + T / 2; };
      var py = function (y) { return (y - top) * T + T / 2; };
      var commands = (objects || []).slice();
      var sequence = commands.length;
      var now=performance.now();motion.reset(game.world);
      lastEntities={player:null,monsters:[],npcs:[],labels:[]};
      var requests=[],reserved=[],bars=[];
      var preferred=game.resource?[game.resource.id]:null;
      var p=game.world.player;
      function annotate(entity,appearance,cx,cy,text,color,priority,hp){
        var offset=appearance.glow?1.5:1.05;
        // Reserva a silhueta central e a barra de HP, não toda a margem
        // transparente do canvas 48x48.
        reserved.push({x:cx-T*.34,y:cy-T*(offset-.10),w:T*.68,h:T*(offset+.40)});
        var by=Math.round(cy-T*(offset-.06)),bw=Math.round(T*.72);
        if(hp!==undefined){
          var bar={x:Math.round(cx-bw/2),y:by,w:bw,h:3,hp:hp};
          bars.push(bar);reserved.push(bar);
        }
        if(!text)return;
        ctx.font=labelFont;
        var w=Math.ceil(ctx.measureText(text).width+10);
        // Mesmo um nome muito longo escolhido pelo usuário não transborda.
        var maxW=Math.min(180,st.canvas.width-4);
        if(maxW<20)return;
        if(w>maxW){
          while(text.length>1&&ctx.measureText(text+"…").width+10>maxW)text=text.slice(0,-1);
          text+="…";w=Math.ceil(ctx.measureText(text).width+10);
        }
        requests.push({id:entity.id||"player",text:text,cx:cx,cy:cy,top:by-17,w:w,h:16,color:color,
          priority:priority,distance:CC.dist(p,entity)});
      }

      game.world.npcs.forEach(function (n) {
        commands.push({ kind: "npc", entity: n, depth: n.y, x: n.x,
          order: 1, sequence: sequence++ });
      });
      game.world.monsters.forEach(function (m) {
        commands.push({ kind: "monster", entity: m, depth: m.y, x: m.x,
          order: 1, sequence: sequence++ });
      });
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
          var pose=motion.pose(entity,now), appearance=EA.creatureAppearance(npc?entity.name:entity.id,npc);
          drawActor(ctx,appearance,pose,cx,cy,T);
          lastEntities[npc?"npcs":"monsters"].push({id:entity.id,kind:appearance.kind,pose:pose});
          var priority=npc?3:appearance.glow?0:preferred&&preferred.includes(entity.id)?0:CC.dist(p,entity)<=1?0:2;
          annotate(entity,appearance,cx,cy,def.name,npc?"#f6d55c":"#ffd4bb",priority,npc?undefined:Math.max(0,Math.min(1,entity.hp/entity.hpMax)));
          return;
        }
        var playerPose=motion.pose(entity,now);
        var playerArt=EA.playerAppearance(game.character,pers);
        drawActor(ctx,playerArt,playerPose,cx,cy,T);
        lastEntities.player=playerPose;
        annotate(entity,playerArt,cx,cy,game.world.bounds?null:game.character.name,"#f6d55c",1);
      });
      bars.forEach(function(b){
        ctx.fillStyle="#321e20";ctx.fillRect(b.x,b.y,b.w,b.h);
        ctx.fillStyle="#80d9a2";ctx.fillRect(b.x,b.y,b.w*b.hp,b.h);
      });
      var labels=placeLabels(requests,reserved,st.canvas.width,st.canvas.height);
      renderLabels(ctx,labels);
      lastEntities.labels=labels.map(function(r){return {id:r.id,text:r.text,x:r.x,y:r.y,w:r.w,h:r.h};});
    }

    var hits = [], effects=[];
    function drawEffects(game,T,left,top){
      var now=performance.now(),ctx=st.ctx,p=game.world.player;
      effects=effects.filter(function(h){return now-h.time<FX.DURATION&&h.floor===game.world.floorId;});
      FX.shield(ctx,(p.x-left+.5)*T,(p.y-top+.5)*T,T,EL.shield(game));
      effects.forEach(function(h){
        var t=(now-h.time)/FX.DURATION,x=(h.x-left+.5)*T,y=(h.y-top+.5)*T;
        FX.draw(ctx,h.element,x,y,T,t);
      });
    }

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
        var label = h.label || ("-" + h.dmg);
        ctx.strokeText(label,x,y);ctx.fillStyle=h.color;ctx.fillText(label,x,y);
        ctx.restore();
      });
    }

    // Marcadores discretos nos tiles com passagem realmente disponível.
    var lastPassages=[];
    function drawPassages(game, T, cols, rows, left, top) {
      lastPassages=[];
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
          lastPassages.push({kind:edge.kind||"stairs",x:left+cx,y:top+cy,floor:edge.floor});
          if(edge.kind==="portal"){
            // Motivo próprio: núcleo escuro, anel octogonal e quatro pontos de chakra.
            var px=cx*T,py=cy*T,u=Math.max(1,Math.round(T/12)),mx=Math.round(px+T/2),my=Math.round(py+T/2);
            ctx.fillStyle="rgba(29,22,61,.78)";ctx.fillRect(mx-4*u,my-3*u,8*u,6*u);
            ctx.fillStyle="#6858a4";ctx.fillRect(mx-3*u,my-4*u,6*u,2*u);ctx.fillRect(mx-3*u,my+2*u,6*u,2*u);
            ctx.fillRect(mx-4*u,my-2*u,2*u,4*u);ctx.fillRect(mx+2*u,my-2*u,2*u,4*u);
            ctx.fillStyle="#bceffa";ctx.fillRect(mx-u,my-4*u,2*u,u);ctx.fillRect(mx-u,my+3*u,2*u,u);
            ctx.fillRect(mx-4*u,my,u,u);ctx.fillRect(mx+3*u,my-u,u,u);
            ctx.fillStyle="#a68ee9";ctx.fillRect(mx-u,my-u,2*u,2*u);
            ctx.fillStyle="rgba(15,25,29,.90)";ctx.fillRect(px+1,py+1,Math.round(T*.44),Math.round(T*.48));
            ctx.fillStyle="#c7f6ff";ctx.fillText("◇",px+2,py+Math.round(T*.44));
            continue;
          }
          var x = cx * T + 2, y = cy * T + Math.round(T * .44);
          ctx.fillStyle = "rgba(15,25,29,.85)";
          ctx.fillRect(x, cy * T + 1, Math.round(T * .44), Math.round(T * .48));
          ctx.fillStyle = edge.up ? "#f6d383" : "#91d5f0";
          ctx.fillText(edge.up ? "↑" : "↓", x, y);
        }
      }
      ctx.restore();
    }

    var arenaStats=null,previousWorld=null,previousFloor=null;
    function drawArena(game,T,left,top){
      arenaStats=null;
      var a=BC&&BC.active(game);if(!a)return;
      var ctx=st.ctx,b=game.world.bounds,x=(b.x-3-left)*T,y=(b.y-3-top)*T,w=7*T,c=st.canvas;
      ctx.fillStyle="rgba(8,13,20,.68)";
      ctx.fillRect(0,0,c.width,Math.max(0,y));ctx.fillRect(0,y+w,c.width,Math.max(0,c.height-y-w));
      ctx.fillRect(0,y,Math.max(0,x),w);ctx.fillRect(x+w,y,Math.max(0,c.width-x-w),w);
      ctx.strokeStyle=BC.defs[a.id].color;ctx.lineWidth=3;ctx.strokeRect(x+1,y+1,w-2,w-2);
      var tiles=BC.warningTiles(game);
      tiles.forEach(function(p){
        var px=(p.x-left)*T,py=(p.y-top)*T;
        ctx.fillStyle=a.warning.phase===2?"rgba(246,82,52,.62)":"rgba(231,139,55,.55)";
        ctx.fillRect(px+1,py+1,T-2,T-2);
        ctx.strokeStyle="#ffe098";ctx.lineWidth=2;ctx.strokeRect(px+2,py+2,T-4,T-4);
        ctx.fillStyle="#ffe098";ctx.fillRect(px+T/2-1,py+T/2-5,3,7);ctx.fillRect(px+T/2-1,py+T/2+4,3,3);
      });
      arenaStats={id:a.id,tiles:tiles,phase:BC.phase(BC.boss(game))};
    }
    // A entrada de evento também pode anteceder o primeiro frame do novo piso.
    // Limpa efeitos antigos ANTES de enfileirar eventos da nova cena.
    function syncWorld(world){
      if(previousWorld!==world||previousFloor!==world.floorId){
        previousWorld=world;previousFloor=world.floorId;hits=[];effects=[];
        motion.reset(null);motion.reset(world);
      }
    }
    function drawMain(game) {
      syncWorld(game.world);
      fit(st.canvas);
      var c = st.canvas;
      var ctx = st.ctx;
      var T = st.tile;
      var cols = Math.ceil(c.width / T) + 1;
      var rows = Math.ceil(c.height / T) + 1;
      var p = game.world.player;
      var left = p.x - Math.floor(cols / 2);
      var top = p.y - Math.floor(rows / 2);

      ctx.clearRect(0,0,c.width,c.height);
      ctx.save();
      ctx.beginPath();ctx.arc(c.width/2,c.height/2,Math.min(c.width,c.height)/2,0,Math.PI*2);ctx.clip();
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, c.width, c.height);
      var objectCommands = drawTiles(game, T, cols, rows, left, top);
      drawArena(game,T,left,top);
      drawEntities(game, T, left, top, objectCommands);
      drawPassages(game,T,cols,rows,left,top);
      drawEffects(game,T,left,top);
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

      ctx.clearRect(0,0,c.width,c.height);
      ctx.save();
      ctx.beginPath();ctx.arc(c.width/2,c.height/2,Math.min(c.width,c.height)/2,0,Math.PI*2);ctx.clip();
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
      // Passage symbols on the radar use the same real links as the world.
      var passages=game.world.transitions&&game.world.transitions[game.world.floorId];
      if(passages)passages.forEach(function(edge,key){
        var xy=key.split(",").map(Number),mx=(xy[0]-left)*MINI_TILE,my=(xy[1]-top)*MINI_TILE;
        if(mx<0||my<0||mx>=c.width||my>=c.height)return;
        ctx.fillStyle=edge.kind==="portal"?"#c4a2ff":edge.up?"#91e6bc":"#f6d58b";
        ctx.fillRect(mx-1,my-1,MINI_TILE+2,MINI_TILE+2);
      });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.floor(cols / 2) * MINI_TILE - 1, Math.floor(rows / 2) * MINI_TILE - 1, MINI_TILE + 2, MINI_TILE + 2);
      ctx.restore();
    }

    return {
      // O retrato usa exatamente a mesma arte e paleta que o mapa.
      retrato: function (ch, tamanho) {
        if (!ch || typeof document === "undefined") return null;
        var s=tamanho||128, appearance=EA.playerAppearance(ch,pers);
        var key=JSON.stringify([appearance,s]);
        if(portraitCache&&portraitCache.key===key)return portraitCache.url;
        var c=document.createElement("canvas");c.width=c.height=s;
        EA.draw(c.getContext("2d"),appearance,{direction:"south",action:"idle",frame:0},0,0,s);
        portraitCache={key:key,url:c.toDataURL("image/png")};return portraitCache.url;
      },
      setPersonagem: function (catalog) {
        pers=catalog;portraitCache=null;
      },
      hit: function (ev, floor, world) {
        if(world){syncWorld(world);if(ev.floor&&ev.floor!==world.floorId)return;}
        if(ev.type==="jutsu"&&EL.known(ev.element)){
          var time=performance.now(),f=ev.floor||floor,color=EL.definitions[ev.element].color;
          var targets=ev.targets&&ev.targets.length?ev.targets:[{x:ev.x,y:ev.y}];
          if(world&&f===world.floorId&&ev.targets&&ev.targets.length){
            motion.reset(world);motion.attack(world.player,targets[0].x,targets[0].y,time);
          }
          targets.forEach(function(v){
            effects.push({element:ev.element,x:v.x,y:v.y,time:time,floor:f});
            hits.push({x:v.x,y:v.y,time:time,floor:f,color:color,label:v.dmg?"-"+v.dmg:ev.heal?"+"+ev.heal+" HP":"+"+ev.shield+" Escudo"});
          });
          effects=effects.slice(-24);hits=hits.slice(-32);return;
        }
        if(world&&(!ev.floor||ev.floor===world.floorId)){
          motion.reset(world);
          if(ev.type==="golpe")motion.attack(world.player,ev.x,ev.y,performance.now());
          else if(ev.type==="dano"){
            var attacker=world.monsters.find(function(m){return m.x===ev.attackerX&&m.y===ev.attackerY;});
            if(attacker)motion.attack(attacker,world.player.x,world.player.y,performance.now());
          }
        }
        if (!Number.isFinite(ev.x) || !Number.isFinite(ev.y)) return;
        hits.push({ x:ev.x, y:ev.y, dmg:ev.dmg, floor:ev.floor || floor, time:performance.now(),
          label:ev.blocked?((ev.dmg?"-"+ev.dmg+" • ":"")+"-"+ev.blocked+" Escudo"):null,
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
      arenaStats: function(){return arenaStats;},
      passageStats: function(){return lastPassages.slice();},
      artStats: function () { return JSON.parse(JSON.stringify(lastArt)); },
      entityStats: function () { return JSON.parse(JSON.stringify(lastEntities)); },
      effectStats: function () {return effects.map(function(e){return {element:e.element,floor:e.floor,x:e.x,y:e.y};});}
    };
  }

  return {
    create: create,
    TILE_DEFAULT: TILE_DEFAULT,
    TILE_MIN: TILE_MIN,
    TILE_MAX: TILE_MAX,
    TILE_STEP: TILE_STEP,
    RANK_COLOR: RANK_COLOR,
    compareDepth: compareDepth, drawBlockingPlaceholder: drawBlockingPlaceholder, placeLabels:placeLabels
  };
});
