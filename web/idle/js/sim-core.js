/* ============================================================
 *  Narutibia Idle — simulação sem interface (lógica pura)
 *
 *  Roda uma partida inteira em tempo acelerado (ticks de dtMs), conta
 *  os resultados de balanceamento e verifica invariantes a cada tick
 *  (vida, mochila, monstros, contadores de missão). Usado pelo painel
 *  de desenvolvimento (navegador) e pelo CLI web/tools/sim-idle.js.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./shinobi-system.js"),
      require("./combat-core.js"),
      require("./world-core.js"),
      require("./map-core.js"),
      require("./idle-engine.js"),
      require("./inventory-core.js"),
      require("./game-core.js")
    );
  } else {
    root.SimCore = factory(root.ShinobiSystem, root.CombatCore, root.WorldCore,
      root.MapCore, root.IdleEngine, root.InventoryCore, root.GameCore);
  }
})(typeof self !== "undefined" ? self : this, function (S, CC, WC, MC, IE, IC, GC) {
  "use strict";

  var KONOHA_TOWN = 1;
  var KONOHA_SPAWN = { x: 2051, y: 2038 };

  // Gerador pseudo-aleatório com semente (determinístico).
  function seeded(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Personagem de teste: começa do zero (Aluno, sem pontos, nível 8 em Konoha).
  function newCharacter() {
    var c = S.createCharacter({
      name: "Sim", village: "vila1", hairStyle: "curto", eyeStyle: "normal",
      hairColor: 1, eyeColor: 2, elements: ["fogo", "raio"]
    }, { hairStyles: ["curto"], eyeStyles: ["normal"] });
    c.townId = KONOHA_TOWN;
    return c;
  }

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  // Invariantes: devolve a lista de problemas neste instante (vazia = ok).
  function checkInvariants(g, table) {
    var bad = [];
    var c = g.character;
    var counters = c.tree.counters;
    var mps = IE.TUNE.MISSIONS_PER_SAGA;
    var spr = IE.TUNE.SAGAS_PER_RANK;

    if (!(g.hp >= 0 && g.hp <= g.hpMax)) bad.push("vida fora do intervalo");
    if (!(g.inv.gold >= 0 && Math.floor(g.inv.gold) === g.inv.gold)) bad.push("ouro negativo ou fracionado");
    if (g.inv.slots.length !== g.inv.capacity) bad.push("mochila com tamanho errado");
    g.inv.slots.forEach(function (s) {
      if (!s) return;
      if (!(s.count >= 1 && s.count <= IC.TUNE.MAX_STACK)) bad.push("pilha fora do limite");
    });
    if (g.world.monsters.length > WC.TUNE.MAX_MONSTERS) bad.push("monstros acima do limite");
    g.world.monsters.forEach(function (m) {
      var def = CC.monsterDef(m.id);
      if (!(m.hp > 0 && m.hp <= def.hp)) bad.push("monstro com vida inválida");
    });
    var p = g.world.player;
    if (!MC.isWalkable(g.world.region, p.x, p.y)) bad.push("jogador em tile não andável");
    if (!(g.run.missionIndex >= 0 && g.run.missionIndex < mps)) bad.push("índice de missão fora do intervalo");
    var m = IE.missionAt(g.run);
    if (m.type === "kill" && !(m.progress >= 0 && m.progress < m.need)) bad.push("progresso de caça fora do intervalo");
    if (counters.etapas !== counters.sagas * mps + g.run.missionIndex) bad.push("etapas não batem com sagas e missão");
    if (counters.ranks !== Math.min(S.RANKS.length - 1, Math.floor(counters.sagas / spr))) bad.push("ranks não batem com sagas");
    if (S.RANKS.indexOf(c.rank) !== counters.ranks) bad.push("rank visual diferente do contador");
    if (c.tree.spent > S.pointsTotal(counters)) bad.push("pontos gastos acima do disponível");
    return bad;
  }

  // Roda uma partida. opts: {character, region, table, spawn, minutes, seed, dtMs, hunt, check}
  function runSim(opts) {
    var character = opts.character ? clone(opts.character) : newCharacter();
    character.townId = KONOHA_TOWN;
    var minutes = opts.minutes || 20;
    var dtMs = opts.dtMs || 100;
    var seed = opts.seed || 1;
    var check = opts.check !== false;

    var g = GC.createGame({
      character: character,
      region: opts.region,
      spawn: opts.spawn || KONOHA_SPAWN,
      table: opts.table,
      inv: IC.createInventory(),
      rng: seeded(seed)
    });
    if (opts.hunt !== false) GC.setHunt(g, true);

    var r = {
      seed: seed,
      minutes: minutes,
      kills: 0, deaths: 0, etapas: 0, sagas: 0, ranks: 0,
      gold: 0, drops: {}, dropCount: 0, full: 0,
      firstEtapaSec: null, maxNoKillSec: 0, minHpPct: 1,
      violations: 0, violationSamples: []
    };
    var lastKillAt = 0;
    var seenViolation = {};
    var total = Math.round((minutes * 60000) / dtMs);

    for (var i = 0; i < total; i++) {
      var events = GC.tick(g, dtMs);
      for (var j = 0; j < events.length; j++) {
        var e = events[j];
        if (e.type === "morte_monstro") {
          r.kills += 1;
          r.maxNoKillSec = Math.max(r.maxNoKillSec, (g.now - lastKillAt) / 1000);
          lastKillAt = g.now;
        } else if (e.type === "morte_jogador") {
          r.deaths += 1;
        } else if (e.type === "etapa") {
          r.etapas += 1;
          if (r.firstEtapaSec === null) r.firstEtapaSec = g.now / 1000;
        } else if (e.type === "saga") {
          r.sagas += 1;
        } else if (e.type === "rank") {
          r.ranks += 1;
        } else if (e.type === "ouro") {
          r.gold += e.amount;
        } else if (e.type === "drop") {
          r.dropCount += 1;
          r.drops[e.rarity] = (r.drops[e.rarity] || 0) + 1;
        } else if (e.type === "aviso" && /Mochila cheia/.test(e.text)) {
          r.full += 1;
        }
      }
      if (g.hpMax > 0) r.minHpPct = Math.min(r.minHpPct, g.hp / g.hpMax);

      if (check) {
        var bad = checkInvariants(g, opts.table);
        if (bad.length) {
          bad.forEach(function (msg) {
            r.violations += 1;
            if (!seenViolation[msg] && r.violationSamples.length < 12) {
              seenViolation[msg] = true;
              r.violationSamples.push({ tick: i, sec: Math.round(g.now / 1000), msg: msg });
            }
          });
        }
      }
    }
    r.maxNoKillSec = Math.max(r.maxNoKillSec, (g.now - lastKillAt) / 1000);
    r.finalRank = character.rank;
    r.finalLevel = character.level;
    r.pp = character.tree.pp;
    r.minHpPct = Math.round(r.minHpPct * 100) / 100;
    r.perMin = {
      kills: round1(r.kills / minutes),
      deaths: round1(r.deaths / minutes),
      etapas: round1(r.etapas / minutes),
      gold: round1(r.gold / minutes)
    };
    r.firstEtapaSec = r.firstEtapaSec === null ? null : round1(r.firstEtapaSec);
    r.maxNoKillSec = round1(r.maxNoKillSec);
    return r;
  }

  // Média de várias sementes (números); violações somam.
  function runSeeds(opts, seeds) {
    var runs = seeds.map(function (s) {
      return runSim(Object.assign({}, opts, { seed: s }));
    });
    var avg = function (f) {
      return round1(runs.reduce(function (a, r) { return a + f(r); }, 0) / runs.length);
    };
    return {
      runs: runs,
      avg: {
        kills: avg(function (r) { return r.kills; }),
        deaths: avg(function (r) { return r.deaths; }),
        etapas: avg(function (r) { return r.etapas; }),
        sagas: avg(function (r) { return r.sagas; }),
        gold: avg(function (r) { return r.gold; }),
        dropCount: avg(function (r) { return r.dropCount; }),
        maxNoKillSec: avg(function (r) { return r.maxNoKillSec; }),
        firstEtapaSec: avg(function (r) { return r.firstEtapaSec === null ? 0 : r.firstEtapaSec; })
      },
      violations: runs.reduce(function (a, r) { return a + r.violations; }, 0)
    };
  }

  function round1(x) {
    return Math.round(x * 10) / 10;
  }

  return {
    runSim: runSim,
    runSeeds: runSeeds,
    checkInvariants: checkInvariants,
    newCharacter: newCharacter,
    seeded: seeded
  };
});
