const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const P = require(path.join(__dirname, "..", "idle", "js", "personagem-core.js"));

const CAT = JSON.parse(fs.readFileSync(
  path.join(__dirname, "..", "idle", "data", "personagem", "catalogo.json"), "utf8"));

function copia() {
  return JSON.parse(JSON.stringify(CAT));
}

test("catálogo real é válido: 3 cabelos, 2 addons gratuitos", () => {
  P.validarCatalogo(CAT);
  assert.equal(CAT.cabelos.length, 3);
  assert.equal(CAT.addons.length, 2);
  assert.ok(CAT.addons.every((a) => a.custo === 0));
  assert.equal(CAT.tamanho, 64);
});

test("arquivos referenciados existem no disco", () => {
  const base = path.join(__dirname, "..", "idle");
  P.arquivos(CAT).forEach((f) => {
    assert.ok(fs.existsSync(path.join(base, f)), "falta " + f);
  });
});

test("catálogo rejeita cor hex inválida e slot de addon fora de 1..2", () => {
  const c = copia();
  c.coresCabelo.push("azul");
  c.addons[0].slot = 3;
  assert.throws(() => P.validarCatalogo(c), /cor inválida: azul.*slot inválido: 3/);
});

test("catálogo rejeita id de cabelo duplicado", () => {
  const c = copia();
  c.cabelos.push({ ...c.cabelos[0] });
  assert.throws(() => P.validarCatalogo(c), /cabelo duplicado: curto/);
});

test("escolha válida: cabelo, cor e dois addons gratuitos", () => {
  const r = P.validarEscolha(CAT, { cabelo: "longo", corCabelo: 2, addons: [1, 2] });
  assert.equal(r.ok, true);
  assert.equal(r.custoPP, 0);
});

test("escolha inválida: cabelo, cor fora da paleta, addon inexistente e repetido", () => {
  const r = P.validarEscolha(CAT, { cabelo: "nada", corCabelo: 99, addons: [1, 1] });
  assert.equal(r.ok, false);
  assert.ok(r.erros.some((e) => /cabelo inválido/.test(e)));
  assert.ok(r.erros.some((e) => /cor de cabelo inválida/.test(e)));
  assert.ok(r.erros.some((e) => /repetido/.test(e)));
  const r2 = P.validarEscolha(CAT, { cabelo: "curto", corCabelo: 0, addons: [3] });
  assert.ok(r2.erros.some((e) => /inexistente no slot 3/.test(e)));
});

test("camadas saem na ordem corpo, cabelo, addon1, addon2, só com o escolhido", () => {
  const camadas = P.montarCamadas(CAT, { cabelo: "espetado", corCabelo: 4, addons: [2] });
  assert.deepEqual(camadas.map((c) => c.camada), ["corpo", "cabelo", "addon2"]);
  const cabelo = camadas[1];
  assert.equal(cabelo.cor, CAT.coresCabelo[4]);
  assert.equal(cabelo.tingir, true);
  assert.equal(cabelo.arquivo, "assets/personagem/cabelo-espetado.png");
  assert.equal(camadas[2].tingir, false);
});

test("montarCamadas recusa escolha inválida", () => {
  assert.throws(() => P.montarCamadas(CAT, { cabelo: "x", corCabelo: 0, addons: [] }), /cabelo inválido/);
});

test("novo cabelo entra só pelo catálogo, sem mudar o código", () => {
  const c = copia();
  c.cabelos.push({ id: "coque", nome: "Coque", arquivo: "assets/personagem/cabelo-coque.png", tingir: true });
  P.validarCatalogo(c);
  const camadas = P.montarCamadas(c, { cabelo: "coque", corCabelo: 0, addons: [] });
  assert.equal(camadas[1].arquivo, "assets/personagem/cabelo-coque.png");
});

test("corpo por rank: camada corpo leva o arquivo do rank escolhido", () => {
  const camadas = P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [], rank: "chunin" });
  assert.equal(camadas[0].camada, "corpo");
  assert.equal(camadas[0].arquivo, "assets/personagem/corpo-chunin.png");
});

test("rank sem corpo é recusado; sem rank a camada corpo fica sem arquivo", () => {
  assert.throws(() => P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [], rank: "hokage" }), /rank sem corpo/);
  const semRank = P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [] });
  assert.equal(semRank[0].arquivo, undefined);
});

test("os 4 corpos existem no disco e estão no catálogo", () => {
  const base = path.join(__dirname, "..", "idle");
  ["aluno", "genin", "chunin", "jounin"].forEach((r) => {
    assert.ok(CAT.corpos[r], "sem corpo " + r);
    assert.ok(fs.existsSync(path.join(base, CAT.corpos[r])), "falta " + CAT.corpos[r]);
  });
});

test("olhos: estilo e cor entram como camada de pixels, depois do corpo", () => {
  const camadas = P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [], rank: "aluno", olhos: "afiado", corOlhos: 1 });
  assert.deepEqual(camadas.map((c) => c.camada), ["corpo", "olhos", "cabelo"]);
  assert.equal(camadas[1].cor, CAT.coresOlhos[1]);
  assert.equal(camadas[1].pixels.length, CAT.olhos[1].pixels.length);
});

test("olhos inválidos são recusados; sem olhos na escolha, não há camada de olhos", () => {
  const r = P.validarEscolha(CAT, { cabelo: "curto", corCabelo: 0, addons: [], olhos: "nada", corOlhos: 99 });
  assert.ok(r.erros.some((e) => /estilo de olhos inválido/.test(e)));
  assert.ok(r.erros.some((e) => /cor de olhos inválida/.test(e)));
  const semOlhos = P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [] });
  assert.ok(!semOlhos.some((c) => c.camada === "olhos"));
});

test("catálogo rejeita pixel de olho fora do quadro", () => {
  const c = copia();
  c.olhos[0].pixels.push([64, 3]);
  assert.throws(() => P.validarCatalogo(c), /pixel de olho fora do quadro/);
});

test("olhos têm realce branco dentro do quadro, e a camada o leva", () => {
  const camadas = P.montarCamadas(CAT, { cabelo: "curto", corCabelo: 0, addons: [], olhos: "normal", corOlhos: 0 });
  const olhos = camadas.filter((c) => c.camada === "olhos")[0];
  assert.ok(olhos.realce.length >= 1);
  assert.ok(olhos.pixels.length >= 4);
  const c = copia();
  c.olhos[0].realce.push([70, 2]);
  assert.throws(() => P.validarCatalogo(c), /pixel de olho fora do quadro/);
});
