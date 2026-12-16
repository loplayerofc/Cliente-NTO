// Sessões reproduzíveis do motor real, com spawns/colisões WONSR (não um mapa sintético).
// node web/tools/sim-balance.js [--quick] [--json]
// Perfis superiores representam o começo do rank, sem simular compra de pontos/gear.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../idle"),j=n=>require(path.join(root,"js",n));
const MC=j("map-core"),WC=j("world-core"),G=j("game-core"),S=j("shinobi-system"),W=j("wonsr"),BC=j("boss-core"),Offline=j("offline");
const regions={};
for(let z=4;z<=8;z++){
 const id="z"+z,dir=path.join(root,"data/world"),r=MC.parseRegion(fs.readFileSync(path.join(dir,id+".bin")));
 r.objects=MC.parseObjects(fs.readFileSync(path.join(dir,id+".objects.bin")),r);regions[id]=r;
}
// Same additive extension and historical spawn order as app.js.
const west=require(path.join(root,"data/world/west-z8.json")),zlib=require("node:zlib");
const patch=MC.parseRegion(zlib.gunzipSync(Buffer.from(west.groundGzip,"base64")));
patch.objects=MC.parseObjects(zlib.gunzipSync(Buffer.from(west.objectsGzip,"base64")),patch);
regions.z8=MC.mergeWest(regions.z8,patch);
const baseSpawns=require(path.join(root,"data/world/spawns.json")),spawns=baseSpawns.concat(west.spawns);
const baseTransitions=require(path.join(root,"data/world/transitions.json"));
const transitions={...baseTransitions,transitions:baseTransitions.transitions.concat(west.stairs),portals:baseTransitions.portals.concat(west.portals)};
const table=require(path.join(root,"data/drop-table.json"));
const profiles=[{rank:"aluno",level:8,etapas:0},{rank:"genin",level:15,etapas:15},
 {rank:"chunin",level:25,etapas:30},{rank:"jounin",level:35,etapas:45}];
const pairs=[["fogo","raio"],["agua","terra"]];
const targets=[["mouse","z8"],["wolf","z7"],["boxer","z6"],["samurai","z5"],
 ["wonsr:Master Shinobi","z5"],["wonsr:Frost Dragon","z4"]];
