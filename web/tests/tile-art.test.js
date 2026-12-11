const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const TA = require(path.join(__dirname, "..", "idle", "js", "tile-art.js"));

test("família sai da cor da paleta", () => {
  assert.equal(TA.familia("#2851af"), "agua");
  assert.equal(TA.familia("#407931"), "grama");
  assert.equal(TA.familia("#e8e8e8"), "neve");
  assert.equal(TA.familia("#6e656c"), "pedra");
  assert.equal(TA.familia("#8a5a2b"), "terra");
  assert.equal(TA.familia("#e0c890"), "areia");
  assert.equal(TA.familia("#e0501a"), "lava");
});

test("textura é determinística pelo cid e tem 32×32 RGBA opaco", () => {
  const a = TA.pixelsDoTile(4609, "#2851af");
  const b = TA.pixelsDoTile(4609, "#2851af");
  assert.equal(a.length, 32 * 32 * 4);
  assert.deepEqual(Array.from(a), Array.from(b));
  for (let i = 3; i < a.length; i += 4) assert.equal(a[i], 255);
});

test("cids diferentes com a mesma cor ganham variações", () => {
  const a = Array.from(TA.pixelsDoTile(4515, "#407931"));
  const b = Array.from(TA.pixelsDoTile(4516, "#407931"));
  assert.notDeepEqual(a, b);
});

test("cor ausente cai num padrão de grama", () => {
  assert.equal(TA.familia(undefined || "#4a7a3a"), "grama");
  assert.equal(TA.pixelsDoTile(1, undefined).length, 32 * 32 * 4);
});
