"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../idle/js/game-core"),CC=require("../idle/js/combat-core"),IE=require("../idle/js/idle-engine"),
 MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core"),P=require("../idle/js/progress"),
 IC=require("../idle/js/inventory-core"),DC=require("../idle/js/drop-core"),Gear=require("../idle/js/gear"),Offline=require("../idle/js/offline");
const {fixture,session,profiles,pairs,targets}=require("../tools/sim-balance");
const rows=require("../idle/data/world/spawns.json");
test("cada nome de monstro nos spawns reais tem perfil próprio web ou ficha de missão, sem inventar spawns",()=>{
 const names=new Set(rows.filter(r=>r[0]==="monster").map(r=>r[1]));
 assert.equal(names.size,78);assert.equal(Object.keys(CC.WONS_R).length,72);
 for(const name of names){
  const id=Object.keys(CC.MONSTERS).find(k=>CC.MONSTERS[k].name===name)||"wonsr:"+name;
  const d=CC.monsterDef(id);
  assert.equal(d.name,name);assert.ok(d.level>=8&&d.hp>0&&d.atk>0);
  if(id.startsWith("wonsr:"))assert.ok(CC.WONS_R[name]);
 }
 assert.ok(CC.monsterDef("wonsr:Frost Dragon").hp>CC.monsterDef("wonsr:Master Shinobi").hp);
 assert.ok(CC.monsterDef("wonsr:Master Shinobi").hp>CC.monsterDef("wonsr:Farmer").hp);
});
test("ganho do alvo é integral até +5 níveis e decresce com piso 15%; monstro forte vale mais",()=>{
 assert.deepEqual(CC.rewards("mouse",8),{xp:7,gold:1,dropChance:.12,scale:1});
 assert.equal(CC.rewards("mouse",13).scale,1);
 const mid=CC.rewards("mouse",23),high=CC.rewards("mouse",100);
 assert.ok(mid.scale<1&&mid.scale>high.scale);
 assert.equal(high.scale,.15);assert.equal(high.xp,1);
 assert.ok(CC.rewards("wonsr:Master Shinobi",35).gold>CC.rewards("mouse",35).gold);
 assert.equal(DC.ouroDaEtapa(100,3),DC.ouroDaEtapa(50,3));
});
test("modo recurso manual paga só espécie/piso escolhidos e conserva missão",()=>{
 const g=fixture();g.rng=()=>.99;
 assert.ok(g.wonsr.hunt("mouse","z8"));
 const m=g.world.monsters.find(m=>G.elementalTargets(g).includes(m));
 assert.ok(m);m.hp=1;
 g.resource={id:m.id,floor:"z7"};
 const before=JSON.stringify(g.run);
 G.tick(g,200);
 assert.equal(g.kills,1);assert.equal(g.inv.gold,0);assert.equal(JSON.stringify(g.run),before);
 const target=G.elementalTargets(g)[0]||null;
 if(!target){assert.ok(g.wonsr.hunt("mouse","z8"));}
 const next=G.elementalTargets(g)[0];assert.ok(next);
 next.hp=1;g.resource={id:next.id,floor:"z8"};g.nextAttackAt=0;
 G.tick(g,200);
 assert.equal(g.kills,2);assert.equal(g.inv.gold,1);assert.equal(JSON.stringify(g.run),before);
 assert.equal(g.character.tree.counters.etapas,0);
});
test("retirada automática preserva inventário, missão, alvo, cooldown e retoma depois de curar",()=>{
 const g=fixture();g.resource={id:"boxer",floor:"z6"};
 assert.ok(g.wonsr.hunt("boxer","z6"));G.setHunt(g,true);
 g.hp=Math.floor(g.hpMax*.20);g.inv.gold=123;IC.addItem(g.inv,12295,1,"comum");
 const before=JSON.stringify(g.inv),run=JSON.stringify(g.run);
 g.nextAttackAt=g.now+1000;
 const es=G.tick(g,200);assert.ok(es.some(e=>e.type==="recovery_start"));
 assert.equal(g.world.floorId,"z7");assert.equal(G.recovering(g),true);
 assert.ok(WC.isSafeZone(g.world,g.world.player.x,g.world.player.y));
 assert.equal(JSON.stringify(g.inv),before);assert.equal(JSON.stringify(g.run),run);
 assert.deepEqual(g.resource,{id:"boxer",floor:"z6"});
 const raw=P.snapshot(g),s=P.decode(raw),restored=fixture();
 // Restore into a game created with the saved character/inventory, as the web loader does.
 restored.character=s.character;restored.inv=s.inv;G.refreshStats(restored);
 P.restore(restored,s,MC,WC);
 assert.equal(G.recovering(restored),true);assert.equal(restored.recoveryUntil,g.recoveryUntil);
 const kills=restored.kills;
 for(let i=0;i<30;i++)G.tick(restored,200);
 assert.equal(restored.kills,kills);assert.ok(restored.hp>g.hp);assert.equal(restored.world.floorId,"z7");
 let resume=false;
 for(let i=0;i<150&&!resume;i++)resume=G.tick(restored,200).some(e=>e.type==="recovery_end");
 assert.ok(resume);assert.equal(G.recovering(restored),false);
 assert.equal(restored.world.floorId,"z6");assert.equal(restored.resource.id,"boxer");
 delete s.game.recoveryUntil;const legacy=fixture();P.restore(legacy,s,MC,WC);
 assert.equal(G.recovering(legacy),false);assert.equal(legacy.recoveryUntil,0);
});
test("retirada não acontece na caça manual; H pode cancelar descanso sem apagar dados",()=>{
 const g=fixture();g.hp=20;G.tick(g,200);assert.equal(G.recovering(g),false);
 G.setHunt(g,true);g.hp=20;G.tick(g,200);assert.equal(G.recovering(g),true);
 G.setHunt(g,false);assert.equal(g.recoveryUntil,0);assert.equal(G.recovering(g),false);
});
test("loja usa itens legítimos, compra atômica, desbloqueio por etapa e sem revenda lucrativa",()=>{
 const g=fixture();assert.ok(Gear.atDepot(g));assert.equal(Gear.shopOffers(g).length,6);
 assert.ok(!Gear.buyGear(g,2485));g.inv.gold=150;
 assert.ok(!Gear.buyGear(g,7900));assert.ok(!Gear.buyGear(g,999999));assert.equal(g.inv.gold,150);
 assert.ok(Gear.buyGear(g,2485));assert.equal(g.inv.gold,105);
 const i=g.inv.slots.findIndex(s=>s?.sid===2485),hp=g.hpMax;
 assert.ok(Gear.equip(g,i));G.refreshStats(g);assert.ok(g.hpMax>hp);
 assert.ok(Gear.unequip(g,"armadura"));
 assert.ok(Gear.sell(g,g.inv.slots.findIndex(s=>s?.sid===2485))<45);
 for(let j=0;j<6;j++)require("../idle/js/shinobi-system").addStep(g.character.tree);
 g.inv.gold=1000;assert.ok(Gear.buyGear(g,7900));assert.equal(g.inv.gold,890);
 g.inv=IC.createInventory(1);g.inv.gold=1000;IC.addItem(g.inv,12295,100,"comum");
 let before=JSON.stringify(g.inv);assert.ok(!Gear.buyGear(g,2485));assert.equal(JSON.stringify(g.inv),before);
 assert.ok(g.wonsr.hunt("mouse","z8"));assert.ok(!Gear.atDepot(g));assert.ok(!Gear.buyGear(g,12295));
});
test("duas sessões de 10 minutos: rank elevado prefere inimigo do seu nível; recurso não avança missões",()=>{
 const args={profile:profiles[3],pair:pairs[0],minutes:10,seed:19};
 const weak=session({...args,target:targets[0]}),strong=session({...args,target:targets[4]});
 assert.ok(weak.matched>0&&strong.matched>0);
 assert.ok(strong.gold>weak.gold*2);assert.equal(weak.etapas,0);assert.equal(strong.etapas,0);
 assert.equal(strong.deaths,0);
});
test("saque fallback não contorna requisito de etapa nem exclusão de grupo",()=>{
 const t={rules:{maxRarityRetries:0,excludeGroups:[],fallback:{group:"consumivel",rarity:"comum"}},
  faixas:[{id:"A",etapaMin:1,etapaMax:null,grupos:["consumivel"]}],rarityWeightsByFaixa:{A:{comum:100}},
  rankBonus:{perRank:{},maxTotalBonus:0},pool:[{name:"Teste",itemId:1,group:"consumivel",rarity:"comum",etapaMin:6}]};
 assert.equal(DC.sortearSaque(t,1,0,()=>0),null);
 assert.equal(DC.sortearSaque(t,6,0,()=>0).itemId,1);
 t.rules.excludeGroups=["consumivel"];assert.equal(DC.sortearSaque(t,6,0,()=>0),null);
});
