// Audit only: exact runtime collisions, directed links and return to existing crop.
// No world data or saves are modified. Treat automatic passages as barriers to walking.
const fs=require("node:fs"),path=require("node:path");
const MC=require("../idle/js/map-core");
const dir=process.argv[2],input=JSON.parse(fs.readFileSync(process.argv[3])),out=process.argv[4];
const {old,spawns,candidates,source}=input;
const data=JSON.parse(fs.readFileSync(path.join(dir,"transitions.json")));
const regions={},sizes={},edges=[...data.transitions.map(row=>({row,kind:"stairs"})),...data.portals.map(row=>({row,kind:"portal"}))];
const key=(z,x,y)=>[z,x,y].join(",");
const origins=new Set(edges.map(e=>key(...e.row.slice(0,3))));
const inOld=(z,x,y)=>old.z.includes(z)&&x>=old.x0&&y>=old.y0&&x<old.x0+old.w&&y<old.y0+old.h;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
for(const z of input.floors){
 const f=path.join(dir,"z"+z),ground=fs.readFileSync(f+".bin"),objects=fs.readFileSync(f+".objects.bin");
 const r=regions[z]=MC.parseRegion(ground);r.objects=MC.parseObjects(objects,r);
 sizes[z]={ground:ground.length,objects:objects.length,tiles:r.w*r.h};
}
const walk=(z,x,y)=>!!regions[z]&&MC.isWalkable(regions[z],x,y);
const entryWalk=candidates.map(c=>walk(...c.to));
// Mark automatic triggers as blocked for the planar component graph; entering
// a trigger is modeled by a directed edge, never by simply walking through it.
for(const {row:[z,x,y]} of edges){const r=regions[z];r.flags[MC.indexOf(r,x,y)]|=MC.FLAG_BLOCK;}
const nodes=(z,x,y)=>{
 const r=regions[z];if(!r)return [];
 const component=MC.componentAt(r,x,y);
 if(component>=0)return [z+":"+component];
 if(!origins.has(key(z,x,y)))return [];
 return [...new Set(dirs.flatMap(([dx,dy])=>{
  const c=MC.componentAt(r,x+dx,y+dy);return c<0?[]:[z+":"+c];
 }))];
};
const oldNodes=new Set();
for(const z of old.z){
 const r=regions[z];MC.components(r);
 for(let y=old.y0;y<old.y0+old.h;y++)for(let x=old.x0;x<old.x0+old.w;x++){
  const c=r._comp[MC.indexOf(r,x,y)];if(c>=0)oldNodes.add(z+":"+c);
 }
}
// Reverse BFS: every reached node has a directed, non-chained return to a
// walkable component intersecting the current playable map.
const reverse=new Map();
for(const e of edges){
 const [z,x,y,tz,tx,ty]=e.row;
 for(const a of nodes(z,x,y))for(const b of nodes(tz,tx,ty)){
  if(a===b)continue;
  if(!reverse.has(b))reverse.set(b,[]);
  reverse.get(b).push({from:a,edge:e});
 }
}
const next=new Map(),queue=[...oldNodes];for(const n of queue)next.set(n,null);
for(let i=0;i<queue.length;i++)for(const e of reverse.get(queue[i])||[]){
 if(next.has(e.from))continue;
 next.set(e.from,{node:queue[i],edge:e.edge});queue.push(e.from);
}
function route(n){
 const links=[];
 while(next.get(n)){const p=next.get(n);links.push({kind:p.edge.kind,from:p.edge.row.slice(0,3),to:p.edge.row.slice(3,6)});n=p.node;}
 return links;
}
const report=candidates.map((c,i)=>{
 const [z,x,y]=c.to,ds=nodes(z,x,y),endpoint=data.portals.some(r=>r.slice(0,6).join(",")===c.from.concat(c.to).join(","));
 const returning=ds.find(n=>next.has(n));
 const sameFloorSpawns=spawns.filter(s=>s[4]===z&&Math.max(Math.abs(s[2]-x),Math.abs(s[3]-y))<=25);
 return {...c,walkable:entryWalk[i],verifiedInStudy: endpoint,returnToCrop:returning!==undefined,
   returnLinks:returning===undefined?null:route(returning),
   nearbySpawns:{monsters:sameFloorSpawns.filter(s=>s[0]==="monster").length,npcs:sameFloorSpawns.filter(s=>s[0]==="npc").length,
     names:[...new Set(sameFloorSpawns.map(s=>s[1]))].sort()}};
});
// First compact candidate: retain the other four floors, extend only Z8
// by a 100-tile strip to x1550. Prove its route without the broad study.
const z8file=path.join(dir,"z8"),z8=MC.parseRegion(fs.readFileSync(z8file+".bin"));
z8.objects=MC.parseObjects(fs.readFileSync(z8file+".objects.bin"),z8);
let patchObjects=0;
const west=old.x0-100;
for(let i=0;i<z8.w*z8.h;i++){
 const x=z8.x0+i%z8.w,y=z8.y0+Math.floor(i/z8.w);
 if(x>=west&&x<old.x0&&y>=old.y0&&y<old.y0+old.h)patchObjects+=(z8.objects.byTile[i]||[]).length;
 if(x<west||x>=old.x0+old.w||y<old.y0||y>=old.y0+old.h)z8.flags[i]|=MC.FLAG_BLOCK;
}
for(const {row:[z,x,y]} of edges)if(z===8)z8.flags[MC.indexOf(z8,x,y)]|=MC.FLAG_BLOCK;
MC.components(z8);
const oldZ8Nodes=new Set();
for(let y=old.y0;y<old.y0+old.h;y++)for(let x=old.x0;x<old.x0+old.w;x++){
 const c=z8._comp[MC.indexOf(z8,x,y)];if(c>=0)oldZ8Nodes.add(c);
}
const direct=oldZ8Nodes.has(MC.componentAt(z8,1628,2075));
const returnPortal=data.portals.find(r=>r.slice(0,6).join(",")==="8,1570,2062,8,2014,2350");
const ret=MC.componentAt(z8,1566,2065);
const returnAccessible=ret>=0&&!!returnPortal&&dirs.some(([dx,dy])=>MC.componentAt(z8,1570+dx,2062+dy)===ret)&&oldZ8Nodes.has(MC.componentAt(z8,2014,2350));
const patchSpawns=spawns.filter(s=>s[4]===8&&s[2]>=west&&s[2]<old.x0&&s[3]>=old.y0&&s[3]<old.y0+old.h);
const westernZ8={x0:west,y0:old.y0,w:100,h:old.h,tiles:100*old.h,groundBytes:100*old.h*3,objectRecords:patchObjects,
  objectBytes:patchObjects*10,spawns:{monsters:patchSpawns.filter(s=>s[0]==="monster").length,npcs:patchSpawns.filter(s=>s[0]==="npc").length,names:[...new Set(patchSpawns.map(s=>s[1]))].sort()},walkToCropFrom1628:direct,walkToReturnPortalFrom1566:returnAccessible,returnPortal:returnPortal||null};
fs.writeFileSync(out,JSON.stringify({version:1,source,study:{floors:input.floors,x0:regions[7].x0,y0:regions[7].y0,w:regions[7].w,h:regions[7].h,
 rawBytes:Object.values(sizes).reduce((n,r)=>n+r.ground+r.objects,0),sizes,stairs:data.transitions.length,portals:data.portals.length},legacySpawns:input.legacySpawns,westernZ8,targets:report},null,2)+"\n");
