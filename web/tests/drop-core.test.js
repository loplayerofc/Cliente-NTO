// Testes da tabela de saque. Uso: node --test web/tests/drop-core.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const D = require("../idle/js/drop-core.js");

const TABLE = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "idle", "data", "drop-table.json"), "utf8")
);

// PRNG determinístico (mulberry32) para os testes estatísticos.
function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function draws(etapa, rank, n, seed) {
  const rng = seeded(seed || 1);
  const out = [];
  for (let i = 0; i < n; i++) out.push(D.sortearSaque(TABLE, etapa, rank, rng));
  return out;
}

test("faixas cobrem as etapas nos limites certos", () => {
  assert.equal(D.faixaDaEtapa(TABLE, 1).id, "A");
  assert.equal(D.faixaDaEtapa(TABLE, 5).id, "A");
  assert.equal(D.faixaDaEtapa(TABLE, 6).id, "B");
  assert.equal(D.faixaDaEtapa(TABLE, 12).id, "B");
  assert.equal(D.faixaDaEtapa(TABLE, 13).id, "C");
  assert.equal(D.faixaDaEtapa(TABLE, 21).id, "D");
  assert.equal(D.faixaDaEtapa(TABLE, 30).id, "D");
  assert.equal(D.faixaDaEtapa(TABLE, 31).id, "E");
  assert.equal(D.faixaDaEtapa(TABLE, 999).id, "E");
});

test("pesos com bônus somam 100 e rank 0 não mexe na faixa", () => {
  const base = TABLE.rarityWeightsByFaixa.B;
  const p0 = D.pesosComBonus(TABLE, "B", 0);
  D.RARITIES.forEach((r) => assert.ok(Math.abs(p0[r] - base[r]) < 1e-9, r));
  for (const rank of [0, 1, 2, 3, 7, 50]) {
    const p = D.pesosComBonus(TABLE, "D", rank);
    const soma = D.RARITIES.reduce((s, r) => s + p[r], 0);
    assert.ok(Math.abs(soma - 100) < 1e-6, "soma em rank " + rank);
  }
});

test("bônus de rank aumenta raro/épico/lendário, limitado pelo teto", () => {
  const p0 = D.pesosComBonus(TABLE, "E", 0);
  const p3 = D.pesosComBonus(TABLE, "E", 3);
  assert.ok(p3.raro > p0.raro);
  assert.ok(p3.lendario > p0.lendario);
  // Rank muito alto: o bônus total cai no teto (10 pontos), então o peso não cresce sem limite.
  const pMax = D.pesosComBonus(TABLE, "E", 1000);
  const pMax2 = D.pesosComBonus(TABLE, "E", 5000);
  assert.ok(Math.abs(pMax.raro - pMax2.raro) < 1e-9);
});

test("etapa 1 nunca devolve arma, armadura, acessório, jutsu ou tesouro", () => {
  const bloqueados = ["arma", "armadura", "acessorio", "jutsu", "tesouro"];
  for (const s of draws(1, 0, 3000, 7)) {
    assert.ok(s, "sempre há candidato na etapa 1");
    assert.ok(!bloqueados.includes(s.group), "grupo bloqueado: " + s.group);
  }
});

test("etapa 1 nunca devolve épico ou lendário (peso zero na faixa A)", () => {
  for (const s of draws(1, 0, 3000, 11)) {
    assert.ok(s.rarity !== "epico" && s.rarity !== "lendario", s.rarity);
  }
});

test("item com etapaMin acima da etapa nunca aparece", () => {
  // Samehada tem etapaMin 24: nunca pode sair na etapa 20.
  const samehadaId = TABLE.pool.find((p) => p.name === "Samehada").itemId;
  const res = draws(20, 3, 20000, 13);
  assert.ok(res.every((s) => s.itemId !== samehadaId));
});

test("grupos excluídos nunca aparecem, mesmo com item no pool", () => {
  const tabela = JSON.parse(JSON.stringify(TABLE));
  tabela.pool.push({ name: "Ticket de Evento", itemId: 2148, group: "evento", rarity: "comum", etapaMin: 1 });
  tabela.pool.push({ name: "Recompensa de Missao", itemId: 2152, group: "missao", rarity: "comum", etapaMin: 1 });
  const rng = seeded(21);
  for (let i = 0; i < 5000; i++) {
    const s = D.sortearSaque(tabela, 30, 2, rng);
    assert.ok(s.group !== "evento" && s.group !== "missao");
  }
});

test("item sem itemId não entra no sorteio", () => {
  const tabela = JSON.parse(JSON.stringify(TABLE));
  tabela.pool.forEach((p) => { p.itemId = null; });
  tabela.pool.push({ name: "Unico", itemId: 2148, group: "consumivel", rarity: "comum", etapaMin: 1 });
  const rng = seeded(3);
  for (let i = 0; i < 200; i++) {
    const s = D.sortearSaque(tabela, 1, 0, rng);
    assert.equal(s.itemId, 2148);
  }
});

test("sem nenhum candidato devolve null", () => {
  const tabela = JSON.parse(JSON.stringify(TABLE));
  tabela.pool = [];
  assert.equal(D.sortearSaque(tabela, 1, 0, seeded(5)), null);
});

test("etapa 5 (rank 0): raro perto de 5% em 60 mil sorteios", () => {
  const res = draws(5, 0, 60000, 99);
  const raro = res.filter((s) => s.rarity === "raro").length / res.length;
  assert.ok(Math.abs(raro - 0.05) < 0.01, "raro=" + raro);
});

test("resultado tem frame da raridade e quantidade 1", () => {
  const res = draws(25, 3, 500, 17);
  res.forEach((s) => {
    assert.equal(s.count, 1);
    assert.equal(s.frame, D.FRAME[s.rarity]);
  });
});

test("ouro segue a fórmula (4 + 2×etapa) × (1 + 0,10×rank), arredondada", () => {
  assert.equal(D.ouroDaEtapa(1, 0), 6);
  assert.equal(D.ouroDaEtapa(10, 2), Math.round(24 * 1.2));
  assert.equal(D.ouroDaEtapa(25, 3), Math.round(54 * 1.3));
});
