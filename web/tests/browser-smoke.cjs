// Teste de integração em Chromium. Execute com servidor web/tools/play_local.py ativo.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
// Prepare a posição adjacente a uma escada válida sem simular o passo:
 // a interação seguinte é feita com o teclado/toque real do navegador.
async function stagePassage(page) {
 return page.evaluate(()=>{
  const g=NarutibiaApp.state.g,w=g.world;
  for(const [key,edge] of w.transitions[w.floorId]||[]) {
   if(edge.kind==="portal")continue;
   const [x,y]=key.split(",").map(Number);
   if(WorldCore.occupied(w,x,y))continue;
   const target=w.floors[edge.floor];
   if(target.npcs.concat(target.monsters).some(e=>e.x===edge.x&&e.y===edge.y))continue;
   for(const [dx,dy,key,id] of [[1,0,"ArrowRight","move-right"],[-1,0,"ArrowLeft","move-left"],[0,1,"ArrowDown","move-down"],[0,-1,"ArrowUp","move-up"]]){
    if(!MapCore.canStep(w.region,x-dx,y-dy,x,y)||WorldCore.occupied(w,x-dx,y-dy))continue;
    w.player={x:x-dx,y:y-dy};w.comp=MapCore.componentAt(w.region,w.player.x,w.player.y);
    g.nextMoveAt=g.now;
    return {key,id,floor:edge.floor,x:edge.x,y:edge.y};
   }
  }
  throw Error("Passagem adjacente indisponível");
 });
}
async function checkCreationScene(page){
 assert.equal(await page.locator('[data-tab="acessorios"]').count(),0);
 assert.ok(await page.evaluate(()=>getComputedStyle(document.body).backgroundImage.includes("dojo-background")||getComputedStyle(document.body).backgroundImage.includes("data:image")));
 const info=await page.evaluate(()=>{
  const c=document.getElementById("create-preview"),g=c.getContext("2d"),r=c.getBoundingClientRect();
  return {w:c.width,h:c.height,alpha:g.getImageData(0,0,1,1).data[3],height:r.height,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert.ok(info.h>info.w&&info.alpha===0&&info.height>=200);
 assert.ok(info.scrollWidth<=info.viewport+1,"criação sem rolagem horizontal");
}
async function checkCircularRadar(page){
 assert.equal(await page.locator("#floor").count(),0,"sem viagem direta de piso");
 assert.ok(await page.locator("#floor-label").isVisible());
 assert.ok(await page.locator("#minimap-canvas").isVisible());
 // Readable, unclipped toolbar text and generated portrait on both layouts.
 const hud=await page.evaluate(()=>{
  const toolbar=document.querySelector(".hud-toolbar"),bounds=toolbar.getBoundingClientRect();
  const buttons=[...toolbar.querySelectorAll("button")].map(b=>{
   const r=b.getBoundingClientRect();
   return {text:b.innerText,left:r.left,right:r.right,scroll:b.scrollWidth,width:b.clientWidth};
  });
  const portrait=document.getElementById("game-portrait");
  return {buttons,left:bounds.left,right:bounds.right,viewport:innerWidth,portrait:portrait.complete&&portrait.naturalWidth>0&&portrait.src.startsWith("data:image/png")};
 });
 assert.deepEqual(hud.buttons.map(b=>b.text),["Mochila","Jutsus","Chefes","+","−","Painel"]);
 assert.ok(hud.portrait,"retrato renderizado da aparência atual");
 assert.ok(hud.left>=0&&hud.right<=hud.viewport+1);
 assert.ok(hud.buttons.every(b=>b.left>=hud.left&&b.right<=hud.right+1&&b.scroll<=b.width+1),"ações do HUD legíveis e dentro da barra");

 const result=await page.evaluate(()=>{
  const c=document.getElementById("minimap-canvas"),g=c.getContext("2d"),r=c.getBoundingClientRect();
  return {w:r.width,h:r.height,alpha:g.getImageData(0,0,1,1).data[3],
   center:Array.from(g.getImageData(c.width>>1,c.height>>1,1,1).data),radius:getComputedStyle(c).borderRadius};
 });
 // Verify the main canvas pixels independently: the circle must never mask
 // the world, including corners on widescreen and portrait mobile.
 const playfield=await page.evaluate(()=>{
  const c=document.getElementById("map-canvas"),g=c.getContext("2d"),w=c.width,h=c.height;
  return {w,h,clientW:c.clientWidth,clientH:c.clientHeight,
   alpha:[[0,0],[w-1,0],[0,h-1],[w-1,h-1]].map(([x,y])=>g.getImageData(x,y,1,1).data[3])};
 });
 assert.equal(playfield.w,playfield.clientW);
 assert.equal(playfield.h,playfield.clientH);
 assert.deepEqual(playfield.alpha,[255,255,255,255],"mundo completamente retangular");
 assert.equal(result.alpha,0,"fora do círculo transparente");
 assert.ok(Math.abs(result.w-result.h)<1&&result.radius==="50%");
 assert.deepEqual(result.center,[255,255,255,255],"jogador no centro");
}
async function checkPassage(page, edge) {
 await page.waitForFunction(f=>NarutibiaApp.state.g.world.floorId===f,edge.floor);
 assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),edge.floor);
 assert.deepEqual(await page.evaluate(()=>NarutibiaApp.state.g.world.player),{x:edge.x,y:edge.y});
}
// From the creation spawn, use only user controls to climb and descend
// the actual stairs visible in the depot, not a floor selector or staged position.
async function depotStairs(page,touch=false){
 const step=async (key,id,expected)=>{
  await page.waitForFunction(()=>NarutibiaApp.state.g.now>=NarutibiaApp.state.g.nextMoveAt);
  if(touch)await page.locator("#"+id).tap();else await page.keyboard.press(key);
  await checkPassage(page,expected);
 };
 await checkPassage(page,{floor:"z7",x:2051,y:2038});
 await step("ArrowUp","move-up",{floor:"z7",x:2051,y:2037});
 await step("ArrowUp","move-up",{floor:"z6",x:2051,y:2035});
 await step("ArrowDown","move-down",{floor:"z7",x:2051,y:2037});
 await step("ArrowDown","move-down",{floor:"z7",x:2051,y:2038});
 console.log("Escada do depot: subida e descida sem teleporte de interface OK");
}
// Position a test ninja beside an actual portal; the step and rendering are real.
async function testPortal(page,touch){
 const edge=await page.evaluate(touch=>{
  const g=NarutibiaApp.state.g,w=g.world;
  GameCore.setHunt(g,false);
  if(w.floorId!=="z7"&&!WorldCore.changeFloor(w,"z7"))throw Error("Z7 unavailable");
  for(const [key,edge] of w.transitions.z7){
   if(edge.kind!=="portal"||(edge.floor!=="z7")!==touch)continue;
   const [x,y]=key.split(",").map(Number),target=edge.floor==="z7"?w:w.floors[edge.floor];
   if(WorldCore.occupied(w,x,y)||target.npcs.concat(target.monsters).some(e=>e.x===edge.x&&e.y===edge.y))continue;
   for(const [dx,dy,key,id] of [[1,0,"ArrowRight","move-right"],[-1,0,"ArrowLeft","move-left"],[0,1,"ArrowDown","move-down"],[0,-1,"ArrowUp","move-up"]]){
    if(!MapCore.isWalkable(w.region,x-dx,y-dy)||!MapCore.canStep(w.region,x-dx,y-dy,x,y)||WorldCore.occupied(w,x-dx,y-dy)||WorldCore.transitionAt(w,x-dx,y-dy))continue;
    w.player={x:x-dx,y:y-dy};w.comp=MapCore.componentAt(w.region,w.player.x,w.player.y);
    g.nextMoveAt=g.now;
    return {key,id,floor:edge.floor,x:edge.x,y:edge.y,ox:x,oy:y};
   }
  }
  throw Error("Portal indisponível");
 },touch);
 await page.waitForFunction(e=>NarutibiaApp.state.view.passageStats().some(p=>p.kind==="portal"&&p.x===e.ox&&p.y===e.oy),edge);
 await page.screenshot({path:touch?"portal-mobile.png":"portal-desktop.png"});
 if(touch)await page.locator("#"+edge.id).tap();else await page.keyboard.press(edge.key);
 await page.waitForFunction(e=>{const w=NarutibiaApp.state.g.world;return w.floorId===e.floor&&w.player.x===e.x&&w.player.y===e.y;},edge);
 await checkPassage(page,edge);
 await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
 await checkPassage(page,edge);
 console.log("Portal WONSR "+(touch?"toque entre pisos":"teclado no mesmo piso")+" e save: OK");
}
async function testWest(page,touch){
 const step=await page.evaluate(()=>{
  const g=NarutibiaApp.state.g,w=g.world;
  GameCore.setHunt(g,false);if(w.floorId!=="z8")WorldCore.changeFloor(w,"z8");
  if(w.region.x0!==1550||w.region.w!==901)throw Error("Recorte oeste ausente");
  const e=w.transitions.z8.get("2012,2350");
  if(!e||e.x!==1566||e.y!==2065)throw Error("Portal original ausente");
  for(const [dx,dy,key,id] of [[1,0,"ArrowRight","move-right"],[-1,0,"ArrowLeft","move-left"],[0,1,"ArrowDown","move-down"],[0,-1,"ArrowUp","move-up"]]){
   const x=2012-dx,y=2350-dy;
   if(!MapCore.isWalkable(w.region,x,y)||WorldCore.occupied(w,x,y)||WorldCore.transitionAt(w,x,y))continue;
   w.player={x,y};w.comp=MapCore.componentAt(w.region,x,y);g.nextMoveAt=g.now;
   return {key,id};
  }
  throw Error("Sem aproximação");
 });
 const act=async s=>touch?page.locator("#"+s.id).tap():page.keyboard.press(s.key);
 await act(step);
 const west={floor:"z8",x:1566,y:2065};
 await page.waitForFunction(()=>NarutibiaApp.state.g.world.player.x===1566&&NarutibiaApp.state.g.world.player.y===2065);
 await checkPassage(page,west);
 await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});await checkPassage(page,west);
 await page.waitForFunction(()=>NarutibiaApp.state.view.passageStats().some(p=>p.kind==="portal"&&p.x===1570&&p.y===2062));
 await page.screenshot({path:touch?"west-mobile.png":"west-desktop.png"});
 // Find a path, but perform every movement using the actual controls.
 for(let i=0;i<30;i++){
  const move=await page.evaluate(()=>{
   const g=NarutibiaApp.state.g,w=g.world,p=w.player;
   if(p.x===2014&&p.y===2350)return null;
   const moves=[[1,0,"ArrowRight","move-right"],[-1,0,"ArrowLeft","move-left"],[0,1,"ArrowDown","move-down"],[0,-1,"ArrowUp","move-up"]];
   const q=[{x:p.x,y:p.y,first:null}],seen=new Set([p.x+","+p.y]);
   for(let j=0;j<q.length&&j<2000;j++){
    const t=q[j];
    for(const m of moves){
     const x=t.x+m[0],y=t.y+m[1],k=x+","+y,first=t.first||{key:m[2],id:m[3]};
     if(seen.has(k)||!MapCore.canStep(w.region,t.x,t.y,x,y)||WorldCore.occupied(w,x,y))continue;
     if(x===1570&&y===2062)return first;
     if(WorldCore.transitionAt(w,x,y))continue;
     seen.add(k);q.push({x,y,first});
    }
   }
   throw Error("Sem rota de retorno original");
  });
  if(!move)break;
  await page.waitForFunction(()=>NarutibiaApp.state.g.now>=NarutibiaApp.state.g.nextMoveAt);
  await act(move);
 }
 await checkPassage(page,{floor:"z8",x:2014,y:2350});
 assert.ok(await page.locator("#destination option").filter({hasText:"Mutation Creature"}).count()>0);
 for(const name of ["Dark Snake","Mutation Creature","Vampire Mutated"]){
  const opt=page.locator('#destination optgroup[label="Z8 oeste • chegada"] option').filter({hasText:name});
  assert.equal(await opt.count(),1);
  await page.locator("#destination").selectOption(await opt.getAttribute("value"));
  await page.waitForFunction(name=>{const g=NarutibiaApp.state.g;return g.resource?.id==="wonsr:"+name&&g.resource.floor==="z8"&&g.world.floorId==="z8"&&g.world.player.x<1650&&!g.hunt;},name);
 }
 console.log("Z8 oeste: portal original, reload e caminhada de retorno "+(touch?"toque":"teclado")+": OK");
}
// Wait for a real canvas frame, then verify the depot uses the original
// material/prop catalog and not just a solid-color fallback.
async function checkDepotArt(page, requireFurniture=true) {
 await page.waitForFunction(wide=>{
   const stats=window.NarutibiaApp?.state?.view?.artStats();
   return stats&&stats.ground.wood>0&&(!wide||(stats.ground.earth>0&&stats.ground.grass>0));
 },requireFurniture);
 const stats=await page.evaluate(()=>NarutibiaApp.state.view.artStats());
 assert.ok(stats.objects.carpet>0,"tapetes reais presentes no depot");
 assert.ok(stats.objects.barrier>0,"estrutura visual dos bloqueios conectados");
 if(requireFurniture)assert.ok(stats.objects.table>0||stats.objects.crate>0||stats.objects.bed>0,"mobiliário identificado na vista");
 if(requireFurniture)assert.ok(stats.ground.earth>0&&stats.ground.grass>0&&stats.ground.wood>0);
 console.log("Arte do depot:",JSON.stringify(stats));
}
// Rótulos desenhados de um frame real não podem sobrepor-se.
async function checkLabels(page, monster){
 await page.waitForFunction(id=>NarutibiaApp.state.view.entityStats().labels.some(l=>l.id===id),monster,{timeout:5000});
 const data=await page.evaluate(()=>{
   const c=document.querySelector("#map-canvas");
   return {labels:NarutibiaApp.state.view.entityStats().labels,w:c.width,h:c.height};
 });
 const {labels,w,h}=data;
 assert.ok(labels.length>0);
 for(let i=0;i<labels.length;i++){
   const a=labels[i];
   assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h,"rótulo fora do canvas");
   for(const b of labels.slice(0,i))assert.ok(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),"rótulos sobrepostos");
 }
 console.log("Rótulos no canvas:",JSON.stringify(data));
}
// Test actual successful keyboard/touch movement and the real animation state.
async function checkWalk(page,touch=false){
 const step=await page.evaluate(()=>{
   const g=NarutibiaApp.state.g,w=g.world,p=w.player;
   for(const [dx,dy,key,id,dir] of [[1,0,"ArrowRight","move-right","east"],[-1,0,"ArrowLeft","move-left","west"],[0,1,"ArrowDown","move-down","south"],[0,-1,"ArrowUp","move-up","north"]]){
     const x=p.x+dx,y=p.y+dy;
     if(MapCore.canStep(w.region,p.x,p.y,x,y)&&!WorldCore.occupied(w,x,y)&&!w.transitions[w.floorId]?.has(x+","+y))
       return {x,y,key,id,dir};
   }
   throw Error("Nenhum passo livre");
 });
 if(touch)await page.locator("#"+step.id).tap();else await page.keyboard.press(step.key);
 await page.waitForFunction(s=>{
   const a=NarutibiaApp.state,w=a.g.world,p=a.view.entityStats().player;
   return w.player.x===s.x&&w.player.y===s.y&&p?.direction===s.dir&&p.action==="walk";
 },step,{timeout:2000});
}
async function challenge(page,touch=false){
 const act=async locator=>touch?locator.tap():locator.click();
 const returnTo=await page.evaluate(()=>{const g=NarutibiaApp.state.g;return {floor:g.world.floorId,player:{...g.world.player},gold:g.inv.gold};});
 await act(page.locator("#btn-bosses"));
 await page.locator("#boss-dialog").waitFor({state:"visible"});
 const choices=page.locator("#boss-list button");
 assert.equal(await choices.count(),3);
 assert.equal(await choices.nth(0).isEnabled(),true);
 assert.equal(await choices.nth(1).isDisabled(),true);
 assert.equal(await choices.nth(2).isDisabled(),true);
 await page.screenshot({path:touch?"boss-list-mobile.png":"boss-list-desktop.png"});
 await act(choices.nth(0));
 await page.waitForFunction(()=>BossCore.active(NarutibiaApp.state.g)?.id==="boss:granito");
 assert.equal(await page.locator("#destination").isDisabled(),true);
 assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),"z8");
 assert.equal(await page.locator("#destination").isDisabled(),true);
 // Ative por teclado ou toque; a IA precisa andar, lutar e esquivar.
 if(touch)await act(page.locator("#btn-hunt"));else await page.keyboard.press("h");
 await page.waitForFunction(()=>NarutibiaApp.state.view.arenaStats()?.tiles.length>0,null,{timeout:10000});
 await page.screenshot({path:touch?"boss-mobile.png":"boss-desktop.png"});
 if(touch){
   await act(page.locator("#hunt-mode"));
   assert.equal(await page.evaluate(()=>BossCore.active(NarutibiaApp.state.g)),null);
 }else{
   // Save real antes de recarregar; reload nunca deve simular a prova offline.
   await page.evaluate(()=>{window.dispatchEvent(new Event("pagehide"));});
   await page.reload();
   await page.locator("#screen-map").waitFor({state:"visible"});
   assert.equal(await page.evaluate(()=>BossCore.active(NarutibiaApp.state.g)?.id),"boss:granito");
   assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.hunt),false);
   await page.keyboard.press("h");
   await page.waitForFunction(()=>!BossCore.active(NarutibiaApp.state.g),null,{timeout:90000});
   assert.equal(await page.evaluate(()=>BossCore.record(NarutibiaApp.state.g,"boss:granito").wins),1);
   assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gold),returnTo.gold+75);
   await act(page.locator("#btn-bosses"));
   assert.ok((await page.locator("#boss-list").textContent()).includes("✓ Selo de Granito"));
   assert.equal(await page.locator("#boss-list button").first().isDisabled(),true);
   await act(page.locator("#boss-close"));
 }
 assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),returnTo.floor);
 assert.equal(await page.locator("#destination").isDisabled(),false);
 assert.deepEqual(await page.evaluate(()=>NarutibiaApp.state.g.world.player),returnTo.player);
 console.log("Prova "+(touch?"toque e desistência":"teclado, marcador, recarga do save, vitória e selo")+": OK");
}
async function buySupply(page,touch=false){
 const act=async locator=>touch?locator.tap():locator.click();
 // Desktop usa os 75 ouros da vitória real; no celular uma fixture prepara
 // apenas o saldo para validar o mesmo fluxo com toque.
 if(touch)await page.evaluate(()=>{NarutibiaApp.state.g.inv.gold=75;});
 const before=await page.evaluate(()=>({gold:NarutibiaApp.state.g.inv.gold,hp:NarutibiaApp.state.g.hpMax}));
 assert.ok(before.gold>=45);
 if(!await page.locator("#hud-inv").isVisible())await act(page.locator("#btn-inv-toggle"));
 await act(page.locator("#btn-shop"));
 await page.locator("#shop-dialog").waitFor({state:"visible"});
 const buy=page.locator('#shop-list button[data-sid="2485"]');
 assert.equal(await buy.isEnabled(),true);
 assert.equal(await page.locator('#shop-list button[data-sid="7900"]').isDisabled(),true);
 await page.screenshot({path:touch?"shop-mobile.png":"shop-desktop.png"});
 await act(buy);assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gold),before.gold-45);
 await act(page.locator("#shop-close"));
 const index=await page.evaluate(()=>NarutibiaApp.state.g.inv.slots.findIndex(s=>s?.sid===2485));
 assert.ok(index>=0);await act(page.locator("#inv-grid .slot").nth(index));
 await act(page.locator("#btn-equip"));
 assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gear.armadura.sid),2485);
 assert.ok(await page.evaluate(()=>NarutibiaApp.state.g.hpMax)>before.hp);
 if(touch)await act(page.locator("#btn-inv-close"));
 console.log("Compra e equipamento "+(touch?"toque":"desktop")+": OK");
}
// Fixture concede somente pontos de teste; compra, equipar, viagem, teclado/toque
// e golpe são operações reais da UI/motor, sem conceder fusões diretamente.
async function testFusions(page,touch=false){
 const act=async l=>touch?l.tap():l.click();
 const depot=await page.locator("#destination option").filter({hasText:"Depot • Z7"}).getAttribute("value");
 await page.locator("#destination").selectOption(depot);
 if(await page.locator("#elemental-auto").getAttribute("aria-pressed")==="true")await act(page.locator("#elemental-auto"));
 await page.evaluate(()=>{const t=NarutibiaApp.state.character.tree;for(let i=0;i<18;i++)ShinobiSystem.addStep(t);});
 await act(page.locator("#btn-game-tree"));
 await page.locator("#screen-tree").waitFor({state:"visible"});
 const initial=Number(await page.locator("#t-points").textContent());
 let bought=0;
 for(const element of ["fogo","agua","terra"])for(let l=1;l<=4;l++){
  const node=page.locator('[data-node="m:'+element+':'+l+'"]');
  if(await node.isEnabled()){await act(node);assert.equal(await node.isDisabled(),true);bought++;}
 }
 const ids=["f:fogo+agua","f:fogo+terra"];
 for(const id of ids){
  const card=page.locator('[data-fusion="'+id+'"]');
  await act(card.locator("[data-node]"));bought++;
  await act(card.getByRole("button",{name:"Equipar",exact:true}));
  assert.ok(await card.getByRole("button",{name:"Desequipar",exact:true}).isVisible());
 }
 assert.equal(Number(await page.locator("#t-points").textContent()),initial-bought);
 await page.screenshot({path:touch?"tree-mobile.png":"tree-desktop.png"});
 await act(page.locator("#btn-back"));
 await page.locator("#screen-map").waitFor({state:"visible"});
 const first=page.locator('[data-skill="'+ids[0]+'"]'),second=page.locator('[data-skill="'+ids[1]+'"]');
 await first.waitFor();assert.equal(await second.isEnabled(),true);
 if(touch)await act(first);else await page.keyboard.press("F1");
 await page.waitForFunction(()=>NarutibiaApp.state.g.buffPending);
 assert.equal(await second.isDisabled(),true);
 await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
 assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.buffPending),true);
 assert.deepEqual(await page.evaluate(()=>GameCore.activeSkills(NarutibiaApp.state.g)),ids);
 assert.equal(await second.isDisabled(),true);
 // Isola a fusão automática numa janela em que os jutsus estão em recarga.
 await page.evaluate(()=>{const g=NarutibiaApp.state.g;g.hp=g.hpMax;g.elemental.globalAt=g.now+20000;});
 const boxer=await page.locator("#destination option").filter({hasText:"Boxer • Z6"}).getAttribute("value");
 await page.locator("#destination").selectOption(boxer);
 await page.waitForFunction(()=>!NarutibiaApp.state.g.buffPending,null,{timeout:10000});
 await act(page.locator("#elemental-auto"));await act(page.locator("#btn-hunt"));
 await page.waitForFunction(id=>GameCore.skillCooldownMs(NarutibiaApp.state.g,id)>0,ids[1],{timeout:20000});
 await page.screenshot({path:touch?"fusion-mobile.png":"fusion-desktop.png"});
 await page.locator("#destination").selectOption(depot);
 console.log("Árvore, fusão manual, save e fusão automática "+(touch?"toque":"desktop")+": OK");
}
async function laterBoss(page,touch,id,level){
 const act=async l=>touch?l.tap():l.click();
 // Prepara nível de acesso, não pontos de vitória/HP do chefe.
 const before=await page.evaluate(level=>{
  const g=NarutibiaApp.state.g;g.character.level=level;GameCore.refreshStats(g);g.hp=g.hpMax;
  return {gold:g.inv.gold,floor:g.world.floorId,player:{...g.world.player}};
 },level);
 await act(page.locator("#btn-bosses"));
 const choice=page.locator('#boss-list button[data-id="'+id+'"]');
 assert.equal(await choice.isEnabled(),true);await act(choice);
 await page.waitForFunction(id=>BossCore.active(NarutibiaApp.state.g)?.id===id,id);
 await act(page.locator("#btn-hunt"));
 await page.waitForFunction(()=>NarutibiaApp.state.view.arenaStats()?.tiles.length>0||!BossCore.active(NarutibiaApp.state.g),null,{timeout:15000});
 await page.screenshot({path:touch?"tempestade-mobile.png":"brasa-desktop.png"});
 await page.waitForFunction(()=>!BossCore.active(NarutibiaApp.state.g),null,{timeout:90000});
 const final=await page.evaluate(id=>{const g=NarutibiaApp.state.g;return {wins:BossCore.record(g,id).wins,gold:g.inv.gold,reward:BossCore.defs[id].reward,floor:g.world.floorId,player:g.world.player};},id);
 assert.equal(final.wins,1);assert.equal(final.gold,before.gold+final.reward);
 assert.equal(final.floor,before.floor);assert.deepEqual(final.player,before.player);
 await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
 assert.equal(await page.evaluate(id=>BossCore.record(NarutibiaApp.state.g,id).wins,id),1);
 console.log("Vitória e selo persistente "+id+" "+(touch?"toque":"desktop")+": OK");
}
async function checkRecovery(page){
 // Prepara HP crítico na caça de verdade. Não chama recuperação pelo teste.
 await page.evaluate(()=>{const g=NarutibiaApp.state.g;g.hp=Math.floor(g.hpMax*.18);g.nextRegenAt=g.now+1000;});
 await page.waitForFunction(()=>GameCore.recovering(NarutibiaApp.state.g),null,{timeout:3000});
 assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),"z7");
 assert.ok((await page.locator("#hunt-state").textContent()).includes("Recuperação"));
 const state=await page.evaluate(()=>{const g=NarutibiaApp.state.g;return {kills:g.kills,resource:g.resource,gold:g.inv.gold};});
 await page.screenshot({path:"recovery-desktop.png"});
 await page.evaluate(()=>window.dispatchEvent(new Event("pagehide")));
 await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
 assert.equal(await page.evaluate(()=>GameCore.recovering(NarutibiaApp.state.g)),true);
 assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.kills),state.kills);
 assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gold),state.gold);
 assert.deepEqual(await page.evaluate(()=>NarutibiaApp.state.g.resource),state.resource);
 await page.waitForFunction(()=>{const g=NarutibiaApp.state.g;return !GameCore.recovering(g)&&g.world.floorId==="z8";},null,{timeout:30000});
 assert.equal(await page.locator("#btn-shop").isDisabled(),true);
 console.log("Retirada, save/reload e retomada de caça: OK");
}
async function checkElementBar(page,unlocked){
 const bar=page.locator("#elemental-bar");
 await bar.locator("button").first().waitFor();
 assert.equal(await bar.locator("button").count(),5);
 assert.deepEqual(await bar.locator('button[data-locked="false"]').evaluateAll(e=>e.map(b=>b.dataset.element)),unlocked);
 assert.equal(await page.locator("#elemental-auto").getAttribute("aria-pressed"),"false");
}
async function captureEffects(page){
 const png=await page.evaluate(()=>{
   const c=document.createElement("canvas");c.width=720;c.height=250;
   const g=c.getContext("2d");g.fillStyle="#202d31";g.fillRect(0,0,c.width,c.height);
   Elemental.ids.forEach((id,i)=>{
     const x=72+i*144;
     ElementFX.draw(g,id,x,64,70,.25);ElementFX.draw(g,id,x,180,70,.55);
     g.fillStyle="#dbe7e3";g.font="14px Verdana";g.textAlign="center";
     g.fillText(Elemental.definitions[id].short,x,118);
   });return c.toDataURL("image/png").split(",")[1];
 });
 require("node:fs").writeFileSync("element-effects.png",Buffer.from(png,"base64"));
}
async function captureActors(page){
 const png=await page.evaluate(()=>{
   const c=document.createElement("canvas");c.width=768;c.height=768;
   const g=c.getContext("2d");g.fillStyle="#263238";g.fillRect(0,0,c.width,c.height);
   const A=EntityArt,cat=NarutibiaApp.state.personagemCatalog;
   const ch=NarutibiaApp.state.character;
   const pose=(d,a="idle",f=0)=>({direction:d,action:a,frame:f});
   const actors=[A.playerAppearance(ch,cat),A.playerAppearance({...ch,rank:"jounin",hairStyle:"longo",hairColor:3,addons:[1,2]},cat),
     ...["mouse","wolf","icewolf","wonsr:Bear","wonsr:Tiger","wonsr:Snake","wonsr:Insect","wonsr:Fish","wonsr:Frost Dragon","wonsr:Zombie Cidada","boxer","samurai"].map(i=>A.creatureAppearance(i,false)),
     A.creatureAppearance("[Konoha]Cadastro",true),A.creatureAppearance("Cidada Maila",true)];
   actors.forEach((a,i)=>{const x=(i%4)*192,y=Math.floor(i/4)*192;
     A.directions.forEach((d,j)=>A.draw(g,a,pose(d),x+j*48,y,48));
     A.draw(g,a,pose("east","walk",0),x,y+48,96);
     A.draw(g,a,pose("east","attack",1),x+96,y+48,96);
     g.fillStyle="#d9e1dd";g.font="12px monospace";g.fillText(i===0?"Ninja atual":i===1?"Jounin":a.kind+" "+a.role,x+5,y+168);
   });
   return c.toDataURL("image/png").split(",")[1];
 });
 require("node:fs").writeFileSync("entity-sprites.png",Buffer.from(png,"base64"));
}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage(), errors=[], atlasRequests=[];
  const checkRequest=r=>{if(/\/data\/sprite-manifest\.json|\/assets\/tiles-860\/|\/assets\/personagem\/(corpo-|cabelo-|addon-)/.test(r.url()))atlasRequests.push(r.url());};
  page.on("request",checkRequest);
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL||"http://127.0.0.1:8090");
  await page.locator("#confirm-create").waitFor();
  await page.waitForFunction(()=>!document.querySelector("#confirm-create").disabled);
  await checkCreationScene(page);
  await page.locator("[name=name]").fill("Teste Ninja");
  await page.locator("#affinity-grid button").filter({hasText:"Fogo"}).click();
  assert.equal(await page.locator("#affinity-count").textContent(),"1 / 2","primeiro clique após preencher nome");
  await page.locator("#affinity-grid button").filter({hasText:"Terra"}).click();
  assert.equal(await page.locator("#affinity-count").textContent(),"2 / 2");
  assert.deepEqual(await page.evaluate(()=>CreateUI.affinities()),["terra","raio"]);
  const originalPreview=await page.locator("#create-preview").evaluate(c=>c.toDataURL());
  await page.locator('#cards-hair [data-value="longo"]').click();
  await page.locator('#sw-hair [data-value="3"]').click();
  assert.notEqual(await page.locator("#create-preview").evaluate(c=>c.toDataURL()),originalPreview);
  await page.locator('[data-tab="olhos"]').click();
  const hairPreview=await page.locator("#create-preview").evaluate(c=>c.toDataURL());
  await page.locator('#cards-eyes [data-value="afiado"]').click();
  await page.locator('#sw-eyes [data-value="2"]').click();
  assert.notEqual(await page.locator("#create-preview").evaluate(c=>c.toDataURL()),hairPreview);
  await page.screenshot({path:"creation.png",fullPage:true});
  await page.locator("#confirm-create").click();
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.deepEqual(await page.evaluate(()=>NarutibiaApp.state.character.tree.elements),["terra","raio"]);
  await checkDepotArt(page);
  await checkCircularRadar(page);
  await depotStairs(page);
  await checkElementBar(page,["terra","raio"]);
  await captureEffects(page);
  assert.equal(await page.evaluate(()=>NarutibiaApp.state.character.hairStyle),"longo");
  assert.equal(await page.evaluate(()=>NarutibiaApp.state.character.hairColor),3);
  await captureActors(page);
  await checkWalk(page);
  await page.screenshot({path:"depot-desktop.png"});
  await challenge(page);
  await buySupply(page);
  const edge=await stagePassage(page);
  await page.keyboard.press(edge.key);
  await checkPassage(page,edge);
  await page.screenshot({path:"passage-desktop.png"});
  await page.reload();
  await page.locator("#screen-map").waitFor({state:"visible"});
  await checkPassage(page,edge);
  assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gear.armadura.sid),2485);
  await testPortal(page,false);
  await testWest(page,false);
  const killsBeforeHunt=await page.evaluate(()=>NarutibiaApp.state.g.kills);
  const mouse=await page.locator("#destination option").filter({hasText:"Mouse • Z8"}).getAttribute("value");
  await page.locator("#destination").selectOption(mouse);
  assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),"z8");
  // A viagem real coloca o ninja ao lado do spawn; não alteramos o dano/alvos.
  await page.waitForFunction(()=>GameCore.elementalTargets(NarutibiaApp.state.g).length>0,{},{timeout:5000});
  await page.keyboard.press("b");
  await page.waitForFunction(()=>NarutibiaApp.state.view.effectStats().some(e=>e.element==="raio"),{},{timeout:2000});
  assert.ok(await page.evaluate(()=>Elemental.cool(NarutibiaApp.state.g,"raio"))>0);
  assert.equal(await page.locator('[data-element="raio"]').isDisabled(),true);
  await page.screenshot({path:"jutsu-desktop.png"});
  await page.locator("#elemental-auto").click();
  assert.equal(await page.locator("#elemental-auto").getAttribute("aria-pressed"),"true");
  await page.locator("#btn-hunt").click();
  await page.waitForFunction(()=>NarutibiaApp.state.view.entityStats().player?.action==="attack",{},{timeout:30000});
  await checkLabels(page,"mouse");
  await page.screenshot({path:"attack-desktop.png"});
  await page.waitForFunction(n=>NarutibiaApp.state.g.kills>n,killsBeforeHunt,{timeout:30000});
  const before=await page.evaluate(()=>{const g=NarutibiaApp.state.g;g.inv.gold=200;
    return {name:g.character.name,kills:g.kills}});
  await page.waitForTimeout(5500);
  await page.reload();
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.locator("#game-name").textContent(),before.name);
  assert.ok(await page.evaluate(()=>NarutibiaApp.state.g.kills)>=before.kills);
  assert.ok((await page.locator("#hunt-mode").textContent()).includes("recursos"));
  assert.equal(await page.locator("#elemental-auto").getAttribute("aria-pressed"),"true","auto elemental persistido");
  await checkRecovery(page);
  await page.locator("#btn-hunt").click();
  await page.screenshot({path:"gameplay.png"});
  await testFusions(page);await laterBoss(page,false,"boss:brasa",15);
  const mobile=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const phone=await mobile.newPage();
  phone.on("pageerror",e=>errors.push(e.message));
  phone.on("request",checkRequest);
  await phone.goto(process.env.GAME_URL||"http://127.0.0.1:8090");
  await phone.waitForFunction(()=>!document.querySelector("#confirm-create").disabled);
  await checkCreationScene(phone);
  await phone.locator("[name=name]").fill("Ninja Mobile");
  await phone.locator("#affinity-grid button").filter({hasText:"Fogo"}).tap();
  assert.equal(await phone.locator("#affinity-count").textContent(),"1 / 2");
  await phone.locator("#affinity-grid button").filter({hasText:"Água"}).tap();
  assert.deepEqual(await phone.evaluate(()=>CreateUI.affinities()),["agua","raio"]);
  await phone.screenshot({path:"creation-mobile.png",fullPage:true});
  await phone.locator("#confirm-create").tap();
  await phone.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await phone.locator("#hud-inv").isVisible(),false,"mochila fechada por padrão");
  await checkDepotArt(phone,false);
  await checkCircularRadar(phone);
  await depotStairs(phone,true);
  await checkElementBar(phone,["agua","raio"]);
  // Prepara vida perdida na área segura; a cura e o cooldown são executados pelo toque.
  await phone.evaluate(()=>{const g=NarutibiaApp.state.g;g.hp=g.hpMax-50;g.nextRegenAt=g.now+30000;});
  const hpBefore=await phone.evaluate(()=>NarutibiaApp.state.g.hp);
  await phone.locator('[data-element="agua"]').tap();
  await phone.waitForFunction(()=>NarutibiaApp.state.view.effectStats().some(e=>e.element==="agua"),{},{timeout:2000});
  assert.ok(await phone.evaluate(()=>NarutibiaApp.state.g.hp)>hpBefore);
  assert.equal(await phone.locator('[data-element="agua"]').isDisabled(),true);
  await phone.screenshot({path:"jutsu-mobile.png"});
  await phone.locator("#elemental-auto").tap();
  assert.equal(await phone.locator("#elemental-auto").getAttribute("aria-pressed"),"true");
  const elementalBox=await phone.locator(".elemental-hud").boundingBox(),bottomBox=await phone.locator(".hud-bottom").boundingBox();
  assert.ok(elementalBox.y+elementalBox.height<=bottomBox.y,"fileiras de ação não sobrepostas");
  await checkWalk(phone,true);
  await phone.screenshot({path:"depot-mobile.png"});
  const charBox=await phone.locator(".hud-char").boundingBox(),topBox=await phone.locator(".hud-top").boundingBox();
  assert.ok(charBox.y+charBox.height<=topBox.y, "perfil não pode sobrepor navegação: "+JSON.stringify({charBox,topBox}));
  assert.equal(await phone.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2)?.id),"map-canvas","centro do mapa livre");
  await phone.locator("#btn-inv-toggle").tap();
  assert.equal(await phone.locator("#hud-inv").isVisible(),true);
  assert.equal(await phone.locator("#btn-inv-toggle").getAttribute("aria-expanded"),"true");
  assert.ok(await phone.locator("#inv-grid .slot").last().isVisible());
  await phone.screenshot({path:"inventory-mobile.png"});
  await phone.locator("#btn-inv-close").tap();
  assert.equal(await phone.locator("#hud-inv").isVisible(),false);
  await challenge(phone,true);
  await buySupply(phone,true);
  const touchEdge=await stagePassage(phone);
  await phone.locator("#"+touchEdge.id).tap();
  await checkPassage(phone,touchEdge);
  await phone.screenshot({path:"mobile.png"});
  await phone.reload();
  await phone.locator("#screen-map").waitFor({state:"visible"});
  await checkPassage(phone,touchEdge);
  assert.equal(await phone.locator("#elemental-auto").getAttribute("aria-pressed"),"true");
  await testPortal(phone,true);
  await testWest(phone,true);
  const mouseMobile=await phone.locator("#destination option").filter({hasText:"Mouse • Z8"}).getAttribute("value");
  await phone.locator("#destination").selectOption(mouseMobile);
  const phoneKills=await phone.evaluate(()=>NarutibiaApp.state.g.kills);
  await phone.locator("#btn-hunt").tap();
  await phone.waitForFunction(n=>NarutibiaApp.state.g.kills>n,phoneKills,{timeout:30000});
  await checkLabels(phone,"mouse");
  await phone.screenshot({path:"attack-mobile.png"});
  await testFusions(phone,true);await laterBoss(phone,true,"boss:tempestade",25);
  await mobile.close();
  // The distributable file is also exercised in a real browser, without
  // a server or external map asset requests. Keep it local to the CI runner.
  if(process.env.PORTABLE_HTML){
   const offline=await browser.newContext({viewport:{width:1440,height:900}});
   const local=await offline.newPage();
   const external=[];
   local.on("pageerror",e=>errors.push(e.message));
   local.on("request",r=>{checkRequest(r);if(/^https?:/.test(r.url()))external.push(r.url());});
   await local.goto(pathToFileURL(path.resolve(process.env.PORTABLE_HTML)).href);
   await local.waitForFunction(()=>!document.querySelector("#confirm-create").disabled);
   await local.locator("[name=name]").fill("Ninja Portatil");
   await local.locator("#confirm-create").click();
   await local.locator("#screen-map").waitFor({state:"visible"});
   await checkDepotArt(local);
   await checkElementBar(local,["fogo","raio"]);
   await local.locator("#elemental-auto").click();
   await checkWalk(local);
   await local.screenshot({path:"portable-depot.png"});
   await local.locator("#btn-bosses").click();
   assert.equal(await local.locator("#boss-list button").first().isEnabled(),true);
   await local.locator("#boss-list button").first().click();
   await local.waitForFunction(()=>NarutibiaApp.state.view.arenaStats()?.id==="boss:granito");
   await local.locator("#hunt-mode").click();
   await local.reload();
   await local.locator("#screen-map").waitFor({state:"visible"});
   assert.equal(await local.locator("#game-name").textContent(),"Ninja Portatil");
   assert.equal(await local.locator("#elemental-auto").getAttribute("aria-pressed"),"true");
   assert.deepEqual(external,[],"arquivo portátil não consulta HTTP");
   await offline.close();
   console.log("HTML portátil aberto via file://, arte e save: OK");
  }
  assert.deepEqual(atlasRequests,[],"mundo original não consulta atlas antigo");
  assert.deepEqual(errors,[]);
  console.log("Criação, afinidade, mapa, escadas por teclado e toque, caça, save e HUD: OK");
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
