// Testes do núcleo do mapa. Uso: node --test web/tests/map-core.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const MC = require("../idle/js/map-core.js");

// Monta um arquivo no formato do extract_map.py (x0, y0, w, h + tiles de 3 bytes).
function buildRegion(x0, y0, w, h, tiles) {
  const buf = Buffer.alloc(16 + w * h * 3);
  buf.writeUInt32LE(x0, 0);
  buf.writeUInt32LE(y0, 4);
  buf.writeUInt32LE(w, 8);
  buf.writeUInt32LE(h, 12);
  tiles.forEach((t, i) => {
    const o = 16 + i * 3;
    buf.writeUInt16LE(t.cid, o);
    buf[o + 2] = t.flags;
  });
  return buf;
}

test("parseRegion lê cabeçalho e tiles", () => {
  const tiles = [
    { cid: 100, flags: 0 }, { cid: 101, flags: 1 },
    { cid: 0, flags: 0 }, { cid: 300, flags: 2 }
  ];
  const r = MC.parseRegion(buildRegion(10, 20, 2, 2, tiles));
  assert.equal(r.x0, 10);
  assert.equal(r.y0, 20);
  assert.equal(r.w, 2);
  assert.equal(r.h, 2);
  assert.equal(r.cid[1], 101);
  assert.equal(r.flags[3], 2);
});

test("parseRegion rejeita arquivo truncado", () => {
  const full = buildRegion(0, 0, 2, 2, [{ cid: 1, flags: 0 }]);
  const cut = full.subarray(0, 16 + 3); // cabeçalho + 1 tile de 4
  assert.throws(() => MC.parseRegion(cut), /truncado/);
});

test("isWalkable: bloqueio, vazio e fora da região", () => {
  const r = MC.parseRegion(buildRegion(5, 5, 2, 1, [
    { cid: 100, flags: 0 },   // andável
    { cid: 100, flags: 1 }    // bloqueado
  ]));
  assert.equal(MC.isWalkable(r, 5, 5), true);
  assert.equal(MC.isWalkable(r, 6, 5), false);
  assert.equal(MC.isWalkable(r, 4, 5), false);
  assert.equal(MC.isWalkable(r, 7, 5), false);
});

test("tileColor usa a paleta e cai para cores por flag", () => {
  const palette = { 100: "#112233" };
  assert.equal(MC.tileColor(palette, { cid: 100, flags: 0 }), "#112233");
  assert.equal(MC.tileColor({}, { cid: 200, flags: 1 }), "#3a3a3a");
  assert.equal(MC.tileColor({}, { cid: 200, flags: 2 }), "#2e86de");
  assert.equal(MC.tileColor({}, { cid: 200, flags: 0 }), "#4a7a3a");
  assert.equal(MC.tileColor({}, null), "#000000");
});

test("findWalkableNear acha o andável mais próximo", () => {
  const tiles = [];
  for (let i = 0; i < 9; i++) tiles.push({ cid: 100, flags: 1 });
  tiles[8] = { cid: 100, flags: 0 }; // canto (2,2)
  const r = MC.parseRegion(buildRegion(0, 0, 3, 3, tiles));
  assert.deepEqual(MC.findWalkableNear(r, 0, 0, 5), { x: 2, y: 2 });
  assert.equal(MC.findWalkableNear(r, 0, 0, 1), null);
});

test("dados reais: região de Konoha carrega e tem andáveis perto do spawn", () => {
  const file = path.join(__dirname, "..", "idle", "data", "world", "z7.bin");
  const r = MC.parseRegion(fs.readFileSync(file));
  assert.equal(r.x0, 1650);
  assert.equal(r.y0, 1638);
  assert.equal(r.w, 801);
  assert.equal(r.h, 801);
  const spawn = MC.findWalkableNear(r, 2051, 2038, 20);
  assert.ok(spawn, "nenhum tile andável perto do spawn de Konoha");
});

test("parseObjects preserva objetos empilhados e seus IDs", () => {
  const header = Buffer.alloc(28);
  header.write("NTOB", 0, "ascii");
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(10, 6);
  header.writeUInt32LE(10, 8);
  header.writeUInt32LE(20, 12);
  header.writeUInt32LE(2, 16);
  header.writeUInt32LE(1, 20);
  header.writeUInt32LE(2, 24);

  const records = Buffer.alloc(20);
  records.writeUInt32LE(0, 0);
  records.writeUInt16LE(500, 4);
  records.writeUInt16LE(1500, 6);
  records.writeUInt16LE(1, 8);
  records.writeUInt32LE(0, 10);
  records.writeUInt16LE(501, 14);
  records.writeUInt16LE(1501, 16);
  records.writeUInt16LE(0, 18);

  const region = { x0: 10, y0: 20, w: 2, h: 1 };
  const parsed = MC.parseObjects(Buffer.concat([header, records]), region);
  assert.equal(parsed.count, 2);
  assert.deepEqual(MC.objectsAt(parsed, region, 10, 20), [
    { serverId: 500, clientId: 1500, flags: 1 },
    { serverId: 501, clientId: 1501, flags: 0 }
  ]);
  assert.deepEqual(MC.objectsAt(parsed, region, 11, 20), []);
});

test("parseObjects rejeita assinatura, região e tamanho inválidos", () => {
  const header = Buffer.alloc(28);
  header.write("NTOB", 0, "ascii");
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(10, 6);
  header.writeUInt32LE(1, 16);
  header.writeUInt32LE(1, 20);
  header.writeUInt32LE(0, 24);
  const region = { x0: 0, y0: 0, w: 1, h: 1 };

  const badMagic = Buffer.from(header);
  badMagic.write("NOPE", 0, "ascii");
  assert.throws(() => MC.parseObjects(badMagic, region), /assinatura/);

  const wrongRegion = { x0: 1, y0: 0, w: 1, h: 1 };
  assert.throws(() => MC.parseObjects(header, wrongRegion), /não corresponde/);

  assert.throws(() => MC.parseObjects(header.subarray(0, 20), region), /truncado/);
});

test("isWalkable bloqueia objetos solidos e respeita objetos empilhados", () => {
  const tiles = Array.from({ length: 4 }, () => ({ cid: 100, flags: 0 }));
  const region = MC.parseRegion(buildRegion(0, 0, 4, 1, tiles));

  const header = Buffer.alloc(28);
  header.write("NTOB", 0, "ascii");
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(10, 6);
  header.writeUInt32LE(0, 8);
  header.writeUInt32LE(0, 12);
  header.writeUInt32LE(4, 16);
  header.writeUInt32LE(1, 20);
  header.writeUInt32LE(4, 24);

  const records = Buffer.alloc(40);

  const addObject = (record, tileIndex, serverId, clientId, flags) => {
    const offset = record * 10;
    records.writeUInt32LE(tileIndex, offset);
    records.writeUInt16LE(serverId, offset + 4);
    records.writeUInt16LE(clientId, offset + 6);
    records.writeUInt16LE(flags, offset + 8);
  };

  addObject(0, 1, 500, 1500, 1);
  addObject(1, 2, 501, 1501, 0);
  addObject(2, 3, 502, 1502, 0);
  addObject(3, 3, 503, 1503, 1);

  region.objects = MC.parseObjects(Buffer.concat([header, records]), region);

  assert.equal(MC.isWalkable(region, 0, 0), true);
  assert.equal(MC.isWalkable(region, 1, 0), false);
  assert.equal(MC.isWalkable(region, 2, 0), true);
  assert.equal(MC.isWalkable(region, 3, 0), false);
});