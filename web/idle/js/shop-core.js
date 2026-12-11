/* ============================================================
 *  Narutibia Idle — loja (lógica pura, sem DOM)
 *
 *  Vende itens do pool de saque dos grupos consumivel, ferramenta e
 *  material, pagos em ouro. Grupos excluídos pela tabela (missao,
 *  evento, loja) nunca aparecem. Compra só se couber na mochila.
 *  Preços são PLACEHOLDER.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./inventory-core.js"));
  } else {
    root.ShopCore = factory(root.InventoryCore);
  }
})(typeof self !== "undefined" ? self : this, function (IC) {
  "use strict";

  // PLACEHOLDER: preço por raridade (nomes da tabela de saque).
  var PRICE_BY_RARITY = { comum: 10, incomum: 25, raro: 60, epico: 150, lendario: 400 };

  var SHOP_GROUPS = ["consumivel", "ferramenta", "material"];

  function priceOf(rarity) {
    if (!Object.prototype.hasOwnProperty.call(PRICE_BY_RARITY, rarity)) {
      throw new Error("raridade sem preço: " + rarity);
    }
    return PRICE_BY_RARITY[rarity];
  }

  // Lista da loja, ordenada por preço e nome. Só itens com itemId.
  function shopList(table) {
    var excluded = table.rules.excludeGroups || [];
    return table.pool
      .filter(function (i) {
        return i.itemId !== null && i.itemId !== undefined &&
          SHOP_GROUPS.indexOf(i.group) >= 0 &&
          excluded.indexOf(i.group) < 0;
      })
      .map(function (i) {
        return { itemId: i.itemId, name: i.name, group: i.group, rarity: i.rarity, price: priceOf(i.rarity) };
      })
      .sort(function (a, b) {
        return a.price - b.price || a.name.localeCompare(b.name);
      });
  }

  // Compra `qty` unidades. Erro se faltar ouro ou espaço (nada é cobrado nesse caso).
  function buy(inv, entry, qty) {
    var n = qty || 1;
    var cost = entry.price * n;
    if (inv.gold < cost) throw new Error("ouro insuficiente (precisa de " + cost + ")");

    // Teste em cópia: só cobra se couber tudo.
    var probe = JSON.parse(JSON.stringify(inv));
    var r = IC.addItem(probe, entry.itemId, n, entry.rarity);
    if (r.added < n) throw new Error("mochila sem espaço para " + n + "x " + entry.name);

    IC.addItem(inv, entry.itemId, n, entry.rarity);
    inv.gold -= cost;
    return inv;
  }

  return {
    PRICE_BY_RARITY: PRICE_BY_RARITY,
    SHOP_GROUPS: SHOP_GROUPS,
    priceOf: priceOf,
    shopList: shopList,
    buy: buy
  };
});
