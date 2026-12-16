/* ============================================================
 *  Narutibia Idle — combate (lógica pura, sem DOM)
 *
 *  Monstros, atributos do jogador por rank e regra de dano.
 *  Os valores são ajustes do jogo web, não números do servidor WONSR.
 *  V9 diferencia as espécies por perfis de dificuldade próprios.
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
    mouse:   { name: "Mouse", level: 8,        hp: 20, atk: 1, cooldownMs: 1800, sight: 5, color: "#9c8f7a" },
    wolf:    { name: "Wolf", level: 10,         hp: 30, atk: 2, cooldownMs: 1600, sight: 6, color: "#7d8795" },
    boxer:   { name: "Boxer", level: 13,        hp: 45, atk: 3, cooldownMs: 1500, sight: 6, color: "#b5651d" },
    bandit:  { name: "Bandit Sword", level: 16, hp: 55, atk: 4, cooldownMs: 1500, sight: 7, color: "#6b4f3a" },
    icewolf: { name: "Ice Wolf", level: 15,     hp: 40, atk: 3, cooldownMs: 1500, sight: 6, color: "#8fc1e3" },
    samurai: { name: "Samurai", level: 20,      hp: 80, atk: 5, cooldownMs: 1400, sight: 7, color: "#a33b3b" }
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
    masteryBonus: 0.03,     // primeiros 10 níveis +3%; demais ganham metade
    layoutBonus: 0.02       // primeiros 6 nós +2%; demais ganham metade
  };

  // Perfis web próprios para os nomes presentes nos spawns WONSR.
  // O XML de spawns não contém fichas de combate; não atribuir estes atributos ao servidor.
  var TIERS = [
    {level:10,hp:30,atk:2,cooldownMs:1800,sight:5,color:"#9c8f7a",names:["Farmer","Fish","Snake","Insect","Human","Trainer","Sword Farmer","Unknow","Karasu"]},
    {level:14,hp:55,atk:3,cooldownMs:1600,sight:6,color:"#8a9c72",names:["Bear","Black Wolf","Hebi","Water Snake","Kabutomushi","Beezer","Wamu","Zombie Cidada","Black Spider","Kuroari","Huntsman","Sound Shinobi","Demi","Yoth","Rukongai"]},
    {level:20,hp:90,atk:5,cooldownMs:1500,sight:6,color:"#937b60",names:["Tiger","Kyodaijya","Ningen Hebi","Nukenin","Renegade","Black Shinobi","Fire Shinobi","Shinobi Skys","Kamon","Human Mutated","Human Icy","Dark Snake","Sanshuuo","Ice Worm","Ice Renegade","Spy Akatsuki","Yoth Furie","Kaishan","Anbu","Dosu"]},
    {level:28,hp:138,atk:8,cooldownMs:1400,sight:7,color:"#ac7559",names:["Assassin Fuuton","Senjuu Kyodaijya","Master Shinobi","Giant Fear","Dashou Kaishan","Anbu Trainer","Tutor Anbu","Capitao Anbu","Vampire Mutated","Mutation Creature","Sai","Zetsu Negro","Haku","Kankuro","Temari","Riki","Raiden","Kiba Boss"]},
    {level:36,hp:205,atk:11,cooldownMs:1300,sight:7,color:"#9576a4",names:["Frost Dragon","Demon Dragon Lord","Choumei","Gaara","Zabuza Momochi","Uchiha Sasuke","Kabuto","Orochimaru","Kakashi","Indra","Madara"]}
  ];
  var WONS_R = Object.create(null);
  TIERS.forEach(function(t,index){
    t.names.forEach(function(name){
      WONS_R[name]={name:name,level:t.level,hp:t.hp,atk:t.atk,cooldownMs:t.cooldownMs,sight:t.sight,color:t.color,tier:index+1};
    });
  });
  function monsterDef(id) {
    if(Object.prototype.hasOwnProperty.call(BOSSES,id))return BOSSES[id];
    if (typeof id === "string" && id.indexOf("wonsr:") === 0) {
      var name=id.slice(6);
      return WONS_R[name] || Object.assign({}, MONSTERS.boxer, { name: name });
    }
    if (!Object.prototype.hasOwnProperty.call(MONSTERS, id)) {
      throw new Error("monstro desconhecido: " + id);
    }
    return MONSTERS[id];
  }

  // Alvos antigos continuam jogáveis; acima de +5 níveis, ganho gradualmente
  // reduzido até 15% (+25), sem retirar níveis, itens, ouro ou XP já salvos.
  function rewardScale(def,level){
    return Math.max(.15,1-Math.max(0,(level||8)-(def.level||8)-5)*.85/20);
  }
  function rewards(id,level){
    var d=monsterDef(id),f=rewardScale(d,level);
    return {xp:Math.max(1,Math.round(Math.max(4,Math.round(d.hp/3))*f)),
      gold:Math.max(1,Math.floor(d.hp/15))*f,dropChance:.12*f,scale:f};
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
      passiveMult: 1 + PLAYER.passiveBonus * passives + PLAYER.masteryBonus * (Math.min(10,mastery)+Math.max(0,mastery-10)/2) + PLAYER.layoutBonus * (Math.min(6,layout)+Math.max(0,layout-6)/2)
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
    WONS_R:WONS_R,TIERS:TIERS,rewards:rewards,rewardScale:rewardScale,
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

