const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const P = require("../idle/js/progress");
const MC = require("../idle/js/map-core");
const WC = require("../idle/js/world-core");
const GC = require("../idle/js/game-core");
const S = require("../idle/js/shinobi-system");
const IC = require("../idle/js/inventory-core");

const regions = {};
for (const id of ["z4", "z5", "z6", "z7", "z8"]) {
  regions[id] = MC.parseRegion(fs.readFileSync(path.join(__dirname, "../idle/data/world", id + ".bin")));
}
function game(save) {
  const g = GC.createGame({
    character: save ? save.character : { name: "Vitor", rank: "aluno", level: 8,
      tree: S.createTree(["fogo", "raio"]), addons: [] },
    inv: save && save.inv, region: regions.z7, spawn: { x: 2051, y: 2038, safeRadius: 28 }
  });
  WC.connectKonoha(g.world, regions);
  if (save) P.restore(g, save, MC, WC);
  return g;
}

test("Konoha: cinco pisos reais e retorno ao depot com NPCs", () => {
  const w = game().world;
  const npcs = w.npcs;
  for (const id of ["z4", "z5", "z6", "z8", "z7"]) {
    assert.ok(WC.changeFloor(w, id));
    assert.equal(w.region, regions[id]);
    assert.ok(MC.isWalkable(w.region, w.player.x, w.player.y));
    assert.equal(!!w.safeZone, id === "z7");
  }
  assert.equal(w.npcs, npcs);
  assert.ok(npcs.length);
});

test("retoma missão, inventário, combate e posições sem serializar mapas", () => {
  const g = game();
  g.run.count = 2;
  g.inv.gold = 123;
  IC.addItem(g.inv, 101, 2);
  g.kills = 12;
  g.hp -= 3;
  g.hunt = true;
  const w = g.world;
  assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([x,y]) => WC.moveBy(w,w.player,x,y)));
  const pos = {...w.player};
  WC.changeFloor(w, "z8");
  const raw = P.snapshot(g);
  assert.ok(raw.length < 5000);
  const restored = game(P.decode(raw));
  for (const key of ["run", "inv", "hp", "hunt", "kills", "character"]) assert.deepEqual(restored[key], g[key]);
  assert.equal(restored.world.floorId, "z8");
  WC.changeFloor(restored.world, "z7");
  assert.deepEqual(restored.world.player, pos);
});

test("piso ausente e posição inválida voltam ao spawn do Z7", () => {
  const s = P.decode(P.snapshot(game()));
  s.positions.z7 = { x: -1, y: -1 };
  s.floor = "z9";
  const w = game(s).world;
  assert.equal(w.floorId, "z7");
  assert.deepEqual(w.player, w.spawn);
});

test("ignora JSON quebrado e versões incompatíveis", () => {
  assert.equal(P.decode("{"), null);
  const s = JSON.parse(P.snapshot(game()));
  s.version++;
  assert.equal(P.decode(JSON.stringify(s)), null);
});

test("IndexedDB e espelho local recuperam a partida após reiniciar o módulo", async () => {
  const vm = require("node:vm");
  const code = fs.readFileSync(path.join(__dirname, "../idle/js/progress.js"), "utf8");
  const local = new Map(), records = new Map();
  function request(result) {
    const req = {result};
    queueMicrotask(() => req.onsuccess());
    return req;
  }
  const db = {transaction: () => ({objectStore: () => ({
    put: (raw, key) => records.set(key, raw), get: key => request(records.get(key))
  })})};
  function boot() {
    const ctx = { indexedDB: {open: () => request(db)},
      localStorage: {getItem: key => local.get(key), setItem: (key, raw) => local.set(key, raw)} };
    vm.runInNewContext(code, ctx);
    return ctx.IdleProgress;
  }
  const p = boot();
  assert.equal(await p.load(), undefined);
  const g = game();
  g.inv.gold = 71;
  p.save(g, assert.fail);
  const copy = new Map(local);
  local.clear();
  assert.equal((await boot().load()).inv.gold, 71);
  records.clear();
  copy.forEach((v,k) => local.set(k,v));
  assert.equal((await boot().load()).inv.gold, 71);
  local.set("narutibia.idle.v1", "{");
  await assert.rejects(boot().load(), /preservado/);
  assert.equal(local.get("narutibia.idle.v1"), "{");
});
