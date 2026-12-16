// Independent replay of the audit's concrete path with browser collision code.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const MC=require("../idle/js/map-core");
const report=JSON.parse(fs.readFileSync(process.argv[3],"utf8")),study=process.argv[2];
const floors={};
for(const p of report.patches){
 const base=path.join(study,"z"+p.z),r=MC.parseRegion(fs.readFileSync(base+".bin"));
 r.objects=MC.parseObjects(fs.readFileSync(base+".objects.bin"),r);
 floors[p.z]=r;
}
const delta={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]};
for(let i=0;i<report.routes.length;i++){
 const r=report.routes[i],floor=floors[r.z], [x0,y0,w,h]=report.patches.find(p=>p.z===r.z).rect;
 let [x,y]=r.from,n=0;
 assert.ok(MC.isWalkable(floor,x,y));
 for(const [dir,count] of r.moves){
  assert.ok(delta[dir]&&Number.isInteger(count)&&count>0);
  const [dx,dy]=delta[dir];
  for(let j=0;j<count;j++){
   assert.ok(MC.canStep(floor,x,y,x+dx,y+dy),"blocked step "+[r.z,x,y]);
   x+=dx;y+=dy;n++;
   assert.ok(x>=x0&&x<x0+w&&y>=y0&&y<y0+h ||
     i===report.routes.length-1&&n===r.steps&&x===1650);
  }
 }
 assert.deepEqual([x,y],r.to);assert.equal(n,r.steps);
 if(i<report.stairs.length){
  const stair=report.stairs[i];assert.deepEqual(stair.slice(0,3),[r.z,x,y]);
  const next=report.routes[i+1];assert.deepEqual(stair.slice(3),[next.z,...next.from]);
 }
}
for(const [,name,x,y,z] of report.historicalSpawns)assert.ok(MC.isWalkable(floors[z],x,y),name);
console.log("Browser map-core: compact route and historical spawns replayed successfully");
