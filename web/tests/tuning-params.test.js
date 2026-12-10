// Parâmetros de ajuste ao vivo: limites, só o que mudou, e efeito nos módulos.
// Uso: node --test web/tests/tuning-params.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const CC = require("../idle/js/combat-core.js");
const WC = require("../idle/js/world-core.js");
const IE = require("../idle/js/idle-engine.js");
const IC = require("../idle/js/inventory-core.js");
const DC = require("../idle/js/drop-core.js");
const GC = require("../idle/js/game-core.js");
const TP = require("../idle/js/tuning-params.js");

const table = { rules: { itemChancePerEtapa: 0.35 } };
const ctx = () => ({ CC, IE, WC, GC, DC, IC, table });

test("build: chaves únicas e com padrão igual ao valor do código", () => {
  const params = TP.build(ctx());
  const keys = params.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length, "chave repetida");
  const mouse = TP.find(params, "monstro.mouse.hp");
  assert.equal(mouse.def, CC.MONSTERS.mouse.hp);
  assert.ok(TP.find(params, "saque.GOLD_BASE"));
  assert.ok(TP.find(params, "mochila.CAPACITY"));
});

test("set: aplica no módulo real e respeita limites", () => {
  const params = TP.build(ctx());
  const old = CC.MONSTERS.mouse.hp;
  try {
    assert.equal(TP.set(params, "monstro.mouse.hp", 9999), 600, "teto");
    assert.equal(CC.MONSTERS.mouse.hp, 600);
    assert.equal(TP.set(params, "monstro.mouse.hp", -5), 1, "piso");
    assert.equal(TP.set(params, "monstro.mouse.hp", "abc"), null, "não numérico");
    assert.equal(TP.set(params, "nao.existe", 3), null);
  } finally {
    CC.MONSTERS.mouse.hp = old;
  }
});

test("overridesOf: só o que difere do padrão; resetAll volta tudo", () => {
  const params = TP.build(ctx());
  assert.deepEqual(TP.overridesOf(params), {});
  TP.set(params, "saque.GOLD_BASE", 9);
  const diff = TP.overridesOf(params);
  assert.deepEqual(Object.keys(diff), ["saque.GOLD_BASE"]);
  assert.equal(diff["saque.GOLD_BASE"], 9);
  TP.resetAll(params);
  assert.deepEqual(TP.overridesOf(params), {});
  assert.equal(DC.TUNE.GOLD_BASE, TP.find(params, "saque.GOLD_BASE").def);
});

test("applyOverrides: aplica válidos e lista desconhecidos", () => {
  const params = TP.build(ctx());
  const res = TP.applyOverrides(params, { "mundo.LEASH": 12, "x.y.z": 1 });
  assert.equal(res.applied, 1);
  assert.deepEqual(res.unknown, ["x.y.z"]);
  assert.equal(WC.TUNE.LEASH, 12);
  TP.resetAll(params);
});
