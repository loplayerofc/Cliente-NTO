"use strict";
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const [name, options] of [
      ["desktop", {viewport:{width:1440,height:900}}],
      ["mobile-emulated", devices["Pixel 7"]],
    ]) {
      const context = await browser.newContext(options);
      const page = await context.newPage();
      const errors = [], external = [];
      page.on("pageerror", err => errors.push(err.message));
      page.on("request", req => {
        if (new URL(req.url()).hostname !== "localhost") external.push(req.url());
      });
      try {
        for (const [port, expected] of [[8765,"valid"], [8766,"unavailable"]]) {
          await page.goto("http://localhost:"+port+"/?utm_source=chatgpt.com");
          assert.equal(await page.locator("input").count(),0);
          await page.locator("#connect").click();
          await page.locator("#status[data-result="+expected+"]").waitFor({timeout:10000});
          assert.equal(await page.locator("#connect").isEnabled(),true);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
          console.log(name, "synthetic transport", expected, "OK");
        }
        await page.goto("http://localhost:8767/");
        await page.getByText("isolated runtime fixture OK", {exact:true}).waitFor({timeout:10000});
        assert.equal(await page.evaluate(()=>crossOriginIsolated),true);
        console.log(name, "isolated WASM/worker/gateway fixture OK");
        if(!process.env.WONSR_LOGIN_FIXTURE)throw Error("Missing generated login fixture");
        const fixture=JSON.parse(require("node:fs").readFileSync(process.env.WONSR_LOGIN_FIXTURE,"utf8"));
        await page.goto("http://localhost:8765/login-probe?utm_source=chatgpt.com");
        await page.locator("#files").setInputFiles(fixture.client);
        await page.locator("#account").fill(fixture.account);
        await page.locator("#password").fill(fixture.password);
        await page.locator("#submit").click();
        await page.locator("#status[data-result=list]").waitFor({timeout:15000});
        assert.equal(await page.locator("#characters li").textContent(),"Ninja Fixture — Synthetic");
        assert.equal(await page.locator("#password").inputValue(),"");
        await page.locator("#password").fill(fixture.rejected);
        await page.locator("#submit").click();
        await page.locator("#status[data-result=rejected]").waitFor({timeout:15000});
        assert.equal(await page.locator("#characters li").count(),0);
        assert.equal(await page.locator("#password").inputValue(),"");
        assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
        console.log(name,"synthetic encrypted login accepted/rejected OK");
        assert.deepEqual(errors,[]);
        assert.deepEqual(external,[]);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
