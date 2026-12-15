const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Gear=require("../idle/js/gear"),IC=require("../idle/js/inventory-core"),Offline=require("../idle/js/offline");
const CC=require("../idle/js/combat-core"),GC=require("../idle/js/game-core"),S=require("../idle/js/shinobi-system"),MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core"),W=require("../idle/js/wonsr"),P=require("../idle/js/progress"),SR=require("../idle/js/sprite-renderer");
const table=require("../idle/data/drop-table.json"),rows=require("../idle/data/world/spawns.json");
const regions={};
for(let z=4;z<=8;z++)regions["z"+z]=MC.parseRegion(fs.readFileSync(path.join(__dirname,"../idle/data/world/z"+z+".bin")));
function game(save){
  let seed=17;
  let g=GC.createGame({character:save?save.character:{name:"Teste",rank:"aluno",level:8,tree:S.createTree(["fogo","raio"]),addons:[]},region:regions.z7,spawn:{x:2051,y:2038,safeRadius:28},table,inv:save&&save.inv,rng:()=> (seed=seed*16807%2147483647)/2147483647});
  WC.connectKonoha(g.world,regions);W.attach(g,rows);if(save)P.restore(g,save,MC,WC);return g;
}
test("equipar, trocar, vender, comprar, usar e restaurar equipamento",()=>{
 const g=game(), atk=g.atk;
 IC.addItem(g.inv,12295,2,"comum");
 IC.addItem(g.inv,2383,1,"raro");
 assert.ok(Gear.equip(g,0));GC.refreshStats(g);assert.ok(g.atk>atk);
 assert.ok(Gear.equip(g,1));assert.equal(g.inv.gear.arma.sid,2383);assert.equal(g.inv.slots[0].count,2);
 const restored=game(P.decode(P.snapshot(g)));
 assert.equal(restored.inv.gear.arma.sid,2383);
 assert.ok(Gear.unequip(restored,"arma"));
 assert.ok(Gear.sell(restored,0)>0);
 restored.inv.gold=20;assert.ok(Gear.buyPotion(restored));assert.equal(restored.inv.gold,0);
 restored.hp=1;const potion=restored.inv.slots.findIndex(s=>s&&s.sid===10541);
 assert.ok(Gear.use(restored,potion));assert.ok(restored.hp>1);
});
test("mochila cheia não perde equipamento",()=>{
 const g=game();g.inv=IC.createInventory(1);
 IC.addItem(g.inv,12295,1,"comum");assert.ok(Gear.equip(g,0));
 IC.addItem(g.inv,2383,2,"raro");let before=JSON.stringify(g.inv);
 assert.equal(Gear.equip(g,0),false);assert.equal(JSON.stringify(g.inv),before);
 assert.equal(Gear.unequip(g,"arma"),false);
});
test("caça de recurso mantém objetivo de missão e gera XP e ouro",()=>{
 const g=game();g.resource={id:"mouse",floor:"z8"};g.hunt=true;
 for(let i=0;i<1200;i++)GC.tick(g,200);
 assert.ok(g.kills>0);assert.ok(g.inv.gold>0);
 assert.equal(g.character.tree.counters.etapas,0);assert.ok(g.character.xp>0||g.character.level>8);
 const restored=game(P.decode(P.snapshot(g)));
 assert.deepEqual(restored.resource,g.resource);assert.equal(restored.character.level,g.character.level);
});
test("offline limitado, recupera com motor real, sem recompensa se pausado",async()=>{
 assert.equal(Offline.duration(0,20000,false),0);
 assert.equal(Offline.duration(0,10,true),0);
 assert.equal(Offline.duration(0,999999999,true),Offline.MAX_MS);
 const g=game();g.hunt=true;
 const summary=await Offline.recover(g,120000,GC.tick);
 assert.equal(summary.elapsed,120000);assert.ok(summary.kills>0);
 assert.equal(summary.gold,g.inv.gold);
 g.hunt=false;const paused=await Offline.recover(g,60000,GC.tick);assert.equal(paused.kills,0);
});
test("padrões do chão fixos no mundo e sprites multi-tile ancorados no canto inferior direito",()=>{
 const previous=global.Image;
 global.Image=class{constructor(){this.complete=true;this.naturalWidth=32;this.naturalHeight=32;}};
 try {
 const r=SR.create({manifest:{tiles:{1:{patternX:2,patternY:3,sprites:[1,2,3,4,5,6]}},objects:{1:{width:2,height:2,layers:1,sprites:[1,2,3,4]}}}});
 assert.equal(r.groundIndex(r.definitionFor(1),2051,2038),3);
 const calls=[],ctx={drawImage:(img,...args)=>calls.push([img.src,...args.slice(4,6)])};
 r.drawObject(ctx,{clientId:1},96,128,32);
 assert.deepEqual(calls.map(a=>a.slice(1)),[[96,128],[64,128],[96,96],[64,96]]);
 assert.ok(calls[0][0].endsWith("sprite_1.png"));
 } finally {global.Image=previous;}
});
