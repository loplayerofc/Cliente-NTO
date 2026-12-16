// Real browser tests: exported file, confirmation, backup, new game and recovery.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const key="narutibia.idle.v1",gameUrl=process.env.GAME_URL||"http://127.0.0.1:8090";
async function download(page,id){
 const pending=page.waitForEvent("download");
 await page.locator(id).click();
 const d=await pending;return fs.readFileSync(await d.path(),"utf8");
}
async function upload(page,raw,decision){
 if(decision)page.once("dialog",d=>decision==="accept"?d.accept():d.dismiss());
 const chooser=page.waitForEvent("filechooser");
 await page.locator(await page.locator("#screen-create").isVisible()?"#create-import":"#import-save").click();
 await (await chooser).setFiles({name:"narutibia-save.json",mimeType:"application/json",buffer:Buffer.from(raw)});
}
async function waitStatus(page,message){
 await page.waitForFunction(message=>document.querySelector("#save-status").textContent.includes(message),message);
}
async function run(browser,label,url,phone=false){
 const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone,acceptDownloads:true});
 const page=await ctx.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 try{
  await page.goto(url);
  await page.waitForFunction(()=>!document.querySelector("#confirm-create").disabled);
  await page.locator("[name=name]").fill("Ninja Original");
  await page.locator("#confirm-create")[phone?"tap":"click"]();
  await page.locator("#screen-map").waitFor({state:"visible"});
  // Prepare isolated progression; all export/import actions use actual UI.
  await page.evaluate(()=>{const g=NarutibiaApp.state.g;g.inv.gold=137;InventoryCore.addItem(g.inv,10541,4,"comum");});
  await page.locator("#btn-map-back")[phone?"tap":"click"]();
  const raw=await download(page,"#export-save"),original=JSON.parse(raw);
  assert.equal(original.character.name,"Ninja Original");assert.equal(original.inv.gold,137);
  assert.equal(original.inv.slots.filter(Boolean)[0].count,4);
  const incoming=JSON.parse(raw);incoming.character.name="Ninja Importado";incoming.inv.gold=349;
  const file=JSON.stringify(incoming);
  await upload(page,'{"version":8}');
  await waitStatus(page,"Não foi possível importar");
  assert.equal(await page.locator("#char-name").textContent(),"Ninja Original");
  await upload(page,file,"dismiss");await waitStatus(page,"cancelada");
  assert.equal(await page.locator("#char-name").textContent(),"Ninja Original");
  await page.screenshot({path:"save-"+label+".png",fullPage:true});
  await upload(page,file,"accept");
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.locator("#game-name").textContent(),"Ninja Importado");
  await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gold),349);
  await page.locator("#btn-map-back")[phone?"tap":"click"]();
  const backup=JSON.parse(await download(page,"#backup-save"));
  assert.equal(backup.character.name,"Ninja Original");assert.equal(backup.inv.gold,137);
  page.once("dialog",d=>d.accept());
  await page.locator("#new-game")[phone?"tap":"click"]();
  await page.locator("#screen-create").waitFor({state:"visible"});
  await page.locator("#create-resume").click();
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.locator("#game-name").textContent(),"Ninja Importado");
  await page.locator("#btn-map-back")[phone?"tap":"click"]();
  page.once("dialog",d=>d.accept());
  await page.locator("#new-game")[phone?"tap":"click"]();
  await page.locator("#screen-create").waitFor({state:"visible"});
  await page.locator("[name=name]").fill("Ninja Novo");
  await page.locator("#confirm-create")[phone?"tap":"click"]();
  await page.locator("#screen-map").waitFor({state:"visible"});
  await page.locator("#btn-map-back")[phone?"tap":"click"]();
  const saved=JSON.parse(await download(page,"#backup-save"));
  assert.equal(saved.character.name,"Ninja Importado");assert.equal(saved.inv.gold,349);
  // Import an active boss without losing the normal world's floor controls.
  await page.locator("#btn-map").click();
  await page.locator("#btn-bosses").click();
  await page.locator("#boss-list button").first().click();
  await page.waitForFunction(()=>BossCore.active(NarutibiaApp.state.g)?.id==="boss:granito");
  await page.locator("#btn-map-back").click();
  const active=await download(page,"#export-save");
  await upload(page,active,"accept");
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>BossCore.active(NarutibiaApp.state.g)?.id),"boss:granito");
  assert.equal(await page.locator("#floor").count(),0);
  assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),"z8");
  await page.locator("#hunt-mode").click();
  assert.equal(await page.locator("#floor-label").getAttribute("data-floor"),"z7");
  assert.equal(await page.locator("#destination").isDisabled(),false);
  // Inject two damaged primary copies into this test-only origin before load.
  await page.addInitScript(({key})=>{
    if(sessionStorage.getItem("corrupt-test")==="1")return;
    sessionStorage.setItem("corrupt-test","1");
    localStorage.setItem(key,"{bad-local");
    const req=indexedDB.open("narutibia-idle",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("saves");
    req.onsuccess=()=>{const tx=req.result.transaction("saves","readwrite");tx.objectStore("saves").put("{bad-db",key);tx.oncomplete=()=>req.result.close();};
  },{key});
  await page.reload();
  await page.waitForFunction(()=>document.querySelector("#create-error").textContent.includes("preservado")&&!document.querySelector("#create-import").disabled);
  assert.equal(await page.locator("#confirm-create").isDisabled(),true);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),"{bad-local");
  await page.screenshot({path:"save-recovery-"+label+".png",fullPage:true});
  await upload(page,raw,"accept");
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.locator("#game-name").textContent(),"Ninja Original");
  const copies=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(".backup.")).flatMap(k=>JSON.parse(localStorage.getItem(k)).copies));
  assert.ok(copies.includes("{bad-local")&&copies.includes("{bad-db"));
  await page.reload();await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>NarutibiaApp.state.g.inv.gold),137);
  assert.deepEqual(errors,[]);
  console.log(label+" "+browser.version()+": download, invalid/cancel, import/reload, backups, new game, corrupt recovery OK");
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.EDGE==="1"?{channel:"msedge"}:{})});
 try{
  if(process.env.EDGE==="1")await run(browser,"edge",gameUrl);
  else{
   await run(browser,"desktop",gameUrl);
   await run(browser,"mobile",gameUrl,true);
   if(process.env.PORTABLE_HTML)await run(browser,"portable",pathToFileURL(path.resolve(process.env.PORTABLE_HTML)).href);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
