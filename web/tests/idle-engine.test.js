// Testes do motor idle (lógica pura). Uso: node --test web/tests/idle-engine.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const S = require("../idle/js/shinobi-system.js");
const E = require("../idle/js/idle-engine.js");

function newChar() {
  return { rank: "aluno", tree: S.createTreeState(), townId: S.TOWN.TUTORIAL };
}

test("uma etapa a cada ETAPA_SECONDS, com acúmulo entre ticks", () => {
  const c = newChar();
  const run = E.createRun();
  const r = [];
  for (let i = 0; i < 3; i++) r.push(...E.tick(c, run, E.ETAPA_SECONDS / 3));
  assert.equal(c.tree.counters.etapas, 1);
  assert.equal(r.filter((e) => e.type === "etapa").length, 1);
});

test("tempo inválido é ignorado", () => {
  const c = newChar();
  const run = E.createRun();
  assert.deepEqual(E.tick(c, run, 0), []);
  assert.deepEqual(E.tick(c, run, -5), []);
  assert.deepEqual(E.tick(c, run, NaN), []);
  assert.equal(c.tree.counters.etapas, 0);
});

test("cinco etapas viram uma saga, com nome e contagem", () => {
  const c = newChar();
  const run = E.createRun();
  const ev = E.tick(c, run, E.ETAPA_SECONDS * E.ETAPAS_PER_SAGA);
  assert.equal(c.tree.counters.sagas, 1);
  const saga = ev.find((e) => e.type === "saga");
  assert.equal(saga.name, E.SAGA_NAMES[0]);
  assert.equal(saga.total, 1);
});

test("três sagas sobem o rank e somam pontos corretamente", () => {
  const c = newChar();
  const run = E.createRun();
  const ev = E.tick(c, run, E.ETAPA_SECONDS * E.ETAPAS_PER_SAGA * E.SAGAS_PER_RANK);
  assert.equal(c.rank, "genin");
  assert.equal(c.tree.counters.ranks, 1);
  assert.ok(ev.some((e) => e.type === "rank" && e.rank === "genin"));
  // 15 etapas + 3 sagas×2 + 1 rank×2 = 23
  assert.equal(S.pointsTotal(c.tree.counters), 23);
});

test("o rank para em jounin e não gera mais pontos de rank", () => {
  const c = newChar();
  const run = E.createRun();
  E.tick(c, run, E.ETAPA_SECONDS * E.ETAPAS_PER_SAGA * E.SAGAS_PER_RANK * 10);
  assert.equal(c.rank, "jounin");
  assert.equal(c.tree.counters.ranks, 3);
  assert.equal(E.nextRank("jounin"), null);
});

test("sagas contam independente do rank ou do tutorial", () => {
  const c = newChar();
  c.townId = S.TOWN.TUTORIAL;
  const run = E.createRun();
  E.tick(c, run, E.ETAPA_SECONDS * E.ETAPAS_PER_SAGA * 2);
  assert.equal(c.tree.counters.sagas, 2);
});

test("texto de missão cicla pela lista", () => {
  assert.equal(E.missionText(0), E.MISSION_TEXTS[0]);
  assert.equal(E.missionText(E.MISSION_TEXTS.length), E.MISSION_TEXTS[0]);
});