function fixture(profile=profiles[0],pair=pairs[0],seed=19){
 const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
 const tree=S.createTree(pair);
 for(let i=0;i<profile.etapas;i++)S.addStep(tree);
 for(let i=0;i<Math.floor(profile.etapas/5);i++)S.addSaga(tree);
 for(let i=0;i<Math.floor(profile.etapas/15);i++)S.addRank(tree);
 const g=G.createGame({character:{rank:profile.rank,level:profile.level,name:"Sim",addons:[],tree},
   region:regions.z7,spawn:{x:2051,y:2038,safeRadius:28},table,rng});
 WC.connectKonoha(g.world,regions);WC.attachTransitions(g.world,transitions);
 W.attach(g,spawns);g.run.sagaIndex=Math.floor(profile.etapas/5);
 return g;
}
function check(g){
 const w=g.world;
 assert.ok(Number.isFinite(g.hp)&&g.hp>0&&g.hp<=g.hpMax);
 assert.ok(Number.isSafeInteger(g.inv.gold)&&g.inv.gold>=0);
 assert.ok(MC.isWalkable(w.region,w.player.x,w.player.y));
 assert.ok(w.monsters.length<=WC.TUNE.MAX_MONSTERS);
 assert.ok(w.monsters.every(m=>m.hp>0&&m.hp<=m.hpMax&&MC.isWalkable(w.region,m.x,m.y)));
 assert.equal(new Set([w.player,...w.monsters].map(m=>m.x+","+m.y)).size,w.monsters.length+1);
 assert.ok(g.inv.slots.every(s=>!s||(Number.isSafeInteger(s.count)&&s.count>0&&s.count<=100)));
}
function session({profile=profiles[0],pair=pairs[0],seed=19,minutes=30,target=null,auto=true,startWest=false}={}){
 const g=fixture(profile,pair,seed);
 if(target){
  g.resource={id:target[0],floor:target[1]};
  assert.ok(startWest?g.wonsr.huntWest(target[0]):g.wonsr.hunt(...target),"destino indisponível: "+target.join("/"));
 }
 G.setHunt(g,true);G.setElementalAuto(g,auto);
 const rankAt={},levelsAt={},byFloor={},bySpecies={};
 let drops=0,rest=0,casts=0,other=0,matched=0,minHp=1,lastKill=0,maxGap=0,full=0,westTicks=0,westKills=0;
 for(let i=0;i<Math.round(minutes*300);i++){
  const events=G.tick(g,200);
  for(const e of events){
   if(e.type==="rank")rankAt[e.rank]=Math.round(g.now/1000);
   if(e.type==="level"&&[15,25,35,50].includes(e.level))levelsAt[e.level]=Math.round(g.now/1000);
   if(e.type==="drop")drops++;
   if(e.type==="jutsu")casts++;
   if(e.type==="aviso"&&/Mochila cheia/.test(e.text))full++;
   if(e.type==="morte_monstro"){
     if(e.origin>=baseSpawns.length)westKills++;
     byFloor[g.world.floorId]=(byFloor[g.world.floorId]||0)+1;
     bySpecies[e.monster]=(bySpecies[e.monster]||0)+1;
     if(target){if(e.monster===target[0]&&g.world.floorId===target[1])matched++;else other++;}
     maxGap=Math.max(maxGap,g.now-lastKill);lastKill=g.now;
   }
  }
  if(G.recovering?G.recovering(g):g.recoveryUntil>g.now)rest+=200;
  if(g.world.floorId==="z8"&&g.world.player.x<1650)westTicks++;
  minHp=Math.min(minHp,g.hp/g.hpMax);
  check(g);
 }
 maxGap=Math.max(maxGap,g.now-lastKill);
 return {rank:profile.rank,levelStart:profile.level,pair:pair.join("+"),seed,minutes,target:target?.join("/")||"missões",
   kills:g.kills,matched,other,westKills,westPct:Math.round(westTicks/(minutes*300)*100),deaths:g.deaths,restSec:rest/1000,level:g.character.level,xp:g.character.xp,
   endRank:g.character.rank,etapas:g.character.tree.counters.etapas-profile.etapas,gold:g.inv.gold,drops,full,
   filled:g.inv.slots.filter(Boolean).length,casts,minHpPct:Math.round(minHp*100),maxGapSec:Math.round(maxGap/1000),rankAt,levelsAt,byFloor,bySpecies};
}
function bossTrial(id,pair,auto){
 const d=BC.defs[id],g=fixture({rank:"aluno",level:d.level,etapas:0},pair,19);
 assert.equal(G.startBoss(g,id)[0].type,"boss_start");
 G.setHunt(g,auto);G.setElementalAuto(g,auto);
 let warns=0,hits=0,damage=0,result=null;
 while(BC.active(g)&&g.now<120000){
  for(const e of G.tick(g,200)){
   if(e.type==="boss_warning")warns++;
   if(e.type==="boss_strike"&&e.hit)hits++;
   if(e.type==="dano")damage+=e.dmg;
   if(e.type==="boss_end")result=e;
  }
  check(g);
 }
 assert.ok(result,id+" não terminou");
 if(auto){assert.equal(result.outcome,"win");assert.equal(hits,0);}
 assert.equal(g.world.floorId,"z7");
 assert.equal(g.inv.gold,result.outcome==="win"?d.reward:0);
 return {id,pair:pair.join("+"),auto,outcome:result.outcome,seconds:g.now/1000,warns,hits,damage,gold:g.inv.gold};
}
async function main(){
 const quick=process.argv.includes("--quick"),minutes=quick?10:30,rows=[];
 for(const seed of quick?[19]:[19,43])for(const pair of pairs){
  rows.push(session({seed,pair,minutes:quick?20:120}));
  for(const [i,ti] of [[0,0],[0,2],[0,5],[1,1],[1,2],[2,3],[2,4],[3,0],[3,4],[3,5]])
   rows.push(session({profile:profiles[i],pair,seed,minutes,target:targets[ti]}));
 }
 const bossTrials=BC.ids.flatMap(id=>pairs.flatMap(pair=>[true,false].map(auto=>bossTrial(id,pair,auto))));
 // Em uma sessão de 2h, a recuperação offline precisa produzir os mesmos resultados
 // do mesmo motor no laço normal, com a mesma semente e estado inicial.
 const g=fixture(),reference=rows.find(r=>r.seed===19&&r.pair==="fogo+raio"&&r.target==="missões");
 G.setHunt(g,true);G.setElementalAuto(g,true);
 const summary=await Offline.recover(g,reference.minutes*60000,G.tick);
 check(g);
 assert.deepEqual([summary.kills,summary.deaths,summary.etapas,summary.gold,summary.items],
  [reference.kills,reference.deaths,reference.etapas,reference.gold,reference.drops]);
 assert.equal(g.character.level,reference.level);assert.equal(g.character.rank,reference.endRank);
 if(!quick){
  assert.ok(rows.filter(r=>r.target==="missões").every(r=>r.endRank==="jounin"));
  assert.ok(rows.filter(r=>r.target==="missões").every(r=>r.maxGapSec<=45),"caça de missão não deve ficar presa em rota por mais de 45s");
  assert.ok(rows.filter(r=>r.target!=="missões").every(r=>r.matched>0&&r.etapas===0));
  for(const seed of [19,43])for(const pair of pairs){
   const p=rows.filter(r=>r.seed===seed&&r.pair===pair.join("+")&&r.rank==="jounin");
   assert.ok(p.find(r=>r.target==="wonsr:Master Shinobi/z5").gold>p.find(r=>r.target==="mouse/z8").gold*2);
  }
 }
 const report={sessions:rows,bossTrials,offline:{...summary,level:g.character.level,rank:g.character.rank,matchedOnline:true}};
 if(process.argv.includes("--json"))console.log(JSON.stringify(report,null,2));
 else {
  for(const {bySpecies,byFloor,...r} of rows)console.log(JSON.stringify(r));
  console.log(JSON.stringify({bossTrials,offline:report.offline}));
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={fixture,session,check,profiles,pairs,targets};
