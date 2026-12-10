// Testes dos sistemas Shinobi (lógica pura).
// Uso: node --test web/tests/
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const S = require("../client/js/shinobi-system.js");

const CFG = { hairStyles: ["curto", "longo"], eyeStyles: ["normal", "afiado"] };

function validInput(over) {
  return Object.assign(
    { name: "Hiro Uzumaki", village: "vila1", hairStyle: "curto", eyeStyle: "normal", hairColor: 5, eyeColor: 9 },
    over || {}
  );
}

test("pontos: etapa=1, saga=+2, rank=+2", () => {
  assert.equal(S.pointsTotal({ etapas: 3, sagas: 0, ranks: 0 }), 3);
  assert.equal(S.pointsTotal({ etapas: 3, sagas: 2, ranks: 1 }), 3 + 4 + 2);
  assert.equal(S.pointsTotal({ etapas: 0, sagas: 0, ranks: 0 }), 0);
});

test("pontos: rejeita contadores negativos ou não inteiros", () => {
  assert.throws(() => S.pointsTotal({ etapas: -1, sagas: 0, ranks: 0 }));
  assert.throws(() => S.pointsTotal({ etapas: 1.5, sagas: 0, ranks: 0 }));
});

test("teto da árvore é 1,6× o total de pontos", () => {
  assert.equal(S.treeCostCeiling(10), 16);
  assert.equal(S.treeCostCeiling(7), 11); // 11.2 arredondado
});

test("sagas contam sempre, sem trava de nível", () => {
  const st = S.createTreeState();
  S.addSaga(st);
  S.addSaga(st);
  assert.equal(st.counters.sagas, 2);
  assert.equal(S.available(st), 4);
});

test("fusões são exatamente 10 pares de elementos base", () => {
  const list = S.fusionList();
  assert.equal(list.length, 10);
  const ids = new Set(list.map((f) => f.id));
  assert.equal(ids.size, 10);
  assert.ok(ids.has("fogo+raio"));
  assert.equal(list.find((f) => f.id === "fogo+raio").name, "Bakuton");
});

test("fusion id é independente da ordem dos elementos", () => {
  assert.equal(S.fusionId("raio", "fogo"), "fogo+raio");
  assert.throws(() => S.fusionId("fogo", "fogo"));
});

test("maestria avança até Mestre e para no máximo", () => {
  const st = S.createTreeState();
  for (let i = 0; i < 5; i++) S.addStep(st);
  S.upgradeMastery(st, "fogo");
  S.upgradeMastery(st, "fogo");
  S.upgradeMastery(st, "fogo");
  assert.equal(st.mastery.fogo, S.MASTERY_MAX);
  assert.throws(() => S.upgradeMastery(st, "fogo"), /máximo/);
});

test("maestria exige pontos disponíveis", () => {
  const st = S.createTreeState();
  assert.throws(() => S.upgradeMastery(st, "agua"), /insuficientes/);
});

test("fusão exige os dois elementos base em Mestre", () => {
  const st = S.createTreeState();
  for (let i = 0; i < 20; i++) S.addStep(st);
  for (let i = 0; i < 3; i++) S.upgradeMastery(st, "fogo");
  for (let i = 0; i < 2; i++) S.upgradeMastery(st, "raio");
  assert.equal(S.canUnlockFusion(st, "fogo", "raio"), false);
  S.upgradeMastery(st, "raio");
  assert.equal(S.canUnlockFusion(st, "fogo", "raio"), true);
  S.unlockFusion(st, "raio", "fogo");
  assert.equal(st.fusions["fogo+raio"], true);
  assert.equal(S.canUnlockFusion(st, "fogo", "raio"), false);
});

test("respec devolve pontos e limpa maestria e fusões, cobrando a moeda", () => {
  const st = S.createTreeState();
  for (let i = 0; i < 10; i++) S.addStep(st);
  S.upgradeMastery(st, "agua");
  const out = S.respec(st, 50, 20);
  assert.equal(out.wallet, 30);
  assert.equal(S.available(out.state), 10);
  assert.equal(out.state.mastery.agua, 0);
  assert.deepEqual(out.state.fusions, {});
});

test("respec falha sem saldo suficiente", () => {
  const st = S.createTreeState();
  assert.throws(() => S.respec(st, 5, 20), /saldo/);
});

test("criação: nível 8 e spawn no tutorial (town 12)", () => {
  const c = S.createCharacter(validInput(), CFG);
  assert.equal(c.level, 8);
  assert.equal(c.townId, 12);
  assert.equal(c.rank, "aluno");
  assert.equal(S.townAfterTutorial(), 1);
});

test("criação: rejeita vila, estilos e cores inválidos e junta os erros", () => {
  assert.throws(
    () => S.createCharacter(validInput({ village: "vila9", hairStyle: "x", hairColor: 200 }), CFG),
    (err) => err.details.length === 3
  );
});

test("criação: valida tamanho e caracteres do nome", () => {
  assert.throws(() => S.createCharacter(validInput({ name: "ab" }), CFG), /3 a 20/);
  assert.throws(() => S.createCharacter(validInput({ name: "ab1cd" }), CFG), /letras/);
  assert.throws(() => S.createCharacter(validInput({ name: "Ab  Cd" }), CFG), /letras/);
});

test("rank: cada rank tem looktype próprio e troca só entre desbloqueados", () => {
  const ids = S.RANKS.map((r) => S.rankLooktype(r));
  assert.equal(new Set(ids).size, S.RANKS.length);
  assert.throws(() => S.rankLooktype("hokage"));
  assert.equal(S.canSwitchRank("chunin", ["aluno", "genin", "chunin"]), true);
  assert.equal(S.canSwitchRank("jounin", ["aluno", "genin", "chunin"]), false);
});

test("looktypes propostos estão livres em serv/data/XML/outfits.xml", () => {
  const xml = fs.readFileSync(
    path.join(__dirname, "..", "..", "serv", "data", "XML", "outfits.xml"),
    "latin1"
  );
  const used = new Set([...xml.matchAll(/<outfit\s+id="(\d+)"/g)].map((m) => Number(m[1])));
  for (const id of Object.values(S.RANK_LOOKTYPES)) {
    assert.equal(used.has(id), false, "looktype " + id + " já está em uso");
  }
});
