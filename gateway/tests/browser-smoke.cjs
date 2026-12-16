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
        assert.deepEqual(errors,[]);
        assert.deepEqual(external,[]);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
