const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core"),GC=require("../idle/js/game-core"),W=require("../idle/js/wonsr"),P=require("../idle/js/progress"),S=require("../idle/js/shinobi-system"),CC=require("../idle/js/combat-core");
const root=path.join(__dirname,"../idle/data/world"),data=require("../idle/data/world/west-z8.json"),base=require("../idle/data/world/transitions.json"),rows=require("../idle/data/world/spawns.json"),table=require("../idle/data/drop-table.json");
const regions={};
for(let z=4;z<=8;z++){const p=root+"/z"+z,r=MC.parseRegion(fs.readFileSync(p+".bin"));r.objects=MC.parseObjects(fs.readFileSync(p+".objects.bin"),r);regions["z"+z]=r;}
const merged=MC.decodeWest(data).then(p=>MC.mergeWest(regions.z8,p));
test("Z8 oeste preserva todos os tiles e objetos do recorte antigo",async()=>{
 const old=regions.z8,r=await merged;
 assert.deepEqual([r.x0,r.y0,r.w,r.h],[1550,1638,901,801]);assert.equal(r.objects.count,old.objects.count+7629);
 for(let y=0;y<old.h;y++){
  let a=y*r.w+100,b=y*old.w;
  assert.deepEqual(r.cid.subarray(a,a+old.w),old.cid.subarray(b,b+old.w));
  assert.deepEqual(r.flags.subarray(a,a+old.w),old.flags.subarray(b,b+old.w));
  for(let x=0;x<old.w;x++)assert.equal(r.objects.byTile[a+x],old.objects.byTile[b+x]);
 }
 await assert.rejects(MC.decodeWest({...data,groundGzip:"bad"}));
});
async function game(saved){
 const r={...regions,z8:await merged},g=GC.createGame({character:saved?.character||{name:"Ninja Oeste",rank:"aluno",level:28,tree:S.createTree(["fogo","raio"]),addons:[]},inv:saved?.inv,region:r.z7,spawn:{x:2051,y:2038,safeRadius:28},table,rng:()=>.2});
 WC.connectKonoha(g.world,r);
 WC.attachTransitions(g.world,{...base,transitions:base.transitions.concat(data.stairs),portals:base.portals.concat(data.portals)});
 W.attach(g,rows.concat(data.spawns));
 if(saved)P.restore(g,saved,MC,WC);
 return g;
}
test("portal oeste usa destino original, save v1, retorno e 41 spawns históricos",async()=>{
 const g=await game(),w=g.world;assert.equal(Object.values(w.transitions).reduce((n,m)=>n+m.size,0),723);
 assert.ok(WC.changeFloor(w,"z8"));
 const src=data.portals.find(r=>r[1]===2012),back=data.portals.find(r=>r[1]===1570);
 function enter(row){
  const [z,x,y,tz,tx,ty]=row,step=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>MC.isWalkable(w.region,x-dx,y-dy)&&!WC.occupied(w,x-dx,y-dy)&&!WC.transitionAt(w,x-dx,y-dy));
  assert.ok(step);w.player={x:x-step[0],y:y-step[1]};g.now=g.nextMoveAt;
  assert.equal(GC.move(g,...step).at(-1).kind,"portal");assert.deepEqual(w.player,{x:tx,y:ty});
 }
 g.inv.gold=200;enter(src);
 const restored=await game(P.decode(P.snapshot(g)));
 assert.deepEqual(restored.world.player,{x:1566,y:2065});assert.equal(restored.inv.gold,200);
 enter(back);
 const newPoints=g.wonsr.points.filter(p=>p.key>=rows.length);
 assert.ok(newPoints.length>0&&newPoints.length<=41);
 for(const p of newPoints){
  assert.ok(p.x>=1550&&p.x<1650&&MC.isWalkable(w.region,p.x,p.y));assert.ok(CC.WONS_R[p.name]);
  assert.equal(p.name,data.spawns[p.key-rows.length][1]);
 }
 assert.equal(CC.monsterDef("wonsr:Mutation Creature").level,28);
 assert.equal(g.wonsr.points.filter(p=>p.key<rows.length).length,2200);
 console.log("Spawns oeste válidos:",newPoints.length);
});

test("viagem explícita ao oeste escolhe spawn histórico sem mudar recurso persistido",async()=>{
 const g=await game(),w=g.world;
 for(const name of ["Dark Snake","Mutation Creature","Vampire Mutated"]){
  const id="wonsr:"+name;
  assert.ok(g.wonsr.huntWest(id),name);
  assert.equal(w.floorId,"z8");assert.ok(w.player.x>=1550&&w.player.x<1650);
  const m=w.monsters.find(m=>m.id===id&&m.origin>=rows.length);
  assert.ok(m,name);
  g.resource={id,floor:"z8"};
  const restored=await game(P.decode(P.snapshot(g)));
  assert.deepEqual(restored.resource,g.resource);
  assert.deepEqual(restored.world.player,w.player);
 }
 assert.equal(g.wonsr.huntWest("mouse"),false);
});
