/* ============================================================
 *  Narutibia Idle — partida (lógica pura, sem DOM)
 *
 *  Junta mundo, combate, missões, saque e mochila. A cada tick
 *  (tempo em ms) devolve os eventos ocorridos, para a tela mostrar
 *  no registro. A persistência fica em progress.js.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./shinobi-system.js"),
      require("./combat-core.js"),
      require("./world-core.js"),
      require("./idle-engine.js"),
      require("./inventory-core.js"),
      require("./drop-core.js"),
      require("./map-core.js"), require("./gear.js"), require("./elemental.js"), require("./boss-core.js")
    );
  } else {
    root.GameCore = factory(root.ShinobiSystem, root.CombatCore, root.WorldCore,
      root.IdleEngine, root.InventoryCore, root.DropCore, root.MapCore, root.Gear, root.Elemental, root.BossCore);
  }
})(typeof self !== "undefined" ? self : this, function (S, CC, WC, IE, IC, DC, MC, Gear, EL, BC) {
  "use strict";

  // Valores ajustáveis em tempo real (painel de desenvolvimento, ver tuning-params.js).
  var TUNE = {
    PLAYER_STEP_MS: 110,  // andar manual
    HUNT_STEP_MS: 180,  // andar em caça automática
    HUNT_RANGE: 10,  // alcance para escolher alvo em caça
    MONSTER_SPAWN_MS: 600,
    SPAWN_CHANCE: 0.5,
    WANDER_CHANCE: 0.3,
    CHASE_STEP_MS: 500,
    WANDER_STEP_MS: 700,
    TALK_RANGE: 2,
    REGEN_SIGHT: 7,  // sem monstro a essa distância, o jogador recupera vida
    REGEN_MS: 1000,
    REGEN_PCT: 0.05  // PLACEHOLDER: 5% da vida máxima por segundo fora de combate
  };

  function createGame(opts) {
    var g = {
      character: opts.character,
      world: WC.createWorld(opts.region, opts.spawn),
      run: IE.createRun(),
      inv: opts.inv || IC.createInventory(),
      table: opts.table,
      rng: opts.rng || Math.random,
      now: 0,
      hp: 0,
      hpMax: 0,
      atk: 0,
      hunt: false,
      resource: null,
      recoveryUntil:0,
      nextAttackAt: 0,
      nextMoveAt: 0,
      nextSpawnAt: 0,
      nextRegenAt: 0,
      skillReadyAt: {},
      buffPending: false,
      elemental: EL.create(),
      boss: BC.create(),
      kills: 0,
      deaths: 0
    };
    g.character.level = Number.isSafeInteger(g.character.level) && g.character.level >= 8 ? g.character.level : 8;
    g.character.xp = Number.isSafeInteger(g.character.xp) && g.character.xp >= 0 ? g.character.xp : 0;
    refreshStats(g);
    g.hp = g.hpMax;
    return g;
  }

  function refreshStats(g) {
    var st = CC.playerStats(g.character);
    var gear = Gear.bonuses(g);
    var level = Math.max(8, g.character.level || 8) - 8;
    g.hpMax = st.hpMax + gear.hp + level * 3;
    g.atk = (st.atk + gear.atk + level * .25) * st.passiveMult;
    g.defense = gear.defense;
    g.attackSpeed = st.attackSpeed;
    g.moveSpeed = st.moveSpeed;
    g.regen = st.regen;
    if (g.hp > g.hpMax) g.hp = g.hpMax;
  }

  function rankIdx(g) {
    return CC.rankIndex(g.character);
  }

  function etapaAtual(g) {
    return Math.max(1, g.character.tree.counters.etapas);
  }

  // Ativas equipadas, na ordem de equipamento (teclas 1 e 2).
  function activeSkills(g) {
    return g.character.tree.equipped.ativa.slice();
  }

  function skillCooldownMs(g, id) {
    return Math.max(0, (g.skillReadyAt[id] || 0) - g.now);
  }

  function setHunt(g, on) {
    g.hunt = !!on;
    if(!g.hunt)g.recoveryUntil=0;
    return [{ type: "caca", on: g.hunt }];
  }

  // Usa uma fusão ativa (id do nó, ex.: "f:fogo+raio"): o próximo golpe sai em dobro.
  function useSkill(g, id) {
    if (activeSkills(g).indexOf(id) < 0) return [{ type: "aviso", text: "Fusão não equipada" }];
    if (skillCooldownMs(g, id) > 0) return [{ type: "aviso", text: "Fusão em recarga" }];
    if (g.buffPending) return [{type:"aviso",text:"Já há uma fusão preparada para o próximo golpe"}];
    g.skillReadyAt[id] = g.now + CC.PLAYER.activeCooldownMs;
    g.buffPending = true;
    return [{ type: "habilidade", id: id, label: S.NODE_BY_ID[id] ? S.NODE_BY_ID[id].label : id }];
  }

  // Andar manual, respeitando o ritmo do passo.
  function move(g, dx, dy) {
    if (g.now < g.nextMoveAt) return [];
    g.nextMoveAt = g.now + TUNE.PLAYER_STEP_MS / g.moveSpeed;
    if (!WC.moveBy(g.world, g.world.player, dx, dy)) {
      return [{ type: "aviso", text: "Caminho bloqueado" }];
    }
    var edge = WC.followTransition(g.world);
    if (!edge) return [];
    var events = g.hunt ? setHunt(g, false) : [];
    // Evita que a caça retome outra região enquanto o jogador explora.
    if (edge.blocked) return events.concat({ type: "aviso", text: "Passagem ocupada ou indisponível. Saia do tile e tente novamente" });
    var event={type:"andar",from:edge.from,to:edge.floor,x:edge.x,y:edge.y};
    if(edge.kind==="portal")event.kind="portal";
    return events.concat(event);
  }

  // Falar com NPC. Só conta se estiver perto.
  function talk(g, npcId) {
    var npc = WC.npcById(g.world, npcId);
    if (!npc) return [{ type: "aviso", text: "NPC não encontrado" }];
    if (CC.dist(g.world.player, npc) > TUNE.TALK_RANGE) {
      return [{ type: "aviso", text: "Chegue perto de " + npc.name }];
    }
    var events = [{ type: "conversa", npc: npc.name }];
    var mission = IE.onTalk(g.character, g.run, npcId).map(function (e) {
      e.source = "missao";
      return e;
    });
    return events.concat(withRewards(g, mission));
  }

  // Recompensa de cada etapa concluída (guia de saque §1 e §6): ouro da etapa
  // e 35% de chance de item. Em modo missão, o pagamento é por etapa.
  function rewardEtapa(g, etapa) {
    var events = [];
    var rank = rankIdx(g);
    var gold = DC.ouroDaEtapa(etapa, rank);
    IC.addGold(g.inv, gold);
    events.push({ type: "ouro", amount: gold, etapa: etapa });

    if (g.rng() < g.table.rules.itemChancePerEtapa) {
      var drop = DC.sortearSaque(g.table, etapa, rank, g.rng);
      if (drop) {
        var r = IC.addItem(g.inv, drop.itemId, 1, drop.rarity);
        if (r.added === 0) {
          events.push({ type: "aviso", text: "Mochila cheia: " + drop.name + " perdido" });
        } else {
          events.push({ type: "drop", itemId: drop.itemId, name: drop.name, rarity: drop.rarity });
        }
      }
    }
    return events;
  }

  // Acrescenta a recompensa de cada etapa presente nos eventos de missão.
  function withRewards(g, events) {
    var out = [];
    events.forEach(function (e) {
      out.push(e);
      if (e.type === "etapa") out = out.concat(rewardEtapa(g, e.total));
    });
    return out;
  }

  function addXp(g, amount) {
    var events=[], c=g.character;
    c.xp=(c.xp||0)+amount;
    while(c.xp>=100+(c.level-8)*35){
      c.xp-=100+(c.level-8)*35;c.level++;
      events.push({type:"level",level:c.level});
    }
    return events;
  }
  function kill(g, m) {
    if (BC.active(g)) {
      var result=BC.finish(g,"win"), reward=result[0];
      g.kills++;
      IC.addGold(g.inv,reward.gold);
      return result.concat(addXp(g,reward.xp));
    }
    var events = [{ type: "morte_monstro", monster: m.id, origin: m.origin, name: CC.monsterDef(m.id).name }];
    if (g.wonsr && m.origin !== undefined) g.wonsr.cooldown[m.origin] = g.now + m.respawnMs;
    WC.removeMonster(g.world, m);
    g.kills += 1;
    var reward=CC.rewards(m.id,g.character.level);
    events=events.concat(addXp(g,reward.xp));
    if (g.resource) {
      // O modo de recurso não avança missões, mesmo com o auto desligado.
      // Inimigos incidentais dão XP, mas não o pagamento do alvo escolhido.
      if(g.resource.id!==m.id||g.resource.floor!==g.world.floorId)return events;
      var coins=Math.floor(reward.gold);
      if(reward.gold>coins&&g.rng()<reward.gold-coins)coins++;
      if(coins){IC.addGold(g.inv,coins);events.push({type:"ouro",amount:coins});}
      if (g.rng() < reward.dropChance) {
        var loot = DC.sortearSaque(g.table, etapaAtual(g), rankIdx(g), g.rng);
        if(loot){
          if(IC.addItem(g.inv,loot.itemId,1,loot.rarity).added)events.push({type:"drop",itemId:loot.itemId,name:loot.name,rarity:loot.rarity});
          else events.push({type:"aviso",text:"Mochila cheia: "+loot.name+" perdido"});
        }
      }
      return events;
    }
    var mission = IE.onKill(g.character, g.run, m.id).map(function (e) {
      e.source = "missao";
      return e;
    });
    return events.concat(withRewards(g, mission));
  }

  // Somente alvos físicos no piso atual, sem atravessar canto ou área segura.
  function elementalTargets(g) {
    var w=g.world,p=w.player;
    if(WC.isSafeZone(w,p.x,p.y))return [];
    return w.monsters.filter(function(m){
      return m.hp>0&&MC.canStep(w.region,p.x,p.y,m.x,m.y)&&!WC.isSafeZone(w,m.x,m.y);
    }).sort(function(a,b){
      // Prioriza o alvo da missão/recurso sem mudar os spawns.
      var preferred=g.resource?[g.resource.id]:IE.missionAt(g.run).monsters||[];
      return Number(preferred.includes(b.id))-Number(preferred.includes(a.id))||a.hp-b.hp||a.y-b.y||a.x-b.x;
    });
  }
  function setElementalAuto(g,on){g.elemental.auto=!!on;}
  function castElement(g,id) {
    function reject(text){return [{type:"aviso",text:text}];}
    if(!EL.known(id)||!EL.mastery(g,id))return reject("Maestria elemental não aprendida");
    if(EL.cool(g,id)>0)return reject("Jutsu em recarga");
    if(g.hp<=0)return reject("Ninja incapacitado");
    var targets=elementalTargets(g),p=g.world.player,d=EL.definitions[id],v=EL.values(g,id);
    if(id==="agua"&&g.hp>=g.hpMax)return reject("Vida já está cheia");
    if(id==="terra"&&EL.shield(g)>0)return reject("Manto de Granito já ativo");
    if(id!=="agua"&&!targets.length)return reject("Nenhum inimigo adjacente ao alcance");
    EL.spend(g,id);
    var ev={type:"jutsu",element:id,label:d.name,x:p.x,y:p.y,floor:g.world.floorId,targets:[]};
    var events=[ev];
    if(id==="agua"){
      ev.heal=Math.min(v.heal,g.hpMax-g.hp);g.hp+=ev.heal;
    }else if(id==="terra"){
      g.elemental.shield=v.barrier;g.elemental.shieldUntil=g.now+EL.SHIELD_MS;ev.shield=v.barrier;
    }else{
      targets.slice(0,id==="vento"?3:1).forEach(function(m){
        var dmg=CC.damage(g.atk,v.multiplier);
        ev.targets.push({x:m.x,y:m.y,dmg:dmg});
        if(id==="raio")m.nextAttackAt=Math.max(m.nextAttackAt,g.now+v.delay);
        if(CC.hit(m,dmg))events=events.concat(kill(g,m));
      });
    }
    return events;
  }
  function autoElement(g) {
    if(!g.hunt||!g.elemental.auto||g.hp<=0)return [];
    var targets=elementalTargets(g);
    var order=[];
    if(g.hp<=g.hpMax*.75)order.push("agua");
    if(targets.length){
      if(g.hp<=g.hpMax*.80||targets.length>=2)order.push("terra");
      if(targets.length>=2)order.push("vento");
      order.push("fogo","raio","vento");
    }
    for(var i=0;i<order.length;i++){
      var id=order[i];
      if(EL.mastery(g,id)&&EL.cool(g,id)===0&&(id!=="terra"||!EL.shield(g))){
        var result=castElement(g,id);if(result[0].type==="jutsu")return result;
      }
    }
    return [];
  }

  function playerAttacks(g) {
    var events = [];
    if (g.now < g.nextAttackAt) return events;
    var target = elementalTargets(g)[0];
    if (!target) return events;

    g.nextAttackAt = g.now + CC.PLAYER.attackMs / g.attackSpeed;
    // O mesmo opt-in de jutsus rege fusões equipadas. Só prepara quando
    // haverá golpe válido agora e o dano normal não bastaria para matar.
    if(g.hunt&&g.elemental.auto&&!g.buffPending&&target.hp>CC.damage(g.atk,1)){
      var ready=activeSkills(g).find(function(id){return skillCooldownMs(g,id)===0;});
      if(ready)events=events.concat(useSkill(g,ready));
    }
    var mult = g.buffPending ? CC.PLAYER.activeMult : 1;
    g.buffPending = false;
    var dmg = CC.damage(g.atk, mult);
    events.push({ type: "golpe", monster: target.id, dmg: dmg, x: target.x, y: target.y, floor: g.world.floorId, strong: mult > 1 });
    if (CC.hit(target, dmg)) {
      events = events.concat(kill(g, target));
    }
    return events;
  }

  function monstersAct(g) {
    var events = [];
    var p = g.world.player;
    // Dentro do depot de Konoha o jogador fica protegido, inclusive contra ataques adjacentes.
    if (WC.isSafeZone && WC.isSafeZone(g.world, p.x, p.y)) return events;
    g.world.monsters.slice().forEach(function (m) {
      var def = CC.monsterDef(m.id);
      var d = CC.dist(m, p);
      if (d <= 1 && MC.canStep(g.world.region,m.x,m.y,p.x,p.y)) {
        if (g.now >= m.nextAttackAt) {
          m.nextAttackAt = g.now + def.cooldownMs;
          var damage = Math.max(1, Math.round(def.atk * (1 - Math.min(75,g.defense)/100)));
          var hit=EL.absorb(g,damage);
          g.hp = Math.max(0, g.hp - hit.damage);
          events.push({ type: "dano", monster: def.name, dmg: hit.damage, blocked:hit.blocked, x: p.x, y: p.y, attackerX:m.x, attackerY:m.y, floor: g.world.floorId });
        }
      } else if (d <= def.sight) {
        if (g.now >= m.nextMoveAt) {
          m.nextMoveAt = g.now + TUNE.CHASE_STEP_MS;
          WC.pursue(g.world, m, p.x, p.y);
        }
      } else if (g.now >= m.nextMoveAt && g.rng() < TUNE.WANDER_CHANCE) {
        m.nextMoveAt = g.now + TUNE.WANDER_STEP_MS;
        WC.wander(g.world, m, g.rng);
      }
    });
    return events;
  }

  function huntMove(g) {
    var p = g.world.player;
    var adjacent = elementalTargets(g).length>0;
    if (adjacent || g.now < g.nextMoveAt) return [];
    var preferred=g.resource?[g.resource.id]:IE.missionAt(g.run).monsters||[];
    var route=WC.nearestPath(g.world,p,TUNE.HUNT_RANGE,function(m){return preferred.includes(m.id);})||
      WC.nearestPath(g.world,p,TUNE.HUNT_RANGE);
    if (!route) return [];
    g.nextMoveAt = g.now + TUNE.HUNT_STEP_MS / g.moveSpeed;
    WC.moveBy(g.world,p,route.first.dx,route.first.dy);
    return [];
  }

  // Com a caça ligada, a missão de conversa leva o jogador até o NPC e ele conversa sozinho.
  function autoTalk(g) {
    if (!g.hunt || g.resource) return [];
    var m = IE.missionAt(g.run);
    if (m.type !== "talk") return [];
    var npc = WC.npcById(g.world, m.npc);
    if (!npc) return [];
    if (CC.dist(g.world.player, npc) <= TUNE.TALK_RANGE) return talk(g, m.npc);
    if (g.now >= g.nextMoveAt) {
      g.nextMoveAt = g.now + TUNE.HUNT_STEP_MS / g.moveSpeed;
      WC.pursue(g.world, g.world.player, npc.x, npc.y);
    }
    return [];
  }

  function trySpawn(g) {
    if (g.now < g.nextSpawnAt) return;
    if (g.world.monsters.length >= WC.TUNE.MAX_MONSTERS) return;
    g.nextSpawnAt = g.now + TUNE.MONSTER_SPAWN_MS;
    if (g.rng() >= TUNE.SPAWN_CHANCE) return;
    var ids = Object.keys(CC.MONSTERS);
    var id = ids[Math.floor(g.rng() * ids.length)];
    WC.spawnMonster(g.world, id, g.rng);
  }

  // Morte do jogador: volta ao spawn com vida cheia. Sem penalidade.
  // Fora de combate, o jogador se recupera devagar.
  function regen(g) {
    var p = g.world.player;
    var near = g.world.monsters.some(function (m) { return CC.dist(p, m) <= TUNE.REGEN_SIGHT; });
    if ((near&&!WC.isSafeZone(g.world,p.x,p.y)) || g.hp >= g.hpMax || g.now < g.nextRegenAt) return;
    g.nextRegenAt = g.now + TUNE.REGEN_MS;
    g.hp = Math.min(g.hpMax, g.hp + Math.max(1, Math.round(g.hpMax * TUNE.REGEN_PCT * g.regen)));
  }

  function respawnIfDead(g) {
    if (g.hp > 0) return [];
    g.deaths += 1;
    g.hp = g.hpMax;
    g.elemental.shield=0;g.elemental.shieldUntil=0;
    var sp = g.world.spawn;
    g.world.comp = MC.componentAt(g.world.region, sp.x, sp.y);
    g.world.player = MC.findWalkableNear(g.world.region, sp.x, sp.y, 20, g.world.comp) || { x: sp.x, y: sp.y };
    return [{ type: "morte_jogador" }];
  }

  // Retirada automática específica do mundo WONSR: dá custo de tempo ao risco,
  // não remove bens. O depot é a zona segura real no piso Z7.
  var RECOVERY_MS=12000;
  function recoverAtDepot(g){
    if(!g.wonsr||!g.hunt)return false;
    var w=g.world,f=w.floorId==="z7"?w:w.floors.z7;
    if(!f||!f.safeZone)return false;
    var p=null;
    for(var r=0;r<=8&&!p;r++)for(var y=-r;y<=r&&!p;y++)for(var x=-r;x<=r&&!p;x++){
      if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;
      var tx=f.spawn.x+x,ty=f.spawn.y+y;
      if(MC.isWalkable(f.region,tx,ty)&&WC.isSafeZone(f,tx,ty)&&
        (!WC.occupied(f,tx,ty)||(f.player.x===tx&&f.player.y===ty&&
          !f.monsters.concat(f.npcs).some(function(m){return m.x===tx&&m.y===ty;}))))p={x:tx,y:ty};
    }
    if(!p||(w.floorId!=="z7"&&!WC.changeFloor(w,"z7")))return false;
    w.player=p;w.comp=MC.componentAt(w.region,p.x,p.y);
    g.recoveryUntil=g.now+RECOVERY_MS;
    g.elemental.shield=0;g.elemental.shieldUntil=0;
    return true;
  }
  function recovering(g){
    return !!(g.recoveryUntil&&g.hunt&&g.world.floorId==="z7"&&
      WC.isSafeZone(g.world,g.world.player.x,g.world.player.y));
  }

  // Avança a partida em dtMs e devolve os eventos.
  function tick(g, dtMs) {
    var events = [];
    if (!(dtMs > 0)) return events;
    g.now += dtMs;
    refreshStats(g);

    if(BC.active(g)){
      BC.autoMove(g,TUNE.HUNT_STEP_MS/g.moveSpeed);
      events=events.concat(autoElement(g));
      if(BC.active(g))events=events.concat(playerAttacks(g));
      if(BC.active(g)){
        events=events.concat(BC.special(g));
        if(g.hp>0&&!BC.active(g).warning)events=events.concat(monstersAct(g));
        if(g.hp<=0){g.deaths++;g.hp=g.hpMax;events=events.concat(BC.finish(g,"defeat"));}
      }
      return events;
    }
    if(recovering(g)){
      regen(g);
      if(g.now<g.recoveryUntil||g.hp<g.hpMax*.85)return events;
      g.recoveryUntil=0;events.push({type:"recovery_end"});
    }else g.recoveryUntil=0;
    if (g.wonsr) g.wonsr.tick(TUNE.HUNT_RANGE); else trySpawn(g);
    if (g.hunt && (!g.wonsr || g.resource || IE.missionAt(g.run).type !== "talk")) huntMove(g);
    events = events.concat(autoTalk(g));
    events = events.concat(autoElement(g));
    events = events.concat(playerAttacks(g));
    events = events.concat(monstersAct(g));
    regen(g);
    var died=g.hp<=0;
    if((died||g.hp<=g.hpMax*.25)&&recoverAtDepot(g)){
      if(died){g.deaths++;g.hp=g.hpMax;events.push({type:"morte_jogador"});}
      events.push({type:"recovery_start",died:died});
    }else events=events.concat(respawnIfDead(g));
    return events;
  }

  return {
    startBoss:BC.start, exitBoss:function(g){return BC.finish(g,"exit");},
    TUNE: TUNE, RECOVERY_MS:RECOVERY_MS,recovering:recovering,
    PLAYER_STEP_MS: TUNE.PLAYER_STEP_MS,
    HUNT_RANGE: TUNE.HUNT_RANGE,
    TALK_RANGE: TUNE.TALK_RANGE,
    createGame: createGame,
    refreshStats: refreshStats,
    activeSkills: activeSkills,
    skillCooldownMs: skillCooldownMs,
    castElement:castElement, setElementalAuto:setElementalAuto, elementalTargets:elementalTargets,
    setHunt: setHunt,
    useSkill: useSkill,
    move: move,
    talk: talk,
    autoTalk: autoTalk,
    tick: tick
  };
});

