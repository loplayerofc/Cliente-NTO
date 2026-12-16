"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const EL=require("../idle/js/elemental"),G=require("../idle/js/game-core"),
 CC=require("../idle/js/combat-core"),MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core"),
 S=require("../idle/js/shinobi-system"),P=require("../idle/js/progress"),FX=require("../idle/js/element-fx"),
 Offline=require("../idle/js/offline"),Table=require("../idle/data/drop-table.json");
function game(elements=["fogo","raio"],wall=null,safeRadius=0,save=null){
 const b=new Uint8Array(16+40*40*3),v=new DataView(b.buffer);
 v.setUint32(0,100,true);v.setUint32(4,100,true);v.setUint32(8,40,true);v.setUint32(12,40,true);
 for(let i=0;i<1600;i++){const x=100+i%40,y=100+Math.floor(i/40);b[16+i*3]=wall?.(x,y)?0:1;}
 const c=save?save.character:{name:"Teste",rank:"aluno",level:8,addons:[],tree:S.createTree(elements)};
 const g=G.createGame({character:c,inv:save?.inv,region:MC.parseRegion(b),spawn:{x:120,y:120,safeRadius},table:Table,rng:()=>.99});
 if(save)P.restore(g,save,MC,WC);
 return g;
}
function monster(g,dx=1,dy=0,id="samurai",hp=null){
 const p=g.world.player,m=CC.createMonster(id,p.x+dx,p.y+dy);
 if(hp!==null)m.hp=hp;g.world.monsters.push(m);return m;
}
const cast=(g,id)=>G.castElement(g,id)[0];
test("cinco jutsus, duas maestrias iniciais, demais aprendidas na árvore",()=>{
 const g=game();assert.deepEqual(EL.ids,S.ELEMENTS);assert.equal(EL.mastery(g,"fogo"),1);
 assert.equal(cast(g,"agua").type,"aviso");assert.equal(cast(g,"__proto__").type,"aviso");
 g.character.tree.counters.etapas=10;S.buyNode(g.character.tree,"m:agua:1");
 g.hp-=40;assert.equal(cast(g,"agua").type,"jutsu");
});
test("fogo concentrado não usa recarga sem alvo e respeita recarga individual/global",()=>{
 const g=game();assert.equal(cast(g,"fogo").type,"aviso");assert.equal(EL.cool(g,"fogo"),0);
 const m=monster(g),hp=m.hp;
 const e=cast(g,"fogo");assert.equal(e.type,"jutsu");assert.equal(m.hp,hp-CC.damage(g.atk,1.65));
 assert.equal(EL.cool(g,"fogo"),8000);assert.equal(EL.cool(g,"raio"),1400);
 assert.equal(cast(g,"fogo").type,"aviso");assert.equal(cast(g,"raio").type,"aviso");
 g.now=EL.GLOBAL_MS;assert.equal(cast(g,"raio").type,"jutsu");
 g.now=8000;assert.equal(cast(g,"fogo").type,"jutsu");
});
test("água restaura somente vida perdida; maestria melhora efeitos",()=>{
 const g=game(["agua","terra"]);assert.equal(cast(g,"agua").type,"aviso");
 assert.equal(EL.cool(g,"agua"),0);g.hp-=4;assert.equal(cast(g,"agua").heal,4);assert.equal(g.hp,g.hpMax);
 const v=EL.values(g,"agua");g.character.tree.counters.etapas=10;S.buyNode(g.character.tree,"m:agua:2");
 assert.ok(EL.values(g,"agua").heal>v.heal);g.now=12000;g.hp=1;const heal=cast(g,"agua");
 assert.equal(heal.heal,EL.values(g,"agua").heal);assert.ok(g.hp<=g.hpMax);
});
test("terra absorve dano efetivo, expira, não acumula e limpa ao morrer",()=>{
 const g=game(["terra","agua"]);const m=monster(g);
 const e=cast(g,"terra");assert.equal(e.shield,EL.values(g,"terra").barrier);
 g.nextAttackAt=100000;const hp=g.hp;
 const dmg=G.tick(g,200).find(e=>e.type==="dano");assert.equal(dmg.dmg,0);assert.equal(dmg.blocked,5);
 assert.equal(g.hp,hp);assert.equal(EL.shield(g),e.shield-5);
 g.now+=6000;assert.equal(EL.shield(g),0);
 g.now=14000;assert.equal(cast(g,"terra").type,"jutsu");g.hp=0;m.nextAttackAt=0;
 G.tick(g,200);assert.equal(g.deaths,1);assert.equal(EL.shield(g),0);
});
test("raio atrasa o próximo ataque e não antecipa um cooldown mais longo",()=>{
 const g=game(["raio","fogo"]);const m=monster(g);m.nextAttackAt=100;
 assert.equal(cast(g,"raio").type,"jutsu");assert.equal(m.nextAttackAt,1200);
 g.now=8000;m.nextAttackAt=12000;assert.equal(cast(g,"raio").type,"jutsu");assert.equal(m.nextAttackAt,12000);
});
test("vento limita três alvos, abates usam recompensa uma vez e não acertam alvo distante",()=>{
 const g=game(["vento","fogo"]);g.hunt=true;g.resource={id:"mouse",floor:"default"};
 const near=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>monster(g,x,y,"mouse",1));
 const far=monster(g,3,0,"mouse",1),events=G.castElement(g,"vento");
 assert.equal(events[0].targets.length,3);assert.equal(events.filter(e=>e.type==="morte_monstro").length,3);
 assert.equal(g.kills,3);assert.equal(g.inv.gold,3);assert.equal(g.character.xp,21);
 assert.equal(far.hp,1);assert.equal(g.world.monsters.filter(m=>near.includes(m)).length,1);
});
test("colisão diagonal e zona segura impedem conjuração ofensiva",()=>{
 const g=game(["fogo","raio"],(x,y)=>x===121&&y===120);
 monster(g,1,1);assert.equal(cast(g,"fogo").type,"aviso");assert.equal(EL.cool(g,"fogo"),0);
 const safe=game(["fogo","terra"],null,5);monster(safe);assert.equal(cast(safe,"fogo").type,"aviso");assert.equal(cast(safe,"terra").type,"aviso");
});
test("modo automático opt-in somente em caça; ordem prioriza cura e proteção",()=>{
 const g=game(["agua","terra"]);monster(g);g.hp=30;g.nextAttackAt=100000;
 assert.ok(!G.tick(g,200).some(e=>e.type==="jutsu"));G.setElementalAuto(g,true);
 assert.ok(!G.tick(g,200).some(e=>e.type==="jutsu"));G.setHunt(g,true);
 assert.equal(G.tick(g,200).find(e=>e.type==="jutsu").element,"agua");
 assert.equal(G.tick(g,1400).find(e=>e.type==="jutsu").element,"terra");
});
test("save v1 antigo permanece compatível e estado novo preserva recarga, escudo e auto",()=>{
 const g=game(["terra","agua"]);g.now=300;monster(g);cast(g,"terra");G.setElementalAuto(g,true);
 const s=P.decode(P.snapshot(g));assert.equal(s.version,1);const after=game(null,null,0,s);
 assert.deepEqual(after.elemental,g.elemental);assert.equal(EL.cool(after,"terra"),14000);
 delete s.game.elemental;assert.deepEqual(game(null,null,0,s).elemental,EL.create());
});
test("importação saneia campos opcionais e não altera dados anteriores",()=>{
 const g=game(),s=P.decode(P.snapshot(g));s.game.elemental={auto:"true",ready:{fogo:1e99,raio:-1,extra:100},shield:1e9,shieldUntil:1e99,globalAt:1e99};
 const restored=game(null,null,0,s);assert.equal(restored.elemental.auto,false);
 assert.deepEqual(restored.elemental.ready,{fogo:8000});assert.ok(EL.shield(restored)<=Math.ceil(restored.hpMax*.195));
 assert.equal(restored.elemental.shieldUntil,6000);assert.equal(restored.elemental.globalAt,1400);
 assert.deepEqual(restored.character,g.character);
});
test("recuperação offline usa mesmo motor e reduz recarga conforme tempo da partida",async()=>{
 const g=game(["fogo","raio"]);monster(g);cast(g,"fogo");G.setHunt(g,true);G.setElementalAuto(g,true);
 await Offline.recover(g,2000,G.tick);assert.equal(g.now,2000);assert.equal(EL.cool(g,"fogo"),6000);
 assert.ok(EL.cool(g,"raio")>0,"raio automático disparou durante o período");
});
test("efeitos visuais determinísticos e distintos; nenhuma operação com coordenada inválida",()=>{
 const records=new Set();
 for(const id of EL.ids){
  const calls=[],ctx=new Proxy({}, {get(o,k){if(k in o)return o[k];return (...a)=>{assert.ok(a.every(Number.isFinite));calls.push([k,...a]);}},set(o,k,v){o[k]=v;return true;}});
  FX.draw(ctx,id,100,100,32,.4);assert.ok(calls.length>5);records.add(JSON.stringify(calls));
 }
 assert.equal(records.size,5);
});
