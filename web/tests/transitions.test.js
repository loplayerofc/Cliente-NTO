const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const MC = require("../idle/js/map-core");
const WC = require("../idle/js/world-core");
const GC = require("../idle/js/game-core");
const W = require("../idle/js/wonsr");
const P = require("../idle/js/progress");
const S = require("../idle/js/shinobi-system");
const dataset = require("../idle/data/world/transitions.json");
const spawns = require("../idle/data/world/spawns.json");
const table = require("../idle/data/drop-table.json");
const regions = {};
for (let z = 4; z <= 8; z++) {
  const prefix = path.join(__dirname, "../idle/data/world/z" + z);
  const region = MC.parseRegion(fs.readFileSync(prefix + ".bin"));
  region.objects = MC.parseObjects(fs.readFileSync(prefix + ".objects.bin"), region);
  regions["z" + z] = region;
}
function game(saved) {
  const g = GC.createGame({
    character: saved?.character || {name:"Teste",rank:"aluno",level:8,tree:S.createTree(["fogo","raio"]),addons:[]},
    inv:saved?.inv, region:regions.z7, spawn:{x:2051,y:2038,safeRadius:28}, table, rng:()=>0.2
  });
  WC.connectKonoha(g.world, regions);
  WC.attachTransitions(g.world, dataset);
  W.attach(g, spawns);
  if (saved) P.restore(g, saved, MC, WC);
  return g;
}
function stage(g, direction) {
  const w = g.world;
  for (const [key, edge] of w.transitions.z7) {
    if (edge.up !== direction) continue;
    const [x,y] = key.split(",").map(Number);
    if (WC.occupied(w,x,y)) continue;
    const dest = w.floors[edge.floor];
    if (dest.npcs.concat(dest.monsters).some(e=>e.x===edge.x && e.y===edge.y)) continue;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const px=x-dx,py=y-dy;
      if (!MC.canStep(w.region,px,py,x,y) || WC.occupied(w,px,py)) continue;
      w.player={x:px,y:py};
      w.comp=MC.componentAt(w.region,px,py);
      return {x,y,dx,dy,edge};
    }
  }
  throw Error("sem passagem acessível");
}

test("todas as 696 passagens têm origem e destino caminháveis nas camadas reais", () => {
  const w=game().world;
  assert.equal(dataset.transitions.length,696);
  assert.equal(Object.values(w.transitions).reduce((n,index)=>n+index.size,0),696);
  for (const [z,x,y,tz,tx,ty] of dataset.transitions) {
    assert.equal(Math.abs(z-tz),1);
    assert.ok(MC.isWalkable(regions["z"+z],x,y));
    assert.ok(MC.isWalkable(regions["z"+tz],tx,ty));
    assert.deepEqual(w.transitions["z"+z].get(x+","+y),{from:"z"+z,floor:"z"+tz,x:tx,y:ty,up:tz<z});
  }
});

for (const up of [true,false]) test("passo manual "+(up?"sobe":"desce")+" no destino exato e restaura save", () => {
  const g=game(),w=g.world;
  const {x,y,dx,dy,edge}=stage(g,up);
  // Jogador estacionado não bloqueia sua própria chegada.
  w.floors[edge.floor].player={x:edge.x,y:edge.y};
  g.hunt=true;g.inv.gold=123;
  const events=GC.move(g,dx,dy);
  assert.deepEqual(events.map(e=>e.type),["caca","andar"]);
  assert.equal(g.hunt,false);
  assert.equal(w.floorId,edge.floor);
  assert.deepEqual(w.player,{x:edge.x,y:edge.y});
  assert.deepEqual(w.floors.z7.player,{x,y});
  assert.equal(w.comp,MC.componentAt(w.region,edge.x,edge.y));
  assert.equal(GC.move(g,dx,dy).length,0,"respeita o tempo entre passos");
  const restored=game(P.decode(P.snapshot(g)));
  assert.equal(restored.world.floorId,edge.floor);
  assert.deepEqual(restored.world.player,w.player);
  assert.deepEqual(restored.world.floors.z7.player,{x,y});
  assert.equal(restored.inv.gold,123);
  assert.equal(restored.hunt,false);
});

test("destino ocupado não teletransporta, remove entidades ou altera save", () => {
  const g=game(),w=g.world;
  const {x,y,dx,dy,edge}=stage(g,true);
  const target=w.floors[edge.floor];
  const parked={...target.player};
  const npc={id:"teste",name:"NPC",x:edge.x,y:edge.y};
  target.npcs.push(npc);
  const events=GC.move(g,dx,dy);
  assert.equal(events.at(-1).type,"aviso");
  assert.equal(w.floorId,"z7");
  assert.deepEqual(w.player,{x,y});
  assert.deepEqual(target.player,parked);
  assert.ok(target.npcs.includes(npc));
});

test("dados inválidos, pisos ausentes, destinos fora do mapa e duplicatas são rejeitados", () => {
  const w=game().world, row=dataset.transitions.find(v=>v[0]===7);
  const count=WC.attachTransitions(w,{version:1,transitions:[
    row,row,[7,row[1],row[2],9,row[4],row[5]],[7,row[1],row[2],6,-1,-1],
    [7,row[1],row[2],7,row[4],row[5]],["7",...row.slice(1)],null
  ]});
  assert.equal(count,1);
  assert.equal(w.transitions.z7.size,1);
  assert.equal(WC.attachTransitions(w,{version:2,transitions:[row]}),0);
  assert.equal(Object.keys(w.transitions).length,0);
});
