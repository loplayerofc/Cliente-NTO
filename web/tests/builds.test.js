"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {fixture}=require("../tools/sim-balance"),{train,prep}=require("../tools/sim-builds");
const G=require("../idle/js/game-core"),S=require("../idle/js/shinobi-system"),Gear=require("../idle/js/gear"),
 IC=require("../idle/js/inventory-core"),CC=require("../idle/js/combat-core"),P=require("../idle/js/progress"),
 MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core");
const profile={rank:"chunin",level:25,etapas:30};
test("dez afinidades gastam apenas pontos legítimos e equipam fusões dentro dos limites",()=>{
 for(const f of S.fusionList()){
  const g=fixture(profile,[f.a,f.b]);train(g);const t=g.character.tree;
  assert.ok(S.available(t)>=0);assert.equal(t.spent,46);
  assert.equal(t.equipped.ativa.length,2);assert.equal(t.equipped.passiva.length,1);
  assert.equal(S.masteryLevel(t,f.a),4);assert.equal(S.masteryLevel(t,f.b),4);
  for(const id of [...t.equipped.ativa,...t.equipped.passiva])assert.ok(S.NODE_BY_ID[id].req.every(r=>t.unlocked[r]));
  // 20 maestrias, 18 nós de layout, 1 passiva; ganho marginal cai pela metade.
  assert.ok(Math.abs(CC.playerStats(g.character).passiveMult-1.79)<1e-9);
 }
});
test("suprimentos avançados superam os iniciais; dano lendário limitado sem perder valor de revenda",()=>{
 const {g:starter,spent:s}=prep(["fogo","raio"],"starter");
 const {g:advanced,spent:a}=prep(["fogo","raio"],"advanced");
 const {g:top}=prep(["fogo","raio"],"top");
 assert.equal(s,110);assert.equal(a,370);
 assert.ok(advanced.atk>starter.atk&&advanced.hpMax>starter.hpMax&&advanced.defense>starter.defense);
 assert.ok(top.atk>advanced.atk&&top.hpMax>advanced.hpMax&&top.defense>advanced.defense);
 assert.ok(top.atk<100&&top.hpMax<450&&top.defense<=40);
 const legacy=Gear.describe(top.table,{sid:10493,rarity:"lendario"});
 assert.equal(legacy.price,84);assert.equal(legacy.atk,14);
 const restored=fixture(profile,["fogo","raio"]);const save=P.decode(P.snapshot(top));
 restored.character=save.character;restored.inv=save.inv;G.refreshStats(restored);P.restore(restored,save,MC,WC);
 assert.deepEqual(restored.inv,top.inv);assert.equal(restored.atk,top.atk);
});
test("troca da mesma peça com pilha cheia não perde nenhum item",()=>{
 const g=fixture();g.inv=IC.createInventory(1);
 IC.addItem(g.inv,12295,1,"comum");assert.ok(Gear.equip(g,0));
 IC.addItem(g.inv,12295,100,"comum");const before=JSON.stringify(g.inv);
 assert.ok(Gear.equip(g,0));assert.equal(JSON.stringify(g.inv),before);
});
test("duas fusões ativas não sobrescrevem o golpe preparado e estado v1 restaura a recarga",()=>{
 const g=fixture(profile,["fogo","raio"]);train(g);
 const [a,b]=G.activeSkills(g);
 assert.equal(G.useSkill(g,a)[0].type,"habilidade");
 assert.equal(G.useSkill(g,b)[0].type,"aviso");assert.equal(G.skillCooldownMs(g,b),0);
 const s=P.decode(P.snapshot(g)),r=fixture(profile,["fogo","raio"]);
 r.character=s.character;r.inv=s.inv;G.refreshStats(r);P.restore(r,s,MC,WC);
 assert.equal(r.buffPending,true);assert.equal(G.skillCooldownMs(r,a),6000);assert.equal(G.skillCooldownMs(r,b),0);
 assert.equal(G.useSkill(r,b)[0].type,"aviso");
});
test("auto usa fusão só quando há golpe real e necessário, respeita desligado e recarga",()=>{
 const g=fixture(profile,["fogo","raio"]);train(g);
 const [a,b]=G.activeSkills(g),id="wonsr:Master Shinobi";
 assert.ok(g.wonsr.hunt(id,"z5"));g.resource={id,floor:"z5"};
 const target=G.elementalTargets(g)[0];assert.ok(target);
 g.elemental.globalAt=g.now+100000;G.setHunt(g,true);
 g.nextAttackAt=g.now+1000;G.setElementalAuto(g,true);
 assert.ok(!G.tick(g,200).some(e=>e.type==="habilidade"));assert.equal(G.skillCooldownMs(g,a),0);
 G.setElementalAuto(g,false);g.nextAttackAt=0;
 const normal=G.tick(g,200);assert.ok(normal.some(e=>e.type==="golpe"&&!e.strong));assert.equal(G.skillCooldownMs(g,a),0);
 G.setElementalAuto(g,true);g.nextAttackAt=0;
 const boosted=G.tick(g,200);
 assert.ok(boosted.some(e=>e.type==="habilidade"&&e.id===a));
 assert.ok(boosted.some(e=>e.type==="golpe"&&e.strong));assert.equal(g.buffPending,false);
 assert.ok(G.skillCooldownMs(g,a)>0);assert.equal(G.skillCooldownMs(g,b),0);
 if(!G.elementalTargets(g).length)assert.ok(g.wonsr.hunt(id,"z5"));
 const weak=G.elementalTargets(g)[0];assert.ok(weak);weak.hp=1;g.nextAttackAt=0;
 assert.ok(!G.tick(g,200).some(e=>e.type==="habilidade"));assert.equal(G.skillCooldownMs(g,b),0);
});
