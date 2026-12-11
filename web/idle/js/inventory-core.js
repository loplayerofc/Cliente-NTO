/* ============================================================
 *  Narutibia Idle — mochila e saque (lógica pura, sem DOM)
 *
 *  Slots com pilha por (item, raridade). Valores marcados como
 *  PLACEHOLDER precisam ser confirmados no design.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.InventoryCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Valores ajustáveis em tempo real (painel de desenvolvimento, ver tuning-params.js).
  var TUNE = {
    CAPACITY: 20,  // PLACEHOLDER: slots da mochila (vale para mochila nova)
    MAX_STACK: 100  // PLACEHOLDER: quantidade máxima por slot
  };
  var DROP_CHANCE = 0.35;  // PLACEHOLDER: chance de cair um item por etapa

  // PLACEHOLDER: pesos de raridade (soma 100)
  var RARITY_TABLE = [
    { rarity: "normal", weight: 70 },
    { rarity: "rare", weight: 20 },
    { rarity: "epic", weight: 8 },
    { rarity: "legendary", weight: 2 }
  ];

  function createInventory(capacity) {
    var n = capacity || TUNE.CAPACITY;
    var slots = [];
    for (var i = 0; i < n; i++) slots.push(null);
    return { capacity: n, slots: slots, gold: 0 };
  }

  // Adiciona `count` do item. Empilha primeiro, depois usa slots vazios.
  function addItem(inv, sid, count, rarity) {
    var r = rarity || "normal";
    var total = count || 1;
    var left = total;
    var i, s, add;

    for (i = 0; i < inv.capacity && left > 0; i++) {
      s = inv.slots[i];
      if (s && s.sid === sid && s.rarity === r && s.count < TUNE.MAX_STACK) {
        add = Math.min(left, TUNE.MAX_STACK - s.count);
        s.count += add;
        left -= add;
      }
    }
    for (i = 0; i < inv.capacity && left > 0; i++) {
      if (!inv.slots[i]) {
        add = Math.min(left, TUNE.MAX_STACK);
        inv.slots[i] = { sid: sid, count: add, rarity: r };
        left -= add;
      }
    }
    return { added: total - left, full: left > 0 };
  }

  // Remove `count` do slot (ou o slot inteiro, se count não for informado).
  function removeAt(inv, idx, count) {
    var s = inv.slots[idx];
    if (!s) return 0;
    var n = count === undefined ? s.count : Math.min(count, s.count);
    s.count -= n;
    if (s.count <= 0) inv.slots[idx] = null;
    return n;
  }

  function addGold(inv, n) {
    inv.gold += n;
    return inv.gold;
  }

  function rollRarity(rng) {
    var total = 0;
    RARITY_TABLE.forEach(function (r) { total += r.weight; });
    var x = rng() * total;
    for (var i = 0; i < RARITY_TABLE.length; i++) {
      x -= RARITY_TABLE[i].weight;
      if (x < 0) return RARITY_TABLE[i].rarity;
    }
    return "normal";
  }

  // Sorteia um drop da lista de sids. Devolve null se não cair nada.
  function rollLoot(rng, pool, dropChance) {
    if (!pool || pool.length === 0) return null;
    var chance = dropChance === undefined ? DROP_CHANCE : dropChance;
    if (rng() >= chance) return null;
    var idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    return { sid: pool[idx], rarity: rollRarity(rng), count: 1 };
  }

  return {
    TUNE: TUNE,
    CAPACITY: TUNE.CAPACITY,
    MAX_STACK: TUNE.MAX_STACK,
    DROP_CHANCE: DROP_CHANCE,
    RARITY_TABLE: RARITY_TABLE,
    createInventory: createInventory,
    addItem: addItem,
    removeAt: removeAt,
    addGold: addGold,
    rollRarity: rollRarity,
    rollLoot: rollLoot
  };
});
