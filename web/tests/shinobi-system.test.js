// Testes dos sistemas Shinobi (lógica pura).
// Uso: node --test web/tests/shinobi-system.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const S = require("../idle/js/shinobi-system.js");

const CFG = { hairStyles: ["curto", "longo"], eyeStyles: ["normal", "afiado"] };
const INPUT = {
  name: "Kiba Test",
  village: "vila1",
  hairStyle: "curto",
  eyeStyle: "normal",
  hairColor: 10,
  eyeColor: 20,
  elements: ["fogo", "raio"]
};

function make(over) {
  return S.createCharacter(Object.assign({}, INPUT, over || {}), CFG);
}

// ---------- Pontos ----------

test("pontos: etapa = 1, saga = 2, rank = 2", () => {
  assert.equal(S.pointsTotal({ etapas: 3, sagas: 2, ranks: 1 }), 3 + 4 + 2);
});

test("pontos: contadores inválidos são recusados", () => {
  assert.throws(() => S.pointsTotal({ etapas: -1, sagas: 0, ranks: 0 }));
  assert.throws(() => S.pointsTotal({ etapas: 1.5, sagas: 0, ranks: 0 }));
});

// ---------- Árvore: forma e custo ----------

test("árvore: 20 nós de maestria, 10 fusões, 18 de layout", () => {
  const by = (k) => S.NODES.filter((n) => n.kind === k).length;
  assert.equal(by("maestria"), 20);
  assert.equal(by("fusao"), 10);
  assert.equal(by("braco"), 12);
  assert.equal(by("anel"), 6);
  assert.equal(by("hub"), 1);
});

test("árvore: custo total é 1,6× os pontos de referência", () => {
  assert.equal(S.treeTotalCost(), 48);
  assert.equal(S.treeTotalCost() / S.REFERENCE_POINTS, S.TREE_COST_FACTOR);
  assert.equal(S.treeCostCeiling(30), 48);
});

test("árvore: todo pré-requisito aponta para um nó que existe", () => {
  S.NODES.forEach((n) => {
    n.req.forEach((r) => assert.ok(S.NODE_BY_ID[r], n.id + " exige " + r + " que não existe"));
  });
});

test("árvore: as 10 fusões são todos os pares dos 5 elementos", () => {
  const ids = S.fusionList().map((f) => f.id);
  assert.equal(new Set(ids).size, 10);
  assert.ok(ids.includes("fogo+raio"));
  assert.equal(S.fusionId("raio", "fogo"), "fogo+raio");
});

test("fusões com nome: Bakuton, Kōton e Subaton", () => {
  const names = S.fusionList().filter((f) => f.name).map((f) => f.name).sort();
  assert.deepEqual(names, ["Bakuton", "Kōton", "Subaton"]);
});

// ---------- Criação ----------

test("criação: nível 8, spawn no tutorial (town 12), rank Aluno, sem vocação", () => {
  const c = make();
  assert.equal(c.level, 8);
  assert.equal(c.townId, 12);
  assert.equal(c.rank, "aluno");
  assert.equal(c.vocation, undefined);
  assert.equal(S.townAfterTutorial(), 1);
});

test("criação: os 2 elementos escolhidos começam em Iniciante, de graça", () => {
  const c = make({ elements: ["raio", "agua"] });
  assert.deepEqual(c.tree.elements, ["agua", "raio"]);
  assert.equal(S.masteryLevel(c.tree, "agua"), 1);
  assert.equal(S.masteryLevel(c.tree, "raio"), 1);
  assert.equal(S.masteryLevel(c.tree, "fogo"), 0);
  assert.equal(c.tree.spent, 0);
});

test("criação: exige exatamente 2 elementos distintos", () => {
  assert.throws(() => make({ elements: ["fogo"] }), /2 elementos/);
  assert.throws(() => make({ elements: ["fogo", "fogo"] }), /2 elementos/);
  assert.throws(() => make({ elements: ["fogo", "gelo"] }), /2 elementos/);
});

