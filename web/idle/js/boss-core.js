/* Provas de chefe: instância temporária do mapa real, sem alterar o mundo original.
 * Sem DOM, sem relógio real; recargas e fases seguem g.now, incluindo saves v1.
 */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory(require("./combat-core"),require("./map-core"),require("./world-core"),require("./elemental"));
 else root.BossCore=factory(root.CombatCore,root.MapCore,root.WorldCore,root.Elemental);
})(typeof self!=="undefined"?self:this,function(CC,MC,WC,EL){
 "use strict";
 var defs=CC.BOSSES,ids=Object.keys(defs),RETRY=30000,DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 function create(){return {records:{},active:null};}
 function def(id){return ids.includes(id)?defs[id]:null;}
 function record(g,id){return g.boss.records[id]||{wins:0,bestMs:0,readyAt:0};}
 function active(g){return g.boss&&g.boss.active;}
 function boss(g){return active(g)?g.world.monsters.find(function(m){return m.id===g.boss.active.id;}):null;}
 function arenaReady(world,d){
   var f=world.floorId===d.floor?world:world.floors[d.floor];if(!f)return false;
   for(var y=-3;y<=3;y++)for(var x=-3;x<=3;x++)
     if(!MC.isWalkable(f.region,d.x+x,d.y+y)||WC.isSafeZone(f,d.x+x,d.y+y))return false;
   return true;
 }
 function availability(g,id){
   var d=def(id);if(!d)return {ok:false,text:"Prova desconhecida"};
   if(active(g))return {ok:false,text:"Já está em uma prova"};
   if(g.character.level<d.level)return {ok:false,text:"Nível "+d.level+" necessário"};
   if(g.recoveryUntil&&g.hunt)return {ok:false,text:"Recuperando no depot"};
   if(g.hp<=0)return {ok:false,text:"Ninja incapacitado"};
   var remaining=Math.max(0,record(g,id).readyAt-g.now);
   if(remaining)return {ok:false,text:"Aguarde "+Math.ceil(remaining/1000)+"s",remaining:remaining};
   if(!arenaReady(g.world,d))return {ok:false,text:"Recorte da arena indisponível"};
   return {ok:true,text:"Desafiar"};
 }
 function enter(g,id){
   var d=def(id),world=g.world,region=(world.floorId===d.floor?world:world.floors[d.floor]).region;
   g.adventureWorld=world;
   var p={x:d.x,y:d.y+2},m=CC.createMonster(id,d.x,d.y-1);
   m.nextAttackAt=g.now+1200;m.nextMoveAt=g.now+500;
   g.world={floorId:d.floor,region:region,comp:MC.componentAt(region,d.x,d.y),spawn:{x:p.x,y:p.y},
     safeZone:null,player:p,monsters:[m],npcs:[],bounds:{x:d.x,y:d.y},floors:{},transitions:{}};
   g.boss.active={id:id,startAt:g.now,nextSpecialAt:g.now+2200,warning:null};
   g.hunt=false;g.recoveryUntil=0;
 }
 function start(g,id){
   var a=availability(g,id);
   if(!a.ok)return [{type:"aviso",text:a.text}];
   enter(g,id);return [{type:"boss_start",id:id,name:defs[id].name}];
 }
 function finish(g,outcome){
   var a=active(g);if(!a||!g.adventureWorld)return [];
   var d=defs[a.id],r=Object.assign({},record(g,a.id)),first=false,elapsed=Math.max(1,Math.round(g.now-a.startAt));
   if(outcome==="win"){
     first=!r.wins;r.wins++;r.bestMs=r.bestMs?Math.min(r.bestMs,elapsed):elapsed;r.readyAt=g.now+d.retry;
   }else r.readyAt=g.now+RETRY;
   g.boss.records[a.id]=r;g.boss.active=null;g.world=g.adventureWorld;delete g.adventureWorld;
   g.hunt=false;g.elemental.shield=0;g.elemental.shieldUntil=0;
   return [{type:"boss_end",outcome:outcome,id:a.id,name:d.name,first:first,trophy:d.trophy,
     elapsed:elapsed,gold:outcome==="win"?(first?d.reward:d.repeat):0,xp:outcome==="win"?d.xp:0}];
 }
 function phase(m){return m.hp<=m.hpMax*.5?2:1;}
 function dangerous(w,x,y){
   if(!w)return false;var dx=Math.abs(x-w.x),dy=Math.abs(y-w.y);
   if(w.pattern==="square")return Math.max(dx,dy)<=1;
   if(w.pattern==="cross")return (dx===0||dy===0)&&Math.max(dx,dy)<=2;
   return dx===dy&&dx<=2;
 }
 function warningTiles(g){
   var a=active(g),out=[];if(!a||!a.warning)return out;
   var b=g.world.bounds;
   for(var y=b.y-3;y<=b.y+3;y++)for(var x=b.x-3;x<=b.x+3;x++)
     if(dangerous(a.warning,x,y))out.push({x:x,y:y});
   return out;
 }
 // Procura uma saída real (a área quadrada pode exigir dois passos).
 function evade(g){
   var w=g.world,p=w.player,a=active(g);
   if(!a||!a.warning||!dangerous(a.warning,p.x,p.y))return false;
   var seen=new Set([p.x+","+p.y]),queue=[{x:p.x,y:p.y,step:null}];
   for(var i=0;i<queue.length;i++){
     var cur=queue[i];
     for(var j=0;j<DIRS.length;j++){
       var d=DIRS[j],x=cur.x+d[0],y=cur.y+d[1],key=x+","+y;
       if(seen.has(key)||!MC.canStep(w.region,cur.x,cur.y,x,y)||!WC.canEnter(w,x,y,p))continue;
       seen.add(key);var step=cur.step||d;
       if(!dangerous(a.warning,x,y))return WC.moveBy(w,p,step[0],step[1]);
       queue.push({x:x,y:y,step:step});
     }
   }
   return false;
 }
 function autoMove(g,stepMs){
   var a=active(g),m=boss(g),p=g.world.player;
   if(!g.hunt||!m||g.now<g.nextMoveAt)return;
   if(a.warning){
     if(evade(g))g.nextMoveAt=g.now+stepMs;
     return; // não retorna à área marcada até a resolução
   }
   if(CC.dist(p,m)>1){g.nextMoveAt=g.now+stepMs;WC.pursue(g.world,p,m.x,m.y);}
 }
 function special(g){
   var a=active(g),m=boss(g);if(!m)return [];
   var d=defs[a.id],p=g.world.player,ph=phase(m);
   if(a.warning){
     if(g.now<a.warning.at)return [];
     var warn=a.warning;a.warning=null;a.nextSpecialAt=g.now+Math.max(2400,d.interval-(ph===2?1000:0));
     var found=dangerous(warn,p.x,p.y),events=[{type:"boss_strike",id:a.id,hit:found,name:d.special}];
     if(found){
       var amount=Math.max(1,Math.round(d.specialDamage*(warn.phase===2?1.25:1)*(1-Math.min(75,g.defense)/100)));
       var hit=EL.absorb(g,amount);g.hp=Math.max(0,g.hp-hit.damage);
       events.push({type:"dano",monster:d.name,dmg:hit.damage,blocked:hit.blocked,x:p.x,y:p.y,
         attackerX:m.x,attackerY:m.y,floor:g.world.floorId});
     }
     return events;
   }
   if(g.now<a.nextSpecialAt)return [];
   a.warning={x:p.x,y:p.y,at:g.now+d.warn-(ph===2?300:0),pattern:d.pattern,phase:ph};
   return [{type:"boss_warning",id:a.id,name:d.special,phase:ph}];
 }
 function snapshot(g){
   var a=active(g),out={records:g.boss.records,active:null};
   if(a){
     var m=boss(g);if(m)out.active={id:a.id,startAt:a.startAt,nextSpecialAt:a.nextSpecialAt,warning:a.warning,
       player:{x:g.world.player.x,y:g.world.player.y},monster:{x:m.x,y:m.y,hp:m.hp,nextAttackAt:m.nextAttackAt,nextMoveAt:m.nextMoveAt}};
   }
   return out;
 }
 function restore(g,raw){
   g.boss=create();if(!raw||typeof raw!=="object")return;
   function number(n,max){return Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0;}
   function due(n,max){return Number.isFinite(n)?Math.max(0,Math.min(n,g.now+max)):0;}
   ids.forEach(function(id){
     var r=raw.records&&raw.records[id];if(!r||typeof r!=="object")return;
     g.boss.records[id]={wins:number(r.wins,1000000),bestMs:number(r.bestMs,Number.MAX_SAFE_INTEGER),readyAt:due(r.readyAt,defs[id].retry)};
   });
   var a=raw.active,d=a&&def(a.id);
   if(!d)return;
   // Corromper apenas o campo opcional não apaga o save/posição prévia.
   g.hunt=false;
   if(g.character.level<d.level||!arenaReady(g.world,d)||record(g,a.id).readyAt>g.now)return;
   function valid(p){return p&&Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&Math.abs(p.x-d.x)<=3&&Math.abs(p.y-d.y)<=3;}
   if(!valid(a.player)||!valid(a.monster)||!Number.isSafeInteger(a.monster.hp)||a.monster.hp<=0||a.monster.hp>d.hp||
     (a.player.x===a.monster.x&&a.player.y===a.monster.y))return;
   enter(g,a.id);var m=boss(g),s=g.boss.active;
   g.world.player={x:a.player.x,y:a.player.y};m.x=a.monster.x;m.y=a.monster.y;m.hp=a.monster.hp;
   m.nextAttackAt=due(a.monster.nextAttackAt,3000);m.nextMoveAt=due(a.monster.nextMoveAt,1000);
   s.startAt=Number.isFinite(a.startAt)?Math.max(0,Math.min(g.now,a.startAt)):g.now;
   s.nextSpecialAt=due(a.nextSpecialAt,d.interval);
   if(valid(a.warning)&&Number.isFinite(a.warning.at)&&a.warning.pattern===d.pattern)
     s.warning={x:a.warning.x,y:a.warning.y,pattern:d.pattern,at:due(a.warning.at,d.warn),phase:a.warning.phase===2?2:1};
   // A prova retoma no modo manual (nenhuma simulação offline do chefe).
 }
 return {ids:ids,defs:defs,create:create,record:record,active:active,boss:boss,availability:availability,start:start,finish:finish,
   phase:phase,dangerous:dangerous,warningTiles:warningTiles,autoMove:autoMove,special:special,snapshot:snapshot,restore:restore};
});
