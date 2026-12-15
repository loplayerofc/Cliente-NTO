// Teste de integração em Chromium. Execute com servidor web/tools/play_local.py ativo.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL||"http://127.0.0.1:8090");
  await page.locator("#confirm-create").waitFor();
  await page.waitForFunction(()=>!document.querySelector("#confirm-create").disabled);
  await page.locator("[name=name]").fill("Teste Ninja");
  await page.locator("#affinity-grid button").filter({hasText:"Fogo"}).click();
  await page.locator("#affinity-grid button").filter({hasText:"Terra"}).click();
  assert.equal(await page.locator("#affinity-count").textContent(),"2 / 2");
  await page.screenshot({path:"creation.png",fullPage:true});
  await page.locator("#confirm-create").click();
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.deepEqual(await page.evaluate(()=>NarutibiaApp.state.character.tree.elements),["terra","raio"]);
  const mouse=await page.locator("#destination option").filter({hasText:"Mouse • Z8"}).getAttribute("value");
  await page.locator("#destination").selectOption(mouse);
  assert.equal(await page.locator("#floor").inputValue(),"z8");
  await page.locator("#btn-hunt").click();
  await page.waitForFunction(()=>NarutibiaApp.state.g.kills>0,{},{timeout:30000});
  const before=await page.evaluate(()=>{const g=NarutibiaApp.state.g;g.inv.gold=200;
    return {name:g.character.name,kills:g.kills}});
  await page.waitForTimeout(5500);
  await page.reload();
  await page.locator("#screen-map").waitFor({state:"visible"});
  assert.equal(await page.locator("#game-name").textContent(),before.name);
  assert.ok(await page.evaluate(()=>NarutibiaApp.state.g.kills)>=before.kills);
  assert.ok((await page.locator("#hunt-mode").textContent()).includes("recursos"));
  await page.locator("#btn-hunt").click();
  await page.screenshot({path:"gameplay.png"});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:"mobile.png"});
  assert.deepEqual(errors,[]);
  console.log("Criação, afinidade, mapa, caça, save e HUD: OK");
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
