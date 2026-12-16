// Spawn e alcance: bolsões fechados do mapa não recebem jogador nem monstro alcançável.
// Uso: node --test web/tests/spawn-reachable.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const MC = require("../idle/js/map-core.js");
const WC = require("../idle/js/world-core.js");
const CC = require("../idle/js/combat-core.js");

// Mapa sintético no formato do extract_map.py: w x h, tile andável = cid != 0 e flags sem bit 0.
function buildRegion(x0, y0, rows) {
  const h = rows.length;
  const w = rows[0].length;
  const buf = Buffer.alloc(16 + w * h * 3);
  buf.writeUInt32LE(x0, 0);
  buf.writeUInt32LE(y0, 4);
  buf.writeUInt32LE(w, 8);
  buf.writeUInt32LE(h, 12);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = 16 + (y * w + x) * 3;
      const open = rows[y][x] === ".";
      buf.writeUInt16LE(open ? 100 : 0, o);
      buf.writeUInt8(0, o + 2);
    }
  }
  return MC.parseRegion(buf);
}

test("components: separa bolsão fechado da área grande", () => {
  const r = buildRegion(0, 0, [
    "..........",
    "..........",
    "...#######",
    "...#.....#",
    "...#.###.#",
    "...#.#.#.#",
    "...#.###.#",
    "...#.....#",
    "...#######"
  ]);
  MC.components(r);
  const inside = MC.componentAt(r, 4, 4);
  const outside = MC.componentAt(r, 0, 0);
  assert.ok(inside >= 0 && outside >= 0);
  assert.notEqual(inside, outside);
  assert.equal(MC.componentAt(r, 3, 2), -1, "parede não é andável");
});

test("spawnNear: não escolhe o bolsão pequeno, mesmo que esteja mais perto", () => {
  // Bolsão de 1 tile em (4,4) cercado por parede; área grande mais longe.
  const rows = [];
  for (let y = 0; y < 30; y++) rows.push(".".repeat(30));
  rows[3] = "....#...............................";
  rows[4] = "....#...............................";
  rows[5] = "....#...............................";
  const r = buildRegion(0, 0, rows);
  // bolsão: (4,4) fica fechado por #, ligado a nada
  const small = buildRegion(0, 0, [
    "#####",
    "#.#.#",
    "#####"
  ]);
  MC.components(small);
  assert.equal(MC.componentSize(small, MC.componentAt(small, 1, 1)), 1);
  const found = MC.spawnNear(r, 4, 4, 20, 10);
  assert.ok(found);
  assert.ok(MC.componentSize(r, found.comp) >= 20);
});

test("findWalkableNear com compId só aceita o componente pedido", () => {
  const r = buildRegion(0, 0, [
    ".#.",
    "###",
    "..."
  ]);
  MC.components(r);
  const bottom = MC.componentAt(r, 0, 2);
  const top = MC.componentAt(r, 0, 0);
  assert.notEqual(bottom, top);
  assert.deepEqual(MC.findWalkableNear(r, 0, 0, 3, bottom), { x: 0, y: 2 });
  assert.deepEqual(MC.findWalkableNear(r, 0, 0, 3, top), { x: 0, y: 0 });
});

test("dados reais: o spawn de Konoha cai numa área grande e conectada", () => {
  const file = path.join(__dirname, "..", "idle", "data", "world", "z7.bin");
  const r = MC.parseRegion(fs.readFileSync(file));
  MC.components(r);
  const world = WC.createWorld(r, { x: 2051, y: 2038, safeRadius: 28, spawnOuter: 34 });
  const size = MC.componentSize(r, world.comp);
  assert.ok(size >= WC.MIN_COMPONENT, "componente pequeno: " + size);
  // Monstros nascem só no mesmo componente do jogador.
  let seed = 7;
  const rng = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 40; i++) WC.spawnMonster(world, "mouse", rng);
  world.monsters.forEach((m) => {
    assert.equal(MC.componentAt(r, m.x, m.y), world.comp);
    assert.equal(WC.isSafeZone(world, m.x, m.y), false, "monstro não pode nascer no depot");
  });
});