test("criação: erros são agregados em err.details", () => {
  try {
    make({ name: "a", village: "x", hairStyle: "nada", hairColor: 999, elements: [] });
    assert.fail("devia ter lançado");
  } catch (err) {
    assert.ok(err.details.length >= 5);
  }
});

test("criação: nome aceita letras e espaços simples", () => {
  assert.equal(make({ name: "  Ana Maria " }).name, "Ana Maria");
  assert.throws(() => make({ name: "Ana  Maria" }));
  assert.throws(() => make({ name: "Ana1" }));
});

// ---------- Pontos gastos e maestria ----------

test("comprar nó gasta pontos; sem pontos, recusa", () => {
  const c = make();
  assert.equal(S.available(c.tree), 0);
  assert.equal(S.canBuy(c.tree, "m:terra:1").ok, false);
  S.addStep(c.tree);
  S.addStep(c.tree);
  assert.equal(S.available(c.tree), 2);
  S.buyNode(c.tree, "m:terra:1");
  assert.equal(S.masteryLevel(c.tree, "terra"), 1);
  assert.equal(S.available(c.tree), 1);
});

test("maestria sobe em ordem: nível 2 exige nível 1", () => {
  const c = make();
  S.addStep(c.tree);
  S.addStep(c.tree);
  S.addStep(c.tree);
  const r = S.canBuy(c.tree, "m:vento:2");
  assert.equal(r.ok, false);
  assert.match(r.reason, /pré-requisito/);
  S.buyNode(c.tree, "m:vento:1");
  S.buyNode(c.tree, "m:vento:2");
  assert.equal(S.masteryLevel(c.tree, "vento"), 2);
});

test("nó já desbloqueado não é comprado de novo", () => {
  const c = make();
  assert.equal(S.canBuy(c.tree, "m:fogo:1").ok, false);
});

test("fusão exige os dois elementos em Mestre", () => {
  const c = make();
  for (let i = 0; i < 100; i++) S.addStep(c.tree);
  assert.equal(S.canBuy(c.tree, "f:fogo+raio").ok, false);
  ["m:fogo:2", "m:fogo:3", "m:fogo:4", "m:raio:2", "m:raio:3"].forEach((id) => S.buyNode(c.tree, id));
  assert.equal(S.canBuy(c.tree, "f:fogo+raio").ok, false); // raio ainda não é Mestre
  S.buyNode(c.tree, "m:raio:4");
  assert.equal(S.canBuy(c.tree, "f:fogo+raio").ok, true);
});

test("layout: hub é o ponto de partida; braços e anel seguem em cadeia", () => {
  const c = make();
  for (let i = 0; i < 10; i++) S.addStep(c.tree);
  assert.equal(S.canBuy(c.tree, "a:N:1").ok, false);
  S.buyNode(c.tree, "a:N:0");
  S.buyNode(c.tree, "a:N:1");
  assert.equal(S.canBuy(c.tree, "r:0").ok, false); // precisa da ponta do braço N
  S.buyNode(c.tree, "a:N:2");
  S.buyNode(c.tree, "r:0");
  assert.equal(c.tree.unlocked["r:0"], true);
});

// ---------- Fusões equipadas ----------

test("equipar: 2 ativas e 1 passiva no máximo", () => {
  const c = make();
  for (let i = 0; i < 200; i++) S.addStep(c.tree);
  const fusions = S.NODES.filter((n) => n.kind === "fusao");
  // Desbloqueia tudo que é preciso para as fusões (Mestre em todos os elementos).
  S.ELEMENTS.forEach((e) => {
    for (let L = 1; L <= S.MASTERY_MAX; L++) {
      const id = S.masteryId(e, L);
      if (!c.tree.unlocked[id]) S.buyNode(c.tree, id);
    }
  });
  const ativas = fusions.filter((f) => f.type === "ativa").map((f) => f.id);
  const passivas = fusions.filter((f) => f.type === "passiva").map((f) => f.id);
  ativas.forEach((id) => S.buyNode(c.tree, id));
  passivas.forEach((id) => S.buyNode(c.tree, id));
  S.equip(c.tree, ativas[0]);
  S.equip(c.tree, ativas[1]);
  assert.throws(() => S.equip(c.tree, ativas[2]), /cheio/);
  S.equip(c.tree, passivas[0]);
  assert.throws(() => S.equip(c.tree, passivas[1]), /cheio/);
  S.unequip(c.tree, ativas[0]);
  S.equip(c.tree, ativas[2]);
  assert.equal(c.tree.equipped.ativa.length, 2);
});

