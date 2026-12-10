// Testes da mochila e do saque. Uso: node --test web/tests/inventory-core.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const I = require("../idle/js/inventory-core.js");

test("createInventory cria slots vazios e ouro zero", () => {
  const inv = I.createInventory(5);
  assert.equal(inv.capacity, 5);
  assert.equal(inv.slots.length, 5);
  assert.ok(inv.slots.every((s) => s === null));
  assert.equal(inv.gold, 0);
});

test("addItem empilha o mesmo item e a mesma raridade", () => {
  const inv = I.createInventory(3);
  I.addItem(inv, 2148, 5, "normal");
  I.addItem(inv, 2148, 3, "normal");
  assert.equal(inv.slots[0].count, 8);
  assert.equal(inv.slots[1], null);
});

test("raridades diferentes não empilham", () => {
  const inv = I.createInventory(3);
  I.addItem(inv, 2148, 1, "normal");
  I.addItem(inv, 2148, 1, "rare");
  assert.equal(inv.slots[0].rarity, "normal");
  assert.equal(inv.slots[1].rarity, "rare");
});

test("pilha respeita MAX_STACK e passa para o próximo slot", () => {
  const inv = I.createInventory(3);
  const r = I.addItem(inv, 100, I.MAX_STACK + 10, "normal");
  assert.equal(inv.slots[0].count, I.MAX_STACK);
  assert.equal(inv.slots[1].count, 10);
  assert.equal(r.added, I.MAX_STACK + 10);
  assert.equal(r.full, false);
});

test("mochila cheia: informa o que foi aceito", () => {
  const inv = I.createInventory(1);
  const r = I.addItem(inv, 100, I.MAX_STACK + 5, "normal");
  assert.equal(r.added, I.MAX_STACK);
  assert.equal(r.full, true);
  const r2 = I.addItem(inv, 200, 1, "normal");
  assert.equal(r2.added, 0);
  assert.equal(r2.full, true);
});

test("removeAt tira parte ou o slot inteiro", () => {
  const inv = I.createInventory(2);
  I.addItem(inv, 100, 5, "normal");
  assert.equal(I.removeAt(inv, 0, 2), 2);
  assert.equal(inv.slots[0].count, 3);
  assert.equal(I.removeAt(inv, 0), 3);
  assert.equal(inv.slots[0], null);
  assert.equal(I.removeAt(inv, 0), 0);
});

test("addGold soma ao ouro", () => {
  const inv = I.createInventory(1);
  I.addGold(inv, 4);
  assert.equal(I.addGold(inv, 6), 10);
});

test("rollRarity segue a tabela de pesos", () => {
  const at = (x) => I.rollRarity(() => x);
  assert.equal(at(0.0), "normal");
  assert.equal(at(0.75), "rare");
  assert.equal(at(0.95), "epic");
  assert.equal(at(0.99), "legendary");
});

test("rollLoot devolve null quando não cai nada ou não há pool", () => {
  assert.equal(I.rollLoot(() => 0.99, [1, 2, 3]), null);
  assert.equal(I.rollLoot(() => 0.0, []), null);
});

test("rollLoot sorteia um item do pool com raridade", () => {
  // primeiro rng decide o drop (0.1 < 0.35), depois escolhe o índice
  const seq = [0.1, 0.99, 0.0];
  let i = 0;
  const loot = I.rollLoot(() => seq[i++], [100, 200, 300]);
  assert.equal(loot.sid, 300);
  assert.equal(loot.rarity, "normal");
  assert.equal(loot.count, 1);
});
