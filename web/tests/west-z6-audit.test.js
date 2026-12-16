const test=require("node:test"),assert=require("node:assert/strict");
const report=require("../tools/reports/west-z6-audit.json"),base=require("../tools/reports/expansion-audit.json");
const live=require("../idle/data/world/transitions.json"),patch=require("../idle/data/world/west-z8.json");
test("auditoria oeste Z6 comprova retorno compacto sem ativar destinos externos",()=>{
 assert.deepEqual(report.source,base.source);
 assert.deepEqual(report.portal,[8,1700,1927,6,1500,1818,1387]);
 assert.equal(report.narrow200Returns,false);assert.equal(report.activated,false);
 assert.ok(!live.portals.concat(patch.portals).some(p=>p.slice(0,3).join()===report.portal.slice(0,3).join()));
 assert.equal(report.patches.reduce((n,p)=>n+p.tiles,0),72950);
 assert.equal(report.totalSteps,760);
 assert.deepEqual(report.routes.map(r=>r.steps),[5,6,53,696]);
 assert.deepEqual(report.routes[0].from,report.portal.slice(4,6));
 assert.deepEqual(report.routes.at(-1).to,[1650,1745]);
 const delta={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]};
 for(const [i,r] of report.routes.entries()){
  let [x,y]=r.from,n=0;const [a,b,w,h]=report.patches.find(p=>p.z===r.z).rect;
  for(const [dir,k] of r.moves){
   assert.ok(Number.isInteger(k)&&k>0&&delta[dir]);
   for(let j=0;j<k;j++){
    x+=delta[dir][0];y+=delta[dir][1];n++;
    assert.ok(x>=a&&x<a+w&&y>=b&&y<b+h||i===3&&n===r.steps&&x===1650);
   }
  }
  assert.equal(n,r.steps);assert.deepEqual([x,y],r.to);
  if(i<3)assert.deepEqual(report.stairs[i],[r.z,...r.to,report.routes[i+1].z,...report.routes[i+1].from]);
 }
});
test("spawns e tamanho de patches candidatos ficam dentro dos três retângulos",()=>{
 assert.equal(report.historicalSpawns.length,86);
 for(const p of report.patches){
  const [x,y,w,h]=p.rect;assert.equal(x+w,1650);
  assert.equal(p.tiles,w*h);assert.equal(p.groundBytes,3*p.tiles);assert.equal(p.objectBytes,10*p.objectRecords);
  const counts={};
  for(const s of report.historicalSpawns.filter(s=>s[4]===p.z)){
   assert.equal(s[0],"monster");assert.ok(s[2]>=x&&s[2]<x+w&&s[3]>=y&&s[3]<y+h);
   counts[s[1]]=(counts[s[1]]||0)+1;
  }
  assert.deepEqual(counts,p.spawnCounts);
 }
});
