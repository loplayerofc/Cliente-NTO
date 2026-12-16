/* ============================================================
 *  Narutibia Idle — tabela de saque (lógica pura, sem DOM)
 *
 *  Segue TABELA-DE-SACUE.md, seções 3, 5 e 6:
 *    - faixa pela etapa; raridade por peso da faixa + bônus de rank;
 *    - grupo e item entre os candidatos daquela raridade;
 *    - nunca cai item de grupo excluído, nem item com etapaMin > etapa;
 *    - ouro = arredondar((4 + 2 × min(etapa,50)) × (1 + 0,10 × rank)).
 *  Itens sem itemId não entram no sorteio.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.DropCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Ouro da etapa = (base + por_etapa × min(etapa,teto)) × (1 + por_rank × rank). Ajustável (ver tuning-params.js).
  var TUNE = {
    GOLD_BASE: 4,
    GOLD_PER_ETAPA: 2,
    GOLD_PER_RANK: 0.10,
    GOLD_ETAPA_CAP: 50
  };

  var RARITIES = ["comum", "incomum", "raro", "epico", "lendario"];

  // Raridade da tabela -> moldura de raridade do catálogo (assets/items/*.png).
  // Comum e incomum ficam sem moldura.
  var FRAME = { comum: null, incomum: null, raro: "rare", epico: "epic", lendario: "legendary" };

  function faixaDaEtapa(table, etapa) {
    for (var i = 0; i < table.faixas.length; i++) {
      var f = table.faixas[i];
      if (etapa >= f.etapaMin && (f.etapaMax === null || etapa <= f.etapaMax)) return f;
    }
    return table.faixas[table.faixas.length - 1];
  }

  // Pesos da faixa somando 100, com bônus por rank (rankBonus no JSON).
  // Cada rank soma perRank[r] ao peso da raridade; o total do bônus é limitado
  // por maxTotalBonus; depois renormaliza para somar 100.
  function pesosComBonus(table, faixaId, rank) {
    var base = table.rarityWeightsByFaixa[faixaId];
    var bonus = table.rankBonus;
    var pesos = {};
    RARITIES.forEach(function (r) { pesos[r] = base[r] || 0; });

    var add = {};
    var totalAdd = 0;
    Object.keys(bonus.perRank).forEach(function (r) {
      add[r] = bonus.perRank[r] * Math.max(0, rank);
      totalAdd += add[r];
    });
    var escala = totalAdd > bonus.maxTotalBonus ? bonus.maxTotalBonus / totalAdd : 1;
    Object.keys(add).forEach(function (r) { pesos[r] += add[r] * escala; });

    var soma = 0;
    RARITIES.forEach(function (r) { soma += pesos[r]; });
    RARITIES.forEach(function (r) { pesos[r] = (pesos[r] * 100) / soma; });
    return pesos;
  }

  // Sorteia uma chave de `pesos` (objeto chave -> peso). rng() em [0,1).
  function sortearPorPeso(pesos, rng) {
    var keys = Object.keys(pesos);
    var total = 0;
    keys.forEach(function (k) { total += pesos[k]; });
    if (total <= 0) return null;
    var x = rng() * total;
    for (var i = 0; i < keys.length; i++) {
      x -= pesos[keys[i]];
      if (x < 0) return keys[i];
    }
    return keys[keys.length - 1];
  }

  function candidatosDo(table, faixa, etapa, raridade) {
    var excluidos = table.rules.excludeGroups || [];
    return table.pool.filter(function (i) {
      return i.itemId !== null && i.itemId !== undefined &&
        faixa.grupos.indexOf(i.group) !== -1 &&
        excluidos.indexOf(i.group) === -1 &&
        i.rarity === raridade &&
        i.etapaMin <= etapa;
    });
  }

  function sortearDaLista(lista, rng) {
    var total = 0;
    lista.forEach(function (i) { total += i.weight || 1; });
    var x = rng() * total;
    for (var k = 0; k < lista.length; k++) {
      x -= lista[k].weight || 1;
      if (x < 0) return lista[k];
    }
    return lista[lista.length - 1];
  }

  // Devolve { itemId, name, group, rarity, count:1, frame } ou null.
  function sortearSaque(table, etapa, rank, rng) {
    var r = rng || Math.random;
    var faixa = faixaDaEtapa(table, etapa);
    var pesos = pesosComBonus(table, faixa.id, rank);

    var candidatos = [];
    var raridade = null;
    for (var t = 0; t < table.rules.maxRarityRetries && candidatos.length === 0; t++) {
      raridade = sortearPorPeso(pesos, r);
      candidatos = candidatosDo(table, faixa, etapa, raridade);
    }

    if (candidatos.length === 0) {
      var fb = table.rules.fallback;
      raridade = fb.rarity;
      candidatos = table.pool.filter(function (i) {
        return i.itemId !== null && i.itemId !== undefined &&
          i.group === fb.group && i.rarity === fb.rarity && i.etapaMin<=etapa &&
          (table.rules.excludeGroups||[]).indexOf(i.group)===-1;
      });
    }
    if (candidatos.length === 0) return null;

    var item = sortearDaLista(candidatos, r);
    return {
      itemId: item.itemId,
      name: item.name,
      group: item.group,
      rarity: item.rarity,
      count: 1,
      frame: FRAME[item.rarity] || null
    };
  }

  // Ouro da etapa (fórmula da seção 6, teto de crescimento V9).
  function ouroDaEtapa(etapa, rank) {
    return Math.round((TUNE.GOLD_BASE + TUNE.GOLD_PER_ETAPA * Math.min(etapa,TUNE.GOLD_ETAPA_CAP)) * (1 + TUNE.GOLD_PER_RANK * Math.max(0, rank)));
  }

  return {
    TUNE: TUNE,
    RARITIES: RARITIES,
    FRAME: FRAME,
    faixaDaEtapa: faixaDaEtapa,
    pesosComBonus: pesosComBonus,
    sortearPorPeso: sortearPorPeso,
    sortearSaque: sortearSaque,
    ouroDaEtapa: ouroDaEtapa
  };
});
