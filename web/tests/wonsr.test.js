const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const MC = require("../idle/js/map-core");
const WC = require("../idle/js/world-core");
const GC = require("../idle/js/game-core");
const S = require("../idle/js/shinobi-system");
const P = require("../idle/js/progress");
const W = require("../idle/js/wonsr");
const rows = require("../idle/data/world/spawns.json");
const table = require("../idle/data/drop-table.json");
const regions = {};
for (const id of ["z4", "z5", "z6", "z7", "z8"]) {
  regions[id] = MC.parseRegion(fs.readFileSync(path.join(__dirname, "../idle/data/world", id + ".bin")));
}

function game(save) {
  let seed = 42;
  const g = GC.createGame({
    character: save ? save.character : { name: "Vitor", rank: "aluno", level: 8,
      tree: S.createTree(["fogo", "raio"]), addons: [] },
    inv: save && save.inv, region: regions.z7, spawn: { x: 2051, y: 2038, safeRadius: 28 },
    table, rng: () => (seed = seed * 16807 % 2147483647) / 2147483647
  });
  WC.connectKonoha(g.world, regions);
  W.attach(g, rows);
  if (save) P.restore(g, save, MC, WC);
  return g;
}

test("XML WONSR: usa coordenadas absolutas caminháveis e protege o depot", () => {
  const g = game();
  assert.equal(rows.length, 2272);
  assert.equal(g.wonsr.points.length, 2200);
  assert.equal(g.wonsr.npcs.length, 69);
  for (const p of g.wonsr.points) {
    assert.ok(MC.isWalkable(regions[p.floor],p.x,p.y));
    assert.ok(!WC.isSafeZone(g.world.floors[p.floor],p.x,p.y));
  }
  for (const [id,x,y,floor] of [["hokage",2049,1970,"z4"],["tsunade",2050,1958,"z5"],
    ["iruka",1985,1946,"z7"],["kakashi",2054,2095,"z7"],["anko",1973,2029,"z7"]]) {
    const p = g.wonsr.npcs.find(n => n.id === id);
    assert.deepEqual([p.x,p.y,p.floor],[x,y,floor]);
    assert.ok(g.wonsr.visit(p));
    assert.equal(GC.talk(g,id)[0].type,"conversa");
    const restored = game(P.decode(P.snapshot(g)));
    assert.equal(restored.world.floorId, floor);
    assert.deepEqual(restored.world.player, g.world.player);
    assert.equal(restored.world.comp,p.comp);
  }
});

test("caça em Z8, renascimento por ponto e recarga da partida", () => {
  const g = game();
  assert.ok(g.wonsr.hunt("mouse","z8"));
  const m = g.world.monsters[0];
  assert.equal(m.id,"mouse");
  assert.deepEqual([m.home.x,m.home.y],rows[m.origin].slice(2,4));
  m.hp = 1;
  GC.tick(g,200);
  assert.equal(g.wonsr.cooldown[m.origin],g.now+rows[m.origin][5]*1000);
  const restored = game(P.decode(P.snapshot(g)));
  GC.tick(restored,1100);
  assert.ok(!restored.world.monsters.some(n => n.origin === m.origin));
  restored.now = g.wonsr.cooldown[m.origin];
  GC.tick(restored,1100);
  assert.ok(restored.world.monsters.some(n => n.origin === m.origin));
});

test("caça automática visita os cinco NPCs e progride pelas sagas", () => {
  const g = game();
  g.hunt = true;
  const visits = new Set();
  for (let i=0; i<12000 && visits.size<5; i++) {
    for (const e of GC.tick(g,200)) if (e.type === "conversa") visits.add(e.npc);
    assert.ok(g.world.monsters.length <= WC.TUNE.MAX_MONSTERS);
  }
  assert.equal(visits.size,5);
  assert.ok(g.character.tree.counters.sagas >= 5);
  assert.ok(g.kills > 0);
});

test("cada combinação de espécie e piso e cada NPC tem chegada livre", () => {
  const g = game(), route = g.wonsr;
  const areas = new Map(route.points.map(p => [p.id + ":" + p.floor,p]));
  assert.equal(areas.size,129);
  for (const p of areas.values()) {
    assert.ok(route.hunt(p.id,p.floor),p.name);
    assert.equal(g.world.floorId,p.floor);
    assert.ok(g.world.monsters.some(m => m.id === p.id));
  }
  for (const p of route.npcs) assert.ok(route.visit(p),p.name);
});

test("viagem rejeita ponto ocupado por outra entidade, sem saltar nem gastar renascimento",()=>{
  const g=game(),w=g.world;
  const p=g.wonsr.points.find(p=>p.floor==="z8"&&p.id==="mouse");
  const f=w.floors.z8, before={...w.player};
  f.npcs.push({id:"fixture-ocupado",x:p.x,y:p.y});
  assert.equal(g.wonsr.visit(p),false);
  assert.equal(w.floorId,"z7");assert.deepEqual(w.player,before);
  assert.equal(g.wonsr.cooldown[p.key],undefined);
  f.npcs.pop();
  assert.ok(g.wonsr.visit(p));
  assert.ok(w.monsters.some(m=>m.origin===p.key));
});
