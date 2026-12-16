"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const G=require("../idle/js/game-core"),BC=require("../idle/js/boss-core"),CC=require("../idle/js/combat-core"),
  MC=require("../idle/js/map-core"),WC=require("../idle/js/world-core"),S=require("../idle/js/shinobi-system"),
  P=require("../idle/js/progress"),W=require("../idle/js/wonsr"),Offline=require("../idle/js/offline"),
  table=require("../idle/data/drop-table.json"),spawns=require("../idle/data/world/spawns.json");
const regions={};for(let z=4;z<=8;z++){
 const prefix=path.join(__dirname,"../idle/data/world/z"+z),r=MC.parseRegion(fs.readFileSync(prefix+".bin"));
 r.objects=MC.parseObjects(fs.readFileSync(prefix+".objects.bin"),r);regions["z"+z]=r;
}
function game(level=8,save=null,els=["fogo","raio"]){
 const g=G.createGame({character:save?.character||{name:"Ninja",rank:"aluno",level,addons:[],tree:S.createTree(els)},
 inv:save?.inv,region:regions.z7,spawn:{x:2051,y:2038,safeRadius:28},table,rng:()=>.5});
 WC.connectKonoha(g.world,regions);WC.attachTransitions(g.world,require("../idle/data/world/transitions.json"));W.attach(g,spawns);
 if(save)P.restore(g,save,MC,WC);return g;
}
const [granito,brasa,tempestade]=BC.ids;
function start(g,id=granito){assert.equal(G.startBoss(g,id)[0].type,"boss_start");return BC.boss(g);}
test("três arenas usam 49 tiles caminháveis reais, sem inserir novas espécies nos spawns",()=>{
 const g=game(25);
 for(const id of BC.ids){const d=BC.defs[id];assert.equal(BC.availability(g,id).ok,true);
  assert.ok(!Object.hasOwn(CC.MONSTERS,id));
  const w=g.world;start(g,id);assert.equal(g.world.region,regions[d.floor]);
  for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++)assert.ok(MC.isWalkable(g.world.region,d.x+x,d.y+y));
  assert.equal(WC.changeFloor(g.world,"z7"),false);
  g.world.player={x:d.x+3,y:d.y+3};assert.equal(WC.moveBy(g.world,g.world.player,1,0),false);
  assert.equal(WC.nextStep(g.world,g.world.player,d.x+4,d.y+3),null);
  G.exitBoss(g);assert.equal(g.world,w);
 }
});
test("acesso por nível, prova única e recarga após desistir",()=>{
 const g=game();assert.equal(BC.availability(g,brasa).ok,false);
 assert.equal(BC.availability(g,tempestade).ok,false);assert.equal(BC.availability(g,"__proto__").ok,false);
 start(g);assert.equal(G.startBoss(g,granito)[0].type,"aviso");
 G.exitBoss(g);assert.equal(BC.record(g,granito).wins,0);assert.equal(BC.availability(g,granito).remaining,30000);
 g.now+=30000;assert.equal(BC.availability(g,granito).ok,true);
});
test("vitória real em combate auto retorna mundo, missão e recurso; selos únicos e recompensa menor nas repetições",()=>{
 const g=game(),w=g.world,p={...w.player},run=JSON.stringify(g.run);
 g.resource={id:"mouse",floor:"z8"};const resource=g.resource,mons=w.monsters;
 for(let i=0;i<2;i++){
  start(g);G.setHunt(g,true);G.setElementalAuto(g,true);
  const events=[];for(let t=0;t<120000&&BC.active(g);t+=100)events.push(...G.tick(g,100));
  const win=events.find(e=>e.type==="boss_end");assert.equal(win?.outcome,"win");
  assert.equal(win.first,i===0);assert.equal(win.gold,i===0?75:20);assert.equal(g.kills,i+1);
  assert.ok(events.some(e=>e.type==="boss_warning"));assert.ok(events.some(e=>e.type==="boss_strike"&&!e.hit));
  assert.equal(g.world,w);assert.deepEqual(w.player,p);assert.equal(w.monsters,mons);assert.equal(g.resource,resource);
  assert.equal(JSON.stringify(g.run),run);assert.equal(g.hunt,false);assert.ok(g.hp>0);assert.equal(BC.record(g,granito).wins,i+1);
  assert.equal(BC.availability(g,granito).ok,false);g.now+=BC.defs[granito].retry;
  g.hp=g.hpMax;
 }
 assert.equal(g.inv.gold,95);
});
test("as áreas de risco são telegrafadas antes do dano e mudam ritmo/potência na fase dois",()=>{
 const g=game(25);for(const id of BC.ids){
  const m=start(g,id),d=BC.defs[id],hp=g.hp;g.now+=2200;
  assert.equal(BC.special(g)[0].type,"boss_warning");const a=BC.active(g),w=a.warning;
  assert.equal(w.at-g.now,d.warn);assert.ok(BC.warningTiles(g).some(p=>p.x===w.x&&p.y===w.y));
  assert.equal(BC.warningTiles(g).length,new Set(BC.warningTiles(g).map(p=>p.x+","+p.y)).size);
  assert.equal(g.hp,hp);g.now=w.at;assert.equal(BC.special(g)[0].hit,true);
  assert.equal(g.hp,hp-d.specialDamage);g.now=a.nextSpecialAt;m.hp=Math.floor(m.hpMax/2);
  assert.equal(BC.special(g)[0].phase,2);assert.equal(a.warning.at-g.now,d.warn-300);
  g.now=a.warning.at;assert.equal(BC.special(g)[1].dmg,Math.round(d.specialDamage*1.25));
  G.exitBoss(g);g.hp=g.hpMax;
 }
});
test("esquiva automática detecta saída da área 3×3 sem atravessar limite",()=>{
 const g=game();start(g);g.now=2200;BC.special(g);G.setHunt(g,true);
 let steps=0;while(BC.dangerous(BC.active(g).warning,g.world.player.x,g.world.player.y)&&steps++<4){
  g.now+=200;BC.autoMove(g,180);
 }
 assert.ok(!BC.dangerous(BC.active(g).warning,g.world.player.x,g.world.player.y));
 g.now=BC.active(g).warning.at;const hp=g.hp;
 assert.equal(BC.special(g)[0].hit,false);assert.equal(g.hp,hp);
});
test("dano especial usa escudo e derrota retorna sem recompensa",()=>{
 const g=game(8,null,["terra","agua"]),m=start(g),w=g.adventureWorld;
 g.now=2200;BC.special(g);m.x=g.world.player.x+1;m.y=g.world.player.y;
 assert.equal(G.castElement(g,"terra")[0].type,"jutsu");
 g.now=BC.active(g).warning.at;const hp=g.hp;assert.ok(BC.special(g)[1].blocked>0);assert.equal(g.hp,hp);
 g.hp=1;g.elemental.shield=0;g.nextAttackAt=g.now+100000;
 m.nextAttackAt=0;const e=G.tick(g,100).find(e=>e.type==="boss_end");
 assert.equal(e?.outcome,"defeat");assert.equal(g.world,w);assert.equal(g.deaths,1);
 assert.equal(g.hp,g.hpMax);assert.equal(g.inv.gold,0);assert.equal(BC.record(g,granito).wins,0);
});
test("save ativo preserva posição normal e arena, HP, aviso e recarga; sem simulação offline",async()=>{
 const g=game(),p={...g.world.player};g.inv.gold=43;
 start(g);g.now=2200;BC.special(g);BC.boss(g).hp=73;
 G.setHunt(g,true);const s=P.decode(P.snapshot(g));assert.equal(s.floor,"z7");assert.deepEqual(s.positions.z7,p);
 const after=game(8,s);assert.equal(after.hunt,false);assert.equal(BC.boss(after).hp,73);
 assert.deepEqual(BC.active(after),BC.active(g));assert.deepEqual(after.world.player,g.world.player);
 after.hunt=true;const recovered=await Offline.recover(after,7200000,G.tick);
 assert.equal(recovered.elapsed,0);assert.equal(after.now,g.now);
 G.exitBoss(after);assert.deepEqual(after.world.player,p);assert.equal(after.inv.gold,43);
 const reload=game(8,P.decode(P.snapshot(after)));assert.equal(BC.record(reload,granito).readyAt,after.now+30000);
 delete s.game.boss;const old=game(8,s);assert.equal(BC.active(old),null);assert.deepEqual(old.world.player,p);
});
test("arena inválida em save não elimina dados do mundo anterior",()=>{
 const g=game(),p={...g.world.player};g.inv.gold=19;start(g);const s=P.decode(P.snapshot(g));
 s.game.boss.active.player.x=999999;
 const after=game(8,s);assert.equal(BC.active(after),null);assert.deepEqual(after.world.player,p);assert.equal(after.inv.gold,19);
});
test("cada chefe pode ser derrotado no nível de acesso, por afinidades ofensivas ou defensivas sem equipamento",()=>{
 for(const id of BC.ids)for(const elements of [["terra","raio"],["fogo","raio"],["agua","terra"]]){
  const g=game(BC.defs[id].level,null,elements);start(g,id);G.setHunt(g,true);G.setElementalAuto(g,true);
  let end,time=0;while(BC.active(g)&&time<120000){const es=G.tick(g,100);time+=100;
   end=es.find(e=>e.type==="boss_end")||end;
   assert.ok(g.hp>0&&g.hp<=g.hpMax);
   assert.ok(WC.inArena(g.world,g.world.player.x,g.world.player.y));
   assert.ok(!es.some(e=>e.type==="boss_strike"&&e.hit));
  }
  assert.equal(end?.outcome,"win",id+" "+elements.join("+"));assert.ok(time>=5000&&time<=60000);
 }
});
