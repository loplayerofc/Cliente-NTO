/* ============================================================
 *  Narutibia Idle — mundo (lógica pura, sem DOM)
 *
 *  Posição do jogador, monstros e NPCs sobre o recorte de Konoha
 *  (MapCore). Colisão: tile andável e sem outra entidade.
 *  As posições dos NPCs são aproximadas (PLACEHOLDER): os spawns
 *  oficiais estão em andares diferentes.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./map-core.js"), require("./combat-core.js"));
  } else {
    root.WorldCore = factory(root.MapCore, root.CombatCore);
  }
})(typeof self !== "undefined" ? self : this, function (MC, CC) {
  "use strict";

  // PLACEHOLDER: NPCs de Konoha, em deslocamento a partir do spawn.
  var NPC_LAYOUT = [
    { id: "hokage",  name: "III Hokage", dx: -2, dy: -6 },
    { id: "tsunade", name: "Tsunade",    dx: 5,  dy: -4 },
    { id: "iruka",   name: "Iruka Sensei", dx: -6, dy: 2 },
    { id: "kakashi", name: "Kakashi",    dx: 6,  dy: 3 },
    { id: "anko",    name: "Anko",       dx: -3, dy: 6 }
  ];

  // Valores ajustáveis em tempo real (painel de desenvolvimento, ver tuning-params.js).
  var TUNE = {
    MAX_MONSTERS: 6,  // PLACEHOLDER: monstros vivos ao mesmo tempo
    SPAWN_MIN: 6,  // distância mínima do jogador para nascer
    SPAWN_MAX: 14,  // distância máxima do jogador para nascer
    LEASH: 10  // monstro não se afasta mais que isso do ponto de origem
  };

  // Tamanho mínimo de componente para nascer (evita bolsões fechados do mapa).
  var MIN_COMPONENT = 200;

  // Estados independentes por andar.
  function floorState(world) {
    return {
      region: world.region,
      spawn: { x: world.spawn.x, y: world.spawn.y },
      comp: world.comp,
      safeZone: world.safeZone ? Object.assign({}, world.safeZone) : null,
      player: { x: world.player.x, y: world.player.y },
      monsters: world.monsters,
      npcs: world.npcs
    };
  }

  function restoreFloor(world, state) {
    world.region = state.region;
    world.spawn = state.spawn;
    world.comp = state.comp;
    world.safeZone = state.safeZone;
    world.player = state.player;
    world.monsters = state.monsters;
    world.npcs = state.npcs;
  }

  function registerFloor(world, id, region, spawn) {
    if (!world || !id || !region || !spawn) return false;
    if (world.floors[id]) return false;

    MC.components(region);

    var start = MC.spawnNear(
      region, spawn.x, spawn.y, MIN_COMPONENT, 300
    );

    if (!start) return false;

    world.floors[id] = {
      region: region,
      spawn: { x: start.x, y: start.y },
      comp: start.comp,
      safeZone: spawn.safeRadius > 0 ? {
        x: spawn.x,
        y: spawn.y,
        radius: spawn.safeRadius,
        spawnOuter: spawn.spawnOuter || (spawn.safeRadius + 18)
      } : null,
      player: { x: start.x, y: start.y },
      monsters: [],
      npcs: []
    };

    return true;
  }

  function changeFloor(world, id) {
    if (!world || world.bounds || !world.floors || id === world.floorId) return false;

    var target = world.floors[id];
    if (!target || !MC.isWalkable(target.region, target.player.x, target.player.y)) return false;
    var nextComp = MC.componentAt(target.region, target.player.x, target.player.y);
    if (nextComp < 0) return false;
    target.comp = nextComp;

    // Salva o piso atual antes de ativar o destino.
    world.floors[world.floorId] = floorState(world);
    restoreFloor(world, target);
    world.floorId = id;

    return true;
  }

  // Escadas por flags floorchange e portais com destino explícito no OTBM.
  // Validação novamente no mundo carregado: pisos ausentes ou colisões
  // diferentes nunca levam a um destino aproximado.
  function attachTransitions(world, data) {
    world.transitions = Object.create(null);
    if (!data || data.version !== 1 || !Array.isArray(data.transitions)) return 0;
    var count = 0;
    function attach(row,portal) {
      if (!Array.isArray(row) || row.length !== (portal?7:6) || !row.every(Number.isSafeInteger)) return;
      var z=row[0],x=row[1],y=row[2],tz=row[3],tx=row[4],ty=row[5],sid=row[6];
      if (portal ? (z===tz&&x===tx&&y===ty) : Math.abs(z-tz)!==1) return;
      var id="z"+z,to="z"+tz,fromFloor=world.floors[id],toFloor=world.floors[to];
      if (!fromFloor || !toFloor ||
          !MC.isWalkable(fromFloor.region,x,y) ||
          !MC.isWalkable(toFloor.region,tx,ty)) return;
      // A instalação nunca faz de um tile qualquer um portal: o objeto real
      // validado pelo extrator precisa existir na camada carregada.
      if(portal&&(![1387,5023,5024].includes(sid)||
        !MC.objectsAt(fromFloor.region.objects,fromFloor.region,x,y).some(function(obj){return obj.serverId===sid;})))return;
      var index=world.transitions[id]||(world.transitions[id]=new Map()),key=x+","+y;
      if(index.has(key))return;
      var edge={from:id,floor:to,x:tx,y:ty,up:tz<z};
      if(portal){edge.kind="portal";edge.sid=sid;}
      index.set(key,edge);count++;
    }
    data.transitions.forEach(function(row){attach(row,false);});
    if(Array.isArray(data.portals))data.portals.forEach(function(row){attach(row,true);});
    return count;
  }

  function transitionAt(world, x, y) {
    var index = world.transitions && world.transitions[world.floorId];
    return index && index.get(x + "," + y) || null;
  }

  // Só é chamado após um passo manual. Não encadeia passagens, não vale
  // para spawns/viagens e não considera o jogador estacionado no outro piso.
  function followTransition(world) {
    var edge = transitionAt(world, world.player.x, world.player.y);
    if (!edge) return null;
    var sameFloor=edge.floor===world.floorId;
    var target=sameFloor?world:world.floors[edge.floor];
    if (world.bounds || !target || !MC.isWalkable(target.region, edge.x, edge.y) ||
        target.npcs.concat(target.monsters).some(function (ent) {
          return ent.x === edge.x && ent.y === edge.y;
        })) return { blocked: true };
    var comp = MC.componentAt(target.region, edge.x, edge.y);
    if (comp < 0) return { blocked: true };
    if(sameFloor){
      world.player={x:edge.x,y:edge.y};world.comp=comp;
      return edge;
    }
    world.floors[world.floorId] = floorState(world);
    target.player = { x: edge.x, y: edge.y };
    target.comp = comp;
    restoreFloor(world, target);
    world.floorId = edge.floor;
    return edge;
  }

  // Zonas seguras opcionais (ex.: depot de Konoha). Monstros não nascem
  // nem entram nelas; o jogador continua livre para atravessar a cidade.
  function isSafeZone(world, x, y) {
    var z = world && world.safeZone;
    return !!(z && Math.max(Math.abs(x - z.x), Math.abs(y - z.y)) <= z.radius);
  }

  function createWorld(region, spawn) {
    MC.components(region);
    // Nasce no tile mais próximo que pertence a uma área grande e conectada.
    var start = MC.spawnNear(region, spawn.x, spawn.y, MIN_COMPONENT, 300) ||
      { x: spawn.x, y: spawn.y, comp: MC.componentAt(region, spawn.x, spawn.y) };
   var world = {
      floorId: "default",
      floors: {},
      region: region,
      spawn: { x: start.x, y: start.y },
      comp: start.comp,
      safeZone: spawn.safeRadius > 0 ? {
        x: spawn.x, y: spawn.y, radius: spawn.safeRadius,
        spawnOuter: spawn.spawnOuter || (spawn.safeRadius + 18)
      } : null,
      player: { x: start.x, y: start.y },
      monsters: [],
      npcs: []
    };
    NPC_LAYOUT.forEach(function (n) {
      var p = MC.findWalkableNear(region, start.x + n.dx, start.y + n.dy, 6, start.comp);
      if (p) world.npcs.push({ id: n.id, name: n.name, x: p.x, y: p.y });
    });

    world.floors.default = floorState(world);

    return world;
  }

  function connectKonoha(world, regions) {
    world.floorId = "z7";
    world.floors.z7 = floorState(world);
    delete world.floors.default;
    // A proteção do depot pertence apenas ao piso principal.
    Object.keys(regions).forEach(function (id) {
      if (id !== "z7") registerFloor(world, id, regions[id], world.spawn);
    });
  }

  function npcById(world, id) {
    for (var i = 0; i < world.npcs.length; i++) {
      if (world.npcs[i].id === id) return world.npcs[i];
    }
    return null;
  }

  function occupied(world, x, y) {
    if (world.player && world.player.x === x && world.player.y === y) return true;
    for (var i = 0; i < world.npcs.length; i++) {
      if (world.npcs[i].x === x && world.npcs[i].y === y) return true;
    }
    for (var j = 0; j < world.monsters.length; j++) {
      if (world.monsters[j].x === x && world.monsters[j].y === y) return true;
    }
    return false;
  }

  function inArena(world,x,y){
    var b=world.bounds;return !b||(x>=b.x-3&&x<=b.x+3&&y>=b.y-3&&y<=b.y+3);
  }
  function canEnter(world, x, y, ent) {
    if(!inArena(world,x,y))return false;
    if (!MC.isWalkable(world.region, x, y) || occupied(world, x, y)) return false;
    // Entidades com home são monstros; não podem invadir o perímetro seguro.
    if (ent && ent.home && isSafeZone(world, x, y)) return false;
    return true;
  }

  // Move `ent` por (dx, dy) se o destino estiver livre.
  function moveBy(world, ent, dx, dy) {
    var nx = ent.x + dx;
    var ny = ent.y + dy;
    if (!MC.canStep(world.region, ent.x, ent.y, nx, ny)) return false;
    if (!canEnter(world, nx, ny, ent)) return false;
    ent.x = nx;
    ent.y = ny;
    return true;
  }

  var DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  var PATH_NODES = 6000; // alcança spawns fora de zonas seguras sem busca excessiva

  // Primeiro passo de um caminho até (tx, ty), por busca em largura.
  // O alvo pode estar ocupado (é o ponto de chegada). Devolve {dx, dy} ou null.
  function nextStep(world, ent, tx, ty) {
    if (ent.x === tx && ent.y === ty) return null;
    var seen = {};
    seen[ent.x + "," + ent.y] = true;
    var queue = [{ x: ent.x, y: ent.y, first: null }];
    var head = 0;
    while (head < queue.length && head < PATH_NODES) {
      var cur = queue[head++];
      for (var i = 0; i < DIRS8.length; i++) {
        var dx = DIRS8[i][0];
        var dy = DIRS8[i][1];
        var nx = cur.x + dx;
        var ny = cur.y + dy;
        var key = nx + "," + ny;
        if (seen[key]) continue;
if (!inArena(world,nx,ny)||!MC.canStep(world.region, cur.x, cur.y, nx, ny)) continue;

var isGoal = nx === tx && ny === ty;
if (!isGoal && !canEnter(world, nx, ny, ent)) continue;
        if (isGoal && ent.home && isSafeZone(world, nx, ny)) continue;
        seen[key] = true;
        var first = cur.first || { dx: dx, dy: dy };
        if (isGoal) return first;
        queue.push({ x: nx, y: ny, first: first });
      }
    }
    return null;
  }

  // Anda um passo pelo caminho até o alvo. Devolve true se andou.
  function pursue(world, ent, tx, ty) {
    var s = nextStep(world, ent, tx, ty);
    if (!s) return false;
    return moveBy(world, ent, s.dx, s.dy);
  }

  function nearestMonster(world, from, maxDist) {
    var best = null;
    var bestD = Infinity;
    world.monsters.forEach(function (m) {
      var d = CC.dist(from, m);
      if (d <= maxDist && d < bestD) {
        best = m;
        bestD = d;
      }
    });
    return best;
  }

  // Escolha local pelo comprimento real do caminho, não pela distância
  // geométrica. Uma única BFS encontra primeiro o alvo alcançável mais
  // próximo; a fronteira limita o raio em passos, inclusive o último golpe.
  // O jogador não escolhe dois alvos em lados opostos de uma parede a cada tick.
  function nearestPath(world, from, maxDist, predicate) {
    var goals = new Map();
    world.monsters.forEach(function(m){
      if(CC.dist(from,m)<=maxDist&&(!predicate||predicate(m)))goals.set(m.x+","+m.y,m);
    });
    if(!goals.size)return null;
    var seen=new Set([from.x+","+from.y]);
    var queue=[{x:from.x,y:from.y,first:null,steps:0}],head=0;
    while(head<queue.length&&head<PATH_NODES){
      var cur=queue[head++];
      if(cur.steps>=maxDist)continue;
      for(var i=0;i<DIRS8.length;i++){
        var dx=DIRS8[i][0],dy=DIRS8[i][1],x=cur.x+dx,y=cur.y+dy,key=x+","+y;
        if(seen.has(key)||!inArena(world,x,y)||!MC.canStep(world.region,cur.x,cur.y,x,y))continue;
        var first=cur.first||{dx:dx,dy:dy},goal=goals.get(key);
        if(goal){
          // Um golpe feito do lado protegido do depot não seria válido.
          if(!isSafeZone(world,cur.x,cur.y)&&!isSafeZone(world,x,y))
            return {target:goal,first:first,steps:cur.steps+1};
          continue;
        }
        if(!canEnter(world,x,y,from))continue;
        seen.add(key);
        queue.push({x:x,y:y,first:first,steps:cur.steps+1});
      }
    }
    return null;
  }

  function nearestReachable(world, from, maxDist, predicate) {
    var path=nearestPath(world,from,maxDist,predicate);
    return path?path.target:null;
  }

  function removeMonster(world, monster) {
    var i = world.monsters.indexOf(monster);
    if (i >= 0) world.monsters.splice(i, 1);
  }

  // Tenta nascer um monstro entre SPAWN_MIN e SPAWN_MAX do jogador.
  function spawnMonster(world, id, rng) {
    if (world.monsters.length >= TUNE.MAX_MONSTERS) return null;
    var p = world.player;
    var safe = world.safeZone;
    var playerInsideSafe = isSafeZone(world, p.x, p.y);
    for (var tries = 0; tries < 120; tries++) {
      var anchorX = playerInsideSafe ? safe.x : p.x;
      var anchorY = playerInsideSafe ? safe.y : p.y;
      var span = playerInsideSafe
        ? Math.max(1, safe.spawnOuter)
        : (TUNE.SPAWN_MAX - TUNE.SPAWN_MIN);
      var dx = Math.floor(rng() * (span * 2 + 1)) - span;
      var dy = Math.floor(rng() * (span * 2 + 1)) - span;
      var d = Math.max(Math.abs(dx), Math.abs(dy));
      if (playerInsideSafe) {
        if (d < safe.radius + 3 || d > safe.spawnOuter) continue;
      } else if (d < TUNE.SPAWN_MIN || d > TUNE.SPAWN_MAX) {
        continue;
      }
      var x = anchorX + dx;
      var y = anchorY + dy;
      if (isSafeZone(world, x, y)) continue;
      // Só nasce no mesmo componente do jogador: monstro inalcançável não serve para caça.
      if (MC.componentAt(world.region, x, y) !== world.comp) continue;
      // Só nasce se o jogador achar caminho até ele (muro longo separa áreas do mesmo componente).
      if (!canEnter(world, x, y) || !nextStep(world, p, x, y)) continue;
      var m = CC.createMonster(id, x, y);
      world.monsters.push(m);
      return m;
    }
    return null;
  }

  // Monstro vagando: fica dentro de LEASH do ponto de origem.
  function wander(world, m, rng) {
    var dx = Math.floor(rng() * 3) - 1;
    var dy = Math.floor(rng() * 3) - 1;
    if (dx === 0 && dy === 0) return false;
    if (Math.max(Math.abs(m.x + dx - m.home.x), Math.abs(m.y + dy - m.home.y)) > TUNE.LEASH) return false;
    return moveBy(world, m, dx, dy);
  }

  return {
    TUNE: TUNE,
    NPC_LAYOUT: NPC_LAYOUT,
    MAX_MONSTERS: TUNE.MAX_MONSTERS,
    SPAWN_MIN: TUNE.SPAWN_MIN,
    SPAWN_MAX: TUNE.SPAWN_MAX,
    LEASH: TUNE.LEASH,
    createWorld: createWorld,
    connectKonoha: connectKonoha,
    registerFloor: registerFloor,
    changeFloor: changeFloor,
    attachTransitions: attachTransitions,
    transitionAt: transitionAt,
    followTransition: followTransition,
    npcById: npcById,
    occupied: occupied,
    canEnter: canEnter,
    moveBy: moveBy,
    inArena:inArena,
    nextStep: nextStep,
    pursue: pursue,
    nearestMonster: nearestMonster,
    nearestReachable: nearestReachable, nearestPath: nearestPath,
    MIN_COMPONENT: MIN_COMPONENT,
    isSafeZone: isSafeZone,
    removeMonster: removeMonster,
    spawnMonster: spawnMonster,
    wander: wander
  };
});

