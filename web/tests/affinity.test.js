const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../idle/js/affinity");
const S = require("../idle/js/shinobi-system");
const CC = require("../idle/js/combat-core");
test("afinidades permitem exatamente dois elementos válidos e distintos", () => {
  let list = A.toggle([], "terra");
  list = A.toggle(list, "agua");
  assert.deepEqual(list, ["agua", "terra"]);
  assert.ok(A.valid(list));
  assert.deepEqual(A.toggle(list,"raio"),list);
  assert.deepEqual(A.toggle(list,"agua"),["terra"]);
  assert.equal(A.valid(["fogo","fogo"]),false);
  assert.equal(A.valid(["fogo","unknown"]),false);
});
test("cada afinidade aplica seu bônus e mantém os atributos da árvore", () => {
  const stats = ids => CC.playerStats({rank:"aluno",tree:S.createTree(ids)});
  assert.equal(stats(["terra","agua"]).hpMax,173);
  assert.equal(stats(["terra","agua"]).regen,1.25);
  assert.equal(stats(["fogo","raio"]).attackSpeed,1.12);
  assert.ok(Math.abs(stats(["fogo","raio"]).atk-8.96)<1e-9);
  assert.equal(stats(["vento","agua"]).moveSpeed,1.15);
  assert.equal(stats(["vento","agua"]).passiveMult,1.06);
});
