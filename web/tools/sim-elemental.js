// Prévia reproduzível de balanceamento elemental com o recorte WONSR real.
// node web/tools/sim-elemental.js [minutos] (seed 19, caça de Mouse Z8, rank aluno)
"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../idle"),j=n=>require(path.join(root,"js",n));
const MC=j("map-core"),WC=j("world-core"),G=j("game-core"),S=j("shinobi-system"),W=j("wonsr");
const minutes=Number(process.argv[2]||10);
if(!Number.isFinite(minutes)||minutes<=0||minutes>120)throw Error("minutos deve estar entre 0 e 120");
const regions={};
for(let z=4;z<=8;z++){
 const id="z"+z,dir=path.join(root,"data/world"),r=MC.parseRegion(fs.readFileSync(path.join(dir,id+".bin")));
 r.objects=MC.parseObjects(new Uint8Array(fs.readFileSync(path.join(dir,id+".objects.bin"))),r);regions[id]=r;
}
const spawns=require(path.join(root,"data/world/spawns.json")),table=require(path.join(root,"data/drop-table.json"));
function sample(pair,on){
 let seed=19;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
 const g=G.createGame({character:{rank:"aluno",name:"Sim",addons:[],tree:S.createTree(pair)},region:regions.z7,
  spawn:{x:2051,y:2038,safeRadius:28},table,rng});
 WC.connectKonoha(g.world,regions);W.attach(g,spawns);
 g.resource={id:"mouse",floor:"z8"};
 if(!g.wonsr.hunt("mouse","z8"))throw Error("Área de caça indisponível");
 G.setHunt(g,true);G.setElementalAuto(g,on);
 let casts=0,minHp=1;
 for(let i=0;i<Math.round(minutes*300);i++){
  const es=G.tick(g,200);casts+=es.filter(e=>e.type==="jutsu").length;minHp=Math.min(minHp,g.hp/g.hpMax);
  if(g.hp<0||g.hp>g.hpMax||g.inv.gold<0||g.world.monsters.some(m=>m.hp<=0||m.hp>m.hpMax))throw Error("Invariante violada");
 }
 return {pair:pair.join("+"),auto:on,kills:g.kills,deaths:g.deaths,gold:g.inv.gold,casts,minHp:Math.round(minHp*100)};
}
for(const pair of [["fogo","raio"],["agua","terra"],["vento","fogo"]])for(const on of [false,true])console.log(JSON.stringify(sample(pair,on)));