test("equipar: só fusão desbloqueada, e não é nó de maestria", () => {
  const c = make();
  assert.throws(() => S.equip(c.tree, "f:fogo+raio"), /desbloqueada/);
  assert.throws(() => S.equip(c.tree, "m:fogo:1"), /só fusões/);
});

// ---------- Respec ----------

test("respec custa PP, devolve pontos e mantém os contadores", () => {
  const c = make();
  for (let i = 0; i < 20; i++) S.addStep(c.tree);
  S.buyNode(c.tree, "m:terra:1"); // nó extra, só para ter gasto
  c.tree.pp = S.RESPEC_COST_PP;
  const t = S.respec(c.tree);
  assert.equal(t.spent, 0);
  assert.equal(t.pp, 0);
  assert.equal(t.respecs, 1);
  assert.equal(t.counters.etapas, 20);
  assert.equal(t.unlocked["m:terra:1"], undefined);        // comprado: some no respec
  assert.equal(t.unlocked[S.masteryId("fogo", 1)], true);  // escolhido na criação: fica
  assert.equal(t.unlocked[S.masteryId("raio", 1)], true);
});

test("respec sem PP suficiente é recusado", () => {
  const c = make();
  c.tree.pp = S.RESPEC_COST_PP - 1;
  assert.throws(() => S.respec(c.tree), /Premium Points insuficientes/);
});

// ---------- Sagas e PP ----------

test("saga sempre conta, sem trava de nível, e rende PP", () => {
  const c = make();
  assert.equal(c.level, 8);
  S.addSaga(c.tree);
  S.addSaga(c.tree);
  assert.equal(c.tree.counters.sagas, 2);
  assert.equal(c.tree.pp, 2 * S.PP_PER_SAGA);
});

// ---------- Guarda-Roupa ----------

test("addon: compra com PP, no máximo 2 slots e sem repetir", () => {
  const c = make();
  c.tree.pp = S.ADDON_COST_PP * 2;
  S.buyAddon(c, 1);
  assert.deepEqual(c.addons, [1]);
  assert.equal(c.tree.pp, S.ADDON_COST_PP);
  assert.throws(() => S.buyAddon(c, 1), /já comprado/);
  assert.throws(() => S.buyAddon(c, 3), /inválido/);
  S.buyAddon(c, 2);
  assert.equal(c.tree.pp, 0);
  assert.throws(() => S.buyAddon(c, 2), /já comprado/);
});

test("addon: sem PP suficiente é recusado e nada muda", () => {
  const c = make();
  c.tree.pp = S.ADDON_COST_PP - 1;
  assert.throws(() => S.buyAddon(c, 1), /Premium Points insuficientes/);
  assert.deepEqual(c.addons, []);
});

// ---------- Rank e visual ----------

test("looktypes de rank: 21 a 24, um por rank", () => {
  assert.deepEqual(
    S.RANKS.map((r) => S.rankLooktype(r)),
    [21, 22, 23, 24]
  );
  assert.throws(() => S.rankLooktype("hokage"));
});

test("troca de rank só entre ranks desbloqueados", () => {
  assert.equal(S.canSwitchRank("genin", ["aluno", "genin"]), true);
  assert.equal(S.canSwitchRank("jounin", ["aluno", "genin"]), false);
});

// ---------- Regras fixas ----------

test("regras fixas: nenhuma vocação e nenhuma permissão 'Everyone' no código", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const src = fs.readFileSync(path.join(__dirname, "..", "idle", "js", "shinobi-system.js"), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /vocation|vocação|Everyone/i);
});