test("zona segura: monstros nascem fora do depot e não conseguem entrar", () => {
  const rows = Array.from({ length: 101 }, () => ".".repeat(101));
  const r = buildRegion(0, 0, rows);
  const world = WC.createWorld(r, { x: 50, y: 50, safeRadius: 10, spawnOuter: 14 });
  const monster = WC.spawnMonster(world, "mouse", () => 0.99);
  assert.ok(monster, "deve encontrar um ponto de spawn fora da cidade");
  assert.equal(WC.isSafeZone(world, monster.x, monster.y), false);
  assert.equal(WC.canEnter(world, 51, 50, monster), false, "monstro não entra no perímetro seguro");
  assert.equal(WC.canEnter(world, 51, 50, world.player), true, "jogador pode circular no depot");
});

test("nearestReachable ignora monstro em bolsão separado, mesmo mais perto", () => {
  // Área aberta; (2,2) é um tile isolado por paredes. Jogador em (0,2).
  const r = buildRegion(0, 0, [
    "........",
    ".###....",
    ".#.#....",
    ".###....",
    "........"
  ]);
  const world = WC.createWorld(r, { x: 0, y: 2 });
  world.player = { x: 0, y: 2 };
  world.npcs = [];
  world.monsters = [];
  const pocket = { id: "mouse", x: 2, y: 2, home: { x: 2, y: 2 }, hp: 1, hpMax: 1 };
  const open = { id: "mouse", x: 6, y: 2, home: { x: 6, y: 2 }, hp: 1, hpMax: 1 };
  world.monsters.push(pocket, open);
  // nearestMonster escolhe o bolsão (mais perto); nearestReachable não.
  assert.equal(WC.nearestMonster(world, world.player, 20), pocket);
  assert.equal(WC.nearestReachable(world, world.player, 20), open);
  assert.ok(CC.MONSTERS.mouse);
});

test("caça seleciona distância por caminho real, evitando a parede em vez de alternar alvos",()=>{
  const rows=Array.from({length:20},(_,y)=>y<13?".......#............":"....................");
  const w=WC.createWorld(buildRegion(0,0,rows),{x:6,y:5});
  w.player={x:6,y:5};w.npcs=[];
  const behind=CC.createMonster("mouse",8,5),open=CC.createMonster("wolf",1,5);
  w.monsters=[behind,open];
  assert.equal(WC.nearestMonster(w,w.player,10),behind);
  assert.equal(WC.nearestPath(w,w.player,10,m=>m.id==="mouse"),null);
  let route=WC.nearestPath(w,w.player,10);
  assert.equal(route.target,open);assert.equal(route.steps,5);
  for(let n=5;n>1;n--){
    route=WC.nearestPath(w,w.player,10);
    assert.equal(route.target,open);assert.equal(route.steps,n);
    assert.ok(WC.moveBy(w,w.player,route.first.dx,route.first.dy));
  }
  assert.ok(MC.canStep(w.region,w.player.x,w.player.y,open.x,open.y));
});

test("caça na borda do depot exige posição válida fora da proteção para atacar",()=>{
  const w=WC.createWorld(buildRegion(0,0,Array(12).fill("............")),{x:4,y:4,safeRadius:1});
  w.player={x:5,y:4};w.npcs=[];
  const m=CC.createMonster("mouse",6,4);w.monsters=[m];
  const route=WC.nearestPath(w,w.player,10);
  assert.equal(route.target,m);assert.ok(route.steps>1);
  assert.ok(WC.moveBy(w,w.player,route.first.dx,route.first.dy));
  const next=WC.nearestPath(w,w.player,10);
  assert.equal(next.target,m);assert.equal(next.steps,route.steps-1);
});
