/* ============================================================
 *  Narutibia Idle — combate (lógica pura, sem DOM)
 *
 *  Monstros, atributos do jogador por rank e regra de dano.
 *  Os valores são PLACEHOLDER: a ordem de dificuldade segue o
 *  projeto (Mouse < Wolf < Boxer < Bandit Sword < Ice Wolf < Samurai),
 *  mas os números não são os do servidor.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./shinobi-system.js"), require("./affinity.js"));
  } else {
    root.CombatCore = factory(root.ShinobiSystem, root.Affinity);
  }
})(typeof self !== "undefined" ? self : this, function (S, A) {
  "use strict";

  // PLACEHOLDER: monstros de Konoha. Nomes e alcance de visão.
  var MONSTERS = {
    mouse:   { name: "Mouse",        hp: 20, atk: 1, cooldownMs: 1800, sight: 5, color: "#9c8f7a" },
    wolf:    { name: "Wolf",         hp: 30, atk: 2, cooldownMs: 1600, sight: 6, color: "#7d8795" },
    boxer:   { name: "Boxer",        hp: 45, atk: 3, cooldownMs: 1500, sight: 6, color: "#b5651d" },
    bandit:  { name: "Bandit Sword", hp: 55, atk: 4, cooldownMs: 1500, sight: 7, color: "#6b4f3a" },
    icewolf: { name: "Ice Wolf",     hp: 40, atk: 3, cooldownMs: 1500, sight: 6, color: "#8fc1e3" },
    samurai: { name: "Samurai",      hp: 80, atk: 5, cooldownMs: 1400, sight: 7, color: "#a33b3b" }
  };

  // Provas originais, isoladas em recortes 7×7 andáveis da WONSR.
  // Não entram na lista de espécies para spawns comuns.
  var BOSSES = {
    "boss:granito": {name:"Guardião do Granito", trophy:"Selo de Granito", level:8, hp:126, atk:4, cooldownMs:1500, sight:8,
      floor:"z8", x:2095,y:2056, color:"#d3b88a", pattern:"square", special:"Impacto sísmico", specialDamage:18, interval:5200, warn:1500,
      reward:75,repeat:20,xp:50,retry:300000,art:"golem"},
    "boss:brasa": {name:"Fera da Brasa", trophy:"Selo de Brasa", level:15, hp:260, atk:7, cooldownMs:1400,sight:8,
      floor:"z6", x:2113,y:2131,color:"#ef9259",pattern:"cross",special:"Cruz incandescente",specialDamage:27,interval:4700,warn:1450,
      reward:160,repeat:45,xp:120,retry:480000,art:"ember"},
    "boss:tempestade": {name:"Vigia da Tempestade", trophy:"Selo de Tempestade", level:25,hp:420,atk:10,cooldownMs:1250,sight:8,
      floor:"z5",x:2185,y:2117,color:"#a9b7ff",pattern:"diagonal",special:"Ruptura elétrica",specialDamage:38,interval:4200,warn:1350,
      reward:360,repeat:90,xp:240,retry:720000,art:"storm"}
  };

  // PLACEHOLDER: atributos do jogador. Cada rank soma o bônus abaixo.
  var PLAYER = {
    hpBase: 150,
    hpPerRank: 20,
    atkBase: 8,
    atkPerRank: 2,
    attackMs: 1000,
    activeMult: 2,          // fusão ativa: dano em dobro no próximo golpe
    activeCooldownMs: 6000,
    passiveBonus: 0.1,      // cada fusão passiva equipada: +10% de ataque
    masteryBonus: 0.03,     // cada nível de maestria somado: +3% de ataque
    layoutBonus: 0.02       // cada nó do layout desbloqueado: +2% de ataque
  };

  // As espécies sem ficha de combate própria usam os atributos idle do Boxer.
  function monsterDef(id) {
    if(Object.prototype.hasOwnProperty.call(BOSSES,id))return BOSSES[id];
    if (typeof id === "string" && id.indexOf("wonsr:") === 0) {
      return Object.assign({}, MONSTERS.boxer, { name: id.slice(6) });
    }
    if (!Object.prototype.hasOwnProperty.call(MONSTERS, id)) {
      throw new Error("monstro desconhecido: " + id);
    }
    return MONSTERS[id];
  }

  function rankIndex(character) {
    var i = S.RANKS.indexOf(character.rank);
    return i < 0 ? 0 : i;
  }

  // Atributos do jogador: rank, maestria, nós do layout e fusões passivas.
  function playerStats(character) {
    var r = rankIndex(character);
    var tree = character.tree;
    var passives = tree.equipped.passiva.length;
    var mastery = 0;
    S.ELEMENTS.forEach(function (e) { mastery += S.masteryLevel(tree, e); });
    var layout = Object.keys(tree.unlocked).filter(function (id) {
      return id.charAt(0) === "a" || id.charAt(0) === "r";
    }).length;
    var bonus = A.bonuses(tree.elements);
    return {
      hpMax: Math.round((PLAYER.hpBase + PLAYER.hpPerRank * r) * bonus.hp),
      atk: (PLAYER.atkBase + PLAYER.atkPerRank * r) * bonus.atk,
      attackSpeed: bonus.speed,
      moveSpeed: bonus.move,
      regen: bonus.regen,
      passiveMult: 1 + PLAYER.passiveBonus * passives + PLAYER.masteryBonus * mastery + PLAYER.layoutBonus * layout
    };
  }

  // Distância de tabuleiro (diagonal conta como 1).
  function dist(a, b) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }

  function createMonster(id, x, y) {
    var def = monsterDef(id);
    return {
      id: id,
      x: x,
      y: y,
      home: { x: x, y: y },
      hp: def.hp,
      hpMax: def.hp,
      nextAttackAt: 0,
      nextMoveAt: 0
    };
  }

  // Dano de um golpe. Sempre pelo menos 1.
  function damage(base, mult) {
    return Math.max(1, Math.round(base * mult));
  }

  // Aplica dano; devolve true se a entidade morreu.
  function hit(entity, amount) {
    entity.hp = Math.max(0, entity.hp - amount);
    return entity.hp === 0;
  }

  return {
    MONSTERS: MONSTERS,
    BOSSES:BOSSES,
    PLAYER: PLAYER,
    monsterDef: monsterDef,
    playerStats: playerStats,
    rankIndex: rankIndex,
    dist: dist,
    createMonster: createMonster,
    damage: damage,
    hit: hit
  };
});

