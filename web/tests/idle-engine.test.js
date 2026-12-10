// Testes do motor de missões (missões → etapas → sagas → ranks).
// Uso: node --test web/tests/idle-engine.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const S = require("../idle/js/shinobi-system.js");
const E = require("../idle/js/idle-engine.js");

const CFG = { hairStyles: ["curto"], eyeStyles: ["normal"] };

function char() {
  return S.createCharacter({
    name: "Teste", village: "vila1", hairStyle: "curto", eyeStyle: "normal",
    hairColor: 1, eyeColor: 2, elements: ["fogo", "agua"]
  }, CFG);
}

// Completa a missão atual, do jeito que ela pedir.
function finish(c, run) {
  const m = E.missionAt(run);
  if (m.type === "kill") {
    let all = [];
    for (let i = m.progress; i < m.need; i++) all = all.concat(E.onKill(c, run, m.monsters[0]));
    return all;
  }
  return E.onTalk(c, run, m.npc);
}

test("criação de run: começa na saga 1, missão 1", () => {
  const run = E.createRun();
  assert.equal(run.sagaIndex, 0);
  assert.equal(run.missionIndex, 0);
  assert.equal(E.missionAt(run).type, "kill");
});

test("missão de caça conta só monstros do par; outro monstro não conta", () => {
  const c = char();
  const run = E.createRun();
  const m = E.missionAt(run);
  const outro = S.ELEMENTS.length && ["samurai", "icewolf", "boxer", "bandit", "mouse", "wolf"]
    .find((id) => m.monsters.indexOf(id) < 0);
  E.onKill(c, run, outro);
  assert.equal(E.missionAt(run).progress, 0);
  E.onKill(c, run, m.monsters[0]);
  assert.equal(E.missionAt(run).progress, 1);
});

test("cada missão concluída é uma etapa", () => {
  const c = char();
  const run = E.createRun();
  const ev = finish(c, run);
  assert.deepEqual(ev.map((e) => e.type), ["etapa"]);
  assert.equal(c.tree.counters.etapas, 1);
  assert.equal(run.missionIndex, 1);
  assert.equal(run.count, 0);
});

test("cinco etapas fecham a saga, dão 2 pontos e 1 PP", () => {
  const c = char();
  const run = E.createRun();
  const seen = [];
  for (let i = 0; i < E.MISSIONS_PER_SAGA; i++) seen.push(...finish(c, run));
  assert.equal(c.tree.counters.etapas, 5);
  assert.equal(c.tree.counters.sagas, 1);
  assert.equal(c.tree.pp, S.PP_PER_SAGA);
  assert.equal(run.sagaIndex, 1);
  assert.equal(run.missionIndex, 0);
  const saga = seen.find((e) => e.type === "saga");
  assert.equal(saga.name, E.SAGA_NAMES[0]);
  assert.equal(saga.total, 1);
});

test("a última missão de cada saga é de conversa com NPC", () => {
  const run = E.createRun();
  run.missionIndex = E.MISSIONS_PER_SAGA - 1;
  assert.equal(E.missionAt(run).type, "talk");
  assert.ok(E.TALK_TARGETS.indexOf(E.missionAt(run).npc) >= 0);
});

test("conversa só conta com o NPC certo", () => {
  const c = char();
  const run = E.createRun();
  run.missionIndex = E.MISSIONS_PER_SAGA - 1;
  const npc = E.missionAt(run).npc;
  assert.deepEqual(E.onTalk(c, run, "outro"), []);
  assert.equal(E.onTalk(c, run, npc)[0].type, "etapa");
});

test("três sagas sobem o rank, de Aluno para Genin", () => {
  const c = char();
  const run = E.createRun();
  let rankEvent = null;
  for (let i = 0; i < E.MISSIONS_PER_SAGA * E.SAGAS_PER_RANK; i++) {
    const ev = finish(c, run);
    const r = ev.find((e) => e.type === "rank");
    if (r) rankEvent = r;
  }
  assert.equal(c.tree.counters.sagas, 3);
  assert.equal(c.tree.counters.ranks, 1);
  assert.equal(c.rank, "genin");
  assert.equal(rankEvent.rank, "genin");
});

test("rank para no Jounin e não passa daí", () => {
  const c = char();
  const run = E.createRun();
  const total = E.MISSIONS_PER_SAGA * E.SAGAS_PER_RANK * 6;
  for (let i = 0; i < total; i++) finish(c, run);
  assert.equal(c.rank, "jounin");
  assert.equal(c.tree.counters.ranks, 3);
});

test("sagas não têm trava de nível: nível continua 8", () => {
  const c = char();
  const run = E.createRun();
  for (let i = 0; i < E.MISSIONS_PER_SAGA; i++) finish(c, run);
  assert.equal(c.level, 8);
  assert.equal(c.tree.counters.sagas, 1);
});

test("nome de saga cicla pela lista", () => {
  assert.equal(E.sagaName(0), E.SAGA_NAMES[0]);
  assert.equal(E.sagaName(E.SAGA_NAMES.length), E.SAGA_NAMES[0]);
});

test("nextRank: sequência fixa e fim em Jounin", () => {
  assert.equal(E.nextRank("aluno"), "genin");
  assert.equal(E.nextRank("chunin"), "jounin");
  assert.equal(E.nextRank("jounin"), null);
  assert.equal(E.nextRank("hokage"), null);
});

test("quantidade de caça cresce com a saga, até o teto", () => {
  const run = E.createRun();
  const need = (s) => { run.sagaIndex = s; run.missionIndex = 0; return E.missionAt(run).need; };
  assert.ok(need(1) > need(0));
  assert.equal(need(100), 15);
});
