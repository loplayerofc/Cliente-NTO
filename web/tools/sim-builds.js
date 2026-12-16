// Reproduz combinações de afinidade, gasto real de pontos e compra/equipamento.
// Os orçamentos dos perfis são controlados; a carreira começa sem ouro.
"use strict";
const assert=require("node:assert/strict");
const {fixture,check}=require("./sim-balance");
const S=require("../idle/js/shinobi-system"),G=require("../idle/js/game-core"),
 Gear=require("../idle/js/gear"),IC=require("../idle/js/inventory-core"),
 CC=require("../idle/js/combat-core"),WC=require("../idle/js/world-core"),
 MC=require("../idle/js/map-core"),BC=require("../idle/js/boss-core"),Offline=require("../idle/js/offline");
const pairs=S.fusionList().map(f=>[f.a,f.b]);
const profile={rank:"chunin",level:25,etapas:30};
const target=["wonsr:Master Shinobi","z5"];
const stock=[[12295,2485,2480],[7900,2486,11198]];
function train(g){
 const t=g.character.tree;
 const ordered=t.elements.concat(S.ELEMENTS.filter(e=>!t.elements.includes(e)));
 // Primeiro especialização em afinidades, depois fusão/maestria adicional,
 // por último layout. Não cria pontos nem desbloqueia nós diretamente.
 const todo=[];
 for(const e of ordered)for(let l=1;l<=S.MASTERY_MAX;l++)todo.push(S.masteryId(e,l));
 const fusions=S.NODES.filter(n=>n.kind==="fusao").sort((a,b)=>
   b.pair.filter(e=>t.elements.includes(e)).length-a.pair.filter(e=>t.elements.includes(e)).length);
 todo.splice(t.elements.length*S.MASTERY_MAX,0,"f:"+S.fusionId(...t.elements));
 todo.push(...fusions.map(n=>n.id),...S.NODES.filter(n=>["braco","anel"].includes(n.kind)).map(n=>n.id));
 for(const id of todo)if(S.canBuy(t,id).ok)S.buyNode(t,id);
 for(const n of fusions)if(t.unlocked[n.id]&&t.equipped[n.type].length<S.EQUIP_SLOTS[n.type])S.equip(t,n.id);
 assert.ok(S.available(t)>=0);
 assert.equal(t.spent,S.NODES.filter(n=>t.unlocked[n.id]&&!(n.kind==="maestria"&&n.level===1&&t.elements.includes(n.element))).reduce((sum,n)=>sum+n.cost,0));
 G.refreshStats(g);
}
function buy(g,sid){
 const offer=Gear.shopOffers(g).find(o=>o.sid===sid);
 if(!offer?.ok)return 0;
 const d=Gear.describe(g.table,offer);
 if(g.inv.gear[d.slot]?.sid===sid&&g.inv.gear[d.slot]?.rarity===offer.rarity)return 0;
 const oldGold=g.inv.gold;
 assert.ok(Gear.buyGear(g,sid));
 const index=g.inv.slots.findIndex(s=>s?.sid===sid&&s.rarity===offer.rarity);
 assert.ok(index>=0&&Gear.equip(g,index));
 assert.equal(g.inv.gold,oldGold-offer.price);
 G.refreshStats(g);
 return offer.price;
}
function buySet(g,index){return stock[index].reduce((sum,id)=>sum+buy(g,id),0);}
function gearOwned(g){
 return Gear.slots.map(k=>g.inv.gear[k]?.sid||null);
}
function prep(pair,mode,seed=19){
 const g=fixture(profile,pair,seed);
 g.inv.gold=500;
 let spent=0;
 if(mode!=="base")train(g);
 if(mode==="starter")spent=buySet(g,0);
 if(mode==="advanced")spent=buySet(g,1);
 if(mode==="top"){
  // Stress de itens que o jogador já possui, NÃO uma compra ou drop garantido.
  for(const sid of [10493,11073,11199]){
   IC.addItem(g.inv,sid,1,"lendario");
   assert.ok(Gear.equip(g,g.inv.slots.findIndex(s=>s?.sid===sid)));
  }
 }
 G.refreshStats(g);g.hp=g.hpMax;
 return {g,spent};
}
function run(g,ms,hook){
 const before={gold:g.inv.gold,kills:g.kills,etapas:g.character.tree.counters.etapas};
 let casts=0,fusions=0,rest=0,min=1,spent=0,earliestAdvance=null,earliestFullSet=null;
 for(let i=0;i<ms/200;i++){
  const ev=G.tick(g,200);
  for(const e of ev){if(e.type==="jutsu")casts++;if(e.type==="habilidade")fusions++;}
  if(G.recovering(g))rest+=200;
  min=Math.min(min,g.hp/g.hpMax);
  if(hook){
   const x=hook(g,i,ev)||0;spent+=x;
   if(x&&gearOwned(g).every(Boolean)&&earliestFullSet===null)earliestFullSet=g.now/1000;
   if(x&&gearOwned(g).every(sid=>stock[1].includes(sid))&&earliestAdvance===null)earliestAdvance=g.now/1000;
  }
  check(g);
 }
 return {kills:g.kills-before.kills,earned:g.inv.gold-before.gold+spent,gold:g.inv.gold,spent,
  deaths:g.deaths,restSec:rest/1000,minHpPct:Math.round(min*100),casts,fusions,etapas:g.character.tree.counters.etapas-before.etapas,
  level:g.character.level,rank:g.character.rank,pointsSpent:g.character.tree.spent,pointsFree:S.available(g.character.tree),
  gear:gearOwned(g),atk:Math.round(g.atk*100)/100,hpMax:g.hpMax,defense:g.defense,earliestFullSet,earliestAdvance};
}
function compare(pair,mode,minutes){
 const {g,spent}=prep(pair,mode);
 const start={atk:g.atk,hpMax:g.hpMax,defense:g.defense,spent};
 assert.ok(g.wonsr.hunt(...target));g.resource={id:target[0],floor:target[1]};
 G.setHunt(g,true);G.setElementalAuto(g,true);
 return {pair:pair.join("+"),mode,start,...run(g,minutes*60000)};
}
function career(pair,minutes){
 const g=fixture(undefined,pair,19);
 G.setHunt(g,true);G.setElementalAuto(g,true);
 const purchases=new Set();
 const result=run(g,minutes*60000,(g,i,ev)=>{
  if(ev.some(e=>e.type==="etapa"))train(g);
  if(i%300!==0||G.recovering(g))return 0;
  const advanced=g.character.tree.counters.etapas>=6;
  const want=advanced?stock[1]:stock[0];
  const next=want.find(sid=>!purchases.has(sid));
  if(!next)return 0;
  // Mesmo catálogo e preços da UI; intervenção explícita de viagem/compra.
  const price=Gear.shopOffers(g).find(o=>o.sid===next)?.price;
  if(g.inv.gold<price)return 0;
  const w=g.world;
  if(w.floorId!=="z7"&&!WC.changeFloor(w,"z7"))return 0;
  w.player={...w.spawn};w.comp=MC.componentAt(w.region,w.player.x,w.player.y);
  const paid=buy(g,next);if(paid)purchases.add(next);
  return paid;
 });
 return {pair:pair.join("+"),...result};
}
function boss(pair,id,mode="trained"){
 const g=mode==="access"?fixture({rank:"aluno",level:BC.defs[id].level,etapas:0},pair,19):prep(pair,"advanced").g;
 G.refreshStats(g);g.hp=g.hpMax;
 const gold=g.inv.gold;
 assert.equal(G.startBoss(g,id)[0].type,"boss_start");
 G.setHunt(g,true);G.setElementalAuto(g,true);
 let result=null,warnings=0,hits=0;
 while(BC.active(g)&&g.now<120000){
  for(const e of G.tick(g,200)){
   if(e.type==="boss_warning")warnings++;
   if(e.type==="boss_strike"&&e.hit)hits++;
   if(e.type==="boss_end")result=e;
  }
  check(g);
 }
 assert.ok(result);
 return {pair:pair.join("+"),id,mode,warnings,hits,outcome:result.outcome,seconds:g.now/1000,gold:g.inv.gold-gold};
}
async function main(){
 const quick=process.argv.includes("--quick"),chosen=quick?pairs.slice(0,2):pairs;
 const minutes=quick?3:8,careerMin=quick?5:25;
 const comparisons=chosen.flatMap(pair=>["base","trained","starter","advanced","top"].map(mode=>compare(pair,mode,minutes)));
 const careers=chosen.map(pair=>career(pair,careerMin));
 const bosses=chosen.flatMap(pair=>BC.ids.flatMap(id=>["access","trained"].map(mode=>boss(pair,id,mode))));
 const setup=()=>{
  const {g}=prep(chosen[0],"advanced");
  assert.ok(g.wonsr.hunt(...target));g.resource={id:target[0],floor:target[1]};
  G.setHunt(g,true);G.setElementalAuto(g,true);return g;
 };
 const normal=setup(),offline=setup(),duration=quick?120000:1800000;
 const ref=run(normal,duration),summary=await Offline.recover(offline,duration,G.tick);
 assert.deepEqual([summary.kills,summary.deaths,summary.gold,summary.etapas],[ref.kills,ref.deaths,ref.earned,ref.etapas]);
 check(offline);
 assert.equal(offline.character.level,normal.character.level);
 for(const r of comparisons)assert.ok(r.kills>0&&r.pointsFree>=0);
 for(const r of bosses){assert.equal(r.outcome,"win");assert.equal(r.hits,0);}
 for(const pair of chosen){
  const rows=comparisons.filter(r=>r.pair===pair.join("+")),by=Object.fromEntries(rows.map(r=>[r.mode,r]));
  assert.ok(by.trained.kills>=by.base.kills&&by.trained.fusions>0);
  assert.ok(by.advanced.start.atk>by.starter.start.atk&&by.advanced.start.hpMax>by.starter.start.hpMax&&by.advanced.start.defense>by.starter.start.defense);
  assert.ok(by.top.start.atk<100&&by.top.start.hpMax<450&&by.top.start.defense<=40&&by.top.start.atk>by.advanced.start.atk);
 }
 if(!quick)for(const r of careers){
  assert.ok(r.earliestAdvance<=600&&r.gear.every(sid=>stock[1].includes(sid)));
  assert.ok(r.fusions>0&&r.pointsSpent>0&&r.deaths===0&&r.rank==="jounin");
 }
 console.log(JSON.stringify({minutes,careerMin,comparisons,careers,bosses,offline:{...summary,matchedOnline:true}},null,2));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={train,prep,compare,career,boss};
