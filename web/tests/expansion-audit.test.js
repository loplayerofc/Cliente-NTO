const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const report=require("../tools/reports/expansion-audit.json");
const portals=require("../idle/data/world/transitions.json").portals;
test("auditoria não transforma destinos externos ou nulos em passagens ativas",()=>{
 assert.equal(report.targets.length,9);
 assert.equal(report.targets.filter(t=>t.walkable&&t.verifiedInStudy).length,7);
 assert.equal(report.targets.filter(t=>t.returnToCrop).length,6);
 for(const t of report.targets){
  assert.ok(!portals.some(r=>r.slice(0,3).join(",")===t.from.join(",")));
  if(t.to.join(",")==="0,0,0")assert.deepEqual([t.walkable,t.returnToCrop,t.returnLinks],[false,false,null]);
 }
 assert.equal(report.targets.find(t=>t.to[0]===11).returnToCrop,false);
 assert.deepEqual(report.legacySpawns,{current:2272,historicalCrop:2272,identical:true});
});
test("primeiro recorte proposto é limitado e possui duas saídas verificadas",()=>{
 const p=report.westernZ8;
 assert.equal(p.tiles,p.w*p.h);assert.equal(p.groundBytes,p.tiles*3);
 assert.equal(p.objectBytes,p.objectRecords*10);
 assert.ok(p.groundBytes+p.objectBytes<350000);
 assert.equal(p.walkToCropFrom1628,true);
 assert.equal(p.walkToReturnPortalFrom1566,true);
 assert.deepEqual(p.returnPortal,[8,1570,2062,8,2014,2350,1387]);
 assert.equal(p.spawns.monsters,41);
});
